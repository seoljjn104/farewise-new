import { useEffect, useMemo, useState } from "react";
import { loadPublicReports } from "../lib/communityRepo";
import { REPORT_TYPE_LABELS, timeAgo, anonymousLabel, type CommunityReport, type ReportType } from "../lib/community";
import { CommuteMap } from "../components/CommuteMap";

const REPORT_ICONS: Record<ReportType, string> = {
  flood: "F",
  congestion: "T",
  route_suggestion: "R",
  route_correction: "R",
};

export function CommunityPage(props: { isSignedIn: boolean; onSubmitReport: () => void; onSignIn: () => void; onViewOnMap?: (r: CommunityReport) => void }) {
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | ReportType>("all");
  const [selected, setSelected] = useState<CommunityReport | null>(null);

  async function refresh() {
    setLoading(true);
    setReports(await loadPublicReports());
    setLoading(false);
  }

  useEffect(() => { void refresh(); }, []);

  const visibleReports = useMemo(
    () => reports.filter((r) => (filter === "all" ? true : r.type === filter)),
    [reports, filter]
  );

  const counts = {
    total: reports.length,
    flood: reports.filter(r => r.type === "flood").length,
    congestion: reports.filter(r => r.type === "congestion").length,
    route: reports.filter(r => r.type === "route_suggestion" || r.type === "route_correction").length,
  };

  return (
    <div className="page-shell community-page">
      <div className="page-hero community-page-hero">
        <div className="community-hero-copy">
          <p className="eyebrow">Community</p>
          <h1>Community reports</h1>
          <p className="hero-sub">Floods, traffic, and route issues reported by Metro Cebu commuters. Reports are anonymous and time-sensitive where applicable.</p>
          <div className="community-hero-meta" aria-label="Report summary">
            <span className="community-hero-pill"><strong>{counts.total}</strong> active</span>
            <span className="community-hero-pill"><strong>{counts.flood}</strong> flood</span>
            <span className="community-hero-pill"><strong>{counts.congestion}</strong> traffic</span>
            <span className="community-hero-pill"><strong>{counts.route}</strong> route</span>
          </div>
          <div className="community-hero-actions">
            <button type="button" className="primary-btn" onClick={props.onSubmitReport}>{props.isSignedIn ? "Report an issue" : "Sign in to report an issue"}</button>
          </div>
        </div>

      </div>

      <section className="planner-block community-feed" aria-labelledby="reports-feed-title">
        <div className="block-head community-feed-head">
          <div>
            <div className="block-title" id="reports-feed-title">Recent reports</div>
            <div className="block-sub">Anonymous commuter reports. Flood and traffic reports expire after 24 hours.</div>
          </div>
          <div className="community-feed-tools">
            <select className="select" value={filter} onChange={(e) => setFilter(e.target.value as "all" | ReportType)} aria-label="Filter reports">
              <option value="all">All types</option>
              {Object.entries(REPORT_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <button type="button" className="ghost-btn" onClick={() => void refresh()}>{loading ? "Loading..." : "Refresh"}</button>
          </div>
        </div>

        {loading ? (
          <p className="muted">Loading reports...</p>
        ) : visibleReports.length === 0 ? (
          <div className="community-empty">
            <div className="community-empty-title">No active reports yet</div>
            <p className="community-empty-text">When commuters report floods, traffic, or route issues, they will appear here.</p>
            <button type="button" className="primary-btn" onClick={props.onSubmitReport}>{props.isSignedIn ? "Report an issue" : "Sign in to report an issue"}</button>
          </div>
        ) : (
          <div className="community-report-list">
            {visibleReports.map((r) => {
              const icon = REPORT_ICONS[r.type];
              return (
                <article key={r.id} className={"community-report-card" + (selected?.id===r.id ? " active" : "")} onClick={() => props.onViewOnMap?.(r)} role="button" tabIndex={0} onKeyDown={(e)=>{ if(e.key==="Enter"||e.key===" ") { e.preventDefault(); props.onViewOnMap?.(r); } }}>
                  <div className="community-report-top">
                    <div className="community-report-type">
                      <span className={"community-report-icon " + r.type} aria-hidden="true">{icon}</span>
                      <div>
                        <div className="community-report-title">{REPORT_TYPE_LABELS[r.type]}</div>
                        <div className="community-report-meta">
                          <span>{r.locationLabel || r.area || "Metro Cebu"}</span>
                          {r.direction && r.direction !== "unknown" ? <><span className="meta-dot" aria-hidden="true">•</span><span>{r.direction}</span></> : null}
                          <span className="meta-dot" aria-hidden="true">•</span>
                          <span>{timeAgo(r.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                    <span className={"community-status-badge " + r.status}>{r.status}</span>
                  </div>
                  <p className="community-report-body">{r.description}</p>
                  <div className="community-report-footer">
                    <span>{anonymousLabel()}</span>
                    {r.expiresAt ? <><span className="meta-dot" aria-hidden="true">·</span><span>Expires {new Date(r.expiresAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span></> : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
