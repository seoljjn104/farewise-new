import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { computeFare, DEFAULT_TARIFFS, formatPeso, round2 } from "./lib/fare";
import { reverseGeocode, routeOsrm, searchPlaces } from "./lib/geo";
import { supabase, isSupabaseConfigured } from "./lib/supabase";
import type { AppState, Budget, FareBreakdown, LatLng, PassengerType, Place, SavedPlace, Tariff, Trip, User, VehicleType } from "./lib/types";
import { Sidebar, type NavId } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { CommuteMap } from "./components/CommuteMap";
import { RoutePlanner } from "./components/RoutePlanner";
import { FareSummaryCard } from "./components/FareSummaryCard";
import { RouteSelector } from "./components/RouteSelector";
import { FareBanner } from "./components/FareBanner";
import { BottomSheet } from "./components/BottomSheet";
import { MANDAUE_NORTH_ROUTES, type TransitRoute } from "./lib/routes";
import { OTPVerify } from "./components/auth/OTPVerify";
import { ForgotPassword } from "./components/auth/ForgotPassword";

const STORAGE_KEY = "farewise_v2";
const PAGE_FROM_PATH: Record<string, NavId> = { "/": "fare-check", "/fare-check": "fare-check", "/budget": "budget-planner", "/trips": "trip-log", "/faq": "faq" };
const PATH_FROM_PAGE: Record<string, string> = { "fare-check": "/", "budget-planner": "/budget", "trip-log": "/trips", "faq": "/faq" };

// Pages that require a signed-in user.
const PROTECTED_PAGES: NavId[] = ["budget-planner", "trip-log"];

function passengerLabel(p: string) {
  const map: Record<string, string> = { regular: "Regular", student: "Student", senior: "Senior", pwd: "PWD" };
  return map[p] ?? p;
}
function periodLabel(p: Budget["period"]) {
  return p === "daily" ? "Daily" : p === "weekly" ? "Weekly" : "Monthly";
}

function uid() { return Math.random().toString(36).slice(2, 10); }

// --- Supabase-backed persistence (replaces localStorage-only state) ---

async function loadUserTrips(userId: string): Promise<Trip[]> {
  const { data, error } = await supabase
    .from("trips")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => ({
    id: row.id,
    at: row.created_at,
    origin: row.origin,
    destination: row.destination,
    distanceKm: row.distance_km,
    vehicleType: row.vehicle_type as VehicleType,
    passengerType: row.passenger_type as PassengerType,
    fare: row.fare,
    amountPaid: row.amount_paid,
    routeCode: row.route_code ?? undefined,
    routeName: row.route_name ?? undefined,
  }));
}

async function saveTrip(trip: Omit<Trip, "id" | "at"> & { id?: string }): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in.");
  const { error } = await supabase.from("trips").insert({
    id: trip.id ?? uid(),
    user_id: user.id,
    origin: trip.origin,
    destination: trip.destination,
    distance_km: trip.distanceKm,
    vehicle_type: trip.vehicleType,
    passenger_type: trip.passengerType,
    fare: trip.fare,
    amount_paid: trip.amountPaid,
    route_code: trip.routeCode ?? null,
    route_name: trip.routeName ?? null,
  });
  if (error) throw error;
}

async function loadUserBudget(userId: string, period: Budget["period"]): Promise<Budget | null> {
  const { data, error } = await supabase
    .from("budgets")
    .select("*")
    .eq("user_id", userId)
    .eq("period", period)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { period: data.period as Budget["period"], amount: data.amount };
}

async function saveBudget(budget: Budget): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in.");
  const { error } = await supabase.from("budgets").upsert({
    user_id: user.id,
    period: budget.period,
    amount: budget.amount,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id, period" });
  if (error) throw error;
}

function loadState(): Partial<AppState> {
  try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) as AppState : {}; } catch { return {}; }
}

export default function App() {
  const saved = loadState();
  const [user, setUser] = useState<User | null>(null);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [authPage, setAuthPage] = useState<"login" | "forgot" | "otp" | null>(null);
  const [otpEmail, setOtpEmail] = useState("");
  const [otpPurpose, setOtpPurpose] = useState<"signup" | "email">("email");
  const [authMode, setAuthMode] = useState<"login" | "signup" | "forgot">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [authNotice, setAuthNotice] = useState("");
  const [showAuth, setShowAuth] = useState(false);

  const [budget, setBudget] = useState<Budget>(saved.budget ?? { period: "daily", amount: 150 });
  const [trips, setTrips] = useState<Trip[]>(saved.trips ?? []);
  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>(saved.savedPlaces ?? []);
  const [tariffs] = useState<Record<VehicleType, Tariff>>(saved.tariffs ?? DEFAULT_TARIFFS);

  const [activePage, setActivePage] = useState<NavId>(PAGE_FROM_PATH[window.location.pathname] ?? "fare-check");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [originQuery, setOriginQuery] = useState("");
  const [destQuery, setDestQuery] = useState("");
  const [origin, setOrigin] = useState<Place | null>(null);
  const [dest, setDest] = useState<Place | null>(null);
  const [originSug, setOriginSug] = useState<Place[]>([]);
  const [destSug, setDestSug] = useState<Place[]>([]);
  const [activePick, setActivePick] = useState<"origin" | "dest">("origin");
  const [routeLine, setRouteLine] = useState<LatLng[]>([]);
  const [routeDistanceKm, setRouteDistanceKm] = useState<number | null>(null);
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
  const [amountPaid, setAmountPaid] = useState<string>("");

  const [openFaq, setOpenFaq] = useState<string | null>("What are the current jeepney fares in Metro Cebu?");
  const [budgetThreshold, setBudgetThreshold] = useState<number>(20);
  const [tripQuery, setTripQuery] = useState("");
  const [tripFilter, setTripFilter] = useState<"all" | "regular" | "student" | "senior" | "pwd">("all");
  const [faqQuery, setFaqQuery] = useState("");
  const [faqCat, setFaqCat] = useState<"all" | "tariffs" | "discounts" | "routing" | "budget">("all");
  const [selectedRoute, setSelectedRoute] = useState<TransitRoute | null>(null);
  const [desktopPanelOpen, setDesktopPanelOpen] = useState(true);
  const [sheetSnap, setSheetSnap] = useState<"collapsed" | "half" | "expanded">("half");
  const [theme, setTheme] = useState<"light" | "dark">(() => (localStorage.getItem("farewise_theme") as "light" | "dark") || "light");

  // --- Auth session ---
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let mounted = true;
    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (mounted) {
          const u = session?.user;
          setUser(u ? { name: u.user_metadata?.name || u.email?.split("@")[0] || "Commuter", email: u.email ?? "" } : null);
          setAuthUserId(u?.id ?? null);
        }
      } catch (err) {
        console.warn("Supabase session check failed", err);
      }
    })();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const u = session?.user;
      setUser(u ? { name: u.user_metadata?.name || u.email?.split("@")[0] || "Commuter", email: u.email ?? "" } : null);
      setAuthUserId(u?.id ?? null);
      if (session?.user) {
        loadUserData(session.user.id);
      }
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);

  const loadUserData = useCallback(async (userId: string) => {
    try {
      const [tripsData, budgetData] = await Promise.all([
        loadUserTrips(userId),
        loadUserBudget(userId, budget.period),
      ]);
      setTrips(tripsData);
      if (budgetData) setBudget(budgetData);
    } catch (err) {
      console.error("Failed to load user data", err);
    }
  }, [budget.period]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("farewise_theme", theme);
  }, [theme]);
  useEffect(() => {
    const onPop = () => setActivePage(PAGE_FROM_PATH[window.location.pathname] ?? "fare-check");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (!showAuth) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setShowAuth(false); };
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => { (document.querySelector(".auth-close-btn") as HTMLButtonElement | null)?.focus(); }, 0);
    return () => { window.removeEventListener("keydown", onKey); window.clearTimeout(t); };
  }, [showAuth]);
  useEffect(() => { if (!sidebarOpen) return; const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSidebarOpen(false); }; window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey); }, [sidebarOpen]);

  // --- Navigation ---
  function navigateTo(id: NavId) {
    const path = PATH_FROM_PAGE[id] ?? "/";
    if (PROTECTED_PAGES.includes(id) && !user) {
      setShowAuth(true);
      setAuthMode("login");
      setAuthNotice("Please sign in to access " + pageMeta[id].title + ".");
      return;
    }
    if (window.location.pathname !== path) window.history.pushState({}, "", path);
    setActivePage(id);
    setSidebarOpen(false);
  }

  function requireAuth(action: () => void, label: string) {
    if (!user) {
      setShowAuth(true);
      setAuthMode("login");
      setAuthNotice("Please sign in before you " + label + ".");
      return;
    }
    action();
  }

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
  const spent = useMemo(() => round2(trips.reduce((a, t) => a + t.amountPaid, 0)), [trips]);
  const remaining = useMemo(() => round2(budget.amount - spent), [budget.amount, spent]);
  const over = remaining < 0;
  const progress = budget.amount > 0 ? Math.min(100, (spent / budget.amount) * 100) : 0;

  // --- Auth actions ---
  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthNotice("");
    if (!isSupabaseConfigured) {
      setAuthNotice("Auth is not configured in this demo build (missing Supabase env vars). Fare check and budget tools still work without login.");
      return;
    }
    if (authMode === "forgot") {
      if (!authEmail.trim()) { setAuthNotice("Email is required."); return; }
      setAuthPage("forgot");
      setOtpEmail(authEmail.trim());
      setAuthPassword("");
      return;
    }
    if (!authEmail.trim() || !authPassword.trim()) { setAuthNotice("Email and password are required."); return; }
    if (authMode === "signup") {
      void supabase.auth.signUp({ email: authEmail.trim(), password: authPassword.trim() }).then(({ data, error }) => {
        if (error) { setAuthNotice(error.message); return; }
        // If email confirmation is required, send the user to OTP verification.
        if (data.user && !data.user.confirmed_at) {
          setOtpEmail(authEmail.trim());
          setOtpPurpose("signup");
          setAuthPage("otp");
          setShowAuth(false);
          setAuthNotice("");
          return;
        }
        setAuthNotice("Account created. You're signed in.");
        setShowAuth(false);
      });
      return;
    }
    void supabase.auth.signInWithPassword({ email: authEmail.trim(), password: authPassword.trim() }).then(({ error }) => {
      if (error) { setAuthNotice(error.message); return; }
      setAuthNotice("Signed in.");
      setShowAuth(false);
    });
  }

  function handleAuthenticated() {
    setShowAuth(false);
    setAuthNotice("");
  }

  // --- Trip logging (gated behind login) ---
  function handleLogTrip() {
    requireAuth(() => {
      if (!breakdown) return;
      const trip: Trip = {
        id: uid(), at: new Date().toISOString(),
        origin: origin?.label ?? "Origin", destination: dest?.label ?? "Destination",
        distanceKm: totalDistance, vehicleType, passengerType,
        fare: breakdown.total, amountPaid: Number(amountPaid) > 0 ? Number(amountPaid) : breakdown.total,
        routeCode: selectedRoute?.code,
        routeName: selectedRoute?.name,
      };
      saveTrip(trip).then(() => {
        setTrips((prev) => [trip, ...prev]);
        setAmountPaid("");
        setStatus("Trip logged to your budget.");
      }).catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to log trip.");
      });
    }, "log a trip");
  }

  function savePreset(name: "Home" | "School" | "Work") {
    const p = activePick === "origin" ? origin : dest;
    if (!p) { setStatus(`Pick a ${activePick === "origin" ? "origin" : "destination"} point first, then save it as ${name}.`); return; }
    setSavedPlaces((prev) => [{ id: uid(), name, label: p.label, lat: p.lat, lng: p.lng }, ...prev.filter(x => x.name.toLowerCase() !== name.toLowerCase())]);
    setStatus(`${name} saved.`);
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

  const pageMeta: Record<NavId, { title: string; subtitle: string }> = {
    "fare-check": { title: "Fare Check", subtitle: "Pick your route, see the official fare, and log the trip." },
    "budget-planner": { title: "Budget Planner", subtitle: "Track your fare spending and see what you have left." },
    "trip-log": { title: "Trip Log", subtitle: "Review official fares versus what you actually paid." },
    "faq": { title: "Fare FAQ", subtitle: "Tariffs, rules, and how FareWise calculates fares." },
  };

  const todaySpent = round2(trips
    .filter((t) => new Date(t.at).toDateString() === new Date().toDateString())
    .reduce((sum, t) => sum + t.amountPaid, 0));
  const budgetRemaining = budget.amount > 0 ? round2(budget.amount - spent) : null;

  // --- OTP verification result ---
  const handleOtpVerified = useCallback((code: string) => {
    setAuthPage(null);
    setShowAuth(false);
    setAuthNotice("Verified. You're signed in.");
  }, []);

  return (
    <div className="app app-no-sidebar">
      {/* Full-page OTP confirmation screen (replaces the app shell while active) */}
      {authPage === "otp" && (
        <OTPVerify
          email={otpEmail}
          purpose={otpPurpose}
          onVerified={handleOtpVerified}
          onBackToLogin={() => { setAuthPage(null); setShowAuth(true); setAuthMode("login"); }}
        />
      )}
      {authPage === "forgot" && (
        <ForgotPassword
          onOtpSent={(email) => { setOtpEmail(email); setOtpPurpose("email"); setAuthPage("otp"); }}
          onBackToLogin={() => { setAuthPage(null); setShowAuth(true); setAuthMode("login"); }}
        />
      )}

      {!authPage && (
        <>
          <TopBar
            user={user}
            theme={theme}
            todaySpent={todaySpent}
            budgetRemaining={budgetRemaining}
            onMenu={() => setSidebarOpen((v) => !v)}
            onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
            onOpenBudget={() => navigateTo("budget-planner")}
            onLogin={() => { setAuthMode("login"); setAuthNotice(""); setShowAuth(true); }}
            onLogout={async () => {
              if (isSupabaseConfigured) await supabase.auth.signOut();
              setUser(null);
              setTrips([]);
              setBudget({ period: "daily", amount: 150 });
            }}
          />
          <Sidebar active={activePage} open={sidebarOpen} tripCount={trips.length} onNavigate={navigateTo} onClose={() => setSidebarOpen(false)} />
          <div className={"app-main " + (sidebarOpen ? "drawer-open " : "") + (activePage === "fare-check" ? "no-scroll-page" : "")}>

            {activePage === "fare-check" && (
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
                  <div className="workspace-map">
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
                  </div>
                  <div className="workspace-controls">
                    <BottomSheet
                      title="Trip details"
                      subtitle="Route, passenger, and fare options"
                      desktopOpen={desktopPanelOpen}
                      onDesktopToggle={() => setDesktopPanelOpen((v) => !v)}
                      snap={sheetSnap}
                      onSnapChange={setSheetSnap}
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
                        <RoutePlanner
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
                        />

                        <div className="planner-block" id="passenger-discount">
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

                        <RouteSelector
                          routes={MANDAUE_NORTH_ROUTES}
                          selected={selectedRoute}
                          rideOnStop={rideOnStop}
                          dropOffStop={dropOffStop}
                          onSelect={handleRouteSelect}
                          onRideOnChange={handleRideOnSelect}
                          onDropOffChange={handleDropOffSelect}
                        />

                        <div className="planner-block">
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
                              <span>Distance (km)</span>
                              <input type="number" min="0" step="0.1" inputMode="decimal" value={distanceKm || ""} onChange={(e) => setDistanceKm(Number(e.target.value))} placeholder="0.0" />
                            </label>
                          </div>
                        </div>

                        <div className="inline-note-slot" aria-live="polite">
                          {status ? <div className="inline-note" role="status">{status}</div> : error ? <div className="inline-note error" role="alert">{error}</div> : <div className="inline-note placeholder" aria-hidden="true">&nbsp;</div>}
                        </div>

                        <div className="planner-block">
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
                          />
                        </div>
                      </div>
                    </BottomSheet>
                  </div>
                </div>
              </div>
            )}

            {activePage === "budget-planner" && (
              <div className="page-wrap">
                {!user && (
                  <div className="signin-banner">
                    <div>
                      <div className="signin-banner-title">Sign in to save your budget</div>
                      <div className="signin-banner-sub">Your budget and trip history are saved to your FareWise account. Sign in to keep them across devices.</div>
                    </div>
                    <button className="primary-btn small" onClick={() => { setAuthMode("login"); setAuthNotice(""); setShowAuth(true); }}>Sign in</button>
                  </div>
                )}
                {user && (
                  <>
                    <div className="kpi-grid">
                      <div className="kpi-card">
                        <div className="kpi-label">{periodLabel(budget.period)} allowance</div>
                        <div className="kpi-value">{formatPeso(budget.amount)}</div>
                        <div className="kpi-sub">Set for this {budget.period} period</div>
                      </div>
                      <div className="kpi-card">
                        <div className="kpi-label">Total spent</div>
                        <div className="kpi-value">{formatPeso(round2(spent))}</div>
                        <div className="kpi-sub">From {trips.length} logged trip{trips.length === 1 ? "" : "s"}</div>
                      </div>
                      <div className="kpi-card">
                        <div className="kpi-label">Remaining balance</div>
                        <div className={"kpi-value " + (over ? "bad" : "good")}>{formatPeso(remaining)}</div>
                        <div className="kpi-sub">{over ? "Over budget" : "Available to spend"}</div>
                      </div>
                      <div className="kpi-card">
                        <div className="kpi-label">Daily average target</div>
                        <div className="kpi-value">{formatPeso(round2(budget.amount / (budget.period === "daily" ? 1 : budget.period === "weekly" ? 7 : 30)))}</div>
                        <div className="kpi-sub">To stay within your {budget.period} allowance</div>
                      </div>
                    </div>

                    <div className="budget-grid">
                      <div className="panel">
                        <div className="panel-head">
                          <div>
                            <h2>Allowance & alerts</h2>
                            <p>Set your commute budget and get a clear low-balance warning.</p>
                          </div>
                          <span className={"status-pill " + (over ? "danger" : progress >= (100 - budgetThreshold) ? "warn" : "ok")}>
                            {over ? "Over budget" : progress >= (100 - budgetThreshold) ? "Low balance" : "On track"}
                          </span>
                        </div>
                        <div className="panel-body">
                          <div className="budget-controls-grid">
                            <label className="mini-field"><span>Period</span>
                              <select value={budget.period} onChange={async (e) => {
                                const next = e.target.value as Budget["period"];
                                setBudget({ ...budget, period: next });
                                if (authUserId) { const b = await loadUserBudget(authUserId, next); if (b) setBudget(b); else setBudget({ period: next, amount: 150 }); }
                              }}>
                                <option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
                              </select>
                            </label>
                            <label className="mini-field"><span>Commute budget (PHP)</span>
                              <input type="number" min="0" step="1" value={budget.amount} onChange={async (e) => {
                                const amount = Number(e.target.value);
                                setBudget({ ...budget, amount });
                                if (user) await saveBudget({ ...budget, amount });
                              }} />
                            </label>
                            <label className="mini-field"><span>Low-balance alert threshold (%)</span>
                              <input type="number" min="1" max="90" step="1" value={budgetThreshold} onChange={(e) => setBudgetThreshold(Number(e.target.value))} />
                            </label>
                          </div>
                          <div className="preset-row" style={{ marginTop: 12 }}>
                            {[100, 150, 200, 300, 500].map((amt) => (
                              <button key={amt} className={"preset-chip " + (budget.amount === amt ? "active" : "")} onClick={async () => {
                                setBudget({ ...budget, amount: amt });
                                if (user) await saveBudget({ ...budget, amount: amt });
                              }}>{`PHP ${amt}`}</button>
                            ))}
                          </div>

                          <div className="budget-progress-block">
                            <div className="budget-progress-top">
                              <span>Budget used</span>
                              <strong className="num">{Math.min(999, Math.round(progress))}%</strong>
                            </div>
                            <div className="budget-bar"><span style={{ width: `${Math.min(100, progress)}%` }} className={over ? "over" : progress >= (100 - budgetThreshold) ? "warn" : ""} /></div>
                            <div className="budget-progress-meta">
                              <span>{formatPeso(round2(spent))} spent</span>
                              <span>{formatPeso(Math.max(0, remaining))} left</span>
                            </div>
                            {progress >= (100 - budgetThreshold) && !over && <div className="threshold-note">You've used {Math.round(progress)}% of your budget. That's past your {budgetThreshold}% alert threshold.</div>}
                            {over && <div className="threshold-note danger">You're over budget by {formatPeso(Math.abs(remaining))}.</div>}
                          </div>
                        </div>
                      </div>

                      <div className="panel">
                        <div className="panel-head">
                          <div>
                            <h2>Spending breakdown</h2>
                            <p>Where your logged fare money went.</p>
                          </div>
                        </div>
                        <div className="panel-body">
                          {trips.length === 0 ? <div className="empty-state">No logged trips yet. Log a trip from Fare Check to see breakdowns here.</div> : (() => {
                            const byVehicle = trips.reduce<Record<string, number>>((acc, t) => { acc[t.vehicleType] = round2((acc[t.vehicleType] || 0) + t.amountPaid); return acc; }, {});
                            const byPassenger = trips.reduce<Record<string, number>>((acc, t) => { const k = passengerLabel(t.passengerType); acc[k] = round2((acc[k] || 0) + t.amountPaid); return acc; }, {});
                            return (
                              <div className="breakdown-lists">
                                <div>
                                  <div className="breakdown-title">By vehicle type</div>
                                  <div className="breakdown-rows">
                                    {Object.entries(byVehicle).length === 0 ? <div className="muted">No data</div> : Object.entries(byVehicle).map(([k,v]) => (
                                      <div className="breakdown-row" key={k}>
                                        <div className="breakdown-row-top"><span>{k === "modern_jeepney" ? "Modern jeepney" : "Traditional jeepney"}</span><strong className="num">{formatPeso(v)}</strong></div>
                                        <div className="breakdown-track"><span style={{ width: `${spent > 0 ? (v / spent) * 100 : 0}%` }} /></div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <div className="breakdown-title">By passenger type</div>
                                  <div className="breakdown-rows">
                                    {Object.entries(byPassenger).map(([k,v]) => (
                                      <div className="breakdown-row" key={k}>
                                        <div className="breakdown-row-top"><span>{k}</span><strong className="num">{formatPeso(v)}</strong></div>
                                        <div className="breakdown-track alt"><span style={{ width: `${spent > 0 ? (v / spent) * 100 : 0}%` }} /></div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {activePage === "trip-log" && (
              <div className="page-wrap">
                {!user && (
                  <div className="signin-banner">
                    <div>
                      <div className="signin-banner-title">Sign in to view your trip log</div>
                      <div className="signin-banner-sub">Your logged trips are saved to your FareWise account. Sign in to review them.</div>
                    </div>
                    <button className="primary-btn small" onClick={() => { setAuthMode("login"); setAuthNotice(""); setShowAuth(true); }}>Sign in</button>
                  </div>
                )}
                {user && (() => {
                  const totalOfficial = round2(trips.reduce((a,t)=>a+t.fare,0));
                  const totalPaid = round2(trips.reduce((a,t)=>a+t.amountPaid,0));
                  const totalDiff = round2(totalPaid - totalOfficial);
                  const filtered = trips.filter((t) => {
                    if (tripFilter !== "all" && t.passengerType !== tripFilter) return false;
                    if (tripQuery.trim()) {
                      const q = tripQuery.toLowerCase();
                      return (t.origin + " " + t.destination + " " + t.passengerType + " " + (t.routeCode||"") + " " + (t.routeName||"")).toLowerCase().includes(q);
                    }
                    return true;
                  });
                  return (
                    <>
                    <div className="kpi-grid">
                    <div className="kpi-card"><div className="kpi-label">Trips logged</div><div className="kpi-value">{trips.length}</div><div className="kpi-sub">Total recorded trips</div></div>
                    <div className="kpi-card"><div className="kpi-label">Total official fare</div><div className="kpi-value">{formatPeso(totalOfficial)}</div><div className="kpi-sub">Based on LTFRB matrix</div></div>
                    <div className="kpi-card"><div className="kpi-label">Total paid</div><div className="kpi-value">{formatPeso(totalPaid)}</div><div className="kpi-sub">What you actually paid</div></div>
                    <div className="kpi-card"><div className="kpi-label">{totalDiff > 0 ? "Total overcharge" : totalDiff < 0 ? "Total savings" : "Difference"}</div><div className={"kpi-value " + (totalDiff > 0 ? "bad" : totalDiff < 0 ? "good" : "")}>{totalDiff === 0 ? formatPeso(0) : (totalDiff > 0 ? "+" : "-") + formatPeso(Math.abs(totalDiff))}</div><div className="kpi-sub">{totalDiff > 0 ? "Paid above official fare" : totalDiff < 0 ? "Paid below official fare" : "No difference recorded"}</div></div>
                  </div>

                  <div className="panel">
                    <div className="panel-head">
                      <div>
                        <h2>Trip log</h2>
                        <p>Official fare vs what you paid.</p>
                      </div>
                      {trips.length > 0 && <button className="ghost-btn small" onClick={async () => { if (window.confirm("Clear all logged trips? This cannot be undone.")) { setTrips([]); if (user) { /* server-side delete per user handled by RLS; clearing locally only here. */ } } }}>Clear log</button>}
                    </div>
                    <div className="panel-body">
                      <div className="log-controls">
                        <label className="search-field">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="6"/><path d="M20 20l-3.5-3.5"/></svg>
                          <input value={tripQuery} onChange={(e) => setTripQuery(e.target.value)} placeholder="Search route or passenger type..." />
                        </label>
                        <select className="filter-select" value={tripFilter} onChange={(e) => setTripFilter(e.target.value as any)}>
                          <option value="all">All passengers</option>
                          <option value="regular">Regular</option>
                          <option value="student">Student</option>
                          <option value="senior">Senior</option>
                          <option value="pwd">PWD</option>
                        </select>
                      </div>

                      {filtered.length === 0 ? <div className="empty-state">{trips.length === 0 ? "No trips logged yet. Calculate a fare on Fare Check, then log it." : "No trips match your search/filter."}</div> : (
                        <div className="trip-table-wrap">
                          <table className="trip-table">
                            <thead><tr><th>Route</th><th>Jeepney route</th><th>Date & time</th><th>Distance</th><th>Passenger</th><th>Official</th><th>Paid</th><th>Difference</th></tr></thead>
                            <tbody>
                              {filtered.slice(0, 30).map((t) => {
                                const diff = round2(t.amountPaid - t.fare);
                                return (
                                  <tr key={t.id}>
                                    <td className="route-cell">
                                      <span className="route-from">{t.origin}</span>
                                      <span className="route-arrow">→</span>
                                      <span className="route-to">{t.destination}</span>
                                    </td>
                                    <td className="muted">{t.routeCode || "—"}</td>
                                    <td className="muted nowrap">{new Date(t.at).toLocaleString()}</td>
                                    <td className="num">{t.distanceKm.toFixed(2)} km</td>
                                    <td><span className={"ptype-badge " + t.passengerType}>{passengerLabel(t.passengerType)}</span></td>
                                    <td className="num">{formatPeso(t.fare)}</td>
                                    <td className="num">{formatPeso(t.amountPaid)}</td>
                                    <td>
                                      <span className={"diff-pill " + (diff > 0 ? "over" : diff < 0 ? "under" : "even")}>
                                        {diff === 0 ? formatPeso(0) : (diff > 0 ? "+" : "−") + formatPeso(Math.abs(diff))}
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                  </>);
                })()}
              </div>
            )}

            {activePage === "faq" && (() => {
              const faqs = [
                { cat: "tariffs" as const, q: "What are the current jeepney fares in Metro Cebu?", a: (<p>FareWise uses the published LTFRB jeepney fare matrix. The current rates are shown in the reference cards above, including minimum fares, succeeding-kilometer rates, and discounted minimums.</p>) },
                { cat: "tariffs" as const, q: "How is my fare computed?", a: (<div className="faq-answer-stack"><p>The calculator uses road distance between points A and B, then applies the LTFRB matrix.</p><p><strong>Minimum fare</strong> covers the first 4 km. Distance beyond 4 km is charged per succeeding kilometer (rounded up), then the 20% discount is applied when eligible.</p><p className="muted">Example: 6.2 km on a traditional jeepney = ₱14.00 + 3 km × ₱2.00 = ₱20.00.</p></div>) },
                { cat: "discounts" as const, q: "Who gets the 20% discount?", a: <p>Students, senior citizens, and persons with disabilities (PWDs) get a 20% discount. Select the passenger type before calculating and carry a valid ID.</p> },
                { cat: "discounts" as const, q: "What if I was charged more than the official fare?", a: <p>Log the trip and enter the amount you actually paid. The Trip Log compares the official fare against what you paid and shows the difference clearly.</p> },
                { cat: "routing" as const, q: "Why do I need to pick specific streets?", a: <p>Fare depends on distance. Picking the exact street or landmark for A and B gives a more accurate road-distance estimate than broad place names.</p> },
                { cat: "routing" as const, q: "Is the distance exact?", a: <p>It's a road-distance estimate from OSRM. Real jeepney routes may differ slightly. You can manually adjust the kilometer value before logging.</p> },
                { cat: "budget" as const, q: "How does the budget planner work?", a: <p>Set a daily, weekly, or monthly fare allowance. FareWise shows how much you'll have left after a trip and tracks spending from logged trips.</p> },
                { cat: "tariffs" as const, q: "Where do the tariff rates come from?", a: (<p>Rates are based on published LTFRB fare matrix sources shown with effective dates. Verify against the latest official LTFRB matrix before official use.</p>) },
              ];
              const filteredFaqs = faqs.filter((f) => (faqCat === "all" || f.cat === faqCat) && (!faqQuery.trim() || (f.q + " " + f.cat).toLowerCase().includes(faqQuery.toLowerCase())));
              const cats = [{id:"all",label:"All"},{id:"tariffs",label:"Tariffs"},{id:"discounts",label:"Discounts"},{id:"routing",label:"Routing"},{id:"budget",label:"Budget"}] as const;
              return (
              <div className="page-wrap">
                <div className="faq-ref-grid">
                  {(Object.keys(tariffs) as VehicleType[]).map((key) => {
                    const t = tariffs[key];
                    return (
                      <div className="faq-ref-card" key={key}>
                        <div className="faq-ref-top">
                          <div>
                            <div className="faq-ref-kicker">Quick tariff reference</div>
                            <h3 className="faq-ref-title">{t.label}</h3>
                          </div>
                          <div className="faq-ref-date">Effective {t.effectiveDate}</div>
                        </div>
                        <div className="faq-ref-rates">
                          <div className="faq-ref-rate"><span className="faq-ref-rate-label">First {t.baseKm} km</span><strong className="faq-ref-rate-value">{formatPeso(t.baseFare)}</strong></div>
                          <div className="faq-ref-rate"><span className="faq-ref-rate-label">Per succeeding km</span><strong className="faq-ref-rate-value">{formatPeso(t.perKmRate)}</strong></div>
                          <div className="faq-ref-rate"><span className="faq-ref-rate-label">Discounted minimum</span><strong className="faq-ref-rate-value">{formatPeso(round2(t.baseFare * (1 - t.discountRate)))}</strong></div>
                        </div>
                        <div className="faq-ref-note">20% discount for Student, Senior, and PWD passengers.</div>
                      </div>
                    );
                  })}
                </div>

                <div className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>Frequently asked questions</h2>
                      <p>Clear answers about fares, discounts, routing, and budgeting.</p>
                    </div>
                  </div>
                  <div className="panel-body">
                    <div className="faq-tools">
                      <label className="search-field">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="11" cy="11" r="6"/><path d="M20 20l-3.5-3.5"/></svg>
                        <input value={faqQuery} onChange={(e) => setFaqQuery(e.target.value)} placeholder="Search FAQs..." />
                      </label>
                      <div className="faq-tabs">
                        {cats.map((c) => <button key={c.id} className={"faq-tab " + (faqCat === c.id ? "active" : "")} onClick={() => setFaqCat(c.id as any)}>{c.label}</button>)}
                      </div>
                    </div>

                    <div className="faq-list">
                      {filteredFaqs.length === 0 ? <div className="empty-state">No FAQs match your search.</div> : filteredFaqs.map((item) => {
                        const open = openFaq === item.q;
                        return (
                          <div key={item.q} className={"faq-item " + (open ? "open" : "")}>
                            <button className="faq-question" aria-expanded={open} onClick={() => setOpenFaq(open ? null : item.q)}>
                              <span className="faq-q-left">
                                <span className="faq-cat-pill">{item.cat}</span>
                                <span className="faq-q-label">{item.q}</span>
                              </span>
                              <span className={"faq-chevron " + (open ? "open" : "")} aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m6 9 6 6 6-6"/></svg></span>
                            </button>
                            {open && <div className="faq-answer">{item.a}</div>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
              );
            })()}

          </div>

          {/* Auth modal (login / signup / forgot email entry) */}
          {showAuth && (
            <div className="auth-overlay" role="dialog" aria-modal="true">
              <div className="auth-backdrop" onClick={() => setShowAuth(false)} />
              <div className="auth-shell">
                <div className="auth-brand"><span className="auth-brand-mark">FW</span><span className="auth-brand-name">FareWise</span></div>
                <div className="auth-card">
                  <div className="auth-card-top">
                    <button type="button" className="auth-back-btn" onClick={() => {
                      if (authMode === "forgot") { setAuthMode("login"); setAuthNotice(""); }
                      else setShowAuth(false);
                    }} aria-label="Back">
                      ← Back
                    </button>
                    <button type="button" className="auth-close-btn" onClick={() => setShowAuth(false)} aria-label="Close">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
                    </button>
                  </div>
                  <div className="auth-card-head">
                    <h2>{authMode === "login" ? "Welcome back" : authMode === "signup" ? "Create your account" : "Reset your password"}</h2>
                    <p>{authMode === "login" ? "Sign in to your FareWise account." : authMode === "signup" ? "Create a FareWise account for this device." : "Enter your email and we'll send a 6-digit code to verify your identity."}</p>
                  </div>
                  <form onSubmit={handleLogin} className="auth-form">
                    <div className="auth-field"><label htmlFor="auth-email">Email <span className="auth-req">*</span></label><div className="auth-input-wrap"><span className="auth-input-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg></span><input id="auth-email" type="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="you@example.com" /></div></div>
                    <div className="auth-field"><label htmlFor="auth-pass">Password <span className="auth-req">*</span></label><div className="auth-input-wrap"><span className="auth-input-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span><input id="auth-pass" type="password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="Enter your password" /></div></div>
                    <div className="auth-row"><label className="auth-check"><input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} /><span>Remember me</span></label><button type="button" className="auth-link" onClick={() => { setAuthPage("forgot"); setAuthNotice(""); setShowAuth(false); }}>Forgot password?</button></div>
                    {authNotice && <div className="auth-notice">{authNotice}</div>}
                    <button type="submit" className="auth-submit">{authMode === "login" ? "Sign in" : "Create account"}</button>
                    <p className="auth-helper">
                      {authMode === "login" ? (<>Don't have an account? <button type="button" className="auth-link" onClick={() => { setAuthMode("signup"); setAuthNotice(""); }}>Create account</button></>)
                      : (<>Already have an account? <button type="button" className="auth-link" onClick={() => { setAuthMode("login"); setAuthNotice(""); }}>Sign in</button></>)}
                    </p>
                  </form>
                  <p className="auth-note">Sign in to save your trips and budget to your FareWise account.</p>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
