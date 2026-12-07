import { useEffect, useState } from "react";
import { DEFAULT_TARIFFS, type Tariff, type VehicleType } from "./lib/fare";

const STORAGE_KEY = "farewise_v2";
const ADMIN_PASS = import.meta.env.VITE_ADMIN_PASS || "";

type Stored = { tariffs?: Record<VehicleType, Tariff> };

function loadTariffs(): Record<VehicleType, Tariff> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Stored) : {};
    return parsed.tariffs ?? DEFAULT_TARIFFS;
  } catch {
    return DEFAULT_TARIFFS;
  }
}

function saveTariffs(tariffs: Record<VehicleType, Tariff>) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    parsed.tariffs = tariffs;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore
  }
}

export default function AdminApp() {
  const [authed, setAuthed] = useState(sessionStorage.getItem("farewise_admin_ok") === "1");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const [tariffs, setTariffs] = useState<Record<VehicleType, Tariff>>(loadTariffs());
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    if (authed) saveTariffs(tariffs);
  }, [tariffs, authed]);

  function login(e: React.FormEvent) {
    e.preventDefault();
    if (!ADMIN_PASS) {
      setError("Admin access is not configured. Set VITE_ADMIN_PASS before using this page.");
      return;
    }
    if (pass !== ADMIN_PASS) {
      setError("Incorrect admin password.");
      return;
    }
    sessionStorage.setItem("farewise_admin_ok", "1");
    setAuthed(true);
    setError("");
  }

  function updateTariff(vehicleType: VehicleType, patch: Partial<Tariff>) {
    setTariffs((prev) => ({ ...prev, [vehicleType]: { ...prev[vehicleType], ...patch } }));
    setSavedMsg("Saved.");
    window.setTimeout(() => setSavedMsg(""), 1200);
  }

  function resetDefaults() {
    setTariffs(DEFAULT_TARIFFS);
    setSavedMsg("Reset to defaults.");
    window.setTimeout(() => setSavedMsg(""), 1200);
  }

  return (
    <div className="shell" style={{ maxWidth: 980 }}>
      <header className="topbar">
        <div className="brand">
          <div className="mark">FW</div>
          <div>
            <div className="eyebrow">FareWise admin</div>
            <h1>Tariff management</h1>
            <p>Manage fare matrices separately from the commuter app.</p>
          </div>
        </div>
        <div className="top-actions">
          <a className="pill" href="/">Back to app</a>
          {authed && <button className="pill" onClick={() => { sessionStorage.removeItem("farewise_admin_ok"); setAuthed(false); setPass(""); }}>Log out</button>}
        </div>
      </header>

      {!authed ? (
        <section className="card" style={{ maxWidth: 520 }}>
          <div className="card-head">
            <div>
              <h2>Admin access</h2>
              <p>This page is separate from the commuter app. Use the configured admin password.</p>
            </div>
          </div>
          <div className="card-body">
            <form onSubmit={login} style={{ display: "grid", gap: 12 }}>
              <div className="field">
                <label htmlFor="admin-pass">Admin password</label>
                <input id="admin-pass" type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Enter admin password" />
              </div>
              {error && <div className="notice error">{error}</div>}
              <div><button className="btn" type="submit">Enter admin</button></div>
            </form>
          </div>
        </section>
      ) : (
        <div className="stack">
          <section className="card">
            <div className="card-head">
              <div>
                <h2>Fare matrices</h2>
                <p>Changes are saved locally in this browser for demo/review. Connect a Supabase tariffs table to persist shared production values.</p>
              </div>
              <div className="top-actions">
                {savedMsg && <span className="pill" style={{ background: "#f2f8f6" }}>{savedMsg}</span>}
                <button className="pill" onClick={resetDefaults}>Reset defaults</button>
              </div>
            </div>
            <div className="card-body tariff-grid">
              {(Object.keys(tariffs) as VehicleType[]).map((key) => {
                const t = tariffs[key];
                return (
                  <div key={key} className="tariff-card">
                    <h3>{t.label}</h3>
                    <div className="inline-fields">
                      <div><label className="small-label">Base km</label><input type="number" value={t.baseKm} onChange={(e) => updateTariff(key, { baseKm: Number(e.target.value) })} /></div>
                      <div><label className="small-label">Base fare (PHP)</label><input type="number" value={t.baseFare} onChange={(e) => updateTariff(key, { baseFare: Number(e.target.value) })} /></div>
                      <div><label className="small-label">Per km (PHP)</label><input type="number" step="0.1" value={t.perKmRate} onChange={(e) => updateTariff(key, { perKmRate: Number(e.target.value) })} /></div>
                      <div><label className="small-label">Discount rate</label><input type="number" step="0.05" value={t.discountRate} onChange={(e) => updateTariff(key, { discountRate: Number(e.target.value) })} /></div>
                    </div>
                    <div className="field-row" style={{ marginTop: 10 }}>
                      <div className="field"><label>Source URL</label><input value={t.sourceUrl} onChange={(e) => updateTariff(key, { sourceUrl: e.target.value })} /></div>
                      <div className="field"><label>Effective date</label><input value={t.effectiveDate} onChange={(e) => updateTariff(key, { effectiveDate: e.target.value })} /></div>
                    </div>
                    <div className="field" style={{ marginTop: 10 }}>
                      <label>Notes</label>
                      <input value={t.note} onChange={(e) => updateTariff(key, { note: e.target.value })} />
                    </div>
                    <div className="tariff-meta">Tariff ID: {t.id}</div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
