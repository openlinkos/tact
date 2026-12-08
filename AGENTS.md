# AGENTS.md

Instructions for AI coding agents working in this repository. `CLAUDE.md` is a symlink to this file; edit `AGENTS.md` only.

## Project

**Tact (`openlinkos/tact`)** is a standalone 100% MIT open-source dual-polarity **Pure-Carbon Hardware** (`#121212`–`#2a2a2a`) & **Pure-Ceramic** (`#f6f6f6`–`#ffffff`) design system monorepo by OpenLinkOS, cleanly separated from internal brand/site assets in `openlinkos/design`:

- **`DESIGN.md` & `docs/hig/`**: Machine-readable root contract (`npx @google/design.md lint DESIGN.md`) and **4-Layer Single-Responsibility Atomic HIG** (**47 atomic specs**: `README.md`, 5 `context/`, 9 `visual/`, 11 `behavior/` including `placement.md` Spatial Anchoring Theory & `stability.md` Vertical Spatial Stability Law, 17 `components/` including `slider.md` & `spring-curve.md`, 4 `compositions/`).
- **`packages/tokens` (`@openlinkos/tact-tokens`)**: **294 W3C DTCG 2025.10 tokens** across 10 sources (`packages/tokens/tokens/*.tokens.json`), 100% zero-chroma (`OKLCH C = 0.000`) Pure-Carbon Dark + Pure-Ceramic Light substrates, 5-layer top-lit hardware bezel shadow tokens (`--ol-shadow-bezel-outer`, `--ol-shadow-bezel-inner`, `--ol-shadow-pill`, `--ol-shadow-pill-active`, `--ol-shadow-inspector`, `--ol-shadow-floating`), 24px/14px bezel radii, 10-step `Gray-Alpha` neutrals, Surgical Cobalt (`#006bfc`) 6-Jewel OKLCH + `--ol-accent-tint-bg`/`--ol-accent-tint-fg` & Machado CVD solver, lean concrete Light/Dark CSS/Tailwind v4/JSON/TS outputs, and vendored Geist fonts.
- **`packages/registry` (`@openlinkos/tact-registry`, `"private": true`)**: Zero-hardcode Strict-CSP `openlinkos.css` plus **62 shadcn-compatible React 19 + `@base-ui/react` + Tailwind v4 items** built into `dist/r/*.json` and served from `https://tact.openlinkos.com/r/*.json`.
- **`apps/showcase` (`@openlinkos/tact-showcase`, `"private": true`)**: Bilingual (`en` / `zh-CN`) **Borderless `libraries.dev` × `DialKit` Studio Showcase** across 6 routes (`/`, `/methodology`, `/workbench`, `/patterns`, `/registry`, `/benchmark`), deployed as a static Cloudflare Pages site (`tact-site` → `https://tact.openlinkos.com`) with `public/_headers` (Strict CSP + `/r/*` CORS), `public/_redirects` (SPA routing), and `smoke.sh`.
- **`docs/`**: Optical methodology (`docs/methodology/optical-design-methodology.{md,zh-CN.md}`), `getting-started.md`, `architecture.md`, and `csp-and-accessibility.md`.
- **`test/e2e/`**: 4-tier opaque-box Playwright Chromium Strict-CSP E2E suite (with vertical-stability `|ΔY| <= 1px`, Popover containment, and Pure-Carbon canvas CI gates) + 32-gate Metal perf suite (`test/e2e/`).

## Commands

```bash
pnpm install
pnpm dev                                  # run interactive Studio Showcase locally
pnpm -r build                             # build tokens, registry (dist/r/*.json), and showcase (dist/)
pnpm -r --if-present typecheck            # run TypeScript type checks
pnpm test                                 # vitest: tokens (contrast/CVD/achromatic) + registry (schema/craft/CSP/62-item Chromium consumer)
pnpm lint                                 # biome check .
pnpm lint:fix                             # biome check --write .
pnpm test:e2e                             # 4-tier strict-CSP headless Chromium E2E suite against apps/showcase
pnpm test:perf                            # 32-gate Chromium Metal 60/120Hz & zero-lag benchmark against /benchmark
npx @google/design.md lint DESIGN.md      # validate machine-readable root DESIGN.md contract (0 errors)
```

Read [DESIGN.md](DESIGN.md), [docs/hig/README.md](docs/hig/README.md), [docs/methodology/optical-design-methodology.md](docs/methodology/optical-design-methodology.md), [docs/architecture.md](docs/architecture.md), and [docs/csp-and-accessibility.md](docs/csp-and-accessibility.md) before changing tokens, materials, or registry components.

## Rules

- **Tokens live in `packages/tokens/tokens/*.tokens.json`.** Edit DTCG JSON sources and run `pnpm -r build`. Never hardcode raw `#hex`, `rgb()`, `hsl()`, or `oklch()` literals, radii, or shadows in `openlinkos.css` or component CSS (enforced by static craft CI in `packages/registry/test/registry.test.ts`).
- **100% Zero-Chroma Pure-Carbon & Pure-Ceramic with 2% Surgical Accent Restraint.** Dark Mode uses Pure Carbon (`OKLCH C = 0.000`: `#101010`–`#2a2a2a`); Light Mode uses Pure Ceramic (`#f6f6f6`–`#ffffff`). Keep interior Studio playgrounds, `ScrubSlider`, `SpringCurve`, and all 6 Physics FX engines monochrome silver/graphite by default.
- **Borderless 5-Layer Top-Lit Hardware Bezels, Strict Chrome vs. Content Separation & Compositor-Only Transitions.** Content containers (`.ol-surface-card`, `.ol-bezel-card`, `.ol-stage-matte`, `.ol-inspector-panel`, `DataTable`, forms, sidebars) MUST remain strictly opaque (`backdrop-filter: none`, zero `::before`/`::after` Fresnel sheen) and use `border: 0` with `--ol-shadow-bezel-*`. Reserve glass (`.ol-glass-*`, `.ol-dock-floating`) exclusively for floating Chrome and Overlays. Never animate layout properties in CSS `transition` declarations.
- **Strict semantic tab separation & spatial stability.** Obey `docs/hig/behavior/placement.md` and `docs/hig/behavior/stability.md` (`|ΔY| <= 1px`).
- **Strict CSP (`style-src 'self'`, `script-src 'self'`).** Zero `light-dark()`, zero `<style>` tags, zero `setAttribute('style', ...)`, zero `dangerouslySetInnerHTML`, zero JSX `style={{...}}`, and zero inline `<script>` blocks (except isolated `/benchmark`).
- **WCAG 2.2 AA & Machado CVD.** Never weaken contrast or CVD tests; keep `prefers-reduced-transparency`, `prefers-reduced-motion`, `prefers-contrast`, and `forced-colors` fallbacks intact.
- **Bilingual parity.** Use English for code, comments, and commit messages. Keep `README.md` ↔ `README.zh-CN.md`, methodology docs, and `apps/showcase/src/lib/i18n.tsx` in sync.
- **Pinned dependencies.** Ask before adding dependencies and pin every dependency to an exact version.

## Deployment & Releases

- **Showcase & Registry (`https://tact.openlinkos.com`)**: `.github/workflows/site.yml` builds `apps/showcase/dist` (including `dist/r/*.json`, `_headers`, `_redirects`) and deploys to Cloudflare Pages (`tact-site`) on `main` pushes and PR previews, followed by `apps/showcase/smoke.sh`.
- **Tokens npm Release (`@openlinkos/tact-tokens`)**: `.github/workflows/release.yml` publishes `@openlinkos/tact-tokens` via npm trusted publishing (OIDC) on `v*` tags after maintainer approval.

## Git

- Maintainers commit directly to `main`. External contributions come in through pull requests.
- Run `pnpm lint`, `pnpm -r build`, `pnpm test`, and `npx @google/design.md lint DESIGN.md` before committing.
- Use Conventional Commits in English: `<type>(<scope>): <summary>`. Do not add attribution trailers such as `Co-Authored-By`.
