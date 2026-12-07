import { formatPeso } from "../lib/fare";

type Props = {
  total: number | null;
  distanceKm: number;
  passengerLabel: string;
  hasDiscount: boolean;
  isUpdating: boolean;
  onPassengerClick?: () => void;
};

/** Sticky, high-contrast fare summary. Always visible so the user never loses context. */
export function FareBanner({ total, distanceKm, passengerLabel, hasDiscount, isUpdating, onPassengerClick }: Props) {
  return (
    <div className="fare-banner" role="status" aria-live="polite" aria-label="Fare estimate">
      <div className="fare-banner-left">
        <span className="fare-banner-kicker">Estimated fare</span>
        <div className="fare-banner-amount-row">
          <span className={"fare-banner-amount " + (isUpdating ? "is-updating" : "")}>
            {total !== null ? formatPeso(total) : "PHP 0.00"}
          </span>
          {isUpdating && <span className="fare-banner-skeleton" aria-hidden="true" />}
        </div>
      </div>

      <div className="fare-banner-sep" aria-hidden="true" />

      <div className="fare-banner-right">
        <div className="fare-banner-metric">
          <span className="fare-banner-metric-label">Distance</span>
          <strong className="fare-banner-metric-value">{distanceKm > 0 ? `${distanceKm.toFixed(2)} km` : "—"}</strong>
        </div>
        <div className="fare-banner-divider" aria-hidden="true" />
        <div className="fare-banner-metric">
          <span className="fare-banner-metric-label">Passenger</span>
          <button
            type="button"
            className={"fare-banner-discount fare-banner-discount-btn " + (hasDiscount ? "active" : "")}
            onClick={onPassengerClick}
            aria-label={`Passenger: ${passengerLabel}. Open passenger and discount options.`}
            title="Open passenger & discount options"
          >
            {passengerLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
