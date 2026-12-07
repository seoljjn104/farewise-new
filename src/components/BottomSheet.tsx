import { useEffect, useRef, useState } from "react";

export type Snap = "collapsed" | "half" | "expanded";
const ORDER: Snap[] = ["collapsed", "half", "expanded"];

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

/**
 * Mobile 3-snap bottom sheet + desktop collapsible drawer.
 * - Mobile (<980px): draggable-feeling snap points (collapsed/half/expanded).
 * - Desktop: renders as a normal panel (always "expanded") with a collapse toggle.
 * Progressive disclosure: keeps secondary controls out of the way until needed.
 */
export function BottomSheet(props: {
  title: string;
  subtitle?: string;
  desktopOpen: boolean;
  onDesktopToggle: () => void;
  snap?: Snap;
  onSnapChange?: (s: Snap) => void;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}) {
  const isMobile = useIsMobile(980);
  const [internalSnap, setInternalSnap] = useState<Snap>("half");
  const snap = props.snap ?? internalSnap;
  const setSnap = (next: Snap | ((s: Snap) => Snap)) => {
    const value = typeof next === "function" ? (next as (s: Snap) => Snap)(snap) : next;
    if (props.onSnapChange) props.onSnapChange(value);
    else setInternalSnap(value);
  };
  const startY = useRef<number | null>(null);
  const startSnap = useRef<Snap>("half");
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const handler = (e: FocusEvent) => {
      const el = e.target as HTMLElement | null;
      if (!el) return;
      const sheet = document.getElementById("fare-sheet");
      if (sheet && sheet.contains(el) && snap === "collapsed") setSnap("half");
    };
    document.addEventListener("focusin", handler);
    return () => document.removeEventListener("focusin", handler);
  }, [snap]);

  function onPointerDown(e: React.PointerEvent) {
    startY.current = e.clientY;
    startSnap.current = snap;
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (startY.current == null) return;
    setDragY(e.clientY - startY.current);
  }
  function onPointerUp() {
    if (startY.current == null) return;
    const dy = dragY; // positive = dragged down, negative = dragged up
    const threshold = 56;
    let idx = ORDER.indexOf(startSnap.current);
    if (dy < -threshold && idx < ORDER.length - 1) idx += 1; // drag up
    if (dy > threshold && idx > 0) idx -= 1; // drag down
    setSnap(ORDER[idx]);
    startY.current = null;
    setDragY(0);
    setDragging(false);
  }

  if (!isMobile) {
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
        <div id="drawer-body" className="drawer-body" hidden={!props.desktopOpen}>
          {props.children}
        </div>
      </section>
    );
  }

  // For dragging we translate from the "expanded" anchor (top-locked). Collapsed/half use fixed heights.
  const baseOffset = snap === "collapsed" ? "calc(100% - 92px)" : snap === "half" ? "calc(100% - 52dvh)" : "0px";

  return (
    <section
      id="fare-sheet"
      className={"bottom-sheet snap-" + snap + (dragging ? " dragging" : "")}
      aria-label={props.title}
      style={dragging ? { transform: `translateY(clamp(0px, calc(${baseOffset} + ${dragY}px), calc(100% - 92px)))`, transition: "none" } : undefined}
    >
      <div className="sheet-top">
        <div
          className="sheet-handle-area"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => { startY.current = null; setDragY(0); setDragging(false); }}
        >
          <button
            type="button"
            className="sheet-handle-btn"
            aria-label={snap === "expanded" ? "Collapse trip details" : "Expand trip details"}
            aria-expanded={snap !== "collapsed"}
            aria-controls="sheet-body"
            onClick={() => setSnap((s) => (s === "collapsed" ? "half" : s === "half" ? "expanded" : "half"))}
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
              onClick={() => setSnap((s) => (s === "expanded" ? "half" : "expanded"))}
              aria-label={snap === "expanded" ? "Show map view" : "Show full view"}
            >
              {snap === "expanded" ? (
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

        {props.headerExtra && snap !== "collapsed" && (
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
}
