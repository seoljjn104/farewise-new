import { normalizeEmail, makeCode, makeChallenge, sendOtpEmail } from "./_otp.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const { email, purpose } = req.body || {};
    const normalized = normalizeEmail(email);
    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return res.status(400).json({ error: "A valid email is required." });
    }
    if (purpose !== "signup" && purpose !== "reset") {
      return res.status(400).json({ error: "Invalid OTP purpose." });
    }
    const code = makeCode();
    const challenge = makeChallenge(normalized, purpose, code);
    await sendOtpEmail({ email: normalized, code, purpose });
    return res.status(200).json({ ok: true, challenge, email: normalized });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message || "Could not send OTP." });
  }
}
