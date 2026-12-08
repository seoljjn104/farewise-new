import { useCallback, useRef, useState, type ChangeEvent, type ClipboardEvent, type KeyboardEvent } from "react";
import { sendOtp, verifyOtpCode, type OtpPurpose } from "../../lib/otp";

const CODE_LENGTH = 6;

export function OTPVerify(props: {
  email: string;
  purpose: OtpPurpose;
  challenge: string;
  onVerified: (proof: string) => Promise<"signup-success" | "ok" | void>;
  onBackToLogin: () => void;
  loading?: boolean;
}) {
  const { email, purpose, challenge: initialChallenge, onVerified, onBackToLogin, loading = false } = props;
  const [challenge, setChallenge] = useState(initialChallenge);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [resending, setResending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  const mask = (value: string) => value.replace(/\D/g, "").slice(0, CODE_LENGTH);

  const handlePaste = useCallback((e: ClipboardEvent<HTMLInputElement>, index: number) => {
    e.preventDefault();
    const pasted = (e.clipboardData?.getData("text") ?? "").replace(/\D/g, "").slice(0, CODE_LENGTH);
    if (!pasted) return;
    setCode(pasted);
    setError("");
    requestAnimationFrame(() => inputs.current[Math.min(index + pasted.length, CODE_LENGTH - 1)]?.focus());
  }, []);

  const handleChange = useCallback((e: ChangeEvent<HTMLInputElement>, index: number) => {
    const value = mask(e.target.value);
    e.target.value = value;
    setCode((prev) => {
      const chars = prev.padEnd(CODE_LENGTH, " ").slice(0, CODE_LENGTH).split("");
      chars[index] = value.charAt(0) || "";
      return chars.join("").replace(/\s/g, "");
    });
    setError("");
    if (value.length === 1 && index < CODE_LENGTH - 1) requestAnimationFrame(() => inputs.current[index + 1]?.focus());
  }, []);

  const handleKeyDown = useCallback((e: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace" && e.currentTarget.value === "" && index > 0) {
      e.preventDefault();
      requestAnimationFrame(() => inputs.current[index - 1]?.focus());
    }
    if (e.key === "ArrowLeft" && index > 0) { e.preventDefault(); requestAnimationFrame(() => inputs.current[index - 1]?.focus()); }
    if (e.key === "ArrowRight" && index < CODE_LENGTH - 1) { e.preventDefault(); requestAnimationFrame(() => inputs.current[index + 1]?.focus()); }
  }, []);

  const handleFocus = useCallback((index: number) => { requestAnimationFrame(() => inputs.current[index]?.select()); }, []);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== CODE_LENGTH) { setError("Please enter all 6 digits."); return; }
    setVerifying(true);
    setError("");
    try {
      const res = await verifyOtpCode(email, purpose, code, challenge);
      const result = await onVerified(res.proof);
      if (result === "signup-success") {
        setSignupSuccess(true);
        return;
      }
    } catch (err: any) {
      if (err?.challenge) setChallenge(err.challenge);
      setError(err instanceof Error ? err.message : "Invalid or expired code. Request a new one.");
      setCode("");
      inputs.current[0]?.focus();
    } finally {
      setVerifying(false);
    }
  }, [code, email, purpose, challenge, onVerified]);

  const handleResend = useCallback(async () => {
    setError("");
    setResending(true);
    try {
      const res = await sendOtp(email, purpose);
      setChallenge(res.challenge);
      setCode("");
      inputs.current[0]?.focus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend code. Try again later.");
    } finally {
      setResending(false);
    }
  }, [email, purpose]);

  return (
    <section className="auth-page" aria-labelledby="otp-heading">
      <div className="auth-page-bg" aria-hidden="true" />
      <div className="auth-page-stack">
        <div className="auth-brand" aria-label="FareWise">
          <span className="auth-brand-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="6" r="2" /><circle cx="18" cy="18" r="2" /><path d="M8 6h7a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h7" /></svg>
          </span>
          <span className="auth-brand-name">FareWise</span>
        </div>

        <div className="auth-card auth-card--page">
          <div className="auth-card-head">
            {signupSuccess ? (
              <>
                <div style={{ width: 56, height: 56, borderRadius: 16, background: "#e6f4f2", color: "#0f766e", display: "grid", placeItems: "center", margin: "0 auto 16px" }} aria-hidden="true">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                </div>
                <h1 id="otp-heading">Account sign up successful</h1>
                <p>Your FareWise account has been created. You can now sign in with your email and password.</p>
              </>
            ) : (
              <>
                <h1 id="otp-heading">Enter verification code</h1>
                <p>We sent a 6-digit code to <strong className="auth-email-wrap">{email}</strong>. Enter it below to continue.</p>
              </>
            )}
          </div>

          {signupSuccess ? (
            <div className="auth-form">
              <button type="button" className="auth-submit" onClick={onBackToLogin}>Go to sign in</button>
            </div>
          ) : (
            <div className="auth-form">
              <div className="auth-field">
                <label className="auth-field-label" htmlFor="otp-input-0">Verification code <span className="auth-req">*</span></label>
                <form id="otp-form" className="otp-inputs" onSubmit={handleSubmit} aria-describedby="otp-helper">
                  {[...Array(CODE_LENGTH)].map((_, i) => (
                    <input
                      key={i}
                      id={`otp-input-${i}`}
                      ref={(el) => (inputs.current[i] = el ?? null)}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      value={code[i] || ""}
                      onChange={(e) => handleChange(e, i)}
                      onKeyDown={(e) => handleKeyDown(e, i)}
                      onFocus={() => handleFocus(i)}
                      onPaste={(e) => handlePaste(e, i)}
                      autoComplete={i === 0 ? "one-time-code" : "off"}
                      className="otp-input"
                      disabled={loading || verifying}
                      aria-label={`Digit ${i + 1}`}
                    />
                  ))}
                </form>
                <p id="otp-helper" className={"auth-helper-text " + (error ? "error" : "")}>
                  {error ? error : "Check your email inbox/spam for the code."}
                </p>
              </div>

              <button type="submit" form="otp-form" className="auth-submit" disabled={loading || verifying || code.length !== CODE_LENGTH}>
                {verifying ? "Verifying..." : "Verify code"}
              </button>

              <button type="button" className="auth-link auth-link-center" onClick={handleResend} disabled={resending || verifying}>
                {resending ? "Resending..." : "Didn't receive it? Resend code"}
              </button>

              <p className="auth-helper" style={{ marginTop: 18 }}>
                <button type="button" className="auth-link" onClick={onBackToLogin}>Back to sign in</button>
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
