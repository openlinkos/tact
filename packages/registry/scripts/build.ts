// Builds dist/r/registry.json and dist/r/<name>.json from src/.
// Usage: node scripts/build.ts

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

type RegistryItemType = 'registry:style' | 'registry:lib' | 'registry:ui' | 'registry:component';

interface ItemFileSpec {
  readonly path: string;
  readonly type: RegistryItemType;
  readonly target: string;
}

interface ItemSpec {
  readonly name: string;
  readonly type: RegistryItemType;
  readonly title: string;
  readonly description: string;
  readonly depKeys: readonly string[];
  readonly registryDependencies: readonly string[];
  readonly files: readonly ItemFileSpec[];
  readonly extends?: 'none';
  readonly cssVars?: {
    readonly light: Record<string, string>;
    readonly dark: Record<string, string>;
  };
}

const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcRoot = join(pkgRoot, 'src');
const outDirFlagIdx = process.argv.indexOf('--out-dir');
const distR =
  outDirFlagIdx !== -1 && process.argv[outDirFlagIdx + 1]
    ? join(process.argv[outDirFlagIdx + 1] as string)
    : join(pkgRoot, 'dist', 'r');

const registryPkg = JSON.parse(readFileSync(join(pkgRoot, 'package.json'), 'utf8')) as {
  devDependencies: Record<string, string>;
};
const tokensPkg = JSON.parse(
  readFileSync(join(pkgRoot, '..', 'tokens', 'package.json'), 'utf8'),
) as { version: string };

const PINNED_VERSIONS: Record<string, string> = {
  '@openlinkos/tact-tokens': tokensPkg.version,
  '@base-ui/react': registryPkg.devDependencies['@base-ui/react'] ?? '',
  'lucide-react': registryPkg.devDependencies['lucide-react'] ?? '',
  clsx: registryPkg.devDependencies.clsx ?? '',
  'tailwind-merge': registryPkg.devDependencies['tailwind-merge'] ?? '',
};

for (const [depName, ver] of Object.entries(PINNED_VERSIONS)) {
  if (!ver || ver.startsWith('^') || ver.startsWith('~') || ver.includes('workspace:')) {
    throw new Error(`Dependency ${depName} must be pinned to an exact version, got "${ver}"`);
  }
}

const ITEMS: readonly ItemSpec[] = [
  {
    name: 'openlinkos-style',
    type: 'registry:style',
    title: 'OpenLinkOS Style',
    description:
      'Strict-CSP v5 pure-carbon hardware CSS layer with borderless 5-layer top-lit bezel surfaces (.ol-bezel-card, .ol-bezel-well, .ol-stage-matte, .ol-inspector-panel, .ol-floating-surface, .ol-dock-floating), full-pill controls, filled scrub-slider and spring-curve styles, monochrome physics FX, Chinese typography rules, and accessibility fallbacks.',
    depKeys: ['@openlinkos/tact-tokens'],
    registryDependencies: [],
    extends: 'none',
    cssVars: { light: {}, dark: {} },
    files: [
      {
        path: 'styles/openlinkos.css',
        type: 'registry:style',
        target: 'src/styles/openlinkos.css',
      },
    ],
  },
  {
    name: 'utils',
    type: 'registry:lib',
    title: 'Class Name Utilities',
    description: 'Tailwind v4 class merging utility (cn) backed by clsx and tailwind-merge.',
    depKeys: ['clsx', 'tailwind-merge'],
    registryDependencies: [],
    files: [
      {
        path: 'lib/utils.ts',
        type: 'registry:lib',
        target: 'src/lib/utils.ts',
      },
    ],
  },
  {
    name: 'csp-provider',
    type: 'registry:component',
    title: 'CSP Provider',
    description:
      'Strict-CSP root provider wrapping @base-ui/react/csp-provider with disableStyleElements enabled by default.',
    depKeys: ['@base-ui/react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/csp-provider.tsx',
        type: 'registry:component',
        target: 'src/components/ui/csp-provider.tsx',
      },
    ],
  },
  {
    name: 'theme-bridge',
    type: 'registry:lib',
    title: 'Theme Bridge',
    description:
      'Runtime theme, brand, and ACCENT_IDS synchronization with MutationObserver, matchMedia, and concrete getComputedStyle token reading.',
    depKeys: ['@openlinkos/tact-tokens'],
    registryDependencies: ['openlinkos-style'],
    files: [
      {
        path: 'lib/theme-bridge.ts',
        type: 'registry:lib',
        target: 'src/lib/theme-bridge.ts',
      },
    ],
  },
  {
    name: 'button',
    type: 'registry:ui',
    title: 'Button',
    description:
      'Full-pill tactile action button built on @base-ui/react/button with surgical primary accent, carbon hardware secondary, subtle, tinted, ghost, outline, and danger variants plus loading state.',
    depKeys: ['@base-ui/react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/button.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/button.tsx',
      },
    ],
  },
  {
    name: 'badge',
    type: 'registry:ui',
    title: 'Badge',
    description:
      'Compact semantic status and metadata pill supporting soft, solid, and outline styles, monospace numerals, and live indicator dots.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/badge.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/badge.tsx',
      },
    ],
  },
  {
    name: 'status-pill',
    type: 'registry:ui',
    title: 'Status Pill',
    description:
      'Colorblind-safe operational status pill pairing semantic token colors with Lucide icons and explicit text labels.',
    depKeys: ['lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/status-pill.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/status-pill.tsx',
      },
    ],
  },
  {
    name: 'card',
    type: 'registry:ui',
    title: 'Card',
    description:
      'Borderless pure-carbon/ceramic 5-layer hardware bezel surface container (bezel/surface/stage/inspector variants) with zero backdrop-filter blur and edge-hugging header/footer bands.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/card.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/card.tsx',
      },
    ],
  },
  {
    name: 'field',
    type: 'registry:ui',
    title: 'Field & Inputs',
    description:
      'Form field primitives, Input, InputGroup, PasswordInput, ClearableInput, Textarea, and FormField wrapper built on @base-ui/react/field and @base-ui/react/input.',
    depKeys: ['@base-ui/react', 'lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/field.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/field.tsx',
      },
    ],
  },
  {
    name: 'dialog',
    type: 'registry:ui',
    title: 'Dialog, AlertDialog & useConfirm',
    description:
      'Modal Dialog and destructive AlertDialog built on @base-ui/react/dialog and @base-ui/react/alert-dialog together with an async-safe useConfirm confirmation hook.',
    depKeys: ['@base-ui/react', 'lucide-react'],
    registryDependencies: ['utils', 'button', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/dialog.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/dialog.tsx',
      },
    ],
  },
  {
    name: 'drawer',
    type: 'registry:ui',
    title: 'Drawer',
    description:
      'Right slide-over sheet built on @base-ui/react/drawer with scrollable body and sticky header/footer.',
    depKeys: ['@base-ui/react', 'lucide-react'],
    registryDependencies: ['utils', 'button', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/drawer.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/drawer.tsx',
      },
    ],
  },
  {
    name: 'popover',
    type: 'registry:ui',
    title: 'Popover',
    description: 'Floating surface anchored to a trigger built on @base-ui/react/popover.',
    depKeys: ['@base-ui/react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/popover.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/popover.tsx',
      },
    ],
  },
  {
    name: 'menu',
    type: 'registry:ui',
    title: 'Menu',
    description:
      'Keyboard-navigable action menu with checkbox, radio, and submenu items built on @base-ui/react/menu.',
    depKeys: ['@base-ui/react', 'lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/menu.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/menu.tsx',
      },
    ],
  },
  {
    name: 'select',
    type: 'registry:ui',
    title: 'Select',
    description:
      'Accessible dropdown select built on @base-ui/react/select using strict-CSP scrollbar classes.',
    depKeys: ['@base-ui/react', 'lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/select.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/select.tsx',
      },
    ],
  },
  {
    name: 'tabs',
    type: 'registry:ui',
    title: 'Tabs',
    description:
      'Underline-only in-page tablist and tabpanels built on @base-ui/react/tabs with compositor-only indicator and renderBeforeHydration strictly disabled for CSP.',
    depKeys: ['@base-ui/react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/tabs.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/tabs.tsx',
      },
    ],
  },
  {
    name: 'segmented-control',
    type: 'registry:ui',
    title: 'Segmented Control',
    description:
      'Accessible 2–5 option mutually exclusive mode toggle (role="radiogroup" + role="radio") with neutral elevated GPU-transformed thumb, concentric corners, adaptive CSS dividers, and RTL arrow mirroring.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/segmented-control.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/segmented-control.tsx',
      },
    ],
  },
  {
    name: 'nav-tabs',
    type: 'registry:ui',
    title: 'Nav Tabs',
    description:
      'Route-level horizontal navigation bar using native <nav><ul><li><a href aria-current="page"> with Priority+ ResizeObserver overflow menu, active-item promotion, and tabular-nums count badges.',
    depKeys: ['@base-ui/react', 'lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/nav-tabs.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/nav-tabs.tsx',
      },
    ],
  },
  {
    name: 'switch',
    type: 'registry:ui',
    title: 'Switch',
    description: 'Accessible binary toggle built on @base-ui/react/switch.',
    depKeys: ['@base-ui/react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/switch.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/switch.tsx',
      },
    ],
  },
  {
    name: 'tooltip',
    type: 'registry:ui',
    title: 'Tooltip',
    description: 'Floating tooltip and SimpleTooltip helper built on @base-ui/react/tooltip.',
    depKeys: ['@base-ui/react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/tooltip.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/tooltip.tsx',
      },
    ],
  },
  {
    name: 'toast',
    type: 'registry:ui',
    title: 'Toast & copyText',
    description:
      'Polite live-region notification queue built on @base-ui/react/toast plus imperative toast() and secret-clearing copyText().',
    depKeys: ['@base-ui/react', 'lucide-react'],
    registryDependencies: ['utils', 'button', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/toast.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/toast.tsx',
      },
    ],
  },
  {
    name: 'command-palette',
    type: 'registry:component',
    title: 'Command Palette',
    description:
      'Global Cmd/Ctrl+K command palette with static items, debounced AbortController async providers, and WAI-ARIA combobox navigation.',
    depKeys: ['@base-ui/react', 'lucide-react'],
    registryDependencies: ['utils', 'dialog', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/command-palette.tsx',
        type: 'registry:component',
        target: 'src/components/ui/command-palette.tsx',
      },
    ],
  },
  {
    name: 'data-table',
    type: 'registry:component',
    title: 'Data Table',
    description:
      'Operations table with Intl.Collator numeric sorting, indeterminate bulk selection, interactive-target click guard, and <640px card stacking.',
    depKeys: ['lucide-react'],
    registryDependencies: ['utils', 'button', 'field', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/data-table.tsx',
        type: 'registry:component',
        target: 'src/components/ui/data-table.tsx',
      },
    ],
  },
  {
    name: 'stat-card',
    type: 'registry:component',
    title: 'Stat Card & Sparkline',
    description:
      'KPI metric card, responsive StatGrid strip, and zero-inline-style SVG Sparkline with tabular numerals.',
    depKeys: ['lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/stat-card.tsx',
        type: 'registry:component',
        target: 'src/components/ui/stat-card.tsx',
      },
    ],
  },
  {
    name: 'heartbeat-bar',
    type: 'registry:component',
    title: 'Heartbeat Bar',
    description:
      'ResizeObserver-fitted uptime heartbeat timeline with keyboard arrow inspection and CSS-anchored tooltips without inline styles.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/heartbeat-bar.tsx',
        type: 'registry:component',
        target: 'src/components/ui/heartbeat-bar.tsx',
      },
    ],
  },
  {
    name: 'tree',
    type: 'registry:component',
    title: 'Tree',
    description:
      'Single-tab-stop WAI-ARIA hierarchy tree with search highlighting, ancestor preservation, and CSS depth attributes.',
    depKeys: ['lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/tree.tsx',
        type: 'registry:component',
        target: 'src/components/ui/tree.tsx',
      },
    ],
  },
  {
    name: 'chart-bridge',
    type: 'registry:component',
    title: 'Chart Bridge',
    description:
      'HiDPI Canvas telemetry chart and useResolvedChartPalette() hook reading live --ol-color-series-* tokens via getComputedStyle.',
    depKeys: ['@openlinkos/tact-tokens'],
    registryDependencies: ['utils', 'theme-bridge', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/chart-bridge.tsx',
        type: 'registry:component',
        target: 'src/components/ui/chart-bridge.tsx',
      },
    ],
  },
  {
    name: 'use-pointer-light',
    type: 'registry:lib',
    title: 'Pointer Light Field',
    description:
      'IntersectionObserver-scoped, cached-rect pointer illumination hook driving --px/--py Fresnel rims across visible glass surfaces.',
    depKeys: [],
    registryDependencies: ['openlinkos-style'],
    files: [
      {
        path: 'lib/use-pointer-light.ts',
        type: 'registry:lib',
        target: 'src/lib/use-pointer-light.ts',
      },
    ],
  },
  {
    name: 'kinetic-slider',
    type: 'registry:ui',
    title: 'Kinetic Slider',
    description:
      'Zero-layout GPU translate3d slider with concentric thumb-cap tracking, pre-baked starlight particle wake, boundary ripple bursts, and contain: strict readout.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/kinetic-slider.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/kinetic-slider.tsx',
      },
    ],
  },
  {
    name: 'sliding-glass-tabs',
    type: 'registry:ui',
    title: 'Sliding Glass Tabs',
    description:
      'Backward-compatible segmented control wrapper over GPU-transformed SegmentedControl with neutral elevated thumb and danger/accent tone support.',
    depKeys: [],
    registryDependencies: ['utils', 'segmented-control', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/sliding-glass-tabs.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/sliding-glass-tabs.tsx',
      },
    ],
  },
  {
    name: 'micro-switch-chip',
    type: 'registry:ui',
    title: 'Micro Switch Chip',
    description:
      'Zero-layout-shift pill boolean switch chip with luminous jewel track and spring-animated thumb.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/micro-switch-chip.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/micro-switch-chip.tsx',
      },
    ],
  },
  {
    name: 'magnetic-dock',
    type: 'registry:component',
    title: 'Magnetic Dock',
    description:
      'Zero-phase-lag 120Hz cosine-wave GPU magnification dock with envelope separation and crown-locked contain: strict glass tooltip.',
    depKeys: ['lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/magnetic-dock.tsx',
        type: 'registry:component',
        target: 'src/components/ui/magnetic-dock.tsx',
      },
    ],
  },
  {
    name: 'liquid-glass-lens',
    type: 'registry:component',
    title: 'Liquid Glass Lens',
    description:
      'Interactive draggable Snell-law capsule SDF meniscus refraction loupe with 1:1 pointer lock and arrow-key navigation.',
    depKeys: ['lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/liquid-glass-lens.tsx',
        type: 'registry:component',
        target: 'src/components/ui/liquid-glass-lens.tsx',
      },
    ],
  },
  {
    name: 'liquid-jewel-orb',
    type: 'registry:component',
    title: 'Liquid Jewel Orb',
    description:
      'Multi-layer translucent 6-jewel liquid crystal sphere with counter-rotating spectral cores, caustic crescent, and concentric O(50,50) reticle.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/liquid-jewel-orb.tsx',
        type: 'registry:component',
        target: 'src/components/ui/liquid-jewel-orb.tsx',
      },
    ],
  },
  {
    name: 'optical-dust-canvas',
    type: 'registry:component',
    title: 'Optical Dust Canvas',
    description:
      '1x HiDPI ambient starlight and bokeh mote field using pre-baked 3x3 sprite stamps and localized 96px velocity-gated pointer air-wake.',
    depKeys: [],
    registryDependencies: ['utils', 'theme-bridge', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/optical-dust-canvas.tsx',
        type: 'registry:component',
        target: 'src/components/ui/optical-dust-canvas.tsx',
      },
    ],
  },
  {
    name: 'optical-telemetry-card',
    type: 'registry:component',
    title: 'Optical Telemetry Card',
    description:
      'Pointer-scrubbable optical telemetry glass card using cached getScreenCTM() inversion, 18-step cubic Bezier solver, and CTM-locked GPU HTML overlays.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/optical-telemetry-card.tsx',
        type: 'registry:component',
        target: 'src/components/ui/optical-telemetry-card.tsx',
      },
    ],
  },
  {
    name: 'checkbox',
    type: 'registry:ui',
    title: 'Checkbox & CheckboxGroup',
    description:
      'Tri-state accessible checkbox (checked, unchecked, indeterminate) and CheckboxGroup built on @base-ui/react/checkbox and @base-ui/react/checkbox-group with 44px coarse hit area.',
    depKeys: ['@base-ui/react', 'lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/checkbox.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/checkbox.tsx',
      },
    ],
  },
  {
    name: 'radio-group',
    type: 'registry:ui',
    title: 'Radio Group & Choicebox Cards',
    description:
      'Accessible radio group, standard Radio items, and card-style RadioCard choiceboxes built on @base-ui/react/radio-group and @base-ui/react/radio.',
    depKeys: ['@base-ui/react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/radio-group.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/radio-group.tsx',
      },
    ],
  },
  {
    name: 'combobox',
    type: 'registry:ui',
    title: 'Combobox',
    description:
      'Searchable WAI-ARIA combobox with keyboard navigation, empty state, clearable trigger, chips, and SimpleCombobox helper built on @base-ui/react/combobox.',
    depKeys: ['@base-ui/react', 'lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/combobox.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/combobox.tsx',
      },
    ],
  },
  {
    name: 'otp-input',
    type: 'registry:ui',
    title: 'OTP Input',
    description:
      'Segmented 2FA and Passkey verification code input built on @base-ui/react/otp-field with full-code paste, auto-advance, Backspace cascade, tabular-nums, and 16px mobile floor.',
    depKeys: ['@base-ui/react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/otp-input.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/otp-input.tsx',
      },
    ],
  },
  {
    name: 'number-field',
    type: 'registry:ui',
    title: 'Number Field',
    description:
      'Accessible numeric stepper input built on @base-ui/react/number-field with tabular-nums, min/max/step clamping, optional unit suffix, and keyboard stepping.',
    depKeys: ['@base-ui/react', 'lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/number-field.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/number-field.tsx',
      },
    ],
  },
  {
    name: 'alert',
    type: 'registry:ui',
    title: 'Alert & Callout',
    description:
      'Inline Alert and Callout feedback surface supporting info, success, warning, and danger tones with semantic status/alert live-region roles and optional dismiss/actions.',
    depKeys: ['lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/alert.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/alert.tsx',
      },
    ],
  },
  {
    name: 'skeleton',
    type: 'registry:ui',
    title: 'Skeleton',
    description:
      'Accessible aria-hidden skeleton placeholder shapes (Skeleton, SkeletonText, SkeletonRows, SkeletonRegion) with reduced-motion static fallback.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/skeleton.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/skeleton.tsx',
      },
    ],
  },
  {
    name: 'progress',
    type: 'registry:ui',
    title: 'Progress & Spinner',
    description:
      'Determinate and indeterminate progress bar built on @base-ui/react/progress with tabular-nums value readout plus an accessible Spinner primitive.',
    depKeys: ['@base-ui/react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/progress.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/progress.tsx',
      },
    ],
  },
  {
    name: 'empty-state',
    type: 'registry:ui',
    title: 'Empty State',
    description:
      'Structured empty state container covering first-use, no-results, cleared, and error variants with subtle icon, clear heading, concise explanation, and primary CTA slot.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/empty-state.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/empty-state.tsx',
      },
    ],
  },
  {
    name: 'separator',
    type: 'registry:ui',
    title: 'Separator',
    description:
      'Horizontal and vertical translucent hairline divider built on @base-ui/react/separator with optional centered label support.',
    depKeys: ['@base-ui/react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/separator.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/separator.tsx',
      },
    ],
  },
  {
    name: 'kbd',
    type: 'registry:ui',
    title: 'Kbd & Shortcut Group',
    description:
      'Physical tactile keycap <kbd> primitive and KbdGroup shortcut sequence with tabular numerals and optional key separators.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/kbd.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/kbd.tsx',
      },
    ],
  },
  {
    name: 'avatar',
    type: 'registry:ui',
    title: 'Avatar',
    description:
      'Accessible profile avatar built on @base-ui/react/avatar with image loading fallback, automatic initials extraction, and optional semantic status indicator.',
    depKeys: ['@base-ui/react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/avatar.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/avatar.tsx',
      },
    ],
  },
  {
    name: 'code-block',
    type: 'registry:component',
    title: 'Code Block & InlineCode',
    description:
      'Strict-CSP monospace code container with filename header, language badge, tabular line numbers, BiDi isolation, and local in-place copy checkmark feedback.',
    depKeys: ['lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/code-block.tsx',
        type: 'registry:component',
        target: 'src/components/ui/code-block.tsx',
      },
    ],
  },
  {
    name: 'description-list',
    type: 'registry:component',
    title: 'Description List',
    description:
      'Container-query responsive key-value DescriptionList and DescriptionItem for operational detail drawers with tabular-nums and local copy feedback.',
    depKeys: ['lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/description-list.tsx',
        type: 'registry:component',
        target: 'src/components/ui/description-list.tsx',
      },
    ],
  },
  {
    name: 'breadcrumb',
    type: 'registry:ui',
    title: 'Breadcrumb',
    description:
      'Accessible hierarchical breadcrumb (<nav aria-label="Breadcrumb">, <ol>, aria-current="page") with RTL-mirrored directional separators and ellipsis indicator.',
    depKeys: ['lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/breadcrumb.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/breadcrumb.tsx',
      },
    ],
  },
  {
    name: 'pagination',
    type: 'registry:ui',
    title: 'Pagination',
    description:
      'Standalone accessible pagination bar with tabular-nums, smart ellipsis windowing, aria-current="page", RTL directional arrows, and compact mobile mode.',
    depKeys: ['lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/pagination.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/pagination.tsx',
      },
    ],
  },
  {
    name: 'accordion',
    type: 'registry:ui',
    title: 'Accordion',
    description:
      'Accessible disclosure accordion built on @base-ui/react/accordion with reduced-motion-safe expand/collapse transitions and 44px touch triggers.',
    depKeys: ['@base-ui/react', 'lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/accordion.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/accordion.tsx',
      },
    ],
  },
  {
    name: 'app-shell',
    type: 'registry:component',
    title: 'App Shell',
    description:
      'Composable standalone/embedded application layout frame with 240px/56px collapsible sidebar rail, 48px sticky header, @container main region, PageHeader, and Inspector pane.',
    depKeys: ['lucide-react'],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/app-shell.tsx',
        type: 'registry:component',
        target: 'src/components/ui/app-shell.tsx',
      },
    ],
  },
  {
    name: 'optical-chamber',
    type: 'registry:component',
    title: 'Optical Chamber',
    description:
      'Concentric double-bezel darkroom, pearl, and porcelain showcase frame (.ol-chamber) with locked stage heights (sm/md/lg) that confines luminous optical effects cleanly away from calm matte canvases.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/optical-chamber.tsx',
        type: 'registry:component',
        target: 'src/components/ui/optical-chamber.tsx',
      },
    ],
  },
  {
    name: 'thinking-orb',
    type: 'registry:component',
    title: 'Thinking Orb',
    description:
      '9-state HiDPI Canvas 2D generative particle, wave & orbital Agentic status orb (idle, listening, thinking, planning, searching, tool-calling, streaming, waiting-approval, done) with cursorGravity, live token resolution, aria-live="polite", offscreen pause, reduced-motion fallback, and Strict CSP.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/thinking-orb.tsx',
        type: 'registry:component',
        target: 'src/components/ui/thinking-orb.tsx',
      },
    ],
  },
  {
    name: 'border-beam',
    type: 'registry:component',
    title: 'Border Beam',
    description:
      'Scoped dual-layer GPU-composited optical border beam wrapper for active AI composers and running task cards with rotate/pulse families, glow/dither/mono looks, offscreen pause, reduced-motion static border fallback, and Strict CSP.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/border-beam.tsx',
        type: 'registry:component',
        target: 'src/components/ui/border-beam.tsx',
      },
    ],
  },
  {
    name: 'liquid-gooey',
    type: 'registry:component',
    title: 'Liquid Gooey',
    description:
      'Strict-CSP SVG feGaussianBlur and feColorMatrix metaball liquid-fusion engine with orbit, dock, and split presets, interactive pointer-attracted droplets, offscreen pause, and reduced-motion static fallback.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/liquid-gooey.tsx',
        type: 'registry:component',
        target: 'src/components/ui/liquid-gooey.tsx',
      },
    ],
  },
  {
    name: 'metal-ring',
    type: 'registry:component',
    title: 'Metal Ring',
    description:
      'HiDPI Canvas 2D anisotropic brushed liquid-metal specular shader ring with titanium, chrome, obsidian, and gold finishes, micro-chromatic rim dispersion, pointer angle tracking, offscreen pause, and Strict CSP.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/metal-ring.tsx',
        type: 'registry:component',
        target: 'src/components/ui/metal-ring.tsx',
      },
    ],
  },
  {
    name: 'voice-wave',
    type: 'registry:component',
    title: 'Voice Wave',
    description:
      'HiDPI Canvas 2D multi-harmonic audio-reactive voice wave and radial voice ring supporting live Web Audio AnalyserNode streams with zero-dependency procedural speech envelope fallback and Strict CSP.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/voice-wave.tsx',
        type: 'registry:component',
        target: 'src/components/ui/voice-wave.tsx',
      },
    ],
  },
  {
    name: 'image-reveal',
    type: 'registry:component',
    title: 'Image Reveal',
    description:
      'HiDPI Canvas 2D architectural high-contrast monochrome pixel-matrix shimmer and progressive visual reveal supporting generating, revealing, and revealed states, custom image URLs, procedural silver-gelatin sculpture, replay trigger, and Strict CSP.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/image-reveal.tsx',
        type: 'registry:component',
        target: 'src/components/ui/image-reveal.tsx',
      },
    ],
  },
  {
    name: 'slider',
    type: 'registry:ui',
    title: 'Slider & ScrubSlider',
    description:
      'Strict-CSP hardware filled scrub-bar slider (32px DialKit × React Bits tactile SVG rect fill, 2px grab bar, subtle ticks, left label, right tabular-nums monospace readout) plus minimal track variant with pointer capture and WAI-ARIA keyboard support.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/slider.tsx',
        type: 'registry:ui',
        target: 'src/components/ui/slider.tsx',
      },
    ],
  },
  {
    name: 'spring-curve',
    type: 'registry:component',
    title: 'Spring Curve',
    description:
      'DialKit-inspired Strict-CSP interactive SVG damped harmonic spring physics curve visualizer plotting analytical stiffness/damping/mass or perceptual duration/bounce response against a dashed target reference line with zero inline styles.',
    depKeys: [],
    registryDependencies: ['utils', 'openlinkos-style'],
    files: [
      {
        path: 'components/ui/spring-curve.tsx',
        type: 'registry:component',
        target: 'src/components/ui/spring-curve.tsx',
      },
    ],
  },
];

const itemNames = new Set(ITEMS.map((item) => item.name));

function validateSourceContent(itemName: string, filePath: string, content: string): void {
  if (content.trim().length === 0) {
    throw new Error(`${itemName}:${filePath} has empty content`);
  }
  if (/\bTODO\b/.test(content)) {
    throw new Error(`${itemName}:${filePath} contains TODO`);
  }
  if (/(\.\.\/){2,}packages\//.test(content)) {
    throw new Error(`${itemName}:${filePath} leaks monorepo ../../packages/ path`);
  }
  if (content.includes('light-dark(')) {
    throw new Error(`${itemName}:${filePath} contains light-dark(`);
  }
  if (/<style[\s>]/i.test(content)) {
    throw new Error(`${itemName}:${filePath} contains <style tag`);
  }
  if (/setAttribute\s*\(\s*['"`]style['"`]/i.test(content)) {
    throw new Error(`${itemName}:${filePath} contains setAttribute('style'`);
  }
  if (/dangerouslySetInnerHTML/.test(content)) {
    throw new Error(`${itemName}:${filePath} contains dangerouslySetInnerHTML`);
  }
  if (/renderBeforeHydration\s*[:=]\s*\{?\s*true/.test(content)) {
    throw new Error(`${itemName}:${filePath} enables renderBeforeHydration`);
  }
  if (/\bstyle\s*=\s*\{\s*\{/.test(content)) {
    throw new Error(`${itemName}:${filePath} contains inline JSX style={{...}}`);
  }
  if (/insertRule\s*\(/.test(content) || /\bCSSStyleSheet\b/.test(content)) {
    throw new Error(`${itemName}:${filePath} injects runtime CSSStyleSheet/insertRule`);
  }
  if (/#(?:047857|059669|0d9b76|10b981)\b/i.test(content)) {
    throw new Error(`${itemName}:${filePath} contains legacy LinkOS green hex`);
  }
  if (filePath === 'styles/openlinkos.css') {
    if (/@import\s+['"]tailwindcss['"]/.test(content)) {
      throw new Error(`${itemName}:${filePath} must not @import "tailwindcss"`);
    }
    if (/corner-shape\s*:\s*squircle/i.test(content)) {
      throw new Error(`${itemName}:${filePath} must not contain corner-shape: squircle`);
    }
    if (!content.includes('@media (prefers-reduced-transparency: reduce)')) {
      throw new Error(
        `${itemName}:${filePath} must define @media (prefers-reduced-transparency: reduce)`,
      );
    }
  }
}

rmSync(distR, { recursive: true, force: true });
mkdirSync(distR, { recursive: true });

const indexItems: Array<Record<string, unknown>> = [];

for (const item of ITEMS) {
  if (/squircle/i.test(item.title) || /squircle/i.test(item.description)) {
    throw new Error(`Item ${item.name} metadata must not reference squircle`);
  }
  if (/#(?:047857|059669|0d9b76|10b981)\b/i.test(item.description)) {
    throw new Error(`Item ${item.name} metadata must not reference legacy LinkOS green hex`);
  }
  for (const dep of item.registryDependencies) {
    if (!itemNames.has(dep)) {
      throw new Error(`Item ${item.name} references unknown registryDependency "${dep}"`);
    }
  }

  const dependencies = item.depKeys.map((key) => {
    const ver = PINNED_VERSIONS[key];
    if (!ver) {
      throw new Error(`Unknown dependency key "${key}" in item ${item.name}`);
    }
    return `${key}@${ver}`;
  });

  const resolvedFiles = item.files.map((f) => {
    const abs = join(srcRoot, f.path);
    const content = readFileSync(abs, 'utf8');
    validateSourceContent(item.name, f.path, content);
    return {
      path: f.path,
      type: f.type,
      target: f.target,
      content,
    };
  });

  const itemPayload: Record<string, unknown> = {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    dependencies,
    registryDependencies: [...item.registryDependencies],
    ...(item.extends ? { extends: item.extends } : {}),
    ...(item.cssVars ? { cssVars: item.cssVars } : {}),
    files: resolvedFiles,
  };

  writeFileSync(join(distR, `${item.name}.json`), `${JSON.stringify(itemPayload, null, 2)}\n`);

  indexItems.push({
    name: item.name,
    type: item.type,
    title: item.title,
    description: item.description,
    dependencies,
    registryDependencies: [...item.registryDependencies],
    ...(item.extends ? { extends: item.extends } : {}),
    files: item.files.map((f) => ({
      path: f.path,
      type: f.type,
      target: f.target,
    })),
  });
}

const registryIndex = {
  $schema: 'https://ui.shadcn.com/schema/registry.json',
  name: 'openlinkos',
  homepage: 'https://tact.openlinkos.com',
  items: indexItems,
};

writeFileSync(join(distR, 'registry.json'), `${JSON.stringify(registryIndex, null, 2)}\n`);

console.log(`Built @openlinkos/tact-registry dist/r/ (${ITEMS.length} items)`);
