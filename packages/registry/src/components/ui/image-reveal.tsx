import { type HTMLAttributes, useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export type ImageRevealState = 'generating' | 'revealing' | 'revealed';
export type ImageRevealTone = 'monochrome' | 'accent';
export type ImageRevealAccent = 'cobalt' | 'iris' | 'amethyst' | 'cerulean' | 'solar' | 'crimson';

export interface ImageRevealProps extends HTMLAttributes<HTMLDivElement> {
  state?: ImageRevealState;
  src?: string;
  alt?: string;
  /** Default `'monochrome'` renders crisp high-contrast monochrome pixel-matrix shimmer. @default 'monochrome' */
  tone?: ImageRevealTone;
  accent?: ImageRevealAccent;
  durationMs?: number;
  replayKey?: number | string;
  showReplayButton?: boolean;
  replayLabel?: string;
  paused?: boolean;
  autoPauseOffscreen?: boolean;
  onRevealComplete?: () => void;
}

type Rgb = readonly [number, number, number];

interface ArtworkPalette {
  bgDeep: Rgb;
  bgMid: Rgb;
  solid: Rgb;
  bright: Rgb;
  deep: Rgb;
  white: Rgb;
  monochrome: boolean;
  darkSurface: boolean;
}

const TAU = Math.PI * 2;

function parseCssColor(raw: string, fallback: Rgb): Rgb {
  const s = raw.trim();
  if (!s) return fallback;
  if (s.startsWith('#')) {
    const hex = s.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = Number.parseInt((hex[0] ?? '0') + (hex[0] ?? '0'), 16);
      const g = Number.parseInt((hex[1] ?? '0') + (hex[1] ?? '0'), 16);
      const b = Number.parseInt((hex[2] ?? '0') + (hex[2] ?? '0'), 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
    } else if (hex.length === 6 || hex.length === 8) {
      const r = Number.parseInt(hex.slice(0, 2), 16);
      const g = Number.parseInt(hex.slice(2, 4), 16);
      const b = Number.parseInt(hex.slice(4, 6), 16);
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
    }
  }
  const m = s.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  if (m) {
    const r = Math.round(Number(m[1]));
    const g = Math.round(Number(m[2]));
    const b = Math.round(Number(m[3]));
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }
  return fallback;
}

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

function readArtworkPalette(
  el: Element | null,
  tone: ImageRevealTone,
  accent?: ImageRevealAccent,
): ArtworkPalette {
  const darkSurface = detectDarkSurface(el);
  const monochrome = tone === 'monochrome' && !accent;

  if (monochrome) {
    if (darkSurface) {
      return {
        bgDeep: [16, 16, 16],
        bgMid: [26, 26, 26],
        solid: [92, 92, 92],
        bright: [186, 186, 186],
        deep: [44, 44, 44],
        white: [244, 244, 244],
        monochrome: true,
        darkSurface: true,
      };
    }
    return {
      bgDeep: [236, 236, 236],
      bgMid: [224, 224, 224],
      solid: [96, 96, 96],
      bright: [42, 42, 42],
      deep: [168, 168, 168],
      white: [20, 20, 20],
      monochrome: true,
      darkSurface: false,
    };
  }

  const target = el ?? (typeof document !== 'undefined' ? document.documentElement : null);
  const cs = target && typeof getComputedStyle === 'function' ? getComputedStyle(target) : null;
  const read = (name: string) => cs?.getPropertyValue(name).trim() ?? '';

  const white = parseCssColor(read('--ol-rim-white'), [255, 255, 255]);
  const chamber = parseCssColor(read('--ol-color-chamber'), [16, 16, 16]);
  const solidRaw = accent
    ? read(`--ol-color-jewel-${accent}-solid`) || read('--ol-color-accent-solid')
    : read('--ol-color-accent-solid') || read('--ol-color-jewel-cobalt-solid');
  const brightRaw = accent
    ? read(`--ol-color-jewel-${accent}-bright`) || read('--ol-color-accent-bright')
    : read('--ol-color-accent-bright') || read('--ol-color-jewel-cobalt-bright');
  const deepRaw = accent
    ? read(`--ol-color-jewel-${accent}-deep`) || read('--ol-color-accent-deep')
    : read('--ol-color-accent-deep') || read('--ol-color-jewel-cobalt-deep');

  const solid = parseCssColor(solidRaw, [0, 113, 252]);
  const bright = parseCssColor(brightRaw, mix(solid, white, 0.45));
  const deep = parseCssColor(deepRaw, mix(solid, chamber, 0.55));

  return {
    bgDeep: chamber,
    bgMid: mix(chamber, deep, 0.35),
    solid,
    bright,
    deep,
    white,
    monochrome: false,
    darkSurface,
  };
}

/**
 * Generates an architectural high-contrast monochrome light-and-shadow monolith sculpture
 * (silver-gelatin darkroom aesthetic, zero gaudy cyan sci-fi holograms).
 */
function bakeProceduralArtwork(w: number, h: number, pal: ArtworkPalette): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = Math.max(2, Math.round(w));
  off.height = Math.max(2, Math.round(h));
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  const cw = off.width;
  const ch = off.height;

  // 1. Matte architectural tonal gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, cw, ch);
  bg.addColorStop(0, rgba(pal.bgDeep, 1));
  bg.addColorStop(0.55, rgba(pal.bgMid, 1));
  bg.addColorStop(1, rgba(mix(pal.bgDeep, pal.deep, 0.3), 1));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);

  // 2. Soft architectural top-left daylight falloff
  const keyLight = ctx.createRadialGradient(
    cw * 0.28,
    ch * 0.24,
    0,
    cw * 0.28,
    ch * 0.24,
    cw * 0.72,
  );
  keyLight.addColorStop(0, rgba(pal.bright, pal.monochrome ? 0.34 : 0.44));
  keyLight.addColorStop(0.5, rgba(pal.solid, pal.monochrome ? 0.14 : 0.2));
  keyLight.addColorStop(1, rgba(pal.bgDeep, 0));
  ctx.fillStyle = keyLight;
  ctx.fillRect(0, 0, cw, ch);

  // 3. Brutalist overlapping tonal glass monolith planes
  const planes = [
    {
      x0: 0.08,
      y0: 0.86,
      x1: 0.42,
      y1: 0.14,
      x2: 0.64,
      y2: 0.22,
      x3: 0.34,
      y3: 0.94,
      a: 0.34,
    },
    {
      x0: 0.38,
      y0: 0.92,
      x1: 0.64,
      y1: 0.16,
      x2: 0.88,
      y2: 0.28,
      x3: 0.62,
      y3: 0.96,
      a: 0.26,
    },
    {
      x0: 0.18,
      y0: 0.56,
      x1: 0.5,
      y1: 0.1,
      x2: 0.55,
      y2: 0.13,
      x3: 0.24,
      y3: 0.6,
      a: 0.38,
    },
  ];

  for (const pl of planes) {
    const grad = ctx.createLinearGradient(pl.x0 * cw, pl.y0 * ch, pl.x2 * cw, pl.y2 * ch);
    grad.addColorStop(0, rgba(pal.deep, 0.08));
    grad.addColorStop(0.55, rgba(pal.solid, pl.a));
    grad.addColorStop(1, rgba(pal.white, pl.a * 0.85));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(pl.x0 * cw, pl.y0 * ch);
    ctx.lineTo(pl.x1 * cw, pl.y1 * ch);
    ctx.lineTo(pl.x2 * cw, pl.y2 * ch);
    ctx.lineTo(pl.x3 * cw, pl.y3 * ch);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = rgba(pal.white, 0.22);
    ctx.lineWidth = Math.max(0.75, cw * 0.003);
    ctx.stroke();
  }

  // 4. Sculptural matte silver optical disc + razor-thin concentric aperture ring
  const cx = cw * 0.52;
  const cy = ch * 0.48;
  const orbR = Math.min(cw, ch) * 0.22;

  const sphere = ctx.createRadialGradient(
    cx - orbR * 0.32,
    cy - orbR * 0.34,
    orbR * 0.05,
    cx,
    cy,
    orbR,
  );
  sphere.addColorStop(0, rgba(pal.white, 0.88));
  sphere.addColorStop(0.45, rgba(pal.bright, 0.52));
  sphere.addColorStop(0.85, rgba(pal.solid, 0.28));
  sphere.addColorStop(1, rgba(pal.deep, 0.06));
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(cx, cy, orbR, 0, TAU);
  ctx.fill();

  ctx.strokeStyle = rgba(pal.white, 0.32);
  ctx.lineWidth = Math.max(0.75, cw * 0.003);
  ctx.beginPath();
  ctx.arc(cx, cy, orbR * 1.42, 0, TAU);
  ctx.stroke();

  ctx.strokeStyle = rgba(pal.bright, 0.24);
  ctx.lineWidth = Math.max(0.75, cw * 0.0025);
  ctx.beginPath();
  ctx.arc(cx, cy, orbR * 1.85, -0.5, 2.2);
  ctx.stroke();

  return off;
}

function hash2D(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function buildMosaicPyramid(
  source: HTMLCanvasElement | HTMLImageElement,
  srcW: number,
  srcH: number,
): readonly HTMLCanvasElement[] {
  const steps = [10, 18, 34, 68];
  return steps.map((cols) => {
    const rows = Math.max(6, Math.round((cols * srcH) / Math.max(1, srcW)));
    const level = document.createElement('canvas');
    level.width = cols;
    level.height = rows;
    const lctx = level.getContext('2d');
    if (lctx) {
      lctx.imageSmoothingEnabled = true;
      lctx.drawImage(source, 0, 0, cols, rows);
    }
    return level;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement | HTMLImageElement,
  dstW: number,
  dstH: number,
  smooth: boolean,
): void {
  const sw = source instanceof HTMLImageElement ? source.naturalWidth || dstW : source.width;
  const sh = source instanceof HTMLImageElement ? source.naturalHeight || dstH : source.height;
  if (sw <= 0 || sh <= 0) return;

  const scale = Math.max(dstW / sw, dstH / sh);
  const drawW = sw * scale;
  const drawH = sh * scale;
  const ox = (dstW - drawW) * 0.5;
  const oy = (dstH - drawH) * 0.5;
  ctx.imageSmoothingEnabled = smooth;
  ctx.drawImage(source, ox, oy, drawW, drawH);
}

/**
 * HiDPI Canvas 2D architectural monochrome pixel-matrix shimmer & progressive reveal (100% MIT, Strict CSP).
 * - Defaults to `tone="monochrome"` (`libraries.dev`-inspired high-contrast monochrome pixel-matrix
 *   shimmer resolving smoothly into crisp imagery or built-in silver-gelatin architectural artwork).
 * - Supports `generating`, `revealing`, and `revealed` states, custom `src` URLs, replay trigger,
 *   offscreen `IntersectionObserver` pause, and `prefers-reduced-motion` static fallback.
 */
export function ImageReveal({
  state = 'revealing',
  src,
  alt = 'Generative optical artwork reveal',
  tone = 'monochrome',
  accent,
  durationMs = 1650,
  replayKey = 0,
  showReplayButton = false,
  replayLabel = 'Replay',
  paused = false,
  autoPauseOffscreen = true,
  onRevealComplete,
  className,
  ...props
}: ImageRevealProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inViewport, setInViewport] = useState(true);
  const [tabHidden, setTabHidden] = useState(false);
  const [localReplay, setLocalReplay] = useState(0);

  const isPaused = paused || !inViewport || tabHidden;
  const resolvedTone: ImageRevealTone = accent ? 'accent' : tone;

  const configRef = useRef({
    state,
    src,
    tone: resolvedTone,
    accent,
    durationMs,
    isPaused,
    onRevealComplete,
    runId: 0,
  });

  const triggerSyncRef = useRef<((resetProgress?: boolean) => void) | null>(null);

  const handleReplay = useCallback(() => {
    setLocalReplay((n) => n + 1);
  }, []);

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
          if (entry) setInViewport(entry.isIntersecting);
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

    let cssW = 320;
    let cssH = 200;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let palette = readArtworkPalette(host, configRef.current.tone, configRef.current.accent);
    let sourceArt: HTMLCanvasElement | HTMLImageElement = bakeProceduralArtwork(
      Math.round(cssW * dpr),
      Math.round(cssH * dpr),
      palette,
    );
    let pyramid = buildMosaicPyramid(sourceArt, cssW, cssH);
    let loadedSrc: string | undefined;
    let customImg: HTMLImageElement | null = null;
    let revealedNotifiedRun = -1;

    const rebuildSource = () => {
      palette = readArtworkPalette(host, configRef.current.tone, configRef.current.accent);
      if (customImg?.complete && customImg.naturalWidth > 0) {
        sourceArt = customImg;
        pyramid = buildMosaicPyramid(customImg, customImg.naturalWidth, customImg.naturalHeight);
      } else {
        const bw = Math.max(120, Math.round(cssW * dpr));
        const bh = Math.max(80, Math.round(cssH * dpr));
        sourceArt = bakeProceduralArtwork(bw, bh, palette);
        pyramid = buildMosaicPyramid(sourceArt, bw, bh);
      }
    };

    const syncSize = () => {
      const rect = host.getBoundingClientRect();
      cssW = rect.width > 1 ? rect.width : 320;
      cssH = rect.height > 1 ? rect.height : 200;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nw = Math.max(1, Math.round(cssW * dpr));
      const nh = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== nw || canvas.height !== nh) {
        canvas.width = nw;
        canvas.height = nh;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuildSource();
    };

    syncSize();

    let rafId = 0;
    let elapsed = 0;
    let revealStart = performance.now();
    let lastTs = performance.now();

    const paintGenerating = (t: number) => {
      ctx.clearRect(0, 0, cssW, cssH);
      ctx.fillStyle = rgba(palette.bgDeep, 1);
      ctx.fillRect(0, 0, cssW, cssH);

      // Crisp architectural monochrome pixel-matrix shimmer (libraries.dev inspired)
      const cols = Math.max(10, Math.min(18, Math.round(cssW / 14)));
      const rows = Math.max(8, Math.round((cols * cssH) / Math.max(1, cssW)));
      const tw = cssW / cols;
      const th = cssH / rows;
      const scanPos = ((t * 0.44) % 1.65) - 0.32;

      for (let iy = 0; iy < rows; iy += 1) {
        for (let ix = 0; ix < cols; ix += 1) {
          const h = hash2D(ix, iy);
          const diag = (ix / cols) * 0.62 + (iy / rows) * 0.38;
          const wave = Math.exp(-(((diag - scanPos) / 0.18) ** 2));
          const pulse = 0.5 + 0.5 * Math.sin(t * (1.8 + h * 2.6) + h * TAU);
          const intensity = h * 0.45 + pulse * 0.32 + wave * 0.48;
          const shade =
            intensity > 0.85
              ? palette.white
              : intensity > 0.58
                ? palette.bright
                : intensity > 0.34
                  ? palette.solid
                  : palette.deep;
          const alpha = Math.min(0.88, 0.08 + intensity * 0.52);
          ctx.fillStyle = rgba(shade, alpha);
          ctx.fillRect(ix * tw + 1, iy * th + 1, Math.max(1, tw - 2), Math.max(1, th - 2));
        }
      }
    };

    const paintRevealing = (progress: number, t: number) => {
      const p = Math.max(0, Math.min(1, progress));
      ctx.clearRect(0, 0, cssW, cssH);

      if (p >= 0.999) {
        drawCoverImage(ctx, sourceArt, cssW, cssH, true);
        return;
      }

      drawCoverImage(ctx, sourceArt, cssW, cssH, true);

      const cols = Math.max(12, Math.min(20, Math.round(cssW / 14)));
      const rows = Math.max(8, Math.round((cols * cssH) / Math.max(1, cssW)));
      const tw = cssW / cols;
      const th = cssH / rows;
      const sweepFront = p * 1.48 - 0.24;

      for (let iy = 0; iy < rows; iy += 1) {
        for (let ix = 0; ix < cols; ix += 1) {
          const jitter = (hash2D(ix, iy) - 0.5) * 0.24;
          const spatial = (ix / cols) * 0.58 + (iy / rows) * 0.42 + jitter;
          const tileProg = (sweepFront - spatial) / 0.42;

          if (tileProg >= 1) continue;

          const x = ix * tw;
          const y = iy * th;
          const levelIdx = tileProg <= 0.05 ? 0 : tileProg < 0.38 ? 1 : tileProg < 0.72 ? 2 : 3;
          const mosaicSrc = pyramid[levelIdx];

          if (mosaicSrc) {
            const sx = (ix / cols) * mosaicSrc.width;
            const sy = (iy / rows) * mosaicSrc.height;
            const sw = Math.max(1, mosaicSrc.width / cols);
            const sh = Math.max(1, mosaicSrc.height / rows);
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, 1 - Math.max(0, tileProg - 0.65) / 0.35));
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(mosaicSrc, sx, sy, sw, sh, x, y, tw + 0.5, th + 0.5);
            ctx.restore();
          }

          if (tileProg > 0.02 && tileProg < 0.84) {
            const edgeGlow = Math.sin(tileProg * Math.PI);
            const shimmer = 0.6 + 0.4 * Math.sin(t * 7.5 + hash2D(ix, iy) * TAU);
            ctx.fillStyle = rgba(
              edgeGlow > 0.72 ? palette.white : palette.bright,
              edgeGlow * shimmer * 0.28,
            );
            ctx.fillRect(x + 0.75, y + 0.75, Math.max(1, tw - 1.5), Math.max(1, th - 1.5));
          }
        }
      }
    };

    const paintRevealed = () => {
      ctx.clearRect(0, 0, cssW, cssH);
      drawCoverImage(ctx, sourceArt, cssW, cssH, true);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      const cfg = configRef.current;
      if (cfg.state === 'revealed' || reducedMotion) {
        if (cfg.state === 'generating' && reducedMotion) {
          paintGenerating(1.1);
        } else {
          paintRevealed();
        }
        rafId = 0;
        return;
      }

      if (cfg.state === 'generating') {
        paintGenerating(elapsed);
        if (!cfg.isPaused) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          rafId = 0;
        }
        return;
      }

      const dur = Math.max(250, cfg.durationMs);
      const rawP = Math.min(1, (now - revealStart) / dur);
      const easedP = 1 - (1 - rawP) ** 2.2;
      paintRevealing(easedP, elapsed);

      if (rawP >= 1) {
        rafId = 0;
        if (revealedNotifiedRun !== cfg.runId) {
          revealedNotifiedRun = cfg.runId;
          cfg.onRevealComplete?.();
        }
        return;
      }

      if (!cfg.isPaused) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const sync = (resetProgress = false) => {
      const cfg = configRef.current;

      if (cfg.src !== loadedSrc) {
        loadedSrc = cfg.src;
        if (cfg.src) {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            if (configRef.current.src === cfg.src) {
              customImg = img;
              rebuildSource();
              sync(false);
            }
          };
          img.onerror = () => {
            if (configRef.current.src === cfg.src) {
              customImg = null;
              rebuildSource();
              sync(false);
            }
          };
          img.src = cfg.src;
        } else {
          customImg = null;
          rebuildSource();
        }
      } else {
        rebuildSource();
      }

      if (resetProgress) {
        revealStart = performance.now();
      }

      if (reducedMotion || cfg.isPaused || cfg.state === 'revealed') {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (cfg.state === 'generating') {
          paintGenerating(1.1);
        } else if (cfg.state === 'revealing' && cfg.isPaused && !reducedMotion) {
          paintRevealing(0.45, 1.1);
        } else {
          paintRevealed();
        }
        return;
      }

      if (!rafId) {
        lastTs = performance.now();
        if (cfg.state === 'revealing' && resetProgress) {
          revealStart = lastTs;
        }
        if (cfg.state === 'generating') {
          paintGenerating(elapsed);
        } else {
          paintRevealing(0.12, elapsed);
        }
        rafId = window.requestAnimationFrame(tick);
      }
    };

    triggerSyncRef.current = sync;

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => sync(false)) : null;
    ro?.observe(host);

    const mo =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            rebuildSource();
            if (!rafId) sync(false);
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
      sync(false);
    };
    mq?.addEventListener?.('change', onMotionChange);

    sync(true);

    return () => {
      triggerSyncRef.current = null;
      ro?.disconnect();
      mo?.disconnect();
      mq?.removeEventListener?.('change', onMotionChange);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const prevState = configRef.current.state;
    const nextRunId = configRef.current.runId + 1;
    configRef.current = {
      state,
      src,
      tone: resolvedTone,
      accent,
      durationMs,
      isPaused,
      onRevealComplete,
      runId: nextRunId,
    };
    const shouldReset =
      state === 'revealing' &&
      (prevState !== 'revealing' || replayKey !== undefined || localReplay >= 0);
    triggerSyncRef.current?.(shouldReset);
  }, [
    state,
    src,
    resolvedTone,
    accent,
    durationMs,
    isPaused,
    onRevealComplete,
    replayKey,
    localReplay,
  ]);

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={alt}
      data-ol-reveal-state={state}
      data-ol-reveal-tone={resolvedTone}
      data-ol-jewel={accent}
      className={cn(
        'ol-image-reveal ol-bezel-well relative inline-flex h-52 w-80 max-w-full items-center justify-center overflow-clip select-none',
        className,
      )}
      {...props}
    >
      <canvas ref={canvasRef} className="ol-image-reveal-canvas block size-full" />
      {showReplayButton && state !== 'generating' && (
        <button
          type="button"
          onClick={handleReplay}
          className="ol-image-reveal-replay ol-pill-btn absolute right-2.5 bottom-2.5 z-[2] inline-flex h-7 items-center gap-1 px-3 text-xs font-medium cursor-pointer"
        >
          {replayLabel}
        </button>
      )}
    </div>
  );
}
