import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { BENCHMARK_CSP_HEADER, STRICT_CSP_HEADER, startCspServer } from '../csp-server.mjs';
import {
  BASELINE_TOKEN_KEYS,
  BENCHMARK_ROUTE,
  CLASSIC_SHOWCASE_ROUTES,
  DEFAULT_ACCENT,
  FORBIDDEN_LEGACY_ACCENTS,
  FORBIDDEN_LEGACY_GREEN_RE,
  LOCAL_STORAGE_KEYS,
  MAX_TOKENS_CSS_BYTES,
  MAX_TOKENS_CSS_LINES,
  MIN_TOKENS_COUNT,
  OPTICAL_ACCENTS,
  REQUIRED_REGISTRY_ITEMS,
} from '../lib/constants.mjs';
import {
  checkBeaconBoundary,
  contrastRatio,
  createScratchDir,
  hasLightDark,
  isConcreteColor,
  makeCheck,
  REPO_ROOT,
  removeScratchDir,
  runPlaywright,
  TEAMWORK_TMP_ROOT,
} from '../lib/report.mjs';
import {
  buildTokensBrowserFixture,
  detectWorkspaceTargets,
  isPinnedRegistryDependency,
  runRealConsumerE2E,
  validateRegistryPayload,
} from '../lib/targets.mjs';

function opaqueOver(val, bgHex, colorMod) {
  const m = /^rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)$/.exec(val);
  if (!m) return val;
  const hex = `#${[m[1], m[2], m[3]].map((v) => Number(v).toString(16).padStart(2, '0')).join('')}`;
  return colorMod.composite(hex, Number(m[4]), bgHex);
}

function findUnresolvedDtcgAliases(node, prefix = '') {
  const unresolved = [];
  if (!node || typeof node !== 'object') return unresolved;
  if ('$value' in node) {
    if (typeof node.$value === 'string' && /\{[^}]+\}/.test(node.$value)) {
      unresolved.push(`${prefix}=${node.$value}`);
    }
    return unresolved;
  }
  for (const [k, v] of Object.entries(node)) {
    if (k.startsWith('$')) continue;
    unresolved.push(...findUnresolvedDtcgAliases(v, prefix ? `${prefix}.${k}` : k));
  }
  return unresolved;
}

function rawHttpGet(baseUrl, rawPath) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(baseUrl);
    const req = http.request(
      {
        hostname: parsed.hostname,
        port: Number(parsed.port),
        path: rawPath,
        method: 'GET',
      },
      (res) => {
        res.resume();
        res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers }));
      },
    );
    req.on('error', reject);
    req.end();
  });
}

function collectMarkdownFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  const walk = (cur) => {
    for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
      const p = path.join(cur, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (ent.isFile() && ent.name.endsWith('.md')) out.push(p);
    }
  };
  walk(dir);
  return out;
}

export async function runTier2({
  targetUrl = null,
  distDir = null,
  strictSiblingClean = process.env.STRICT_SIBLING_CLEAN === '1',
} = {}) {
  const started = Date.now();
  const checks = [];
  const missingTargets = [];
  const tokensPkgDir = path.join(REPO_ROOT, 'packages/tokens');
  const tokensDistDir = path.join(tokensPkgDir, 'dist');
  const api = await import(
    `${pathToFileURL(path.join(tokensDistDir, 'index.js')).href}?v=${Date.now()}`
  );
  const colorMod = await import(pathToFileURL(path.join(tokensPkgDir, 'src/color.ts')).href);

  // F1 Boundaries
  const rootPkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  const biomeCfg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'biome.json'), 'utf8'));
  const npmrc = fs.existsSync(path.join(REPO_ROOT, '.npmrc'))
    ? fs.readFileSync(path.join(REPO_ROOT, '.npmrc'), 'utf8')
    : '';
  const workspaceYaml = fs.existsSync(path.join(REPO_ROOT, 'pnpm-workspace.yaml'))
    ? fs.readFileSync(path.join(REPO_ROOT, 'pnpm-workspace.yaml'), 'utf8')
    : '';
  checks.push(
    makeCheck(
      'T2-F1-01',
      'F1',
      'tier2',
      rootPkg.engines?.node === '>=22.20' && rootPkg.packageManager === 'pnpm@10.28.1',
      `engines.node=${rootPkg.engines?.node}, packageManager=${rootPkg.packageManager}`,
    ),
  );
  checks.push(
    makeCheck(
      'T2-F1-02',
      'F1',
      'tier2',
      (biomeCfg.files?.includes ?? []).includes('apps/**') &&
        (biomeCfg.files?.includes ?? []).includes('test/**') &&
        (biomeCfg.files?.includes ?? []).includes('!**/dist'),
      'biome.json includes apps/** & test/** and excludes dist',
    ),
  );
  checks.push(
    makeCheck(
      'T2-F1-03',
      'F1',
      'tier2',
      fs.existsSync(path.join(REPO_ROOT, 'DESIGN.md')) &&
        !fs.existsSync(path.join(REPO_ROOT, 'brand')),
      'Standalone Tact repo has DESIGN.md and cleanly excludes legacy brand/ assets',
    ),
  );
  checks.push(
    makeCheck(
      'T2-F1-04',
      'F1',
      'tier2',
      workspaceYaml.includes('packages/*') &&
        workspaceYaml.includes('apps/*') &&
        npmrc.includes('save-exact=true') &&
        !JSON.stringify(rootPkg).includes('"shadcn"'),
      `workspace packages/apps ok, save-exact=${npmrc.includes('save-exact=true')}`,
    ),
  );

  const mdFiles = [
    ...collectMarkdownFiles(path.join(REPO_ROOT, 'docs')),
    ...['README.md', 'README.zh-CN.md', 'CONTRIBUTING.md', 'AGENTS.md']
      .map((f) => path.join(REPO_ROOT, f))
      .filter((p) => fs.existsSync(p)),
  ];
  const badMd = [];
  for (const mf of mdFiles) {
    const txt = fs.readFileSync(mf, 'utf8');
    if (
      txt.startsWith('\uFEFF') ||
      txt.includes('\uFFFD') ||
      FORBIDDEN_LEGACY_GREEN_RE.test(txt) ||
      /@supports\s*\(\s*corner-shape\s*:\s*squircle\s*\)/i.test(txt)
    ) {
      badMd.push(path.relative(REPO_ROOT, mf));
    }
  }
  checks.push(
    makeCheck(
      'T2-F1-05',
      'F1',
      'tier2',
      mdFiles.length > 0 && badMd.length === 0,
      `Checked ${mdFiles.length} markdown docs for UTF-8, zero legacy green, and zero @supports (corner-shape: squircle) (bad=${JSON.stringify(badMd)})`,
    ),
  );

  // F2 Geometric & Color Math Boundaries
  const extremesOk = ['#000000', '#ffffff', '#808080'].every((seed) =>
    ['light', 'dark'].every((mode) =>
      colorMod
        .scale({ solid: seed, mode, kind: 'neutral' })
        .every((hex) => /^#[0-9a-f]{6}$/i.test(hex)),
    ),
  );
  checks.push(
    makeCheck('T2-F2-01', 'F2', 'tier2', extremesOk, 'Extreme neutral/achromatic scale() valid'),
  );
  const hueWrapOk = ['#ff0000', '#00ff00', '#0000ff', '#ffff00'].every((seed) =>
    ['light', 'dark'].every((mode) => {
      const steps = colorMod.scale({ solid: seed, mode, kind: 'accent' });
      return steps.length === 12 && steps.every((hex) => /^#[0-9a-f]{6}$/i.test(hex));
    }),
  );
  checks.push(
    makeCheck(
      'T2-F2-02',
      'F2',
      'tier2',
      hueWrapOk,
      'Hue-wrap & saturated RGB seed scale() produces valid 12-step hex palettes',
    ),
  );
  const normalRedGreen = colorMod.deltaE('#d62728', '#2ca02c');
  const deutanRedGreen = colorMod.deltaE('#d62728', '#2ca02c', 'deutan');
  checks.push(
    makeCheck(
      'T2-F2-03',
      'F2',
      'tier2',
      normalRedGreen > 30 && deutanRedGreen < 5,
      `Machado CVD deltaE: normal=${normalRedGreen.toFixed(2)} deutan=${deutanRedGreen.toFixed(2)}`,
    ),
  );
  const lightTree = JSON.parse(
    fs.readFileSync(path.join(tokensDistDir, 'tokens.light.json'), 'utf8'),
  );
  const darkTree = JSON.parse(
    fs.readFileSync(path.join(tokensDistDir, 'tokens.dark.json'), 'utf8'),
  );
  const unresolvedLight = findUnresolvedDtcgAliases(lightTree, 'light');
  const unresolvedDark = findUnresolvedDtcgAliases(darkTree, 'dark');
  checks.push(
    makeCheck(
      'T2-F2-04',
      'F2',
      'tier2',
      unresolvedLight.length === 0 && unresolvedDark.length === 0,
      unresolvedLight.length === 0 && unresolvedDark.length === 0
        ? 'Zero unresolved DTCG {alias} strings in light/dark JSON $value fields'
        : [...unresolvedLight, ...unresolvedDark].slice(0, 5).join('; '),
    ),
  );

  // F3 Accent & Contrast Boundaries
  const throwsAsExpected = (fn) => {
    try {
      fn();
      return false;
    } catch {
      return true;
    }
  };
  const protoKeys = ['toString', 'constructor', 'valueOf'];
  const invalidInputsRejected =
    throwsAsExpected(() => api.resolveColorTokens('sepia')) &&
    throwsAsExpected(() => api.resolveColorTokens('light', 'unknown')) &&
    FORBIDDEN_LEGACY_ACCENTS.every((id) =>
      Object.hasOwn(api.ACCENTS ?? {}, id)
        ? false
        : throwsAsExpected(() => api.resolveColorTokens('light', id)),
    ) &&
    protoKeys.every((k) => throwsAsExpected(() => api.resolveColorTokens('light', k)));
  checks.push(
    makeCheck(
      'T2-F3-01',
      'F3',
      'tier2',
      invalidInputsRejected,
      'resolveColorTokens rejects invalid mode, unknown/legacy accents, and Object.prototype keys',
    ),
  );

  const tokensJson = JSON.parse(fs.readFileSync(path.join(tokensDistDir, 'tokens.json'), 'utf8'));
  const badKeys = Object.keys(tokensJson).filter((k) => !/^--ol-[a-z0-9-]+$/.test(k));
  let alphaOk = true;
  let alphaErr = '';
  let uiContrastOk = true;
  let uiContrastErr = '';
  for (const mode of ['light', 'dark']) {
    for (const accentId of OPTICAL_ACCENTS) {
      try {
        const m = api.resolveColorTokens(mode, accentId);
        for (const s of ['shell', 'bg', 'bg-subtle', 'surface', 'surface-overlay']) {
          const bg = opaqueOver(m[`--ol-color-${s}`], m['--ol-color-bg'], colorMod);
          const accentBg = opaqueOver(m['--ol-color-accent-bg'], bg, colorMod);
          const ratio = contrastRatio(m['--ol-color-accent-text'], accentBg, m['--ol-color-bg']);
          if (ratio === null || ratio < 4.5) {
            alphaOk = false;
            alphaErr = `${mode}/${accentId} on ${s}=${ratio?.toFixed(2)}`;
          }

          for (const uiTok of ['border-input', 'icon-subtle', 'focus-ring']) {
            const uiFg = opaqueOver(m[`--ol-color-${uiTok}`], m['--ol-color-bg'], colorMod);
            const uiR = contrastRatio(uiFg, bg, m['--ol-color-bg']);
            if (uiR === null || uiR < 3.0) {
              uiContrastOk = false;
              uiContrastErr = `${mode}/${accentId} ${uiTok} on ${s}=${uiR?.toFixed(2)}`;
            }
          }
        }
      } catch (err) {
        alphaOk = false;
        uiContrastOk = false;
        alphaErr = err instanceof Error ? err.message : String(err);
        uiContrastErr = alphaErr;
      }
    }
  }
  checks.push(
    makeCheck(
      'T2-F3-02',
      'F3',
      'tier2',
      alphaOk,
      alphaOk
        ? 'Translucent accent-bg composited over all 5 surfaces passes >= 4.5 across all 6 accents'
        : alphaErr,
    ),
  );
  checks.push(
    makeCheck(
      'T2-F3-03',
      'F3',
      'tier2',
      uiContrastOk,
      uiContrastOk
        ? 'border-input, icon-subtle, focus-ring >= 3.0 across all 5 surfaces & 6 accents'
        : uiContrastErr,
    ),
  );

  // F4 Material, Rim & Token Boundaries
  const concreteTokensOk = Object.entries(tokensJson).every(
    ([, entry]) =>
      entry &&
      typeof entry.light === 'string' &&
      typeof entry.dark === 'string' &&
      !hasLightDark(entry.light) &&
      !hasLightDark(entry.dark) &&
      (entry.type !== 'color' || (isConcreteColor(entry.light) && isConcreteColor(entry.dark))),
  );
  const missingBaseline = BASELINE_TOKEN_KEYS.filter((k) => !(k in tokensJson));
  checks.push(
    makeCheck(
      'T2-F4-01',
      'F4',
      'tier2',
      Object.keys(tokensJson).length >= MIN_TOKENS_COUNT &&
        missingBaseline.length === 0 &&
        concreteTokensOk,
      `All ${Object.keys(tokensJson).length} (>= ${MIN_TOKENS_COUNT}, missingBaseline=${missingBaseline.length}) TOKENS entries concrete & light-dark()-free`,
    ),
  );
  checks.push(
    makeCheck(
      'T2-F4-02',
      'F4',
      'tier2',
      badKeys.length === 0,
      `All ${Object.keys(tokensJson).length} token keys match /^--ol-[a-z0-9-]+$/`,
    ),
  );
  const tokensCss = fs.readFileSync(path.join(tokensDistDir, 'tokens.css'), 'utf8');
  const tailwindCss = fs.readFileSync(path.join(tokensDistDir, 'tailwind.css'), 'utf8');
  const fontsCss = fs.readFileSync(path.join(tokensDistDir, 'fonts.css'), 'utf8');
  const cleanUtf8 = [tokensCss, tailwindCss, fontsCss].every(
    (s) => !s.startsWith('\uFEFF') && !s.includes('\uFFFD'),
  );
  const tokensBytes = Buffer.byteLength(tokensCss, 'utf8');
  const tokensLines = tokensCss.split(/\r?\n/).length;
  const noScopeMatrix = !/@scope\b/.test(tokensCss);
  checks.push(
    makeCheck(
      'T2-F4-03',
      'F4',
      'tier2',
      cleanUtf8 &&
        tokensCss.includes('@layer ol.tokens {') &&
        noScopeMatrix &&
        tokensBytes <= MAX_TOKENS_CSS_BYTES &&
        tokensLines <= MAX_TOKENS_CSS_LINES,
      `CSS outputs clean UTF-8, @layer ol.tokens, noScope=${noScopeMatrix}, bytes=${tokensBytes}/${MAX_TOKENS_CSS_BYTES}, lines=${tokensLines}/${MAX_TOKENS_CSS_LINES}`,
    ),
  );

  // Browser Tier 2 Token & Registry CSS Boundaries (T2-F3-04, T2-F3-05, T2-F4-04, T2-F5-01, T2-F5-02)
  const tokScratch = createScratchDir('tier2-tokens-');
  let tokSrv = null;
  try {
    buildTokensBrowserFixture(tokScratch);
    tokSrv = await startCspServer({ rootDir: tokScratch, spaFallback: false });
    const expectedByCombo = {};
    for (const accentId of OPTICAL_ACCENTS) {
      for (const mode of ['light', 'dark']) {
        try {
          expectedByCombo[`${mode}:${accentId}`] = api.resolveColorTokens(mode, accentId);
        } catch {
          // Leave missing
        }
      }
    }
    const statusKeys = Object.keys(api.TOKENS ?? {}).filter((k) =>
      /^--ol-color-(success|warning|danger|info)-/.test(k),
    );
    const pwTok = await runPlaywright({
      suite: 'tier1_tokens',
      baseUrl: tokSrv.url,
      accents: OPTICAL_ACCENTS,
      defaultAccent: DEFAULT_ACCENT,
      expectedByCombo,
      statusKeys,
    });
    for (const c of pwTok.checks ?? []) {
      if (c.tier === 'tier2') checks.push(c);
    }
  } finally {
    if (tokSrv) await tokSrv.close().catch(() => {});
    removeScratchDir(tokScratch);
  }

  // Standalone Tact Distribution Boundaries (F8)
  const targets = detectWorkspaceTargets({ targetUrl, distDir });
  const tokCssPath = path.join(REPO_ROOT, 'packages/tokens/dist/tokens.css');
  const tokCssText = fs.existsSync(tokCssPath) ? fs.readFileSync(tokCssPath, 'utf8') : '';
  const distHeadersPath = path.join(targets.showcaseDistDir, '_headers');
  const distRedirectsPath = path.join(targets.showcaseDistDir, '_redirects');
  checks.push(
    makeCheck(
      'T2-F8-01',
      'F8',
      'tier2',
      Boolean(tokCssText) &&
        !hasLightDark(tokCssText) &&
        tokCssText.includes('--ol-surface-canvas') &&
        fs.existsSync(distHeadersPath) &&
        fs.existsSync(distRedirectsPath),
      'Tokens dist clean + Cloudflare Pages _headers/_redirects copied into showcase dist',
    ),
  );

  // T2-F8-02: Atomic HIG 47-spec iron-rule compliance (zero 与/和/及/and/& in filenames, H1, or 唯一职责)
  const higFiles = collectMarkdownFiles(path.join(REPO_ROOT, 'docs/hig'));
  const ironRuleRe = /与|和|及|\band\b|&/i;
  const higViolations = [];
  for (const file of higFiles) {
    const base = path.basename(file, '.md');
    if (ironRuleRe.test(base)) higViolations.push(`file:${base}`);
    const content = fs.readFileSync(file, 'utf8');
    const h1 = content.match(/^#\s+(.+)$/m)?.[1] ?? '';
    if (h1 && ironRuleRe.test(h1)) higViolations.push(`h1:${base}`);
    const dutyMatch = content.match(/^##\s+唯一职责\s*\n+([^\n]+)/m)?.[1] ?? '';
    if (dutyMatch && ironRuleRe.test(dutyMatch)) higViolations.push(`duty:${base}`);
  }
  checks.push(
    makeCheck(
      'T2-F8-02',
      'F8',
      'tier2',
      higFiles.length >= 47 && higViolations.length === 0,
      `Atomic HIG specs=${higFiles.length}, ironRuleViolations=${higViolations.length}`,
    ),
  );

  // T2-F8-03: Cloudflare Pages deployment contract (_headers Strict CSP + CORS, site.yml, smoke.sh)
  const headersRaw = fs.existsSync(distHeadersPath) ? fs.readFileSync(distHeadersPath, 'utf8') : '';
  const siteWorkflowPath = path.join(REPO_ROOT, '.github/workflows/site.yml');
  const siteWorkflowRaw = fs.existsSync(siteWorkflowPath)
    ? fs.readFileSync(siteWorkflowPath, 'utf8')
    : '';
  const smokeScriptPath = path.join(REPO_ROOT, 'apps/showcase/smoke.sh');
  checks.push(
    makeCheck(
      'T2-F8-03',
      'F8',
      'tier2',
      headersRaw.includes("style-src 'self'") &&
        headersRaw.includes('/benchmark') &&
        headersRaw.includes('Access-Control-Allow-Origin: *') &&
        siteWorkflowRaw.includes('tact-site') &&
        fs.existsSync(smokeScriptPath),
      'Cloudflare Pages _headers (Strict CSP + /benchmark + /r/* CORS), site.yml (tact-site), and smoke.sh verified',
    ),
  );

  // F6 Registry & Consumer Boundaries
  const badDeps = [
    'clsx',
    'clsx@^2.1.1',
    'clsx@~2.1.1',
    'clsx@>=2.0.0',
    'clsx@<=2.0.0',
    'clsx@>2.0.0',
    'clsx@<3.0.0',
    'clsx@1.0.0 || 2.0.0',
    'clsx@*',
    'clsx@2.x',
    '@openlinkos/tact-tokens@workspace:*',
    'foo@file:../foo',
    'foo@link:../foo',
    'shadcn',
    'shadcn@2.0.0',
  ];
  const goodDeps = ['clsx@2.1.1', '@base-ui/react@1.3.0', 'lucide-react@0.575.0'];
  const pinNegOk =
    badDeps.every((d) => !isPinnedRegistryDependency(d)) &&
    goodDeps.every((d) => isPinnedRegistryDependency(d));
  checks.push(
    makeCheck(
      'T2-F6-01',
      'F6',
      'tier2',
      pinNegOk,
      `Dependency pinning validator rejects all ${badDeps.length} unpinned/range/shadcn patterns`,
    ),
  );

  if (!targets.registryExists || !targets.registryBuilt) {
    missingTargets.push('packages/registry/dist/r/registry.json');
    checks.push(
      makeCheck('T2-F6-02', 'F6', 'tier2', false, 'Missing packages/registry/dist/r/registry.json'),
    );
  } else {
    const regVal = validateRegistryPayload(targets.registryDistDir, {
      requiredItems: REQUIRED_REGISTRY_ITEMS,
    });
    const pathsSafe = Object.values(regVal.payloads).every((p) =>
      (p.files ?? []).every((f) => {
        const tp = f.target || f.path || '';
        return Boolean(tp) && !tp.startsWith('/') && !tp.split(/[\\/]/).includes('..');
      }),
    );
    let regSrv = null;
    try {
      regSrv = await startCspServer({ rootDir: targets.registryDistDir, spaFallback: false });
      const notFound = await fetch(`${regSrv.url}/r/nonexistent-item.json`);
      const firstItem = regVal.names[0];
      const okItem = await fetch(`${regSrv.url}/r/${firstItem}.json`);
      checks.push(
        makeCheck(
          'T2-F6-02',
          'F6',
          'tier2',
          regVal.ok &&
            regVal.names.length === REQUIRED_REGISTRY_ITEMS.length &&
            pathsSafe &&
            notFound.status === 404 &&
            okItem.status === 200 &&
            (okItem.headers.get('content-type') ?? '').includes('application/json') &&
            okItem.headers.get('content-security-policy') === STRICT_CSP_HEADER,
          `items=${regVal.names.length}/${REQUIRED_REGISTRY_ITEMS.length}, DAG/paths=${regVal.ok && pathsSafe}, unknown 404=${notFound.status}, valid=${okItem.status}`,
        ),
      );
    } finally {
      if (regSrv) await regSrv.close().catch(() => {});
    }

    const primRes = await runRealConsumerE2E({
      registryDistDir: targets.registryDistDir,
      items: [
        'openlinkos-style',
        'utils',
        'csp-provider',
        'theme-bridge',
        'button',
        'badge',
        'status-pill',
        'card',
        'field',
        'tabs',
        'switch',
      ],
      strictTs: true,
      verifyBrowser: false,
      requireDialogComponents: false,
    });
    checks.push(
      makeCheck(
        'T2-F6-03',
        'F6',
        'tier2',
        primRes.ok,
        `Primitive UI subset strict tsc & build: ${primRes.detail}`,
      ),
    );

    const subsetRes = await runRealConsumerE2E({
      registryDistDir: targets.registryDistDir,
      items: ['openlinkos-style', 'utils', 'csp-provider', 'button', 'dialog'],
      strictTs: true,
      verifyBrowser: true,
    });
    const subData = subsetRes.pwRes?.checks?.[0]?.data ?? {};
    checks.push(
      makeCheck(
        'T2-F6-04',
        'F6',
        'tier2',
        Boolean(
          subsetRes.ok &&
            subData.darkOk &&
            subData.dialogOk &&
            subData.dialogClosedOnEscape &&
            subData.concentricOk &&
            subData.styleTags === 0 &&
            subData.cspCount === 0 &&
            subsetRes.steps?.cssClean,
        ),
        `Consumer subset dark+Escape+concentric+CSP: ${subsetRes.detail}`,
      ),
    );
  }

  // F9 Harness Security & Resilience Boundaries
  const secScratch = createScratchDir('tier2-sec-probe-');
  let secSrv = null;
  try {
    const outerSecret = path.join(secScratch, 'secret.txt');
    const pubRoot = path.join(secScratch, 'pub');
    fs.mkdirSync(pubRoot, { recursive: true });
    fs.writeFileSync(outerSecret, 'TOP_SECRET', 'utf8');
    fs.writeFileSync(path.join(pubRoot, 'index.html'), '<!doctype html><html></html>', 'utf8');
    fs.symlinkSync(outerSecret, path.join(pubRoot, 'symlink-secret.txt'));
    secSrv = await startCspServer({ rootDir: pubRoot, spaFallback: true });
    const symRes = await fetch(`${secSrv.url}/symlink-secret.txt`);
    const encTravRes = await rawHttpGet(secSrv.url, '/%2e%2e/secret.txt');
    const rawTravRes = await rawHttpGet(secSrv.url, '/../secret');
    const tsxRes = await fetch(`${secSrv.url}/missing.tsx`);
    const webpRes = await fetch(`${secSrv.url}/missing.webp`);
    const nonJsonReg = await fetch(`${secSrv.url}/r/foo.txt`);
    const postRes = await fetch(`${secSrv.url}/r/registry.json`, { method: 'POST' });
    checks.push(
      makeCheck(
        'T2-F9-01',
        'F9',
        'tier2',
        symRes.status === 403 &&
          encTravRes.status === 403 &&
          rawTravRes.status === 403 &&
          tsxRes.status === 404 &&
          webpRes.status === 404 &&
          nonJsonReg.status === 404 &&
          postRes.status === 405 &&
          (postRes.headers.get('allow') ?? '').includes('GET'),
        `symlink=${symRes.status} encTrav=${encTravRes.status} rawTrav=${rawTravRes.status} tsx=${tsxRes.status} webp=${webpRes.status} r/foo.txt=${nonJsonReg.status} post=${postRes.status}`,
      ),
    );
  } finally {
    if (secSrv) await secSrv.close().catch(() => {});
    removeScratchDir(secScratch);
  }

  const unreachRes = await runPlaywright({
    suite: 'tier2_boundaries',
    baseUrl: 'http://127.0.0.1:1',
  });
  checks.push(
    makeCheck(
      'T2-F9-03',
      'F9',
      'tier2',
      unreachRes.ok === false &&
        typeof unreachRes.error === 'string' &&
        !unreachRes.error.startsWith('Invalid JSON from playwright_driver.py'),
      `Unreachable target emits structured JSON error: ${(unreachRes.error ?? '').slice(0, 100)}`,
    ),
  );

  const cBW = contrastRatio('#ffffff', '#000000');
  const cSame = contrastRatio('#777777', '#777777');
  const cAlpha = contrastRatio('#00000080', '#ffffff');
  let guardThrew = false;
  try {
    removeScratchDir(REPO_ROOT);
  } catch {
    guardThrew = true;
  }
  checks.push(
    makeCheck(
      'T2-F9-04',
      'F9',
      'tier2',
      cBW !== null &&
        Math.abs(cBW - 21) < 0.01 &&
        cSame !== null &&
        Math.abs(cSame - 1) < 0.01 &&
        cAlpha !== null &&
        cAlpha > 3.5 &&
        !isConcreteColor('light-dark(#fff, #000)') &&
        guardThrew &&
        (!fs.existsSync(TEAMWORK_TMP_ROOT) ||
          fs.readdirSync(TEAMWORK_TMP_ROOT).filter((d) => d.startsWith('tier2-sec-probe-'))
            .length === 0),
      `contrastRatio(fff/000)=${cBW?.toFixed(2)} alpha=${cAlpha?.toFixed(2)} removeScratchDirGuard=${guardThrew}`,
    ),
  );

  // Showcase Boundaries (F2-05, F3-06, F4-05, F5-03..05, F6-05, F7-01..06, F10-01..04)
  let showcaseSrv = null;
  let showcaseUrl = targets.targetUrl;
  let showcaseReached = false;
  try {
    if (!showcaseUrl) {
      if (!targets.showcaseBuilt) {
        missingTargets.push('apps/showcase/dist (or --target-url / SHOWCASE_URL)');
        checks.push(
          makeCheck(
            'T2-F7-01',
            'F7',
            'tier2',
            false,
            'Missing apps/showcase/dist and no SHOWCASE_URL',
          ),
        );
      } else {
        showcaseSrv = await startCspServer({
          rootDir: targets.showcaseDistDir,
          spaFallback: true,
          benchmarkRouteCsp: true,
        });
        showcaseUrl = showcaseSrv.url;
      }
    }
    if (showcaseUrl) {
      const expectedByCombo = {};
      for (const accentId of OPTICAL_ACCENTS) {
        for (const mode of ['light', 'dark']) {
          try {
            expectedByCombo[`${mode}:${accentId}`] = api.resolveColorTokens(mode, accentId);
          } catch {
            // Let Python report if missing
          }
        }
      }
      const bRes = await runPlaywright({
        suite: 'tier2_boundaries',
        baseUrl: showcaseUrl,
        accents: OPTICAL_ACCENTS,
        defaultAccent: DEFAULT_ACCENT,
        routes: CLASSIC_SHOWCASE_ROUTES,
        benchmarkRoute: BENCHMARK_ROUTE,
        localStorageKeys: LOCAL_STORAGE_KEYS,
        expectedByCombo,
      });
      if (bRes.error) {
        checks.push(makeCheck('T2-F7-01', 'F7', 'tier2', false, bRes.error));
      } else {
        const bChecks = bRes.checks ?? [];
        showcaseReached = bChecks.length > 0;
        checks.push(...bChecks);
        if (!bRes.ok && bChecks.every((c) => c.passed)) {
          checks.push(
            makeCheck(
              'T2-F10-runtime',
              'F10',
              'tier2',
              false,
              `Showcase boundary runtime errors: csp=${bRes.cspViolations?.length ?? 0} console=${bRes.consoleErrors?.length ?? 0} page=${bRes.pageErrors?.length ?? 0}`,
            ),
          );
        }
      }
    }
  } finally {
    if (showcaseSrv) await showcaseSrv.close().catch(() => {});
  }

  // T2-F9-02: Showcase Vite preview middleware handles malformed URI -> 400 + CSP and POST /r/* -> 405
  if (targets.showcaseBuilt) {
    let previewChild = null;
    try {
      const previewUrl = await new Promise((resolveUrl, rejectUrl) => {
        const child = spawn(
          'pnpm',
          [
            '--filter',
            '@openlinkos/tact-showcase',
            'exec',
            'vite',
            'preview',
            '--host',
            '127.0.0.1',
            '--port',
            '0',
          ],
          { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'] },
        );
        previewChild = child;
        let buf = '';
        const timer = setTimeout(() => {
          rejectUrl(new Error(`Timed out waiting for vite preview URL; output=${buf}`));
        }, 15_000);
        const onData = (chunk) => {
          buf += chunk.toString();
          const m = /http:\/\/127\.0\.0\.1:\d+/.exec(buf);
          if (m) {
            clearTimeout(timer);
            resolveUrl(m[0]);
          }
        };
        child.stdout.on('data', onData);
        child.stderr.on('data', onData);
        child.on('exit', (code) => {
          clearTimeout(timer);
          rejectUrl(new Error(`vite preview exited early (${code}): ${buf}`));
        });
      });

      const badUri1 = await fetch(`${previewUrl}/%E0%A4%A`);
      const badUri2 = await fetch(`${previewUrl}/r/%ZZ.json`);
      const postReg = await fetch(`${previewUrl}/r/registry.json`, { method: 'POST' });
      const rootRes = await fetch(`${previewUrl}/`);
      const bmRes = await fetch(`${previewUrl}${BENCHMARK_ROUTE}`);
      const previewAdvOk =
        badUri1.status === 400 &&
        badUri2.status === 400 &&
        badUri1.headers.get('content-security-policy') === STRICT_CSP_HEADER &&
        badUri2.headers.get('content-security-policy') === STRICT_CSP_HEADER &&
        rootRes.status === 200 &&
        rootRes.headers.get('content-security-policy') === STRICT_CSP_HEADER &&
        bmRes.status === 200 &&
        bmRes.headers.get('content-security-policy') === BENCHMARK_CSP_HEADER &&
        postReg.status === 405;
      checks.push(
        makeCheck(
          'T2-F9-02',
          'F9',
          'tier2',
          previewAdvOk,
          `Showcase preview middleware badUri1=${badUri1.status} badUri2=${badUri2.status} postReg=${postReg.status} rootCsp=${rootRes.headers.get('content-security-policy') === STRICT_CSP_HEADER} benchmarkCsp=${bmRes.headers.get('content-security-policy') === BENCHMARK_CSP_HEADER}`,
        ),
      );
    } catch (err) {
      checks.push(
        makeCheck(
          'T2-F9-02',
          'F9',
          'tier2',
          false,
          `Showcase preview middleware probe error: ${err instanceof Error ? err.message : String(err)}`,
        ),
      );
    } finally {
      if (previewChild && !previewChild.killed) {
        previewChild.kill('SIGTERM');
      }
    }
  } else {
    checks.push(
      makeCheck(
        'T2-F9-02',
        'F9',
        'tier2',
        false,
        'Missing apps/showcase/dist for vite preview probe',
      ),
    );
  }

  // F8-05: No external CDN URLs across built dist trees
  const cdnDirs = [
    path.join(REPO_ROOT, 'packages/tokens/dist'),
    targets.registryBuilt ? targets.registryDistDir : null,
    targets.showcaseBuilt ? targets.showcaseDistDir : null,
  ].filter(Boolean);
  const cdnHits = [];
  const scanCdn = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) scanCdn(p);
      else if (/\.(css|js|html|json)$/i.test(ent.name)) {
        const txt = fs.readFileSync(p, 'utf8');
        if (/fonts\.googleapis\.com|cdn\.jsdelivr\.net|unpkg\.com/i.test(txt)) {
          cdnHits.push(path.relative(REPO_ROOT, p));
        }
      }
    }
  };
  for (const d of cdnDirs) {
    if (fs.existsSync(d)) scanCdn(d);
  }
  checks.push(
    makeCheck(
      'T2-F8-05',
      'F8',
      'tier2',
      cdnHits.length === 0,
      cdnHits.length === 0
        ? `Zero external CDN URLs across ${cdnDirs.length} dist trees`
        : `CDN hits: ${cdnHits.join(', ')}`,
    ),
  );

  // F10-05: beacon boundary, zero .agents, zero git push / npm publish
  const beaconBoundary = await checkBeaconBoundary({ strictSiblingClean });
  const noDotAgents = !fs.existsSync(path.join(REPO_ROOT, '.agents'));
  const noRemotePublish = !/git push|npm publish/.test(JSON.stringify(rootPkg.scripts ?? {}));
  checks.push(
    makeCheck(
      'T2-F10-05',
      'F10',
      'tier2',
      beaconBoundary.ok && noDotAgents && noRemotePublish,
      `${beaconBoundary.detail}, noDotAgents=${noDotAgents}, noRemotePublish=${noRemotePublish}`,
      {
        strictSiblingClean,
        beaconClean: beaconBoundary.beaconClean,
        designBoundaryClean: beaconBoundary.designBoundaryClean,
        externalDirtyCount: beaconBoundary.externalDirtyCount,
      },
    ),
  );

  // T2-F9-05: Tier 2 per-feature coverage threshold check (>= 5 per F1..F10 when M2/M4 reachable)
  const countsByFeature = {};
  for (let i = 1; i <= 10; i += 1) countsByFeature[`F${i}`] = 0;
  for (const c of checks) {
    for (const f of String(c.feature ?? '').split(',')) {
      const trimmed = f.trim();
      if (trimmed in countsByFeature) countsByFeature[trimmed] += 1;
    }
  }
  countsByFeature.F9 += 1; // this check itself
  const underCovered = Object.entries(countsByFeature)
    .filter(([, n]) => n < 5)
    .map(([k, n]) => `${k}:${n}`);
  const targetsPresent = targets.registryBuilt && showcaseReached;
  checks.push(
    makeCheck(
      'T2-F9-05',
      'F9',
      'tier2',
      !targetsPresent || (checks.length >= 50 && underCovered.length === 0),
      `Tier 2 total=${checks.length}, perFeature=${JSON.stringify(countsByFeature)}, underCovered=${JSON.stringify(underCovered)}`,
    ),
  );

  return {
    tier: 'tier2',
    ok: checks.every((c) => c.passed) && missingTargets.length === 0,
    durationMs: Date.now() - started,
    missingTargets,
    checks,
  };
}
