import { createClient } from "@supabase/supabase-js";

const memRate = globalThis.__farewiseRate || new Map();
const memJti = globalThis.__farewiseJti || new Map();
globalThis.__farewiseRate = memRate;
globalThis.__farewiseJti = memJti;

function getAdmin() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function cleanupMem() {
  const now = Date.now();
  for (const [k, v] of memRate) if (!v || v.resetAt <= now) memRate.delete(k);
  for (const [k, v] of memJti) if (!v || v.expiresAt <= now) memJti.delete(k);
}

export async function consumeRateLimit(key, max, windowMs) {
  const now = Date.now();
  const admin = getAdmin();
  if (admin) {
    try {
      const { data: existing } = await admin.from("otp_rate_limits").select("key,count,reset_at").eq("key", key).maybeSingle();
      const resetAt = existing?.reset_at ? new Date(existing.reset_at).getTime() : 0;
      if (!existing || resetAt <= now) {
        const next = { key, count: 1, reset_at: new Date(now + windowMs).toISOString(), updated_at: new Date().toISOString() };
        const { error } = await admin.from("otp_rate_limits").upsert(next, { onConflict: "key" });
        if (error) throw error;
        return { ok: true, remaining: max - 1 };
      }
      if (Number(existing.count) >= max) {
        return { ok: false, retryAfterSec: Math.max(1, Math.ceil((resetAt - now) / 1000)) };
      }
      const { error } = await admin.from("otp_rate_limits").update({ count: Number(existing.count) + 1, updated_at: new Date().toISOString() }).eq("key", key);
      if (error) throw error;
      return { ok: true, remaining: max - (Number(existing.count) + 1) };
    } catch {
      // fall back to memory if table/policy unavailable
    }
  }

  cleanupMem();
  const entry = memRate.get(key);
  if (!entry || entry.resetAt <= now) {
    memRate.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: max - 1 };
  }
  if (entry.count >= max) return { ok: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  entry.count += 1;
  return { ok: true, remaining: max - entry.count };
}

export async function registerJti(jti, { purpose, email, expiresAt }) {
  if (!jti) return { ok: false };
  const now = Date.now();
  const admin = getAdmin();
  if (admin) {
    try {
      const { error } = await admin.from("otp_jti").insert({ jti, purpose, email, expires_at: new Date(expiresAt).toISOString() });
      if (error) {
        // unique violation => replay
        const msg = String(error.message || "").toLowerCase();
        if (msg.includes("duplicate") || msg.includes("unique")) return { ok: false, replay: true };
        throw error;
      }
      return { ok: true };
    } catch {
      // fall back
    }
  }
  cleanupMem();
  const existing = memJti.get(jti);
  if (existing && existing.expiresAt > now) return { ok: false, replay: true };
  memJti.set(jti, { purpose, email, expiresAt, usedAt: null });
  return { ok: true };
}

export async function consumeJti(jti, { purpose, email }) {
  if (!jti) return { ok: false };
  const now = Date.now();
  const admin = getAdmin();
  if (admin) {
    try {
      const { data, error: selErr } = await admin.from("otp_jti").select("jti,purpose,email,used_at,expires_at").eq("jti", jti).maybeSingle();
      if (selErr) throw selErr;
      if (!data) {
        // if token wasn't pre-registered, allow only by inserting as used (first use wins)
        const { error } = await admin.from("otp_jti").insert({ jti, purpose, email, expires_at: new Date(now + 15 * 60 * 1000).toISOString(), used_at: new Date().toISOString() });
        if (error) throw error;
        return { ok: true };
      }
      if (data.used_at) return { ok: false, replay: true };
      if (new Date(data.expires_at).getTime() <= now) return { ok: false, expired: true };
      if (data.purpose !== purpose || String(data.email).toLowerCase() !== String(email).toLowerCase()) return { ok: false };
      const { data: upd, error } = await admin.from("otp_jti").update({ used_at: new Date().toISOString() }).eq("jti", jti).is("used_at", null).select("jti");
      if (error) throw error;
      if (!upd || upd.length === 0) return { ok: false, replay: true };
      return { ok: true };
    } catch {
      // fall back
    }
  }
  cleanupMem();
  const existing = memJti.get(jti);
  if (!existing) {
    memJti.set(jti, { purpose, email, expiresAt: now + 15 * 60 * 1000, usedAt: now });
    return { ok: true };
  }
  if (existing.usedAt) return { ok: false, replay: true };
  if (existing.expiresAt <= now) return { ok: false, expired: true };
  if (existing.purpose !== purpose || String(existing.email).toLowerCase() !== String(email).toLowerCase()) return { ok: false };
  existing.usedAt = now;
  return { ok: true };
}
