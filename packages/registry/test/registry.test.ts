import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const distR = join(pkgRoot, 'dist', 'r');
const tokensDist = join(pkgRoot, '..', 'tokens', 'dist');

async function waitForTokensDist(timeoutMs = 15_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (
      existsSync(join(tokensDist, 'index.d.ts')) &&
      existsSync(join(tokensDist, 'data.d.ts')) &&
      existsSync(join(tokensDist, 'tokens.json'))
    ) {
      return;
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('Timed out waiting for @openlinkos/tact-tokens dist/ artifacts');
}

const EXPECTED_ITEMS = [
  'openlinkos-style',
  'utils',
  'csp-provider',
  'theme-bridge',
  'button',
  'badge',
  'status-pill',
  'card',
  'field',
  'dialog',
  'drawer',
  'popover',
  'menu',
  'select',
  'tabs',
  'segmented-control',
  'nav-tabs',
  'switch',
  'tooltip',
  'toast',
  'command-palette',
  'data-table',
  'stat-card',
  'heartbeat-bar',
  'tree',
  'chart-bridge',
  'use-pointer-light',
  'kinetic-slider',
  'sliding-glass-tabs',
  'micro-switch-chip',
  'magnetic-dock',
  'liquid-glass-lens',
  'liquid-jewel-orb',
  'optical-dust-canvas',
  'optical-telemetry-card',
  'checkbox',
  'radio-group',
  'combobox',
  'otp-input',
  'number-field',
  'alert',
  'skeleton',
  'progress',
  'empty-state',
  'separator',
  'kbd',
  'avatar',
  'code-block',
  'description-list',
  'breadcrumb',
  'pagination',
  'accordion',
  'app-shell',
  'optical-chamber',
  'thinking-orb',
  'border-beam',
  'liquid-gooey',
  'metal-ring',
  'voice-wave',
  'image-reveal',
  'slider',
  'spring-curve',
] as const;

const PINNED_DEP_RE =
  /^(@[a-z0-9._-]+\/)?[a-z0-9._-]+@\d+\.\d+\.\d+(?:-[0-9a-z.-]+)?(?:\+[0-9a-z.-]+)?$/i;
const FORBIDDEN_RANGE_RE = /[~^]|>=|<=|>|<|\|\||\*|\.x\b|workspace:|file:|link:/i;

interface RegistryFileEntry {
  path: string;
  type: string;
  target: string;
  content?: string;
}

interface RegistryItemPayload {
  $schema: string;
  name: string;
  type: string;
  title: string;
  description: string;
  dependencies?: string[];
  registryDependencies?: string[];
  extends?: string;
  files: RegistryFileEntry[];
}

interface RegistryIndex {
  $schema: string;
  name: string;
  homepage: string;
  items: Array<{
    name: string;
    type: string;
    title: string;
    description: string;
    dependencies?: string[];
    registryDependencies?: string[];
    extends?: string;
    files: RegistryFileEntry[];
  }>;
}

describe('@openlinkos/tact-registry static JSON artifacts', () => {
  beforeAll(() => {
    if (!existsSync(join(distR, 'registry.json'))) {
      execFileSync(process.execPath, [join(pkgRoot, 'scripts', 'build.ts')], {
        cwd: pkgRoot,
        stdio: 'pipe',
      });
    }
  });

  it('emits registry.json matching the shadcn schema with all 62 items', () => {
    const indexPath = join(distR, 'registry.json');
    expect(existsSync(indexPath)).toBe(true);
    const index = JSON.parse(readFileSync(indexPath, 'utf8')) as RegistryIndex;

    expect(index.$schema).toBe('https://ui.shadcn.com/schema/registry.json');
    expect(index.name).toBe('openlinkos');
    expect(index.homepage).toBe('https://tact.openlinkos.com');
    expect(EXPECTED_ITEMS).toHaveLength(62);
    expect(index.items).toHaveLength(EXPECTED_ITEMS.length);

    const names = index.items.map((item) => item.name);
    for (const expected of EXPECTED_ITEMS) {
      expect(names).toContain(expected);
    }
  });

  it('emits valid per-item JSON payloads with pinned dependencies and closed acyclic registryDependencies', () => {
    const itemNameSet = new Set<string>(EXPECTED_ITEMS);
    const regDepGraph = new Map<string, readonly string[]>();

    for (const name of EXPECTED_ITEMS) {
      const itemPath = join(distR, `${name}.json`);
      expect(existsSync(itemPath), `Missing ${itemPath}`).toBe(true);
      const item = JSON.parse(readFileSync(itemPath, 'utf8')) as RegistryItemPayload;

      expect(item.$schema).toBe('https://ui.shadcn.com/schema/registry-item.json');
      expect(item.name).toBe(name);
      expect(item.files.length).toBeGreaterThan(0);

      for (const dep of item.dependencies ?? []) {
        expect(dep).not.toContain('workspace:');
        expect(dep === 'shadcn' || dep.startsWith('shadcn@')).toBe(false);
        expect(dep).toMatch(PINNED_DEP_RE);
        expect(dep).not.toMatch(FORBIDDEN_RANGE_RE);
      }

      const regDeps = item.registryDependencies ?? [];
      for (const regDep of regDeps) {
        expect(itemNameSet.has(regDep), `${name} unknown regDep ${regDep}`).toBe(true);
      }
      regDepGraph.set(name, regDeps);

      for (const f of item.files) {
        expect(f.path.length).toBeGreaterThan(0);
        expect(f.target.length).toBeGreaterThan(0);
        expect(typeof f.content).toBe('string');
        expect((f.content ?? '').trim().length).toBeGreaterThan(0);
      }
    }

    // Verify closed acyclic DAG across all 62 registry items
    const visitState = new Map<string, 0 | 1 | 2>();
    const dfs = (node: string) => {
      const state = visitState.get(node) ?? 0;
      if (state === 1) throw new Error(`Cycle detected in registryDependencies at ${node}`);
      if (state === 2) return;
      visitState.set(node, 1);
      for (const dep of regDepGraph.get(node) ?? []) {
        dfs(dep);
      }
      visitState.set(node, 2);
    };
    for (const name of EXPECTED_ITEMS) {
      dfs(name);
    }

    const styleItem = JSON.parse(
      readFileSync(join(distR, 'openlinkos-style.json'), 'utf8'),
    ) as RegistryItemPayload;
    expect(styleItem.extends).toBe('none');
    expect(styleItem.description).not.toMatch(/squircle/i);
    const styleCss = styleItem.files[0]?.content ?? '';
    expect(styleCss).not.toContain('@import "tailwindcss"');
    expect(styleCss).toContain('.base-ui-disable-scrollbar');
    expect(styleCss).toContain('.root');
    expect(styleCss).toContain('.ol-surface-well');
    expect(styleCss).toContain('.ol-surface-card');
    expect(styleCss).toContain('.ol-surface-elevated');
    expect(styleCss).toContain('.ol-glass-clear');
    expect(styleCss).toContain('.ol-glass-regular');
    expect(styleCss).toContain('.ol-glass-thick');
    expect(styleCss).toContain('.ol-rim-specular');
    expect(styleCss).toContain('.ol-rim-control');
    expect(styleCss).toContain('.ol-concentric-parent');
    expect(styleCss).toContain('.ol-concentric-child');
    expect(styleCss).toContain('[data-ol-radius=');
    expect(styleCss).toContain('[data-ol-inset=');
    expect(styleCss).not.toContain('corner-shape: squircle');
    expect(styleCss).toContain('.ol-glass-well');
    expect(styleCss).toContain('.ol-glass-island');
    expect(styleCss).toContain('.ol-glass-selected');
    expect(styleCss).toContain('.ol-btn-luminous');
    expect(styleCss).toContain('.ol-btn-glass');
    expect(styleCss).toContain('.ol-live-dot');
    expect(styleCss).toContain('@keyframes ol-live-breathe');
    expect(styleCss).toContain('.ol-search-well');
    expect(styleCss).toContain('.ol-well-segmented');
    expect(styleCss).toContain('.ol-switch-track');
    expect(styleCss).toContain('.ol-section-auto');
    expect(styleCss).toContain('.ol-optical-grid');
    expect(styleCss).toContain('--ol-rim-hi');
    expect(styleCss).toContain('--ol-rim-caustic');
    expect(styleCss).toContain('--ol-color-accent-bright');
    expect(styleCss).toContain('@media (prefers-reduced-transparency: reduce)');
    expect(styleCss).toContain('backdrop-filter: none !important;');
    expect(styleCss).toContain('.ol-micro-switch-chip[aria-checked="true"]:disabled');
    expect(styleCss).toContain('@layer utilities');
    expect(styleCss).toContain('animation-duration: 0.01ms');
    expect(styleCss).toContain('animation-iteration-count: 1');
    expect(styleCss).toContain('.ol-control-input:focus-visible');
    expect(styleCss).toContain('[data-theme="dark"]');
    expect(styleCss).toContain('.ol-glass-dock');
    expect(styleCss).toContain('.ol-kinetic-track');
    expect(styleCss).toContain('.ol-sliding-tabs-pill');
    expect(styleCss).toContain('.ol-micro-switch-chip');
    expect(styleCss).toContain('.ol-magnetic-dock');
    expect(styleCss).toContain('.ol-liquid-lens');
    expect(styleCss).toContain('.ol-jewel-swirl-a');
    expect(styleCss).toContain('@keyframes ol-jewel-orbit-cw');
    expect(styleCss).toContain('.ol-telemetry-dot');
    expect(styleCss).toContain('.ol-dust-canvas');
    expect(styleCss).toContain('.ol-chamber');
    expect(styleCss).toContain('.ol-chamber-well');
    expect(styleCss).toContain('.ol-segmented-thumb');
    expect(styleCss).toContain('.ol-tab-indicator');
    expect(styleCss).toContain('.ol-nav-tabs');
    expect(styleCss).toContain('.ol-thinking-orb');
    expect(styleCss).toContain('.ol-border-beam-layer');
    expect(styleCss).toContain('.ol-border-beam-bloom');
    expect(styleCss).toContain('.ol-border-beam-bloom-rotor');
    expect(styleCss).toContain('.ol-popover-arrow');
    expect(styleCss).toContain('.ol-popover-arrow-fill');
    expect(styleCss).toContain('.ol-popover-arrow-stroke');
    expect(styleCss).toContain('.ol-overlay-trigger');
    expect(styleCss).toContain('.ol-tabs-stable-grid');
    expect(styleCss).toContain('.ol-tabs-stable-panel');
    expect(styleCss).toContain('.ol-chamber-well[data-ol-chamber-height="sm"]');
    expect(styleCss).toContain('.ol-chamber-well[data-ol-chamber-height="md"]');
    expect(styleCss).toContain('.ol-chamber-well[data-ol-chamber-height="lg"]');
    expect(styleCss).toContain('.ol-liquid-gooey');
    expect(styleCss).toContain('.ol-metal-ring');
    expect(styleCss).toContain('.ol-voice-wave');
    expect(styleCss).toContain('.ol-image-reveal');
    expect(styleCss).toContain('.ol-bezel-card');
    expect(styleCss).toContain('.ol-bezel-well');
    expect(styleCss).toContain('.ol-stage-matte');
    expect(styleCss).toContain('.ol-inspector-panel');
    expect(styleCss).toContain('.ol-floating-surface');
    expect(styleCss).toContain('.ol-dock-floating');
    expect(styleCss).toContain('.ol-pill-btn');
    expect(styleCss).toContain('.ol-pill-chip');
    expect(styleCss).toContain('.ol-pill-tinted');
    expect(styleCss).toContain('.ol-scrub-slider-bar');
    expect(styleCss).toContain('.ol-scrub-slider-fill');
    expect(styleCss).toContain('.ol-spring-curve');
    expect(styleCss).toContain('.ol-spring-curve-path');
    expect(styleCss).toContain('[data-theme-switching]');

    const themeBridgeItem = JSON.parse(
      readFileSync(join(distR, 'theme-bridge.json'), 'utf8'),
    ) as RegistryItemPayload;
    const themeBridgeSrc = themeBridgeItem.files[0]?.content ?? '';
    expect(themeBridgeSrc).toContain('ACCENT_IDS');
    expect(themeBridgeSrc).toContain('DEFAULT_ACCENT');
    expect(themeBridgeSrc).toContain('getEffectiveAccent');
    expect(themeBridgeSrc).toContain('subtree: true');

    const cmdPaletteItem = JSON.parse(
      readFileSync(join(distR, 'command-palette.json'), 'utf8'),
    ) as RegistryItemPayload;
    const cmdPaletteSrc = cmdPaletteItem.files[0]?.content ?? '';
    expect(cmdPaletteSrc).toContain('navigateLabel');
    expect(cmdPaletteSrc).toContain('selectLabel');

    const opticalSpecs: Array<{
      name: string;
      symbol: string;
      marker: string;
      expectedDeps: string[];
    }> = [
      {
        name: 'use-pointer-light',
        symbol: 'usePointerLightField',
        marker: 'IntersectionObserver',
        expectedDeps: [],
      },
      {
        name: 'kinetic-slider',
        symbol: 'KineticSlider',
        marker: 'role="slider"',
        expectedDeps: [],
      },
      {
        name: 'sliding-glass-tabs',
        symbol: 'SlidingGlassTabs',
        marker: 'SegmentedControl',
        expectedDeps: [],
      },
      {
        name: 'micro-switch-chip',
        symbol: 'MicroSwitchChip',
        marker: 'role="switch"',
        expectedDeps: [],
      },
      {
        name: 'magnetic-dock',
        symbol: 'MagneticDock',
        marker: 'role="toolbar"',
        expectedDeps: ['lucide-react@1.87.0'],
      },
      {
        name: 'liquid-glass-lens',
        symbol: 'LiquidGlassLens',
        marker: 'feDisplacementMap',
        expectedDeps: ['lucide-react@1.87.0'],
      },
      {
        name: 'liquid-jewel-orb',
        symbol: 'LiquidJewelOrb',
        marker: 'data-ol-jewel',
        expectedDeps: [],
      },
      {
        name: 'optical-dust-canvas',
        symbol: 'OpticalDustCanvas',
        marker: 'getEffectiveAccent',
        expectedDeps: [],
      },
      {
        name: 'optical-telemetry-card',
        symbol: 'OpticalTelemetryCard',
        marker: 'getScreenCTM',
        expectedDeps: [],
      },
    ];

    for (const spec of opticalSpecs) {
      const payload = JSON.parse(
        readFileSync(join(distR, `${spec.name}.json`), 'utf8'),
      ) as RegistryItemPayload;
      const src = payload.files[0]?.content ?? '';
      expect(src).toMatch(new RegExp(`\\b${spec.symbol}\\b`));
      expect(src).toContain(spec.marker);
      expect(payload.dependencies ?? []).toEqual(spec.expectedDeps);
    }

    const lensSrc = (
      JSON.parse(readFileSync(join(distR, 'liquid-glass-lens.json'), 'utf8')) as RegistryItemPayload
    ).files[0]?.content;
    expect(lensSrc).toContain('prefers-reduced-transparency: reduce');
    expect(lensSrc).toContain("removeProperty('backdrop-filter')");

    const dustSrc = (
      JSON.parse(
        readFileSync(join(distR, 'optical-dust-canvas.json'), 'utf8'),
      ) as RegistryItemPayload
    ).files[0]?.content;
    expect(dustSrc).toContain('ensureLoop');
    expect(dustSrc).toContain('cancelAnimationFrame');

    const v4CraftSpecs: Array<{
      name: string;
      symbol: string;
      markers: string[];
      forbidden?: string[];
    }> = [
      {
        name: 'segmented-control',
        symbol: 'SegmentedControl',
        markers: ['role="radiogroup"', 'role="radio"', '--ol-thumb-x'],
        forbidden: ['role="tablist"'],
      },
      {
        name: 'nav-tabs',
        symbol: 'NavTabs',
        markers: ['<nav', "aria-current': isCurrent ? 'page'"],
        forbidden: ['role="tab"', 'role="tablist"'],
      },
      {
        name: 'dialog',
        symbol: 'AlertDialog',
        markers: ['@base-ui/react/alert-dialog', 'confirmText', 'data-alert-dialog-cancel'],
      },
      {
        name: 'popover',
        symbol: 'PopoverArrow',
        markers: [
          'PopoverHeader',
          'PopoverFooter',
          'ol-popover-arrow',
          'collisionPadding = 12',
          'showArrow = true',
        ],
      },
      {
        name: 'tabs',
        symbol: 'TabsStableStack',
        markers: [
          'stabilizeHeight',
          'TabsPanels',
          'TabsStableItem',
          'ol-tabs-stable-grid',
          'ol-tabs-stable-panel',
        ],
      },
      {
        name: 'field',
        symbol: 'FormField',
        markers: ['reserveMessageSpace', 'data-ol-message-slot="reserved"'],
      },
      {
        name: 'combobox',
        symbol: 'SimpleCombobox',
        markers: ['ComboboxChips', 'ComboboxChip', 'ComboboxGroupLabel', 'collisionPadding = 12'],
      },
      {
        name: 'optical-chamber',
        symbol: 'OpticalChamber',
        markers: ['ol-chamber-well', 'data-ol-chamber-tone', 'data-ol-chamber-height'],
      },
      {
        name: 'thinking-orb',
        symbol: 'ThinkingOrb',
        markers: [
          'THINKING_ORB_STATES',
          'waiting-approval',
          'aria-live="polite"',
          'cursorGravity',
          'ol-thinking-orb-canvas',
        ],
      },
      {
        name: 'border-beam',
        symbol: 'BorderBeam',
        markers: [
          'ol-border-beam-layer',
          'ol-border-beam-rotor',
          'ol-border-beam-bloom',
          'ol-border-beam-bloom-rotor',
          'IntersectionObserver',
        ],
      },
      {
        name: 'liquid-gooey',
        symbol: 'LiquidGooey',
        markers: ['LiquidGooeyFilter', 'LiquidGooeyCluster', 'feGaussianBlur', 'feColorMatrix'],
      },
      {
        name: 'metal-ring',
        symbol: 'MetalRing',
        markers: ['ol-metal-ring-canvas', 'createConicGradient', 'data-ol-metal-variant'],
      },
      {
        name: 'voice-wave',
        symbol: 'VoiceWave',
        markers: ['ol-voice-wave-canvas', 'getByteFrequencyData', 'data-ol-voice-variant'],
      },
      {
        name: 'image-reveal',
        symbol: 'ImageReveal',
        markers: ['ol-image-reveal-canvas', 'data-ol-reveal-state', 'onRevealComplete'],
      },
      {
        name: 'slider',
        symbol: 'ScrubSlider',
        markers: [
          'role="slider"',
          'ol-scrub-slider-bar',
          'ol-scrub-slider-fill',
          'ol-scrub-slider-grip',
          'setPointerCapture',
          'tabular-nums',
        ],
      },
      {
        name: 'spring-curve',
        symbol: 'SpringCurve',
        markers: [
          'evaluateSpring',
          'springDurationBounceToPhysics',
          'springPhysicsToDurationBounce',
          'ol-spring-curve-path',
          'ol-spring-curve-target',
        ],
      },
    ];

    for (const spec of v4CraftSpecs) {
      const payload = JSON.parse(
        readFileSync(join(distR, `${spec.name}.json`), 'utf8'),
      ) as RegistryItemPayload;
      const src = payload.files[0]?.content ?? '';
      expect(src).toMatch(new RegExp(`\\b${spec.symbol}\\b`));
      for (const marker of spec.markers) {
        expect(src, `${spec.name} missing marker ${marker}`).toContain(marker);
      }
      for (const bad of spec.forbidden ?? []) {
        expect(src, `${spec.name} forbidden marker ${bad}`).not.toContain(bad);
      }
    }
  });

  it('enforces OpenLinkOS v5 static craft regression gates in openlinkos.css', () => {
    const styleItem = JSON.parse(
      readFileSync(join(distR, 'openlinkos-style.json'), 'utf8'),
    ) as RegistryItemPayload;
    const rawCss = styleItem.files[0]?.content ?? '';
    const css = rawCss.replace(/\/\*[\s\S]*?\*\//g, '');

    // 1. Zero hardcoded raw color literals (#hex, rgb/rgba, hsl/hsla, oklch) in openlinkos.css
    const rawHexMatches = css.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
    expect(
      rawHexMatches,
      `Hardcoded hex literals in openlinkos.css: ${rawHexMatches.join(', ')}`,
    ).toEqual([]);
    const rawColorFnMatches = css.match(/\b(?:rgba?|hsla?|oklch)\s*\(/gi) ?? [];
    expect(
      rawColorFnMatches,
      `Hardcoded color functions in openlinkos.css: ${rawColorFnMatches.join(', ')}`,
    ).toEqual([]);

    // 2. Zero layout-property CSS transitions (left/top/right/bottom/width/height/margin/padding/filter/all)
    const transitionDecls = [...css.matchAll(/transition(?:-property)?\s*:[^;]+;/gi)].map(
      (m) => m[0],
    );
    expect(transitionDecls.length).toBeGreaterThan(0);
    const forbiddenLayoutTransitions = transitionDecls.filter((decl) =>
      /\b(?:left|top|right|bottom|width|height|margin|padding|filter|all)\b/i.test(decl),
    );
    expect(
      forbiddenLayoutTransitions,
      `Forbidden layout/filter/all CSS transitions in openlinkos.css:\n${forbiddenLayoutTransitions.join('\n')}`,
    ).toEqual([]);

    // 3. Strictly opaque matte .ol-surface-card & .ol-bezel-card (zero backdrop-filter blur, zero ::before/::after Fresnel sheen)
    expect(css).not.toMatch(/\.ol-surface-card\s*::?(?:before|after)\b/i);
    expect(css).not.toMatch(/\.ol-bezel-card\s*::?(?:before|after)\b/i);
    for (const cardCls of ['.ol-surface-card', '.ol-bezel-card']) {
      const cardRuleBlocks = [
        ...css.matchAll(new RegExp(`([^{}]*\\${cardCls}[^{}]*)\\{([^}]*)\\}`, 'g')),
      ];
      expect(cardRuleBlocks.length).toBeGreaterThan(0);
      const primaryCardBlock = cardRuleBlocks.find((m) => m[1]?.trim() === cardCls);
      expect(primaryCardBlock).toBeDefined();
      expect(primaryCardBlock?.[2] ?? '').not.toMatch(/backdrop-filter/i);
      for (const [, selector, body] of cardRuleBlocks) {
        const bfDecls = [...(body ?? '').matchAll(/(?:-webkit-)?backdrop-filter\s*:([^;]+);/gi)];
        for (const [, value] of bfDecls) {
          expect(
            value?.trim().toLowerCase(),
            `Non-none backdrop-filter on ${cardCls} rule "${selector?.trim()}"`,
          ).toBe('none');
        }
      }
    }
  });

  it('enforces strict CSP and source hygiene invariants across all emitted files', () => {
    let sawDisableStyleElements = false;
    for (const name of EXPECTED_ITEMS) {
      const item = JSON.parse(
        readFileSync(join(distR, `${name}.json`), 'utf8'),
      ) as RegistryItemPayload;

      for (const f of item.files) {
        const src = f.content ?? '';
        expect(src, `${name}:${f.path} TODO`).not.toMatch(/\bTODO\b/);
        expect(src, `${name}:${f.path} monorepo path`).not.toMatch(/(\.\.\/){2,}packages\//);
        expect(src, `${name}:${f.path} light-dark`).not.toContain('light-dark(');
        expect(src, `${name}:${f.path} <style`).not.toMatch(/<style[\s>]/i);
        expect(src, `${name}:${f.path} setAttribute style`).not.toMatch(
          /setAttribute\s*\(\s*['"`]style['"`]/i,
        );
        expect(src, `${name}:${f.path} dangerouslySetInnerHTML`).not.toContain(
          'dangerouslySetInnerHTML',
        );
        expect(src, `${name}:${f.path} JSX style={{`).not.toMatch(/\bstyle\s*=\s*\{\s*\{/);
        expect(src, `${name}:${f.path} insertRule`).not.toMatch(/insertRule\s*\(/);
        expect(src, `${name}:${f.path} CSSStyleSheet`).not.toMatch(/\bCSSStyleSheet\b/);
        expect(src, `${name}:${f.path} legacy green hex`).not.toMatch(
          /#(?:047857|059669|0d9b76|10b981)\b/i,
        );
        expect(src, `${name}:${f.path} magic radius`).not.toMatch(
          /rounded-\[(?:10px|7px|calc\(var\(--ol-radius-control\)-2px\))\]/,
        );
        expect(src, `${name}:${f.path} renderBeforeHydration true`).not.toMatch(
          /renderBeforeHydration\s*[:=]\s*\{?\s*true/,
        );
        if (src.includes('disableStyleElements')) {
          sawDisableStyleElements = true;
        }
      }
    }
    expect(sawDisableStyleElements).toBe(true);
  });

  it('produces deterministic byte-identical outputs across consecutive builds', () => {
    const tmpBase = process.env.OPENLINKOS_TEST_TMP || tmpdir();
    const out1 = mkdtempSync(join(tmpBase, 'ol-reg-det1-'));
    const out2 = mkdtempSync(join(tmpBase, 'ol-reg-det2-'));
    try {
      execFileSync(process.execPath, [join(pkgRoot, 'scripts', 'build.ts'), '--out-dir', out1], {
        cwd: pkgRoot,
        stdio: 'pipe',
      });
      execFileSync(process.execPath, [join(pkgRoot, 'scripts', 'build.ts'), '--out-dir', out2], {
        cwd: pkgRoot,
        stdio: 'pipe',
      });

      expect(readFileSync(join(out1, 'registry.json'), 'utf8')).toBe(
        readFileSync(join(out2, 'registry.json'), 'utf8'),
      );
      for (const name of EXPECTED_ITEMS) {
        expect(readFileSync(join(out1, `${name}.json`), 'utf8')).toBe(
          readFileSync(join(out2, `${name}.json`), 'utf8'),
        );
      }
    } finally {
      rmSync(out1, { recursive: true, force: true });
      rmSync(out2, { recursive: true, force: true });
    }
  });

  it('passes strict TypeScript typechecking with skipLibCheck: false', async () => {
    const req = createRequire(import.meta.url);
    const tscBin = join(dirname(req.resolve('typescript/package.json')), 'bin', 'tsc');
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await waitForTokensDist();
      try {
        execFileSync(process.execPath, [tscBin, '-p', join(pkgRoot, 'tsconfig.json'), '--noEmit'], {
          cwd: pkgRoot,
          stdio: 'pipe',
        });
        return;
      } catch (err) {
        if (attempt === 2) throw err;
        await new Promise((r) => setTimeout(r, 250));
      }
    }
  });
});
