import { useCallback, useState } from "react";
import { supabase } from "../../lib/supabase";

export function ForgotPassword(props: {
  onOtpSent: (email: string) => void;
  onBackToLogin: () => void;
  loading?: boolean;
}) {
  const { onOtpSent, onBackToLogin, loading = false } = props;
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim()) { setError("Email is required."); return; }
    try {
      const { error } = await supabase.auth.signInWithOtp({ email: email.trim() });
      if (error) throw error;
      setSent(true);
      onOtpSent(email.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send code. Try again.");
    }
  }, [email, onOtpSent]);

  return (
    <section className="auth-page" aria-labelledby="forgot-heading">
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
            <h1 id="forgot-heading">Reset your password</h1>
            <p>Enter your email and we&apos;ll send a 6-digit code to verify your identity.</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-field">
              <label htmlFor="forgot-email">Email <span className="auth-req">*</span></label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                </span>
                <input id="forgot-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" disabled={loading || sent} autoComplete="email" required />
              </div>
            </div>

            {error && <div className="auth-notice" role="alert">{error}</div>}

            {!sent ? (
              <button type="submit" className="auth-submit" disabled={loading || !email.trim()}>
                {loading ? "Sending code..." : "Send code"}
              </button>
            ) : (
              <div className="auth-sent">
                <p className="auth-sent-text">We sent a 6-digit code to <strong>{email}</strong>. Open your email, then continue to enter the code.</p>
                <button type="button" className="auth-submit" onClick={() => onOtpSent(email.trim())}>Enter code</button>
              </div>
            )}
          </form>

          <p className="auth-helper" style={{ marginTop: 18 }}>
            <button type="button" className="auth-link" onClick={onBackToLogin}>Back to sign in</button>
          </p>
        </div>
      </div>
    </section>
  );
}
