const { Resend } = require("resend");
const {
  EMAIL_REGEX,
  PHONE_REGEX,
  sanitizeSingleLine,
  runRequestPreChecks,
  runBotProtection,
} = require("./_lib/bot-guard");

const ALLOWED_PLANS = new Set([
  "Individual ($25)",
  "Couple ($40)",
  "Family A ($40)",
  "Family B ($50)",
  "Family B+ ($50 + $10/person)",
  "Student (Free)",
]);

module.exports = async function handler(req, res) {
  const pre = await runRequestPreChecks(req, res, "membership");
  if (!pre.ok) return;

  const { body, ip } = pre;
  const firstName = sanitizeSingleLine(body.firstName, 50);
  const lastName = sanitizeSingleLine(body.lastName, 50);
  const email = sanitizeSingleLine(body.email, 254);
  const phone = sanitizeSingleLine(body.phone, 20);
  const membershipPlan = sanitizeSingleLine(body.membershipPlan, 100);

  // Run 3-phase bot protection (honeypot/timing, heuristics, Turnstile)
  const allowed = await runBotProtection(res, {
    endpoint: "membership",
    body,
    ip,
    names: [firstName, lastName],
    email,
  });
  if (!allowed) return;

  // Validation
  if (!firstName || !lastName || !email || !phone || !membershipPlan) {
    return res.status(400).json({ error: "Please fill in all required fields." });
  }

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ error: "Please provide a valid email address." });
  }

  if (!PHONE_REGEX.test(phone)) {
    return res.status(400).json({ error: "Please provide a valid phone number." });
  }

  if (!ALLOWED_PLANS.has(membershipPlan)) {
    return res.status(400).json({ error: "Please select a valid membership plan." });
  }

  if (!process.env.RESEND_API_KEY) {
    return res.status(500).json({ error: "Email service is not configured." });
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  const fromEmail = process.env.CONTACT_FROM_EMAIL || "onboarding@resend.dev";
  const toEmail = "cacaoonline@gmail.com";
  const submittedAt = new Date().toISOString();

  const lines = [
    "🤝 NEW MEMBERSHIP APPLICATION",
    "━━━━━━━━━━━━━━━━━━━━━━━━━━",
    "",
    `Name:         ${firstName} ${lastName}`,
    `Email:        ${email}`,
    `Phone:        ${phone}`,
    `Plan:         ${membershipPlan}`,
    "",
    `Submitted:    ${submittedAt}`,
    "",
    "━━━━━━━━━━━━━━━━━━━━━━━━━━",
    "This application was submitted from the CACAO membership page.",
    "The applicant has been instructed to send their dues via Cash App (@alcaribbean).",
  ];

  try {
    await resend.emails.send({
      from: fromEmail,
      to: toEmail,
      replyTo: email,
      subject: `[CACAO Membership] New Application — ${firstName} ${lastName}`,
      text: lines.join("\n"),
    });

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Resend send failed:", err);
    return res.status(500).json({ error: "Unable to send application at the moment." });
  }
};
