import { createClient } from "@supabase/supabase-js";
import { normalizeEmail, verifyProof } from "./_otp.js";

function getAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    const err = new Error("Signup is not configured on the server (missing Supabase service role settings).");
    err.statusCode = 500;
    throw err;
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const { email, password, proof, firstName, middleName, lastName } = req.body || {};
    const normalized = normalizeEmail(email);
    if (!normalized || !password || !proof || !firstName || !lastName) {
      return res.status(400).json({ error: "Missing signup data." });
    }
    if (String(password).length < 8) return res.status(400).json({ error: "Password must be at least 8 characters." });

    const payload = verifyProof(proof, normalized, "signup");
    if (!payload) return res.status(400).json({ error: "Signup verification expired or invalid. Please try again." });

    const admin = getAdmin();
    const fullName = [String(firstName).trim(), String(middleName || "").trim(), String(lastName).trim()].filter(Boolean).join(" ");

    // If user already exists, confirm email and update password/metadata.
    const { data: list, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listError) throw listError;
    const existing = (list?.users || []).find((u) => normalizeEmail(u.email) === normalized);

    if (existing) {
      const { error: updateError } = await admin.auth.admin.updateUserById(existing.id, {
        password: String(password),
        email_confirm: true,
        user_metadata: {
          ...(existing.user_metadata || {}),
          first_name: String(firstName).trim(),
          middle_name: String(middleName || "").trim() || null,
          last_name: String(lastName).trim(),
          full_name: fullName,
          email_verified_via_otp: true,
        },
      });
      if (updateError) throw updateError;
      return res.status(200).json({ ok: true, mode: "existing" });
    }

    const { error: createError } = await admin.auth.admin.createUser({
      email: normalized,
      password: String(password),
      email_confirm: true,
      user_metadata: {
        first_name: String(firstName).trim(),
        middle_name: String(middleName || "").trim() || null,
        last_name: String(lastName).trim(),
        full_name: fullName,
        email_verified_via_otp: true,
      },
    });
    if (createError) throw createError;

    return res.status(200).json({ ok: true, mode: "created" });
  } catch (err) {
    const msg = err?.message || "Could not create account.";
    // Common Supabase error when already registered
    if (/already|exists/i.test(msg)) return res.status(409).json({ error: "An account with this email already exists." });
    return res.status(err.statusCode || 500).json({ error: msg });
  }
}
