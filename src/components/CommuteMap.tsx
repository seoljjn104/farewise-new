import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import type { LatLng, Place } from "../lib/types";

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;
const CEBU_CENTER: [number, number] = [123.8854, 10.3157];
const MAP_STYLE = "mapbox://styles/mapbox/streets-v12";

function makeMarkerEl(color: string, label: string, ariaLabel?: string, text?: string) {
  const wrap = document.createElement("div");
  wrap.style.display = "flex";
  wrap.style.alignItems = "center";
  const isAlert = label === "!";
  const isRouteEnd = label === "A" || label === "B";
  if (isAlert) {
    wrap.style.transform = "translate(-14px,-28px)";
    wrap.innerHTML = `<div style="position:relative;width:28px;height:28px;border-radius:14px 14px 14px 4px;transform:rotate(-45deg);background:${color};border:3px solid white;box-shadow:0 4px 10px rgba(0,0,0,.28);display:grid;place-items:center;"><span style="transform:rotate(45deg);color:white;font:800 12px/1 Outfit,sans-serif">!</span></div>`;
  } else {
    wrap.style.transform = "translate(-14px,-14px)";
    const shape = isRouteEnd ? "border-radius:999px;" : "border-radius:8px;";
    wrap.innerHTML = `<div style="width:28px;height:28px;${shape}background:${color};border:3px solid white;box-shadow:0 4px 10px rgba(0,0,0,.28);display:grid;place-items:center;color:white;font:700 11px/1 Outfit,sans-serif">${text ?? label}</div>`;
  }
  wrap.setAttribute("aria-label", ariaLabel || (label === "A" ? "Origin marker" : label === "B" ? "Destination marker" : "Alert marker"));
  return wrap;
}

type Pin = { lat: number; lng: number; color: string; label?: string; title?: string };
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
  onMapClick?: (p: LatLng) => void;
  pins?: Pin[];
  extraLine?: LatLng[];
  extraLineColor?: string;
  extraLineDashed?: boolean;
  fitKey?: string | number;
  fitMode?: "auto" | "fitKeyOnly";
  originLabel?: string;
  destLabel?: string;
  mapTitle?: string;
  mapHelpText?: string;
  activePickLabel?: string;
  showABControls?: boolean;
  showMyLocation?: boolean;
  clearLabel?: string;
  mapAriaLabel?: string;
  topRightContent?: React.ReactNode;
  leftControls?: React.ReactNode;
  bottomControls?: React.ReactNode;
  editPoints?: LatLng[];
  selectedPointIndex?: number | null;
  onSelectPoint?: (index: number) => void;
  onMovePoint?: (index: number, p: LatLng) => void;
  onDeletePoint?: (index: number) => void;
  onInsertPoint?: (index: number, p: LatLng) => void;
  onUndo?: () => void;
};

export function CommuteMap(props: Props) {
  const showAB = props.showABControls !== false;
  const originLabel = props.originLabel ?? "Origin (A)";
  const destLabel = props.destLabel ?? "Destination (B)";
  const mapTitle = props.mapTitle ?? "Route map";
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const originMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const destMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const pinMarkersRef = useRef<mapboxgl.Marker[]>([]);
  const editMarkersRef = useRef<mapboxgl.Marker[]>([]);
  const propsRef = useRef(props);
  propsRef.current = props;

  useEffect(() => {
    if (!containerRef.current || mapRef.current || !MAPBOX_TOKEN) return;
    mapboxgl.accessToken = MAPBOX_TOKEN;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: MAP_STYLE,
      center: CEBU_CENTER,
      zoom: 13,
      attributionControl: true,
    });
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");

    map.on("load", () => {
      map.addSource("route-line", {
        type: "geojson",
        data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [] } },
      });
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route-line",
        paint: { "line-color": "#0f766e", "line-width": 5, "line-opacity": 0.85 },
      });
    });

    map.on("click", (e) => {
      const p = { lat: e.lngLat.lat, lng: e.lngLat.lng };
      if (propsRef.current.onMapClick) propsRef.current.onMapClick(p);
      else propsRef.current.onPick(p);
    });

    map.on("contextmenu", (e) => {
      e.preventDefault();
      propsRef.current.onUndo?.();
    });

    // keyboard/accessibility labels for controls
    setTimeout(() => {
      const root = containerRef.current;
      if (!root) return;
      const zoomIn = root.querySelector(".mapboxgl-ctrl-zoom-in") as HTMLElement | null;
      const zoomOut = root.querySelector(".mapboxgl-ctrl-zoom-out") as HTMLElement | null;
      if (zoomIn) { zoomIn.setAttribute("aria-label", "Zoom in"); zoomIn.setAttribute("title", "Zoom in"); }
      if (zoomOut) { zoomOut.setAttribute("aria-label", "Zoom out"); zoomOut.setAttribute("title", "Zoom out"); }
      const canvas = root.querySelector("canvas") as HTMLElement | null;
      if (canvas) { canvas.setAttribute("aria-label", propsRef.current.mapAriaLabel || "Interactive map. Click to set origin or destination."); canvas.setAttribute("role", "img"); }
    }, 0);

    mapRef.current = map;
    return () => {
      originMarkerRef.current?.remove();
      destMarkerRef.current?.remove();
      pinMarkersRef.current.forEach(m => m.remove());
      pinMarkersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // sync markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (props.origin) {
      const lngLat: [number, number] = [props.origin.lng, props.origin.lat];
      if (!originMarkerRef.current) {
        const marker = new mapboxgl.Marker({ element: makeMarkerEl("#0f766e", "A", `${originLabel} marker`, originLabel === "Report pin" ? "P" : "A"), draggable: true, anchor: "center" })
          .setLngLat(lngLat)
          .addTo(map);
        marker.on("dragend", () => {
          const p = marker.getLngLat();
          propsRef.current.onDragOrigin({ lat: p.lat, lng: p.lng });
        });
        originMarkerRef.current = marker;
      } else {
        originMarkerRef.current.setLngLat(lngLat);
      }
    } else {
      originMarkerRef.current?.remove();
      originMarkerRef.current = null;
    }

    if (props.dest) {
      const lngLat: [number, number] = [props.dest.lng, props.dest.lat];
      if (!destMarkerRef.current) {
        const marker = new mapboxgl.Marker({ element: makeMarkerEl("#b86b2c", "B", `${destLabel} marker`, destLabel === "Line end" ? "E" : "B"), draggable: true, anchor: "center" })
          .setLngLat(lngLat)
          .addTo(map);
        marker.on("dragend", () => {
          const p = marker.getLngLat();
          propsRef.current.onDragDest({ lat: p.lat, lng: p.lng });
        });
        destMarkerRef.current = marker;
      } else {
        destMarkerRef.current.setLngLat(lngLat);
      }
    } else {
      destMarkerRef.current?.remove();
      destMarkerRef.current = null;
    }
  }, [props.origin?.lat, props.origin?.lng, props.dest?.lat, props.dest?.lng]);

  // sync route line
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const coords = props.routeLine.map((p) => [p.lng, p.lat]);
    const setData = () => {
      const src = map.getSource("route-line") as mapboxgl.GeoJSONSource | undefined;
      if (src) src.setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } });
    };
    if (map.isStyleLoaded()) setData();
    else map.once("load", setData);
  }, [props.routeLine]);

  // extra line (suggested/overlay)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const coords = (props.extraLine ?? []).map((p) => [p.lng, p.lat]);
    const dashed = props.extraLineDashed !== false && props.extraLineColor === "#2563eb" ? true : !!props.extraLineDashed;
    const ensure = () => {
      if (!map.getSource("extra-line")) {
        map.addSource("extra-line", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [] } } });
        map.addLayer({ id: "extra-line", type: "line", source: "extra-line", paint: { "line-color": props.extraLineColor || "#c2410c", "line-width": 5, "line-opacity": 0.85 } });
      }
      const src = map.getSource("extra-line") as mapboxgl.GeoJSONSource | undefined;
      if (src) src.setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } });
      try {
        map.setPaintProperty("extra-line", "line-color", props.extraLineColor || "#c2410c");
        map.setPaintProperty("extra-line", "line-width", dashed ? 4 : 5);
        map.setPaintProperty("extra-line", "line-dasharray" as any, dashed ? [2, 1.5] : undefined as any);
      } catch {}
    };
    if (map.isStyleLoaded()) ensure(); else map.once("load", ensure);
  }, [props.extraLine, props.extraLineColor, props.extraLineDashed]);

  // extra report/context pins
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    pinMarkersRef.current.forEach(m => m.remove());
    pinMarkersRef.current = [];
    for (const p of (props.pins ?? [])) {
      const el = makeMarkerEl(p.color, p.label || "!");
      if (p.title) el.title = p.title;
      const marker = new mapboxgl.Marker({ element: el, anchor: "center" }).setLngLat([p.lng, p.lat]).addTo(map);
      pinMarkersRef.current.push(marker);
    }
  }, [JSON.stringify(props.pins ?? [])]);

  // editable middle-point handles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    editMarkersRef.current.forEach(m => m.remove());
    editMarkersRef.current = [];
    const pts = props.editPoints ?? [];
    if (pts.length < 3) return;
    const maxHandles = 120;
    const step = pts.length <= maxHandles ? 1 : Math.ceil(pts.length / maxHandles);
    for (let i = 1; i < pts.length - 1; i++) {
      const isSelected = props.selectedPointIndex === i;
      if (!isSelected && i % step !== 0) continue;
      const p = pts[i];
      const el = document.createElement("div");
      el.className = "route-edit-handle" + (isSelected ? " selected" : "");
      el.title = `Point ${i + 1} (drag to move, click to select)`;
      el.tabIndex = 0;
      el.setAttribute("role", "button");
      el.setAttribute("aria-label", `Route point ${i + 1}`);
      el.addEventListener("click", (ev) => { ev.stopPropagation(); propsRef.current.onSelectPoint?.(i); });
      el.addEventListener("keydown", (ev) => {
        if (ev.key === "Delete" || ev.key === "Backspace") { ev.preventDefault(); propsRef.current.onDeletePoint?.(i); }
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); propsRef.current.onSelectPoint?.(i); }
      });
      const marker = new mapboxgl.Marker({ element: el, draggable: true, anchor: "center" }).setLngLat([p.lng, p.lat]).addTo(map);
      marker.on("dragend", () => {
        const ll = marker.getLngLat();
        propsRef.current.onMovePoint?.(i, { lat: ll.lat, lng: ll.lng });
      });
      editMarkersRef.current.push(marker);
    }
  }, [JSON.stringify(props.editPoints ?? []), props.selectedPointIndex]);

  // fit bounds (explicit key or auto)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const points = [props.origin, props.dest, ...(props.pins ?? []), ...(props.extraLine ?? [])].filter(Boolean) as LatLng[];
    if (points.length === 0) return;
    if (points.length === 1) {
      map.easeTo({ center: [points[0].lng, points[0].lat], zoom: Math.max(map.getZoom(), 15), duration: 250 });
      return;
    }
    const bounds = new mapboxgl.LngLatBounds();
    for (const p of points) bounds.extend([p.lng, p.lat]);
    map.fitBounds(bounds, { padding: 60, duration: 250 });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.fitKey]);

  useEffect(() => {
    if (props.fitMode === "fitKeyOnly") return;
    const map = mapRef.current;
    if (!map) return;
    const points = [props.origin, props.dest, ...((!props.origin && !props.dest) ? (props.extraLine ?? []) : [])].filter(Boolean) as LatLng[];
    if (points.length === 0) return;
    if (points.length === 1) {
      // Don't fight the user while drawing/placing; only nudge if far away.
      const current = map.getCenter();
      const dist = Math.hypot(current.lng - points[0].lng, current.lat - points[0].lat);
      if (dist > 0.25) map.easeTo({ center: [points[0].lng, points[0].lat], zoom: Math.max(map.getZoom(), 14), duration: 200 });
      return;
    }
    const bounds = new mapboxgl.LngLatBounds();
    for (const p of points) bounds.extend([p.lng, p.lat]);
    map.fitBounds(bounds, { padding: 60, duration: 200 });
  }, [props.fitMode, props.origin?.lat, props.origin?.lng, props.dest?.lat, props.dest?.lng, props.extraLine?.length]);

  const defaultHelp = props.origin && props.dest
    ? "Route ready. Drag pins to adjust, or use the search fields in Trip details."
    : props.activePick === "origin"
      ? "Set point A by clicking the map or by using the origin search field in Trip details."
      : "Set point B by clicking the map or by using the destination search field in Trip details.";
  const helpText = props.mapHelpText ?? defaultHelp;
  const activeLabel = props.activePickLabel ?? (props.activePick === "origin" ? `Setting ${originLabel}` : `Setting ${destLabel}`);
  const statusLabel = props.activePickLabel ?? (props.origin && props.dest ? "Route ready" : activeLabel);

  return (
    <div className="map-panel" role="region" aria-label={mapTitle}>
      <div className="map-panel-top">
        <div className="map-panel-title-wrap">
          <div className="map-panel-title">{mapTitle}</div>
          <div className="map-panel-sub" id="map-help-text">
            {helpText}
            {showAB && <span className="map-status-inline"> · A {props.origin ? "set" : "not set"} / B {props.dest ? "set" : "not set"}</span>}
          </div>
        </div>
        <div className="map-active-pill" aria-live="polite"><span className={"mini-dot " + (props.activePick === "origin" ? "a" : "b")} />{activeLabel}</div>
      </div>

      <div className="map-canvas" aria-describedby="map-help-text">
        {!MAPBOX_TOKEN ? (
          <div className="map-token-missing">
            <strong>Mapbox token missing.</strong>
            <span>Set <code>VITE_MAPBOX_TOKEN</code> in your environment to load the map.</span>
          </div>
        ) : (
          <div ref={containerRef} className="mapbox-map" style={{ height: "100%", width: "100%" }} />
        )}

        <div className="map-mode-pill" aria-live="polite">
          <span className={"mini-dot " + (props.activePick === "origin" ? "a" : "b")} />
          {statusLabel}
        </div>

        {props.loadingRoute && (
          <div className="map-loading" aria-live="polite">
            <span className="map-loading-dot" />
            Updating route.
          </div>
        )}

        {props.leftControls && <div className="map-left-controls">{props.leftControls}</div>}

        <div className="map-float-controls" aria-label="Map actions">
          {(props.showMyLocation !== false) && <button className="map-ctrl" onClick={props.onUseMyLocation} disabled={props.locating} aria-label={showAB ? "Use my location" : "Use my location on map"} title={showAB ? "Use my location" : "Use my location on map"}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>
            <span className="map-ctrl-label">{props.locating ? "Locating..." : "My location"}</span>
          </button>}
          {showAB && <button className="map-ctrl" onClick={props.onSwap} aria-label="Swap origin and destination" title="Swap origin and destination">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M7 16l-4-4 4-4"/><path d="M3 12h14"/><path d="m17 8 4 4-4 4"/></svg>
            <span className="map-ctrl-label">Swap A/B</span>
          </button>}
          <button className="map-ctrl subtle" onClick={props.onClear} aria-label={props.clearLabel || (showAB ? "Clear route" : "Clear map")} title={props.clearLabel || (showAB ? "Clear route" : "Clear map")}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
            <span className="map-ctrl-label">{props.clearLabel ? "Clear" : "Clear"}</span>
          </button>
          {props.bottomControls}
        </div>
      </div>
    </div>
  );
}
