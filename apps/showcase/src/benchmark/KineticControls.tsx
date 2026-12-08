import type { LucideIcon } from 'lucide-react';
import {
  type KeyboardEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

/* ============================================================================
 * 1. KINETIC LIQUID SLIDER — 0-LAYOUT GPU + HARMONYOS PARTICLE ENGINE
 *    - 0 React re-renders & 0 Layout reflows during pointer drag (pure translate3d fill)
 *    - Zero-idle-cost HiDPI Canvas starlight particle wake emitted from leading tip
 *    - Boundary touchdown optical ripple halo + micro-spark burst at 0% / 100%
 *    - GPU-composited thumb spotlight (translate3d glow, zero gradient-string repaint)
 *    - Exact 32×32 far-left icon safe-zone clearance (zero collision at 0%)
 * ============================================================================ */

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

/** Pre-baked 24×24 HarmonyOS radial spark sprite (shared across all sliders => 0 mid-drag allocations) */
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

/** Pre-baked 64×64 optical shockwave ring sprite (replaces ctx.stroke() to avoid Metal path-stroke stall) */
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
  gradient = 'linear-gradient(90deg, var(--bm-accent), var(--bm-accent-bright))',
  glowColor = 'var(--bm-accent)',
  particleRgb = [104, 176, 255],
  effectsEnabled = true,
  detents = 5,
  variant = 'capsule',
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
  const glowRef = useRef(glowColor);
  glowRef.current = glowColor;

  // Pure imperative press/hover state styling (ZERO React setState re-renders on hover/press/release!)
  const syncInteractionChrome = useCallback(() => {
    const isDrag = isDraggingRef.current;
    const isHov = isHoveredRef.current;
    const glow = glowRef.current;

    if (readoutRef.current) {
      readoutRef.current.style.color = isDrag ? 'var(--bm-accent-ink)' : 'var(--bm-fg-muted)';
      readoutRef.current.style.backgroundColor = isDrag
        ? 'color-mix(in srgb, var(--bm-accent) 18%, transparent)'
        : 'transparent';
      readoutRef.current.style.transform = isDrag ? 'scale(1.06)' : 'scale(1)';
    }
    if (trackRef.current) {
      trackRef.current.style.transition = isDrag
        ? 'none'
        : 'transform 420ms cubic-bezier(0.22, 1.35, 0.36, 1)';
      trackRef.current.style.cursor = isDrag ? 'grabbing' : 'grab';
    }
    if (fillRef.current) {
      fillRef.current.style.transition = isDrag
        ? 'none'
        : 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)';
    }
    if (spotFloorRef.current) {
      spotFloorRef.current.style.opacity = isDrag ? '0.8' : isHov ? '0.34' : '0';
    }
    if (bloomRef.current) {
      bloomRef.current.style.opacity = isDrag ? '0.94' : isHov ? '0.48' : '0.22';
    }
    if (gripRef.current) {
      gripRef.current.style.transform = isDrag ? 'scaleY(1.18)' : 'scaleY(0.88)';
    }
    if (ringRef.current) {
      ringRef.current.style.borderColor = isDrag
        ? `color-mix(in srgb, ${glow} 64%, #ffffff 24%)`
        : isHov
          ? `color-mix(in srgb, ${glow} 32%, transparent)`
          : 'rgba(255, 255, 255, 0.09)';
    }
  }, []);

  const minCapPx = variant === 'capsule' ? 32 : 20;
  const propRatio = Math.max(0, Math.min(1, (value - min) / (max - min)));

  // Pure GPU visual update (ZERO layout, ZERO React setState)
  const applyVisuals = useCallback(
    (ratio: number, overshoot: number, quantizedVal: number, isActive: boolean) => {
      const { width: trackW } = trackMetricsRef.current;
      const travel = Math.max(1, trackW - minCapPx);
      const offsetPx = -(1 - ratio) * travel;
      const tipX = minCapPx + travel * ratio;

      if (fillRef.current) {
        fillRef.current.style.transform = `translate3d(${offsetPx.toFixed(2)}px, 0, 0)`;
      }
      if (gripRef.current) {
        const gripOpacity =
          variant === 'capsule' ? Math.max(0, Math.min(0.94, (ratio - 0.16) / 0.16)) : 0.94;
        gripRef.current.style.opacity = gripOpacity.toFixed(3);
      }
      if (spotFloorRef.current) {
        spotFloorRef.current.style.transform = `translate3d(${(tipX - 52).toFixed(1)}px, 0, 0)`;
      }
      setTextFast(readoutRef.current, formatRef.current(quantizedVal));
      if (trackRef.current) {
        if (isActive) {
          const stretchX = 1 + Math.abs(overshoot) * 0.048;
          const compressY = 1.09 - Math.abs(overshoot) * 0.065;
          const shiftX = overshoot * 7;
          trackRef.current.style.transform = `translate3d(${shiftX.toFixed(2)}px, 0, 0) scaleX(${stretchX.toFixed(4)}) scaleY(${compressY.toFixed(4)})`;
        } else {
          trackRef.current.style.transform = 'translate3d(0, 0, 0) scaleX(1) scaleY(1)';
        }
      }
      if (detents > 1) {
        for (let i = 0; i < detents; i++) {
          const tickEl = tickRefs.current[i];
          if (!tickEl) continue;
          const tickRatio = (i + 1) / detents;
          const lit = ratio >= tickRatio - 0.02;
          tickEl.style.opacity = lit ? '0.72' : '0.26';
          tickEl.style.backgroundColor = lit ? 'rgba(255,255,255,0.58)' : 'var(--bm-fg-subtle)';
        }
      }
    },
    [detents, minCapPx, variant],
  );

  const propRatioRef = useRef(propRatio);
  propRatioRef.current = propRatio;
  const valueRef = useRef(value);
  valueRef.current = value;

  // Measure track geometry + pre-size particle canvas ONCE on mount/resize (ZERO getBoundingClientRect on value change!)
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
      if (!isDraggingRef.current) {
        applyVisuals(propRatioRef.current, 0, valueRef.current, false);
      }
    };
    syncGeometry();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncGeometry) : null;
    ro?.observe(el);
    // Warm up offscreen sprites + Metal Canvas2D backing store in a post-paint rAF
    const warmRaf = window.requestAnimationFrame(() => {
      const spark = getSparkSprite(rgbRef.current);
      getRingSprite(rgbRef.current);
      const ctx = ctx2dRef.current;
      if (ctx && spark) {
        ctx.save();
        ctx.globalAlpha = 0.01;
        ctx.drawImage(spark, 0, 0, 1, 1);
        ctx.clearRect(0, 0, 2, 2);
        ctx.restore();
      }
    });
    return () => {
      window.cancelAnimationFrame(warmRaf);
      ro?.disconnect();
    };
  }, [applyVisuals]);

  // Sync resting visual position on controlled prop changes using cached metrics (ZERO ForcedStyleAndLayout!)
  useEffect(() => {
    if (!isDraggingRef.current) {
      applyVisuals(propRatio, 0, value, false);
    }
  }, [applyVisuals, propRatio, value]);

  useEffect(() => {
    return () => {
      if (scrubRafRef.current) window.cancelAnimationFrame(scrubRafRef.current);
      if (fxRafRef.current) window.cancelAnimationFrame(fxRafRef.current);
    };
  }, []);

  // Zero-idle-cost HiDPI particle wake & boundary impact ripple renderer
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
      const rawVal = min + clampedRatio * (max - min);
      const stepped = Math.round(rawVal / step) * step;
      const precision = step < 0.05 ? 2 : step < 1 ? 2 : 0;
      return Number(Math.max(min, Math.min(max, stepped)).toFixed(precision));
    },
    [max, min, step],
  );

  const scheduleEmit = useCallback(
    (nextVal: number, continuousVal: number) => {
      pendingValueRef.current = nextVal;
      if (scrubRafRef.current) return;
      scrubRafRef.current = window.requestAnimationFrame(() => {
        scrubRafRef.current = 0;
        if (onScrub) {
          onScrub(continuousVal);
        } else if (pendingValueRef.current !== null) {
          onChange(pendingValueRef.current);
        }
      });
    },
    [onChange, onScrub],
  );

  const updateFromClientX = useCallback(
    (clientX: number, isInitialPress = false) => {
      const { left, width, height } = trackMetricsRef.current;
      if (width <= 0) return;

      // Concentric thumb-cap 1:1 mapping: leading rounded cap center stays 0.00px locked to cursor!
      const halfCap = minCapPx / 2;
      const travel = Math.max(1, width - minCapPx);
      const raw = (clientX - left - halfCap) / travel;
      const overshoot =
        raw < 0 ? -Math.tanh(Math.abs(raw) * 2.2) : raw > 1 ? Math.tanh((raw - 1) * 2.2) : 0;

      const clamped = Math.max(0, Math.min(1, raw));
      const continuousVal = min + clamped * (max - min);
      const quantized = quantize(clamped);

      // Direct GPU visual update — ZERO React re-renders & ZERO Layout reflow!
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
    [applyVisuals, emitWake, max, min, minCapPx, quantize, scheduleEmit],
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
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
    e.currentTarget.setPointerCapture(e.pointerId);
    lastTipXRef.current = null;
    isDraggingRef.current = true;
    syncInteractionChrome();
    updateFromClientX(e.clientX, true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    updateFromClientX(e.clientX, false);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (scrubRafRef.current) {
      window.cancelAnimationFrame(scrubRafRef.current);
      scrubRafRef.current = 0;
    }
    isDraggingRef.current = false;
    syncInteractionChrome();
    const finalVal = pendingValueRef.current;
    pendingValueRef.current = null;
    if (finalVal !== null) {
      const finalRatio = Math.max(0, Math.min(1, (finalVal - min) / (max - min)));
      applyVisuals(finalRatio, 0, finalVal, false);
      onChange(finalVal);
    } else {
      applyVisuals(propRatio, 0, value, false);
    }
    lastTipXRef.current = null;
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    let next = value;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      next = Math.min(max, Number((value + step).toFixed(2)));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      next = Math.max(min, Number((value - step).toFixed(2)));
    } else if (e.key === 'Home') {
      next = min;
    } else if (e.key === 'End') {
      next = max;
    } else {
      return;
    }
    e.preventDefault();
    onChange(next);
  };

  return (
    <div className="relative flex flex-col gap-2 select-none" style={{ contain: 'layout style' }}>
      {/* Header with In-Place Luminous Telemetry Readout (contain: strict => 0 parent layout on scrub) */}
      <div className="flex items-center justify-between px-0.5 text-[11px]">
        <span className="font-medium text-[var(--bm-fg)]">{label}</span>
        <span
          ref={readoutRef}
          className="block h-5 w-11 rounded-full px-1.5 text-right font-mono text-[11px] leading-5 font-semibold tabular-nums transition-all duration-200"
          style={{
            contain: 'strict',
            color: 'var(--bm-fg-muted)',
            backgroundColor: 'transparent',
            transform: 'scale(1)',
          }}
        >
          {formatValue(value)}
        </span>
      </div>

      {/* Interactive Pointer-Captured 0-Layout GPU Track */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={formatValue(value)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerEnter={() => {
          isHoveredRef.current = true;
          syncInteractionChrome();
        }}
        onPointerLeave={() => {
          isHoveredRef.current = false;
          syncInteractionChrome();
        }}
        onKeyDown={handleKeyDown}
        className={`bm-kinetic-track relative flex touch-none items-center rounded-full cursor-grab will-change-transform ${
          variant === 'capsule' ? 'h-8' : 'h-7'
        }`}
        style={{
          transition: 'transform 420ms cubic-bezier(0.22, 1.35, 0.36, 1)',
        }}
      >
        {/* Recessed Track Well (0 box-shadow inside overflow-hidden rounded-full => 0 Metal stall!) */}
        <div
          className="relative h-full w-full overflow-hidden rounded-full"
          style={{
            backgroundColor: 'var(--bm-slider-track-bg)',
          }}
        >
          {/* GPU-Composited Moving Thumb Spotlight Wash (pure translate3d, zero gradient repaint) */}
          <span
            ref={spotFloorRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 h-full w-[104px] will-change-transform transition-opacity duration-200"
            style={{
              opacity: 0,
              background: `radial-gradient(ellipse at center, color-mix(in srgb, ${glowColor} 64%, #ffffff 18%) 0%, transparent 72%)`,
            }}
          />

          {/* Subtle Precision Optical Tick Detents */}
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
                    className="size-1 rounded-full"
                    style={{
                      backgroundColor: 'var(--bm-fg-subtle)',
                      opacity: 0.26,
                    }}
                  />
                );
              })}
            </div>
          )}

          {/* 0-Layout GPU Liquid Fill Bar (fixed w-full translated via translate3d, 0 box-shadow!) */}
          <div
            ref={fillRef}
            className="pointer-events-none relative flex h-full w-full items-center justify-end overflow-hidden rounded-full pr-2 will-change-transform"
            style={{
              background: gradient,
              transition: 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Top 1px Optical Meniscus Highlight */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 top-0 h-[1px] rounded-full bg-white/50"
            />
            {/* Radiant Leading-Edge Core Bloom (pure GPU opacity, zero box-shadow stall) */}
            <span
              ref={bloomRef}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-0 size-10 -translate-y-1/2 rounded-full transition-opacity duration-200"
              style={{
                opacity: 0.22,
                background: 'radial-gradient(circle, rgba(255,255,255,0.92) 0%, transparent 70%)',
              }}
            />

            {/* Inner Liquid Specular Meniscus Grip Bar (0-blur, pure GPU scaleY) */}
            <span
              ref={gripRef}
              className="relative z-10 h-3.5 w-[3px] rounded-full bg-white/95 transition-transform duration-150"
              style={{
                transform: 'scaleY(0.88)',
              }}
            />
          </div>

          {/* Left Icon — centered dead-on inside exact 32×32 minimum circular cap */}
          {icon && (
            <span className="pointer-events-none absolute top-0 left-0 flex size-8 items-center justify-center text-white drop-shadow-xs">
              {icon}
            </span>
          )}
        </div>

        {/* Crisp Hairline Contour Ring Overlay (outside overflow-hidden => 0px inset & 0 box-shadow stall!) */}
        <span
          ref={ringRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 rounded-full border transition-colors duration-200"
          style={{
            borderColor: 'rgba(255, 255, 255, 0.09)',
          }}
        />

        {/* Zero-Idle-Cost HiDPI HarmonyOS Starlight Particle & Ripple Canvas Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-20"
          style={{
            left: `-${CANVAS_PAD_X}px`,
            right: `-${CANVAS_PAD_X}px`,
            top: `-${CANVAS_PAD_Y}px`,
            bottom: `-${CANVAS_PAD_Y}px`,
          }}
        >
          <canvas ref={canvasRef} className="block h-full w-full" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. SLIDING GLASS TABS (Optically Centered Embedded Jewel Pill)
 * ============================================================================ */

export interface SlidingTabOption<T extends string> {
  value: T;
  label: string;
  tone?: 'accent' | 'danger';
}

interface SlidingGlassTabsProps<T extends string> {
  options: readonly SlidingTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}

export function SlidingGlassTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: SlidingGlassTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [pill, setPill] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    ready: boolean;
  }>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
  });
  const [stretching, setStretching] = useState(false);

  const activeOption = options.find((o) => o.value === value);
  const isDanger = activeOption?.tone === 'danger';
  const labelsSig = options.map((o) => o.label).join('|');

  const measure = useCallback(() => {
    void labelsSig;
    const btn = btnRefs.current.get(value);
    if (!btn) return;
    setPill({
      left: btn.offsetLeft,
      top: btn.offsetTop,
      width: btn.offsetWidth,
      height: btn.offsetHeight,
      ready: true,
    });
  }, [value, labelsSig]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(container);
    return () => ro.disconnect();
  }, [measure]);

  const handleSelect = (next: T) => {
    if (next === value) return;
    setStretching(true);
    onChange(next);
    window.setTimeout(() => setStretching(false), 200);
  };

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className="bm-well-segmented relative inline-flex items-center gap-0.5 rounded-full p-1"
    >
      <span
        aria-hidden="true"
        data-tone={isDanger ? 'danger' : 'accent'}
        className="bm-seg-pill pointer-events-none absolute rounded-full"
        style={{
          left: `${pill.left}px`,
          top: `${pill.top}px`,
          width: `${pill.width}px`,
          height: `${pill.height}px`,
          opacity: pill.ready ? 1 : 0,
          transform: stretching ? 'scaleX(1.06) scaleY(0.95)' : 'scaleX(1) scaleY(1)',
          transition:
            'left 360ms cubic-bezier(0.22, 1.2, 0.36, 1), width 320ms cubic-bezier(0.22, 1.16, 0.36, 1), transform 200ms cubic-bezier(0.22, 1.26, 0.36, 1)',
        }}
      />

      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              if (el) btnRefs.current.set(opt.value, el);
              else btnRefs.current.delete(opt.value);
            }}
            type="button"
            role="tab"
            aria-selected={active}
            data-tone={opt.tone ?? 'accent'}
            onPointerDown={(e) => {
              if (e.pointerType === 'mouse') e.preventDefault();
            }}
            onClick={() => handleSelect(opt.value)}
            className={`relative z-10 inline-flex h-8 items-center justify-center rounded-full px-3.5 text-xs leading-none font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer ${
              active ? 'bm-seg-tab-active' : 'text-[var(--bm-fg-muted)] hover:text-[var(--bm-fg)]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/* ============================================================================
 * 3. MICRO-SWITCH GLASS CHIP (Zero Layout-Shift Boolean Control)
 * ============================================================================ */

interface MicroSwitchChipProps {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

export function MicroSwitchChip({ label, checked, onChange }: MicroSwitchChipProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse') e.preventDefault();
      }}
      onClick={() => onChange(!checked)}
      className="bm-well-segmented inline-flex h-10 items-center gap-2.5 rounded-full pr-2.5 pl-3.5 text-xs font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer"
      style={{
        borderColor: checked
          ? 'color-mix(in srgb, var(--bm-accent-bright) 48%, transparent)'
          : undefined,
        color: checked ? 'var(--bm-fg)' : 'var(--bm-fg-muted)',
      }}
    >
      <span className="leading-none">{label}</span>
      <span
        aria-hidden="true"
        className="relative inline-flex h-[18px] w-[32px] shrink-0 items-center rounded-full p-[2px] transition-all duration-300"
        style={{
          background: checked
            ? 'linear-gradient(90deg, var(--bm-accent), var(--bm-accent-bright))'
            : 'rgba(128, 138, 160, 0.28)',
          boxShadow: checked
            ? '0 0 12px -1px color-mix(in srgb, var(--bm-accent) 65%, transparent), inset 0 0 0 0.5px rgba(255,255,255,0.4)'
            : 'inset 0 1px 2px rgba(0,0,0,0.32)',
        }}
      >
        <span
          className="size-[14px] rounded-full bg-white shadow-xs transition-transform duration-300"
          style={{
            transform: checked ? 'translateX(14px)' : 'translateX(0px)',
            transitionTimingFunction: 'cubic-bezier(0.22, 1.32, 0.36, 1)',
          }}
        />
      </span>
    </button>
  );
}

/* ============================================================================
 * 4. MAGNETIC MACOS WAVE DOCK — ZERO-PHASE-LAG 120Hz PURE GPU ENVELOPE ENGINE
 *    - Enforces Zero-Lag Direct Manipulation Law:
 *      Separates smooth enter/exit blossom envelope (hoverEnvelope 0 <-> 1) from
 *      1:1 SYNCHRONOUS horizontal cursor wave tracking (0.00ms phase lag on fast swipes!)
 *    - Shared frosted tooltip locks 1:1 dead-center above the hovered icon crown
 *    - ZERO width mutations & ZERO offsetLeft reads inside pointermove/rAF => 0 CDP Layouts!
 * ============================================================================ */

export interface MagneticDockItem {
  id: string;
  icon: LucideIcon;
  label: string;
  gradFrom: string;
  gradVia: string;
  gradTo: string;
  glow: string;
}

interface MagneticDockProps {
  items: readonly MagneticDockItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

const DOCK_BASE_SIZE = 48;
const DOCK_GAP = 10;
const DOCK_PAD_X = 24;
const DOCK_REACH = 138;
const DOCK_MAX_BOOST = 0.44;
const DOCK_MAX_LIFT = 14;
const DOCK_PUSH_FACTOR = 26;

export function MagneticDock({ items, activeIndex, onSelect }: MagneticDockProps) {
  const dockRef = useRef<HTMLDivElement | null>(null);
  const iconRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const dotRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const tooltipTextRef = useRef<HTMLSpanElement | null>(null);

  const physicsRef = useRef({
    dockLeft: 0,
    dockWidth: items.length * DOCK_BASE_SIZE + (items.length - 1) * DOCK_GAP + DOCK_PAD_X * 2,
    rectDirty: true,
    pointerLocalX: null as number | null,
    lastActiveX: 0,
    hoverEnvelope: 0,
    bounceImpulses: items.map(() => 0),
    tooltipX: 0,
    tooltipY: -28,
    tooltipAlpha: 0,
    activeHoverIdx: -1,
    rafId: 0,
    lastTs: 0,
  });

  const itemsRef = useRef(items);
  itemsRef.current = items;

  const refreshDockRect = useCallback(() => {
    const dock = dockRef.current;
    if (!dock) return;
    const rect = dock.getBoundingClientRect();
    if (rect.width > 0) {
      physicsRef.current.dockLeft = rect.left;
      physicsRef.current.dockWidth = rect.width;
      physicsRef.current.rectDirty = false;
    }
  }, []);

  // Pure GPU synchronous wave renderer — evaluates exact cosine curve at live cursor X with 0px phase lag
  const renderDock = useCallback(() => {
    const p = physicsRef.current;
    const count = itemsRef.current.length;
    const totalRestSpan = count * DOCK_BASE_SIZE + (count - 1) * DOCK_GAP;
    const restOriginX = (p.dockWidth - totalRestSpan) / 2;
    const activeX = p.pointerLocalX ?? p.lastActiveX;
    const env = p.hoverEnvelope;

    const scales = new Array<number>(count);
    const lifts = new Array<number>(count);
    let nearestIdx = -1;
    let nearestDist = Number.POSITIVE_INFINITY;
    let totalExtra = 0;

    // Pass 1: exact zero-phase-lag cosine wave modulated by smooth enter/exit blossom envelope
    for (let i = 0; i < count; i++) {
      const restCenterX = restOriginX + i * (DOCK_BASE_SIZE + DOCK_GAP) + DOCK_BASE_SIZE / 2;
      let curve = 0;

      if (env > 0.0005 || p.pointerLocalX !== null) {
        const dist = Math.abs(activeX - restCenterX);
        if (dist < nearestDist) {
          nearestDist = dist;
          nearestIdx = i;
        }
        if (dist < DOCK_REACH) {
          const wave = Math.cos((dist / DOCK_REACH) * (Math.PI / 2));
          curve = wave * wave;
        }
      }

      const s = 1 + curve * DOCK_MAX_BOOST * env;
      const lift = -curve * DOCK_MAX_LIFT * env;
      scales[i] = s;
      lifts[i] = lift;
      totalExtra += (s - 1) * DOCK_PUSH_FACTOR;
    }

    // Pass 2: pure GPU translate3d + scale outward parting (ZERO width mutation, ZERO layout!)
    let cumBefore = 0;
    let activeTooltipTargetX = p.tooltipX;

    for (let i = 0; i < count; i++) {
      const s = scales[i];
      const extra = (s - 1) * DOCK_PUSH_FACTOR;
      const pushX = cumBefore + extra / 2 - totalExtra / 2;
      cumBefore += extra;

      const y = lifts[i] - p.bounceImpulses[i];
      const iconEl = iconRefs.current[i];
      const dotEl = dotRefs.current[i];

      if (iconEl) {
        iconEl.style.transform = `translate3d(${pushX.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
      }
      if (dotEl) {
        dotEl.style.transform = `translate3d(${pushX.toFixed(2)}px, 0, 0)`;
      }

      if (i === nearestIdx) {
        const restCenterX = restOriginX + i * (DOCK_BASE_SIZE + DOCK_GAP) + DOCK_BASE_SIZE / 2;
        activeTooltipTargetX = restCenterX + pushX;
      }
    }

    // Shared frosted tooltip locks 1:1 dead-center above the hovered icon crown (0px horizontal chase lag!)
    const showTooltip = p.pointerLocalX !== null && nearestIdx >= 0 && nearestDist < 54;
    if (showTooltip && nearestIdx !== p.activeHoverIdx) {
      p.activeHoverIdx = nearestIdx;
      const lbl = itemsRef.current[nearestIdx]?.label;
      if (lbl) {
        setTextFast(tooltipTextRef.current, lbl);
      }
    } else if (!showTooltip) {
      p.activeHoverIdx = -1;
    }

    if (showTooltip && nearestIdx >= 0) {
      const scaleRise = (scales[nearestIdx] - 1) * DOCK_BASE_SIZE;
      p.tooltipX = activeTooltipTargetX;
      p.tooltipY = lifts[nearestIdx] - scaleRise - 28;
    }

    const tipEl = tooltipRef.current;
    if (tipEl) {
      const tipScale = 0.92 + p.tooltipAlpha * 0.08;
      tipEl.style.opacity = p.tooltipAlpha.toFixed(3);
      tipEl.style.transform = `translate3d(${p.tooltipX.toFixed(1)}px, ${p.tooltipY.toFixed(1)}px, 0) translateX(-50%) scale(${tipScale.toFixed(3)})`;
    }

    return { showTooltip };
  }, []);

  const startLoop = useCallback(() => {
    const p = physicsRef.current;
    if (p.rafId || typeof window === 'undefined') return;
    p.lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - p.lastTs) / 1000));
      p.lastTs = now;

      const targetEnv = p.pointerLocalX !== null ? 1 : 0;
      const envRate = targetEnv > p.hoverEnvelope ? 30 : 16;
      p.hoverEnvelope += (targetEnv - p.hoverEnvelope) * (1 - Math.exp(-envRate * dt));
      if (Math.abs(targetEnv - p.hoverEnvelope) < 0.002) {
        p.hoverEnvelope = targetEnv;
      }

      let hasBounce = false;
      const bounceDecay = Math.exp(-9.5 * dt);
      for (let i = 0; i < p.bounceImpulses.length; i++) {
        if (p.bounceImpulses[i] !== 0) {
          p.bounceImpulses[i] *= bounceDecay;
          if (Math.abs(p.bounceImpulses[i]) < 0.08) {
            p.bounceImpulses[i] = 0;
          } else {
            hasBounce = true;
          }
        }
      }

      const { showTooltip } = renderDock();
      const targetAlpha = showTooltip ? 1 : 0;
      const alphaSmooth = 1 - Math.exp(-32 * dt);
      p.tooltipAlpha += (targetAlpha - p.tooltipAlpha) * alphaSmooth;
      if (Math.abs(targetAlpha - p.tooltipAlpha) < 0.005) {
        p.tooltipAlpha = targetAlpha;
      }

      const tipEl = tooltipRef.current;
      if (tipEl) {
        const tipScale = 0.92 + p.tooltipAlpha * 0.08;
        tipEl.style.opacity = p.tooltipAlpha.toFixed(3);
        tipEl.style.transform = `translate3d(${p.tooltipX.toFixed(1)}px, ${p.tooltipY.toFixed(1)}px, 0) translateX(-50%) scale(${tipScale.toFixed(3)})`;
      }

      const settled = p.hoverEnvelope === targetEnv && p.tooltipAlpha === targetAlpha && !hasBounce;

      if (!settled) {
        p.rafId = window.requestAnimationFrame(tick);
      } else {
        p.rafId = 0;
      }
    };

    p.rafId = window.requestAnimationFrame(tick);
  }, [renderDock]);

  useEffect(() => {
    const dock = dockRef.current;
    if (!dock) return;
    refreshDockRect();
    const markDirty = () => {
      physicsRef.current.rectDirty = true;
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(refreshDockRect) : null;
    ro?.observe(dock);
    window.addEventListener('scroll', markDirty, { passive: true, capture: true });
    window.addEventListener('resize', markDirty, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('scroll', markDirty, { capture: true });
      window.removeEventListener('resize', markDirty);
      if (physicsRef.current.rafId) {
        window.cancelAnimationFrame(physicsRef.current.rafId);
      }
    };
  }, [refreshDockRect]);

  const handlePointerEnter = (e: ReactPointerEvent<HTMLDivElement>) => {
    refreshDockRect();
    const p = physicsRef.current;
    const localX = e.clientX - p.dockLeft;
    p.pointerLocalX = localX;
    p.lastActiveX = localX;
    renderDock();
    startLoop();
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const p = physicsRef.current;
    if (p.rectDirty) refreshDockRect();
    const localX = e.clientX - p.dockLeft;
    p.pointerLocalX = localX;
    p.lastActiveX = localX;
    // Synchronous 1:1 horizontal wave update — ZERO horizontal phase lag on fast swipes!
    const { showTooltip } = renderDock();
    const targetAlpha = showTooltip ? 1 : 0;
    if (p.hoverEnvelope < 1 || p.tooltipAlpha !== targetAlpha) {
      startLoop();
    }
  };

  const handlePointerLeave = () => {
    physicsRef.current.pointerLocalX = null;
    startLoop();
  };

  const handleClick = (idx: number) => {
    physicsRef.current.bounceImpulses[idx] = 11;
    startLoop();
    onSelect(idx);
  };

  return (
    <div
      ref={dockRef}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative inline-flex items-end gap-2.5 px-6 py-3"
      style={{ contain: 'layout style' }}
    >
      {/* Dedicated Frosted Dock Glass Shell (fixed backdrop texture => 0 Metal reallocation stalls) */}
      <div
        data-bm-glass
        aria-hidden="true"
        className="bm-glass-dock pointer-events-none rounded-[28px]"
        style={{ position: 'absolute', inset: 0 }}
      />

      {/* Shared Smooth-Gliding Frosted Glass Tooltip (contain: strict => 0 layout on label swap) */}
      <div
        ref={tooltipRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-30 flex h-[26px] w-[82px] items-center justify-center whitespace-nowrap rounded-full text-[11px] leading-none font-medium text-[var(--bm-fg)] will-change-transform"
        style={{
          contain: 'strict',
          opacity: 0,
          backgroundColor: 'var(--bm-glass-thick-bg)',
          backdropFilter: 'blur(18px) saturate(210%)',
          WebkitBackdropFilter: 'blur(18px) saturate(210%)',
          boxShadow: '0 8px 20px -6px rgba(0,0,0,0.42), inset 0 0 0 1px rgba(255,255,255,0.24)',
        }}
      >
        <span ref={tooltipTextRef}>{items[0]?.label ?? ''}</span>
      </div>

      {items.map((item, idx) => {
        const Icon = item.icon;
        const isActive = activeIndex === idx;

        return (
          <button
            key={item.id}
            type="button"
            onPointerDown={(e) => {
              if (e.pointerType === 'mouse') e.preventDefault();
            }}
            onClick={() => handleClick(idx)}
            aria-label={item.label}
            className="relative z-10 flex w-12 shrink-0 flex-col items-center gap-1.5 cursor-pointer"
          >
            {/* Translucent Liquid Crystal App Icon (pure GPU transform) */}
            <span
              ref={(el) => {
                iconRefs.current[idx] = el;
              }}
              className="relative flex size-12 items-center justify-center overflow-hidden rounded-[15px] text-white will-change-transform"
              style={{
                background: `radial-gradient(circle at 28% 22%, rgba(255,255,255,0.45) 0%, transparent 48%), linear-gradient(145deg, ${item.gradFrom} 0%, ${item.gradVia} 52%, ${item.gradTo} 100%)`,
                boxShadow: `0 10px 22px -6px ${item.glow}, inset 0 1px 0 rgba(255,255,255,0.62), inset 0 -2px 6px rgba(0,0,0,0.22)`,
                transformOrigin: 'bottom center',
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-1 top-0.5 h-4 rounded-full"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 100%)',
                }}
              />
              <Icon className="relative z-10 size-5 drop-shadow-xs" />
            </span>

            {/* Luminous Active Dot (follows icon horizontally via pure GPU translate3d) */}
            <span
              ref={(el) => {
                dotRefs.current[idx] = el;
              }}
              className="size-1 rounded-full will-change-transform transition-opacity duration-300"
              style={{
                backgroundColor: isActive ? 'var(--bm-accent-bright)' : 'transparent',
                boxShadow: isActive ? '0 0 8px var(--bm-accent-bright)' : 'none',
                opacity: isActive ? 1 : 0,
              }}
            />
          </button>
        );
      })}
    </div>
  );
}
