import { normalizeEmail, verifyChallenge, makeProof } from "./_otp.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const { email, purpose, code, challenge } = req.body || {};
    const normalized = normalizeEmail(email);
    if (!normalized || !code || !challenge) return res.status(400).json({ error: "Missing verification data." });
    if (purpose !== "signup" && purpose !== "reset") return res.status(400).json({ error: "Invalid OTP purpose." });
    const result = verifyChallenge(challenge, normalized, purpose, String(code).trim());
    if (!result.ok) return res.status(400).json({ error: result.error });
    const proof = makeProof(normalized, purpose);
    return res.status(200).json({ ok: true, proof, email: normalized });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message || "Could not verify OTP." });
  }
}
