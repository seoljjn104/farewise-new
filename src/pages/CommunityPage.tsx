import { useEffect, useMemo, useState } from "react";
import type { User } from "../lib/types";
import { ALL_ROUTES, type TransitRoute } from "../lib/routes";
import { loadRoutes } from "../lib/routesRepo";
import { loadPublicReports, createCommunityReport } from "../lib/communityRepo";
import { REPORT_TYPE_LABELS, reportSeverity, timeAgo, anonymousLabel, type CommunityReport, type ReportType } from "../lib/community";
import { snapPathToRoads } from "../lib/mapMatching";
import { CommuteMap } from "../components/CommuteMap";

export function CommunityPage(props: { user: User | null; onSignIn: () => void }) {
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [routes, setRoutes] = useState<TransitRoute[]>(ALL_ROUTES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [type, setType] = useState<ReportType>("flood");
  const [description, setDescription] = useState("");
  const [locationLabel, setLocationLabel] = useState("");
  const [area, setArea] = useState("Cebu City");
  const [routeId, setRouteId] = useState("");
  const [direction, setDirection] = useState<"outbound"|"inbound"|"unknown">("unknown");
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [drawPoints, setDrawPoints] = useState<{ lat: number; lng: number }[]>([]);
  const [filter, setFilter] = useState<"all"|ReportType>("all");

  useEffect(() => { void loadRoutes().then(setRoutes); }, []);
  async function refresh() { setLoading(true); setReports(await loadPublicReports()); setLoading(false); }
  useEffect(() => { void refresh(); }, []);

  const selectedRoute = useMemo(() => routes.find(r => r.id === routeId) ?? null, [routes, routeId]);
  const isRouteReport = type === "route_suggestion" || type === "route_correction";
  const visibleReports = useMemo(() => reports.filter(r => filter === "all" ? true : r.type === filter), [reports, filter]);
  const pins = visibleReports.map(r => ({ lat:r.lat, lng:r.lng, color: r.type==="flood"?"#1d4ed8":r.type==="congestion"?"#b45309":"#7c3aed", label:"!", title: REPORT_TYPE_LABELS[r.type] }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setNotice(null);
    if (!props.user) { props.onSignIn(); return; }
    if (!pin) { setError("Click the map to set the report location."); return; }
    if (!description.trim()) { setError("Please add a short description."); return; }
    if (isRouteReport && drawPoints.length < 2) { setError("Draw at least 2 points on the map for the suggested route line."); return; }
    setSaving(true);
    try {
      const snapped = isRouteReport ? await snapPathToRoads(drawPoints) : null;
      await createCommunityReport({
        type, description: description.trim(), lat: pin.lat, lng: pin.lng,
        locationLabel: locationLabel.trim(), area, routeId: routeId || null, direction,
        suggestedDrawPoints: isRouteReport ? drawPoints : null,
        suggestedSnappedGeometry: snapped ? { type: "LineString", coordinates: snapped.snapped.map(p => [p.lng, p.lat]) } : null,
      });
      setDescription(""); setLocationLabel(""); setDrawPoints([]); setPin(null);
      setNotice("Report submitted. It is now visible as Unverified (anonymous).");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit report.");
    } finally { setSaving(false); }
  }

  return (
    <main className="page-shell" id="main-content">
      <div className="page-hero">
        <div>
          <p className="eyebrow">Community</p>
          <h1>Community reports</h1>
          <p className="hero-sub">Report floods, traffic congestion, or suggest/correct jeepney routes. Reports appear immediately as <strong>Unverified</strong> and are labeled anonymously.</p>
        </div>
      </div>

      <div className="route-layout">
        <section className="planner-block" aria-labelledby="report-form-title">
          <div className="block-head"><div><div className="block-title" id="report-form-title">Submit a report</div><div className="block-sub">Click the map to pin the location. For route suggestions/corrections, click to draw the suggested line (snapped to roads on submit).</div></div></div>
          {error && <div className="inline-note error" role="alert" style={{marginBottom:12}}>{error}</div>}
          {notice && <div className="inline-note" role="status" style={{marginBottom:12}}>{notice}</div>}
          <form onSubmit={submit} className="route-form" style={{display:"grid", gap:10}}>
            <label className="field-label">Report type
              <select className="select" value={type} onChange={(e)=>setType(e.target.value as ReportType)}>
                {Object.entries(REPORT_TYPE_LABELS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="field-label">Area
              <select className="select" value={area} onChange={(e)=>setArea(e.target.value)}>
                <option>Cebu City</option><option>Mandaue City</option><option>Mactan Island</option><option>Consolacion</option><option>Talisay</option>
              </select>
            </label>
            <label className="field-label">Location label
              <input className="search-input" value={locationLabel} onChange={(e)=>setLocationLabel(e.target.value)} placeholder="e.g. Banilad flyover, near USC-TC" />
            </label>
            {isRouteReport && (
              <>
                <label className="field-label">Related route (optional)
                  <select className="select" value={routeId} onChange={(e)=>setRouteId(e.target.value)}>
                    <option value="">Select route</option>
                    {routes.map(r => <option key={r.id} value={r.id}>{r.code} - {r.name}</option>)}
                  </select>
                </label>
                <label className="field-label">Direction
                  <select className="select" value={direction} onChange={(e)=>setDirection(e.target.value as any)}>
                    <option value="unknown">Unknown</option><option value="outbound">Outbound</option><option value="inbound">Inbound</option>
                  </select>
                </label>
              </>
            )}
            <label className="field-label">Description
              <textarea className="search-input" value={description} onChange={(e)=>setDescription(e.target.value)} rows={3} placeholder="What happened? What should be corrected?" />
            </label>
            <div className="muted" style={{fontSize:12}}>
              {pin ? `Pinned: ${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}` : "No pin yet. Click the map to set location."}
              {isRouteReport ? ` | Line points: ${drawPoints.length} (click map to add; double-click last action by using Clear line)` : ""}
            </div>
            <div style={{display:"flex", gap:8, flexWrap:"wrap"}}>
              <button type="button" className="ghost-btn" onClick={()=>setPin(null)}>Clear pin</button>
              {isRouteReport && <button type="button" className="ghost-btn" onClick={()=>setDrawPoints([])}>Clear line</button>}
              <button type="submit" className="primary-btn" disabled={saving}>{saving ? "Submitting..." : (props.user ? "Submit report" : "Sign in to submit")}</button>
            </div>
          </form>
          <div style={{marginTop:12}}>
            <CommuteMap
              origin={pin ? { label: locationLabel || "Report location", lat: pin.lat, lng: pin.lng } : null}
              dest={drawPoints.length ? { label: "Line end", lat: drawPoints[drawPoints.length-1].lat, lng: drawPoints[drawPoints.length-1].lng } : null}
              routeLine={drawPoints}
              extraLine={drawPoints}
              extraLineColor="#b45309"
              pins={pins}
              activePick="origin"
              onMapClick={(p)=>{ if(!pin) setPin(p); else if(isRouteReport) setDrawPoints(prev=>[...prev,p]); else setPin(p); }}
              onPick={(p)=>{ if(!pin) setPin(p); else if(isRouteReport) setDrawPoints(prev=>[...prev,p]); else setPin(p); }}
              onDragOrigin={(p)=>setPin(p)}
              onDragDest={(p)=>{ if(drawPoints.length){ const n=[...drawPoints]; n[n.length-1]=p; setDrawPoints(n);} }}
              onUseMyLocation={()=>{ navigator.geolocation?.getCurrentPosition(pos=>setPin({lat:pos.coords.latitude,lng:pos.coords.longitude})); }}
              onSwap={()=>{}} onClear={()=>{ setPin(null); setDrawPoints([]); }}
              locating={false}
            />
            <div className="muted" style={{fontSize:12, marginTop:8}}>Tip: first map click sets the report pin. For route suggestion/correction, next clicks add snapped line points. Use “Clear line” to restart the line.</div>
          </div>
        </section>

        <section className="planner-block" aria-labelledby="reports-feed-title">
          <div className="block-head"><div><div className="block-title" id="reports-feed-title">Recent reports</div><div className="block-sub">Anonymous community reports. Flood/congestion auto-expire after 24 hours.</div></div><div style={{display:"flex",gap:8,flexWrap:"wrap"}}><select className="select" value={filter} onChange={e=>setFilter(e.target.value as any)} aria-label="Filter reports"><option value="all">All types</option>{Object.entries(REPORT_TYPE_LABELS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select><button type="button" className="ghost-btn" onClick={()=>void refresh()}>{loading?"Loading...":"Refresh"}</button></div></div>
          {loading ? <p className="muted">Loading reports...</p> : visibleReports.length === 0 ? <div className="inline-note">No active reports yet.</div> : (
            <div style={{display:"grid", gap:10}}>
              {visibleReports.map((r) => (
                <article key={r.id} style={{border:"1px solid var(--line)", borderRadius:14, padding:14, background:"var(--bg)"}}>
                  <div style={{display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap"}}>
                    <strong>{REPORT_TYPE_LABELS[r.type]}</strong>
                    <span className="muted" style={{fontSize:12}}>{r.status} • {timeAgo(r.createdAt)}</span>
                  </div>
                  <div className="muted" style={{fontSize:12, marginTop:4}}>{r.locationLabel || r.area || "Metro Cebu"} {r.direction && r.direction !== "unknown" ? `• ${r.direction}` : ""}</div>
                  <p style={{margin:"8px 0 0", lineHeight:1.7}}>{r.description}</p>
                  <div className="muted" style={{fontSize:12, marginTop:8}}>{anonymousLabel()} {r.expiresAt ? `• expires ${new Date(r.expiresAt).toLocaleString()}` : ""}</div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
