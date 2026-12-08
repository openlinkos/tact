import { type PointerEvent as ReactPointerEvent, useCallback, useMemo, useRef } from 'react';
import { cn } from '@/lib/utils';

export type SpringCurveMode = 'physics' | 'time';
export type SpringCurveTone = 'monochrome' | 'accent';

export interface SpringCurveParameters {
  stiffness: number;
  damping: number;
  mass: number;
  duration: number;
  bounce: number;
}

export interface SpringCurveProps {
  /**
   * Input parameterization:
   * - `'physics'` (default): uses `stiffness`, `damping`, `mass` directly.
   * - `'time'`: converts perceptual `duration` (seconds) + `bounce` (`-0.5..0.85`) into physics.
   * @default 'physics'
   */
  mode?: SpringCurveMode;
  stiffness?: number;
  damping?: number;
  mass?: number;
  /** Perceptual duration in seconds (used when `mode="time"`). @default 0.55 */
  duration?: number;
  /** Perceptual bounce (`0` = critically damped, `0.35` = snappy spring, `<0` = overdamped). @default 0.25 */
  bounce?: number;
  tone?: SpringCurveTone;
  showGrid?: boolean;
  showMetrics?: boolean;
  /** Enable pointer dragging on the curve canvas to interactively tune duration/bounce & stiffness/damping. */
  interactive?: boolean;
  onChange?: (params: SpringCurveParameters) => void;
  label?: string;
  className?: string;
}

const VIEW_W = 240;
const VIEW_H = 120;
const PAD_X = 10;
const PAD_TOP = 10;
const PAD_BOTTOM = 12;
const PLOT_W = VIEW_W - PAD_X * 2;
const PLOT_H = VIEW_H - PAD_TOP - PAD_BOTTOM;
const MAX_Y = 1.48;
const SAMPLES = 96;

/**
 * Converts Apple/DialKit perceptual `(duration, bounce)` into damped harmonic `(stiffness, damping)`.
 */
export function springDurationBounceToPhysics(
  duration: number,
  bounce: number,
  mass = 1,
): { stiffness: number; damping: number; dampingRatio: number; angularFreq: number } {
  const safeDur = Math.max(0.12, Math.min(2.5, Number.isFinite(duration) ? duration : 0.55));
  const safeBounce = Math.max(-0.6, Math.min(0.88, Number.isFinite(bounce) ? bounce : 0.25));
  const safeMass = Math.max(0.1, Number.isFinite(mass) ? mass : 1);

  const angularFreq = (Math.PI * 2) / safeDur;
  const stiffness = angularFreq * angularFreq * safeMass;
  const dampingRatio = safeBounce >= 0 ? Math.max(0.08, 1 - safeBounce) : 1 / (1 + safeBounce);
  const damping = 2 * dampingRatio * Math.sqrt(stiffness * safeMass);

  return { stiffness, damping, dampingRatio, angularFreq };
}

/**
 * Inverse mapping from physical `(stiffness, damping, mass)` to perceptual `(duration, bounce)`.
 */
export function springPhysicsToDurationBounce(
  stiffness: number,
  damping: number,
  mass = 1,
): { duration: number; bounce: number; dampingRatio: number } {
  const k = Math.max(10, Number.isFinite(stiffness) ? stiffness : 320);
  const c = Math.max(1, Number.isFinite(damping) ? damping : 24);
  const m = Math.max(0.1, Number.isFinite(mass) ? mass : 1);

  const angularFreq = Math.sqrt(k / m);
  const duration = (Math.PI * 2) / angularFreq;
  const dampingRatio = c / (2 * Math.sqrt(k * m));
  const bounce = dampingRatio <= 1 ? 1 - dampingRatio : 1 / dampingRatio - 1;

  return { duration, bounce, dampingRatio };
}

/**
 * Analytical unit-step response `y(t)` for a damped harmonic spring oscillator (`y(0)=0, y'(0)=0, target=1`).
 */
export function evaluateSpring(t: number, stiffness: number, damping: number, mass = 1): number {
  if (t <= 0) return 0;
  const k = Math.max(1, stiffness);
  const c = Math.max(0.1, damping);
  const m = Math.max(0.1, mass);

  const w0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));

  if (Math.abs(zeta - 1) < 1e-4) {
    return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  }

  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const decay = Math.exp(-zeta * w0 * t);
    return 1 - decay * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
  }

  const s = Math.sqrt(zeta * zeta - 1);
  const r1 = -w0 * (zeta - s);
  const r2 = -w0 * (zeta + s);
  return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
}

function mapYToSvg(val: number): number {
  const clamped = Math.max(-0.12, Math.min(MAX_Y, val));
  return PAD_TOP + PLOT_H * (1 - clamped / MAX_Y);
}

/**
 * DialKit-inspired Strict-CSP interactive SVG Spring Physics Curve visualizer.
 * - Plots exact analytical damped harmonic oscillator response (`stiffness`/`damping`/`mass`
 *   or perceptual `duration`/`bounce`) against a dashed `1.0` target line on a subtle grid.
 * - Zero inline JSX styles, zero runtime style elements, 100% token-backed SVG geometry.
 */
export function SpringCurve({
  mode = 'physics',
  stiffness = 320,
  damping = 24,
  mass = 1,
  duration = 0.55,
  bounce = 0.25,
  tone = 'monochrome',
  showGrid = true,
  showMetrics = false,
  interactive = false,
  onChange,
  label = 'Spring physics response curve',
  className,
}: SpringCurveProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);

  const resolved = useMemo(() => {
    const safeMass = Math.max(0.1, Number.isFinite(mass) ? mass : 1);
    if (mode === 'time') {
      const phys = springDurationBounceToPhysics(duration, bounce, safeMass);
      return {
        stiffness: phys.stiffness,
        damping: phys.damping,
        mass: safeMass,
        duration: Math.max(0.12, Math.min(2.5, duration)),
        bounce: Math.max(-0.6, Math.min(0.88, bounce)),
        dampingRatio: phys.dampingRatio,
      };
    }
    const k = Math.max(20, Math.min(2000, Number.isFinite(stiffness) ? stiffness : 320));
    const c = Math.max(2, Math.min(160, Number.isFinite(damping) ? damping : 24));
    const perc = springPhysicsToDurationBounce(k, c, safeMass);
    return {
      stiffness: k,
      damping: c,
      mass: safeMass,
      duration: perc.duration,
      bounce: perc.bounce,
      dampingRatio: perc.dampingRatio,
    };
  }, [bounce, damping, duration, mass, mode, stiffness]);

  const geometry = useMemo(() => {
    const timeWindow = Math.max(0.85, Math.min(2.4, resolved.duration * 2.15));
    const points: Array<{ x: number; y: number; val: number; t: number }> = [];
    let maxVal = 0;
    let peakX = PAD_X + PLOT_W * 0.25;
    let peakY = mapYToSvg(1);
    let settleTime = timeWindow;

    for (let i = 0; i <= SAMPLES; i += 1) {
      const u = i / SAMPLES;
      const t = u * timeWindow;
      const val = evaluateSpring(t, resolved.stiffness, resolved.damping, resolved.mass);
      const x = PAD_X + u * PLOT_W;
      const y = mapYToSvg(val);
      points.push({ x, y, val, t });

      if (val > maxVal) {
        maxVal = val;
        peakX = x;
        peakY = y;
      }
    }

    // Approximate 2% settling threshold from the end backward
    for (let i = points.length - 1; i >= 0; i -= 1) {
      const pt = points[i];
      if (pt && Math.abs(pt.val - 1) > 0.02) {
        settleTime = points[Math.min(points.length - 1, i + 1)]?.t ?? timeWindow;
        break;
      }
      if (i === 0) settleTime = 0;
    }

    const lineCmds = points.map(
      (pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`,
    );
    const linePath = lineCmds.join(' ');
    const baseY = mapYToSvg(0);
    const areaPath = `${linePath} L ${(PAD_X + PLOT_W).toFixed(2)} ${baseY.toFixed(2)} L ${PAD_X.toFixed(2)} ${baseY.toFixed(2)} Z`;

    return {
      linePath,
      areaPath,
      targetY: mapYToSvg(1),
      baseY,
      peakX,
      peakY,
      overshootPct: Math.max(0, Math.round((maxVal - 1) * 100)),
      settleMs: Math.round(settleTime * 1000),
    };
  }, [resolved.damping, resolved.duration, resolved.mass, resolved.stiffness]);

  const emitFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      if (!interactive || !onChange || !svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const nx = Math.max(0.08, Math.min(0.92, (clientX - rect.left) / rect.width));
      const ny = Math.max(0.05, Math.min(0.95, (clientY - rect.top) / rect.height));

      const nextDuration = Number((0.18 + nx * 1.02).toFixed(2));
      const nextBounce = Number(Math.max(-0.25, Math.min(0.72, 0.72 - ny * 0.92)).toFixed(2));
      const phys = springDurationBounceToPhysics(nextDuration, nextBounce, resolved.mass);

      onChange({
        stiffness: Math.round(phys.stiffness),
        damping: Number(phys.damping.toFixed(1)),
        mass: resolved.mass,
        duration: nextDuration,
        bounce: nextBounce,
      });
    },
    [interactive, onChange, resolved.mass],
  );

  const handlePointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.pointerType === 'mouse') e.preventDefault();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic PointerEvent capture errors
    }
    draggingRef.current = true;
    emitFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current || !interactive) return;
    emitFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current) return;
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture?.(e.pointerId);
      }
    } catch {
      // Ignore synthetic PointerEvent capture errors
    }
    draggingRef.current = false;
  };

  const gridCols = [0.2, 0.4, 0.6, 0.8];
  const gridRows = [0.25, 0.5, 0.75];

  return (
    <div
      data-ol-curve-tone={tone}
      data-ol-curve-mode={mode}
      className={cn('ol-spring-curve flex w-full flex-col select-none', className)}
    >
      <div className="relative h-28 w-full">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={label}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={cn(
            'ol-spring-curve-svg size-full',
            interactive && 'touch-none cursor-crosshair',
          )}
        >
          {showGrid && (
            <g>
              {gridCols.map((frac) => {
                const gx = (PAD_X + PLOT_W * frac).toFixed(2);
                return (
                  <line
                    key={`gx-${frac}`}
                    x1={gx}
                    y1={PAD_TOP}
                    x2={gx}
                    y2={VIEW_H - PAD_BOTTOM}
                    className="ol-spring-curve-grid"
                  />
                );
              })}
              {gridRows.map((frac) => {
                const gy = (PAD_TOP + PLOT_H * frac).toFixed(2);
                return (
                  <line
                    key={`gy-${frac}`}
                    x1={PAD_X}
                    y1={gy}
                    x2={VIEW_W - PAD_X}
                    y2={gy}
                    className="ol-spring-curve-grid"
                  />
                );
              })}
            </g>
          )}

          <line
            x1={PAD_X}
            y1={geometry.targetY.toFixed(2)}
            x2={VIEW_W - PAD_X}
            y2={geometry.targetY.toFixed(2)}
            className="ol-spring-curve-target"
          />

          <path d={geometry.areaPath} className="ol-spring-curve-area" />
          <path d={geometry.linePath} className="ol-spring-curve-path" />

          {interactive && (
            <circle
              cx={geometry.peakX.toFixed(2)}
              cy={geometry.peakY.toFixed(2)}
              r={4}
              className="ol-spring-curve-handle"
            />
          )}
        </svg>
      </div>

      {showMetrics && (
        <div className="flex items-center justify-between gap-2 px-3 pb-2 font-mono text-[11px] text-fg-subtle tabular-nums">
          <span>ζ {resolved.dampingRatio.toFixed(2)}</span>
          <span>+{geometry.overshootPct}%</span>
          <span>{geometry.settleMs}ms</span>
        </div>
      )}
    </div>
  );
}
