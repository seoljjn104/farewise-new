"use client";

import { useCallback, useRef, useState, type ChangeEvent, type ClipboardEvent, type FocusEvent, type KeyboardEvent } from "react";
import { supabase } from "../../lib/supabase";

const CODE_LENGTH = 6;

/**
 * OTP confirmation page.
 *
 * One centered vertical stack on a full-width section background, vertically
 * centered within the viewport height. Matches the FareWise design tokens
 * (teal accent, DM Sans, zinc/stone neutrals) so it feels like part of the
 * app, not a pasted-on template.
 *
 * Break-ui robustness handled in the input row:
 *   - paste of 6 digits distributes across fields
 *   - non-digits rejected, max 1 char per field
 *   - auto-advance on entry; backspace moves focus back
 *   - focus ring on the focused field
 *   - long helper email wraps instead of overflowing
 */
export function OTPVerify(props: {
  email: string;
  onVerified: (code: string) => void;
  onBackToLogin: () => void;
  loading?: boolean;
  purpose?: "signup" | "email";
}) {
  const { email, onVerified, onBackToLogin, loading = false, purpose = "email" } = props;
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState(email);
  const [resending, setResending] = useState(false);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  const mask = (value: string) => value.replace(/\D/g, "").slice(0, CODE_LENGTH);

  const setValue = useCallback((next: string) => {
    setCode(mask(next));
    setError("");
  }, []);

  // Handle paste: distribute up to 6 digits across the fields.
  const handlePaste = useCallback(
    (e: ClipboardEvent<HTMLInputElement>, index: number) => {
      e.preventDefault();
      const pasted = (e.clipboardData?.getData("text") ?? "").replace(/\D/g, "").slice(0, CODE_LENGTH);
      if (!pasted) return;
      const distributed = mask(pasted);
      setCode(distributed);
      setError("");
      // Focus the field after the last pasted digit.
      const nextIndex = Math.min(index + distributed.length, CODE_LENGTH - 1);
      requestAnimationFrame(() => inputs.current[nextIndex]?.focus());
    },
    [],
  );

  const handleChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>, index: number) => {
      const value = mask(e.target.value);
      e.target.value = value;
      setCode((prev) => {
        const chars = prev.split("");
        chars[index] = value.charAt(0) || "";
        return chars.join("");
      });
      setError("");
      if (value.length === 1 && index < CODE_LENGTH - 1) {
        requestAnimationFrame(() => inputs.current[index + 1]?.focus());
      }
    },
    [],
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>, index: number) => {
      if (e.key === "Backspace") {
        const target = e.currentTarget;
        if (target.value === "" && index > 0) {
          e.preventDefault();
          requestAnimationFrame(() => inputs.current[index - 1]?.focus());
        }
      }
      if (e.key === "ArrowLeft" && index > 0) {
        e.preventDefault();
        requestAnimationFrame(() => inputs.current[index - 1]?.focus());
      }
      if (e.key === "ArrowRight" && index < CODE_LENGTH - 1) {
        e.preventDefault();
        requestAnimationFrame(() => inputs.current[index + 1]?.focus());
      }
    },
    [],
  );

  const handleFocus = useCallback((index: number) => {
    // Select content on focus so retyping replaces the digit cleanly.
    requestAnimationFrame(() => inputs.current[index]?.select());
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (code.length !== CODE_LENGTH) {
        setError("Please enter all 6 digits.");
        return;
      }
      try {
        // Verify the email OTP with Supabase. "signup" confirms a new account;
        // "email" completes the signInWithOtp (forgot-password / magic-code) flow.
        const { error } = await supabase.auth.verifyOtp({
          type: purpose,
          email: sentTo,
          token: code,
        });
        if (error) throw error;
        onVerified(code);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Invalid or expired code. Request a new one.",
        );
        // Clear the code so the user can re-enter.
        setCode("");
        inputs.current[0]?.focus();
      }
    },
    [code, sentTo, onVerified],
  );

  const handleResend = useCallback(async () => {
    setError("");
    setResending(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({ email: sentTo });
      if (error) throw error;
      setResending(false);
    } catch (err) {
      setResending(false);
      setError(
        err instanceof Error ? err.message : "Could not resend code. Try again later.",
      );
    }
  }, [sentTo]);

  const helperText = `A 6-digit code was sent to ${sentTo}. It expires in a few minutes.`;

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
            <h1 id="otp-heading">Enter verification code</h1>
            <p>We sent a 6-digit code to <strong className="auth-email-wrap">{sentTo}</strong>. Enter it below to continue.</p>
          </div>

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
                    disabled={loading}
                    aria-label={`Digit ${i + 1}`}
                  />
                ))}
              </form>
              <p id="otp-helper" className={"auth-helper-text " + (error ? "error" : "")}>
                {error ? error : `The code expires in a few minutes. Check spam if you don't see it.`}
              </p>
            </div>

            <button type="submit" form="otp-form" className="auth-submit" disabled={loading || code.length !== CODE_LENGTH}>
              {loading ? "Verifying..." : "Verify code"}
            </button>

            <button type="button" className="auth-link auth-link-center" onClick={handleResend} disabled={resending}>
              {resending ? "Resending..." : "Didn't receive it? Resend code"}
            </button>
          </div>

          <p className="auth-helper" style={{ marginTop: 18 }}>
            <button type="button" className="auth-link" onClick={onBackToLogin}>Back to sign in</button>
          </p>
        </div>
      </div>
    </section>
  );
}
