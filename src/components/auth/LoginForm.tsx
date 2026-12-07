"use client";

import { useState, useCallback } from "react";
import { supabase } from "../../lib/supabase";

/**
 * Login form (email + password). Used inside the auth modal and on dedicated
 * auth routes. Returns nothing on success — the parent reads the Supabase
 * session via onAuthStateChange.
 */
export function LoginForm(props: {
  onLogin: () => void;
  onSwitchToSignup: () => void;
  onForgot: () => void;
  loading?: boolean;
}) {
  const { onLogin, onSwitchToSignup, onForgot, loading = false } = props;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError("");
      if (!email.trim() || !password.trim()) {
        setError("Email and password are required.");
        return;
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setError(error.message);
        return;
      }
      onLogin();
    },
    [email, password, onLogin],
  );

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { name: email.trim().split("@")[0] || "Commuter" } },
    });
    if (error) {
      setError(error.message);
      return;
    }
    setError("Account created. Check your email to confirm, then sign in.");
  };

  return (
    <form className="login-form" onSubmit={handleSubmit} aria-label="Sign in">
      <div className="login-field">
        <label htmlFor="login-email" className="login-label">
          Email address
        </label>
        <div className="login-input-wrap">
          <span className="login-input-icon" aria-hidden="true">@</span>
          <input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            disabled={loading}
            autoComplete="email"
          />
        </div>
      </div>
      <div className="login-field">
        <label htmlFor="login-password" className="login-label">
          Password
        </label>
        <div className="login-input-wrap">
          <span className="login-input-icon" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </span>
          <input
            id="login-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            disabled={loading}
            autoComplete="current-password"
          />
        </div>
      </div>
      {error && <p className="login-error">{error}</p>}
      <div className="login-actions">
        <button type="submit" className="login-submit" disabled={loading || !email.trim() || !password.trim()}>
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </div>
      <div className="login-divider">or</div>
      <div className="login-actions">
        <button type="button" className="login-submit login-submit--outline" onClick={handleSignup} disabled={loading}>
          {loading ? "Creating…" : "Create account"}
        </button>
      </div>
      <p className="login-helper">
        Forgot your password?{" "}
        <button type="button" className="login-link" onClick={onForgot}>
          Reset password
        </button>
      </p>
    </form>
  );
}
