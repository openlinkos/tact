# Tact

> **Tact by OpenLinkOS** — Pure-Carbon Hardware Design System & Interactive Studio ([tact.openlinkos.com](https://tact.openlinkos.com))

**A 100% MIT open-source Dual-Polarity Pure-Carbon Hardware & Pure-Ceramic design system built on 294 W3C DTCG 2025.10 zero-chroma OKLCH tokens, 62 shadcn-compatible React 19 + `@base-ui/react` + Tailwind CSS v4 items (including hardware filled `ScrubSlider`, live `SpringCurve`, and 6 monochrome HiDPI Canvas 2D / SVG physics engines), a 47-spec 4-layer Atomic HIG, and automated Strict-CSP, spatial-anchoring, and `0px` vertical-stability CI gates.**

[![npm: tact-tokens](https://img.shields.io/npm/v/@openlinkos/tact-tokens?label=%40openlinkos%2Ftact-tokens)](https://www.npmjs.com/package/@openlinkos/tact-tokens) [![CI](https://github.com/openlinkos/tact/actions/workflows/ci.yml/badge.svg)](https://github.com/openlinkos/tact/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

English | [简体中文](README.zh-CN.md)

---

## Tact Design Pillars

**Tact** synthesizes **zero-chroma Pure-Carbon & Pure-Ceramic hardware craft** (`libraries.dev`, `Paper Shaders`, `Transitions.dev`, `DialKit`, `Skiper UI`, `SmoothUI`), **5-layer top-lit borderless bezels**, **2% surgical accent restraint**, **formal Spatial Anchoring & Vertical Stability laws**, **monochrome HiDPI Canvas 2D / SVG physics engines**, and **W3C DTCG 2025.10 perceptual color engineering** into a machine-verifiable system gated by static craft checks, Strict-CSP Chromium tests, vertical-stability & overlay-containment E2E gates, and the `/benchmark` Gold Reference Slice (`test/e2e/perf-benchmark.py`):

- **100% Zero-Chroma Pure-Carbon & Pure-Ceramic Substrates (`OKLCH C = 0.000`)**: **Pure-Carbon Dark** eliminates every trace of cold blue-slate cast (`#101010` recessed optical well & input trough, `#121212` L0 canvas, `#171717` L1 matte stage & code well, `#181818` L2 bezel card / `#1c1c1c` hover, `#1b1b1b` L3 inspector, `#202020` L4 floating surface, `#2a2a2a` tactile solid pill) paired with **Pure-Ceramic Light** (`#f6f6f6` L0 canvas, `#efefef` L1 stage, `#f0f0f0` well, `#ffffff` L2 card & L4 floating, `#f8f8f8` L3 inspector, `#ebebeb` solid pill).
- **5-Layer Top-Lit Hardware Bezels & Medium `500` Editorial Craft**: Cards (`.ol-bezel-card`, `.ol-surface-card`), concentric double-bezel `24px / 14px` specimens, inspectors (`.ol-inspector-panel`), floating surfaces (`.ol-floating-surface`), and full-pill tactile controls default to `border: 0`, separated cleanly by 5-layer top-lit inset highlights (`--ol-shadow-bezel-outer`, `--ol-shadow-bezel-inner`, `--ol-shadow-pill`, `--ol-shadow-pill-active`, `--ol-shadow-inspector`, `--ol-shadow-floating`) with Medium `500` display typography and full `@media (forced-colors: active)` border fallbacks.
- **2% Surgical Accent Restraint & 294 W3C DTCG 2025.10 Tokens**: Six WCAG 2.2 AA (`>= 4.5:1`) OKLCH jewels anchored by **Surgical Cobalt** (`#006bfc`, `ΔE 1.43` from `#0071fc`, `4.66:1` white text contrast), `iris`, `amethyst`, `cerulean`, `solar`, and `crimson`, paired with translucent `--ol-accent-tint-bg` / `--ol-accent-tint-fg` header pills, 10-step zero-chroma `Gray-Alpha` neutrals, Machado (2009) CVD $\Delta E$ verification across all 8 chart series, and explicit concrete Light/Dark CSS cascade rules (zero `light-dark()`).
- **62 Production Items, Hardware `ScrubSlider`, `SpringCurve` & Monochrome Physics FX**: Strictly separates the 3-way tab family (`Tabs` with `stabilizeHeight`, full-pill `SegmentedControl`, `NavTabs`), upgrades `Button` (`shape="pill"`, `subtle`/`tinted` variants), `Card`, `Popover`/`Menu`/`Tooltip`/`Select`/`Combobox`, and `FormField` (`reserveMessageSpace`), adds 32px Strict-CSP SVG hardware filled **`Slider` / `ScrubSlider`** and **`DialKit`-grade analytical `SpringCurve`** (`Time`/`Physics` modes), and delivers **100% MIT pure monochrome/silver HiDPI Canvas 2D / SVG physics engines** (`ThinkingOrb`, 1px pearl `BorderBeam`, obsidian-silver `LiquidGooey`, hair-thin brushed `MetalRing`, achromatic `VoiceWave`, silver-gelatin `ImageReveal`) inside clean gridless, watermark-free `OpticalChamber` stages.
- **Spatial Anchoring Theory & Vertical Spatial Stability Law (`|ΔY| <= 1px`)**: Every floating overlay obeys [`docs/hig/behavior/placement.md`](docs/hig/behavior/placement.md) (`align="start"`/`"end"`, `side="top"` near card/viewport bottoms, `collisionPadding >= 12px` with `flip`/`shift`, `PopoverArrow`/`TooltipArrow` tethers, `[data-popup-open]`, compact right-aligned `PopoverFooter` actions). Every interactive view switch obeys [`docs/hig/behavior/stability.md`](docs/hig/behavior/stability.md) (locked-height matte Studio stages, `Tabs` `stabilizeHeight` / `TabsStableStack` CSS Grid `1 / 1` + `inert`, and `FormField` `reserveMessageSpace`).
- **Strict Chrome vs. Content Separation & Borderless `libraries.dev` × `DialKit` Studio**: Content containers (`.ol-surface-card`, `.ol-bezel-card`, `DataTable`, forms, sidebars) remain **strictly opaque** (`backdrop-filter: none`, zero Fresnel sheen). Floating Chrome/Overlays (including the optional Web Audio 12ms tactile micro-sound floating bottom dock `.ol-dock-floating`, off by default) include full `prefers-reduced-transparency` solid fallbacks.
- **4-Layer Atomic HIG (47 Specs) & Strict-CSP CI Gates**: 47 single-responsibility specifications under [`docs/hig/`](docs/hig/README.md) (5 Context Axes, 9 Visual Atoms, 11 Behavior Atoms, 17 Component Micro-Specs including `slider.md` & `spring-curve.md`, 4 Composition Derivations) anchored by root [`DESIGN.md`](DESIGN.md) (`npx @google/design.md lint DESIGN.md`). Zero JSX `style={{}}`, zero `<style>` injection (`<OpenLinkOSCSPProvider disableStyleElements={true}>`), zero hardcoded color literals or layout transitions in `openlinkos.css`, and automated Chromium Strict-CSP, vertical-stability, and overlay-containment CI gates.

---

## Packages & Applications

| Package / App | Description | Documentation |
|---|---|---|
| `@openlinkos/tact-tokens` | **294 W3C DTCG 2025.10 tokens** across 10 source files (retaining all 203 baseline `--ol-*` aliases), lean concrete cascade (`~77.8 KiB` / `~79.7 KB`, `~1,367 lines`; zero `light-dark()`, zero `@scope` bloat), zero-chroma Pure-Carbon (`#121212`–`#2a2a2a`) & Pure-Ceramic (`#f6f6f6`–`#ffffff`) substrates, 5-layer hardware bezel shadows, Surgical Cobalt (`#006bfc`) 6-Jewel OKLCH + `--ol-accent-tint-*`, Tailwind v4 `@theme inline`, and self-hosted Geist fonts | [Package README](packages/tokens/README.md) |
| `@openlinkos/tact-registry` | **62-item** shadcn-compatible React 19 + `@base-ui/react` + Tailwind v4 registry (4 core + 3-way tab family with `stabilizeHeight` + 19 classic UI/composites + 18 P0 production primitives + new Strict-CSP SVG **`Slider`/`ScrubSlider`** & **`SpringCurve`** + gridless `OpticalChamber` & **6 monochrome HiDPI Canvas 2D / SVG physics engines** `ThinkingOrb`/`BorderBeam`/`LiquidGooey`/`MetalRing`/`VoiceWave`/`ImageReveal` + 9 strict-CSP 120Hz optical/kinetic primitives) & zero-hardcode `openlinkos.css` | [Package README](packages/registry/README.md) |
| `@openlinkos/tact-showcase` | Bilingual (`en` / `zh-CN`) **Borderless `libraries.dev` × `DialKit` Studio Showcase** across **6 routes** (`/`, `/methodology`, `/workbench`, `/patterns`, `/registry`, `/benchmark`) with transparent borderless `68px` header, floating bottom tactile micro-sound utility dock (`.ol-dock-floating`, optional Web Audio click off by default), locked-height Split Studio Playgrounds for all 62 items, smart top-start `/patterns` overlays, and one-click `Copy prompt` | [`apps/showcase`](apps/showcase) |

---

## Documentation

- **Machine-Readable Contract**: [`DESIGN.md`](DESIGN.md) (validated via `npx @google/design.md lint DESIGN.md`)
- **4-Layer Atomic HIG (47 Specs)**: [Tact Atomic Human Interface Guidelines (`docs/hig/`)](docs/hig/README.md) — including [Spatial Anchoring Theory (`placement.md`)](docs/hig/behavior/placement.md), [Vertical Spatial Stability Law (`stability.md`)](docs/hig/behavior/stability.md), [Hardware Scrub Slider (`slider.md`)](docs/hig/components/slider.md), and [Damped Spring Curve (`spring-curve.md`)](docs/hig/components/spring-curve.md)
- **Optical Methodology**: [Optical, Kinetic & Dual-Polarity Design Methodology (10 Axioms)](docs/methodology/optical-design-methodology.md) ([简体中文](docs/methodology/optical-design-methodology.zh-CN.md))
- **Getting Started**: [Installation, Tailwind v4, 62-Item Registry, CSP Provider & Theme Switching](docs/getting-started.md)
- **Architecture**: [Monorepo Topology, 294-Token Pipeline, 62-Item Registry & Craft CI Gates](docs/architecture.md)
- **CSP & Accessibility**: [`STRICT_CSP` vs. `BENCHMARK_CSP`, Metal Safety, WCAG 2.2 AA & Media Fallbacks](docs/csp-and-accessibility.md)
- **Contributing**: [Development Workflow, Invariants & Commit Rules](CONTRIBUTING.md)

---

## Quick Start

Install `@openlinkos/tact-tokens` and import the fonts, tokens, Tailwind v4 preset, and registry stylesheet:

```bash
pnpm add @openlinkos/tact-tokens
```

```css
@import "tailwindcss";
@import "@openlinkos/tact-tokens/fonts.css";
@import "@openlinkos/tact-tokens/tokens.css";
@import "@openlinkos/tact-tokens/tailwind.css";
@import "@/styles/openlinkos.css";
```

Wrap your React 19 root with `<OpenLinkOSCSPProvider disableStyleElements={true}>` and set attributes on `<html>`:

```tsx
import { OpenLinkOSCSPProvider } from '@/components/ui/csp-provider';

export function App({ children }: { children: React.ReactNode }) {
  return <OpenLinkOSCSPProvider disableStyleElements={true}>{children}</OpenLinkOSCSPProvider>;
}
```

```html
<html lang="en" data-theme="dark" data-accent="cobalt" data-density="compact">
```

---

## Showcase & Workspace Commands

```bash
pnpm install
pnpm -r build                                  # build tokens, registry, ui, vitepress-theme, showcase
pnpm --filter @openlinkos/tact-showcase dev         # run interactive Pure-Carbon Studio Showcase locally
pnpm --filter @openlinkos/tact-showcase build       # production build of showcase + /r/*.json (62 items)
pnpm test                                      # run Vitest unit, contrast/CVD, static craft & 62-item consumer CSP tests
pnpm test:e2e                                  # run 4-tier strict-CSP Chromium E2E suite (incl. placement & stability gates)
pnpm test:perf                                 # run 32-gate Chromium Metal 60/120Hz & zero-lag benchmark
pnpm lint                                      # run Biome checks across workspace packages
pnpm docs:build                                # build the playground VitePress site & bilingual check
npx @google/design.md lint DESIGN.md           # validate the root machine-readable DESIGN.md contract
```

---

## License

Code and design tokens are released under the [MIT License](LICENSE). Vendored Geist fonts are licensed under the SIL Open Font License 1.1 ([`packages/tokens/fonts/README.md`](packages/tokens/fonts/README.md)). The OpenLinkOS and LinkOS names and brand marks are not covered by the MIT License.
