import { type HTMLAttributes, type ReactNode, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export type MetalRingVariant = 'titanium' | 'chrome' | 'obsidian' | 'gold';
export type MetalRingShape = 'circle' | 'pill' | 'rounded';
export type MetalRingThickness = 'thin' | 'normal' | 'bold';
export type MetalRingSpeed = 'slow' | 'normal' | 'fast';

export interface MetalRingProps extends HTMLAttributes<HTMLDivElement> {
  variant?: MetalRingVariant;
  shape?: MetalRingShape;
  thickness?: MetalRingThickness;
  speed?: MetalRingSpeed;
  interactive?: boolean;
  paused?: boolean;
  autoPauseOffscreen?: boolean;
  children?: ReactNode;
}

type Rgb = readonly [number, number, number];

interface MetalPalette {
  baseShadow: Rgb;
  baseMid: Rgb;
  baseLight: Rgb;
  specular: Rgb;
  warmGlint: Rgb;
  coreFill: Rgb;
  darkSurface: boolean;
}

/* Hair-thin calibrated metallic bezels (1.5px - 3px) inspired by precision watchmaking & libraries.dev */
const RING_WIDTH_PX: Record<MetalRingThickness, number> = {
  thin: 1.5,
  normal: 2.25,
  bold: 3.25,
};

const SWEEP_SPEED: Record<MetalRingSpeed, number> = {
  slow: 0.26,
  normal: 0.5,
  fast: 1.05,
};

const SHAPE_CLASSES: Record<MetalRingShape, string> = {
  circle: 'rounded-full',
  pill: 'rounded-full',
  rounded: 'rounded-overlay',
};

const PADDING_CLASSES: Record<MetalRingThickness, string> = {
  thin: 'p-[2px]',
  normal: 'p-[3px]',
  bold: 'p-[4px]',
};

const TAU = Math.PI * 2;

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

function rgba(c: Rgb, a: number): string {
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${Math.max(0, Math.min(1, a)).toFixed(4)})`;
}

function detectDarkSurface(el: Element | null): boolean {
  if (typeof document === 'undefined') return true;
  const chamber = el?.closest('[data-ol-chamber-tone]');
  const tone = chamber?.getAttribute('data-ol-chamber-tone');
  if (tone === 'darkroom') return true;
  if (tone === 'porcelain' || tone === 'pearl' || tone === 'ceramic') return false;
  const root = document.documentElement;
  const attr = root.getAttribute('data-theme');
  if (attr === 'dark') return true;
  if (attr === 'light') return false;
  if (root.classList.contains('dark')) return true;
  if (root.classList.contains('light')) return false;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

function readMetalPalette(el: Element | null, variant: MetalRingVariant): MetalPalette {
  const darkSurface = detectDarkSurface(el);

  if (variant === 'chrome') {
    return {
      baseShadow: darkSurface ? [52, 52, 54] : [76, 76, 80],
      baseMid: darkSurface ? [146, 146, 150] : [132, 132, 136],
      baseLight: darkSurface ? [228, 228, 232] : [206, 206, 210],
      specular: [255, 255, 255],
      warmGlint: [248, 246, 242],
      coreFill: darkSurface ? [18, 18, 18] : [244, 244, 244],
      darkSurface,
    };
  }

  if (variant === 'obsidian') {
    return {
      baseShadow: [24, 24, 25],
      baseMid: [66, 66, 68],
      baseLight: [132, 132, 136],
      specular: [216, 216, 220],
      warmGlint: [198, 198, 202],
      coreFill: darkSurface ? [14, 14, 14] : [236, 236, 236],
      darkSurface,
    };
  }

  if (variant === 'gold') {
    return {
      baseShadow: [78, 66, 46],
      baseMid: [164, 142, 104],
      baseLight: [224, 204, 164],
      specular: [255, 248, 232],
      warmGlint: [248, 224, 176],
      coreFill: darkSurface ? [18, 17, 15] : [245, 243, 238],
      darkSurface,
    };
  }

  // Default: 'titanium' — ultra-refined achromatic satin brushed titanium/silver
  return {
    baseShadow: darkSurface ? [44, 44, 46] : [86, 86, 90],
    baseMid: darkSurface ? [126, 126, 128] : [142, 142, 146],
    baseLight: darkSurface ? [208, 206, 202] : [196, 196, 198],
    specular: [252, 250, 246],
    warmGlint: [238, 232, 220],
    coreFill: darkSurface ? [17, 17, 17] : [244, 244, 244],
    darkSurface,
  };
}

function addRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, rad);
    return;
  }
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function buildAnisotropicGradient(
  ctx: CanvasRenderingContext2D,
  angle: number,
  cx: number,
  cy: number,
  pal: MetalPalette,
): CanvasGradient {
  const grad = ctx.createConicGradient(angle, cx, cy);
  const { baseShadow, baseMid, baseLight, specular, warmGlint } = pal;

  // Calibrated brushed titanium anisotropic reflection (pure silver-platinum, zero neon chroma)
  const stops: ReadonlyArray<readonly [number, Rgb]> = [
    [0.0, baseMid],
    [0.08, baseShadow],
    [0.18, baseLight],
    [0.24, specular],
    [0.28, warmGlint],
    [0.36, baseMid],
    [0.48, baseShadow],
    [0.58, baseMid],
    [0.68, baseLight],
    [0.74, mix(specular, warmGlint, 0.45)],
    [0.8, baseLight],
    [0.9, baseShadow],
    [1.0, baseMid],
  ];

  for (const [offset, col] of stops) {
    grad.addColorStop(offset, rgba(col, 1));
  }
  return grad;
}

function drawMetalRing(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  angle: number,
  shape: MetalRingShape,
  thickness: MetalRingThickness,
  pal: MetalPalette,
  standalone: boolean,
): void {
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const padMargin = standalone ? Math.max(8, Math.min(w, h) * 0.16) : 1;
  const outerW = Math.max(6, w - padMargin * 2);
  const outerH = Math.max(6, h - padMargin * 2);
  const outerR =
    shape === 'circle' || shape === 'pill'
      ? Math.min(outerW, outerH) * 0.5
      : Math.min(18, Math.min(outerW, outerH) * 0.28);

  const ringW = RING_WIDTH_PX[thickness];
  const innerW = Math.max(2, outerW - ringW * 2);
  const innerH = Math.max(2, outerH - ringW * 2);
  const innerR = Math.max(0, outerR - ringW);

  // 1. Subtle diffused specular bloom grazing the primary highlight lobe (standalone darkroom optics)
  if (standalone && pal.darkSurface) {
    const glintA = angle + 0.24 * TAU;
    const rx = outerW * 0.5 - ringW * 0.5;
    const ry = outerH * 0.5 - ringW * 0.5;
    const gx = cx + Math.cos(glintA) * rx;
    const gy = cy + Math.sin(glintA) * ry;
    const bloomR = Math.min(w, h) * 0.26;
    const bloom = ctx.createRadialGradient(gx, gy, 0, gx, gy, bloomR);
    bloom.addColorStop(0, rgba(pal.warmGlint, 0.24));
    bloom.addColorStop(0.45, rgba(pal.baseLight, 0.08));
    bloom.addColorStop(1, rgba(pal.baseLight, 0));
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(gx, gy, bloomR, 0, TAU);
    ctx.fill();
  }

  // 2. Subtle matte recessed interior disc when standalone
  if (standalone) {
    ctx.save();
    ctx.beginPath();
    addRoundedRectPath(ctx, padMargin + ringW, padMargin + ringW, innerW, innerH, innerR);
    ctx.fillStyle = rgba(pal.coreFill, pal.darkSurface ? 0.65 : 0.45);
    ctx.fill();
    ctx.restore();
  }

  // 3. Primary hair-thin anisotropic brushed metallic ring body
  ctx.save();
  ctx.beginPath();
  addRoundedRectPath(ctx, padMargin, padMargin, outerW, outerH, outerR);
  addRoundedRectPath(ctx, padMargin + ringW, padMargin + ringW, innerW, innerH, innerR);
  ctx.clip('evenodd');

  ctx.fillStyle = buildAnisotropicGradient(ctx, angle, cx, cy, pal);
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // 4. Crisp outer & counter-phased inner hairline bevel chamfers (0.75px physical edge)
  ctx.save();
  ctx.beginPath();
  addRoundedRectPath(
    ctx,
    padMargin + 0.4,
    padMargin + 0.4,
    outerW - 0.8,
    outerH - 0.8,
    Math.max(0, outerR - 0.4),
  );
  ctx.strokeStyle = buildAnisotropicGradient(ctx, angle - 0.14, cx, cy, pal);
  ctx.lineWidth = 0.75;
  ctx.stroke();

  ctx.beginPath();
  addRoundedRectPath(
    ctx,
    padMargin + ringW - 0.35,
    padMargin + ringW - 0.35,
    innerW + 0.7,
    innerH + 0.7,
    Math.max(0, innerR + 0.35),
  );
  ctx.strokeStyle = buildAnisotropicGradient(ctx, angle + Math.PI, cx, cy, pal);
  ctx.lineWidth = 0.7;
  ctx.stroke();

  // 5. Delicate warm-white pinpoint specular glint on primary reflection lobe
  const primaryGlint = angle + 0.24 * TAU;
  const rx = outerW * 0.5 - ringW * 0.5;
  const ry = outerH * 0.5 - ringW * 0.5;
  const gx = cx + Math.cos(primaryGlint) * rx;
  const gy = cy + Math.sin(primaryGlint) * ry;
  const gr = Math.max(3.5, ringW * 2.2);
  ctx.globalCompositeOperation = pal.darkSurface ? 'lighter' : 'source-over';
  const spark = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
  spark.addColorStop(0, rgba(pal.specular, pal.darkSurface ? 0.78 : 0.55));
  spark.addColorStop(0.45, rgba(pal.warmGlint, pal.darkSurface ? 0.26 : 0.14));
  spark.addColorStop(1, rgba(pal.specular, 0));
  ctx.fillStyle = spark;
  ctx.beginPath();
  ctx.arc(gx, gy, gr, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/**
 * Hair-thin HiDPI Canvas 2D anisotropic brushed titanium/silver specular ring (100% MIT, Strict CSP).
 * - Calibrated `1.5px–3.25px` brushed titanium, chrome, obsidian, and champagne gold finishes
 *   with physically modeled specular sheen and subtle ambient rim (zero cartoonish blue glow).
 * - Wraps any control cleanly or renders standalone as a precision machined ring specimen.
 * - Reacts smoothly to live pointer angle with ambient orbital sweep, offscreen hibernation,
 *   and crisp `prefers-reduced-motion` static metallic reflection.
 */
export function MetalRing({
  variant = 'titanium',
  shape = 'pill',
  thickness = 'normal',
  speed = 'normal',
  interactive = true,
  paused = false,
  autoPauseOffscreen = true,
  className,
  children,
  ...props
}: MetalRingProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inViewport, setInViewport] = useState(true);
  const [tabHidden, setTabHidden] = useState(false);

  const standalone = children == null;
  const resolvedShape: MetalRingShape = standalone && shape === 'pill' ? 'circle' : shape;
  const isPaused = paused || !inViewport || tabHidden;

  const configRef = useRef({
    variant,
    shape: resolvedShape,
    thickness,
    speed,
    interactive,
    isPaused,
    standalone,
  });

  const syncRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!autoPauseOffscreen) {
      setInViewport(true);
      setTabHidden(false);
      return;
    }
    const node = hostRef.current;
    let observer: IntersectionObserver | null = null;
    if (node && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            setInViewport(entry.isIntersecting);
          }
        },
        { threshold: 0.01 },
      );
      observer.observe(node);
    }

    const handleVisibility = () => {
      if (typeof document !== 'undefined') {
        setTabHidden(document.visibilityState === 'hidden');
      }
    };
    handleVisibility();
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    return () => {
      observer?.disconnect();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
    };
  }, [autoPauseOffscreen]);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas || typeof window === 'undefined') return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let reducedMotion = mq?.matches ?? false;

    let cssW = 112;
    let cssH = 112;
    let dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    let palette = readMetalPalette(host, configRef.current.variant);

    const syncSize = () => {
      const rect = host.getBoundingClientRect();
      cssW = rect.width > 1 ? rect.width : 112;
      cssH = rect.height > 1 ? rect.height : 112;
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const nw = Math.max(1, Math.round(cssW * dpr));
      const nh = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== nw || canvas.height !== nh) {
        canvas.width = nw;
        canvas.height = nh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    let angle = -0.85;
    let targetAngle = -0.85;
    let pointerActive = false;
    let lastPointerTs = 0;
    let rafId = 0;
    let lastTs = performance.now();

    const onPointerMove = (e: PointerEvent) => {
      if (!configRef.current.interactive || configRef.current.isPaused || reducedMotion) return;
      const rect = host.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      if (Math.hypot(dx, dy) < 420) {
        targetAngle = Math.atan2(dy, dx);
        pointerActive = true;
        lastPointerTs = performance.now();
      }
    };

    const onPointerLeave = () => {
      pointerActive = false;
    };

    const paint = (a: number) => {
      const cfg = configRef.current;
      drawMetalRing(ctx, cssW, cssH, a, cfg.shape, cfg.thickness, palette, cfg.standalone);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      const cfg = configRef.current;
      if (pointerActive && now - lastPointerTs < 2400 && cfg.interactive) {
        let diff = ((targetAngle - angle + Math.PI) % TAU) - Math.PI;
        if (diff < -Math.PI) diff += TAU;
        angle += diff * (1 - Math.exp(-7.5 * dt));
      } else {
        pointerActive = false;
        angle = (angle + dt * SWEEP_SPEED[cfg.speed]) % TAU;
      }

      paint(angle);

      if (!cfg.isPaused && !reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const sync = () => {
      palette = readMetalPalette(host, configRef.current.variant);
      syncSize();
      if (reducedMotion || configRef.current.isPaused) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        paint(-0.85);
        return;
      }
      if (!rafId) {
        paint(angle);
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    syncRef.current = sync;

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    ro?.observe(host);

    const mo =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            palette = readMetalPalette(host, configRef.current.variant);
            if (!rafId) paint(angle);
          })
        : null;
    if (typeof document !== 'undefined') {
      mo?.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme', 'class', 'data-brand', 'data-accent'],
      });
    }

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      sync();
    };
    mq?.addEventListener?.('change', onMotionChange);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });

    sync();

    return () => {
      syncRef.current = null;
      ro?.disconnect();
      mo?.disconnect();
      mq?.removeEventListener?.('change', onMotionChange);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    configRef.current = {
      variant,
      shape: resolvedShape,
      thickness,
      speed,
      interactive,
      isPaused,
      standalone,
    };
    syncRef.current?.();
  }, [variant, resolvedShape, thickness, speed, interactive, isPaused, standalone]);

  return (
    <div
      ref={hostRef}
      data-ol-metal-variant={variant}
      data-ol-metal-shape={resolvedShape}
      data-ol-metal-paused={isPaused ? 'true' : 'false'}
      className={cn(
        'ol-metal-ring relative inline-flex shrink-0 items-center justify-center isolate',
        SHAPE_CLASSES[resolvedShape],
        standalone ? 'size-28' : PADDING_CLASSES[thickness],
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 block size-full rounded-[inherit]"
      >
        <canvas
          ref={canvasRef}
          className="ol-metal-ring-canvas block size-full rounded-[inherit]"
        />
      </span>
      {!standalone && (
        <div className="relative z-[1] inline-flex items-center justify-center">{children}</div>
      )}
    </div>
  );
}
