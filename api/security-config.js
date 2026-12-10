module.exports = function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  res.setHeader("Cache-Control", "public, max-age=300, s-maxage=300");

  const siteKey = (process.env.TURNSTILE_SITE_KEY || "").trim();
  const hasSecret = Boolean((process.env.TURNSTILE_SECRET_KEY || "").trim());

  return res.status(200).json({
    turnstileSiteKey: siteKey && hasSecret ? siteKey : null,
  });
};
