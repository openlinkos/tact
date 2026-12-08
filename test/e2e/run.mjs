#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { startCspServer } from './csp-server.mjs';
import { formatSummary, REPO_ROOT, summarizeResults } from './lib/report.mjs';
import { runSelfTest } from './tiers/self-test.mjs';
import { runTier1 } from './tiers/tier1.mjs';
import { runTier2 } from './tiers/tier2.mjs';
import { runTier3 } from './tiers/tier3.mjs';
import { runTier4 } from './tiers/tier4.mjs';

const VALID_TIERS = new Set(['self-test', '1', '2', '3', '4', 'all']);
const VALID_SCOPES = new Set(['tokens', 'all']);

function parseArgs(argv) {
  const opts = {
    tier: '',
    scope: 'all',
    targetUrl: process.env.SHOWCASE_URL || null,
    distDir: null,
    out: null,
    screenshotsDir: null,
    strictSiblingClean: process.env.STRICT_SIBLING_CLEAN === '1',
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--tier' && next) {
      opts.tier = next;
      i += 1;
    } else if (arg === '--scope' && next) {
      opts.scope = next;
      i += 1;
    } else if (arg === '--target-url' && next) {
      opts.targetUrl = next;
      i += 1;
    } else if (arg === '--dist-dir' && next) {
      opts.distDir = next;
      i += 1;
    } else if (arg === '--out' && next) {
      opts.out = next;
      i += 1;
    } else if (arg === '--screenshots-dir' && next) {
      opts.screenshotsDir = next;
      i += 1;
    } else if (arg === '--strict-sibling-clean') {
      opts.strictSiblingClean = true;
    } else if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else {
      throw new Error(`Unknown or incomplete argument: ${arg}`);
    }
  }
  return opts;
}

function usage() {
  return [
    'Usage: node test/e2e/run.mjs --tier <self-test|1|2|3|4|all> [options]',
    'Options:',
    '  --scope <tokens|all>        Scope for --tier 1 (default: all)',
    '  --target-url <url>          Live Showcase base URL (or SHOWCASE_URL env)',
    '  --dist-dir <dir>            Showcase static build dir (default: apps/showcase/dist)',
    '  --out <file>                Write structured JSON report to file',
    '  --screenshots-dir <dir>     Directory to save Tier 4 PNG screenshots',
    '  --strict-sibling-clean      Require empty git status in sibling beacon repo (or STRICT_SIBLING_CLEAN=1)',
  ].join('\n');
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    console.error(usage());
    process.exit(2);
  }

  if (opts.help || !opts.tier) {
    console.error(usage());
    process.exit(opts.help ? 0 : 2);
  }
  if (!VALID_TIERS.has(opts.tier)) {
    console.error(`Invalid --tier "${opts.tier}". Expected: self-test|1|2|3|4|all`);
    process.exit(2);
  }
  if (!VALID_SCOPES.has(opts.scope)) {
    console.error(`Invalid --scope "${opts.scope}". Expected: tokens|all`);
    process.exit(2);
  }

  let sharedShowcaseSrv = null;
  let effectiveTargetUrl = opts.targetUrl;
  const needsShowcase =
    opts.tier === 'all' ||
    opts.tier === '2' ||
    opts.tier === '3' ||
    opts.tier === '4' ||
    (opts.tier === '1' && opts.scope !== 'tokens');

  try {
    if (needsShowcase && !effectiveTargetUrl) {
      const candidateDist = opts.distDir
        ? path.resolve(REPO_ROOT, opts.distDir)
        : path.join(REPO_ROOT, 'apps/showcase/dist');
      if (fs.existsSync(path.join(candidateDist, 'index.html'))) {
        sharedShowcaseSrv = await startCspServer({
          rootDir: candidateDist,
          spaFallback: true,
          benchmarkRouteCsp: true,
        });
        effectiveTargetUrl = sharedShowcaseSrv.url;
      }
    }

    const tierEntries = [];
    if (opts.tier === 'self-test' || opts.tier === 'all') {
      tierEntries.push(await runSelfTest());
    }
    if (opts.tier === '1' || opts.tier === 'all') {
      tierEntries.push(
        await runTier1({
          scope: opts.tier === 'all' ? 'all' : opts.scope,
          targetUrl: effectiveTargetUrl,
          distDir: opts.distDir,
          strictSiblingClean: opts.strictSiblingClean,
        }),
      );
    }
    if (opts.tier === '2' || opts.tier === 'all') {
      tierEntries.push(
        await runTier2({
          targetUrl: effectiveTargetUrl,
          distDir: opts.distDir,
          strictSiblingClean: opts.strictSiblingClean,
        }),
      );
    }
    if (opts.tier === '3' || opts.tier === 'all') {
      tierEntries.push(
        await runTier3({
          targetUrl: effectiveTargetUrl,
          distDir: opts.distDir,
          strictSiblingClean: opts.strictSiblingClean,
        }),
      );
    }
    if (opts.tier === '4' || opts.tier === 'all') {
      tierEntries.push(
        await runTier4({
          targetUrl: effectiveTargetUrl,
          distDir: opts.distDir,
          screenshotsDir: opts.screenshotsDir,
          strictSiblingClean: opts.strictSiblingClean,
        }),
      );
    }

    const report = summarizeResults(tierEntries);
    if (opts.out) {
      const outPath = path.resolve(opts.out);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    }

    console.log(formatSummary(report));
    if (report.hasMissingTargets) {
      console.error('Missing required E2E target(s) — refusing to fake pass.');
      process.exit(2);
    }
    process.exit(report.ok ? 0 : 1);
  } finally {
    if (sharedShowcaseSrv) {
      await sharedShowcaseSrv.close().catch(() => {});
    }
  }
}

await main();
