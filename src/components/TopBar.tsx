import { useEffect, useState } from "react";
import type { User } from "../lib/types";
import { formatPeso } from "../lib/fare";

export function TopBar(props: {
  user: User | null;
  theme: "light" | "dark";
  todaySpent: number;
  budgetRemaining: number | null;
  onMenu: () => void;
  onToggleTheme: () => void;
  onOpenBudget: () => void;
  onLogin: () => void;
  onLogout: () => void;
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  useEffect(() => {
    if (!profileOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setConfirmSignOut(false); setProfileOpen(false); } };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [profileOpen]);

  const displayName = props.user?.name || props.user?.email?.split("@")[0] || "Commuter";
  const email = props.user?.email || "";
  const close = () => { setConfirmSignOut(false); setProfileOpen(false); };

  return (
    <>
      <header className="navbar">
        <div className="navbar-left">
          <button className="nav-icon-btn" aria-label="Open menu" onClick={props.onMenu}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>

          <div className="navbar-brand" aria-label="FareWise home">
            <span className="navbar-logo" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="6" r="2" /><circle cx="18" cy="18" r="2" /><path d="M8 6h7a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h7" /></svg>
            </span>
            <span className="navbar-brand-name">FareWise</span>
          </div>

          <div className="navbar-status" aria-label="Commute snapshot">
            <span className="navbar-status-pill subtle">LTFRB rates</span>
            <button type="button" className="navbar-status-pill" onClick={props.onOpenBudget} title="Open Budget Planner">
              <span className="navbar-status-label">Today</span>
              <span className="navbar-status-value">{formatPeso(props.todaySpent)}</span>
            </button>
            <button type="button" className="navbar-status-pill" onClick={props.onOpenBudget} title="Open Budget Planner">
              <span className="navbar-status-label">Budget left</span>
              <span className="navbar-status-value">{props.budgetRemaining == null ? "Set budget" : formatPeso(Math.max(0, props.budgetRemaining))}</span>
            </button>
          </div>
        </div>

        <div className="navbar-right">
          <div className="navbar-utilities">
            <button className="nav-icon-btn" aria-label={props.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={props.theme === "dark" ? "Light mode" : "Dark mode"} onClick={props.onToggleTheme}>
              {props.theme === "dark" ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2.5 12H5M19 12h2.5M4.2 19.8 6 18M18 6l1.8-1.8"/></svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 1 0 9.8 9.8Z"/></svg>
              )}
            </button>
          </div>

          {props.user ? (
            <button className="navbar-avatar" aria-label={`Open profile menu for ${displayName}`} title={displayName} onClick={() => { setConfirmSignOut(false); setProfileOpen(true); }}>
              {(displayName || "?").slice(0, 1).toUpperCase()}
            </button>
          ) : (
            <button className="navbar-login-btn" onClick={props.onLogin}>Log in</button>
          )}
        </div>
      </header>

      {profileOpen && props.user && (
        <div className="auth-modal-overlay" role="dialog" aria-modal="true" aria-label={confirmSignOut ? "Sign out" : "Profile"} onClick={close}>
          <div className="auth-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <button type="button" className="auth-modal-close" onClick={close} aria-label="Close">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>

            {!confirmSignOut ? (
              <>
                <div className="auth-card-head" style={{ paddingRight: 28 }}>
                  <p className="eyebrow" style={{ marginBottom: 10 }}>Profile</p>
                  <h2 style={{ marginBottom: 8 }}>{displayName}</h2>
                  {email && <p style={{ wordBreak: "break-word" }}>{email}</p>}
                </div>
                <div style={{ display: "grid", gap: 10 }}>
                  <button type="button" className="auth-submit" onClick={() => setConfirmSignOut(true)}>Sign out</button>
                  <button type="button" className="auth-link auth-link-center" onClick={close}>Close</button>
                </div>
              </>
            ) : (
              <>
                <div className="auth-card-head" style={{ paddingRight: 28 }}>
                  <p className="eyebrow" style={{ marginBottom: 10 }}>Sign out</p>
                  <h2 style={{ marginBottom: 8 }}>Sign out of FareWise?</h2>
                  <p>You can sign back in anytime with your email and password.</p>
                </div>
                <div style={{ display: "grid", gap: 10 }}>
                  <button type="button" className="auth-submit" onClick={() => { close(); props.onLogout(); }}>Sign out</button>
                  <button type="button" className="auth-link auth-link-center" onClick={() => setConfirmSignOut(false)}>Cancel</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
