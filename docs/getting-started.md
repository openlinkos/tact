# Getting Started with `@openlinkos/design`

This guide walks through integrating `@openlinkos/tact-tokens` (**294 W3C DTCG 2025.10 tokens**) and the `@openlinkos/tact-registry` **62-item** React 19 + `@base-ui/react` + Tailwind CSS v4 component library into a strict-CSP web application.

---

## 1. Prerequisites

- **Node.js**: `>= 22.20`
- **Package manager**: `pnpm >= 10` (recommended)
- **UI stack**: React `^19.0.0`, Tailwind CSS v4 (`@tailwindcss/vite`), `@base-ui/react`, `lucide-react`, `clsx`, `tailwind-merge`
- **Path alias**: Configure `@/*` in your `tsconfig.json` and bundler (e.g., Vite) pointing to your `src/` directory so shadcn-compatible registry files resolve `@/lib/utils`, `@/styles/openlinkos.css`, and `@/components/ui/*`.

---

## 2. Install `@openlinkos/tact-tokens`

```bash
pnpm add @openlinkos/tact-tokens
```

If you are working inside this monorepo, `@openlinkos/tact-tokens` is already linked via `workspace:*`.

---

## 3. Wire CSS Tokens, Fonts, and Tailwind v4 Theme

Import the Tailwind v4 CSS engine, self-hosted Geist fonts, concrete v5 tokens, Tailwind `@theme inline` bridge, and the zero-hardcode registry stylesheet (`openlinkos.css`) in your application entry CSS (for example, `src/index.css`):

```css
@import "tailwindcss";
@import "@openlinkos/tact-tokens/fonts.css";
@import "@openlinkos/tact-tokens/tokens.css";
@import "@openlinkos/tact-tokens/tailwind.css";
@import "@/styles/openlinkos.css";
```

When using `@openlinkos/tact-registry` directly as a workspace dependency, you can also import `@openlinkos/tact-registry/styles/openlinkos.css` before copying registry files into your own `src/`.

What each stylesheet provides:
- `@openlinkos/tact-tokens/fonts.css`: Self-hosted `Geist` (`100–900`), `Geist ZH` (Latin range excluding CJK punctuation so `PingFang SC` / `Noto Sans CJK SC` supply full-width punctuation), and `Geist Mono`.
- `@openlinkos/tact-tokens/tokens.css`: Lean `~77.8 KiB` (`~79.7 KB` / `~1,367 lines`) concrete mode cascade (**294 resolved tokens**, retaining all 203 baseline `--ol-*` aliases) with **100% zero-chroma Pure-Carbon Dark** (`#101010` well / `#121212` canvas / `#171717` stage / `#181818` card / `#1b1b1b` inspector / `#202020` floating / `#2a2a2a` solid pill) and **Pure-Ceramic Light** (`#f6f6f6` canvas / `#efefef` stage / `#f0f0f0` well / `#ffffff` card & floating / `#f8f8f8` inspector / `#ebebeb` solid pill) substrates, 5-layer top-lit hardware bezel shadows (`--ol-shadow-bezel-outer`, `--ol-shadow-bezel-inner`, `--ol-shadow-pill`, `--ol-shadow-pill-active`, `--ol-shadow-inspector`, `--ol-shadow-floating`), 10-step zero-chroma `Gray-Alpha` tokens, 6 flagship OKLCH jewels anchored by **Surgical Cobalt** (`#006bfc`) + `--ol-accent-tint-bg`/`--ol-accent-tint-fg`, concentric `24px / 14px` bezel radii, and motion curves—with **zero `light-dark()`**.
- `@openlinkos/tact-tokens/tailwind.css`: `@custom-variant dark` and Tailwind v4 `@theme inline` utility mappings (`bg-bg`, `bg-surface`, `text-fg`, `rounded-container`, `rounded-frame`, `shadow-glass`, `ease-enter`, etc.).
- `@openlinkos/tact-registry/styles/openlinkos.css`: Zero-hardcode CSS utility layer enforcing strict Chrome-vs-Content separation (opaque borderless `.ol-bezel-card`, `.ol-bezel-well`, `.ol-stage-matte`, `.ol-inspector-panel`, `.ol-surface-card` vs. floating `.ol-floating-surface`, `.ol-dock-floating`, `.ol-glass-*`), tactile pills (`.ol-pill-btn`, `.ol-pill-chip`, `.ol-pill-tinted`), filled hardware `ScrubSlider` & `SpringCurve` SVG styling (`.ol-scrub-slider-*`, `.ol-spring-curve-*`), spatial-anchoring directional arrows (`.ol-popover-arrow`, `.ol-tooltip-arrow`, `.ol-overlay-trigger`), CSS Grid `1 / 1` height stabilization (`.ol-tabs-stable-grid`, `.ol-tabs-stable-panel`), locked-height double-bezel `.ol-chamber` / `.ol-chamber-well`, compositor-only tab/segmented indicators, 6 monochrome Physics FX engines, concentric geometry, `:lang(zh)` CJK tuning, `[data-theme-switching]`, and all four accessibility media fallbacks.

---

## 4. Install Registry Components (62 Items)

`@openlinkos/tact-registry` ships **62 shadcn-compatible items** at `/r/registry.json` and `/r/<name>.json`—covering foundations, the 3-way horizontal tab family (`Tabs` with `stabilizeHeight`, full-pill `SegmentedControl`, `NavTabs`), hardware filled **`Slider` / `ScrubSlider`** and **`SpringCurve`**, spatial-anchoring overlays (`Popover` with `PopoverArrow` & `PopoverFooter`, `Menu`, `Tooltip`, `Select`), `FormField` (`reserveMessageSpace`), 18 P0 production primitives (including multi-select grouped `Combobox`), gridless `OpticalChamber` + **6 pure monochrome HiDPI Canvas 2D / SVG physics engines** (`ThinkingOrb`, `BorderBeam`, `LiquidGooey`, `MetalRing`, `VoiceWave`, `ImageReveal`), and 9 strict-CSP 120Hz optical/kinetic primitives.

```bash
# Core style, utilities, CSP provider & theme bridge
pnpm dlx shadcn@latest add https://tact.openlinkos.com/r/openlinkos-style.json
pnpm dlx shadcn@latest add https://tact.openlinkos.com/r/utils.json
pnpm dlx shadcn@latest add https://tact.openlinkos.com/r/csp-provider.json
pnpm dlx shadcn@latest add https://tact.openlinkos.com/r/theme-bridge.json

# Three-way horizontal tab family (strictly separated semantics + stabilizeHeight)
pnpm dlx shadcn@latest add https://tact.openlinkos.com/r/tabs.json https://tact.openlinkos.com/r/segmented-control.json https://tact.openlinkos.com/r/nav-tabs.json

# Hardware ScrubSlider, SpringCurve, P0 production primitives & spatial overlays
pnpm dlx shadcn@latest add https://tact.openlinkos.com/r/slider.json https://tact.openlinkos.com/r/spring-curve.json https://tact.openlinkos.com/r/button.json https://tact.openlinkos.com/r/card.json https://tact.openlinkos.com/r/field.json https://tact.openlinkos.com/r/popover.json https://tact.openlinkos.com/r/dialog.json https://tact.openlinkos.com/r/combobox.json

# MIT open-source Monochrome Canvas 2D / SVG Physics FX (zero paywall, strict CSP)
pnpm dlx shadcn@latest add https://tact.openlinkos.com/r/optical-chamber.json https://tact.openlinkos.com/r/thinking-orb.json https://tact.openlinkos.com/r/border-beam.json https://tact.openlinkos.com/r/liquid-gooey.json https://tact.openlinkos.com/r/metal-ring.json https://tact.openlinkos.com/r/voice-wave.json https://tact.openlinkos.com/r/image-reveal.json
```

Dependencies declared in each item manifest (such as `@base-ui/react`, `lucide-react`, `clsx`, `tailwind-merge`, `@openlinkos/tact-tokens`) are pinned to exact tested versions. Browse interactive Split Studio Playgrounds, inspect live JSX, and use **`Copy prompt`** for all 62 items on the Showcase `/registry` route or see [Registry README](../packages/registry/README.md).

---

## 5. Wrap Your Root with `<OpenLinkOSCSPProvider>`

Wrap your root tree in `<OpenLinkOSCSPProvider disableStyleElements={true}>` (plus `<TooltipProvider>` and `<Toaster>` if you use tooltips or toast notifications):

```tsx
import { OpenLinkOSCSPProvider } from '@/components/ui/csp-provider';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/toast';

export function AppRoot({ children }: { children: React.ReactNode }) {
  return (
    <OpenLinkOSCSPProvider disableStyleElements={true}>
      <TooltipProvider>
        {children}
        <Toaster />
      </TooltipProvider>
    </OpenLinkOSCSPProvider>
  );
}
```

Setting `disableStyleElements={true}` (the default) prevents Base UI from injecting runtime `<style>` tags so strict `style-src 'self'` Content Security Policies pass without `unsafe-inline` or nonces.

---

## 6. Configure Mode, Optical Jewel Accent, and Density

Control theme mode, optical jewel accent, and density declaratively on `<html>` (`document.documentElement`) using HTML attributes—or dynamically through `theme-bridge`:

```html
<html lang="en" data-theme="dark" data-accent="cobalt" data-density="compact">
```

- **Theme mode**: Omit `data-theme` to follow `@media (prefers-color-scheme: dark)` automatically, or set `data-theme="dark"` (`.dark`, Pure-Carbon `#121212`) / `data-theme="light"` (`.light`, Pure-Ceramic `#f6f6f6`).
- **Optical jewel accent**: Set `data-accent` to `cobalt` *(default, `#006bfc`)*, `iris`, `amethyst`, `cerulean`, `solar`, or `crimson`.
- **Density**: Set `data-density="compact"` (default, `32px` compact controls) or `data-density="comfortable"` (`36px` controls; automatically enabled for `@media (pointer: coarse)`).

Programmatic runtime switching via `@/lib/theme-bridge` (using borderless pure-carbon bezel cards, `ScrubSlider`, `SpringCurve`, and monochrome `ThinkingOrb`):

```tsx
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { OpticalChamber } from '@/components/ui/optical-chamber';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { ScrubSlider } from '@/components/ui/slider';
import { SpringCurve } from '@/components/ui/spring-curve';
import { ThinkingOrb } from '@/components/ui/thinking-orb';
import { getEffectiveMode, setAccent, setThemeMode, useThemeVersion } from '@/lib/theme-bridge';

export function WorkspacePanel() {
  useThemeVersion(); // Re-renders cleanly when data-theme / data-accent / data-density change
  const mode = getEffectiveMode();
  const [stiffness, setStiffness] = useState(320);

  return (
    <Card variant="bezel">
      <CardHeader>
        <CardTitle>OpenLinkOS v5 Pure-Carbon Surface ({mode})</CardTitle>
        <CardDescription>
          Borderless 5-layer top-lit hardware bezels with Strict-CSP SVG controls and monochrome optics.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <SegmentedControl
          ariaLabel="Theme Mode"
          value={mode}
          onValueChange={(next) => setThemeMode(next)}
          options={[
            { value: 'dark', label: 'Carbon' },
            { value: 'light', label: 'Ceramic' },
          ]}
        />
        <OpticalChamber tone="auto" height="sm">
          <ThinkingOrb state="thinking" size="lg" cursorGravity />
        </OpticalChamber>
        <ScrubSlider
          label="Stiffness"
          value={stiffness}
          min={120}
          max={640}
          step={20}
          onValueChange={setStiffness}
        />
        <SpringCurve stiffness={stiffness} damping={24} showMetrics />
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="sm" onClick={() => setAccent('cobalt')}>
            Surgical Cobalt
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setAccent('amethyst')}>
            Prism Amethyst
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
```

For pre-paint initialization under `script-src 'self'`, place a small external script in `public/theme-init.js` (loaded via `<script src="/theme-init.js"></script>` in `index.html`) to apply saved `data-theme`, `data-accent`, `data-density`, and `lang` attributes before first paint without any inline `<script>`.

---

## Next Steps

- Read [`DESIGN.md`](../DESIGN.md) for the machine-readable v5 contract and [`docs/hig/README.md`](hig/README.md) for the **4-Layer Single-Responsibility Atomic HIG** (**47 specs** + 5-Axis Derivation Algorithm, including [`placement.md`](hig/behavior/placement.md), [`stability.md`](hig/behavior/stability.md), [`slider.md`](hig/components/slider.md), and [`spring-curve.md`](hig/components/spring-curve.md)).
- Read the [Optical, Kinetic & Dual-Polarity Design Methodology](methodology/optical-design-methodology.md) for the mathematical derivations behind all **10 Axioms**.
- Explore the `/registry` Borderless `libraries.dev` × `DialKit` Studio (62 items) & `/benchmark` Gold Reference Slice in `apps/showcase`, and run `pnpm test:e2e` (4-tier strict-CSP + placement & vertical-stability gates) and `pnpm test:perf` (`test/e2e/perf-benchmark.py`) to inspect the 32 automated Chromium Metal performance & zero-lag gates.
- Review [Architecture](architecture.md) for monorepo boundaries, the 294-token pipeline, and the 62-item registry craft CI gates.
- Review [CSP & Accessibility](csp-and-accessibility.md) for strict-CSP vs. `BENCHMARK_CSP` isolation, Metal/Blink safety, and WCAG 2.2 AA verification rules.
