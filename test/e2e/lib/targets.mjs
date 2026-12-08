import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { startCspServer } from '../csp-server.mjs';
import {
  DEFAULT_ACCENT,
  FORBIDDEN_LEGACY_GREEN_RE,
  OPTICAL_ACCENTS,
  OPTICAL_REGISTRY_ITEMS,
} from './constants.mjs';
import {
  createScratchDir,
  execCmd,
  hasLightDark,
  REPO_ROOT,
  removeScratchDir,
  runPlaywright,
} from './report.mjs';

const PINNED_DEP_RE =
  /^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+@\d+\.\d+\.\d+(?:-[0-9a-z.-]+)?(?:\+[0-9a-z.-]+)?$/i;

const FORBIDDEN_RANGE_RE = /(\^|~|>=|<=|>|<|\|\||\*|\.x\b|workspace:|file:|link:)/i;

export function isPinnedRegistryDependency(dep) {
  if (typeof dep !== 'string' || !dep.trim()) return false;
  if (dep === 'shadcn' || dep.startsWith('shadcn@')) return false;
  if (FORBIDDEN_RANGE_RE.test(dep)) return false;
  return PINNED_DEP_RE.test(dep);
}

export function buildTokensBrowserFixture(dir) {
  const distDir = path.join(REPO_ROOT, 'packages/tokens/dist');
  fs.cpSync(path.join(distDir, 'tokens.css'), path.join(dir, 'tokens.css'));
  fs.cpSync(path.join(distDir, 'fonts.css'), path.join(dir, 'fonts.css'));
  fs.cpSync(path.join(distDir, 'fonts'), path.join(dir, 'fonts'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'fixture.css'),
    [
      'body { margin: 0; padding: 16px; background: var(--ol-color-bg); color: var(--ol-color-fg);',
      '  font-family: var(--ol-font-family-sans); font-size: 14px; }',
      '#zh-probe, #zh-punct { font-family: var(--ol-font-family-sans-zh); }',
      '#mono-probe { font-family: var(--ol-font-family-mono); }',
      '#optical-probe {',
      '  background: var(--ol-glass-regular-bg);',
      '  backdrop-filter: blur(var(--ol-glass-regular-blur)) saturate(var(--ol-glass-saturate));',
      '  border: 1px solid var(--ol-glass-border-regular);',
      '  box-shadow: var(--ol-rim-specular), var(--ol-shadow-glass);',
      '  border-radius: var(--ol-radius-frame);',
      '  transition: transform var(--ol-duration-normal) var(--ol-ease-spring);',
      '  padding: 12px 16px;',
      '}',
      '@media (prefers-reduced-transparency: reduce) {',
      '  #optical-probe {',
      '    backdrop-filter: none;',
      '    background: var(--ol-color-surface);',
      '  }',
      '}',
      '@media (prefers-reduced-motion: reduce) {',
      '  #optical-probe {',
      '    transition-duration: 0.001ms;',
      '  }',
      '}',
      '',
    ].join('\n'),
  );
  fs.writeFileSync(
    path.join(dir, 'index.html'),
    [
      '<!doctype html>',
      `<html lang="en" data-theme="light" data-accent="${DEFAULT_ACCENT}">`,
      '<head>',
      '  <meta charset="utf-8">',
      '  <meta name="viewport" content="width=device-width, initial-scale=1">',
      '  <title>Tokens E2E Fixture</title>',
      '  <link rel="stylesheet" href="/tokens.css">',
      '  <link rel="stylesheet" href="/fonts.css">',
      '  <link rel="stylesheet" href="/fixture.css">',
      '</head>',
      '<body>',
      '  <h1>OpenLinkOS Tokens Fixture</h1>',
      '  <p id="zh-probe">OpenLinkOS 简体中文排版测试 12345</p>',
      '  <p id="zh-punct">“测试中文标点——边界与省略号……·间隔号”</p>',
      '  <code id="mono-probe">pnpm --filter @openlinkos/tact-tokens build</code>',
      '  <div id="optical-probe">Optical Material Probe</div>',
      '  <div id="lvl1" data-theme="dark">',
      '    <section id="lvl2" class="light">',
      '      <div id="lvl3" data-theme="dark">',
      '        <span id="lvl4" class="light">4-level cascade</span>',
      '      </div>',
      '    </section>',
      '  </div>',
      '  <div id="sys-light-child" class="light">System dark overridden</div>',
      '  <div class="dark">',
      '    <div id="dark-nested-light" data-theme="light">Dark nested light</div>',
      '  </div>',
      '  <div id="invalid-theme-el" data-theme="sepia">Invalid theme fallback</div>',
      '  <div id="invalid-accent-el" data-accent="linkos">Invalid legacy accent fallback</div>',
      '  <div id="acc-outer" data-accent="iris">',
      '    <div id="acc-mid" data-accent="solar">',
      '      <div id="acc-inner" data-accent="crimson">Nested optical accents</div>',
      '    </div>',
      '  </div>',
      '</body>',
      '</html>',
      '',
    ].join('\n'),
  );
}

export function detectWorkspaceTargets({ targetUrl = null, distDir = null } = {}) {
  const uiPkgPath = path.join(REPO_ROOT, 'packages/ui/package.json');
  const vpPkgPath = path.join(REPO_ROOT, 'packages/vitepress-theme/package.json');
  const regPkgPath = path.join(REPO_ROOT, 'packages/registry/package.json');
  const regJsonPath = path.join(REPO_ROOT, 'packages/registry/dist/r/registry.json');
  const showcaseDistDir = distDir
    ? path.resolve(REPO_ROOT, distDir)
    : path.join(REPO_ROOT, 'apps/showcase/dist');
  const showcaseIndex = path.join(showcaseDistDir, 'index.html');

  const uiPkg = fs.existsSync(uiPkgPath) ? JSON.parse(fs.readFileSync(uiPkgPath, 'utf8')) : null;
  const vpPkg = fs.existsSync(vpPkgPath) ? JSON.parse(fs.readFileSync(vpPkgPath, 'utf8')) : null;
  const regPkg = fs.existsSync(regPkgPath) ? JSON.parse(fs.readFileSync(regPkgPath, 'utf8')) : null;

  return {
    uiDependsOnTokens: Boolean(uiPkg?.dependencies?.['@openlinkos/tact-tokens']),
    vpDependsOnTokens: Boolean(vpPkg?.dependencies?.['@openlinkos/tact-tokens']),
    registryExists: fs.existsSync(regPkgPath),
    registryPkg: regPkg,
    registryBuilt: fs.existsSync(regJsonPath),
    registryJsonPath: regJsonPath,
    registryDistDir: path.join(REPO_ROOT, 'packages/registry/dist'),
    showcaseDistDir,
    showcaseBuilt: fs.existsSync(showcaseIndex),
    targetUrl: targetUrl || process.env.SHOWCASE_URL || null,
  };
}

export function validateRegistryPayload(regDir, options = {}) {
  const { requiredItems } = options;
  const rDir = path.join(regDir, 'r');
  const indexPath = path.join(rDir, 'registry.json');
  if (!fs.existsSync(indexPath)) {
    return {
      ok: false,
      error: `Missing ${indexPath}`,
      errors: [`Missing ${indexPath}`],
      items: [],
      payloads: {},
      names: [],
    };
  }
  const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  const errors = [];
  if (index.$schema !== 'https://ui.shadcn.com/schema/registry.json') {
    errors.push(`Invalid registry $schema: ${index.$schema}`);
  }
  if (!index.name || !index.homepage || !Array.isArray(index.items) || index.items.length === 0) {
    errors.push('registry.json missing name, homepage, or non-empty items[]');
  }

  const payloads = {};
  const names = new Set();
  for (const item of index.items ?? []) {
    if (!/^[a-z0-9-]+$/.test(item.name ?? '')) {
      errors.push(`Invalid item name: ${item.name}`);
      continue;
    }
    if (names.has(item.name)) {
      errors.push(`Duplicate item name: ${item.name}`);
    }
    names.add(item.name);
    const itemPath = path.join(rDir, `${item.name}.json`);
    if (!fs.existsSync(itemPath)) {
      errors.push(`Missing item payload: r/${item.name}.json`);
      continue;
    }
    const payload = JSON.parse(fs.readFileSync(itemPath, 'utf8'));
    payloads[item.name] = payload;
    if (payload.$schema !== 'https://ui.shadcn.com/schema/registry-item.json') {
      errors.push(`r/${item.name}.json invalid $schema: ${payload.$schema}`);
    }
    if (payload.name && payload.name !== item.name) {
      errors.push(`r/${item.name}.json name mismatch: ${payload.name}`);
    }
    if (item.name === 'openlinkos-style' && payload.extends !== 'none') {
      errors.push(`r/openlinkos-style.json missing extends: "none" (got ${payload.extends})`);
    }
    if (!Array.isArray(payload.files) || payload.files.length === 0) {
      errors.push(`r/${item.name}.json missing files[]`);
    }
    const cssMeta = `${JSON.stringify(payload.cssVars ?? {})}\n${JSON.stringify(payload.css ?? {})}`;
    if (hasLightDark(cssMeta)) {
      errors.push(`r/${item.name}.json cssVars/css contains light-dark()`);
    }
    if (FORBIDDEN_LEGACY_GREEN_RE.test(cssMeta)) {
      errors.push(`r/${item.name}.json cssVars/css contains legacy LinkOS-green hex`);
    }
    for (const f of payload.files ?? []) {
      const targetPath = f.target || f.path || '';
      if (!targetPath || targetPath.startsWith('/') || targetPath.split(/[\\/]/).includes('..')) {
        errors.push(`r/${item.name}.json unsafe file path/target: ${targetPath}`);
      }
      if (typeof f.content !== 'string' || f.content.trim().length === 0) {
        errors.push(`r/${item.name}.json file ${f.path} has empty content`);
      }
      const src = f.content ?? '';
      if (/(\.\.\/){2,}packages\//.test(src)) {
        errors.push(`r/${item.name}.json file ${f.path} leaks monorepo relative path`);
      }
      if (/\bTODO\b/.test(src)) {
        errors.push(`r/${item.name}.json file ${f.path} contains TODO placeholder`);
      }
      if (hasLightDark(src)) {
        errors.push(`r/${item.name}.json file ${f.path} contains light-dark()`);
      }
      if (/<style[\s>]/i.test(src)) {
        errors.push(`r/${item.name}.json file ${f.path} contains <style> tag`);
      }
      if (/setAttribute\s*\(\s*['"`]style['"`]/i.test(src)) {
        errors.push(`r/${item.name}.json file ${f.path} calls setAttribute('style', ...)`);
      }
      if (/dangerouslySetInnerHTML/.test(src)) {
        errors.push(`r/${item.name}.json file ${f.path} uses dangerouslySetInnerHTML`);
      }
      if (/insertRule\s*\(/.test(src)) {
        errors.push(`r/${item.name}.json file ${f.path} calls CSSStyleSheet.insertRule(`);
      }
      if (/\bstyle\s*=\s*\{\s*\{/.test(src)) {
        errors.push(`r/${item.name}.json file ${f.path} contains JSX inline style={{`);
      }
      if (FORBIDDEN_LEGACY_GREEN_RE.test(src)) {
        errors.push(`r/${item.name}.json file ${f.path} contains legacy LinkOS-green hex`);
      }
    }
    for (const dep of payload.dependencies ?? []) {
      if (!isPinnedRegistryDependency(dep)) {
        errors.push(`r/${item.name}.json invalid or unpinned dependency: ${dep}`);
      }
    }
    for (const dep of payload.devDependencies ?? []) {
      if (!isPinnedRegistryDependency(dep)) {
        errors.push(`r/${item.name}.json invalid or unpinned devDependency: ${dep}`);
      }
    }
  }

  // Closure & DAG cycle check for registryDependencies
  const adj = new Map();
  for (const [name, payload] of Object.entries(payloads)) {
    const deps = [];
    for (const dep of payload.registryDependencies ?? []) {
      const depName = dep.startsWith('http') ? path.basename(dep, '.json') : dep;
      if (!names.has(depName)) {
        errors.push(`r/${name}.json references unknown registryDependency: ${dep}`);
      } else {
        deps.push(depName);
      }
    }
    adj.set(name, deps);
  }

  const state = new Map(); // 0=unvisited, 1=visiting, 2=done
  const hasCycle = (node) => {
    const s = state.get(node) ?? 0;
    if (s === 1) return true;
    if (s === 2) return false;
    state.set(node, 1);
    for (const nxt of adj.get(node) ?? []) {
      if (hasCycle(nxt)) return true;
    }
    state.set(node, 2);
    return false;
  };
  for (const name of adj.keys()) {
    if (hasCycle(name)) {
      errors.push(`Cyclic registryDependencies detected involving ${name}`);
      break;
    }
  }

  if (Array.isArray(requiredItems)) {
    for (const reqItem of requiredItems) {
      if (!names.has(reqItem)) {
        errors.push(`Missing required registry item: ${reqItem}`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    index,
    payloads,
    names: [...names],
  };
}

const TOKENS_DIST_SENTINELS = [
  'package.json',
  'dist/index.js',
  'dist/data.js',
  'dist/types.js',
  'dist/index.d.ts',
  'dist/tokens.css',
  'dist/tailwind.css',
  'dist/fonts.css',
  'dist/tokens.json',
];

async function waitForTokensDist(tokensPkgDir, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const ready = TOKENS_DIST_SENTINELS.every((rel) => {
      const p = path.join(tokensPkgDir, rel);
      try {
        return fs.existsSync(p) && fs.statSync(p).size > 0;
      } catch {
        return false;
      }
    });
    if (ready) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('Timed out waiting for packages/tokens/dist artifacts');
}

async function stageTokensPackageSnapshot(tokensPkgDir, destDir, maxAttempts = 5) {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    await waitForTokensDist(tokensPkgDir);
    try {
      fs.rmSync(destDir, { recursive: true, force: true });
      fs.mkdirSync(destDir, { recursive: true });
      fs.cpSync(path.join(tokensPkgDir, 'package.json'), path.join(destDir, 'package.json'));
      fs.cpSync(path.join(tokensPkgDir, 'dist'), path.join(destDir, 'dist'), { recursive: true });
      const twPath = path.join(destDir, 'dist/tailwind.css');
      const cssPath = path.join(destDir, 'dist/tokens.css');
      if (
        fs.existsSync(twPath) &&
        fs.statSync(twPath).size > 0 &&
        fs.existsSync(cssPath) &&
        fs.statSync(cssPath).size > 0
      ) {
        return;
      }
    } catch (err) {
      const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
      if (attempt === maxAttempts - 1 || !['ENOENT', 'EPERM', 'EBUSY'].includes(code)) {
        throw err;
      }
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Failed to stage complete @openlinkos/tact-tokens snapshot');
}

export async function runIsolatedTailwindBuild() {
  const scratch = createScratchDir('tw-check-');
  try {
    const tokensPkgDir = path.join(REPO_ROOT, 'packages/tokens');
    const stagedTokensDir = path.join(scratch, 'tokens-pkg');
    await stageTokensPackageSnapshot(tokensPkgDir, stagedTokensDir);

    const rootPkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
    const regPkgPath = path.join(REPO_ROOT, 'packages/registry/package.json');
    const regPkg = fs.existsSync(regPkgPath)
      ? JSON.parse(fs.readFileSync(regPkgPath, 'utf8'))
      : null;
    const viteVer = rootPkg.devDependencies?.vite ?? '8.3.4';
    const twVer = regPkg?.devDependencies?.tailwindcss ?? '4.3.5';
    const twViteVer = regPkg?.devDependencies?.['@tailwindcss/vite'] ?? twVer;

    fs.writeFileSync(
      path.join(scratch, 'package.json'),
      JSON.stringify(
        {
          name: 'tokens-tw-probe',
          private: true,
          type: 'module',
          scripts: { build: 'vite build' },
          dependencies: {
            '@openlinkos/tact-tokens': `file:${stagedTokensDir}`,
          },
          devDependencies: {
            '@tailwindcss/vite': twViteVer,
            tailwindcss: twVer,
            vite: viteVer,
          },
        },
        null,
        2,
      ),
    );
    fs.writeFileSync(
      path.join(scratch, 'vite.config.mjs'),
      [
        "import tailwindcss from '@tailwindcss/vite';",
        "import { defineConfig } from 'vite';",
        'export default defineConfig({ plugins: [tailwindcss()] });',
        '',
      ].join('\n'),
    );
    fs.writeFileSync(
      path.join(scratch, 'index.html'),
      '<!doctype html><html><body><div class="bg-accent-solid text-fg dark:bg-surface font-sans-zh">ok</div><script type="module" src="/src/main.js"></script></body></html>\n',
    );
    fs.mkdirSync(path.join(scratch, 'src'), { recursive: true });
    fs.writeFileSync(
      path.join(scratch, 'src/app.css'),
      [
        '@import "tailwindcss";',
        '@import "@openlinkos/tact-tokens/tokens.css";',
        '@import "@openlinkos/tact-tokens/tailwind.css";',
        '',
      ].join('\n'),
    );
    fs.writeFileSync(
      path.join(scratch, 'src/main.js'),
      [
        "import './app.css';",
        "import { ACCENTS, TOKENS, resolveColorTokens } from '@openlinkos/tact-tokens';",
        `const resolved = ${JSON.stringify(OPTICAL_ACCENTS)}.map((a) => resolveColorTokens("dark", a));`,
        'window.__probe = { accents: Object.keys(ACCENTS).length, tokens: Object.keys(TOKENS).length, dark: resolveColorTokens("dark", "cobalt"), count: resolved.length };',
        '',
      ].join('\n'),
    );

    let install = await execCmd(
      'pnpm',
      ['install', '--ignore-workspace', '--no-lockfile', '--prefer-offline'],
      { cwd: scratch },
    );
    if (install.code !== 0) {
      install = await execCmd('pnpm', ['install', '--ignore-workspace', '--no-lockfile'], {
        cwd: scratch,
      });
    }
    if (install.code !== 0) {
      return { ok: false, step: 'install', detail: install.stderr || install.stdout };
    }

    const build = await execCmd('pnpm', ['build'], { cwd: scratch });
    if (build.code !== 0) {
      return { ok: false, step: 'vite-build', detail: build.stderr || build.stdout };
    }

    const assetsDir = path.join(scratch, 'dist/assets');
    const files = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];
    const cssFile = files.find((f) => f.endsWith('.css'));
    const cssContent = cssFile ? fs.readFileSync(path.join(assetsDir, cssFile), 'utf8') : '';
    const tailwindCss = fs.readFileSync(path.join(stagedTokensDir, 'dist/tailwind.css'), 'utf8');
    const hasVarRefs =
      cssContent.includes('--ol-color-accent-solid') &&
      cssContent.includes('--ol-color-fg') &&
      !hasLightDark(cssContent);
    const hasOpticalThemeVars =
      tailwindCss.includes('@theme inline {') &&
      (tailwindCss.includes('--ol-radius-') || tailwindCss.includes('--radius-')) &&
      (tailwindCss.includes('--ol-ease-spring') || tailwindCss.includes('--ease-spring'));
    return {
      ok: Boolean(cssFile && hasVarRefs && hasOpticalThemeVars),
      step: 'done',
      detail: `css=${cssFile ?? 'missing'} hasVarRefs=${hasVarRefs} hasOpticalThemeVars=${hasOpticalThemeVars}`,
    };
  } finally {
    removeScratchDir(scratch);
  }
}

export async function runRealConsumerE2E({
  registryBaseUrl = null,
  registryDistDir = path.join(REPO_ROOT, 'packages/registry/dist'),
  items = ['openlinkos-style', 'csp-provider', 'theme-bridge', 'button', 'dialog', 'data-table'],
  strictTs = true,
  verifyBrowser = true,
  requireDialogComponents = true,
  exerciseOpticalPrimitives = false,
} = {}) {
  const scratch = createScratchDir('consumer-e2e-');
  let regSrv = null;
  let appSrv = null;
  const steps = {
    fetch: false,
    install: false,
    tsc: false,
    build: false,
    cssClean: false,
    browser: false,
  };

  try {
    let baseUrl = registryBaseUrl;
    if (!baseUrl) {
      if (!fs.existsSync(path.join(registryDistDir, 'r/registry.json'))) {
        return {
          ok: false,
          step: 'fetch',
          steps,
          detail: 'packages/registry/dist/r/registry.json missing',
        };
      }
      regSrv = await startCspServer({ rootDir: registryDistDir, spaFallback: false });
      baseUrl = regSrv.url;
    }

    // Pack @openlinkos/tact-tokens into scratch tarball (guarded against concurrent dist/ rebuilds)
    const tokensPkgDir = path.join(REPO_ROOT, 'packages/tokens');
    const packDir = path.join(scratch, 'pack');
    fs.mkdirSync(packDir, { recursive: true });
    let tgz = null;
    let lastPackErr = '';
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await waitForTokensDist(tokensPkgDir);
      const packRes = await execCmd(
        'pnpm',
        ['--filter', '@openlinkos/tact-tokens', 'pack', '--pack-destination', packDir],
        { cwd: REPO_ROOT },
      );
      if (packRes.code === 0) {
        const candidate = fs.readdirSync(packDir).find((f) => f.endsWith('.tgz'));
        if (candidate) {
          const candidatePath = path.join(packDir, candidate);
          const listRes = await execCmd('tar', ['-tzf', candidatePath], { cwd: packDir });
          if (
            listRes.code === 0 &&
            listRes.stdout.includes('dist/index.d.ts') &&
            listRes.stdout.includes('dist/tokens.css') &&
            listRes.stdout.includes('dist/tailwind.css')
          ) {
            tgz = candidate;
            break;
          }
          fs.rmSync(candidatePath, { force: true });
          lastPackErr = `incomplete tarball contents: ${listRes.stderr || listRes.stdout}`;
        } else {
          lastPackErr = 'No .tgz emitted by pnpm pack';
        }
      } else {
        lastPackErr = packRes.stderr || packRes.stdout || `exit ${packRes.code}`;
      }
      await new Promise((r) => setTimeout(r, 300));
    }
    if (!tgz) {
      return { ok: false, step: 'pack', steps, detail: `pnpm pack failed: ${lastPackErr}` };
    }

    const rootPkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
    const regPkg = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, 'packages/registry/package.json'), 'utf8'),
    );
    const regDev = regPkg.devDependencies ?? {};

    // Fetch registry JSON payloads over HTTP (transitive closure)
    const visited = new Set();
    const queue = [...items];
    const fetched = [];
    const depsMap = {
      react: regDev.react ?? '19.3.1',
      'react-dom': regDev['react-dom'] ?? '19.3.1',
      '@base-ui/react': regDev['@base-ui/react'] ?? '1.9.0',
      'lucide-react': regDev['lucide-react'] ?? '1.87.0',
      '@openlinkos/tact-tokens': `file:${path.join(packDir, tgz)}`,
    };

    while (queue.length > 0) {
      const name = queue.shift();
      if (!name || visited.has(name)) continue;
      visited.add(name);
      const res = await fetch(`${baseUrl.replace(/\/$/, '')}/r/${name}.json`);
      if (res.status !== 200) {
        return {
          ok: false,
          step: 'fetch',
          steps,
          detail: `GET /r/${name}.json returned ${res.status}`,
        };
      }
      const payload = await res.json();
      fetched.push(payload);
      for (const dep of payload.registryDependencies ?? []) {
        const depName = dep.startsWith('http') ? path.basename(dep, '.json') : dep;
        if (!visited.has(depName)) queue.push(depName);
      }
      for (const pkgDep of payload.dependencies ?? []) {
        if (!isPinnedRegistryDependency(pkgDep)) {
          return {
            ok: false,
            step: 'fetch',
            steps,
            detail: `Unpinned or forbidden dependency in r/${name}.json: ${pkgDep}`,
          };
        }
        const atIdx = pkgDep.lastIndexOf('@');
        const pkgName = pkgDep.slice(0, atIdx);
        const pkgVer = pkgDep.slice(atIdx + 1);
        if (pkgName !== '@openlinkos/tact-tokens') {
          depsMap[pkgName] = pkgVer;
        }
      }
    }

    const appDir = path.join(scratch, 'consumer-app');
    fs.mkdirSync(path.join(appDir, 'src'), { recursive: true });

    fs.writeFileSync(
      path.join(appDir, 'package.json'),
      JSON.stringify(
        {
          name: 'consumer-e2e-app',
          private: true,
          type: 'module',
          scripts: {
            typecheck: 'tsc --noEmit',
            build: 'vite build',
          },
          dependencies: depsMap,
          devDependencies: {
            '@tailwindcss/vite': regDev['@tailwindcss/vite'] ?? '4.3.5',
            '@types/react': regDev['@types/react'] ?? '19.3.3',
            '@types/react-dom': regDev['@types/react-dom'] ?? '19.3.0',
            '@vitejs/plugin-react': regDev['@vitejs/plugin-react'] ?? '6.3.1',
            tailwindcss: regDev.tailwindcss ?? '4.3.5',
            typescript: rootPkg.devDependencies?.typescript ?? regDev.typescript ?? '7.0.2',
            vite: rootPkg.devDependencies?.vite ?? regDev.vite ?? '8.3.4',
          },
        },
        null,
        2,
      ),
    );

    fs.writeFileSync(
      path.join(appDir, 'tsconfig.json'),
      JSON.stringify(
        {
          compilerOptions: {
            target: 'ES2022',
            module: 'ESNext',
            moduleResolution: 'Bundler',
            jsx: 'react-jsx',
            strict: strictTs,
            noUnusedLocals: strictTs,
            noUnusedParameters: strictTs,
            skipLibCheck: false,
            noEmit: true,
            paths: {
              '@/*': ['./src/*'],
            },
          },
          include: ['src'],
        },
        null,
        2,
      ),
    );

    fs.writeFileSync(
      path.join(appDir, 'vite.config.ts'),
      [
        "import path from 'node:path';",
        "import tailwindcss from '@tailwindcss/vite';",
        "import react from '@vitejs/plugin-react';",
        "import { defineConfig } from 'vite';",
        'export default defineConfig({',
        '  plugins: [react(), tailwindcss()],',
        "  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },",
        '});',
        '',
      ].join('\n'),
    );

    fs.writeFileSync(
      path.join(appDir, 'src/vite-env.d.ts'),
      '/// <reference types="vite/client" />\n',
    );

    fs.writeFileSync(
      path.join(appDir, 'index.html'),
      [
        '<!doctype html>',
        `<html lang="en" data-theme="light" data-accent="${DEFAULT_ACCENT}">`,
        '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Consumer E2E</title></head>',
        '<body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body>',
        '</html>',
        '',
      ].join('\n'),
    );

    // Materialize registry files
    const writtenPaths = [];
    for (const item of fetched) {
      for (const f of item.files ?? []) {
        let rel = f.target || f.path || '';
        rel = rel.replace(/^~?\//, '');
        if (!rel.startsWith('src/')) {
          rel = path.join('src', rel);
        }
        const abs = path.join(appDir, rel);
        fs.mkdirSync(path.dirname(abs), { recursive: true });
        fs.writeFileSync(abs, f.content, 'utf8');
        writtenPaths.push(rel);
      }
    }

    const cssImports = [
      ...new Set(
        writtenPaths
          .filter((p) => p.endsWith('.css'))
          .map((p) => `@import "./${path.relative('src', p).replaceAll(path.sep, '/')}";`),
      ),
    ];
    fs.writeFileSync(
      path.join(appDir, 'src/consumer-entry.css'),
      [
        '@import "tailwindcss";',
        '@import "@openlinkos/tact-tokens/tokens.css";',
        '@import "@openlinkos/tact-tokens/tailwind.css";',
        ...cssImports,
        '',
      ].join('\n'),
    );

    // Discover Button / Dialog / CSPProvider files strictly — fail loudly if missing
    const cspFile = writtenPaths.find((p) => p.includes('csp-provider'));
    const btnFile = writtenPaths.find((p) => p.endsWith('button.tsx'));
    const dlgFile = writtenPaths.find((p) => p.endsWith('dialog.tsx'));
    if (!cspFile || !btnFile || (requireDialogComponents && !dlgFile)) {
      return {
        ok: false,
        step: 'materialize',
        steps,
        detail: `Missing required registry files in ${JSON.stringify(writtenPaths)}`,
      };
    }

    // Check expected exports exist in source before compile (no silent stub fallbacks)
    const cspSrc = fs.readFileSync(path.join(appDir, cspFile), 'utf8');
    const btnSrc = fs.readFileSync(path.join(appDir, btnFile), 'utf8');
    if (!/\b(OpenLinkOSCSPProvider|CSPProvider)\b/.test(cspSrc) || !/\bButton\b/.test(btnSrc)) {
      return {
        ok: false,
        step: 'materialize',
        steps,
        detail: `Missing expected CSPProvider or Button export symbol in ${cspFile} / ${btnFile}`,
      };
    }
    if (dlgFile) {
      const dlgSrc = fs.readFileSync(path.join(appDir, dlgFile), 'utf8');
      if (!/\bDialog\b/.test(dlgSrc) || !/\b(DialogContent|DialogPopup)\b/.test(dlgSrc)) {
        return {
          ok: false,
          step: 'materialize',
          steps,
          detail: `Missing expected Dialog/DialogContent/DialogPopup export symbol in ${dlgFile}`,
        };
      }
    }

    const opticalSpecs = [
      { slug: 'use-pointer-light', symbol: 'usePointerLightField', mod: 'PointerLightMod' },
      { slug: 'kinetic-slider', symbol: 'KineticSlider', mod: 'KineticSliderMod' },
      { slug: 'sliding-glass-tabs', symbol: 'SlidingGlassTabs', mod: 'SlidingGlassTabsMod' },
      { slug: 'micro-switch-chip', symbol: 'MicroSwitchChip', mod: 'MicroSwitchChipMod' },
      { slug: 'magnetic-dock', symbol: 'MagneticDock', mod: 'MagneticDockMod' },
      { slug: 'liquid-glass-lens', symbol: 'LiquidGlassLens', mod: 'LiquidGlassLensMod' },
      { slug: 'liquid-jewel-orb', symbol: 'LiquidJewelOrb', mod: 'LiquidJewelOrbMod' },
      { slug: 'optical-dust-canvas', symbol: 'OpticalDustCanvas', mod: 'OpticalDustCanvasMod' },
      {
        slug: 'optical-telemetry-card',
        symbol: 'OpticalTelemetryCard',
        mod: 'OpticalTelemetryCardMod',
      },
    ];
    const shouldExerciseOptical = Boolean(
      exerciseOpticalPrimitives && OPTICAL_REGISTRY_ITEMS.every((slug) => visited.has(slug)),
    );
    const opticalResolved = {};
    if (exerciseOpticalPrimitives) {
      const missingSlugs = OPTICAL_REGISTRY_ITEMS.filter((slug) => !visited.has(slug));
      if (missingSlugs.length > 0) {
        return {
          ok: false,
          step: 'materialize',
          steps,
          detail: `exerciseOpticalPrimitives requested but missing fetched items: ${JSON.stringify(missingSlugs)}`,
        };
      }
      for (const spec of opticalSpecs) {
        const exactRe = new RegExp(`(?:^|/)${spec.slug}\\.tsx?$`);
        const hit =
          writtenPaths.find((p) => exactRe.test(p)) ??
          writtenPaths.find((p) => /\.(tsx|ts)$/.test(p) && p.includes(spec.slug));
        if (!hit) {
          return {
            ok: false,
            step: 'materialize',
            steps,
            detail: `Missing source file for optical registry item "${spec.slug}" in ${JSON.stringify(writtenPaths)}`,
          };
        }
        const optSrc = fs.readFileSync(path.join(appDir, hit), 'utf8');
        if (!new RegExp(`\\b${spec.symbol}\\b`).test(optSrc)) {
          return {
            ok: false,
            step: 'materialize',
            steps,
            detail: `Missing expected export symbol "${spec.symbol}" in ${hit}`,
          };
        }
        opticalResolved[spec.slug] = { ...spec, file: hit };
      }
    }

    steps.fetch = true;

    const classicSpecSlugs = [
      'utils',
      'theme-bridge',
      'badge',
      'status-pill',
      'card',
      'field',
      'drawer',
      'popover',
      'menu',
      'select',
      'tabs',
      'switch',
      'tooltip',
      'toast',
      'command-palette',
      'data-table',
      'stat-card',
      'heartbeat-bar',
      'tree',
      'chart-bridge',
    ];
    const classicFiles = {};
    for (const slug of classicSpecSlugs) {
      if (!visited.has(slug)) continue;
      const exactRe = new RegExp(`(?:^|/)${slug}\\.tsx?$`);
      const hit =
        writtenPaths.find((p) => exactRe.test(p)) ??
        writtenPaths.find((p) => /\.(tsx|ts)$/.test(p) && p.includes(slug));
      if (!hit) {
        return {
          ok: false,
          step: 'materialize',
          steps,
          detail: `Missing source file for classic registry item "${slug}" in ${JSON.stringify(writtenPaths)}`,
        };
      }
      classicFiles[slug] = hit;
    }
    const hasClassic = (slug) => Boolean(classicFiles[slug]);
    const hasAllClassic = classicSpecSlugs.every((slug) => hasClassic(slug));

    const toRelImport = (relPath) =>
      `./${path
        .relative('src', relPath)
        .replace(/\.tsx?$/, '')
        .replaceAll(path.sep, '/')}`;

    const reactHooks = ['useState'];
    if (shouldExerciseOptical) reactHooks.unshift('useRef');
    const importLines = [
      "import './consumer-entry.css';",
      ...(shouldExerciseOptical ? ["import type * as React from 'react';"] : []),
      `import { StrictMode, ${reactHooks.join(', ')} } from 'react';`,
      "import { createRoot } from 'react-dom/client';",
      ...(shouldExerciseOptical
        ? ["import { Compass, Layers, type LucideIcon } from 'lucide-react';"]
        : []),
      `import * as CspMod from '${toRelImport(cspFile)}';`,
      `import * as BtnMod from '${toRelImport(btnFile)}';`,
    ];
    if (dlgFile) {
      importLines.push(`import * as DlgMod from '${toRelImport(dlgFile)}';`);
    }
    if (hasClassic('utils')) {
      importLines.push(`import { cn } from '${toRelImport(classicFiles.utils)}';`);
    }
    if (hasClassic('theme-bridge')) {
      importLines.push(
        `import { getAccent, getThemeMode } from '${toRelImport(classicFiles['theme-bridge'])}';`,
      );
    }
    if (hasClassic('badge')) {
      importLines.push(`import { Badge } from '${toRelImport(classicFiles.badge)}';`);
    }
    if (hasClassic('status-pill')) {
      importLines.push(`import { StatusPill } from '${toRelImport(classicFiles['status-pill'])}';`);
    }
    if (hasClassic('card')) {
      importLines.push(
        `import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '${toRelImport(classicFiles.card)}';`,
      );
    }
    if (hasClassic('field')) {
      importLines.push(
        `import { FormField, Input, Textarea } from '${toRelImport(classicFiles.field)}';`,
      );
    }
    if (hasClassic('drawer')) {
      importLines.push(
        `import { Drawer, DrawerBody, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from '${toRelImport(classicFiles.drawer)}';`,
      );
    }
    if (hasClassic('popover')) {
      importLines.push(
        `import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '${toRelImport(classicFiles.popover)}';`,
      );
    }
    if (hasClassic('menu')) {
      importLines.push(
        `import { Menu, MenuCheckboxItem, MenuContent, MenuItem, MenuTrigger } from '${toRelImport(classicFiles.menu)}';`,
      );
    }
    if (hasClassic('select')) {
      importLines.push(
        `import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '${toRelImport(classicFiles.select)}';`,
      );
    }
    if (hasClassic('tabs')) {
      importLines.push(
        `import { Tabs, TabsContent, TabsIndicator, TabsList, TabsTrigger } from '${toRelImport(classicFiles.tabs)}';`,
      );
    }
    if (hasClassic('switch')) {
      importLines.push(`import { Switch } from '${toRelImport(classicFiles.switch)}';`);
    }
    if (hasClassic('tooltip')) {
      importLines.push(
        `import { SimpleTooltip, TooltipProvider } from '${toRelImport(classicFiles.tooltip)}';`,
      );
    }
    if (hasClassic('toast')) {
      importLines.push(`import { Toaster, toast } from '${toRelImport(classicFiles.toast)}';`);
    }
    if (hasClassic('command-palette')) {
      importLines.push(
        `import { CommandPalette } from '${toRelImport(classicFiles['command-palette'])}';`,
      );
    }
    if (hasClassic('data-table')) {
      importLines.push(
        `import { type Column, DataTable } from '${toRelImport(classicFiles['data-table'])}';`,
      );
    }
    if (hasClassic('stat-card')) {
      importLines.push(
        `import { StatCard, StatGrid } from '${toRelImport(classicFiles['stat-card'])}';`,
      );
    }
    if (hasClassic('heartbeat-bar')) {
      importLines.push(
        `import { HeartbeatBar } from '${toRelImport(classicFiles['heartbeat-bar'])}';`,
      );
    }
    if (hasClassic('tree')) {
      importLines.push(`import { Tree, type TreeNode } from '${toRelImport(classicFiles.tree)}';`);
    }
    if (hasClassic('chart-bridge')) {
      importLines.push(
        `import { ChartBridge } from '${toRelImport(classicFiles['chart-bridge'])}';`,
      );
    }
    if (shouldExerciseOptical) {
      for (const spec of opticalSpecs) {
        const entry = opticalResolved[spec.slug];
        importLines.push(`import * as ${entry.mod} from '${toRelImport(entry.file)}';`);
      }
    }

    const classicConstLines = [
      ...(hasClassic('data-table')
        ? [
            'interface ConsumerRow { id: string; name: string; latency: number; }',
            "const CONSUMER_ROWS: readonly ConsumerRow[] = [{ id: 'n1', name: 'gw-01', latency: 18 }, { id: 'n2', name: 'gw-02', latency: 42 }];",
            'const CONSUMER_COLS: readonly Column<ConsumerRow>[] = [',
            "  { key: 'name', header: 'Node', primary: true, sortable: true, value: (r) => r.name, render: (r) => r.name },",
            "  { key: 'latency', header: 'Latency', align: 'right', sortable: true, value: (r) => r.latency, render: (r) => String(r.latency) + ' ms' },",
            '];',
          ]
        : []),
      ...(hasClassic('tree')
        ? [
            'const CONSUMER_TREE_NODES: readonly TreeNode[] = [',
            "  { id: 'root', label: 'production', count: 2, children: [{ id: 'leaf-1', label: 'api-secret' }, { id: 'leaf-2', label: 'edge-cert' }] },",
            '];',
          ]
        : []),
    ];

    const classicHookLines = [
      ...(hasClassic('drawer') ? ['  const [drawerOpen, setDrawerOpen] = useState(false);'] : []),
      ...(hasClassic('menu') ? ['  const [menuFlag, setMenuFlag] = useState(true);'] : []),
      ...(hasClassic('select')
        ? ["  const [region, setRegion] = useState<string | null>('us-east-1');"]
        : []),
      ...(hasClassic('switch') ? ['  const [swChecked, setSwChecked] = useState(false);'] : []),
      ...(hasClassic('command-palette')
        ? ['  const [paletteOpen, setPaletteOpen] = useState(false);']
        : []),
      ...(hasClassic('tree')
        ? ["  const [selectedTree, setSelectedTree] = useState<string | null>('leaf-1');"]
        : []),
    ];

    const classicInlineJsx = [
      '        <div data-ol-classic-consumer="1" className="flex flex-col gap-4">',
      '          <div className="flex flex-wrap items-center gap-2">',
      ...(hasClassic('utils')
        ? [
            "            <span data-ol-classic-widget=\"utils\" className={cn('text-xs text-fg-muted', 'px-2 py-1 rounded-control border border-border')}>cn-ok</span>",
          ]
        : []),
      ...(hasClassic('theme-bridge')
        ? [
            '            <span data-ol-classic-widget="theme-bridge" className="text-xs font-mono">{getThemeMode() + ":" + (getAccent() ?? "cobalt")}</span>',
          ]
        : []),
      ...(hasClassic('badge')
        ? [
            '            <span data-ol-classic-widget="badge"><Badge tone="accent" dot>Live</Badge></span>',
          ]
        : []),
      ...(hasClassic('status-pill')
        ? [
            '            <span data-ol-classic-widget="status-pill"><StatusPill status="up" label="Operational" /></span>',
          ]
        : []),
      ...(hasClassic('drawer')
        ? [
            '            <ResolvedBtn data-ol-classic-widget="drawer-trigger" variant="secondary" onClick={() => setDrawerOpen(true)}>Open Drawer</ResolvedBtn>',
          ]
        : []),
      ...(hasClassic('command-palette')
        ? [
            '            <ResolvedBtn data-ol-classic-widget="palette-trigger" variant="secondary" onClick={() => setPaletteOpen(true)}>Open Palette</ResolvedBtn>',
          ]
        : []),
      ...(hasClassic('toast')
        ? [
            '            <ResolvedBtn data-ol-classic-widget="toast-trigger" variant="secondary" onClick={() => toast(\'Saved snapshot\', { tone: \'success\' })}>Trigger Toast</ResolvedBtn>',
          ]
        : []),
      ...(hasClassic('tooltip')
        ? [
            '            <span data-ol-classic-widget="tooltip"><SimpleTooltip content="Tooltip help"><ResolvedBtn variant="ghost" size="sm">Hover Tip</ResolvedBtn></SimpleTooltip></span>',
          ]
        : []),
      ...(hasClassic('popover')
        ? [
            '            <span data-ol-classic-widget="popover">',
            '              <Popover>',
            '                <PopoverTrigger render={<ResolvedBtn variant="secondary" />}>Open Popover</PopoverTrigger>',
            '                <PopoverContent><PopoverTitle>Popover Details</PopoverTitle></PopoverContent>',
            '              </Popover>',
            '            </span>',
          ]
        : []),
      ...(hasClassic('menu')
        ? [
            '            <span data-ol-classic-widget="menu">',
            '              <Menu>',
            '                <MenuTrigger render={<ResolvedBtn variant="secondary" />}>Open Menu</MenuTrigger>',
            '                <MenuContent>',
            '                  <MenuItem onClick={() => undefined}>Inspect</MenuItem>',
            '                  <MenuCheckboxItem checked={menuFlag} onCheckedChange={setMenuFlag}>Auto refresh</MenuCheckboxItem>',
            '                </MenuContent>',
            '              </Menu>',
            '            </span>',
          ]
        : []),
      ...(hasClassic('select')
        ? [
            '            <span data-ol-classic-widget="select">',
            '              <Select value={region} onValueChange={setRegion}>',
            '                <SelectTrigger aria-label="Region"><SelectValue /></SelectTrigger>',
            '                <SelectContent>',
            '                  <SelectItem value="us-east-1">us-east-1</SelectItem>',
            '                  <SelectItem value="eu-west-1">eu-west-1</SelectItem>',
            '                </SelectContent>',
            '              </Select>',
            '            </span>',
          ]
        : []),
      ...(hasClassic('switch')
        ? [
            '            <span data-ol-classic-widget="switch"><Switch checked={swChecked} onCheckedChange={setSwChecked} label="Maintenance mode" /></span>',
          ]
        : []),
      '          </div>',
      ...(hasClassic('tabs')
        ? [
            '          <div data-ol-classic-widget="tabs">',
            '            <Tabs defaultValue="overview">',
            '              <TabsList>',
            '                <TabsTrigger value="overview">Overview</TabsTrigger>',
            '                <TabsTrigger value="metrics">Metrics</TabsTrigger>',
            '                <TabsIndicator />',
            '              </TabsList>',
            '              <TabsContent value="overview">Overview Panel</TabsContent>',
            '              <TabsContent value="metrics">Metrics Panel</TabsContent>',
            '            </Tabs>',
            '          </div>',
          ]
        : []),
      ...(hasClassic('stat-card')
        ? [
            '          <div data-ol-classic-widget="stat-card">',
            '            <StatGrid columns={2}>',
            '              <StatCard label="Availability" value="99.98" unit="%" tone="success" delta={{ label: "+0.02%", good: true }} sparkline={[99.1, 99.4, 99.8, 99.98]} />',
            '              <StatCard label="Incidents" value={0} tone="neutral" />',
            '            </StatGrid>',
            '          </div>',
          ]
        : []),
      ...(hasClassic('heartbeat-bar')
        ? [
            '          <div data-ol-classic-widget="heartbeat-bar">',
            "            <HeartbeatBar aria-label=\"API Heartbeat\" label=\"API Heartbeat\" beats={[{ status: 'up', time: '10:00' }, { status: 'up', time: '10:01' }, { status: 'pending', time: '10:02' }]} />",
            '          </div>',
          ]
        : []),
      ...(hasClassic('card') || hasClassic('field') || hasClassic('chart-bridge')
        ? [
            '          <div data-ol-classic-widget="card-bundle">',
            ...(hasClassic('card')
              ? [
                  '            <Card>',
                  '              <CardHeader><CardTitle>Cluster Telemetry</CardTitle><CardDescription>Live telemetry card</CardDescription></CardHeader>',
                  '              <CardContent className="flex flex-col gap-3">',
                ]
              : []),
            ...(hasClassic('chart-bridge')
              ? [
                  '                <div data-ol-classic-widget="chart-bridge">',
                  "                  <ChartBridge series={[{ id: 'cpu', label: 'CPU', values: [22, 34, 28, 41, 36] }]} labels={['00s', '15s', '30s', '45s', '60s']} unit=\"%\" />",
                  '                </div>',
                ]
              : []),
            ...(hasClassic('field')
              ? [
                  '                <div data-ol-classic-widget="field" className="flex flex-col gap-2">',
                  '                  <FormField label="Cluster Name" htmlFor="consumer-cluster-name"><Input id="consumer-cluster-name" defaultValue="edge-prod" /></FormField>',
                  '                  <Textarea aria-label="Notes" defaultValue="Nominal" />',
                  '                </div>',
                ]
              : []),
            ...(hasClassic('card')
              ? [
                  '              </CardContent>',
                  '              <CardFooter><span className="text-xs text-fg-muted">Updated</span></CardFooter>',
                  '            </Card>',
                ]
              : []),
            '          </div>',
          ]
        : []),
      ...(hasClassic('data-table')
        ? [
            '          <div data-ol-classic-widget="data-table">',
            '            <DataTable rows={CONSUMER_ROWS} columns={CONSUMER_COLS} rowKey={(r) => r.id} />',
            '          </div>',
          ]
        : []),
      ...(hasClassic('tree')
        ? [
            '          <div data-ol-classic-widget="tree">',
            "            <Tree nodes={CONSUMER_TREE_NODES} defaultExpandedIds={['root']} selectedId={selectedTree} onSelect={(n) => setSelectedTree(n.id)} />",
            '          </div>',
          ]
        : []),
      '        </div>',
    ];

    const classicOverlayJsx = [
      ...(hasClassic('drawer')
        ? [
            '        <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>',
            '          <DrawerContent>',
            '            <DrawerHeader><DrawerTitle>Node Inspector</DrawerTitle><DrawerDescription>Right slide-over sheet.</DrawerDescription></DrawerHeader>',
            '            <DrawerBody>Drawer body content.</DrawerBody>',
            '            <DrawerFooter><ResolvedBtn variant="secondary" onClick={() => setDrawerOpen(false)}>Close Drawer</ResolvedBtn></DrawerFooter>',
            '          </DrawerContent>',
            '        </Drawer>',
          ]
        : []),
      ...(hasClassic('command-palette')
        ? [
            "        <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} items={[{ id: 'cmd-1', label: 'Inspect Cluster', group: 'Ops', onSelect: () => undefined }]} />",
          ]
        : []),
    ];

    const opticalSetupLines = shouldExerciseOptical
      ? [
          'const {',
          '  PointerLightFn,',
          '  KineticSliderComp,',
          '  SlidingGlassTabsComp,',
          '  MicroSwitchChipComp,',
          '  MagneticDockComp,',
          '  LiquidGlassLensComp,',
          '  LiquidJewelOrbComp,',
          '  OpticalDustCanvasComp,',
          '  OpticalTelemetryCardComp,',
          '} = (() => {',
          '  const pointerLight = (PointerLightMod as Record<string, unknown>).usePointerLightField as ((ref: React.RefObject<HTMLElement | null>) => void) | undefined;',
          '  const kineticSlider = (KineticSliderMod as Record<string, unknown>).KineticSlider as React.ComponentType<{ label: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void }> | undefined;',
          '  const slidingGlassTabs = (SlidingGlassTabsMod as Record<string, unknown>).SlidingGlassTabs as React.ComponentType<{ options: readonly { value: "liquid" | "spatial" | "velocity"; label: string }[]; value: "liquid" | "spatial" | "velocity"; onChange: (v: "liquid" | "spatial" | "velocity") => void; ariaLabel: string }> | undefined;',
          '  const microSwitchChip = (MicroSwitchChipMod as Record<string, unknown>).MicroSwitchChip as React.ComponentType<{ label: string; checked: boolean; onChange: (next: boolean) => void }> | undefined;',
          '  const magneticDock = (MagneticDockMod as Record<string, unknown>).MagneticDock as React.ComponentType<{ items: readonly { id: string; icon: LucideIcon; label: string; gradFrom: string; gradVia: string; gradTo: string; glow: string }[]; activeIndex: number; onSelect: (idx: number) => void }> | undefined;',
          '  const liquidGlassLens = (LiquidGlassLensMod as Record<string, unknown>).LiquidGlassLens as React.ComponentType<{ stageRef: React.RefObject<HTMLDivElement | null>; locale: "en" | "zh" }> | undefined;',
          '  const liquidJewelOrb = (LiquidJewelOrbMod as Record<string, unknown>).LiquidJewelOrb as React.ComponentType<{ accent: "cobalt" | "iris" | "amethyst" | "cerulean" | "solar" | "crimson"; size?: "sm" | "md" | "lg"; active?: boolean }> | undefined;',
          '  const opticalDustCanvas = (OpticalDustCanvasMod as Record<string, unknown>).OpticalDustCanvas as React.ComponentType<{ accent: "cobalt" | "iris" | "amethyst" | "cerulean" | "solar" | "crimson"; theme: "dark" | "light"; intensity: number; enabled?: boolean }> | undefined;',
          '  const opticalTelemetryCard = (OpticalTelemetryCardMod as Record<string, unknown>).OpticalTelemetryCard as React.ComponentType<{ title: string; subtitle: string; craftMode: "liquid" | "spatial" | "velocity"; statusOk: string; statusSync: string; statusSpec: string }> | undefined;',
          '  if (!pointerLight || !kineticSlider || !slidingGlassTabs || !microSwitchChip || !magneticDock || !liquidGlassLens || !liquidJewelOrb || !opticalDustCanvas || !opticalTelemetryCard) {',
          "    throw new Error('Missing expected export from optical/kinetic registry items');",
          '  }',
          '  return {',
          '    PointerLightFn: pointerLight,',
          '    KineticSliderComp: kineticSlider,',
          '    SlidingGlassTabsComp: slidingGlassTabs,',
          '    MicroSwitchChipComp: microSwitchChip,',
          '    MagneticDockComp: magneticDock,',
          '    LiquidGlassLensComp: liquidGlassLens,',
          '    LiquidJewelOrbComp: liquidJewelOrb,',
          '    OpticalDustCanvasComp: opticalDustCanvas,',
          '    OpticalTelemetryCardComp: opticalTelemetryCard,',
          '  };',
          '})();',
        ]
      : [];

    const opticalHookLines = shouldExerciseOptical
      ? [
          '  const rootRef = useRef<HTMLDivElement | null>(null);',
          '  const stageRef = useRef<HTMLDivElement | null>(null);',
          '  PointerLightFn(rootRef);',
          '  const [sliderVal, setSliderVal] = useState(24);',
          "  const [craftMode, setCraftMode] = useState<'liquid' | 'spatial' | 'velocity'>('liquid');",
          '  const [chipChecked, setChipChecked] = useState(false);',
          '  const [dockIdx, setDockIdx] = useState(0);',
        ]
      : [];

    const opticalJsxLines = shouldExerciseOptical
      ? [
          '        <div ref={rootRef} data-ol-optical-consumer="1" className="relative space-y-4">',
          '          <OpticalDustCanvasComp accent="cobalt" theme="dark" intensity={1} enabled={true} />',
          '          <KineticSliderComp label="Optical Radius" value={sliderVal} min={12} max={36} step={2} onChange={setSliderVal} />',
          "          <SlidingGlassTabsComp options={[{ value: 'liquid', label: 'Liquid' }, { value: 'spatial', label: 'Spatial' }, { value: 'velocity', label: 'Velocity' }]} value={craftMode} onChange={setCraftMode} ariaLabel=\"Craft mode\" />",
          '          <MicroSwitchChipComp label="Reduced Transparency" checked={chipChecked} onChange={setChipChecked} />',
          "          <MagneticDockComp items={[{ id: 'explore', icon: Compass, label: 'Explore', gradFrom: '#5ec2ff', gradVia: '#1f74ff', gradTo: '#093496', glow: 'rgba(31, 116, 255, 0.58)' }, { id: 'depth', icon: Layers, label: 'Depth', gradFrom: '#a5b4fc', gradVia: '#5b63f6', gradTo: '#2c2b96', glow: 'rgba(91, 99, 246, 0.58)' }]} activeIndex={dockIdx} onSelect={setDockIdx} />",
          '          <div ref={stageRef} className="relative h-36 w-full"><LiquidGlassLensComp stageRef={stageRef} locale="en" /></div>',
          '          <LiquidJewelOrbComp accent="cobalt" size="lg" active={true} />',
          '          <OpticalTelemetryCardComp title="Telemetry" subtitle="Live" craftMode={craftMode} statusOk="Operational" statusSync="Synced" statusSpec="Fresnel L3" />',
          '        </div>',
        ]
      : [];

    const appBody = [
      ...importLines,
      'type CspProps = { children: React.ReactNode; disableStyleElements?: boolean };',
      "type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'soft' | 'ghost' | 'danger' | 'outline'; size?: 'xs' | 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm' };",
      'const cspRec = CspMod as Record<string, unknown>;',
      'const CspComp = (cspRec.OpenLinkOSCSPProvider ?? cspRec.CSPProvider) as React.ComponentType<CspProps> | undefined;',
      'if (!CspComp) {',
      "  throw new Error('Missing OpenLinkOSCSPProvider / CSPProvider export in csp-provider registry item');",
      '}',
      'const btnRec = BtnMod as Record<string, unknown>;',
      'const ButtonComp = btnRec.Button as React.ComponentType<BtnProps> | undefined;',
      'if (!ButtonComp) {',
      "  throw new Error('Missing Button export in button registry item');",
      '}',
      ...(dlgFile
        ? [
            'const dlgRec = DlgMod as Record<string, unknown>;',
            'const DialogRoot = dlgRec.Dialog as React.ComponentType<{ open?: boolean; onOpenChange?: (open: boolean) => void; children: React.ReactNode }> | undefined;',
            'const DialogContent = (dlgRec.DialogContent ?? dlgRec.DialogPopup) as React.ComponentType<{ children: React.ReactNode }> | undefined;',
            'const DialogTitle = dlgRec.DialogTitle as React.ComponentType<{ children: React.ReactNode }> | undefined;',
            'if (!DialogRoot || !DialogContent || !DialogTitle) {',
            "  throw new Error('Missing Dialog / DialogContent(or DialogPopup) / DialogTitle export in dialog registry item');",
            '}',
          ]
        : []),
      ...opticalSetupLines,
      ...classicConstLines,
      'function ConsumerApp() {',
      '  const [open, setOpen] = useState(false);',
      ...classicHookLines,
      ...opticalHookLines,
      '  const ResolvedCsp = CspComp as React.ComponentType<CspProps>;',
      '  const ResolvedBtn = ButtonComp as React.ComponentType<BtnProps>;',
      ...(dlgFile
        ? [
            '  const ResolvedDialogRoot = DialogRoot as React.ComponentType<{ open?: boolean; onOpenChange?: (open: boolean) => void; children: React.ReactNode }>;',
            '  const ResolvedDialogContent = DialogContent as React.ComponentType<{ children: React.ReactNode }>;',
            '  const ResolvedDialogTitle = DialogTitle as React.ComponentType<{ children: React.ReactNode }>;',
          ]
        : []),
      '  const tree = (',
      '    <main className="p-6 bg-bg text-fg">',
      '      <h1>Consumer App</h1>',
      '      <section className="ol-glass-regular ol-concentric-parent p-4" data-ol-radius="xl" data-ol-inset="3">',
      '        <div className="ol-concentric-child p-3">',
      '          <ResolvedBtn onClick={() => setOpen(true)}>Open Dialog</ResolvedBtn>',
      '        </div>',
      '      </section>',
      ...classicInlineJsx,
      ...opticalJsxLines,
      ...(dlgFile
        ? [
            '      <ResolvedDialogRoot open={open} onOpenChange={setOpen}>',
            '        <ResolvedDialogContent>',
            '          <ResolvedDialogTitle>Confirmed</ResolvedDialogTitle>',
            '          <p>Strict CSP consumer dialog</p>',
            '        </ResolvedDialogContent>',
            '      </ResolvedDialogRoot>',
          ]
        : ['      {open ? <p>Opened</p> : null}']),
      ...classicOverlayJsx,
      '    </main>',
      '  );',
      ...(hasClassic('toast')
        ? ['  const withToast = <Toaster>{tree}</Toaster>;']
        : ['  const withToast = tree;']),
      ...(hasClassic('tooltip')
        ? ['  const withTooltip = <TooltipProvider>{withToast}</TooltipProvider>;']
        : ['  const withTooltip = withToast;']),
      '  return <ResolvedCsp disableStyleElements={true}>{withTooltip}</ResolvedCsp>;',
      '}',
      "createRoot(document.getElementById('root')!).render(<StrictMode><ConsumerApp /></StrictMode>);",
      '',
    ].join('\n');

    fs.writeFileSync(path.join(appDir, 'src/main.tsx'), appBody);

    let install = await execCmd(
      'pnpm',
      ['install', '--ignore-workspace', '--no-lockfile', '--prefer-offline'],
      { cwd: appDir, timeoutMs: 180000 },
    );
    if (install.code !== 0) {
      install = await execCmd('pnpm', ['install', '--ignore-workspace', '--no-lockfile'], {
        cwd: appDir,
        timeoutMs: 180000,
      });
    }
    if (install.code !== 0) {
      return {
        ok: false,
        step: 'install',
        steps,
        detail: install.stderr || install.stdout,
      };
    }
    steps.install = true;

    const tsc = await execCmd('pnpm', ['exec', 'tsc', '--noEmit'], { cwd: appDir });
    if (tsc.code !== 0) {
      return { ok: false, step: 'tsc', steps, detail: tsc.stdout || tsc.stderr };
    }
    steps.tsc = true;

    const build = await execCmd('pnpm', ['build'], { cwd: appDir });
    if (build.code !== 0) {
      return { ok: false, step: 'vite-build', steps, detail: build.stderr || build.stdout };
    }
    steps.build = true;

    const distOut = path.join(appDir, 'dist');
    const assetsDir = path.join(distOut, 'assets');
    const assetCss = fs.existsSync(assetsDir)
      ? fs.readdirSync(assetsDir).filter((f) => f.endsWith('.css'))
      : [];
    const builtCss = assetCss
      .map((f) => fs.readFileSync(path.join(assetsDir, f), 'utf8'))
      .join('\n');
    steps.cssClean =
      assetCss.length > 0 &&
      !hasLightDark(builtCss) &&
      builtCss.includes('--ol-color-accent-solid');

    if (!verifyBrowser) {
      return {
        ok: fs.existsSync(path.join(distOut, 'index.html')) && steps.cssClean,
        step: 'build',
        steps,
        fetchedCount: fetched.length,
        cssImportsCount: cssImports.length,
        detail: `Fetched ${fetched.length} items, ${cssImports.length} CSS files, tsc + vite build passed, cssClean=${steps.cssClean}`,
      };
    }

    const tokensIndexUrl = `${pathToFileURL(path.join(REPO_ROOT, 'packages/tokens/dist/index.js')).href}?v=${Date.now()}`;
    const tokensApi = await import(tokensIndexUrl);
    const expectedCobaltLight = tokensApi.resolveColorTokens('light', 'cobalt');
    const expectedCobaltDark = tokensApi.resolveColorTokens('dark', 'cobalt');
    const expectedIrisDark = tokensApi.resolveColorTokens('dark', 'iris');

    appSrv = await startCspServer({ rootDir: distOut, spaFallback: true });
    const pwRes = await runPlaywright({
      suite: 'consumer_csp',
      baseUrl: appSrv.url,
      expectDialog: Boolean(dlgFile),
      exerciseOpticalPrimitives: shouldExerciseOptical,
      exerciseAllClassic: hasAllClassic,
      expectedCobaltLight,
      expectedCobaltDark,
      expectedIrisDark,
    });
    steps.browser = Boolean(pwRes.ok);
    return {
      ok: Boolean(pwRes.ok) && steps.cssClean,
      step: 'browser',
      steps,
      fetchedCount: fetched.length,
      cssImportsCount: cssImports.length,
      detail: `${pwRes.checks?.[0]?.detail ?? pwRes.error ?? 'consumer browser check'} (cssClean=${steps.cssClean})`,
      pwRes,
    };
  } finally {
    if (appSrv) await appSrv.close().catch(() => {});
    if (regSrv) await regSrv.close().catch(() => {});
    removeScratchDir(scratch);
  }
}
