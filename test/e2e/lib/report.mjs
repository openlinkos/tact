import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

function resolvePythonBin() {
  if (process.env.PYTHON_BIN) return process.env.PYTHON_BIN;
  const candidates =
    process.platform === 'win32'
      ? ['python', 'python3']
      : ['python3', 'python', '/opt/anaconda3/bin/python3'];
  for (const bin of candidates) {
    if (bin.startsWith('/') && !fs.existsSync(bin)) continue;
    try {
      execFileSync(bin, ['-c', 'import playwright'], { stdio: 'ignore' });
      return bin;
    } catch {
      // Try next candidate
    }
  }
  return process.platform === 'win32' ? 'python' : 'python3';
}

export const REPO_ROOT = path.resolve(HERE, '../../..');
export const BEACON_ROOT = process.env.BEACON_ROOT || path.resolve(REPO_ROOT, '../beacon');
export const TEAMWORK_TMP_ROOT =
  process.env.OPENLINKOS_TEST_TMP ||
  process.env.E2E_TMP_DIR ||
  path.join(os.tmpdir(), 'openlinkos-e2e-tmp');
export const PYTHON_BIN = resolvePythonBin();
export const DRIVER_PATH = path.resolve(HERE, '../playwright_driver.py');

export function createScratchDir(prefix = 'e2e-') {
  fs.mkdirSync(TEAMWORK_TMP_ROOT, { recursive: true });
  return fs.mkdtempSync(path.join(TEAMWORK_TMP_ROOT, prefix));
}

export function removeScratchDir(dirPath) {
  if (!dirPath) return;
  const resolved = path.resolve(dirPath);
  const rootResolved = path.resolve(TEAMWORK_TMP_ROOT);
  if (resolved === rootResolved || !resolved.startsWith(`${rootResolved}${path.sep}`)) {
    throw new Error(`Refusing to delete path outside TEAMWORK_TMP_ROOT: ${resolved}`);
  }
  fs.rmSync(resolved, { recursive: true, force: true });
}

export function execCmd(
  cmd,
  args,
  { cwd = REPO_ROOT, env = process.env, timeoutMs = 120000 } = {},
) {
  const started = Date.now();
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      cwd,
      env,
      shell: process.platform === 'win32' && (cmd === 'pnpm' || cmd === 'npx'),
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const timer =
      timeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            child.kill('SIGTERM');
          }, timeoutMs)
        : null;

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.on('error', (err) => {
      if (timer) clearTimeout(timer);
      resolve({
        code: -1,
        stdout,
        stderr: `${stderr}\n${err.message}`.trim(),
        timedOut,
        durationMs: Date.now() - started,
      });
    });
    child.on('close', (code) => {
      if (timer) clearTimeout(timer);
      resolve({
        code: code ?? -1,
        stdout,
        stderr,
        timedOut,
        durationMs: Date.now() - started,
      });
    });
  });
}

const PROTECTED_BEACON_EXACT_PATHS = new Set([
  'internal/web/static/beacon.css',
  'internal/web/static/status.css',
  'internal/web/static/ol',
  'frontend/src/styles.css',
  'docs/.vitepress',
  'docs/package.json',
  'frontend/package.json',
  'package.json',
  'pnpm-lock.yaml',
]);

const PROTECTED_BEACON_PREFIXES = ['internal/web/static/ol/', 'docs/.vitepress/'];

const BEACON_DESIGN_REF_RE =
  /@openlinkos\/(?:tact-tokens|tact-registry|tact-showcase|tokens|ui|vitepress-theme|registry|showcase)\b|openlinkos\/(?:tact|design)\b/;

function unquoteGitPath(raw) {
  const s = raw.trim();
  const unquoted = s.startsWith('"') && s.endsWith('"') ? s.slice(1, -1) : s;
  return unquoted.replaceAll('\\', '/');
}

function extractPathsFromStatusLine(line) {
  const payload = line.slice(3);
  if (payload.includes(' -> ')) {
    return payload.split(' -> ').map(unquoteGitPath);
  }
  return [unquoteGitPath(payload)];
}

function isProtectedBeaconPath(relPath) {
  if (PROTECTED_BEACON_EXACT_PATHS.has(relPath)) return true;
  return PROTECTED_BEACON_PREFIXES.some((prefix) => relPath.startsWith(prefix));
}

function findDesignRefsInDiff(diffText, sourceLabel) {
  const hits = [];
  let currentFile = '<unknown>';
  for (const line of diffText.split(/\r?\n/)) {
    if (line.startsWith('+++ b/')) {
      currentFile = unquoteGitPath(line.slice(6));
      continue;
    }
    if (line.startsWith('+++ ') || line.startsWith('--- ')) {
      continue;
    }
    if (line.startsWith('+')) {
      const added = line.slice(1);
      if (BEACON_DESIGN_REF_RE.test(added)) {
        hits.push(`${sourceLabel}:${currentFile}:${added.trim().slice(0, 120)}`);
      }
    }
  }
  return hits;
}

export async function checkBeaconBoundary({
  strictSiblingClean = false,
  beaconRoot = BEACON_ROOT,
} = {}) {
  if (!fs.existsSync(beaconRoot)) {
    return {
      ok: true,
      beaconClean: true,
      designBoundaryClean: true,
      strictSiblingClean,
      externalDirtyCount: 0,
      protectedPathHits: [],
      diffRefHits: [],
      detail: 'beacon repo not present locally (clean)',
    };
  }

  const statusRes = await execCmd('git', ['-C', beaconRoot, 'status', '--short', '-uall']);
  if (statusRes.code !== 0) {
    return {
      ok: false,
      beaconClean: false,
      designBoundaryClean: false,
      strictSiblingClean,
      externalDirtyCount: 0,
      protectedPathHits: [],
      diffRefHits: [],
      detail: `git status failed (exit ${statusRes.code}): ${statusRes.stderr || statusRes.stdout}`,
    };
  }

  const statusLines = statusRes.stdout.split(/\r?\n/).filter((line) => line.length > 0);
  const beaconClean = statusLines.length === 0;
  const dirtyPaths = statusLines.flatMap(extractPathsFromStatusLine);
  const samplePaths = dirtyPaths.slice(0, 5);

  if (strictSiblingClean) {
    return {
      ok: beaconClean,
      beaconClean,
      designBoundaryClean: beaconClean,
      strictSiblingClean: true,
      externalDirtyCount: statusLines.length,
      protectedPathHits: [],
      diffRefHits: [],
      detail: beaconClean
        ? 'beaconClean=true (strictSiblingClean=true)'
        : `beaconClean=false (strictSiblingClean=true, dirtyFiles=${statusLines.length}, sample=${samplePaths.join(', ')})`,
    };
  }

  const protectedPathHits = [...new Set(dirtyPaths.filter(isProtectedBeaconPath))];

  const [diffUnstaged, diffCached] = await Promise.all([
    execCmd('git', ['-C', beaconRoot, 'diff', '-U0']),
    execCmd('git', ['-C', beaconRoot, 'diff', '--cached', '-U0']),
  ]);

  if (diffUnstaged.code !== 0 || diffCached.code !== 0) {
    return {
      ok: false,
      beaconClean,
      designBoundaryClean: false,
      strictSiblingClean: false,
      externalDirtyCount: statusLines.length,
      protectedPathHits,
      diffRefHits: [],
      detail: `git diff failed (unstaged=${diffUnstaged.code}, cached=${diffCached.code}): ${diffUnstaged.stderr || diffCached.stderr}`,
    };
  }

  const diffRefHits = [
    ...findDesignRefsInDiff(diffUnstaged.stdout, 'unstaged'),
    ...findDesignRefsInDiff(diffCached.stdout, 'cached'),
  ];

  const designBoundaryClean = protectedPathHits.length === 0 && diffRefHits.length === 0;
  const detail = designBoundaryClean
    ? statusLines.length === 0
      ? 'beaconClean=true, designBoundaryClean=true (externalDirtyCount=0)'
      : `designBoundaryClean=true (externalDirtyCount=${statusLines.length}, sample=${samplePaths.join(', ')})`
    : `designBoundaryClean=false (protectedPathHits=${JSON.stringify(protectedPathHits.slice(0, 5))}, diffRefHits=${JSON.stringify(diffRefHits.slice(0, 5))}, externalDirtyCount=${statusLines.length})`;

  return {
    ok: designBoundaryClean,
    beaconClean,
    designBoundaryClean,
    strictSiblingClean: false,
    externalDirtyCount: statusLines.length,
    protectedPathHits,
    diffRefHits,
    detail,
  };
}

export function runPlaywright(payload, { timeoutMs = 180000 } = {}) {
  const started = Date.now();
  return new Promise((resolve) => {
    const child = spawn(PYTHON_BIN, [DRIVER_PATH], {
      cwd: REPO_ROOT,
      env: process.env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const timer =
      timeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            child.kill('SIGTERM');
          }, timeoutMs)
        : null;

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.on('error', (err) => {
      if (timer) clearTimeout(timer);
      resolve({
        ok: false,
        suite: payload?.suite ?? 'unknown',
        checks: [],
        cspViolations: [],
        consoleErrors: [],
        pageErrors: [],
        failedRequests: [],
        externalRequests: [],
        error: `Failed to spawn ${PYTHON_BIN}: ${err.message}`,
        durationMs: Date.now() - started,
      });
    });
    child.on('close', (code) => {
      if (timer) clearTimeout(timer);
      const trimmed = stdout.trim();
      try {
        const parsed = JSON.parse(trimmed);
        resolve({
          ...parsed,
          exitCode: code ?? -1,
          stderr: stderr.trim(),
          timedOut,
          durationMs: Date.now() - started,
        });
      } catch (parseErr) {
        resolve({
          ok: false,
          suite: payload?.suite ?? 'unknown',
          checks: [],
          cspViolations: [],
          consoleErrors: [],
          pageErrors: [],
          failedRequests: [],
          externalRequests: [],
          error:
            `Invalid JSON from playwright_driver.py (exit ${code}, timedOut=${timedOut}): ` +
            `${parseErr.message}\nSTDOUT: ${trimmed.slice(0, 600)}\nSTDERR: ${stderr.slice(0, 600)}`,
          durationMs: Date.now() - started,
        });
      }
    });

    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

export function hasLightDark(text) {
  return /light-dark\s*\(/i.test(String(text ?? ''));
}

export function parseCssColor(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s || hasLightDark(s) || /^var\(/i.test(s)) return null;

  const hexMatch = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(s);
  if (hexMatch) {
    const h = hexMatch[1];
    if (h.length === 3 || h.length === 4) {
      const r = Number.parseInt(h[0] + h[0], 16);
      const g = Number.parseInt(h[1] + h[1], 16);
      const b = Number.parseInt(h[2] + h[2], 16);
      const a = h.length === 4 ? Number.parseInt(h[3] + h[3], 16) / 255 : 1;
      return { r, g, b, a };
    }
    const r = Number.parseInt(h.slice(0, 2), 16);
    const g = Number.parseInt(h.slice(2, 4), 16);
    const b = Number.parseInt(h.slice(4, 6), 16);
    const a = h.length === 8 ? Number.parseInt(h.slice(6, 8), 16) / 255 : 1;
    return { r, g, b, a };
  }

  const rgbComma = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+%?))?\s*\)$/i;
  const m1 = rgbComma.exec(s);
  if (m1) {
    const aRaw = m1[4];
    const a = aRaw
      ? aRaw.endsWith('%')
        ? Number.parseFloat(aRaw) / 100
        : Number.parseFloat(aRaw)
      : 1;
    return {
      r: Math.round(Number.parseFloat(m1[1])),
      g: Math.round(Number.parseFloat(m1[2])),
      b: Math.round(Number.parseFloat(m1[3])),
      a,
    };
  }

  const rgbSpace = /^rgba?\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/i;
  const m2 = rgbSpace.exec(s);
  if (m2) {
    const aRaw = m2[4];
    const a = aRaw
      ? aRaw.endsWith('%')
        ? Number.parseFloat(aRaw) / 100
        : Number.parseFloat(aRaw)
      : 1;
    return {
      r: Math.round(Number.parseFloat(m2[1])),
      g: Math.round(Number.parseFloat(m2[2])),
      b: Math.round(Number.parseFloat(m2[3])),
      a,
    };
  }

  return null;
}

export function isConcreteColor(raw) {
  if (typeof raw !== 'string') return false;
  const s = raw.trim();
  if (!s || hasLightDark(s) || /\bvar\(/i.test(s)) return false;
  if (parseCssColor(s) !== null) return true;
  return /^(oklch|oklab|color|hsl|hsla|lab|lch)\(/i.test(s);
}

export function normalizeHex(raw) {
  const c = parseCssColor(raw);
  if (!c) return null;
  if (c.a < 0.999) {
    return `rgb(${c.r} ${c.g} ${c.b} / ${Number(c.a.toFixed(3))})`;
  }
  return `#${[c.r, c.g, c.b]
    .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0'))
    .join('')}`;
}

export function compositeRgb(fg, bg) {
  const alpha = Math.max(0, Math.min(1, fg.a ?? 1));
  return {
    r: Math.round(fg.r * alpha + bg.r * (1 - alpha)),
    g: Math.round(fg.g * alpha + bg.g * (1 - alpha)),
    b: Math.round(fg.b * alpha + bg.b * (1 - alpha)),
    a: 1,
  };
}

export function relativeLuminance({ r, g, b }) {
  const channel = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(fgRaw, bgRaw, baseBgRaw = '#ffffff') {
  const fg = parseCssColor(fgRaw);
  const bg = parseCssColor(bgRaw);
  const baseBg = parseCssColor(baseBgRaw) ?? { r: 255, g: 255, b: 255, a: 1 };
  if (!fg || !bg) return null;
  const solidBg = bg.a < 1 ? compositeRgb(bg, baseBg) : bg;
  const solidFg = fg.a < 1 ? compositeRgb(fg, solidBg) : fg;
  const l1 = relativeLuminance(solidFg);
  const l2 = relativeLuminance(solidBg);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

export function assertConcentricRadius(outerPx, insetPx, innerPx, tolerance = 0.75) {
  const expected = Math.max(0, outerPx - insetPx);
  return Math.abs(innerPx - expected) <= tolerance;
}

export function makeCheck(id, feature, tier, passed, detail, data = {}) {
  return {
    id,
    feature,
    tier,
    passed: Boolean(passed),
    detail: String(detail ?? ''),
    data,
  };
}

export function summarizeResults(tierEntries) {
  const allChecks = [];
  const byTier = {};
  for (const entry of tierEntries) {
    const checks = entry.checks ?? [];
    const passed = checks.filter((c) => c.passed).length;
    const failed = checks.length - passed;
    byTier[entry.tier] = {
      ok: failed === 0 && (entry.ok ?? true),
      total: checks.length,
      passed,
      failed,
      durationMs: entry.durationMs ?? 0,
      missingTargets: entry.missingTargets ?? [],
    };
    allChecks.push(...checks);
  }
  const total = allChecks.length;
  const passed = allChecks.filter((c) => c.passed).length;
  const failed = total - passed;
  const hasMissing = Object.values(byTier).some((t) => (t.missingTargets?.length ?? 0) > 0);
  return {
    ok: failed === 0 && !hasMissing,
    hasMissingTargets: hasMissing,
    total,
    passed,
    failed,
    byTier,
    checks: allChecks,
    generatedAt: new Date().toISOString(),
  };
}

export function formatSummary(report) {
  const lines = [];
  lines.push(
    `E2E Summary: ${report.ok ? 'PASS' : 'FAIL'} (${report.passed}/${report.total} passed, ${report.failed} failed)`,
  );
  for (const [tier, stats] of Object.entries(report.byTier)) {
    const missing =
      stats.missingTargets && stats.missingTargets.length > 0
        ? ` [MISSING: ${stats.missingTargets.join(', ')}]`
        : '';
    lines.push(
      `  - ${tier}: ${stats.ok ? 'PASS' : 'FAIL'} (${stats.passed}/${stats.total}) in ${stats.durationMs}ms${missing}`,
    );
  }
  const failures = report.checks.filter((c) => !c.passed);
  if (failures.length > 0) {
    lines.push('Failed checks:');
    for (const f of failures.slice(0, 40)) {
      lines.push(`  [${f.tier}] ${f.id}: ${f.detail}`);
    }
    if (failures.length > 40) {
      lines.push(`  ... and ${failures.length - 40} more failures`);
    }
  }
  return lines.join('\n');
}
