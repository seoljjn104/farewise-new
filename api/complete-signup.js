import { createClient } from "@supabase/supabase-js";
import { normalizeEmail, verifyProof, assertRateLimit } from "./_otp.js";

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
    const err = new Error("Signup is not configured on the server.");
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
    const { email, password, proof, firstName, middleName, lastName } = req.body || {};
    const normalized = normalizeEmail(email);
    if (!normalized || !password || !proof || !firstName || !lastName) {
      return res.status(400).json({ error: "Missing signup data." });
    }
    if (String(password).length < 8 || String(password).length > 128) return res.status(400).json({ error: "Password must be 8-128 characters." });
    const first = String(firstName).trim().slice(0, 60);
    const middle = String(middleName || "").trim().slice(0, 60);
    const last = String(lastName).trim().slice(0, 60);
    if (!first || !last) return res.status(400).json({ error: "Missing signup data." });
    await assertRateLimit(`signup:${normalized}`, 10, 10 * 60 * 1000);

    const payload = await verifyProof(proof, normalized, "signup");
    if (!payload) return res.status(400).json({ error: "Signup verification expired or invalid. Please try again." });

    const admin = getAdmin();
    const fullName = [first, middle, last].filter(Boolean).join(" ");

    const { data: list, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listError) throw listError;
    const existing = (list?.users || []).find((u) => normalizeEmail(u.email) === normalized);

    if (existing) {
      const { error: updateError } = await admin.auth.admin.updateUserById(existing.id, {
        password: String(password),
        email_confirm: true,
        user_metadata: {
          ...(existing.user_metadata || {}),
          first_name: first,
          middle_name: middle || null,
          last_name: last,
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
        first_name: first,
        middle_name: middle || null,
        last_name: last,
        full_name: fullName,
        email_verified_via_otp: true,
      },
    });
    if (createError) throw createError;

    return res.status(200).json({ ok: true, mode: "created" });
  } catch (err) {
    const msg = err?.message || "Could not create account.";
    if (/already|exists/i.test(msg)) return res.status(409).json({ error: "An account with this email already exists." });
    const status = err.statusCode || 500;
    if (err.retryAfterSec) res.setHeader("Retry-After", String(err.retryAfterSec));
    return res.status(status).json({ error: status === 500 ? "Could not create account." : msg });
  }
}
