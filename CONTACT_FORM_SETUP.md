# Contact Form Email Setup (Resend)

The contact form uses `POST /api/contact` and sends to `cacaoonline@gmail.com` via Resend.

## Required environment variables

- `RESEND_API_KEY` (required)
- `CONTACT_FROM_EMAIL` (optional; defaults to `onboarding@resend.dev`)

## Phase 3 Anti-Bot Protection (Cloudflare Turnstile — optional auto-enable)

Phases 1 (honeypot, timing, origin, interaction) and 2 (gibberish name & Gmail dot-salting heuristics) are active automatically on all three forms (`/api/contact`, `/api/membership-registration`, `/api/parade-registration`).

To activate Phase 3 (Cloudflare Turnstile cryptographic verification) with zero code changes:

1. Create a free Turnstile widget in Cloudflare Dashboard for `cacaoonline.org` and `www.cacaoonline.org` (Widget Mode: **Managed** or **Invisible**).
2. In Vercel Project Settings -> Environment Variables, add:
   - `TURNSTILE_SITE_KEY`
   - `TURNSTILE_SECRET_KEY`
3. Redeploy the project. `/api/security-config` will automatically expose the site key and enable Turnstile verification on all three forms.

## Vercel setup

1. In Vercel Project Settings -> Environment Variables, add:
   - `RESEND_API_KEY`
   - `CONTACT_FROM_EMAIL` (recommended, from your verified sending domain)
2. Redeploy the project.

## Local testing

1. Start local static server:
   - `python3 -m http.server 8080`
2. In another shell, run Vercel dev so `/api/contact` works locally:
   - `vercel dev`
3. Open the local URL shown by `vercel dev` and submit the form.

## Notes

- Keep `type="email"` and client regex validation in the form; server validates again.
- If email fails in production, check Vercel Function logs for `/api/contact`.
