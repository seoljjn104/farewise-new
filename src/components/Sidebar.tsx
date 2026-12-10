type NavId = "home" | "fare-check" | "community" | "community-submit" | "budget-planner" | "trip-log" | "faq" | "admin";

export function Sidebar(props: {
  active: NavId;
  open: boolean;
  tripCount: number;
  isSignedIn: boolean;
  isAdmin?: boolean;
  onNavigate: (id: NavId) => void;
  onClose: () => void;
}) {
  const items: Array<{ id: NavId; label: string; icon: string; badge?: number; authOnly?: boolean; adminOnly?: boolean }> = [
    { id: "home", label: "Home", icon: "home" },
    { id: "fare-check", label: "Fare Check", icon: "route" },
    { id: "community", label: "Community", icon: "community" },
    { id: "budget-planner", label: "Budget Planner", icon: "wallet", authOnly: true },
    { id: "trip-log", label: "Trip Log", icon: "list", badge: props.tripCount || undefined, authOnly: true },
    { id: "faq", label: "Fare FAQ", icon: "help" },
    { id: "admin", label: "Admin", icon: "shield", authOnly: true, adminOnly: true },
  ];
  const visibleItems = items.filter((item) => {
    if (item.adminOnly) return !!props.isAdmin;
    if (item.authOnly) return props.isSignedIn;
    return true;
  });

  return (
    <>
      <aside className={"nav-drawer " + (props.open ? "open" : "")} aria-label="Navigation drawer">
        <div className="drawer-head">
          <div>
            <div className="drawer-title">FareWise</div>
            <div className="drawer-sub">Metro Cebu commute tools</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Primary">
          <div className="nav-section-label">Workspace</div>
          {visibleItems.map((item) => (
            <button key={item.id} className={"nav-item " + (props.active === item.id ? "active" : "")} onClick={() => { props.onNavigate(item.id); props.onClose(); }}>
              <NavIcon name={item.icon} />
              <span className="nav-label">{item.label}</span>
              {item.badge ? <span className="nav-badge">{item.badge}</span> : null}
            </button>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="sidebar-foot-card">
            <div className="sidebar-foot-title">Coverage</div>
            <div className="sidebar-foot-text">Cebu City, Mandaue, Lapu-Lapu, Consolacion, Talisay</div>
          </div>
        </div>
      </aside>
      {props.open && <button className="sidebar-overlay open" aria-label="Close menu" onClick={props.onClose} />}
    </>
  );
}

function NavIcon({ name }: { name: string }) {
  const c = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  switch (name) {
    case "home": return <svg {...c}><path d="M3 10.5 12 3l9 7.5" /><path d="M5.5 9.5V21h13V9.5" /><path d="M9.5 21v-6h5v6" /></svg>;
    case "route": return <svg {...c}><circle cx="6" cy="6" r="2" /><circle cx="18" cy="18" r="2" /><path d="M8 6h7a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h7" /></svg>;
    case "community": return <svg {...c}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
    case "wallet": return <svg {...c}><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5z" /><path d="M16 12h5" /></svg>;
    case "list": return <svg {...c}><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3 6h.01M3 12h.01M3 18h.01" /></svg>;
    case "help": return <svg {...c}><circle cx="12" cy="12" r="9" /><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2-3 4" /><path d="M12 17h.01" /></svg>;
    case "shield": return <svg {...c}><path d="M12 3 20 6v6c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6l8-3Z" /><path d="m9 12 2 2 4-5" /></svg>;
    default: return null;
  }
}

export type { NavId };
