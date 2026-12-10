const { Resend } = require("resend");
const {
  EMAIL_REGEX,
  sanitizeSingleLine,
  sanitizeMultiLine,
  runRequestPreChecks,
  runBotProtection,
} = require("./_lib/bot-guard");

module.exports = async function handler(req, res) {
  const pre = await runRequestPreChecks(req, res, "contact");
  if (!pre.ok) return;

  const { body, ip } = pre;
  const name = sanitizeSingleLine(body.name, 100);
  const email = sanitizeSingleLine(body.email, 254);
  const subject = sanitizeSingleLine(body.subject, 200);
  const message = sanitizeMultiLine(body.message, 2000);

  // Run 3-phase bot protection (honeypot/timing, heuristics, Turnstile)
  const allowed = await runBotProtection(res, {
    endpoint: "contact",
    body,
    ip,
    names: [name],
    email,
    message,
  });
  if (!allowed) return;

  if (!name || !email || !message) {
    return res.status(400).json({ error: "Name, email, and message are required." });
  }

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).json({ error: "Please provide a valid email address." });
  }

  if (!process.env.RESEND_API_KEY) {
    return res.status(500).json({ error: "Email service is not configured." });
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  const fromEmail = process.env.CONTACT_FROM_EMAIL || "onboarding@resend.dev";
  const toEmail = "cacaoonline@gmail.com";
  const submittedAt = new Date().toISOString();

  try {
    await resend.emails.send({
      from: fromEmail,
      to: toEmail,
      replyTo: email,
      subject: `[CACAO Contact] ${subject || "New message"}`,
      text: [
        "New contact form submission from cacao site",
        "",
        `Name: ${name}`,
        `Email: ${email}`,
        `Submitted: ${submittedAt}`,
        "",
        "Message:",
        message,
      ].join("\n"),
    });

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Resend send failed:", err);
    return res.status(500).json({ error: "Unable to send message at the moment." });
  }
};
