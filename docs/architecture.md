# Architecture

`@openlinkos/design` v5 is a pnpm monorepo structured around clear package boundaries separating zero-chroma W3C DTCG 2025.10 design token generation (**294 tokens**), strict-CSP React 19 / `@base-ui/react` / Tailwind v4 component distribution (**62 items** including filled hardware `ScrubSlider`, live `SpringCurve`, and 6 monochrome HiDPI Canvas 2D / SVG physics engines), a **47-spec** 4-layer Atomic HIG + `DESIGN.md` contract, a borderless `libraries.dev` × `DialKit` Studio Showcase (with optional Web Audio tactile micro-sound floating dock) + `/benchmark` Gold Reference Slice, compatibility kits, and automated craft, vertical-stability, overlay-containment, E2E, and Chromium Metal performance verification.

---

## 1. Monorepo Package Boundaries

| Workspace Path | Package / Role | Purpose |
|---|---|---|
| `packages/tokens` | `@openlinkos/tact-tokens` (public npm) | **294 W3C DTCG 2025.10 tokens** across 10 JSON sources, 100% zero-chroma Pure-Carbon & Pure-Ceramic neutral ramps (`OKLCH C = 0.000`), 5-layer top-lit hardware bezel shadows, Surgical Cobalt (`#006bfc`) 6-Jewel OKLCH + `--ol-accent-tint-*` & Machado CVD solver, lean concrete Light/Dark CSS/Tailwind v4/JSON/TS build outputs, and self-hosted Geist fonts. |
| `packages/registry` | `@openlinkos/tact-registry` (`private: true`, JSON registry) | Zero-hardcode `openlinkos.css` v5 hardware bezel, spatial-anchoring & stability utility layer plus **62 shadcn-compatible items** (4 core + 3-way tab family with `stabilizeHeight` + 19 classic UI/composites + 18 P0 production primitives + new Strict-CSP SVG **`slider`** (`Slider`/`ScrubSlider`) & **`spring-curve`** (`SpringCurve`) + gridless `OpticalChamber` & **6 monochrome HiDPI Canvas 2D / SVG physics engines** `ThinkingOrb`/`BorderBeam`/`LiquidGooey`/`MetalRing`/`VoiceWave`/`ImageReveal` + 9 strict-CSP 120Hz optical/kinetic primitives) built into `dist/r/*.json`. |
| `apps/showcase` | `@openlinkos/tact-showcase` (`private: true`) | Standalone bilingual (`en` / `zh-CN`) Vite + React **Borderless `libraries.dev` × `DialKit` Studio Showcase** hosting 5 strict-CSP routes (`/`, `/methodology`, `/workbench`, `/patterns`, `/registry`) with transparent borderless `68px` header, optional Web Audio tactile micro-sound floating bottom dock (`.ol-dock-floating`, off by default), interactive 62-item Split Studio Playgrounds & `Copy prompt`, plus the untouched `/benchmark` Gold Reference Slice. |
| `DESIGN.md` & `docs/hig/` | Machine Contract & 4-Layer Atomic HIG | Validated root [`DESIGN.md`](../DESIGN.md) (`npx @google/design.md lint DESIGN.md`) and **47 single-responsibility atomic specs** across `context/` (5), `visual/` (9), `behavior/` (11, including `placement.md` & `stability.md`), `components/` (17, including `slider.md` & `spring-curve.md`), `compositions/` (4), and `README.md`. |
| `docs/` | Published Documentation | Bilingual 10-Axiom optical methodology (`docs/methodology/`), getting-started, architecture, and CSP/accessibility/Metal-compositor guides. |
| `packages/ui` | `@openlinkos/ui` (public npm, compatibility) | Framework-free SSR/static CSS component kit consuming `@openlinkos/tact-tokens` + Lucide SVG sprite rebuilt with v5 Pure-Carbon & Pure-Ceramic borderless hardware surfaces; preserved for server-rendered consumers. |
| `packages/vitepress-theme` | `@openlinkos/vitepress-theme` (public npm, compatibility) | Shared VitePress site theme aligned with v5 Pure-Carbon & Pure-Ceramic hardware tokens and generated brand assets (`brand/out/`). |
| `brand/` & `scripts/generate.ts` | Brand Asset Pipeline | Deterministic 48-unit SVG/PNG/ICO brand mark generator for OpenLinkOS/LinkOS ecosystem marks (`brand/out/`). |
| `playground/` | `@openlinkos/design-playground` (`private: true`) | Reference bilingual VitePress site validating `@openlinkos/vitepress-theme` (`pnpm docs:build`). |
| `test/e2e/` | Opaque-Box E2E & Perf Suite | 4-tier headless Chromium verification harness (`run.mjs`, `csp-server.mjs`, `playwright_driver.py`) plus the 32-gate Chromium Metal 60/120Hz & zero-lag benchmark (`perf-benchmark.py`, `pnpm test:perf`). |

---

## 2. W3C DTCG 2025.10 Token Pipeline (`packages/tokens`)

1. **Authoring Layer (`packages/tokens/tokens/*.tokens.json`)**:
   - **294 resolved tokens across 10 W3C DTCG 2025.10 files** (`color`, `elevation`, `material`, `misc`, `motion`, `palette`, `radius`, `size`, `space`, `typography`), retaining all 203 baseline `--ol-*` aliases alongside v5 semantic hardware surface steps (`--ol-surface-{canvas,stage,card,card-hover,inspector,floating,pill,pill-hover,pill-pressed,well,pill-subtle,pill-subtle-hover,pill-active}`), 5-layer top-lit hardware bezel shadows (`--ol-shadow-{bezel-outer,bezel-inner,pill,pill-active,inspector,floating}`), concentric bezel radii (`--ol-radius-bezel-outer: 1.5rem`, `--ol-radius-bezel-inner: 0.875rem`), 10-step zero-chroma `Gray-Alpha` neutrals (`--ol-color-gray-alpha-1..10`), 6-Jewel OKLCH solid/tint/harmonic sets (`--ol-accent-tint-bg` / `--ol-accent-tint-fg`), Tailwind v4 `@theme inline` mappings, and TypeScript exports (`ACCENT_IDS`, `DEFAULT_ACCENT`, `BRANDS`, `ACCENTS`, `TOKENS`, `resolveColorTokens`).
   - **100% Zero-Chroma Pure-Carbon & Pure-Ceramic Substrates (`OKLCH C = 0.000`)**: Pairs **Pure-Carbon Dark** (`#101010` recessed optical well & input trough, `#121212` L0 canvas, `#171717` L1 borderless stage/code well, `#181818` L2 bezel card / `#1c1c1c` hover, `#1b1b1b` L3 inspector, `#202020` L4 floating, `#2a2a2a` solid pill / `#323232` hover / `#262626` pressed; text `#fefefe` / `#a3a3a3` / `#878787`) and **Pure-Ceramic Light** (`#f6f6f6` L0 canvas, `#efefef` L1 stage, `#f0f0f0` well, `#ffffff` L2 card & L4 floating / `#fafafa` hover, `#f8f8f8` L3 inspector, `#ebebeb` solid pill; text `#141414` / `#5c5c5c` / `#696969`), with **Surgical Cobalt** (`#006bfc`, `ΔE 1.43` from `#0071fc`, `4.66:1` WCAG 2.2 AA white text) as default across 6 perceptual OKLCH jewels (`cobalt`, `iris`, `amethyst`, `cerulean`, `solar`, `crimson`) and invariant status tones (`success`, `warning`, `danger`, `info`).
   - **Chrome-vs-Content Optical Tokens**: Separates opaque content bezel/stage/inspector tokens from floating Chrome/Overlay glass tokens (`--ol-glass-{clear,regular,thick,well,island}-bg`, `--ol-glass-{clear,regular,thick}-blur`, `--ol-rim-{hi,mid,lo,pointer,caustic,dome-sheen}`) while preserving WCAG AA (`>= 4.5:1`) on solid fills, text links, and composited `--ol-accent-tint-bg`/`--ol-accent-tint-fg` pills.
2. **Perceptual Solver (`packages/tokens/src/color.ts` & `src/tokens.ts`)**:
   - Generates 12-step Light and Dark scales mapped into sRGB via CSS Color 4 binary-search gamut clamping (`oklchToHex`).
   - Enforces WCAG 2.2 AA contrast ($\ge 4.5:1$ text / `on-solid` / composited accent-tint pills, $\ge 3:1$ UI/focus/chart series), zero-chroma neutral surface bounds (`OKLCH C <= 0.002`), and Machado (2009) protanopia/deuteranopia $\Delta E$ separation ($\ge 15$ normal, $\ge 8$ CVD) across all 8 chart series slots.
3. **Lean Concrete Mode Cascade (Zero `light-dark()`, Zero `@scope` Matrix Bloat)**:
   - `packages/tokens/scripts/build.ts` emits a compact concrete cascade (`dist/tokens.css` ~`77.8 KiB` / ~`79.7 KB` / ~`1,367 lines`) preserving inspectability via `getComputedStyle` and `color-mix()`:
     - Light mode: `:root, [data-theme="light"], .light`
     - System preference dark fallback: `@media (prefers-color-scheme: dark)` scoped to `:root:not([data-theme="light"]):not(.light)`
     - Explicit Dark mode: `:root[data-theme="dark"], .dark, [data-theme="dark"]`
     - Accents & Brand marks (`modeBlocks()`): concise `[data-accent="<id>"]` and grouped `[data-brand="<id>"]` rules emitting standard mode selectors alongside `:where(.light, [data-theme="light"])` / `:where(.dark, [data-theme="dark"])` descendant-safe cascade blocks and `@media (prefers-color-scheme: dark)` fallbacks
     - Compact `[data-brand="<id>"]` deduplication (`brandsByDeclKey` & `brandsByDefaultAccent`) solely for brand mark / default accent compatibility
     - Density & accessibility: `[data-density="compact|comfortable"]`, `@media (pointer: coarse)`, and `@media (prefers-reduced-transparency: reduce)` opaque fallbacks.
4. **Build Outputs (`packages/tokens/dist/`)**:
   - `tokens.css`, `tailwind.css` (`@theme inline`), `fonts.css` + `fonts/*.woff2`, `tokens.json`, `tokens.light.json`, `tokens.dark.json`, and TypeScript entry `index.js` + `index.d.ts`.

---

## 3. Strict-CSP Component Registry (`packages/registry`)

1. **Why `@openlinkos/tact-registry` is `"private": true` (62 Items)**:
   - Rather than publishing opaque compiled component JS to npm, `@openlinkos/tact-registry` emits shadcn-compatible source manifests (`dist/r/registry.json` and `dist/r/<name>.json` for all **62 items**) with pinned dependency versions (`@openlinkos/tact-tokens`, `@base-ui/react`, `lucide-react`, `clsx`, `tailwind-merge`):
   - **Core & Foundations (4)**: `openlinkos-style`, `utils`, `csp-provider`, `theme-bridge`.
   - **Three-Way Horizontal Tab Family (3)**:
     - `tabs` — underline-only in-page `role="tablist"` + `tabpanel` with full-pill hover cushion, monochrome indicator, `0px` sibling layout shift, scroll-driven fade mask, `renderBeforeHydration={false}`, and `stabilizeHeight` / `TabsPanels` / `TabsStableStack` / `TabsStableItem` CSS Grid `1 / 1` height reservation with `inert` (`|ΔH| === 0px`)
     - `segmented-control` — 2–5 option mutually exclusive `role="radiogroup"` with default `shape="pill"` borderless trough, top-lit neutral GPU-transformed thumb (`#ffffff` light / `rgba(255,255,255,0.12)` dark), concentric corners, and RTL arrow mirroring
     - `nav-tabs` — route-level `<nav><ul><li><a href aria-current="page">` with Priority+ `ResizeObserver` overflow menu, active-item promotion, and zero `role="tab"`/`tablist`.
   - **Classic UI, Hardware Controls & Operational Composites (20)**: `button` (full-pill default `shape="pill|control"`, compact `sm` 32px / `md` 36px, `subtle` & `tinted` variants, `active:scale-[0.98]`), `badge`, `status-pill`, `card` (`variant="bezel|surface|stage|inspector"`, borderless `.ol-bezel-card`), `field` (recessed borderless well + `FormField` `reserveMessageSpace` zero-bounce validation slot), **`slider` (`Slider` / `ScrubSlider` — NEW v5 32px Strict-CSP SVG filled scrub bar + hairline `track` variant, ticks, 2px grab bar, `tabular-nums` readout, pointer capture & WAI-ARIA keyboard nav)**, `dialog` (including destructive `AlertDialog` with cancel-first focus + `confirmText` guardrail and `useConfirm()`), `drawer`, `popover` (`.ol-floating-surface`, smart `align="start"`, `collisionPadding={12}`, `flip`/`shift`, `PopoverArrow`, `PopoverHeader`, `PopoverFooter`, `[data-popup-open]` trigger highlight), `menu`, `select`, `switch`, `tooltip` (`TooltipArrow`, `data-[instant]`, `collisionPadding={12}`), `toast`, `command-palette`, `data-table`, `stat-card`, `heartbeat-bar`, `tree`, `chart-bridge`.
   - **18 P0 Production Primitives**: `checkbox`, `radio-group` (including `RadioCard` choiceboxes), `combobox` (`SimpleCombobox` supporting `multiple` removable `ComboboxChips`, grouped options, clearable & loading states, and `collisionPadding={12}`), `otp-input`, `number-field`, `alert`, `skeleton`, `progress` (with `Spinner`), `empty-state`, `separator`, `kbd`, `avatar`, `code-block` (`.ol-stage-matte`, with `InlineCode`), `description-list`, `breadcrumb`, `pagination`, `accordion`, `app-shell`.
   - **MIT Open-Source AI-Native, Monochrome Physics FX & Motion Studio Suite (8 — Stage + 6 Real Engines + `SpringCurve`)**:
     - `optical-chamber` (`OpticalChamber`) — concentric double-bezel pure-carbon/ceramic frame (`grid={false}`, zero corner watermark, tones `auto|darkroom|well|stage|ceramic|pearl|porcelain`, locked heights `sm|md|lg` → `240px / 340px / 420px`)
     - **`spring-curve` (`SpringCurve` — NEW v5 `DialKit`-inspired Strict-CSP SVG damped harmonic spring trajectory plotter with `physics`/`time` modes, `evaluateSpring`, `springDurationBounceToPhysics`, `springPhysicsToDurationBounce`, interactive peak drag handle, and `tabular-nums` metrics)**
     - `thinking-orb` (`ThinkingOrb`) — HiDPI Canvas 2D 9-state generative particle sphere defaulting to pure monochrome white/silver (dark) & graphite (light) with `cursorGravity`, live `getComputedStyle` token sampling, `aria-live="polite"`, and offscreen hibernation (`tone="accent"` opt-in)
     - `border-beam` (`BorderBeam`) — dual-layer GPU-composited comet-tail border wrapper defaulting to delicate `1px` `pearl` silver-iridescent optics (`family="rotate|pulse"`, `look="glow|dither|mono"`, offscreen pause, reduced-motion static fallback)
     - `liquid-gooey` (`LiquidGooey`, `LiquidGooeyFilter`, `LiquidGooeyCluster`) — Strict-CSP SVG `feGaussianBlur` + `feColorMatrix` metaball engine defaulting to opaque sculptural obsidian-silver metaballs (`orbit | dock | split`, `useId()`-isolated)
     - `metal-ring` (`MetalRing`) — HiDPI Canvas 2D hair-thin (`1.5px–3.25px`) anisotropic brushed titanium/silver specular ring with subtle dark core, warm-white pinpoint glint, and pointer-angle tracking
     - `voice-wave` (`VoiceWave`) — HiDPI Canvas 2D achromatic silver/white oscillating acoustic waveform (`edge`) & radial polar ring (`ring`) with optional live Web Audio `AnalyserNode`
     - `image-reveal` (`ImageReveal`) — HiDPI Canvas 2D monochrome pixel-matrix shimmer resolving into silver-gelatin geometric sculpture (`generating | revealing | revealed`, replay trigger).
   - **9 Strict-CSP 120Hz Optical & Zero-Lag Kinetic Primitives**: `use-pointer-light`, `kinetic-slider`, `sliding-glass-tabs` (adapter delegating to `SegmentedControl`), `micro-switch-chip`, `magnetic-dock`, `liquid-glass-lens`, `liquid-jewel-orb`, `optical-dust-canvas`, `optical-telemetry-card`.
2. **Build-Time Static CSP & Craft Guards (`packages/registry/scripts/build.ts` & `test/registry.test.ts`)**:
   - Fails immediately on:
     - `light-dark(`, `<style` tags, `setAttribute('style', ...)`, `dangerouslySetInnerHTML`, `renderBeforeHydration: true`, JSX inline `style={{...}}`, `CSSStyleSheet` / `insertRule(`
     - Hardcoded raw `#hex`, `rgb()`/`rgba()`, `hsl()`/`hsla()`, or `oklch()` color literals in `openlinkos.css` (**0 allowed**)
     - Layout/filter CSS transitions (`left`, `top`, `right`, `bottom`, `width`, `height`, `margin`, `padding`, `filter`, `all`) in `openlinkos.css` (**0 allowed**)
     - Non-opaque `.ol-surface-card` or `.ol-bezel-card` rules (`backdrop-filter` blur or `::before`/`::after` Fresnel sheen — **0 allowed**)
     - Legacy LinkOS green accent hex constants, monorepo relative `../../packages/` leaks, or missing `@media (prefers-reduced-transparency: reduce)` fallbacks.
3. **Hardware Bezel & Optical CSS Utility Layer (`src/styles/openlinkos.css`)**:
   - Strictly separates opaque borderless content utilities (`.ol-bezel-card`, `.ol-bezel-well`, `.ol-stage-matte`, `.ol-inspector-panel`, `.ol-surface-well`, `.ol-surface-card`, `.ol-surface-elevated`) from floating hardware/glass Chrome (`.ol-floating-surface`, `.ol-dock-floating`, `.ol-glass-clear`, `.ol-glass-regular`, `.ol-glass-thick`, `.ol-glass-well`, `.ol-glass-island`, `.ol-glass-dock`), tactile pills (`.ol-pill-btn`, `.ol-pill-chip`, `.ol-pill-tinted`), hardware controls (`.ol-scrub-slider-*`, `.ol-spring-curve-*`), pure-GPU tab/segmented indicators (`.ol-tab-indicator`, `.ol-segmented-thumb`, `.ol-nav-tabs`), zero-inline-style concentric geometry (`.ol-concentric-parent`/`.ol-concentric-child`), `:lang(zh)` CJK tuning, `[data-theme-switching]`, and all four accessibility media queries.

---

## 4. Showcase Architecture (`apps/showcase`)

`apps/showcase` is a static-deployable **Borderless `libraries.dev` × `DialKit` Studio Showcase** (Vite + React 19) with **6 routes** split cleanly between strict-CSP product routes and the isolated Gold Reference benchmark:

- **Routes**:
  - `/` — Pure-Carbon (`#121212`) & Pure-Ceramic (`#f6f6f6`) editorial gallery Hero (Medium `500` 2-line H1, 1-line subtitle, 2 crisp `32px` pills, 5 pure-object text-free concentric double-bezel specimens) + filterable monochrome live Bento gallery (`STRICT_CSP`)
  - `/methodology` — 4-Layer Single-Responsibility Atomic HIG (`docs/hig/`, **47 specs**), Pure-Carbon bezel craft, Spatial Anchoring Theory (`placement.md`), Vertical Spatial Stability Law (`stability.md`), 5-Axis Derivation Algorithm, `DESIGN.md`, 9px Blur Test protocol, and live interactive labs (`STRICT_CSP`)
  - `/workbench` — High-SNR operational workbench on opaque pure-carbon/ceramic L2 bezel cards & height-stabilized `DataTable` (`STRICT_CSP`)
  - `/patterns` — Pure-carbon Split-Screen Auth (`SegmentedControl` + `TabsStableStack` `0px` vertical jump + `FormField` `reserveMessageSpace` + `OtpInput` + `Alert`), smart `side="top" align="start" showArrow` Popover with compact secondary dismiss, detail drawers (`DescriptionList`), and zero-shift Vault Inspector tabs (`STRICT_CSP`)
  - `/registry` — Borderless **62-item** **`libraries.dev` × `DialKit` Split Studio** (`h-[380px]` borderless `.ol-stage-matte` + `264px` floating `.ol-inspector-panel` with `32px` pill chips, filled hardware `ScrubSlider`s & live `SpringCurve` + seamless borderless `.ol-stage-matte` live JSX code block + locked `h-[580px]` tab stage with `|ΔY| <= 1px`) and soft translucent `Copy prompt` pill (`STRICT_CSP`)
  - `/benchmark` — Preserved **Gold Reference Slice** (`apps/showcase/src/benchmark/*`, 8 files) running under isolated `BENCHMARK_CSP` (`style-src 'self' 'unsafe-inline'` in `apps/showcase/vite.config.ts`) and gated by `perf-benchmark.py`.
- **Borderless Header, Floating Bottom Tactile Dock & Pre-Paint Initialization**:
  - External `'self'` `public/theme-init.js` restores `ol.showcase.{theme,accent,density,lang}` before first paint with zero inline `<script>` tags.
  - Transparent borderless `68px` header pairs `@openlinkos/design` wordmark + 5 pill nav links + `Search ⌘K` + Appearance Popover (`[data-ol-appearance-trigger="true"]`) + translucent cobalt-tinted `.ol-pill-tinted` badge.
  - Floating bottom utility dock (`.ol-dock-floating`, cleared cleanly by generous `<footer>` bottom padding) houses optional Web Audio 12ms damped mechanical micro-sound toggle (`apps/showcase/src/lib/sound.ts`, OFF by default), Dark/Light toggle, EN/中文 toggle, jewel cycler, and `⌘K` search.

---

## 5. Verification & Compatibility Boundaries

- **Unit, Static Craft & Consumer Chromium Verification (`pnpm test`)**:
  - `packages/tokens/test/tokens.test.ts` checks all **294** tokens, zero `light-dark()`, OKLCH `C <= 0.002` zero-chroma neutral bounds, WCAG 2.2 AA contrast (including composited accent-tint pills), and Machado CVD $\Delta E$ across every accent and mode.
  - `packages/registry/test/registry.test.ts` and `consumer.test.ts` validate all **62** registry manifests, enforce static craft invariants (0 raw color literals, 0 layout transitions, strictly opaque `.ol-surface-card` & `.ol-bezel-card`), build a real Vite 8 + Tailwind v4 consumer app from `dist/r/*.json`, and verify `STRICT_CSP` (`style-src 'self'`) and interactive v4/v5 craft invariants (Pure-Carbon/Pure-Ceramic `R=G=B` zero-blue-cast, `Slider`/`ScrubSlider` SVG fill + keyboard/pointer drag, `SpringCurve` SVG `<path>` response across `stiffness`/`damping`/`bounce`/`duration`, `Tabs` `stabilizeHeight` `|ΔH| <= 1px`, `FormField` `reserveMessageSpace` `|ΔY| <= 1px`, smart `Popover` `top`/`start`/arrow/`>= 12px` bounds, `Combobox` multi-select chips + grouped options, and non-zero pixel paint across all 6 Physics FX engines) in headless Chromium.
- **Machine-Readable Contract Validation**:
  - `npx @google/design.md lint DESIGN.md` validates the root `DESIGN.md` schema with 0 errors.
- **Opaque-Box E2E (`pnpm test:e2e`, `test/e2e/run.mjs`)**:
  - Serves built `apps/showcase/dist` behind an explicit CSP server (`csp-server.mjs`) and exercises all routes, locales (`en`, `zh-CN`), modes (`light`, `dark`, `system`), all 6 jewels, 375px and 1440px viewports, `prefers-reduced-motion`, `prefers-reduced-transparency`, Pure-Carbon/Pure-Ceramic canvas verification, floating dock non-overlap, plus **Patterns Popover Placement & Containment** (`T1-F7-07`) and **Showcase Vertical Spatial Stability (`|ΔY| <= 1px`)** (`T1-F7-08`) CI gates.
- **32-Gate Chromium Metal Performance Benchmark (`pnpm test:perf`, `test/e2e/perf-benchmark.py`)**:
  - Verifies 17 GPU-independent gates (`benchmark_js_gzip_kb <= 125 KB`, `js_heap_mb <= 25 MB`, `total_cls <= 0.005`, `zero_session_long_tasks == 0`, 0-layout drag/wave budgets, and `<= 0.6–2.5 px` fast-whip zero-lag direct manipulation gates) and 15 hardware-GPU gates (`theme_toggle <= 50 ms`, `jewel_switch_ms <= 50 ms`, `p95 <= 16.7 ms` frame pacing, and `0` severe frames `> 33 ms` across Scenarios A–E).
- **Compatibility Boundary**:
  - `@openlinkos/ui` and `@openlinkos/vitepress-theme` remain supported consumers of `@openlinkos/tact-tokens` and `brand/out/`. Changes to `@openlinkos/tact-tokens` must keep `pnpm -r build`, `pnpm test`, and `pnpm docs:build` green across those compatibility packages.
