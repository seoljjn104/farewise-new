import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type Snap = "collapsed" | "half" | "expanded" | "free";

function useIsMobile(breakpoint = 980) {
  const [mobile, setMobile] = useState(() => typeof window !== "undefined" ? window.innerWidth <= breakpoint : false);
  useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${breakpoint}px)`);
    const onChange = () => setMobile(mql.matches);
    onChange();
    mql.addEventListener?.("change", onChange);
    return () => mql.removeEventListener?.("change", onChange);
  }, [breakpoint]);
  return mobile;
}

function clamp(n: number, min: number, max: number) { return Math.max(min, Math.min(max, n)); }

/**
 * Mobile freely-draggable bottom sheet + desktop collapsible drawer/panel.
 * - Mobile (<980px): drag to any height (collapsed peek -> full). Quick buttons jump to map/full.
 * - Desktop: "drawer" = collapsible toggle; "panel" = always-visible (no extra presses).
 */
export function BottomSheet(props: {
  title: string;
  subtitle?: string;
  desktopOpen: boolean;
  onDesktopToggle: () => void;
  desktopMode?: "drawer" | "panel";
  snap?: Snap;
  onSnapChange?: (s: Snap) => void;
  headerExtra?: React.ReactNode;
  desktopCollapsedPreview?: React.ReactNode;
  children: React.ReactNode;
}) {
  const isMobile = useIsMobile(980);
  const [offsetPx, setOffsetPx] = useState<number | null>(null); // distance from top of viewport
  const startY = useRef<number | null>(null);
  const startOffset = useRef<number>(0);
  const [dragging, setDragging] = useState(false);

  const getBounds = () => {
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    const map = typeof document !== "undefined" ? (document.querySelector(".workspace-map .map-panel") as HTMLElement | null) : null;
    const mapBottom = map ? Math.round(map.getBoundingClientRect().bottom) + 8 : Math.round(vh * 0.52);
    const minTop = 64; // full view
    const maxTop = vh - 92; // collapsed peek
    const halfTop = Math.max(120, Math.min(mapBottom, vh - 220)); // snap near map end
    return { minTop, maxTop, halfTop };
  };

  const setSnap = (next: Snap) => {
    const { minTop, maxTop, halfTop } = getBounds();
    const map: Record<Snap, number> = {
      expanded: minTop,
      half: halfTop,
      collapsed: maxTop,
      free: offsetPx ?? halfTop,
    };
    setOffsetPx(clamp(map[next], minTop, maxTop));
    props.onSnapChange?.(next);
  };

  // Sync controlled snap requests (e.g. open to expanded)
  useEffect(() => {
    if (!props.snap || props.snap === "free") return;
    const { minTop, maxTop, halfTop } = getBounds();
    const map: Record<Snap, number> = { expanded: minTop, half: halfTop, collapsed: maxTop, free: offsetPx ?? halfTop };
    setOffsetPx(clamp(map[props.snap], minTop, maxTop));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.snap]);

  // initialize
  useEffect(() => {
    if (offsetPx == null) {
      const { maxTop } = getBounds();
      setOffsetPx(maxTop);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handler = (e: FocusEvent) => {
      const el = e.target as HTMLElement | null;
      if (!el) return;
      const sheet = document.getElementById("fare-sheet");
      const { maxTop, halfTop } = getBounds();
      if (sheet && sheet.contains(el) && (offsetPx ?? maxTop) >= maxTop - 10) {
        setOffsetPx(halfTop);
        props.onSnapChange?.("half");
      }
    };
    document.addEventListener("focusin", handler);
    return () => document.removeEventListener("focusin", handler);
  }, [offsetPx, props]);

  function onPointerDown(e: React.PointerEvent) {
    startY.current = e.clientY;
    startOffset.current = offsetPx ?? getBounds().halfTop;
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (startY.current == null) return;
    const dy = e.clientY - startY.current;
    const { minTop, maxTop } = getBounds();
    setOffsetPx(clamp(startOffset.current + dy, minTop, maxTop));
  }
  function onPointerUp() {
    if (startY.current == null) return;
    startY.current = null;
    setDragging(false);
    props.onSnapChange?.("free");
  }

  if (!isMobile) {
    if (props.desktopMode === "panel") {
      return (
        <section className="desktop-panel" aria-label={props.title}>
          <div className="desktop-panel-head">
            <div className="desktop-panel-head-main">
              <div className="desktop-panel-title">{props.title}</div>
              {props.subtitle && <div className="desktop-panel-sub">{props.subtitle}</div>}
            </div>
          </div>
          {props.headerExtra && (
            <div className="desktop-panel-fare" aria-label="Fare summary">
              {props.headerExtra}
            </div>
          )}
          <div className="desktop-panel-body">
            {props.children}
          </div>
        </section>
      );
    }
    return (
      <section className={"desktop-drawer " + (props.desktopOpen ? "open" : "closed")} aria-label={props.title}>
        <button
          type="button"
          className="drawer-toggle"
          onClick={props.onDesktopToggle}
          aria-expanded={props.desktopOpen}
          aria-controls="drawer-body"
        >
          <span className="drawer-toggle-left">
            <span className="drawer-toggle-title">{props.title}</span>
            {props.subtitle && <span className="drawer-toggle-sub">{props.subtitle}</span>}
          </span>
          <svg className={"drawer-chevron " + (props.desktopOpen ? "open" : "")} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
        </button>
        {!props.desktopOpen && props.desktopCollapsedPreview && (
          <div className="drawer-collapsed-preview">
            {props.desktopCollapsedPreview}
          </div>
        )}
        <div id="drawer-body" className="drawer-body" hidden={!props.desktopOpen}>
          {props.children}
        </div>
      </section>
    );
  }

  const { minTop, maxTop, halfTop } = getBounds();
  const current = clamp(offsetPx ?? maxTop, minTop, maxTop);
  const isMostlyFull = current <= minTop + 40;
  const isMostlyCollapsed = current >= maxTop - 20;

  const sheet = (
    <section
      id="fare-sheet"
      className={"bottom-sheet snap-free" + (dragging ? " dragging" : "")}
      aria-label={props.title}
      style={{
        top: `${current}px`,
        bottom: 0,
        height: "auto",
        maxHeight: "none",
        transform: "none",
        borderRadius: "16px 16px 0 0",
        transition: dragging ? "none" : "top 180ms ease",
      }}
    >
      <div className="sheet-top">
        <div
          className="sheet-handle-area"
          style={{ touchAction: "none" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => { startY.current = null; setDragging(false); }}
        >
          <button
            type="button"
            className="sheet-handle-btn"
            aria-label={isMostlyFull ? "Lower trip details" : "Expand trip details"}
            aria-expanded={!isMostlyCollapsed}
            aria-controls="sheet-body"
            onClick={() => setSnap(isMostlyCollapsed ? "half" : isMostlyFull ? "half" : "expanded")}
          >
            <span className="sheet-handle" />
          </button>
          <div className="sheet-head-row">
            <div>
              <div className="sheet-title">{props.title}</div>
              {props.subtitle && <div className="sheet-sub">{props.subtitle}</div>}
            </div>
            <button
              type="button"
              className="sheet-snap-toggle"
              onClick={() => setSnap(isMostlyFull ? "half" : "expanded")}
              aria-label={isMostlyFull ? "Show map view" : "Show full view"}
            >
              {isMostlyFull ? (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
                  <span>Map view</span>
                </>
              ) : (
                <>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>
                  <span>Full view</span>
                </>
              )}
            </button>
          </div>
        </div>

        {props.headerExtra && !isMostlyCollapsed && (
          <div className="sheet-fare-summary" aria-label="Fare summary">
            {props.headerExtra}
          </div>
        )}
      </div>

      <div id="sheet-body" className="sheet-body">
        {props.children}
      </div>
    </section>
  );

  return typeof document !== "undefined" ? createPortal(sheet, document.body) : sheet;
}
