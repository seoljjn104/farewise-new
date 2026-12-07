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
    <section className="otp-page" aria-labelledby="otp-heading">
      <div className="otp-wrap">
        <div className="otp-stack">
          {/* Brand mark */}
          <div className="otp-brand" aria-hidden="true">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 2v20M2 12h20" />
            </svg>
          </div>

          {/* Brand name */}
          <div className="otp-brand-name">FareWise</div>

          {/* Heading */}
          <h1 id="otp-heading" className="otp-heading">Enter verification code</h1>

          {/* Instruction paragraph */}
          <p className="otp-instruction">
            We sent a 6-digit code to your email. Open your inbox, copy the code, and enter it
            below to verify your identity and continue.
          </p>

          {/* Labeled field group */}
          <div className="otp-field-group">
            <label className="otp-field-label" htmlFor="otp-code">Enter verification code</label>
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
                  autoComplete="one-time-code"
                  className="otp-input"
                  disabled={loading}
                />
              ))}
            </form>
            <p id="otp-helper" className="otp-helper">
              {error ? <span className="otp-helper--error">{error}</span> : helperText}
            </p>
            <button type="submit" form="otp-form" className="otp-verify-btn" disabled={loading || code.length !== CODE_LENGTH}>
              <span className="otp-btn-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              </span>
              <span className="otp-btn-label">Verify</span>
            </button>
            {resending ? (
              <p className="otp-helper otp-helper--muted" style={{ marginTop: 8 }}>Resending…</p>
            ) : (
              <button
                type="button"
                className="otp-resend-btn"
                onClick={handleResend}
                disabled={resending}
              >
                Didn't receive it? Resend code
              </button>
            )}
          </div>

          <p className="otp-back">
            <button type="button" className="otp-back-btn" onClick={onBackToLogin}>
              ← Back to sign in
            </button>
          </p>
        </div>
      </div>
    </section>
  );
}
