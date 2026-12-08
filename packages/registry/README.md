# `@openlinkos/tact-registry`

shadcn-compatible strict-CSP source registry for React 19, Tailwind CSS v4, and `@base-ui/react` powered by `@openlinkos/tact-tokens` and the OpenLinkOS optical-material stylesheet (`openlinkos.css`).

> **Distribution Model:** `@openlinkos/tact-registry` is marked `"private": true` and is not published as a compiled npm library. Instead, `pnpm --filter @openlinkos/tact-registry build` generates deterministic shadcn-compatible JSON manifests (`dist/r/registry.json` and `dist/r/<name>.json`) served via `https://tact.openlinkos.com/r/` (and mirrored into `apps/showcase/dist/r/`).

---

## Package Exports

| Export | Target | Purpose |
|---|---|---|
| `@openlinkos/tact-registry/r/registry.json` | `./dist/r/registry.json` | Full shadcn-compatible registry index of all 33 items |
| `@openlinkos/tact-registry/r/*` | `./dist/r/*` | Individual `<name>.json` item payloads with pinned dependencies |
| `@openlinkos/tact-registry/styles/openlinkos.css` | `./src/styles/openlinkos.css` | Strict-CSP optical depth, glass, specular rim, and concentric CSS utilities |
| `@openlinkos/tact-registry/src/*` | `./src/*` | Raw source modules for workspace consumers |
| `@openlinkos/tact-registry/package.json` | `./package.json` | Package manifest metadata (`./package.json`) |

---

## Complete 33-Item Registry Catalog

### Core (4 items)

| Item | Type | Target Path | Dependencies | Registry Dependencies |
|---|---|---|---|---|
| `openlinkos-style` | `registry:style` | `src/styles/openlinkos.css` | `@openlinkos/tact-tokens` | — |
| `utils` | `registry:lib` | `src/lib/utils.ts` | `clsx`, `tailwind-merge` | — |
| `csp-provider` | `registry:component` | `src/components/ui/csp-provider.tsx` | `@base-ui/react` | `utils`, `openlinkos-style` |
| `theme-bridge` | `registry:lib` | `src/lib/theme-bridge.ts` | `@openlinkos/tact-tokens` | `openlinkos-style` |

### UI Primitives (14 items)

| Item | Type | Target Path | Dependencies | Registry Dependencies |
|---|---|---|---|---|
| `button` | `registry:ui` | `src/components/ui/button.tsx` | `@base-ui/react` | `utils`, `openlinkos-style` |
| `badge` | `registry:ui` | `src/components/ui/badge.tsx` | — | `utils`, `openlinkos-style` |
| `status-pill` | `registry:ui` | `src/components/ui/status-pill.tsx` | `lucide-react` | `utils`, `openlinkos-style` |
| `card` | `registry:ui` | `src/components/ui/card.tsx` | — | `utils`, `openlinkos-style` |
| `field` | `registry:ui` | `src/components/ui/field.tsx` | `@base-ui/react` | `utils`, `openlinkos-style` |
| `dialog` | `registry:ui` | `src/components/ui/dialog.tsx` | `@base-ui/react`, `lucide-react` | `utils`, `button`, `openlinkos-style` |
| `drawer` | `registry:ui` | `src/components/ui/drawer.tsx` | `@base-ui/react`, `lucide-react` | `utils`, `button`, `openlinkos-style` |
| `popover` | `registry:ui` | `src/components/ui/popover.tsx` | `@base-ui/react` | `utils`, `openlinkos-style` |
| `menu` | `registry:ui` | `src/components/ui/menu.tsx` | `@base-ui/react`, `lucide-react` | `utils`, `openlinkos-style` |
| `select` | `registry:ui` | `src/components/ui/select.tsx` | `@base-ui/react`, `lucide-react` | `utils`, `openlinkos-style` |
| `tabs` | `registry:ui` | `src/components/ui/tabs.tsx` | `@base-ui/react` | `utils`, `openlinkos-style` |
| `switch` | `registry:ui` | `src/components/ui/switch.tsx` | `@base-ui/react` | `utils`, `openlinkos-style` |
| `tooltip` | `registry:ui` | `src/components/ui/tooltip.tsx` | `@base-ui/react` | `utils`, `openlinkos-style` |
| `toast` | `registry:ui` | `src/components/ui/toast.tsx` | `@base-ui/react`, `lucide-react` | `utils`, `button`, `openlinkos-style` |

### Composites (6 items)

| Item | Type | Target Path | Dependencies | Registry Dependencies |
|---|---|---|---|---|
| `command-palette` | `registry:component` | `src/components/ui/command-palette.tsx` | `@base-ui/react`, `lucide-react` | `utils`, `dialog`, `openlinkos-style` |
| `data-table` | `registry:component` | `src/components/ui/data-table.tsx` | `lucide-react` | `utils`, `button`, `openlinkos-style` |
| `stat-card` | `registry:component` | `src/components/ui/stat-card.tsx` | `lucide-react` | `utils`, `openlinkos-style` |
| `heartbeat-bar` | `registry:component` | `src/components/ui/heartbeat-bar.tsx` | — | `utils`, `openlinkos-style` |
| `tree` | `registry:component` | `src/components/ui/tree.tsx` | `lucide-react` | `utils`, `openlinkos-style` |
| `chart-bridge` | `registry:component` | `src/components/ui/chart-bridge.tsx` | `@openlinkos/tact-tokens` | `utils`, `theme-bridge`, `openlinkos-style` |

### Optical & Kinetic Primitives (9 items)

| Item | Type | Target Path | Dependencies | Registry Dependencies |
|---|---|---|---|---|
| `use-pointer-light` | `registry:lib` | `src/lib/use-pointer-light.ts` | — | `openlinkos-style` |
| `kinetic-slider` | `registry:ui` | `src/components/ui/kinetic-slider.tsx` | — | `utils`, `openlinkos-style` |
| `sliding-glass-tabs` | `registry:ui` | `src/components/ui/sliding-glass-tabs.tsx` | — | `utils`, `openlinkos-style` |
| `micro-switch-chip` | `registry:ui` | `src/components/ui/micro-switch-chip.tsx` | — | `utils`, `openlinkos-style` |
| `magnetic-dock` | `registry:component` | `src/components/ui/magnetic-dock.tsx` | `lucide-react` | `utils`, `openlinkos-style` |
| `liquid-glass-lens` | `registry:component` | `src/components/ui/liquid-glass-lens.tsx` | `lucide-react` | `utils`, `openlinkos-style` |
| `liquid-jewel-orb` | `registry:component` | `src/components/ui/liquid-jewel-orb.tsx` | — | `utils`, `openlinkos-style` |
| `optical-dust-canvas` | `registry:component` | `src/components/ui/optical-dust-canvas.tsx` | — | `utils`, `theme-bridge`, `openlinkos-style` |
| `optical-telemetry-card` | `registry:component` | `src/components/ui/optical-telemetry-card.tsx` | — | `utils`, `openlinkos-style` |

---

## `<OpenLinkOSCSPProvider>`

Wrap your application root to isolate Base UI portals and disable runtime `<style>` injection under `style-src 'self'`:

```tsx
import { OpenLinkOSCSPProvider } from '@/components/ui/csp-provider';

export function Root({ children }: { children: React.ReactNode }) {
  return <OpenLinkOSCSPProvider disableStyleElements={true}>{children}</OpenLinkOSCSPProvider>;
}
```

**Props (`OpenLinkOSCSPProviderProps`)**:
- `children: ReactNode` — Application subtree
- `nonce?: string` — Optional CSP nonce forwarded to `@base-ui/react/csp-provider`
- `disableStyleElements?: boolean` — Defaults to `true` (prevents runtime `<style>` injection)
- `className?: string` — Optional class appended alongside `.root` (`isolation: isolate`)
- Also exported as `CSPProvider`.

---

## `theme-bridge.ts` Runtime API

`src/lib/theme-bridge.ts` synchronizes React components with DOM theme attributes (`data-theme`, `.dark`/`.light`, `data-brand`, `data-accent`, `data-density`), OS `prefers-color-scheme`, custom `ol-theme-change` events, and cross-tab `storage` events:

- **`useThemeVersion()`**: `useSyncExternalStore` hook returning a monotonic version number whenever theme, accent, brand, or density state changes.
- **`ThemeMode`**: TypeScript union `'system' | 'light' | 'dark'` exported by `theme-bridge.ts`.
- **`getThemeMode()` / `setThemeMode(mode: ThemeMode)`**: Reads or sets `'system' | 'light' | 'dark'`.
- **`getEffectiveMode()`**: Resolves `'system'` to concrete `'light' | 'dark'` via `matchMedia`.
- **`getAccent()` / `setAccent(accent?)`**: Reads or sets `[data-accent]` (`cobalt`, `iris`, `amethyst`, `cerulean`, `solar`, `crimson`).
- **`getEffectiveAccent()`**: Returns the active `AccentId` from `[data-accent]`, or falls back to `BRANDS[getBrand()].defaultAccent` (`'cobalt'` by default).
- **`getBrand()` / `setBrand(brand)`**: Reads or sets `[data-brand]` for ecosystem brand mark integration.
- **`notifyThemeChange()`**: Dispatches `ol-theme-change` across listeners.
- **`readCssTokens(names, element?)`**: Reads live resolved `--ol-*` values via `getComputedStyle`.
- Re-exports `ACCENT_IDS`, `ACCENTS`, `BRANDS`, `DEFAULT_ACCENT`, `resolveColorTokens`, `AccentId`, `BrandId`, `Mode` from `@openlinkos/tact-tokens`.

---

## 120Hz Optical & Zero-Lag Kinetic Primitives

All 9 optical and kinetic primitives obey strict-CSP (`style-src 'self'` with zero JSX inline style attributes, zero runtime style tags, and zero DOM style-attribute mutations), driving 120Hz transforms and `--px`/`--py` Fresnel rims via CSSOM and `.ol-*` stylesheet classes:

- **`usePointerLightField`** (`src/lib/use-pointer-light.ts`): `IntersectionObserver`-scoped, cached-rect pointer field updating `--px`/`--py` across visible `[data-ol-glass]` surfaces within a 96px local margin.
- **`KineticSlider`** (`src/components/ui/kinetic-slider.tsx`): Zero-layout `translate3d` fill slider with concentric thumb-cap 1:1 tracking, pre-baked starlight particle wake, boundary ripples, and `contain: strict` readout.
- **`SlidingGlassTabs`** (`src/components/ui/sliding-glass-tabs.tsx`): Accessible WAI-ARIA `tablist` with an optically centered luminous sliding capsule and arrow-key navigation.
- **`MicroSwitchChip`** (`src/components/ui/micro-switch-chip.tsx`): Fixed-height pill boolean `switch` chip with zero layout shift and luminous track.
- **`MagneticDock`** (`src/components/ui/magnetic-dock.tsx`): Zero-phase-lag `cos^2` GPU magnification toolbar with envelope separation and crown-locked `contain: strict` glass tooltip.
- **`LiquidGlassLens`** (`src/components/ui/liquid-glass-lens.tsx`): Interactive Snell's Law capsule SDF meniscus refraction loupe with 1:1 pointer lock and arrow-key nudges.
- **`LiquidJewelOrb`** (`src/components/ui/liquid-jewel-orb.tsx`): Multi-layer translucent 6-jewel liquid crystal sphere with counter-rotating spectral cores and concentric `O(50,50)` reticle.
- **`OpticalDustCanvas`** (`src/components/ui/optical-dust-canvas.tsx`): 1x soft-buffer ambient bokeh & starlight canvas with pre-baked 3×3 sprite stamps and 96px velocity-gated air-wake (`theme-bridge` fallback when props are omitted).
- **`OpticalTelemetryCard`** (`src/components/ui/optical-telemetry-card.tsx`): Pointer- and keyboard-scrubbable spline card using cached `getScreenCTM()` inversion, 18-step cubic Bezier solver, and CTM-locked GPU HTML overlays.

---

## `openlinkos.css` Optical & Concentric Classes

- **Depth & Surfaces (L0–L2)**: `.ol-surface-well` (L1 recessed track/well), `.ol-surface-card` (L2 hairline card), `.ol-surface-elevated` (L2 raised panel).
- **Glass Tiers (L3–L4 + `Clear` + `Well` + `Island` + `Dock`)**: `.ol-glass-clear` (utility media overlay), `.ol-glass-regular` (L3 floating chrome), `.ol-glass-thick` (L4 modal/drawer/palette), `.ol-glass-well` (recessed optical well), `.ol-glass-island` (floating island), `.ol-glass-dock` (magnetic dock shell), `.ol-glass-selected` (contour-exact active card).
- **Specular Rims & Controls**: `.ol-rim-specular`, `.ol-rim-control`, `.ol-btn-primary`, `.ol-btn-secondary`, `.ol-btn-danger`, `.ol-btn-luminous`, `.ol-btn-glass`, `.ol-control-input`, `.ol-search-well`, `.ol-well-segmented`, `.ol-tab-active`, `.ol-sliding-tabs-pill`, `.ol-switch-track`, `.ol-micro-switch-chip`, `.ol-live-dot`, `.ol-kbd`, `.ol-pill-*`, `.ol-optical-grid`, `.ol-optical-contain`, `.ol-section-auto`.
- **Concentric Corner Geometry (Zero Inline Styles)**:
  - `.ol-concentric-parent` + `.ol-concentric-child` (`border-radius: max(0px, calc(var(--ol-r-outer) - var(--ol-r-inset)))`).
  - Declarative attributes: `[data-ol-radius="md|lg|xl|2xl"]` and `[data-ol-inset="1|2|3|4|5"]`.
  - Concentric Rigid-Body Lock: outer surface, `backdrop-filter`, `::before` Fresnel rim, `::after` dome sheen, and focus halos share identical inherited `border-radius` geometry.
- **Strict-CSP & Accessibility**: `[data-ol-tree-depth="0..8"]`, `.base-ui-disable-scrollbar`, `:lang(zh)`, `@media (prefers-reduced-transparency: reduce)`, `@media (prefers-reduced-motion: reduce)`, `@media (prefers-contrast: more)`, and `@media (forced-colors: active)`.

---

## Build & Verification

```bash
pnpm --filter @openlinkos/tact-registry build      # generates dist/r/*.json + runs static CSP validator
pnpm --filter @openlinkos/tact-registry typecheck  # tsc -p tsconfig.json --noEmit
pnpm --filter @openlinkos/tact-registry test       # schema, CSP static & Chromium consumer tests
```
