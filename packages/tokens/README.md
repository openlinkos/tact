# `@openlinkos/tact-tokens`

W3C Design Tokens Community Group (DTCG 2025.10) design tokens (**294 resolved tokens across 10 DTCG source files**), OKLCH perceptual color solver, v5 Pure-Carbon & Pure-Ceramic 5-layer hardware bezel system, Tailwind CSS v4 `@theme inline` preset, and self-hosted Geist fonts for `@openlinkos/design`.

```bash
pnpm add @openlinkos/tact-tokens
```

---

## Subpath Exports

| Export | Contents |
|---|---|
| `@openlinkos/tact-tokens` | TypeScript runtime API (`ACCENT_IDS`, `DEFAULT_ACCENT`, `ACCENTS`, `BRANDS`, `TOKENS`, `resolveColorTokens`, types) |
| `@openlinkos/tact-tokens/tokens.css` | Concrete mode-scoped `--ol-*` CSS custom properties (Light, Dark, System, 6 optical accents, density, materials, motion; zero `light-dark()`) |
| `@openlinkos/tact-tokens/tailwind.css` | `@custom-variant dark` and Tailwind CSS v4 `@theme inline` mappings |
| `@openlinkos/tact-tokens/fonts.css` | `@font-face` rules for `Geist`, `Geist ZH`, and `Geist Mono` |
| `@openlinkos/tact-tokens/fonts/*` | Vendored `Geist-Variable.woff2`, `GeistMono-Variable.woff2` (SIL OFL 1.1) |
| `@openlinkos/tact-tokens/tokens.json` | Complete resolved DTCG token bundle (light, dark, per-accent) |
| `@openlinkos/tact-tokens/tokens.light.json` | Resolved Light mode token tree for design tools |
| `@openlinkos/tact-tokens/tokens.dark.json` | Resolved Dark mode token tree for design tools |
| `@openlinkos/tact-tokens/package.json` | Package manifest metadata (`./package.json`) |

---

## CSS Selectors & Mode Resolution (Zero `light-dark()`)

All color, glass, rim, and elevation variables emit concrete light and dark declarations so every token works with `getComputedStyle`, `color-mix()`, and Canvas charts without `light-dark()`:

- **Light mode**: `:root, [data-theme="light"], .light`
- **Dark mode**: `:root[data-theme="dark"], .dark, [data-theme="dark"]`
- **System preference**: `@media (prefers-color-scheme: dark)` scoped to `:root:not([data-theme="light"]):not(.light)`
- **Curated optical accents**: `[data-accent="cobalt" | "iris" | "amethyst" | "cerulean" | "solar" | "crimson"]` (default: `cobalt`)
- **Density**: `[data-density="compact" | "comfortable"]`, plus `@media (pointer: coarse)` switching standard controls to comfortable ergonomics
- **Reduced transparency**: `@media (prefers-reduced-transparency: reduce)` overriding translucent glass surfaces (`--ol-glass-*-bg`) to opaque semantic surfaces (`--ol-color-surface` / `--ol-color-surface-overlay`)

```html
<html lang="en" data-theme="light" data-accent="cobalt" data-density="compact">
```

---

## Tailwind CSS v4 Usage

Import the stylesheets in your CSS entry file:

```css
@import "tailwindcss";
@import "@openlinkos/tact-tokens/fonts.css";
@import "@openlinkos/tact-tokens/tokens.css";
@import "@openlinkos/tact-tokens/tailwind.css";
```

`@openlinkos/tact-tokens/tailwind.css` maps semantic `--ol-*` variables into Tailwind v4 `@theme inline` utilities:

- **Colors & Hardware Surfaces**: `bg-chamber`, `bg-shell`, `bg-bg`, `bg-bg-subtle`, `bg-surface`, `bg-surface-elevated`, `bg-surface-overlay`, `bg-surface-canvas`, `bg-surface-stage`, `bg-surface-card`, `bg-surface-card-hover`, `bg-surface-inspector`, `bg-surface-floating`, `bg-surface-pill`, `bg-surface-pill-hover`, `bg-surface-pill-pressed`, `bg-surface-well`, `bg-surface-pill-subtle`, `bg-surface-pill-subtle-hover`, `bg-surface-pill-active`, `bg-input-bg`, `bg-control-bg`, `bg-segment-track`, `bg-segment-thumb`, `text-fg`, `text-fg-muted`, `text-fg-subtle`, `border-border-subtle`, `border-border`, `border-border-strong`, `border-border-hover`, `bg-gray-alpha-1..10`, `bg-accent-solid`, `text-accent-on-solid`, `text-accent-text`, `bg-accent-tint-bg`, `text-accent-tint-fg`, `bg-success-*`, `bg-warning-*`, `bg-danger-*`, `bg-info-*`, `bg-series-1..8`
- **Optical Glass & Specular Rims (`@theme inline`)**:
  - Glass backgrounds (`--color-glass-{clear,regular,thick}-bg`): `bg-glass-clear-bg`, `bg-glass-regular-bg`, `bg-glass-thick-bg`
  - Glass borders (`--color-glass-border-{clear,regular,thick}`): `border-glass-border-clear`, `border-glass-border-regular`, `border-glass-border-thick`
  - Glass backdrop blurs (`--blur-glass-{clear,regular,thick}`): `backdrop-blur-glass-clear`, `backdrop-blur-glass-regular`, `backdrop-blur-glass-thick`
  - Specular & well rims (`--shadow-rim-{specular,specular-strong,control,well}`): `shadow-rim-specular`, `shadow-rim-specular-strong`, `shadow-rim-control`, `shadow-rim-well`
- **Typography**: `font-sans`, `font-sans-zh`, `font-mono`, `text-2xs..4xl` (with paired 4px-aligned line heights), `tracking-tight`, `tracking-normal`
- **Concentric Radii**: `rounded-none`, `rounded-xs` (`4px`), `rounded-sm` (`6px`), `rounded-md` / `rounded-control` (`8px`), `rounded-lg` / `rounded-container` (`12px`), `rounded-bezel-inner` (`14px`), `rounded-xl` / `rounded-overlay` (`16px`), `rounded-2xl` / `rounded-frame` (`20px`), `rounded-3xl` / `rounded-bezel-outer` (`24px`), `rounded-full`
- **Hardware Bezel Elevation, Spacing & Motion**: `shadow-bezel-outer`, `shadow-bezel-inner`, `shadow-pill`, `shadow-pill-active`, `shadow-inspector`, `shadow-floating`, `shadow-xs..xl`, `shadow-recessed` (`--shadow-recessed`), `shadow-glass` (`--shadow-glass`), `shadow-modal` (`--shadow-modal`), `spacing-0-5..16`, `ease-standard`, `ease-enter`, `ease-exit`, `ease-spring` (`--ease-spring`)

---

## TypeScript API

```ts
import {
  ACCENT_IDS,
  ACCENTS,
  BRANDS,
  DEFAULT_ACCENT,
  TOKENS,
  resolveColorTokens,
  type AccentId,
  type BrandId,
  type Mode,
} from '@openlinkos/tact-tokens';

const lightCobalt = resolveColorTokens('light', DEFAULT_ACCENT);
const darkCrimson = resolveColorTokens('dark', 'crimson');
```

- **`ACCENT_IDS`**: Ordered readonly tuple of the 6 curated optical accent IDs (`'cobalt'`, `'iris'`, `'amethyst'`, `'cerulean'`, `'solar'`, `'crimson'`).
- **`DEFAULT_ACCENT`**: Default standalone optical accent (`'cobalt'`).
- **`ACCENTS`**: Metadata and solid anchors for the 6 curated optical accents (`cobalt`, `iris`, `amethyst`, `cerulean`, `solar`, `crimson`).
- **`BRANDS`**: Metadata for OpenLinkOS/LinkOS ecosystem brand marks (`--ol-color-mark*` via `data-brand`).
- **`TOKENS`**: Full resolved token dictionary (`light` / `dark` values, DTCG metadata).
- **`resolveColorTokens(mode, accentId?, brandId?)`**: Returns a flat map of concrete `--ol-color-*` CSS variables for the requested mode and accent.

---

## Token Families

1. **Color Optics & Hardware Surfaces (`palette`, `color`, `surface`, `accent`)**:
   - **Pure Ceramic** Light (`#f6f6f6` L0 canvas / `#efefef` L1 stage / `#f0f0f0` well / `#ffffff` L2 card / `#f8f8f8` L3 inspector / `#ebebeb` solid pill / `#141414` fg) and **Pure Carbon** Dark (`#101010` recessed well & chamber ← `#121212` L0 canvas → `#171717` L1 stage → `#181818` L2 card → `#1b1b1b` L3 inspector → `#202020` L4 floating → `#2a2a2a` solid pill; `#fefefe` / `#a3a3a3` / `#878787` fg) zero-chroma achromatic neutral substrates anchored at `#808080` (OKLCH `C = 0.000`), plus 10-step pure achromatic `gray-alpha-1..10` neutrals and semantic `--ol-surface-*` tokens.
   - **6 Curated Optical Accents (Flagship Jewels)**: `cobalt` (`#006bfc`, default Surgical Cobalt calibrated within `ΔE 1.43` of `#0071fc` for WCAG AA `4.66:1`), `iris` (`#4656de`), `amethyst` (`#7143d4`), `cerulean` (`#007a9f`), `solar` (`#b84400`), `crimson` (`#c31851`), with surgical translucent pill tints (`--ol-accent-tint-bg`, `--ol-accent-tint-fg`) and harmonic jewel/aurora tokens (`--ol-color-accent-bright`, `--ol-color-accent-deep`, `--ol-color-aurora-a/b/c`), all verified for WCAG 2.2 AA ($\ge 4.5:1$ text, $\ge 3:1$ UI/focus/charts) and Machado (2009) CVD $\Delta E$ separation.
   - **Invariant Status Tones**: `success`, `warning`, `danger`, `info`.
2. **Material & Specular Rims (`material`)**:
   - `--ol-glass-{clear,regular,thick,well,island}-bg`, `--ol-glass-{clear,regular,thick}-blur`, `--ol-glass-saturate`, `--ol-glass-saturate-thick`, `--ol-glass-border-{clear,regular,thick}`, `--ol-rim-specular`, `--ol-rim-specular-strong`, `--ol-rim-control`, `--ol-rim-well`, `--ol-rim-hi`, `--ol-rim-mid`, `--ol-rim-lo`, `--ol-rim-pointer`, `--ol-rim-caustic`, `--ol-rim-dome-sheen`.
3. **5-Layer Top-Lit Hardware Bezels & Elevation (`elevation`)**:
   - `--ol-shadow-bezel-outer`, `--ol-shadow-bezel-inner`, `--ol-shadow-pill`, `--ol-shadow-pill-active`, `--ol-shadow-inspector`, `--ol-shadow-floating`, plus `--ol-shadow-xs..xl`, `--ol-shadow-card`, `--ol-shadow-card-elevated`, `--ol-shadow-recessed`, `--ol-shadow-glass`, `--ol-shadow-modal`.
4. **Concentric Radii (`radius`)**:
   - `--ol-radius-none` (`0`), `--ol-radius-xs` (`4px`), `--ol-radius-sm` (`6px`), `--ol-radius-md` / `--ol-radius-control` (`8px`), `--ol-radius-lg` / `--ol-radius-container` (`12px`), `--ol-radius-bezel-inner` (`14px`), `--ol-radius-xl` / `--ol-radius-overlay` (`16px`), `--ol-radius-2xl` / `--ol-radius-frame` (`20px`), `--ol-radius-3xl` / `--ol-radius-bezel-outer` (`24px`), `--ol-radius-full` (`9999px`).
5. **Tactile Motion (`motion`)**:
   - `--ol-duration-instant` (`80ms`), `fast` (`120ms`), `normal` (`180ms`), `slow` (`260ms`), `slower` (`400ms`), and `--ol-ease-standard`, `--ol-ease-enter`, `--ol-ease-exit`, `--ol-ease-spring`.
6. **Space, Size, Typography & Focus (`space`, `size`, `typography`, `misc`)**:
   - 4px spatial grid (`--ol-space-0-5..16`), WCAG 2.5.8 `24px` target floor (`--ol-size-target-min`), 9-step 4px-baseline-locked type scale, and `2px` focus ring geometry.

---

## Documentation & License

- [Optical & Geometric Design Methodology](../../docs/methodology/optical-design-methodology.md)
- [Getting Started](../../docs/getting-started.md)
- [CSP & Accessibility](../../docs/csp-and-accessibility.md)

[MIT License](LICENSE) for code and token outputs; vendored Geist fonts are licensed under the SIL Open Font License 1.1 ([fonts/README.md](fonts/README.md)).
