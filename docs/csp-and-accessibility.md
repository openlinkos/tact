# Content Security Policy (CSP), Chromium Metal Safety & Accessibility

Security, hardware compositor stability, and accessibility are architectural invariants in `@openlinkos/design`. All **33 `@openlinkos/tact-registry` items** and all five classic `apps/showcase` routes operate under strict CSP (`STRICT_CSP`: `style-src 'self'`, `script-src 'self'`) while meeting WCAG 2.2 AA, OS-level accessibility preferences, and Chromium Metal GPU safety rules. The preserved `/benchmark` Gold Reference Slice runs under an explicitly isolated `BENCHMARK_CSP` policy.

---

## 1. Content Security Policy Architecture (`STRICT_CSP` vs. `BENCHMARK_CSP`)

| Surface / Route | Policy Header | `style-src` / Inline Rules | How Optics & Kinetics Operate |
|---|---|---|---|
| **All 33 `@openlinkos/tact-registry` items & classic routes** (`/`, `/methodology`, `/workbench`, `/patterns`, `/registry`, external consumers) | `STRICT_CSP` (`apps/showcase/vite.config.ts`) | `style-src 'self'`; `script-src 'self'`. Zero JSX `style={{}}`, zero `<style>`, zero `setAttribute('style')`, zero `CSSStyleSheet` / `insertRule`. | Static CSS classes in `openlinkos.css`, `--ol-*` CSS custom properties in `tokens.css`, bounded `data-*` selectors, SVG static geometry, Canvas 2D, and `<OpenLinkOSCSPProvider disableStyleElements={true}>`. |
| **`/benchmark` Gold Reference Slice** (`apps/showcase/src/benchmark/*`) | `BENCHMARK_CSP` (`apps/showcase/vite.config.ts`, `test/e2e/perf-benchmark.py`) | `style-src 'self' 'unsafe-inline'`; `script-src 'self'`. | Route-isolated benchmark surface demonstrating imperative GPU transforms (`el.style.transform`, dynamic `JEWEL_RECIPES`, capsule displacement lens) under 32 automated performance gates. |

### 1.1 Zero Runtime `<style>` Injection & `<OpenLinkOSCSPProvider>`

- Wrap your application root in `<OpenLinkOSCSPProvider disableStyleElements={true}>` (exported from `@/components/ui/csp-provider`).
- It passes `disableStyleElements={true}` (default) to `@base-ui/react/csp-provider`, ensuring Base UI never creates dynamic `<style>` elements at runtime (optional `nonce` is supported if your app requires it).
- `TabsIndicator` in `components/ui/tabs.tsx` strictly sets `renderBeforeHydration={false}` (and omits the prop from `TabsIndicatorProps`) so no pre-hydration `<style>` element is emitted.

### 1.2 Zero Inline `style={{...}}` & Zero `setAttribute('style', ...)` in `@openlinkos/tact-registry`

All layout, spacing, and optical states across the **33 registry items** (including the 9 exported optical/kinetic primitives) are expressed via static CSS classes, custom properties, bounded `data-*` attributes, and Canvas 2D / SVG static geometry:

- **Concentric corner geometry**: `.ol-concentric-parent`, `.ol-concentric-child`, and `.ol-concentric-child-control` compute `border-radius: max(0px, calc(var(--ol-r-outer) - var(--ol-r-inset)))` purely in CSS driven by `[data-ol-radius="md|lg|xl|2xl"]` and `[data-ol-inset="1|2|3|4|5|6"]`—zero `style={{ borderRadius }}`.
- **Composite input focus delegation**: Bare inner `<input data-ol-focus-delegated>` elements suppress native browser `outline` and search-cancel chrome, delegating the rounded contour focus ring to `.ol-search-well:focus-within`.
- **Hierarchy tree indentation**: `components/ui/tree.tsx` sets `data-ol-tree-depth` (`0..8`) mapped to CSS `padding-inline-start` rules—zero `style={{ paddingLeft }}`.
- **Base UI scrollbars**: `.base-ui-disable-scrollbar` hides scrollbars in CSS without runtime style injection.
- **No `dangerouslySetInnerHTML`**: Forbidden across all registry items and checked at build time.
- **Concrete CSS mode declarations**: Zero `light-dark()` anywhere in generated token CSS or component styles.

### 1.3 External Pre-Paint Init (`script-src 'self'`)

To eliminate Light/Dark flash-of-unstyled-theme without violating `script-src 'self'`, `apps/showcase` loads `public/theme-init.js` via `<script src="/theme-init.js"></script>` rather than an inline `<script>` block.

### 1.4 Static & Headless Browser CSP Enforcement

- **Build-time check**: `validateSourceContent()` in `packages/registry/scripts/build.ts` (and `packages/registry/test/registry.test.ts`) fails on empty content, `<style`, `setAttribute('style'`, `dangerouslySetInnerHTML`, `renderBeforeHydration: true`, JSX `style={{`, `CSSStyleSheet` / `insertRule(`, `light-dark(`, legacy LinkOS green hex constants, `../../packages/` relative leaks, incomplete-task markers, or a missing `@media (prefers-reduced-transparency: reduce)` rule in `openlinkos.css`.
- **Runtime E2E check**: `packages/registry/test/consumer.test.ts` builds a real Vite 8 + Tailwind v4 consumer app from `dist/r/*.json` and serves it behind `STRICT_CSP` (`style-src 'self'`), attaching a `securitypolicyviolation` listener and asserting zero violations, zero `<style>` elements, and zero `[style]` DOM attributes across interactive flows. `test/e2e/run.mjs` verifies classic showcase routes behind `STRICT_CSP_HEADER` while `test/e2e/perf-benchmark.py` verifies `/benchmark` behind `BENCHMARK_CSP`.

---

## 2. WCAG 2.2 AA & Color-Vision-Deficiency (CVD) Optics

Contrast and color separability are mathematically checked by `packages/tokens/test/tokens.test.ts` across Cosmic Obsidian Dark (`#04060c`), Alpine Porcelain Mist Light (`#f4f6fa`), and cool optical neutral (`#78859c`) surfaces for all 6 flagship jewels (`cobalt` default, `iris`, `amethyst`, `cerulean`, `solar`, `crimson`):

- **Text & `on-solid` contrast ($\ge 4.5:1$)**: `--ol-color-fg`, `--ol-color-fg-muted`, `--ol-color-fg-subtle`, `--ol-color-accent-text`, and `--ol-color-accent-on-solid` (`#ffffff`) against Step-9 `--ol-color-accent-solid` (`#0067e8`, `#4656de`, `#7143d4`, `#007a9f`, `#b84400`, `#c31851`) and `-solid-hover` all exceed `4.5:1`—strictly separated from saturated optical harmonic tokens (`--ol-color-accent-bright`, `--ol-color-accent-deep`, `--ol-color-aurora-a/b/c`) used for refractive rims and aurora fields.
- **UI components, focus rings & chart strokes ($\ge 3.0:1$)**: `--ol-color-border-input`, `--ol-color-icon-subtle`, `--ol-color-focus-ring`, and all 8 chart series (`--ol-color-series-1..8`) exceed `3.0:1` against every surface.
- **Machado (2009) CVD $\Delta E$ verification**: Adjacent chart series and the first four slots (`series-1..4`) preserve OKLab perceptual separation $\Delta E \ge 15$ under normal trichromacy and $\Delta E \ge 8$ under protanopia and deuteranopia simulation.
- **Semantic redundancy**: `StatusPill` and `Toast` pair invariant semantic tones with distinct Lucide icons and explicit text labels so status is never communicated by color alone.

---

## 3. Target Size & Pointer Density (WCAG 2.5.8)

- **24px Minimum Target Floor**: `--ol-size-target-min` is fixed at `1.5rem` (`24px`), matching `--ol-size-control-xs` so interactive controls never fall below WCAG 2.5.8 Target Size (Minimum).
- **Density Switching & Coarse Pointers**: Compact density uses `32px` (`md`) and `40px` (`lg`) controls; `[data-density="comfortable"]` and `@media (pointer: coarse)` automatically expand standard controls to `36px` (`md`) and `44px` (`lg`) for touch ergonomics.
- **Focus Visible & Contour Halos**: Keyboard focus indicators render a crisp `2px` (`--ol-focus-width`) outline offset by `2px` (`--ol-focus-offset`) in `--ol-color-focus-ring` (`>= 3:1` contrast), while composite search wells and selected glass cards render contour-matched focus/selection halos.

---

## 4. Coordinated Accessibility Media Queries & rAF Hibernation

Every accessibility media preference is handled in CSS (`tokens.css` and `openlinkos.css`) across Light, Dark, and System modes, paired with `requestAnimationFrame` hibernation in interactive kinetic/canvas primitives:

| Media Query | Applied Rules & Runtime Behavior |
|---|---|
| `@media (prefers-reduced-transparency: reduce)` | Replaces `--ol-glass-clear-bg`, `--ol-glass-regular-bg`, `--ol-glass-thick-bg`, `--ol-glass-well-bg`, and `--ol-glass-island-bg` with opaque `--ol-color-surface` / `--ol-color-surface-overlay`, sets `backdrop-filter: none`, resets blur/saturation, and strengthens borders to `--ol-color-border-strong` so dark and light glass panels never lose contrast. |
| `@media (prefers-reduced-motion: reduce)` | Collapses transition and animation durations to `0.01ms` (`scroll-behavior: auto`), removes spring overshoot, and **hibernates `requestAnimationFrame` physics/particle loops** (`OpticalDustCanvas`, `KineticSlider` touch starlight wake, `LiquidGlassLens`, `MagneticDock`, orbital jewel animations). |
| `@media (prefers-contrast: more)` | Increases `--ol-border-width` (`2px`) and raises hairline borders toward `--ol-color-border-input`. |
| `@media (forced-colors: active)` | Strips specular `box-shadow` highlights and glass filters, applying explicit `1px solid CanvasText` / `Highlight` outlines on buttons, inputs, dialogs, and menus. |

---

## 5. Bilingual CJK Typography (`clreq`)

- `:lang(zh)` switches `--ol-font-family-sans` to `--ol-font-family-sans-zh` (`Geist ZH` for Latin glyphs with curly quotes, middle dot, em dash, and ellipsis delegated to `PingFang SC`, `Noto Sans CJK SC`, and `Microsoft YaHei` for full-width Chinese punctuation).
- `:lang(zh)` resets negative Latin tracking (`--ol-tracking-tight`) to `0em` so Hanzi characters maintain comfortable breathing room.
- Prose containers (`.ol-text-prose`) apply `1.75` line height per W3C `clreq` (`1.5–2.0`) recommendations.

---

## 6. Chromium Metal & Blink Compositor Safety (Axiom 8)

To guarantee `p95 <= 16.7 ms` frame pacing and zero severe jank on macOS Chromium ANGLE/Metal (`pnpm test:perf`), all optical and kinetic primitives enforce five compositor rules:

1. **Never animate `3D perspective()` or `scaleX()` on `backdrop-filter` elements** (keep dock/glass backdrops static `inset: 0` layers behind scaled foregrounds).
2. **Never animate `::after` `transform + opacity` or blurred `box-shadow` inside `overflow-hidden rounded-full`** (keep clipped capsule fills shadow-free; place hairline rings outside `overflow-hidden`).
3. **Never transition `filter:` on hover** (and replace full-screen `filter: blur()` orbs with multi-stop radial gradients).
4. **Pre-bake radial/ring sprites instead of `ctx.stroke()`** (`24×24 px` spark, `64×64 px` shockwave ring, and a `3×3` tone×depth dust sprite bank baked offscreen at `32×32 px` for `depth 0–1` and `48×48 px` for `depth 2`) to avoid first-frame Metal shader-compile stalls.
5. **Use CTM-locked HTML GPU overlays over static SVGs** (`svg.getScreenCTM()` inverse + `translate3d` HTML spans in `OpticalTelemetryCard`) to eliminate Blink `LayoutSVG` recalculations on `pointermove`.
