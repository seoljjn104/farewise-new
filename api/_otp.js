import crypto from "node:crypto";
import nodemailer from "nodemailer";
import { consumeRateLimit, consumeJti, registerJti } from "./_store.js";

const CODE_TTL_MS = 10 * 60 * 1000;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_VERIFY_ATTEMPTS = 8;

function getSecret() {
  const secret = process.env.OTP_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) {
    const err = new Error("OTP service is not configured.");
    err.statusCode = 500;
    throw err;
  }
  return secret;
}

export async function assertRateLimit(key, max = 5, windowMs = WINDOW_MS) {
  const result = await consumeRateLimit(key, max, windowMs);
  if (!result.ok) {
    const err = new Error("Too many attempts. Please wait a few minutes and try again.");
    err.statusCode = 429;
    err.retryAfterSec = result.retryAfterSec || 60;
    throw err;
  }
}

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function makeCode() {
  return String(crypto.randomInt(100000, 1000000));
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

function getTransport() {
  const user = process.env.GMAIL_USER || process.env.SMTP_USER;
  const pass = process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS;
  if (!user || !pass) {
    const err = new Error("OTP email service is not configured.");
    err.statusCode = 500;
    throw err;
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE || "true") !== "false",
    auth: { user, pass },
  });
}

export async function sendOtpEmail({ email, code, purpose }) {
  const from = process.env.OTP_FROM_EMAIL || process.env.GMAIL_USER || process.env.SMTP_USER;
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
  const transporter = getTransport();
  await transporter.sendMail({
    from: `FareWise <${from}>`,
    to: email,
    subject,
    html,
    text: `Your FareWise verification code is ${code}. It expires in 10 minutes.`,
  });
}

export async function makeChallenge(email, purpose, code) {
  const exp = Date.now() + CODE_TTL_MS;
  const jti = crypto.randomUUID();
  const payload = {
    jti,
    email: normalizeEmail(email),
    purpose,
    codeHash: hashCode(email, purpose, code, exp),
    exp,
    attempts: 0,
    maxAttempts: MAX_VERIFY_ATTEMPTS,
  };
  await registerJti(jti, { purpose, email: normalizeEmail(email), expiresAt: exp });
  return signPayload(payload);
}

export async function verifyChallenge(token, email, purpose, code) {
  const payload = verifyPayload(token);
  if (!payload) return { ok: false, error: "Code expired or invalid. Request a new one." };
  if (payload.purpose !== purpose) return { ok: false, error: "Invalid verification request." };
  if (normalizeEmail(payload.email) !== normalizeEmail(email)) return { ok: false, error: "Email does not match the verification request." };
  const attempts = Number(payload.attempts || 0);
  const maxAttempts = Number(payload.maxAttempts || MAX_VERIFY_ATTEMPTS);
  if (attempts >= maxAttempts) return { ok: false, error: "Too many invalid attempts. Request a new code." };
  const expected = hashCode(email, purpose, String(code || "").trim(), payload.exp);
  if (payload.codeHash !== expected) {
    const nextChallenge = signPayload({ ...payload, attempts: attempts + 1 });
    return { ok: false, error: "Invalid code. Please try again.", challenge: nextChallenge };
  }
  const used = await consumeJti(payload.jti, { purpose, email: normalizeEmail(email) });
  if (!used.ok) return { ok: false, error: "Code expired or already used. Request a new one." };
  return { ok: true, payload };
}

export async function makeProof(email, purpose) {
  const exp = Date.now() + 15 * 60 * 1000;
  const jti = crypto.randomUUID();
  const payload = { jti, email: normalizeEmail(email), purpose, kind: "proof", exp };
  await registerJti(jti, { purpose, email: normalizeEmail(email), expiresAt: exp });
  return signPayload(payload);
}

export async function verifyProof(token, email, purpose, { consume = true } = {}) {
  const payload = verifyPayload(token);
  if (!payload || payload.kind !== "proof") return null;
  if (payload.purpose !== purpose) return null;
  if (normalizeEmail(payload.email) !== normalizeEmail(email)) return null;
  if (consume) {
    const used = await consumeJti(payload.jti, { purpose, email: normalizeEmail(email) });
    if (!used.ok) return null;
  }
  return payload;
}

export async function consumeProofJti(token, email, purpose) {
  const payload = verifyPayload(token);
  if (!payload || payload.kind !== "proof") return { ok: false };
  if (payload.purpose !== purpose) return { ok: false };
  if (normalizeEmail(payload.email) !== normalizeEmail(email)) return { ok: false };
  return consumeJti(payload.jti, { purpose, email: normalizeEmail(email) });
}
