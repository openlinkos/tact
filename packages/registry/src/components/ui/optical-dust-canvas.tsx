import { useEffect, useRef } from 'react';
import { getEffectiveAccent, getEffectiveMode, useThemeVersion } from '@/lib/theme-bridge';
import { cn } from '@/lib/utils';

export type OpticalAccentId = 'cobalt' | 'iris' | 'amethyst' | 'cerulean' | 'solar' | 'crimson';

export interface OpticalDustCanvasProps {
  accent?: OpticalAccentId;
  theme?: 'dark' | 'light';
  intensity?: number;
  enabled?: boolean;
  className?: string;
}

interface PaletteRGB {
  primary: [number, number, number];
  secondary: [number, number, number];
  highlight: [number, number, number];
}

const ACCENT_PALETTES: Record<OpticalAccentId, PaletteRGB> = {
  cobalt: {
    primary: [86, 166, 255],
    secondary: [122, 224, 255],
    highlight: [226, 240, 255],
  },
  iris: {
    primary: [130, 140, 255],
    secondary: [186, 134, 255],
    highlight: [236, 238, 255],
  },
  amethyst: {
    primary: [176, 130, 255],
    secondary: [236, 148, 244],
    highlight: [246, 236, 255],
  },
  cerulean: {
    primary: [56, 212, 242],
    secondary: [110, 240, 224],
    highlight: [224, 252, 255],
  },
  solar: {
    primary: [255, 162, 92],
    secondary: [255, 212, 132],
    highlight: [255, 244, 226],
  },
  crimson: {
    primary: [255, 108, 162],
    secondary: [255, 174, 142],
    highlight: [255, 236, 244],
  },
};

interface Mote {
  x: number;
  y: number;
  baseVx: number;
  baseVy: number;
  wakeVx: number;
  wakeVy: number;
  baseRadius: number;
  depth: 0 | 1 | 2;
  phase: number;
  speed: number;
  tone: 0 | 1 | 2;
  baseAlpha: number;
  glowBoost: number;
}

interface SpriteBank {
  stamps: HTMLCanvasElement[][];
}

function bakeSpriteStamp(
  rgb: readonly [number, number, number],
  depth: 0 | 1 | 2,
  isLight: boolean,
): HTMLCanvasElement {
  const size = depth === 2 ? 48 : 32;
  const half = size / 2;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return off;

  const [r, g, b] = rgb;
  const grad = octx.createRadialGradient(half, half, 0, half, half, half);

  if (depth === 0) {
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 1)`);
    grad.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, 0.45)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  } else if (depth === 1) {
    grad.addColorStop(0, `rgba(255, 255, 255, ${isLight ? 0.58 : 0.94})`);
    grad.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, 0.72)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  } else {
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.62)`);
    grad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.26)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  }

  octx.fillStyle = grad;
  octx.fillRect(0, 0, size, size);
  return off;
}

function buildSpriteBank(accent: OpticalAccentId, theme: 'dark' | 'light'): SpriteBank {
  const pal = ACCENT_PALETTES[accent];
  const isLight = theme === 'light';
  const tones: Array<readonly [number, number, number]> = [
    pal.primary,
    pal.secondary,
    isLight ? pal.primary : pal.highlight,
  ];
  const stamps: HTMLCanvasElement[][] = tones.map((rgb) => [
    bakeSpriteStamp(rgb, 0, isLight),
    bakeSpriteStamp(rgb, 1, isLight),
    bakeSpriteStamp(rgb, 2, isLight),
  ]);
  return { stamps };
}

function createMotes(width: number, height: number): Mote[] {
  const motes: Mote[] = [];
  let seed = 42197;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const counts: Array<{ depth: 0 | 1 | 2; count: number }> = [
    { depth: 0, count: 18 },
    { depth: 1, count: 16 },
    { depth: 2, count: 6 },
  ];

  for (const group of counts) {
    for (let i = 0; i < group.count; i++) {
      const depth = group.depth;
      const baseRadius =
        depth === 0 ? 4.2 + rand() * 3.8 : depth === 1 ? 6.5 + rand() * 5.2 : 16 + rand() * 14;
      const driftPxPerSec = depth === 0 ? 5.5 : depth === 1 ? 10.5 : 15;
      const angle = rand() * Math.PI * 2;
      const tonePick = rand();
      const tone: 0 | 1 | 2 = tonePick < 0.48 ? 0 : tonePick < 0.82 ? 1 : 2;
      const baseAlpha =
        depth === 0
          ? 0.24 + rand() * 0.28
          : depth === 1
            ? 0.18 + rand() * 0.24
            : 0.055 + rand() * 0.065;

      motes.push({
        x: rand() * width,
        y: rand() * height,
        baseVx: Math.cos(angle) * driftPxPerSec,
        baseVy: Math.sin(angle) * driftPxPerSec - 2.6 * (depth + 1),
        wakeVx: 0,
        wakeVy: 0,
        baseRadius,
        depth,
        phase: rand() * Math.PI * 2,
        speed: 0.45 + rand() * 0.85,
        tone,
        baseAlpha,
        glowBoost: 0,
      });
    }
  }
  return motes;
}

/**
 * 1x HiDPI Optical Light Motes & Localized Fluid Air-Wake Field.
 * - Pre-baked 3x3 offscreen sprite bank (zero per-frame gradient allocations).
 * - Localized 96px velocity-gated (`> 26 px/sec`) pointer air-wake on `depth >= 1`.
 * - Falls back to `theme-bridge` live accent/mode when `accent` or `theme` is omitted.
 */
export function OpticalDustCanvas({
  accent,
  theme,
  intensity = 1,
  enabled = true,
  className,
}: OpticalDustCanvasProps) {
  useThemeVersion();
  const resolvedAccent: OpticalAccentId = accent ?? getEffectiveAccent();
  const resolvedTheme: 'dark' | 'light' = theme ?? getEffectiveMode();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ensureLoopRef = useRef<((isOn: boolean) => void) | null>(null);
  const configRef = useRef({
    accent: resolvedAccent,
    theme: resolvedTheme,
    intensity,
    enabled,
  });
  configRef.current = {
    accent: resolvedAccent,
    theme: resolvedTheme,
    intensity,
    enabled,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const host = containerRef.current ?? canvas.parentElement;
    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let reducedMotion = mq?.matches ?? false;
    let isFixed = true;
    let originLeft = 0;
    let originTop = 0;
    let rectDirty = false;

    const measureSize = () => {
      const fixedPos = host ? getComputedStyle(host).position === 'fixed' : true;
      isFixed = fixedPos;
      const rect = !fixedPos && host ? host.getBoundingClientRect() : null;
      const nextW =
        !fixedPos && rect && rect.width > 0
          ? Math.max(1, Math.round(rect.width))
          : Math.max(1, Math.round(window.innerWidth));
      const nextH =
        !fixedPos && rect && rect.height > 0
          ? Math.max(1, Math.round(rect.height))
          : Math.max(1, Math.round(window.innerHeight));
      originLeft = !fixedPos && rect ? rect.left : 0;
      originTop = !fixedPos && rect ? rect.top : 0;
      rectDirty = false;
      return { nextW, nextH };
    };

    const initialSize = measureSize();
    let width = initialSize.nextW;
    let height = initialSize.nextH;
    canvas.width = width;
    canvas.height = height;

    const motes = createMotes(width, height);
    let bakedAccent: OpticalAccentId = configRef.current.accent;
    let bakedTheme: 'dark' | 'light' = configRef.current.theme;
    let bank = buildSpriteBank(bakedAccent, bakedTheme);

    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, speed: 0, active: false };
    let lastPx = -9999;
    let lastPy = -9999;
    let lastMoveTs = 0;

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.vx = 0;
      pointer.vy = 0;
      pointer.speed = 0;
      lastPx = -9999;
      lastPy = -9999;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!configRef.current.enabled || reducedMotion) return;
      if (rectDirty && !isFixed && host) {
        const rect = host.getBoundingClientRect();
        originLeft = rect.left;
        originTop = rect.top;
        rectDirty = false;
      }
      const localX = e.clientX - originLeft;
      const localY = e.clientY - originTop;
      if (
        !isFixed &&
        (localX < -96 || localX > width + 96 || localY < -96 || localY > height + 96)
      ) {
        onPointerLeave();
        return;
      }
      const now = performance.now();
      if (lastPx > -5000 && now - lastMoveTs < 120) {
        const dtMs = Math.max(8, now - lastMoveTs);
        const instVx = ((localX - lastPx) / dtMs) * 1000;
        const instVy = ((localY - lastPy) / dtMs) * 1000;
        pointer.vx = Math.max(-900, Math.min(900, pointer.vx * 0.45 + instVx * 0.55));
        pointer.vy = Math.max(-900, Math.min(900, pointer.vy * 0.45 + instVy * 0.55));
        pointer.speed = Math.hypot(pointer.vx, pointer.vy);
      }
      lastPx = localX;
      lastPy = localY;
      lastMoveTs = now;
      pointer.x = localX;
      pointer.y = localY;
      pointer.active = true;
    };

    let rafId = 0;
    let lastFrameTs = performance.now();
    let elapsed = 0;

    const renderFrame = (now: number, animate: boolean) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastFrameTs) / 1000));
      lastFrameTs = now;
      elapsed += dt;

      const {
        accent: activeAccent,
        theme: activeTheme,
        intensity: lightInt,
        enabled: isOn,
      } = configRef.current;

      if (activeAccent !== bakedAccent || activeTheme !== bakedTheme) {
        bakedAccent = activeAccent;
        bakedTheme = activeTheme;
        bank = buildSpriteBank(bakedAccent, bakedTheme);
      }

      ctx.clearRect(0, 0, width, height);
      if (!isOn) {
        rafId = 0;
        return;
      }

      const pointerDecay = Math.exp(-11 * dt);
      pointer.vx *= pointerDecay;
      pointer.vy *= pointerDecay;
      pointer.speed = Math.hypot(pointer.vx, pointer.vy);
      const pointerMoving = pointer.active && pointer.speed > 26;

      const wakeDrag = Math.exp(-2.8 * dt);
      const glowDecay = Math.exp(-4.5 * dt);
      const isLight = activeTheme === 'light';
      const masterGain = Math.max(0.28, Math.min(1.35, lightInt)) * (isLight ? 0.72 : 1.0);

      ctx.globalCompositeOperation = isLight ? 'source-over' : 'lighter';

      const wakeRadius = 96;
      const wakeRadiusSq = wakeRadius * wakeRadius;

      for (const m of motes) {
        if (animate) {
          const depthFactor = m.depth === 0 ? 0.5 : m.depth === 1 ? 1.0 : 1.3;

          if (pointerMoving && m.depth >= 1) {
            const dx = m.x - pointer.x;
            const dy = m.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < wakeRadiusSq && distSq > 4) {
              const dist = Math.sqrt(distSq);
              const falloff = (1 - dist / wakeRadius) ** 2;
              const nx = dx / dist;
              const ny = dy / dist;
              const impulseGain = falloff * dt * 2.2 * depthFactor;
              m.wakeVx += (pointer.vx * 0.24 + (nx * 36 - ny * 26)) * impulseGain;
              m.wakeVy += (pointer.vy * 0.24 + (ny * 36 + nx * 26)) * impulseGain;
              const wakeSpd = Math.hypot(m.wakeVx, m.wakeVy);
              if (wakeSpd > 110) {
                const cap = 110 / wakeSpd;
                m.wakeVx *= cap;
                m.wakeVy *= cap;
              }
              m.glowBoost = Math.min(0.85, m.glowBoost + falloff * 0.35);
            }
          }

          m.wakeVx *= wakeDrag;
          m.wakeVy *= wakeDrag;
          m.glowBoost *= glowDecay;

          const oscX = Math.sin(elapsed * m.speed + m.phase) * 6.5 * depthFactor;
          const oscY = Math.cos(elapsed * m.speed * 0.85 + m.phase) * 5.0 * depthFactor;
          m.x += (m.baseVx + oscX + m.wakeVx) * dt;
          m.y += (m.baseVy + oscY + m.wakeVy) * dt;

          const pad = m.baseRadius * 2 + 12;
          if (m.x < -pad) m.x = width + pad;
          else if (m.x > width + pad) m.x = -pad;
          if (m.y < -pad) m.y = height + pad;
          else if (m.y > height + pad) m.y = -pad;
        }

        const twinkle = 0.72 + 0.28 * Math.sin(elapsed * m.speed * 1.4 + m.phase);
        const alpha = Math.min(0.9, (m.baseAlpha * twinkle + m.glowBoost * 0.32) * masterGain);
        if (alpha < 0.012) continue;

        const drawSize = m.baseRadius * 2 * (1 + m.glowBoost * 0.24);
        const stamp = bank.stamps[m.tone]?.[m.depth];
        if (!stamp) continue;

        ctx.globalAlpha = alpha;
        ctx.drawImage(stamp, m.x - drawSize / 2, m.y - drawSize / 2, drawSize, drawSize);
      }

      ctx.globalAlpha = 1;

      if (animate && !document.hidden && !reducedMotion) {
        rafId = window.requestAnimationFrame((ts) => renderFrame(ts, true));
      } else {
        rafId = 0;
      }
    };

    const ensureLoop = (isOn: boolean) => {
      if (!isOn) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        ctx.clearRect(0, 0, width, height);
        return;
      }
      if (reducedMotion) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        renderFrame(performance.now(), false);
        return;
      }
      if (!document.hidden && !rafId) {
        lastFrameTs = performance.now();
        rafId = window.requestAnimationFrame((ts) => renderFrame(ts, true));
      }
    };
    ensureLoopRef.current = ensureLoop;

    const resize = () => {
      const prevW = width;
      const prevH = height;
      const { nextW, nextH } = measureSize();
      if (nextW !== width || nextH !== height) {
        width = nextW;
        height = nextH;
        canvas.width = width;
        canvas.height = height;
        if (prevW > 0 && prevH > 0) {
          const sx = width / prevW;
          const sy = height / prevH;
          for (const m of motes) {
            m.x *= sx;
            m.y *= sy;
          }
        }
        if (!rafId && configRef.current.enabled) {
          renderFrame(performance.now(), false);
        }
      }
    };

    const markRectDirty = () => {
      rectDirty = true;
    };

    const onVisibilityChange = () => {
      if (!document.hidden && configRef.current.enabled && !reducedMotion && !rafId) {
        lastFrameTs = performance.now();
        rafId = window.requestAnimationFrame((ts) => renderFrame(ts, true));
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      ensureLoop(configRef.current.enabled);
    };

    const ro = host && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (host) {
      ro?.observe(host);
    }
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', markRectDirty, { passive: true, capture: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    if (mq && typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onMotionChange);
    }

    ensureLoop(configRef.current.enabled);

    return () => {
      ensureLoopRef.current = null;
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', markRectDirty, { capture: true });
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (mq && typeof mq.removeEventListener === 'function') {
        mq.removeEventListener('change', onMotionChange);
      }
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    configRef.current = {
      accent: resolvedAccent,
      theme: resolvedTheme,
      intensity,
      enabled,
    };
    ensureLoopRef.current?.(enabled);
  }, [enabled, resolvedAccent, resolvedTheme, intensity]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn('ol-dust-canvas pointer-events-none fixed inset-0 z-0', className)}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
