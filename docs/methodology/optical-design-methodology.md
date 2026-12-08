# OpenLinkOS Optical, Kinetic & Direct-Manipulation Design Methodology

**Version:** 2.1  
**Applies to:** `@openlinkos/tact-tokens`, `@openlinkos/tact-registry`, `@openlinkos/tact-showcase`  
**Language:** English | [简体中文](optical-design-methodology.zh-CN.md)

---

## 1. Philosophy & Authoritative Research Synthesis

`@openlinkos/design` is a standalone open-source optical-material, kinetic, and geometric design system anchored on **10 Optical, Kinetic & Dual-Polarity Axioms** and validated against the `/benchmark` Gold Reference Slice (`apps/showcase/src/benchmark/`). Rather than relying on flat monochrome surfaces, ad-hoc colors, or spring-lagged pointer proxies, every surface, corner radius, optical harmonic, shader-safe compositor layer, and direct-manipulation control is derived from physical illumination, geometric continuity, perceptual color math, and hardware compositor constraints.

Across `@openlinkos/tact-registry` and the classic `@openlinkos/tact-showcase` routes, all components and CSS primitives operate under **strict Content Security Policy (`STRICT_CSP`: `style-src 'self'`, `script-src 'self'`)**—zero runtime `<style>` injection, zero JSX inline `style={{}}`, zero `setAttribute('style', ...)`, and zero `light-dark()`. The isolated `/benchmark` Gold Reference Slice operates under route-scoped `BENCHMARK_CSP` (`style-src 'self' 'unsafe-inline'`) to verify raw 60/120Hz imperative GPU transforms across 32 automated gates in `test/e2e/perf-benchmark.py` (`pnpm test:perf`).

### 1.1 Apple macOS Design (HIG / Liquid Glass / Vibrancy / Concentricity)

Our material layering, directional Fresnel highlights, and concentric corner rules synthesize the following Apple platform principles:

- **Functional Layer Separation & Liquid Glass (`Regular` vs. `Clear`)**: Navigation and floating chrome (headers, sidebars, toolbars, popovers, command palettes, dialogs, floating docks) live on translucent glass planes *above* the core content layer, while dense reading content (cards, tables, prose) remains on opaque or subtle satin surfaces to preserve contrast and legibility. `Regular` glass dynamically diffuses and tints behind text-bearing chrome; `Clear` is a high-transparency utility variant reserved strictly for non-text or media-overlaid chips and icon controls. Arbitrary stacking of translucent glass layers is avoided to prevent muddy desaturation.
- **Lensing, Refraction & Directional Grazing Fresnel Rims**: Elevated surfaces catch directional light along their bevels via `1px` masked Fresnel gradient rims, dome sheen, and pointer-chasing caustics.
- **`NSVisualEffectView.Material` Semantic Mapping**: Classic macOS material roles (`underWindowBackground`, `sidebar`, `headerView`, `popover`, `hudWindow`) map directly to our L0–L4 elevation and glass tiers.
- **Concentric Corner Geometry & Concentric Rigid-Body Coupling**: Following SwiftUI's `ConcentricRectangle` and `ContainerRelativeShape`, nested rounded containers share a common center of curvature ($R_{\text{outer}} = R_{\text{inner}} + d$). Furthermore, **Geometric Contour Lock** mandates that a glass host, its `backdrop-filter` backdrop, its masked `::before` Fresnel rim, its `::after` dome sheen, and its active focus halos share identical `border-radius` geometry around a single center—never applying un-inherited `corner-shape: squircle` overrides that leak dark corner crescents.
- **Accessibility Modes**: *Reduce Transparency*, *Reduce Motion*, and *Increase Contrast* are treated as first-class CSS media-feature contracts paired with `requestAnimationFrame` hibernation.

**Traceable Apple Developer References**:
- Apple Human Interface Guidelines — Materials: `https://developer.apple.com/design/human-interface-guidelines/materials`
- Apple WWDC25 Sessions (*Meet Liquid Glass*, *Build a SwiftUI app with the new design*): `https://developer.apple.com/videos/play/wwdc2025/`
- AppKit `NSVisualEffectView.Material`: `https://developer.apple.com/documentation/appkit/nsvisualeffectview/material`
- SwiftUI `ConcentricRectangle`: `https://developer.apple.com/documentation/swiftui/concentricrectangle`
- Apple Human Interface Guidelines (Layout & Shapes): `https://developer.apple.com/design/human-interface-guidelines/`
- Apple Human Interface Guidelines — Accessibility: `https://developer.apple.com/design/human-interface-guidelines/accessibility`

### 1.2 Huawei HarmonyOS Design (Spatial Illumination, Material Optics, Harmonic Geometry, Fluid Color, Tactile Motion)

Our spatial depth hierarchy, 4px grid, cool-tinted neutral substrates, fluid jewel chromatics, and touch-born tactile feedback synthesize the five pillars of HarmonyOS Design:

- **Spatial Illumination Physics**: Light establishes Z-axis hierarchy instead of flat borders alone. Directional illumination produces soft ambient occlusion, directional cast shadows, and subtle rim glints across three optical intensity tiers (*Strong*, *Balanced*, and *Weak*).
- **Material Optics (`BlurStyle`)**: ArkUI material depth-of-field blur tiers (`BlurStyle.BACKGROUND_THIN` for near-distance utility overlays, `BACKGROUND_REGULAR` for mid-distance chrome, and `BACKGROUND_THICK` for far-distance modal separation) maintain foreground contrast across light, dark, and colorful substrates.
- **Harmonic Geometry**: A unified `4dp / 8dp` baseline grid scales cleanly from compact density to comfortable/touch surfaces, matching `@openlinkos/tact-tokens` (`--ol-space-1 = 0.25rem = 4px`), paired with continuous concentric spacing and restrained framing.
- **Fluid Color Optics**: Inspired by HarmonyOS **Cosmic Blue** (human-factors validated for global legibility and color-vision-deficiency distinguishability) and **Snowy Gray** (cool blue-gray tinted neutrals instead of sterile monochrome `#ffffff`/`#000000`), structured into a three-tier **Base → Semantic → Control** token architecture and expanded into our 6-Jewel OKLCH harmonic system.
- **Tactile Motion**: **Dual-Gravity** asymmetric curves (responsive acceleration on enter, smooth physical deceleration on settle), damped spring motion (`curves.springMotion()`, `curves.responsiveSpringMotion()`), and HarmonyOS-inspired touch-born starlight wakes and optical shockwave rings scaled by interaction velocity.

**Traceable Huawei Developer References**:
- Huawei HarmonyOS Design Portal (EN): `https://developer.huawei.com/consumer/en/design/`
- Huawei HarmonyOS Design Portal (CN): `https://developer.huawei.com/consumer/cn/design/`
- Huawei HarmonyOS ArkUI & Design Documentation: `https://developer.huawei.com/consumer/en/doc/`

### 1.3 Web Platform, Color & Accessibility Standards

- CSS Media Queries Level 5 (`prefers-reduced-transparency`): `https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-transparency`
- W3C Design Tokens Community Group (DTCG) 2025.10 Format: `https://www.designtokens.org/TR/2025.10/`
- W3C CSS Color Module Level 4 (OKLCH & Gamut Mapping): `https://www.w3.org/TR/css-color-4/#css-gamut-mapping`
- Radix Colors 12-Step Scale Semantics: `https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale`
- Machado, Oliveira & Fernandes (2009) CVD Simulation Model: `https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html`
- W3C Web Content Accessibility Guidelines (WCAG) 2.2: `https://www.w3.org/TR/WCAG22/`
- W3C Requirements for Chinese Text Layout (`clreq`): `https://www.w3.org/TR/clreq/`

---

## 2. Axiom 1 — Spatial Illumination & Translucent Depth (`L0–L4`, `Clear` & `Island/Dock`)

### 2.1 Dual Optical Substrates & Volumetric Light Field

Every surface sits inside a unified directional light field (default key angle `135deg`, switchable across `135deg` / `180deg` / `225deg`) over deep cool-tinted atmospheric substrates rather than flat monochrome `#000000` or `#ffffff`:

- **Cosmic Obsidian Dark Substrate**: Base canvas L0 `#04060c`, primary foreground `#f4f6fb`, muted foreground `rgba(226, 232, 245, 0.68)`, subtle foreground `rgba(203, 213, 235, 0.46)`, ambient shadow `rgba(0, 0, 0, 0.64)`, contact shadow `rgba(0, 0, 0, 0.48)`.
- **Alpine Porcelain Light Substrate**: Base canvas L0 `#f4f6fa` (paired with restrained atmospheric gradient `180deg, #f3f6fb 0%, #f7f9fc 52%, #f1f5fa 100%`), primary foreground `#0c1222`, muted foreground `rgba(18, 28, 52, 0.72)`, subtle foreground `rgba(24, 38, 68, 0.54)`, ambient shadow `rgba(15, 23, 42, 0.08)`, contact shadow `rgba(15, 23, 42, 0.045)`.
- **Volumetric Aurora & Anti-Banding Grain**: The background light field renders three radial aurora fields (`--ol-color-aurora-a/b/c`) and three slow-drifting volumetric orbs (`820×680`, `720×640`, `760×660`) built exclusively from **multi-stop radial gradients** (zero live full-screen `filter: blur()`), topped by a subtle fractal-noise grain tile (`opacity: 0.028` dark / `0.02` light) to eliminate 8-bit gradient banding.

All light and dark tokens resolve via **concise concrete mode-scoped CSS rules** (`:root, [data-theme="light"], .light` and `.dark, [data-theme="dark"]` plus `@media (prefers-color-scheme: dark)` on `:root:not([data-theme="light"]):not(.light)`), strictly avoiding `light-dark()` and bloated combinatorial `@scope`/`:where` matrices.

### 2.2 L0–L4 Material Hierarchy, `Clear` & `Island/Dock`

| Tier | Name | Role & Utility Class | Dark Mode Surface & Optics | Light Mode Surface & Optics | Rim & Elevation Tokens |
|---|---|---|---|---|---|
| **L0** | **Base Canvas** | Atmospheric backdrop & shell (`--ol-color-bg`, `--ol-color-shell`) | `#04060c` cosmic obsidian + volumetric aurora | `#f4f6fa` alpine porcelain + airy daylight wash | None |
| **L1** | **Recessed Well** | Segmented tracks, search wells, inputs (`.ol-surface-well`, `.ol-glass-well`) | `--ol-glass-well-bg` (`rgba(6, 9, 16, 0.58)`), recessed inset shadow | `--ol-glass-well-bg` (`rgba(214, 224, 239, 0.54)`), cool recessed trough | `--ol-rim-well` + `--ol-shadow-recessed` |
| **L2** | **Elevated Surface** | Dense reading cards, bento cells, tables (`.ol-surface-card`, `.ol-surface-elevated`) | Opaque/satin L2 plane (`--ol-color-surface`), subtle border | Opaque crisp porcelain plane (`--ol-color-surface`), subtle border | `--ol-rim-specular` + `--ol-shadow-xs`..`md` |
| **Clear** | **Utility Glass** | Media-overlaid chips, icon pills, dock skin (`.ol-glass-clear`) | `--ol-glass-clear-bg` (`rgba(20, 26, 42, 0.32)`), `--ol-glass-clear-blur` (`16px` / `20px` dock), `saturate(215%) brightness(1.06)` | `--ol-glass-clear-bg` (`rgba(255, 255, 255, 0.36)`), `--ol-glass-clear-blur` (`16px` / `20px` dock), `saturate(215%) brightness(1.06)` | `--ol-glass-border-clear` + Fresnel `::before`/`::after` |
| **L3** | **Regular Glass** | Sticky headers, toolbars, cards, popovers, toasts (`.ol-glass-regular`) | `--ol-glass-regular-bg` (`rgba(16, 21, 33, 0.52)`), `--ol-glass-regular-blur` (`26px`), `saturate(195%)` | `--ol-glass-regular-bg` (`rgba(255, 255, 255, 0.56)`), `--ol-glass-regular-blur` (`26px`), `saturate(195%)` | `--ol-glass-border-regular` + `--ol-rim-hi/mid/lo/pointer` + `--ol-shadow-glass` |
| **Island** | **Floating Island / Dock** | Detached control islands, floating nav pills (`.ol-glass-island`) | `--ol-glass-island-bg` (`rgba(14, 18, 30, 0.62)`), `blur(28px) saturate(205%)` | `--ol-glass-island-bg` (`rgba(255, 255, 255, 0.68–0.78)`), `blur(28px) saturate(205%)` | Directional Fresnel `::before` + `--ol-shadow-glass` |
| **L4** | **Thick Glass** | Dialogs, drawers, command palettes, hero stages (`.ol-glass-thick`) | `--ol-glass-thick-bg` (`rgba(13, 17, 28, 0.72)`), `--ol-glass-thick-blur` (`40px`), `saturate(210%)` | `--ol-glass-thick-bg` (`rgba(255, 255, 255, 0.78)`), `--ol-glass-thick-blur` (`40px`), `saturate(210%)` | `--ol-glass-border-thick` + `--ol-rim-specular-strong` + `--ol-shadow-modal` |

### 2.3 Directional Fresnel `::before` Mask, `::after` Dome Sheen & Anti-Double-Blur Rule

- **Directional Fresnel `::before` Rim**: Interactive glass planes render a `padding: 1px` pseudo-element (`border-radius: inherit`) masked via `-webkit-mask-composite: xor` / `mask-composite: exclude` over `content-box, border-box`. It combines a directional linear gradient controlled by the light angle (`--ol-rim-hi` → `--ol-rim-mid` → `transparent` → `--ol-rim-lo`) with a pointer-chasing radial rim (`260px` circle at `var(--px, -500px) var(--py, -500px)` blending `--ol-rim-pointer` and `--ol-color-accent-bright`).
- **Dome Sheen & Surface Caustic `::after`**: A `z-index: 1` `::after` layer (`border-radius: inherit`, `pointer-events: none`) projects a `340px` pointer-chasing surface caustic (`--ol-rim-caustic`) beneath a top-down dome reflection (`--ol-rim-dome-sheen` fading over the upper `38%`).
- **`Clear` & Anti-Double-Blur Rule**: Because `Clear` glass drops below `0.40` background alpha, it is restricted strictly to non-text media chips, badges, or compact dock chrome—never dense multi-line prose. Stacking translucent `backdrop-filter` surfaces arbitrarily muddies luminance and multiplies GPU passes; popovers and modals opening over L3 chrome step up to high-opacity `Thick` glass (`.ol-glass-thick`), while standard reading cards (`.ol-surface-card`) remain opaque/satin L2 planes.
- **Reduced Transparency Fallback**: Under `@media (prefers-reduced-transparency: reduce)`, all glass tiers (`clear`, `regular`, `thick`, `well`, `island`) strip `backdrop-filter: none`, reset blur to `0px`, restore `saturate(100%)`, swap backgrounds to opaque `--ol-color-surface` / `--ol-color-surface-overlay`, and promote borders to `--ol-color-border-strong`.

---

## 3. Axiom 2 — Mathematical Concentricity & Concentric Rigid-Body Coupling

### 3.1 Mathematical Nesting Law

When an inner rounded container sits inside an outer rounded container separated by a uniform inset $d \ge 0$ along both axes, the two quarter-circle arcs share the same center of curvature if and only if:

$$R_{\text{outer}} = R_{\text{inner}} + d \iff R_{\text{inner}}(R_{\text{outer}}, d) = \max\left(0,\; R_{\text{outer}} - d\right)$$

When $d \ge R_{\text{outer}}$, a flush-inset child collapses cleanly to $0\text{px}$, preventing negative `border-radius` values. For detached inner controls inside large padded frames (for example, a `28px` hero stage with `12px` inset yielding `16px` sub-cards, and an inner `8px` pill inset yielding `max(6px, 16px - 8px) = 8px`), we apply the **floored concentric rule**:

$$R_{\text{inner, clamped}} = \begin{cases} 0 & \text{if } R_{\text{outer}} = 0 \\ \max\left(R_{\min},\; R_{\text{outer}} - d\right) & \text{if } d < R_{\text{outer}} \text{ or detached control} \\ 0 & \text{if flush-inset and } d \ge R_{\text{outer}} \end{cases}$$

### 3.2 Diagonal Pinch Proof ($\Delta_{\text{diag}}$)

Naive UI layouts often assign the same fixed radius to both parent and child ($R_{\text{inner}} = R_{\text{outer}}$). Along the $45^\circ$ corner bisector, the distance from the outer arc to the corner vertex is $(\sqrt{2} - 1) R_{\text{outer}}$. The true normal distance between two arcs with radii $R_{\text{outer}}$ and $R_{\text{inner}}$ inset by $d$ along the axes deviates by:

$$\Delta_{\text{diag}} = (\sqrt{2} - 1)\left(R_{\text{outer}} - R_{\text{inner}} - d\right)$$

- When $R_{\text{inner}} = R_{\text{outer}} - d$ (concentric), $\Delta_{\text{diag}} = 0$ and the diagonal gap equals $d$ uniformly around the entire corner.
- When $R_{\text{inner}} = R_{\text{outer}}$ (naive fixed radius), $\Delta_{\text{diag}} = -(\sqrt{2} - 1)d \approx -0.414\,d$, producing a visible **41.4% corner pinch** where the inner corner crowds the outer rim (or bulges outward when $R_{\text{inner}} < R_{\text{outer}} - d$).

### 3.3 Stepped Radius & Inset Token Table

All rectilinear radii sit on a 4px-aligned optical scale supporting three-level nesting (`frame` → `overlay`/`container` → `control`/`xs`), while stadium pills (`full`) remain exempt from subtraction:

| CSS Variable | Value (`rem` / `px`) | Semantic Alias / Role | Canonical Outer + Inset Pairing |
|---|---|---|---|
| `--ol-radius-none` | `0` (`0px`) | Collapsed / flush corners | Used when $d \ge R_{\text{outer}}$ |
| `--ol-radius-xs` | `0.25rem` (`4px`) | Micro-badges, keycaps, checkboxes | `sm` (`6px`) $- 2\text{px}$ (`--ol-space-0-5`) or `md` (`8px`) $- 4\text{px}$ (`--ol-space-1`) |
| `--ol-radius-sm` | `0.375rem` (`6px`) | Segmented items, compact pills | `md` (`8px`) $- 2\text{px}$ (`--ol-space-0-5`) or `lg` (`12px`) $- 6\text{px}$ (`--ol-space-1-5`) |
| `--ol-radius-md` | `0.5rem` (`8px`) | `--ol-radius-control` — buttons, inputs, tabs, menu items | `lg` (`12px`) $- 4\text{px}$ (`--ol-space-1`) or `xl` (`16px`) $- 8\text{px}$ (`--ol-space-2`) |
| `--ol-radius-lg` | `0.75rem` (`12px`) | `--ol-radius-container` — cards, panels, popovers, bento cells | `xl` (`16px`) $- 4\text{px}$ (`--ol-space-1`) or `2xl` (`20px`) $- 8\text{px}$ (`--ol-space-2`) |
| `--ol-radius-xl` | `1rem` (`16px`) | `--ol-radius-overlay` — dialogs, drawers, command palettes | `2xl` (`20px`) $- 4\text{px}$ (`--ol-space-1`) |
| `--ol-radius-2xl` | `1.25rem` (`20px`) | `--ol-radius-frame` — hero stages, bento outer frames, shells | Outer frame (`12px` inset $\to 8\text{px}$ control; `8px` inset $\to 12\text{px}$ card) |
| `--ol-radius-full` | `9999px` | Stadium pills, status dots, circular avatars | Exempt from subtraction (true half-height stadium) |

### 3.4 Concentric Rigid-Body Coupling & Geometric Contour Lock

1. **Strict-CSP Concentric CSS**: Concentric nesting resolves purely via CSS variables (`.ol-concentric-parent`, `.ol-concentric-child`, `.ol-concentric-child-control`) and declarative attributes (`[data-ol-radius="md|lg|xl|2xl"]`, `[data-ol-inset="1|2|3|4|5|6"]`), adapting automatically under `[data-density="compact"|"comfortable"]`:

```css
.ol-concentric-parent {
  --ol-r-outer: var(--ol-radius-frame);
  --ol-r-inset: var(--ol-space-2);
  border-radius: var(--ol-r-outer);
  padding: var(--ol-r-inset);
}

.ol-concentric-child {
  border-radius: max(0px, calc(var(--ol-r-outer) - var(--ol-r-inset)));
}

.ol-concentric-child-control {
  border-radius: max(var(--ol-radius-xs), calc(var(--ol-r-outer) - var(--ol-r-inset)));
}
```

2. **Concentric Rigid-Body Coupling (`O(50, 50)`)**: When floating elements pair orbital reticles, halos, or rings with a central body (as in `LiquidJewelOrb`), the orbital reticle SVG (`viewBox="0 0 100 100"`, `cx="50" cy="50"`) and the crystal sphere MUST reside inside the **same** translating/scaling rigid-body wrapper sharing exact geometric center `O(50, 50)`, while only the floor pedestal caustic stays anchored on the surface below. Decoupled hover transforms cause visible center drift.
3. **Geometric Contour Lock (Banning Mismatched `corner-shape: squircle`)**: The glass host box, its `backdrop-filter` region, its masked `::before` Fresnel border, its `::after` dome sheen, and its active selection/focus halos MUST stay locked to identical `border-radius` geometry. **Never apply `corner-shape: squircle` onto elements with masked `::before` Fresnel borders or un-inherited circular layers**, because un-inherited `corner-shape: squircle` creates geometric mismatch along the corners and leaks dark corner crescents outside the glowing Fresnel rim.

---

## 4. Axiom 3 — Jewel OKLCH Chromatics & Multi-Layer Liquid Crystal Translucency

### 4.1 Substrate Heritage & Dual-Anchor Jewel Architecture

Building atop the **Alpine Porcelain & Cosmic Obsidian** cool optical neutral scale (`#78859c`, `oklch(0.614 0.038 261.9°)`), pairing **Cosmic Obsidian Dark** (`#04060c`) and **Alpine Porcelain Light** (`#f4f6fa`), the system ships **6 flagship optical jewels** with **`cobalt`** as the standalone default.

Crucially, the token system separates **WCAG 2.2 AA Semantic Solid/Text Anchors** from **Luminous Optical Jewel Harmonics**:

- **WCAG 2.2 AA Solid/Text Tokens (`--ol-color-accent-solid`, `--ol-color-accent-on-solid`, `--ol-color-accent-text`)**: Calibrated at Step 9/Step 11 so `#ffffff` text on `--ol-color-accent-solid` and `--ol-color-accent-solid-hover` guarantees **$\ge 4.5:1$** contrast across both Light and Dark modes, while `--ol-color-accent-text` guarantees **$\ge 4.5:1$** across all primary Light surfaces (`>= 4.59:1` on `shell` `#d7e0f0`, `>= 4.95:1` on `bg-subtle` `#e0e8f5`, `>= 5.22:1` on `bg` `#f4f6fa`, `>= 5.45:1` on `accent-bg`, `>= 6.10:1` on `surface` `#ffffff`) and **$\ge 7.18:1$** across all Dark surfaces (`accent-bg` through `bg`).
- **Optical Jewel Harmonic & Aurora Tokens (`--ol-color-accent-bright`, `--ol-color-accent-deep`, `--ol-color-aurora-a/b/c`)**: Saturated perceptual OKLCH harmonics driving Fresnel edge refraction, volumetric aurora fields, caustic pools, particle dust palettes, and luminous glass gradients (where `.ol-btn-luminous` mixes darkened `--ol-color-accent-deep` across the lower stop so `#ffffff` labels maintain legibility).

### 4.2 Complete 6-Jewel OKLCH & Harmonic Specification

| Jewel ID | Name (EN / 中文) | Optical Anchor OKLCH `(L, C, H)` | Optical Jewel Hex (`anchor` / `bright` / `deep`) | Aurora Trio (`--ol-color-aurora-a / b / c`) | Dust Palette RGB (`primary / secondary / glint`) | WCAG AA Step-9 Solid (`--ol-color-accent-solid`, `>= 4.5:1` w/ `#ffffff`) | Solid Contrast (L / D) | Accent Text Contrast (L `bg`/`shell` / D min) | Chart Series (`deltaE` + CVD) |
|---|---|---|---|---|---|---|---|---|---|
| `cobalt` *(default)* | **Cosmic Cobalt** / 深空钴蓝 | `0.58 0.22 259°` | `#1F74FF` / `#68b0ff` / `#0047c7` | `#1a6dff`, `#06b6d4`, `#6366f1` | `[86,166,255]`, `[122,224,255]`, `[226,240,255]` | `#0067e8` (`0.546, 0.211, 259.0°`) | `5.12:1` / `5.12:1` | `5.24:1` (`4.61:1` `shell`) / `7.43:1` | PASS |
| `iris` | **Twilight Iris** / 暮光鸢尾 | `0.56 0.21 274°` | `#5B63F6` / `#9aa0ff` / `#373ec7` | `#585cf5`, `#38bdf8`, `#a855f7` | `[130,140,255]`, `[186,134,255]`, `[236,238,255]` | `#4656de` (`0.525, 0.206, 272.0°`) | `5.76:1` / `5.76:1` | `5.22:1` (`4.59:1` `shell`) / `7.34:1` | PASS |
| `amethyst` | **Prism Amethyst** / 棱镜紫晶 | `0.59 0.22 293°` | `#8B5CF6` / `#c4a5ff` / `#6232d6` | `#8b5cf6`, `#ec4899`, `#3b82f6` | `[176,130,255]`, `[236,148,244]`, `[246,236,255]` | `#7143d4` (`0.520, 0.209, 292.1°`) | `6.08:1` / `6.08:1` | `5.40:1` (`4.75:1` `shell`) / `7.29:1` | PASS |
| `cerulean` | **Glacier Cerulean** / 冰川天青 | `0.60 0.14 214°` | `#0891B2` / `#4fd6f2` / `#046885` | `#06b6d4`, `#2563eb`, `#2dd4bf` | `[56,212,242]`, `[110,240,224]`, `[224,252,255]` | `#007a9f` (`0.541, 0.106, 228.0°`) | `4.90:1` / `4.90:1` | `5.23:1` (`4.60:1` `shell`) / `7.50:1` | PASS |
| `solar` | **Solar Copper** / 曜金赤铜 | `0.61 0.19 42°` | `#E05A14` / `#ff9a52` / `#b03d00` | `#f97316`, `#f59e0b`, `#e11d48` | `[255,162,92]`, `[255,212,132]`, `[255,244,226]` | `#b84400` (`0.540, 0.163, 42.1°`) | `5.43:1` / `5.43:1` | `5.28:1` (`4.64:1` `shell`) / `7.31:1` | PASS |
| `crimson` | **Optical Crimson** / 光学绯红 | `0.56 0.22 3°` | `#E11D64` / `#ff75a4` / `#a80d47` | `#f43f5e`, `#a855f7`, `#fb923c` | `[255,108,162]`, `[255,174,142]`, `[255,236,244]` | `#c31851` (`0.531, 0.201, 9.9°`) | `5.88:1` / `5.88:1` | `5.44:1` (`4.79:1` `shell`) / `7.18:1` | PASS |

- **WCAG 2.2 AA & Machado (2009) CVD Guarantees**: UI borders, subtle icons, focus rings, and all 8 chart series (`--ol-color-series-1..8`) achieve **$\ge 3.0:1$** in both Light and Dark modes; invariant semantic status tones (`success`, `warning`, `danger`, `info`) remain independent of accent switches; adjacent chart series and `series-1..4` preserve OKLab perceptual distance **$\Delta E \ge 15$** (normal vision) and **$\Delta E \ge 8$** under simulated protanopia and deuteranopia (`machado`).

### 4.3 Multi-Layer Liquid Crystal Translucency (`LiquidJewelOrb`)

Flagship optical gems reject flat opaque gradients in favor of a five-layer physical optical stack:

1. **Layer 0 — Anchored Pedestal Caustic Pool**: A soft floor light pool (`h-7 w-20 blur-md` + focused `h-2.5 w-10 blur-[3px]`) anchored beneath the levitating jewel.
2. **Layer 1 — Deep Translucent Optical Cavity**: Radial optical chamber (`circle at 50% 42%`, transitioning from `cavityMid` through `cavityDark` into `#02050f`) simulating volumetric depth inside the crystal.
3. **Layer 2A & 2B — Counter-Rotating Internal Plasma Ribbons**: Dual multi-stop radial-gradient fluid ribbons orbiting in opposite directions (`13s` clockwise `mix-blend-mode: screen` and `17s` counter-clockwise `mix-blend-mode: plus-lighter`, accelerating to `6.5s` / `8.5s` on interaction) engineered with **zero live GPU `filter: blur()`**.
4. **Layer 3 — Subsurface Bottom-Right Caustic Crescent**: Transmitted exit-refraction crescent (`radial-gradient(circle at 66% 80%, ...)`) concentrating light toward the lower-right exit pole.
5. **Layer 4 — Precision SVG Meniscus Arcs, Fresnel Shell & Star Glint**: Crisp SVG specular strokes (`4.2` and `1.4` top-left dome arcs, `2.8` bottom-right transmitted arc, `1.6` 360° Fresnel shell, and `5.5` pinpoint star glint).

---

## 5. Axiom 4 — Optical vs. Geometric Alignment

### 5.1 4px-Baseline-Locked Type Scale & Bilingual `:lang(zh)` Tuning

The 9-step scale spans `11px` to `48px` with every line height locked to the `4px` (`0.25rem`) spatial baseline grid, paired with two shipped tracking tokens (`--ol-tracking-tight: -0.011em` / `tracking-tight` and `--ol-tracking-normal: 0` / `tracking-normal`):

| Step | Font Size (`px` / `rem`) | Line Height (`px` / `rem`) | Ratio | DTCG Preset & Tracking (Latin / `:lang(zh)`) |
|---|---|---|---|---|
| `2xs` | `11px` (`0.6875rem`) | `14px` (`0.875rem`) | `1.273` | Micro labels, badge counters (`--ol-tracking-normal` = `0`) |
| `xs` | `12px` (`0.75rem`) | `16px` (`1.0rem`) | `1.333` | `text.caption` — Captions, table meta, keyboard hints (`--ol-tracking-normal` = `0`) |
| `sm` | `13px` (`0.8125rem`) | `20px` (`1.25rem`) | `1.538` | `text.body-sm`, `text.label` — Dense UI, form labels, compact controls (`--ol-tracking-normal` = `0`) |
| `md` | `14px` (`0.875rem`) | `22px` (`1.375rem`) | `1.571` | `text.body`, `text.heading-sm` — Body text (`0`) & card headings (`--ol-tracking-tight` `-0.011em` / `0em` in `:lang(zh)`) |
| `lg` | `16px` (`1.0rem`) | `24px` (`1.5rem`) | `1.500` | `text.heading-md` — Section headings (`--ol-tracking-tight` `-0.011em` / `0em` in `:lang(zh)`) |
| `xl` | `20px` (`1.25rem`) | `28px` (`1.75rem`) | `1.400` | `text.heading-lg` — Major sections (`--ol-tracking-tight` `-0.011em` / `0em` in `:lang(zh)`) |
| `2xl` | `24px` (`1.5rem`) | `32px` (`2.0rem`) | `1.333` | `text.heading-xl` — Page titles (`--ol-tracking-tight` `-0.011em` / `0em` in `:lang(zh)`) |
| `3xl` | `36px` (`2.25rem`) | `44px` (`2.75rem`) | `1.222` | `text.display` — Display headings (`--ol-tracking-tight` `-0.011em` / `0em` in `:lang(zh)`) |
| `4xl` | `48px` (`3.0rem`) | `56px` (`3.5rem`) | `1.167` | Editorial hero titles (`--ol-tracking-tight` `-0.011em` / `0em` in `:lang(zh)`) |

- **Running Prose & `:lang(zh)`**: Long-form documentation (`.ol-text-prose`) uses `1.75` line height per W3C `clreq` (`1.5–2.0`). `:lang(zh)` switches `--ol-font-family-sans` to `--ol-font-family-sans-zh` (`Geist ZH` + `PingFang SC` / `Noto Sans CJK SC` / `Microsoft YaHei`) and overrides `--ol-tracking-tight` to `0em` so Hanzi glyphs never crowd.

### 5.2 Symmetric Embedded Shadows, Hairline Fresnel Rims & Centroid Offsets

- **Symmetric Embedded Well Shadows**: Tightly fitted recessed pill tracks (`.ol-well-segmented` / `.bm-well-segmented`) use symmetric inset shadows (`inset 0 1px 2.5px rgba(0, 0, 0, 0.28)`) rather than asymmetric top-dark / bottom-white bevels inside narrow tracks, ensuring sliding active pills (`SlidingGlassTabs`) read optically dead-center vertically.
- **Hairline `1px` Fresnel Rims vs. 2010 Plastic Pillow Bevels**: Luminous action controls (`.ol-btn-luminous` / `.bm-btn-luminous`) use crisp hairline specular edges (`inset 0 1px 0 rgba(255, 255, 255, 0.48)`, `inset 0 0 0 0.75px rgba(255, 255, 255, 0.24)`) paired with translucent top glaze—never heavy multi-pixel inner pillow shadows.
- **Contour-Exact Active Halos**: Selected glass states (`.ol-glass-selected` / `.bm-glass-selected`) elevate the Fresnel rim (`--ol-rim-hi/mid/lo`) directly along the rounded contour rather than drawing detached square outline boxes.
- **Asymmetric Control Padding, `-2px` Icon Trim & Centroid Offset**: Controls keep $P_x / P_y \in [1.6, 2.0]$ (`xs` `10px`, `sm` `12px`, `md` `14px`, `lg` `18px`); leading-icon buttons trim leading padding by `2px` (`.ol-optical-icon-lead`); triangular Play icons shift `+1px` / `0.08em` toward their apex (`.ol-optical-play`) so visual centroid matches geometric center; live telemetry uses `font-variant-numeric: tabular-nums`; interactive targets respect `--ol-size-target-min` (`24px`).

---

## 6. Axiom 5 — State Zero-Shift Invariance

Interactive state, mode, or locale switches MUST produce zero layout reflow (`total_cls <= 0.005`):

- **CSS Grid Overlap Width Lock**: Bilingual toggles (`EN` / `中文`) or dual-state labels use `inline-grid place-items-center` with both label variants placed in the **same** `[grid-area:1/1]` cell, toggling `invisible` and `aria-hidden` rather than conditional DOM replacement so button width never shifts by even `1px`.
- **Fixed-Dimension `MicroSwitchChip`**: Toggle chips lock fixed height (`h-10`), `whitespace-nowrap`, non-shifting `18×32px` track (`p-[2px]`), and GPU-translated `14px` thumb (`translateX(14px)`).
- **Zero-Reflow Sliding Indicators & GPU-Translated Capsule Fills**: In `/benchmark`, `SlidingGlassTabs` keeps outer tab strip geometry and `h-8 whitespace-nowrap` tab slots fixed while animating its floating capsule indicator via `left`/`width` transitions and elastic `scaleX(1.07) scaleY(0.94)` stretch without shifting text slots (with strict-CSP `@openlinkos/tact-registry` driving active indicator state via CSS classes without inline `style={{}}`); `KineticSlider` keeps a full-width (`w-full`) fill bar clipped inside `overflow-hidden` and translates it horizontally via `translate3d` rather than animating CSS `width`.

---

## 7. Axiom 6 — Boundary Extremes & Collision-Free Clearance

- **Slider `0%` / `100%` Safe Cap (`minCapPx`)**: In capsule sliders (`KineticSlider` `variant="capsule"`), a leading `32×32px` icon sits inside `h-8`. The fill bar preserves a circular minimum cap `minCapPx = 32` at `0%` (`offsetPx = -(1 - ratio) * (trackW - minCapPx)`), preventing the left rounded edge from crushing or colliding with the leading icon. Simultaneously, the inner thumb grip fades smoothly via:

$$\text{gripOpacity} = \text{clamp}\left(0,\; 0.94,\; \frac{\text{ratio} - 0.16}{0.16}\right)$$

so the grip bar vanishes cleanly before reaching the left icon zone, while `0%` (`<= 0.005`) and `100%` (`>= 0.995`) touchdowns trigger boundary shockwave feedback without edge clipping.
- **In-Place `contain: strict` Telemetry & Tooltips**: Numeric readouts (`KineticSlider`, `OpticalTelemetryCard`) and floating dock tooltips (`MagneticDock`) lock fixed box dimensions (`w-11 h-5`, `w-[64px] h-8`, `h-[26px] w-[82px]`), enforce `tabular-nums` + `contain: strict`, and update text via in-place `firstChild.nodeValue` mutation (`setTextFast()`), isolating numeric churn completely from page layout.
- **Composite Input Focus Delegation**: Bare inner `<input data-ol-focus-delegated>` elements suppress native browser rectangular outlines (`outline: none`) and native search-cancel chrome, delegating a seamless rounded contour focus glow to the outer `.ol-search-well:focus-within` container.

---

## 8. Axiom 7 — Physical Fidelity & 60/120Hz Decoupling

### 8.1 Snell's Law Capsule SDF Displacement Map (`LiquidGlassLens`)

Refractive glass lenses (`192×80`, `2.4:1` aspect ratio) compute a genuine `96×40` RGBA displacement map (`generateCapsuleMeniscusMap`) from the capsule signed distance field $d = R - \sqrt{(x - c_x)^2 + (y - y_c)^2}$ where $c_x = \text{clamp}(x, a_x, b_x)$:

- **Flat Neutral Interior ($d \ge \text{bevelWidth}$)**: Encoded as exact `(R=128, G=128, B=128, A=255)`—producing **`0px` optical seam distortion** across the lens center so magnified text remains razor-sharp.
- **C¹ Smoothstep Meniscus Bevel ($0 \le d < \text{bevelWidth}$, $\text{bevelWidth} = H \cdot \frac{15}{80}$)**: Normalized edge depth $u = 1 - d/\text{bevelWidth}$ drives the C¹ smoothstep curve $\text{meniscus}(u) = u^2(3 - 2u)$ along outward normal $(n_x, n_y)$, encoding displacement $128 + (-n_{x,y} \cdot \text{meniscus}) \cdot 124$ into Red/Green channels consumed by `<feDisplacementMap scale="11" xChannelSelector="R" yChannelSelector="G" />` inside `backdrop-filter: url(#...) blur(0.6px) saturate(195%) brightness(1.06)`.

### 8.2 HarmonyOS Touch-Born Starlight Wake & 60/120Hz Decoupling

- **Pre-Baked Particle & Shockwave Sprites with rAF Hibernation**: `KineticSlider` emits touch-born bursts (`8` radial particles + expanding shockwave ring on press and `0%`/`100%` boundary hits) and velocity-scaled wakes (`1–4` particles, pool cap `48`, fluid drag `Math.exp(-3.6 * dt)`), rendered on Canvas 2D (`globalCompositeOperation = 'lighter'`) from pre-baked `24×24` spark sprites and `64×64` ring sprites. When `particles.length === 0 && ripples.length === 0`, the `requestAnimationFrame` loop hibernates at **0% idle CPU/GPU cost**.
- **60/120Hz Decoupling**: Continuous pointer visuals (`applyVisuals`, `applyGpuOverlay`, `renderDock`) execute synchronously at native 60/120Hz display cadence via direct GPU compositor transforms, decoupled from React state reconciliation (`onScrub` callback during drag vs. React `onChange` commit on `pointerup`).

---

## 9. Axiom 8 — Global Compositor Budget, Local Field Law & Chromium Metal Hazard Rules

### 9.1 Compositor Budget & Local Field Law

- **0-Layout GPU Mutations**: Continuous drag, scrub, wave, and telemetry tracking mutate only GPU-composited `transform: translate3d(...)`, `scale`, and `opacity`—never layout-triggering `width`, `height`, `top`, `left`, or `padding`.
- **Viewport-Scoped `usePointerLightField`**: Uses `IntersectionObserver` (`rootMargin: '120px 0px'`) to track only viewport-visible `[data-ol-glass]` nodes, an Element-only `MutationObserver` (`childList: true, subtree: true`) ignoring character-data text updates, and lazily cached bounding rects refreshed only on scroll/resize.
- **Local `96px` Fresnel Proximity & `1px` Deadband**: Pointer-to-surface updates skip elements farther than `96px` from their bounds and skip sub-`1px` jitter, avoiding whole-page `--px`/`--py` invalidation storms.
- **`content-visibility: auto` Section Culling**: Off-screen showcase sections apply `.ol-section-auto` (`content-visibility: auto; contain-intrinsic-size: auto 560px`) to skip off-screen layout, paint, and `backdrop-filter` texture passes.
- **Localized `1x` Optical Dust Field (`OpticalDustCanvas`)**: Renders `40` motes (`18` distant `depth=0` starlight motes immune to pointer wake, `16` mid + `6` near bokeh) at `1x` soft DPR (`-75%` fill bandwidth) from a pre-baked `3×3` sprite bank (`3 tones × 3 depth tiers`, baked offscreen at `32×32 px` for `depth 0–1` and `48×48 px` for `depth 2`), applying air-wake impulse strictly within a `96px` radius when pointer speed exceeds `26 px/sec`.
- **Pure-GPU `.ol-live-dot`**: Status beacons pulse via `transform` + `opacity` keyframes rather than layout/paint-heavy utility pings.

### 9.2 Five Mandatory Chromium Metal / Blink Hazard Rules

All interactive optical surfaces MUST obey five hardware compositor rules verified on macOS Chromium ANGLE/Metal:

1. **Never animate `3D perspective()` or `scaleX()` on `backdrop-filter` elements**: Changing 3D perspective matrices or non-uniform `scaleX()` on live `backdrop-filter` surfaces forces expensive Metal backdrop texture reallocations. Isolate `.ol-glass-dock` as a static `position: absolute; inset: 0` background layer behind scaled dock icons.
2. **Never animate `::after` `transform + opacity` or blurred `box-shadow` inside `overflow-hidden rounded-full`**: Inside clipped capsule wells (`KineticSlider`), place hairline active borders *outside* `overflow-hidden`, keep `box-shadow: none` on the clipped fill/well, and render specular spots via pure GPU `opacity` / `translate3d` layers.
3. **Never `transition: filter` on hover (and avoid full-screen `filter: blur()`)**: Never animate CSS `filter:` (`brightness()`, `blur()`) on hover; transition only `transform` and `box-shadow` on luminous buttons, and build volumetric aurora orbs from multi-stop radial gradients instead of full-screen `filter: blur()`.
4. **Pre-bake radial/ring sprites instead of `ctx.stroke()`**: Replace runtime `ctx.stroke()` rings and per-frame `createRadialGradient()` calls with offscreen pre-baked sprite bitmaps (`24×24 px` spark, `64×64 px` shockwave ring, and the `3×3` tone×depth dust sprite bank at `32×32 px` / `48×48 px`) to eliminate first-frame Metal shader-compile stalls.
5. **Use CTM-locked HTML GPU overlays over static SVGs (`OpticalTelemetryCard`)**: Keep `<svg>` spline geometry 100% static and move crosshairs, halos, and beacons as HTML `<span>` overlays via `translate3d` driven by a cached `svg.getScreenCTM()` inverse—eliminating Blink `LayoutSVG` recalculations on `pointermove`.

---

## 10. Axiom 9 — Zero-Lag Direct Manipulation Law ("跟手、准确")

Primary manipulated controls MUST track the user's pointer **1:1 synchronously** with zero perceptible trailing lag:

- **Never Lerp Primary Grabbed/Scrubbed Positions Behind Pointer**: `LiquidGlassLens` locks dragged position `1:1` synchronously to `pointermove` coordinates (`<= 1.5px` lag); exponential spring smoothing (`1 - Math.exp(-26 * dt)`) is restricted strictly to keyboard nudges and secondary polish (`scale`, tilt relaxation).
- **Envelope Separation on Wave Controls (`MagneticDock`)**: Decouple the smooth enter/exit `hoverEnvelope` (`0 ↔ 1`, rate `30` enter / `16` exit) from **1:1 synchronous** horizontal $\cos^2\left(\frac{\text{dist}}{\text{reach}} \cdot \frac{\pi}{2}\right)$ wave evaluation (`reach = 138px`, `maxBoost = 0.44`, `maxLift = 14px`, `pushFactor = 26`). Lock the shared floating tooltip directly to the active icon crown (`<= 2.5px` error).
- **Concentric Thumb-Cap 1:1 Mapping (`KineticSlider`)**: Compute normalized ratio directly around the leading circular cap center:

$$\text{raw} = \frac{\text{clientX} - \text{left} - \text{minCapPx}/2}{\text{width} - \text{minCapPx}}$$

locking the leading circular cap `0.00px` (`<= 1.5px` gate) under the pointer, while applying smooth `Math.tanh(overshoot * 2.2)` rubber-band resistance at track boundaries.
- **Cached Inverse Matrices & Binary Spline Inversion (`OpticalTelemetryCard`)**: Cache `svg.getScreenCTM()` (`a, d, e, f`) and container origin (`dirty` invalidated only on scroll/resize) to map `svgX = (clientX - e) / a` in 2 flops, paired with an 18-step binary inversion of monotonic cubic Bezier segments (`<= 0.6px` X/Y error).
- **Zero React `useState` Reconciliation During Scrub/Hover/Drag**: Interaction chrome, telemetry text (`setTextFast`), and GPU transforms run via refs and direct DOM compositor updates during pointer gestures—never triggering React re-renders per frame.
- **32-Gate Automated Verification (`pnpm test:perf`)**: `test/e2e/perf-benchmark.py` enforces 17 GPU-independent gates (`<= 125 KB` gzipped chunk, `<= 25 MB` heap, `CLS <= 0.005`, `0` session long tasks, `0`-layout drag/wave budgets, and `<= 0.6–2.5 px` fast-whip zero-lag gates) plus 15 hardware-GPU gates (`<= 50 ms` Dark/Light & jewel switches, `p95 <= 16.7 ms` and `0` severe frames `> 33 ms` across Idle, Pointer Glide, Slider Light/Blur, Lens Drag, and Dock Wave).

---

## 11. Axiom 10 — Dual-Polarity Optical Asymmetry & Universal Kinetic Indicators

Light Mode is **never** an inverted copy of Dark Mode. Dark UI and Daylight UI obey opposite physical illumination regimes:

| Optical Dimension | Dark Mode — Emissive Optical Glass | Light Mode — Reflective Ceramic & Frosted Crystal |
|---|---|---|
| **L0 Substrate** | Cosmic Obsidian `#04060c` + lush radial aurora | Airy Alpine Porcelain `#f4f6fa` + restrained 4–7% corner light wash |
| **Card Contours & Shadows** | Luminous `::before` Fresnel edge + chromatic jewel bounce | Crisp `rgba(15, 23, 42, 0.10)` outer hairline + pure-white top bevel + tight neutral contact shadow (zero colored glow fog) |
| **Editable Controls (`.ol-control-input`, `.ol-search-well`)** | Recessed dark obsidian glass well | Crisp writable ceramic white (`rgba(255, 255, 255, 0.94)`) + clear `rgba(15, 23, 42, 0.16)` border + clean focus halo |
| **Segmented Controls (`TabsList variant="segmented"`, `SlidingGlassTabs`, `.ol-seg-track`)** | Deep obsidian channel + glowing jewel sliding capsule + white text | Neutral recessed channel (`rgba(15, 23, 42, 0.048)`) + **elevated ceramic-white `#ffffff` sliding thumb** + high-contrast obsidian `#0c1222` ink (`font-weight: 600`), reserving solid jewel accents strictly for Primary CTAs |
| **Code Panels (`.ol-code-panel`)** | Obsidian `#060912` with `#e6ecf7` ink | Frosted porcelain slate `#f1f5fa` with `#0f172a` ink and crisp hairline border |
| **Universal Kinetic Motion** | 120Hz GPU `translate3d` / `width` spring-sliding indicator on every segmented tablist and shell toggle — zero static snap switches; transitions exclude color/background so Light↔Dark flips instantaneously without muddy mid-frame blends | Identical zero-snap GPU sliding kinematics, with automatic `transition: none` under `prefers-reduced-motion` and OS `Highlight` / `HighlightText` under `forced-colors: active` |

---

## 12. Tactile Motion & Accessibility Media Query Matrix

### 12.1 Spring-Grounded Timing & Curves

| Token | Value | Purpose |
|---|---|---|
| `--ol-duration-instant` | `80ms` | Micro-press feedback, focus border snap |
| `--ol-duration-fast` | `120ms` | Hover states, switches, pill/tab transitions |
| `--ol-duration-normal` | `180ms` | Menus, popovers, tooltips |
| `--ol-duration-slow` | `260ms` | Dialogs, drawers, sheet entrances |
| `--ol-duration-slower` | `400ms` | Staggered data/page entrances |
| `--ol-ease-standard` | `cubic-bezier(0.22, 1, 0.36, 1)` | Smooth physical deceleration |
| `--ol-ease-enter` | `cubic-bezier(0.16, 1, 0.3, 1)` | Fast initial pull, magnetic settle |
| `--ol-ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Crisp departure, shorter than enter |
| `--ol-ease-spring` | `cubic-bezier(0.34, 1.45, 0.64, 1)` | Subtle tactile overshoot for switches & micro-controls |

### 12.2 Accessibility Media Query Matrix

All four OS/browser accessibility preferences are enforced purely in CSS with zero runtime style injection, paired with `requestAnimationFrame` hibernation for canvas/physics primitives:

| Media Query | Behavior & Token Overrides |
|---|---|
| `@media (prefers-reduced-transparency: reduce)` | Overrides `--ol-glass-clear-bg`, `--ol-glass-regular-bg`, `--ol-glass-thick-bg`, `--ol-glass-well-bg`, and `--ol-glass-island-bg` to opaque `--ol-color-surface` / `--ol-color-surface-overlay`, removes `backdrop-filter`, resets blur/saturation, and promotes borders to `--ol-color-border-strong`. |
| `@media (prefers-reduced-motion: reduce)` | Collapses `transition-duration` and `animation-duration` to `0.01ms`, disables `scroll-behavior: smooth` (`auto`), suppresses spring overshoot transforms, and **hibernates `requestAnimationFrame` physics/particle loops** (`OpticalDustCanvas`, `KineticSlider` starlight wake, `LiquidGlassLens`, `MagneticDock`, orbital jewel animations). |
| `@media (prefers-contrast: more)` | Increases `--ol-border-width` (`2px`) and strengthens hairline dividers toward `--ol-color-border-input`. |
| `@media (forced-colors: active)` | Strips specular `box-shadow` layers and glass filters, applying crisp `1px solid CanvasText` / `Highlight` outlines on interactive controls and overlays. |
