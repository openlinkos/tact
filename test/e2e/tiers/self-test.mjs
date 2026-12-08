import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { BENCHMARK_CSP_HEADER, STRICT_CSP_HEADER, startCspServer } from '../csp-server.mjs';
import {
  ACCENT_HEX_MAP,
  BENCHMARK_ROUTE,
  CLASSIC_REGISTRY_ITEMS,
  CLASSIC_SHOWCASE_ROUTES,
  OPTICAL_ACCENTS,
  OPTICAL_REGISTRY_ITEMS,
  REGISTRY_ITEMS_COUNT,
  SHOWCASE_ROUTES,
  V3_REGISTRY_ITEMS,
  V4_REGISTRY_ITEMS,
  V5_REGISTRY_ITEMS,
} from '../lib/constants.mjs';
import {
  assertConcentricRadius,
  checkBeaconBoundary,
  contrastRatio,
  createScratchDir,
  execCmd,
  isConcreteColor,
  makeCheck,
  normalizeHex,
  PYTHON_BIN,
  REPO_ROOT,
  removeScratchDir,
  runPlaywright,
} from '../lib/report.mjs';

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

function writeFixtureFiles(dir) {
  const cobaltHex = ACCENT_HEX_MAP.cobalt;
  fs.writeFileSync(
    path.join(dir, 'st01.css'),
    [
      ':root {',
      '  --ol-color-bg: #fcfcfd;',
      `  --ol-color-accent-solid: ${cobaltHex};`,
      '  font-size: 16px;',
      '}',
      '* { box-sizing: border-box; }',
      'body { margin: 0; padding: 16px; background: var(--ol-color-bg); color: #1e1f24; font-size: 14px; }',
      'h1 { font-size: 24px; margin: 0 0 12px; }',
      'button { background: var(--ol-color-accent-solid); color: #ffffff; border: 0; padding: 8px 16px; font-size: 14px; }',
      '',
    ].join('\n'),
  );
  fs.writeFileSync(path.join(dir, 'st01.js'), 'window.__st01Ready = true;\n');
  fs.writeFileSync(
    path.join(dir, 'st01.html'),
    [
      '<!doctype html><html lang="en"><head><meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      '<title>ST-01</title><link rel="stylesheet" href="/st01.css"></head>',
      '<body><h1>Self Test Passing</h1><p>Concrete tokens and strict CSP.</p>',
      '<button type="button">Primary Action</button>',
      '<script src="/st01.js"></script></body></html>',
      '',
    ].join('\n'),
  );

  // ST-02: inline <style> injection
  fs.writeFileSync(
    path.join(dir, 'st02.js'),
    [
      'const st = document.createElement("style");',
      'st.textContent = "body { color: red; }";',
      'document.head.appendChild(st);',
      '',
    ].join('\n'),
  );
  fs.writeFileSync(
    path.join(dir, 'st02.html'),
    [
      '<!doctype html><html lang="en"><head><meta charset="utf-8">',
      '<title>ST-02</title><link rel="stylesheet" href="/st01.css"></head>',
      '<body><h1>ST-02</h1><button type="button">Action</button>',
      '<script src="/st02.js"></script></body></html>',
      '',
    ].join('\n'),
  );

  // ST-03: setAttribute('style', ...)
  fs.writeFileSync(
    path.join(dir, 'st03.js'),
    [
      'const target = document.getElementById("target");',
      'if (target) target.setAttribute("style", "color: red");',
      '',
    ].join('\n'),
  );
  fs.writeFileSync(
    path.join(dir, 'st03.html'),
    [
      '<!doctype html><html lang="en"><head><meta charset="utf-8">',
      '<title>ST-03</title><link rel="stylesheet" href="/st01.css"></head>',
      '<body><h1>ST-03</h1><p id="target">Target</p><button type="button">Action</button>',
      '<script src="/st03.js"></script></body></html>',
      '',
    ].join('\n'),
  );

  // ST-04: light-dark() token
  fs.writeFileSync(
    path.join(dir, 'st04.css'),
    ':root { --ol-color-bad: light-dark(#ffffff, #000000); --ol-color-bg: #fcfcfd; }\n',
  );
  fs.writeFileSync(
    path.join(dir, 'st04.html'),
    [
      '<!doctype html><html lang="en"><head><meta charset="utf-8">',
      '<title>ST-04</title><link rel="stylesheet" href="/st04.css"></head>',
      '<body><h1>ST-04</h1><p>light-dark negative control</p><button type="button">Action</button></body></html>',
      '',
    ].join('\n'),
  );

  // ST-05: 900px overflow on 375px viewport + 9px font
  fs.writeFileSync(
    path.join(dir, 'st05.css'),
    [
      'body { margin: 0; font-size: 14px; }',
      '.wide { width: 900px; height: 20px; background: #0067e8; }',
      '.tiny { font-size: 9px; }',
      '',
    ].join('\n'),
  );
  fs.writeFileSync(
    path.join(dir, 'st05.html'),
    [
      '<!doctype html><html lang="en"><head><meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      '<title>ST-05</title><link rel="stylesheet" href="/st05.css"></head>',
      '<body><h1>ST-05</h1><div class="wide">wide</div><p class="tiny">tiny 9px text</p></body></html>',
      '',
    ].join('\n'),
  );

  // ST-06: low-contrast #93c5fd / #ffffff button
  fs.writeFileSync(
    path.join(dir, 'st06.css'),
    'button { background: #93c5fd; color: #ffffff; border: 0; padding: 8px 16px; font-size: 14px; }\n',
  );
  fs.writeFileSync(
    path.join(dir, 'st06.html'),
    [
      '<!doctype html><html lang="en"><head><meta charset="utf-8">',
      '<title>ST-06</title><link rel="stylesheet" href="/st06.css"></head>',
      '<body><h1>ST-06</h1><button type="button">Low Contrast</button></body></html>',
      '',
    ].join('\n'),
  );

  // ST-11: concentricity positive & negative synthetic probes
  fs.writeFileSync(
    path.join(dir, 'st11.css'),
    [
      '.outer-good { border-radius: 16px; padding: 8px; background: #eef2f6; }',
      '.inner-good { border-radius: 8px; padding: 8px; background: #ffffff; }',
      '.outer-clamp { border-radius: 16px; padding: 20px; background: #eef2f6; }',
      '.inner-clamp { border-radius: 0px; padding: 8px; background: #ffffff; }',
      '.outer-bad { border-radius: 16px; padding: 8px; background: #eef2f6; }',
      '.inner-bad { border-radius: 16px; padding: 8px; background: #ffffff; }',
      '',
    ].join('\n'),
  );
  fs.writeFileSync(
    path.join(dir, 'st11.html'),
    [
      '<!doctype html><html lang="en"><head><meta charset="utf-8">',
      '<title>ST-11</title><link rel="stylesheet" href="/st11.css"></head>',
      '<body><h1>ST-11</h1>',
      '<div id="outer-good" class="outer-good"><div id="inner-good" class="inner-good">Good</div></div>',
      '<div id="outer-clamp" class="outer-clamp"><div id="inner-clamp" class="inner-clamp">Clamped</div></div>',
      '<div id="outer-bad" class="outer-bad"><div id="inner-bad" class="inner-bad">Broken</div></div>',
      '</body></html>',
      '',
    ].join('\n'),
  );

  // ST-12: reduced-transparency positive & negative synthetic probes
  fs.writeFileSync(
    path.join(dir, 'st12.css'),
    [
      '.glass-good, .glass-bad { backdrop-filter: blur(16px); background: rgba(255, 255, 255, 0.72); padding: 12px; }',
      '@media (prefers-reduced-transparency: reduce) {',
      '  .glass-good { backdrop-filter: none; background: #ffffff; }',
      '}',
      '',
    ].join('\n'),
  );
  fs.writeFileSync(
    path.join(dir, 'st12.html'),
    [
      '<!doctype html><html lang="en"><head><meta charset="utf-8">',
      '<title>ST-12</title><link rel="stylesheet" href="/st12.css"></head>',
      '<body><h1>ST-12</h1>',
      '<div id="glass-good" class="glass-good">Opaque Fallback</div>',
      '<div id="glass-bad" class="glass-bad">Still Translucent</div>',
      '</body></html>',
      '',
    ].join('\n'),
  );
}

export async function runSelfTest() {
  const started = Date.now();
  const scratch = createScratchDir('self-test-');
  const checks = [];
  let srv = null;
  let secSrv = null;

  try {
    const pubRoot = path.join(scratch, 'pub');
    const secOuter = path.join(scratch, 'secret.txt');
    fs.mkdirSync(pubRoot, { recursive: true });
    fs.writeFileSync(secOuter, 'TOP_SECRET', 'utf8');
    fs.writeFileSync(
      path.join(pubRoot, 'index.html'),
      '<!doctype html><html><body>SPA</body></html>',
    );
    fs.symlinkSync(secOuter, path.join(pubRoot, 'symlink-secret.txt'));
    writeFixtureFiles(pubRoot);

    srv = await startCspServer({ rootDir: pubRoot, spaFallback: true });
    secSrv = srv;

    // Verify strict CSP headers + 404 semantics on csp-server.mjs
    const htmlRes = await fetch(`${srv.url}/st01.html`);
    const missingJsonRes = await fetch(`${srv.url}/r/missing.json`);
    const missingCssRes = await fetch(`${srv.url}/missing.css`);
    const headerOk =
      htmlRes.status === 200 &&
      htmlRes.headers.get('content-security-policy') === STRICT_CSP_HEADER &&
      htmlRes.headers.get('x-content-type-options') === 'nosniff' &&
      htmlRes.headers.get('cache-control') === 'no-store' &&
      missingJsonRes.status === 404 &&
      missingCssRes.status === 404;

    const driverRes = await runPlaywright({
      suite: 'self_test',
      baseUrl: srv.url,
      cases: [
        { id: 'ST-01-desktop', path: '/st01.html', viewport: { width: 1440, height: 900 } },
        { id: 'ST-01-mobile', path: '/st01.html', viewport: { width: 375, height: 812 } },
        { id: 'ST-02', path: '/st02.html', viewport: { width: 1440, height: 900 } },
        { id: 'ST-03', path: '/st03.html', viewport: { width: 1440, height: 900 } },
        { id: 'ST-04', path: '/st04.html', viewport: { width: 1440, height: 900 } },
        { id: 'ST-05', path: '/st05.html', viewport: { width: 375, height: 812 } },
        { id: 'ST-06', path: '/st06.html', viewport: { width: 1440, height: 900 } },
        {
          id: 'ST-11',
          path: '/st11.html',
          viewport: { width: 1440, height: 900 },
          concentricProbes: [
            { outer: '#outer-good', inner: '#inner-good' },
            { outer: '#outer-clamp', inner: '#inner-clamp' },
            { outer: '#outer-bad', inner: '#inner-bad' },
          ],
        },
        {
          id: 'ST-12',
          path: '/st12.html',
          viewport: { width: 1440, height: 900 },
          reducedTransparencyProbes: ['#glass-good', '#glass-bad'],
        },
      ],
    });

    if (driverRes.error) {
      return {
        tier: 'self-test',
        ok: false,
        durationMs: Date.now() - started,
        checks: [makeCheck('ST-00', 'F9', 'self-test', false, driverRes.error)],
      };
    }

    const byId = new Map((driverRes.cases ?? []).map((c) => [c.id, c]));
    const st01d = byId.get('ST-01-desktop');
    const st01m = byId.get('ST-01-mobile');
    const st02 = byId.get('ST-02');
    const st03 = byId.get('ST-03');
    const st04 = byId.get('ST-04');
    const st05 = byId.get('ST-05');
    const st06 = byId.get('ST-06');
    const st11 = byId.get('ST-11');
    const st12 = byId.get('ST-12');

    const st01Accent = st01d?.computedVars?.['--ol-color-accent-solid'] ?? '';
    const st01Contrast = st01d?.buttonColors
      ? contrastRatio(st01d.buttonColors.fg, st01d.buttonColors.bg)
      : null;

    const st01Pass = Boolean(
      headerOk &&
        st01d &&
        st01m &&
        st01d.cspViolations.length === 0 &&
        st01d.consoleErrors.length === 0 &&
        st01d.pageErrors.length === 0 &&
        isConcreteColor(st01Accent) &&
        normalizeHex(st01Accent) === ACCENT_HEX_MAP.cobalt &&
        st01Contrast !== null &&
        st01Contrast >= 4.5 &&
        !st01d.dom.overflow &&
        !st01m.dom.overflow &&
        st01d.dom.h1Count === 1 &&
        st01d.dom.minFontSize >= 11,
    );

    checks.push(
      makeCheck(
        'ST-01',
        'F9',
        'self-test',
        st01Pass,
        `headerOk=${headerOk}, accent=${st01Accent}, concrete=${isConcreteColor(st01Accent)}, ` +
          `norm=${normalizeHex(st01Accent)}, contrast=${st01Contrast?.toFixed(2)}, ` +
          `csp=${st01d?.cspViolations.length}, pageErrs=${JSON.stringify(st01d?.pageErrors)}, ` +
          `consoleErrs=${JSON.stringify(st01d?.consoleErrors)}, ` +
          `h1=${st01d?.dom.h1Count}, minFs=${st01d?.dom.minFontSize}, ` +
          `overflow=${st01d?.dom.overflow}/${st01m?.dom.overflow}`,
      ),
      makeCheck(
        'ST-02',
        'F9',
        'self-test',
        Boolean(st02 && st02.cspViolations.length >= 1),
        `Inline <style> captured ${st02?.cspViolations.length ?? 0} CSP violation(s): ` +
          `${st02?.cspViolations[0]?.effectiveDirective ?? 'none'}`,
      ),
      makeCheck(
        'ST-03',
        'F9',
        'self-test',
        Boolean(st03 && st03.cspViolations.length >= 1),
        `setAttribute('style') captured ${st03?.cspViolations.length ?? 0} CSP violation(s): ` +
          `${st03?.cspViolations[0]?.effectiveDirective ?? 'none'}`,
      ),
      makeCheck(
        'ST-04',
        'F9',
        'self-test',
        Boolean(
          st04 &&
            st04.lightDarkVars.length >= 1 &&
            !isConcreteColor(st04.computedVars?.['--ol-color-bad']),
        ),
        `light-dark() negative control detected: ${JSON.stringify(st04?.lightDarkVars ?? [])}`,
      ),
      makeCheck(
        'ST-05',
        'F9',
        'self-test',
        Boolean(st05?.dom.overflow && st05.dom.minFontSize < 11),
        `Overflow=${st05?.dom.overflow} (${st05?.dom.scrollWidth}>${st05?.dom.innerWidth}), ` +
          `minFontSize=${st05?.dom.minFontSize}px`,
      ),
      makeCheck(
        'ST-06',
        'F9',
        'self-test',
        Boolean(
          st06 &&
            st06.buttonContrast !== null &&
            st06.buttonContrast < 4.5 &&
            contrastRatio(st06.buttonColors.fg, st06.buttonColors.bg) < 4.5,
        ),
        `Low-contrast #93c5fd/#ffffff caught: ratio=${st06?.buttonContrast?.toFixed(2)} < 4.5`,
      ),
    );

    // ST-07: csp-server SPA fallback across CLASSIC_SHOWCASE_ROUTES (STRICT_CSP) + /benchmark (BENCHMARK_CSP) + 404/400/403/405 semantics
    const bmSrv = await startCspServer({
      rootDir: pubRoot,
      spaFallback: true,
      benchmarkRouteCsp: true,
    });
    let bmChecksOk = false;
    try {
      const classicStatuses = await Promise.all(
        CLASSIC_SHOWCASE_ROUTES.map(async (rt) => {
          const r = await fetch(`${bmSrv.url}${rt}`);
          return {
            rt,
            status: r.status,
            cspOk: r.headers.get('content-security-policy') === STRICT_CSP_HEADER,
          };
        }),
      );
      const bmRes = await fetch(`${bmSrv.url}${BENCHMARK_ROUTE}`);
      const bmBadR = await fetch(`${bmSrv.url}/r/bad.txt`);
      bmChecksOk =
        classicStatuses.every((s) => s.status === 200 && s.cspOk) &&
        bmRes.status === 200 &&
        bmRes.headers.get('content-security-policy') === BENCHMARK_CSP_HEADER &&
        bmBadR.status === 404 &&
        bmBadR.headers.get('content-security-policy') === STRICT_CSP_HEADER;
    } finally {
      await bmSrv.close().catch(() => {});
    }

    const spaStatuses = await Promise.all(
      CLASSIC_SHOWCASE_ROUTES.map(async (rt) => {
        const r = await fetch(`${secSrv.url}${rt}`);
        return {
          rt,
          status: r.status,
          cspOk: r.headers.get('content-security-policy') === STRICT_CSP_HEADER,
        };
      }),
    );
    const badTxtRes = await fetch(`${secSrv.url}/r/bad.txt`);
    const webpRes = await fetch(`${secSrv.url}/missing.webp`);
    const badUriRes = await rawHttpGet(secSrv.url, '/%E0%A4%A');
    const encTravRes = await rawHttpGet(secSrv.url, '/%2e%2e/secret.txt');
    const rawTravRes = await rawHttpGet(secSrv.url, '/../secret');
    const symRes = await fetch(`${secSrv.url}/symlink-secret.txt`);
    const postRes = await fetch(`${secSrv.url}/r/registry.json`, { method: 'POST' });
    const st07Pass =
      bmChecksOk &&
      spaStatuses.every((s) => s.status === 200 && s.cspOk) &&
      badTxtRes.status === 404 &&
      webpRes.status === 404 &&
      badUriRes.status === 400 &&
      encTravRes.status === 403 &&
      rawTravRes.status === 403 &&
      symRes.status === 403 &&
      postRes.status === 405 &&
      (postRes.headers.get('allow') ?? '').includes('GET') &&
      (postRes.headers.get('allow') ?? '').includes('HEAD');
    checks.push(
      makeCheck(
        'ST-07',
        'F9',
        'self-test',
        st07Pass,
        `SPA 5 classic routes=${spaStatuses.every((s) => s.status === 200 && s.cspOk)}, benchmarkRouteCsp=${bmChecksOk}, /r/bad.txt=${badTxtRes.status}, missing.webp=${webpRes.status}, badUri=${badUriRes.status}, encTrav=${encTravRes.status}, rawTrav=${rawTravRes.status}, sym=${symRes.status}, post=${postRes.status} (Allow=${postRes.headers.get('allow')})`,
      ),
    );

    // ST-08: checkBeaconBoundary Option A vs strictSiblingClean + removeScratchDir escape guard
    const repoDir = path.join(scratch, 'beacon-probe');
    fs.mkdirSync(repoDir, { recursive: true });
    const git = (args) => execCmd('git', ['-C', repoDir, ...args], { cwd: repoDir });
    await git(['init']);
    await git(['config', 'user.email', 'st08@openlinkos.local']);
    await git(['config', 'user.name', 'ST08']);
    fs.writeFileSync(path.join(repoDir, 'README.md'), '# Beacon\n', 'utf8');
    await git(['add', '-A']);
    await git(['commit', '-m', 'init']);
    fs.writeFileSync(path.join(repoDir, 'unrelated.txt'), 'dirty\n', 'utf8');
    const optA = await checkBeaconBoundary({ beaconRoot: repoDir, strictSiblingClean: false });
    const strictFail = await checkBeaconBoundary({ beaconRoot: repoDir, strictSiblingClean: true });
    fs.writeFileSync(
      path.join(repoDir, 'README.md'),
      '# Beacon\nimport "@openlinkos/tact-showcase";\n',
      'utf8',
    );
    const showcaseRefFail = await checkBeaconBoundary({
      beaconRoot: repoDir,
      strictSiblingClean: false,
    });
    let escapeThrew = false;
    try {
      removeScratchDir(REPO_ROOT);
    } catch {
      escapeThrew = true;
    }
    checks.push(
      makeCheck(
        'ST-08',
        'F10',
        'self-test',
        optA.ok && !strictFail.ok && !showcaseRefFail.ok && escapeThrew,
        `OptionA=${optA.ok}, strictClean=${!strictFail.ok}, showcaseRefCaught=${!showcaseRefFail.ok}, removeScratchDirGuard=${escapeThrew}`,
      ),
    );

    // ST-09: playwright_driver.py py_compile + unknown suite structured JSON error
    const pycacheDir = path.join(scratch, 'pycache');
    fs.mkdirSync(pycacheDir, { recursive: true });
    const pyCompileRes = await execCmd(
      PYTHON_BIN,
      ['-m', 'py_compile', 'test/e2e/playwright_driver.py'],
      {
        cwd: REPO_ROOT,
        env: { ...process.env, PYTHONPYCACHEPREFIX: pycacheDir },
      },
    );
    const unknownSuiteRes = await runPlaywright({ suite: 'unknown_probe_suite' });
    checks.push(
      makeCheck(
        'ST-09',
        'F9',
        'self-test',
        pyCompileRes.code === 0 &&
          unknownSuiteRes.ok === false &&
          typeof unknownSuiteRes.error === 'string' &&
          unknownSuiteRes.error.includes('Unknown suite'),
        `py_compile=${pyCompileRes.code}, unknownSuite ok=${unknownSuiteRes.ok} err=${unknownSuiteRes.error}`,
      ),
    );

    // ST-10: tier1..4 module exports + constants + run.mjs --help
    const [t1, t2, t3, t4] = await Promise.all([
      import('./tier1.mjs'),
      import('./tier2.mjs'),
      import('./tier3.mjs'),
      import('./tier4.mjs'),
    ]);
    const helpRes = await execCmd(process.execPath, ['test/e2e/run.mjs', '--help'], {
      cwd: REPO_ROOT,
    });
    const exportsOk =
      typeof t1.runTier1 === 'function' &&
      typeof t1.runTier1FastChecks === 'function' &&
      typeof t2.runTier2 === 'function' &&
      typeof t3.runTier3 === 'function' &&
      typeof t4.runTier4 === 'function' &&
      OPTICAL_ACCENTS.length === 6 &&
      CLASSIC_SHOWCASE_ROUTES.length === 5 &&
      SHOWCASE_ROUTES.length === 6 &&
      CLASSIC_REGISTRY_ITEMS.length === 24 &&
      OPTICAL_REGISTRY_ITEMS.length === 9 &&
      V3_REGISTRY_ITEMS.length === 23 &&
      V4_REGISTRY_ITEMS.length === 4 &&
      V5_REGISTRY_ITEMS.length === 2 &&
      REGISTRY_ITEMS_COUNT === 62 &&
      helpRes.code === 0;
    checks.push(
      makeCheck(
        'ST-10',
        'F9',
        'self-test',
        exportsOk,
        `tier1..4 exports ok=${exportsOk}, run.mjs --help exit=${helpRes.code}`,
      ),
    );

    // ST-11: Concentricity positive & negative controls
    const cProbes = st11?.concentricProbes ?? [];
    const cGood = cProbes[0];
    const cClamp = cProbes[1];
    const cBad = cProbes[2];
    const st11Ok = Boolean(
      cGood &&
        cClamp &&
        cBad &&
        assertConcentricRadius(cGood.outerRadius, cGood.inset, cGood.innerRadius) &&
        assertConcentricRadius(cClamp.outerRadius, cClamp.inset, cClamp.innerRadius) &&
        cClamp.innerRadius === 0 &&
        !assertConcentricRadius(cBad.outerRadius, cBad.inset, cBad.innerRadius),
    );
    checks.push(
      makeCheck(
        'ST-11',
        'F2,F9',
        'self-test',
        st11Ok,
        `Concentricity pos=${cGood?.outerRadius}-${cGood?.inset}->${cGood?.innerRadius}, clamp=${cClamp?.outerRadius}-${cClamp?.inset}->${cClamp?.innerRadius}, negCaught=${cBad ? !assertConcentricRadius(cBad.outerRadius, cBad.inset, cBad.innerRadius) : false}`,
      ),
    );

    // ST-12: Reduced-transparency emulation positive & negative controls
    const rtProbes = st12?.reducedTransparencyProbes ?? [];
    const rtGood = rtProbes[0];
    const rtBad = rtProbes[1];
    const st12Ok = Boolean(
      st12?.reducedTransparencyMatched === true &&
        rtGood &&
        rtBad &&
        rtGood.backdropFilter === 'none' &&
        rtGood.alpha >= 0.999 &&
        rtBad.backdropFilter !== 'none' &&
        rtBad.alpha < 0.999,
    );
    checks.push(
      makeCheck(
        'ST-12',
        'F5,F9',
        'self-test',
        st12Ok,
        `reducedTransparency matched=${st12?.reducedTransparencyMatched}, good(blur=${rtGood?.backdropFilter},alpha=${rtGood?.alpha}), negCaught(blur=${rtBad?.backdropFilter},alpha=${rtBad?.alpha})`,
      ),
    );

    return {
      tier: 'self-test',
      ok: checks.every((c) => c.passed),
      durationMs: Date.now() - started,
      checks,
    };
  } finally {
    if (srv) {
      await srv.close().catch(() => {});
    }
    removeScratchDir(scratch);
  }
}
