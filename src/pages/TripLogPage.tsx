import { useState } from "react";
import { formatPeso, round2 } from "../lib/fare";
import { passengerLabel } from "../lib/passenger";
import type { Trip, User } from "../lib/types";

type Props = {
  user: User | null;
  trips: Trip[];
  tripQuery: string;
  setTripQuery: (v: string) => void;
  tripFilter: "all" | "regular" | "student" | "senior" | "pwd";
  setTripFilter: (v: "all" | "regular" | "student" | "senior" | "pwd") => void;
  tripsSaveError: string | null;
  onDeleteTrip: (id: string) => Promise<void>;
  onClearLog: () => void | Promise<void>;
  onSignIn: () => void;
};

export function TripLogPage({ user, trips, tripQuery, setTripQuery, tripFilter, setTripFilter, tripsSaveError, onDeleteTrip, onClearLog, onSignIn }: Props) {
  const totalOfficial = round2(trips.reduce((a, t) => a + t.fare, 0));
  const totalPaid = round2(trips.reduce((a, t) => a + t.amountPaid, 0));
  const totalDiff = round2(totalPaid - totalOfficial);
  const [pendingDeletes, setPendingDeletes] = useState<Set<string>>(new Set());
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function deleteTrip(id: string) {
    const trip = trips.find((t) => t.id === id);
    if (!trip) return;
    if (!window.confirm(`Delete trip from ${trip.origin} to ${trip.destination}? This cannot be undone.`)) return;
    setPendingDeletes((prev) => new Set([...prev, id]));
    setDeleteError(null);
    try {
      await onDeleteTrip(id);
      setPendingDeletes((prev) => { const next = new Set(prev); next.delete(id); return next; });
    } catch (err) {
      setPendingDeletes((prev) => { const next = new Set(prev); next.delete(id); return next; });
      setDeleteError(err instanceof Error ? err.message : "Failed to delete trip.");
    }
  }

  const filtered = trips.filter((t) => {
    if (pendingDeletes.has(t.id)) return false;
    if (tripFilter !== "all" && t.passengerType !== tripFilter) return false;
    if (tripQuery.trim()) {
      const q = tripQuery.toLowerCase();
      return (t.origin + " " + t.destination + " " + t.passengerType + " " + (t.routeCode || "") + " " + (t.routeName || "")).toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="page-wrap">
      <header className="page-hero">
        <p className="page-kicker">Trip history</p>
        <h1 className="page-title">Trip Log</h1>
        <p className="page-sub">Review logged trips and compare the official estimated fare with what you actually paid.</p>
      </header>
      {!user && (
        <div className="signin-banner">
          <div>
            <div className="signin-banner-title">Sign in to view your trip log</div>
            <div className="signin-banner-sub">Your logged trips are saved to your FareWise account. Sign in to review them.</div>
          </div>
          <button className="primary-btn small" onClick={onSignIn}>Sign in</button>
        </div>
      )}
      {user && (
        <>
          <div className="kpi-grid trip-kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">Trips logged</div>
              <div className="kpi-value">{trips.length}</div>
              <div className="kpi-sub">Total recorded trips</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Total official fare</div>
              <div className="kpi-value">{formatPeso(totalOfficial)}</div>
              <div className="kpi-sub">Based on LTFRB matrix</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Total paid</div>
              <div className="kpi-value">{formatPeso(totalPaid)}</div>
              <div className="kpi-sub">What you actually paid</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">{totalDiff > 0 ? "Total overcharge" : totalDiff < 0 ? "Total savings" : "Difference"}</div>
              <div className={"kpi-value " + (totalDiff > 0 ? "bad" : totalDiff < 0 ? "good" : "")}>{totalDiff === 0 ? formatPeso(0) : (totalDiff > 0 ? "+" : "-") + formatPeso(Math.abs(totalDiff))}</div>
              <div className="kpi-sub">{totalDiff > 0 ? "Paid above official fare" : totalDiff < 0 ? "Paid below official fare" : "No difference recorded"}</div>
            </div>
          </div>
          {tripsSaveError && <div className="inline-note error" role="alert">{tripsSaveError}</div>}
          {deleteError && <div className="inline-note error" role="alert">{deleteError}</div>}

          <div className="panel">
            <div className="panel-head trip-log-head">
              <div>
                <h2>Trip log</h2>
                <p>Official fare vs what you paid.</p>
              </div>
              <div className="trip-log-head-actions">
                <span className="trip-log-count">{filtered.length} shown</span>
                {trips.length > 0 && <button className="ghost-btn small" onClick={onClearLog}>Clear log</button>}
              </div>
            </div>
            <div className="panel-body">
              <div className="log-controls">
                <label className="search-field">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M20 20l-3.5-3.5"/></svg>
                  <input value={tripQuery} onChange={(e) => setTripQuery(e.target.value)} placeholder="Search route or passenger type..." aria-label="Search trips" />
                </label>
                <select className="filter-select" value={tripFilter} onChange={(e) => setTripFilter(e.target.value as any)} aria-label="Filter by passenger type">
                  <option value="all">All passengers</option>
                  <option value="regular">Regular</option>
                  <option value="student">Student</option>
                  <option value="senior">Senior</option>
                  <option value="pwd">PWD</option>
                </select>
              </div>

              {filtered.length === 0 ? (
                <div className="empty-state">{trips.length === 0 ? "No trips logged yet. Calculate a fare on Fare Check, then log it." : "No trips match your search/filter."}</div>
              ) : (
                <>
                  <div className="trip-cards" aria-label="Trip log entries">
                    {filtered.slice(0, 30).map((t) => {
                      const diff = round2(t.amountPaid - t.fare);
                      const deleting = pendingDeletes.has(t.id);
                      return (
                        <article className="trip-card" key={t.id}>
                          <div className="trip-card-top">
                            <div className="trip-card-route">
                              <div className="trip-card-locations">
                                <span className="trip-card-from">{t.origin}</span>
                                <span className="route-arrow" aria-hidden="true">→</span>
                                <span className="trip-card-to">{t.destination}</span>
                              </div>
                              <div className="trip-card-meta">
                                <span>{new Date(t.at).toLocaleString()}</span>
                                <span className="meta-dot" aria-hidden="true">•</span>
                                <span>{t.distanceKm.toFixed(2)} km</span>
                                {t.routeCode ? <><span className="meta-dot" aria-hidden="true">•</span><span>Route {t.routeCode}</span></> : null}
                              </div>
                            </div>
                            <div className="trip-card-top-actions">
                              <span className={"ptype-badge " + t.passengerType}>{passengerLabel(t.passengerType)}</span>
                              {!deleting ? (
                                <button type="button" className="delete-trip-btn" onClick={() => void deleteTrip(t.id)} aria-label={`Delete trip ${t.origin} to ${t.destination}`}>
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6zM8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                                </button>
                              ) : <span className="muted trip-deleting">Deleting…</span>}
                            </div>
                          </div>
                          <div className="trip-card-metrics">
                            <div className="trip-metric"><span className="trip-metric-label">Official</span><strong className="trip-metric-value">{formatPeso(t.fare)}</strong></div>
                            <div className="trip-metric"><span className="trip-metric-label">Paid</span><strong className="trip-metric-value">{formatPeso(t.amountPaid)}</strong></div>
                            <div className="trip-metric"><span className="trip-metric-label">Difference</span>
                              <span className={"diff-pill " + (diff > 0 ? "over" : diff < 0 ? "under" : "even")}>
                                {diff === 0 ? formatPeso(0) : (diff > 0 ? "+" : "−") + formatPeso(Math.abs(diff))}
                              </span>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  <div className="trip-table-wrap trip-table-desktop">
                    <table className="trip-table">
                      <thead>
                        <tr><th>Route</th><th>Jeepney route</th><th>Date & time</th><th>Distance</th><th>Passenger</th><th>Official</th><th>Paid</th><th>Difference</th><th></th></tr>
                      </thead>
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
                              <td className="trip-table-action">
                                {!pendingDeletes.has(t.id) ? (
                                  <button type="button" className="delete-trip-btn" onClick={() => void deleteTrip(t.id)} aria-label={`Delete trip ${t.origin} to ${t.destination}`}>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6zM8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                                  </button>
                                ) : (
                                  <span className="muted" style={{ fontSize: 11 }}>Deleting…</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
