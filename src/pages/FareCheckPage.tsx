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
import { MANDAUE_NORTH_ROUTES, type TransitRoute, suggestRoutes } from "../lib/routes";
import { passengerLabel } from "../lib/passenger";

function uid() { return Math.random().toString(36).slice(2, 10); }

type Props = {
  user: User | null;
  authUserId: string | null;
  tariffs: Record<VehicleType, Tariff>;
  onLogTrip: (trip: Omit<Trip, "id" | "at">) => void;
  onSignIn: () => void;
  budget?: { period: "daily" | "weekly" | "monthly"; amount: number };
  spent?: number;
  budgetThreshold?: number;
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

export function FareCheckPage({ user, authUserId, tariffs, onLogTrip, onSignIn, budget, spent = 0, budgetThreshold = 80 }: Props) {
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
  const suggestions = useMemo(() => (origin && dest ? suggestRoutes(ALL_ROUTES, origin.label, dest.label, 3) : []), [origin, dest]);
  const [distanceKm, setDistanceKm] = useState(0);
  const [vehicleType, setVehicleType] = useState<VehicleType>("traditional_jeepney");
  const [rideOnStop, setRideOnStop] = useState("");
  const [dropOffStop, setDropOffStop] = useState("");
  const [passengerType, setPassengerType] = useState<PassengerType>("regular");
  const [breakdown, setBreakdown] = useState<FareBreakdown | null>(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [locating, setLocating] = useState(false);
  const [amountPaid, setAmountPaid] = useState("");
  const [distanceMode, setDistanceMode] = useState<"route" | "road" | "manual">("road");

  const [selectedRoute, setSelectedRoute] = useState<TransitRoute | null>(null);
  const [desktopPanelOpen, setDesktopPanelOpen] = useState(false);
  const [sheetSnap, setSheetSnap] = useState<"collapsed" | "half" | "expanded" | "free">("collapsed");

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
    setLoadingRoute(true); setError(""); setStatus("Calculating road route...");
    try {
      const r = await routeOsrm(a, b);
      if (req !== routeReq.current) return;
      setRouteLine(r.geometry);
      setRouteDistanceKm(r.distanceKm);
      syncDistance(r.distanceKm);
      setDistanceMode(selectedRoute ? "route" : "road");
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
    try {
      const label = await reverseGeocode(point);
      const place: Place = { label, lat: point.lat, lng: point.lng };
      if (which === "origin") {
        setOrigin(place); setOriginQuery(label); setOriginSug([]);
        if (dest) (opts?.debounce ? scheduleComputeRoute(place, dest) : void computeRoute(place, dest));
        else setActivePick("dest");
      } else {
        setDest(place); setDestQuery(label); setDestSug([]);
        if (origin) (opts?.debounce ? scheduleComputeRoute(origin, place) : void computeRoute(origin, place));
      }
    } catch {
      const place: Place = { label: `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`, lat: point.lat, lng: point.lng };
      if (which === "origin") {
        setOrigin(place); setOriginQuery(place.label);
        if (dest) (opts?.debounce ? scheduleComputeRoute(place, dest) : void computeRoute(place, dest));
        else setActivePick("dest");
      } else {
        setDest(place); setDestQuery(place.label);
        if (origin) (opts?.debounce ? scheduleComputeRoute(origin, place) : void computeRoute(origin, place));
      }
    }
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
    setError(""); setStatus(""); setActivePick("origin"); setSelectedRoute(null); setRideOnStop(""); setDropOffStop("");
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

  async function resolveStopPlace(stop: string): Promise<Place | null> {
    try {
      const results = await searchPlaces(stop + ", Cebu");
      return results[0] ?? { label: stop, lat: 10.3157, lng: 123.8854 };
    } catch {
      return { label: stop, lat: 10.3157, lng: 123.8854 };
    }
  }

  async function autoFillFromStops(rideOn: string, dropOff: string) {
    if (!rideOn || !dropOff) return;
    setStatus("Setting route stops on the map...");
    const [a, b] = await Promise.all([resolveStopPlace(rideOn), resolveStopPlace(dropOff)]);
    if (a) { setOrigin(a); setOriginQuery(a.label); }
    if (b) { setDest(b); setDestQuery(b.label); setActivePick("dest"); }
    if (a && b) await computeRoute(a, b);
    setStatus("");
  }

  function handleRouteSelect(route: TransitRoute | null) {
    setSelectedRoute(route);
    setRideOnStop("");
    setDropOffStop("");
  }

  function handleRideOnSelect(stop: string) {
    setRideOnStop(stop);
    if (selectedRoute && stop && dropOffStop) void autoFillFromStops(stop, dropOffStop);
  }
  function handleDropOffSelect(stop: string) {
    setDropOffStop(stop);
    if (selectedRoute && rideOnStop && stop) void autoFillFromStops(rideOnStop, stop);
  }

  function handleStartFareCheck() {
    setDesktopPanelOpen(true);
    setSheetSnap("expanded");
    setActivePick("origin");
    window.setTimeout(() => {
      const input = document.querySelector('.place-input.active input[aria-label="Origin"], input[aria-label="Origin"]') as HTMLInputElement | null;
      input?.focus({ preventScroll: false });
      input?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 140);
  }

  return (
    <div className="fare-check">
      <section className="fare-hero" aria-label="FareWise introduction">
        <div className="fare-hero-inner">
          <div className="fare-hero-copy">
            <p className="fare-hero-kicker">Metro Cebu jeepney fares</p>
            <h1 className="fare-hero-title">Know your fare before you ride.</h1>
            <p className="fare-hero-sub">FareWise estimates jeepney fares in Metro Cebu using road distance and published LTFRB fare matrix rates. Pick your route, check the fare, and plan your commute budget.</p>
          </div>
          <div className="fare-hero-actions">
            <button type="button" className="hero-primary-btn" onClick={handleStartFareCheck}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
              Calculate a fare
            </button>
            <a className="hero-secondary-link" href="/faq" onClick={(e) => { e.preventDefault(); window.history.pushState({}, "", "/faq"); window.dispatchEvent(new PopStateEvent("popstate")); }}>See fare rates &amp; FAQ</a>
          </div>
        </div>
      </section>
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
            />
          </ErrorBoundary>
        </div>
        <div className="workspace-controls">
          <BottomSheet
            title="Trip details"
            subtitle="Route, passenger, and fare options"
            desktopOpen={desktopPanelOpen}
            onDesktopToggle={() => setDesktopPanelOpen((v) => !v)}
            snap={sheetSnap}
            onSnapChange={setSheetSnap}
            desktopCollapsedPreview={(
              <div className="drawer-collapsed-card">
                <div className="drawer-collapsed-fare">
                  <div>
                    <div className="drawer-collapsed-label">Estimated fare</div>
                    <div className="drawer-collapsed-amount">{breakdown ? formatPeso(breakdown.total) : "PHP 0.00"}</div>
                  </div>
                  <div className="drawer-collapsed-meta">
                    <span>{totalDistance > 0 ? `${totalDistance.toFixed(2)} km` : "No distance yet"}</span>
                    <span>{passengerType === "regular" ? "Regular" : `${passengerLabel(passengerType)} (20% off)`}</span>
                  </div>
                </div>
                <div className="drawer-collapsed-status">
                  <div className="drawer-collapsed-status-row">
                    <span className={`status-dot ${origin ? "ok" : ""}`} aria-hidden="true"></span>
                    <span>{origin ? "Origin set" : "Set point A (origin)"}</span>
                  </div>
                  <div className="drawer-collapsed-status-row">
                    <span className={`status-dot ${dest ? "ok" : ""}`} aria-hidden="true"></span>
                    <span>{dest ? "Destination set" : "Set point B (destination)"}</span>
                  </div>
                  <div className="drawer-collapsed-status-row">
                    <span className={`status-dot ${selectedRoute ? "ok" : ""}`} aria-hidden="true"></span>
                    <span>{selectedRoute ? `Route: ${selectedRoute.code}` : "Choose a jeepney route for a better estimate"}</span>
                  </div>
                </div>
                <button type="button" className="primary-btn drawer-collapsed-open" onClick={() => setDesktopPanelOpen(true)}>
                  Open trip details
                </button>
                <div className="drawer-collapsed-tips">
                  <div className="drawer-collapsed-tips-title">Quick tips</div>
                  <ul>
                    <li>Use <strong>My location</strong> to set your starting point faster.</li>
                    <li>Select a jeepney route to get a more realistic fare estimate.</li>
                    <li>Log trips after riding to track your daily budget.</li>
                  </ul>
                </div>
              </div>
            )}
            headerExtra={(
              <div className="sheet-fare-compact">
                <strong>{breakdown ? formatPeso(breakdown.total) : "PHP 0.00"}</strong>
                <span className="dot" aria-hidden="true">•</span>
                <span>{totalDistance > 0 ? `${totalDistance.toFixed(2)} km` : "—"}</span>
                <span className="dot" aria-hidden="true">•</span>
                <span className="muted">{passengerType === "regular" ? "Regular" : `${passengerLabel(passengerType)} (20% off)`}</span>
              </div>
            )}
          >
            <div className="controls-stack">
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
                isSignedIn={!!props.authUserId}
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
              <div className="desktop-block-route"><RouteSelector
                routes={MANDAUE_NORTH_ROUTES}
                selected={selectedRoute}
                rideOnStop={rideOnStop}
                dropOffStop={dropOffStop}
                onSelect={handleRouteSelect}
                onRideOnChange={handleRideOnSelect}
                onDropOffChange={handleDropOffSelect}
              /></div>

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

              <div className="inline-note-slot" aria-live="polite">
                {status ? <div className="inline-note" role="status">{status}</div> : error ? <div className="inline-note error" role="alert">{error}</div> : <div className="inline-note placeholder" aria-hidden="true">&nbsp;</div>}
              </div>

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
            </div>
          </BottomSheet>
        </div>
      </div>

      <section className="fare-about" aria-labelledby="about-farewise-heading">
        <div className="fare-about-grid">
          <article className="fare-about-card">
            <div className="fare-about-label">What it is</div>
            <h2 id="about-farewise-heading">FareWise Metro Cebu</h2>
            <p>FareWise is a commuter tool for Metro Cebu. It helps you estimate jeepney fares and understand how much a trip may cost before you ride.</p>
          </article>
          <article className="fare-about-card">
            <div className="fare-about-label">How it works</div>
            <h2>Distance + LTFRB rates</h2>
            <p>Choose an origin and destination on the map or by search. FareWise estimates road distance, then applies the selected jeepney fare matrix and any eligible discount.</p>
          </article>
          <article className="fare-about-card">
            <div className="fare-about-label">What you need</div>
            <h2>Route and passenger type</h2>
            <p>Enter where you're coming from and where you're going. Select Traditional or Modern jeepney, then choose Regular, Student, Senior, or PWD passenger type.</p>
          </article>
          <article className="fare-about-card">
            <div className="fare-about-label">Good to know</div>
            <h2>Estimate, not an official receipt</h2>
            <p>FareWise is an independent tool and is not affiliated with LTFRB. Actual fares can differ due to route changes, detours, or updated fare boards. Verify with the latest official LTFRB matrix.</p>
          </article>
        </div>
        <p className="fare-about-disclaimer">Coverage includes Metro Cebu areas such as Cebu City, Mandaue, Lapu-Lapu, Consolacion, and Talisay. Map and place results depend on available OpenStreetMap and routing data.</p>
      </section>
    </div>
  );
}
