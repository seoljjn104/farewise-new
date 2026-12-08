import { useEffect } from "react";
import { MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import type { LatLng, Place } from "../lib/types";

const CEBU_CENTER: LatLng = { lat: 10.3157, lng: 123.8854 };

function makeIcon(color: string, label: string) {
  return L.divIcon({
    className: "",
    html: `<div style="display:flex;align-items:center;gap:6px;transform:translate(-12px,-12px)">
      <div style="width:28px;height:28px;border-radius:999px;background:${color};border:3px solid white;box-shadow:0 4px 10px rgba(0,0,0,.28);display:grid;place-items:center;color:white;font:700 11px/1 'Outfit',sans-serif">${label}</div>
    </div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}
const originIcon = makeIcon("#0f766e", "A");
const destIcon = makeIcon("#b86b2c", "B");

function preserveAppScroll(fn: () => void) {
  const scroller = document.querySelector(".app-main") as HTMLElement | null;
  const top = scroller?.scrollTop ?? 0;
  const winY = window.scrollY;
  fn();
  const restore = () => {
    if (scroller) scroller.scrollTop = top;
    window.scrollTo(0, winY);
  };
  requestAnimationFrame(restore);
  setTimeout(restore, 0);
  setTimeout(restore, 60);
}

function PreserveMapScroll() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const scroller = () => document.querySelector(".app-main") as HTMLElement | null;
    let saved: number | null = null;
    let savedWin = window.scrollY;
    const save = () => { const s = scroller(); if (s) saved = s.scrollTop; savedWin = window.scrollY; };
    const restore = () => {
      const s = scroller();
      const top = saved;
      const winY = savedWin;
      requestAnimationFrame(() => { if (s && top != null) s.scrollTop = top; window.scrollTo(0, winY); });
      setTimeout(() => { if (s && top != null) s.scrollTop = top; window.scrollTo(0, winY); }, 0);
      setTimeout(() => { if (s && top != null) s.scrollTop = top; window.scrollTo(0, winY); }, 60);
    };
    container.addEventListener("mousedown", save, true);
    container.addEventListener("touchstart", save, true);
    container.addEventListener("focusin", restore, true);
    map.on("movestart", save);
    map.on("moveend", restore);
    map.on("zoomstart", save);
    map.on("zoomend", restore);
    return () => {
      container.removeEventListener("mousedown", save, true);
      container.removeEventListener("touchstart", save, true);
      container.removeEventListener("focusin", restore, true);
      map.off("movestart", save);
      map.off("moveend", restore);
      map.off("zoomstart", save);
      map.off("zoomend", restore);
    };
  }, [map]);
  return null;
}

function InvalidateSizeOnResize() {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    const invalidate = () => map.invalidateSize();
    const ro = new ResizeObserver(() => invalidate());
    ro.observe(el);
    window.addEventListener("resize", invalidate);
    setTimeout(invalidate, 0);
    return () => { ro.disconnect(); window.removeEventListener("resize", invalidate); };
  }, [map]);
  return null;
}

function AccessibleMapControls() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const zoomIn = container.parentElement?.querySelector(".leaflet-control-zoom-in") as HTMLElement | null;
    const zoomOut = container.parentElement?.querySelector(".leaflet-control-zoom-out") as HTMLElement | null;
    if (zoomIn) { zoomIn.setAttribute("aria-label", "Zoom in"); zoomIn.setAttribute("role", "button"); }
    if (zoomOut) { zoomOut.setAttribute("aria-label", "Zoom out"); zoomOut.setAttribute("role", "button"); }
    container.setAttribute("role", "application");
    container.setAttribute("aria-label", "Interactive map. Use search fields to set origin and destination, or click the map.");
  }, [map]);
  return null;
}

function ClickSetter({ onPick }: { onPick: (p: LatLng) => void }) {
  useMapEvents({ click(e) { preserveAppScroll(() => onPick({ lat: e.latlng.lat, lng: e.latlng.lng })); } });
  return null;
}

function FitBounds({ points }: { points: LatLng[] }) {
  const map = useMap();
  const key = points.map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join("|");
  useEffect(() => {
    if (points.length === 0) return;
    const scroller = document.querySelector(".app-main") as HTMLElement | null;
    const top = scroller?.scrollTop ?? 0;
    if (points.length === 1) { map.setView([points[0].lat, points[0].lng], 15, { animate: false }); }
    else {
      const b = L.latLngBounds(points.map(p => [p.lat, p.lng] as [number, number]));
      map.fitBounds(b.pad(0.2), { animate: false });
    }
    if (scroller) {
      scroller.scrollTop = top;
      requestAnimationFrame(() => { scroller.scrollTop = top; });
      setTimeout(() => { scroller.scrollTop = top; }, 0);
    }
  }, [map, key]);
  return null;
}

type Props = {
  origin: Place | null;
  dest: Place | null;
  routeLine: LatLng[];
  activePick: "origin" | "dest";
  onPick: (p: LatLng) => void;
  onDragOrigin: (p: LatLng) => void;
  onDragDest: (p: LatLng) => void;
  onUseMyLocation: () => void;
  onSwap: () => void;
  onClear: () => void;
  locating: boolean;
  loadingRoute?: boolean;
};

export function CommuteMap(props: Props) {
  const points = [props.origin, props.dest].filter(Boolean) as LatLng[];
  return (
    <div className="map-panel" role="region" aria-label="Route map">
      <div className="map-panel-top">
        <div className="map-panel-title-wrap">
          <div className="map-panel-title">Route map</div>
          <div className="map-panel-sub" id="map-help-text">{props.origin && props.dest ? "Route ready · drag pins to adjust" : props.activePick === "origin" ? "Set point A on the map or search" : "Set point B on the map or search"} <span className="map-status-inline">· A {props.origin ? "set" : "not set"} / B {props.dest ? "set" : "not set"}</span></div>
        </div>
        <div className="map-active-pill"><span className={"mini-dot " + (props.activePick === "origin" ? "a" : "b")} />{props.activePick === "origin" ? "Setting Origin (A)" : "Setting Destination (B)"}</div>
      </div>

      <div className="map-canvas" aria-describedby="map-help-text">
        <MapContainer center={[CEBU_CENTER.lat, CEBU_CENTER.lng]} zoom={13} scrollWheelZoom={false} style={{ height: "100%", width: "100%" }} keyboard={true} aria-label="Interactive map for selecting origin and destination">
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickSetter onPick={props.onPick} />
          <PreserveMapScroll />
          <InvalidateSizeOnResize />
          <AccessibleMapControls />
          {props.origin && <Marker position={[props.origin.lat, props.origin.lng]} icon={originIcon} draggable={true} title="Origin (A)" alt="Origin point A" eventHandlers={{ dragend: (e) => { const ll = e.target.getLatLng(); preserveAppScroll(() => props.onDragOrigin({ lat: ll.lat, lng: ll.lng })); } }} />}
          {props.dest && <Marker position={[props.dest.lat, props.dest.lng]} icon={destIcon} draggable={true} title="Destination (B)" alt="Destination point B" eventHandlers={{ dragend: (e) => { const ll = e.target.getLatLng(); preserveAppScroll(() => props.onDragDest({ lat: ll.lat, lng: ll.lng })); } }} />}
          {props.routeLine.length > 0 && <Polyline positions={props.routeLine.map(p => [p.lat, p.lng])} pathOptions={{ color: "#0f766e", weight: 5, opacity: 0.85 }} />}
          {points.length > 0 && <FitBounds points={points} />}
        </MapContainer>

        <div className="map-mode-pill" aria-live="polite">
          <span className={"mini-dot " + (props.activePick === "origin" ? "a" : "b")} />
          {props.origin && props.dest ? "Route ready" : (props.activePick === "origin" ? "Setting Origin (A)" : "Setting Destination (B)")}
        </div>

        {props.loadingRoute && (
          <div className="map-loading" aria-live="polite">
            <span className="map-loading-dot" />
            Updating route…
          </div>
        )}

        <div className="map-float-controls">
          <button className="map-ctrl" onClick={props.onUseMyLocation} disabled={props.locating} aria-label="Use my location">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>
            {props.locating ? "Locating..." : "My location"}
          </button>
          <button className="map-ctrl" onClick={props.onSwap} aria-label="Swap origin and destination">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M7 16l-4-4 4-4"/><path d="M3 12h14"/><path d="m17 8 4 4-4 4"/></svg>
            Swap A/B
          </button>
          <button className="map-ctrl subtle" onClick={props.onClear} aria-label="Clear route">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
