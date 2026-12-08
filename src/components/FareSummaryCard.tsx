import { formatPeso, round2 } from "../lib/fare";
import type { FareBreakdown, Tariff, VehicleType } from "../lib/types";
import type { TransitRoute } from "../lib/routes";

function vehicleLabel(v: VehicleType) {
  return v === "traditional_jeepney" ? "Traditional jeepney" : "Modern jeepney (e-jeep)";
}

type Props = {
  breakdown: FareBreakdown | null;
  tariffs: Record<VehicleType, Tariff>;
  totalDistance: number;
  passengerType: string;
  amountPaid: string;
  onAmountPaid: (v: string) => void;
  onLogTrip: () => void;
  canLog: boolean;
  selectedRoute?: TransitRoute | null;
  isUpdating?: boolean;
  distanceMode?: "route" | "road" | "manual";
  budget?: { period: "daily" | "weekly" | "monthly"; amount: number };
  spent?: number;
  budgetThreshold?: number;
};

export function FareSummaryCard(props: Props) {
  const b = props.breakdown;
  const paid = Number(props.amountPaid);
  const overpay = b && props.amountPaid !== "" && paid > b.total;
  const tariff = b ? props.tariffs[b.legs[0].vehicleType] : null;
  const modeLabel = props.distanceMode === "route" ? "Route estimate" : props.distanceMode === "manual" ? "Manual distance" : "Road-distance estimate";
  const projectedSpend = (props.spent ?? 0) + (b ? (props.amountPaid !== "" && paid > 0 ? paid : b.total) : 0);
  const budget = props.budget;
  const willExceed = !!budget && budget.amount > 0 && b != null && projectedSpend > budget.amount;
  const willHitThreshold = !!budget && budget.amount > 0 && b != null && !willExceed && (projectedSpend / budget.amount) * 100 >= (props.budgetThreshold ?? 80);

  return (
    <div className="fare-details">
      <div className="fare-details-head">
        <div>
          <div className="block-title">Fare breakdown</div>
          <div className="block-sub">How your fare was calculated (LTFRB matrix).</div>
        </div>
        {props.isUpdating && <span className="updating-pill" aria-live="polite">Updating…</span>}
      </div>

      {!b ? (
        <div className="fare-skeleton" aria-hidden={!props.isUpdating}>
          <div className="skel-line skel-lg" />
          <div className="skel-line" />
          <div className="skel-line skel-short" />
          <p className="fare-empty-note" style={{ marginTop: 10 }}>
            Set origin and destination to calculate the fare automatically.
          </p>
        </div>
      ) : (
        <>
          <div className="fare-legs">
            {b.legs.map((l, i) => {
              const t = props.tariffs[l.vehicleType];
              const overMin = Math.max(0, l.distanceKm - t.baseKm);
              return (
                <div key={i} className="fare-leg">
                  <div className="fare-leg-main">
                    <span className="fare-leg-name">{b.legs.length > 1 ? `Leg ${i + 1} · ` : ""}{vehicleLabel(l.vehicleType)}</span>
                    <span className="fare-leg-value">{formatPeso(l.netFare)}</span>
                  </div>
                  <div className="fare-leg-sub">
                    {l.distanceKm.toFixed(2)} km ({modeLabel}) · {formatPeso(t.baseFare)} first {t.baseKm} km
                    {overMin > 0 ? ` + ${l.succeedingKm} km × ${formatPeso(t.perKmRate)} (rounded up)` : " · within minimum distance"}
                    {l.discount > 0 ? ` − ${formatPeso(l.discount)} discount (${Math.round(b.discountRate * 100)}%)` : ""}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="fare-totals">
            <div className="fare-total-row"><span>Distance used</span><span>{props.totalDistance.toFixed(2)} km</span></div>
            <div className="fare-total-row"><span>Gross fare</span><span>{formatPeso(b.totalGross)}</span></div>
            <div className="fare-total-row"><span>Discount ({Math.round(b.discountRate * 100)}%)</span><span>-{formatPeso(b.totalDiscount)}</span></div>
            <div className="fare-total-row total"><span>Total estimated fare</span><span>{formatPeso(b.total)}</span></div>
          </div>

          {(willExceed || willHitThreshold) && (
            <div className={"inline-note " + (willExceed ? "error" : "")} style={{ marginTop: 10 }} role="status">
              {willExceed
                ? `This trip would put you over your ${budget?.period} budget (${formatPeso(projectedSpend)} / ${formatPeso(budget?.amount ?? 0)}).`
                : `This trip would pass your ${props.budgetThreshold ?? 80}% budget alert (${formatPeso(projectedSpend)} / ${formatPeso(budget?.amount ?? 0)}).`}
            </div>
          )}

          <div className="inline-note" style={{ marginTop: 10 }} role="note">
            <strong>Estimate only.</strong> Actual fare may vary by route, stop, or updated fare board. Verify with the official LTFRB fare matrix/board.
          </div>
        </>
      )}

      <div className="fare-log">
        <label className="mini-field">
          <span id="amount-paid-label">Amount you'll pay (PHP)</span>
          <input
            type="number"
            min="0"
            max="10000"
            step="0.25"
            inputMode="decimal"
            aria-labelledby="amount-paid-label"
            aria-describedby="amount-paid-hint"
            value={props.amountPaid}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === "") { props.onAmountPaid(""); return; }
              const n = Number(raw);
              if (!Number.isFinite(n)) return;
              props.onAmountPaid(String(Math.max(0, Math.min(10000, n))));
            }}
            placeholder={b ? String(b.total) : "0.00"}
          />
          <span id="amount-paid-hint" className="field-hint">Enter the amount you will pay, from 0 to 10,000 PHP.</span>
        </label>
        <button className="primary-btn full" onClick={props.onLogTrip} disabled={!props.canLog}>
          Log this trip
        </button>
        {overpay && b && <div className="overpay-note">You paid {formatPeso(round2(paid - b.total))} over the computed fare.</div>}
      </div>

      {props.selectedRoute && (
        <div className="fare-route">
          <div className="fare-route-title">Route: {props.selectedRoute.code}</div>
          <div className="fare-route-sub">{props.selectedRoute.area} · {props.selectedRoute.keyStops.join(" → ")}</div>
          <a className="fare-route-link" href={props.selectedRoute.sourceUrl} target="_blank" rel="noreferrer">Source</a>
        </div>
      )}

      <div className="fare-source">
        {tariff ? (
          <>
            Source: <a href={tariff.sourceUrl} target="_blank" rel="noreferrer">LTFRB fare matrix reference</a> · {tariff.label} · effective {tariff.effectiveDate}. Final fare is determined by the official fare board.
          </>
        ) : (
          <>Estimate based on road distance and LTFRB matrix. Official fare board is the final reference.</>
        )}
      </div>
    </div>
  );
}
