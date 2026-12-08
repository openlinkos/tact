import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { startCspServer } from '../csp-server.mjs';
import {
  BENCHMARK_ROUTE,
  CLASSIC_SHOWCASE_ROUTES,
  FORBIDDEN_LEGACY_GREEN_RE,
  OPTICAL_ACCENTS,
  OPTICAL_REGISTRY_ITEMS,
  REGISTRY_ITEMS_COUNT,
  REQUIRED_REGISTRY_CLASSES,
  REQUIRED_REGISTRY_ITEMS,
} from '../lib/constants.mjs';
import {
  checkBeaconBoundary,
  execCmd,
  hasLightDark,
  makeCheck,
  REPO_ROOT,
  runPlaywright,
} from '../lib/report.mjs';
import {
  detectWorkspaceTargets,
  runRealConsumerE2E,
  validateRegistryPayload,
} from '../lib/targets.mjs';

export function checkRegistryTailwind(registryDistDir, tokensDistDir) {
  const tailwindPath = path.join(tokensDistDir, 'tailwind.css');
  if (!fs.existsSync(tailwindPath)) {
    return {
      check: makeCheck(
        'T3-registry-tailwind',
        'F4,F6',
        'tier3',
        false,
        `Missing tokens tailwind.css at ${tailwindPath}`,
      ),
      regVal: null,
      hasAllRegistryItems: false,
    };
  }
  const regVal = validateRegistryPayload(registryDistDir);
  const stylePayload = regVal.payloads['openlinkos-style'];
  const tailwindCss = fs.readFileSync(tailwindPath, 'utf8');
  const styleContent = stylePayload?.files?.map((f) => f.content).join('\n') ?? '';
  const hasOpticalClasses = REQUIRED_REGISTRY_CLASSES.every((c) => styleContent.includes(`.${c}`));
  const hasAllRegistryItems =
    regVal.names.length === REGISTRY_ITEMS_COUNT &&
    new Set(regVal.names).size === REGISTRY_ITEMS_COUNT &&
    REQUIRED_REGISTRY_ITEMS.every((n) => regVal.names.includes(n));
  const hasSquircle = /corner-shape\s*:\s*squircle/i.test(styleContent);
  const hasLegacyGreen = FORBIDDEN_LEGACY_GREEN_RE.test(styleContent);
  const styleClean =
    regVal.ok &&
    hasAllRegistryItems &&
    Boolean(stylePayload) &&
    stylePayload.extends === 'none' &&
    !hasLightDark(JSON.stringify(stylePayload)) &&
    !hasSquircle &&
    !hasLegacyGreen &&
    tailwindCss.includes('@theme inline {') &&
    hasOpticalClasses;
  return {
    check: makeCheck(
      'T3-registry-tailwind',
      'F4,F6',
      'tier3',
      styleClean,
      `items=${regVal.names.length}/${REGISTRY_ITEMS_COUNT}, openlinkos-style extends=${stylePayload?.extends}, opticalClasses=${hasOpticalClasses}, squircleRemoved=${!hasSquircle}, zeroLegacyGreen=${!hasLegacyGreen}, tailwind @theme inline parity=${styleClean}`,
    ),
    regVal,
    hasAllRegistryItems,
  };
}

export function buildPairwiseMatrix() {
  const dims = [
    ['route', CLASSIC_SHOWCASE_ROUTES],
    ['accent', OPTICAL_ACCENTS],
    ['theme', ['light', 'dark', 'system']],
    ['locale', ['en', 'zh-CN']],
    ['viewport', ['375x812', '1440x900']],
    ['density', ['compact', 'comfortable']],
  ];

  // Enumerate all 2-way pairs across the 6 dimensions
  const allPairs = new Set();
  for (let i = 0; i < dims.length; i += 1) {
    for (let j = i + 1; j < dims.length; j += 1) {
      for (const va of dims[i][1]) {
        for (const vb of dims[j][1]) {
          allPairs.add(`${i}:${va}|${j}:${vb}`);
        }
      }
    }
  }

  const covered = new Set();
  const rowPairs = (row) => {
    const out = [];
    for (let i = 0; i < dims.length; i += 1) {
      for (let j = i + 1; j < dims.length; j += 1) {
        out.push(`${i}:${row[i]}|${j}:${row[j]}`);
      }
    }
    return out;
  };

  const rows = [];
  // Seed with the 5 x 6 = 30 (route, accent) pairs and greedily pick remaining 4 dims
  const candidates = [];
  for (const theme of dims[2][1]) {
    for (const locale of dims[3][1]) {
      for (const viewport of dims[4][1]) {
        for (const density of dims[5][1]) {
          candidates.push([theme, locale, viewport, density]);
        }
      }
    }
  }

  let idx = 0;
  for (const route of dims[0][1]) {
    for (const accent of dims[1][1]) {
      let best = candidates[idx % candidates.length];
      let bestGain = -1;
      for (let offset = 0; offset < candidates.length; offset += 1) {
        const cand = candidates[(idx + offset) % candidates.length];
        const row = [route, accent, ...cand];
        let gain = 0;
        for (const p of rowPairs(row)) {
          if (!covered.has(p)) gain += 1;
        }
        if (gain > bestGain) {
          bestGain = gain;
          best = cand;
        }
      }
      const chosen = [route, accent, ...best];
      for (const p of rowPairs(chosen)) covered.add(p);
      rows.push(chosen);
      idx += 1;
    }
  }

  // Cover any residual pairs deterministically if needed
  while (covered.size < allPairs.size) {
    const missing = [...allPairs].find((p) => !covered.has(p));
    if (!missing) break;
    const [left, right] = missing.split('|');
    const [iStr, va] = left.split(':');
    const [jStr, vb] = right.split(':');
    const i = Number(iStr);
    const j = Number(jStr);
    const base = dims.map((d, k) => (k === i ? va : k === j ? vb : d[1][0]));
    for (const p of rowPairs(base)) covered.add(p);
    rows.push(base);
  }

  let systemToggle = 0;
  const cells = rows.map(([route, accent, theme, locale, vpStr, density], cellIdx) => {
    const [w, h] = vpStr.split('x').map(Number);
    let colorScheme = theme === 'dark' ? 'dark' : 'light';
    if (theme === 'system') {
      colorScheme = systemToggle % 2 === 0 ? 'dark' : 'light';
      systemToggle += 1;
    }
    return {
      id: `T3-M-${String(cellIdx + 1).padStart(2, '0')}`,
      route,
      accent,
      theme,
      colorScheme,
      effectiveMode: colorScheme,
      locale,
      viewport: { width: w, height: h },
      density,
    };
  });

  return {
    cells,
    totalPairs: allPairs.size,
    coveredPairs: covered.size,
  };
}

export async function runTier3({
  targetUrl = null,
  distDir = null,
  strictSiblingClean = process.env.STRICT_SIBLING_CLEAN === '1',
} = {}) {
  const started = Date.now();
  const checks = [];
  const missingTargets = [];
  const tokensDistDir = path.join(REPO_ROOT, 'packages/tokens/dist');

  // T3-build: Standalone Tact monorepo unified build (tokens -> registry -> showcase)
  const buildAll = await execCmd('pnpm', ['build'], { timeoutMs: 240000 });
  checks.push(
    makeCheck('T3-build', 'F1,F7,F8', 'tier3', buildAll.code === 0, `pnpm build=${buildAll.code}`),
  );

  const targets = detectWorkspaceTargets({ targetUrl, distDir });
  const tokensIndexPath = path.join(tokensDistDir, 'index.js');
  let api = null;
  if (fs.existsSync(tokensIndexPath)) {
    api = await import(`${pathToFileURL(tokensIndexPath).href}?v=${Date.now()}`);
  } else {
    missingTargets.push('packages/tokens/dist/index.js');
  }

  // T3-css-parity: Cross-package CSS parity (zero light-dark across tokens, registry, showcase)
  const tokCssPath = path.join(tokensDistDir, 'tokens.css');
  const tokCss = fs.existsSync(tokCssPath) ? fs.readFileSync(tokCssPath, 'utf8') : '';
  const regCssPath = path.join(REPO_ROOT, 'packages/registry/src/styles/openlinkos.css');
  const regCss = fs.existsSync(regCssPath) ? fs.readFileSync(regCssPath, 'utf8') : '';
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
      'T3-css-parity',
      'F2,F4,F6,F7,F8',
      'tier3',
      Boolean(tokCss) &&
        Boolean(regCss) &&
        Boolean(scCss) &&
        !hasLightDark(tokCss) &&
        !hasLightDark(regCss) &&
        !hasLightDark(scCss),
      'tokens/registry/showcase CSS parity ok, zeroLightDark=true',
    ),
  );

  // T3-registry-tailwind & T3-consumer-full
  if (!targets.registryExists || !targets.registryBuilt) {
    missingTargets.push('packages/registry/dist/r/registry.json');
    checks.push(
      makeCheck('T3-registry-tailwind', 'F4,F6', 'tier3', false, 'Missing packages/registry'),
    );
    checks.push(
      makeCheck('T3-consumer-full', 'F3,F4,F6,F9', 'tier3', false, 'Missing packages/registry'),
    );
  } else {
    const {
      check: regTwCheck,
      regVal,
      hasAllRegistryItems,
    } = checkRegistryTailwind(targets.registryDistDir, tokensDistDir);
    checks.push(regTwCheck);

    const names = regVal?.names ?? [];
    const items = [...names];
    const hasAllOpticalInReg = OPTICAL_REGISTRY_ITEMS.every((n) => names.includes(n));
    const consumer = await runRealConsumerE2E({
      registryDistDir: targets.registryDistDir,
      items,
      strictTs: true,
      verifyBrowser: true,
      exerciseOpticalPrimitives: hasAllOpticalInReg,
    });
    checks.push(
      makeCheck(
        'T3-consumer-full',
        'F3,F4,F6,F9',
        'tier3',
        consumer.ok &&
          hasAllRegistryItems &&
          items.length === REGISTRY_ITEMS_COUNT &&
          new Set(items).size === REGISTRY_ITEMS_COUNT &&
          hasAllOpticalInReg &&
          names.includes('theme-bridge') &&
          names.includes('chart-bridge'),
        `Consumer full matrix (${items.length} items, optical=${hasAllOpticalInReg}): ${consumer.detail}`,
      ),
    );
  }

  // Pairwise Showcase Covering Array
  const expectedByCombo = {};
  if (api) {
    for (const accentId of OPTICAL_ACCENTS) {
      for (const mode of ['light', 'dark']) {
        try {
          expectedByCombo[`${mode}:${accentId}`] = api.resolveColorTokens(mode, accentId);
        } catch {
          // Leave missing so Python reports cleanly
        }
      }
    }
  }
  const matrix = buildPairwiseMatrix();
  checks.push(
    makeCheck(
      'T3-pairwise-coverage',
      'F7,F9',
      'tier3',
      matrix.coveredPairs === matrix.totalPairs && matrix.cells.length >= 30,
      `6-dimension pairwise array: ${matrix.cells.length} cells covering ${matrix.coveredPairs}/${matrix.totalPairs} 2-way pairs (100%)`,
    ),
  );

  let showcaseSrv = null;
  let showcaseUrl = targets.targetUrl;
  try {
    if (!showcaseUrl) {
      if (!targets.showcaseBuilt) {
        missingTargets.push('apps/showcase/dist (or --target-url / SHOWCASE_URL)');
        checks.push(
          makeCheck(
            'T3-M-01',
            'F3,F4,F5,F7,F9',
            'tier3',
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
      const mRes = await runPlaywright({
        suite: 'tier3_matrix',
        baseUrl: showcaseUrl,
        cells: matrix.cells,
        benchmarkRoute: BENCHMARK_ROUTE,
        expectedByCombo,
      });
      if (mRes.error) {
        checks.push(makeCheck('T3-M-01', 'F3,F4,F5,F7,F9', 'tier3', false, mRes.error));
      } else {
        const mChecks = mRes.checks ?? [];
        checks.push(...mChecks);
        if (!mRes.ok && mChecks.every((c) => c.passed)) {
          checks.push(
            makeCheck(
              'T3-runtime',
              'F9,F10',
              'tier3',
              false,
              `Showcase matrix runtime errors: csp=${mRes.cspViolations?.length ?? 0} console=${mRes.consoleErrors?.length ?? 0} page=${mRes.pageErrors?.length ?? 0}`,
            ),
          );
        }
      }
    }
  } finally {
    if (showcaseSrv) await showcaseSrv.close().catch(() => {});
  }

  const beaconBoundary = await checkBeaconBoundary({ strictSiblingClean });
  checks.push(
    makeCheck('T3-boundary', 'F10', 'tier3', beaconBoundary.ok, beaconBoundary.detail, {
      strictSiblingClean,
      beaconClean: beaconBoundary.beaconClean,
      designBoundaryClean: beaconBoundary.designBoundaryClean,
      externalDirtyCount: beaconBoundary.externalDirtyCount,
    }),
  );

  return {
    tier: 'tier3',
    ok: checks.every((c) => c.passed) && missingTargets.length === 0,
    durationMs: Date.now() - started,
    missingTargets,
    checks,
  };
}
