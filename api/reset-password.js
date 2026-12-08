import { createClient } from "@supabase/supabase-js";

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function getAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    const err = new Error("Password reset is not configured on the server (missing Supabase service role settings).");
    err.statusCode = 500;
    throw err;
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function verifyOtpWithService(email, otp) {
  const res = await fetch("https://otp-service-beta.vercel.app/api/otp/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, otp }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.message || data?.error || "Invalid or expired OTP code.");
    err.statusCode = 400;
    throw err;
  }
  return data;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const { email, password, otp } = req.body || {};
    const normalized = normalizeEmail(email);
    if (!normalized || !password || !otp) return res.status(400).json({ error: "Missing reset data." });
    if (String(password).length < 8) return res.status(400).json({ error: "Password must be at least 8 characters." });

    await verifyOtpWithService(normalized, String(otp).trim());

    const admin = getAdmin();
    const { data: list, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listError) throw listError;
    const user = (list?.users || []).find((u) => normalizeEmail(u.email) === normalized);
    if (!user) return res.status(404).json({ error: "No account found for this email." });

    const { error: updateError } = await admin.auth.admin.updateUserById(user.id, { password: String(password) });
    if (updateError) throw updateError;

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(err.statusCode || 500).json({ error: err.message || "Could not reset password." });
  }
}
