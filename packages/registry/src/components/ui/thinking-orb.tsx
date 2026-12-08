import { type HTMLAttributes, type ReactNode, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export type ThinkingOrbState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'planning'
  | 'searching'
  | 'tool-calling'
  | 'streaming'
  | 'waiting-approval'
  | 'done';

export const THINKING_ORB_STATES: readonly ThinkingOrbState[] = [
  'idle',
  'listening',
  'thinking',
  'planning',
  'searching',
  'tool-calling',
  'streaming',
  'waiting-approval',
  'done',
] as const;

export const THINKING_ORB_DEFAULT_LABELS: Record<ThinkingOrbState, string> = {
  idle: 'Ready',
  listening: 'Listening…',
  thinking: 'Thinking…',
  planning: 'Planning steps…',
  searching: 'Searching sources…',
  'tool-calling': 'Running tool…',
  streaming: 'Responding…',
  'waiting-approval': 'Approval required',
  done: 'Completed',
};

export type ThinkingOrbTone = 'monochrome' | 'accent';
export type ThinkingOrbAccent = 'cobalt' | 'iris' | 'amethyst' | 'cerulean' | 'solar' | 'crimson';
export type ThinkingOrbSize = 'xs' | 'sm' | 'md' | 'lg';
export type ThinkingOrbLabelVisibility = 'visible' | 'sr-only';

export interface ThinkingOrbProps extends HTMLAttributes<HTMLDivElement> {
  state?: ThinkingOrbState;
  /** Default `'monochrome'` renders a razor-sharp white/silver (dark) or graphite (light) 3D dot-matrix sphere with zero neon glow halo. @default 'monochrome' */
  tone?: ThinkingOrbTone;
  /** Explicit jewel color override (switches the orb to that jewel palette). */
  accent?: ThinkingOrbAccent;
  size?: ThinkingOrbSize;
  label?: ReactNode;
  showLabel?: boolean;
  labelVisibility?: ThinkingOrbLabelVisibility;
  cursorGravity?: boolean;
  showChamber?: boolean;
  paused?: boolean;
  autoPauseOffscreen?: boolean;
}

type Rgb = readonly [number, number, number];

interface OrbPalette {
  solid: Rgb;
  bright: Rgb;
  deep: Rgb;
  warning: Rgb;
  success: Rgb;
  highlight: Rgb;
  monochrome: boolean;
  darkSurface: boolean;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const ORB_CONTAINER_SIZES: Record<ThinkingOrbSize, string> = {
  xs: 'size-5',
  sm: 'size-8',
  md: 'size-16',
  lg: 'size-28',
};

const ORB_PIXEL_FALLBACK: Record<ThinkingOrbSize, number> = {
  xs: 20,
  sm: 32,
  md: 64,
  lg: 112,
};

const LABEL_SIZES: Record<ThinkingOrbSize, string> = {
  xs: 'text-xs',
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-sm',
};

const TAU = Math.PI * 2;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

let sharedColorProbe: CanvasRenderingContext2D | null | undefined;

function getColorProbe(): CanvasRenderingContext2D | null {
  if (sharedColorProbe !== undefined) return sharedColorProbe;
  if (typeof document === 'undefined') {
    sharedColorProbe = null;
    return null;
  }
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 1;
  sharedColorProbe = c.getContext('2d', { willReadFrequently: true });
  return sharedColorProbe;
}

function parseCssColorToRgb(raw: string, fallback: Rgb): Rgb {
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

  const rgbMatch = s.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  if (rgbMatch) {
    const r = Math.round(Number(rgbMatch[1]));
    const g = Math.round(Number(rgbMatch[2]));
    const b = Math.round(Number(rgbMatch[3]));
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
  }

  const probe = getColorProbe();
  if (probe) {
    try {
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = s;
      probe.fillRect(0, 0, 1, 1);
      const d = probe.getImageData(0, 0, 1, 1).data;
      if ((d[3] ?? 0) > 0) {
        return [d[0] ?? fallback[0], d[1] ?? fallback[1], d[2] ?? fallback[2]];
      }
    } catch {
      return fallback;
    }
  }

  return fallback;
}

function rgba(rgb: Rgb, alpha: number): string {
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a.toFixed(4)})`;
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  const k = Math.max(0, Math.min(1, t));
  return [
    Math.round(a[0] + (b[0] - a[0]) * k),
    Math.round(a[1] + (b[1] - a[1]) * k),
    Math.round(a[2] + (b[2] - a[2]) * k),
  ];
}

function detectDarkBackdrop(el: Element | null): boolean {
  if (typeof document === 'undefined') return true;
  const chamber = el?.closest('[data-ol-chamber-tone]');
  const chamberTone = chamber?.getAttribute('data-ol-chamber-tone');
  if (chamberTone === 'darkroom') return true;
  if (chamberTone === 'porcelain' || chamberTone === 'pearl' || chamberTone === 'ceramic') {
    return false;
  }

  const themed = el?.closest('[data-theme], .dark, .light') ?? document.documentElement;
  const attr = themed.getAttribute('data-theme');
  if (attr === 'dark') return true;
  if (attr === 'light') return false;
  if (themed.classList.contains('dark')) return true;
  if (themed.classList.contains('light')) return false;

  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

function readOrbPalette(
  el: Element | null,
  tone: ThinkingOrbTone,
  accent?: ThinkingOrbAccent,
): OrbPalette {
  const darkSurface = detectDarkBackdrop(el);
  const monochrome = tone === 'monochrome' && !accent;

  if (monochrome) {
    // Pure achromatic white/silver (dark) & crisp graphite (light) — zero neon blue halo
    if (darkSurface) {
      return {
        solid: [204, 204, 204],
        bright: [248, 248, 248],
        deep: [108, 108, 108],
        warning: [232, 232, 232],
        success: [244, 244, 244],
        highlight: [255, 255, 255],
        monochrome: true,
        darkSurface: true,
      };
    }
    return {
      solid: [36, 36, 36],
      bright: [20, 20, 20],
      deep: [124, 124, 124],
      warning: [32, 32, 32],
      success: [24, 24, 24],
      highlight: [16, 16, 16],
      monochrome: true,
      darkSurface: false,
    };
  }

  const target = el ?? (typeof document !== 'undefined' ? document.documentElement : null);
  const neutralFg: Rgb = darkSurface ? [242, 242, 242] : [24, 24, 24];
  const neutralHi: Rgb = [255, 255, 255];

  if (!target || typeof getComputedStyle !== 'function') {
    return {
      solid: neutralFg,
      bright: neutralHi,
      deep: neutralFg,
      warning: neutralFg,
      success: neutralFg,
      highlight: neutralHi,
      monochrome: false,
      darkSurface,
    };
  }

  const cs = getComputedStyle(target);
  const read = (name: string) => cs.getPropertyValue(name).trim();

  const solidRaw = accent
    ? read(`--ol-color-jewel-${accent}-solid`) || read('--ol-color-accent-solid')
    : read('--ol-color-accent-solid') || read('--ol-color-jewel-cobalt-solid');
  const brightRaw = accent
    ? read(`--ol-color-jewel-${accent}-bright`) || read('--ol-color-accent-bright')
    : read('--ol-color-accent-bright') || read('--ol-color-jewel-cobalt-bright');
  const deepRaw = accent
    ? read(`--ol-color-jewel-${accent}-deep`) || read('--ol-color-accent-deep')
    : read('--ol-color-accent-deep') || read('--ol-color-jewel-cobalt-deep');

  const fgColor = parseCssColorToRgb(read('--ol-color-fg') || cs.color, neutralFg);
  const whiteColor = parseCssColorToRgb(read('--ol-rim-white'), neutralHi);
  const solid = parseCssColorToRgb(solidRaw, fgColor);
  const bright = parseCssColorToRgb(brightRaw, mixRgb(solid, whiteColor, 0.45));
  const deep = parseCssColorToRgb(deepRaw, mixRgb(solid, fgColor, 0.35));
  const warning = parseCssColorToRgb(read('--ol-color-warning-solid'), solid);
  const success = parseCssColorToRgb(read('--ol-color-success-solid'), solid);

  return {
    solid,
    bright,
    deep,
    warning,
    success,
    highlight: whiteColor,
    monochrome: false,
    darkSurface,
  };
}

function buildFibonacciSphere(count: number): readonly Vec3[] {
  const pts: Vec3[] = [];
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (2 * (i + 0.5)) / count;
    const rad = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = GOLDEN_ANGLE * i;
    pts.push({
      x: Math.cos(theta) * rad,
      y,
      z: Math.sin(theta) * rad,
    });
  }
  return pts;
}

function buildLatitudeDotSphere(rings: number, perRing: number): readonly Vec3[] {
  const pts: Vec3[] = [];
  for (let r = 1; r < rings; r += 1) {
    const phi = (r / rings) * Math.PI;
    const y = Math.cos(phi);
    const ringRad = Math.sin(phi);
    const count = Math.max(6, Math.round(perRing * ringRad));
    for (let i = 0; i < count; i += 1) {
      const theta = (i / count) * TAU;
      pts.push({
        x: Math.cos(theta) * ringRad,
        y,
        z: Math.sin(theta) * ringRad,
      });
    }
  }
  return pts;
}

function buildIcosahedron(): {
  nodes: readonly Vec3[];
  edges: readonly (readonly [number, number])[];
} {
  const phi = (1 + Math.sqrt(5)) / 2;
  const raw: Array<[number, number, number]> = [
    [-1, phi, 0],
    [1, phi, 0],
    [-1, -phi, 0],
    [1, -phi, 0],
    [0, -1, phi],
    [0, 1, phi],
    [0, -1, -phi],
    [0, 1, -phi],
    [phi, 0, -1],
    [phi, 0, 1],
    [-phi, 0, -1],
    [-phi, 0, 1],
  ];

  const nodes: Vec3[] = raw.map(([x, y, z]) => {
    const len = Math.hypot(x, y, z);
    return { x: x / len, y: y / len, z: z / len };
  });

  const edges: Array<[number, number]> = [];
  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      const a = nodes[i];
      const b = nodes[j];
      if (!a || !b) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      if (d < 1.12) {
        edges.push([i, j]);
      }
    }
  }
  return { nodes, edges };
}

interface RadarPing {
  angle: number;
  radius: number;
  priority: number;
}

const FIB_LARGE = buildFibonacciSphere(144);
const FIB_MED = buildFibonacciSphere(108);
const FIB_SMALL = buildFibonacciSphere(42);
const LAT_LARGE = buildLatitudeDotSphere(11, 22);
const LAT_MED = buildLatitudeDotSphere(9, 16);
const LAT_SMALL = buildLatitudeDotSphere(6, 10);
const ICOSA = buildIcosahedron();

const RADAR_PINGS: readonly RadarPing[] = [
  { angle: 0.42, radius: 0.48, priority: 1 },
  { angle: 1.55, radius: 0.72, priority: 0.85 },
  { angle: 2.38, radius: 0.36, priority: 0.92 },
  { angle: 3.45, radius: 0.68, priority: 1 },
  { angle: 4.52, radius: 0.54, priority: 0.88 },
  { angle: 5.48, radius: 0.78, priority: 0.95 },
];

function rotate3D(p: Vec3, rx: number, ry: number): Vec3 {
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = p.x * cosY + p.z * sinY;
  const z1 = -p.x * sinY + p.z * cosY;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = p.y * cosX - z1 * sinX;
  const z2 = p.y * sinX + z1 * cosX;

  return { x: x1, y: y2, z: z2 };
}

function drawSubtleAccentTint(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  pal: OrbPalette,
  intensity: number,
): void {
  // Strictly ZERO radial halo haze in monochrome mode for razor-sharp libraries.dev crispness
  if (pal.monochrome) return;
  const aura = ctx.createRadialGradient(cx, cy, r * 0.06, cx, cy, r * 1.05);
  aura.addColorStop(0, rgba(pal.bright, (pal.darkSurface ? 0.16 : 0.1) * intensity));
  aura.addColorStop(0.55, rgba(pal.solid, (pal.darkSurface ? 0.06 : 0.04) * intensity));
  aura.addColorStop(1, rgba(pal.solid, 0));
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.05, 0, TAU);
  ctx.fill();
}

function drawOrbFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: ThinkingOrbState,
  t: number,
  stateElapsed: number,
  gx: number,
  gy: number,
  pal: OrbPalette,
): void {
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.5;
  const R = Math.min(w, h) * 0.44;
  const compact = R < 15;
  const medium = R < 30;
  const { solid, bright, deep, warning, success, highlight, darkSurface, monochrome } = pal;

  const mainCol = monochrome ? solid : darkSurface ? bright : solid;
  const coreCol = monochrome ? highlight : darkSurface ? mixRgb(bright, highlight, 0.6) : bright;
  const backCol = deep;
  const gravX = gx * R * 0.14;
  const gravY = gy * R * 0.14;

  switch (state) {
    case 'idle': {
      // 1. Razor-sharp libraries.dev 3D Fibonacci dot-matrix sphere (zero fuzzy glow!)
      drawSubtleAccentTint(ctx, cx + gravX * 0.35, cy + gravY * 0.35, R, pal, 0.5);
      const pts = compact ? FIB_SMALL : medium ? FIB_MED : FIB_LARGE;
      const breathe = 1 + 0.03 * Math.sin(t * 1.15);
      const ry = t * 0.36 + gx * 0.5;
      const rx = 0.28 + Math.sin(t * 0.42) * 0.1 + gy * 0.5;
      const focal = 3.2;

      const projected = pts.map((p) => {
        const rot = rotate3D(p, rx, ry);
        const persp = focal / (focal - rot.z);
        return {
          x: cx + gravX * 0.35 + rot.x * R * 0.86 * breathe * persp,
          y: cy + gravY * 0.35 + rot.y * R * 0.86 * breathe * persp,
          z: rot.z,
        };
      });
      projected.sort((a, b) => a.z - b.z);

      for (const pt of projected) {
        const depth = (pt.z + 1) * 0.5;
        const dotR = Math.max(0.65, (compact ? 0.72 : 0.65 + depth * 0.75) * (R / 42 + 0.45));
        const col = depth > 0.62 ? coreCol : depth > 0.3 ? mainCol : backCol;
        const alpha = darkSurface ? 0.14 + depth * 0.84 : 0.16 + depth * 0.78;
        ctx.fillStyle = rgba(col, alpha);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, dotR, 0, TAU);
        ctx.fill();
      }
      break;
    }

    case 'listening': {
      // 2. Precision concentric acoustic dot-matrix rings undulating smoothly
      drawSubtleAccentTint(ctx, cx, cy, R, pal, 0.7);
      const ringCount = compact ? 3 : 4;
      for (let k = 0; k < ringCount; k += 1) {
        const phase = (t * 0.52 + k / ringCount) % 1;
        const ringR = R * (0.2 + phase * 0.82);
        const fade = Math.sin(phase * Math.PI);
        const dotCount = compact ? 14 : 24 + k * 6;
        for (let i = 0; i < dotCount; i += 1) {
          const a = (i / dotCount) * TAU + t * (k % 2 === 0 ? 0.18 : -0.14);
          const harmonic = 1 + 0.06 * Math.sin(5 * a + t * 3.6 + k) * fade;
          const px = cx + gravX * 0.3 * phase + Math.cos(a) * ringR * harmonic;
          const py = cy + gravY * 0.3 * phase + Math.sin(a) * ringR * harmonic;
          const dotR = Math.max(0.7, R * (0.018 + fade * 0.016));
          ctx.fillStyle = rgba(fade > 0.6 ? coreCol : mainCol, fade * 0.88);
          ctx.beginPath();
          ctx.arc(px, py, dotR, 0, TAU);
          ctx.fill();
        }
      }

      // Crisp micro center pulse dot
      const coreR = Math.max(1.6, R * (0.075 + 0.018 * Math.sin(t * 4.2)));
      ctx.fillStyle = rgba(coreCol, 0.94);
      ctx.beginPath();
      ctx.arc(cx + gravX * 0.2, cy + gravY * 0.2, coreR, 0, TAU);
      ctx.fill();
      break;
    }

    case 'thinking': {
      // 3. Libraries.dev "Solving/Working" precision latitude 3D dot-matrix sphere with counter-spin wave
      drawSubtleAccentTint(ctx, cx, cy, R, pal, 0.75);
      const pts = compact ? LAT_SMALL : medium ? LAT_MED : LAT_LARGE;
      const focal = 3.1;
      const ryBase = t * 0.78 + gx * 0.55;
      const rxBase = 0.24 + Math.sin(t * 0.65) * 0.16 + gy * 0.55;

      const projected = pts.map((p, idx) => {
        const wave = 1 + 0.08 * Math.sin(p.y * 5.2 - t * 3.4 + idx * 0.08);
        const twist = p.y * 0.45 * Math.sin(t * 1.4);
        const rot = rotate3D(
          { x: p.x * wave, y: p.y * wave, z: p.z * wave },
          rxBase,
          ryBase + twist,
        );
        const persp = focal / (focal - rot.z);
        return {
          x: cx + gravX * 0.35 + rot.x * R * 0.86 * persp,
          y: cy + gravY * 0.35 + rot.y * R * 0.86 * persp,
          z: rot.z,
          energy: 0.5 + 0.5 * Math.sin(p.y * 5.2 - t * 3.4),
        };
      });
      projected.sort((a, b) => a.z - b.z);

      for (const pt of projected) {
        const depth = (pt.z + 1) * 0.5;
        const dotR = Math.max(
          0.65,
          (compact ? 0.72 : 0.62 + depth * 0.65 + pt.energy * 0.32) * (R / 42 + 0.44),
        );
        const col = depth > 0.6 ? coreCol : depth > 0.3 ? mainCol : backCol;
        const alpha = (darkSurface ? 0.12 + depth * 0.72 : 0.16 + depth * 0.72) + pt.energy * 0.14;
        ctx.fillStyle = rgba(col, Math.min(1, alpha));
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, dotR, 0, TAU);
        ctx.fill();
      }
      break;
    }

    case 'planning': {
      // 4. Crisp 3D icosahedral node constellation with whisper-thin hairline filaments
      drawSubtleAccentTint(ctx, cx, cy, R, pal, 0.55);
      const ry = t * 0.44 + gx * 0.55;
      const rx = 0.42 + Math.sin(t * 0.35) * 0.2 + gy * 0.55;
      const focal = 3.3;

      const proj = ICOSA.nodes.map((p) => {
        const rot = rotate3D(p, rx, ry);
        const persp = focal / (focal - rot.z);
        return {
          x: cx + gravX * 0.3 + rot.x * R * 0.84 * persp,
          y: cy + gravY * 0.3 + rot.y * R * 0.84 * persp,
          z: rot.z,
        };
      });

      for (let eIdx = 0; eIdx < ICOSA.edges.length; eIdx += 1) {
        const edge = ICOSA.edges[eIdx];
        if (!edge) continue;
        const a = proj[edge[0]];
        const b = proj[edge[1]];
        if (!a || !b) continue;
        const avgDepth = ((a.z + b.z) * 0.5 + 1) * 0.5;
        ctx.strokeStyle = rgba(mainCol, 0.12 + avgDepth * 0.36);
        ctx.lineWidth = Math.max(0.65, R * 0.016);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        if (eIdx % 5 === 0) {
          const prog = (t * 0.85 + eIdx * 0.19) % 1;
          const sx = a.x + (b.x - a.x) * prog;
          const sy = a.y + (b.y - a.y) * prog;
          ctx.fillStyle = rgba(coreCol, 0.92);
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(0.95, R * 0.028), 0, TAU);
          ctx.fill();
        }
      }

      const sortedIdx = proj.map((pt, idx) => ({ pt, idx })).sort((a, b) => a.pt.z - b.pt.z);
      for (const { pt } of sortedIdx) {
        const depth = (pt.z + 1) * 0.5;
        const nodeR = Math.max(0.95, R * (0.024 + depth * 0.022));
        ctx.fillStyle = rgba(depth > 0.56 ? coreCol : mainCol, 0.28 + depth * 0.7);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, nodeR, 0, TAU);
        ctx.fill();
      }
      break;
    }

    case 'searching': {
      // 5. Razor-sharp optical radar sweep illuminating a crisp dot-matrix lattice
      drawSubtleAccentTint(ctx, cx, cy, R, pal, 0.55);
      const sweepAngle = (t * 2.4) % TAU;

      const ringFracs = compact ? [0.55, 0.94] : [0.36, 0.66, 0.94];
      for (const frac of ringFracs) {
        ctx.strokeStyle = rgba(backCol, 0.32);
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.arc(cx, cy, R * frac, 0, TAU);
        ctx.stroke();
      }

      // Clean angular sweep decay
      const wedgeArc = 1.2;
      const slices = compact ? 10 : 18;
      for (let s = 0; s < slices; s += 1) {
        const f0 = s / slices;
        const f1 = (s + 1) / slices;
        const a0 = sweepAngle - wedgeArc * (1 - f0);
        const a1 = sweepAngle - wedgeArc * (1 - f1);
        ctx.fillStyle = rgba(f1 > 0.8 ? coreCol : mainCol, f1 * f1 * (darkSurface ? 0.16 : 0.12));
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, R * 0.94, a0, a1);
        ctx.closePath();
        ctx.fill();
      }

      // Precision leading scan ray
      ctx.strokeStyle = rgba(coreCol, 0.88);
      ctx.lineWidth = Math.max(0.9, R * 0.022);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(sweepAngle) * R * 0.94, cy + Math.sin(sweepAngle) * R * 0.94);
      ctx.stroke();

      // Illuminated dot-matrix blips
      const gridRings = compact ? [0.55] : [0.36, 0.66, 0.92];
      for (let gIdx = 0; gIdx < gridRings.length; gIdx += 1) {
        const gr = gridRings[gIdx] ?? 0.55;
        const count = compact ? 8 : 10 + gIdx * 6;
        for (let i = 0; i < count; i += 1) {
          const a = (i / count) * TAU;
          let delta = (sweepAngle - a) % TAU;
          if (delta < 0) delta += TAU;
          const lit = Math.max(0, 1 - delta / 2.1);
          const bx = cx + gravX * 0.22 + Math.cos(a) * R * gr;
          const by = cy + gravY * 0.22 + Math.sin(a) * R * gr;
          ctx.fillStyle = rgba(lit > 0.55 ? coreCol : mainCol, 0.14 + lit * lit * 0.82);
          ctx.beginPath();
          ctx.arc(bx, by, Math.max(0.75, R * (0.016 + lit * 0.016)), 0, TAU);
          ctx.fill();
        }
      }

      for (const ping of RADAR_PINGS) {
        let delta = (sweepAngle - ping.angle) % TAU;
        if (delta < 0) delta += TAU;
        const energy = Math.exp(-delta * 1.25) * ping.priority;
        const px = cx + gravX * 0.3 + Math.cos(ping.angle) * R * ping.radius;
        const py = cy + gravY * 0.3 + Math.sin(ping.angle) * R * ping.radius;
        ctx.fillStyle = rgba(coreCol, 0.2 + energy * 0.8);
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1.0, R * (0.02 + energy * 0.024)), 0, TAU);
        ctx.fill();
      }
      break;
    }

    case 'tool-calling': {
      // 6. Dual counter-rotating precision hardware dial rings & interlocking ticks
      drawSubtleAccentTint(ctx, cx, cy, R, pal, 0.6);
      const outerPhase = t * 1.25 + 0.18 * Math.sin(t * 3.8);
      const innerPhase = -t * 1.75 - 0.18 * Math.sin(t * 3.8);

      const tickCount = compact ? 12 : 24;
      for (let i = 0; i < tickCount; i += 1) {
        const a = (i / tickCount) * TAU + outerPhase * 0.25;
        const major = i % 3 === 0;
        const r0 = R * (major ? 0.78 : 0.85);
        const r1 = R * 0.96;
        ctx.strokeStyle = rgba(major ? coreCol : backCol, major ? 0.72 : 0.38);
        ctx.lineWidth = Math.max(0.75, R * (major ? 0.024 : 0.015));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.stroke();
      }

      for (let k = 0; k < 4; k += 1) {
        const start = outerPhase + (k * TAU) / 4;
        ctx.strokeStyle = rgba(k % 2 === 0 ? coreCol : mainCol, 0.88);
        ctx.lineWidth = Math.max(1.15, R * 0.036);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx + gravX * 0.18, cy + gravY * 0.18, R * 0.86, start, start + 0.78);
        ctx.stroke();
      }

      for (let k = 0; k < 3; k += 1) {
        const start = innerPhase + (k * TAU) / 3;
        ctx.strokeStyle = rgba(mainCol, 0.78);
        ctx.lineWidth = Math.max(1.05, R * 0.032);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx - gravX * 0.14, cy - gravY * 0.14, R * 0.54, start, start + 1.1);
        ctx.stroke();

        const tipA = start + 1.1;
        ctx.fillStyle = rgba(coreCol, 0.94);
        ctx.beginPath();
        ctx.arc(
          cx - gravX * 0.14 + Math.cos(tipA) * R * 0.54,
          cy - gravY * 0.14 + Math.sin(tipA) * R * 0.54,
          Math.max(1.0, R * 0.03),
          0,
          TAU,
        );
        ctx.fill();
      }

      const coreScale = 0.16 + 0.025 * Math.abs(Math.sin(t * 2.1));
      ctx.save();
      ctx.translate(cx + gravX * 0.22, cy + gravY * 0.22);
      ctx.rotate(Math.PI / 4 + t * 0.65);
      const s = R * coreScale;
      ctx.fillStyle = rgba(coreCol, 0.9);
      ctx.fillRect(-s, -s, s * 2, s * 2);
      ctx.restore();
      break;
    }

    case 'streaming': {
      // 7. Crisp dot-matrix multi-strand flowing sine waves inside circular aperture
      drawSubtleAccentTint(ctx, cx, cy, R, pal, 0.6);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.98, 0, TAU);
      ctx.clip();

      ctx.strokeStyle = rgba(backCol, 0.34);
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.94, 0, TAU);
      ctx.stroke();

      const strandCount = compact ? 3 : 5;
      const dotsPerStrand = compact ? 14 : 24;
      const flowTilt = -0.18 + gy * 0.3;

      ctx.translate(cx, cy);
      ctx.rotate(flowTilt);

      for (let s = 0; s < strandCount; s += 1) {
        const norm = strandCount > 1 ? s / (strandCount - 1) - 0.5 : 0;
        const amp = R * (0.24 + Math.abs(norm) * 0.18);
        const freq = 2.4 + s * 0.38;
        const speed = 3.0 + s * 0.42;
        const phase = s * 1.1;
        const isCenter = s === Math.floor(strandCount / 2);

        for (let i = 0; i < dotsPerStrand; i += 1) {
          const u = (i / (dotsPerStrand - 1)) * 2 - 1;
          const env = Math.cos(u * Math.PI * 0.5) ** 1.15;
          const x = u * R * 0.92;
          const y =
            (norm * R * 0.36 +
              Math.sin(u * freq * Math.PI - t * speed + phase) * amp * 0.62 +
              gravY * 0.4) *
            env;
          const pulse = 0.5 + 0.5 * Math.sin(u * 4.2 - t * 4.5 + s);
          const dotR = Math.max(0.7, R * (isCenter ? 0.022 : 0.017) * (0.65 + pulse * 0.45));
          ctx.fillStyle = rgba(isCenter ? coreCol : mainCol, env * (0.34 + pulse * 0.62));
          ctx.beginPath();
          ctx.arc(x, y, dotR, 0, TAU);
          ctx.fill();
        }
      }

      ctx.restore();
      break;
    }

    case 'waiting-approval': {
      // 8. Poised double-aperture hardware beacon (clean monochrome or semantic warning)
      const activeCol = monochrome ? coreCol : warning;
      const subtleCol = monochrome ? mainCol : warning;
      const breathe = 0.5 + 0.5 * Math.sin(t * 2.0);

      const outerR = R * (0.88 + breathe * 0.035);
      for (let k = 0; k < 4; k += 1) {
        const a0 = k * (TAU / 4) + 0.2;
        const a1 = (k + 1) * (TAU / 4) - 0.2;
        ctx.strokeStyle = rgba(subtleCol, 0.48 + breathe * 0.36);
        ctx.lineWidth = Math.max(1.1, R * 0.032);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, a0, a1);
        ctx.stroke();
      }

      const innerR = R * (0.56 - breathe * 0.02);
      ctx.strokeStyle = rgba(activeCol, 0.72);
      ctx.lineWidth = Math.max(0.95, R * 0.025);
      ctx.beginPath();
      ctx.arc(cx + gravX * 0.18, cy + gravY * 0.18, innerR, 0, TAU);
      ctx.stroke();

      for (let k = 0; k < 4; k += 1) {
        const a = (k * TAU) / 4;
        ctx.fillStyle = rgba(activeCol, 0.92);
        ctx.beginPath();
        ctx.arc(
          cx + Math.cos(a) * outerR,
          cy + Math.sin(a) * outerR,
          Math.max(1.0, R * 0.028),
          0,
          TAU,
        );
        ctx.fill();
      }

      ctx.fillStyle = rgba(activeCol, 0.85 + breathe * 0.15);
      ctx.beginPath();
      ctx.arc(
        cx + gravX * 0.18,
        cy + gravY * 0.18,
        Math.max(2, R * (0.14 + breathe * 0.025)),
        0,
        TAU,
      );
      ctx.fill();
      break;
    }

    case 'done': {
      // 9. Settled precision convergence ring + crisp checkmark
      const settle = Math.min(1, stateElapsed / 0.45);
      const easeOut = 1 - (1 - settle) ** 3;
      const snapScale = 0.84 + 0.16 * easeOut + 0.008 * Math.sin(t * 1.2);
      const ringCol = monochrome ? mainCol : success;
      const markCol = monochrome ? coreCol : darkSurface ? highlight : success;

      ctx.strokeStyle = rgba(ringCol, 0.56 * easeOut);
      ctx.lineWidth = Math.max(1.0, R * 0.028);
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.86 * snapScale, 0, TAU);
      ctx.stroke();

      // 8 symmetric perimeter reticle dots
      const points = 8;
      const outerR = R * 0.86 * snapScale;
      const rot = (1 - easeOut) * 0.4;
      for (let i = 0; i < points; i += 1) {
        const a = (i / points) * TAU - Math.PI / 2 + rot;
        ctx.fillStyle = rgba(markCol, 0.86 * easeOut);
        ctx.beginPath();
        ctx.arc(
          cx + Math.cos(a) * outerR,
          cy + Math.sin(a) * outerR,
          Math.max(0.95, R * 0.028),
          0,
          TAU,
        );
        ctx.fill();
      }

      // Razor-sharp centered checkmark
      ctx.strokeStyle = rgba(markCol, 0.96);
      ctx.lineWidth = Math.max(1.4, R * 0.056);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - R * 0.24 * easeOut, cy + R * 0.02);
      ctx.lineTo(cx - R * 0.05 * easeOut, cy + R * 0.2 * easeOut);
      ctx.lineTo(cx + R * 0.28 * easeOut, cy - R * 0.18 * easeOut);
      ctx.stroke();
      break;
    }
  }
}

/**
 * 9-State Open-Source Agentic ThinkingOrb (100% MIT, Strict CSP, HiDPI Canvas 2D).
 * - Defaults to `tone="monochrome"` (`libraries.dev`-grade razor-sharp pure white/silver
 *   3D Fibonacci dot-matrix sphere in dark mode, crisp graphite dot-matrix sphere in light mode,
 *   ZERO gaudy neon-blue glow halo).
 * - Supports explicit `tone="accent"` or `accent="cobalt|iris|amethyst|cerulean|solar|crimson"`
 *   reading live `--ol-color-jewel-*` tokens via `getComputedStyle`.
 * - Supports real-time `cursorGravity`, automatic offscreen/background hibernation
 *   (`IntersectionObserver` + `visibilitychange`), static `prefers-reduced-motion` fallback,
 *   and pre-mounted `role="status" aria-live="polite"` accessible announcement node.
 */
export function ThinkingOrb({
  state = 'idle',
  tone = 'monochrome',
  accent,
  size = 'md',
  label,
  showLabel = true,
  labelVisibility = 'visible',
  cursorGravity = true,
  showChamber = false,
  paused = false,
  autoPauseOffscreen = true,
  className,
  ...props
}: ThinkingOrbProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inViewport, setInViewport] = useState(true);
  const [tabHidden, setTabHidden] = useState(false);

  const isPaused = paused || !inViewport || tabHidden;
  const resolvedTone: ThinkingOrbTone = accent ? 'accent' : tone;

  const stateRef = useRef({
    state,
    tone: resolvedTone,
    accent,
    size,
    cursorGravity,
    isPaused,
    stateChangedAt: 0,
  });

  const redrawStaticRef = useRef<(() => void) | null>(null);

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
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host || typeof window === 'undefined') return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let reducedMotion = mq?.matches ?? false;

    let cssW = ORB_PIXEL_FALLBACK[stateRef.current.size];
    let cssH = ORB_PIXEL_FALLBACK[stateRef.current.size];
    let dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    let palette = readOrbPalette(host, stateRef.current.tone, stateRef.current.accent);

    const syncSize = () => {
      const rect = host.getBoundingClientRect();
      const fallback = ORB_PIXEL_FALLBACK[stateRef.current.size];
      cssW = rect.width > 1 ? rect.width : fallback;
      cssH = rect.height > 1 ? rect.height : fallback;
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const nextW = Math.max(1, Math.round(cssW * dpr));
      const nextH = Math.max(1, Math.round(cssH * dpr));
      if (canvas.width !== nextW || canvas.height !== nextH) {
        canvas.width = nextW;
        canvas.height = nextH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    const gravity = { tx: 0, ty: 0, x: 0, y: 0 };
    let rafId = 0;
    let elapsed = 0;
    let lastTs = performance.now();
    stateRef.current.stateChangedAt = lastTs;

    const onPointerMove = (e: PointerEvent) => {
      if (!stateRef.current.cursorGravity || stateRef.current.isPaused || reducedMotion) return;
      const rect = host.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) {
        gravity.tx = 0;
        gravity.ty = 0;
        return;
      }
      const strength = Math.min(1, dist / (dist + 160));
      gravity.tx = (dx / dist) * strength;
      gravity.ty = (dy / dist) * strength;
    };

    const onPointerLeave = () => {
      gravity.tx = 0;
      gravity.ty = 0;
    };

    const renderOnce = (staticTime: number) => {
      palette = readOrbPalette(host, stateRef.current.tone, stateRef.current.accent);
      syncSize();
      drawOrbFrame(ctx, cssW, cssH, stateRef.current.state, staticTime, 1, 0, 0, palette);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      const smooth = 1 - Math.exp(-8 * dt);
      const targetX = stateRef.current.cursorGravity ? gravity.tx : 0;
      const targetY = stateRef.current.cursorGravity ? gravity.ty : 0;
      gravity.x += (targetX - gravity.x) * smooth;
      gravity.y += (targetY - gravity.y) * smooth;

      const stateElapsed = Math.max(0.016, (now - stateRef.current.stateChangedAt) / 1000);
      drawOrbFrame(
        ctx,
        cssW,
        cssH,
        stateRef.current.state,
        elapsed,
        stateElapsed,
        gravity.x,
        gravity.y,
        palette,
      );

      if (!stateRef.current.isPaused && !reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const startOrSync = () => {
      palette = readOrbPalette(host, stateRef.current.tone, stateRef.current.accent);
      syncSize();
      if (reducedMotion || stateRef.current.isPaused) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        renderOnce(1.65);
        return;
      }
      if (!rafId) {
        drawOrbFrame(
          ctx,
          cssW,
          cssH,
          stateRef.current.state,
          elapsed || 0.85,
          0.35,
          gravity.x,
          gravity.y,
          palette,
        );
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    redrawStaticRef.current = startOrSync;

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(startOrSync) : null;
    ro?.observe(host);

    const mo =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            palette = readOrbPalette(host, stateRef.current.tone, stateRef.current.accent);
            if (!rafId) renderOnce(elapsed || 1.65);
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
      startOrSync();
    };
    mq?.addEventListener?.('change', onMotionChange);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });

    startOrSync();

    return () => {
      redrawStaticRef.current = null;
      ro?.disconnect();
      mo?.disconnect();
      mq?.removeEventListener?.('change', onMotionChange);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const prev = stateRef.current;
    if (prev.state !== state) {
      prev.state = state;
      prev.stateChangedAt = typeof performance !== 'undefined' ? performance.now() : 0;
    }
    prev.tone = resolvedTone;
    prev.accent = accent;
    prev.size = size;
    prev.cursorGravity = cursorGravity;
    prev.isPaused = isPaused;
    redrawStaticRef.current?.();
  }, [state, resolvedTone, accent, size, isPaused, cursorGravity]);

  const resolvedLabel = label ?? THINKING_ORB_DEFAULT_LABELS[state];
  const effectiveVisibility: ThinkingOrbLabelVisibility = !showLabel ? 'sr-only' : labelVisibility;

  const orbVisual = (
    <div
      ref={hostRef}
      aria-hidden="true"
      data-ol-orb-state={state}
      data-ol-orb-tone={resolvedTone}
      data-ol-jewel={accent}
      data-ol-orb-size={size}
      data-ol-orb-paused={isPaused ? 'true' : 'false'}
      className={cn(
        'ol-thinking-orb relative inline-flex shrink-0 items-center justify-center select-none',
        ORB_CONTAINER_SIZES[size],
      )}
    >
      <canvas ref={canvasRef} className="ol-thinking-orb-canvas block size-full" />
    </div>
  );

  const statusText = (
    <span
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={cn(
        effectiveVisibility === 'sr-only'
          ? 'sr-only'
          : cn(
              'font-medium tracking-[-0.01em] text-fg-muted',
              LABEL_SIZES[size],
              state === 'waiting-approval' && 'text-fg',
              state === 'done' && 'text-fg',
            ),
      )}
    >
      {resolvedLabel}
    </span>
  );

  if (showChamber) {
    return (
      <div className={cn('inline-flex flex-col items-center gap-2.5', className)} {...props}>
        <div
          data-ol-chamber-tone="darkroom"
          data-ol-radius="2xl"
          data-ol-inset="2-5"
          className="ol-chamber ol-optical-chamber ol-concentric-parent inline-flex overflow-clip"
        >
          <div className="ol-chamber-well ol-concentric-child flex size-40 items-center justify-center overflow-clip">
            {orbVisual}
          </div>
        </div>
        {statusText}
      </div>
    );
  }

  return (
    <div
      className={cn(
        size === 'lg' || size === 'md'
          ? 'inline-flex flex-col items-center gap-2'
          : 'inline-flex items-center gap-2',
        className,
      )}
      {...props}
    >
      {orbVisual}
      {statusText}
    </div>
  );
}

export interface ThinkingOrbBeadProps extends HTMLAttributes<HTMLSpanElement> {
  accent: ThinkingOrbAccent;
}

/**
 * Static 14px miniature jewel bead for theme/accent pickers (zero continuous animation).
 */
export function ThinkingOrbBead({ accent, className, ...props }: ThinkingOrbBeadProps) {
  return (
    <span
      aria-hidden="true"
      data-ol-jewel={accent}
      className={cn(
        'ol-jewel-orb-sm relative inline-block size-3.5 shrink-0 overflow-clip rounded-full',
        className,
      )}
      {...props}
    />
  );
}
