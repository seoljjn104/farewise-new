import { normalizeEmail, makeCode, makeChallenge, sendOtpEmail, assertRateLimit } from "./_otp.js";

function sameOrigin(req) {
  const origin = req.headers?.origin;
  const host = req.headers?.["x-forwarded-host"] || req.headers?.host;
  if (!origin || !host) return true;
  try { return new URL(origin).host === host; } catch { return false; }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!sameOrigin(req)) return res.status(403).json({ error: "Forbidden." });
  try {
    const { email, purpose } = req.body || {};
    const normalized = normalizeEmail(email);
    if (!normalized || normalized.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return res.status(400).json({ error: "A valid email is required." });
    }
    if (purpose !== "signup" && purpose !== "reset") {
      return res.status(400).json({ error: "Invalid OTP purpose." });
    }
    await assertRateLimit(`send:${purpose}:${normalized}`, 5, 10 * 60 * 1000);
    await assertRateLimit(`send-ip:${purpose}:${req.headers?.["x-forwarded-for"] || "unknown"}`, 20, 10 * 60 * 1000);
    const code = makeCode();
    const challenge = await makeChallenge(normalized, purpose, code);
    await sendOtpEmail({ email: normalized, code, purpose });
    return res.status(200).json({ ok: true, challenge, email: normalized });
  } catch (err) {
    const status = err.statusCode || 500;
    if (err.retryAfterSec) res.setHeader("Retry-After", String(err.retryAfterSec));
    return res.status(status).json({ error: status === 500 ? "Could not send OTP." : (err.message || "Could not send OTP.") });
  }
}
