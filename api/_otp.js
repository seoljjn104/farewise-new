import crypto from "node:crypto";

const CODE_TTL_MS = 10 * 60 * 1000;

function getSecret() {
  return process.env.OTP_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_URL || "farewise-dev-otp-secret-change-me";
}

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function makeCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function signPayload(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyPayload(token) {
  try {
    const [body, sig] = String(token || "").split(".");
    if (!body || !sig) return null;
    const expected = crypto.createHmac("sha256", getSecret()).update(body).digest("base64url");
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!payload || typeof payload !== "object") return null;
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function hashCode(email, purpose, code, exp) {
  return crypto.createHmac("sha256", getSecret()).update(`${normalizeEmail(email)}|${purpose}|${code}|${exp}`).digest("hex");
}

export async function sendOtpEmail({ email, code, purpose }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.OTP_FROM_EMAIL || "FareWise <onboarding@resend.dev>";
  if (!apiKey) {
    const err = new Error("OTP email service is not configured (missing RESEND_API_KEY).");
    err.statusCode = 500;
    throw err;
  }
  const subject = purpose === "signup" ? "Your FareWise verification code" : "Your FareWise password reset code";
  const action = purpose === "signup" ? "confirm your account" : "reset your password";
  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;line-height:1.6;color:#1a2321;max-width:560px;margin:0 auto;padding:24px">
      <h2 style="margin:0 0 12px;color:#0f766e;">FareWise</h2>
      <p style="margin:0 0 16px;">Use this 6-digit code to ${action}:</p>
      <div style="font-size:32px;font-weight:700;letter-spacing:8px;padding:16px 20px;background:#f0efeb;border-radius:12px;display:inline-block;margin:0 0 16px;">${code}</div>
      <p style="margin:0 0 8px;color:#5c6b68;font-size:14px;">This code expires in 10 minutes.</p>
      <p style="margin:0;color:#5c6b68;font-size:14px;">If you didn&apos;t request this, you can ignore this email.</p>
    </div>`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [email], subject, html, text: `Your FareWise verification code is ${code}. It expires in 10 minutes.` }),
  });
  if (!res.ok) {
    let detail = "";
    try {
      const data = await res.json();
      detail = data?.message || data?.error || data?.name || "";
    } catch {
      detail = await res.text().catch(() => "");
    }
    const hint = res.status === 403
      ? " Resend test mode only allows sending to your own Resend account email, or use a verified domain sender."
      : "";
    const err = new Error(`Failed to send OTP email (${res.status}). ${detail}${hint}`.trim());
    err.statusCode = res.status === 422 || res.status === 400 ? 400 : 502;
    throw err;
  }
}

export function makeChallenge(email, purpose, code) {
  const exp = Date.now() + CODE_TTL_MS;
  return signPayload({ email: normalizeEmail(email), purpose, codeHash: hashCode(email, purpose, code, exp), exp });
}

export function verifyChallenge(token, email, purpose, code) {
  const payload = verifyPayload(token);
  if (!payload) return { ok: false, error: "Code expired or invalid. Request a new one." };
  if (payload.purpose !== purpose) return { ok: false, error: "Invalid verification request." };
  if (normalizeEmail(payload.email) !== normalizeEmail(email)) return { ok: false, error: "Email does not match the verification request." };
  const expected = hashCode(email, purpose, String(code || "").trim(), payload.exp);
  if (payload.codeHash !== expected) return { ok: false, error: "Invalid code. Please try again." };
  return { ok: true, payload };
}

export function makeProof(email, purpose) {
  return signPayload({ email: normalizeEmail(email), purpose, kind: "proof", exp: Date.now() + 15 * 60 * 1000 });
}

export function verifyProof(token, email, purpose) {
  const payload = verifyPayload(token);
  if (!payload || payload.kind !== "proof") return null;
  if (payload.purpose !== purpose) return null;
  if (normalizeEmail(payload.email) !== normalizeEmail(email)) return null;
  return payload;
}
