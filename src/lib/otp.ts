export type OtpPurpose = "signup" | "reset";

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({} as any));
  if (!res.ok) {
    const msg = (data as { error?: string; message?: string }).error || (data as { error?: string; message?: string }).message || "Request failed.";
    const err = new Error(msg) as Error & { challenge?: string };
    if ((data as { challenge?: string }).challenge) err.challenge = (data as { challenge?: string }).challenge;
    throw err;
  }
  return data as T;
}

export async function sendOtp(email: string, purpose: OtpPurpose) {
  return postJson<{ ok: true; challenge: string; email: string }>("/api/send-otp", { email, purpose });
}

export async function verifyOtpCode(email: string, purpose: OtpPurpose, code: string, challenge: string) {
  return postJson<{ ok: true; proof: string; email: string }>("/api/verify-otp", { email, purpose, code, challenge });
}

export async function resetPasswordWithOtp(email: string, password: string, proof: string) {
  return postJson<{ ok: true }>("/api/reset-password", { email, password, proof });
}

export async function completeSignup(payload: {
  email: string;
  password: string;
  proof: string;
  firstName: string;
  middleName?: string;
  lastName: string;
}) {
  return postJson<{ ok: true }>("/api/complete-signup", payload);
}
