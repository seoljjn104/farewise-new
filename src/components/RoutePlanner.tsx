import type { Place, SavedPlace } from "../lib/types";

export function RoutePlanner(props: {
  origin: Place | null;
  dest: Place | null;
  originQuery: string;
  destQuery: string;
  originSug: Place[];
  destSug: Place[];
  activePick: "origin" | "dest";
  savedPlaces: SavedPlace[];
  onOriginQuery: (v: string) => void;
  onDestQuery: (v: string) => void;
  onPickOrigin: (p: Place) => void;
  onPickDest: (p: Place) => void;
  onFocusOrigin: () => void;
  onFocusDest: () => void;
  onUseSaved: (p: SavedPlace) => void;
  onSavePreset: (name: "Home" | "School" | "Work") => void;
  onSwap: () => void;
  isSignedIn: boolean;
}) {
  return (
    <div className="planner-block">
      <div className="block-head">
        <div>
          <div className="block-title">Route</div>
          <div className="block-sub">Search Metro Cebu streets or pick on the map.</div>
        </div>
        <div className="pick-toggle" role="group" aria-label="Set map pin">
          <button type="button" className={"pick-toggle-btn " + (props.activePick === "origin" ? "active" : "")} onClick={props.onFocusOrigin} aria-pressed={props.activePick === "origin"}><span className="pick-toggle-label">Ride on (A)</span></button>
          <button type="button" className={"pick-toggle-btn " + (props.activePick === "dest" ? "active" : "")} onClick={props.onFocusDest} aria-pressed={props.activePick === "dest"}><span className="pick-toggle-label">Drop off (B)</span></button>
        </div>
      </div>

      <div className="route-inputs">
        <PlaceInput
          badge="A" color="teal" label="Origin"
          value={props.originQuery} placeholder="e.g. A.S. Fortuna St, Mandaue"
          active={props.activePick === "origin"}
          selected={props.origin?.label ?? null}
          suggestions={props.originSug}
          onChange={props.onOriginQuery}
          onFocus={props.onFocusOrigin}
          onPick={props.onPickOrigin}
        />
        <div className="route-connector" aria-hidden="true"><span /></div>
        <PlaceInput
          badge="B" color="orange" label="Destination"
          value={props.destQuery} placeholder="e.g. Colon St, Cebu City"
          active={props.activePick === "dest"}
          selected={props.dest?.label ?? null}
          suggestions={props.destSug}
          onChange={props.onDestQuery}
          onFocus={props.onFocusDest}
          onPick={props.onPickDest}
        />
      </div>

      {props.isSignedIn && (
        <div className="saved-row">
          <span className="saved-label">Quick places</span>
          <div className="saved-chips">
            {(["Home", "School", "Work"] as const).map((name) => {
              const saved = props.savedPlaces.find(p => p.name.toLowerCase() === name.toLowerCase());
              return (
                <button key={name} type="button" className={"saved-chip " + (saved ? "has" : "")} onClick={() => saved ? props.onUseSaved(saved) : props.onSavePreset(name)} title={saved ? `Use ${name}: ${saved.label}` : `Save current ${props.activePick === "origin" ? "origin" : "destination"} as ${name}`}>
                  <span className="saved-chip-name">{name}</span>
                  <span className="saved-chip-sub">{saved ? "set" : "save"}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function PlaceInput(props: {
  badge: string; color: "teal" | "orange"; label: string; value: string; placeholder: string;
  active: boolean; selected: string | null; suggestions: Place[];
  onChange: (v: string) => void; onFocus: () => void; onPick: (p: Place) => void;
}) {
  return (
    <div className={"place-input " + (props.active ? "active" : "")}>
      <div className={"place-badge " + props.color} aria-hidden="true">{props.badge}</div>
      <div className="place-input-main">
        <div className="place-input-top">
          <label className="place-label">{props.label}</label>
          {props.selected && <span className="place-selected" title={props.selected}>Selected</span>}
        </div>
        <div className="search-wrap">
          <input value={props.value} onChange={(e) => props.onChange(e.target.value)} onFocus={props.onFocus} placeholder={props.placeholder} aria-label={props.label} autoComplete="off" />
          {props.suggestions.length > 0 && (
            <div className="suggestions" role="listbox" aria-label={`${props.label} suggestions`}>
              {props.suggestions.map((s, i) => (
                <button key={i} type="button" role="option" className="suggestion" onMouseDown={(e) => { e.preventDefault(); props.onPick(s); }}>
                  <strong>{s.label}</strong>
                  {s.detail && <small>{s.detail}</small>}
                </button>
              ))}
            </div>
          )}
        </div>
        {props.selected && <div className="place-selected-text" title={props.selected}>{props.selected}</div>}
      </div>
    </div>
  );
}
