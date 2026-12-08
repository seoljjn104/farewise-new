import { normalizeEmail, verifyChallenge, makeProof, assertRateLimit } from "./_otp.js";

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
    const { email, purpose, code, challenge } = req.body || {};
    const normalized = normalizeEmail(email);
    const codeStr = String(code || "").trim();
    if (!normalized || !codeStr || !challenge) return res.status(400).json({ error: "Missing verification data." });
    if (!/^\d{6}$/.test(codeStr)) return res.status(400).json({ error: "Invalid code format." });
    if (purpose !== "signup" && purpose !== "reset") return res.status(400).json({ error: "Invalid OTP purpose." });
    await assertRateLimit(`verify:${purpose}:${normalized}`, 20, 10 * 60 * 1000);
    const result = await verifyChallenge(challenge, normalized, purpose, codeStr);
    if (!result.ok) return res.status(400).json({ error: result.error, challenge: result.challenge });
    const proof = await makeProof(normalized, purpose);
    return res.status(200).json({ ok: true, proof, email: normalized });
  } catch (err) {
    const status = err.statusCode || 500;
    if (err.retryAfterSec) res.setHeader("Retry-After", String(err.retryAfterSec));
    return res.status(status).json({ error: status === 500 ? "Could not verify OTP." : (err.message || "Could not verify OTP.") });
  }
}
