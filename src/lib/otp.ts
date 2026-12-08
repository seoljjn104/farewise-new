export type OtpPurpose = "signup" | "reset";

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || "Request failed.");
  return data as T;
}

export async function sendOtp(email: string, purpose: OtpPurpose) {
  return postJson<{ ok: true; challenge: string; email: string }>("/api/send-otp", { email, purpose });
}

export async function verifyOtpCode(email: string, purpose: OtpPurpose, code: string, challenge: string) {
  return postJson<{ ok: true; proof: string; email: string }>("/api/verify-otp", { email, purpose, code, challenge });
}

export async function resetPasswordWithProof(email: string, password: string, proof: string) {
  return postJson<{ ok: true }>("/api/reset-password", { email, password, proof });
}
