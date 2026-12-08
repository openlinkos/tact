import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { startCspServer } from '../csp-server.mjs';
import {
  BENCHMARK_ROUTE,
  CLASSIC_SHOWCASE_ROUTES,
  OPTICAL_ACCENTS,
  OPTICAL_REGISTRY_ITEMS,
  REGISTRY_ITEMS_COUNT,
} from '../lib/constants.mjs';
import {
  checkBeaconBoundary,
  createScratchDir,
  makeCheck,
  REPO_ROOT,
  removeScratchDir,
  runPlaywright,
} from '../lib/report.mjs';
import { detectWorkspaceTargets, runRealConsumerE2E } from '../lib/targets.mjs';

export function validateConsumerManifest(regData) {
  const rawItems = Array.isArray(regData?.items) ? regData.items : null;
  if (!rawItems || rawItems.length !== REGISTRY_ITEMS_COUNT) {
    return {
      ok: false,
      consumerItems: [],
      uniqueCount: 0,
      detail: `Showcase /r/registry.json returned invalid or incomplete items (${rawItems ? rawItems.length : 'non-array'}/${REGISTRY_ITEMS_COUNT})`,
    };
  }
  const consumerItems = rawItems.map((i) => i?.name).filter(Boolean);
  const uniqueCount = new Set(consumerItems).size;
  const ok = consumerItems.length === REGISTRY_ITEMS_COUNT && uniqueCount === REGISTRY_ITEMS_COUNT;
  return {
    ok,
    consumerItems,
    uniqueCount,
    detail: ok
      ? `${rawItems.length}/${REGISTRY_ITEMS_COUNT} unique items`
      : `Invalid or duplicate registry items: count=${consumerItems.length}, unique=${uniqueCount}/${REGISTRY_ITEMS_COUNT}`,
  };
}

function findDotAgentsEntries(rootDir) {
  const hits = [];
  const stack = [rootDir];
  while (stack.length > 0) {
    const current = stack.pop();
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      const fullPath = path.join(current, entry.name);
      if (entry.name === '.agents') {
        hits.push(path.relative(rootDir, fullPath) || '.agents');
        continue;
      }
      if (entry.isDirectory() && !entry.isSymbolicLink()) {
        stack.push(fullPath);
      }
    }
  }
  return hits;
}

export async function runTier4({
  targetUrl = null,
  distDir = null,
  screenshotsDir = null,
  strictSiblingClean = process.env.STRICT_SIBLING_CLEAN === '1',
} = {}) {
  const started = Date.now();
  const checks = [];
  const missingTargets = [];
  const targets = detectWorkspaceTargets({ targetUrl, distDir });
  const tokensDistDir = path.join(REPO_ROOT, 'packages/tokens/dist');
  const tokensIndexPath = path.join(tokensDistDir, 'index.js');
  let api = null;
  if (fs.existsSync(tokensIndexPath)) {
    api = await import(`${pathToFileURL(tokensIndexPath).href}?v=${Date.now()}`);
  } else {
    missingTargets.push('packages/tokens/dist/index.js');
  }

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

  let showcaseSrv = null;
  let showcaseUrl = targets.targetUrl;
  let tempShotDir = null;
  let effectiveShotDir;
  if (screenshotsDir) {
    effectiveShotDir = path.resolve(screenshotsDir);
  } else {
    tempShotDir = createScratchDir('tier4-shots-');
    effectiveShotDir = tempShotDir;
  }

  try {
    if (!showcaseUrl) {
      if (!targets.showcaseBuilt) {
        missingTargets.push('apps/showcase/dist (or --target-url / SHOWCASE_URL)');
        checks.push(
          makeCheck('T4-01', 'F1,F2,F3,F7,F9', 'tier4', false, 'Missing apps/showcase/dist'),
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
      // T4-01..T4-08 via Chromium (5 classic routes + /benchmark, 62 registry items, and >=44 screenshots)
      const jRes = await runPlaywright({
        suite: 'tier4_journeys',
        baseUrl: showcaseUrl,
        screenshotDir: effectiveShotDir,
        accents: OPTICAL_ACCENTS,
        routes: CLASSIC_SHOWCASE_ROUTES,
        classicRoutes: CLASSIC_SHOWCASE_ROUTES,
        benchmarkRoute: BENCHMARK_ROUTE,
        registryCount: REGISTRY_ITEMS_COUNT,
        opticalRegistryItems: OPTICAL_REGISTRY_ITEMS,
        expectedByCombo,
      });
      if (jRes.error) {
        checks.push(makeCheck('T4-01', 'F1,F2,F3,F7,F9', 'tier4', false, jRes.error));
      } else {
        const jChecks = jRes.checks ?? [];
        checks.push(...jChecks);
        if (!jRes.ok && jChecks.every((c) => c.passed)) {
          checks.push(
            makeCheck(
              'T4-runtime',
              'F9,F10',
              'tier4',
              false,
              `Showcase journey runtime errors: csp=${jRes.cspViolations?.length ?? 0} console=${jRes.consoleErrors?.length ?? 0} page=${jRes.pageErrors?.length ?? 0} http=${jRes.httpErrors?.length ?? 0}`,
            ),
          );
        }
      }

      // Verify >= 44 full-page PNG screenshots (40 classic + >=4 /benchmark Light/Dark)
      const pngs = fs.existsSync(effectiveShotDir)
        ? fs.readdirSync(effectiveShotDir).filter((f) => f.endsWith('.png'))
        : [];
      checks.push(
        makeCheck(
          'T4-06-screenshots',
          'F10',
          'tier4',
          pngs.length >= 44 &&
            pngs.every((f) => fs.statSync(path.join(effectiveShotDir, f)).size > 1000),
          `Captured ${pngs.length} non-empty PNG screenshots (expected >= 44)`,
        ),
      );

      // T4-05-consumer: Fetch /r/registry.json from Showcase HTTP origin -> real external Vite 8 consumer build
      const regFetch = await fetch(`${showcaseUrl.replace(/\/$/, '')}/r/registry.json`);
      if (regFetch.status !== 200) {
        checks.push(
          makeCheck(
            'T4-05-consumer',
            'F3,F4,F6,F7,F9',
            'tier4',
            false,
            `GET ${showcaseUrl}/r/registry.json returned ${regFetch.status}`,
          ),
        );
      } else {
        const regData = await regFetch.json();
        const manifest = validateConsumerManifest(regData);
        if (!manifest.ok) {
          checks.push(
            makeCheck('T4-05-consumer', 'F3,F4,F6,F7,F9', 'tier4', false, manifest.detail),
          );
        } else {
          const consumerItems = manifest.consumerItems;
          const consumer = await runRealConsumerE2E({
            registryBaseUrl: showcaseUrl,
            items: consumerItems,
            strictTs: true,
            verifyBrowser: true,
            exerciseOpticalPrimitives: true,
          });
          checks.push(
            makeCheck(
              'T4-05-consumer',
              'F3,F4,F6,F7,F9',
              'tier4',
              regData.items.length === REGISTRY_ITEMS_COUNT &&
                consumerItems.length === REGISTRY_ITEMS_COUNT &&
                new Set(consumerItems).size === REGISTRY_ITEMS_COUNT &&
                consumer.ok,
              `Showcase /r/registry.json (${regData.items.length}/${REGISTRY_ITEMS_COUNT}, unique=${manifest.uniqueCount}/${REGISTRY_ITEMS_COUNT}) -> external consumer build & strict CSP: ${consumer.detail}`,
            ),
          );
        }
      }
    } else if (!targets.registryBuilt) {
      missingTargets.push('packages/registry/dist/r/registry.json');
      checks.push(
        makeCheck('T4-05-consumer', 'F6,F9', 'tier4', false, 'Missing registry & showcase'),
      );
    }

    // T4-07-compat: Standalone Tact Cloudflare Pages deploy contract
    const headersFile = path.join(targets.showcaseDistDir, '_headers');
    const redirectsFile = path.join(targets.showcaseDistDir, '_redirects');
    const headersContent = fs.existsSync(headersFile) ? fs.readFileSync(headersFile, 'utf8') : '';
    const redirectsContent = fs.existsSync(redirectsFile)
      ? fs.readFileSync(redirectsFile, 'utf8')
      : '';
    checks.push(
      makeCheck(
        'T4-07-compat',
        'F3,F5,F8',
        'tier4',
        headersContent.includes("style-src 'self'") &&
          headersContent.includes('Access-Control-Allow-Origin: *') &&
          redirectsContent.includes('/index.html 200'),
        'Showcase dist includes Cloudflare Pages _headers (Strict CSP + CORS) & _redirects',
      ),
    );

    // T4-07-boundary: Sibling Boundary Audit & Repo Cleanliness
    const beaconBoundary = await checkBeaconBoundary({ strictSiblingClean });
    const dotAgentsHits = findDotAgentsEntries(REPO_ROOT);
    const designClean = dotAgentsHits.length === 0;
    const rootPkgObj = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));
    const noRemotePublish = !/git push|npm publish/.test(JSON.stringify(rootPkgObj.scripts ?? {}));
    checks.push(
      makeCheck(
        'T4-07-boundary',
        'F8,F10',
        'tier4',
        beaconBoundary.ok && designClean && noRemotePublish,
        `${beaconBoundary.detail}, noDotAgents=${designClean}${dotAgentsHits.length > 0 ? ` (hits=${JSON.stringify(dotAgentsHits.slice(0, 5))})` : ''}, noRemotePublish=${noRemotePublish}`,
        {
          strictSiblingClean,
          beaconClean: beaconBoundary.beaconClean,
          designBoundaryClean: beaconBoundary.designBoundaryClean,
          externalDirtyCount: beaconBoundary.externalDirtyCount,
          dotAgentsHits,
        },
      ),
    );

    return {
      tier: 'tier4',
      ok: checks.every((c) => c.passed) && missingTargets.length === 0,
      durationMs: Date.now() - started,
      missingTargets,
      checks,
      screenshotsDir: screenshotsDir ?? null,
    };
  } finally {
    if (showcaseSrv) await showcaseSrv.close().catch(() => {});
    if (tempShotDir) removeScratchDir(tempShotDir);
  }
}
