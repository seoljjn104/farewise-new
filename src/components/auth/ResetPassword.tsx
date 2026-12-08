import { useCallback, useState } from "react";
import { resetPasswordWithProof } from "../../lib/otp";
import { isSupabaseConfigured, supabase } from "../../lib/supabase";

export function ResetPassword(props: {
  email: string;
  proof: string;
  onDone: () => void;
  onBackToLogin: () => void;
}) {
  const { email, proof, onDone, onBackToLogin } = props;
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!password.trim()) { setError("New password is required."); return; }
    if (password.length < 8) { setError("Password must be at least 8 characters."); return; }
    if (password !== confirm) { setError("Passwords do not match."); return; }
    if (!agreed) { setError("Please agree to the Terms and Conditions to continue."); return; }
    setSaving(true);
    try {
      await resetPasswordWithProof(email, password.trim(), proof);
      // Best-effort sign-in after reset so the user lands signed in.
      if (isSupabaseConfigured) {
        await supabase.auth.signInWithPassword({ email, password: password.trim() });
      }
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reset password. Try again.");
    } finally {
      setSaving(false);
    }
  }, [password, confirm, agreed, email, proof, onDone]);

  return (
    <section className="auth-page" aria-labelledby="reset-heading">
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
            <h1 id="reset-heading">Change password</h1>
            <p>Enter a new password for your account.</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-field">
              <label htmlFor="reset-email">Email <span className="auth-req">*</span></label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                </span>
                <input id="reset-email" type="email" value={email} readOnly autoComplete="email" />
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="reset-password">New password <span className="auth-req">*</span></label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </span>
                <input id="reset-password" type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter a new password" autoComplete="new-password" minLength={8} required />
                <button type="button" className="auth-input-toggle" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide password" : "Show password"}>{showPw ? "Hide" : "Show"}</button>
              </div>
            </div>

            <div className="auth-field">
              <label htmlFor="reset-confirm">Confirm password <span className="auth-req">*</span></label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </span>
                <input id="reset-confirm" type={showConfirm ? "text" : "password"} value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm your new password" autoComplete="new-password" minLength={8} required />
                <button type="button" className="auth-input-toggle" onClick={() => setShowConfirm((v) => !v)} aria-label={showConfirm ? "Hide password" : "Show password"}>{showConfirm ? "Hide" : "Show"}</button>
              </div>
            </div>

            <label className="auth-check-row">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              <span>I agree to the <a className="auth-link" href="/faq" onClick={(e) => e.preventDefault()}>Terms and Conditions</a></span>
            </label>

            {error && <div className="auth-notice" role="alert">{error}</div>}

            <button type="submit" className="auth-submit" disabled={saving}>
              {saving ? "Resetting password..." : "Reset password"}
            </button>
          </form>

          <p className="auth-helper" style={{ marginTop: 18 }}>
            <button type="button" className="auth-link" onClick={onBackToLogin}>Back to sign in</button>
          </p>
        </div>
      </div>
    </section>
  );
}
