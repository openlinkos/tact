import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { BENCHMARK_CSP_HEADER, STRICT_CSP_HEADER, startCspServer } from '../csp-server.mjs';
import {
  ALPINE_MIST_LIGHT_BG,
  ALPINE_MIST_LIGHT_FG,
  BASELINE_TOKEN_KEYS,
  BENCHMARK_ROUTE,
  CLASSIC_SHOWCASE_ROUTES,
  COSMIC_DARK_BG,
  COSMIC_DARK_FG,
  DEFAULT_ACCENT,
  EXPECTED_DTCG_FILES_COUNT,
  FORBIDDEN_LEGACY_ACCENTS,
  FORBIDDEN_LEGACY_GREEN_RE,
  MAX_TOKENS_CSS_BYTES,
  MAX_TOKENS_CSS_LINES,
  MIN_TOKENS_COUNT,
  OPTICAL_ACCENTS,
  OPTICAL_REGISTRY_ITEMS,
  REGISTRY_ITEMS_COUNT,
  REQUIRED_AXIOM_PATTERNS,
  REQUIRED_OPTICAL_VARS,
  REQUIRED_REGISTRY_CLASSES,
  REQUIRED_REGISTRY_ITEMS,
  REQUIRED_V2_OPTICAL_VARS,
  REQUIRED_V5_HARDWARE_VARS,
  SNOWY_SLATE_DARK_BG,
  SNOWY_SLATE_HEX,
  SNOWY_SLATE_LIGHT_BG,
} from '../lib/constants.mjs';
import {
  checkBeaconBoundary,
  contrastRatio,
  createScratchDir,
  execCmd,
  hasLightDark,
  isConcreteColor,
  makeCheck,
  normalizeHex,
  REPO_ROOT,
  removeScratchDir,
  runPlaywright,
  TEAMWORK_TMP_ROOT,
} from '../lib/report.mjs';
import {
  buildTokensBrowserFixture,
  detectWorkspaceTargets,
  runIsolatedTailwindBuild,
  runRealConsumerE2E,
  validateRegistryPayload,
} from '../lib/targets.mjs';

function hashDirectory(dir) {
  const out = {};
  const walk = (cur) => {
    for (const entry of fs
      .readdirSync(cur, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))) {
      const abs = path.join(cur, entry.name);
      if (entry.isDirectory()) {
        walk(abs);
      } else if (entry.isFile()) {
        const rel = path.relative(dir, abs);
        out[rel] = crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
      }
    }
  };
  walk(dir);
  return out;
}

async function loadTokensApi(distDir) {
  const indexPath = path.join(distDir, 'index.js');
  const indexUrl = `${pathToFileURL(indexPath).href}?v=${Date.now()}`;
  try {
    return await import(indexUrl);
  } catch (err) {
    const required = ['index.js', 'data.js', 'types.js'].map((f) => path.join(distDir, f));
    const allPresent = required.every((f) => {
      try {
        return fs.existsSync(f) && fs.statSync(f).size > 0;
      } catch {
        return false;
      }
    });
    if (!process.env.VITEST || !allPresent) {
      throw err;
    }
    const { execFileSync } = await import('node:child_process');
    const script = [
      "import { pathToFileURL } from 'node:url';",
      'const api = await import(pathToFileURL(process.argv[1]).href);',
      'const combos = {};',
      `const accents = ${JSON.stringify(OPTICAL_ACCENTS)};`,
      'for (const a of accents) {',
      '  if (Object.hasOwn(api.ACCENTS, a)) {',
      "    combos['light:' + a] = api.resolveColorTokens('light', a);",
      "    combos['dark:' + a] = api.resolveColorTokens('dark', a);",
      '  }',
      '}',
      'const out = {',
      '  accents: api.ACCENTS,',
      '  tokenKeys: Object.keys(api.TOKENS),',
      '  tokens: api.TOKENS,',
      "  hasResolve: typeof api.resolveColorTokens === 'function',",
      '  combos,',
      '};',
      'process.stdout.write(JSON.stringify(out));',
    ].join('\n');
    const raw = execFileSync(process.execPath, ['--input-type=module', '-e', script, indexPath], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const parsed = JSON.parse(raw);
    return {
      ACCENTS: parsed.accents ?? {},
      TOKENS: parsed.tokens ?? {},
      resolveColorTokens: parsed.hasResolve
        ? (mode, accentId = DEFAULT_ACCENT) => {
            const hit = parsed.combos?.[`${mode}:${accentId}`];
            if (!hit) {
              throw new Error(`Unknown accent "${String(accentId)}" or mode "${String(mode)}"`);
            }
            return hit;
          }
        : null,
    };
  }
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

export async function runTier1FastChecks({ skipFullOverridden = false } = {}) {
  const checks = [];
  const tokensPkgDir = path.join(REPO_ROOT, 'packages/tokens');
  const distDir = path.join(tokensPkgDir, 'dist');
  const rootPkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  const tokensPkg = JSON.parse(fs.readFileSync(path.join(tokensPkgDir, 'package.json'), 'utf8'));

  if (!skipFullOverridden) {
    const nodeMajor = Number(process.versions.node.split('.')[0]);
    const nodeMinor = Number(process.versions.node.split('.')[1]);
    checks.push(
      makeCheck(
        'T1-F1-01-static',
        'F1',
        'tier1',
        (nodeMajor > 22 || (nodeMajor === 22 && nodeMinor >= 20)) &&
          String(rootPkg.packageManager ?? '').startsWith('pnpm@10.28'),
        `node=${process.versions.node} packageManager=${rootPkg.packageManager}`,
      ),
    );
  }

  // T1-F2-01: Parse all 10 DTCG JSON files (including material.tokens.json)
  const dtcgDir = path.join(tokensPkgDir, 'tokens');
  const dtcgFiles = fs.existsSync(dtcgDir)
    ? fs.readdirSync(dtcgDir).filter((f) => f.endsWith('.tokens.json'))
    : [];
  const hasMaterialTokens = dtcgFiles.includes('material.tokens.json');
  const countLeaves = (obj) => {
    let n = 0;
    for (const [k, v] of Object.entries(obj)) {
      if (k.startsWith('$') || !v || typeof v !== 'object') continue;
      if ('$value' in v) n += 1;
      else n += countLeaves(v);
    }
    return n;
  };
  let leafTotal = 0;
  for (const f of dtcgFiles) {
    const parsed = JSON.parse(fs.readFileSync(path.join(dtcgDir, f), 'utf8'));
    leafTotal += countLeaves(parsed);
  }
  checks.push(
    makeCheck(
      'T1-F2-01',
      'F2',
      'tier1',
      dtcgFiles.length === EXPECTED_DTCG_FILES_COUNT && hasMaterialTokens && leafTotal > 182,
      `DTCG files=${dtcgFiles.length} (expected ${EXPECTED_DTCG_FILES_COUNT}), material.tokens.json=${hasMaterialTokens}, leafTokens=${leafTotal}`,
    ),
  );

  // T1-F2-02 & T1-F2-03: dist/tokens.json, tokens.light.json, tokens.dark.json
  const tokensJson = JSON.parse(fs.readFileSync(path.join(distDir, 'tokens.json'), 'utf8'));
  const lightTree = JSON.parse(fs.readFileSync(path.join(distDir, 'tokens.light.json'), 'utf8'));
  const darkTree = JSON.parse(fs.readFileSync(path.join(distDir, 'tokens.dark.json'), 'utf8'));
  const tokenKeys = Object.keys(tokensJson);
  const missingBaselineKeys = BASELINE_TOKEN_KEYS.filter((k) => !(k in tokensJson));
  checks.push(
    makeCheck(
      'T1-F2-02',
      'F2',
      'tier1',
      tokenKeys.length >= MIN_TOKENS_COUNT &&
        missingBaselineKeys.length === 0 &&
        tokenKeys.every((k) => {
          const e = tokensJson[k];
          return (
            e &&
            typeof e.type === 'string' &&
            typeof e.light === 'string' &&
            typeof e.dark === 'string' &&
            !hasLightDark(e.light) &&
            !hasLightDark(e.dark)
          );
        }),
      `TOKENS entries=${tokenKeys.length} (min ${MIN_TOKENS_COUNT}, missingBaseline=${missingBaselineKeys.length})`,
    ),
  );
  checks.push(
    makeCheck(
      'T1-F2-03',
      'F2',
      'tier1',
      Boolean(lightTree?.color?.accent?.solid?.$value && darkTree?.color?.accent?.solid?.$value),
      `light solid=${lightTree?.color?.accent?.solid?.$value} dark solid=${darkTree?.color?.accent?.solid?.$value}`,
    ),
  );

  // T1-F3-01 & T1-F3-02: 6 optical accents, cobalt default, Cosmic Dark / Alpine Mist Light (concurrent-safe in fast mode)
  const api = await loadTokensApi(distDir);
  const tokensCss = fs.readFileSync(path.join(distDir, 'tokens.css'), 'utf8');
  const tailwindCss = fs.readFileSync(path.join(distDir, 'tailwind.css'), 'utf8');
  const fontsCss = fs.readFileSync(path.join(distDir, 'fonts.css'), 'utf8');

  const accentKeys = Object.keys(api.ACCENTS ?? {});
  const exactOpticalAccents =
    accentKeys.length === OPTICAL_ACCENTS.length &&
    OPTICAL_ACCENTS.every((id) => accentKeys.includes(id));
  const noLegacyAccents = FORBIDDEN_LEGACY_ACCENTS.every(
    (id) => !accentKeys.includes(id) && !tokensCss.includes(`[data-accent="${id}"]`),
  );
  let cobaltContrastOk = false;
  let cobaltLightSolid = '';
  let cobaltContrastVal = null;
  try {
    if (typeof api.resolveColorTokens === 'function' && accentKeys.includes(DEFAULT_ACCENT)) {
      const resolvedCobalt = api.resolveColorTokens('light', DEFAULT_ACCENT);
      cobaltLightSolid = resolvedCobalt?.['--ol-color-accent-solid'] ?? '';
      const cobaltOnSolid = resolvedCobalt?.['--ol-color-accent-on-solid'] ?? '#ffffff';
      const cobaltLightBg = resolvedCobalt?.['--ol-color-bg'] ?? '#ffffff';
      cobaltContrastVal = contrastRatio(cobaltOnSolid, cobaltLightSolid, cobaltLightBg);
      cobaltContrastOk =
        isConcreteColor(cobaltLightSolid) && cobaltContrastVal !== null && cobaltContrastVal >= 4.5;
    }
  } catch {
    cobaltContrastOk = false;
  }
  checks.push(
    makeCheck(
      'T1-F3-01',
      'F3',
      'tier1',
      exactOpticalAccents && noLegacyAccents && cobaltContrastOk,
      `ACCENTS=${JSON.stringify(accentKeys)}, noLegacy=${noLegacyAccents}, cobaltLight=${cobaltLightSolid}, contrast=${cobaltContrastVal?.toFixed(2) ?? 'null'}`,
    ),
  );

  const definedVars = new Set([...tokensCss.matchAll(/(--ol-[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  const palettePath = path.join(dtcgDir, 'palette.tokens.json');
  const paletteText = fs.existsSync(palettePath) ? fs.readFileSync(palettePath, 'utf8') : '';
  const hasSnowySlate =
    paletteText.toLowerCase().includes(SNOWY_SLATE_HEX) ||
    tokensCss.toLowerCase().includes(SNOWY_SLATE_HEX) ||
    JSON.stringify(tokensJson).toLowerCase().includes(SNOWY_SLATE_HEX);
  const bgLightHex = normalizeHex(tokensJson['--ol-color-bg']?.light ?? '');
  const bgDarkHex = normalizeHex(tokensJson['--ol-color-bg']?.dark ?? '');
  const fgLightHex = normalizeHex(tokensJson['--ol-color-fg']?.light ?? '');
  const fgDarkHex = normalizeHex(tokensJson['--ol-color-fg']?.dark ?? '');
  const isV2Tokens = bgLightHex === ALPINE_MIST_LIGHT_BG || process.env.E2E_STRICT_V2 === '1';
  const tokensCssBytes = Buffer.byteLength(tokensCss, 'utf8');
  const tokensCssLines = tokensCss.split(/\r?\n/).length;
  const noScopeMatrix = !/@scope\b/.test(tokensCss);
  const missingV2Vars = REQUIRED_V2_OPTICAL_VARS.filter(
    (v) => !definedVars.has(v) && !(v in tokensJson),
  );
  const missingV5Vars = REQUIRED_V5_HARDWARE_VARS.filter(
    (v) => !definedVars.has(v) && !(v in tokensJson),
  );
  const isAchromaticHex = (hex) => /^#([0-9a-f]{2})\1\1$/i.test(hex || '');
  const fastSubstrateOk = isV2Tokens
    ? bgLightHex === ALPINE_MIST_LIGHT_BG &&
      fgLightHex === ALPINE_MIST_LIGHT_FG &&
      bgDarkHex === COSMIC_DARK_BG &&
      fgDarkHex === COSMIC_DARK_FG &&
      isAchromaticHex(bgLightHex) &&
      isAchromaticHex(bgDarkHex) &&
      noScopeMatrix &&
      tokensCssBytes <= MAX_TOKENS_CSS_BYTES &&
      tokensCssLines <= MAX_TOKENS_CSS_LINES &&
      missingV2Vars.length === 0 &&
      missingV5Vars.length === 0
    : hasSnowySlate && bgLightHex === SNOWY_SLATE_LIGHT_BG && bgDarkHex === SNOWY_SLATE_DARK_BG;
  checks.push(
    makeCheck(
      'T1-F3-02',
      'F3',
      'tier1',
      fastSubstrateOk,
      isV2Tokens
        ? `v5 pure-carbon/ceramic light=${bgLightHex}/${fgLightHex} (${ALPINE_MIST_LIGHT_BG}/${ALPINE_MIST_LIGHT_FG}) dark=${bgDarkHex}/${fgDarkHex} (${COSMIC_DARK_BG}/${COSMIC_DARK_FG}) bytes=${tokensCssBytes} lines=${tokensCssLines} noScope=${noScopeMatrix} missingV2Vars=${JSON.stringify(missingV2Vars)} missingV5Vars=${JSON.stringify(missingV5Vars)}`
        : `pre-M1 transition Snowy Slate (${SNOWY_SLATE_HEX})=${hasSnowySlate}, lightBg=${bgLightHex}, darkBg=${bgDarkHex}`,
    ),
  );

  // T1-F4-01: Zero light-dark(), all REQUIRED_OPTICAL_VARS defined, zero dangling var(--ol-*)
  const missingOpticalVars = REQUIRED_OPTICAL_VARS.filter(
    (v) => !definedVars.has(v) && !(v in tokensJson),
  );
  const dangling = [];
  for (const css of [tokensCss, tailwindCss]) {
    for (const m of css.matchAll(/var\((--ol-[a-z0-9-]+)\s*([,)])/g)) {
      if (m[2] !== ',' && !definedVars.has(m[1])) {
        dangling.push(m[1]);
      }
    }
  }
  const instantVal = tokensJson['--ol-duration-instant']?.light ?? '';
  const frameVal = tokensJson['--ol-radius-frame']?.light ?? '';
  checks.push(
    makeCheck(
      'T1-F4-01',
      'F4',
      'tier1',
      !hasLightDark(tokensCss) &&
        !hasLightDark(tailwindCss) &&
        missingOpticalVars.length === 0 &&
        dangling.length === 0 &&
        instantVal === '80ms' &&
        (frameVal === '1.25rem' || frameVal === '20px'),
      `zeroLightDark=${!hasLightDark(tokensCss) && !hasLightDark(tailwindCss)}, missingOptical=${JSON.stringify(missingOpticalVars)}, dangling=${dangling.length}, instant=${instantVal}, frame=${frameVal}`,
    ),
  );

  // T1-F4-02-static: ESM/TS exports + zero node:* imports
  const indexJs = fs.readFileSync(path.join(distDir, 'index.js'), 'utf8');
  const dataJs = fs.readFileSync(path.join(distDir, 'data.js'), 'utf8');
  const dtsExists = fs.existsSync(path.join(distDir, 'index.d.ts'));
  const zeroNodeImports = !/from\s+['"]node:/.test(indexJs) && !/from\s+['"]node:/.test(dataJs);
  let resolveDarkOk = false;
  try {
    if (typeof api.resolveColorTokens === 'function' && accentKeys.includes(DEFAULT_ACCENT)) {
      const dk = api.resolveColorTokens('dark', DEFAULT_ACCENT);
      resolveDarkOk = Boolean(dk?.['--ol-color-bg'] && dk?.['--ol-color-accent-solid']);
    }
  } catch {
    resolveDarkOk = false;
  }
  const exportsOk =
    Object.keys(api.TOKENS ?? {}).length > 182 &&
    typeof api.resolveColorTokens === 'function' &&
    dtsExists &&
    Boolean(tokensPkg.exports?.['./tokens.css']) &&
    Boolean(tokensPkg.exports?.['./tailwind.css']) &&
    Boolean(tokensPkg.exports?.['./fonts.css']);
  if (!skipFullOverridden) {
    checks.push(
      makeCheck(
        'T1-F4-02-static',
        'F4',
        'tier1',
        exportsOk && zeroNodeImports && resolveDarkOk,
        `exportsOk=${exportsOk}, zeroNodeImports=${zeroNodeImports}, resolveDarkCobalt=${resolveDarkOk}, dts=${dtsExists}`,
      ),
    );
  }

  // T1-F5-01-static: Geist woff2 headers & reduced-transparency / reduced-motion media rules
  if (!skipFullOverridden) {
    const geistOk = ['Geist-Variable.woff2', 'GeistMono-Variable.woff2'].every((f) => {
      const p = path.join(distDir, 'fonts', f);
      return fs.existsSync(p) && fs.readFileSync(p).subarray(0, 4).toString('latin1') === 'wOF2';
    });
    const regCssPath = path.join(REPO_ROOT, 'packages/registry/src/styles/openlinkos.css');
    const regCss = fs.existsSync(regCssPath) ? fs.readFileSync(regCssPath, 'utf8') : '';
    const hasReducedTransp = /prefers-reduced-transparency\s*:\s*reduce/.test(tokensCss);
    const hasReducedMotion = /prefers-reduced-motion\s*:\s*reduce/.test(`${tokensCss}\n${regCss}`);
    checks.push(
      makeCheck(
        'T1-F5-01-static',
        'F5',
        'tier1',
        geistOk &&
          fontsCss.includes('font-family: "Geist ZH";') &&
          hasReducedTransp &&
          hasReducedMotion,
        `woff2=${geistOk}, reducedTransparency=${hasReducedTransp}, reducedMotion=${hasReducedMotion}`,
      ),
    );
  }

  // T1-F9-01: Opaque-box selector & legacy string discipline across ALL test/e2e files
  const e2eFiles = [
    path.join(REPO_ROOT, 'test/e2e/playwright_driver.py'),
    path.join(REPO_ROOT, 'test/e2e/csp-server.mjs'),
    path.join(REPO_ROOT, 'test/e2e/lib/constants.mjs'),
    path.join(REPO_ROOT, 'test/e2e/lib/report.mjs'),
    path.join(REPO_ROOT, 'test/e2e/lib/targets.mjs'),
    path.join(REPO_ROOT, 'test/e2e/tiers/self-test.mjs'),
    path.join(REPO_ROOT, 'test/e2e/tiers/tier1.mjs'),
    path.join(REPO_ROOT, 'test/e2e/tiers/tier2.mjs'),
    path.join(REPO_ROOT, 'test/e2e/tiers/tier3.mjs'),
    path.join(REPO_ROOT, 'test/e2e/tiers/tier4.mjs'),
  ].filter((p) => fs.existsSync(p));
  const forbiddenSelectors = new RegExp(
    [
      `\\.${'bg-accent-solid'}`,
      `\\.${'px-4'}`,
      `${'apps/showcase'}/${'src/'}`,
      `#${'auth-password'}`,
      `#${'auth-otp'}`,
      `ol_mir_${'live_'}`,
      `LinkOS Mirrors ${'Sync Key'}`,
      `Origin SSH ${'CA'}`,
    ].join('|'),
  );
  const leaked = e2eFiles.filter((p) => forbiddenSelectors.test(fs.readFileSync(p, 'utf8')));
  checks.push(
    makeCheck(
      'T1-F9-01',
      'F9',
      'tier1',
      leaked.length === 0,
      leaked.length === 0
        ? `Opaque-box discipline clean across ${e2eFiles.length} E2E files`
        : `Leaked forbidden internal selectors/strings in: ${leaked.join(', ')}`,
    ),
  );

  if (!skipFullOverridden) {
    checks.push(
      makeCheck(
        'T1-F10-01-static',
        'F10',
        'tier1',
        !fs.existsSync(path.join(REPO_ROOT, '.agents')),
        '.agents absent from design workspace root',
      ),
    );
  }

  return checks;
}

export async function runTier1({
  scope = 'all',
  targetUrl = null,
  distDir = null,
  includeLintAndTests = true,
  strictSiblingClean = process.env.STRICT_SIBLING_CLEAN === '1',
} = {}) {
  const started = Date.now();
  const checks = [];
  const missingTargets = [];
  const tokensPkgDir = path.join(REPO_ROOT, 'packages/tokens');
  const tokensDistDir = path.join(tokensPkgDir, 'dist');
  const api = await loadTokensApi(tokensDistDir);
  const colorMod = await import(pathToFileURL(path.join(tokensPkgDir, 'src/color.ts')).href);

  // Include fast static checks
  const fast = await runTier1FastChecks({ skipFullOverridden: true });
  checks.push(...fast);

  // F1: Toolchain & Optical Research Synthesis Docs
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  const nodeMinor = Number(process.versions.node.split('.')[1]);
  const rootPkgObj = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
  const pnpmVer = await execCmd('pnpm', ['--version']);
  const lsRes = await execCmd('pnpm', ['ls', '-r', '--depth', '-1']);
  checks.push(
    makeCheck(
      'T1-F1-01',
      'F1',
      'tier1',
      (nodeMajor > 22 || (nodeMajor === 22 && nodeMinor >= 20)) &&
        String(rootPkgObj.packageManager ?? '').startsWith('pnpm@10.28') &&
        pnpmVer.code === 0 &&
        pnpmVer.stdout.trim().startsWith('10.28'),
      `node=${process.versions.node}, pnpm=${pnpmVer.stdout.trim()}`,
    ),
  );
  checks.push(
    makeCheck(
      'T1-F1-02',
      'F1',
      'tier1',
      lsRes.code === 0 && lsRes.stdout.includes('@openlinkos/tact-tokens'),
      `pnpm ls -r exited ${lsRes.code}`,
    ),
  );

  const docsDir = path.join(REPO_ROOT, 'docs');
  const docFiles = collectMarkdownFiles(docsDir);
  const docCorpus = docFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const methEnPath = path.join(docsDir, 'methodology/optical-design-methodology.md');
  const methZhPath = path.join(docsDir, 'methodology/optical-design-methodology.zh-CN.md');
  const methEnText = fs.existsSync(methEnPath) ? fs.readFileSync(methEnPath, 'utf8') : '';
  const methZhText = fs.existsSync(methZhPath) ? fs.readFileSync(methZhPath, 'utf8') : '';
  const missingEnAxioms = REQUIRED_AXIOM_PATTERNS.filter((a) => !a.en.test(methEnText)).map(
    (a) => a.id,
  );
  const missingZhAxioms = REQUIRED_AXIOM_PATTERNS.filter((a) => !a.zh.test(methZhText)).map(
    (a) => a.id,
  );
  const hasAppleSynthesis =
    docFiles.length > 0 &&
    /Liquid Glass/i.test(docCorpus) &&
    /ConcentricRectangle|concentric/i.test(docCorpus) &&
    Boolean(methEnText) &&
    missingEnAxioms.length === 0;
  const hasHarmonySynthesis =
    docFiles.length > 0 &&
    /HarmonyOS/i.test(docCorpus) &&
    /(Spatial Illumination|空间光照|BlurStyle|模糊)/i.test(docCorpus) &&
    Boolean(methZhText) &&
    missingZhAxioms.length === 0;
  const noStaleGreenInDocs =
    docFiles.length > 0 &&
    !FORBIDDEN_LEGACY_GREEN_RE.test(docCorpus) &&
    !/\bTODO\s*:|<!--\s*TODO/i.test(docCorpus) &&
    !/@supports\s*\(\s*corner-shape\s*:\s*squircle\s*\)/i.test(docCorpus);
  checks.push(
    makeCheck(
      'T1-F1-03',
      'F1',
      'tier1',
      hasAppleSynthesis,
      `docs/ (${docFiles.length} md) EN 10 Axioms missing=${JSON.stringify(missingEnAxioms)}`,
    ),
  );
  checks.push(
    makeCheck(
      'T1-F1-04',
      'F1',
      'tier1',
      hasHarmonySynthesis,
      `docs/ (${docFiles.length} md) ZH 10 Axioms missing=${JSON.stringify(missingZhAxioms)}`,
    ),
  );
  if (includeLintAndTests) {
    const lintRes = await execCmd('pnpm', ['lint']);
    const typecheckRes = await execCmd('pnpm', ['typecheck']);
    checks.push(
      makeCheck(
        'T1-F1-05',
        'F1',
        'tier1',
        noStaleGreenInDocs && lintRes.code === 0 && typecheckRes.code === 0,
        `docsClean=${noStaleGreenInDocs}, pnpm lint=${lintRes.code}, typecheck=${typecheckRes.code}`,
      ),
    );
  } else {
    checks.push(
      makeCheck(
        'T1-F1-05',
        'F1',
        'tier1',
        noStaleGreenInDocs,
        `docs/ clean UTF-8 without legacy green, TODO, or @supports (corner-shape: squircle)=${noStaleGreenInDocs}`,
      ),
    );
  }

  // F2 remaining: T1-F2-04 (scale OKLCH L curve + pack --dry-run)
  const radixLightL = [
    '#fdfdfe',
    '#f7f9ff',
    '#edf2fe',
    '#e1e9ff',
    '#d2deff',
    '#c1d0ff',
    '#abbdf9',
    '#8da4ef',
    '#3e63dd',
    '#3358d4',
    '#3a5bc7',
    '#1f2d5c',
  ].map((h) => colorMod.hexToOklch(h).l);
  const ourLight = colorMod.scale({ solid: '#3e63dd', mode: 'light', kind: 'accent' });
  const maxLDelta = Math.max(
    ...ourLight.map((h, i) => Math.abs(colorMod.hexToOklch(h).l - radixLightL[i])),
  );
  const packDry = await execCmd('pnpm', [
    '--filter',
    '@openlinkos/tact-tokens',
    'pack',
    '--dry-run',
  ]);
  checks.push(
    makeCheck(
      'T1-F2-04',
      'F2',
      'tier1',
      maxLDelta < 0.025 &&
        packDry.code === 0 &&
        packDry.stdout.includes('dist/tokens.css') &&
        !packDry.stdout.includes('src/'),
      `scale() max OKLCH L delta vs Radix=${maxLDelta.toFixed(4)}, pack --dry-run exit=${packDry.code}`,
    ),
  );

  // F3: T1-F3-03 Machado CVD deltaE across all 12 (mode × optical accent) combos
  let cvdOk = true;
  let cvdErr = '';
  for (const accentId of OPTICAL_ACCENTS) {
    for (const mode of ['light', 'dark']) {
      try {
        const map = api.resolveColorTokens(mode, accentId);
        const series = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => map[`--ol-color-series-${n}`]);
        if (series.some((s) => !s)) {
          cvdOk = false;
          cvdErr = `${mode}/${accentId} missing series token`;
          break;
        }
        for (let i = 0; i < 7; i += 1) {
          if (colorMod.deltaE(series[i], series[i + 1]) < 15) {
            cvdOk = false;
            cvdErr = `${mode}/${accentId} normal ${i + 1}-${i + 2}`;
          }
          for (const v of ['protan', 'deutan']) {
            if (colorMod.deltaE(series[i], series[i + 1], v) < 8) {
              cvdOk = false;
              cvdErr = `${mode}/${accentId} ${v} ${i + 1}-${i + 2}`;
            }
          }
        }
        for (let j = 1; j < 8; j += 1) {
          if (colorMod.deltaE(series[0], series[j]) < 15) {
            cvdOk = false;
            cvdErr = `${mode}/${accentId} 1-${j + 1}`;
          }
        }
      } catch (err) {
        cvdOk = false;
        cvdErr = err instanceof Error ? err.message : String(err);
      }
    }
  }
  checks.push(
    makeCheck(
      'T1-F3-03',
      'F3',
      'tier1',
      cvdOk,
      cvdOk ? 'Machado CVD deltaE passes for all 12 optical (mode × accent) combos' : cvdErr,
    ),
  );

  // F4: T1-F4-02 (deterministic build + exports) & T1-F4-03 (isolated Tailwind v4 build)
  const indexJs = fs.readFileSync(path.join(tokensDistDir, 'index.js'), 'utf8');
  const dataJs = fs.readFileSync(path.join(tokensDistDir, 'data.js'), 'utf8');
  const zeroNodeImports = !/from\s+['"]node:/.test(indexJs) && !/from\s+['"]node:/.test(dataJs);
  const build1 = await execCmd('pnpm', ['--filter', '@openlinkos/tact-tokens', 'build']);
  const hashes1 = hashDirectory(tokensDistDir);
  const build2 = await execCmd('pnpm', ['--filter', '@openlinkos/tact-tokens', 'build']);
  const hashes2 = hashDirectory(tokensDistDir);
  const detOk =
    build1.code === 0 && build2.code === 0 && JSON.stringify(hashes1) === JSON.stringify(hashes2);
  let tokTestExit = 0;
  if (includeLintAndTests) {
    tokTestExit = (
      await execCmd('pnpm', ['exec', 'vitest', 'run', 'packages/tokens/test/tokens.test.ts'])
    ).code;
  }
  checks.push(
    makeCheck(
      'T1-F4-02',
      'F4',
      'tier1',
      zeroNodeImports && detOk && tokTestExit === 0,
      `zeroNode=${zeroNodeImports}, deterministicSHA256=${detOk} (${Object.keys(hashes1).length} files), tokens.test=${tokTestExit}`,
    ),
  );

  const twBuild = await runIsolatedTailwindBuild();
  checks.push(makeCheck('T1-F4-03', 'F4', 'tier1', twBuild.ok, twBuild.detail));

  // T1-F2-06: Strict v2 slimmed tokens.css, zero @scope matrix, Cosmic Dark / Alpine Mist Light, v2 optical vars
  const fullTokensCss = fs.readFileSync(path.join(tokensDistDir, 'tokens.css'), 'utf8');
  const fullTokensJson = JSON.parse(
    fs.readFileSync(path.join(tokensDistDir, 'tokens.json'), 'utf8'),
  );
  const fullDefinedVars = new Set(
    [...fullTokensCss.matchAll(/(--ol-[a-z0-9-]+)\s*:/g)].map((m) => m[1]),
  );
  const fullBytes = Buffer.byteLength(fullTokensCss, 'utf8');
  const fullLines = fullTokensCss.split(/\r?\n/).length;
  const v2BgLight = normalizeHex(fullTokensJson['--ol-color-bg']?.light ?? '');
  const v2FgLight = normalizeHex(fullTokensJson['--ol-color-fg']?.light ?? '');
  const v2BgDark = normalizeHex(fullTokensJson['--ol-color-bg']?.dark ?? '');
  const v2FgDark = normalizeHex(fullTokensJson['--ol-color-fg']?.dark ?? '');
  const v2MissingVars = REQUIRED_V2_OPTICAL_VARS.filter(
    (v) => !fullDefinedVars.has(v) && !(v in fullTokensJson),
  );
  const v5MissingVars = REQUIRED_V5_HARDWARE_VARS.filter(
    (v) => !fullDefinedVars.has(v) && !(v in fullTokensJson),
  );
  const v2MissingBaseline = BASELINE_TOKEN_KEYS.filter((k) => !(k in fullTokensJson));
  const hasStandardCascade =
    fullTokensCss.includes(':root') &&
    fullTokensCss.includes('prefers-color-scheme: dark') &&
    fullTokensCss.includes('.dark') &&
    fullTokensCss.includes('[data-accent="cobalt"]');
  checks.push(
    makeCheck(
      'T1-F2-06',
      'F2',
      'tier1',
      fullBytes <= MAX_TOKENS_CSS_BYTES &&
        fullLines <= MAX_TOKENS_CSS_LINES &&
        !/@scope\b/.test(fullTokensCss) &&
        hasStandardCascade &&
        v2BgLight === ALPINE_MIST_LIGHT_BG &&
        v2FgLight === ALPINE_MIST_LIGHT_FG &&
        v2BgDark === COSMIC_DARK_BG &&
        v2FgDark === COSMIC_DARK_FG &&
        v2MissingVars.length === 0 &&
        v5MissingVars.length === 0 &&
        v2MissingBaseline.length === 0,
      `tokens.css bytes=${fullBytes}/${MAX_TOKENS_CSS_BYTES} lines=${fullLines}/${MAX_TOKENS_CSS_LINES} noScope=${!/@scope\b/.test(fullTokensCss)} light=${v2BgLight}/${v2FgLight} dark=${v2BgDark}/${v2FgDark} missingV2=${JSON.stringify(v2MissingVars)} missingV5=${JSON.stringify(v5MissingVars)} missingBaseline=${v2MissingBaseline.length}`,
    ),
  );

  // F3, F4, F5 Chromium checks (`tier1_tokens`)
  const tokScratch = createScratchDir('tier1-tokens-');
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
          // Leave missing so Python reports mismatch cleanly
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
      requiredOpticalVars: REQUIRED_OPTICAL_VARS,
    });
    if (pwTok.error) {
      checks.push(makeCheck('T1-F3-04', 'F3', 'tier1', false, pwTok.error));
    } else {
      for (const c of pwTok.checks ?? []) {
        if (c.tier === 'tier1') checks.push(c);
      }
    }
  } finally {
    if (tokSrv) await tokSrv.close().catch(() => {});
    removeScratchDir(tokScratch);
  }

  // F9 & F10 harness & cleanliness checks
  const srvScratch = createScratchDir('tier1-csp-probe-');
  let probeSrv = null;
  try {
    fs.writeFileSync(path.join(srvScratch, 'index.html'), '<!doctype html><html></html>');
    probeSrv = await startCspServer({
      rootDir: srvScratch,
      spaFallback: true,
      benchmarkRouteCsp: true,
    });
    const routeChecks = await Promise.all(
      CLASSIC_SHOWCASE_ROUTES.map(async (rt) => {
        const res = await fetch(`${probeSrv.url}${rt}`);
        return (
          res.status === 200 && res.headers.get('content-security-policy') === STRICT_CSP_HEADER
        );
      }),
    );
    const bmRes = await fetch(`${probeSrv.url}${BENCHMARK_ROUTE}`);
    const bmOk =
      bmRes.status === 200 && bmRes.headers.get('content-security-policy') === BENCHMARK_CSP_HEADER;
    const missR = await fetch(`${probeSrv.url}/r/missing.json`);
    const missTsx = await fetch(`${probeSrv.url}/missing.tsx`);
    checks.push(
      makeCheck(
        'T1-F9-02',
        'F9',
        'tier1',
        routeChecks.every(Boolean) && bmOk && missR.status === 404 && missTsx.status === 404,
        `5 classic SPA routes CSP+200=${routeChecks.every(Boolean)}, /benchmark CSP=${bmOk}, /r/missing=${missR.status}, /missing.tsx=${missTsx.status}`,
      ),
    );
  } finally {
    if (probeSrv) await probeSrv.close().catch(() => {});
    removeScratchDir(srvScratch);
  }

  const drvCheck = await runPlaywright({ suite: 'unknown_probe_suite' });
  checks.push(
    makeCheck(
      'T1-F9-03',
      'F9',
      'tier1',
      drvCheck.ok === false && typeof drvCheck.error === 'string' && drvCheck.error.length > 0,
      `playwright_driver.py structured error JSON ok=${drvCheck.ok === false}`,
    ),
  );

  const leftovers = fs.existsSync(TEAMWORK_TMP_ROOT)
    ? fs
        .readdirSync(TEAMWORK_TMP_ROOT)
        .filter(
          (d) =>
            d.startsWith('tier1-tokens-') ||
            d.startsWith('tw-check-') ||
            d.startsWith('tier1-csp-probe-'),
        )
    : [];
  checks.push(
    makeCheck(
      'T1-F9-04',
      'F9',
      'tier1',
      leftovers.length === 0,
      `Leftover scratch dirs=${leftovers.length}`,
    ),
  );

  const tierFilesPresent = [
    'tiers/self-test.mjs',
    'tiers/tier1.mjs',
    'tiers/tier2.mjs',
    'tiers/tier3.mjs',
    'tiers/tier4.mjs',
    'lib/constants.mjs',
    'lib/report.mjs',
    'lib/targets.mjs',
    'csp-server.mjs',
    'playwright_driver.py',
    'run.mjs',
  ].every((f) => fs.existsSync(path.join(REPO_ROOT, 'test/e2e', f)));
  checks.push(
    makeCheck(
      'T1-F9-05',
      'F9',
      'tier1',
      tierFilesPresent,
      `All E2E modules, constants, server, driver, and runner present=${tierFilesPresent}`,
    ),
  );

  const pkgScripts = JSON.stringify(rootPkgObj.scripts ?? {});
  checks.push(
    makeCheck(
      'T1-F10-04',
      'F10',
      'tier1',
      !/git push|npm publish/.test(pkgScripts),
      'Zero git push / npm publish automation in workspace package.json scripts',
    ),
  );
  const beaconBoundaryEnd = await checkBeaconBoundary({ strictSiblingClean });
  checks.push(
    makeCheck('T1-F10-05', 'F10', 'tier1', beaconBoundaryEnd.ok, beaconBoundaryEnd.detail, {
      strictSiblingClean,
      beaconClean: beaconBoundaryEnd.beaconClean,
      designBoundaryClean: beaconBoundaryEnd.designBoundaryClean,
      externalDirtyCount: beaconBoundaryEnd.externalDirtyCount,
    }),
  );
  checks.push(
    makeCheck(
      'T1-F10-01',
      'F10',
      'tier1',
      !fs.existsSync(path.join(REPO_ROOT, '.agents')),
      'No .agents/ in design root',
    ),
  );

  if (scope === 'tokens') {
    return {
      tier: 'tier1',
      scope,
      ok: checks.every((c) => c.passed),
      durationMs: Date.now() - started,
      missingTargets: [],
      checks,
    };
  }

  // Full Tier 1 (`scope === 'all'`)
  const targets = detectWorkspaceTargets({ targetUrl, distDir });

  // F5-04: Media queries in tokens.css & openlinkos.css
  const tokensCssText = fs.readFileSync(path.join(tokensDistDir, 'tokens.css'), 'utf8');
  const regCssPath = path.join(REPO_ROOT, 'packages/registry/src/styles/openlinkos.css');
  const regCssText = fs.existsSync(regCssPath) ? fs.readFileSync(regCssPath, 'utf8') : '';
  const combinedMediaCss = `${tokensCssText}\n${regCssText}`;
  checks.push(
    makeCheck(
      'T1-F5-04',
      'F5',
      'tier1',
      /prefers-reduced-transparency\s*:\s*reduce/.test(combinedMediaCss) &&
        /prefers-reduced-motion\s*:\s*reduce/.test(combinedMediaCss) &&
        /prefers-contrast\s*:\s*more/.test(combinedMediaCss) &&
        /forced-colors\s*:\s*active/.test(combinedMediaCss),
      'Accessibility media queries (reduced-transparency, reduced-motion, prefers-contrast, forced-colors) present',
    ),
  );

  // F8: Standalone Tact Distribution & Deployment Artifacts (_headers, _redirects, smoke.sh, DESIGN.md)
  const osDocPaths = [
    'README.md',
    'README.zh-CN.md',
    'CONTRIBUTING.md',
    'AGENTS.md',
    'packages/tokens/README.md',
    'packages/registry/README.md',
  ];
  const osDocsPresent = osDocPaths.every((rel) => {
    const abs = path.join(REPO_ROOT, rel);
    if (!fs.existsSync(abs)) return false;
    const txt = fs.readFileSync(abs, 'utf8');
    return (
      txt.trim().length > 50 && txt.includes('@openlinkos/') && !FORBIDDEN_LEGACY_GREEN_RE.test(txt)
    );
  });
  const designMdPath = path.join(REPO_ROOT, 'DESIGN.md');
  const designMdOk =
    fs.existsSync(designMdPath) &&
    fs.readFileSync(designMdPath, 'utf8').includes('name: Tact by OpenLinkOS');
  checks.push(
    makeCheck(
      'T1-F8-01',
      'F8',
      'tier1',
      osDocsPresent && designMdOk,
      `Open-source docs (${osDocPaths.length} files + DESIGN.md) complete, @openlinkos/* aligned, zero legacy green`,
    ),
  );

  const headersPath = path.join(REPO_ROOT, 'apps/showcase/public/_headers');
  const redirectsPath = path.join(REPO_ROOT, 'apps/showcase/public/_redirects');
  const smokePath = path.join(REPO_ROOT, 'apps/showcase/smoke.sh');
  const headersTxt = fs.existsSync(headersPath) ? fs.readFileSync(headersPath, 'utf8') : '';
  const redirectsTxt = fs.existsSync(redirectsPath) ? fs.readFileSync(redirectsPath, 'utf8') : '';
  checks.push(
    makeCheck(
      'T1-F8-02',
      'F8',
      'tier1',
      headersTxt.includes("style-src 'self'") &&
        headersTxt.includes('Access-Control-Allow-Origin: *') &&
        redirectsTxt.includes('/index.html 200') &&
        fs.existsSync(smokePath),
      'Cloudflare Pages _headers (Strict CSP + /r/* CORS), _redirects (SPA), and smoke.sh present',
    ),
  );

  // T1-F10-02: Zero light-dark() across all built CSS artifacts
  const scAssetsDir = path.join(targets.showcaseDistDir, 'assets');
  const scCss = fs.existsSync(scAssetsDir)
    ? fs
        .readdirSync(scAssetsDir)
        .filter((f) => f.endsWith('.css'))
        .map((f) => fs.readFileSync(path.join(scAssetsDir, f), 'utf8'))
        .join('\n')
    : '';
  checks.push(
    makeCheck(
      'T1-F10-02',
      'F10',
      'tier1',
      !hasLightDark(tokensCssText) && !hasLightDark(scCss) && !hasLightDark(regCssText),
      'Zero light-dark() across tokens/registry/showcase CSS',
    ),
  );

  // F6: packages/registry (33 items, optical styles, CSP-strict, squircle fix, consumer build)
  if (!targets.registryExists || !targets.registryBuilt) {
    missingTargets.push('packages/registry/dist/r/registry.json');
    checks.push(
      makeCheck(
        'T1-F6-01',
        'F6',
        'tier1',
        false,
        'Missing packages/registry or packages/registry/dist/r/registry.json',
      ),
    );
  } else {
    const regBuild = await execCmd('pnpm', ['--filter', '@openlinkos/tact-registry', 'build']);
    const regVal = validateRegistryPayload(targets.registryDistDir);
    const missingRecipes = REQUIRED_REGISTRY_ITEMS.filter((r) => !regVal.names.includes(r));
    checks.push(
      makeCheck(
        'T1-F6-01',
        'F6',
        'tier1',
        regBuild.code === 0 &&
          fs.existsSync(targets.registryJsonPath) &&
          regVal.names.length === REGISTRY_ITEMS_COUNT &&
          missingRecipes.length === 0,
        `registry build=${regBuild.code}, items=${regVal.names.length}/${REGISTRY_ITEMS_COUNT}, missing=${JSON.stringify(missingRecipes)}`,
      ),
    );

    checks.push(
      makeCheck(
        'T1-F6-02',
        'F6',
        'tier1',
        regVal.ok && regVal.payloads['openlinkos-style']?.extends === 'none',
        regVal.ok
          ? `Validated ${regVal.names.length} items (extends=none, pinned deps, acyclic DAG, zero TODO/light-dark/style={{/legacy-green)`
          : regVal.errors.slice(0, 5).join('; '),
      ),
    );

    // T1-F6-03: Static CSP pattern scan + optical/concentric CSS classes + zero corner-shape: squircle
    const cspViolators = [];
    let hasCspProviderDisable = false;
    for (const [itemName, itemPayload] of Object.entries(regVal.payloads)) {
      for (const f of itemPayload.files ?? []) {
        const src = f.content ?? '';
        if (
          /<style[\s>]/i.test(src) ||
          /setAttribute\s*\(\s*['"`]style['"`]/i.test(src) ||
          /dangerouslySetInnerHTML/.test(src) ||
          /insertRule\s*\(/.test(src) ||
          /\bstyle\s*=\s*\{\s*\{/.test(src)
        ) {
          cspViolators.push(`${itemName}:${f.path}`);
        }
        if (src.includes('disableStyleElements')) {
          hasCspProviderDisable = true;
        }
      }
    }
    const builtStyleContent =
      regVal.payloads['openlinkos-style']?.files?.map((f) => f.content).join('\n') ?? regCssText;
    const missingClasses = REQUIRED_REGISTRY_CLASSES.filter(
      (cls) => !builtStyleContent.includes(`.${cls}`),
    );
    const hasSquircle = /corner-shape\s*:\s*squircle/i.test(builtStyleContent);
    const hasLegacyGreenInStyle = FORBIDDEN_LEGACY_GREEN_RE.test(builtStyleContent);
    checks.push(
      makeCheck(
        'T1-F6-03',
        'F6',
        'tier1',
        cspViolators.length === 0 &&
          hasCspProviderDisable &&
          missingClasses.length === 0 &&
          !hasSquircle &&
          !hasLegacyGreenInStyle,
        `cspViolators=${cspViolators.length}, disableStyleElements=${hasCspProviderDisable}, missingOpticalClasses=${JSON.stringify(missingClasses)}, squircleRemoved=${!hasSquircle}, zeroLegacyGreen=${!hasLegacyGreenInStyle}`,
      ),
    );

    const regScripts = targets.registryPkg?.scripts ?? {};
    let regTestExit = 0;
    let regTypecheckExit = 0;
    if (regScripts.typecheck) {
      regTypecheckExit = (
        await execCmd('pnpm', ['--filter', '@openlinkos/tact-registry', 'typecheck'])
      ).code;
    }
    if (includeLintAndTests && regScripts.test) {
      regTestExit = (await execCmd('pnpm', ['--filter', '@openlinkos/tact-registry', 'test'])).code;
    }
    checks.push(
      makeCheck(
        'T1-F6-04',
        'F6',
        'tier1',
        regTypecheckExit === 0 && regTestExit === 0 && regVal.ok,
        `registry typecheck=${regTypecheckExit} test=${regTestExit}`,
      ),
    );

    const consumerRes = await runRealConsumerE2E({
      registryDistDir: targets.registryDistDir,
    });
    const st = consumerRes.steps ?? {};
    checks.push(
      makeCheck(
        'T1-F6-05',
        'F6',
        'tier1',
        Boolean(
          st.fetch &&
            st.install &&
            st.tsc &&
            st.build &&
            st.cssClean &&
            st.browser &&
            consumerRes.ok,
        ),
        `External Vite 8 consumer E2E: ${consumerRes.detail}`,
      ),
    );

    const opticalConsumerRes = await runRealConsumerE2E({
      registryDistDir: targets.registryDistDir,
      items: ['openlinkos-style', 'utils', 'csp-provider', 'button', ...OPTICAL_REGISTRY_ITEMS],
      strictTs: true,
      verifyBrowser: true,
      requireDialogComponents: false,
      exerciseOpticalPrimitives: true,
    });
    const ost = opticalConsumerRes.steps ?? {};
    checks.push(
      makeCheck(
        'T1-F6-07',
        'F6',
        'tier1',
        Boolean(
          ost.fetch &&
            ost.install &&
            ost.tsc &&
            ost.build &&
            ost.cssClean &&
            ost.browser &&
            opticalConsumerRes.ok,
        ),
        `Optical & kinetic 9-primitive Vite 8 consumer E2E: ${opticalConsumerRes.detail}`,
      ),
    );
  }

  // F2-05, F5-05, F6-06, F7-01..06, F10-03: apps/showcase
  let showcaseSrv = null;
  let showcaseUrl = targets.targetUrl;
  try {
    if (!showcaseUrl) {
      if (!targets.showcaseBuilt) {
        missingTargets.push('apps/showcase/dist (or --target-url / SHOWCASE_URL)');
        checks.push(
          makeCheck(
            'T1-F7-01',
            'F7',
            'tier1',
            false,
            `Missing apps/showcase/dist at ${targets.showcaseDistDir} and no SHOWCASE_URL`,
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
      const scRes = await runPlaywright({
        suite: 'tier1_showcase',
        baseUrl: showcaseUrl,
        accents: OPTICAL_ACCENTS,
        routes: CLASSIC_SHOWCASE_ROUTES,
        classicRoutes: CLASSIC_SHOWCASE_ROUTES,
        benchmarkRoute: BENCHMARK_ROUTE,
        registryCount: REGISTRY_ITEMS_COUNT,
        expectedByCombo,
      });
      if (scRes.error) {
        checks.push(makeCheck('T1-F7-01', 'F7', 'tier1', false, scRes.error));
      } else {
        const scChecks = scRes.checks ?? [];
        checks.push(...scChecks);
        if (!scRes.ok && scChecks.every((c) => c.passed)) {
          checks.push(
            makeCheck(
              'T1-F7-runtime',
              'F7',
              'tier1',
              false,
              `Showcase runtime errors: csp=${scRes.cspViolations?.length ?? 0} console=${scRes.consoleErrors?.length ?? 0} page=${scRes.pageErrors?.length ?? 0}`,
            ),
          );
        }
      }
    }
  } finally {
    if (showcaseSrv) await showcaseSrv.close().catch(() => {});
  }

  return {
    tier: 'tier1',
    scope,
    ok: checks.every((c) => c.passed) && missingTargets.length === 0,
    durationMs: Date.now() - started,
    missingTargets,
    checks,
  };
}
