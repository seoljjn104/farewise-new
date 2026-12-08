export type OtpPurpose = "signup" | "reset";

const OTP_API = "https://otp-service-beta.vercel.app/api/otp";

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data as { message?: string; error?: string }).message || (data as { message?: string; error?: string }).error || "Request failed.";
    throw new Error(msg);
  }
  return data as T;
}

export async function sendOtp(email: string, purpose: OtpPurpose) {
  await postJson(`${OTP_API}/generate`, {
    email,
    type: "numeric",
    organization: "FareWise",
    subject: purpose === "signup" ? "FareWise account verification code" : "FareWise password reset code",
  });
  return { ok: true as const, email };
}

export async function verifyOtpCode(email: string, _purpose: OtpPurpose, code: string) {
  await postJson(`${OTP_API}/verify`, { email, otp: code });
  return { ok: true as const, code, email };
}

export async function resetPasswordWithOtp(email: string, password: string, otp: string) {
  return postJson<{ ok: true }>("/api/reset-password", { email, password, otp });
}
