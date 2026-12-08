import { useCallback, useEffect, useMemo, useState } from "react";
import { formatPeso, round2 } from "../lib/fare";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import type { Budget, PassengerType, Tariff, Trip, User, VehicleType } from "../lib/types";
import { passengerLabel, periodLabel } from "../lib/passenger";

type Props = {
  user: User | null;
  authUserId: string | null;
  budget: Budget;
  setBudget: (b: Budget) => void;
  trips: Trip[];
  tariffs: Record<VehicleType, Tariff>;
  budgetThreshold: number;
  setBudgetThreshold: (v: number) => void;
  onSignIn: () => void;
};

export function BudgetPage({ user, authUserId, budget, setBudget, trips, tariffs, budgetThreshold, setBudgetThreshold, onSignIn }: Props) {
  const spent = useMemo(() => round2(trips.reduce((a, t) => a + t.amountPaid, 0)), [trips]);
  const remaining = useMemo(() => round2(budget.amount - spent), [budget.amount, spent]);
  const over = remaining < 0;
  const progress = budget.amount > 0 ? Math.min(100, (spent / budget.amount) * 100) : 0;
  const todaySpent = round2(trips
    .filter((t) => new Date(t.at).toDateString() === new Date().toDateString())
    .reduce((sum, t) => sum + t.amountPaid, 0));

  const [saveError, setSaveError] = useState<string | null>(null);

  async function loadUserBudget(period: Budget["period"]) {
    if (!authUserId || !isSupabaseConfigured) return;
    try {
      const { data, error } = await supabase
        .from("budgets")
        .select("*")
        .eq("user_id", authUserId)
        .eq("period", period)
        .maybeSingle();
      if (error) throw error;
      if (data) setBudget({ period: data.period as Budget["period"], amount: data.amount });
    } catch (err) {
      console.error("Failed to load budget", err);
    }
  }

  // Optimistic save: update local state immediately, sync to Supabase, roll back on failure.
  async function saveBudget(b: Budget) {
    const prev = budget;
    setBudget(b);
    setSaveError(null);
    if (!user || !isSupabaseConfigured) return;
    try {
      const { error } = await supabase.from("budgets").upsert({
        user_id: authUserId,
        period: b.period,
        amount: b.amount,
        updated_at: new Date().toISOString(),
      }, { onConflict: "user_id, period" });
      if (error) throw error;
    } catch (err) {
      setBudget(prev);
      const msg = err instanceof Error ? err.message : "Failed to save budget.";
      setSaveError(msg);
      console.error("Failed to save budget", err);
    }
  }

  return (
    <div className="page-wrap">
      <header className="page-hero">
        <p className="page-kicker">Commute planning</p>
        <h1 className="page-title">Budget Planner</h1>
        <p className="page-sub">Set a fare allowance, track spending from logged trips, and see how much budget you have left.</p>
      </header>
      {!user && (
        <div className="signin-banner">
          <div>
            <div className="signin-banner-title">Sign in to save your budget</div>
            <div className="signin-banner-sub">Your budget and trip history are saved to your FareWise account. Sign in to keep them across devices.</div>
          </div>
          <button className="primary-btn small" onClick={onSignIn}>Sign in</button>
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
                      await loadUserBudget(next);
                    }}>
                      <option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
                    </select>
                  </label>
                  <label className="mini-field"><span>Commute budget (PHP)</span>
                    <input type="number" min="0" step="1" inputMode="decimal" value={budget.amount} onChange={(e) => {
                      const raw = e.target.value;
                      const amount = raw === "" ? 0 : Math.max(0, Number(raw));
                      if (!Number.isFinite(amount)) return;
                      setBudget({ ...budget, amount });
                      void saveBudget({ ...budget, amount });
                    }} />
                  </label>
                  <label className="mini-field"><span>Low-balance alert threshold (%)</span>
                    <input type="number" min="1" max="90" step="1" value={budgetThreshold} onChange={(e) => setBudgetThreshold(Number(e.target.value))} />
                  </label>
                </div>
                <div className="preset-row" style={{ marginTop: 12 }}>
                  {[100, 150, 200, 300, 500].map((amt) => (
                    <button key={amt} className={"preset-chip " + (budget.amount === amt ? "active" : "")} onClick={() => {
                      setBudget({ ...budget, amount: amt });
                      void saveBudget({ ...budget, amount: amt });
                    }}>{`PHP ${amt}`}</button>
                  ))}
                </div>
                {saveError && <div className="inline-note error" role="alert">{saveError}</div>}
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
  );
}
