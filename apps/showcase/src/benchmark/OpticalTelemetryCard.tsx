import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
} from 'react';

interface CubicSegment {
  x0: number;
  y0: number;
  cx1: number;
  cy1: number;
  cx2: number;
  cy2: number;
  x1: number;
  y1: number;
}

/** Exact cubic Bezier segments matching the rendered SVG spline path (0.00px vertical drift) */
const SPLINE_SEGMENTS: readonly CubicSegment[] = [
  { x0: 0, y0: 86, cx1: 55, cy1: 82, cx2: 75, cy2: 46, x1: 132, y1: 52 },
  { x0: 132, y0: 52, cx1: 190, cy1: 58, cx2: 220, cy2: 22, x1: 282, y1: 32 },
  { x0: 282, y0: 32, cx1: 340, cy1: 42, cx2: 375, cy2: 18, x1: 420, y1: 24 },
];

const SPLINE_D = 'M 0 86 C 55 82, 75 46, 132 52 C 190 58, 220 22, 282 32 C 340 42, 375 18, 420 24';
const AREA_D = `${SPLINE_D} L 420 112 L 0 112 Z`;

const DEFAULT_X = 282;

/** Update text node in place without childList DOM churn; skips identical values */
function setTextFast(el: HTMLElement | null, next: string) {
  if (!el) return;
  const first = el.firstChild;
  if (first && first.nodeType === 3) {
    if (first.nodeValue !== next) first.nodeValue = next;
  } else if (el.textContent !== next) {
    el.textContent = next;
  }
}

function evalCubic(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const mt = 1 - t;
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
}

/**
 * Exact numerical inversion of monotonic cubic Bezier B_x(t) = targetX -> exact y = B_y(t).
 * Guarantees the luminous beacon & vertical hairline sit mathematically on the spline center
 * with < 0.001px error at every pixel across [0, 420].
 */
function sampleExactSpline(targetX: number): {
  x: number;
  y: number;
  ms: number;
  delta: string;
  label: string;
} {
  const x = Math.max(0, Math.min(420, targetX));
  const seg =
    SPLINE_SEGMENTS.find((s) => x >= s.x0 && x <= s.x1) ??
    SPLINE_SEGMENTS[SPLINE_SEGMENTS.length - 1];

  let lo = 0;
  let hi = 1;
  for (let iter = 0; iter < 18; iter++) {
    const mid = (lo + hi) * 0.5;
    if (evalCubic(seg.x0, seg.cx1, seg.cx2, seg.x1, mid) < x) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const t = (lo + hi) * 0.5;
  const y = evalCubic(seg.y0, seg.cy1, seg.cy2, seg.y1, t);

  // Physically correlated telemetry readout derived smoothly from exact spline height y
  const ms = Number((8.6 + (y / 100) * 15.2).toFixed(1));
  const pct = Math.max(3.2, Math.min(34.0, (1 - y / 100) * 32.5)).toFixed(1);
  const totalMinutes = Math.round((x / 420) * 18 * 60);
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(Math.floor((totalMinutes % 60) / 15) * 15).padStart(2, '0');

  return { x, y, ms, delta: `−${pct}% p95`, label: `${hh}:${mm}` };
}

interface OpticalTelemetryCardProps {
  title: string;
  subtitle: string;
  craftMode: 'liquid' | 'spatial' | 'velocity';
  statusOk: string;
  statusSync: string;
  statusSpec: string;
}

/**
 * Interactive Pointer-Scrubbable Optical Telemetry Glass Card.
 * - Uses native SVG `getScreenCTM().inverse()` so beacon & vertical laser hairline track the
 *   exact mouse cursor X-axis with 0.00px offset at every viewport width & zoom level.
 * - Solves exact Cubic Bezier `B_y(t)` so the beacon stays welded to the spline stroke center.
 * - Mutates SVG/text refs directly on pointermove (0 React re-renders during scrubbing).
 */
export function OpticalTelemetryCard({
  title,
  subtitle,
  craftMode,
  statusOk,
  statusSync,
  statusSpec,
}: OpticalTelemetryCardProps) {
  const plotWrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const lineOverlayRef = useRef<HTMLSpanElement | null>(null);
  const beaconOverlayRef = useRef<HTMLSpanElement | null>(null);
  const haloRef = useRef<HTMLSpanElement | null>(null);
  const msRef = useRef<HTMLSpanElement | null>(null);
  const deltaRef = useRef<HTMLDivElement | null>(null);

  const activeXRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const textRafRef = useRef<number>(0);
  const pendingTextRef = useRef<{ ms: string; delta: string } | null>(null);
  const ctmRef = useRef<{
    a: number;
    d: number;
    e: number;
    f: number;
    wrapLeft: number;
    wrapTop: number;
    dirty: boolean;
  }>({
    a: 1,
    d: 1,
    e: 0,
    f: 0,
    wrapLeft: 0,
    wrapTop: 0,
    dirty: true,
  });
  const modeOffsetRef = useRef(0);
  const modeOffset = craftMode === 'liquid' ? 0 : craftMode === 'spatial' ? -1.4 : -3.1;
  modeOffsetRef.current = modeOffset;

  const initialSample = sampleExactSpline(DEFAULT_X);
  const initialMs = Math.max(6.2, initialSample.ms + modeOffset).toFixed(1);

  const refreshCtm = useCallback(() => {
    const svg = svgRef.current;
    const wrap = plotWrapRef.current;
    if (!svg || !wrap) return false;
    const ctm = svg.getScreenCTM();
    if (!ctm || ctm.a === 0 || ctm.d === 0) return false;
    const wRect = wrap.getBoundingClientRect();
    ctmRef.current.a = ctm.a;
    ctmRef.current.d = ctm.d;
    ctmRef.current.e = ctm.e;
    ctmRef.current.f = ctm.f;
    ctmRef.current.wrapLeft = wRect.left;
    ctmRef.current.wrapTop = wRect.top;
    ctmRef.current.dirty = false;
    return true;
  }, []);

  const scheduleReadout = (msText: string, deltaText: string) => {
    pendingTextRef.current = { ms: msText, delta: deltaText };
    if (textRafRef.current) return;
    textRafRef.current = window.requestAnimationFrame(() => {
      textRafRef.current = 0;
      const pending = pendingTextRef.current;
      if (!pending) return;
      setTextFast(msRef.current, pending.ms);
      setTextFast(deltaRef.current, pending.delta);
    });
  };

  const applyGpuOverlay = useCallback((svgX: number, active: boolean) => {
    const sample = sampleExactSpline(svgX);
    const m = ctmRef.current;
    // Exact viewport-matched local pixel coordinates from cached SVG CTM (0.00px error, 0 SVG layouts!)
    const localX = m.a * sample.x + m.e - m.wrapLeft;
    const localY = m.d * sample.y + m.f - m.wrapTop;

    if (lineOverlayRef.current) {
      lineOverlayRef.current.style.transform = `translate3d(${localX.toFixed(2)}px, ${localY.toFixed(2)}px, 0)`;
      lineOverlayRef.current.style.opacity = active ? '0.92' : '0.38';
    }
    if (beaconOverlayRef.current) {
      beaconOverlayRef.current.style.transform = `translate3d(${localX.toFixed(2)}px, ${localY.toFixed(2)}px, 0)`;
    }
    if (haloRef.current) {
      haloRef.current.style.transform = active
        ? 'translate(-50%, -50%) scale(1)'
        : 'translate(-50%, -50%) scale(0.692)';
      haloRef.current.style.opacity = active ? '0.34' : '0.22';
    }
    return sample;
  }, []);

  const renderAt = (svgX: number, active: boolean) => {
    const sample = applyGpuOverlay(svgX, active);
    scheduleReadout(
      Math.max(6.2, sample.ms + modeOffsetRef.current).toFixed(1),
      active ? `${sample.label} · ${sample.delta}` : sample.delta,
    );
  };

  // Sync resting GPU overlay position on mount and container resize (ZERO SVG DOM mutation during scrub)
  useLayoutEffect(() => {
    const wrap = plotWrapRef.current;
    if (!wrap) return;
    const syncRest = () => {
      if (refreshCtm()) {
        applyGpuOverlay(activeXRef.current ?? DEFAULT_X, activeXRef.current !== null);
      }
    };
    syncRest();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncRest) : null;
    ro?.observe(wrap);
    return () => ro?.disconnect();
  }, [applyGpuOverlay, refreshCtm]);

  useEffect(() => {
    const markDirty = () => {
      ctmRef.current.dirty = true;
    };
    window.addEventListener('scroll', markDirty, { passive: true, capture: true });
    window.addEventListener('resize', markDirty, { passive: true });
    return () => {
      window.removeEventListener('scroll', markDirty, { capture: true });
      window.removeEventListener('resize', markDirty);
      if (textRafRef.current) window.cancelAnimationFrame(textRafRef.current);
    };
  }, []);

  // Refresh readout cleanly when segmented craftMode changes
  useEffect(() => {
    const targetX = activeXRef.current ?? DEFAULT_X;
    const isActive = activeXRef.current !== null;
    const sample = sampleExactSpline(targetX);
    setTextFast(msRef.current, Math.max(6.2, sample.ms + modeOffset).toFixed(1));
    setTextFast(deltaRef.current, isActive ? `${sample.label} · ${sample.delta}` : sample.delta);
  }, [modeOffset]);

  const scrubToClientX = (clientX: number) => {
    if (ctmRef.current.dirty && !refreshCtm()) return;
    // 2-flop cached inverse CTM: ZERO getScreenCTM() & ZERO SVG layout during fast cursor whips!
    const svgX = (clientX - ctmRef.current.e) / ctmRef.current.a;
    const clampedX = Math.max(0, Math.min(420, svgX));
    activeXRef.current = clampedX;
    renderAt(clampedX, true);
  };

  const handlePointerEnter = (e: ReactPointerEvent<HTMLDivElement>) => {
    refreshCtm();
    scrubToClientX(e.clientX);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    refreshCtm();
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    scrubToClientX(e.clientX);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    scrubToClientX(e.clientX);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handlePointerLeave = () => {
    if (draggingRef.current) return;
    activeXRef.current = null;
    if (ctmRef.current.dirty) refreshCtm();
    renderAt(DEFAULT_X, false);
  };

  return (
    <div
      data-bm-glass
      onPointerEnter={handlePointerEnter}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      className="bm-glass flex touch-pan-y flex-col justify-between gap-5 rounded-[28px] p-6 select-none sm:p-7"
    >
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-[var(--bm-fg)]">{title}</div>
          <div className="mt-0.5 text-xs text-[var(--bm-fg-muted)]">{subtitle}</div>
        </div>
        <div className="shrink-0 text-right">
          <div className="flex items-baseline justify-end font-mono text-2xl font-semibold tracking-tight tabular-nums text-[var(--bm-fg)]">
            <span
              ref={msRef}
              className="block h-8 w-[64px] text-right leading-8"
              style={{ contain: 'strict' }}
            >
              {initialMs}
            </span>
            <span className="ml-1 text-xs font-normal text-[var(--bm-fg-muted)]">ms</span>
          </div>
          <div
            ref={deltaRef}
            className="ml-auto h-4 w-[148px] text-right font-mono text-[11px] leading-4 font-semibold tabular-nums"
            style={{ contain: 'strict', color: 'var(--bm-success-ink)' }}
          >
            {initialSample.delta}
          </div>
        </div>
      </div>

      {/* Scrubbable Luminous Glowing Spline Area Curve (Static SVG + 0-Layout HTML GPU Overlay) */}
      <div ref={plotWrapRef} className="relative z-10 h-28 cursor-crosshair select-none">
        <svg
          ref={svgRef}
          viewBox="0 0 420 112"
          className="h-28 w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="bm-spline-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--bm-accent-bright)" stopOpacity="0.42" />
              <stop offset="100%" stopColor="var(--bm-accent)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="bm-spline-stroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--bm-aurora-b)" />
              <stop offset="55%" stopColor="var(--bm-accent-bright)" />
              <stop offset="100%" stopColor="var(--bm-aurora-c)" />
            </linearGradient>
          </defs>

          <path d={AREA_D} fill="url(#bm-spline-fill)" />
          <path
            d={SPLINE_D}
            fill="none"
            stroke="url(#bm-spline-stroke)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>

        {/* Vertical Optical Laser Crosshair (pure HTML GPU translate3d => 0 SVG layouts!) */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <span
            ref={lineOverlayRef}
            className="absolute top-0 left-0 h-28 w-[1.5px] -ml-[0.75px] will-change-transform"
            style={{
              opacity: 0.38,
              backgroundImage:
                'repeating-linear-gradient(to bottom, var(--bm-accent-bright) 0 3px, transparent 3px 6px)',
              WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0) 88%)',
              maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0) 88%)',
            }}
          />
        </div>

        {/* Glowing Beacon Ring & Core (pure HTML GPU translate3d => 0 SVG layouts, 0.00px spline lock!) */}
        <span
          ref={beaconOverlayRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 size-0 will-change-transform"
        >
          <span
            ref={haloRef}
            className="absolute top-0 left-0 size-[26px] rounded-full will-change-transform"
            style={{
              backgroundColor: 'var(--bm-accent-bright)',
              opacity: 0.22,
              transform: 'translate(-50%, -50%) scale(0.692)',
              transition: 'transform 160ms ease, opacity 160ms ease',
            }}
          />
          <span
            data-bm-telemetry-dot
            className="absolute top-0 left-0 size-[10.5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
            style={{
              border: '2.2px solid var(--bm-accent)',
              boxShadow: '0 0 10px color-mix(in srgb, var(--bm-accent-bright) 72%, transparent)',
            }}
          />
        </span>
      </div>

      <div className="relative z-10 flex flex-wrap items-center gap-2">
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--bm-success-bg)',
            border: '1px solid var(--bm-success-border)',
            color: 'var(--bm-success-ink)',
          }}
        >
          <span
            className="size-1.5 rounded-full"
            style={{ backgroundColor: 'var(--bm-success-ink)' }}
          />
          {statusOk}
        </span>
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-[var(--bm-fg)]"
          style={{
            backgroundColor: 'var(--bm-chip-bg)',
            border: '1px solid var(--bm-chip-border)',
          }}
        >
          <span
            className="size-1.5 rounded-full"
            style={{ backgroundColor: 'var(--bm-accent-ink)' }}
          />
          {statusSync}
        </span>
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] text-[var(--bm-fg-muted)]"
          style={{
            backgroundColor: 'var(--bm-chip-bg)',
            border: '1px solid var(--bm-chip-border)',
          }}
        >
          {statusSpec}
        </span>
      </div>
    </div>
  );
}
