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
  return (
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
          <button className="navbar-avatar" aria-label={`Signed in as ${props.user.name || props.user.email}. Sign out`} title={`${props.user.name || props.user.email} (click to sign out)`} onClick={() => { if (window.confirm("Sign out of this FareWise profile?")) props.onLogout(); }}>
            {(props.user.name || props.user.email?.split("@")[0] || "?").slice(0, 1).toUpperCase()}
          </button>
        ) : (
          <button className="navbar-login-btn" onClick={props.onLogin}>Log in</button>
        )}
      </div>
    </header>
  );
}
