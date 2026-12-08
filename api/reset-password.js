import { createClient } from "@supabase/supabase-js";
import { normalizeEmail, verifyProof, consumeProofJti, assertRateLimit } from "./_otp.js";

function sameOrigin(req) {
  const origin = req.headers?.origin;
  const host = req.headers?.["x-forwarded-host"] || req.headers?.host;
  if (!origin || !host) return true;
  try { return new URL(origin).host === host; } catch { return false; }
}

function getAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    const err = new Error("Password reset is not configured on the server.");
    err.statusCode = 500;
    throw err;
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!sameOrigin(req)) return res.status(403).json({ error: "Forbidden." });
  try {
    const { email, password, proof } = req.body || {};
    const normalized = normalizeEmail(email);
    if (!normalized || !password || !proof) return res.status(400).json({ error: "Missing reset data." });
    if (String(password).length < 8 || String(password).length > 128) return res.status(400).json({ error: "Password must be 8-128 characters." });
    await assertRateLimit(`reset:${normalized}`, 10, 10 * 60 * 1000);

    const payload = await verifyProof(proof, normalized, "reset", { consume: false });
    if (!payload) return res.status(400).json({ error: "Reset verification expired or invalid. Please try again." });

    const admin = getAdmin();
    const { data: list, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listError) throw listError;
    const user = (list?.users || []).find((u) => normalizeEmail(u.email) === normalized);
    if (!user) return res.status(404).json({ error: "No account found for this email." });

    const { error: updateError } = await admin.auth.admin.updateUserById(user.id, { password: String(password) });
    if (updateError) throw updateError;

    await consumeProofJti(proof, normalized, "reset");
    return res.status(200).json({ ok: true });
  } catch (err) {
    const status = err.statusCode || 500;
    if (err.retryAfterSec) res.setHeader("Retry-After", String(err.retryAfterSec));
    return res.status(status).json({ error: status === 500 ? "Could not reset password." : (err.message || "Could not reset password.") });
  }
}
