import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadBrands } from '../src/brands.ts';
import { composite, contrast, deltaE, hexToOklch, scale } from '../src/color.ts';
import type { AccentId, BrandId, Mode } from '../src/types.ts';

const pkg = new URL('../', import.meta.url);
const read = (path: string): string => readFileSync(new URL(path, pkg), 'utf8');

const BRAND_IDS: readonly BrandId[] = [
  'openlinkos',
  'linkos',
  'linkos-mirrors',
  'linkos-status',
  'origin',
  'beacon',
  'agent',
];
const ACCENT_IDS: readonly AccentId[] = [
  'cobalt',
  'iris',
  'amethyst',
  'cerulean',
  'solar',
  'crimson',
];
const LEGACY_ACCENT_IDS = ['openlinkos', 'linkos', 'origin', 'beacon', 'agent'] as const;
const MODES: readonly Mode[] = ['light', 'dark'];

interface ApiModule {
  ACCENT_IDS: readonly AccentId[];
  DEFAULT_ACCENT: AccentId;
  BRANDS: Record<BrandId, { id: BrandId; defaultAccent: AccentId; mark: Record<Mode, string> }>;
  ACCENTS: Record<
    AccentId,
    { id: AccentId; light: Record<string, unknown>; dark: Record<string, unknown> }
  >;
  TOKENS: Record<
    string,
    {
      type: string;
      light: string;
      dark: string;
      brands?: Record<string, { light: string; dark: string }>;
      accents?: Record<string, { light: string; dark: string }>;
    }
  >;
  resolveColorTokens: (
    mode: Mode,
    accentId?: AccentId,
    brandId?: BrandId,
  ) => Record<string, string>;
}

let tokensCss: string;
let tailwindCss: string;
let fontsCss: string;
let tokensJson: ApiModule['TOKENS'];
let api: ApiModule;

beforeAll(async () => {
  execFileSync(process.execPath, ['scripts/build.ts'], { cwd: pkg, stdio: 'pipe' });
  tokensCss = read('dist/tokens.css');
  tailwindCss = read('dist/tailwind.css');
  fontsCss = read('dist/fonts.css');
  tokensJson = JSON.parse(read('dist/tokens.json')) as ApiModule['TOKENS'];
  api = (await import(new URL('dist/index.js', pkg).href)) as ApiModule;
});

const opaque = (value: string, bg: string): string => {
  const m = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/.exec(value);
  if (!m) return value;
  const hex = `#${[m[1], m[2], m[3]].map((v) => Number(v).toString(16).padStart(2, '0')).join('')}`;
  return composite(hex, Number(m[4]), bg);
};

describe('scales', () => {
  it('reproduces Radix indigo from its solid within a small perceptual distance', () => {
    const radix = {
      light: [
        '#fdfdfe',
        '#f7f9ff',
        '#edf2fe',
        '#e1e9ff',
        '#d2deff',
        '#c1d0ff',
        '#abbdf9',
        '#8da4ef',
        '#3e63dd',
        '#3358d4',
        '#3a5bc7',
        '#1f2d5c',
      ],
      dark: [
        '#11131f',
        '#141726',
        '#182449',
        '#1d2e62',
        '#253974',
        '#304384',
        '#3a4f97',
        '#435db1',
        '#3e63dd',
        '#5472e4',
        '#9eb1ff',
        '#d6e1ff',
      ],
    };
    for (const mode of MODES) {
      const ours = scale({ solid: '#3e63dd', mode, kind: 'accent' });
      ours.forEach((hex, i) => {
        const a = hexToOklch(hex);
        const b = hexToOklch(radix[mode][i]!);
        expect(Math.abs(a.l - b.l), `${mode} step ${i + 1}`).toBeLessThan(0.025);
      });
    }
  });
});

describe('colour difference', () => {
  it('measures distance in OKLab and simulates colour vision deficiency', () => {
    expect(deltaE('#ffffff', '#000000')).toBeCloseTo(100, 3);
    for (const vision of ['protan', 'deutan'] as const) {
      expect(deltaE('#777777', '#333333', vision)).toBeCloseTo(deltaE('#777777', '#333333'), 3);
    }
    expect(deltaE('#d62728', '#2ca02c')).toBeGreaterThan(30);
    expect(deltaE('#d62728', '#2ca02c', 'deutan')).toBeLessThan(5);
  });
});

describe('concrete CSS and Tailwind v4 outputs', () => {
  it('contains zero light-dark() occurrences in CSS outputs', () => {
    expect(tokensCss).not.toContain('light-dark(');
    expect(tailwindCss).not.toContain('light-dark(');
  });

  it('emits required mode, :where default, brand, accent, and density selectors', () => {
    expect(tokensCss).toContain('@layer ol.tokens;');
    expect(tokensCss).toContain(':root, [data-theme="light"], .light {\n    color-scheme: light;');
    expect(tokensCss).toContain(
      ':root[data-theme="dark"], .dark, [data-theme="dark"] {\n    color-scheme: dark;',
    );
    expect(tokensCss).toContain('@media (prefers-color-scheme: dark)');
    expect(tokensCss).toContain(':root:not([data-theme="light"]):not(.light)');
    expect(tokensCss).toContain(
      ':where(:root, .light:not([data-brand], [data-brand] *), [data-theme="light"]:not([data-brand], [data-brand] *))',
    );
    expect(tokensCss).toContain(':where(:root:not([data-theme="light"]):not(.light))');
    expect(tokensCss).toContain(
      ':where(:root[data-theme="dark"], :root.dark, .dark:not([data-brand], [data-brand] *), [data-theme="dark"]:not([data-brand], [data-brand] *))',
    );

    for (const brand of loadBrands()) {
      expect(tokensCss).toContain(`[data-brand="${brand.id}"]`);
      expect(tokensCss).toContain(`[data-brand="${brand.id}"]:not([data-accent])`);
    }
    for (const accentId of ACCENT_IDS) {
      expect(tokensCss).toContain(`[data-accent="${accentId}"]`);
    }
    for (const legacyId of LEGACY_ACCENT_IDS) {
      expect(tokensCss).not.toContain(`[data-accent="${legacyId}"]`);
    }
    expect(tokensCss).toContain('[data-density="compact"] {');
    expect(tokensCss).toContain('[data-density="comfortable"] {');
    expect(tokensCss).toContain('@media (prefers-reduced-transparency: reduce)');
    expect(tokensCss).not.toContain('@scope');
    expect(tokensCss.length).toBeLessThan(80_000);
    expect(tokensCss.split('\n').length).toBeLessThan(2_000);
  });

  it('scopes nested dark/light brand and accent overrides without specificity inversion', () => {
    const lightIs = ':is(.light, [data-theme="light"])';
    const darkIs = ':is(.dark, [data-theme="dark"])';
    for (const target of [
      '[data-brand="beacon"]',
      ':is([data-brand="beacon"]:not([data-accent]), [data-accent="solar"])',
      ':is([data-brand="openlinkos"]:not([data-accent]), [data-accent="cobalt"])',
      '[data-accent="crimson"]',
    ]) {
      // System dark must keep zero extra specificity from :root/:not(.light) and skip .light subtrees
      expect(tokensCss).toContain(
        `:where(:root:not([data-theme="light"]):not(.light))${target}:where(:not(.light, [data-theme="light"]))`,
      );
      expect(tokensCss).toContain(
        `:where(:root:not([data-theme="light"]):not(.light)) ${target}:where(:not(.light, [data-theme="light"], .light *, [data-theme="light"] *))`,
      );
      expect(tokensCss).not.toContain(`:root:not([data-theme="light"]):not(.light) ${target} {`);

      // Ancestor-scoped depth-1 and depth-3 light/dark rules must stay wrapped in :where(...) and stop at opposite themes
      expect(tokensCss).toContain(
        `:where(.light, [data-theme="light"]) ${target}:where(:not(.dark, [data-theme="dark"], ${lightIs} ${darkIs} *))`,
      );
      expect(tokensCss).toContain(
        `:where(.light, [data-theme="light"]) :where(.dark, [data-theme="dark"]) :where(.light, [data-theme="light"]) ${target}:where(:not(.dark, [data-theme="dark"], ${lightIs} ${darkIs} ${lightIs} ${darkIs} *))`,
      );
      expect(tokensCss).toContain(
        `:where(.dark, [data-theme="dark"]) ${target}:where(:not(.light, [data-theme="light"], ${darkIs} ${lightIs} *))`,
      );
      expect(tokensCss).toContain(
        `:where(.dark, [data-theme="dark"]) :where(.light, [data-theme="light"]) :where(.dark, [data-theme="dark"]) ${target}:where(:not(.light, [data-theme="light"], ${darkIs} ${lightIs} ${darkIs} ${lightIs} *))`,
      );

      // Self-scoped .dark[target] / .light[target] must have higher specificity than ancestor rules
      expect(tokensCss).toContain(`.dark${target}, [data-theme="dark"]${target}`);
      expect(tokensCss).toContain(`.light${target}, [data-theme="light"]${target}`);
    }

    // Same-brand and same-accent nesting must allow nested .light/.dark, while excluding other brands/accents
    expect(tokensCss).not.toContain(':where(:root, [data-theme="light"], .light)');
    expect(tokensCss).toContain(
      ':where([data-brand="beacon"]) :where(.light, [data-theme="light"]):where(:not([data-brand]:not([data-brand="beacon"]), [data-brand="beacon"] [data-brand]:not([data-brand="beacon"]) *))',
    );
    const solarTarget = ':is([data-brand="beacon"]:not([data-accent]), [data-accent="solar"])';
    const solarExclude =
      '[data-accent]:not([data-accent="solar"]), [data-brand]:not([data-accent], [data-brand="beacon"])';
    expect(tokensCss).toContain(
      `:where(${solarTarget}) :where(.light, [data-theme="light"]):where(:not(${solarExclude}, ${solarTarget} :is(${solarExclude}) *))`,
    );
    expect(tokensCss).toContain(
      `:where(${solarTarget}) :where(.dark, [data-theme="dark"]):where(:not(${solarExclude}, ${solarTarget} :is(${solarExclude}) *))`,
    );

    // Outer [data-accent] without matching brand must exclude inner [data-brand]:not([data-accent])
    const crimsonExclude =
      '[data-accent]:not([data-accent="crimson"]), [data-brand]:not([data-accent])';
    expect(tokensCss).toContain(
      `:where([data-accent="crimson"]) :where(.dark, [data-theme="dark"]):where(:not(${crimsonExclude}, [data-accent="crimson"] :is(${crimsonExclude}) *))`,
    );
  });

  it('keeps [data-brand] blocks scoped to mark tokens and [data-accent] blocks scoped to accent tokens', () => {
    const brandBlockMatch = tokensCss.match(/\[data-brand="beacon"\][^{]*\{([^}]+)\}/);
    expect(brandBlockMatch).not.toBeNull();
    const brandBlock = brandBlockMatch![1]!;
    expect(brandBlock).toContain('--ol-color-mark:');
    expect(brandBlock).toContain('--ol-color-mark-inverse:');
    expect(brandBlock).not.toContain('--ol-color-accent-solid:');
    expect(brandBlock).not.toContain('--ol-color-success-');

    const accentBlockMatch = tokensCss.match(/\[data-accent="cobalt"\][^{]*\{([^}]+)\}/);
    expect(accentBlockMatch).not.toBeNull();
    const accentBlock = accentBlockMatch![1]!;
    expect(accentBlock).toContain('--ol-color-accent-solid:');
    expect(accentBlock).toContain('--ol-color-accent-bright:');
    expect(accentBlock).toContain('--ol-color-accent-deep:');
    expect(accentBlock).toContain('--ol-accent-tint-bg:');
    expect(accentBlock).toContain('--ol-accent-tint-fg:');
    expect(accentBlock).toContain('--ol-color-aurora-a:');
    expect(accentBlock).toContain('--ol-color-series-1:');
    expect(accentBlock).toContain('--ol-color-series-2:');
    expect(accentBlock).not.toContain('--ol-color-mark');
    expect(accentBlock).not.toContain('--ol-color-success-');
    expect(accentBlock).not.toContain('--ol-color-warning-');
    expect(accentBlock).not.toContain('--ol-color-danger-');
    expect(accentBlock).not.toContain('--ol-color-info-');
  });

  it('emits v5 Pure Carbon / Pure Ceramic neutral, bezel, optical material, rim, elevation, radius, motion, and reduced-transparency tokens', () => {
    expect(tokensJson['--ol-color-chamber']?.light).toBe('#101010');
    expect(tokensJson['--ol-color-chamber']?.dark).toBe('#101010');
    expect(tokensJson['--ol-color-bg']?.light).toBe('#f6f6f6');
    expect(tokensJson['--ol-color-bg']?.dark).toBe('#121212');
    expect(tokensJson['--ol-color-shell']?.light).toBe('#ebebeb');
    expect(tokensJson['--ol-color-shell']?.dark).toBe('#171717');
    expect(tokensJson['--ol-color-bg-subtle']?.light).toBe('#efefef');
    expect(tokensJson['--ol-color-bg-subtle']?.dark).toBe('#171717');
    expect(tokensJson['--ol-color-surface']?.light).toBe('#ffffff');
    expect(tokensJson['--ol-color-surface']?.dark).toBe('#181818');
    expect(tokensJson['--ol-color-surface-elevated']?.light).toBe('#f8f8f8');
    expect(tokensJson['--ol-color-surface-elevated']?.dark).toBe('#1b1b1b');
    expect(tokensJson['--ol-color-surface-overlay']?.light).toBe('#ffffff');
    expect(tokensJson['--ol-color-surface-overlay']?.dark).toBe('#202020');
    expect(tokensJson['--ol-color-input-bg']?.light).toBe('#ffffff');
    expect(tokensJson['--ol-color-input-bg']?.dark).toBe('#101010');
    expect(tokensJson['--ol-color-control-bg']?.light).toBe('#ebebeb');
    expect(tokensJson['--ol-color-control-bg']?.dark).toBe('#2a2a2a');
    expect(tokensJson['--ol-color-control-hover']?.light).toBe('#e1e1e1');
    expect(tokensJson['--ol-color-control-hover']?.dark).toBe('#323232');
    expect(tokensJson['--ol-color-control-active']?.light).toBe('#d6d6d6');
    expect(tokensJson['--ol-color-control-active']?.dark).toBe('#262626');
    expect(tokensJson['--ol-color-segment-track']?.light).toBe('#f0f0f0');
    expect(tokensJson['--ol-color-segment-track']?.dark).toBe('#101010');
    expect(tokensJson['--ol-color-segment-thumb']?.light).toBe('#ffffff');
    expect(tokensJson['--ol-color-segment-thumb']?.dark).toBe('#2a2a2a');
    expect(tokensJson['--ol-color-fg']?.light).toBe('#141414');
    expect(tokensJson['--ol-color-fg']?.dark).toBe('#fefefe');
    expect(tokensJson['--ol-color-fg-muted']?.light).toBe('#5c5c5c');
    expect(tokensJson['--ol-color-fg-muted']?.dark).toBe('#a3a3a3');
    expect(tokensCss).toContain('--ol-palette-neutral-9: #808080;');

    // v5 semantic hardware surface tokens
    expect(tokensJson['--ol-surface-canvas']).toMatchObject({ light: '#f6f6f6', dark: '#121212' });
    expect(tokensJson['--ol-surface-stage']).toMatchObject({ light: '#efefef', dark: '#171717' });
    expect(tokensJson['--ol-surface-card']).toMatchObject({ light: '#ffffff', dark: '#181818' });
    expect(tokensJson['--ol-surface-card-hover']).toMatchObject({
      light: '#fafafa',
      dark: '#1c1c1c',
    });
    expect(tokensJson['--ol-surface-inspector']).toMatchObject({
      light: '#f8f8f8',
      dark: '#1b1b1b',
    });
    expect(tokensJson['--ol-surface-floating']).toMatchObject({
      light: '#ffffff',
      dark: '#202020',
    });
    expect(tokensJson['--ol-surface-pill']).toMatchObject({ light: '#ebebeb', dark: '#2a2a2a' });
    expect(tokensJson['--ol-surface-pill-hover']).toMatchObject({
      light: '#e1e1e1',
      dark: '#323232',
    });
    expect(tokensJson['--ol-surface-pill-pressed']).toMatchObject({
      light: '#d6d6d6',
      dark: '#262626',
    });
    expect(tokensJson['--ol-surface-well']).toMatchObject({ light: '#f0f0f0', dark: '#101010' });
    expect(tokensJson['--ol-surface-pill-subtle']).toMatchObject({
      light: 'rgb(0 0 0 / 0.04)',
      dark: 'rgb(255 255 255 / 0.04)',
    });
    expect(tokensJson['--ol-surface-pill-subtle-hover']).toMatchObject({
      light: 'rgb(0 0 0 / 0.07)',
      dark: 'rgb(255 255 255 / 0.08)',
    });
    expect(tokensJson['--ol-surface-pill-active']).toMatchObject({
      light: '#ffffff',
      dark: 'rgb(255 255 255 / 0.12)',
    });
    expect(tokensJson['--ol-accent-tint-bg']).toMatchObject({
      light: 'rgb(0 113 252 / 0.1)',
      dark: 'rgb(0 113 252 / 0.16)',
    });
    expect(tokensJson['--ol-accent-tint-fg']).toMatchObject({
      light: '#0058c7',
      dark: '#7db4ff',
    });

    for (let step = 1; step <= 10; step += 1) {
      const key = `--ol-color-gray-alpha-${step}`;
      expect(tokensJson[key]?.light, `missing ${key} light`).toMatch(/^rgb\(0 0 0 \/ /);
      expect(tokensJson[key]?.dark, `missing ${key} dark`).toMatch(/^rgb\(255 255 255 \/ /);
    }

    const materialAndRimVars = [
      '--ol-glass-clear-bg',
      '--ol-glass-regular-bg',
      '--ol-glass-thick-bg',
      '--ol-glass-well-bg',
      '--ol-glass-island-bg',
      '--ol-glass-clear-blur',
      '--ol-glass-regular-blur',
      '--ol-glass-thick-blur',
      '--ol-glass-saturate',
      '--ol-glass-saturate-thick',
      '--ol-glass-border-clear',
      '--ol-glass-border-regular',
      '--ol-glass-border-thick',
      '--ol-rim-specular',
      '--ol-rim-specular-strong',
      '--ol-rim-control',
      '--ol-rim-top-inner',
      '--ol-rim-card',
      '--ol-rim-well',
      '--ol-rim-hi',
      '--ol-rim-mid',
      '--ol-rim-lo',
      '--ol-rim-pointer',
      '--ol-rim-caustic',
      '--ol-rim-dome-sheen',
      '--ol-rim-white',
      '--ol-rim-black',
      '--ol-color-control-bg',
      '--ol-color-control-hover',
      '--ol-color-control-active',
      '--ol-color-border-subtle',
      '--ol-color-border-hover',
      '--ol-color-accent-bright',
      '--ol-color-accent-deep',
      '--ol-color-aurora-a',
      '--ol-color-aurora-b',
      '--ol-color-aurora-c',
    ] as const;
    for (const name of materialAndRimVars) {
      const entry = tokensJson[name];
      expect(entry, `missing ${name}`).toBeDefined();
      expect(entry!.light.length).toBeGreaterThan(0);
      expect(entry!.dark.length).toBeGreaterThan(0);
      expect(tokensCss).toContain(`${name}:`);
    }

    expect(tokensJson['--ol-glass-clear-blur']?.light).toBe('16px');
    expect(tokensJson['--ol-glass-regular-blur']?.light).toBe('26px');
    expect(tokensJson['--ol-glass-regular-blur']?.dark).toBe('26px');
    expect(tokensJson['--ol-glass-thick-blur']?.light).toBe('40px');
    expect(tokensJson['--ol-glass-saturate']?.light).toBe('195%');
    expect(tokensJson['--ol-glass-saturate']?.dark).toBe('195%');
    expect(tokensJson['--ol-glass-saturate-thick']?.light).toBe('210%');
    expect(tokensJson['--ol-glass-saturate-thick']?.dark).toBe('210%');

    for (const name of [
      '--ol-shadow-bezel-outer',
      '--ol-shadow-bezel-inner',
      '--ol-shadow-pill',
      '--ol-shadow-pill-active',
      '--ol-shadow-inspector',
      '--ol-shadow-floating',
      '--ol-shadow-recessed',
      '--ol-shadow-glass',
      '--ol-shadow-modal',
      '--ol-shadow-card',
      '--ol-shadow-card-elevated',
      '--ol-shadow-segment-thumb',
      '--ol-shadow-input',
      '--ol-shadow-control',
      '--ol-shadow-control-solid',
    ]) {
      const entry = tokensJson[name];
      expect(entry, `missing ${name}`).toBeDefined();
      expect(entry!.light).not.toBe(entry!.dark);
    }

    expect(tokensJson['--ol-radius-2xl']?.light).toBe('1.25rem');
    expect(tokensJson['--ol-radius-frame']?.light).toBe('1.25rem');
    expect(tokensJson['--ol-radius-3xl']?.light).toBe('1.5rem');
    expect(tokensJson['--ol-radius-bezel-outer']?.light).toBe('1.5rem');
    expect(tokensJson['--ol-radius-bezel-inner']?.light).toBe('0.875rem');
    expect(tokensJson['--ol-duration-instant']?.light).toBe('80ms');
    expect(tokensJson['--ol-duration-fast']?.light).toBe('120ms');
    expect(tokensJson['--ol-duration-normal']?.light).toBe('180ms');
    expect(tokensJson['--ol-duration-slow']?.light).toBe('260ms');
    expect(tokensJson['--ol-duration-slower']?.light).toBe('400ms');
    expect(tokensJson['--ol-ease-exit']?.light).toBe('cubic-bezier(0.22, 1, 0.36, 1)');
    expect(tokensJson['--ol-ease-move']?.light).toBe('cubic-bezier(0.45, 0, 0.2, 1)');
    expect(tokensJson['--ol-ease-spring']?.light).toBe('cubic-bezier(0.34, 1.12, 0.64, 1)');
    expect(tokensJson['--ol-tracking-display']?.light).toBe('-0.025em');
    expect(tokensJson['--ol-tracking-caps']?.light).toBe('0.06em');

    // Verify Pure Carbon & Pure Ceramic HSB brightness deltas (<=7% light, <=12% dark) & ZERO-CHROMA OKLCH guardrail (<=0.002)
    const hsbB = (hex: string): number => {
      const r = Number.parseInt(hex.slice(1, 3), 16) / 255;
      const g = Number.parseInt(hex.slice(3, 5), 16) / 255;
      const b = Number.parseInt(hex.slice(5, 7), 16) / 255;
      return Math.max(r, g, b) * 100;
    };
    const lightBgB = hsbB(tokensJson['--ol-color-bg']!.light);
    const lightSurfaceB = hsbB(tokensJson['--ol-color-surface']!.light);
    expect(lightSurfaceB - lightBgB).toBeGreaterThan(0);
    expect(lightSurfaceB - lightBgB).toBeLessThanOrEqual(7);

    const achromaticSurfaces = [
      '--ol-color-chamber',
      '--ol-color-shell',
      '--ol-color-bg',
      '--ol-color-bg-subtle',
      '--ol-color-surface',
      '--ol-color-surface-elevated',
      '--ol-color-surface-overlay',
      '--ol-color-input-bg',
      '--ol-color-control-bg',
      '--ol-color-control-hover',
      '--ol-color-control-active',
      '--ol-surface-canvas',
      '--ol-surface-stage',
      '--ol-surface-card',
      '--ol-surface-card-hover',
      '--ol-surface-inspector',
      '--ol-surface-floating',
      '--ol-surface-pill',
      '--ol-surface-pill-hover',
      '--ol-surface-pill-pressed',
      '--ol-surface-well',
    ] as const;
    for (const key of achromaticSurfaces) {
      expect(hexToOklch(tokensJson[key]!.light).c, `${key} light chroma`).toBeLessThanOrEqual(
        0.002,
      );
      expect(hexToOklch(tokensJson[key]!.dark).c, `${key} dark chroma`).toBeLessThanOrEqual(0.002);
    }

    const darkBgB = hsbB(tokensJson['--ol-color-bg']!.dark);
    for (const lifted of [
      '--ol-color-bg-subtle',
      '--ol-color-surface',
      '--ol-color-surface-elevated',
      '--ol-color-surface-overlay',
      '--ol-surface-pill',
    ]) {
      const delta = hsbB(tokensJson[lifted]!.dark) - darkBgB;
      expect(delta, `${lifted} dark HSB delta`).toBeGreaterThan(0);
      expect(delta, `${lifted} dark HSB delta`).toBeLessThanOrEqual(12);
    }
    expect(hsbB(tokensJson['--ol-color-chamber']!.dark)).toBeLessThan(darkBgB);

    const rtMatch = tokensCss.match(
      /@media \(prefers-reduced-transparency: reduce\)\s*\{([\s\S]*?\n\s*\})\s*\}/,
    );
    expect(rtMatch).not.toBeNull();
    const rtBlock = rtMatch![1]!;
    expect(rtBlock).toContain(':root[data-theme="dark"]');
    expect(rtBlock).toContain(':root:not([data-theme="light"]):not(.light)');
    for (const expected of [
      '--ol-glass-clear-bg: var(--ol-color-surface);',
      '--ol-glass-regular-bg: var(--ol-color-surface);',
      '--ol-glass-thick-bg: var(--ol-color-surface-overlay);',
      '--ol-glass-well-bg: var(--ol-color-bg-subtle);',
      '--ol-glass-island-bg: var(--ol-color-surface-overlay);',
      '--ol-glass-clear-blur: 0px;',
      '--ol-glass-regular-blur: 0px;',
      '--ol-glass-thick-blur: 0px;',
      '--ol-glass-saturate: 100%;',
      '--ol-glass-saturate-thick: 100%;',
      '--ol-glass-border-clear: var(--ol-color-border);',
      '--ol-glass-border-regular: var(--ol-color-border-strong);',
      '--ol-glass-border-thick: var(--ol-color-border-strong);',
    ]) {
      expect(rtBlock).toContain(expected);
    }
  });

  it('defines every --ol-* variable referenced in tokens.css and tailwind.css', () => {
    const defined = new Set([...tokensCss.matchAll(/(--ol-[a-z0-9-]+)\s*:/g)].map((m) => m[1]!));
    for (const css of [tokensCss, tailwindCss]) {
      for (const m of css.matchAll(/var\((--ol-[a-z0-9-]+)\s*([,)])/g)) {
        if (m[2] === ',') continue;
        expect(defined, m[1]).toContain(m[1]!);
      }
    }
    for (const name of Object.keys(tokensJson)) {
      expect(defined, name).toContain(name);
    }
  });

  it('emits valid Tailwind v4 @custom-variant dark and @theme inline mappings', () => {
    expect(tailwindCss).toContain(
      '@custom-variant dark (&:where(.dark, .dark *, [data-theme="dark"], [data-theme="dark"] *));',
    );
    expect(tailwindCss).toContain('@theme inline {');
    for (const expected of [
      '--color-bg: var(--ol-color-bg);',
      '--color-surface: var(--ol-color-surface);',
      '--color-surface-stage: var(--ol-surface-stage);',
      '--color-surface-card: var(--ol-surface-card);',
      '--color-surface-inspector: var(--ol-surface-inspector);',
      '--color-surface-floating: var(--ol-surface-floating);',
      '--color-surface-pill: var(--ol-surface-pill);',
      '--color-surface-well: var(--ol-surface-well);',
      '--color-accent-tint-bg: var(--ol-accent-tint-bg);',
      '--color-accent-tint-fg: var(--ol-accent-tint-fg);',
      '--color-accent-solid: var(--ol-color-accent-solid);',
      '--color-accent-solid-hover: var(--ol-color-accent-solid-hover);',
      '--color-accent-bright: var(--ol-color-accent-bright);',
      '--color-accent-deep: var(--ol-color-accent-deep);',
      '--color-aurora-a: var(--ol-color-aurora-a);',
      '--color-aurora-b: var(--ol-color-aurora-b);',
      '--color-aurora-c: var(--ol-color-aurora-c);',
      '--color-mark: var(--ol-color-mark);',
      '--color-success-solid: var(--ol-color-success-solid);',
      '--font-sans: var(--ol-font-family-sans);',
      '--font-sans-zh: var(--ol-font-family-sans-zh);',
      '--font-mono: var(--ol-font-family-mono);',
      '--radius-control: var(--ol-radius-control);',
      '--radius-2xl: var(--ol-radius-2xl);',
      '--radius-3xl: var(--ol-radius-3xl);',
      '--radius-frame: var(--ol-radius-frame);',
      '--radius-bezel-outer: var(--ol-radius-bezel-outer);',
      '--radius-bezel-inner: var(--ol-radius-bezel-inner);',
      '--shadow-md: var(--ol-shadow-md);',
      '--shadow-bezel-outer: var(--ol-shadow-bezel-outer);',
      '--shadow-bezel-inner: var(--ol-shadow-bezel-inner);',
      '--shadow-pill: var(--ol-shadow-pill);',
      '--shadow-pill-active: var(--ol-shadow-pill-active);',
      '--shadow-inspector: var(--ol-shadow-inspector);',
      '--shadow-floating: var(--ol-shadow-floating);',
      '--shadow-recessed: var(--ol-shadow-recessed);',
      '--shadow-glass: var(--ol-shadow-glass);',
      '--shadow-modal: var(--ol-shadow-modal);',
      '--spacing-4: var(--ol-space-4);',
      '--ease-standard: var(--ol-ease-standard);',
      '--ease-spring: var(--ol-ease-spring);',
      '--color-glass-clear-bg: var(--ol-glass-clear-bg);',
      '--color-glass-regular-bg: var(--ol-glass-regular-bg);',
      '--color-glass-thick-bg: var(--ol-glass-thick-bg);',
      '--color-glass-well-bg: var(--ol-glass-well-bg);',
      '--color-glass-island-bg: var(--ol-glass-island-bg);',
      '--color-glass-border-clear: var(--ol-glass-border-clear);',
      '--color-glass-border-regular: var(--ol-glass-border-regular);',
      '--color-glass-border-thick: var(--ol-glass-border-thick);',
      '--blur-glass-clear: var(--ol-glass-clear-blur);',
      '--blur-glass-regular: var(--ol-glass-regular-blur);',
      '--blur-glass-thick: var(--ol-glass-thick-blur);',
      '--shadow-rim-specular: var(--ol-rim-specular);',
      '--shadow-rim-specular-strong: var(--ol-rim-specular-strong);',
      '--shadow-rim-control: var(--ol-rim-control);',
      '--shadow-rim-well: var(--ol-rim-well);',
      '--color-rim-hi: var(--ol-rim-hi);',
      '--color-rim-mid: var(--ol-rim-mid);',
      '--color-rim-lo: var(--ol-rim-lo);',
      '--color-rim-pointer: var(--ol-rim-pointer);',
      '--color-rim-caustic: var(--ol-rim-caustic);',
      '--color-rim-dome-sheen: var(--ol-rim-dome-sheen);',
    ]) {
      expect(tailwindCss).toContain(expected);
    }
  });
});

describe('fonts and JSON/TS exports', () => {
  it('ships self-hosted Geist fonts and valid fonts.css', () => {
    expect(fontsCss).toContain('font-family: "Geist";');
    expect(fontsCss).toContain('font-family: "Geist ZH";');
    expect(fontsCss).toContain('font-family: "Geist Mono";');
    expect(fontsCss).toContain('unicode-range:');

    for (const file of ['fonts/Geist-Variable.woff2', 'fonts/GeistMono-Variable.woff2']) {
      const buf = readFileSync(new URL(`dist/${file}`, pkg));
      expect(buf.subarray(0, 4).toString('latin1'), file).toBe('wOF2');
    }
    expect(read('dist/fonts/LICENSE-geist.txt')).toMatch(/SIL Open Font License/);
  });

  it('exports BRANDS, ACCENTS, TOKENS, and resolveColorTokens matching JSON artifacts', () => {
    expect(existsSync(new URL('dist/index.d.ts', pkg))).toBe(true);
    expect(api.ACCENT_IDS).toEqual([...ACCENT_IDS]);
    expect(api.DEFAULT_ACCENT).toBe('cobalt');
    expect(Object.keys(api.BRANDS)).toEqual([...BRAND_IDS]);
    expect(Object.keys(api.ACCENTS)).toEqual([...ACCENT_IDS]);
    for (const legacyId of LEGACY_ACCENT_IDS) {
      expect(Object.keys(api.ACCENTS)).not.toContain(legacyId);
    }
    expect(api.TOKENS).toEqual(tokensJson);

    const lightTree = JSON.parse(read('dist/tokens.light.json')) as Record<string, unknown>;
    const darkTree = JSON.parse(read('dist/tokens.dark.json')) as Record<string, unknown>;
    expect(lightTree).toHaveProperty('color.accent.solid.$value');
    expect(darkTree).toHaveProperty('color.accent.solid.$value');

    const countLeaves = (node: unknown): number => {
      if (!node || typeof node !== 'object') return 0;
      if ('$value' in node) return 1;
      return Object.values(node).reduce<number>((sum, v) => sum + countLeaves(v), 0);
    };
    const resolvedCount = countLeaves(lightTree);
    expect(countLeaves(darkTree)).toBe(resolvedCount);

    const readme = read('README.md');
    expect(readme).toContain(`${resolvedCount} resolved tokens`);
    expect(readme).toContain('Pure Ceramic');
    expect(readme).toContain('Pure Carbon');
    expect(readme).not.toMatch(/Snowy Slate|#858b94|#78859c/i);
  });

  it('decouples brand.mark from uiAccent while supporting fallback when accentId is omitted', () => {
    const decoupled = api.resolveColorTokens('dark', 'cobalt', 'beacon');
    expect(decoupled['--ol-color-mark']).toBe('#ff7728');
    expect(decoupled['--ol-color-accent-solid']).toBe('#006bfc');
    expect(decoupled['--ol-color-accent-bright']).toBe('#7db4ff');
    expect(decoupled['--ol-color-accent-deep']).toBe('#0058c7');
    expect(decoupled['--ol-color-aurora-a']).toBe('#0071fc');
    expect(decoupled['--ol-color-series-2']).toBe('#f57323');

    const fallback = api.resolveColorTokens('dark', undefined, 'beacon');
    expect(fallback['--ol-color-mark']).toBe('#ff7728');
    expect(fallback['--ol-color-accent-solid']).toBe('#b84400');
    expect(fallback['--ol-color-series-2']).toBe('#3a74f1');
    expect(fallback['--ol-color-series-8']).toBe('#31c3b5');

    const cerulean = api.resolveColorTokens('light', 'cerulean');
    expect(cerulean['--ol-color-mark']).toBe('#2563eb');
    expect(cerulean['--ol-color-accent-solid']).toBe('#007a9f');
    expect(cerulean['--ol-color-series-3']).toBe('#4f46e5');
    expect(cerulean['--ol-color-series-4']).toBe('#a61b5b');

    expect(() => api.resolveColorTokens('sepia' as Mode)).toThrow(/Unknown mode/);
    expect(() => api.resolveColorTokens('light', 'unknown' as AccentId)).toThrow();
    expect(() => api.resolveColorTokens('light', 'linkos' as AccentId)).toThrow();
    expect(() => api.resolveColorTokens('light', 'openlinkos' as AccentId)).toThrow();
    expect(() => api.resolveColorTokens('light', 'cobalt', 'unknown' as BrandId)).toThrow();
    expect(() => api.resolveColorTokens('light', 'toString' as AccentId)).toThrow();
    expect(() => api.resolveColorTokens('light', 'cobalt', 'toString' as BrandId)).toThrow();
  });

  it('keeps status tokens strictly isolated from brand and accent changes', () => {
    const statusKeys = Object.keys(tokensJson).filter((k) =>
      /^--ol-color-(success|warning|danger|info)-/.test(k),
    );
    expect(statusKeys.length).toBeGreaterThanOrEqual(40);
    for (const mode of MODES) {
      const baseline = api.resolveColorTokens(mode, 'cobalt', 'openlinkos');
      for (const brandId of BRAND_IDS) {
        for (const accentId of ACCENT_IDS) {
          const current = api.resolveColorTokens(mode, accentId, brandId);
          for (const key of statusKeys) {
            expect(current[key], `${mode} ${brandId}/${accentId} ${key}`).toBe(baseline[key]);
          }
        }
      }
    }
  });
});

describe('chart series twin avoidance per accent', () => {
  it('swaps a series slot only when it would twin series-1 (including CVD on slots 2-4)', () => {
    const series1 = tokensJson['--ol-color-series-1']!;
    for (const accentId of ACCENT_IDS) {
      const own = series1.accents?.[accentId] ?? series1;
      for (let n = 2; n <= 8; n++) {
        const slot = tokensJson[`--ol-color-series-${n}`]!;
        const mine = slot.accents?.[accentId] ?? slot;
        const twin = MODES.some(
          (m) =>
            deltaE(own[m], slot[m]) < 15 ||
            (n <= 4 &&
              (deltaE(own[m], slot[m], 'protan') < 8 || deltaE(own[m], slot[m], 'deutan') < 8)),
        );
        const kept = mine.light === slot.light && mine.dark === slot.dark;
        expect(kept, `${accentId} series ${n}`).toBe(!twin);
      }
    }
  });
});

describe('WCAG AA contrast and Machado CVD across (brand × accent × mode)', () => {
  const surfaces = [
    'shell',
    'bg',
    'bg-subtle',
    'surface',
    'surface-elevated',
    'surface-overlay',
    'input-bg',
  ];

  for (const brandId of BRAND_IDS) {
    for (const accentId of ACCENT_IDS) {
      for (const mode of MODES) {
        it(`${brandId} × ${accentId} (${mode}): passes text, solid, solid-hover, brand-panel, control & chart checks`, () => {
          const map = api.resolveColorTokens(mode, accentId, brandId);
          const c = (n: string): string => {
            const val = map[`--ol-color-${n}`];
            if (!val) throw new Error(`missing --ol-color-${n}`);
            return val;
          };
          const ratio = (fg: string, back: string): number =>
            contrast(opaque(c(fg), c('bg')), opaque(c(back), c('bg')));

          for (const s of surfaces) {
            for (const t of ['fg', 'fg-muted', 'fg-subtle']) {
              expect(ratio(t, s), `${t} on ${s}`).toBeGreaterThanOrEqual(4.5);
            }
            expect(ratio('border-input', s), `border-input on ${s}`).toBeGreaterThanOrEqual(3);
            expect(ratio('icon-subtle', s), `icon-subtle on ${s}`).toBeGreaterThanOrEqual(3);
            expect(ratio('focus-ring', s), `focus-ring on ${s}`).toBeGreaterThanOrEqual(3);
          }
          expect(ratio('fg-muted', 'fill')).toBeGreaterThanOrEqual(4.5);

          for (const tone of ['accent', 'success', 'warning', 'danger', 'info']) {
            for (const s of [...surfaces, `${tone}-bg`]) {
              expect(ratio(`${tone}-text`, s), `${tone}-text on ${s}`).toBeGreaterThanOrEqual(4.5);
            }
            expect(
              ratio(`${tone}-on-solid`, `${tone}-solid`),
              `${tone} solid`,
            ).toBeGreaterThanOrEqual(4.5);
            expect(
              ratio(`${tone}-on-solid`, `${tone}-solid-hover`),
              `${tone} solid-hover`,
            ).toBeGreaterThanOrEqual(4.5);
          }

          expect(ratio('on-brand-panel', 'brand-panel')).toBeGreaterThanOrEqual(4.5);
          expect(ratio('on-brand-panel-muted', 'brand-panel')).toBeGreaterThanOrEqual(4.5);
          expect(ratio('mark-inverse', 'brand-panel')).toBeGreaterThanOrEqual(3);

          // Verify v5 surgical accent tint pill meets WCAG 2.2 AA (>= 4.5:1) over canvas and floating surfaces
          const accentMeta = api.ACCENTS[accentId][mode] as { tintBg: string; tintFg: string };
          for (const backKey of ['bg', 'surface', 'surface-overlay']) {
            const compositedTint = opaque(accentMeta.tintBg, c(backKey));
            expect(
              contrast(accentMeta.tintFg, compositedTint),
              `accent tintFg on tintBg over ${backKey}`,
            ).toBeGreaterThanOrEqual(4.5);
          }

          const series = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => c(`series-${n}`));
          for (const [i, colour] of series.entries()) {
            for (const s of ['surface', 'bg']) {
              expect(contrast(colour, c(s)), `series-${i + 1} on ${s}`).toBeGreaterThanOrEqual(3);
            }
          }
          const apart = (a: number, b: number): void => {
            const [x, y] = [series[a]!, series[b]!];
            expect(deltaE(x, y), `series ${a + 1}/${b + 1} normal`).toBeGreaterThanOrEqual(15);
            for (const vision of ['protan', 'deutan'] as const) {
              expect(
                deltaE(x, y, vision),
                `series ${a + 1}/${b + 1} ${vision}`,
              ).toBeGreaterThanOrEqual(8);
            }
          };
          for (let i = 0; i < 7; i++) apart(i, i + 1);
          for (let i = 0; i < 4; i++) for (let j = i + 2; j < 4; j++) apart(i, j);
          const [first, ...rest] = series;
          for (const [i, colour] of rest.entries()) {
            expect(deltaE(first!, colour), `series 1/${i + 2}`).toBeGreaterThanOrEqual(15);
          }
        });
      }
    }
  }
});
