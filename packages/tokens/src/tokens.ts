// The token pipeline: reads the design tokens in tokens/*.tokens.json (W3C Design Tokens Community
// Group format), expands palette anchors into 12-step scales for light and dark mode (see color.ts),
// decouples brand marks from UI accents, resolves references for every mode, brand, and accent, and
// returns concrete, light-dark()-free CSS declarations and resolved token metadata.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { type Brand, loadBrands, type Tier } from './brands.ts';
import {
  contrast,
  deltaE,
  hexToOklch,
  type Mode,
  oklchToHex,
  onSolid,
  type Scale,
  scale,
} from './color.ts';
import { ACCENT_IDS, type AccentId, DEFAULT_ACCENT } from './types.ts';

export { ACCENT_IDS, type AccentId, DEFAULT_ACCENT };

export const MODES = ['light', 'dark'] as const satisfies readonly Mode[];
export const EXT = 'com.openlinkos';
export const DEFAULT_BRAND = 'openlinkos' as const;

export type BrandId =
  | 'openlinkos'
  | 'linkos'
  | 'linkos-mirrors'
  | 'linkos-status'
  | 'origin'
  | 'beacon'
  | 'agent';

export interface Accent {
  id: AccentId;
  name: string;
  solid: Record<Mode, string>;
  bright: string;
  deep: string;
  tintBg: Record<Mode, { hex: string; alpha: number }>;
  tintFg: Record<Mode, string>;
  aurora: readonly [string, string, string];
}

const CURATED_ACCENTS: readonly Accent[] = [
  {
    id: 'cobalt',
    name: 'Surgical Cobalt',
    solid: { light: '#006bfc', dark: '#006bfc' },
    bright: '#7db4ff',
    deep: '#0058c7',
    tintBg: {
      light: { hex: '#0071fc', alpha: 0.1 },
      dark: { hex: '#0071fc', alpha: 0.16 },
    },
    tintFg: { light: '#0058c7', dark: '#7db4ff' },
    aurora: ['#0071fc', '#38bdf8', '#7db4ff'],
  },
  {
    id: 'iris',
    name: 'Twilight Iris',
    solid: { light: '#4656de', dark: '#4656de' },
    bright: '#a5acff',
    deep: '#373ec7',
    tintBg: {
      light: { hex: '#4656de', alpha: 0.1 },
      dark: { hex: '#4656de', alpha: 0.18 },
    },
    tintFg: { light: '#373ec7', dark: '#a5acff' },
    aurora: ['#585cf5', '#38bdf8', '#a855f7'],
  },
  {
    id: 'amethyst',
    name: 'Prism Amethyst',
    solid: { light: '#7143d4', dark: '#7143d4' },
    bright: '#c4a5ff',
    deep: '#5d2ec4',
    tintBg: {
      light: { hex: '#7143d4', alpha: 0.1 },
      dark: { hex: '#7143d4', alpha: 0.18 },
    },
    tintFg: { light: '#5d2ec4', dark: '#c4a5ff' },
    aurora: ['#8b5cf6', '#ec4899', '#3b82f6'],
  },
  {
    id: 'cerulean',
    name: 'Glacier Cerulean',
    solid: { light: '#007a9f', dark: '#007a9f' },
    bright: '#5cd8f5',
    deep: '#006280',
    tintBg: {
      light: { hex: '#007a9f', alpha: 0.1 },
      dark: { hex: '#007a9f', alpha: 0.18 },
    },
    tintFg: { light: '#006280', dark: '#5cd8f5' },
    aurora: ['#06b6d4', '#2563eb', '#2dd4bf'],
  },
  {
    id: 'solar',
    name: 'Solar Copper',
    solid: { light: '#b84400', dark: '#b84400' },
    bright: '#ffa05c',
    deep: '#9e3700',
    tintBg: {
      light: { hex: '#b84400', alpha: 0.1 },
      dark: { hex: '#b84400', alpha: 0.18 },
    },
    tintFg: { light: '#9e3700', dark: '#ffa05c' },
    aurora: ['#f97316', '#f59e0b', '#e11d48'],
  },
  {
    id: 'crimson',
    name: 'Optical Crimson',
    solid: { light: '#c31851', dark: '#c31851' },
    bright: '#ff85b0',
    deep: '#a31042',
    tintBg: {
      light: { hex: '#c31851', alpha: 0.1 },
      dark: { hex: '#c31851', alpha: 0.18 },
    },
    tintFg: { light: '#a31042', dark: '#ff85b0' },
    aurora: ['#f43f5e', '#a855f7', '#fb923c'],
  },
];

const BRAND_DEFAULT_ACCENT: Record<BrandId, AccentId> = {
  openlinkos: 'cobalt',
  linkos: 'cerulean',
  'linkos-mirrors': 'cerulean',
  'linkos-status': 'cerulean',
  origin: 'iris',
  beacon: 'solar',
  agent: 'amethyst',
};

export interface BrandWithAccent extends Brand {
  id: BrandId;
  tier: Tier;
  defaultAccent: AccentId;
}

export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
export interface TokenNode {
  $value?: Json;
  $type?: string;
  $description?: string;
  $deprecated?: boolean | string;
  $extensions?: Record<string, Json>;
  [key: string]: Json | undefined;
}

/** A token after flattening: its path, type, and raw values per mode (references unresolved). */
export interface RawToken {
  path: string[];
  type: string;
  description?: string;
  deprecated?: boolean | string;
  value: Record<Mode, Json>;
  density?: Record<string, Json>;
  unit?: string;
}

/** A token with every reference resolved, as CSS-ready strings. */
export interface ResolvedToken {
  name: string;
  path: string[];
  type: string;
  description?: string;
  deprecated?: boolean | string;
  /** CSS value per mode for the default brand and default accent. */
  css: Record<Mode, string>;
  /** CSS value per brand and mode, for brand-mark tokens. */
  brands?: Record<string, Record<Mode, string>>;
  /** CSS value per accent and mode, for accent-dependent tokens. */
  accents?: Record<string, Record<Mode, string>>;
  density?: Record<string, string>;
}

export interface ModeDecls {
  light: string[];
  dark: string[];
}

export interface TokenCss {
  /** Static non-modal tokens (space, size, radius, font, motion, z, focus, text, static colors). */
  staticBase: string[];
  /** Theme-invariant var() aliases referencing modal tokens (re-evaluated at every mode boundary). */
  sharedModalAliases: string[];
  /** Non-brand, non-accent colour and shadow tokens per mode. */
  base: ModeDecls;
  /** Default brand mark tokens per mode. */
  defaultBrand: ModeDecls;
  /** Default UI accent + yielded chart tokens per mode. */
  defaultAccent: ModeDecls;
  /** Brand-mark declarations per brand ID. */
  brands: Record<BrandId, ModeDecls>;
  /** Backward-compatible fallback accent declarations for `[data-brand="<id>"]:not([data-accent])`. */
  brandFallbackAccents: Record<BrandId, ModeDecls>;
  /** UI accent declarations per accent ID for `[data-accent="<id>"]`. */
  accents: Record<AccentId, ModeDecls>;
  /** Density overrides for `[data-density="compact" | "comfortable"]`. */
  densities: Record<'compact' | 'comfortable', string[]>;
}

const isToken = (node: Json | undefined): node is TokenNode & { $value: Json } =>
  typeof node === 'object' && node !== null && !Array.isArray(node) && '$value' in node;

const ext = (node: TokenNode, key: string): Json | undefined => {
  const e = node.$extensions?.[EXT];
  return typeof e === 'object' && e !== null && !Array.isArray(e) ? e[key] : undefined;
};

/** Load all 7 brands (with optical defaultAccent) and the 6 curated standalone UI accents. */
export function loadBrandsAndAccents(): {
  brands: BrandWithAccent[];
  accents: Accent[];
} {
  const loaded = loadBrands();
  const brands: BrandWithAccent[] = loaded.map((b) => {
    const id = b.id as BrandId;
    return {
      ...b,
      id,
      defaultAccent: BRAND_DEFAULT_ACCENT[id],
    };
  });
  return { brands, accents: [...CURATED_ACCENTS] };
}

/** Read and deep-merge every tokens/*.tokens.json file. Two files may not define the same token. */
export function loadSources(dir: string): Record<string, Json> {
  const tree: Record<string, Json> = {};
  const merge = (into: Record<string, Json>, from: Record<string, Json>, at: string[]): void => {
    for (const [key, value] of Object.entries(from)) {
      const existing = into[key];
      if (existing === undefined) {
        into[key] = value;
      } else if (
        !isToken(existing) &&
        !isToken(value) &&
        typeof existing === 'object' &&
        typeof value === 'object' &&
        existing &&
        value &&
        !Array.isArray(existing) &&
        !Array.isArray(value)
      ) {
        merge(existing as Record<string, Json>, value as Record<string, Json>, [...at, key]);
      } else if (!key.startsWith('$')) {
        throw new Error(`token ${[...at, key].join('.')} is defined twice`);
      }
    }
  };
  for (const file of readdirSync(dir)
    .filter((f) => f.endsWith('.tokens.json'))
    .sort()) {
    merge(tree, JSON.parse(readFileSync(join(dir, file), 'utf8')), []);
  }
  return tree;
}

/** A colour value as #rrggbb: a hex string, or a DTCG colour object with `hex` or sRGB components. */
export function colourHex(value: Json): string | null {
  if (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase();
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    if (typeof value.hex === 'string') return value.hex.toLowerCase();
    if (value.colorSpace === 'srgb' && Array.isArray(value.components)) {
      const [r, g, b] = value.components.map((c) => Math.round(Number(c) * 255));
      return `#${[r, g, b].map((c) => (c ?? 0).toString(16).padStart(2, '0')).join('')}`;
    }
  }
  return null;
}

const colourObject = (hex: string, alpha?: number): Json => {
  const comps = [1, 3, 5].map((i) =>
    Number((Number.parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4)),
  );
  return alpha === undefined || alpha === 1
    ? { colorSpace: 'srgb', components: comps, hex }
    : { colorSpace: 'srgb', components: comps, alpha, hex };
};

/** The accessible extras added to every generated scale, including WCAG AA solid-hover. */
function extras(steps: Scale, mode: Mode): Record<string, string> {
  const backgrounds =
    mode === 'light'
      ? [steps[0], steps[1], steps[2], '#ebebeb', '#efefef', '#f0f0f0', '#f6f6f6', '#ffffff']
      : [
          steps[0],
          steps[1],
          steps[2],
          '#101010',
          '#121212',
          '#171717',
          '#181818',
          '#1b1b1b',
          '#202020',
        ];
  const solve = (from: string, ratio: number): string => {
    let c = hexToOklch(from);
    for (let i = 0; i < 200; i++) {
      const hex = oklchToHex(c);
      if (backgrounds.every((bg) => contrast(hex, bg) >= ratio)) return hex;
      c = { ...c, l: c.l + (mode === 'light' ? -0.004 : 0.004) };
    }
    throw new Error(`cannot reach ${ratio}:1 from ${from}`);
  };
  const onSol = onSolid(
    steps[8],
    mode === 'light' ? steps[11] : scale({ solid: steps[8], mode: 'light', kind: 'accent' })[11],
  );
  const solidHover = (() => {
    if (contrast(steps[9], onSol) >= 4.5) return steps[9];
    const base = hexToOklch(steps[8]);
    const dir = onSol === '#ffffff' ? -1 : 1;
    let c = { ...base, l: Math.min(1, Math.max(0, base.l + dir * 0.045)) };
    for (let i = 0; i < 200; i++) {
      const hex = oklchToHex(c);
      if (contrast(hex, onSol) >= 4.5) return hex;
      c = { ...c, l: Math.min(1, Math.max(0, c.l + dir * 0.005)) };
    }
    throw new Error(`cannot reach 4.5:1 solid-hover from ${steps[8]}`);
  })();
  return {
    'text-subtle': solve(steps[9], 4.5),
    'border-input': solve(steps[7], 3),
    'border-input-hover': solve(steps[7], 3.6),
    'on-solid': onSol,
    'solid-hover': solidHover,
  };
}

/** Palette steps as a token subtree for one mode: { "1": {$value}, …, "12", extras }. */
function scaleTree(solid: string, kind: 'neutral' | 'accent', mode: Mode): Record<string, Json> {
  const steps = scale({ solid, mode, kind });
  const out: Record<string, Json> = {};
  steps.forEach((hex, i) => {
    out[String(i + 1)] = { $type: 'color', $value: colourObject(hex) };
  });
  for (const [k, hex] of Object.entries(extras(steps, mode))) {
    out[k] = { $type: 'color', $value: colourObject(hex) };
  }
  return out;
}

/**
 * The palette for one mode, brand, and UI accent:
 * - neutral / status anchors expand into 12-step scales
 * - `brand` expands into mark & mark-inverse from `brand.colors.mark`
 * - `accent` expands into 12-step scale + extras from `accent.solid`
 */
export function expandPalette(
  tree: Record<string, Json>,
  mode: Mode,
  brand: Brand,
  accent: Accent,
): Record<string, Json> {
  const palette = (tree.palette ?? {}) as Record<string, Json>;
  const out: Record<string, Json> = {};
  for (const [name, node] of Object.entries(palette)) {
    if (name.startsWith('$')) continue;
    if (isToken(node)) {
      const kind = ext(node, 'scale');
      const hex = colourHex(mode === 'dark' ? (ext(node, 'dark') ?? node.$value) : node.$value);
      if (!hex) throw new Error(`palette.${name}: expected a colour`);
      out[name] = kind === 'neutral' || kind === 'accent' ? scaleTree(hex, kind, mode) : node;
      continue;
    }
    if (ext(node as TokenNode, 'brand') === true) {
      out[name] = {
        mark: { $type: 'color', $value: colourObject(brand.colors.mark[mode]) },
        'mark-inverse': { $type: 'color', $value: colourObject(brand.colors.mark.dark) },
      };
      continue;
    }
    if (ext(node as TokenNode, 'accent') === true) {
      out[name] = {
        ...scaleTree(accent.solid[mode], 'accent', mode),
        bright: { $type: 'color', $value: colourObject(accent.bright) },
        deep: { $type: 'color', $value: colourObject(accent.deep) },
        'tint-bg': {
          $type: 'color',
          $value: colourObject(accent.tintBg[mode].hex, accent.tintBg[mode].alpha),
        },
        'tint-fg': { $type: 'color', $value: colourObject(accent.tintFg[mode]) },
        'aurora-a': { $type: 'color', $value: colourObject(accent.aurora[0]) },
        'aurora-b': { $type: 'color', $value: colourObject(accent.aurora[1]) },
        'aurora-c': { $type: 'color', $value: colourObject(accent.aurora[2]) },
      };
      continue;
    }
    out[name] = node;
  }
  return out;
}

/** Flatten the non-palette tokens, inheriting $type from enclosing groups. */
export function flatten(tree: Record<string, Json>): RawToken[] {
  const out: RawToken[] = [];
  const walk = (node: Record<string, Json>, path: string[], inherited?: string): void => {
    const type = (node.$type as string | undefined) ?? inherited;
    if (isToken(node)) {
      if (!type) throw new Error(`token ${path.join('.')} has no $type`);
      const dark = ext(node, 'dark');
      const density = ext(node, 'density');
      const unit = ext(node, 'unit');
      out.push({
        path,
        type,
        description: node.$description,
        deprecated: node.$deprecated,
        value: { light: node.$value, dark: dark ?? node.$value },
        density:
          density && typeof density === 'object' && !Array.isArray(density) ? density : undefined,
        unit: typeof unit === 'string' ? unit : undefined,
      });
      return;
    }
    for (const [key, child] of Object.entries(node)) {
      if (
        key.startsWith('$') ||
        typeof child !== 'object' ||
        child === null ||
        Array.isArray(child)
      ) {
        continue;
      }
      walk(child as Record<string, Json>, [...path, key], type);
    }
  };
  for (const [key, child] of Object.entries(tree)) {
    if (key === 'palette' || key.startsWith('$')) continue;
    walk(child as Record<string, Json>, [key]);
  }
  return out;
}

const REF = /\{([^{}]+)\}/g;

/** Look up a dotted path in a tree. */
function lookup(tree: Record<string, Json>, dotted: string): TokenNode | undefined {
  let node: Json | undefined = tree;
  for (const part of dotted.split('.')) {
    if (typeof node !== 'object' || node === null || Array.isArray(node)) return undefined;
    node = (node as Record<string, Json>)[part];
  }
  return isToken(node) ? node : undefined;
}

const px = (d: Json): string => {
  if (typeof d === 'object' && d !== null && !Array.isArray(d) && 'value' in d) {
    const v = Number(d.value);
    return v === 0 ? '0' : `${v}${String(d.unit)}`;
  }
  return String(d);
};

/** A resolved value as CSS, by DTCG type. `unit` applies to number tokens. */
export function toCss(type: string, value: Json, unit?: string): string {
  switch (type) {
    case 'color': {
      if (typeof value === 'string') return value;
      const hex = colourHex(value);
      const alpha =
        typeof value === 'object' && value && !Array.isArray(value) ? value.alpha : undefined;
      if (hex && (alpha === undefined || alpha === 1)) return hex;
      if (hex) {
        const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
        return `rgb(${r} ${g} ${b} / ${Number(alpha)})`;
      }
      throw new Error(`bad colour ${JSON.stringify(value)}`);
    }
    case 'dimension':
    case 'duration':
      return px(value);
    case 'cubicBezier':
      return `cubic-bezier(${(value as number[]).join(', ')})`;
    case 'fontFamily':
      return (Array.isArray(value) ? value : [value])
        .map((f) => (/^[a-z-]+$/i.test(String(f)) && !/\s/.test(String(f)) ? String(f) : `"${f}"`))
        .join(', ');
    case 'fontWeight':
      return String(value);
    case 'number':
      return unit && Number(value) !== 0 ? `${value}${unit}` : String(value);
    case 'typography': {
      const t = value as Record<string, Json>;
      const family = toCss('fontFamily', t.fontFamily ?? 'sans-serif');
      return `${t.fontWeight ?? 400} ${px(t.fontSize ?? '1rem')}/${px(t.lineHeight ?? 'normal')} ${family}`;
    }
    case 'shadow': {
      const layers = Array.isArray(value) ? value : [value];
      return layers
        .map((l) => {
          const s = l as Record<string, Json>;
          return [
            s.inset ? 'inset' : '',
            px(s.offsetX ?? 0),
            px(s.offsetY ?? 0),
            px(s.blur ?? 0),
            px(s.spread ?? 0),
            toCss('color', s.color ?? '#000000'),
          ]
            .filter(Boolean)
            .join(' ');
        })
        .join(', ');
    }
    default:
      return String(value);
  }
}

/** Resolve references in a value against a tree (recursively), returning the referenced raw value. */
export function resolveValue(
  value: Json,
  tree: Record<string, Json>,
  mode: Mode,
  seen: string[] = [],
): Json {
  if (typeof value === 'string') {
    const whole = /^\{([^{}]+)\}$/.exec(value);
    if (whole?.[1]) {
      const name = whole[1];
      if (seen.includes(name)) throw new Error(`reference cycle: ${[...seen, name].join(' -> ')}`);
      const target = lookup(tree, name);
      if (!target) throw new Error(`unresolved reference {${name}}`);
      const raw = mode === 'dark' ? (ext(target, 'dark') ?? target.$value) : target.$value;
      return resolveValue(raw, tree, mode, [...seen, name]);
    }
    if (REF.test(value)) throw new Error(`references must be whole values: ${value}`);
    return value;
  }
  if (Array.isArray(value)) return value.map((v) => resolveValue(v, tree, mode, seen));
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, resolveValue(v, tree, mode, seen)]),
    );
  }
  return value;
}

function usesPalettePrefix(value: Json, tree: Record<string, Json>, prefix: string): boolean {
  const text = JSON.stringify(value);
  if (text.includes(`{palette.${prefix}.`)) return true;
  for (const m of text.matchAll(REF)) {
    const target = m[1] ? lookup(tree, m[1]) : undefined;
    if (
      target &&
      m[1] &&
      !m[1].startsWith('palette.') &&
      usesPalettePrefix(target.$value, tree, prefix)
    ) {
      return true;
    }
  }
  return false;
}

/** Whether a raw value refers to `{palette.brand.*}`. */
export const usesBrand = (value: Json, tree: Record<string, Json>): boolean =>
  usesPalettePrefix(value, tree, 'brand');

/** Whether a raw value refers to `{palette.accent.*}`. */
export const usesAccent = (value: Json, tree: Record<string, Json>): boolean =>
  usesPalettePrefix(value, tree, 'accent');

export const cssName = (path: string[]): string => `--ol-${path.join('-')}`;

/** Two chart series closer than this (deltaE, OKLab ×100) in either mode are twins. */
export const TWIN = 15;
/** Two interfering chart series closer than this under Machado protan/deutan are CVD twins. */
export const CVD_TWIN = 8;

/**
 * The tokens that give way to an accent, by dotted path. In a group with the `reserve` extension
 * (the chart series), the first token is the accent; a later token that would twin it (or fail
 * Machado CVD separation on slots 1-4) takes the next non-interfering reserve colour instead, in
 * both modes, and keeps its place.
 */
export function yieldedTokens(
  sources: Record<string, Json>,
  accent: Accent,
  tree: (mode: Mode) => Record<string, Json>,
): Map<string, TokenNode> {
  const out = new Map<string, TokenNode>();
  const colour = (t: TokenNode, mode: Mode): string => {
    const raw = mode === 'dark' ? (ext(t, 'dark') ?? t.$value) : t.$value;
    const hex = colourHex(resolveValue(raw ?? null, tree(mode), mode, []));
    if (!hex) throw new Error(`expected a colour, got ${JSON.stringify(raw)}`);
    return hex;
  };
  const twins = (a: TokenNode, b: TokenNode, checkCvd: boolean): boolean =>
    MODES.some(
      (m) =>
        deltaE(colour(a, m), colour(b, m)) < TWIN ||
        (checkCvd &&
          (deltaE(colour(a, m), colour(b, m), 'protan') < CVD_TWIN ||
            deltaE(colour(a, m), colour(b, m), 'deutan') < CVD_TWIN)),
    );
  const walk = (node: Record<string, Json>, path: string[]): void => {
    const reserve = ext(node as TokenNode, 'reserve');
    if (Array.isArray(reserve)) {
      const slots = Object.entries(node).filter(
        (e): e is [string, TokenNode & { $value: Json }] => !e[0].startsWith('$') && isToken(e[1]),
      );
      const [first, ...rest] = slots;
      if (!first) return;
      const resolvedSlots: TokenNode[] = slots.map(([, s]) => s);
      let next = 0;
      for (let offset = 0; offset < rest.length; offset++) {
        const idx = offset + 1;
        const entry = rest[offset];
        if (!entry) continue;
        const [key, slot] = entry;
        const checkCvdWithFirst = idx < 4;
        if (!twins(first[1], slot, checkCvdWithFirst)) continue;
        let picked: TokenNode | undefined;
        while (next < reserve.length) {
          const candidate = reserve[next++];
          if (!isToken(candidate)) continue;
          if (twins(first[1], candidate, checkCvdWithFirst)) continue;
          const interferes = resolvedSlots.some((other, j) => {
            if (j === idx || j === 0) return false;
            const isAdjacent = Math.abs(j - idx) === 1;
            const bothTopFour = j < 4 && idx < 4;
            if (!isAdjacent && !bothTopFour) return false;
            return twins(other, candidate, true);
          });
          if (interferes) continue;
          picked = candidate;
          break;
        }
        if (!picked) {
          throw new Error(
            `${[...path, key].join('.')}: no reserve colour left for accent ${accent.id}`,
          );
        }
        resolvedSlots[idx] = picked;
        out.set([...path, key].join('.'), picked);
      }
      return;
    }
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$') || isToken(child)) continue;
      if (typeof child === 'object' && child !== null && !Array.isArray(child)) {
        walk(child, [...path, key]);
      }
    }
  };
  for (const [key, child] of Object.entries(sources)) {
    if (key === 'palette' || key.startsWith('$')) continue;
    if (typeof child === 'object' && child !== null && !Array.isArray(child)) walk(child, [key]);
  }
  return out;
}

/** A token's raw value in one mode. */
const rawValue = (t: TokenNode, mode: Mode): Json =>
  (mode === 'dark' ? (ext(t, 'dark') ?? t.$value) : t.$value) ?? null;

/** Every token resolved for both modes, brands (mark), accents (UI accent + series), and densities. */
export function resolveTokens(dir: string): ResolvedToken[] {
  const sources = loadSources(dir);
  const { brands, accents } = loadBrandsAndAccents();
  const brandById = new Map(brands.map((b) => [b.id, b]));
  const accentById = new Map(accents.map((a) => [a.id, a]));
  const defaultBrandObj = brandById.get(DEFAULT_BRAND);
  const defaultAccentObj = accentById.get(DEFAULT_ACCENT);
  if (!defaultBrandObj || !defaultAccentObj) throw new Error('missing default brand or accent');

  const trees = new Map<string, Record<string, Json>>();
  const tree = (mode: Mode, brandId: BrandId, accentId: AccentId): Record<string, Json> => {
    const key = `${mode}:${brandId}:${accentId}`;
    const existing = trees.get(key);
    if (existing) return existing;
    const b = brandById.get(brandId);
    const a = accentById.get(accentId);
    if (!b || !a) throw new Error(`unknown brand=${brandId} or accent=${accentId}`);
    const built = { ...sources, palette: expandPalette(sources, mode, b, a) };
    trees.set(key, built);
    return built;
  };

  const yielded = new Map(
    accents.map((a) => [a.id, yieldedTokens(sources, a, (m) => tree(m, DEFAULT_BRAND, a.id))]),
  );

  const tokens = flatten(sources);
  return tokens.map((t) => {
    const key = t.path.join('.');
    const isBrand = usesBrand(t.value.light, sources) || usesBrand(t.value.dark, sources);
    const isAccent =
      usesAccent(t.value.light, sources) ||
      usesAccent(t.value.dark, sources) ||
      accents.some((a) => yielded.get(a.id)?.has(key));

    const raw = (accentId: AccentId, m: Mode): Json => {
      const y = yielded.get(accentId)?.get(key);
      return y ? rawValue(y, m) : t.value[m];
    };
    const cssFor = (brandId: BrandId, accentId: AccentId): Record<Mode, string> =>
      Object.fromEntries(
        MODES.map((m) => [
          m,
          toCss(t.type, resolveValue(raw(accentId, m), tree(m, brandId, accentId), m, []), t.unit),
        ]),
      ) as Record<Mode, string>;

    const resolved: ResolvedToken = {
      name: cssName(t.path),
      path: t.path,
      type: t.type,
      description: t.description,
      deprecated: t.deprecated,
      css: cssFor(DEFAULT_BRAND, DEFAULT_ACCENT),
    };
    if (isBrand) {
      resolved.brands = Object.fromEntries(brands.map((b) => [b.id, cssFor(b.id, DEFAULT_ACCENT)]));
    }
    if (isAccent) {
      resolved.accents = Object.fromEntries(
        accents.map((a) => [a.id, cssFor(DEFAULT_BRAND, a.id)]),
      );
    }
    if (t.density) {
      resolved.density = Object.fromEntries(
        Object.entries(t.density).map(([k, v]) => [
          k,
          toCss(
            t.type,
            resolveValue(v, tree('light', DEFAULT_BRAND, DEFAULT_ACCENT), 'light', []),
            t.unit,
          ),
        ]),
      );
    }
    return resolved;
  });
}

// Concrete CSS emission (ZERO `light-dark()`).

const paletteVar = (path: string[]): string => `--ol-${path.join('-')}`;

/** A raw (unresolved) value as CSS, with references to other tokens as var(). */
function cssValue(type: string, value: Json, unit?: string): string {
  if (typeof value === 'string') {
    const whole = /^\{([^{}]+)\}$/.exec(value);
    if (whole?.[1]) return `var(${paletteVar(whole[1].split('.'))})`;
  }
  switch (type) {
    case 'typography': {
      const t = value as Record<string, Json>;
      const part = (v: Json | undefined, ty: string): string => cssValue(ty, v ?? '', undefined);
      return `${part(t.fontWeight, 'fontWeight')} ${part(t.fontSize, 'dimension')}/${part(t.lineHeight, 'dimension')} ${part(t.fontFamily, 'fontFamily')}`;
    }
    case 'shadow': {
      const layers = Array.isArray(value) ? value : [value];
      return layers
        .map((l) => {
          const s = l as Record<string, Json>;
          return [
            s.inset ? 'inset' : '',
            cssValue('dimension', s.offsetX ?? 0),
            cssValue('dimension', s.offsetY ?? 0),
            cssValue('dimension', s.blur ?? 0),
            cssValue('dimension', s.spread ?? 0),
            cssValue('color', s.color ?? '#000000'),
          ]
            .filter(Boolean)
            .join(' ');
        })
        .join(', ');
    }
    default:
      return toCss(type, value, unit);
  }
}

/** Generate concrete CSS declarations separated into light and dark modes (zero `light-dark()`). */
export function tokenCss(dir: string): TokenCss {
  const sources = loadSources(dir);
  const { brands, accents } = loadBrandsAndAccents();
  const defaultBrandObj = brands.find((b) => b.id === DEFAULT_BRAND);
  const defaultAccentObj = accents.find((a) => a.id === DEFAULT_ACCENT);
  if (!defaultBrandObj || !defaultAccentObj) throw new Error('missing default brand or accent');

  const paletteFor = (mode: Mode, b: BrandWithAccent, a: Accent): Record<string, Json> =>
    expandPalette(sources, mode, b, a);

  const scaleDecls = (
    b: BrandWithAccent,
    a: Accent,
    filter: (name: string) => boolean,
  ): ModeDecls => {
    const lightPal = paletteFor('light', b, a);
    const darkPal = paletteFor('dark', b, a);
    const light: string[] = [];
    const dark: string[] = [];
    for (const [name, steps] of Object.entries(lightPal)) {
      if (!filter(name)) continue;
      for (const [step, node] of Object.entries(steps as Record<string, Json>)) {
        const l = toCss('color', (node as TokenNode).$value ?? '');
        const d = toCss(
          'color',
          ((darkPal[name] as Record<string, Json>)[step] as TokenNode).$value ?? '',
        );
        const varName = paletteVar(['palette', name, step]);
        light.push(`${varName}: ${l};`);
        dark.push(`${varName}: ${d};`);
      }
    }
    return { light, dark };
  };

  const rawTokens = flatten(sources);
  const yieldedByAccent = new Map(
    accents.map((a) => [
      a.id,
      yieldedTokens(sources, a, (m) => ({
        ...sources,
        palette: paletteFor(m, defaultBrandObj, a),
      })),
    ]),
  );

  // Collect every path yielded by at least one accent so every accent block resets all yielded slots
  // and `base` never emits them at higher specificity than `:where(...)`.
  const allYieldedPaths = new Set<string>();
  for (const map of yieldedByAccent.values()) {
    for (const key of map.keys()) allYieldedPaths.add(key);
  }

  const staticBase: string[] = [];
  const sharedModalAliases: string[] = [];
  const baseLight: string[] = [];
  const baseDark: string[] = [];
  const brandDependentTokens: RawToken[] = [];
  const accentDependentTokens: RawToken[] = [];
  const densities: Record<'compact' | 'comfortable', string[]> = {
    compact: [],
    comfortable: [],
  };

  const refsModalVar = (css: string): boolean =>
    /var\(--ol-(?:palette|color|surface|accent|shadow|glass|rim)-/.test(css);

  for (const t of rawTokens) {
    const key = t.path.join('.');
    const lightCss = cssValue(t.type, t.value.light, t.unit);
    const darkCss = cssValue(t.type, t.value.dark, t.unit);
    const lDecl = `${cssName(t.path)}: ${lightCss};`;
    const dDecl = `${cssName(t.path)}: ${darkCss};`;

    const isB = usesBrand(t.value.light, sources) || usesBrand(t.value.dark, sources);
    const isA = usesAccent(t.value.light, sources) || usesAccent(t.value.dark, sources);

    if (isB) {
      brandDependentTokens.push(t);
    } else if (isA) {
      accentDependentTokens.push(t);
    } else if (allYieldedPaths.has(key)) {
      // Emitted per-accent in yieldedDecls (and defaultAccent via `:where(...)`).
    } else if (lightCss !== darkCss) {
      baseLight.push(lDecl);
      baseDark.push(dDecl);
    } else if (refsModalVar(lightCss)) {
      sharedModalAliases.push(lDecl);
    } else {
      staticBase.push(lDecl);
    }

    if (t.density) {
      densities.compact.push(lDecl);
      if (t.density.comfortable !== undefined) {
        densities.comfortable.push(
          `${cssName(t.path)}: ${cssValue(t.type, t.density.comfortable, t.unit)};`,
        );
      }
    }
  }

  const resolveTokensFor = (tokensList: RawToken[], b: BrandWithAccent, a: Accent): ModeDecls => {
    const lightTree = { ...sources, palette: paletteFor('light', b, a) };
    const darkTree = { ...sources, palette: paletteFor('dark', b, a) };
    const light: string[] = [];
    const dark: string[] = [];
    for (const t of tokensList) {
      const lVal = toCss(t.type, resolveValue(t.value.light, lightTree, 'light', []), t.unit);
      const dVal = toCss(t.type, resolveValue(t.value.dark, darkTree, 'dark', []), t.unit);
      const lDecl = `${cssName(t.path)}: ${lVal};`;
      const dDecl = `${cssName(t.path)}: ${dVal};`;
      light.push(lDecl);
      if (lDecl !== dDecl) {
        dark.push(dDecl);
      }
    }
    return { light, dark };
  };

  const yieldedDecls = (a: Accent): ModeDecls => {
    const yielded = yieldedByAccent.get(a.id);
    const lightTree = { ...sources, palette: paletteFor('light', defaultBrandObj, a) };
    const darkTree = { ...sources, palette: paletteFor('dark', defaultBrandObj, a) };
    const light: string[] = [];
    const dark: string[] = [];
    for (const t of rawTokens) {
      const key = t.path.join('.');
      if (!allYieldedPaths.has(key)) continue;
      const y = yielded?.get(key);
      const lRaw = y ? rawValue(y, 'light') : t.value.light;
      const dRaw = y ? rawValue(y, 'dark') : t.value.dark;
      const lVal = toCss(t.type, resolveValue(lRaw, lightTree, 'light', []), t.unit);
      const dVal = toCss(t.type, resolveValue(dRaw, darkTree, 'dark', []), t.unit);
      const lDecl = `${cssName(t.path)}: ${lVal};`;
      const dDecl = `${cssName(t.path)}: ${dVal};`;
      light.push(lDecl);
      if (lDecl !== dDecl) {
        dark.push(dDecl);
      }
    }
    return { light, dark };
  };

  const basePalette = scaleDecls(
    defaultBrandObj,
    defaultAccentObj,
    (name) => name !== 'brand' && name !== 'accent',
  );
  const base: ModeDecls = {
    light: [...basePalette.light, ...baseLight],
    dark: [...basePalette.dark, ...baseDark],
  };

  const brandBlock = (b: BrandWithAccent): ModeDecls =>
    resolveTokensFor(brandDependentTokens, b, defaultAccentObj);

  const accentBlock = (a: Accent): ModeDecls => {
    const dep = resolveTokensFor(accentDependentTokens, defaultBrandObj, a);
    const y = yieldedDecls(a);
    return {
      light: [...dep.light, ...y.light],
      dark: [...dep.dark, ...y.dark],
    };
  };

  const perBrand = Object.fromEntries(brands.map((b) => [b.id, brandBlock(b)])) as Record<
    BrandId,
    ModeDecls
  >;
  const perAccent = Object.fromEntries(accents.map((a) => [a.id, accentBlock(a)])) as Record<
    AccentId,
    ModeDecls
  >;
  const brandFallbackAccents = Object.fromEntries(
    brands.map((b) => [b.id, perAccent[b.defaultAccent]]),
  ) as Record<BrandId, ModeDecls>;

  return {
    staticBase,
    sharedModalAliases,
    base,
    defaultBrand: perBrand[DEFAULT_BRAND],
    defaultAccent: perAccent[DEFAULT_ACCENT],
    brands: perBrand,
    brandFallbackAccents,
    accents: perAccent,
    densities,
  };
}
