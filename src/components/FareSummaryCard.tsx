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
};

/**
 * Secondary fare details (progressive disclosure).
 * The sticky FareBanner shows the headline total; this panel holds breakdown + logging.
 */
export function FareSummaryCard(props: Props) {
  const b = props.breakdown;
  const paid = Number(props.amountPaid);
  const overpay = b && props.amountPaid !== "" && paid > b.total;

  return (
    <div className="fare-details">
      <div className="fare-details-head">
        <div>
          <div className="block-title">Fare breakdown</div>
          <div className="block-sub">Official matrix math for your current route.</div>
        </div>
        {props.isUpdating && <span className="updating-pill" aria-live="polite">Updating…</span>}
      </div>

      {/* Skeleton / empty state */}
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
                    <span className="fare-leg-name">Leg {i + 1} · {vehicleLabel(l.vehicleType)}</span>
                    <span className="fare-leg-value">{formatPeso(l.netFare)}</span>
                  </div>
                  <div className="fare-leg-sub">
                    {l.distanceKm.toFixed(2)} km · {formatPeso(t.baseFare)} first {t.baseKm} km + {l.succeedingKm} km × {formatPeso(t.perKmRate)}
                    {l.discount > 0 ? ` − ${formatPeso(l.discount)} discount` : ""}
                    {overMin > 0 ? "" : " · within minimum"}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="fare-totals">
            <div className="fare-total-row"><span>Gross</span><span>{formatPeso(b.totalGross)}</span></div>
            <div className="fare-total-row"><span>Discount</span><span>-{formatPeso(b.totalDiscount)}</span></div>
            <div className="fare-total-row total"><span>Total</span><span>{formatPeso(b.total)}</span></div>
          </div>
        </>
      )}

      {/* Payment / log (kept intact) */}
      <div className="fare-log">
        <label className="mini-field">
          <span>Amount you'll pay (PHP)</span>
          <input
            type="number"
            min="0"
            step="0.25"
            inputMode="decimal"
            value={props.amountPaid}
            onChange={(e) => props.onAmountPaid(e.target.value)}
            placeholder={b ? String(b.total) : "0.00"}
          />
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
        Estimate based on road distance and LTFRB matrix. Official fare board is the final reference.
      </div>
    </div>
  );
}
