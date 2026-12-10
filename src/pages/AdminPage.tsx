import { useEffect, useMemo, useState } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { CommuteMap } from "../components/CommuteMap";
import { loadAdminRoutes, saveRoute, saveRoutePath, loadRoutePaths, deleteRoute } from "../lib/routesRepo";
import { snapPathToRoads } from "../lib/mapMatching";
import type { TransitRoute } from "../lib/routes";
import { loadAdminReports } from "../lib/communityRepo";
import { REPORT_TYPE_LABELS, type CommunityReport, type ReportStatus } from "../lib/community";

type FareRateRow = { id: string; vehicle_type: string; base_fare: number; included_km: number; per_km: number; discount_percent: number; is_active: boolean; updated_at: string; };
type AuditRow = { id: number; action: string; entity: string; entity_id: string | null; details: any; created_at: string; };

export function AdminPage(props: { authUserId: string | null }) {
  const [tab, setTab] = useState<"fares"|"routes"|"community"|"audit">("routes");
  const [rates, setRates] = useState<FareRateRow[]>([]);
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [routes, setRoutes] = useState<TransitRoute[]>([]);
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [selectedReportId, setSelectedReportId] = useState<string>("");
  const [reportStatusFilter, setReportStatusFilter] = useState<"all" | ReportStatus>("all");
  const [reportTypeFilter, setReportTypeFilter] = useState<"all" | CommunityReport["type"]>("all");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState<Partial<TransitRoute> & { oneWay?: boolean; isActive?: boolean }>({ area: "Cebu City", vehicleType: "traditional_jeepney", active: "active_or_inactive", oneWay: false, isActive: true });
  const [dir, setDir] = useState<"outbound"|"inbound">("outbound");
  const [outbound, setOutbound] = useState<{lat:number;lng:number}[]>([]);
  const [inbound, setInbound] = useState<{lat:number;lng:number}[]>([]);
  const [histOut, setHistOut] = useState<{lat:number;lng:number}[][]>([]);
  const [histIn, setHistIn] = useState<{lat:number;lng:number}[][]>([]);
  const [redoOut, setRedoOut] = useState<{lat:number;lng:number}[][]>([]);
  const [redoIn, setRedoIn] = useState<{lat:number;lng:number}[][]>([]);
  const [selectedPointIndex, setSelectedPointIndex] = useState<number | null>(null);
  const [showSnapPreview, setShowSnapPreview] = useState(false);
  const [snapPreviewLine, setSnapPreviewLine] = useState<{lat:number;lng:number}[]>([]);
  const [snapPreviewStatus, setSnapPreviewStatus] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [fitKey, setFitKey] = useState(0);

  async function load() {
    if (!isSupabaseConfigured) { setError("Supabase is not configured."); setLoading(false); return; }
    setLoading(true); setError(null);
    const [ratesRes, logsRes, routesData, reportsData] = await Promise.all([
      supabase.from("fare_rates").select("*").order("vehicle_type", { ascending: true }),
      supabase.from("admin_audit_logs").select("id,action,entity,entity_id,details,created_at").order("created_at", { ascending: false }).limit(20),
      loadAdminRoutes(),
      loadAdminReports(),
    ]);
    if (!ratesRes.error) setRates((ratesRes.data ?? []) as FareRateRow[]);
    if (!logsRes.error) setLogs((logsRes.data ?? []) as AuditRow[]);
    setRoutes(routesData); setReports(reportsData); setLoading(false);
  }
  useEffect(() => { void load(); }, []);

  function updateRate(id: string, patch: Partial<FareRateRow>) { setRates((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r))); }
  async function saveFareRate(rate: FareRateRow) {
    if (!props.authUserId) return;
    setSavingId(rate.id); setStatus(null); setError(null);
    const payload = { base_fare: Number(rate.base_fare), included_km: Number(rate.included_km), per_km: Number(rate.per_km), discount_percent: Number(rate.discount_percent), is_active: !!rate.is_active, updated_at: new Date().toISOString(), updated_by: props.authUserId };
    const { error: upErr } = await supabase.from("fare_rates").update(payload).eq("id", rate.id);
    if (upErr) { setError(upErr.message); setSavingId(null); return; }
    await supabase.from("admin_audit_logs").insert({ actor_user_id: props.authUserId, action: "update_fare_rate", entity: "fare_rates", entity_id: rate.id, details: { vehicle_type: rate.vehicle_type, ...payload } });
    setStatus(`Saved ${rate.vehicle_type} fare settings.`); setSavingId(null); await load();
  }

  async function editRoute(r: TransitRoute) {
    setError(null); setStatus(null); setSnapPreviewLine([]); setSnapPreviewStatus(null); setShowSnapPreview(false);
    setEditing({ ...r, oneWay: !!r.oneWay, isActive: r.active !== "unknown" });
    const paths = await loadRoutePaths(r.id);
    const toGeomPts = (geom: any) => Array.isArray(geom?.coordinates) ? geom.coordinates.map((c:any)=>({lat:c[1], lng:c[0]})) : [];
    const toDrawPts = (row: any) => {
      const d = Array.isArray(row?.draw_points) ? row.draw_points.map((p:any)=>({lat:Number(p.lat), lng:Number(p.lng)})).filter((p:any)=>Number.isFinite(p.lat)&&Number.isFinite(p.lng)) : [];
      if (d.length >= 2) return d;
      return toGeomPts(row?.snapped_geometry);
    };
    const outRow = paths.find(p=>p.direction==='outbound');
    const inRow = paths.find(p=>p.direction==='inbound');
    const out = toDrawPts(outRow);
    const inboundPts = toDrawPts(inRow);
    setOutbound(out);
    setInbound(inboundPts);
    setHistOut([]); setHistIn([]); setRedoOut([]); setRedoIn([]); setSelectedPointIndex(null); setDirty(false);
    setDir("outbound");
    setFitKey((k) => k + 1);
    if (out.length === 0 && inboundPts.length === 0) {
      setStatus(`Route ${r.code} has no saved path yet. Draw outbound${r.oneWay ? "" : " and inbound"} points, then save.`);
    } else if (!r.oneWay && inboundPts.length === 0) {
      setStatus(`Route ${r.code} has no inbound path saved yet.`);
    } else if (out.length === 0) {
      setStatus(`Route ${r.code} has no outbound path saved yet.`);
    } else {
      setStatus(`Loaded ${r.code}. Editing uses saved draw points when available.`);
    }
  }

  function activePoints() { return dir === "outbound" ? outbound : inbound; }
  function setActivePointsRaw(next: {lat:number;lng:number}[]) { if (dir === "outbound") setOutbound(next); else setInbound(next); }
  function pushHistory() {
    const cur = activePoints();
    if (dir === "outbound") { setHistOut(h => [...h.slice(-60), cur]); setRedoOut([]); }
    else { setHistIn(h => [...h.slice(-60), cur]); setRedoIn([]); }
  }
  function setActivePoints(next: {lat:number;lng:number}[]) {
    pushHistory();
    setActivePointsRaw(next);
    setDirty(true);
    setSnapPreviewLine([]); setSnapPreviewStatus(null);
  }
  function undoPoint() {
    const hist = dir === "outbound" ? histOut : histIn;
    if (hist.length === 0) {
      // fallback: remove last point if no history stack (e.g. first action)
      const cur = activePoints();
      if (cur.length === 0) return;
      pushHistory();
      setActivePointsRaw(cur.slice(0, -1));
      setDirty(true);
      return;
    }
    const prev = hist[hist.length - 1];
    const cur = activePoints();
    if (dir === "outbound") { setHistOut(h => h.slice(0,-1)); setRedoOut(r => [...r, cur]); setOutbound(prev); }
    else { setHistIn(h => h.slice(0,-1)); setRedoIn(r => [...r, cur]); setInbound(prev); }
    setDirty(true); setSelectedPointIndex(null); setSnapPreviewLine([]);
  }
  function redoPoint() {
    const redo = dir === "outbound" ? redoOut : redoIn;
    if (redo.length === 0) return;
    const next = redo[redo.length - 1];
    const cur = activePoints();
    if (dir === "outbound") { setRedoOut(r => r.slice(0,-1)); setHistOut(h => [...h, cur]); setOutbound(next); }
    else { setRedoIn(r => r.slice(0,-1)); setHistIn(h => [...h, cur]); setInbound(next); }
    setDirty(true); setSelectedPointIndex(null); setSnapPreviewLine([]);
  }
  function deleteSelectedPoint() {
    if (selectedPointIndex === null) return;
    const cur = activePoints();
    if (selectedPointIndex < 0 || selectedPointIndex >= cur.length) return;
    if (cur.length <= 2) { setStatus("A route needs at least 2 points. Clear direction if you want to start over."); return; }
    const next = cur.filter((_, i) => i !== selectedPointIndex);
    setActivePoints(next);
    setSelectedPointIndex(null);
  }
  function insertPointAfterSelected() {
    const cur = activePoints();
    if (cur.length < 2) return;
    let idx = selectedPointIndex ?? (cur.length - 2);
    if (idx >= cur.length - 1) idx = cur.length - 2;
    if (idx < 0) idx = 0;
    const a = cur[idx];
    const b = cur[idx + 1];
    if (!a || !b) return;
    const mid = { lat: (a.lat + b.lat) / 2, lng: (a.lng + b.lng) / 2 };
    const next = [...cur.slice(0, idx + 1), mid, ...cur.slice(idx + 1)];
    setActivePoints(next);
    setSelectedPointIndex(idx + 1);
  }
  function copyOutboundToInboundReverse() {
    if (outbound.length < 2) { setStatus("Draw outbound first."); return; }
    pushHistoryFor("inbound");
    const reversed = [...outbound].reverse();
    setInbound(reversed);
    setDirty(true);
    setSnapPreviewLine([]); setSnapPreviewStatus(null);
    setSelectedPointIndex(null);
    setStatus("Copied outbound to inbound (reversed). Review and save.");
  }
  function pushHistoryFor(target: "outbound"|"inbound") {
    const cur = target === "outbound" ? outbound : inbound;
    if (target === "outbound") { setHistOut(h => [...h.slice(-60), cur]); setRedoOut([]); }
    else { setHistIn(h => [...h.slice(-60), cur]); setRedoIn([]); }
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || (e.target as HTMLElement | null)?.isContentEditable) return;
      const z = e.key.toLowerCase() === "z";
      const y = e.key.toLowerCase() === "y";
      if ((e.ctrlKey || e.metaKey) && z && !e.shiftKey) { e.preventDefault(); undoPoint(); }
      if ((e.ctrlKey || e.metaKey) && (y || (z && e.shiftKey))) { e.preventDefault(); redoPoint(); }
      if ((e.key === "Delete" || e.key === "Backspace") && selectedPointIndex !== null) { e.preventDefault(); deleteSelectedPoint(); }
      if (e.key === "Escape") { setSelectedPointIndex(null); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPointIndex, outbound, inbound, dir, histOut, histIn, redoOut, redoIn]);

  const selectedReport = useMemo(() => reports.find(r=>r.id===selectedReportId) ?? null, [reports, selectedReportId]);
  const filteredReports = useMemo(() => reports.filter(r => (reportStatusFilter==="all" || r.status===reportStatusFilter) && (reportTypeFilter==="all" || r.type===reportTypeFilter)), [reports, reportStatusFilter, reportTypeFilter]);
  const suggestedLine = useMemo(() => {
    const g:any = selectedReport?.suggestedSnappedGeometry;
    if (Array.isArray(g?.coordinates)) return g.coordinates.map((c:any)=>({lat:c[1], lng:c[0]}));
    const pts:any[] = selectedReport?.suggestedDrawPoints || [];
    return pts.map(p=>({lat:p.lat,lng:p.lng}));
  }, [selectedReport]);

  async function removeRoute() {
    if (!props.authUserId || !editing.id) return;
    const label = `${editing.code || "route"}${editing.name ? ` - ${editing.name}` : ""}`;
    if (!window.confirm(`Delete route "${label}"? This removes the route and its saved paths. This cannot be undone.`)) return;
    setSavingId("route-delete"); setError(null); setStatus(null);
    try {
      await deleteRoute(editing.id);
      await supabase.from("admin_audit_logs").insert({ actor_user_id: props.authUserId, action: "delete_route", entity: "routes", entity_id: editing.id, details: { code: editing.code, name: editing.name } });
      setStatus(`Deleted route ${editing.code || label}.`);
      setEditing({ area: "Cebu City", vehicleType: "traditional_jeepney", active: "active_or_inactive", oneWay: false, isActive: true });
      setOutbound([]); setInbound([]); setHistOut([]); setHistIn([]); setRedoOut([]); setRedoIn([]); setSelectedPointIndex(null); setDirty(false); setSnapPreviewLine([]); setSnapPreviewStatus(null); setSelectedReportId("");
      await load();
    } catch (e:any) { setError(e.message || "Failed to delete route."); }
    finally { setSavingId(null); }
  }

  async function previewSnap() {
    const ptsNow = activePoints();
    if (ptsNow.length < 2) return;
    setSavingId("preview"); setSnapPreviewStatus(null);
    try {
      const result = await snapPathToRoads(ptsNow);
      setSnapPreviewLine(result.snapped);
      setShowSnapPreview(true);
      setSnapPreviewStatus(result.status === "snapped" ? `Snap preview ready (${result.snapped.length} points).` : "Snap preview unavailable (showing fallback/original line).");
    } catch (e:any) {
      setSnapPreviewStatus(e?.message || "Failed to preview snap.");
    } finally {
      setSavingId(null);
    }
  }

  async function saveCurrentRoute() {
    if (!props.authUserId) return;
    const code = (editing.code || "").trim();
    const name = (editing.name || "").trim();
    if (!code || !name) { setError("Route code and name are required."); return; }
    if (outbound.length < 2) { setError("Add at least 2 outbound points before saving."); return; }
    if (!editing.oneWay && inbound.length < 2) { setError("Add at least 2 inbound points, or mark the route as one-way loop."); return; }
    setSavingId("route"); setError(null); setStatus(null);
    try {
      const routeId = await saveRoute({
        id: editing.id, code, name, area: (editing.area as any) || "Cebu City",
        vehicleType: (editing.vehicleType as any) || "traditional_jeepney", notes: editing.notes || "", sourceUrl: editing.sourceUrl || "",
        oneWay: !!editing.oneWay, isActive: editing.isActive !== false,
      }, props.authUserId);
      const outSnap = await snapPathToRoads(outbound);
      await saveRoutePath(routeId, "outbound", outbound, outSnap.snapped, outSnap.status);
      if (!editing.oneWay) {
        const inSnap = await snapPathToRoads(inbound);
        await saveRoutePath(routeId, "inbound", inbound, inSnap.snapped, inSnap.status);
      }
      await supabase.from("admin_audit_logs").insert({ actor_user_id: props.authUserId, action: "save_route", entity: "routes", entity_id: routeId, details: { code, outboundPoints: outbound.length, inboundPoints: inbound.length, oneWay: !!editing.oneWay } });
      setStatus(`Saved route ${code}.`); setEditing((p)=>({ ...p, id: routeId, code, name })); setDirty(false); setHistOut([]); setHistIn([]); setRedoOut([]); setRedoIn([]); await load();
    } catch (e:any) { setError(e.message || "Failed to save route."); }
    finally { setSavingId(null); }
  }

  function allowedReportStatuses(type: CommunityReport["type"]): ReportStatus[] {
    if (type === "route_suggestion" || type === "route_correction") return ["verified", "resolved", "dismissed", "hidden", "applied"];
    return ["verified", "resolved", "dismissed", "hidden"];
  }

  async function updateReportStatus(report: CommunityReport, next: ReportStatus) {
    if (!props.authUserId) return;
    if (!allowedReportStatuses(report.type).includes(next)) { setError(`"${next}" is not allowed for ${report.type.replace("_", " ")} reports.`); return; }
    setSavingId(report.id); setError(null);
    const patch: any = { status: next, updated_at: new Date().toISOString() };
    if (next === "resolved" || next === "applied" || next === "dismissed") patch.resolved_at = new Date().toISOString();
    const { error: e } = await supabase.from("community_reports").update(patch).eq("id", report.id);
    if (e) { setError(e.message); setSavingId(null); return; }
    await supabase.from("admin_audit_logs").insert({ actor_user_id: props.authUserId, action: "update_report_status", entity: "community_reports", entity_id: report.id, details: { from: report.status, to: next, type: report.type } });
    setStatus(`Report ${report.id.slice(0,8)} marked ${next}.`); setSavingId(null); await load();
  }

  const pts = activePoints();
  return (
    <div className="page-shell">
      <div className="page-hero"><div><p className="eyebrow">Admin</p><h1>Admin dashboard</h1><p className="hero-sub">Manage fare settings, draw jeepney routes (inbound/outbound), and moderate community reports.</p></div></div>
      {error && <div className="inline-note error" role="alert" style={{ marginBottom: 12 }}>{error}</div>}
      {status && <div className="inline-note" role="status" style={{ marginBottom: 12 }}>{status}</div>}
      <div className="admin-tabs" role="tablist" aria-label="Admin sections">
        {(["routes","community","fares","audit"] as const).map(t => <button key={t} type="button" role="tab" aria-selected={tab===t} className={"admin-tab" + (tab===t?" active":"")} onClick={()=>setTab(t)}>{t[0].toUpperCase()+t.slice(1)}</button>)}
      </div>

      {tab === "routes" && (
        <section className="planner-block">
          <div className="block-head"><div><div className="block-title">Route editor</div><div className="block-sub">Create/edit a route and draw the actual vehicle path. Click the map to add points. Save will snap the line to roads (Mapbox).</div></div><button type="button" className="ghost-btn" onClick={()=>void load()}>{loading?"Loading...":"Refresh"}</button></div>
          <div className="route-layout">
            <div style={{display:"grid", gap:10}}>
              <label className="field-label">Existing route<select className="select" value={editing.id || ""} onChange={(e)=>{ const r=routes.find(x=>x.id===e.target.value); if(r) void editRoute(r); else { setEditing({ area:"Cebu City", vehicleType:"traditional_jeepney", active:"active_or_inactive", oneWay:false, isActive:true }); setOutbound([]); setInbound([]); setHistOut([]); setHistIn([]); setRedoOut([]); setRedoIn([]); setSelectedPointIndex(null); setDirty(false); setSnapPreviewLine([]); setSnapPreviewStatus(null); setStatus(null); } }}>
                <option value="">New route</option>
                {routes.map(r => <option key={r.id} value={r.id}>{r.code} - {r.name}</option>)}
              </select></label>
              <label className="field-label">Code<input className="search-input" value={editing.code||""} onChange={e=>setEditing(p=>({...p,code:e.target.value}))} placeholder="04L" /></label>
              <label className="field-label">Name<input className="search-input" value={editing.name||""} onChange={e=>setEditing(p=>({...p,name:e.target.value}))} placeholder="Lahug to SM City Cebu" /></label>
              <label className="field-label">Area<select className="select" value={editing.area||"Cebu City"} onChange={e=>setEditing(p=>({...p,area:e.target.value as any}))}><option>Cebu City</option><option>Mandaue City</option><option>Mactan Island</option></select></label>
              <label style={{display:"inline-flex", gap:8, alignItems:"center"}}><input type="checkbox" checked={!!editing.oneWay} onChange={e=>{ const oneWay = e.target.checked; setEditing(p=>({...p,oneWay})); if (oneWay) setDir("outbound"); }} /> One-way loop (no inbound)</label>
              <label className="field-label">Notes<input className="search-input" value={editing.notes||""} onChange={e=>setEditing(p=>({...p,notes:e.target.value}))} /></label>
              <div style={{display:"flex", gap:8, flexWrap:"wrap"}}>
                <button type="button" className={dir==="outbound"?"primary-btn":"ghost-btn"} onClick={()=>setDir("outbound")}>Outbound ({outbound.length})</button>
                {!editing.oneWay && <button type="button" className={dir==="inbound"?"primary-btn":"ghost-btn"} onClick={()=>setDir("inbound")}>Inbound ({inbound.length})</button>}
                <button type="button" className="ghost-btn" onClick={()=>setActivePoints(pts.slice(0,-1))}>Undo point</button>
                <button type="button" className="ghost-btn" onClick={()=>setActivePoints([])}>Clear direction</button>
              </div>
              <div className="muted" style={{fontSize:12}}>Drawing: <strong>{dir}</strong>. Click map to add route points. First click sets A marker; subsequent clicks extend the line.</div>
              {(outbound.length < 2 || (!editing.oneWay && inbound.length < 2)) && (
                <div className="muted" style={{fontSize:12}}>
                  {outbound.length < 2 ? "Add at least 2 outbound points to save." : "Add at least 2 inbound points, or mark as one-way loop."}
                </div>
              )}
              <div style={{display:"flex", gap:8, flexWrap:"wrap"}}>
                <button type="button" className="primary-btn" onClick={()=>void saveCurrentRoute()} disabled={savingId==="route" || savingId==="route-delete" || outbound.length < 2 || (!editing.oneWay && inbound.length < 2)}>{savingId==="route"?"Saving...":"Save route + snapped paths"}</button>
                {editing.id && <button type="button" className="ghost-btn" onClick={()=>void removeRoute()} disabled={savingId==="route" || savingId==="route-delete"} style={{color:"#b42318", borderColor:"#f2c8c4"}}>{savingId==="route-delete"?"Deleting...":"Delete route"}</button>}
              </div>
            </div>
            <div style={{display:"grid", gap:10}}>
              <div className="route-map-toolbar" aria-label="Route drawing controls">
                <div className="route-map-toolbar-group">
                  <button type="button" className={dir==="outbound"?"primary-btn":"ghost-btn"} onClick={()=>{ setDir("outbound"); setSelectedPointIndex(null); setFitKey(k=>k+1); }}>Outbound ({outbound.length})</button>
                  {!editing.oneWay && <button type="button" className={dir==="inbound"?"primary-btn":"ghost-btn"} onClick={()=>{ setDir("inbound"); setSelectedPointIndex(null); setFitKey(k=>k+1); }}>Inbound ({inbound.length})</button>}
                  {dirty && <span className="route-dirty-pill">Unsaved changes</span>}
                </div>
                <div className="route-map-toolbar-group">
                  <button type="button" className="ghost-btn" onClick={undoPoint} disabled={pts.length===0 && (dir==="outbound"?histOut.length===0:histIn.length===0)}>Undo</button>
                  <button type="button" className="ghost-btn" onClick={redoPoint} disabled={(dir==="outbound"?redoOut.length===0:redoIn.length===0)}>Redo</button>
                  <button type="button" className="ghost-btn" onClick={insertPointAfterSelected} disabled={pts.length<2}>Insert point</button>
                  <button type="button" className="ghost-btn" onClick={deleteSelectedPoint} disabled={selectedPointIndex===null || pts.length<=2}>Delete point</button>
                  <button type="button" className="ghost-btn" onClick={()=>setActivePoints([])} disabled={pts.length===0}>Clear</button>
                  <button type="button" className="ghost-btn" onClick={()=>setFitKey(k=>k+1)} disabled={pts.length===0}>Fit</button>
                </div>
              </div>

              <CommuteMap
                origin={pts[0] ? { label: `${editing.code||"Route"} ${dir} start`, lat: pts[0].lat, lng: pts[0].lng } : null}
                dest={pts.length>1 ? { label: `${editing.code||"Route"} ${dir} end`, lat: pts[pts.length-1].lat, lng: pts[pts.length-1].lng } : null}
                routeLine={pts}
                extraLine={showSnapPreview && snapPreviewLine.length>1 ? snapPreviewLine : suggestedLine}
                extraLineColor={showSnapPreview && snapPreviewLine.length>1 ? "#2563eb" : "#c2410c"}
                pins={selectedReport ? [{lat:selectedReport.lat,lng:selectedReport.lng,color:"#c2410c",label:"!",title:"Reported location"}] : []}
                activePick="origin"
                fitKey={fitKey}
                fitMode="fitKeyOnly"
                mapTitle="Route path map"
                mapHelpText={`Drawing ${dir}. Click to add points. Drag any point to adjust. Right-click map to undo. Use Fit when needed.`}
                activePickLabel={`Drawing ${dir} path${dirty ? " (unsaved)" : ""}`}
                originLabel="Route start"
                destLabel="Route end"
                mapAriaLabel="Interactive map. Click to add route path points. Right-click to undo last point."
                showABControls={false}
                showMyLocation={false}
                clearLabel="Clear direction points"
                leftControls={(
                  <div className="map-left-action-stack">
                    <button type="button" className="map-ctrl" onClick={copyOutboundToInboundReverse} disabled={outbound.length<2 || !!editing.oneWay} title="Copy outbound path to inbound (reversed)"><span className="map-ctrl-label">Copy to inbound</span></button>
                    <button type="button" className="map-ctrl" onClick={()=>void previewSnap()} disabled={pts.length<2 || savingId==="preview"}><span className="map-ctrl-label">{savingId==="preview"?"Snapping...":"Preview road snap"}</span></button>
                    <button type="button" className="map-ctrl" onClick={()=>{ setShowSnapPreview(v=>!v); if(!snapPreviewLine.length) void previewSnap(); }} disabled={pts.length<2}><span className="map-ctrl-label">{showSnapPreview?"Hide road snap":"Show road snap"}</span></button>
                  </div>
                )}
                onMapClick={(p)=>{ setActivePoints([...pts,p]); setSelectedPointIndex(pts.length); }}
                onPick={(p)=>{ setActivePoints([...pts,p]); setSelectedPointIndex(pts.length); }}
                onDragOrigin={(p)=>{ if(pts.length){ const n=[...pts]; n[0]=p; setActivePoints(n);} }}
                onDragDest={(p)=>{ if(pts.length){ const n=[...pts]; n[n.length-1]=p; setActivePoints(n);} }}
                onMovePoint={(index,p)=>{ if(index<0||index>=pts.length) return; const n=[...pts]; n[index]=p; setActivePoints(n); setSelectedPointIndex(index); }}
                onDeletePoint={(index)=>{ if(pts.length<=2) return; const n=pts.filter((_,i)=>i!==index); setActivePoints(n); setSelectedPointIndex(null); }}
                onSelectPoint={(index)=>setSelectedPointIndex(index)}
                editPoints={pts}
                selectedPointIndex={selectedPointIndex}
                onUndo={undoPoint}
                onUseMyLocation={()=>{}}
                onClear={()=>setActivePoints([])}
                onSwap={()=>{}}
                locating={false}
              />
              {snapPreviewStatus && <div className="muted" style={{fontSize:12}}>{snapPreviewStatus}</div>}
              {selectedReport && <div className="inline-note" style={{marginTop:10}}><strong>Previewing report:</strong> {REPORT_TYPE_LABELS[selectedReport.type]} ({selectedReport.status}){selectedReport.locationLabel ? ` - ${selectedReport.locationLabel}` : ""}. Orange dashed line shows the suggested path.</div>}
            </div>
          </div>
        </section>
      )}

      {tab === "community" && (
        <section className="planner-block">
          <div className="block-head">
            <div>
              <div className="block-title">Community moderation</div>
              <div className="block-sub">Review commuter reports with exact location context. Flood/traffic expire after 24h.</div>
            </div>
            <button type="button" className="ghost-btn" onClick={()=>void load()}>{loading?"Loading...":"Refresh"}</button>
          </div>

          <div style={{display:"flex", gap:8, flexWrap:"wrap", marginBottom:12}}>
            <label className="field-label" style={{minWidth:180, flex:"1 1 180px"}}>Status
              <select className="select" value={reportStatusFilter} onChange={e=>setReportStatusFilter(e.target.value as any)}>
                <option value="all">All statuses</option>
                {(["unverified","verified","resolved","dismissed","applied","hidden"] as const).map(sv => <option key={sv} value={sv}>{sv}</option>)}
              </select>
            </label>
            <label className="field-label" style={{minWidth:220, flex:"1 1 220px"}}>Type
              <select className="select" value={reportTypeFilter} onChange={e=>setReportTypeFilter(e.target.value as any)}>
                <option value="all">All types</option>
                {Object.entries(REPORT_TYPE_LABELS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>

          {filteredReports.length===0 ? <div className="inline-note">No reports match these filters.</div> : (
            <div className="admin-community-layout">
              <div style={{display:"grid", gap:10}}>
                {filteredReports.map(r => (
                  <article key={r.id} className={"admin-report-card" + (selectedReportId===r.id ? " active" : "")} onClick={()=>setSelectedReportId(r.id)}>
                    <div style={{display:"flex", justifyContent:"space-between", gap:8, flexWrap:"wrap", alignItems:"flex-start"}}>
                      <strong style={{fontSize:14}}>{REPORT_TYPE_LABELS[r.type]}</strong>
                      <span className={"community-status-badge " + r.status}>{r.status}</span>
                    </div>
                    <div className="muted" style={{fontSize:12, marginTop:8, lineHeight:1.75}}>
                      <div><strong style={{color:"var(--ink-2)"}}>Location:</strong> {r.locationLabel || "No location label"}{r.area ? ` · ${r.area}` : ""}</div>
                      <div><strong style={{color:"var(--ink-2)"}}>Coordinates:</strong> {Number.isFinite(r.lat) && Number.isFinite(r.lng) ? `${r.lat.toFixed(5)}, ${r.lng.toFixed(5)}` : "No pin"}</div>
                      {r.direction && r.direction!=="unknown" ? <div><strong style={{color:"var(--ink-2)"}}>Direction:</strong> {r.direction}</div> : null}
                      <div><strong style={{color:"var(--ink-2)"}}>Reported:</strong> {new Date(r.createdAt).toLocaleString()}</div>
                      {r.expiresAt ? <div><strong style={{color:"var(--ink-2)"}}>Expires:</strong> {new Date(r.expiresAt).toLocaleString()}</div> : null}
                    </div>
                    <p style={{margin:"8px 0 0", lineHeight:1.7, fontSize:14, color:"var(--muted)"}}>{r.description}</p>
                    <div style={{display:"flex", gap:8, flexWrap:"wrap", marginTop:10}}>
                      <button type="button" className="ghost-btn" onClick={(e)=>{ e.stopPropagation(); setSelectedReportId(r.id); }}>Preview on map</button>
                    </div>
                    <div style={{display:"flex", gap:8, flexWrap:"wrap", marginTop:10}}>
                      {allowedReportStatuses(r.type).map(sv => <button key={sv} type="button" className="ghost-btn" disabled={savingId===r.id} onClick={(e)=>{ e.stopPropagation(); void updateReportStatus(r,sv); }}>{sv}</button>)}
                      {(r.type === "route_suggestion" || r.type === "route_correction") && r.routeId && <button type="button" className="primary-btn" onClick={(e)=>{ e.stopPropagation(); const rr=routes.find(x=>x.id===r.routeId); if(rr) { void editRoute(rr); setTab("routes"); } }}>Open route editor</button>}
                    </div>
                  </article>
                ))}
              </div>

              <div className="admin-report-preview">
                <div className="block-title" style={{marginBottom:8}}>Report location</div>
                {selectedReport ? (
                  <>
                    <div className="muted" style={{fontSize:12, marginBottom:10, lineHeight:1.75}}>
                      <strong style={{color:"var(--ink-2)"}}>{REPORT_TYPE_LABELS[selectedReport.type]}</strong> · {selectedReport.status}<br/>
                      {selectedReport.locationLabel || selectedReport.area || "No location label"}<br/>
                      {Number.isFinite(selectedReport.lat) && Number.isFinite(selectedReport.lng) ? `${selectedReport.lat.toFixed(5)}, ${selectedReport.lng.toFixed(5)}` : "No coordinates"}
                    </div>
                    <div style={{minHeight:320}}>
                      <CommuteMap
                        origin={Number.isFinite(selectedReport.lat)&&Number.isFinite(selectedReport.lng) ? { label: selectedReport.locationLabel || "Report location", lat: selectedReport.lat, lng: selectedReport.lng } : null}
                        dest={null}
                        routeLine={[]}
                        extraLine={(Array.isArray(selectedReport.suggestedDrawPoints) && selectedReport.suggestedDrawPoints.length>=2) ? (selectedReport.suggestedDrawPoints as any[]).map((pp:any)=>({lat:Number(pp.lat),lng:Number(pp.lng)})).filter((pp:any)=>Number.isFinite(pp.lat)&&Number.isFinite(pp.lng)) : []}
                        extraLineColor="#c2410c"
                        pins={Number.isFinite(selectedReport.lat)&&Number.isFinite(selectedReport.lng) ? [{lat:selectedReport.lat,lng:selectedReport.lng,color:selectedReport.type==="flood"?"#1d4ed8":selectedReport.type==="congestion"?"#b45309":"#7c3aed",label:"!",title:selectedReport.locationLabel || "Reported location"}] : []}
                        activePick="origin"
                        fitKey={"admin-report-" + selectedReport.id}
                        mapTitle="Reported location map"
                        mapHelpText="Pin shows the exact reported location. Orange line shows suggested route path when provided."
                        activePickLabel="Report preview"
                        originLabel="Report pin"
                        destLabel="Destination"
                        showABControls={false}
                        showMyLocation={false}
                        clearLabel="Clear"
                        onPick={()=>{}}
                        onDragOrigin={()=>{}}
                        onDragDest={()=>{}}
                        onUseMyLocation={()=>{}}
                        onSwap={()=>{}}
                        onClear={()=>{}}
                      />
                    </div>
                  </>
                ) : (
                  <div className="inline-note">Select a report to preview its exact location on the map.</div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {tab === "fares" && (
        <section className="planner-block" aria-labelledby="fare-rates-title">
          <div className="block-head"><div><div className="block-title" id="fare-rates-title">Fare rates</div><div className="block-sub">Update fare parameters used as the reference configuration.</div></div><button type="button" className="ghost-btn" onClick={() => void load()} disabled={loading}>{loading ? "Loading..." : "Refresh"}</button></div>
          {loading ? <p className="muted">Loading fare rates...</p> : (
            <div style={{ display: "grid", gap: 12 }}>
              {rates.map((rate) => (
                <div key={rate.id} style={{ border: "1px solid var(--line)", borderRadius: 14, padding: 14, background: "var(--bg)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 10, flexWrap: "wrap" }}><div><strong style={{ textTransform: "capitalize" }}>{rate.vehicle_type}</strong><div className="muted" style={{ fontSize: 12 }}>Last updated: {new Date(rate.updated_at).toLocaleString()}</div></div><label style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 13 }}><input type="checkbox" checked={rate.is_active} onChange={(e) => updateRate(rate.id, { is_active: e.target.checked })} />Active</label></div>
                  <div className="ride-details-grid">
                    <label className="field-label">Base fare (PHP)<input className="search-input" type="number" min="0" step="0.1" value={rate.base_fare} onChange={(e) => updateRate(rate.id, { base_fare: Number(e.target.value) })} /></label>
                    <label className="field-label">Included km<input className="search-input" type="number" min="0" step="0.1" value={rate.included_km} onChange={(e) => updateRate(rate.id, { included_km: Number(e.target.value) })} /></label>
                    <label className="field-label">Per km (PHP)<input className="search-input" type="number" min="0" step="0.1" value={rate.per_km} onChange={(e) => updateRate(rate.id, { per_km: Number(e.target.value) })} /></label>
                    <label className="field-label">Discount %<input className="search-input" type="number" min="0" max="100" step="1" value={rate.discount_percent} onChange={(e) => updateRate(rate.id, { discount_percent: Number(e.target.value) })} /></label>
                  </div>
                  <div style={{ marginTop: 12, display: "flex", justifyContent: "flex-end" }}><button type="button" className="primary-btn" onClick={() => void saveFareRate(rate)} disabled={savingId === rate.id}>{savingId === rate.id ? "Saving..." : "Save changes"}</button></div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "audit" && (
        <section className="planner-block" aria-labelledby="audit-title">
          <div className="block-head"><div><div className="block-title" id="audit-title">Audit log</div><div className="block-sub">Recent admin actions (latest 20).</div></div></div>
          {logs.length === 0 ? <p className="muted">No admin actions logged yet.</p> : (
            <div style={{ display: "grid", gap: 8 }}>
              {logs.map((log) => (<div key={log.id} style={{ border: "1px solid var(--line)", borderRadius: 10, padding: "10px 12px", background: "var(--bg)" }}><div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><strong style={{ fontSize: 13 }}>{log.action}</strong><span className="muted" style={{ fontSize: 12 }}>{new Date(log.created_at).toLocaleString()}</span></div><div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{log.entity}{log.entity_id ? ` • ${log.entity_id}` : ""}</div></div>))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

