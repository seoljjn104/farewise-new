import { useEffect, useRef, useState } from "react";
import type { User } from "../lib/types";
import { formatPeso } from "../lib/fare";
import { loadPublicReports } from "../lib/communityRepo";
import { REPORT_TYPE_LABELS, timeAgo, type CommunityReport } from "../lib/community";

export function TopBar(props: {
  user: User | null;
  theme: "light" | "dark";
  todaySpent: number;
  budgetRemaining: number | null;
  onMenu: () => void;
  onToggleTheme: () => void;
  onOpenBudget: () => void;
  onOpenCommunity: () => void;
  onOpenCommunityReport: (r: CommunityReport) => void;
  onLogin: () => void;
  onLogout: () => void;
  isSignedIn: boolean;
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [alerts, setAlerts] = useState<CommunityReport[]>([]);
  const alertsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!profileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setConfirmSignOut(false); setProfileOpen(false); }
    };
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) { setConfirmSignOut(false); setProfileOpen(false); }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onDown);
    };
  }, [profileOpen]);

  useEffect(() => { if (alertsOpen) void loadPublicReports().then(r => setAlerts(r.slice(0,3))); }, [alertsOpen]);
  useEffect(() => {
    if (!alertsOpen) return;
    const onDown = (e: MouseEvent) => { if (!alertsRef.current?.contains(e.target as Node)) setAlertsOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setAlertsOpen(false); };
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("mousedown", onDown); window.removeEventListener("keydown", onKey); };
  }, [alertsOpen]);

  const displayName = props.user?.name || props.user?.email?.split("@")[0] || "Commuter";
  const email = props.user?.email || "";
  const close = () => { setConfirmSignOut(false); setProfileOpen(false); };

  // Panel styling rules from spec: 224px width, 12px padding, md radius, thin border, large shadow.
  const panelRadius = 12; // md
  const panelPadding = 12;
  const rowRadius = panelRadius - panelPadding / 2; // concentric-ish; keeps inner rounding smaller
  const itemRadius = 8; // clean nested radius (md minus padding visually)
  const panelStyle: React.CSSProperties = {
    position: "absolute",
    top: "calc(100% + 10px)",
    right: 0,
    width: 224,
    padding: panelPadding,
    background: "var(--surface, #fff)",
    border: "1px solid var(--line, rgba(26,35,33,0.1))",
    borderRadius: panelRadius,
    boxShadow: "0 16px 40px rgba(26,35,33,0.14)",
    zIndex: 1000,
  };
  const headingStyle: React.CSSProperties = {
    fontSize: 14,
    fontWeight: 600,
    color: "var(--ink, #1a2321)",
    margin: "0 0 12px 0",
    lineHeight: 1.3,
  };
  const rowStyle: React.CSSProperties = {
    width: "100%",
    padding: 8,
    borderRadius: itemRadius,
    border: "1px solid transparent",
    background: "transparent",
    textAlign: "left",
  };
  const footerBtnBase: React.CSSProperties = {
    width: "100%",
    paddingLeft: 12,
    paddingRight: 12,
    paddingTop: 8,
    paddingBottom: 8,
    borderRadius: 8,
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
  };

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button className="nav-icon-btn menu-btn" aria-label="Open menu" onClick={props.onMenu}>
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
          {props.isSignedIn && (
            <>
              <button type="button" className="navbar-status-pill" onClick={props.onOpenBudget} title="Open Budget Planner">
                <span className="navbar-status-label">Today</span>
                <span className="navbar-status-value">{formatPeso(props.todaySpent)}</span>
              </button>
              <button type="button" className="navbar-status-pill" onClick={props.onOpenBudget} title="Open Budget Planner">
                <span className="navbar-status-label">Budget left</span>
                <span className="navbar-status-value">{props.budgetRemaining == null ? "Set budget" : formatPeso(Math.max(0, props.budgetRemaining))}</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="navbar-right">
        <div className="navbar-utilities">
          <div ref={alertsRef} style={{ position: "relative" }}>
            <button className="nav-icon-btn" aria-label="Open community alerts" title="Community alerts" aria-haspopup="menu" aria-expanded={alertsOpen} onClick={() => { setProfileOpen(false); setAlertsOpen(v => !v); }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 4.5l-7.4 12.8A2 2 0 0 0 4.6 20h14.8a2 2 0 0 0 1.7-2.7l-7.4-12.8a2 2 0 0 0-3.4 0Z"/></svg>
            </button>
            {alertsOpen && (
              <div role="menu" aria-label="Community alerts" className="alerts-dropdown" style={{ ...panelStyle, width: "min(320px, calc(100vw - 24px))", right: 0 }}>
                <p style={headingStyle}>Community alerts</p>
                {alerts.length === 0 ? <div className="muted" style={{fontSize:12, padding:"8px 0"}}>No active reports.</div> : (
                  <div style={{display:"grid", gap:8}}>
                    {alerts.map(r => (
                      <button key={r.id} type="button" onClick={() => { setAlertsOpen(false); props.onOpenCommunityReport(r); }} style={{padding:"10px 0", borderBottom:"1px solid var(--line)", background:"none", borderLeft:"none", borderRight:"none", borderTop:"none", width:"100%", textAlign:"left", cursor:"pointer"}}>
                        <div style={{fontSize:12, fontWeight:600, color:"var(--ink)"}}>{REPORT_TYPE_LABELS[r.type]}</div>
                        <div className="muted" style={{fontSize:11, marginTop:2}}>{r.locationLabel || r.area || "Metro Cebu"} · {timeAgo(r.createdAt)}</div>
                        <div style={{fontSize:12, color:"var(--muted)", marginTop:4, lineHeight:1.5}}>{r.description.length > 70 ? r.description.slice(0,70) + "…" : r.description}</div>
                      </button>
                    ))}
                  </div>
                )}
                <button type="button" className="ghost-btn" style={{width:"100%", marginTop:10, justifyContent:"center"}} onClick={() => { setAlertsOpen(false); props.onOpenCommunity(); }}>Show more</button>
              </div>
            )}
          </div>
          <button className="nav-icon-btn" aria-label={props.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={props.theme === "dark" ? "Light mode" : "Dark mode"} onClick={props.onToggleTheme}>
            {props.theme === "dark" ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2.5 12H5M19 12h2.5M4.2 19.8 6 18M18 6l1.8-1.8"/></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 1 0 9.8 9.8Z"/></svg>
            )}
          </button>
        </div>

        {props.user ? (
          <div ref={wrapRef} style={{ position: "relative" }}>
            <button
              className="navbar-avatar"
              aria-label={`Open profile menu for ${displayName}`}
              aria-haspopup="menu"
              aria-expanded={profileOpen}
              title={displayName}
              onClick={() => { setConfirmSignOut(false); setProfileOpen((v) => !v); }}
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}
            >
              {(displayName || "?").slice(0, 1).toUpperCase()}
            </button>

            {profileOpen && (
              <div style={panelStyle} role="menu" aria-label="Profile menu">
                <div style={headingStyle}>{confirmSignOut ? "Sign out" : "Account"}</div>

                {!confirmSignOut ? (
                  <>
                    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                      <div style={{ ...rowStyle, padding: 8 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: "var(--ink, #1a2321)", lineHeight: 1.3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{displayName}</div>
                        {email && <div style={{ fontSize: 12, color: "var(--muted, #5c6b68)", marginTop: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={email}>{email}</div>}
                      </div>
                    </div>

                    <div style={{ marginTop: 16, display: "flex", gap: 12 }}>
                      <button type="button" onClick={close} style={{ ...footerBtnBase, background: "transparent", color: "var(--ink, #1a2321)", border: "1px solid var(--line, rgba(26,35,33,0.16))" }}>Close</button>
                      <button type="button" onClick={() => setConfirmSignOut(true)} style={{ ...footerBtnBase, background: "var(--teal, #0f766e)", color: "#fff", border: "1px solid var(--teal, #0f766e)" }}>Sign out</button>
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                      <div style={{ ...rowStyle, padding: 8 }}>
                        <div style={{ fontSize: 13, fontWeight: 500, color: "var(--muted, #5c6b68)", lineHeight: 1.5 }}>
                          Sign out of FareWise? You can sign back in anytime.
                        </div>
                      </div>
                    </div>

                    <div style={{ marginTop: 16, display: "flex", gap: 12 }}>
                      <button type="button" onClick={() => setConfirmSignOut(false)} style={{ ...footerBtnBase, background: "transparent", color: "var(--ink, #1a2321)", border: "1px solid var(--line, rgba(26,35,33,0.16))" }}>Cancel</button>
                      <button type="button" onClick={() => { close(); props.onLogout(); }} style={{ ...footerBtnBase, background: "var(--teal, #0f766e)", color: "#fff", border: "1px solid var(--teal, #0f766e)" }}>Sign out</button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        ) : (
          <button className="navbar-login-btn" onClick={props.onLogin}>Log in</button>
        )}
      </div>
    </header>
  );
}
