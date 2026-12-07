import type { Leg, VehicleType } from "../lib/types";

export function LegList(props: {
  legs: Leg[];
  onChange: (id: string, patch: Partial<Leg>) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
  routeLocked?: boolean;
  onUnlockRouteVehicle?: () => void;
}) {
  return (
    <div className="planner-block">
      <div className="block-head">
        <div>
          <div className="block-title">Transfer legs</div>
          <div className="block-sub">Leg 1 auto-syncs from the map route. Add a leg only for transfers.</div>
          {props.routeLocked && <div className="route-lock-note">Vehicle type prefilled from selected route. <button className="link-btn-plain" onClick={props.onUnlockRouteVehicle}>Override</button></div>}
        </div>
        <button className="ghost-btn small" onClick={props.onAdd}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 5v14M5 12h14"/></svg>
          Add transfer
        </button>
      </div>

      <div className="legs-list">
        {props.legs.map((leg, i) => (
          <div key={leg.id} className="leg-row">
            <div className="leg-index">{i + 1}</div>
            <div className="leg-fields">
              <label className="mini-field">
                <span>Vehicle</span>
                <select value={leg.vehicleType} disabled={props.routeLocked && i === 0} onChange={(e) => props.onChange(leg.id, { vehicleType: e.target.value as VehicleType })}>
                  <option value="traditional_jeepney">Traditional jeepney</option>
                  <option value="modern_jeepney">Modern jeepney (e-jeep)</option>
                </select>
              </label>
              <label className="mini-field km">
                <span>{i === 0 ? "Distance (km)" : "Distance (km)"}</span>
                <input type="number" min="0" step="0.1" value={leg.distanceKm || ""} onChange={(e) => props.onChange(leg.id, { distanceKm: Number(e.target.value) })} placeholder="0.0" />
              </label>
            </div>
            {props.legs.length > 1 && (
              <button className="icon-btn subtle" aria-label="Remove leg" onClick={() => props.onRemove(leg.id)}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 6 6 18M6 6l12 12"/></svg>
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
