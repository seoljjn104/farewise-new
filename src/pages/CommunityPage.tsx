import { useEffect, useMemo, useState } from "react";
import type { User } from "../lib/types";
import { ALL_ROUTES, type TransitRoute } from "../lib/routes";
import { loadRoutes } from "../lib/routesRepo";
import { loadPublicReports, createCommunityReport } from "../lib/communityRepo";
import { REPORT_TYPE_LABELS, timeAgo, anonymousLabel, type CommunityReport, type ReportType } from "../lib/community";
import { snapPathToRoads } from "../lib/mapMatching";
import { CommuteMap } from "../components/CommuteMap";

type MapMode = "pin" | "line";

const REPORT_TYPE_META: Record<ReportType, { label: string; hint: string; icon: string }> = {
  flood: { label: "Flood", hint: "Road flooding or passability issue", icon: "F" },
  congestion: { label: "Traffic", hint: "Heavy traffic or slowdown", icon: "T" },
  route_suggestion: { label: "Route suggestion", hint: "Suggest a better route path", icon: "R" },
  route_correction: { label: "Route correction", hint: "Fix an incorrect route path", icon: "R" },
};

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
  const [mapMode, setMapMode] = useState<MapMode>("pin");

  useEffect(() => { void loadRoutes().then(setRoutes); }, []);
  async function refresh() { setLoading(true); setReports(await loadPublicReports()); setLoading(false); }
  useEffect(() => { void refresh(); }, []);

  const isRouteReport = type === "route_suggestion" || type === "route_correction";
  const visibleReports = useMemo(() => reports.filter(r => filter === "all" ? true : r.type === filter), [reports, filter]);
  const pins = visibleReports.map(r => ({ lat:r.lat, lng:r.lng, color: r.type==="flood"?"#1d4ed8":r.type==="congestion"?"#b45309":"#7c3aed", label:"!", title: REPORT_TYPE_LABELS[r.type] }));
  const activeMode: MapMode = isRouteReport ? mapMode : "pin";
  const hasPin = !!pin;
  const hasDescription = description.trim().length > 0;
  const hasLine = !isRouteReport || drawPoints.length >= 2;
  const missing: string[] = [];
  if (!hasPin) missing.push("map pin");
  if (!hasDescription) missing.push("description");
  if (isRouteReport && drawPoints.length < 2) missing.push("suggested line (2+ points)");

  useEffect(() => { if (!isRouteReport) setMapMode("pin"); }, [isRouteReport]);

  function handleMapPick(p: { lat: number; lng: number }) {
    setError(null);
    if (!pin) { setPin(p); return; }
    if (activeMode === "line") setDrawPoints(prev => [...prev, p]);
    else setPin(p);
  }

  function undoLinePoint() { setDrawPoints(prev => prev.slice(0, -1)); }
  function clearLine() { setDrawPoints([]); }
  function clearPin() { setPin(null); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null); setNotice(null);
    if (!props.user) { props.onSignIn(); return; }
    if (!pin) { setError("Set a report location on the map first."); return; }
    if (!description.trim()) { setError("Add a short description so admins/commuters know what happened."); return; }
    if (isRouteReport && drawPoints.length < 2) { setError("Add at least 2 points for the suggested route line, or switch to Flood/Congestion if you only need a location pin."); return; }
    setSaving(true);
    try {
      const snapped = isRouteReport ? await snapPathToRoads(drawPoints) : null;
      await createCommunityReport({
        type, description: description.trim(), lat: pin.lat, lng: pin.lng,
        locationLabel: locationLabel.trim(), area, routeId: routeId || null, direction,
        suggestedDrawPoints: isRouteReport ? drawPoints : null,
        suggestedSnappedGeometry: snapped ? { type: "LineString", coordinates: snapped.snapped.map(p => [p.lng, p.lat]) } : null,
      });
      setDescription(""); setLocationLabel(""); setDrawPoints([]); setPin(null); setMapMode("pin");
      setNotice("Report submitted. It is now visible as Unverified (anonymous).");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit report.");
    } finally { setSaving(false); }
  }

  return (
    <main className="page-shell community-page" id="main-content">
      <div className="page-hero">
        <div>
          <p className="eyebrow">Community</p>
          <h1>Community reports</h1>
          <p className="hero-sub">Report floods, traffic congestion, or suggest/correct jeepney routes. Reports appear immediately as <strong>Unverified</strong> and are labeled anonymously.</p>
        </div>
      </div>

      <div className="community-shell-grid">
        <section className="planner-block community-compose" aria-labelledby="report-form-title">
          <div className="block-head community-compose-head">
            <div>
              <div className="block-title" id="report-form-title">Submit a report</div>
              <div className="block-sub">Place a location pin first. For route suggestions/corrections, switch to “Draw suggested line” and click the path in order.</div>
            </div>
          </div>
          {error && <div className="inline-note error" role="alert" style={{marginBottom:12}}>{error}</div>}
          {notice && <div className="inline-note" role="status" style={{marginBottom:12}}>{notice}</div>}
          <form onSubmit={submit} className="route-form community-form">
            <div className="community-submit-steps" aria-label="Report steps">
              <div className={"community-step " + (type ? "done" : "")}><span className="community-step-num">1</span><span>Choose type</span></div>
              <div className={"community-step " + (hasPin ? "done" : "")}><span className="community-step-num">2</span><span>Place pin</span></div>
              {isRouteReport && <div className={"community-step " + (drawPoints.length >= 2 ? "done" : "")}><span className="community-step-num">3</span><span>Draw line</span></div>}
              <div className={"community-step " + (hasDescription ? "done" : "")}><span className="community-step-num">{isRouteReport ? "4" : "3"}</span><span>Add details</span></div>
            </div>

            <div className="field-label" id="report-type-label">Report type</div>
            <div className="community-type-grid" role="radiogroup" aria-labelledby="report-type-label">
              {(Object.keys(REPORT_TYPE_META) as ReportType[]).map((k) => {
                const meta = REPORT_TYPE_META[k];
                const active = type === k;
                return (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={"community-type-card" + (active ? " active" : "")}
                    onClick={() => setType(k)}
                  >
                    <span className={"community-report-icon " + k} aria-hidden="true">{meta.icon}</span>
                    <span className="community-type-card-text">
                      <strong>{meta.label}</strong>
                      <small>{meta.hint}</small>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="community-form-grid">
              <label className="field-label">Area
                <select className="select" value={area} onChange={(e)=>setArea(e.target.value)}>
                  <option>Cebu City</option><option>Mandaue City</option><option>Mactan Island</option><option>Consolacion</option><option>Talisay</option>
                </select>
                <span className="field-help">Choose the city/municipality for this report.</span>
              </label>
              <label className="field-label">Location label <span className="field-optional">(optional)</span>
                <input className="search-input" value={locationLabel} onChange={(e)=>setLocationLabel(e.target.value)} placeholder="e.g. Banilad flyover, near USC-TC" />
                <span className="field-help">Landmark or street corner so others can recognize the spot.</span>
              </label>
              {isRouteReport && (
                <>
                  <label className="field-label">Related route <span className="field-optional">(optional)</span>
                    <select className="select" value={routeId} onChange={(e)=>setRouteId(e.target.value)}>
                      <option value="">Select route</option>
                      {routes.map(r => <option key={r.id} value={r.id}>{r.code} - {r.name}</option>)}
                    </select>
                    <span className="field-help">Pick the jeepney route if this suggestion/correction is route-specific.</span>
                  </label>
                  <label className="field-label">Direction
                    <select className="select" value={direction} onChange={(e)=>setDirection(e.target.value as any)}>
                      <option value="unknown">Unknown / not sure</option><option value="outbound">Outbound</option><option value="inbound">Inbound</option>
                    </select>
                    <span className="field-help">Use “Unknown” if you’re not sure.</span>
                  </label>
                </>
              )}
              <label className="field-label community-field-span-2">Description <span className="field-required">*</span>
                <textarea className="search-input" value={description} onChange={(e)=>setDescription(e.target.value)} rows={3} maxLength={280} placeholder={isRouteReport ? "What is wrong, and what should the correct route/path be?" : "What happened? Add a landmark, lane, or short detail commuters should know."} />
                <span className="field-help">Be specific and factual. {description.trim().length}/280</span>
              </label>
            </div>

            <div className="community-map-tools" aria-label="Map drawing controls">
              <div className="community-map-tools-head">
                <div>
                  <div className="field-label" style={{marginBottom:4}}>Map location <span className="field-required">*</span></div>
                  <div className="muted" style={{fontSize:12, lineHeight:1.6}}>
                    {isRouteReport
                      ? "Place the report pin first. Then switch to Draw line and click the suggested path in order. The line snaps to roads when you submit."
                      : "Click the map to place the report pin. Drag the pin to adjust."}
                  </div>
                </div>
                <button type="button" className="ghost-btn community-inline-btn" onClick={() => { navigator.geolocation?.getCurrentPosition(pos=>setPin({lat:pos.coords.latitude,lng:pos.coords.longitude})); }}>Use my location</button>
              </div>
              <div className="community-mode-row" role="group" aria-label="Map mode">
                <button type="button" className={"community-mode-btn" + (activeMode === "pin" ? " active" : "")} onClick={() => setMapMode("pin")}>
                  <span className="community-mode-dot pin" aria-hidden="true" />
                  <span><strong>Place pin</strong><small>{pin ? "Pin set. Click map or drag pin to adjust." : "Click the map to set the location."}</small></span>
                </button>
                <button type="button" className={"community-mode-btn" + (activeMode === "line" ? " active" : "")} onClick={() => setMapMode("line")} disabled={!isRouteReport}>
                  <span className="community-mode-dot line" aria-hidden="true" />
                  <span><strong>Draw suggested line</strong><small>{isRouteReport ? "After pin is set, click to add path points." : "Available for route suggestion/correction."}</small></span>
                </button>
              </div>
              <div className="community-map-status" aria-live="polite">
                <span className={"community-status-pill " + (pin ? "ok" : "")}>{pin ? `Pin set (${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)})` : "Pin needed"}</span>
                {isRouteReport && <span className={"community-status-pill " + (drawPoints.length >= 2 ? "ok" : "")}>{drawPoints.length} line point{drawPoints.length === 1 ? "" : "s"}{drawPoints.length < 2 ? " (need 2+)" : ""}</span>}
                <span className="community-status-pill muted-pill">Mode: {activeMode === "line" ? "drawing line" : "placing pin"}</span>
              </div>
              <div className="community-map-actions">
                <button type="button" className="ghost-btn" onClick={undoLinePoint} disabled={!isRouteReport || drawPoints.length === 0}>Undo last point</button>
                <button type="button" className="ghost-btn" onClick={clearLine} disabled={!isRouteReport || drawPoints.length === 0}>Clear line</button>
                <button type="button" className="ghost-btn" onClick={clearPin} disabled={!pin}>Clear pin</button>
              </div>
            </div>

            <div className="community-submit-box">
              <div className="community-submit-copy">
                <div className="community-submit-title">{props.user ? (missing.length ? "Almost ready" : "Ready to submit") : "Sign in to submit"}</div>
                <div className="community-submit-hint">
                  {!props.user
                    ? "You can fill this out now. Sign in when you're ready to publish the report."
                    : missing.length
                      ? `Missing: ${missing.join(", ")}.`
                      : "Your report will appear immediately as Unverified (anonymous)."}
                </div>
              </div>
              <div className="community-submit-row">
                <button type="button" className="ghost-btn" onClick={() => { setDescription(""); setLocationLabel(""); setRouteId(""); setDirection("unknown"); setPin(null); setDrawPoints([]); setMapMode("pin"); setError(null); setNotice(null); }}>Reset form</button>
                <button type="submit" className="primary-btn" disabled={saving || (!!props.user && missing.length > 0)}>{saving ? "Submitting..." : (props.user ? "Submit report" : "Sign in to submit")}</button>
              </div>
            </div>
          </form>

          <div className="community-map-wrap">
            <CommuteMap
              origin={pin ? { label: locationLabel || "Report location", lat: pin.lat, lng: pin.lng } : null}
              dest={drawPoints.length ? { label: "Line end", lat: drawPoints[drawPoints.length-1].lat, lng: drawPoints[drawPoints.length-1].lng } : null}
              routeLine={[]}
              extraLine={drawPoints}
              extraLineColor="#b45309"
              pins={pins}
              activePick="origin"
              mapTitle="Report map"
              mapHelpText={isRouteReport
                ? (activeMode === "line"
                  ? "Drawing suggested line. Click the map to add points in order. Drag the orange end point to adjust the last point, or use Undo last point."
                  : "Placing report pin. Click the map to set/move the location pin, then switch to Draw suggested line.")
                : "Click the map to place the report location. Drag the pin to fine-tune it."}
              activePickLabel={isRouteReport ? (activeMode === "line" ? "Drawing suggested line" : "Placing report pin") : "Placing report pin"}
              originLabel="Report pin"
              destLabel="Line end"
              showABControls={false}
              onMapClick={handleMapPick}
              onPick={handleMapPick}
              onDragOrigin={(p)=>setPin(p)}
              onDragDest={(p)=>{ if(drawPoints.length){ const n=[...drawPoints]; n[n.length-1]=p; setDrawPoints(n);} }}
              onUseMyLocation={()=>{ navigator.geolocation?.getCurrentPosition(pos=>setPin({lat:pos.coords.latitude,lng:pos.coords.longitude})); }}
              onSwap={()=>{}} onClear={()=>{ setPin(null); setDrawPoints([]); setMapMode("pin"); }}
              locating={false}
            />
          </div>
        </section>

        <section className="planner-block community-feed" aria-labelledby="reports-feed-title">
          <div className="block-head community-feed-head">
            <div>
              <div className="block-title" id="reports-feed-title">Recent reports</div>
              <div className="block-sub">Anonymous community reports. Flood/congestion auto-expire after 24 hours.</div>
            </div>
            <div className="community-feed-tools">
              <select className="select" value={filter} onChange={e=>setFilter(e.target.value as any)} aria-label="Filter reports">
                <option value="all">All types</option>
                {Object.entries(REPORT_TYPE_LABELS).map(([k,v])=><option key={k} value={k}>{v}</option>)}
              </select>
              <button type="button" className="ghost-btn" onClick={()=>void refresh()}>{loading?"Loading...":"Refresh"}</button>
            </div>
          </div>
          {loading ? <p className="muted">Loading reports...</p> : visibleReports.length === 0 ? <div className="community-empty">No active reports yet.</div> : (
            <div className="community-report-list">
              {visibleReports.map((r) => {
                const icon = r.type === "flood" ? "F" : r.type === "congestion" ? "T" : "R";
                return (
                  <article key={r.id} className="community-report-card">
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
                      {r.expiresAt ? <><span className="meta-dot" aria-hidden="true">•</span><span>expires {new Date(r.expiresAt).toLocaleString()}</span></> : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
