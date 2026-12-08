# Contributing to `@openlinkos/design`

Thank you for contributing to `@openlinkos/design`. This repository maintains strict invariants across perceptual color math, Content Security Policy (`style-src 'self'`), bilingual documentation parity, and reproducible builds.

---

## 1. Prerequisites

- **Node.js**: `>= 22.20`
- **pnpm**: `10.28.1` (`corepack enable`)
- **Python 3 + Playwright Chromium** (required for `packages/registry` consumer CSP tests in `pnpm test` and full `test/e2e` browser suites):

```bash
python3 -m pip install playwright
python3 -m playwright install chromium
```

Set `PYTHON_BIN` if your Playwright Python executable is not the default (`/opt/anaconda3/bin/python3` on local macOS or `python3` in CI):

```bash
export PYTHON_BIN="$(command -v python3)"
```

---

## 2. Workspace Setup & Commands

```bash
pnpm install                       # install workspace dependencies
pnpm -r build                      # build tokens, registry, ui, vitepress-theme, and showcase
pnpm -r --if-present typecheck     # run TypeScript type checks across packages
pnpm lint                          # Biome lint & formatting check
pnpm lint:fix                      # auto-fix Biome issues
pnpm test                          # Vitest unit, WCAG AA/CVD contrast, and registry consumer tests
pnpm docs:build                    # build playground VitePress site + bilingual coverage check
pnpm gen:check                     # verify brand/out/ matches scripts/generate.ts cleanly
node test/e2e/run.mjs --tier all   # run 4-tier Playwright Chromium E2E suite against apps/showcase
```

---

## 3. Non-Negotiable Engineering Invariants

### 3.1 Strict Content Security Policy (`style-src 'self'`, `script-src 'self'`)

Every runtime package (`@openlinkos/tact-registry`, `apps/showcase`) must pass strict CSP without `'unsafe-inline'`:

- Wrap app roots in `<OpenLinkOSCSPProvider disableStyleElements={true}>`.
- Keep `renderBeforeHydration={false}` on `TabsIndicator`.
- Never emit `<style>` elements, `setAttribute('style', ...)`, `dangerouslySetInnerHTML`, or JSX `style={{...}}`.
- Express dynamic sizing, concentric radii, and tree depths via CSS custom properties and `data-*` attributes (`.ol-concentric-parent`/`.ol-concentric-child`, `[data-ol-radius]`, `[data-ol-inset]`, `[data-ol-tree-depth="0..8"]`).
- Never use inline `<script>` blocks (use external `'self'` scripts such as `apps/showcase/public/theme-init.js`).

### 3.2 Zero `light-dark()` & Concrete Mode Selectors

- `light-dark()` is banned in `@openlinkos/tact-tokens`, `@openlinkos/tact-registry`, and `@openlinkos/ui`.
- All light/dark color, glass, specular rim, and elevation variables must emit concrete mode-scoped CSS rules (`:root, [data-theme="light"], .light`, `:root[data-theme="dark"], .dark, [data-theme="dark"]`, and `@media (prefers-color-scheme: dark)`).

### 3.3 WCAG 2.2 AA & Machado CVD Compliance

- Do not weaken contrast or CVD tests in `packages/tokens/test/tokens.test.ts` to make a color pass; adjust the OKLCH token anchor instead.
- All text tokens and `on-solid` pairs must achieve $\ge 4.5:1$ contrast; interactive borders, subtle icons, focus rings, and chart series must achieve $\ge 3.0:1$; chart series must maintain OKLab $\Delta E \ge 15$ (normal) and $\ge 8$ (Machado protan/deutan).
- Keep `ACCENT_IDS` (`cobalt`, `iris`, `amethyst`, `cerulean`, `solar`, `crimson`) on Snowy Slate (`#858b94`); do not reintroduce legacy LinkOS-green primary UI accents.

### 3.4 Accessibility Media Fallbacks

- Preserve complete CSS fallbacks for `@media (prefers-reduced-transparency: reduce)`, `@media (prefers-reduced-motion: reduce)`, `@media (prefers-contrast: more)`, and `@media (forced-colors: active)`.

---

## 4. Code, Dependency & Documentation Rules

- **Source of truth**: Edit design tokens in `packages/tokens/tokens/*.tokens.json` (W3C DTCG 2025.10), never hardcode literals in component CSS.
- **Generated files**: Never hand-edit `brand/out/`, `packages/tokens/dist/`, `packages/registry/dist/`, or `packages/ui/docs/tokens.md`. Run `pnpm gen` / `pnpm -r build` and commit reproducible outputs.
- **Symlinks**: Edit `AGENTS.md` only—never edit `CLAUDE.md` directly (it is a symlink to `AGENTS.md`).
- **Pinned dependencies**: Ask before adding dependencies and pin every dependency to an exact version (no `^` or `~`; `packages/registry/scripts/build.ts` enforces exact versions in manifests).
- **Bilingual parity**: Keep `README.md` ↔ `README.zh-CN.md`, `docs/methodology/optical-design-methodology.md` ↔ `docs/methodology/optical-design-methodology.zh-CN.md`, and `playground/` English/Chinese pages in 1:1 step.
- **Repository boundaries**: Never modify sibling repositories (such as `../beacon`) and never run remote `git push` or `npm publish` manually from a workstation (releases run via `.github/workflows/release.yml` with npm OIDC trusted publishing).

---

## 5. Commit & Pull Request Guidelines

- Use **Conventional Commits** in English: `<type>(<scope>): <summary>` where `<type>` is one of `feat`, `fix`, `docs`, `refactor`, `test`, `perf`, `build`, `ci`, or `chore`.
- Do not add attribution trailers such as `Co-Authored-By`.
- Before opening a PR, verify:

```bash
pnpm lint
pnpm -r build
pnpm -r --if-present typecheck
pnpm test
pnpm docs:build
pnpm gen:check
```

---

## 6. License

By contributing, you agree that your code contributions will be licensed under the [MIT License](LICENSE). OpenLinkOS and LinkOS brand names and marks remain excluded from the MIT License.
