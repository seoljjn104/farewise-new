import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { TransitRoute } from "../lib/routes";

type Props = {
  routes: TransitRoute[];
  selected: TransitRoute | null;
  rideOnStop: string;
  dropOffStop: string;
  onSelect: (r: TransitRoute | null) => void;
  onRideOnChange: (stop: string) => void;
  onDropOffChange: (stop: string) => void;
};

const ROW_H = 96; // approx row height for virtualization
const OVERSCAN = 4;

/**
 * Route picker with search/filter and virtualized list rendering.
 * Virtualization keeps scrolling smooth as the route dataset grows.
 */
export function RouteSelector({ routes, selected, rideOnStop, dropOffStop, onSelect, onRideOnChange, onDropOffChange }: Props) {
  const [q, setQ] = useState("");
  const [area, setArea] = useState("all");
  const listRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const scrollTopRef = useRef(0);
  const rafRef = useRef(0);
  const [viewportH, setViewportH] = useState(320);

  const filtered = useMemo(() => {
    return routes.filter((r) => {
      if (area !== "all" && r.area !== area) return false;
      if (q.trim()) {
        const hay = (r.code + " " + r.keyStops.join(" ") + " " + r.area).toLowerCase();
        if (!hay.includes(q.toLowerCase())) return false;
      }
      return true;
    });
  }, [routes, q, area]);

  useEffect(() => { setScrollTop(0); listRef.current?.scrollTo({ top: 0 }); }, [q, area]);

  // Throttle scroll position updates via requestAnimationFrame so scrolling a long
  // route list doesn't re-render the virtualized window on every pixel.
  const scheduleScrollUpdate = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const el = listRef.current;
      if (!el) return;
      const next = el.scrollTop;
      if (next !== scrollTopRef.current) {
        scrollTopRef.current = next;
        setScrollTop(next);
      }
    });
  }, []);

  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setViewportH(el.clientHeight || 320));
    ro.observe(el);
    setViewportH(el.clientHeight || 320);
    return () => ro.disconnect();
  }, []);

  const totalH = filtered.length * ROW_H;
  const start = Math.max(0, Math.floor(scrollTop / ROW_H) - OVERSCAN);
  const end = Math.min(filtered.length, Math.ceil((scrollTop + viewportH) / ROW_H) + OVERSCAN);
  const visible = filtered.slice(start, end);

  return (
    <div className="planner-block route-selector">
      <div className="block-head">
        <div>
          <div className="block-title">Jeepney route & stops</div>
          <div className="block-sub">Recommended. Pick a route, then choose where you'll get on and get off for a more realistic estimate.</div>
        </div>
        {selected && <button className="ghost-btn" onClick={() => onSelect(null)}>Clear</button>}
      </div>

      <div className="route-filters">
        <label className="mini-field route-search-field">
          <span>Search route</span>
          <input className="route-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search code, stop, or area..." aria-label="Search routes" />
        </label>
        <label className="mini-field">
          <span>Area</span>
          <select className="route-select" value={area} onChange={(e) => setArea(e.target.value)} aria-label="Filter by area">
            <option value="all">All areas</option>
            <option value="Cebu City">Cebu City</option>
            <option value="Mandaue City">Mandaue City</option>
            <option value="Mactan Island">Mactan Island (Lapu-Lapu)</option>
            <option value="North Cebu">North Cebu</option>
          </select>
        </label>
      </div>

      <div
        className="route-list route-list-virtual"
        ref={listRef}
        onScroll={() => scheduleScrollUpdate()}
        role="listbox"
        aria-label="Routes"
      >
        {filtered.length === 0 ? (
          <div className="route-empty">No routes match your filters.</div>
        ) : (
          <div style={{ height: totalH, position: "relative" }}>
            {visible.map((r, i) => {
              const index = start + i;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="option"
                  aria-selected={selected?.id === r.id}
                  className={"route-item route-item-virtual " + (selected?.id === r.id ? "active" : "")}
                  style={{ position: "absolute", top: index * ROW_H, left: 0, right: 0, minHeight: ROW_H - 8 }}
                  onClick={() => onSelect(selected?.id === r.id ? null : r)}
                >
                  <div className="route-item-top">
                    <div className="route-item-left">
                      <span className="route-code">{r.code}</span>
                    </div>
                    <span className="route-area">{r.area}</span>
                  </div>
                  <div className="route-stops"><span className="route-stops-label">Stops</span>{r.keyStops.join(" → ")}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>
      <div className="route-page-info" aria-live="polite">{filtered.length} route{filtered.length === 1 ? "" : "s"}</div>

      {selected && (
        <div className="selected-route">
          <div className="selected-route-head">
            <div>
              <div className="selected-route-label">Selected route</div>
              <div className="selected-route-name">{selected.code} <span className="muted">· {selected.area}</span></div>
            </div>
          </div>

          <div className="stop-select-grid">
            <label className="mini-field">
              <span>Ride on at</span>
              <select value={rideOnStop} onChange={(e) => onRideOnChange(e.target.value)}>
                <option value="">Select stop...</option>
                {selected.keyStops.map((stop) => <option key={"on-" + stop} value={stop}>{stop}</option>)}
              </select>
            </label>
            <label className="mini-field">
              <span>Drop off at</span>
              <select value={dropOffStop} onChange={(e) => onDropOffChange(e.target.value)}>
                <option value="">Select stop...</option>
                {selected.keyStops.map((stop) => <option key={"off-" + stop} value={stop}>{stop}</option>)}
              </select>
            </label>
          </div>

          <div className="selected-route-stops"><strong>Stops:</strong> {selected.keyStops.join(" → ")}</div>
          <div className="selected-route-note">{selected.notes}</div>
          <a className="selected-route-source" href={selected.sourceUrl} target="_blank" rel="noreferrer">Source: Cebu Bus Spotters route guide</a>
        </div>
      )}
    </div>
  );
}
