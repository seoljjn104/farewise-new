"use client";

import { useState, useCallback } from "react";
import { supabase } from "../../lib/supabase";

/**
 * Forgot password step 1: enter email, we send a 6-digit OTP, then hand off to
 * the OTP confirmation page (OTPVerify).
 */
export function ForgotPassword(props: {
  onOtpSent: (email: string) => void;
  onBackToLogin: () => void;
  loading?: boolean;
}) {
  const { onOtpSent, onBackToLogin, loading = false } = props;
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError("");
      if (!email.trim()) {
        setError("Email is required.");
        return;
      }
      try {
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
        });
        if (error) throw error;
        setSent(true);
        onOtpSent(email.trim());
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not send code. Try again.");
      }
    },
    [email, onOtpSent],
  );

  return (
    <form className="forgot-form" onSubmit={handleSubmit} aria-label="Forgot password">
      <div className="forgot-field">
        <label htmlFor="forgot-email" className="forgot-label">
          Email address
        </label>
        <div className="forgot-input-wrap">
          <span className="forgot-input-icon" aria-hidden="true">@</span>
          <input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            disabled={loading || sent}
            autoComplete="email"
          />
        </div>
      </div>
      {error && <p className="forgot-error">{error}</p>}
      {!sent && (
        <div className="forgot-actions">
          <button type="submit" className="forgot-submit" disabled={loading || !email.trim()}>
            {loading ? "Sending…" : "Send code"}
          </button>
          <button type="button" className="forgot-back" onClick={onBackToLogin}>
            Back to sign in
          </button>
        </div>
      )}
      {sent && (
        <div className="forgot-sent">
          <p className="forgot-sent-text">
            We sent a 6-digit code to <strong>{email}</strong>. Open your email and enter the
            code below to verify your identity.
          </p>
          <button type="button" className="forgot-continue" onClick={() => onOtpSent(email.trim())}>
            Enter code
          </button>
        </div>
      )}
    </form>
  );
}
