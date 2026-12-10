const { Resend } = require("resend");
const {
  EMAIL_REGEX,
  PHONE_REGEX,
  sanitizeSingleLine,
  runRequestPreChecks,
  runBotProtection,
} = require("./_lib/bot-guard");

module.exports = async function handler(req, res) {
  const pre = await runRequestPreChecks(req, res, "parade");
  if (!pre.ok) return;

  const { body, ip } = pre;
  const firstName = sanitizeSingleLine(body.firstName, 50);
  const lastName = sanitizeSingleLine(body.lastName, 50);
  const email = sanitizeSingleLine(body.email, 254);
  const phone = sanitizeSingleLine(body.phone, 20);
  const registrationType = sanitizeSingleLine(body.registrationType, 20);
  const orgName = sanitizeSingleLine(body.orgName, 100);
  const groupSize = sanitizeSingleLine(body.groupSize, 5);

  // Run 3-phase bot protection (honeypot/timing, heuristics, Turnstile)
  const allowed = await runBotProtection(res, {
    endpoint: "parade",
    body,
    ip,
    names: [firstName, lastName, orgName],
    email,
  });
  if (!allowed) return;

  // Validation
  if (!firstName || !lastName || !email || !phone || !registrationType) {
    return res.status(400).json({ error: "Please fill in all required fields." });
  }

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ error: "Please provide a valid email address." });
  }

  if (!PHONE_REGEX.test(phone)) {
    return res.status(400).json({ error: "Please provide a valid phone number." });
  }

  if (!["individual", "group"].includes(registrationType)) {
    return res.status(400).json({ error: "Registration type must be individual or group." });
  }

  if (registrationType === "group" && !orgName) {
    return res.status(400).json({ error: "Organization name is required for group registration." });
  }

  if (groupSize && (!/^\d{1,3}$/.test(groupSize) || Number(groupSize) < 1 || Number(groupSize) > 500)) {
    return res.status(400).json({ error: "Please provide a valid group size." });
  }

  if (!process.env.RESEND_API_KEY) {
    return res.status(500).json({ error: "Email service is not configured." });
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  const fromEmail = process.env.CONTACT_FROM_EMAIL || "onboarding@resend.dev";
  const toEmail = "cacaoonline@gmail.com";
  const submittedAt = new Date().toISOString();

  const isGroup = registrationType === "group";
  const typeLabel = isGroup ? "Group / Band" : "Individual";

  const lines = [
    "🎭 NEW PARADE REGISTRATION",
    "━━━━━━━━━━━━━━━━━━━━━━━━━━",
    "",
    `Type:         ${typeLabel}`,
    `Name:         ${firstName} ${lastName}`,
    `Email:        ${email}`,
    `Phone:        ${phone}`,
  ];

  if (isGroup) {
    lines.push(`Organization: ${orgName}`);
    lines.push(`Group Size:   ${groupSize || "Not specified"}`);
  }

  lines.push("");
  lines.push(`Submitted:    ${submittedAt}`);
  lines.push("");
  lines.push("━━━━━━━━━━━━━━━━━━━━━━━━━━");
  lines.push("This registration was submitted from the CACAO festival page.");
  lines.push("The registrant has been informed that payment is via Cash App (@alcaribbean).");

  try {
    await resend.emails.send({
      from: fromEmail,
      to: toEmail,
      replyTo: email,
      subject: `[CACAO Parade] ${typeLabel} Registration — ${firstName} ${lastName}`,
      text: lines.join("\n"),
    });

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Resend send failed:", err);
    return res.status(500).json({ error: "Unable to send registration at the moment." });
  }
};
