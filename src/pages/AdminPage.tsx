import { useEffect, useState } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";

type FareRateRow = {
  id: string;
  vehicle_type: string;
  base_fare: number;
  included_km: number;
  per_km: number;
  discount_percent: number;
  is_active: boolean;
  updated_at: string;
};

type AuditRow = {
  id: number;
  action: string;
  entity: string;
  entity_id: string | null;
  details: any;
  created_at: string;
};

export function AdminPage(props: { authUserId: string | null }) {
  const [rates, setRates] = useState<FareRateRow[]>([]);
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    if (!isSupabaseConfigured) {
      setError("Supabase is not configured.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const [ratesRes, logsRes] = await Promise.all([
      supabase.from("fare_rates").select("*").order("vehicle_type", { ascending: true }),
      supabase.from("admin_audit_logs").select("id,action,entity,entity_id,details,created_at").order("created_at", { ascending: false }).limit(20),
    ]);
    if (ratesRes.error) setError(ratesRes.error.message);
    else setRates((ratesRes.data ?? []) as FareRateRow[]);
    if (logsRes.error) console.warn("Failed to load audit logs", logsRes.error);
    else setLogs((logsRes.data ?? []) as AuditRow[]);
    setLoading(false);
  }

  useEffect(() => { void load(); }, []);

  function updateRate(id: string, patch: Partial<FareRateRow>) {
    setRates((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  async function saveRate(rate: FareRateRow) {
    if (!props.authUserId) return;
    setSavingId(rate.id);
    setStatus(null);
    setError(null);
    const payload = {
      base_fare: Number(rate.base_fare),
      included_km: Number(rate.included_km),
      per_km: Number(rate.per_km),
      discount_percent: Number(rate.discount_percent),
      is_active: !!rate.is_active,
      updated_at: new Date().toISOString(),
      updated_by: props.authUserId,
    };
    const { error: upErr } = await supabase.from("fare_rates").update(payload).eq("id", rate.id);
    if (upErr) {
      setError(upErr.message);
      setSavingId(null);
      return;
    }
    await supabase.from("admin_audit_logs").insert({
      actor_user_id: props.authUserId,
      action: "update_fare_rate",
      entity: "fare_rates",
      entity_id: rate.id,
      details: { vehicle_type: rate.vehicle_type, ...payload },
    });
    setStatus(`Saved ${rate.vehicle_type} fare settings.`);
    setSavingId(null);
    await load();
  }

  return (
    <main className="page-shell" id="main-content">
      <div className="page-hero">
        <div>
          <p className="eyebrow">Admin</p>
          <h1>Admin dashboard</h1>
          <p className="hero-sub">Manage fare settings and review admin activity. Access is limited to admin accounts.</p>
        </div>
      </div>

      {error && <div className="inline-note error" role="alert" style={{ marginBottom: 12 }}>{error}</div>}
      {status && <div className="inline-note" role="status" style={{ marginBottom: 12 }}>{status}</div>}

      <section className="planner-block" aria-labelledby="fare-rates-title">
        <div className="block-head">
          <div>
            <div className="block-title" id="fare-rates-title">Fare rates</div>
            <div className="block-sub">Update fare parameters used as the reference configuration. Changes are saved to the database and logged.</div>
          </div>
          <button type="button" className="ghost-btn" onClick={() => void load()} disabled={loading}>{loading ? "Loading..." : "Refresh"}</button>
        </div>

        {loading ? <p className="muted">Loading fare rates...</p> : (
          <div style={{ display: "grid", gap: 12 }}>
            {rates.map((rate) => (
              <div key={rate.id} style={{ border: "1px solid var(--line)", borderRadius: 14, padding: 14, background: "var(--bg)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 10, flexWrap: "wrap" }}>
                  <div>
                    <strong style={{ textTransform: "capitalize" }}>{rate.vehicle_type}</strong>
                    <div className="muted" style={{ fontSize: 12 }}>Last updated: {new Date(rate.updated_at).toLocaleString()}</div>
                  </div>
                  <label style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 13 }}>
                    <input type="checkbox" checked={rate.is_active} onChange={(e) => updateRate(rate.id, { is_active: e.target.checked })} />
                    Active
                  </label>
                </div>
                <div className="ride-details-grid">
                  <label className="field-label">Base fare (PHP)
                    <input className="search-input" type="number" min="0" step="0.1" value={rate.base_fare} onChange={(e) => updateRate(rate.id, { base_fare: Number(e.target.value) })} />
                  </label>
                  <label className="field-label">Included km
                    <input className="search-input" type="number" min="0" step="0.1" value={rate.included_km} onChange={(e) => updateRate(rate.id, { included_km: Number(e.target.value) })} />
                  </label>
                  <label className="field-label">Per km (PHP)
                    <input className="search-input" type="number" min="0" step="0.1" value={rate.per_km} onChange={(e) => updateRate(rate.id, { per_km: Number(e.target.value) })} />
                  </label>
                  <label className="field-label">Discount %
                    <input className="search-input" type="number" min="0" max="100" step="1" value={rate.discount_percent} onChange={(e) => updateRate(rate.id, { discount_percent: Number(e.target.value) })} />
                  </label>
                </div>
                <div style={{ marginTop: 12, display: "flex", justifyContent: "flex-end" }}>
                  <button type="button" className="primary-btn" onClick={() => void saveRate(rate)} disabled={savingId === rate.id}>
                    {savingId === rate.id ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </div>
            ))}
            {rates.length === 0 && <p className="muted">No fare rate records found.</p>}
          </div>
        )}
      </section>

      <section className="planner-block" aria-labelledby="reports-title" style={{ marginTop: 16 }}>
        <div className="block-head">
          <div>
            <div className="block-title" id="reports-title">Reports moderation</div>
            <div className="block-sub">Proposal scope includes moderating commuter reports (e.g., flooding/traffic advisories). Reporting is not enabled in this build yet.</div>
          </div>
        </div>
        <div className="inline-note">No report submissions yet. When the reports feature is added, submitted reports will appear here for admin review/moderation.</div>
      </section>

      <section className="planner-block" aria-labelledby="audit-title" style={{ marginTop: 16 }}>
        <div className="block-head">
          <div>
            <div className="block-title" id="audit-title">Audit log</div>
            <div className="block-sub">Recent admin actions (latest 20).</div>
          </div>
        </div>
        {logs.length === 0 ? <p className="muted">No admin actions logged yet.</p> : (
          <div style={{ display: "grid", gap: 8 }}>
            {logs.map((log) => (
              <div key={log.id} style={{ border: "1px solid var(--line)", borderRadius: 10, padding: "10px 12px", background: "var(--bg)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <strong style={{ fontSize: 13 }}>{log.action}</strong>
                  <span className="muted" style={{ fontSize: 12 }}>{new Date(log.created_at).toLocaleString()}</span>
                </div>
                <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                  {log.entity}{log.entity_id ? ` • ${log.entity_id}` : ""}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
