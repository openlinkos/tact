import { type HTMLAttributes, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export type VoiceWaveVariant = 'edge' | 'ring';
export type VoiceWaveIntensity = 'calm' | 'listening' | 'speaking';
export type VoiceWaveTone = 'monochrome' | 'accent';
export type VoiceWaveAccent = 'cobalt' | 'iris' | 'amethyst' | 'cerulean' | 'solar' | 'crimson';

export interface VoiceWaveProps extends HTMLAttributes<HTMLDivElement> {
  variant?: VoiceWaveVariant;
  active?: boolean;
  intensity?: VoiceWaveIntensity;
  /** Default `'monochrome'` renders precision achromatic silver/white oscillating waves & radial ring. @default 'monochrome' */
  tone?: VoiceWaveTone;
  accent?: VoiceWaveAccent;
  analyser?: AnalyserNode | null;
  paused?: boolean;
  autoPauseOffscreen?: boolean;
  label?: string;
}

type Rgb = readonly [number, number, number];

interface VoicePalette {
  solid: Rgb;
  bright: Rgb;
  deep: Rgb;
  secondary: Rgb;
  tertiary: Rgb;
  highlight: Rgb;
  monochrome: boolean;
  darkSurface: boolean;
}

interface SpectralEnvelope {
  energy: number;
  low: number;
  mid: number;
  high: number;
  bins: readonly number[];
}

const TAU = Math.PI * 2;
const BIN_COUNT = 32;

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

function readVoicePalette(
  el: Element | null,
  tone: VoiceWaveTone,
  accent?: VoiceWaveAccent,
): VoicePalette {
  const darkSurface = detectDarkSurface(el);
  const monochrome = tone === 'monochrome' && !accent;

  if (monochrome) {
    if (darkSurface) {
      return {
        solid: [212, 212, 212],
        bright: [248, 248, 248],
        deep: [96, 96, 96],
        secondary: [168, 168, 168],
        tertiary: [116, 116, 116],
        highlight: [255, 255, 255],
        monochrome: true,
        darkSurface: true,
      };
    }
    return {
      solid: [32, 32, 32],
      bright: [18, 18, 18],
      deep: [148, 148, 148],
      secondary: [86, 86, 86],
      tertiary: [128, 128, 128],
      highlight: [14, 14, 14],
      monochrome: true,
      darkSurface: false,
    };
  }

  const target = el ?? (typeof document !== 'undefined' ? document.documentElement : null);
  const cs = target && typeof getComputedStyle === 'function' ? getComputedStyle(target) : null;
  const read = (name: string) => cs?.getPropertyValue(name).trim() ?? '';

  const white = parseCssColor(read('--ol-rim-white'), [255, 255, 255]);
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
  const bright = parseCssColor(brightRaw, mix(solid, white, 0.48));
  const deep = parseCssColor(deepRaw, mix(solid, [18, 18, 18], 0.4));

  const secondaryRaw =
    accent === 'cerulean'
      ? read('--ol-color-jewel-cobalt-bright')
      : accent === 'solar'
        ? read('--ol-color-jewel-crimson-bright')
        : read('--ol-color-jewel-cerulean-bright');
  const tertiaryRaw =
    accent === 'amethyst'
      ? read('--ol-color-jewel-crimson-bright')
      : accent === 'crimson'
        ? read('--ol-color-jewel-solar-bright')
        : read('--ol-color-jewel-iris-bright');

  const secondary = parseCssColor(secondaryRaw, bright);
  const tertiary = parseCssColor(tertiaryRaw, mix(solid, bright, 0.5));

  return {
    solid,
    bright,
    deep,
    secondary,
    tertiary,
    highlight: white,
    monochrome: false,
    darkSurface,
  };
}

function sampleSpectralEnvelope(
  t: number,
  intensity: VoiceWaveIntensity,
  analyser: AnalyserNode | null | undefined,
  fftBuf: Uint8Array<ArrayBuffer> | null,
  outBins: number[],
): SpectralEnvelope {
  if (analyser && fftBuf) {
    analyser.getByteFrequencyData(fftBuf);
    const n = fftBuf.length;
    let lowSum = 0;
    let midSum = 0;
    let highSum = 0;
    const lowEnd = Math.max(1, Math.floor(n * 0.16));
    const midEnd = Math.max(lowEnd + 1, Math.floor(n * 0.52));
    for (let i = 0; i < n; i += 1) {
      const v = (fftBuf[i] ?? 0) / 255;
      if (i < lowEnd) lowSum += v;
      else if (i < midEnd) midSum += v;
      else highSum += v;
    }
    const low = lowSum / lowEnd;
    const mid = midSum / Math.max(1, midEnd - lowEnd);
    const high = highSum / Math.max(1, n - midEnd);
    const energy = Math.min(1, low * 0.45 + mid * 0.4 + high * 0.25);

    for (let b = 0; b < BIN_COUNT; b += 1) {
      const idx = Math.min(n - 1, Math.floor((b / BIN_COUNT) * Math.min(n, 64)));
      outBins[b] = (fftBuf[idx] ?? 0) / 255;
    }
    return { energy: Math.max(0.08, energy), low, mid, high, bins: outBins };
  }

  const gain = intensity === 'speaking' ? 1.0 : intensity === 'listening' ? 0.62 : 0.3;
  const speed = intensity === 'speaking' ? 1.0 : intensity === 'listening' ? 0.72 : 0.42;
  const ts = t * speed;

  const phrase = 0.55 + 0.45 * Math.sin(ts * 1.45) * Math.cos(ts * 0.62);
  const syllable = 0.5 + 0.5 * Math.sin(ts * 5.4 + Math.sin(ts * 2.3) * 1.4);
  const low = Math.min(1, (0.28 + 0.58 * phrase * syllable) * gain);
  const mid = Math.min(1, (0.24 + 0.68 * (0.5 + 0.5 * Math.cos(ts * 4.1 - 0.7)) * phrase) * gain);
  const high = Math.min(
    1,
    (0.16 + 0.64 * (0.5 + 0.5 * Math.sin(ts * 7.8 + 1.2)) * syllable) * gain,
  );
  const energy = Math.min(1, low * 0.42 + mid * 0.38 + high * 0.2);

  for (let b = 0; b < BIN_COUNT; b += 1) {
    const u = b / (BIN_COUNT - 1);
    const arch = Math.sin(u * Math.PI);
    const wave = 0.5 + 0.28 * Math.sin(u * 10 - ts * 5.2) + 0.22 * Math.cos(u * 17 + ts * 3.8);
    outBins[b] = Math.max(0.05, Math.min(1, arch * wave * (0.35 + energy * 0.85)));
  }

  return { energy, low, mid, high, bins: outBins };
}

function drawEdgeVariant(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  level: number,
  env: SpectralEnvelope,
  pal: VoicePalette,
): void {
  const cy = h * 0.52;
  const maxAmp = h * 0.32 * level;
  const samples = Math.max(56, Math.min(148, Math.round(w * 0.48)));

  // Whisper-clean optical baseline filament
  const baseGrad = ctx.createLinearGradient(0, cy, w, cy);
  baseGrad.addColorStop(0, rgba(pal.deep, 0));
  baseGrad.addColorStop(0.2, rgba(pal.secondary, 0.26));
  baseGrad.addColorStop(0.5, rgba(pal.solid, 0.36));
  baseGrad.addColorStop(0.8, rgba(pal.secondary, 0.26));
  baseGrad.addColorStop(1, rgba(pal.deep, 0));
  ctx.strokeStyle = baseGrad;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(w * 0.04, cy);
  ctx.lineTo(w * 0.96, cy);
  ctx.stroke();

  const strands: ReadonlyArray<{
    freq: number;
    speed: number;
    phase: number;
    ampMul: number;
    band: number;
    col: Rgb;
    width: number;
    alpha: number;
  }> = [
    {
      freq: 2.0,
      speed: 2.2,
      phase: 0.2,
      ampMul: 0.92,
      band: env.low,
      col: pal.tertiary,
      width: 1.0,
      alpha: 0.42,
    },
    {
      freq: 2.9,
      speed: -2.9,
      phase: 1.4,
      ampMul: 0.84,
      band: env.mid,
      col: pal.secondary,
      width: 1.25,
      alpha: 0.62,
    },
    {
      freq: 4.0,
      speed: 3.8,
      phase: 2.6,
      ampMul: 0.72,
      band: env.high,
      col: pal.solid,
      width: 1.45,
      alpha: 0.78,
    },
    {
      freq: 2.5,
      speed: 3.2,
      phase: 0.85,
      ampMul: 1.0,
      band: env.energy,
      col: pal.highlight,
      width: 1.65,
      alpha: 0.95,
    },
  ];

  for (const s of strands) {
    const amp = Math.max(1.0 * level, maxAmp * s.ampMul * (0.28 + s.band * 0.9));

    ctx.beginPath();
    for (let i = 0; i <= samples; i += 1) {
      const u = i / samples;
      const x = w * (0.04 + u * 0.92);
      const win = Math.sin(u * Math.PI) ** 1.65;
      const binIdx = Math.min(BIN_COUNT - 1, Math.floor(u * BIN_COUNT));
      const binBoost = 0.7 + (env.bins[binIdx] ?? 0.3) * 0.52;
      const y =
        cy -
        (Math.sin(u * s.freq * TAU - t * s.speed + s.phase) * 0.68 +
          Math.cos(u * (s.freq * 1.7) * TAU + t * (s.speed * 0.65) - s.phase) * 0.32) *
          amp *
          win *
          binBoost;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    const strokeGrad = ctx.createLinearGradient(w * 0.04, cy, w * 0.96, cy);
    strokeGrad.addColorStop(0, rgba(s.col, 0));
    strokeGrad.addColorStop(0.18, rgba(s.col, s.alpha * (0.75 * level + 0.14)));
    strokeGrad.addColorStop(0.5, rgba(s.col, s.alpha * (0.94 * level + 0.06)));
    strokeGrad.addColorStop(0.82, rgba(s.col, s.alpha * (0.75 * level + 0.14)));
    strokeGrad.addColorStop(1, rgba(s.col, 0));

    ctx.strokeStyle = strokeGrad;
    ctx.lineWidth = s.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function drawRingVariant(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  level: number,
  env: SpectralEnvelope,
  pal: VoicePalette,
): void {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const baseR = Math.min(w, h) * 0.32;

  // Precision radial frequency equalizer hairlines around outer perimeter
  const barCount = 56;
  for (let i = 0; i < barCount; i += 1) {
    const a = (i / barCount) * TAU - Math.PI / 2;
    const binIdx = i % BIN_COUNT;
    const binVal = (env.bins[binIdx] ?? 0.2) * level;
    const inner = baseR * 1.05;
    const outer = inner + Math.max(1.5, baseR * (0.04 + binVal * 0.3));
    ctx.strokeStyle = rgba(binVal > 0.48 ? pal.highlight : pal.secondary, 0.2 + binVal * 0.72);
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
    ctx.stroke();
  }

  // 3 precision Fourier-harmonic oscillating rings (hairline silver/white instrument craft)
  const rings: ReadonlyArray<{
    rScale: number;
    k1: number;
    k2: number;
    speed: number;
    band: number;
    col: Rgb;
    lineW: number;
    alpha: number;
  }> = [
    {
      rScale: 0.96,
      k1: 3,
      k2: 5,
      speed: 2.2,
      band: env.low,
      col: pal.tertiary,
      lineW: 1.0,
      alpha: 0.44,
    },
    {
      rScale: 1.0,
      k1: 4,
      k2: 7,
      speed: -3.0,
      band: env.mid,
      col: pal.secondary,
      lineW: 1.3,
      alpha: 0.68,
    },
    {
      rScale: 1.02,
      k1: 2,
      k2: 6,
      speed: 3.6,
      band: env.energy,
      col: pal.highlight,
      lineW: 1.6,
      alpha: 0.94,
    },
  ];

  const segs = 96;
  for (const ring of rings) {
    const amp = baseR * (0.035 + ring.band * 0.14) * level;
    ctx.beginPath();
    for (let i = 0; i <= segs; i += 1) {
      const a = (i / segs) * TAU;
      const dr =
        Math.sin(a * ring.k1 + t * ring.speed) * amp * 0.62 +
        Math.cos(a * ring.k2 - t * ring.speed * 0.85) * amp * 0.38;
      const r = baseR * ring.rScale + dr;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = rgba(ring.col, ring.alpha * (0.45 + level * 0.55));
    ctx.lineWidth = ring.lineW;
    ctx.stroke();
  }
}

/**
 * Precision HiDPI Canvas 2D achromatic acoustic waveform & radial ring (100% MIT, Strict CSP).
 * - Defaults to `tone="monochrome"` (silver/white in dark mode, crisp ink graphite in light mode)
 *   for minimal optical instrument craft, with optional `tone="accent"` / `accent` jewel override.
 * - Supports `variant="edge"` (oscillating harmonic ribbons) and `variant="ring"` (radial FFT ring).
 * - Accepts an optional live Web Audio `AnalyserNode` (`getByteFrequencyData`) with zero-dependency
 *   procedural speech cadence fallback, offscreen hibernation, and `prefers-reduced-motion` fallback.
 */
export function VoiceWave({
  variant = 'edge',
  active = true,
  intensity = 'speaking',
  tone = 'monochrome',
  accent,
  analyser = null,
  paused = false,
  autoPauseOffscreen = true,
  label = 'Audio-reactive voice waveform',
  className,
  ...props
}: VoiceWaveProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inViewport, setInViewport] = useState(true);
  const [tabHidden, setTabHidden] = useState(false);

  const isPaused = paused || !inViewport || tabHidden;
  const resolvedTone: VoiceWaveTone = accent ? 'accent' : tone;

  const configRef = useRef({
    variant,
    active,
    intensity,
    tone: resolvedTone,
    accent,
    analyser,
    isPaused,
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

    let cssW = configRef.current.variant === 'ring' ? 168 : 320;
    let cssH = configRef.current.variant === 'ring' ? 168 : 112;
    let dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    let palette = readVoicePalette(host, configRef.current.tone, configRef.current.accent);
    let fftBuf: Uint8Array<ArrayBuffer> | null = null;
    const binScratch = new Array<number>(BIN_COUNT).fill(0.2);

    const syncSize = () => {
      const rect = host.getBoundingClientRect();
      const defW = configRef.current.variant === 'ring' ? 168 : 320;
      const defH = configRef.current.variant === 'ring' ? 168 : 112;
      cssW = rect.width > 1 ? rect.width : defW;
      cssH = rect.height > 1 ? rect.height : defH;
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

    let level = configRef.current.active ? 1 : 0.12;
    let elapsed = 1.4;
    let lastTs = performance.now();
    let rafId = 0;

    const drawSnapshot = (t: number, curLevel: number) => {
      const cfg = configRef.current;
      if (cfg.analyser && (!fftBuf || fftBuf.length !== cfg.analyser.frequencyBinCount)) {
        fftBuf = new Uint8Array(new ArrayBuffer(cfg.analyser.frequencyBinCount));
      }
      const env = sampleSpectralEnvelope(t, cfg.intensity, cfg.analyser, fftBuf, binScratch);
      ctx.clearRect(0, 0, cssW, cssH);
      if (cfg.variant === 'ring') {
        drawRingVariant(ctx, cssW, cssH, t, curLevel, env, palette);
      } else {
        drawEdgeVariant(ctx, cssW, cssH, t, curLevel, env, palette);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      const cfg = configRef.current;
      const targetLevel = cfg.active ? 1 : 0.08;
      level += (targetLevel - level) * (1 - Math.exp(-6.5 * dt));

      drawSnapshot(elapsed, level);

      if (!cfg.isPaused && !reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const sync = () => {
      palette = readVoicePalette(host, configRef.current.tone, configRef.current.accent);
      syncSize();
      if (reducedMotion || configRef.current.isPaused) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        drawSnapshot(1.4, configRef.current.active ? 0.85 : 0.14);
        return;
      }
      if (!rafId) {
        drawSnapshot(elapsed, level);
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
            palette = readVoicePalette(host, configRef.current.tone, configRef.current.accent);
            if (!rafId) drawSnapshot(elapsed, level);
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

    sync();

    return () => {
      syncRef.current = null;
      ro?.disconnect();
      mo?.disconnect();
      mq?.removeEventListener?.('change', onMotionChange);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    configRef.current = {
      variant,
      active,
      intensity,
      tone: resolvedTone,
      accent,
      analyser,
      isPaused,
    };
    syncRef.current?.();
  }, [variant, active, intensity, resolvedTone, accent, analyser, isPaused]);

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={label}
      data-ol-voice-variant={variant}
      data-ol-voice-tone={resolvedTone}
      data-ol-voice-active={active ? 'true' : 'false'}
      data-ol-voice-intensity={intensity}
      data-ol-jewel={accent}
      className={cn(
        'ol-voice-wave relative inline-flex shrink-0 items-center justify-center overflow-clip select-none',
        variant === 'ring' ? 'size-44' : 'h-28 w-80 max-w-full',
        className,
      )}
      {...props}
    >
      <canvas ref={canvasRef} className="ol-voice-wave-canvas block size-full" />
    </div>
  );
}
