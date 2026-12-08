// Builds dist/ and src/data.ts from tokens/, src/, and ../../brand/brands.json:
//   tokens.css         concrete light/dark CSS custom properties (ZERO light-dark())
//   tailwind.css       Tailwind CSS v4 @theme inline + @custom-variant dark preset
//   fonts.css, fonts/  self-hosted Geist, Geist ZH, Geist Mono font faces & woff2 files
//   tokens.json        every resolved token for light/dark (and brands/accents where applicable)
//   tokens.light.json  DTCG tree for light mode (default brand & accent)
//   tokens.dark.json   DTCG tree for dark mode (default brand & accent)
//   index.js / .d.ts   browser-safe TS runtime exports (BRANDS, ACCENTS, TOKENS, resolveColorTokens)
// Usage: node scripts/build.ts

import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  type AccentId,
  type BrandId,
  loadBrandsAndAccents,
  MODES,
  type ModeDecls,
  type ResolvedToken,
  resolveTokens,
  tokenCss,
} from '../src/tokens.ts';
import type {
  AccentMeta,
  AccentModeTokens,
  BrandMeta,
  Mode,
  ResolvedTokenEntry,
} from '../src/types.ts';

const pkg = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(pkg, 'dist');
const tokensDir = join(pkg, 'tokens');
const { version } = JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')) as {
  version: string;
};

const indent = (text: string): string =>
  text
    .split('\n')
    .map((l) => (l ? `  ${l}` : l))
    .join('\n');

const block = (selector: string, decls: string[]): string =>
  `${selector} {\n${decls.map((d) => `  ${d}`).join('\n')}\n}`;

const toTarget = (selectors: readonly string[]): string =>
  selectors.length === 1 ? (selectors[0] ?? '') : `:is(${selectors.join(', ')})`;

function modeBlocks(
  selectors: readonly string[],
  values: ModeDecls,
  descendantExclude: string,
): string[] {
  const target = toTarget(selectors);
  const light = ':where(.light, [data-theme="light"])';
  const dark = ':where(.dark, [data-theme="dark"])';
  const lightIs = ':is(.light, [data-theme="light"])';
  const darkIs = ':is(.dark, [data-theme="dark"])';
  const lightSelectors = [
    target,
    `${light} ${target}:where(:not(.dark, [data-theme="dark"], ${lightIs} ${darkIs} *))`,
    `${light} ${dark} ${light} ${target}:where(:not(.dark, [data-theme="dark"], ${lightIs} ${darkIs} ${lightIs} ${darkIs} *))`,
    `.light${target}, [data-theme="light"]${target}`,
    `:where(${target}) ${light}:where(:not(${descendantExclude}))`,
  ];
  const systemDarkSelectors = [
    `:where(:root:not([data-theme="light"]):not(.light))${target}:where(:not(.light, [data-theme="light"]))`,
    `:where(:root:not([data-theme="light"]):not(.light)) ${target}:where(:not(.light, [data-theme="light"], .light *, [data-theme="light"] *))`,
  ];
  const explicitDarkSelectors = [
    `${dark} ${target}:where(:not(.light, [data-theme="light"], ${darkIs} ${lightIs} *))`,
    `${dark} ${light} ${dark} ${target}:where(:not(.light, [data-theme="light"], ${darkIs} ${lightIs} ${darkIs} ${lightIs} *))`,
    `.dark${target}, [data-theme="dark"]${target}`,
    `:where(${target}) ${dark}:where(:not(${descendantExclude}))`,
  ];

  return [
    block(lightSelectors.join(',\n'), values.light),
    `@media (prefers-color-scheme: dark) {\n${indent(
      block(systemDarkSelectors.join(',\n'), values.dark),
    )}\n}`,
    block(explicitDarkSelectors.join(',\n'), values.dark),
  ];
}

function buildTokensCss(): string {
  const {
    staticBase,
    sharedModalAliases,
    base,
    defaultBrand,
    defaultAccent,
    brands,
    accents,
    densities,
  } = tokenCss(tokensDir);
  const { brands: brandList } = loadBrandsAndAccents();

  const sections: string[] = [
    block(':root, [data-theme="light"], .light', [
      'color-scheme: light;',
      ...staticBase,
      ...base.light,
    ]),
    `@media (prefers-color-scheme: dark) {\n${indent(
      block(':root:not([data-theme="light"]):not(.light)', ['color-scheme: dark;', ...base.dark]),
    )}\n}`,
    block(':root[data-theme="dark"], .dark, [data-theme="dark"]', [
      'color-scheme: dark;',
      ...base.dark,
    ]),
    ...(sharedModalAliases.length > 0
      ? [
          block(
            ':root, [data-theme="light"], .light, [data-theme="dark"], .dark',
            sharedModalAliases,
          ),
        ]
      : []),
    block(
      ':where(:root, .light:not([data-brand], [data-brand] *), [data-theme="light"]:not([data-brand], [data-brand] *))',
      defaultBrand.light,
    ),
    block(
      ':where(:root, .light:not([data-brand], [data-brand] *, [data-accent], [data-accent] *), [data-theme="light"]:not([data-brand], [data-brand] *, [data-accent], [data-accent] *))',
      defaultAccent.light,
    ),
    `@media (prefers-color-scheme: dark) {\n${indent(
      block(':where(:root:not([data-theme="light"]):not(.light))', [
        ...defaultBrand.dark,
        ...defaultAccent.dark,
      ]),
    )}\n}`,
    block(
      ':where(:root[data-theme="dark"], :root.dark, .dark:not([data-brand], [data-brand] *), [data-theme="dark"]:not([data-brand], [data-brand] *))',
      defaultBrand.dark,
    ),
    block(
      ':where(:root[data-theme="dark"], :root.dark, .dark:not([data-brand], [data-brand] *, [data-accent], [data-accent] *), [data-theme="dark"]:not([data-brand], [data-brand] *, [data-accent], [data-accent] *))',
      defaultAccent.dark,
    ),
  ];

  const brandsByDeclKey = new Map<string, { brandIds: string[]; values: ModeDecls }>();
  for (const [brandId, values] of Object.entries(brands)) {
    const key = JSON.stringify(values);
    const group = brandsByDeclKey.get(key) ?? { brandIds: [], values };
    group.brandIds.push(brandId);
    brandsByDeclKey.set(key, group);
  }
  for (const { brandIds, values } of brandsByDeclKey.values()) {
    const selectors = brandIds.map((id) => `[data-brand="${id}"]`);
    const target = toTarget(selectors);
    const otherBrand = `[data-brand]:not(${selectors.join(', ')})`;
    sections.push(...modeBlocks(selectors, values, `${otherBrand}, ${target} ${otherBrand} *`));
  }
  const brandsByDefaultAccent = new Map<AccentId, BrandId[]>();
  for (const b of brandList) {
    const list = brandsByDefaultAccent.get(b.defaultAccent) ?? [];
    list.push(b.id);
    brandsByDefaultAccent.set(b.defaultAccent, list);
  }
  for (const [accentId, values] of Object.entries(accents)) {
    const matchingBrands = brandsByDefaultAccent.get(accentId as AccentId) ?? [];
    const selectors = [
      ...matchingBrands.map((brandId) => `[data-brand="${brandId}"]:not([data-accent])`),
      `[data-accent="${accentId}"]`,
    ];
    const target = toTarget(selectors);
    const otherAccent = `[data-accent]:not([data-accent="${accentId}"])`;
    const otherBrand =
      matchingBrands.length === 0
        ? '[data-brand]:not([data-accent])'
        : `[data-brand]:not([data-accent], ${matchingBrands.map((b) => `[data-brand="${b}"]`).join(', ')})`;
    const descendantExclude = `${otherAccent}, ${otherBrand}, ${target} :is(${otherAccent}, ${otherBrand}) *`;
    sections.push(...modeBlocks(selectors, values, descendantExclude));
  }

  for (const [d, decls] of Object.entries(densities)) {
    if (decls.length > 0) sections.push(block(`[data-density="${d}"]`, decls));
  }
  if (densities.comfortable.length > 0) {
    sections.push(
      `@media (pointer: coarse) {\n${indent(block(':root:not([data-density])', densities.comfortable))}\n}`,
    );
  }
  sections.push(
    `@media (prefers-reduced-transparency: reduce) {\n${indent(
      block(
        ':root, :root:not([data-theme="light"]):not(.light), :root[data-theme="dark"], :root[data-theme="light"], .light, .dark, [data-theme="light"], [data-theme="dark"]',
        [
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
        ],
      ),
    )}\n}`,
  );

  const header = `/*! @openlinkos/tact-tokens ${version} | MIT | https://github.com/openlinkos/tact */`;
  const body = `@layer ol.tokens {\n${indent(sections.join('\n\n'))}\n}`;
  const output = `${[header, '@layer ol.tokens;', body].join('\n\n')}\n`;
  if (output.includes('light-dark(')) {
    throw new Error('dist/tokens.css must not contain light-dark()');
  }
  return output;
}

function buildTailwindCss(resolved: ResolvedToken[]): string {
  const header = `/*! @openlinkos/tact-tokens ${version} Tailwind CSS v4 preset | MIT */`;
  const customVariant =
    '@custom-variant dark (&:where(.dark, .dark *, [data-theme="dark"], [data-theme="dark"] *));';
  const themeLines: string[] = [];

  for (const t of resolved) {
    if (t.path[0] === 'color') {
      const key = t.path.slice(1).join('-');
      themeLines.push(`  --color-${key}: var(${t.name});`);
    } else if (t.path[0] === 'surface') {
      const key = t.path.slice(1).join('-');
      themeLines.push(`  --color-surface-${key}: var(${t.name});`);
    } else if (t.path[0] === 'accent') {
      const key = t.path.slice(1).join('-');
      themeLines.push(`  --color-accent-${key}: var(${t.name});`);
    }
  }

  themeLines.push(
    '  --font-sans: var(--ol-font-family-sans);',
    '  --font-sans-zh: var(--ol-font-family-sans-zh);',
    '  --font-mono: var(--ol-font-family-mono);',
  );

  for (const t of resolved) {
    if (t.path[0] === 'font' && t.path[1] === 'size' && t.path[2]) {
      const k = t.path[2];
      themeLines.push(
        `  --text-${k}: var(--ol-font-size-${k});`,
        `  --text-${k}--line-height: var(--ol-line-height-${k});`,
      );
    }
  }

  themeLines.push(
    '  --tracking-display: var(--ol-tracking-display);',
    '  --tracking-tight: var(--ol-tracking-tight);',
    '  --tracking-normal: var(--ol-tracking-normal);',
    '  --tracking-caps: var(--ol-tracking-caps);',
  );

  for (const t of resolved) {
    if (t.path[0] === 'radius' && t.path[1]) {
      themeLines.push(`  --radius-${t.path[1]}: var(${t.name});`);
    }
  }
  for (const t of resolved) {
    if (t.path[0] === 'shadow' && t.path[1]) {
      themeLines.push(`  --shadow-${t.path[1]}: var(${t.name});`);
    }
  }
  for (const t of resolved) {
    if (t.path[0] === 'space' && t.path[1]) {
      themeLines.push(`  --spacing-${t.path[1]}: var(${t.name});`);
    }
  }
  for (const t of resolved) {
    if (t.path[0] === 'ease' && t.path[1]) {
      themeLines.push(`  --ease-${t.path[1]}: var(${t.name});`);
    }
  }
  for (const t of resolved) {
    if (t.path[0] === 'glass' && t.type === 'color') {
      themeLines.push(`  --color-glass-${t.path.slice(1).join('-')}: var(${t.name});`);
    }
  }
  for (const t of resolved) {
    if (t.path[0] === 'glass' && t.path[2] === 'blur' && t.path[1]) {
      themeLines.push(`  --blur-glass-${t.path[1]}: var(${t.name});`);
    }
  }
  for (const t of resolved) {
    if (t.path[0] === 'rim' && t.type === 'shadow') {
      themeLines.push(`  --shadow-rim-${t.path.slice(1).join('-')}: var(${t.name});`);
    }
    if (t.path[0] === 'rim' && t.type === 'color') {
      themeLines.push(`  --color-rim-${t.path.slice(1).join('-')}: var(${t.name});`);
    }
  }

  const output = `${[header, customVariant, `@theme inline {\n${themeLines.join('\n')}\n}`].join('\n\n')}\n`;
  if (output.includes('light-dark(')) {
    throw new Error('dist/tailwind.css must not contain light-dark()');
  }
  return output;
}

function formatTsValue(value: unknown, depth = 0): string {
  if (value === null || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  if (typeof value === 'string') {
    const escaped = value.replaceAll('\\', '\\\\').replaceAll('\n', '\\n');
    if (escaped.includes("'") && !escaped.includes('"')) {
      return `"${escaped}"`;
    }
    return `'${escaped.replaceAll("'", "\\'")}'`;
  }
  const pad = '  '.repeat(depth);
  const childPad = '  '.repeat(depth + 1);
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]';
    const items = value.map((item) => `${childPad}${formatTsValue(item, depth + 1)},`);
    return `[\n${items.join('\n')}\n${pad}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>).filter(
    ([, v]) => v !== undefined,
  );
  if (entries.length === 0) return '{}';
  const lines = entries.map(([k, v]) => {
    const key = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : formatTsValue(k);
    const formatted = formatTsValue(v, depth + 1);
    if (typeof v === 'string' && `${childPad}${key}: ${formatted},`.length > 100) {
      return `${childPad}${key}:\n${childPad}  ${formatted},`;
    }
    return `${childPad}${key}: ${formatted},`;
  });
  return `{\n${lines.join('\n')}\n${pad}}`;
}

function generateDataTs(
  resolved: ResolvedToken[],
  flat: Record<string, ResolvedTokenEntry>,
): string {
  const { brands, accents } = loadBrandsAndAccents();
  const byName = new Map(resolved.map((t) => [t.name, t]));

  const readBaseColor = (name: string, mode: Mode): string => {
    const token = byName.get(name);
    if (!token) throw new Error(`missing token ${name}`);
    return token.css[mode];
  };

  const brandPanel = readBaseColor('--ol-color-brand-panel', 'light');
  const onBrandPanel = readBaseColor('--ol-color-on-brand-panel', 'light');
  const onBrandPanelMuted = readBaseColor('--ol-color-on-brand-panel-muted', 'light');

  const markToken = byName.get('--ol-color-mark');
  const markInvToken = byName.get('--ol-color-mark-inverse');
  if (!markToken?.brands || !markInvToken?.brands) {
    throw new Error('missing brand mark tokens');
  }

  const brandsData = Object.fromEntries(
    brands.map((b) => {
      const meta: BrandMeta = {
        id: b.id,
        name: b.name,
        tier: b.tier,
        defaultAccent: b.defaultAccent,
        mark: {
          light: markToken.brands?.[b.id]?.light ?? b.colors.mark.light,
          dark: markToken.brands?.[b.id]?.dark ?? b.colors.mark.dark,
        },
        markInverse: markInvToken.brands?.[b.id]?.light ?? b.colors.mark.dark,
        brandPanel,
        onBrandPanel,
        onBrandPanelMuted,
      };
      return [b.id, meta];
    }),
  ) as Record<BrandId, BrandMeta>;

  const accentVal = (name: string, accentId: AccentId, mode: Mode): string => {
    const token = byName.get(name);
    if (!token) throw new Error(`missing token ${name}`);
    return token.accents?.[accentId]?.[mode] ?? token.css[mode];
  };

  const buildAccentMode = (accentId: AccentId, mode: Mode): AccentModeTokens => {
    const series = [1, 2, 3, 4, 5, 6, 7, 8].map((n) =>
      accentVal(`--ol-color-series-${n}`, accentId, mode),
    ) as unknown as AccentModeTokens['series'];
    const aurora = ['a', 'b', 'c'].map((k) =>
      accentVal(`--ol-color-aurora-${k}`, accentId, mode),
    ) as unknown as AccentModeTokens['aurora'];
    return {
      solid: accentVal('--ol-color-accent-solid', accentId, mode),
      solidHover: accentVal('--ol-color-accent-solid-hover', accentId, mode),
      onSolid: accentVal('--ol-color-accent-on-solid', accentId, mode),
      bright: accentVal('--ol-color-accent-bright', accentId, mode),
      deep: accentVal('--ol-color-accent-deep', accentId, mode),
      tintBg: accentVal('--ol-accent-tint-bg', accentId, mode),
      tintFg: accentVal('--ol-accent-tint-fg', accentId, mode),
      aurora,
      text: accentVal('--ol-color-accent-text', accentId, mode),
      textStrong: accentVal('--ol-color-accent-text-strong', accentId, mode),
      bg: accentVal('--ol-color-accent-bg', accentId, mode),
      bgHover: accentVal('--ol-color-accent-bg-hover', accentId, mode),
      bgActive: accentVal('--ol-color-accent-bg-active', accentId, mode),
      border: accentVal('--ol-color-accent-border', accentId, mode),
      borderHover: accentVal('--ol-color-accent-border-hover', accentId, mode),
      focusRing: accentVal('--ol-color-focus-ring', accentId, mode),
      selection: accentVal('--ol-color-selection', accentId, mode),
      series1: series[0],
      series,
    };
  };

  const accentsData = Object.fromEntries(
    accents.map((a) => {
      const meta: AccentMeta = {
        id: a.id,
        name: a.name,
        light: buildAccentMode(a.id, 'light'),
        dark: buildAccentMode(a.id, 'dark'),
      };
      return [a.id, meta];
    }),
  ) as Record<AccentId, AccentMeta>;

  const colorTokens = resolved.filter((t) => t.path[0] === 'color');
  const colorBaseData: Record<Mode, Record<string, string>> = { light: {}, dark: {} };
  for (const t of colorTokens) {
    if (t.brands || t.accents) continue;
    colorBaseData.light[t.name] = t.css.light;
    colorBaseData.dark[t.name] = t.css.dark;
  }

  const brandTokensData = Object.fromEntries(
    brands.map((b) => {
      const light: Record<string, string> = {};
      const dark: Record<string, string> = {};
      for (const t of colorTokens) {
        if (!t.brands) continue;
        const val = t.brands[b.id];
        if (val) {
          light[t.name] = val.light;
          dark[t.name] = val.dark;
        }
      }
      return [b.id, { light, dark }];
    }),
  ) as Record<BrandId, Record<Mode, Record<string, string>>>;

  const accentTokensData = Object.fromEntries(
    accents.map((a) => {
      const light: Record<string, string> = {};
      const dark: Record<string, string> = {};
      for (const t of colorTokens) {
        if (!t.accents) continue;
        const val = t.accents[a.id];
        if (val) {
          light[t.name] = val.light;
          dark[t.name] = val.dark;
        }
      }
      return [a.id, { light, dark }];
    }),
  ) as Record<AccentId, Record<Mode, Record<string, string>>>;

  return [
    '// Generated by packages/tokens/scripts/build.ts. Do not edit.',
    '',
    'import type {',
    '  AccentId,',
    '  AccentMeta,',
    '  BrandId,',
    '  BrandMeta,',
    '  Mode,',
    '  ResolvedTokenEntry,',
    "} from './types.js';",
    '',
    `export const BRANDS_DATA: Record<BrandId, BrandMeta> = ${formatTsValue(brandsData)};`,
    '',
    `export const ACCENTS_DATA: Record<AccentId, AccentMeta> = ${formatTsValue(accentsData)};`,
    '',
    `export const COLOR_BASE_DATA: Record<Mode, Record<string, string>> = ${formatTsValue(colorBaseData)};`,
    '',
    `export const BRAND_TOKENS_DATA: Record<BrandId, Record<Mode, Record<string, string>>> = ${formatTsValue(brandTokensData)};`,
    '',
    `export const ACCENT_TOKENS_DATA: Record<AccentId, Record<Mode, Record<string, string>>> = ${formatTsValue(accentTokensData)};`,
    '',
    `export const TOKENS_DATA: Record<string, ResolvedTokenEntry> = ${formatTsValue(flat)};`,
    '',
  ].join('\n');
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

writeFileSync(join(dist, 'tokens.css'), buildTokensCss());

mkdirSync(join(dist, 'fonts'), { recursive: true });
copyFileSync(join(pkg, 'src', 'fonts.css'), join(dist, 'fonts.css'));
for (const file of ['Geist-Variable.woff2', 'GeistMono-Variable.woff2', 'LICENSE-geist.txt']) {
  copyFileSync(join(pkg, 'fonts', file), join(dist, 'fonts', file));
}

const resolved = resolveTokens(tokensDir);
writeFileSync(join(dist, 'tailwind.css'), buildTailwindCss(resolved));

const flat: Record<string, ResolvedTokenEntry> = Object.fromEntries(
  resolved.map((t) => [
    t.name,
    {
      type: t.type,
      ...(t.description ? { description: t.description } : {}),
      ...(t.deprecated ? { deprecated: t.deprecated } : {}),
      light: t.css.light,
      dark: t.css.dark,
      ...(t.brands ? { brands: t.brands } : {}),
      ...(t.accents ? { accents: t.accents } : {}),
      ...(t.density ? { density: t.density } : {}),
    },
  ]),
);
writeFileSync(join(dist, 'tokens.json'), `${JSON.stringify(flat, null, 2)}\n`);

for (const mode of MODES) {
  const tree: Record<string, unknown> = {};
  for (const t of resolved) {
    let node = tree;
    for (const part of t.path.slice(0, -1)) {
      node[part] ??= {};
      node = node[part] as Record<string, unknown>;
    }
    node[t.path.at(-1) as string] = { $type: 'string', $value: t.css[mode] };
  }
  writeFileSync(join(dist, `tokens.${mode}.json`), `${JSON.stringify(tree, null, 2)}\n`);
}

const dataPath = join(pkg, 'src', 'data.ts');
writeFileSync(dataPath, generateDataTs(resolved, flat));

const req = createRequire(import.meta.url);
try {
  const biomeBin = join(dirname(req.resolve('@biomejs/biome/package.json')), 'bin', 'biome');
  execFileSync(process.execPath, [biomeBin, 'format', '--write', dataPath], {
    cwd: pkg,
    stdio: 'pipe',
  });
} catch {
  // @biomejs/biome is optional outside the monorepo
}

const tsc = join(dirname(req.resolve('typescript/package.json')), 'bin', 'tsc');
execFileSync(process.execPath, [tsc, '-p', join(pkg, 'tsconfig.json')], { stdio: 'inherit' });

console.log(`Built @openlinkos/tact-tokens dist/ (${resolved.length} tokens)`);
