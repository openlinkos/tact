import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { REQUIRED_REGISTRY_ITEMS } from './lib/constants.mjs';
import {
  checkBeaconBoundary,
  createScratchDir,
  execCmd,
  REPO_ROOT,
  removeScratchDir,
} from './lib/report.mjs';
import { runSelfTest } from './tiers/self-test.mjs';
import { runTier1, runTier1FastChecks } from './tiers/tier1.mjs';
import { runTier2 } from './tiers/tier2.mjs';
import { checkRegistryTailwind, runTier3 } from './tiers/tier3.mjs';
import { runTier4, validateConsumerManifest } from './tiers/tier4.mjs';

const runFullE2E = process.env.RUN_E2E === '1' || Boolean(process.env.SHOWCASE_URL);

async function waitForConcurrentTokensRebuild(maxMs = 20_000) {
  const tokensDist = path.join(REPO_ROOT, 'packages/tokens/dist');
  const sentinelFiles = [
    path.join(tokensDist, 'index.js'),
    path.join(tokensDist, 'data.js'),
    path.join(tokensDist, 'types.js'),
    path.join(tokensDist, 'index.d.ts'),
    path.join(tokensDist, 'tokens.css'),
    path.join(tokensDist, 'tailwind.css'),
    path.join(tokensDist, 'fonts.css'),
    path.join(tokensDist, 'tokens.json'),
    path.join(tokensDist, 'tokens.light.json'),
    path.join(tokensDist, 'tokens.dark.json'),
    path.join(tokensDist, 'fonts/Geist-Variable.woff2'),
    path.join(tokensDist, 'fonts/GeistMono-Variable.woff2'),
  ];
  const deadline = Date.now() + maxMs;
  while (Date.now() < deadline) {
    const ready = sentinelFiles.every((f) => {
      try {
        return fs.existsSync(f) && fs.statSync(f).size > 0;
      } catch {
        return false;
      }
    });
    if (ready) {
      return;
    }
    await new Promise((r) => setTimeout(r, 50));
  }
}

describe('E2E Tier 1 fast tokens & workspace contracts', () => {
  it('verifies concrete @openlinkos/tact-tokens artifacts, zero light-dark(), and workspace hygiene', async () => {
    // packages/tokens/test/tokens.test.ts clears & rebuilds dist/ in parallel vitest runs
    let checks: Awaited<ReturnType<typeof runTier1FastChecks>> = [];
    for (let attempt = 0; attempt < 20; attempt += 1) {
      await waitForConcurrentTokensRebuild();
      try {
        checks = await runTier1FastChecks();
        break;
      } catch (err) {
        const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
        const msg = err instanceof Error ? err.message : String(err);
        const isTransient =
          code === 'ENOENT' ||
          code === 'ERR_MODULE_NOT_FOUND' ||
          err instanceof SyntaxError ||
          /ENOENT|ERR_MODULE_NOT_FOUND|Cannot find module|Unexpected end of JSON/i.test(msg);
        if (isTransient && attempt < 19) {
          await new Promise((r) => setTimeout(r, 250));
          continue;
        }
        throw err;
      }
    }
    expect(checks?.length ?? 0).toBeGreaterThanOrEqual(8);
    for (const check of checks ?? []) {
      expect(check.passed, `${check.id}: ${check.detail}`).toBe(true);
    }
  }, 30_000);
});

describe('E2E checkBeaconBoundary (Option A & --strict-sibling-clean)', () => {
  async function initTempBeaconRepo(dir: string) {
    const run = async (args: string[]) => {
      const res = await execCmd('git', ['-C', dir, ...args], { cwd: dir });
      expect(res.code, `git ${args.join(' ')} failed: ${res.stderr}`).toBe(0);
    };
    await run(['init']);
    await run(['config', 'user.email', 'e2e@openlinkos.local']);
    await run(['config', 'user.name', 'E2E Probe']);
    fs.writeFileSync(
      path.join(dir, 'README.md'),
      '# Beacon\nBuilt alongside openlinkos/design tokens.\n',
    );
    fs.mkdirSync(path.join(dir, 'frontend/src'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'frontend/src/App.tsx'), 'export const App = () => null;\n');
    await run(['add', '-A']);
    await run(['commit', '-m', 'init']);
    return run;
  }

  it('allows unrelated external dirty/staged files in Option A but fails under strictSiblingClean', async () => {
    const dir = createScratchDir('beacon-boundary-');
    try {
      const run = await initTempBeaconRepo(dir);
      const cleanDefault = await checkBeaconBoundary({
        beaconRoot: dir,
        strictSiblingClean: false,
      });
      expect(cleanDefault.ok).toBe(true);
      expect(cleanDefault.beaconClean).toBe(true);
      expect(cleanDefault.externalDirtyCount).toBe(0);

      fs.mkdirSync(path.join(dir, 'cmd/beacon'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'cmd/beacon/kube.go'), 'package main\n');
      fs.writeFileSync(
        path.join(dir, 'README.md'),
        '# Beacon\nBuilt alongside openlinkos/design tokens.\nAdded kube feature docs.\n',
      );
      await run(['add', 'cmd/beacon/kube.go']);

      const optionA = await checkBeaconBoundary({ beaconRoot: dir, strictSiblingClean: false });
      expect(optionA.ok).toBe(true);
      expect(optionA.beaconClean).toBe(false);
      expect(optionA.designBoundaryClean).toBe(true);
      expect(optionA.externalDirtyCount).toBe(2);

      const strictRes = await checkBeaconBoundary({ beaconRoot: dir, strictSiblingClean: true });
      expect(strictRes.ok).toBe(false);
      expect(strictRes.beaconClean).toBe(false);
    } finally {
      removeScratchDir(dir);
    }
  });

  it('fails loudly in Option A when protected design-system paths or @openlinkos/* diff refs appear', async () => {
    const dir = createScratchDir('beacon-boundary-');
    try {
      const run = await initTempBeaconRepo(dir);

      // Untracked protected design-system CSS path
      fs.mkdirSync(path.join(dir, 'internal/web/static/ol'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'internal/web/static/ol/tokens.css'), ':root {}\n');
      const hitProtected = await checkBeaconBoundary({
        beaconRoot: dir,
        strictSiblingClean: false,
      });
      expect(hitProtected.ok).toBe(false);
      expect(hitProtected.designBoundaryClean).toBe(false);
      expect(hitProtected.protectedPathHits).toContain('internal/web/static/ol/tokens.css');

      // Clean up protected file, test unstaged + staged diff ref in unrelated file
      fs.rmSync(path.join(dir, 'internal'), { recursive: true, force: true });
      fs.writeFileSync(
        path.join(dir, 'frontend/src/App.tsx'),
        "import '@openlinkos/tact-tokens/tokens.css';\nexport const App = () => null;\n",
      );
      const hitUnstagedDiff = await checkBeaconBoundary({
        beaconRoot: dir,
        strictSiblingClean: false,
      });
      expect(hitUnstagedDiff.ok).toBe(false);
      expect(hitUnstagedDiff.diffRefHits.length).toBeGreaterThan(0);

      await run(['add', 'frontend/src/App.tsx']);
      const hitCachedDiff = await checkBeaconBoundary({
        beaconRoot: dir,
        strictSiblingClean: false,
      });
      expect(hitCachedDiff.ok).toBe(false);
      expect(hitCachedDiff.diffRefHits.some((h) => h.startsWith('cached:'))).toBe(true);
    } finally {
      removeScratchDir(dir);
    }
  });
});

describe('E2E Tier 3 & Tier 4 defensive manifest/file guards', () => {
  it('returns structured check failure instead of ENOENT when tailwind.css is missing (Lead 5)', () => {
    const dir = createScratchDir('tier3-tailwind-guard-');
    try {
      const regDist = path.join(dir, 'registry-dist');
      const tokDist = path.join(dir, 'tokens-dist');
      fs.mkdirSync(regDist, { recursive: true });
      fs.mkdirSync(tokDist, { recursive: true });
      const res = checkRegistryTailwind(regDist, tokDist);
      expect(res.check.id).toBe('T3-registry-tailwind');
      expect(res.check.passed).toBe(false);
      expect(res.check.detail).toContain('Missing');
    } finally {
      removeScratchDir(dir);
    }
  });

  it('rejects duplicate registry item names even when total count equals REGISTRY_ITEMS_COUNT (Lead 6)', () => {
    const dupItems = [
      ...REQUIRED_REGISTRY_ITEMS.slice(0, REQUIRED_REGISTRY_ITEMS.length - 1),
      REQUIRED_REGISTRY_ITEMS[0],
    ].map((name) => ({ name }));
    const bad = validateConsumerManifest({ items: dupItems });
    expect(bad.ok).toBe(false);
    expect(bad.uniqueCount).toBe(REQUIRED_REGISTRY_ITEMS.length - 1);

    const valid = validateConsumerManifest({
      items: REQUIRED_REGISTRY_ITEMS.map((name) => ({ name })),
    });
    expect(valid.ok).toBe(true);
    expect(valid.uniqueCount).toBe(REQUIRED_REGISTRY_ITEMS.length);
  });
});

describe.skipIf(!runFullE2E)('E2E Full Suite (RUN_E2E=1 / SHOWCASE_URL)', () => {
  it('passes Runner self-test (ST-01..ST-12)', async () => {
    const res = await runSelfTest();
    expect(res.ok, JSON.stringify(res.checks.filter((c) => !c.passed))).toBe(true);
  }, 60_000);

  it('passes Tier 1 full coverage', async () => {
    const res = await runTier1({ includeLintAndTests: false });
    expect(res.missingTargets).toEqual([]);
    expect(res.ok, JSON.stringify(res.checks.filter((c) => !c.passed))).toBe(true);
  }, 180_000);

  it('passes Tier 2 boundary coverage', async () => {
    const res = await runTier2();
    expect(res.missingTargets).toEqual([]);
    expect(res.ok, JSON.stringify(res.checks.filter((c) => !c.passed))).toBe(true);
  }, 180_000);

  it('passes Tier 3 pairwise matrix', async () => {
    const res = await runTier3();
    expect(res.missingTargets).toEqual([]);
    expect(res.ok, JSON.stringify(res.checks.filter((c) => !c.passed))).toBe(true);
  }, 240_000);

  it('passes Tier 4 end-to-end journeys', async () => {
    const res = await runTier4();
    expect(res.missingTargets).toEqual([]);
    expect(res.ok, JSON.stringify(res.checks.filter((c) => !c.passed))).toBe(true);
  }, 240_000);
});
