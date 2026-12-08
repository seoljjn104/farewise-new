# Security notes (FareWise)

## Secrets / operations
- Never commit secrets. Use Vercel environment variables for all server secrets.
- Rotate any credentials that were exposed in chat/logs (Gmail app password, Supabase keys, any third-party API keys).
- Use a strong random `OTP_SECRET` (32+ bytes).
- Keep `SUPABASE_SERVICE_ROLE_KEY` server-only (never `VITE_*`).

## OTP/auth hardening
- OTP send/verify/reset/signup endpoints use same-origin checks, basic rate limits, attempt limits, short-lived signed tokens, and one-time JTI consumption (durable when Supabase security tables are present; in-memory fallback otherwise).
- Responses use `Cache-Control: no-store` and avoid leaking internal errors.

## Supabase (manual verification required)
- Apply `supabase/migrations/20260408_farewise_security.sql` in the FareWise Supabase project.
- Confirm RLS is enabled on `trips` and `budgets` and policies restrict rows to `auth.uid() = user_id`.
- Confirm Auth redirect URLs/password settings and disable unused providers.
- Consider enabling leaked-password protection and reviewing auth email templates.

## Monitoring
- Monitor OTP send volume and 429/400 spikes in Vercel logs.
- Alert on unusual password-reset/signup completion bursts.

## Residual risks
- In-memory fallback rate limiting/JTI is not durable across serverless instances when security tables are unavailable.
- For stronger anti-abuse, use a dedicated durable store (Upstash Redis/Vercel KV/WAF).
