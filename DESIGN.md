---
version: alpha
name: Tact by OpenLinkOS
description: Standalone 100% MIT dual-polarity Pure-Carbon Hardware and Pure-Ceramic visual design system built on zero-chroma W3C DTCG 2025.10 OKLCH tokens, 5-layer top-lit inset bezels, 2% surgical accent restraint, Medium 500 editorial typography, and Strict CSP invariants.
colors:
  primary: "#006BFC"
  primary-hover: "#0062E9"
  on-primary: "#FFFFFF"
  accent-text-light: "#005BD9"
  accent-text-dark: "#8BB7FF"
  accent-tint-fg-light: "#0058C7"
  accent-tint-fg-dark: "#7DB4FF"
  jewel-iris: "#4656DE"
  jewel-amethyst: "#7143D4"
  jewel-cerulean: "#007A9F"
  jewel-solar: "#B84400"
  jewel-crimson: "#C31851"
  secondary: "#5C5C5C"
  tertiary: "#696969"
  background-light: "#F6F6F6"
  surface-shell-light: "#EBEBEB"
  surface-stage-light: "#EFEFEF"
  surface-well-light: "#F0F0F0"
  surface-inspector-light: "#F8F8F8"
  surface: "#FFFFFF"
  on-surface: "#141414"
  on-surface-muted: "#5C5C5C"
  on-surface-subtle: "#696969"
  surface-well-dark: "#101010"
  background-dark: "#121212"
  surface-stage-dark: "#171717"
  surface-dark: "#181818"
  surface-card-hover-dark: "#1C1C1C"
  surface-inspector-dark: "#1B1B1B"
  surface-floating-dark: "#202020"
  surface-pill-dark: "#2A2A2A"
  on-surface-dark: "#FEFEFE"
  on-surface-editorial-dark: "#EDEDED"
  on-surface-muted-dark: "#A3A3A3"
  on-surface-subtle-dark: "#878787"
  success: "#15803D"
  warning: "#F5A524"
  on-warning: "#452A00"
  error: "#DC2626"
  info: "#2563EB"
typography:
  headline-display:
    fontFamily: Geist
    fontSize: 36px
    fontWeight: 500
    lineHeight: 1.222
    letterSpacing: -0.025em
    fontFeature: '"cv02", "cv03", "cv04", "cv11"'
  headline-xl:
    fontFamily: Geist
    fontSize: 24px
    fontWeight: 500
    lineHeight: 1.333
    letterSpacing: -0.02em
    fontFeature: '"cv02", "cv03", "cv04", "cv11"'
  headline-lg:
    fontFamily: Geist
    fontSize: 20px
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: -0.015em
    fontFeature: '"cv02", "cv03", "cv04", "cv11"'
  headline-md:
    fontFamily: Geist
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: -0.011em
    fontFeature: '"cv02", "cv03", "cv04", "cv11"'
  headline-sm:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.571
    letterSpacing: -0.011em
    fontFeature: '"cv02", "cv03", "cv04", "cv11"'
  body-md:
    fontFamily: Geist
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.571
    letterSpacing: 0em
    fontFeature: '"cv02", "cv03", "cv04", "cv11"'
  body-sm:
    fontFamily: Geist
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.538
    letterSpacing: 0em
    fontFeature: '"cv02", "cv03", "cv04", "cv11"'
  label-md:
    fontFamily: Geist
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.538
    letterSpacing: 0em
    fontFeature: '"cv02", "cv03", "cv04", "cv11"'
  caption:
    fontFamily: Geist
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.333
    letterSpacing: 0em
  code:
    fontFamily: Geist Mono
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.538
    letterSpacing: 0em
rounded:
  none: 0px
  xs: 4px
  sm: 6px
  md: 8px
  lg: 12px
  bezel-inner: 14px
  xl: 16px
  2xl: 20px
  3xl: 24px
  full: 9999px
spacing:
  base: 4px
  micro: 2px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
  gutter: 24px
  margin: 32px
  sidebar: 240px
  rail: 56px
  topbar: 68px
  content-max: 1200px
components:
  canvas-light:
    backgroundColor: "{colors.background-light}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
  canvas-dark:
    backgroundColor: "{colors.background-dark}"
    textColor: "{colors.on-surface-dark}"
    typography: "{typography.body-md}"
  sidebar-light:
    backgroundColor: "{colors.surface-shell-light}"
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.label-md}"
    width: "{spacing.sidebar}"
    padding: "{spacing.sm}"
  sidebar-dark:
    backgroundColor: "{colors.surface-stage-dark}"
    textColor: "{colors.on-surface-muted-dark}"
    typography: "{typography.label-md}"
    width: "{spacing.sidebar}"
    padding: "{spacing.sm}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    height: 32px
    padding: "{spacing.md}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  button-primary-iris:
    backgroundColor: "{colors.jewel-iris}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
  button-primary-amethyst:
    backgroundColor: "{colors.jewel-amethyst}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
  button-primary-cerulean:
    backgroundColor: "{colors.jewel-cerulean}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
  button-primary-solar:
    backgroundColor: "{colors.jewel-solar}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
  button-primary-crimson:
    backgroundColor: "{colors.jewel-crimson}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
  button-pill-light:
    backgroundColor: "{colors.surface-shell-light}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    height: 32px
    padding: "{spacing.md}"
  button-pill-dark:
    backgroundColor: "{colors.surface-pill-dark}"
    textColor: "{colors.on-surface-dark}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    height: 32px
    padding: "{spacing.md}"
  button-danger:
    backgroundColor: "{colors.error}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    height: 32px
    padding: "{spacing.md}"
  link-light:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.accent-text-light}"
    typography: "{typography.body-md}"
  link-dark:
    backgroundColor: "{colors.surface-dark}"
    textColor: "{colors.accent-text-dark}"
    typography: "{typography.body-md}"
  pill-tint-light:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.accent-tint-fg-light}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
  pill-tint-dark:
    backgroundColor: "{colors.surface-dark}"
    textColor: "{colors.accent-tint-fg-dark}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
  card-bezel-light:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.3xl}"
    padding: "{spacing.md}"
  card-bezel-dark:
    backgroundColor: "{colors.surface-dark}"
    textColor: "{colors.on-surface-dark}"
    rounded: "{rounded.3xl}"
    padding: "{spacing.md}"
  card-bezel-hover-dark:
    backgroundColor: "{colors.surface-card-hover-dark}"
    textColor: "{colors.on-surface-dark}"
    rounded: "{rounded.3xl}"
    padding: "{spacing.md}"
  inspector-light:
    backgroundColor: "{colors.surface-inspector-light}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.xl}"
    padding: "{spacing.md}"
  inspector-dark:
    backgroundColor: "{colors.surface-inspector-dark}"
    textColor: "{colors.on-surface-dark}"
    rounded: "{rounded.xl}"
    padding: "{spacing.md}"
  stage-matte-light:
    backgroundColor: "{colors.surface-stage-light}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.xl}"
    padding: "{spacing.lg}"
  stage-matte-dark:
    backgroundColor: "{colors.surface-stage-dark}"
    textColor: "{colors.on-surface-editorial-dark}"
    rounded: "{rounded.xl}"
    padding: "{spacing.lg}"
  well-optical-light:
    backgroundColor: "{colors.surface-well-light}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.bezel-inner}"
    padding: "{spacing.lg}"
  well-optical-dark:
    backgroundColor: "{colors.surface-well-dark}"
    textColor: "{colors.on-surface-dark}"
    rounded: "{rounded.bezel-inner}"
    padding: "{spacing.lg}"
  input-light:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    height: 32px
    padding: 12px
  input-dark:
    backgroundColor: "{colors.surface-well-dark}"
    textColor: "{colors.on-surface-dark}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    height: 32px
    padding: 12px
  segmented-track-light:
    backgroundColor: "{colors.surface-well-light}"
    textColor: "{colors.on-surface-subtle}"
    rounded: "{rounded.full}"
    padding: "{spacing.micro}"
  segmented-track-dark:
    backgroundColor: "{colors.surface-well-dark}"
    textColor: "{colors.on-surface-subtle-dark}"
    rounded: "{rounded.full}"
    padding: "{spacing.micro}"
  segmented-thumb-light:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    height: 28px
    padding: 10px
  segmented-thumb-dark:
    backgroundColor: "{colors.surface-pill-dark}"
    textColor: "{colors.on-surface-dark}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    height: 28px
    padding: 10px
  dialog-light:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.xl}"
    padding: "{spacing.lg}"
  dialog-dark:
    backgroundColor: "{colors.surface-floating-dark}"
    textColor: "{colors.on-surface-dark}"
    rounded: "{rounded.xl}"
    padding: "{spacing.lg}"
  status-success:
    backgroundColor: "{colors.success}"
    textColor: "{colors.on-primary}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: "{spacing.xs}"
  status-warning:
    backgroundColor: "{colors.warning}"
    textColor: "{colors.on-warning}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: "{spacing.xs}"
  status-info:
    backgroundColor: "{colors.info}"
    textColor: "{colors.on-primary}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: "{spacing.xs}"
---

# OpenLinkOS Design System

## Overview

OpenLinkOS Design v5 is a dual-polarity **Pure-Carbon Hardware** & **Pure-Ceramic** design system for AI-native interactive studios, developer workbenches, and floating HUD overlays. It pairs the zero-chroma anodized carbon craft of `libraries.dev`, `Paper Shaders`, `Transitions.dev`, and `DialKit` with strict Chrome-versus-Content material separation, formal spatial anchoring and vertical stability laws, monochrome optical HiDPI Canvas 2D / SVG physics engines, and W3C DTCG 2025.10 perceptual color engineering.

- **100% Zero-Chroma Pure Carbon & Pure Ceramic:** Dark Mode eliminates every trace of cold blue-slate cast (`OKLCH C = 0.000` across `#101010` recessed well, `#121212` L0 canvas, `#171717` matte stage, `#181818` bezel card, `#1B1B1B` studio inspector, `#202020` floating surface, and `#2A2A2A` tactile pill). Light Mode mirrors the same zero-chroma ceramic discipline (`#F6F6F6` canvas, `#EFEFEF` stage, `#F0F0F0` well, `#FFFFFF` card & floating, `#F8F8F8` inspector, `#EBEBEB` pill).
- **5-Layer Top-Lit Hardware Bezels (Replacing Heavy 1px Borders):** Cards, concentric double-bezel specimens, inspectors, floating menus, and full-pill controls default to `border: 0`, separated cleanly by 5-layer top-lit inset highlights (`--ol-shadow-bezel-outer`, `--ol-shadow-bezel-inner`, `--ol-shadow-pill`, `--ol-shadow-pill-active`, `--ol-shadow-inspector`, `--ol-shadow-floating`) rather than noisy 1px box-inside-box strokes.
- **2% Surgical Accent Restraint & Monochrome Physics Craft:** `98%` of every screen stays pure carbon/ceramic and silver-white monochrome. Surgical Cobalt (`#006BFC`, calibrated within `ΔE 1.43` of `#0071FC` for `4.66:1` WCAG 2.2 AA white text) appears exclusively on primary hero/confirmation CTAs and translucent `--ol-accent-tint-bg` header pills, while interior Studio playgrounds, filled scrub sliders, and all 6 physics FX engines default to crisp monochrome silver and graphite optics.
- **Spatial Stability & Architectural Invariants:** Every token compiles from W3C DTCG 2025.10 JSON in `packages/tokens/tokens/` with concrete Light/Dark cascade rules (zero CSS `light-dark()`), Strict CSP (`style-src 'self'`, zero JSX `style={{}}`, zero `<style>` injection), vertical stability (`|ΔY| <= 1px`), smart `top-start` overlay anchoring, WCAG 2.2 AA contrast, and Machado (2009) CVD verification.

## Colors

All neutral steps are anchored at pure achromatic `#808080` (`OKLCH C = 0.000`) with zero-tint `Gray-Alpha` translucency (`rgb(0 0 0 / 0.025–0.92)` in Light Mode, `rgb(255 255 255 / 0.025–0.94)` in Dark Mode) and zero raw color literals in component CSS.

- **Surgical Cobalt (`#006BFC`):** Default flagship accent Step-9 solid fill (`4.66:1` contrast against `#FFFFFF`, perceptually indistinguishable from `#0071FC` at `ΔE = 1.43`), paired with hover `#0062E9` and translucent surgical tint pill tokens (`--ol-accent-tint-bg: rgb(0 113 252 / 0.16)` dark / `0.10` light; `--ol-accent-tint-fg: #7DB4FF` / `#0058C7`). Five additional OKLCH jewel presets (`iris #4656DE`, `amethyst #7143D4`, `cerulean #007A9F`, `solar #B84400`, `crimson #C31851`) expose matching WCAG AA solid, text, and translucent tint pairs.
- **Pure-Carbon Dark Ramp (`C = 0.000`):** `#101010` recessed optical well & writable input → `#121212` L0 canvas → `#171717` L1 borderless stage/code well → `#181818` L2 bezel card (`#1C1C1C` hover) → `#1B1B1B` L3 inspector → `#202020` L4 floating → `#2A2A2A` solid pill (`#323232` hover, `#262626` pressed), with translucent pill micro-steps (`rgba(255,255,255,0.04 / 0.08 / 0.12)`). Ink hierarchy: `#FEFEFE` / `#EDEDED` primary, `#A3A3A3` muted (`>= 6.46:1`), `#878787` subtle (`>= 4.54:1` across all surfaces).
- **Pure-Ceramic Light Ramp (`C = 0.000`):** `#EBEBEB` shell & solid pill (`#E1E1E1` hover) → `#EFEFEF` L1 stage → `#F0F0F0` optical well → `#F6F6F6` L0 canvas → `#F8F8F8` L3 inspector → `#FFFFFF` L2 card & L4 floating (`#FAFAFA` card hover), with translucent pill micro-steps (`rgba(0,0,0,0.04 / 0.07)` and `#FFFFFF` active). Ink hierarchy: `#141414` primary, `#5C5C5C` muted (`>= 5.61:1`), `#696969` subtle (`>= 4.62:1` across all surfaces).
- **Invariant Status & CVD Chart Palette:** `success (#15803D)`, `warning (#F5A524` with `#452A00` ink), `error (#DC2626)`, and `info (#2563EB)` stay invariant across jewel themes. All 8 chart series achieve `>= 3.0:1` surface contrast and OKLab `deltaE >= 15` normal / `>= 8` under Machado protanopia and deuteranopia simulation.

## Typography

The type system uses at most **two font families**: **Geist** (`Geist ZH` + `PingFang SC` / `Noto Sans CJK SC` / `Microsoft YaHei` under `:lang(zh)`) for UI copy and **Geist Mono** exclusively for code, numeric readouts, IDs, tokens, and keyboard shortcuts.

- **Medium `500` Editorial Display Craft:** Display and section headings use refined **Medium (`500`)** weight rather than heavy Bold (`700`), paired with tight negative tracking (`-0.011em` to `-0.025em`) and concise single-line muted subtitles (`#A3A3A3` dark / `#5C5C5C` light).
- **Zero Bold Layout Shift:** Interactive hover and active states preserve constant `font-weight: 500` or reserve fixed width via CSS Grid `1 / 1` hidden sizers so sibling labels never jitter.
- **Bilingual CJK (`W3C CLREQ`):** `:lang(zh)` resets negative Latin tracking to `0em`, opens prose line height to `1.75`, and delegates full-width CJK punctuation to system Hanzi fonts via `Geist ZH`.
- **Modern CSS Guardrails:** Enforce `font-variant-numeric: tabular-nums` on every scrub-slider readout, table metric, badge counter, and timer; `text-wrap: balance` on headings; `text-wrap: pretty` on body copy; `font-optical-sizing: auto` globally; and `>= 16px` font size on mobile touch inputs.

## Layout

Layout geometry follows a strict **4px atomic grid** (`--ol-space-1`) with an **8px structural rhythm** (`--ol-space-2`), borderless transparent `68px` top navigation, and generous gallery negative space.

- **Container-Query First (`@container`):** Cards, specimen grids, and workbench stages declare `container-type: inline-size` and adapt cleanly with `minmax(0, 1fr)` tracks.
- **Vertical Spatial Stability Law (`docs/hig/behavior/stability.md`):** Prevent layout earthquakes across mode, tab, playground item, and validation switches (`|ΔY| <= 1px`) via fixed-height matte Studio stages paired with side-by-side `244px` full-pill inspector rails, CSS Grid `1 / 1` height-reserved panel stacks (`Tabs` `stabilizeHeight` with `inert`), and reserved `FormField` validation slots.
- **Spatial Anchoring & Overlay Placement (`docs/hig/behavior/placement.md`):** Anchor Popovers, Menus, and Tooltips with Containment Affinity (`align="start"` / `"end"`), Clearance & Seam Avoidance (`side="top"` near card/viewport bottoms, `collisionPadding >= 12px`), `PopoverArrow`/`TooltipArrow` tethers, `[data-popup-open]` trigger state, and compact right-aligned `PopoverFooter` dismiss pills.
- **Two-Stage Blur Test Audit:** Validate full pages at `9px` Gaussian blur (at most 1–2 surgical accent points on Hero, zero bright-blue noise inside Studio playgrounds) and control clusters at `6–8px` blur.

## Elevation & Depth

Depth is governed by a **single global overhead light source** (`offsetX: 0`) and the **5-Layer Top-Lit Hardware Bezel Law**, eliminating noisy `1px solid` gray box frames.

- **5-Layer Hardware Outer Bezel (`--ol-shadow-bezel-outer`):** Borderless L2 cards and specimen shells use `border: 0` with `0 1px 3px 0 rgb(0 0 0 / 0.04), inset 0 1px 0 0 rgb(255 255 255 / 0.04), inset 0 0 0 1px rgb(0 0 0 / 0.06), inset 0 -1px 0 0 rgb(0 0 0 / 0.06), inset 0 0 0 1px rgb(196 196 196 / 0.07)` in Dark Mode and a matched 5-layer pure-ceramic top-lit stack in Light Mode.
- **Recessed Optical Inner Bezel (`--ol-shadow-bezel-inner`):** Nested `#101010` / `#F0F0F0` optical wells use `border: 0` with subtle `inset` rim separation (`inset 0 0 0 1px rgb(255 255 255 / 0.02), inset 0 0 0 1px rgb(200 200 200 / 0.1)` dark / `inset 0 0 0 1px rgb(0 0 0 / 0.06)` light).
- **Content Layer Is Strictly Opaque:** `.ol-surface-card`, `.ol-bezel-card`, `DataTable`, forms, and sidebars NEVER apply `backdrop-filter` blur or Fresnel sheen.
- **Chrome & Overlay Depth (`--ol-shadow-inspector`, `--ol-shadow-floating`):** L3 inspectors (`#1B1B1B` / `#F8F8F8`) and L4 floating overlays/docks (`#202020` / `#FFFFFF`) combine contact + ambient shadows with top-lit inset rings; Liquid Glass remains strictly limited to floating overlay Chrome/Docks with full `@media (prefers-reduced-transparency: reduce)` solid fallbacks.
- **Accessibility Fallback:** `@media (forced-colors: active)` restores explicit `1px solid CanvasText` borders on every borderless bezel card, inspector, floating overlay, and pill control.

## Shapes

All corners sit on a **4px-aligned optical radius ladder** (`0px / 4px / 6px / 8px / 12px / 14px / 16px / 20px / 24px`) plus `9999px` full-pill capsules.

- **Concentric Double-Bezel Specimen Geometry:** Signature hardware specimens nest a `14px` recessed optical well (`--ol-radius-bezel-inner`) inside a `24px` outer bezel (`--ol-radius-bezel-outer` / `--ol-radius-3xl`) with `10–11px` padding (`R_inner = R_outer - d`), staying strictly text-free at rest with hover-only floating pill labels.
- **Full-Pill Tactile Controls:** Action buttons, filter chips, studio tool triggers, and floating docks adopt `9999px` pill geometry (`32px` compact / `36px` standard) with `border: 0`, top-lit `--ol-shadow-pill` / `--ol-shadow-pill-active` rims, and compositor-only `scale(0.98)` press feedback.
- **Filled Hardware Scrub Bars:** Continuous parameter controls use `32px`-tall `8px`-radius filled scrub tracks rendered via Strict-CSP SVG `<rect>` geometry and right-aligned `tabular-nums` monospace readouts.

## Components

Component primitives run on React 19, `@base-ui/react`, Tailwind v4, and Strict CSP (`<OpenLinkOSCSPProvider disableStyleElements={true}>`).

- **Tactile Pill Buttons & Chips:** Borderless `rounded-full` hierarchy (`primary` surgical cobalt `#006BFC`, `secondary` `#2A2A2A` / `#EBEBEB` hardware pill with `--ol-shadow-pill`, `subtle` `4%` translucent pill, `tinted` `--ol-accent-tint-bg`/`--ol-accent-tint-fg`, `ghost`, `danger`) with `32px`/`36px` heights and zero neon glow.
- **Hardware Scrub Sliders & SpringCurve:** `32px` filled SVG scrub sliders (`DialKit` × `React Bits` craft) and interactive Strict-CSP SVG damped-spring curve visualizers running at 120Hz with zero JSX `style={{}}`.
- **Three-Way Tab Family:** Strictly separate `Tabs` (`role="tablist"`, underline indicator, optional `stabilizeHeight` Grid `1 / 1` lock), `SegmentedControl` (`role="radiogroup"`, full-pill neutral top-lit thumb), and `NavTabs` (`<nav><a aria-current="page">`, never `role="tab"`).
- **Borderless Matte Stages & Floating Overlays:** `OpticalChamber` defaults to clean `grid={false}`, watermark-free `#171717` / `#101010` (dark) or `#EFEFEF` / `#F0F0F0` (light) matte stages; Popovers, Menus, Select, and Dialogs float on `#202020` / `#FFFFFF` with `--ol-shadow-floating`, `collisionPadding >= 12px`, and directional arrow tethers.
- **Monochrome Optical Physics FX Suite (100% MIT, Strict CSP):** `ThinkingOrb` (pure white/silver 3D Fibonacci dot-matrix sphere, `#181818` graphite in light), `MetalRing` (hair-thin brushed titanium/silver anisotropic ring), `LiquidGooey` (matte obsidian/mercury SVG metaballs), `ImageReveal` (high-contrast monochrome pixel-matrix reveal), `BorderBeam` (delicate 1px silver/pearl comet edge), and `VoiceWave` (achromatic acoustic waveform & radial ring).

## Do's and Don'ts

- Do keep every neutral surface, border, and shadow 100% zero-chroma pure carbon (`#101010`–`#2A2A2A`) in Dark Mode and pure ceramic (`#EBEBEB`–`#FFFFFF`) in Light Mode (`OKLCH C <= 0.002`).
- Do use `border: 0` with 5-layer top-lit hardware bezel tokens (`--ol-shadow-bezel-outer`, `--ol-shadow-bezel-inner`, `--ol-shadow-pill`, `--ol-shadow-inspector`, `--ol-shadow-floating`) instead of noisy 1px solid boxes.
- Do enforce the 2% surgical accent law: reserve solid `#006BFC` exclusively for primary hero/confirmation CTAs and keep interior Studio playgrounds, inspectors, and default physics FX monochrome silver/carbon.
- Do use Medium `500` weight for display and section headings, `tabular-nums` for numeric readouts, and `text-wrap: balance` / `pretty` with W3C CLREQ CJK typography rules.
- Do maintain opaque content cards (`backdrop-filter: none`), fixed-height Studio stages (`|ΔY| <= 1px`), smart `top-start` Popover anchoring, Strict CSP (`style-src 'self'`), concrete Light/Dark tokens (zero `light-dark()`), WCAG 2.2 AA contrast (`>= 4.5:1`), Machado CVD separation, and `forced-colors` / `prefers-reduced-transparency` / `prefers-reduced-motion` fallbacks.
- Don't reintroduce cold blue-slate neutral backgrounds (`#090A0D`, `#14171E`, `#0F172A`, `#78859C`) or wrap cards, stages, and buttons in heavy 1px gray box borders.
- Don't flood interior Studio playgrounds with bright-blue action buttons, neon-blue physics halos, coordinate gridlines, or watermark badges.
- Don't apply `backdrop-filter` blur to `.ol-surface-card` or `.ol-bezel-card`, never stack glass on glass, and never animate layout properties (`width`, `height`, `top`, `left`, `margin`, `padding`).
- Don't hardcode `#hex`, `rgb()`, `hsl()`, or `oklch()` color literals in component or theme stylesheets, or use CSS `light-dark()` or JSX `style={{}}`.
