import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { computeFare, DEFAULT_TARIFFS, formatPeso, round2 } from "../lib/fare";
import { reverseGeocode, routeOsrm, searchPlaces } from "../lib/geo";
import type { FareBreakdown, LatLng, PassengerType, Place, SavedPlace, Tariff, Trip, User, VehicleType } from "../lib/types";
const CommuteMap = lazy(() => import("../components/CommuteMap").then((m) => ({ default: m.CommuteMap })));
import { RoutePlanner } from "../components/RoutePlanner";
import { FareSummaryCard } from "../components/FareSummaryCard";
import { RouteSelector } from "../components/RouteSelector";
import { FareBanner } from "../components/FareBanner";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { BottomSheet } from "../components/BottomSheet";
import { ALL_ROUTES, type TransitRoute, suggestRoutes } from "../lib/routes";
import { loadRoutes, loadRoutePaths } from "../lib/routesRepo";
import { loadRouteAlerts } from "../lib/communityRepo";
import { REPORT_TYPE_LABELS, reportSeverity, timeAgo, anonymousLabel, type CommunityReport } from "../lib/community";
import { passengerLabel } from "../lib/passenger";

function uid() { return Math.random().toString(36).slice(2, 10); }

function haversineKm(a: LatLng, b: LatLng) {
  const R = 6371;
  const toRad = (v: number) => (v * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const h = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
function projectToSegment(p: LatLng, a: LatLng, b: LatLng) {
  const lat0 = ((a.lat + b.lat) / 2) * Math.PI / 180;
  const ax = a.lng * Math.cos(lat0), ay = a.lat;
  const bx = b.lng * Math.cos(lat0), by = b.lat;
  const px = p.lng * Math.cos(lat0), py = p.lat;
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { point: { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t }, t };
}
function nearestOnPolyline(p: LatLng, line: LatLng[]) {
  let best = { point: line[0], index: 0, t: 0, distKm: Infinity, alongKm: 0 };
  let cum = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1];
    const proj = projectToSegment(p, a, b);
    const d = haversineKm(p, proj.point);
    const along = cum + haversineKm(a, proj.point);
    if (d < best.distKm) best = { point: proj.point, index: i, t: proj.t, distKm: d, alongKm: along };
    cum += haversineKm(a, b);
  }
  return best;
}
function slicePolyline(line: LatLng[], start: { index: number; t: number; point: LatLng }, end: { index: number; t: number; point: LatLng }) {
  if (start.index > end.index || (start.index === end.index && start.t > end.t)) {
    const rev = slicePolyline(line, end, start);
    return [...rev].reverse();
  }
  const pts: LatLng[] = [start.point];
  for (let i = start.index + 1; i <= end.index; i++) pts.push(line[i]);
  pts.push(end.point);
  return pts.filter((p, i) => i === 0 || haversineKm(p, pts[i - 1]) > 0.0005);
}

type Props = {
  user: User | null;
  authUserId: string | null;
  tariffs: Record<VehicleType, Tariff>;
  onLogTrip: (trip: Omit<Trip, "id" | "at">) => void;
  onSignIn: () => void;
  onOpenCommunity?: (routeId?: string) => void;
  budget?: { period: "daily" | "weekly" | "monthly"; amount: number };
  spent?: number;
  budgetThreshold?: number;
  focusedReport?: CommunityReport | null;
  onClearFocusedReport?: () => void;
};

const SAVED_PLACES_KEY = "farewise-saved-places";

function loadSavedPlaces(authUserId: string | null): SavedPlace[] {
  if (!authUserId) return [];
  try {
    const raw = localStorage.getItem(`${SAVED_PLACES_KEY}:${authUserId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function FareCheckPage({ user, authUserId, tariffs, onLogTrip, onSignIn, onOpenCommunity, budget, spent = 0, budgetThreshold = 80, focusedReport, onClearFocusedReport }: Props) {
  const [originQuery, setOriginQuery] = useState("");
  const [destQuery, setDestQuery] = useState("");
  const [origin, setOrigin] = useState<Place | null>(null);
  const [dest, setDest] = useState<Place | null>(null);
  const [originSug, setOriginSug] = useState<Place[]>([]);
  const [destSug, setDestSug] = useState<Place[]>([]);
  const [activePick, setActivePick] = useState<"origin" | "dest">("origin");
  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>(() => loadSavedPlaces(authUserId));
  const [routeLine, setRouteLine] = useState<LatLng[]>([]);
  const [routeDistanceKm, setRouteDistanceKm] = useState<number | null>(null);
  const [routes, setRoutes] = useState<TransitRoute[]>(ALL_ROUTES);
  const [routeAlerts, setRouteAlerts] = useState<CommunityReport[]>([]);
  useEffect(() => { void loadRoutes().then(setRoutes); }, []);
  const suggestions = useMemo(() => (origin && dest ? suggestRoutes(routes, origin.label, dest.label, 3) : []), [origin, dest, routes]);
  const [distanceKm, setDistanceKm] = useState(0);
  const [vehicleType, setVehicleType] = useState<VehicleType>("traditional_jeepney");
  const [passengerType, setPassengerType] = useState<PassengerType>("regular");
  const [breakdown, setBreakdown] = useState<FareBreakdown | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [locating, setLocating] = useState(false);
  const [amountPaid, setAmountPaid] = useState("");
  const [distanceMode, setDistanceMode] = useState<"route" | "road" | "manual">("road");

  const [selectedRoute, setSelectedRoute] = useState<TransitRoute | null>(null);
  const [routePathDir, setRoutePathDir] = useState<"outbound" | "inbound">("outbound");
  const [routePathOutbound, setRoutePathOutbound] = useState<LatLng[]>([]);
  const [routePathInbound, setRoutePathInbound] = useState<LatLng[]>([]);
  const [routePathFitKey, setRoutePathFitKey] = useState(0);
  const [desktopPanelOpen, setDesktopPanelOpen] = useState(false);
  const [sheetSnap, setSheetSnap] = useState<"collapsed" | "half" | "expanded" | "free">("collapsed");
  const routePathRef = useRef({ dir: "outbound" as "outbound" | "inbound", outbound: [] as LatLng[], inbound: [] as LatLng[] });
  routePathRef.current = { dir: routePathDir, outbound: routePathOutbound, inbound: routePathInbound };
  const selectedRouteRef = useRef<TransitRoute | null>(null);
  selectedRouteRef.current = selectedRoute;

  useEffect(() => {
    if (!selectedRoute) { setRoutePathOutbound([]); setRoutePathInbound([]); setRoutePathDir("outbound"); return; }
    let cancelled = false;
    void (async () => {
      const paths = await loadRoutePaths(selectedRoute.id);
      if (cancelled) return;
      const toGeomPts = (geom: any) => Array.isArray(geom?.coordinates) ? geom.coordinates.map((c: any) => ({ lat: Number(c[1]), lng: Number(c[0]) })).filter((p: any) => Number.isFinite(p.lat) && Number.isFinite(p.lng)) : [];
      const toDrawPts = (row: any) => {
        const d = Array.isArray(row?.draw_points) ? row.draw_points.map((p: any) => ({ lat: Number(p.lat), lng: Number(p.lng) })).filter((p: any) => Number.isFinite(p.lat) && Number.isFinite(p.lng)) : [];
        return d.length >= 2 ? d : toGeomPts(row?.snapped_geometry);
      };
      const out = toDrawPts(paths.find((p) => p.direction === "outbound"));
      const inbound = toDrawPts(paths.find((p) => p.direction === "inbound"));
      setRoutePathOutbound(out);
      setRoutePathInbound(inbound);
      setRoutePathDir(out.length >= 2 ? "outbound" : inbound.length >= 2 ? "inbound" : "outbound");
      if (out.length >= 2 || inbound.length >= 2) setRoutePathFitKey((k) => k + 1);
    })();
    return () => { cancelled = true; };
  }, [selectedRoute?.id]);

  useEffect(() => {
    const has = routePathOutbound.length >= 2 || routePathInbound.length >= 2;
    if (origin && dest && selectedRoute && has) {
      void computeRoute(origin, dest);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routePathDir, routePathOutbound, routePathInbound]);

  // --- Search suggestions ---
  useEffect(() => {
    if (originQuery.trim().length < 3 || origin?.label === originQuery) { setOriginSug([]); return; }
    const t = setTimeout(async () => { try { setOriginSug(await searchPlaces(originQuery)); } catch { /* ignore */ } }, 350);
    return () => clearTimeout(t);
  }, [originQuery, origin]);
  useEffect(() => {
    if (destQuery.trim().length < 3 || dest?.label === destQuery) { setDestSug([]); return; }
    const t = setTimeout(async () => { try { setDestSug(await searchPlaces(destQuery)); } catch { /* ignore */ } }, 350);
    return () => clearTimeout(t);
  }, [destQuery, dest]);

  function syncDistance(km: number) { setDistanceKm(round2(km)); }

  const routeTimer = useRef<number | null>(null);
  const routeReq = useRef(0);

  async function computeRoute(a: Place, b: Place) {
    const req = ++routeReq.current;
    setLoadingRoute(true); setError(""); setStatus("Calculating route...");
    try {
      const rp = routePathRef.current;
      const activePath = rp.dir === "inbound" ? rp.inbound : rp.outbound;
      const useRoutePath = !!selectedRouteRef.current && activePath.length >= 2;

      if (useRoutePath) {
        const start = nearestOnPolyline(a, activePath);
        const end = nearestOnPolyline(b, activePath);
        let distKm = Math.abs(end.alongKm - start.alongKm);
        let seg = slicePolyline(activePath, start, end);
        let directionNote = "";

        // If points are in reverse order on this direction, try the other direction if available.
        if (end.alongKm < start.alongKm) {
          const otherDir = rp.dir === "outbound" ? "inbound" : "outbound";
          const otherPath = otherDir === "inbound" ? rp.inbound : rp.outbound;
          if (otherPath.length >= 2) {
            const s2 = nearestOnPolyline(a, otherPath);
            const e2 = nearestOnPolyline(b, otherPath);
            if (e2.alongKm >= s2.alongKm) {
              // auto-switch to the direction that matches travel order
              distKm = Math.abs(e2.alongKm - s2.alongKm);
              seg = slicePolyline(otherPath, s2, e2);
              directionNote = ` (switched to ${otherDir} direction)`;
              setRoutePathDir(otherDir);
            } else {
              directionNote = " (points are in reverse order on route)";
            }
          } else {
            directionNote = " (points are in reverse order on route)";
          }
        }

        if (req !== routeReq.current) return;
        setRouteLine(seg);
        setRouteDistanceKm(distKm);
        syncDistance(distKm);
        setDistanceMode("route");
        setStatus(`Fare based on ${selectedRouteRef.current?.code ?? "selected route"} route path${directionNote}.`);
        return;
      }

      const r = await routeOsrm(a, b);
      if (req !== routeReq.current) return;
      setRouteLine(r.geometry);
      setRouteDistanceKm(r.distanceKm);
      syncDistance(r.distanceKm);
      setDistanceMode("road");
      setStatus("");
    } catch {
      if (req !== routeReq.current) return;
      setError("No road route found. Move pins closer to a road, or enter distance manually.");
      setRouteLine([]);
      setRouteDistanceKm(null);
      setStatus("");
    } finally {
      if (req === routeReq.current) setLoadingRoute(false);
    }
  }

  function scheduleComputeRoute(a: Place, b: Place, delay = 350) {
    if (routeTimer.current) window.clearTimeout(routeTimer.current);
    setLoadingRoute(true);
    routeTimer.current = window.setTimeout(() => { void computeRoute(a, b); }, delay);
  }



  async function applyPoint(which: "origin" | "dest", point: LatLng, opts?: { debounce?: boolean }) {
    setError("");
    const rp = routePathRef.current;
    const activePath = rp.dir === "inbound" ? rp.inbound : rp.outbound;
    const useRouteSnap = !!selectedRouteRef.current && activePath.length >= 2;
    const snapped = useRouteSnap ? nearestOnPolyline(point, activePath) : null;
    const finalPoint = snapped ? snapped.point : point;
    try {
      const label = await reverseGeocode(finalPoint);
      const place: Place = { label, lat: finalPoint.lat, lng: finalPoint.lng };
      if (which === "origin") {
        setOrigin(place); setOriginQuery(label); setOriginSug([]);
        if (dest) (opts?.debounce ? scheduleComputeRoute(place, dest) : void computeRoute(place, dest));
        else setActivePick("dest");
      } else {
        setDest(place); setDestQuery(label); setDestSug([]);
        if (origin) (opts?.debounce ? scheduleComputeRoute(origin, place) : void computeRoute(origin, place));
      }
    } catch {
      const place: Place = { label: `${finalPoint.lat.toFixed(5)}, ${finalPoint.lng.toFixed(5)}`, lat: finalPoint.lat, lng: finalPoint.lng };
      if (which === "origin") {
        setOrigin(place); setOriginQuery(place.label);
        if (dest) (opts?.debounce ? scheduleComputeRoute(place, dest) : void computeRoute(place, dest));
        else setActivePick("dest");
      } else {
        setDest(place); setDestQuery(place.label);
        if (origin) (opts?.debounce ? scheduleComputeRoute(origin, place) : void computeRoute(origin, place));
      }
    }
    if (snapped) setStatus(`Snapped to ${selectedRouteRef.current?.code ?? "route"} ${rp.dir} route.`);
  }

  function swapPoints() {
    const o = origin, d = dest;
    setOrigin(d); setDest(o);
    setOriginQuery(d?.label ?? ""); setDestQuery(o?.label ?? "");
    setOriginSug([]); setDestSug([]);
    if (d && o) void computeRoute(d, o);
  }

  function useMyLocation() {
    if (!navigator.geolocation) { setError("Geolocation is not supported on this device."); return; }
    setLocating(true); setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLocating(false); void applyPoint("origin", { lat: pos.coords.latitude, lng: pos.coords.longitude }); },
      () => { setLocating(false); setError("Could not get your location. Allow location access or pick on the map."); },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function clearAll() {
    setOrigin(null); setDest(null); setOriginQuery(""); setDestQuery(""); setOriginSug([]); setDestSug([]);
    setRouteLine([]); setRouteDistanceKm(null); setBreakdown(null); setDistanceKm(0); setVehicleType("traditional_jeepney");
    setError(""); setStatus(""); setActivePick("origin"); setSelectedRoute(null);
  }

  // live fare calculation
  useEffect(() => {
    if (distanceKm <= 0) { setBreakdown(null); return; }
    setBreakdown(computeFare({ legs: [{ vehicleType, distanceKm }], passengerType, tariffs }));
  }, [distanceKm, vehicleType, passengerType, tariffs]);

  const totalDistance = distanceKm;

  // --- Trip logging (delegated to parent for persistence) ---
  function handleLogTrip() {
    if (!user) return;
    if (!breakdown) return;
    const trip: Omit<Trip, "id" | "at"> = {
      origin: origin?.label ?? "Origin", destination: dest?.label ?? "Destination",
      distanceKm: totalDistance, vehicleType, passengerType,
      fare: breakdown.total, amountPaid: Number(amountPaid) > 0 ? Number(amountPaid) : breakdown.total,
      routeCode: selectedRoute?.code,
      routeName: selectedRoute?.name,
    };
    onLogTrip(trip);
    setAmountPaid("");
    setStatus("Trip logged to your budget.");
  }

  function savePreset(name: "Home" | "School" | "Work") {
    if (!authUserId) { setStatus("Sign in to save Home, School, and Work locations."); onSignIn(); return; }
    const p = activePick === "origin" ? origin : dest;
    if (!p) { setStatus(`Pick a ${activePick === "origin" ? "origin" : "destination"} point first, then save it as ${name}.`); return; }
    setSavedPlaces((prev) => {
      const existing = prev.find((sp) => sp.name === name);
      const next: SavedPlace = { id: existing?.id ?? uid(), name, label: p.label, lat: p.lat, lng: p.lng };
      const filtered = prev.filter((sp) => sp.name !== name);
      const updated = [...filtered, next];
      try { if (authUserId) localStorage.setItem(`${SAVED_PLACES_KEY}:${authUserId}`, JSON.stringify(updated)); } catch { /* ignore */ }
      return updated;
    });
    setStatus(`${name} saved as ${p.label}.`);
  }

  function useSavedPlace(sp: SavedPlace) {
    const place: Place = { label: sp.label, lat: sp.lat, lng: sp.lng };
    if (activePick === "origin") { setOrigin(place); setOriginQuery(place.label); setOriginSug([]); if (dest) void computeRoute(place, dest); else setActivePick("dest"); }
    else { setDest(place); setDestQuery(place.label); setDestSug([]); if (origin) void computeRoute(origin, place); }
  }

  function handleRouteSelect(route: TransitRoute | null) {
    setSelectedRoute(route);
    if (route) void loadRouteAlerts(route.id).then(setRouteAlerts);
    else setRouteAlerts([]);
  }

  const activeRoutePath = routePathDir === "inbound" ? routePathInbound : routePathOutbound;
  const hasRoutePath = routePathOutbound.length >= 2 || routePathInbound.length >= 2;
  const hasBothRoutePaths = routePathOutbound.length >= 2 && routePathInbound.length >= 2;
  const routeEndpointPins = (hasRoutePath && activeRoutePath.length >= 2 && !origin && !dest)
    ? [
        { lat: activeRoutePath[0].lat, lng: activeRoutePath[0].lng, color: routePathDir === "inbound" ? "#2563eb" : "#0f766e", label: "S", title: `Route start (${routePathDir})` },
        { lat: activeRoutePath[activeRoutePath.length - 1].lat, lng: activeRoutePath[activeRoutePath.length - 1].lng, color: "#b45309", label: "E", title: `Route end (${routePathDir})` },
      ]
    : [];
  const focusedReportPin = (focusedReport && Number.isFinite(focusedReport.lat) && Number.isFinite(focusedReport.lng))
    ? [{ lat: focusedReport.lat, lng: focusedReport.lng, color: focusedReport.type === "flood" ? "#1d4ed8" : focusedReport.type === "congestion" ? "#b45309" : "#7c3aed", label: "!", title: `${REPORT_TYPE_LABELS[focusedReport.type]}: ${focusedReport.locationLabel || focusedReport.area || "Reported location"}` }]
    : [];

  return (
    <div className="fare-check">
      <div className="fare-check-top">
        <FareBanner
          total={breakdown?.total ?? null}
          distanceKm={totalDistance}
          passengerLabel={passengerType === "regular" ? "Regular" : `${passengerLabel(passengerType)} (20% off)`}
          hasDiscount={passengerType !== "regular"}
          isUpdating={loadingRoute}
          onPassengerClick={() => {
            setDesktopPanelOpen(true);
            setSheetSnap("expanded");
            window.setTimeout(() => {
              const target = document.getElementById("passenger-discount");
              const scroller = document.querySelector(".app-main") as HTMLElement | null;
              if (target && scroller) {
                const scrollerRect = scroller.getBoundingClientRect();
                const targetRect = target.getBoundingClientRect();
                const stickyOffset = 190;
                const nextTop = scroller.scrollTop + (targetRect.top - scrollerRect.top) - stickyOffset;
                scroller.scrollTo({ top: Math.max(0, nextTop), behavior: "smooth" });
              } else {
                target?.scrollIntoView({ behavior: "smooth", block: "start" });
              }
              (document.querySelector("#passenger-discount .passenger-chip.active") as HTMLElement | null)?.focus?.({ preventScroll: true });
            }, 120);
          }}
        />
      </div>

      <div className={"workspace workspace-map-first sheet-" + sheetSnap}>
        <div className="workspace-controls">
          <BottomSheet
            title="Trip details"
            subtitle="Route, passenger, and fare options"
            desktopOpen={desktopPanelOpen}
            onDesktopToggle={() => setDesktopPanelOpen((v) => !v)}
            desktopMode="panel"
            snap={sheetSnap}
            onSnapChange={setSheetSnap}
                        headerExtra={(
              <div className="sheet-fare-compact">
                <strong>{breakdown ? formatPeso(breakdown.total) : "PHP 0.00"}</strong>
                <span className="dot" aria-hidden="true">•</span>
                <span>{totalDistance > 0 ? `${totalDistance.toFixed(2)} km` : "Set a route"}</span>
                <span className="dot" aria-hidden="true">•</span>
                <span className="muted">{passengerType === "regular" ? "Regular" : `${passengerLabel(passengerType)} (20% off)`}</span>
              </div>
            )}
          >
            <div className="controls-stack">
              <div className="desktop-step-label desktop-label-fare" aria-hidden="true">Fare &amp; logging</div>
              <div className="planner-block desktop-block-fare">
                <FareSummaryCard
                  breakdown={breakdown}
                  tariffs={tariffs}
                  totalDistance={totalDistance}
                  passengerType={passengerType === "regular" ? "Regular" : passengerType.toUpperCase() + " (20% off)"}
                  amountPaid={amountPaid}
                  onAmountPaid={setAmountPaid}
                  onLogTrip={handleLogTrip}
                  canLog={!!breakdown}
                  selectedRoute={selectedRoute}
                  isUpdating={loadingRoute}
                  distanceMode={distanceMode}
                  budget={budget}
                  spent={spent}
                  budgetThreshold={budgetThreshold}
                />
              </div>

              <div className="inline-note-slot" aria-live="polite">
                {status ? <div className="inline-note" role="status">{status}</div> : error ? <div className="inline-note error" role="alert">{error}</div> : <div className="inline-note placeholder" aria-hidden="true">&nbsp;</div>}
              </div>

              <div className="desktop-step-label desktop-label-setup" aria-hidden="true">Route setup</div>
              <div className="desktop-block-setup"><RoutePlanner
                origin={origin} dest={dest}
                originQuery={originQuery} destQuery={destQuery}
                originSug={originSug} destSug={destSug}
                activePick={activePick}
                savedPlaces={savedPlaces}
                onOriginQuery={(v) => { setOriginQuery(v); if (origin && v !== origin.label) setOrigin(null); }}
                onDestQuery={(v) => { setDestQuery(v); if (dest && v !== dest.label) setDest(null); }}
                onPickOrigin={(s) => { setOrigin(s); setOriginQuery(s.label); setOriginSug([]); if (dest) void computeRoute(s, dest); else setActivePick("dest"); }}
                onPickDest={(s) => { setDest(s); setDestQuery(s.label); setDestSug([]); if (origin) void computeRoute(origin, s); else setActivePick("origin"); }}
                onFocusOrigin={() => setActivePick("origin")}
                onFocusDest={() => setActivePick("dest")}
                onUseSaved={useSavedPlace}
                onSavePreset={savePreset}
                onSwap={swapPoints}
                isSignedIn={!!authUserId}
              /></div>

              <div className="desktop-step-label desktop-label-passenger" aria-hidden="true">Passenger</div>
              <div className="planner-block desktop-block-passenger" id="passenger-discount">
                <div className="block-head">
                  <div>
                    <div className="block-title">Passenger & discount</div>
                    <div className="block-sub">Choose who's riding. Eligible riders get 20% off.</div>
                  </div>
                </div>
                <div className="passenger-row" role="radiogroup" aria-label="Passenger type and discount">
                  {([
                    { value: "regular", label: "Regular", discount: "No discount" },
                    { value: "student", label: "Student", discount: "20% off" },
                    { value: "senior", label: "Senior", discount: "20% off" },
                    { value: "pwd", label: "PWD", discount: "20% off" },
                  ] as const).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={passengerType === opt.value}
                      className={"passenger-chip " + (passengerType === opt.value ? "active" : "")}
                      onClick={() => setPassengerType(opt.value)}
                    >
                      <span className="passenger-chip-label">{opt.label}</span>
                      <span className={"chip-discount " + (opt.value === "regular" ? "muted" : "")}>{opt.discount}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="desktop-step-label desktop-label-route" aria-hidden="true">Jeepney route</div>
              <div className="desktop-block-route">
                {selectedRoute && routeAlerts.length > 0 && (
                  <div className={reportSeverity(routeAlerts[0].type) === "warning" ? "inline-note error" : "inline-note"} role="status" style={{ marginBottom: 10 }}>
                    <strong>{REPORT_TYPE_LABELS[routeAlerts[0].type]}</strong>: {routeAlerts[0].description || "Community-reported issue on this route."}
                    <div className="muted" style={{fontSize:12, marginTop:4}}>
                      {anonymousLabel()} • {routeAlerts[0].status} • {timeAgo(routeAlerts[0].createdAt)} • {routeAlerts.length} active report{routeAlerts.length===1?"":"s"}
                    </div>
                    <div style={{display:"flex", gap:8, flexWrap:"wrap", marginTop:8}}>
                      <button type="button" className="ghost-btn" onClick={()=>onOpenCommunity?.(selectedRoute.id)}>View reports</button>
                      <button type="button" className="ghost-btn" onClick={()=>onOpenCommunity?.(selectedRoute.id)}>Report issue on this route</button>
                    </div>
                  </div>
                )}
                <RouteSelector
                  routes={routes}
                  selected={selectedRoute}
                  onSelect={handleRouteSelect}
                />
              </div>

              <div className="planner-block desktop-block-ride">
                <div className="block-head">
                  <div>
                    <div className="block-title">Ride details</div>
                    <div className="block-sub">Distance auto-fills from the map route. Adjust if needed.</div>
                  </div>
                </div>
                <div className="ride-details-grid">
                  <label className="mini-field">
                    <span>Vehicle</span>
                    <select value={vehicleType} onChange={(e) => setVehicleType(e.target.value as VehicleType)}>
                      <option value="traditional_jeepney">Traditional jeepney</option>
                      <option value="modern_jeepney">Modern jeepney (e-jeep)</option>
                    </select>
                  </label>
                  <label className="mini-field">
                    <span id="distance-label">Distance (km)</span>
                    <input
                      type="number"
                      min="0"
                      max="200"
                      step="0.1"
                      inputMode="decimal"
                      aria-labelledby="distance-label"
                      aria-describedby="distance-hint"
                      value={distanceKm === 0 ? "" : distanceKm}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const next = raw === "" ? 0 : Math.max(0, Math.min(200, Number(raw)));
                        setDistanceKm(Number.isFinite(next) ? next : 0);
                        setDistanceMode("manual");
                      }}
                      placeholder="0.0"
                    />
                    <span id="distance-hint" className="field-hint">Enter a value from 0 to 200 km.</span>
                  </label>
                </div>
              </div>




            </div>
          </BottomSheet>
        </div>

        <div className="workspace-map">
          <ErrorBoundary fallback={<div className="map-panel" style={{ minHeight: "380px", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--muted)" }}>Map temporarily unavailable.</div>}>
            <CommuteMap
              origin={origin} dest={dest} routeLine={routeLine} activePick={activePick}
              onPick={(p) => void applyPoint(activePick, p)}
              onDragOrigin={(p) => void applyPoint("origin", p, { debounce: true })}
              onDragDest={(p) => void applyPoint("dest", p, { debounce: true })}
              onUseMyLocation={useMyLocation}
              onSwap={swapPoints}
              onClear={clearAll}
              locating={locating}
              loadingRoute={loadingRoute}
              extraLine={hasRoutePath ? activeRoutePath : []}
              extraLineColor={routePathDir === "inbound" ? "#2563eb" : "#0f766e"}
              fitKey={focusedReport ? `report-${focusedReport.id}-${routePathFitKey}` : routePathFitKey}
              pins={[
                ...focusedReportPin,
                ...routeEndpointPins,
                ...routeAlerts.filter(r=>Number.isFinite(r.lat)&&Number.isFinite(r.lng)).slice(0,8).map(r=>({lat:r.lat,lng:r.lng,color:r.type==="flood"?"#1d4ed8":r.type==="congestion"?"#b45309":"#7c3aed",label:"!",title:REPORT_TYPE_LABELS[r.type]})),
              ]}
              bottomControls={selectedRoute && hasBothRoutePaths ? (
                <div className="map-dir-controls" role="group" aria-label="Route direction">
                  <button type="button" className={"map-ctrl map-dir-btn" + (routePathDir === "outbound" ? " active" : "")} onClick={() => { setRoutePathDir("outbound"); setRoutePathFitKey((k) => k + 1); }} aria-pressed={routePathDir === "outbound"}>
                    <span className="route-dir-dot outbound" aria-hidden="true" />
                    <span className="map-ctrl-label">Outbound</span>
                  </button>
                  <button type="button" className={"map-ctrl map-dir-btn" + (routePathDir === "inbound" ? " active" : "")} onClick={() => { setRoutePathDir("inbound"); setRoutePathFitKey((k) => k + 1); }} aria-pressed={routePathDir === "inbound"}>
                    <span className="route-dir-dot inbound" aria-hidden="true" />
                    <span className="map-ctrl-label">Inbound</span>
                  </button>
                </div>
              ) : null}
            />
          </ErrorBoundary>
          {focusedReport && (
            <div className="map-pick-chooser" role="status" aria-label="Focused community report">
              <div className="map-pick-chooser-title">Community alert</div>
              <div className="map-pick-chooser-place"><strong>{REPORT_TYPE_LABELS[focusedReport.type]}</strong> · {focusedReport.locationLabel || focusedReport.area || "Metro Cebu"}</div>
              <div className="muted" style={{fontSize:12, lineHeight:1.6}}>{focusedReport.description}</div>
              <div className="muted" style={{fontSize:12}}>{timeAgo(focusedReport.createdAt)} · {focusedReport.status}</div>
              <div className="map-pick-chooser-actions">
                <button type="button" className="ghost-btn" onClick={onClearFocusedReport}>Dismiss</button>
                <button type="button" className="ghost-btn" onClick={() => onOpenCommunity?.()}>Open Community</button>
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
