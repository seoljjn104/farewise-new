import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_TARIFFS, formatPeso, round2 } from "./lib/fare";
import { supabase, isSupabaseConfigured } from "./lib/supabase";
import type { AppState, Budget, PassengerType, Tariff, Trip, User, VehicleType } from "./lib/types";
import type { CommunityReport } from "./lib/community";
import { Sidebar, type NavId } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { ErrorBoundary } from "./components/ErrorBoundary";
const LandingPage = lazy(() => import("./pages/LandingPage").then((mod) => ({ default: mod.LandingPage })));
const FareCheckPage = lazy(() => import("./pages/FareCheckPage").then((mod) => ({ default: mod.FareCheckPage })));
const BudgetPage = lazy(() => import("./pages/BudgetPage").then((mod) => ({ default: mod.BudgetPage })));
const TripLogPage = lazy(() => import("./pages/TripLogPage").then((mod) => ({ default: mod.TripLogPage })));
const FAQPage = lazy(() => import("./pages/FAQPage").then((mod) => ({ default: mod.FAQPage })));
const AdminPage = lazy(() => import("./pages/AdminPage").then((mod) => ({ default: mod.AdminPage })));
const CommunityPage = lazy(() => import("./pages/CommunityPage").then((mod) => ({ default: mod.CommunityPage })));
const CommunitySubmitPage = lazy(() => import("./pages/CommunitySubmitPage").then((mod) => ({ default: mod.CommunitySubmitPage })));
import { OTPVerify } from "./components/auth/OTPVerify";
import { ResetPassword } from "./components/auth/ResetPassword";
import { sendOtp, completeSignup, type OtpPurpose } from "./lib/otp";

const STORAGE_KEY = "farewise_v2";
const PAGE_FROM_PATH: Record<string, NavId> = { "/": "home", "/home": "home", "/fare-check": "fare-check", "/community": "community", "/community/submit": "community-submit", "/budget": "budget-planner", "/trips": "trip-log", "/faq": "faq", "/admin": "admin" };
const PATH_FROM_PAGE: Record<string, string> = { "home": "/", "fare-check": "/fare-check", "community": "/community", "community-submit": "/community/submit", "budget-planner": "/budget", "trip-log": "/trips", "faq": "/faq", "admin": "/admin" };

const PAGE_TITLES: Record<NavId, string> = {
  "home": "FareWise Metro Cebu | Jeepney Fare Calculator",
  "fare-check": "Calculate Fare | FareWise Metro Cebu",
  "community": "Community Reports | FareWise Metro Cebu",
  "community-submit": "Submit a Report | FareWise Metro Cebu",
  "budget-planner": "Budget Planner | FareWise Metro Cebu",
  "trip-log": "Trip Log | FareWise Metro Cebu",
  "faq": "Fare FAQ & Tariff Reference | FareWise Metro Cebu",
  "admin": "Admin | FareWise Metro Cebu",
};

const PAGE_DESCRIPTIONS: Record<NavId, string> = {
  "home": "FareWise helps Metro Cebu commuters estimate jeepney fares using road distance and published LTFRB fare matrix rates.",
  "fare-check": "Estimate official jeepney fares in Metro Cebu using road distance and LTFRB rates. Check fares, apply discounts, and plan your commute budget.",
  "community": "See commuter reports for floods, traffic congestion, and route issues across Metro Cebu.",
  "community-submit": "Submit a flood, traffic, or route report to help other Metro Cebu commuters.",
  "budget-planner": "Plan your Metro Cebu commute budget. Set a fare allowance and track spending from logged jeepney trips.",
  "trip-log": "Review logged jeepney trips in Metro Cebu and compare official estimated fares with what you actually paid.",
  "faq": "Answers about Metro Cebu jeepney fares, LTFRB tariff rates, student/senior/PWD discounts, routing, and how FareWise calculates estimates.",
  "admin": "Admin tools for FareWise routes, fares, and community reports.",
};

const CANONICAL_BASE = "https://farewise-new.vercel.app";

function applyPageMeta(page: NavId) {
  const title = PAGE_TITLES[page];
  const description = PAGE_DESCRIPTIONS[page];
  const path = PATH_FROM_PAGE[page] ?? "/";
  const url = `${CANONICAL_BASE}${path === "/" ? "/" : path}`;
  const robots = PROTECTED_PAGES.includes(page) ? "noindex,follow" : "index,follow,max-image-preview:large";
  document.title = title;
  const setMeta = (selector, attr, value) => { const el = document.querySelector(selector); if (el) el.setAttribute(attr, value); };
  setMeta('meta[name="description"]', 'content', description);
  setMeta('meta[name="robots"]', 'content', robots);
  setMeta('meta[name="googlebot"]', 'content', robots);
  setMeta('meta[property="og:title"]', 'content', title);
  setMeta('meta[property="og:description"]', 'content', description);
  setMeta('meta[property="og:url"]', 'content', url);
  setMeta('meta[name="twitter:title"]', 'content', title);
  setMeta('meta[name="twitter:description"]', 'content', description);
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.setAttribute('href', url);
}

// Pages that require a signed-in user.
const PROTECTED_PAGES: NavId[] = ["budget-planner", "trip-log", "admin"];

function uid() { return Math.random().toString(36).slice(2, 10); }

// --- Supabase-backed persistence ---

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

function loadState(): Partial<AppState> {
  try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) as AppState : {}; } catch { return {}; }
}

export default function App() {
  const saved = loadState();
  const [user, setUser] = useState<User | null>(null);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authPage, setAuthPage] = useState<"login" | "forgot" | "otp" | "reset-password" | null>(null);
  const [otpEmail, setOtpEmail] = useState("");
  const [otpPurpose, setOtpPurpose] = useState<OtpPurpose>("reset");
  const [otpChallenge, setOtpChallenge] = useState("");
  const [otpProof, setOtpProof] = useState("");
  const [pendingPasswordReset, setPendingPasswordReset] = useState(false);
  const [pendingSignup, setPendingSignup] = useState<{ firstName: string; middleName: string; lastName: string; email: string; password: string } | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup" | "forgot">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authConfirmPassword, setAuthConfirmPassword] = useState("");
  const [authFirstName, setAuthFirstName] = useState("");
  const [authMiddleName, setAuthMiddleName] = useState("");
  const [authLastName, setAuthLastName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [authNotice, setAuthNotice] = useState("");
  const [showAuth, setShowAuth] = useState(false);

  const [budget, setBudget] = useState<Budget>(saved.budget ?? { period: "daily", amount: 0 });
  const [trips, setTrips] = useState<Trip[]>(saved.trips ?? []);
  const [tripsSaveError, setTripsSaveError] = useState<string | null>(null);
  const [tariffs] = useState<Record<VehicleType, Tariff>>(saved.tariffs ?? DEFAULT_TARIFFS);

  const [activePage, setActivePage] = useState<NavId>(PAGE_FROM_PATH[window.location.pathname] ?? "home");
  const [focusedReport, setFocusedReport] = useState<CommunityReport | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [openFaq, setOpenFaq] = useState<string | null>("What are the current jeepney fares in Metro Cebu?");
  const [budgetThreshold, setBudgetThreshold] = useState<number>(20);
  const [tripQuery, setTripQuery] = useState("");
  const [tripFilter, setTripFilter] = useState<"all" | "regular" | "student" | "senior" | "pwd">("all");
  const [faqQuery, setFaqQuery] = useState("");
  const [faqCat, setFaqCat] = useState<"all" | "tariffs" | "discounts" | "routing" | "budget">("all");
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
          if (u?.id) void loadUserRole(u.id);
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
      } else {
        setIsAdmin(false);
        const current = PAGE_FROM_PATH[window.location.pathname] ?? "fare-check";
        if (PROTECTED_PAGES.includes(current)) {
          setActivePage("fare-check");
          window.history.replaceState({ page: "fare-check" }, "", PATH_FROM_PAGE["fare-check"] ?? "/");
          applyPageMeta("fare-check");
        }
      }
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);

  const loadUserRole = useCallback(async (userId: string) => {
    if (!isSupabaseConfigured) { setIsAdmin(false); return; }
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) {
      console.warn("Failed to load user role", error);
      setIsAdmin(false);
      return;
    }
    const admin = data?.role === "admin";
    setIsAdmin(admin);
    if (!admin) {
      const current = PAGE_FROM_PATH[window.location.pathname] ?? "fare-check";
      if (current === "admin") {
        setActivePage("fare-check");
        window.history.replaceState({ page: "fare-check" }, "", "/");
      }
    }
  }, []);

  const loadUserData = useCallback(async (userId: string) => {
    try {
      const [tripsData, budgetData] = await Promise.all([
        loadUserTrips(userId),
        loadUserBudget(userId, budget.period),
      ]);
      setTrips(tripsData);
      if (budgetData) setBudget(budgetData);
      void loadUserRole(userId);
    } catch (err) {
      console.error("Failed to load user data", err);
    }
  }, [budget.period, loadUserRole]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("farewise_theme", theme);
  }, [theme]);
  useEffect(() => {
    const onPop = () => {
      const p = PAGE_FROM_PATH[window.location.pathname] ?? "home";
      setActivePage(p);
      applyPageMeta(p);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    applyPageMeta(activePage);
  }, []);

  useEffect(() => {
    if (!showAuth) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setShowAuth(false); };
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => { (document.querySelector(".auth-close-btn, .auth-modal-close") as HTMLButtonElement | null)?.focus(); }, 0);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
    };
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
    if (id === "admin" && !isAdmin) {
      if (window.location.pathname !== "/") window.history.pushState({}, "", "/");
      applyPageMeta("fare-check");
      setActivePage("fare-check");
      setSidebarOpen(false);
      return;
    }
    if (window.location.pathname !== path) window.history.pushState({}, "", path);
    applyPageMeta(id);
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

  const pageMeta: Record<NavId, { title: string; subtitle: string }> = {
    "home": { title: "Home", subtitle: "FareWise Metro Cebu." },
    "fare-check": { title: "Fare Check", subtitle: "Pick your route, see the official fare, and log the trip." },
    "community": { title: "Community", subtitle: "See commuter reports from around Metro Cebu." },
    "community-submit": { title: "Submit a report", subtitle: "Share a flood, traffic, or route issue." },
    "budget-planner": { title: "Budget Planner", subtitle: "Track your fare spending and see what you have left." },
    "trip-log": { title: "Trip Log", subtitle: "Review official fares versus what you actually paid." },
    "faq": { title: "Fare FAQ", subtitle: "Tariffs, rules, and how FareWise calculates fares." },
    "admin": { title: "Admin", subtitle: "Manage routes, reports, and fares." },
  };

  const spent = useMemo(() => round2(trips.reduce((a, t) => a + t.amountPaid, 0)), [trips]);
  const remaining = useMemo(() => round2(budget.amount - spent), [budget.amount, spent]);
  const over = remaining < 0;
  const progress = budget.amount > 0 ? Math.min(100, (spent / budget.amount) * 100) : 0;

  const todaySpent = round2(trips
    .filter((t) => new Date(t.at).toDateString() === new Date().toDateString())
    .reduce((sum, t) => sum + t.amountPaid, 0));
  const budgetRemaining = budget.amount > 0 ? round2(budget.amount - spent) : null;

  function resetAuthFields() {
    setAuthEmail("");
    setAuthPassword("");
    setAuthConfirmPassword("");
    setAuthFirstName("");
    setAuthMiddleName("");
    setAuthLastName("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setAuthNotice("");
  }

  function validateSignupPassword(pw: string): string | null {
    if (pw.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Z]/.test(pw)) return "Password must include at least one uppercase letter.";
    if (!/[a-z]/.test(pw)) return "Password must include at least one lowercase letter.";
    if (!/[0-9]/.test(pw)) return "Password must include at least one number.";
    return null;
  }

  // --- Auth actions ---
  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthNotice("");
    if (authMode === "forgot") {
      if (!authEmail.trim()) { setAuthNotice("Email is required."); return; }
      void sendOtp(authEmail.trim(), "reset").then((res) => {
        setOtpEmail(res.email);
        setOtpChallenge(res.challenge);
        setOtpPurpose("reset");
        setPendingPasswordReset(true);
        setPendingSignup(null);
        setShowAuth(false);
        setAuthPage("otp");
      }).catch((err) => setAuthNotice(err instanceof Error ? err.message : "Could not send code."));
      return;
    }
    if (!authEmail.trim()) { setAuthNotice("Email is required."); return; }
    if (!authPassword.trim()) { setAuthNotice("Password is required."); return; }
    if (authMode === "signup") {
      if (!authFirstName.trim()) { setAuthNotice("First name is required."); return; }
      if (!authLastName.trim()) { setAuthNotice("Last name is required."); return; }
      const pwError = validateSignupPassword(authPassword);
      if (pwError) { setAuthNotice(pwError); return; }
      if (authPassword !== authConfirmPassword) { setAuthNotice("Passwords do not match."); return; }
      const pending = {
        firstName: authFirstName.trim(),
        middleName: authMiddleName.trim(),
        lastName: authLastName.trim(),
        email: authEmail.trim(),
        password: authPassword.trim(),
      };
      void sendOtp(pending.email, "signup").then((res) => {
        setPendingSignup(pending);
        setOtpEmail(res.email);
        setOtpChallenge(res.challenge);
        setOtpPurpose("signup");
        setPendingPasswordReset(false);
        setShowAuth(false);
        setAuthPage("otp");
      }).catch((err) => setAuthNotice(err instanceof Error ? err.message : "Could not send verification code."));
      return;
    }
    if (!isSupabaseConfigured) {
      setAuthNotice("Auth is not configured in this demo build (missing Supabase env vars). Fare check and budget tools still work without login.");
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
  function handleLogTrip(trip: Omit<Trip, "id" | "at">) {
    requireAuth(() => {
      const fullTrip: Trip = {
        id: uid(), at: new Date().toISOString(),
        ...trip,
      };
      // Optimistic: show the trip immediately, sync to Supabase, roll back on failure.
      setTrips((prev) => [fullTrip, ...prev]);
      setTripsSaveError(null);
      saveTrip(fullTrip).catch((err) => {
        setTrips((prev) => prev.filter((t) => t.id !== fullTrip.id));
        setTripsSaveError(err instanceof Error ? err.message : "Failed to log trip.");
      });
    }, "log a trip");
  }



  // --- OTP verification result ---
  const handleOtpVerified = useCallback(async (proof: string): Promise<"signup-success" | void> => {
    if (pendingPasswordReset) {
      setOtpProof(proof);
      setAuthPage("reset-password");
      return;
    }
    // Signup: OTP verified via our email service; create account server-side (no Supabase confirmation email).
    if (otpPurpose === "signup" && pendingSignup) {
      if (!isSupabaseConfigured) {
        throw new Error("Supabase is not configured in this build so the account could not be created.");
      }
      await completeSignup({
        email: pendingSignup.email,
        password: pendingSignup.password,
        proof,
        firstName: pendingSignup.firstName,
        middleName: pendingSignup.middleName,
        lastName: pendingSignup.lastName,
      });
      setPendingSignup(null);
      setPendingPasswordReset(false);
      resetAuthFields();
      return "signup-success";
    }
    setAuthPage(null);
    setShowAuth(false);
    setAuthNotice("Verified.");
  }, [pendingPasswordReset, otpPurpose, pendingSignup]);

  return (
    <div className="app app-no-sidebar">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      {/* Full-page OTP confirmation screen (replaces the app shell while active) */}
      {authPage === "otp" && (
        <OTPVerify
          email={otpEmail}
          purpose={otpPurpose}
          challenge={otpChallenge}
          onVerified={(proof) => { void handleOtpVerified(proof); }}
          onBackToLogin={() => { setAuthPage(null); setPendingSignup(null); setPendingPasswordReset(false); resetAuthFields(); navigateTo("fare-check"); setShowAuth(true); setAuthMode("login"); }}
        />
      )}
      {authPage === "reset-password" && (
        <ResetPassword
          email={otpEmail}
          proof={otpProof}
          onDone={() => { setAuthPage(null); setPendingPasswordReset(false); setOtpProof(""); resetAuthFields(); setAuthNotice("Password updated. You're signed in."); setShowAuth(false); }}
          onBackToLogin={() => { setAuthPage(null); setPendingPasswordReset(false); setOtpProof(""); resetAuthFields(); setShowAuth(true); setAuthMode("login"); }}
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
            onOpenCommunity={() => navigateTo("community")}
            onOpenCommunityReport={(r) => { setFocusedReport(r); navigateTo("fare-check"); }}
            onLogin={() => { resetAuthFields(); setAuthMode("login"); setShowAuth(true); }}
            onLogout={async () => {
              if (isSupabaseConfigured) await supabase.auth.signOut();
              setUser(null);
              setTrips([]);
              setBudget({ period: "daily", amount: 0 });
              setActivePage("fare-check");
              window.history.pushState({}, "", PATH_FROM_PAGE["fare-check"]);
              applyPageMeta("fare-check");
            }}
          />
          <Sidebar active={activePage} open={sidebarOpen} tripCount={trips.length} isSignedIn={!!authUserId} isAdmin={isAdmin} onNavigate={navigateTo} onClose={() => setSidebarOpen(false)} />
          <main id="main-content" className={"app-main " + (sidebarOpen ? "drawer-open " : "") + (activePage === "fare-check" ? "no-scroll-page" : "")} tabIndex={-1}>
            <Suspense fallback={
              <div className="page-wrap" style={{ minHeight: 400, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12 }}>
                <div className="skel-line skel-lg" style={{ width: "60%" }} />
                <div className="skel-line" style={{ width: "40%" }} />
                <div className="skel-line skel-short" style={{ width: "30%" }} />
              </div>
            }>
              {activePage === "home" && (
                <LandingPage onNavigate={navigateTo} />
              )}
              {activePage === "fare-check" && (
              <FareCheckPage
                user={user}
                tariffs={tariffs}
                onLogTrip={handleLogTrip}
                budget={budget}
                spent={spent}
                budgetThreshold={budgetThreshold}
                focusedReport={focusedReport}
                onClearFocusedReport={() => setFocusedReport(null)}
              />
            )}

            {activePage === "budget-planner" && (
              <BudgetPage
                user={user}
                authUserId={authUserId}
                budget={budget}
                setBudget={setBudget}
                trips={trips}
                tariffs={tariffs}
                budgetThreshold={budgetThreshold}
                setBudgetThreshold={setBudgetThreshold}
                onSignIn={() => { resetAuthFields(); setAuthMode("login"); setShowAuth(true); }}
              />
            )}

            {activePage === "trip-log" && (
              <TripLogPage
                user={user}
                trips={trips}
                tripQuery={tripQuery}
                setTripQuery={setTripQuery}
                tripFilter={tripFilter}
                setTripFilter={setTripFilter}
                tripsSaveError={tripsSaveError}
                onDeleteTrip={async (id) => {
                  const prev = trips;
                  setTrips((t) => t.filter((x) => x.id !== id));
                  if (!user || !isSupabaseConfigured) return; // local-only mode
                  const { error } = await supabase.from("trips").delete().eq("id", id).eq("user_id", authUserId);
                  if (error) {
                    setTrips(prev); // rollback
                    setTripsSaveError(error.message);
                    throw error;
                  }
                  setTripsSaveError(null);
                }}
                onClearLog={async () => {
                  if (!window.confirm("Clear all logged trips? This cannot be undone.")) return;
                  const prev = trips;
                  setTrips([]);
                  if (user && isSupabaseConfigured) {
                    const { error } = await supabase.from("trips").delete().eq("user_id", authUserId);
                    if (error) {
                      setTrips(prev);
                      setTripsSaveError(error.message);
                    } else {
                      setTripsSaveError(null);
                    }
                  }
                }}
                onSignIn={() => { resetAuthFields(); setAuthMode("login"); setShowAuth(true); }}
              />
            )}

            {activePage === "community" && (
              <CommunityPage
                isSignedIn={!!user}
                onSubmitReport={() => {
                  if (!user) { resetAuthFields(); setAuthMode("login"); setShowAuth(true); return; }
                  navigateTo("community-submit");
                }}
                onSignIn={() => { resetAuthFields(); setAuthMode("login"); setShowAuth(true); }}
                onViewOnMap={(r) => { setFocusedReport(r); navigateTo("fare-check"); }}
              />
            )}

            {activePage === "community-submit" && (
              <CommunitySubmitPage
                user={user}
                onSignIn={() => { resetAuthFields(); setAuthMode("login"); setShowAuth(true); }}
                onBack={() => navigateTo("community")}
              />
            )}

            {activePage === "faq" && (
              <FAQPage tariffs={tariffs} />
            )}

            {activePage === "admin" && isAdmin && (
              <AdminPage authUserId={authUserId} />
            )}
              </Suspense>
          </main>

          {activePage !== "fare-check" && activePage !== "home" && (
            <footer className="site-footer" aria-label="Site footer">
              <div className="site-footer-inner">
                <div className="site-footer-brand">
                  <div className="site-footer-name">FareWise Metro Cebu</div>
                  <p className="site-footer-tagline">A commuter tool for estimating jeepney fares and planning fare budgets in Metro Cebu.</p>
                </div>
                <nav className="site-footer-nav" aria-label="Footer navigation">
                  <div className="site-footer-col">
                    <div className="site-footer-heading">Tools</div>
                    <a className="site-footer-link" href="/" onClick={(e) => { e.preventDefault(); navigateTo("fare-check"); }}>Fare Check</a>
                    <a className="site-footer-link" href="/budget" onClick={(e) => { e.preventDefault(); navigateTo("budget-planner"); }}>Budget Planner</a>
                    <a className="site-footer-link" href="/trips" onClick={(e) => { e.preventDefault(); navigateTo("trip-log"); }}>Trip Log</a>
                    <a className="site-footer-link" href="/faq" onClick={(e) => { e.preventDefault(); navigateTo("faq"); }}>Fare FAQ</a>
                  </div>
                  <div className="site-footer-col">
                    <div className="site-footer-heading">Coverage</div>
                    <p className="site-footer-text">Cebu City, Mandaue, Lapu-Lapu, Consolacion, and Talisay.</p>
                  </div>
                  <div className="site-footer-col">
                    <div className="site-footer-heading">About</div>
                    <p className="site-footer-text">FareWise uses road distance and LTFRB fare matrix rates configured in the app. It is an independent tool and is not affiliated with LTFRB or any government agency.</p>
                  </div>
                </nav>
              </div>
              <div className="site-footer-bottom">
                <p className="site-footer-disclaimer">Fare estimates are for guidance only. Actual fares may vary by route, traffic detours, or official fare board updates. Verify with the latest LTFRB fare matrix.</p>
                <p className="site-footer-copy">© {new Date().getFullYear()} FareWise Metro Cebu</p>
              </div>
            </footer>
          )}

          {/* Auth modal (login / signup / forgot) */}
    
      {showAuth && (
            <div className="auth-overlay" role="dialog" aria-modal="true">
              <button type="button" className="auth-backdrop" aria-label="Close dialog" onClick={() => setShowAuth(false)} />
              <div className="auth-shell auth-shell--compact">
                <div className="auth-brand"><span className="auth-brand-mark">FW</span><span className="auth-brand-name">FareWise</span></div>
                <div className="auth-card auth-card--compact">
                  <div className="auth-card-top auth-card-top--end">
                    <button type="button" className="auth-close-btn" onClick={() => setShowAuth(false)} aria-label="Close">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
                    </button>
                  </div>
                  <div className="auth-card-head">
                    <h2>{authMode === "login" ? "Welcome back" : authMode === "signup" ? "Create your account" : "Reset your password"}</h2>
                    <p>{authMode === "login" ? "Sign in to your FareWise account." : authMode === "signup" ? "Create a FareWise account to save your trips and budget." : "Enter your email and we'll send a 6-digit code to verify your identity."}</p>
                  </div>

                  <form onSubmit={handleLogin} className={"auth-form " + (authMode === "signup" ? "auth-form--signup" : "")}>
                    {authMode === "signup" && (
                      <div className="auth-name-grid">
                        <div className="auth-field">
                          <label htmlFor="auth-first-name">First name <span className="auth-req">*</span></label>
                          <div className="auth-input-wrap auth-input-wrap--plain">
                            <input id="auth-first-name" type="text" value={authFirstName} onChange={(e) => setAuthFirstName(e.target.value)} placeholder="First name" autoComplete="given-name" required />
                          </div>
                        </div>
                        <div className="auth-field">
                          <label htmlFor="auth-middle-name">Middle name <span className="auth-opt">(optional)</span></label>
                          <div className="auth-input-wrap auth-input-wrap--plain">
                            <input id="auth-middle-name" type="text" value={authMiddleName} onChange={(e) => setAuthMiddleName(e.target.value)} placeholder="Middle name" autoComplete="additional-name" />
                          </div>
                        </div>
                        <div className="auth-field">
                          <label htmlFor="auth-last-name">Last name <span className="auth-req">*</span></label>
                          <div className="auth-input-wrap auth-input-wrap--plain">
                            <input id="auth-last-name" type="text" value={authLastName} onChange={(e) => setAuthLastName(e.target.value)} placeholder="Last name" autoComplete="family-name" required />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="auth-field">
                      <label htmlFor="auth-email">Email <span className="auth-req">*</span></label>
                      <div className="auth-input-wrap">
                        <span className="auth-input-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg></span>
                        <input id="auth-email" type="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required />
                      </div>
                    </div>

                    {authMode !== "forgot" && (
                      <div className="auth-field">
                        <label htmlFor="auth-pass">Password <span className="auth-req">*</span></label>
                        <div className="auth-input-wrap">
                          <span className="auth-input-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>
                          <input id="auth-pass" type={showPassword ? "text" : "password"} value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder={authMode === "signup" ? "Create a password" : "Enter your password"} autoComplete={authMode === "signup" ? "new-password" : "current-password"} required />
                          <button type="button" className="auth-input-toggle" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button>
                        </div>
                        {authMode === "signup" && <p className="auth-field-hint">Use at least 8 characters with uppercase, lowercase, and a number.</p>}
                      </div>
                    )}

                    {authMode === "signup" && (
                      <div className="auth-field">
                        <label htmlFor="auth-confirm-pass">Confirm password <span className="auth-req">*</span></label>
                        <div className="auth-input-wrap">
                          <span className="auth-input-icon" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>
                          <input id="auth-confirm-pass" type={showConfirmPassword ? "text" : "password"} value={authConfirmPassword} onChange={(e) => setAuthConfirmPassword(e.target.value)} placeholder="Confirm your password" autoComplete="new-password" required />
                          <button type="button" className="auth-input-toggle" onClick={() => setShowConfirmPassword((v) => !v)} aria-label={showConfirmPassword ? "Hide password" : "Show password"}>{showConfirmPassword ? "Hide" : "Show"}</button>
                        </div>
                      </div>
                    )}

                    {authMode === "login" && (
                      <div className="auth-row">
                        <button type="button" className="auth-link" onClick={() => { setAuthMode("forgot"); setAuthNotice(""); setPendingPasswordReset(true); }}>Forgot password?</button>
                      </div>
                    )}

                    {authNotice && <div className="auth-notice" role="status">{authNotice}</div>}

                    <button type="submit" className="auth-submit">
                      {authMode === "login" ? "Sign in" : authMode === "signup" ? "Create account" : "Send code"}
                    </button>

                    <p className="auth-helper">
                      {authMode === "login" ? (<>Don&apos;t have an account? <button type="button" className="auth-link" onClick={() => { setAuthMode("signup"); setAuthNotice(""); }}>Create account</button></>)
                        : authMode === "signup" ? (<>Already have an account? <button type="button" className="auth-link" onClick={() => { setAuthMode("login"); setAuthNotice(""); }}>Sign in</button></>)
                        : (<button type="button" className="auth-link" onClick={() => { setAuthMode("login"); setAuthNotice(""); setPendingPasswordReset(false); }}>Back to sign in</button>)}
                    </p>
                  </form>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
