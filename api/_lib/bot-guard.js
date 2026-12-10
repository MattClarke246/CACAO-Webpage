const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[\d\s\-()+.]{7,20}$/;

const ALLOWED_HOSTS = new Set([
  "cacaoonline.org",
  "www.cacaoonline.org",
  "cacao-webpage.vercel.app",
  "localhost",
  "127.0.0.1",
]);

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 3; // max 3 submissions per minute per IP per endpoint
const MIN_SUBMIT_MS = 2_000; // humans take at least 2 seconds to open & submit a form
const MAX_SUBMIT_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_CLOCK_SKEW_MS = 60_000;

const rateLimitMap = new Map();

function stripHtml(str) {
  return String(str).replace(/<[^>]*>/g, "");
}

function sanitizeSingleLine(str, maxLen) {
  return stripHtml(String(str || ""))
    .replace(/[\r\n]+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function sanitizeMultiLine(str, maxLen) {
  return stripHtml(String(str || ""))
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, maxLen);
}

function parseBody(req) {
  if (!req || !req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch (_err) {
      return {};
    }
  }
  return req.body;
}

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) {
    return realIp.trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function isRateLimited(ip, endpoint) {
  const now = Date.now();
  const key = `${endpoint}:${ip}`;

  if (rateLimitMap.size > 500) {
    for (const [k, v] of rateLimitMap.entries()) {
      if (now - v.windowStart > RATE_LIMIT_WINDOW_MS) {
        rateLimitMap.delete(k);
      }
    }
  }

  const record = rateLimitMap.get(key);
  if (!record || now - record.windowStart > RATE_LIMIT_WINDOW_MS) {
    rateLimitMap.set(key, { windowStart: now, count: 1 });
    return false;
  }

  record.count += 1;
  return record.count > RATE_LIMIT_MAX;
}

function extractHost(urlString) {
  if (!urlString || typeof urlString !== "string") return "";
  try {
    return new URL(urlString).hostname.toLowerCase();
  } catch (_err) {
    return "";
  }
}

function isAllowedOrigin(req) {
  const originHost = extractHost(req.headers.origin);
  const refererHost = extractHost(req.headers.referer);
  const sourceHost = originHost || refererHost;

  if (!sourceHost) return false;

  const reqHost = String(req.headers.host || "")
    .split(":")[0]
    .toLowerCase();

  if (reqHost && sourceHost === reqHost) return true;
  if (ALLOWED_HOSTS.has(sourceHost)) return true;

  // Allow Vercel preview deployments for this project
  if (sourceHost.endsWith(".vercel.app") && sourceHost.includes("cacao")) {
    return true;
  }

  return false;
}

// =============================================================
// PHASE 1: Invisible Behavioral Traps (Honeypot + Timing)
// =============================================================
function checkPhase1Traps(body) {
  // 1a. Honeypot fields (static HTML trap + legacy website_url trap)
  const hpCompany = String(body.company_website || "").trim();
  const hpWebsite = String(body.website_url || "").trim();
  if (hpCompany.length > 0 || hpWebsite.length > 0) {
    return { blocked: true, reason: "honeypot_filled" };
  }

  // 1b. Form open/load timestamp check
  const loadedAt = Number(body._formLoadedAt);
  if (!Number.isFinite(loadedAt) || loadedAt <= 0) {
    return { blocked: true, reason: "missing_form_timestamp" };
  }

  const elapsed = Date.now() - loadedAt;
  if (elapsed < -MAX_CLOCK_SKEW_MS) {
    return { blocked: true, reason: "future_form_timestamp" };
  }
  if (elapsed < MIN_SUBMIT_MS) {
    return { blocked: true, reason: `submitted_too_fast_${elapsed}ms` };
  }
  if (elapsed > MAX_SUBMIT_AGE_MS) {
    return { blocked: true, reason: "stale_form_timestamp" };
  }

  // 1c. Human interaction signal (focus, typing, or pointer activity)
  if (body._interacted !== true) {
    return { blocked: true, reason: "no_human_interaction" };
  }

  return { blocked: false };
}

// =============================================================
// PHASE 2: Server-Side Heuristic & Content Filtering
// =============================================================
function isGibberishName(rawName) {
  const name = String(rawName || "").trim();
  if (!name) return false;

  // Reject 5+ identical consecutive characters (e.g. "aaaaaa")
  if (/(.)\1{4,}/i.test(name)) {
    return true;
  }

  const tokens = name.split(/[\s\-'.]+/).filter(Boolean);
  for (const token of tokens) {
    // Reject absurdly long single unbroken tokens (e.g. 30-char random strings)
    if (token.length > 28) {
      return true;
    }

    // Only inspect alphabetic tokens for case-chaos & consonant heuristics
    const lettersOnly = token.replace(/[^A-Za-z]/g, "");
    if (!lettersOnly) continue;

    // Count internal lowercase -> UPPERCASE transitions (e.g. "vyH", "nbG", "rkA")
    // Real names like McDonald / DeAndre / LaToya have 1; DeLaCruz has 2.
    // Random bot strings like "SvyHnbGxerrkALnwUT" have 4-10+.
    const lowerToUpperMatches = lettersOnly.match(/[a-z][A-Z]/g) || [];
    const upperMatches = lettersOnly.match(/[A-Z]/g) || [];
    const lowerMatches = lettersOnly.match(/[a-z]/g) || [];

    if (lowerToUpperMatches.length >= 3) {
      return true;
    }

    if (
      lowerToUpperMatches.length >= 2 &&
      lettersOnly.length >= 12 &&
      upperMatches.length >= 4 &&
      lowerMatches.length >= 4
    ) {
      return true;
    }

    // Reject 6+ consecutive consonants (treating y as a vowel for safety)
    if (/[bcdfghjklmnpqrstvwxz]{6,}/i.test(lettersOnly)) {
      return true;
    }

    // Reject long tokens (10+ letters) with zero vowels
    if (lettersOnly.length >= 10 && !/[aeiouy]/i.test(lettersOnly)) {
      return true;
    }
  }

  return false;
}

function isSuspiciousEmail(rawEmail) {
  const email = String(rawEmail || "").trim().toLowerCase();
  if (!email) return false;

  // Header injection attempt
  if (/[\r\n]/.test(email)) return true;

  const atIndex = email.lastIndexOf("@");
  if (atIndex <= 0) return false;

  const localPart = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);

  // Consecutive dots or leading/trailing dots in local part
  if (localPart.startsWith(".") || localPart.endsWith(".") || localPart.includes("..")) {
    return true;
  }

  // Gmail / Googlemail dot-salting bot pattern (e.g. c.h.r.i.sti.n.e.w.heeler.ad.8qy.b@gmail.com)
  if (domain === "gmail.com" || domain === "googlemail.com") {
    const dotCount = (localPart.match(/\./g) || []).length;
    if (dotCount >= 5) {
      return true;
    }
  }

  return false;
}

function isSpamMessage(rawMessage) {
  const message = String(rawMessage || "").trim();
  if (!message) return false;

  // Excessive links in a single contact message
  const urlMatches = message.match(/(?:https?:\/\/|www\.)\S+/gi) || [];
  if (urlMatches.length >= 4) {
    return true;
  }

  // Single unbroken random mixed-case gibberish token as entire message
  if (!/\s/.test(message) && message.length >= 16 && isGibberishName(message)) {
    return true;
  }

  return false;
}

function checkPhase2Heuristics({ names = [], email = "", message = "" }) {
  for (const name of names) {
    if (name && isGibberishName(name)) {
      return { blocked: true, reason: "gibberish_name" };
    }
  }

  if (email && isSuspiciousEmail(email)) {
    return { blocked: true, reason: "suspicious_email_pattern" };
  }

  if (message && isSpamMessage(message)) {
    return { blocked: true, reason: "spam_message_content" };
  }

  return { blocked: false };
}

// =============================================================
// PHASE 3: Cloudflare Turnstile Verification (Auto-Active when configured)
// =============================================================
async function verifyTurnstile(token, ip) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return { enabled: false, ok: true };
  }

  if (!token || typeof token !== "string" || token.trim().length < 10) {
    return { enabled: true, ok: false, reason: "missing_turnstile_token" };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const params = new URLSearchParams();
    params.append("secret", secret);
    params.append("response", token.trim());
    if (ip && ip !== "unknown") {
      params.append("remoteip", ip);
    }

    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params.toString(),
        signal: controller.signal,
      }
    );

    const data = await response.json();
    if (!data || !data.success) {
      return {
        enabled: true,
        ok: false,
        reason: `turnstile_failed:${(data && data["error-codes"] || []).join(",")}`,
      };
    }

    return { enabled: true, ok: true };
  } catch (err) {
    console.error("[bot-guard] Turnstile verification error:", err.message);
    return { enabled: true, ok: false, reason: "turnstile_network_error" };
  } finally {
    clearTimeout(timeout);
  }
}

// =============================================================
// Unified Request Guard Orchestrator
// =============================================================
async function runRequestPreChecks(req, res, endpoint) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ error: "Method not allowed" });
    return { ok: false };
  }

  // Reject oversized payloads (> 10 KB)
  const contentLength = parseInt(req.headers["content-length"] || "0", 10);
  if (contentLength > 10240) {
    res.status(413).json({ error: "Payload too large." });
    return { ok: false };
  }

  // Require JSON content type
  const contentType = String(req.headers["content-type"] || "").toLowerCase();
  if (!contentType.includes("application/json")) {
    res.status(415).json({ error: "Unsupported content type." });
    return { ok: false };
  }

  // Strict Origin / Referer enforcement
  if (!isAllowedOrigin(req)) {
    console.warn(`[bot-guard] blocked endpoint=${endpoint} phase=1 reason=invalid_origin origin=${req.headers.origin || "none"}`);
    res.status(403).json({ error: "Request origin not allowed." });
    return { ok: false };
  }

  // Server-side rate limiting
  const ip = getClientIp(req);
  if (isRateLimited(ip, endpoint)) {
    res.status(429).json({ error: "Too many submissions. Please wait a minute." });
    return { ok: false };
  }

  const body = parseBody(req);
  return { ok: true, body, ip };
}

async function runBotProtection(res, { endpoint, body, ip, names = [], email = "", message = "" }) {
  // Phase 1: Honeypot, timing, interaction
  const phase1 = checkPhase1Traps(body);
  if (phase1.blocked) {
    console.warn(`[bot-guard] silent-drop endpoint=${endpoint} phase=1 reason=${phase1.reason} ip=${ip}`);
    res.status(200).json({ ok: true });
    return false;
  }

  // Phase 2: Gibberish names, Gmail dot-salting, spam links
  const phase2 = checkPhase2Heuristics({ names, email, message });
  if (phase2.blocked) {
    console.warn(`[bot-guard] silent-drop endpoint=${endpoint} phase=2 reason=${phase2.reason} ip=${ip}`);
    res.status(200).json({ ok: true });
    return false;
  }

  // Phase 3: Cloudflare Turnstile cryptographic verification (when configured)
  const phase3 = await verifyTurnstile(body.turnstileToken, ip);
  if (phase3.enabled && !phase3.ok) {
    console.warn(`[bot-guard] rejected endpoint=${endpoint} phase=3 reason=${phase3.reason} ip=${ip}`);
    res.status(403).json({ error: "Security verification failed. Please refresh and try again." });
    return false;
  }

  return true;
}

module.exports = {
  EMAIL_REGEX,
  PHONE_REGEX,
  stripHtml,
  sanitizeSingleLine,
  sanitizeMultiLine,
  parseBody,
  getClientIp,
  isAllowedOrigin,
  isRateLimited,
  checkPhase1Traps,
  isGibberishName,
  isSuspiciousEmail,
  isSpamMessage,
  checkPhase2Heuristics,
  verifyTurnstile,
  runRequestPreChecks,
  runBotProtection,
};
