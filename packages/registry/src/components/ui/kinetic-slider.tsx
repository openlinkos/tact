import {
  type KeyboardEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
} from 'react';
import { cn } from '@/lib/utils';

interface WakeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  hueMix: number;
}

interface BoundaryRipple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
}

export interface KineticSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  /** Zero-re-render rAF scrub hook for single-node GPU updates during drag */
  onScrub?: (value: number) => void;
  formatValue?: (value: number) => string;
  icon?: ReactNode;
  gradient?: string;
  glowColor?: string;
  particleRgb?: readonly [number, number, number];
  effectsEnabled?: boolean;
  detents?: number;
  variant?: 'capsule' | 'precision';
  disabled?: boolean;
  className?: string;
  id?: string;
}

const CANVAS_PAD_X = 12;
const CANVAS_PAD_Y = 14;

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

const SPARK_SPRITE_CACHE = new Map<string, HTMLCanvasElement>();
const RING_SPRITE_CACHE = new Map<string, HTMLCanvasElement>();

/** Pre-baked 24x24 radial spark sprite (shared across all sliders => 0 mid-drag allocations) */
function getSparkSprite(rgb: readonly [number, number, number]): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${rgb[0]},${rgb[1]},${rgb[2]}`;
  const cached = SPARK_SPRITE_CACHE.get(key);
  if (cached) return cached;
  const size = 24;
  const half = size / 2;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;
  const [r, g, b] = rgb;
  const grad = octx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.35, `rgba(${r}, ${g}, ${b}, 0.84)`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  octx.fillStyle = grad;
  octx.fillRect(0, 0, size, size);
  SPARK_SPRITE_CACHE.set(key, off);
  return off;
}

/** Pre-baked 64x64 optical shockwave ring sprite (avoids Metal path-stroke stall) */
function getRingSprite(rgb: readonly [number, number, number]): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${rgb[0]},${rgb[1]},${rgb[2]}`;
  const cached = RING_SPRITE_CACHE.get(key);
  if (cached) return cached;
  const size = 64;
  const half = size / 2;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return null;
  const [r, g, b] = rgb;
  const grad = octx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.68, `rgba(${r}, ${g}, ${b}, 0)`);
  grad.addColorStop(0.8, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.89, `rgba(${r}, ${g}, ${b}, 0.92)`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  octx.fillStyle = grad;
  octx.fillRect(0, 0, size, size);
  RING_SPRITE_CACHE.set(key, off);
  return off;
}

function isReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

function getStepPrecision(step: number): number {
  if (!Number.isFinite(step) || step <= 0) return 0;
  const stepStr = step.toString().toLowerCase();
  const expIdx = stepStr.indexOf('e');
  if (expIdx !== -1) {
    const mantissa = stepStr.slice(0, expIdx);
    const exp = Number.parseInt(stepStr.slice(expIdx + 1), 10);
    const dotIdx = mantissa.indexOf('.');
    const fracDigits = dotIdx === -1 ? 0 : mantissa.length - dotIdx - 1;
    return Math.min(20, Math.max(0, fracDigits - exp));
  }
  const dotIdx = stepStr.indexOf('.');
  if (dotIdx === -1) return 0;
  return Math.min(20, stepStr.length - dotIdx - 1);
}

/**
 * Zero-Layout GPU Kinetic Slider with Pre-Baked Particle Wake & Boundary Ripples.
 * - Strict-CSP compliant (zero JSX inline style props, CSSOM-driven dynamic transforms).
 * - Concentric thumb-cap 1:1 tracking with `Math.tanh` rubber-band overshoot.
 * - `contain: strict` readout + full ARIA slider keyboard support.
 */
export function KineticSlider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  onScrub,
  formatValue = (v) => String(v),
  icon,
  gradient,
  glowColor,
  particleRgb = [104, 176, 255],
  effectsEnabled = true,
  detents = 5,
  variant = 'capsule',
  disabled = false,
  className,
  id,
}: KineticSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);
  const gripRef = useRef<HTMLSpanElement | null>(null);
  const readoutRef = useRef<HTMLSpanElement | null>(null);
  const spotFloorRef = useRef<HTMLSpanElement | null>(null);
  const bloomRef = useRef<HTMLSpanElement | null>(null);
  const ringRef = useRef<HTMLSpanElement | null>(null);
  const tickRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const scrubRafRef = useRef<number>(0);
  const fxRafRef = useRef<number>(0);
  const pendingValueRef = useRef<number | null>(null);
  const pendingContinuousRef = useRef<number | null>(null);
  const trackMetricsRef = useRef<{ left: number; width: number; height: number }>({
    left: 0,
    width: 180,
    height: variant === 'capsule' ? 32 : 28,
  });

  const particlesRef = useRef<WakeParticle[]>([]);
  const ripplesRef = useRef<BoundaryRipple[]>([]);
  const lastTipXRef = useRef<number | null>(null);
  const lastBoundaryRef = useRef<'none' | 'min' | 'max'>('none');
  const lastAmbientSpawnRef = useRef<number>(0);
  const isDraggingRef = useRef(false);
  const isHoveredRef = useRef(false);

  const rgbRef = useRef(particleRgb);
  rgbRef.current = particleRgb;
  const ctx2dRef = useRef<CanvasRenderingContext2D | null>(null);
  const fxOnRef = useRef(effectsEnabled);
  fxOnRef.current = effectsEnabled;
  const formatRef = useRef(formatValue);
  formatRef.current = formatValue;
  const glowRef = useRef(glowColor ?? 'var(--ol-color-accent-solid)');
  glowRef.current = glowColor ?? 'var(--ol-color-accent-solid)';

  useLayoutEffect(() => {
    const fillEl = fillRef.current;
    if (fillEl) {
      if (gradient) {
        fillEl.style.setProperty('--ol-slider-fill', gradient);
      } else {
        fillEl.style.removeProperty('--ol-slider-fill');
      }
    }
    const trackEl = trackRef.current;
    if (trackEl) {
      if (glowColor) {
        trackEl.style.setProperty('--ol-slider-glow', glowColor);
      } else {
        trackEl.style.removeProperty('--ol-slider-glow');
      }
    }
  }, [gradient, glowColor]);

  const syncInteractionChrome = useCallback(() => {
    const isDrag = isDraggingRef.current;
    const isHov = isHoveredRef.current;
    const glow = glowRef.current;

    if (readoutRef.current) {
      if (isDrag) {
        readoutRef.current.dataset.dragging = 'true';
      } else {
        delete readoutRef.current.dataset.dragging;
      }
    }
    if (trackRef.current) {
      if (isDrag) {
        trackRef.current.dataset.dragging = 'true';
      } else {
        delete trackRef.current.dataset.dragging;
      }
    }
    if (spotFloorRef.current) {
      if (isDrag) {
        spotFloorRef.current.style.opacity = '0.8';
      } else if (isHov) {
        spotFloorRef.current.style.opacity = '0.34';
      } else {
        spotFloorRef.current.style.removeProperty('opacity');
      }
    }
    if (bloomRef.current) {
      if (isDrag) {
        bloomRef.current.style.opacity = '0.94';
      } else if (isHov) {
        bloomRef.current.style.opacity = '0.48';
      } else {
        bloomRef.current.style.removeProperty('opacity');
      }
    }
    if (gripRef.current) {
      if (isDrag && !isReducedMotion()) {
        gripRef.current.style.transform = 'scaleY(1.18)';
      } else {
        gripRef.current.style.removeProperty('transform');
      }
    }
    if (ringRef.current) {
      if (isDrag) {
        ringRef.current.style.borderColor = `color-mix(in srgb, ${glow} 64%, #ffffff 24%)`;
      } else if (isHov) {
        ringRef.current.style.borderColor = `color-mix(in srgb, ${glow} 32%, transparent)`;
      } else {
        ringRef.current.style.removeProperty('border-color');
      }
    }
  }, []);

  const minCapPx = variant === 'capsule' ? 32 : 20;
  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMax = Number.isFinite(max) && max > safeMin ? max : safeMin;
  const rawSafeValue = Number.isFinite(value) ? value : safeMin;
  const safeValue = Math.max(safeMin, Math.min(safeMax, rawSafeValue));
  const span = safeMax - safeMin;
  const propRatio = span > 0 ? Math.max(0, Math.min(1, (safeValue - safeMin) / span)) : 0;

  const applyVisuals = useCallback(
    (ratio: number, overshoot: number, quantizedVal: number, isActive: boolean) => {
      const safeRatio = Number.isFinite(ratio) ? Math.max(0, Math.min(1, ratio)) : 0;
      const safeDisplayVal = Number.isFinite(quantizedVal)
        ? Math.max(safeMin, Math.min(safeMax, quantizedVal))
        : safeMin;
      const { width: trackW } = trackMetricsRef.current;
      const travel = Math.max(1, trackW - minCapPx);
      const offsetPx = -(1 - safeRatio) * travel;
      const tipX = minCapPx + travel * safeRatio;

      if (fillRef.current) {
        fillRef.current.style.transform = `translate3d(${offsetPx.toFixed(2)}px, 0, 0)`;
      }
      if (gripRef.current) {
        const gripOpacity =
          variant === 'capsule' ? Math.max(0, Math.min(0.94, (safeRatio - 0.16) / 0.16)) : 0.94;
        gripRef.current.style.opacity = gripOpacity.toFixed(3);
      }
      if (spotFloorRef.current) {
        spotFloorRef.current.style.transform = `translate3d(${(tipX - 52).toFixed(1)}px, 0, 0)`;
      }
      setTextFast(readoutRef.current, formatRef.current(safeDisplayVal));
      if (trackRef.current) {
        if (isActive && !isReducedMotion()) {
          const stretchX = 1 + Math.abs(overshoot) * 0.048;
          const compressY = 1.09 - Math.abs(overshoot) * 0.065;
          const shiftX = overshoot * 7;
          trackRef.current.style.transform = `translate3d(${shiftX.toFixed(2)}px, 0, 0) scaleX(${stretchX.toFixed(4)}) scaleY(${compressY.toFixed(4)})`;
        } else {
          trackRef.current.style.removeProperty('transform');
        }
      }
      if (detents > 1) {
        for (let i = 0; i < detents; i++) {
          const tickEl = tickRefs.current[i];
          if (!tickEl) continue;
          const tickRatio = (i + 1) / detents;
          const lit = safeRatio >= tickRatio - 0.02;
          tickEl.dataset.lit = lit ? 'true' : 'false';
        }
      }
    },
    [detents, minCapPx, safeMax, safeMin, variant],
  );

  const propRatioRef = useRef(propRatio);
  propRatioRef.current = propRatio;
  const valueRef = useRef(safeValue);
  valueRef.current = safeValue;

  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const syncGeometry = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        trackMetricsRef.current = { left: rect.left, width: rect.width, height: rect.height };
        const canvas = canvasRef.current;
        if (canvas) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const targetW = Math.round(Math.max(1, Math.round(rect.width + CANVAS_PAD_X * 2)) * dpr);
          const targetH = Math.round(Math.max(1, Math.round(rect.height + CANVAS_PAD_Y * 2)) * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }
          if (!ctx2dRef.current) {
            ctx2dRef.current = canvas.getContext('2d');
          }
        }
      }
      getSparkSprite(rgbRef.current);
      getRingSprite(rgbRef.current);
      if (!isDraggingRef.current) {
        applyVisuals(propRatioRef.current, 0, valueRef.current, false);
      }
    };
    syncGeometry();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(syncGeometry);
    ro.observe(el);
    return () => ro.disconnect();
  }, [applyVisuals]);

  useEffect(() => {
    if (!isDraggingRef.current) {
      applyVisuals(propRatio, 0, safeValue, false);
    }
  }, [applyVisuals, propRatio, safeValue]);

  useEffect(() => {
    return () => {
      if (scrubRafRef.current) window.cancelAnimationFrame(scrubRafRef.current);
      if (fxRafRef.current) window.cancelAnimationFrame(fxRafRef.current);
    };
  }, []);

  const ensureFxLoop = useCallback(() => {
    if (fxRafRef.current || typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let lastTs = performance.now();

    const stepFx = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      const canvas = canvasRef.current;
      if (!canvas) {
        fxRafRef.current = 0;
        return;
      }

      const { width: trackW, height: trackH } = trackMetricsRef.current;
      const cw = Math.max(1, Math.round(trackW + CANVAS_PAD_X * 2));
      const ch = Math.max(1, Math.round(trackH + CANVAS_PAD_Y * 2));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr);
        canvas.height = Math.round(ch * dpr);
      }

      const ctx = ctx2dRef.current ?? canvas.getContext('2d');
      if (!ctx) {
        fxRafRef.current = 0;
        return;
      }
      ctx2dRef.current = ctx;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = 'lighter';

      const sparkStamp = getSparkSprite(rgbRef.current);
      const ringStamp = getRingSprite(rgbRef.current);

      const nextRipples: BoundaryRipple[] = [];
      for (const rp of ripplesRef.current) {
        rp.life += dt;
        if (rp.life >= rp.maxLife) continue;
        const p = rp.life / rp.maxLife;
        const ease = 1 - (1 - p) ** 3;
        const currR = rp.r + (rp.maxR - rp.r) * ease;
        const alpha = (1 - p) * 0.72;

        if (ringStamp && alpha > 0.01) {
          ctx.globalAlpha = alpha;
          ctx.drawImage(ringStamp, rp.x - currR, rp.y - currR, currR * 2, currR * 2);
        }

        nextRipples.push(rp);
      }
      ripplesRef.current = nextRipples;

      const nextParticles: WakeParticle[] = [];
      const drag = Math.exp(-3.6 * dt);
      for (const pt of particlesRef.current) {
        pt.life += dt;
        if (pt.life >= pt.maxLife) continue;

        pt.vx *= drag;
        pt.vy *= drag;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;

        const p = pt.life / pt.maxLife;
        const fade = p < 0.18 ? p / 0.18 : 1 - (p - 0.18) / 0.82;
        const twinkle = 0.74 + 0.26 * Math.sin(now * 0.02 + pt.x);
        const alpha = Math.max(0, fade * twinkle * 0.92);
        const drawDiameter = pt.r * (1 - p * 0.35) * 6.2;

        if (sparkStamp && alpha > 0.01) {
          ctx.globalAlpha = alpha;
          ctx.drawImage(
            sparkStamp,
            pt.x - drawDiameter / 2,
            pt.y - drawDiameter / 2,
            drawDiameter,
            drawDiameter,
          );
        }

        nextParticles.push(pt);
      }
      ctx.globalAlpha = 1;
      particlesRef.current = nextParticles;

      if (nextParticles.length > 0 || nextRipples.length > 0) {
        fxRafRef.current = window.requestAnimationFrame(stepFx);
      } else {
        ctx.clearRect(0, 0, cw, ch);
        fxRafRef.current = 0;
      }
    };

    fxRafRef.current = window.requestAnimationFrame(stepFx);
  }, []);

  const emitWake = useCallback(
    (tipXLocal: number, trackHeight: number, velocityX: number, burst = false) => {
      if (!fxOnRef.current) return;
      if (
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }

      const cx = tipXLocal + CANVAS_PAD_X;
      const cy = trackHeight / 2 + CANVAS_PAD_Y;

      if (burst) {
        ripplesRef.current.push({
          x: cx,
          y: cy,
          r: 8,
          maxR: 28,
          life: 0,
          maxLife: 0.44,
        });
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
          const spd = 28 + Math.random() * 36;
          particlesRef.current.push({
            x: cx + Math.cos(ang) * 4,
            y: cy + Math.sin(ang) * 4,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r: 1.1 + Math.random() * 1.25,
            life: 0,
            maxLife: 0.42 + Math.random() * 0.24,
            hueMix: Math.random(),
          });
        }
        ensureFxLoop();
        return;
      }

      const speed = Math.abs(velocityX);
      const count = Math.min(4, Math.max(1, Math.round(speed / 3.5)));
      const dir = velocityX === 0 ? -1 : -Math.sign(velocityX);

      for (let i = 0; i < count; i++) {
        particlesRef.current.push({
          x: cx + (Math.random() - 0.5) * 5,
          y: cy + (Math.random() - 0.5) * (trackHeight * 0.54),
          vx: dir * (16 + Math.random() * Math.min(60, speed * 2.1)) + (Math.random() - 0.5) * 14,
          vy: (Math.random() - 0.5) * 26,
          r: 0.95 + Math.random() * 1.4,
          life: 0,
          maxLife: 0.36 + Math.random() * 0.3,
          hueMix: Math.random(),
        });
      }

      if (particlesRef.current.length > 48) {
        particlesRef.current.splice(0, particlesRef.current.length - 48);
      }
      ensureFxLoop();
    },
    [ensureFxLoop],
  );

  const quantize = useCallback(
    (clampedRatio: number) => {
      if (span <= 0) return safeMin;
      const rawVal = safeMin + clampedRatio * span;
      if (!Number.isFinite(step) || step <= 0) {
        const precision = Math.min(20, Math.max(getStepPrecision(span), 2));
        return Number(Math.max(safeMin, Math.min(safeMax, rawVal)).toFixed(precision));
      }
      const stepped = Math.round((rawVal - safeMin) / step) * step + safeMin;
      const precision = Math.min(20, Math.max(getStepPrecision(step), step < 1 ? 2 : 0));
      return Number(Math.max(safeMin, Math.min(safeMax, stepped)).toFixed(precision));
    },
    [safeMax, safeMin, span, step],
  );

  const scheduleEmit = useCallback(
    (nextVal: number, continuousVal: number) => {
      pendingValueRef.current = nextVal;
      pendingContinuousRef.current = continuousVal;
      if (scrubRafRef.current) return;
      scrubRafRef.current = window.requestAnimationFrame(() => {
        scrubRafRef.current = 0;
        const latestContinuous = pendingContinuousRef.current;
        const latestQuantized = pendingValueRef.current;
        if (onScrub && latestContinuous !== null) {
          onScrub(latestContinuous);
        } else if (latestQuantized !== null) {
          onChange(latestQuantized);
        }
      });
    },
    [onChange, onScrub],
  );

  const updateFromClientX = useCallback(
    (clientX: number, isInitialPress = false) => {
      const { left, width, height } = trackMetricsRef.current;
      if (width <= 0) return;

      const halfCap = minCapPx / 2;
      const travel = Math.max(1, width - minCapPx);
      const raw = (clientX - left - halfCap) / travel;
      const overshoot =
        raw < 0 ? -Math.tanh(Math.abs(raw) * 2.2) : raw > 1 ? Math.tanh((raw - 1) * 2.2) : 0;

      const clamped = span > 0 ? Math.max(0, Math.min(1, raw)) : 0;
      const continuousVal = safeMin + clamped * span;
      const quantized = quantize(clamped);

      applyVisuals(clamped, overshoot, quantized, true);

      const tipX = minCapPx + (width - minCapPx) * clamped - 5;
      const prevX = lastTipXRef.current;
      lastTipXRef.current = tipX;
      const now = performance.now();

      if (isInitialPress) {
        emitWake(tipX, height, 0, true);
      } else if (prevX !== null) {
        const delta = tipX - prevX;
        if (Math.abs(delta) > 1.2) {
          emitWake(tipX, height, delta, false);
        } else if (now - lastAmbientSpawnRef.current > 80) {
          lastAmbientSpawnRef.current = now;
          emitWake(tipX, height, 0, false);
        }
      }

      if (clamped <= 0.005 && lastBoundaryRef.current !== 'min') {
        lastBoundaryRef.current = 'min';
        emitWake(minCapPx / 2, height, -12, true);
      } else if (clamped >= 0.995 && lastBoundaryRef.current !== 'max') {
        lastBoundaryRef.current = 'max';
        emitWake(width - 8, height, 12, true);
      } else if (clamped > 0.03 && clamped < 0.97) {
        lastBoundaryRef.current = 'none';
      }

      scheduleEmit(quantized, continuousVal);
    },
    [applyVisuals, emitWake, minCapPx, quantize, safeMin, scheduleEmit, span],
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.pointerType === 'mouse') {
      e.preventDefault();
    }
    const el = trackRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        trackMetricsRef.current = { left: rect.left, width: rect.width, height: rect.height };
      }
    }
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic PointerEvent capture errors
    }
    lastTipXRef.current = null;
    isDraggingRef.current = true;
    syncInteractionChrome();
    updateFromClientX(e.clientX, true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || disabled) return;
    updateFromClientX(e.clientX, false);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture?.(e.pointerId);
      }
    } catch {
      // Ignore synthetic PointerEvent capture errors
    }
    if (scrubRafRef.current) {
      window.cancelAnimationFrame(scrubRafRef.current);
      scrubRafRef.current = 0;
    }
    isDraggingRef.current = false;
    syncInteractionChrome();
    const finalVal = pendingValueRef.current;
    pendingValueRef.current = null;
    pendingContinuousRef.current = null;
    if (finalVal !== null) {
      const finalRatio = span > 0 ? Math.max(0, Math.min(1, (finalVal - safeMin) / span)) : 0;
      applyVisuals(finalRatio, 0, finalVal, false);
      onChange(finalVal);
    } else {
      applyVisuals(propRatio, 0, safeValue, false);
    }
    lastTipXRef.current = null;
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const effectiveStep =
      Number.isFinite(step) && step > 0 ? step : span > 0 ? Math.max(span / 20, 1e-6) : 0;
    const precision = Math.min(
      20,
      Math.max(getStepPrecision(effectiveStep), effectiveStep < 1 ? 2 : 0),
    );
    let next = safeValue;
    if (span <= 0) {
      if (
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowDown' ||
        e.key === 'PageUp' ||
        e.key === 'PageDown' ||
        e.key === 'Home' ||
        e.key === 'End'
      ) {
        e.preventDefault();
        onChange(safeMin);
      }
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      next = Math.min(safeMax, Number((safeValue + effectiveStep).toFixed(precision)));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      next = Math.max(safeMin, Number((safeValue - effectiveStep).toFixed(precision)));
    } else if (e.key === 'PageUp') {
      next = Math.min(safeMax, Number((safeValue + effectiveStep * 10).toFixed(precision)));
    } else if (e.key === 'PageDown') {
      next = Math.max(safeMin, Number((safeValue - effectiveStep * 10).toFixed(precision)));
    } else if (e.key === 'Home') {
      next = safeMin;
    } else if (e.key === 'End') {
      next = safeMax;
    } else {
      return;
    }
    e.preventDefault();
    onChange(next);
  };

  return (
    <div className={cn('ol-kinetic-slider relative flex flex-col gap-2 select-none', className)}>
      <div className="flex items-center justify-between px-0.5 text-[11px]">
        <span className="font-medium text-fg">{label}</span>
        <span
          ref={readoutRef}
          className="ol-kinetic-readout block h-5 w-11 rounded-full px-1.5 text-right font-mono text-[11px] leading-5 font-semibold tabular-nums transition-[color,background-color,transform] duration-200"
        >
          {formatValue(safeValue)}
        </span>
      </div>

      <div
        id={id}
        ref={trackRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={safeMin}
        aria-valuemax={safeMax}
        aria-valuenow={safeValue}
        aria-valuetext={formatValue(safeValue)}
        aria-disabled={disabled || undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerEnter={() => {
          if (disabled) return;
          isHoveredRef.current = true;
          syncInteractionChrome();
        }}
        onPointerLeave={() => {
          isHoveredRef.current = false;
          syncInteractionChrome();
        }}
        onKeyDown={handleKeyDown}
        className={cn(
          'ol-kinetic-track relative flex touch-none items-center rounded-full will-change-transform',
          variant === 'capsule' ? 'h-8' : 'h-7',
          disabled ? 'cursor-not-allowed opacity-50' : 'cursor-grab',
        )}
      >
        <div className="ol-kinetic-well relative h-full w-full overflow-hidden rounded-full">
          <span
            ref={spotFloorRef}
            aria-hidden="true"
            className="ol-kinetic-spot pointer-events-none absolute top-0 left-0 h-full w-[104px] will-change-transform transition-opacity duration-200"
          />

          {detents > 1 && (
            <div
              className="pointer-events-none absolute top-1/2 right-4 left-9 flex -translate-y-1/2 items-center justify-between"
              aria-hidden="true"
            >
              {Array.from({ length: detents }, (_, idx) => {
                const tickRatio = (idx + 1) / detents;
                return (
                  <span
                    key={`tick-${tickRatio.toFixed(3)}`}
                    ref={(el) => {
                      tickRefs.current[idx] = el;
                    }}
                    className="ol-kinetic-tick size-1 rounded-full"
                  />
                );
              })}
            </div>
          )}

          <div
            ref={fillRef}
            className="ol-kinetic-fill pointer-events-none relative flex h-full w-full items-center justify-end overflow-hidden rounded-full pr-2 will-change-transform"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 top-0 h-[1px] rounded-full bg-white/50"
            />
            <span
              ref={bloomRef}
              aria-hidden="true"
              className="ol-kinetic-bloom pointer-events-none absolute top-1/2 right-0 size-10 -translate-y-1/2 rounded-full transition-opacity duration-200"
            />
            <span
              ref={gripRef}
              className="ol-kinetic-grip relative z-10 h-3.5 w-[3px] rounded-full bg-white/95 transition-transform duration-150"
            />
          </div>

          {icon && (
            <span className="pointer-events-none absolute top-0 left-0 flex size-8 items-center justify-center text-white drop-shadow-xs">
              {icon}
            </span>
          )}
        </div>

        <span
          ref={ringRef}
          aria-hidden="true"
          className="ol-kinetic-ring pointer-events-none absolute inset-0 z-10 rounded-full border transition-colors duration-200"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-3 -inset-y-3.5 z-20"
        >
          <canvas ref={canvasRef} className="block h-full w-full" />
        </div>
      </div>
    </div>
  );
}
