import { execFileSync, spawn } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(pkgRoot, '..', '..');
const distR = join(pkgRoot, 'dist', 'r');
const tokensDist = join(repoRoot, 'packages', 'tokens', 'dist');
function resolvePythonBin(): string {
  if (process.env.PYTHON_BIN) return process.env.PYTHON_BIN;
  const candidates =
    process.platform === 'win32'
      ? ['python', 'python3']
      : ['python3', 'python', '/opt/anaconda3/bin/python3'];
  for (const bin of candidates) {
    if (bin.startsWith('/') && !existsSync(bin)) continue;
    try {
      execFileSync(bin, ['-c', 'import playwright'], { stdio: 'ignore' });
      return bin;
    } catch {
      // Try next candidate
    }
  }
  return process.platform === 'win32' ? 'python' : 'python3';
}

const PYTHON_BIN = resolvePythonBin();

async function waitForTokensDist(timeoutMs = 15_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (
      existsSync(join(tokensDist, 'index.d.ts')) &&
      existsSync(join(tokensDist, 'data.d.ts')) &&
      existsSync(join(tokensDist, 'tokens.json'))
    ) {
      return;
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('Timed out waiting for @openlinkos/tact-tokens dist/ artifacts');
}

async function packTokensTarball(destDir: string): Promise<string> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await waitForTokensDist();
    runCmd(
      'pnpm',
      ['--filter', '@openlinkos/tact-tokens', 'pack', '--pack-destination', destDir],
      repoRoot,
    );
    const tgz = readdirSync(destDir).find((f) => f.endsWith('.tgz'));
    if (tgz) {
      const tgzPath = join(destDir, tgz);
      const list = runCmd('tar', ['-tzf', tgz], destDir);
      if (list.includes('dist/index.d.ts') && list.includes('dist/tokens.css')) {
        return tgzPath;
      }
      rmSync(tgzPath, { force: true });
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('Failed to pack complete @openlinkos/tact-tokens tarball');
}

const STRICT_CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
};

interface RegistryPayload {
  name: string;
  dependencies?: string[];
  registryDependencies?: string[];
  files: Array<{
    path: string;
    target: string;
    content: string;
  }>;
}

function loadItem(name: string): RegistryPayload {
  return JSON.parse(readFileSync(join(distR, `${name}.json`), 'utf8')) as RegistryPayload;
}

function collectTransitiveItems(entryNames: readonly string[]): RegistryPayload[] {
  const visited = new Set<string>();
  const queue = [...entryNames];
  const out: RegistryPayload[] = [];
  while (queue.length > 0) {
    const cur = queue.shift();
    if (!cur || visited.has(cur)) continue;
    visited.add(cur);
    const item = loadItem(cur);
    out.push(item);
    for (const dep of item.registryDependencies ?? []) {
      if (!visited.has(dep)) queue.push(dep);
    }
  }
  return out;
}

function runCmd(cmd: string, args: string[], cwd: string): string {
  try {
    return execFileSync(cmd, args, {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' },
      shell: process.platform === 'win32' && cmd === 'pnpm',
      stdio: 'pipe',
    });
  } catch (err) {
    const e = err as { stdout?: Buffer | string; stderr?: Buffer | string; message?: string };
    throw new Error(
      `Command failed: ${cmd} ${args.join(' ')}\nstdout:\n${String(e.stdout ?? '')}\nstderr:\n${String(e.stderr ?? '')}`,
    );
  }
}

function createConsumerProject(
  scratchRoot: string,
  tokensTgzPath: string,
  itemNames: readonly string[],
  mainTsx: string,
): { appDir: string; cssEntry: string } {
  const items = collectTransitiveItems(itemNames);
  const appDir = join(scratchRoot, 'consumer-app');
  mkdirSync(join(appDir, 'src'), { recursive: true });

  const deps: Record<string, string> = {
    '@openlinkos/tact-tokens': `file:${tokensTgzPath.replace(/\\/g, '/')}`,
    react: '19.3.1',
    'react-dom': '19.3.1',
  };

  for (const item of items) {
    for (const dep of item.dependencies ?? []) {
      const atIdx = dep.lastIndexOf('@');
      if (atIdx > 0) {
        const name = dep.slice(0, atIdx);
        const ver = dep.slice(atIdx + 1);
        if (name !== '@openlinkos/tact-tokens') {
          deps[name] = ver;
        }
      }
    }
  }

  writeFileSync(
    join(appDir, 'package.json'),
    JSON.stringify(
      {
        name: 'registry-consumer-test',
        private: true,
        type: 'module',
        scripts: {
          typecheck: 'tsc --noEmit',
          build: 'vite build',
        },
        dependencies: deps,
        devDependencies: {
          '@tailwindcss/vite': '4.3.5',
          '@types/react': '19.3.3',
          '@types/react-dom': '19.3.0',
          '@vitejs/plugin-react': '6.3.1',
          tailwindcss: '4.3.5',
          typescript: '7.0.2',
          vite: '8.3.4',
        },
      },
      null,
      2,
    ),
  );

  writeFileSync(
    join(appDir, 'tsconfig.json'),
    JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          lib: ['ES2023', 'DOM', 'DOM.Iterable'],
          module: 'ESNext',
          moduleResolution: 'Bundler',
          jsx: 'react-jsx',
          strict: true,
          noUnusedLocals: true,
          noUnusedParameters: true,
          verbatimModuleSyntax: true,
          isolatedModules: true,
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

  writeFileSync(
    join(appDir, 'vite.config.ts'),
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

  writeFileSync(
    join(appDir, 'index.html'),
    [
      '<!doctype html>',
      '<html lang="en" data-theme="light" data-brand="openlinkos" data-accent="cobalt">',
      '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Registry Consumer</title></head>',
      '<body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body>',
      '</html>',
      '',
    ].join('\n'),
  );

  const written: string[] = [];
  for (const item of items) {
    for (const f of item.files) {
      const targetPath = join(appDir, f.target);
      mkdirSync(dirname(targetPath), { recursive: true });
      writeFileSync(targetPath, f.content, 'utf8');
      written.push(f.target);
    }
  }

  const styleTarget = written.find((p) => p.endsWith('.css'));
  const cssEntry = join(appDir, 'src', 'index.css');
  writeFileSync(
    cssEntry,
    [
      '@import "tailwindcss";',
      '@import "@openlinkos/tact-tokens/tokens.css";',
      '@import "@openlinkos/tact-tokens/tailwind.css";',
      styleTarget ? `@import "./${styleTarget.replace(/^src\//, '')}";` : '',
      '',
    ]
      .filter(Boolean)
      .join('\n'),
  );

  writeFileSync(
    join(appDir, 'src', 'vite-env.d.ts'),
    '/// <reference types="vite/client" />\n',
    'utf8',
  );
  writeFileSync(join(appDir, 'src', 'main.tsx'), mainTsx, 'utf8');

  try {
    runCmd('pnpm', ['install', '--ignore-workspace', '--no-lockfile', '--prefer-offline'], appDir);
  } catch {
    runCmd('pnpm', ['install', '--ignore-workspace', '--no-lockfile'], appDir);
  }

  return { appDir, cssEntry };
}

async function startStrictCspServer(rootDir: string): Promise<{
  url: string;
  close: () => Promise<void>;
}> {
  const srv = createServer((req, res) => {
    const rawUrl = (req.url ?? '/').split('?')[0] ?? '/';
    const rel = rawUrl === '/' ? 'index.html' : rawUrl.replace(/^\/+/, '');
    const abs = resolve(rootDir, rel);
    if (!abs.startsWith(resolve(rootDir)) || !existsSync(abs)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = extname(abs);
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream',
      'Content-Security-Policy': STRICT_CSP,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    });
    res.end(readFileSync(abs));
  });

  await new Promise<void>((resolveListen) => {
    srv.listen(0, '127.0.0.1', () => resolveListen());
  });
  const addr = srv.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Failed to bind strict CSP server');
  }
  return {
    url: `http://127.0.0.1:${addr.port}`,
    close: () =>
      new Promise<void>((resolveClose) => {
        srv.close(() => resolveClose());
      }),
  };
}

function runPythonPlaywrightCheck(baseUrl: string): Promise<Record<string, unknown>> {
  const script = `
import json, struct, sys, zlib
from playwright.sync_api import sync_playwright

def _png_distinct_pixels(png_bytes: bytes) -> int:
    if not png_bytes.startswith(b'\\x89PNG\\r\\n\\x1a\\n'):
        return 0
    pos = 8
    w = h = bit_depth = color_type = 0
    idat = bytearray()
    while pos + 8 <= len(png_bytes):
        length, ctype = struct.unpack('>I4s', png_bytes[pos:pos + 8])
        data = png_bytes[pos + 8:pos + 8 + length]
        pos += 12 + length
        if ctype == b'IHDR':
            w, h, bit_depth, color_type = struct.unpack('>IIBB', data[:10])
        elif ctype == b'IDAT':
            idat.extend(data)
        elif ctype == b'IEND':
            break
    if w <= 0 or h <= 0 or bit_depth != 8 or color_type not in (2, 6):
        return 0
    bpp = 4 if color_type == 6 else 3
    stride = w * bpp
    raw = zlib.decompress(bytes(idat))
    prev = bytearray(stride)
    ref = None
    distinct = 0
    offset = 0
    for _ in range(h):
        ftype = raw[offset]
        offset += 1
        row = bytearray(raw[offset:offset + stride])
        offset += stride
        if ftype == 1:
            for i in range(bpp, stride):
                row[i] = (row[i] + row[i - bpp]) & 0xFF
        elif ftype == 2:
            for i in range(stride):
                row[i] = (row[i] + prev[i]) & 0xFF
        elif ftype == 3:
            for i in range(stride):
                left = row[i - bpp] if i >= bpp else 0
                row[i] = (row[i] + ((left + prev[i]) >> 1)) & 0xFF
        elif ftype == 4:
            for i in range(stride):
                a = row[i - bpp] if i >= bpp else 0
                b = prev[i]
                c = prev[i - bpp] if i >= bpp else 0
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                row[i] = (row[i] + pr) & 0xFF
        if ref is None:
            ref = bytes(row[:bpp])
        for i in range(0, stride, bpp):
            if abs(row[i] - ref[0]) + abs(row[i + 1] - ref[1]) + abs(row[i + 2] - ref[2]) > 12:
                distinct += 1
        prev = row
    return distinct

base_url = sys.argv[1]
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    page = ctx.new_page()
    csp_violations = []
    console_errors = []
    page_errors = []
    failed_requests = []

    page.add_init_script("""
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__cspViolations.push({
          directive: e.violatedDirective,
          effectiveDirective: e.effectiveDirective,
          blockedURI: e.blockedURI,
        });
      });
    """)
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))
    page.on("requestfailed", lambda r: failed_requests.append(r.url))

    page.goto(base_url + "/", wait_until="networkidle")
    page.wait_for_timeout(150)

    initial_csp = page.evaluate("""() => ({
      violations: window.__cspViolations || [],
      styleTags: document.querySelectorAll('style').length,
      patternStyleAttrs: document.querySelectorAll('[data-ol-patterns] [style]').length,
      nonOpticalStyleAttrElements: [...document.querySelectorAll('[style]')]
        .filter((el) => !el.closest('[data-ol-optical-primitives]'))
        .map((el) => ({
          tag: el.tagName,
          type: el.getAttribute('type'),
          role: el.getAttribute('role'),
          ariaHidden: el.getAttribute('aria-hidden'),
          className: typeof el.className === 'string' ? el.className : '',
        })),
      opticalStyleAttrElements: [...document.querySelectorAll('[data-ol-optical-primitives] [style]')]
        .map((el) => ({
          tag: el.tagName,
          className: typeof el.className === 'string' ? el.className : '',
          hasTelemetryDotChild: Boolean(el.querySelector('[data-ol-telemetry-dot]')),
        })),
    })""")

    # Verify Dialog opens & closes on Escape
    page.get_by_role("button", name="Open Dialog").click()
    page.wait_for_timeout(120)
    dialog_visible = page.get_by_role("dialog").is_visible()
    page.keyboard.press("Escape")
    page.wait_for_timeout(120)

    # Verify Drawer opens & closes on Escape
    page.get_by_role("button", name="Open Drawer").click()
    page.wait_for_timeout(150)
    drawer_visible = page.get_by_role("dialog").is_visible()
    page.keyboard.press("Escape")
    page.wait_for_timeout(150)

    # Verify Popover, Menu, Select, Tabs, Switch, Toast
    page.get_by_role("button", name="Open Popover").click()
    page.wait_for_timeout(100)
    popover_visible = page.get_by_text("Popover Details").is_visible()
    page.keyboard.press("Escape")
    page.wait_for_timeout(100)

    page.get_by_role("button", name="Open Menu").click()
    page.wait_for_timeout(100)
    menu_visible = page.get_by_role("menuitem", name="Inspect").is_visible()
    page.keyboard.press("Escape")
    page.wait_for_timeout(100)

    page.get_by_role("combobox", name="Region").click()
    page.wait_for_timeout(100)
    page.get_by_role("option", name="eu-west-1").click()
    page.wait_for_timeout(100)

    tabs_rects_before = page.evaluate("""() => {
      const list = document.querySelector('[data-testid="v3-tabs-list"]');
      return list ? [...list.querySelectorAll('[role="tab"]')].map((el) => {
        const r = el.getBoundingClientRect();
        return { text: (el.textContent || '').trim(), left: r.left, width: r.width };
      }) : [];
    }""")
    page.get_by_role("tab", name="Metrics").click()
    page.wait_for_timeout(80)
    tab_panel_visible = page.get_by_text("Metrics Panel").is_visible()
    tabs_rects_after = page.evaluate("""() => {
      const list = document.querySelector('[data-testid="v3-tabs-list"]');
      return list ? [...list.querySelectorAll('[role="tab"]')].map((el) => {
        const r = el.getBoundingClientRect();
        return { text: (el.textContent || '').trim(), left: r.left, width: r.width };
      }) : [];
    }""")
    tabs_zero_shift = {
      "count": len(tabs_rects_before),
      "maxDx": max((abs(a["left"] - b["left"]) for a, b in zip(tabs_rects_before, tabs_rects_after)), default=999),
      "maxDw": max((abs(a["width"] - b["width"]) for a, b in zip(tabs_rects_before, tabs_rects_after)), default=999),
    }

    page.get_by_role("switch", name="Maintenance mode").click()
    page.wait_for_timeout(60)

    page.get_by_role("button", name="Trigger Toast").click()
    page.wait_for_timeout(120)
    toast_visible = page.get_by_role("status").filter(has_text="Saved snapshot").is_visible()

    # CommandPalette open + async provider search + Enter
    page.get_by_role("button", name="Open Palette").click()
    page.wait_for_timeout(100)
    palette_input = page.get_by_role("combobox", name="Command Palette")
    palette_input.fill("beacon")
    page.wait_for_timeout(300)
    async_visible = page.get_by_role("option", name="Async Beacon Cluster").is_visible()
    page.keyboard.press("Escape")
    page.wait_for_timeout(100)

    # DataTable sort + bulk select
    page.get_by_role("button", name="Latency").click()
    page.wait_for_timeout(60)
    page.get_by_role("checkbox", name="Select all rows on page").click()
    page.wait_for_timeout(60)
    bulk_visible = page.get_by_text("2 selected").is_visible()

    # HeartbeatBar keyboard inspection
    hb = page.get_by_role("toolbar", name="API Heartbeat").get_by_role("button").last
    hb.focus()
    page.keyboard.press("ArrowLeft")
    page.wait_for_timeout(60)
    hb_tooltip_visible = page.get_by_role("tooltip").is_visible()

    # Tree keyboard navigation + depth attribute
    tree_item = page.get_by_role("treeitem").first
    tree_item.focus()
    page.keyboard.press("ArrowDown")
    page.wait_for_timeout(60)
    depth_count = page.locator("[data-ol-tree-depth]").count()

    # Canvas & getComputedStyle theme/brand/accent verification
    canvas_before = page.evaluate("""() => document.querySelector('[data-testid="chart-bridge-host"] canvas')?.toDataURL() || ''""")
    dust_canvas_light = page.evaluate("""() => document.querySelector('[data-testid="optical-dust-host"] canvas')?.toDataURL() || ''""")
    light_tokens = page.evaluate("""() => {
      const cs = getComputedStyle(document.documentElement);
      const card = document.querySelector('[data-testid="contrast-card"]');
      const cardCs = card ? getComputedStyle(card) : null;
      const bezel = document.querySelector('[data-testid="v5-bezel-card"]');
      const bezelCs = bezel ? getComputedStyle(bezel) : null;
      return {
        bg: cs.getPropertyValue('--ol-color-bg').trim(),
        surfaceCanvas: cs.getPropertyValue('--ol-surface-canvas').trim(),
        mark: cs.getPropertyValue('--ol-color-mark').trim(),
        accent: cs.getPropertyValue('--ol-color-accent-solid').trim(),
        cardBg: cardCs ? cardCs.backgroundColor : '',
        cardBackdrop: cardCs ? (cardCs.backdropFilter || cardCs.webkitBackdropFilter || 'none') : '',
        bezelBg: bezelCs ? bezelCs.backgroundColor : '',
        bezelBackdrop: bezelCs ? (bezelCs.backdropFilter || bezelCs.webkitBackdropFilter || 'none') : '',
        bezelBorderTop: bezelCs ? bezelCs.borderTopWidth : '',
      };
    }""")

    page.evaluate("""() => {
      const r = document.documentElement;
      r.setAttribute('data-theme', 'dark');
      r.classList.add('dark');
      r.setAttribute('data-brand', 'beacon');
      r.setAttribute('data-accent', 'crimson');
    }""")
    page.wait_for_timeout(180)

    canvas_after = page.evaluate("""() => document.querySelector('[data-testid="chart-bridge-host"] canvas')?.toDataURL() || ''""")
    dust_canvas_dark = page.evaluate("""() => document.querySelector('[data-testid="optical-dust-host"] canvas')?.toDataURL() || ''""")
    dark_tokens = page.evaluate("""() => {
      const cs = getComputedStyle(document.documentElement);
      const card = document.querySelector('[data-testid="contrast-card"]');
      const cardCs = card ? getComputedStyle(card) : null;
      const bezel = document.querySelector('[data-testid="v5-bezel-card"]');
      const bezelCs = bezel ? getComputedStyle(bezel) : null;
      return {
        bg: cs.getPropertyValue('--ol-color-bg').trim(),
        surfaceCanvas: cs.getPropertyValue('--ol-surface-canvas').trim(),
        mark: cs.getPropertyValue('--ol-color-mark').trim(),
        accent: cs.getPropertyValue('--ol-color-accent-solid').trim(),
        cardBg: cardCs ? cardCs.backgroundColor : '',
        cardBackdrop: cardCs ? (cardCs.backdropFilter || cardCs.webkitBackdropFilter || 'none') : '',
        bezelBg: bezelCs ? bezelCs.backgroundColor : '',
        bezelBackdrop: bezelCs ? (bezelCs.backdropFilter || bezelCs.webkitBackdropFilter || 'none') : '',
        bezelBorderTop: bezelCs ? bezelCs.borderTopWidth : '',
      };
    }""")

    # All 6 optical accents resolution
    accent_map = page.evaluate("""() => {
      const r = document.documentElement;
      const ids = ['cobalt', 'iris', 'amethyst', 'cerulean', 'solar', 'crimson'];
      const out = {};
      for (const id of ids) {
        r.setAttribute('data-accent', id);
        out[id] = getComputedStyle(r).getPropertyValue('--ol-color-accent-solid').trim();
      }
      r.setAttribute('data-accent', 'crimson');
      return out;
    }""")

    # Concentric geometry, squircle removal & optical glass (normal state)
    concentric = page.evaluate("""() => {
      const frame = document.querySelector('[data-testid="concentric-frame"]');
      const inner = document.querySelector('[data-testid="concentric-inner"]');
      const collapseChild = document.querySelector('[data-testid="concentric-collapse-child"]');
      const thick = document.querySelector('[data-testid="glass-thick-sample"]');
      const card = document.querySelector('[data-testid="contrast-card"]');
      const fcs = getComputedStyle(frame);
      const ics = getComputedStyle(inner);
      const ccs = getComputedStyle(collapseChild);
      const tcs = getComputedStyle(thick);
      const cardCs = getComputedStyle(card);
      return {
        frameRadius: fcs.borderTopLeftRadius,
        frameRadiiMatch:
          fcs.borderTopLeftRadius === fcs.borderTopRightRadius &&
          fcs.borderTopLeftRadius === fcs.borderBottomLeftRadius &&
          fcs.borderTopLeftRadius === fcs.borderBottomRightRadius,
        frameCornerShape: fcs.getPropertyValue('corner-shape').trim() || fcs.cornerShape || '',
        cardCornerShape: cardCs.getPropertyValue('corner-shape').trim() || cardCs.cornerShape || '',
        cardRadius: cardCs.borderTopLeftRadius,
        cardRadiiMatch:
          cardCs.borderTopLeftRadius === cardCs.borderTopRightRadius &&
          cardCs.borderTopLeftRadius === cardCs.borderBottomLeftRadius &&
          cardCs.borderTopLeftRadius === cardCs.borderBottomRightRadius,
        framePadding: fcs.paddingTop,
        innerRadius: ics.borderTopLeftRadius,
        collapseRadius: ccs.borderTopLeftRadius,
        concentricStyleAttrs: document.querySelectorAll('[data-testid^="concentric-"][style], [data-testid^="concentric-"] [style]').length,
        glassRegularBackdrop: fcs.backdropFilter || fcs.webkitBackdropFilter || '',
        glassRegularBg: fcs.backgroundColor,
        glassThickBackdrop: tcs.backdropFilter || tcs.webkitBackdropFilter || '',
        glassThickBg: tcs.backgroundColor,
      };
    }""")

    # 9 Optical & Kinetic Primitives (functional, ARIA, keyboard, 1:1 drag, rAF gating)
    # 1. usePointerLightField (initial -> lit -> off)
    pointer_card = page.locator('[data-testid="optical-pointer-card"]')
    pointer_initial = page.evaluate("""() => {
      const el = document.querySelector('[data-testid="optical-pointer-card"]');
      return {
        lit: el ? el.getAttribute('data-ol-lit') : 'missing',
        px: el ? el.style.getPropertyValue('--px') : 'missing',
        py: el ? el.style.getPropertyValue('--py') : 'missing',
      };
    }""")
    pointer_card.scroll_into_view_if_needed()
    page.wait_for_timeout(80)
    pbox = pointer_card.bounding_box()
    page.mouse.move(pbox["x"] + pbox["width"] / 2, pbox["y"] + pbox["height"] / 2)
    page.wait_for_timeout(80)
    pointer_lit = page.evaluate("""() => {
      const el = document.querySelector('[data-testid="optical-pointer-card"]');
      return {
        lit: el ? el.getAttribute('data-ol-lit') : null,
        px: el ? el.style.getPropertyValue('--px') : '',
        py: el ? el.style.getPropertyValue('--py') : '',
      };
    }""")
    page.evaluate("() => window.scrollTo(0, 0)")
    page.wait_for_timeout(80)
    page.mouse.move(0, 0)
    page.wait_for_timeout(80)
    pointer_cleared = page.evaluate("""() => {
      const el = document.querySelector('[data-testid="optical-pointer-card"]');
      return {
        lit: el ? el.getAttribute('data-ol-lit') : 'missing',
        px: el ? el.style.getPropertyValue('--px') : 'missing',
        py: el ? el.style.getPropertyValue('--py') : 'missing',
      };
    }""")

    # 2. KineticSlider (ARIA, contain: strict, keyboard, pointer drag, disabled)
    gain_slider = page.get_by_role("slider", name="Optical Gain")
    gain_slider.scroll_into_view_if_needed()
    page.wait_for_timeout(60)
    slider_init = {
      "min": gain_slider.get_attribute("aria-valuemin"),
      "max": gain_slider.get_attribute("aria-valuemax"),
      "now": gain_slider.get_attribute("aria-valuenow"),
      "text": gain_slider.get_attribute("aria-valuetext"),
      "readoutContain": page.evaluate(
        "() => { const r = document.querySelector('#optical-gain-slider')?.parentElement?.querySelector('.ol-kinetic-readout'); return r ? getComputedStyle(r).contain : ''; }"
      ),
    }
    gain_slider.focus()
    page.keyboard.press("ArrowRight")
    page.wait_for_timeout(40)
    slider_arrow_right = gain_slider.get_attribute("aria-valuenow")
    page.keyboard.press("PageUp")
    page.wait_for_timeout(40)
    slider_page_up = gain_slider.get_attribute("aria-valuenow")
    page.keyboard.press("Home")
    page.wait_for_timeout(40)
    slider_home = gain_slider.get_attribute("aria-valuenow")
    page.keyboard.press("End")
    page.wait_for_timeout(40)
    slider_end = gain_slider.get_attribute("aria-valuenow")
    page.keyboard.press("ArrowLeft")
    page.wait_for_timeout(40)
    slider_arrow_left = gain_slider.get_attribute("aria-valuenow")
    sbox = gain_slider.bounding_box()
    page.mouse.move(sbox["x"] + sbox["width"] * 0.25, sbox["y"] + sbox["height"] / 2)
    page.mouse.down()
    page.mouse.move(sbox["x"] + sbox["width"] * 0.75, sbox["y"] + sbox["height"] / 2, steps=5)
    page.mouse.up()
    page.wait_for_timeout(80)
    slider_drag_val = gain_slider.get_attribute("aria-valuenow")
    disabled_slider = page.get_by_role("slider", name="Disabled Gain")
    slider_disabled = {
      "ariaDisabled": disabled_slider.get_attribute("aria-disabled"),
      "tabIndex": disabled_slider.get_attribute("tabindex"),
      "before": disabled_slider.get_attribute("aria-valuenow"),
    }
    disabled_slider.dispatch_event("keydown", {"key": "ArrowRight"})
    slider_disabled["after"] = disabled_slider.get_attribute("aria-valuenow")

    # 3. SlidingGlassTabs (radiogroup adapter over SegmentedControl, GPU transform thumb, keyboard, danger tone)
    craft_radiogroup = page.get_by_role("radiogroup", name="Optical Craft Mode")
    craft_radiogroup.scroll_into_view_if_needed()
    page.wait_for_timeout(60)
    tabs_init = page.evaluate("""() => {
      const group = document.querySelector('[role="radiogroup"][aria-label="Optical Craft Mode"]');
      const pill = group ? group.querySelector('.ol-sliding-tabs-pill') : null;
      const radios = group ? [...group.querySelectorAll('[role="radio"]')] : [];
      return {
        tabCount: radios.length,
        pillReady: pill ? pill.getAttribute('data-ready') : null,
        pillWidth: pill ? pill.getBoundingClientRect().width : 0,
        activeLabel: radios.find((t) => t.getAttribute('aria-checked') === 'true')?.textContent || '',
      };
    }""")
    craft_radiogroup.get_by_role("radio", name="Spatial").click()
    page.wait_for_timeout(450)
    tabs_after_click = page.evaluate("""() => {
      const group = document.querySelector('[role="radiogroup"][aria-label="Optical Craft Mode"]');
      const pill = group ? group.querySelector('.ol-sliding-tabs-pill') : null;
      const active = group ? group.querySelector('[role="radio"][aria-checked="true"]') : null;
      const pillRect = pill ? pill.getBoundingClientRect() : null;
      const activeRect = active ? active.getBoundingClientRect() : null;
      const pillCs = pill ? getComputedStyle(pill) : null;
      return {
        activeLabel: active ? active.textContent : '',
        pillLeft: pillRect ? Math.round(pillRect.left) : -1,
        btnLeft: activeRect ? Math.round(activeRect.left) : -2,
        pillOffsetLeft: pill ? Math.round(pill.offsetLeft) : -1,
        pillTransform: pillCs ? pillCs.transform : '',
        pillBg: pillCs ? pillCs.backgroundColor : '',
      };
    }""")
    craft_radiogroup.get_by_role("radio", name="Spatial").focus()
    page.keyboard.press("ArrowRight")
    page.wait_for_timeout(60)
    tabs_danger = page.evaluate("""() => {
      const group = document.querySelector('[role="radiogroup"][aria-label="Optical Craft Mode"]');
      const pill = group ? group.querySelector('.ol-sliding-tabs-pill') : null;
      const active = group ? group.querySelector('[role="radio"][aria-checked="true"]') : null;
      return {
        activeLabel: active ? active.textContent : '',
        pillTone: pill ? pill.getAttribute('data-tone') : '',
      };
    }""")
    page.keyboard.press("Home")
    page.wait_for_timeout(40)
    tabs_home = craft_radiogroup.locator('[aria-checked="true"]').inner_text()
    page.keyboard.press("End")
    page.wait_for_timeout(40)
    tabs_end = craft_radiogroup.locator('[aria-checked="true"]').inner_text()
    page.keyboard.press("ArrowLeft")
    page.wait_for_timeout(40)
    tabs_left = craft_radiogroup.locator('[aria-checked="true"]').inner_text()
    craft_radiogroup.get_by_role("radio", name="Liquid").click()
    page.wait_for_timeout(60)

    # 4. MicroSwitchChip (height/width invariance, click, Space, disabled+checked)
    dust_chip = page.locator("#optical-chip-dust")
    dust_chip.scroll_into_view_if_needed()
    page.wait_for_timeout(40)
    chip_box_before = dust_chip.bounding_box()
    chip_checked_init = dust_chip.get_attribute("aria-checked")
    # Also measure OpticalDustCanvas rAF while enabled
    raf_enabled = page.evaluate("""() => new Promise((resolve) => {
      let count = 0;
      const orig = window.requestAnimationFrame;
      window.requestAnimationFrame = (cb) => {
        count += 1;
        return orig(cb);
      };
      setTimeout(() => {
        window.requestAnimationFrame = orig;
        const c = document.querySelector('[data-testid="optical-dust-host"] canvas');
        const ctx2 = c ? c.getContext('2d') : null;
        let nonZero = 0;
        if (c && ctx2) {
          const data = ctx2.getImageData(0, 0, c.width, c.height).data;
          for (let i = 3; i < data.length; i += 4) {
            if (data[i] > 0) { nonZero += 1; if (nonZero > 10) break; }
          }
        }
        resolve({ count, nonZero });
      }, 150);
    })""")
    dust_chip.click()
    page.wait_for_timeout(80)
    chip_box_after = dust_chip.bounding_box()
    chip_checked_off = dust_chip.get_attribute("aria-checked")
    # Measure OpticalDustCanvas rAF & buffer while disabled
    raf_disabled = page.evaluate("""() => new Promise((resolve) => {
      let count = 0;
      const orig = window.requestAnimationFrame;
      window.requestAnimationFrame = (cb) => {
        count += 1;
        return orig(cb);
      };
      setTimeout(() => {
        window.requestAnimationFrame = orig;
        const c = document.querySelector('[data-testid="optical-dust-host"] canvas');
        const ctx2 = c ? c.getContext('2d') : null;
        let maxAlpha = 0;
        if (c && ctx2) {
          const data = ctx2.getImageData(0, 0, c.width, c.height).data;
          for (let i = 3; i < data.length; i += 4) {
            if (data[i] > maxAlpha) { maxAlpha = data[i]; break; }
          }
        }
        resolve({ count, maxAlpha });
      }, 160);
    })""")
    dust_chip.focus()
    page.keyboard.press("Space")
    page.wait_for_timeout(80)
    chip_checked_space = dust_chip.get_attribute("aria-checked")
    disabled_chip_state = page.evaluate("""() => {
      const el = document.querySelector('#optical-chip-disabled-checked');
      return el ? {
        disabled: el.disabled,
        ariaChecked: el.getAttribute('aria-checked'),
        ariaDisabled: el.getAttribute('aria-disabled'),
      } : null;
    }""")

    # 5. MagneticDock (toolbar, tooltip contain: strict + opacity > 0, click, keyboard nav)
    dock = page.get_by_role("toolbar", name="Optical Dock")
    dock.scroll_into_view_if_needed()
    page.wait_for_timeout(60)
    dock_depth_btn = dock.get_by_role("button", name="Depth")
    dbox = dock_depth_btn.bounding_box()
    page.mouse.move(dbox["x"] + dbox["width"] / 2, dbox["y"] + dbox["height"] / 2)
    page.wait_for_timeout(180)
    dock_hover = page.evaluate("""() => {
      const toolbar = document.querySelector('[role="toolbar"][aria-label="Optical Dock"]');
      const tip = toolbar ? toolbar.querySelector('.ol-dock-tooltip') : null;
      const tcs = tip ? getComputedStyle(tip) : null;
      return {
        contain: tcs ? tcs.contain : '',
        opacity: tcs ? Number.parseFloat(tcs.opacity) : 0,
        text: tip ? tip.innerText.trim() : '',
      };
    }""")
    dock_depth_btn.click()
    page.wait_for_timeout(60)
    dock_active_after_click = dock_depth_btn.get_attribute("aria-current")
    dock_explore_btn = dock.get_by_role("button", name="Explore")
    dock_explore_btn.focus()
    page.keyboard.press("ArrowRight")
    dock_kbd_right = page.evaluate("() => document.activeElement?.getAttribute('aria-label') || ''")
    page.keyboard.press("End")
    dock_kbd_end = page.evaluate("() => document.activeElement?.getAttribute('aria-label') || ''")
    page.keyboard.press("Home")
    dock_kbd_home = page.evaluate("() => document.activeElement?.getAttribute('aria-label') || ''")
    page.keyboard.press("ArrowLeft")
    dock_kbd_left = page.evaluate("() => document.activeElement?.getAttribute('aria-label') || ''")
    page.mouse.move(0, 0)
    page.wait_for_timeout(60)

    # 6. LiquidGlassLens (feDisplacementMap, backdropFilter, 1:1 drag, arrow nudges, disabled zh-CN)
    lens_stage = page.locator('[data-testid="lens-stage"]')
    lens_stage.scroll_into_view_if_needed()
    page.wait_for_timeout(80)
    lens_init = page.evaluate("""() => {
      const stage = document.querySelector('[data-testid="lens-stage"]');
      const lens = stage ? stage.querySelector('button.ol-liquid-lens') : null;
      const disp = stage ? stage.querySelector('feDisplacementMap') : null;
      const cs = lens ? getComputedStyle(lens) : null;
      return {
        hasFilter: Boolean(stage && stage.querySelector('filter[id^="ol-liquid-lens-filter-"]')),
        dispScale: disp ? disp.getAttribute('scale') : null,
        styleBackdrop: lens ? lens.style.backdropFilter : '',
        computedBackdrop: cs ? (cs.backdropFilter || cs.webkitBackdropFilter || '') : '',
      };
    }""")
    lens_btn = lens_stage.locator("button.ol-liquid-lens")
    lbox1 = lens_btn.bounding_box()
    lcx1 = lbox1["x"] + lbox1["width"] / 2
    lcy1 = lbox1["y"] + lbox1["height"] / 2
    page.mouse.move(lcx1, lcy1)
    page.mouse.down()
    page.mouse.move(lcx1 + 45, lcy1 + 12, steps=5)
    page.wait_for_timeout(50)
    lbox_drag = lens_btn.bounding_box()
    lens_during_drag = {
      "dragging": lens_btn.get_attribute("data-dragging"),
      "tag": lens_btn.inner_text().strip(),
      "dxDelta": abs((lbox_drag["x"] + lbox_drag["width"] / 2) - (lcx1 + 45)),
      "dyDelta": abs((lbox_drag["y"] + lbox_drag["height"] / 2) - (lcy1 + 12)),
    }
    page.mouse.up()
    page.wait_for_timeout(160)
    lens_after_drop_tag = lens_btn.inner_text().strip()
    lbox_before_key = lens_btn.bounding_box()
    lens_btn.focus()
    page.keyboard.press("ArrowLeft")
    page.wait_for_timeout(180)
    lbox_after_key = lens_btn.bounding_box()
    lens_key_moved_left = (lbox_after_key["x"] + lbox_after_key["width"] / 2) < (lbox_before_key["x"] + lbox_before_key["width"] / 2)

    lens_disabled_info = page.evaluate("""() => {
      const stage = document.querySelector('[data-testid="lens-stage-disabled"]');
      const lens = stage ? stage.querySelector('button.ol-liquid-lens') : null;
      const cs = lens ? getComputedStyle(lens) : null;
      return {
        dataDisabled: lens ? lens.getAttribute('data-disabled') : null,
        ariaLabel: lens ? lens.getAttribute('aria-label') : '',
        dispCount: stage ? stage.querySelectorAll('feDisplacementMap').length : -1,
        backdrop: cs ? (cs.backdropFilter || cs.webkitBackdropFilter || 'none') : '',
      };
    }""")

    # 7. LiquidJewelOrb (6 jewels, sm/md/lg, unique SVG gradient IDs, distinct --ol-jewel-glow)
    jewels_info = page.evaluate("""() => {
      const wrap = document.querySelector('[data-testid="optical-jewels-wrap"]');
      if (!wrap) return null;
      const lgOrbs = [...wrap.querySelectorAll('[data-testid^="jewel-lg-"] [data-ol-jewel]')];
      const gradIds = [...wrap.querySelectorAll('linearGradient, radialGradient')].map((g) => g.id);
      const glows = lgOrbs.map((el) => getComputedStyle(el).getPropertyValue('--ol-jewel-glow').trim());
      const cobaltActive = wrap.querySelector('[data-testid="jewel-lg-cobalt"] [data-ol-jewel]')?.getAttribute('data-active');
      const smEl = wrap.querySelector('[data-testid="jewel-sm-cobalt"] .ol-jewel-orb-sm');
      const mdEl = wrap.querySelector('[data-testid="jewel-md-iris"] .ol-jewel-orb-md');
      return {
        accents: lgOrbs.map((el) => el.getAttribute('data-ol-jewel')),
        cobaltActive,
        gradCount: gradIds.length,
        uniqueGradCount: new Set(gradIds).size,
        uniqueGlowCount: new Set(glows.filter(Boolean)).size,
        smWidth: smEl ? getComputedStyle(smEl).width : '',
        mdWidth: mdEl ? getComputedStyle(mdEl).width : '',
      };
    }""")

    # 8. OpticalTelemetryCard (slider role, contain: strict, scrub, ArrowRight/Escape, craftMode readout)
    page.mouse.move(0, 0)
    page.wait_for_timeout(40)
    telemetry_wrap = page.locator('[data-testid="optical-telemetry-wrap"]')
    telemetry_wrap.scroll_into_view_if_needed()
    page.wait_for_timeout(60)
    telemetry_slider = page.get_by_role("slider", name="Optical Telemetry")
    telemetry_init = {
      "valuenow": telemetry_slider.get_attribute("aria-valuenow"),
      "containAllStrict": page.evaluate("""() => {
        const els = [...document.querySelectorAll('[data-testid="optical-telemetry-wrap"] .ol-optical-contain')];
        return els.length >= 2 && els.every((el) => getComputedStyle(el).contain === 'strict');
      }"""),
      "msLiquid": page.evaluate("""() => {
        const el = document.querySelector('[data-testid="optical-telemetry-wrap"] .ol-optical-contain');
        return el ? el.textContent.trim() : '';
      }"""),
    }
    tbox = telemetry_slider.bounding_box()
    page.mouse.move(tbox["x"] + tbox["width"] * 0.25, tbox["y"] + tbox["height"] / 2)
    page.wait_for_timeout(80)
    telemetry_scrub_val = telemetry_slider.get_attribute("aria-valuenow")
    page.mouse.move(0, 0)
    page.wait_for_timeout(80)
    telemetry_slider.focus()
    page.keyboard.press("ArrowRight")
    page.wait_for_timeout(60)
    telemetry_arrow_val = telemetry_slider.get_attribute("aria-valuenow")
    page.keyboard.press("Escape")
    page.wait_for_timeout(60)
    telemetry_escape_val = telemetry_slider.get_attribute("aria-valuenow")
    craft_radiogroup.get_by_role("radio", name="Velocity").click()
    page.wait_for_timeout(80)
    telemetry_ms_velocity = page.evaluate("""() => {
      const el = document.querySelector('[data-testid="optical-telemetry-wrap"] .ol-optical-contain');
      return el ? el.textContent.trim() : '';
    }""")
    craft_radiogroup.get_by_role("radio", name="Liquid").click()
    page.wait_for_timeout(60)

    # Wave 2 v3 Primitives (SegmentedControl, NavTabs, AlertDialog, Checkbox, RadioGroup, OtpInput, Alert, CodeBlock, ThinkingOrb 9 states, BorderBeam, Progress)
    v3_seg = page.get_by_role("radiogroup", name="View Density")
    v3_seg.scroll_into_view_if_needed()
    page.wait_for_timeout(60)
    v3_seg.get_by_role("radio", name="Grid").click()
    page.wait_for_timeout(320)
    v3_segmented = page.evaluate("""() => {
      const group = document.querySelector('[role="radiogroup"][aria-label="View Density"]');
      const thumb = group ? group.querySelector('.ol-segmented-thumb') : null;
      const active = group ? group.querySelector('[role="radio"][aria-checked="true"]') : null;
      const tr = thumb ? thumb.getBoundingClientRect() : null;
      const ar = active ? active.getBoundingClientRect() : null;
      const tcs = thumb ? getComputedStyle(thumb) : null;
      return {
        radioCount: group ? group.querySelectorAll('[role="radio"]').length : 0,
        tabRoleCount: group ? group.querySelectorAll('[role="tab"], [role="tablist"]').length : -1,
        activeLabel: active ? active.textContent.trim() : '',
        thumbBg: tcs ? tcs.backgroundColor : '',
        thumbTransform: tcs ? tcs.transform : '',
        thumbOffsetLeft: thumb ? Math.round(thumb.offsetLeft) : -1,
        dx: tr && ar ? Math.abs(tr.left - ar.left) : 999,
      };
    }""")

    v3_nav_before = page.evaluate("""() => {
      const nav = document.querySelector('nav[aria-label="Workspace Navigation"]');
      const current = nav ? nav.querySelector('a[aria-current="page"]') : null;
      return {
        exists: Boolean(nav),
        tabRoles: nav ? nav.querySelectorAll('[role="tab"], [role="tablist"]').length : -1,
        currentText: current ? current.textContent.trim() : '',
      };
    }""")
    page.locator('nav[aria-label="Workspace Navigation"] a', has_text="Nodes").click()
    page.wait_for_timeout(60)
    v3_nav_after = page.evaluate("""() => {
      const nav = document.querySelector('nav[aria-label="Workspace Navigation"]');
      const current = nav ? nav.querySelector('a[aria-current="page"]') : null;
      return current ? current.textContent.trim() : '';
    }""")

    page.get_by_role("button", name="Open AlertDialog").click()
    page.wait_for_timeout(120)
    alert_dialog = page.get_by_role("alertdialog")
    v3_alert_cancel_focused = page.evaluate("""() => {
      const el = document.activeElement;
      return Boolean(el && el.hasAttribute('data-alert-dialog-cancel'));
    }""")
    delete_btn = alert_dialog.get_by_role("button", name="Delete Cluster")
    v3_alert_disabled_init = delete_btn.is_disabled()
    confirm_input = alert_dialog.locator('input[type="text"]')
    confirm_input.fill("delete")
    page.wait_for_timeout(40)
    v3_alert_disabled_partial = delete_btn.is_disabled()
    confirm_input.fill("delete-prod")
    page.wait_for_timeout(40)
    v3_alert_disabled_exact = delete_btn.is_disabled()
    alert_dialog.get_by_role("button", name="Cancel").click()
    alert_dialog.wait_for(state="hidden", timeout=2000)
    v3_alert_closed = page.get_by_role("alertdialog").count() == 0

    failover_cb = page.get_by_role("checkbox", name="Auto failover")
    cb_before = failover_cb.get_attribute("aria-checked")
    failover_cb.click()
    page.wait_for_timeout(50)
    cb_after = failover_cb.get_attribute("aria-checked")
    cb_mixed = page.get_by_role("checkbox", name="Partial sync").get_attribute("aria-checked")

    ha_radio = page.get_by_role("radio", name="High Availability")
    ha_radio.click()
    page.wait_for_timeout(50)
    radio_ha_checked = ha_radio.get_attribute("aria-checked")

    otp_slots = page.locator('[data-testid="v3-otp-wrap"] input.ol-otp-slot')
    otp_slot_count = otp_slots.count()
    otp_slots.first.click()
    page.keyboard.type("482915")
    page.wait_for_timeout(80)
    otp_val = page.locator("#v3-otp-value").inner_text()

    v3_alerts = page.evaluate("""() => {
      const info = document.querySelector('[data-testid="v3-alert-info"]');
      const danger = document.querySelector('[data-testid="v3-alert-danger"]');
      return {
        infoRole: info ? info.getAttribute('role') : '',
        infoLive: info ? info.getAttribute('aria-live') : '',
        dangerRole: danger ? danger.getAttribute('role') : '',
        dangerLive: danger ? danger.getAttribute('aria-live') : '',
      };
    }""")

    v3_code = page.evaluate("""() => {
      const el = document.querySelector('[data-testid="v3-code-block"]');
      return {
        hasFilename: Boolean(el && el.textContent && el.textContent.includes('install.sh')),
        hasLang: Boolean(el && el.textContent && el.textContent.toLowerCase().includes('bash')),
        hasCopyBtn: Boolean(el && el.querySelector('button[aria-label]')),
        lineCount: el ? el.querySelectorAll('code > span.contents').length : 0,
      };
    }""")

    orb_states_expected = [
      "idle", "listening", "thinking", "planning", "searching",
      "tool-calling", "streaming", "waiting-approval", "done",
    ]
    v3_orb_states = {}
    for st in orb_states_expected:
      page.locator(f'[data-v3-orb-state="{st}"]').click()
      page.wait_for_timeout(25)
      v3_orb_states[st] = page.evaluate("""() => {
        const host = document.querySelector('[data-testid="v3-orb-chamber"]');
        const orb = host ? host.querySelector('.ol-thinking-orb') : null;
        const status = host ? host.querySelector('[role="status"][aria-live="polite"]') : null;
        return {
          state: orb ? orb.getAttribute('data-ol-orb-state') : '',
          statusText: status ? (status.textContent || '').trim() : '',
        };
      }""")

    v3_beam_active = page.evaluate("""() => {
      const el = document.querySelector('[data-testid="v3-border-beam"]');
      const layer = el ? el.querySelector('.ol-border-beam-layer') : null;
      const rotor = el ? el.querySelector('.ol-border-beam-rotor') : null;
      return {
        state: el ? el.getAttribute('data-ol-beam-state') : '',
        layerHidden: layer ? layer.getAttribute('aria-hidden') : '',
        hasRotor: Boolean(rotor),
      };
    }""")
    page.get_by_role("button", name="Toggle BorderBeam").click()
    page.wait_for_timeout(40)
    v3_beam_idle = page.locator('[data-testid="v3-border-beam"]').get_attribute("data-ol-beam-state")

    v3_progress = page.evaluate("""() => {
      const el = document.querySelector('[data-testid="v3-progress-wrap"] [role="progressbar"]');
      return el ? el.getAttribute('aria-valuenow') : '';
    }""")

    v3_primitives = {
      "segmented": v3_segmented,
      "navBefore": v3_nav_before,
      "navAfter": v3_nav_after,
      "alertDialog": {
        "cancelFocused": v3_alert_cancel_focused,
        "disabledInit": v3_alert_disabled_init,
        "disabledPartial": v3_alert_disabled_partial,
        "disabledExact": v3_alert_disabled_exact,
        "closed": v3_alert_closed,
      },
      "checkbox": {"before": cb_before, "after": cb_after, "mixed": cb_mixed},
      "radioHaChecked": radio_ha_checked,
      "otp": {"slotCount": otp_slot_count, "value": otp_val},
      "alerts": v3_alerts,
      "codeBlock": v3_code,
      "orbStates": v3_orb_states,
      "borderBeam": {"active": v3_beam_active, "idle": v3_beam_idle},
      "progressNow": v3_progress,
    }

    # Wave v4 Craft CI Gates: Vertical Stability (Tabs stabilizeHeight, FormField reserveMessageSpace),
    # Smart Popover Placement (side="top" align="start" showArrow), Combobox Multi-Select + Groups,
    # and all 6 Canvas/SVG Physics FX Engines (0 CSP violations, 0 <style> tags, non-zero painted pixels)
    v4_tabs_wrap = page.locator('[data-testid="v4-stable-tabs-wrap"]')
    v4_tabs_wrap.scroll_into_view_if_needed()
    page.wait_for_timeout(80)
    def measure_v4_tabs():
      return page.evaluate("""() => {
        const wrap = document.querySelector('[data-testid="v4-stable-tabs-wrap"]');
        const anchor = document.querySelector('[data-testid="v4-tabs-anchor"]');
        const pShort = document.querySelector('[data-testid="v4-tab-panel-short"]');
        const pTall = document.querySelector('[data-testid="v4-tab-panel-tall"]');
        return {
          height: wrap ? wrap.getBoundingClientRect().height : -1,
          anchorY: anchor ? anchor.getBoundingClientRect().y : -1,
          shortInert: pShort ? pShort.hasAttribute('inert') : false,
          shortAriaHidden: pShort ? pShort.getAttribute('aria-hidden') : null,
          shortVis: pShort ? getComputedStyle(pShort).visibility : '',
          tallInert: pTall ? pTall.hasAttribute('inert') : false,
          tallAriaHidden: pTall ? pTall.getAttribute('aria-hidden') : null,
          tallVis: pTall ? getComputedStyle(pTall).visibility : '',
        };
      }""")
    v4_tabs_short_1 = measure_v4_tabs()
    v4_tabs_wrap.get_by_role("tab", name="Extended Spec").click()
    page.wait_for_timeout(80)
    v4_tabs_tall = measure_v4_tabs()
    v4_tabs_wrap.get_by_role("tab", name="Compact").click()
    page.wait_for_timeout(80)
    v4_tabs_short_2 = measure_v4_tabs()

    v4_field_wrap = page.locator('[data-testid="v4-field-wrap"]')
    v4_field_wrap.scroll_into_view_if_needed()
    page.wait_for_timeout(60)
    def measure_v4_field():
      return page.evaluate("""() => {
        const wrap = document.querySelector('[data-testid="v4-field-wrap"]');
        const anchor = document.querySelector('[data-testid="v4-field-anchor"]');
        const alertEl = wrap ? wrap.querySelector('[role="alert"]') : null;
        const slot = wrap ? wrap.querySelector('[data-ol-message-slot="reserved"]') : null;
        return {
          height: wrap ? wrap.getBoundingClientRect().height : -1,
          anchorY: anchor ? anchor.getBoundingClientRect().y : -1,
          hasError: Boolean(alertEl),
          hasReservedSlot: Boolean(slot),
        };
      }""")
    v4_field_init = measure_v4_field()
    page.get_by_role("button", name="Toggle Field Error").click()
    page.wait_for_timeout(60)
    v4_field_err = measure_v4_field()
    page.get_by_role("button", name="Toggle Field Error").click()
    page.wait_for_timeout(60)
    v4_field_cleared = measure_v4_field()

    # Smart Popover (side="top" align="start" showArrow={true})
    page.evaluate("""() => {
      const el = document.querySelector('[data-testid="v4-popover-wrap"]');
      if (el) el.scrollIntoView({ block: 'center' });
    }""")
    page.wait_for_timeout(80)
    v4_pop_trigger = page.locator('[data-testid="v4-smart-popover-trigger"]')
    v4_pop_trigger.click()
    page.wait_for_timeout(120)
    v4_popover = page.evaluate("""() => {
      const trig = document.querySelector('[data-testid="v4-smart-popover-trigger"]');
      const pop = document.querySelector('[data-testid="v4-smart-popover-content"]');
      const arrow = pop ? pop.querySelector('.ol-popover-arrow') : null;
      const tr = trig ? trig.getBoundingClientRect() : null;
      const pr = pop ? pop.getBoundingClientRect() : null;
      const ar = arrow ? arrow.getBoundingClientRect() : null;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      return {
        triggerPopupOpen: Boolean(trig && trig.hasAttribute('data-popup-open')),
        popupVisible: Boolean(pop && pr && pr.width > 0 && pr.height > 0),
        side: pop ? pop.getAttribute('data-side') : '',
        align: pop ? pop.getAttribute('data-align') : '',
        arrowWidth: ar ? ar.width : 0,
        arrowHeight: ar ? ar.height : 0,
        inViewportBounds: Boolean(
          pr && pr.left >= 12 && pr.top >= 12 && pr.right <= vw - 12 && pr.bottom <= vh - 12
        ),
        aboveTrigger: Boolean(pr && tr && pr.bottom <= tr.top + 1),
        alignedStart: Boolean(pr && tr && Math.abs(pr.left - tr.left) <= 2),
      };
    }""")
    page.keyboard.press("Escape")
    page.wait_for_timeout(100)

    # Combobox multi-select chips + grouped options
    v4_combo_wrap = page.locator('[data-testid="v4-combobox-wrap"]')
    v4_combo_wrap.scroll_into_view_if_needed()
    page.wait_for_timeout(60)
    combo_chips_init = v4_combo_wrap.locator('button[aria-label^="Remove "]').count()
    v4_combo_wrap.get_by_role("button", name="Toggle options").click()
    page.wait_for_timeout(120)
    combo_groups = page.evaluate("""() => {
      const listboxes = [...document.querySelectorAll('[role="listbox"]')].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      const lb = listboxes[listboxes.length - 1] || null;
      const groups = lb ? [...lb.querySelectorAll('[role="group"]')] : [];
      const text = lb ? (lb.textContent || '') : '';
      return {
        hasComputeGroup: text.includes('Compute'),
        hasEdgeGroup: text.includes('Edge'),
        optionCount: lb ? lb.querySelectorAll('[role="option"]').length : 0,
        groupCount: groups.length,
      };
    }""")
    page.get_by_role("option", name="EU Central").click()
    page.wait_for_timeout(100)
    combo_chips_after_add = v4_combo_wrap.locator('button[aria-label^="Remove "]').count()
    page.keyboard.press("Escape")
    page.wait_for_timeout(80)
    v4_combo_wrap.get_by_role("button", name="Remove US East").click()
    page.wait_for_timeout(80)
    combo_chips_after_remove = v4_combo_wrap.locator('button[aria-label^="Remove "]').count()
    combo_remaining_text = v4_combo_wrap.inner_text()

    # All 6 Physics FX engines (ThinkingOrb, BorderBeam, LiquidGooey, MetalRing, VoiceWave, ImageReveal)
    v4_fx_grid = page.locator('[data-testid="v4-physics-grid"]')
    v4_fx_grid.scroll_into_view_if_needed()
    page.wait_for_timeout(200)
    v4_fx_dom = page.evaluate("""() => {
      const sampleCanvas = (sel) => {
        const c = document.querySelector(sel + ' canvas');
        if (!c) return { exists: false, width: 0, height: 0, nonZero: 0 };
        const ctx2 = c.getContext('2d');
        let nonZero = 0;
        if (ctx2 && c.width > 0 && c.height > 0) {
          const data = ctx2.getImageData(0, 0, c.width, c.height).data;
          for (let i = 3; i < data.length; i += 4) {
            if (data[i] > 10) nonZero += 1;
          }
        }
        return { exists: true, width: c.width, height: c.height, nonZero };
      };
      const gooHost = document.querySelector('[data-testid="v4-liquid-gooey-host"]');
      const gooFilter = gooHost ? gooHost.querySelector('filter') : null;
      const gooGroup = gooHost ? gooHost.querySelector('g[filter^="url(#"]') : null;
      const beamGlow = document.querySelector('[data-testid="v4-border-beam-glow"]');
      const beamDither = document.querySelector('[data-testid="v4-border-beam-dither"]');
      const beamRotor = beamGlow ? beamGlow.querySelector('.ol-border-beam-rotor') : null;
      const beamBloom = beamGlow ? beamGlow.querySelector('.ol-border-beam-bloom-rotor') : null;
      const chamberWell = document.querySelector('[data-testid="v4-fx-chamber-orb"] .ol-chamber-well');
      const revealHost = document.querySelector('[data-testid="v4-image-reveal-host"]');
      return {
        chamberHeightPx: chamberWell ? Math.round(chamberWell.getBoundingClientRect().height) : 0,
        thinkingOrb: sampleCanvas('[data-testid="v4-thinking-orb-host"]'),
        metalRing: sampleCanvas('[data-testid="v4-metal-ring-host"]'),
        voiceWaveEdge: sampleCanvas('[data-testid="v4-voice-wave-edge-host"]'),
        voiceWaveRing: sampleCanvas('[data-testid="v4-voice-wave-ring-host"]'),
        imageReveal: {
          ...sampleCanvas('[data-testid="v4-image-reveal-host"]'),
          hasReplayBtn: Boolean(revealHost && revealHost.querySelector('.ol-image-reveal-replay')),
        },
        liquidGooey: {
          hasFilter: Boolean(gooFilter),
          hasBlur: Boolean(gooFilter && gooFilter.querySelector('feGaussianBlur')),
          hasColorMatrix: Boolean(gooFilter && gooFilter.querySelector('feColorMatrix')),
          hasFilteredGroup: Boolean(gooGroup),
          circleCount: gooHost ? gooHost.querySelectorAll('circle').length : 0,
        },
        borderBeam: {
          hasBloom: Boolean(beamBloom),
          hasRotor: Boolean(beamRotor),
          rotorAnim: beamRotor ? getComputedStyle(beamRotor).animationName : '',
          bloomAnim: beamBloom ? getComputedStyle(beamBloom).animationName : '',
          ditherFamily: beamDither ? beamDither.getAttribute('data-ol-beam-family') : '',
          ditherLook: beamDither ? beamDither.getAttribute('data-ol-beam-look') : '',
        },
        cspViolations: (window.__cspViolations || []).length,
        styleTags: document.querySelectorAll('style').length,
      };
    }""")
    gooey_png_pixels = _png_distinct_pixels(
      page.locator('[data-testid="v4-liquid-gooey-host"]').screenshot()
    )
    beam_png_pixels = _png_distinct_pixels(
      page.locator('[data-testid="v4-border-beam-glow"]').screenshot()
    )
    v4_fx_dom["liquidGooey"]["nonZeroPixels"] = gooey_png_pixels
    v4_fx_dom["borderBeam"]["nonZeroPixels"] = beam_png_pixels

    v4_craft = {
      "stableTabs": {
        "short1": v4_tabs_short_1,
        "tall": v4_tabs_tall,
        "short2": v4_tabs_short_2,
        "maxDeltaH": max(
          abs(v4_tabs_tall["height"] - v4_tabs_short_1["height"]),
          abs(v4_tabs_short_2["height"] - v4_tabs_short_1["height"]),
        ),
        "maxDeltaY": max(
          abs(v4_tabs_tall["anchorY"] - v4_tabs_short_1["anchorY"]),
          abs(v4_tabs_short_2["anchorY"] - v4_tabs_short_1["anchorY"]),
        ),
      },
      "stableField": {
        "init": v4_field_init,
        "err": v4_field_err,
        "cleared": v4_field_cleared,
        "maxDeltaH": max(
          abs(v4_field_err["height"] - v4_field_init["height"]),
          abs(v4_field_cleared["height"] - v4_field_init["height"]),
        ),
        "maxDeltaY": max(
          abs(v4_field_err["anchorY"] - v4_field_init["anchorY"]),
          abs(v4_field_cleared["anchorY"] - v4_field_init["anchorY"]),
        ),
      },
      "popover": v4_popover,
      "combobox": {
        "chipsInit": combo_chips_init,
        "groups": combo_groups,
        "chipsAfterAdd": combo_chips_after_add,
        "chipsAfterRemove": combo_chips_after_remove,
        "remainingText": combo_remaining_text,
      },
      "physics": v4_fx_dom,
    }

    # Wave v5 Hardware Craft CI Gates: ScrubSlider / Slider SVG Strict-CSP & SpringCurve SVG plotter
    v5_section = page.locator('[data-ol-v5-craft]')
    v5_section.scroll_into_view_if_needed()
    page.wait_for_timeout(80)

    def read_v5_state():
      return page.evaluate("""() => {
        const sec = document.querySelector('[data-ol-v5-craft]');
        const scrub = document.querySelector('#v5-scrub-stiffness');
        const scrubFill = scrub ? scrub.querySelector('.ol-scrub-slider-fill') : null;
        const scrubGrip = scrub ? scrub.querySelector('.ol-scrub-slider-grip') : null;
        const scrubTicks = scrub ? scrub.querySelectorAll('.ol-scrub-slider-tick, .ol-scrub-slider-tick-lit').length : 0;
        const track = document.querySelector('#v5-track-damping');
        const trackFill = track ? track.querySelector('.ol-scrub-slider-track-fill') : null;
        const curveHost = document.querySelector('[data-testid="v5-spring-curve-host"]');
        const curveRoot = curveHost ? curveHost.querySelector('.ol-spring-curve') : null;
        const curvePath = curveHost ? curveHost.querySelector('.ol-spring-curve-path') : null;
        const curveTarget = curveHost ? curveHost.querySelector('.ol-spring-curve-target') : null;
        const curveMetrics = curveHost ? (curveHost.innerText || '').trim() : '';
        return {
          scrubVal: scrub ? scrub.getAttribute('aria-valuenow') : '',
          scrubText: scrub ? scrub.getAttribute('aria-valuetext') : '',
          scrubFillW: scrubFill ? parseFloat(scrubFill.getAttribute('width') || '0') : -1,
          scrubGripX: scrubGrip ? parseFloat(scrubGrip.getAttribute('x') || '0') : -1,
          scrubTicks,
          trackVal: track ? track.getAttribute('aria-valuenow') : '',
          trackFillW: trackFill ? parseFloat(trackFill.getAttribute('width') || '0') : -1,
          curveMode: curveRoot ? curveRoot.getAttribute('data-ol-curve-mode') : '',
          curvePathD: curvePath ? (curvePath.getAttribute('d') || '') : '',
          curveMetrics,
          hasTargetLine: Boolean(curveTarget),
          inlineStyleCount: sec ? sec.querySelectorAll('[style]').length : -1,
          styleTags: document.querySelectorAll('style').length,
          cspViolations: (window.__cspViolations || []).length,
        };
      }""")

    v5_init = read_v5_state()
    v5_scrub = page.locator('#v5-scrub-stiffness')
    v5_scrub.focus()
    page.keyboard.press("ArrowRight")
    page.wait_for_timeout(60)
    v5_after_kbd = read_v5_state()

    v5_sbox = v5_scrub.bounding_box()
    page.mouse.move(v5_sbox["x"] + v5_sbox["width"] * 0.25, v5_sbox["y"] + v5_sbox["height"] / 2)
    page.mouse.down()
    page.mouse.move(v5_sbox["x"] + v5_sbox["width"] * 0.78, v5_sbox["y"] + v5_sbox["height"] / 2, steps=5)
    page.mouse.up()
    page.wait_for_timeout(80)
    v5_after_drag = read_v5_state()

    v5_track = page.locator('#v5-track-damping')
    v5_track.focus()
    page.keyboard.press("ArrowRight")
    page.wait_for_timeout(60)
    v5_after_damping = read_v5_state()

    page.locator('[data-testid="v5-curve-mode-time"]').click()
    page.wait_for_timeout(60)
    v5_time_init = read_v5_state()
    page.locator('[data-testid="v5-curve-bounce-high"]').click()
    page.wait_for_timeout(60)
    v5_time_bounce = read_v5_state()
    page.locator('[data-testid="v5-curve-duration-long"]').click()
    page.wait_for_timeout(60)
    v5_time_duration = read_v5_state()

    v5_craft = {
      "init": v5_init,
      "afterKbd": v5_after_kbd,
      "afterDrag": v5_after_drag,
      "afterDamping": v5_after_damping,
      "timeInit": v5_time_init,
      "timeBounce": v5_time_bounce,
      "timeDuration": v5_time_duration,
    }

    # prefers-reduced-transparency: reduce via Chromium CDP (existing + new optical primitives)
    cdp = ctx.new_cdp_session(page)
    cdp.send("Emulation.setEmulatedMedia", {
      "features": [{"name": "prefers-reduced-transparency", "value": "reduce"}]
    })
    page.wait_for_timeout(120)
    reduced_transparency = page.evaluate("""() => {
      const frame = document.querySelector('[data-testid="concentric-frame"]');
      const thick = document.querySelector('[data-testid="glass-thick-sample"]');
      const lens = document.querySelector('[data-testid="lens-stage"] button.ol-liquid-lens');
      const glint = document.querySelector('[data-testid="lens-stage"] .ol-liquid-lens-glint');
      const dockGlass = document.querySelector('.ol-glass-dock');
      const fcs = getComputedStyle(frame);
      const tcs = getComputedStyle(thick);
      const lcs = lens ? getComputedStyle(lens) : null;
      const gcs = glint ? getComputedStyle(glint) : null;
      const dcs = dockGlass ? getComputedStyle(dockGlass) : null;
      return {
        glassRegularBackdrop: fcs.backdropFilter || fcs.webkitBackdropFilter || 'none',
        glassRegularBg: fcs.backgroundColor,
        glassThickBackdrop: tcs.backdropFilter || tcs.webkitBackdropFilter || 'none',
        glassThickBg: tcs.backgroundColor,
        lensBackdrop: lcs ? (lcs.backdropFilter || lcs.webkitBackdropFilter || 'none') : '',
        lensBg: lcs ? lcs.backgroundColor : '',
        lensDispCount: document.querySelectorAll('[data-testid="lens-stage"] feDisplacementMap').length,
        lensGlintDisplay: gcs ? gcs.display : '',
        dockBackdrop: dcs ? (dcs.backdropFilter || dcs.webkitBackdropFilter || 'none') : '',
        dockBg: dcs ? dcs.backgroundColor : '',
      };
    }""")
    page.get_by_role("combobox", name="Region").click()
    page.wait_for_timeout(150)
    select_reduced_transparency = page.evaluate("""() => {
      const lb = document.querySelector('[role="listbox"]');
      const popup = lb ? lb.closest('.ol-glass-regular') : null;
      const lbcs = lb ? getComputedStyle(lb) : null;
      const pcs = popup ? getComputedStyle(popup) : null;
      return {
        popupBg: pcs ? pcs.backgroundColor : '',
        popupBackdrop: pcs ? (pcs.backdropFilter || pcs.webkitBackdropFilter || 'none') : '',
        listboxBg: lbcs ? lbcs.backgroundColor : '',
      };
    }""")
    page.keyboard.press("Escape")
    page.wait_for_timeout(100)

    # prefers-contrast: more via Chromium CDP
    cdp.send("Emulation.setEmulatedMedia", {
      "features": [{"name": "prefers-contrast", "value": "more"}]
    })
    page.wait_for_timeout(120)
    contrast_border_width = page.evaluate("""() => {
      const card = document.querySelector('[data-testid="contrast-card"]');
      return card ? getComputedStyle(card).borderTopWidth : '';
    }""")
    optical_contrast_borders = page.evaluate("""() => ({
      chip: getComputedStyle(document.querySelector('.ol-micro-switch-chip')).borderTopWidth,
      kineticWell: getComputedStyle(document.querySelector('.ol-kinetic-well')).borderTopWidth,
      segmented: getComputedStyle(document.querySelector('.ol-well-segmented')).borderTopWidth,
    })""")
    cdp.send("Emulation.setEmulatedMedia", {"features": []})
    page.wait_for_timeout(120)
    lens_restored_after_rt = page.evaluate("""() => {
      const lens = document.querySelector('[data-testid="lens-stage"] button.ol-liquid-lens');
      const cs = lens ? getComputedStyle(lens) : null;
      return {
        backdrop: cs ? (cs.backdropFilter || cs.webkitBackdropFilter || '') : '',
        dispCount: document.querySelectorAll('[data-testid="lens-stage"] feDisplacementMap').length,
      };
    }""")

    # Button bare-text optical trim & subtree :lang(zh) inheritance
    button_trim = page.evaluate("""() => {
      const measure = (id) => {
        const el = document.querySelector('[data-testid="' + id + '"]');
        const cs = el ? getComputedStyle(el) : null;
        return cs ? { pl: cs.paddingLeft, pr: cs.paddingRight } : null;
      };
      return {
        leadBare: measure('btn-lead-bare'),
        trailBare: measure('btn-trail-bare'),
        leadSpan: measure('btn-lead-span'),
        loadingText: measure('btn-loading-text'),
        singleIcon: measure('btn-single-icon'),
        loadingIconText: measure('btn-loading-icon-text'),
        overridePlSpan: measure('btn-override-pl-span'),
        loadingOverridePr: measure('btn-loading-override-pr'),
        renderBare: measure('btn-render-bare'),
        renderOverridePl: measure('btn-render-override-pl'),
      };
    }""")

    zh_subtree = page.evaluate("""() => {
      const heading = document.querySelector('[data-testid="zh-heading"]');
      const codeEl = document.querySelector('[data-testid="zh-code"]');
      const monoEl = document.querySelector('[data-testid="zh-mono"]');
      const hcs = heading ? getComputedStyle(heading) : null;
      const ccs = codeEl ? getComputedStyle(codeEl) : null;
      const mcs = monoEl ? getComputedStyle(monoEl) : null;
      return {
        headingFont: hcs ? hcs.fontFamily : '',
        headingTracking: hcs ? hcs.letterSpacing : '',
        codeFont: ccs ? ccs.fontFamily : '',
        monoFont: mcs ? mcs.fontFamily : '',
      };
    }""")

    # prefers-reduced-motion: reduce (live toggle covers Button, LiquidJewelOrb, usePointerLightField, OpticalDustCanvas)
    pointer_card.scroll_into_view_if_needed()
    page.wait_for_timeout(60)
    pbox_rm = pointer_card.bounding_box()
    page.mouse.move(pbox_rm["x"] + pbox_rm["width"] / 2, pbox_rm["y"] + pbox_rm["height"] / 2)
    page.wait_for_timeout(80)
    lit_before_rm = pointer_card.get_attribute("data-ol-lit")

    page.emulate_media(reduced_motion="reduce")
    page.wait_for_timeout(100)
    reduced_motion_duration = page.evaluate("""() => {
      const btn = document.querySelector('button');
      return btn ? getComputedStyle(btn).transitionDuration : '';
    }""")
    optical_reduced_motion = page.evaluate("""() => ({
      jewelSwirlA: getComputedStyle(document.querySelector('.ol-jewel-swirl-a')).animationName,
      jewelSwirlB: getComputedStyle(document.querySelector('.ol-jewel-swirl-b')).animationName,
      pointerLitAfterRm: document.querySelector('[data-testid="optical-pointer-card"]')?.getAttribute('data-ol-lit'),
    })""")
    dust_raf_during_rm = page.evaluate("""() => new Promise((resolve) => {
      let count = 0;
      const orig = window.requestAnimationFrame;
      window.requestAnimationFrame = (cb) => {
        count += 1;
        return orig(cb);
      };
      setTimeout(() => {
        window.requestAnimationFrame = orig;
        resolve(count);
      }, 150);
    })""")
    page.emulate_media(reduced_motion="no-preference")
    page.wait_for_timeout(100)
    dust_raf_resumed = page.evaluate("""() => new Promise((resolve) => {
      let count = 0;
      const orig = window.requestAnimationFrame;
      window.requestAnimationFrame = (cb) => {
        count += 1;
        return orig(cb);
      };
      setTimeout(() => {
        window.requestAnimationFrame = orig;
        resolve(count);
      }, 150);
    })""")

    # forced-colors: active on optical primitives
    page.emulate_media(forced_colors="active")
    page.wait_for_timeout(80)
    optical_forced_colors = page.evaluate("""() => {
      const dust = document.querySelector('.ol-dust-canvas');
      const disChip = document.querySelector('#optical-chip-disabled-checked');
      const enChip = document.querySelector('#optical-chip-dust');
      const fill = document.querySelector('.ol-kinetic-fill');
      const dockIcon = document.querySelector('.ol-dock-icon');
      const jewelSphere = document.querySelector('.ol-jewel-sphere');
      const disCs = getComputedStyle(disChip);
      const enCs = getComputedStyle(enChip);
      const dockCs = getComputedStyle(dockIcon);
      return {
        dustDisplay: getComputedStyle(dust).display,
        disabledChipColor: disCs.color,
        disabledChipBg: disCs.backgroundColor,
        disabledChipBorder: disCs.borderTopColor,
        enabledChipBg: enCs.backgroundColor,
        enabledChipBorder: enCs.borderTopColor,
        kineticFillBgImage: getComputedStyle(fill).backgroundImage,
        dockIconBorderStyle: dockCs.borderTopStyle,
        dockIconBorderWidth: dockCs.borderTopWidth,
        jewelSphereBgImage: getComputedStyle(jewelSphere).backgroundImage,
      };
    }""")
    page.emulate_media(forced_colors="none")
    page.wait_for_timeout(60)

    # Close overlays & move pointer away before final [style] DOM audit
    page.evaluate("() => window.scrollTo(0, 0)")
    page.wait_for_timeout(60)
    page.mouse.move(0, 0)
    page.locator("h1").click()
    page.wait_for_timeout(100)
    final_csp = page.evaluate("""() => ({
      violations: window.__cspViolations || [],
      styleTags: document.querySelectorAll('style').length,
      patternStyleAttrs: [...document.querySelectorAll('[data-ol-patterns] [style]')].filter(
        (el) => el.style.length > 0 || (el.getAttribute('style') || '').trim().length > 0
      ).length,
      patternStyleAttrElements: [...document.querySelectorAll('[data-ol-patterns] [style]')]
        .filter((el) => el.style.length > 0 || (el.getAttribute('style') || '').trim().length > 0)
        .map((el) => ({
          tag: el.tagName,
          className: typeof el.className === 'string' ? el.className : '',
          style: el.getAttribute('style') || '',
          testid: el.getAttribute('data-testid') || '',
        })),
      litGlassCount: document.querySelectorAll('[data-ol-glass][data-ol-lit="1"]').length,
    })""")

    ctx.close()

    # Fresh context verifying initial page load with prefers-reduced-transparency: reduce + prefers-reduced-motion: reduce
    init_ctx = browser.new_context(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
    init_page = init_ctx.new_page()
    init_console_errors = []
    init_page_errors = []
    init_page.add_init_script("""
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__cspViolations.push({
          directive: e.violatedDirective,
          effectiveDirective: e.effectiveDirective,
        });
      });
    """)
    init_page.on("console", lambda m: init_console_errors.append(m.text) if m.type == "error" else None)
    init_page.on("pageerror", lambda e: init_page_errors.append(str(e)))
    init_cdp = init_ctx.new_cdp_session(init_page)
    init_cdp.send("Emulation.setEmulatedMedia", {
      "features": [
        {"name": "prefers-reduced-transparency", "value": "reduce"},
        {"name": "prefers-reduced-motion", "value": "reduce"},
      ]
    })
    init_page.goto(base_url + "/", wait_until="networkidle")
    init_page.wait_for_timeout(150)
    initial_reduced_load = init_page.evaluate("""() => new Promise((resolve) => {
      let rafCount = 0;
      const orig = window.requestAnimationFrame;
      window.requestAnimationFrame = (cb) => {
        rafCount += 1;
        return orig(cb);
      };
      setTimeout(() => {
        window.requestAnimationFrame = orig;
        const lens = document.querySelector('[data-testid="lens-stage"] button.ol-liquid-lens');
        const dock = document.querySelector('.ol-glass-dock');
        const lcs = lens ? getComputedStyle(lens) : null;
        const dcs = dock ? getComputedStyle(dock) : null;
        resolve({
          violations: window.__cspViolations || [],
          lensBackdrop: lcs ? (lcs.backdropFilter || lcs.webkitBackdropFilter || 'none') : '',
          dispCount: document.querySelectorAll('[data-testid="lens-stage"] feDisplacementMap').length,
          dockBackdrop: dcs ? (dcs.backdropFilter || dcs.webkitBackdropFilter || 'none') : '',
          jewelAnim: getComputedStyle(document.querySelector('.ol-jewel-swirl-a')).animationName,
          rafCount,
        });
      }, 150);
    })""")
    initial_reduced_load["consoleErrors"] = init_console_errors
    initial_reduced_load["pageErrors"] = init_page_errors
    init_ctx.close()
    browser.close()

    print(json.dumps({
      "initial_csp": initial_csp,
      "final_csp": final_csp,
      "console_errors": console_errors,
      "page_errors": page_errors,
      "failed_requests": failed_requests,
      "dialog_visible": dialog_visible,
      "drawer_visible": drawer_visible,
      "popover_visible": popover_visible,
      "menu_visible": menu_visible,
      "tab_panel_visible": tab_panel_visible,
      "tabs_zero_shift": tabs_zero_shift,
      "v3_primitives": v3_primitives,
      "v4_craft": v4_craft,
      "v5_craft": v5_craft,
      "toast_visible": toast_visible,
      "async_visible": async_visible,
      "bulk_visible": bulk_visible,
      "hb_tooltip_visible": hb_tooltip_visible,
      "depth_count": depth_count,
      "canvas_changed": len(canvas_before) > 100 and canvas_before != canvas_after,
      "dust_theme_changed": len(dust_canvas_light) > 100 and dust_canvas_light != dust_canvas_dark,
      "light_tokens": light_tokens,
      "dark_tokens": dark_tokens,
      "accent_map": accent_map,
      "concentric": concentric,
      "pointer_light": {
        "initial": pointer_initial,
        "lit": pointer_lit,
        "cleared": pointer_cleared,
      },
      "kinetic_slider": {
        "init": slider_init,
        "arrowRight": slider_arrow_right,
        "pageUp": slider_page_up,
        "home": slider_home,
        "end": slider_end,
        "arrowLeft": slider_arrow_left,
        "dragVal": slider_drag_val,
        "disabled": slider_disabled,
      },
      "sliding_tabs": {
        "init": tabs_init,
        "afterClick": tabs_after_click,
        "danger": tabs_danger,
        "home": tabs_home,
        "end": tabs_end,
        "left": tabs_left,
      },
      "micro_chip": {
        "boxBefore": chip_box_before,
        "boxAfter": chip_box_after,
        "checkedInit": chip_checked_init,
        "checkedOff": chip_checked_off,
        "checkedSpace": chip_checked_space,
        "disabledState": disabled_chip_state,
      },
      "dust_canvas": {
        "rafEnabled": raf_enabled,
        "rafDisabled": raf_disabled,
      },
      "magnetic_dock": {
        "hover": dock_hover,
        "activeAfterClick": dock_active_after_click,
        "kbdRight": dock_kbd_right,
        "kbdEnd": dock_kbd_end,
        "kbdHome": dock_kbd_home,
        "kbdLeft": dock_kbd_left,
      },
      "liquid_lens": {
        "init": lens_init,
        "duringDrag": lens_during_drag,
        "afterDropTag": lens_after_drop_tag,
        "keyMovedLeft": lens_key_moved_left,
        "disabled": lens_disabled_info,
      },
      "liquid_jewels": jewels_info,
      "optical_telemetry": {
        "init": telemetry_init,
        "scrubVal": telemetry_scrub_val,
        "arrowVal": telemetry_arrow_val,
        "escapeVal": telemetry_escape_val,
        "msVelocity": telemetry_ms_velocity,
      },
      "reduced_transparency": reduced_transparency,
      "select_reduced_transparency": select_reduced_transparency,
      "lens_restored_after_rt": lens_restored_after_rt,
      "contrast_border_width": contrast_border_width,
      "optical_contrast_borders": optical_contrast_borders,
      "button_trim": button_trim,
      "zh_subtree": zh_subtree,
      "reduced_motion_duration": reduced_motion_duration,
      "lit_before_rm": lit_before_rm,
      "optical_reduced_motion": optical_reduced_motion,
      "dust_raf_during_rm": dust_raf_during_rm,
      "dust_raf_resumed": dust_raf_resumed,
      "optical_forced_colors": optical_forced_colors,
      "initial_reduced_load": initial_reduced_load,
    }))
`;

  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(PYTHON_BIN, ['-', baseUrl], {
      cwd: repoRoot,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    child.on('error', rejectPromise);
    child.stdin.end(script);
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.on('close', (code) => {
      if (code !== 0) {
        rejectPromise(new Error(`Playwright check failed (exit ${code}): ${stderr}\n${stdout}`));
        return;
      }
      resolvePromise(JSON.parse(stdout) as Record<string, unknown>);
    });
  });
}

const FULL_MAIN_TSX = `import './index.css';
import { Compass, Layers, Search, Settings, SlidersHorizontal, Sparkles } from 'lucide-react';
import { StrictMode, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { BorderBeam } from '@/components/ui/border-beam';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ChartBridge } from '@/components/ui/chart-bridge';
import { Checkbox, CheckboxGroup } from '@/components/ui/checkbox';
import { CodeBlock } from '@/components/ui/code-block';
import { type ComboboxOption, SimpleCombobox } from '@/components/ui/combobox';
import {
  CommandPalette,
  type PaletteItem,
  type PaletteProvider,
  useCommandPaletteShortcut,
} from '@/components/ui/command-palette';
import { OpenLinkOSCSPProvider } from '@/components/ui/csp-provider';
import { type Column, DataTable } from '@/components/ui/data-table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  useConfirm,
} from '@/components/ui/dialog';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { FormField, Input, Textarea } from '@/components/ui/field';
import { HeartbeatBar } from '@/components/ui/heartbeat-bar';
import { ImageReveal } from '@/components/ui/image-reveal';
import { KineticSlider } from '@/components/ui/kinetic-slider';
import { LiquidGlassLens } from '@/components/ui/liquid-glass-lens';
import { LiquidGooey } from '@/components/ui/liquid-gooey';
import { LiquidJewelOrb, type OpticalAccentId } from '@/components/ui/liquid-jewel-orb';
import { MagneticDock, type MagneticDockItem } from '@/components/ui/magnetic-dock';
import { Menu, MenuCheckboxItem, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu';
import { MetalRing } from '@/components/ui/metal-ring';
import { MicroSwitchChip } from '@/components/ui/micro-switch-chip';
import { NavTabs } from '@/components/ui/nav-tabs';
import { OpticalChamber } from '@/components/ui/optical-chamber';
import { OpticalDustCanvas } from '@/components/ui/optical-dust-canvas';
import {
  OpticalTelemetryCard,
  type OpticalTelemetryCraftMode,
} from '@/components/ui/optical-telemetry-card';
import { OtpInput } from '@/components/ui/otp-input';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverFooter,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Progress } from '@/components/ui/progress';
import { Radio, RadioCard, RadioGroup } from '@/components/ui/radio-group';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrubSlider, Slider } from '@/components/ui/slider';
import { SlidingGlassTabs, type SlidingTabOption } from '@/components/ui/sliding-glass-tabs';
import { SpringCurve } from '@/components/ui/spring-curve';
import { StatCard, StatGrid } from '@/components/ui/stat-card';
import { StatusPill } from '@/components/ui/status-pill';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsIndicator, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { THINKING_ORB_STATES, ThinkingOrb, type ThinkingOrbState } from '@/components/ui/thinking-orb';
import { Toaster, copyText, toast } from '@/components/ui/toast';
import { SimpleTooltip, TooltipProvider } from '@/components/ui/tooltip';
import { Tree, type TreeNode } from '@/components/ui/tree';
import { VoiceWave } from '@/components/ui/voice-wave';
import { setAccent, setBrand, setThemeMode } from '@/lib/theme-bridge';
import { usePointerLightField } from '@/lib/use-pointer-light';

interface NodeRow {
  id: string;
  name: string;
  latency: number | null;
}

const ROWS: readonly NodeRow[] = [
  { id: 'n1', name: 'gateway-01', latency: 18 },
  { id: 'n2', name: 'gateway-02', latency: 42 },
];

const TREE_NODES: readonly TreeNode[] = [
  {
    id: 'root',
    label: 'production',
    count: 2,
    children: [
      { id: 'leaf-1', label: 'api-secret' },
      { id: 'leaf-2', label: 'edge-cert' },
    ],
  },
];

const V4_COMBO_OPTIONS: readonly ComboboxOption[] = [
  { value: 'us-east-1', label: 'US East', description: 'Virginia primary', group: 'Compute' },
  { value: 'eu-central-1', label: 'EU Central', description: 'Frankfurt cluster', group: 'Compute' },
  { value: 'ap-tokyo-1', label: 'AP Tokyo', description: 'Edge POP', group: 'Edge' },
  { value: 'ap-sg-1', label: 'AP Singapore', description: 'Edge POP', group: 'Edge' },
];

function ConsumerApp() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [checked, setChecked] = useState(false);
  const [menuFlag, setMenuFlag] = useState(true);
  const [region, setRegion] = useState<string | null>('us-east-1');
  const [selectedTree, setSelectedTree] = useState<string | null>('leaf-1');
  const [opticalGain, setOpticalGain] = useState(50);
  const [craftMode, setCraftMode] = useState<OpticalTelemetryCraftMode>('liquid');
  const [dustEnabled, setDustEnabled] = useState(true);
  const [dockIdx, setDockIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'table' | 'grid' | 'split'>('table');
  const [activeNav, setActiveNav] = useState('overview');
  const [alertOpen, setAlertOpen] = useState(false);
  const [cbFailover, setCbFailover] = useState(false);
  const [deployTier, setDeployTier] = useState('standard');
  const [otpCode, setOtpCode] = useState('');
  const [orbState, setOrbState] = useState<ThinkingOrbState>('idle');
  const [beamActive, setBeamActive] = useState(true);
  const [v4FieldErr, setV4FieldErr] = useState(false);
  const [v4Regions, setV4Regions] = useState<ComboboxOption[]>([V4_COMBO_OPTIONS[0]!]);
  const [v5Stiffness, setV5Stiffness] = useState(260);
  const [v5Damping, setV5Damping] = useState(22);
  const [v5CurveMode, setV5CurveMode] = useState<'physics' | 'time'>('physics');
  const [v5Duration, setV5Duration] = useState(0.55);
  const [v5Bounce, setV5Bounce] = useState(0.25);
  const opticalRootRef = useRef<HTMLElement | null>(null);
  const lensStageRef = useRef<HTMLDivElement | null>(null);
  const disabledLensStageRef = useRef<HTMLDivElement | null>(null);
  const { confirm, confirmDialog } = useConfirm();

  usePointerLightField(opticalRootRef);
  useCommandPaletteShortcut(() => setPaletteOpen(true));

  const craftOptions: readonly SlidingTabOption<OpticalTelemetryCraftMode>[] = useMemo(
    () => [
      { value: 'liquid', label: 'Liquid' },
      { value: 'spatial', label: 'Spatial' },
      { value: 'velocity', label: 'Velocity', tone: 'danger' },
    ],
    [],
  );

  const dockItems: readonly MagneticDockItem[] = useMemo(
    () => [
      {
        id: 'explore',
        icon: Compass,
        label: 'Explore',
        gradFrom: '#5ec2ff',
        gradVia: '#1f74ff',
        gradTo: '#093496',
        glow: 'rgba(31,116,255,0.58)',
      },
      {
        id: 'depth',
        icon: Layers,
        label: 'Depth',
        gradFrom: '#a5b4fc',
        gradVia: '#5b63f6',
        gradTo: '#2c2b96',
        glow: 'rgba(91,99,246,0.58)',
      },
      {
        id: 'prism',
        icon: Sparkles,
        label: 'Prism',
        gradFrom: '#f0abfc',
        gradVia: '#a855f7',
        gradTo: '#581c87',
        glow: 'rgba(168,85,247,0.58)',
      },
    ],
    [],
  );

  const jewelAccents: readonly OpticalAccentId[] = [
    'cobalt',
    'iris',
    'amethyst',
    'cerulean',
    'solar',
    'crimson',
  ];

  const paletteItems: readonly PaletteItem[] = useMemo(
    () => [
      {
        id: 'go-dark',
        label: 'Switch Dark',
        group: 'Theme',
        onSelect: () => setThemeMode('dark'),
      },
    ],
    [],
  );

  const providers: readonly PaletteProvider[] = useMemo(
    () => [
      async (q) => {
        if (!q.toLowerCase().includes('beacon')) return [];
        return [
          {
            id: 'async-beacon',
            label: 'Async Beacon Cluster',
            group: 'Live',
            onSelect: () => {
              setBrand('beacon');
              setAccent('solar');
            },
          },
        ];
      },
    ],
    [],
  );

  const columns: readonly Column<NodeRow>[] = [
    {
      key: 'name',
      header: 'Node',
      primary: true,
      sortable: true,
      value: (r) => r.name,
      render: (r) => r.name,
    },
    {
      key: 'latency',
      header: 'Latency',
      align: 'right',
      sortable: true,
      value: (r) => r.latency,
      render: (r) => (r.latency === null ? '—' : \`\${r.latency} ms\`),
    },
  ];

  return (
    <OpenLinkOSCSPProvider>
      <TooltipProvider>
        <Toaster>
          <main className="mx-auto flex max-w-5xl flex-col gap-6 p-6 bg-bg text-fg">
            <h1 className="text-2xl font-semibold">OpenLinkOS Consumer Verification</h1>

            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={() => setDialogOpen(true)}>Open Dialog</Button>
              <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
                Open Drawer
              </Button>
              <Button variant="soft" onClick={() => setPaletteOpen(true)}>
                Open Palette
              </Button>
              <Button
                variant="outline"
                onClick={() => toast('Saved snapshot', { tone: 'success' })}
              >
                Trigger Toast
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  void copyText('token-123', 'Copied', true);
                }}
              >
                Copy Secret
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  void confirm({
                    title: 'Purge cache?',
                    description: 'This clears edge cache entries.',
                    onConfirm: async () => undefined,
                  });
                }}
              >
                Confirm Danger
              </Button>
              <Badge tone="accent" dot live>
                Live
              </Badge>
              <StatusPill status="up" />
              <SimpleTooltip content="Tooltip help">
                <Button variant="ghost" size="sm">
                  Hover Tip
                </Button>
              </SimpleTooltip>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Popover>
                <PopoverTrigger render={<Button variant="secondary" />}>Open Popover</PopoverTrigger>
                <PopoverContent>
                  <PopoverTitle>Popover Details</PopoverTitle>
                </PopoverContent>
              </Popover>

              <Menu>
                <MenuTrigger render={<Button variant="secondary" />}>Open Menu</MenuTrigger>
                <MenuContent>
                  <MenuItem onClick={() => undefined}>Inspect</MenuItem>
                  <MenuCheckboxItem checked={menuFlag} onCheckedChange={setMenuFlag}>
                    Auto refresh
                  </MenuCheckboxItem>
                </MenuContent>
              </Menu>

              <Select value={region} onValueChange={setRegion}>
                <SelectTrigger aria-label="Region">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="us-east-1">us-east-1</SelectItem>
                  <SelectItem value="eu-west-1">eu-west-1</SelectItem>
                </SelectContent>
              </Select>

              <Switch checked={checked} onCheckedChange={setChecked} label="Maintenance mode" />
            </div>

            <Tabs defaultValue="overview">
              <TabsList data-testid="v3-tabs-list">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="metrics">Metrics</TabsTrigger>
                <TabsTrigger value="logs">Logs</TabsTrigger>
                <TabsIndicator />
              </TabsList>
              <TabsContent value="overview">Overview Panel</TabsContent>
              <TabsContent value="metrics">Metrics Panel</TabsContent>
              <TabsContent value="logs">Logs Panel</TabsContent>
            </Tabs>

            <section data-ol-patterns="" className="flex flex-col gap-6">
              <StatGrid columns={2}>
                <StatCard
                  label="Availability"
                  value="99.98"
                  unit="%"
                  tone="success"
                  delta={{ label: '+0.02%', good: true }}
                  sparkline={[99.1, 99.4, 99.8, 99.98]}
                />
                <StatCard label="Incidents" value={0} tone="neutral" />
              </StatGrid>

              <HeartbeatBar
                aria-label="API Heartbeat"
                label="API Heartbeat"
                beats={[
                  { status: 'up', time: '10:00' },
                  { status: 'up', time: '10:01' },
                  { status: 'pending', time: '10:02' },
                ]}
              />

              <Card>
                <CardHeader>
                  <CardTitle>Cluster Telemetry</CardTitle>
                  <CardDescription>Live token-bridged Canvas chart</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div data-testid="chart-bridge-host">
                    <ChartBridge
                      series={[{ id: 'cpu', label: 'CPU', values: [22, 34, 28, 41, 36] }]}
                      labels={['00s', '15s', '30s', '45s', '60s']}
                      unit="%"
                    />
                  </div>
                  <FormField label="Cluster Name" htmlFor="cluster-name">
                    <Input id="cluster-name" defaultValue="edge-prod" />
                  </FormField>
                  <Textarea aria-label="Notes" defaultValue="Nominal" />
                </CardContent>
                <CardFooter>
                  <span className="text-xs text-fg-muted">Updated now</span>
                </CardFooter>
              </Card>

              <DataTable
                rows={ROWS}
                columns={columns}
                rowKey={(r) => r.id}
                bulkActions={[{ id: 'ack', label: 'Ack', onAction: () => undefined }]}
              />

              <Tree
                nodes={TREE_NODES}
                defaultExpandedIds={['root']}
                selectedId={selectedTree}
                onSelect={(n) => setSelectedTree(n.id)}
                query="api"
              />

              <div
                data-testid="concentric-frame"
                data-ol-radius="2xl"
                data-ol-inset="2"
                className="ol-glass-regular ol-concentric-parent"
              >
                <div
                  data-testid="concentric-inner"
                  className="ol-concentric-child bg-surface p-2 text-xs"
                >
                  Concentric 12px
                </div>
              </div>
              <div
                data-testid="concentric-collapse"
                data-ol-radius="lg"
                data-ol-inset="4"
                className="ol-surface-well ol-concentric-parent"
              >
                <div
                  data-testid="concentric-collapse-child"
                  className="ol-concentric-child bg-surface p-2 text-xs"
                >
                  Collapsed 0px
                </div>
              </div>
              <div
                data-testid="glass-thick-sample"
                className="ol-glass-thick rounded-overlay p-3 text-xs"
              >
                Thick Glass
              </div>
              <div
                data-testid="contrast-card"
                className="ol-surface-card rounded-container p-3 text-xs"
              >
                Contrast Card
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button data-testid="btn-lead-bare" size="md">
                  <Search className="size-3.5" /> Save
                </Button>
                <Button data-testid="btn-trail-bare" size="md">
                  Next <Settings className="size-3.5" />
                </Button>
                <Button data-testid="btn-lead-span" size="md">
                  <Search className="size-3.5" />
                  <span>Save</span>
                </Button>
                <Button data-testid="btn-loading-text" size="md" loading>
                  Save
                </Button>
                <Button data-testid="btn-single-icon" size="md" aria-label="Search only">
                  <Search className="size-3.5" />
                </Button>
                <Button data-testid="btn-loading-icon-text" size="md" loading>
                  <Search className="size-3.5" /> Save
                </Button>
                <Button data-testid="btn-override-pl-span" size="md" className="pl-8">
                  <Search className="size-3.5" />
                  <span>Save</span>
                </Button>
                <Button data-testid="btn-loading-override-pr" size="md" loading className="pr-8">
                  <Search className="size-3.5" /> Save
                </Button>
                <Button
                  data-testid="btn-render-bare"
                  size="md"
                  render={
                    <a href="#x">
                      <Search className="size-3.5" /> Link
                    </a>
                  }
                  nativeButton={false}
                />
                <Button
                  data-testid="btn-render-override-pl"
                  size="md"
                  className="pl-8"
                  render={
                    <a href="#z">
                      <Search className="size-3.5" />
                      <span>Link</span>
                    </a>
                  }
                  nativeButton={false}
                />
              </div>
              <div data-testid="zh-subtree" lang="zh">
                <h3 data-testid="zh-heading" className="tracking-tight">
                  中文光学标题
                </h3>
                <code data-testid="zh-code">token-code</code>
                <span data-testid="zh-mono" className="font-mono">
                  mono-span
                </span>
              </div>
            </section>

            <section ref={opticalRootRef} data-ol-optical-primitives="" className="flex flex-col gap-6">
              <div data-testid="optical-dust-host">
                <OpticalDustCanvas enabled={dustEnabled} />
              </div>

              <div
                data-ol-glass=""
                data-testid="optical-pointer-card"
                className="ol-glass-regular rounded-container p-4 text-xs"
              >
                Pointer Light Surface
              </div>

              <div className="flex flex-col gap-4">
                <KineticSlider
                  id="optical-gain-slider"
                  label="Optical Gain"
                  value={opticalGain}
                  min={0}
                  max={100}
                  step={5}
                  formatValue={(v) => String(v) + '%'}
                  icon={<SlidersHorizontal className="size-3.5" />}
                  onChange={setOpticalGain}
                />
                <KineticSlider
                  id="optical-gain-disabled"
                  label="Disabled Gain"
                  value={40}
                  min={0}
                  max={100}
                  step={5}
                  disabled
                  onChange={() => undefined}
                />
              </div>

              <div data-testid="optical-tabs-wrap" className="flex flex-wrap items-center gap-3">
                <SlidingGlassTabs
                  ariaLabel="Optical Craft Mode"
                  options={craftOptions}
                  value={craftMode}
                  onChange={setCraftMode}
                />
                <MicroSwitchChip
                  id="optical-chip-dust"
                  label="Starlight Dust"
                  checked={dustEnabled}
                  onChange={setDustEnabled}
                />
                <MicroSwitchChip
                  id="optical-chip-disabled-checked"
                  label="Locked Chip"
                  checked={true}
                  disabled
                  onChange={() => undefined}
                />
              </div>

              <div data-testid="optical-dock-wrap" className="pt-8">
                <MagneticDock
                  ariaLabel="Optical Dock"
                  items={dockItems}
                  activeIndex={dockIdx}
                  onSelect={setDockIdx}
                />
              </div>

              <div
                ref={lensStageRef}
                data-testid="lens-stage"
                className="relative h-44 w-full overflow-hidden rounded-container border border-border bg-surface/60"
              >
                <LiquidGlassLens stageRef={lensStageRef} locale="en" />
              </div>

              <div
                ref={disabledLensStageRef}
                data-testid="lens-stage-disabled"
                className="relative h-36 w-full overflow-hidden rounded-container border border-border bg-surface/60"
              >
                <LiquidGlassLens stageRef={disabledLensStageRef} locale="zh-CN" disabled />
              </div>

              <div data-testid="optical-jewels-wrap" className="flex flex-wrap items-center gap-4">
                {jewelAccents.map((acc) => (
                  <div key={acc} data-testid={'jewel-lg-' + acc}>
                    <LiquidJewelOrb accent={acc} size="lg" active={acc === 'cobalt'} />
                  </div>
                ))}
                <div data-testid="jewel-sm-cobalt">
                  <LiquidJewelOrb accent="cobalt" size="sm" />
                </div>
                <div data-testid="jewel-md-iris">
                  <LiquidJewelOrb accent="iris" size="md" />
                </div>
              </div>

              <div data-testid="optical-telemetry-wrap">
                <OpticalTelemetryCard
                  title="Optical Telemetry"
                  subtitle="CTM-locked probe"
                  craftMode={craftMode}
                />
              </div>
            </section>

            <section data-ol-v3-primitives="" className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center gap-3">
                <SegmentedControl
                  ariaLabel="View Density"
                  options={[
                    { value: 'table', label: 'Table' },
                    { value: 'grid', label: 'Grid' },
                    { value: 'split', label: 'Split' },
                  ]}
                  value={viewMode}
                  onValueChange={setViewMode}
                />
                <Button variant="danger" onClick={() => setAlertOpen(true)}>
                  Open AlertDialog
                </Button>
                <Button variant="secondary" onClick={() => setBeamActive((prev) => !prev)}>
                  Toggle BorderBeam
                </Button>
              </div>

              <NavTabs
                ariaLabel="Workspace Navigation"
                activeId={activeNav}
                items={[
                  {
                    id: 'overview',
                    label: 'Overview',
                    href: '#overview',
                    onClick: (e) => {
                      e.preventDefault();
                      setActiveNav('overview');
                    },
                  },
                  {
                    id: 'nodes',
                    label: 'Nodes',
                    href: '#nodes',
                    count: 12,
                    onClick: (e) => {
                      e.preventDefault();
                      setActiveNav('nodes');
                    },
                  },
                  {
                    id: 'audit',
                    label: 'Audit',
                    href: '#audit',
                    onClick: (e) => {
                      e.preventDefault();
                      setActiveNav('audit');
                    },
                  },
                ]}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <CheckboxGroup label="Capabilities">
                  <Checkbox
                    label="Auto failover"
                    checked={cbFailover}
                    onCheckedChange={setCbFailover}
                  />
                  <Checkbox label="Partial sync" indeterminate />
                </CheckboxGroup>

                <RadioGroup
                  label="Deployment Tier"
                  value={deployTier}
                  onValueChange={(next) => setDeployTier(String(next))}
                >
                  <Radio value="standard" label="Standard" />
                  <RadioCard
                    value="ha"
                    label="High Availability"
                    description="Multi-AZ failover"
                  />
                </RadioGroup>
              </div>

              <div data-testid="v3-otp-wrap" className="flex items-end gap-4">
                <OtpInput
                  label="Verification Code"
                  value={otpCode}
                  onValueChange={setOtpCode}
                  length={6}
                />
                <output id="v3-otp-value" className="font-mono text-xs text-fg-muted">
                  {otpCode}
                </output>
              </div>

              <div className="flex flex-col gap-3">
                <Alert
                  data-testid="v3-alert-info"
                  tone="info"
                  title="Cluster healthy"
                  description="All 12 edge nodes reporting nominal latency."
                />
                <Alert
                  data-testid="v3-alert-danger"
                  tone="danger"
                  title="Quota warning"
                  description="95% allocated."
                />
              </div>

              <CodeBlock
                data-testid="v3-code-block"
                filename="install.sh"
                language="bash"
                showLineNumbers
                code={'pnpm add @openlinkos/tact-tokens\\npnpm -r build'}
              />

              <div data-testid="v3-progress-wrap">
                <Progress label="Sync Progress" value={68} showValue />
              </div>

              <div data-testid="v3-orb-chamber" className="flex flex-col gap-3">
                <OpticalChamber title="Agent Runtime" tone="darkroom">
                  <ThinkingOrb state={orbState} accent="cobalt" size="lg" />
                </OpticalChamber>
                <div className="flex flex-wrap gap-1.5">
                  {THINKING_ORB_STATES.map((st) => (
                    <Button
                      key={st}
                      size="sm"
                      variant={orbState === st ? 'primary' : 'secondary'}
                      data-v3-orb-state={st}
                      onClick={() => setOrbState(st)}
                    >
                      {st}
                    </Button>
                  ))}
                </div>
              </div>

              <BorderBeam
                data-testid="v3-border-beam"
                active={beamActive}
                look="glow"
                tone="accent"
                className="p-4"
              >
                <span className="text-sm text-fg">Active AI Composer</span>
              </BorderBeam>
            </section>

            <section data-ol-v4-craft="" className="flex flex-col gap-6 pt-8">
              <div data-testid="v4-stable-tabs-wrap" className="ol-surface-card rounded-container p-4">
                <Tabs defaultValue="short" stabilizeHeight>
                  <TabsList>
                    <TabsTrigger value="short">Compact</TabsTrigger>
                    <TabsTrigger value="tall">Extended Spec</TabsTrigger>
                  </TabsList>
                  <TabsContent value="short" data-testid="v4-tab-panel-short">
                    <p className="text-sm text-fg-muted">Single-line concise summary.</p>
                  </TabsContent>
                  <TabsContent value="tall" data-testid="v4-tab-panel-tall">
                    <div className="flex flex-col gap-2 text-sm text-fg-muted">
                      <p>Line 1: Vertical Spatial Stability tier-B height reservation.</p>
                      <p>Line 2: CSS Grid 1 / 1 stacks peer panels without JS hacks.</p>
                      <p>Line 3: Inactive panels receive inert and aria-hidden.</p>
                      <p>Line 4: Zero vertical bounce when toggling between panels.</p>
                      <p>Line 5: Strict CSP compliant without inline height styles.</p>
                      <p>Line 6: Verified automatically in headless Chromium CI.</p>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
              <div data-testid="v4-tabs-anchor" className="text-xs text-fg-muted">
                Stable Tabs Footer Anchor
              </div>

              <div data-testid="v4-field-wrap" className="ol-surface-card flex flex-col gap-3 rounded-container p-4">
                <FormField
                  label="Workspace Slug"
                  htmlFor="v4-workspace-slug"
                  reserveMessageSpace
                  help="Lowercase alphanumeric identifier."
                  error={v4FieldErr ? 'Workspace slug is already in use.' : undefined}
                >
                  <Input id="v4-workspace-slug" defaultValue="openlinkos-core" />
                </FormField>
                <div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setV4FieldErr((prev) => !prev)}
                  >
                    Toggle Field Error
                  </Button>
                </div>
              </div>
              <div data-testid="v4-field-anchor" className="text-xs text-fg-muted">
                Stable Field Footer Anchor
              </div>

              <div
                data-testid="v4-popover-wrap"
                className="ol-surface-card flex items-center justify-between rounded-container p-6"
              >
                <Popover>
                  <PopoverTrigger
                    data-testid="v4-smart-popover-trigger"
                    render={<Button variant="secondary" size="sm" />}
                  >
                    Open Smart Popover
                  </PopoverTrigger>
                  <PopoverContent
                    data-testid="v4-smart-popover-content"
                    side="top"
                    align="start"
                    showArrow
                  >
                    <PopoverHeader>
                      <PopoverTitle>Spatial Containment</PopoverTitle>
                      <PopoverDescription>
                        Opens inward on top-start with a 1px directional tether.
                      </PopoverDescription>
                    </PopoverHeader>
                    <PopoverFooter>
                      <PopoverClose render={<Button variant="secondary" size="sm" />}>
                        Dismiss
                      </PopoverClose>
                    </PopoverFooter>
                  </PopoverContent>
                </Popover>
              </div>

              <div data-testid="v4-combobox-wrap" className="ol-surface-card rounded-container p-4">
                <SimpleCombobox
                  multiple
                  aria-label="Cluster Zones"
                  placeholder="Select zones…"
                  options={V4_COMBO_OPTIONS}
                  value={v4Regions}
                  onValueChange={setV4Regions}
                />
              </div>

              <div data-testid="v4-physics-grid" className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <OpticalChamber
                  data-testid="v4-fx-chamber-orb"
                  title="Canvas ThinkingOrb"
                  tone="darkroom"
                  height="sm"
                >
                  <div data-testid="v4-thinking-orb-host">
                    <ThinkingOrb state="thinking" accent="cobalt" size="lg" cursorGravity />
                  </div>
                </OpticalChamber>

                <OpticalChamber title="Dual-Layer BorderBeam" tone="darkroom" height="sm">
                  <div className="flex w-full flex-col gap-3">
                    <BorderBeam
                      data-testid="v4-border-beam-glow"
                      family="rotate"
                      look="glow"
                      tone="accent"
                      active
                      className="p-3"
                    >
                      <span className="text-xs text-fg">Rotate Glow Comet</span>
                    </BorderBeam>
                    <BorderBeam
                      data-testid="v4-border-beam-dither"
                      family="pulse"
                      look="dither"
                      tone="success"
                      active
                      className="p-3"
                    >
                      <span className="text-xs text-fg">Pulse Dither Beam</span>
                    </BorderBeam>
                  </div>
                </OpticalChamber>

                <OpticalChamber title="SVG LiquidGooey" tone="darkroom" height="sm">
                  <div data-testid="v4-liquid-gooey-host">
                    <LiquidGooey preset="orbit" intensity="normal" accent="cobalt" interactive />
                  </div>
                </OpticalChamber>

                <OpticalChamber title="Anisotropic MetalRing" tone="pearl" height="sm">
                  <div data-testid="v4-metal-ring-host">
                    <MetalRing variant="titanium" shape="circle" thickness="normal" interactive />
                  </div>
                </OpticalChamber>

                <OpticalChamber title="Harmonic VoiceWave" tone="darkroom" height="sm">
                  <div className="flex flex-col items-center gap-2">
                    <div data-testid="v4-voice-wave-edge-host">
                      <VoiceWave variant="edge" intensity="speaking" accent="cobalt" active />
                    </div>
                    <div data-testid="v4-voice-wave-ring-host">
                      <VoiceWave
                        variant="ring"
                        intensity="listening"
                        accent="iris"
                        active
                        className="size-24"
                      />
                    </div>
                  </div>
                </OpticalChamber>

                <OpticalChamber title="Mosaic ImageReveal" tone="darkroom" height="sm">
                  <div data-testid="v4-image-reveal-host">
                    <ImageReveal state="revealing" accent="cobalt" showReplayButton />
                  </div>
                </OpticalChamber>
              </div>
            </section>

            <section data-ol-v5-craft="" className="flex flex-col gap-6 pt-8">
              <div data-testid="v5-bezel-card" className="ol-bezel-card flex flex-col gap-4 p-4">
                <ScrubSlider
                  id="v5-scrub-stiffness"
                  label="Stiffness"
                  value={v5Stiffness}
                  min={80}
                  max={800}
                  step={20}
                  ticks={8}
                  formatValue={(v) => String(v) + ' N/m'}
                  onValueChange={setV5Stiffness}
                />
                <Slider
                  id="v5-track-damping"
                  variant="track"
                  label="Damping"
                  value={v5Damping}
                  min={6}
                  max={80}
                  step={2}
                  onValueChange={setV5Damping}
                />
                <div data-testid="v5-spring-curve-host">
                  <SpringCurve
                    mode={v5CurveMode}
                    stiffness={v5Stiffness}
                    damping={v5Damping}
                    duration={v5Duration}
                    bounce={v5Bounce}
                    showGrid
                    showMetrics
                    interactive
                    label="v5 Spring Curve"
                    onChange={(p) => {
                      setV5Stiffness(p.stiffness);
                      setV5Damping(p.damping);
                      setV5Duration(p.duration);
                      setV5Bounce(p.bounce);
                    }}
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    data-testid="v5-curve-mode-time"
                    variant="secondary"
                    size="sm"
                    onClick={() => setV5CurveMode('time')}
                  >
                    Time Mode
                  </Button>
                  <Button
                    data-testid="v5-curve-bounce-high"
                    variant="secondary"
                    size="sm"
                    onClick={() => setV5Bounce(0.65)}
                  >
                    High Bounce
                  </Button>
                  <Button
                    data-testid="v5-curve-duration-long"
                    variant="secondary"
                    size="sm"
                    onClick={() => setV5Duration(1.8)}
                  >
                    Long Duration
                  </Button>
                </div>
              </div>
            </section>

            <AlertDialog open={alertOpen} onOpenChange={setAlertOpen}>
              <AlertDialogContent confirmText="delete-prod">
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete production cluster?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently destroys edge-prod and cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => setAlertOpen(false)}>
                    Delete Cluster
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Dialog Confirmed</DialogTitle>
                  <DialogDescription>Strict CSP Base UI dialog.</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button onClick={() => setDialogOpen(false)}>Done</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
              <DrawerContent>
                <DrawerHeader>
                  <DrawerTitle>Node Inspector</DrawerTitle>
                  <DrawerDescription>Right slide-over sheet.</DrawerDescription>
                </DrawerHeader>
                <DrawerBody>Drawer body content.</DrawerBody>
                <DrawerFooter>
                  <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
                    Close
                  </Button>
                </DrawerFooter>
              </DrawerContent>
            </Drawer>

            <CommandPalette
              open={paletteOpen}
              onOpenChange={setPaletteOpen}
              items={paletteItems}
              providers={providers}
            />

            {confirmDialog}
          </main>
        </Toaster>
      </TooltipProvider>
    </OpenLinkOSCSPProvider>
  );
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <ConsumerApp />
    </StrictMode>,
  );
}
`;

const SUBSET_MAIN_TSX = `import './index.css';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button } from '@/components/ui/button';
import { OpenLinkOSCSPProvider } from '@/components/ui/csp-provider';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

function SubsetApp() {
  const [open, setOpen] = useState(false);
  return (
    <OpenLinkOSCSPProvider>
      <main className="p-6 bg-bg text-fg">
        <Button onClick={() => setOpen(true)}>Open Subset Dialog</Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogTitle>Subset Install OK</DialogTitle>
          </DialogContent>
        </Dialog>
      </main>
    </OpenLinkOSCSPProvider>
  );
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <SubsetApp />
    </StrictMode>,
  );
}
`;

function runPythonAdversarialCheck(baseUrl: string): Promise<Record<string, unknown>> {
  const script = `
import json, sys
from playwright.sync_api import sync_playwright

base_url = sys.argv[1]
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    ctx = browser.new_context(viewport={"width": 1280, "height": 900})
    page = ctx.new_page()
    csp_violations = []
    console_errors = []
    page_errors = []

    page.add_init_script("""
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__cspViolations.push({
          directive: e.violatedDirective,
          effectiveDirective: e.effectiveDirective,
        });
      });
    """)
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))

    page.goto(base_url + "/", wait_until="networkidle")
    page.wait_for_timeout(150)

    # GAP-03a: concurrent confirm() settles first with false, second with true
    page.get_by_role("button", name="Concurrent Confirm").click()
    page.wait_for_timeout(100)
    second_title = page.get_by_role("alertdialog").get_by_role("heading", name="Second").is_visible()
    page.get_by_role("alertdialog").get_by_role("button", name="Confirm").click()
    page.wait_for_timeout(120)
    concurrent_log = page.locator("#concurrent-log").inner_text()

    # GAP-03b: stale in-flight onConfirm does not close/mutate newer dialog
    page.get_by_role("button", name="Stale Async Confirm").click()
    page.wait_for_timeout(80)
    page.get_by_role("alertdialog").get_by_role("button", name="Confirm").click()
    page.wait_for_timeout(30)
    page.evaluate("() => document.querySelector('[data-adv-override]')?.click()")
    page.wait_for_timeout(300)
    stale_override_visible = page.get_by_role("alertdialog").get_by_role("heading", name="Newer Override").is_visible()
    page.get_by_role("alertdialog").get_by_role("button", name="Cancel").click()
    page.wait_for_timeout(100)

    # GAP-03c: unmount while confirm() open settles promise with false and closes dialog
    page.get_by_role("button", name="Mount Child Confirm").click()
    page.wait_for_timeout(80)
    page.get_by_role("button", name="Open Child Confirm").click()
    page.wait_for_timeout(100)
    child_open = page.get_by_role("alertdialog").is_visible()
    page.evaluate("() => document.querySelector('[data-adv-unmount]')?.click()")
    page.wait_for_timeout(120)
    child_after_unmount_dialogs = page.get_by_role("alertdialog").count()
    unmount_log = page.locator("#unmount-log").inner_text()

    # GAP-04a: execCommand fallback when navigator.clipboard unavailable
    page.evaluate("""() => {
      try {
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
      } catch {}
      document.execCommand = (cmd) => cmd === 'copy';
    }""")
    page.get_by_role("button", name="Copy Text").click()
    page.wait_for_timeout(120)
    copy_fallback_result = page.locator("#copy-result").inner_text()
    copy_fallback_toasts = page.locator("[role='status']").all_inner_texts()
    # Close toast
    page.locator("[role='status'] button").all()
    for b in page.locator("[role='status'] button").all():
        b.click()
    page.wait_for_timeout(80)

    # GAP-04b: writeText rejects & execCommand returns false -> fail toast only, never Copied
    page.evaluate("""() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error('denied')) },
      });
      document.execCommand = () => false;
    }""")
    page.get_by_role("button", name="Copy Text").click()
    page.wait_for_timeout(120)
    copy_fail_result = page.locator("#copy-result").inner_text()
    copy_fail_toasts = page.locator("[role='status']").all_inner_texts()

    # GAP-06: ChartBridge 8-series legend dot parity + negative/single/NaN canvas
    chart_audit = page.evaluate("""() => {
      const cs = getComputedStyle(document.documentElement);
      const colorCanvas = document.createElement('canvas');
      colorCanvas.width = 1;
      colorCanvas.height = 1;
      const colorCtx = colorCanvas.getContext('2d');
      const normalizeColor = (raw) => {
        colorCtx.clearRect(0, 0, 1, 1);
        colorCtx.fillStyle = raw;
        colorCtx.fillRect(0, 0, 1, 1);
        const [r, g, b] = colorCtx.getImageData(0, 0, 1, 1).data;
        return 'rgb(' + r + ', ' + g + ', ' + b + ')';
      };
      const expectedColors = Array.from({ length: 8 }, (_, i) =>
        normalizeColor(cs.getPropertyValue('--ol-color-series-' + (i + 1)).trim()),
      );
      const dots = [...document.querySelectorAll('#chart-8 [aria-hidden="true"]')];
      const dotColors = dots.map((d) => normalizeColor(getComputedStyle(d).backgroundColor));

      const inspectCanvas = (sel) => {
        const c = document.querySelector(sel + ' canvas');
        if (!c) return { ok: false, total: 0, aboveTop: 0, inPlot: 0 };
        const ctx = c.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const data = ctx.getImageData(0, 0, c.width, c.height).data;
        let aboveTop = 0;
        let inPlot = 0;
        const topPx = Math.floor(14 * dpr);
        const botPx = Math.floor((c.height / dpr - 26) * dpr);
        for (let y = 0; y < c.height; y++) {
          for (let x = Math.floor(42 * dpr); x < c.width; x++) {
            const idx = (y * c.width + x) * 4;
            const r = data[idx], g = data[idx + 1], b = data[idx + 2], a = data[idx + 3];
            // ignore neutral border gridlines (where r==g==b roughly) vs colored curves
            if (a > 20 && (Math.abs(r - g) > 15 || Math.abs(g - b) > 15 || Math.abs(r - b) > 15)) {
              if (y < topPx) aboveTop++;
              else if (y <= botPx) inPlot++;
            }
          }
        }
        return { ok: inPlot > 0, aboveTop, inPlot };
      };

      return {
        expectedColors,
        dotColors,
        neg: inspectCanvas('#chart-neg'),
        single: inspectCanvas('#chart-single'),
        nan: inspectCanvas('#chart-nan'),
        ticksProbe: JSON.parse(document.querySelector('#chart-ticks-probe')?.textContent || '{}'),
      };
    }""")

    # GAP-07: DataTable NaN sort order + keyboard Enter on clickable tr
    page.get_by_role("button", name="Score").click()
    page.wait_for_timeout(60)
    nan_asc = page.locator("#nan-table tbody tr td:first-child").all_inner_texts()
    page.get_by_role("button", name="Score").click()
    page.wait_for_timeout(60)
    nan_desc = page.locator("#nan-table tbody tr td:first-child").all_inner_texts()

    first_row = page.locator("#click-table tbody tr").first
    row_tab_index = first_row.get_attribute("tabindex")
    first_row.focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(60)
    row_click_log = page.locator("#row-click-log").inner_text()

    # GAP-12: DataTable interactive ARIA child guard (Switch + [role="button"])
    int_switch = page.locator("#interactive-click-table [role='switch']").first
    int_switch.click()
    page.wait_for_timeout(60)
    sw_after_click = int_switch.get_attribute("aria-checked")
    int_row_after_sw_click = page.locator("#int-row-click-log").inner_text()

    int_switch.focus()
    page.keyboard.press("Space")
    page.wait_for_timeout(60)
    sw_after_space = int_switch.get_attribute("aria-checked")
    int_row_after_sw_space = page.locator("#int-row-click-log").inner_text()

    int_rolebtn = page.locator("#interactive-click-table [role='button']").first
    int_rolebtn.click()
    page.wait_for_timeout(60)
    rolebtn_after_click = page.locator("#int-rolebtn-count").inner_text()
    int_row_after_rb_click = page.locator("#int-row-click-log").inner_text()

    int_rolebtn.focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(60)
    rolebtn_after_enter = page.locator("#int-rolebtn-count").inner_text()
    int_row_after_rb_enter = page.locator("#int-row-click-log").inner_text()

    page.locator("#interactive-click-table tbody tr td:first-child").first.click()
    page.wait_for_timeout(60)
    int_row_after_plain_cell = page.locator("#int-row-click-log").inner_text()

    # GAP-15: DataTable ignores Portal events (Select, Menu, Popover, Dialog) and expanded interactive selectors
    page.locator("#portal-click-table").get_by_role("combobox", name="Row Select").click()
    page.wait_for_timeout(100)
    page.get_by_role("option", name="Option Beta").click()
    page.wait_for_timeout(100)
    portal_select_val = page.locator("#portal-select-val").inner_text()
    portal_log_after_select = page.locator("#portal-row-click-log").inner_text()

    page.locator("#portal-click-table").get_by_role("button", name="Row Menu").click()
    page.wait_for_timeout(100)
    page.get_by_role("menuitemcheckbox", name="Row Menu Check").click()
    page.wait_for_timeout(100)
    page.keyboard.press("Escape")
    page.wait_for_timeout(80)
    portal_menu_checked = page.locator("#portal-menu-checked").inner_text()
    portal_log_after_menu = page.locator("#portal-row-click-log").inner_text()

    page.locator("#portal-click-table").get_by_role("button", name="Row Popover").click()
    page.wait_for_timeout(100)
    page.get_by_text("Row Popover Body").click()
    page.wait_for_timeout(80)
    page.keyboard.press("Escape")
    page.wait_for_timeout(80)
    portal_log_after_popover = page.locator("#portal-row-click-log").inner_text()

    page.locator("#portal-click-table").get_by_role("button", name="Row Dialog").click()
    page.wait_for_timeout(120)
    page.get_by_text("Row Dialog Body").click()
    page.wait_for_timeout(60)
    dlg_input = page.get_by_role("textbox", name="Row Dialog Input")
    dlg_input.focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(80)
    page.keyboard.press("Escape")
    page.wait_for_timeout(120)
    portal_log_after_dialog = page.locator("#portal-row-click-log").inner_text()

    page.locator("#portal-click-table summary").click()
    page.wait_for_timeout(60)
    portal_log_after_summary = page.locator("#portal-row-click-log").inner_text()

    page.locator("#portal-click-table [role='tab']").click()
    page.wait_for_timeout(60)
    portal_tab_count = page.locator("#portal-tab-count").inner_text()
    portal_log_after_tab = page.locator("#portal-row-click-log").inner_text()

    plain_edit = page.locator("#portal-click-table [contenteditable='plaintext-only']")
    plain_edit.click()
    page.wait_for_timeout(60)
    page.keyboard.press("Enter")
    page.wait_for_timeout(60)
    portal_log_after_plain_edit = page.locator("#portal-row-click-log").inner_text()

    page.locator("#portal-click-table tbody tr td:first-child").first.click()
    page.wait_for_timeout(60)
    portal_log_after_plain_cell = page.locator("#portal-row-click-log").inner_text()

    second_portal_row = page.locator("#portal-click-table tbody tr").nth(1)
    second_portal_row.focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(60)
    portal_log_after_row_enter = page.locator("#portal-row-click-log").inner_text()

    # GAP-16: Tree ignores Portal events from TreeNode.action (Menu, Popover)
    page.locator("#portal-tree").get_by_role("button", name="Folder Menu").click()
    page.wait_for_timeout(100)
    page.get_by_role("menuitem", name="Rename Folder").click()
    page.wait_for_timeout(100)
    tree_menu_clicks = page.locator("#tree-menu-clicks").inner_text()
    tree_log_after_menu = page.locator("#tree-select-log").inner_text()
    tree_expanded_after_menu = page.locator("#portal-tree [role='treeitem']").first.get_attribute("aria-expanded")

    page.locator("#portal-tree").get_by_role("button", name="Folder Popover").click()
    page.wait_for_timeout(100)
    folder_input = page.get_by_role("textbox", name="Folder Note Input")
    folder_input.click()
    page.wait_for_timeout(60)
    tree_log_after_pop_click = page.locator("#tree-select-log").inner_text()
    page.keyboard.press("Enter")
    page.wait_for_timeout(60)
    tree_log_after_pop_enter = page.locator("#tree-select-log").inner_text()
    page.keyboard.press("ArrowDown")
    page.wait_for_timeout(60)
    tree_active_after_pop_arrow = page.evaluate("() => document.activeElement?.getAttribute('aria-label') || ''")
    tree_log_after_pop_arrow = page.locator("#tree-select-log").inner_text()
    tree_expanded_after_pop = page.locator("#portal-tree [role='treeitem']").first.get_attribute("aria-expanded")
    page.keyboard.press("Escape")
    page.wait_for_timeout(80)

    # GAP-16 positive controls: clicking node label selects & expands; ArrowDown moves focus to child
    page.locator("#portal-tree").get_by_text("Folder One").click()
    page.wait_for_timeout(80)
    tree_log_after_label_click = page.locator("#tree-select-log").inner_text()
    tree_expanded_after_label_click = page.locator("#portal-tree [role='treeitem']").first.get_attribute("aria-expanded")
    page.locator("#portal-tree [role='treeitem']").first.focus()
    page.keyboard.press("ArrowDown")
    page.wait_for_timeout(60)
    tree_active_after_tree_arrow = page.evaluate("() => document.activeElement?.textContent || ''")

    # GAP-09: CommandPalette IME composition Enter does not select
    page.get_by_role("button", name="Open Adv Palette").click()
    page.wait_for_timeout(100)
    combo = page.get_by_role("combobox", name="Command Palette")
    combo.focus()
    page.evaluate("""() => {
      const el = document.querySelector('[role="combobox"]');
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true }));
    }""")
    page.wait_for_timeout(80)
    ime_count = page.locator("#ime-count").inner_text()
    palette_still_open = page.get_by_role("dialog").is_visible()
    page.keyboard.press("Escape")
    page.wait_for_timeout(80)

    # GAP-10: Sparkline single-point & NaN valid SVG geometry
    spark_audit = page.evaluate("""() => {
      const s1 = document.querySelector('#spark-single svg');
      const s2 = document.querySelector('#spark-nan svg');
      return {
        s1HasCircle: Boolean(s1 && s1.querySelector('circle')),
        s1Html: s1 ? s1.outerHTML : '',
        s2HasCircle: Boolean(s2 && s2.querySelector('circle')),
        s2Html: s2 ? s2.outerHTML : '',
      };
    }""")

    # T5-01: .ol-concentric-child / .ol-concentric-child-control override Card rounded-container
    t5_01 = page.evaluate("""() => {
      const p1 = document.querySelector('[data-testid="t5-01-parent"]');
      const c1 = document.querySelector('[data-testid="t5-01-card"]');
      const p2 = document.querySelector('[data-testid="t5-01-control-parent"]');
      const c2 = document.querySelector('[data-testid="t5-01-control-card"]');
      return {
        parentRadius: p1 ? getComputedStyle(p1).borderTopLeftRadius : '',
        parentPad: p1 ? getComputedStyle(p1).paddingTop : '',
        cardRadius: c1 ? getComputedStyle(c1).borderTopLeftRadius : '',
        controlParentRadius: p2 ? getComputedStyle(p2).borderTopLeftRadius : '',
        controlParentPad: p2 ? getComputedStyle(p2).paddingTop : '',
        controlCardRadius: c2 ? getComputedStyle(c2).borderTopLeftRadius : '',
      };
    }""")

    # T5-03: DataTable + CardContent mobile 375x812 overflow with long unbroken hostname/URL
    page.set_viewport_size({"width": 375, "height": 812})
    page.wait_for_timeout(80)
    t5_03 = page.evaluate("""() => {
      const card = document.querySelector('[data-testid="t5-03-card"]');
      return {
        docScrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
        cardScrollW: card ? card.scrollWidth : 0,
        cardClientW: card ? card.clientWidth : 0,
      };
    }""")
    page.set_viewport_size({"width": 1280, "height": 900})
    page.wait_for_timeout(60)

    # T5-04: Standalone reduced-motion collapses DataTable loading skeleton animation
    page.emulate_media(reduced_motion="reduce")
    page.wait_for_timeout(60)
    t5_04 = page.evaluate("""() => {
      const row = document.querySelector('#t5-04-loading-table tbody tr');
      if (!row) return null;
      const cs = getComputedStyle(row);
      return {
        animationDuration: cs.animationDuration,
        animationName: cs.animationName,
        animationIterationCount: cs.animationIterationCount,
      };
    }""")
    page.emulate_media(reduced_motion="no-preference")
    page.wait_for_timeout(60)

    # T5-05: prefers-contrast: more promotes --ol-color-border inside nested dark subtree
    cdp = ctx.new_cdp_session(page)
    cdp.send("Emulation.setEmulatedMedia", {
      "features": [{"name": "prefers-contrast", "value": "more"}]
    })
    page.wait_for_timeout(100)
    t5_05 = page.evaluate("""() => {
      const darkBox = document.querySelector('[data-testid="t5-05-nested-dark"]');
      const darkCard = document.querySelector('[data-testid="t5-05-nested-card"]');
      if (!darkBox || !darkCard) return null;
      const dcs = getComputedStyle(darkBox);
      const ccs = getComputedStyle(darkCard);
      return {
        border: dcs.getPropertyValue('--ol-color-border').trim(),
        borderInput: dcs.getPropertyValue('--ol-color-border-input').trim(),
        borderStrong: dcs.getPropertyValue('--ol-color-border-strong').trim(),
        borderInputHover: dcs.getPropertyValue('--ol-color-border-input-hover').trim(),
        borderWidth: dcs.getPropertyValue('--ol-border-width').trim(),
        cardBorderTopWidth: ccs.borderTopWidth,
      };
    }""")
    cdp.send("Emulation.setEmulatedMedia", {"features": []})
    page.wait_for_timeout(60)

    # T5-06: ChartBridge reads scoped [data-theme]/[data-accent] subtree and reacts to ancestor changes
    def probe_scoped_chart():
        return page.evaluate("""() => {
          const box = document.querySelector('#t5-06-scoped-chart');
          const canvas = box ? box.querySelector('canvas') : null;
          const dot = box ? box.querySelector('[aria-hidden="true"]') : null;
          if (!box || !canvas || !dot) return null;
          const bcs = getComputedStyle(box);
          const expectedSeries1 = bcs.getPropertyValue('--ol-color-series-1').trim();
          const dotBg = getComputedStyle(dot).backgroundColor;
          const normCanvas = document.createElement('canvas');
          normCanvas.width = 1;
          normCanvas.height = 1;
          const nctx = normCanvas.getContext('2d');
          const norm = (raw) => {
            nctx.clearRect(0, 0, 1, 1);
            nctx.fillStyle = raw;
            nctx.fillRect(0, 0, 1, 1);
            const [r, g, b] = nctx.getImageData(0, 0, 1, 1).data;
            return [r, g, b];
          };
          const expRgb = norm(expectedSeries1);
          const dotRgb = norm(dotBg);
          const ctx2d = canvas.getContext('2d');
          const data = ctx2d.getImageData(0, 0, canvas.width, canvas.height).data;
          let matchedExpPixels = 0;
          let cobaltPixels = 0;
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
            if (a < 200) continue;
            if (Math.abs(r - expRgb[0]) <= 8 && Math.abs(g - expRgb[1]) <= 8 && Math.abs(b - expRgb[2]) <= 8) {
              matchedExpPixels += 1;
            }
            if (r < 25 && g >= 85 && g <= 125 && b > 200) {
              cobaltPixels += 1;
            }
          }
          return {
            expectedSeries1,
            expRgb,
            dotRgb,
            matchedExpPixels,
            cobaltPixels,
            dataUrl: canvas.toDataURL(),
          };
        }""")

    t5_06_initial = probe_scoped_chart()
    page.get_by_role("button", name="Switch Scoped Accent").click()
    page.wait_for_timeout(160)
    t5_06_updated = probe_scoped_chart()

    # T5-02: forced-colors: active focus & active/highlighted states
    page.emulate_media(forced_colors="active")
    page.wait_for_timeout(80)

    # Focus input
    t5_input = page.locator("#t5-02-input")
    t5_input.focus()
    page.wait_for_timeout(50)
    t5_02_input = page.evaluate("""() => {
      const el = document.querySelector('#t5-02-input');
      if (!el) return null;
      const cs = getComputedStyle(el);
      return {
        focusVisible: el.matches(':focus-visible'),
        outlineStyle: cs.outlineStyle,
        outlineWidth: cs.outlineWidth,
      };
    }""")

    # Tabs & Tree in forced-colors: active
    t5_02_tabs = page.evaluate("""() => {
      const act = document.querySelector('#t5-02-tabs [role="tab"][data-active]');
      const inact = document.querySelector('#t5-02-tabs [role="tab"]:not([data-active])');
      if (!act || !inact) return null;
      const acs = getComputedStyle(act);
      const ics = getComputedStyle(inact);
      return {
        actBg: acs.backgroundColor,
        inactBg: ics.backgroundColor,
        actOutlineStyle: acs.outlineStyle,
        actColor: acs.color,
      };
    }""")

    t5_02_tree = page.evaluate("""() => {
      const sel = document.querySelector('#portal-tree [role="treeitem"][aria-selected="true"]');
      const unsel = document.querySelector('#portal-tree [role="treeitem"][aria-selected="false"]');
      if (!sel || !unsel) return null;
      const scs = getComputedStyle(sel);
      const ucs = getComputedStyle(unsel);
      return {
        selBg: scs.backgroundColor,
        unselBg: ucs.backgroundColor,
        selOutlineStyle: scs.outlineStyle,
        selColor: scs.color,
      };
    }""")

    # Menu highlighted in forced-colors: active
    page.locator("#t5-02-menu").get_by_role("button", name="T5 Menu").click()
    page.wait_for_timeout(100)
    page.keyboard.press("ArrowDown")
    page.wait_for_timeout(80)
    t5_02_menu = page.evaluate("""() => {
      const hl = document.querySelector('[role="menuitem"][data-highlighted]');
      const norm = document.querySelector('[role="menuitem"]:not([data-highlighted])');
      if (!hl || !norm) return null;
      const hcs = getComputedStyle(hl);
      const ncs = getComputedStyle(norm);
      return {
        hlBg: hcs.backgroundColor,
        normBg: ncs.backgroundColor,
        hlOutlineStyle: hcs.outlineStyle,
      };
    }""")
    page.keyboard.press("Escape")
    page.wait_for_timeout(80)

    # Select highlighted in forced-colors: active
    page.locator("#t5-02-select").get_by_role("combobox", name="T5 Select").click()
    page.wait_for_timeout(100)
    page.keyboard.press("ArrowDown")
    page.wait_for_timeout(80)
    t5_02_select = page.evaluate("""() => {
      const hl = document.querySelector('[role="option"][data-highlighted]');
      const norm = document.querySelector('[role="option"]:not([data-highlighted])');
      if (!hl || !norm) return null;
      const hcs = getComputedStyle(hl);
      const ncs = getComputedStyle(norm);
      return {
        hlBg: hcs.backgroundColor,
        normBg: ncs.backgroundColor,
        hlOutlineStyle: hcs.outlineStyle,
      };
    }""")
    page.keyboard.press("Escape")
    page.wait_for_timeout(80)

    # CommandPalette active option in forced-colors: active
    page.get_by_role("button", name="Open Adv Palette").click()
    page.wait_for_timeout(100)
    t5_02_palette = page.evaluate("""() => {
      const act = document.querySelector('[role="dialog"] [role="option"][aria-selected="true"]');
      const inact = document.querySelector('[role="dialog"] [role="option"][aria-selected="false"]');
      if (!act || !inact) return null;
      const acs = getComputedStyle(act);
      const ics = getComputedStyle(inact);
      return {
        actBg: acs.backgroundColor,
        inactBg: ics.backgroundColor,
        actOutlineStyle: acs.outlineStyle,
        actColor: acs.color,
      };
    }""")
    page.keyboard.press("Escape")
    page.wait_for_timeout(80)

    # T5-08: Switch under forced-colors: active
    t5_08 = page.evaluate("""() => {
      const readSwitch = (tid) => {
        const root = document.querySelector('[data-testid="' + tid + '"]');
        const thumb = root ? root.querySelector('span') : null;
        if (!root || !thumb) return null;
        const rcs = getComputedStyle(root);
        const tcs = getComputedStyle(thumb);
        return {
          trackBg: rcs.backgroundColor,
          trackBorderColor: rcs.borderTopColor,
          thumbBg: tcs.backgroundColor,
          thumbBorderWidth: tcs.borderTopWidth,
          thumbBorderColor: tcs.borderTopColor,
        };
      };
      return {
        checked: readSwitch('t5-08-checked'),
        unchecked: readSwitch('t5-08-unchecked'),
        disabled: readSwitch('t5-08-disabled'),
      };
    }""")

    # T5-09: [aria-pressed="true"] and [aria-current="true"] under forced-colors: active
    t5_09 = page.evaluate("""() => {
      const readBtn = (tid) => {
        const el = document.querySelector('[data-testid="' + tid + '"]');
        if (!el) return null;
        const cs = getComputedStyle(el);
        return {
          bg: cs.backgroundColor,
          color: cs.color,
          outlineStyle: cs.outlineStyle,
          outlineWidth: cs.outlineWidth,
        };
      };
      return {
        pressed: readBtn('t5-09-pressed'),
        unpressed: readBtn('t5-09-unpressed'),
        current: readBtn('t5-09-current'),
        idle: readBtn('t5-09-idle'),
      };
    }""")

    # T5-12: Active/selected/pressed controls preserve outward :focus-visible ring under forced-colors: active
    def read_focused_outline(sel):
        return page.evaluate("""(selector) => {
          const el = document.querySelector(selector);
          if (!el) return null;
          const cs = getComputedStyle(el);
          return {
            isActive: document.activeElement === el,
            focusVisible: el.matches(':focus-visible'),
            outlineStyle: cs.outlineStyle,
            outlineWidth: cs.outlineWidth,
            outlineOffset: cs.outlineOffset,
            bg: cs.backgroundColor,
          };
        }""", sel)

    page.locator('[data-testid="t5-09-unpressed"]').focus()
    page.keyboard.press("Shift+Tab")
    page.wait_for_timeout(220)
    t5_12_pressed = read_focused_outline('[data-testid="t5-09-pressed"]')

    page.locator('[data-testid="t5-09-unpressed"]').focus()
    page.keyboard.press("Tab")
    page.wait_for_timeout(220)
    t5_12_current = read_focused_outline('[data-testid="t5-09-current"]')

    page.locator('#t5-02-select [role="combobox"]').focus()
    page.keyboard.press("Tab")
    page.wait_for_timeout(220)
    t5_12_tab = read_focused_outline('#t5-02-tabs [role="tab"][data-active]')

    page.locator('#portal-tree [role="treeitem"]').nth(1).focus()
    page.keyboard.press("ArrowUp")
    page.wait_for_timeout(220)
    t5_12_tree = read_focused_outline('#portal-tree [role="treeitem"][aria-selected="true"]')

    page.locator('#t5-02-menu button').focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(120)
    page.keyboard.press("ArrowDown")
    page.wait_for_timeout(220)
    t5_12_menu = read_focused_outline('[data-open] [role="menuitem"][data-highlighted]')
    page.keyboard.press("Escape")
    page.wait_for_timeout(100)

    page.locator('#t5-02-select [role="combobox"]').focus()
    page.keyboard.press("Enter")
    page.wait_for_timeout(220)
    t5_12_select = read_focused_outline('[data-open] [role="option"][aria-selected="true"]')
    page.keyboard.press("Escape")
    page.wait_for_timeout(100)

    page.emulate_media(forced_colors="none")
    page.wait_for_timeout(60)

    # T5-10: Desktop tr:focus-visible outline-offset === '-2px' + Mobile 375x812 sort & select-all
    page.locator("#t5-10-table thead button").last.focus()
    page.keyboard.press("Tab")
    page.wait_for_timeout(60)
    t5_10_tr_focus = page.evaluate("""() => {
      const tr = document.querySelector('#t5-10-table tbody tr');
      if (!tr) return null;
      const cs = getComputedStyle(tr);
      return {
        isActive: document.activeElement === tr,
        focusVisible: tr.matches(':focus-visible'),
        outlineStyle: cs.outlineStyle,
        outlineOffset: cs.outlineOffset,
      };
    }""")

    page.set_viewport_size({"width": 375, "height": 812})
    page.wait_for_timeout(80)
    t5_10_before = page.locator("#t5-10-table tbody tr [data-primary] > span:last-child").all_inner_texts()
    page.locator("#t5-10-table select[aria-label='Sort by']").select_option("points")
    page.wait_for_timeout(60)
    t5_10_asc = page.locator("#t5-10-table tbody tr [data-primary] > span:last-child").all_inner_texts()
    page.locator("#t5-10-table button[aria-label^='Toggle sort direction']").click()
    page.wait_for_timeout(60)
    t5_10_desc = page.locator("#t5-10-table tbody tr [data-primary] > span:last-child").all_inner_texts()
    page.locator("#t5-10-table input[type='checkbox'][aria-label='Select all rows on page']").first.click()
    page.wait_for_timeout(60)
    t5_10_selected_visible = page.locator("#t5-10-table").get_by_text("3 selected").is_visible()
    t5_10_scroll_w = page.evaluate("() => document.documentElement.scrollWidth")
    page.set_viewport_size({"width": 1280, "height": 900})
    page.wait_for_timeout(60)

    # T5-14: Toast limit={4} hides data-limited + inert toasts and allows dismissing visible toasts
    for btn in page.locator("[role='status'] button").all():
        if btn.is_visible():
            btn.click()
    page.wait_for_timeout(120)

    page.get_by_role("button", name="Trigger 6 Toasts").click()
    page.wait_for_timeout(250)
    t5_14_before = page.evaluate("""() => {
      const all = [...document.querySelectorAll('[role="status"]')];
      const visible = all.filter((el) => {
        const cs = getComputedStyle(el);
        return cs.display !== 'none' && cs.opacity !== '0';
      });
      return {
        totalCount: all.length,
        visibleCount: visible.length,
        allNonInert: visible.every((el) => !el.hasAttribute('inert')),
        allTopNonNegative: visible.every((el) => el.getBoundingClientRect().top >= 0),
        visibleTitles: visible.map((el) => el.innerText.trim()),
      };
    }""")
    first_visible_close = page.locator("[role='status']:not([data-limited]) button").first
    first_visible_close.click()
    page.wait_for_timeout(250)
    t5_14_after = page.evaluate("""() => {
      const all = [...document.querySelectorAll('[role="status"]')];
      const visible = all.filter((el) => {
        const cs = getComputedStyle(el);
        return cs.display !== 'none' && cs.opacity !== '0';
      });
      return {
        totalCount: all.length,
        visibleCount: visible.length,
        allNonInert: visible.every((el) => !el.hasAttribute('inert')),
        visibleTitles: visible.map((el) => el.innerText.trim()),
      };
    }""")
    for step_idx in range(10):
        close_btns = page.locator("[role='status']:not([data-limited]):not([data-ending-style]) button")
        if close_btns.count() == 0:
            break
        close_btns.first.click()
        page.wait_for_timeout(220)
    page.wait_for_timeout(100)

    # T5-15: Disabled Switch (& TabsTrigger) dim and show not-allowed cursor in normal mode
    t5_15_before = page.evaluate("""() => {
      const sw = document.querySelector('[data-testid="t5-08-disabled"]');
      const labeledSw = document.querySelector('[data-testid="t5-15-labeled-disabled"]');
      const labeledLabel = labeledSw ? labeledSw.parentElement?.querySelector('label') : null;
      const disTab = document.querySelector('[data-testid="t5-15-disabled-tab"]');
      const scs = sw ? getComputedStyle(sw) : null;
      const lscs = labeledSw ? getComputedStyle(labeledSw) : null;
      const llcs = labeledLabel ? getComputedStyle(labeledLabel) : null;
      const dtcs = disTab ? getComputedStyle(disTab) : null;
      return {
        opacity: scs ? Number.parseFloat(scs.opacity) : 1,
        cursor: scs ? scs.cursor : '',
        ariaCheckedBefore: sw ? sw.getAttribute('aria-checked') : '',
        labeledOpacity: lscs ? Number.parseFloat(lscs.opacity) : 1,
        labelOpacity: llcs ? Number.parseFloat(llcs.opacity) : 1,
        labelCursor: llcs ? llcs.cursor : '',
        disTabOpacity: dtcs ? Number.parseFloat(dtcs.opacity) : 1,
      };
    }""")
    page.locator('[data-testid="t5-08-disabled"]').click(force=True)
    page.wait_for_timeout(60)
    t5_15_aria_checked_after = page.locator('[data-testid="t5-08-disabled"]').get_attribute("aria-checked")

    # T5-NEW-03: KineticSlider multi-move onScrub + NaN / 1e-7 / step<=0 / min>max edge cases
    scrub_slider = page.locator("#t5-new-03-scrub")
    scrub_slider.scroll_into_view_if_needed()
    page.wait_for_timeout(40)
    page.evaluate("""() => {
      const el = document.querySelector('#t5-new-03-scrub');
      const r = el.getBoundingClientRect();
      const cy = r.top + r.height / 2;
      window.__t5_03_cy = cy;
      window.__t5_03_x85 = r.left + r.width * 0.85;
      el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerType: 'mouse', pointerId: 1, clientX: r.left + r.width * 0.5, clientY: cy }));
      el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', pointerId: 1, clientX: r.left + r.width * 0.2, clientY: cy }));
      el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', pointerId: 1, clientX: window.__t5_03_x85, clientY: cy }));
    }""")
    page.wait_for_timeout(60)
    page.evaluate("""() => {
      const el = document.querySelector('#t5-new-03-scrub');
      el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerType: 'mouse', pointerId: 1, clientX: window.__t5_03_x85, clientY: window.__t5_03_cy }));
    }""")
    page.wait_for_timeout(60)
    t5_new_03_scrub_log = page.locator("#t5-new-03-scrub-log").inner_text()

    tiny_slider = page.locator("#t5-new-03-tiny")
    tiny_slider.focus()
    page.keyboard.press("ArrowRight")
    page.wait_for_timeout(40)
    zero_step_slider = page.locator("#t5-new-03-zero-step")
    zero_step_slider.focus()
    page.keyboard.press("ArrowRight")
    page.wait_for_timeout(40)

    t5_new_03_edges = page.evaluate("""() => {
      const read = (id) => {
        const el = document.querySelector('#' + id);
        const ro = el?.parentElement?.querySelector('.ol-kinetic-readout');
        return {
          min: el?.getAttribute('aria-valuemin'),
          max: el?.getAttribute('aria-valuemax'),
          now: el?.getAttribute('aria-valuenow'),
          text: el?.getAttribute('aria-valuetext'),
          readout: ro ? ro.textContent.trim() : '',
        };
      };
      return {
        nan: read('t5-new-03-nan'),
        tiny: read('t5-new-03-tiny'),
        zeroStep: read('t5-new-03-zero-step'),
        inverted: read('t5-new-03-inverted'),
      };
    }""")

    csp_state = page.evaluate("""() => ({
      violations: window.__cspViolations || [],
      styleTags: document.querySelectorAll('style').length,
      bodyStyleAttrs: [...document.querySelectorAll('[style]')].map((el) => el.tagName),
    })""")

    # T5-R2-02: Synthetic PointerEvent (pointerId=999) on LiquidGlassLens & OpticalTelemetryCard
    r2_lens = page.locator("#t5-r2-02-lens-stage button.ol-liquid-lens")
    r2_lens.scroll_into_view_if_needed()
    page.wait_for_timeout(40)
    r2_lens_errors_before = len(page_errors)
    r2_lens_down_state = page.evaluate("""() => {
      const lens = document.querySelector('#t5-r2-02-lens-stage button.ol-liquid-lens');
      if (!lens) return null;
      const r = lens.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      window.__t5_r2_lens_cx = cx;
      window.__t5_r2_lens_cy = cy;
      lens.dispatchEvent(new PointerEvent('pointerdown', {
        pointerId: 999,
        button: 0,
        pointerType: 'mouse',
        bubbles: true,
        cancelable: true,
        clientX: cx,
        clientY: cy,
      }));
      lens.dispatchEvent(new PointerEvent('pointermove', {
        pointerId: 999,
        pointerType: 'mouse',
        bubbles: true,
        cancelable: true,
        clientX: cx + 28,
        clientY: cy + 8,
      }));
      return {
        transformDuring: lens.style.transform || '',
      };
    }""")
    page.wait_for_timeout(40)
    r2_lens_dragging_during = r2_lens.get_attribute("data-dragging")
    r2_lens_up_state = page.evaluate("""() => {
      const lens = document.querySelector('#t5-r2-02-lens-stage button.ol-liquid-lens');
      if (!lens) return null;
      lens.dispatchEvent(new PointerEvent('pointerup', {
        pointerId: 999,
        button: 0,
        pointerType: 'mouse',
        bubbles: true,
        cancelable: true,
        clientX: (window.__t5_r2_lens_cx || 0) + 28,
        clientY: (window.__t5_r2_lens_cy || 0) + 8,
      }));
      return true;
    }""")
    page.wait_for_timeout(60)
    r2_lens_dragging_after = r2_lens.get_attribute("data-dragging")
    r2_lens_text_after = r2_lens.inner_text().strip()
    r2_lens_errors_delta = len(page_errors) - r2_lens_errors_before

    r2_telemetry_wrap = page.locator("#t5-r2-02-telemetry-wrap")
    r2_telemetry_wrap.scroll_into_view_if_needed()
    page.wait_for_timeout(40)
    r2_telemetry_errors_before = len(page_errors)
    r2_telemetry_state = page.evaluate("""() => {
      const card = document.querySelector('#t5-r2-02-telemetry-wrap [data-ol-glass]');
      const slider = document.querySelector('#t5-r2-02-telemetry-wrap [role="slider"]');
      if (!card || !slider) return null;
      const beforeNow = slider.getAttribute('aria-valuenow');
      const r = slider.getBoundingClientRect();
      const tx = r.left + r.width * 0.2;
      const ty = r.top + r.height / 2;
      card.dispatchEvent(new PointerEvent('pointerdown', {
        pointerId: 999,
        button: 0,
        pointerType: 'mouse',
        bubbles: true,
        cancelable: true,
        clientX: tx,
        clientY: ty,
      }));
      const downNow = slider.getAttribute('aria-valuenow');
      card.dispatchEvent(new PointerEvent('pointermove', {
        pointerId: 999,
        pointerType: 'mouse',
        bubbles: true,
        cancelable: true,
        clientX: r.left + r.width * 0.4,
        clientY: ty,
      }));
      const moveNow = slider.getAttribute('aria-valuenow');
      card.dispatchEvent(new PointerEvent('pointerup', {
        pointerId: 999,
        button: 0,
        pointerType: 'mouse',
        bubbles: true,
        cancelable: true,
        clientX: r.left + r.width * 0.4,
        clientY: ty,
      }));
      return {
        beforeNow,
        downNow,
        moveNow,
      };
    }""")
    page.wait_for_timeout(60)
    r2_telemetry_errors_delta = len(page_errors) - r2_telemetry_errors_before

    ctx.close()

    # T5-R2-01: OpticalDustCanvas under prefers-reduced-motion: reduce redraws on accent, theme & intensity changes
    rm_ctx = browser.new_context(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
    rm_page = rm_ctx.new_page()
    rm_console_errors = []
    rm_page_errors = []
    rm_page.on("console", lambda m: rm_console_errors.append(m.text) if m.type == "error" else None)
    rm_page.on("pageerror", lambda e: rm_page_errors.append(str(e)))
    rm_page.goto(base_url + "/", wait_until="networkidle")
    rm_page.wait_for_timeout(120)
    rm_page.evaluate("""() => {
      window.__r2DustDraws = 0;
      const origDrawImage = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (...args) {
        const dustCanvas = document.querySelector('#t5-r2-01-dust-wrap canvas');
        if (dustCanvas && this.canvas === dustCanvas) {
          window.__r2DustDraws += 1;
        }
        return origDrawImage.apply(this, args);
      };
    }""")

    def sample_r2_dust(reset_draws=True):
        return rm_page.evaluate("""(reset) => {
          const c = document.querySelector('#t5-r2-01-dust-wrap canvas');
          const ctx2 = c ? c.getContext('2d') : null;
          let blueDom = 0;
          let redDom = 0;
          let nonZero = 0;
          if (c && ctx2 && c.width > 0 && c.height > 0) {
            const d = ctx2.getImageData(0, 0, c.width, c.height).data;
            for (let i = 0; i < d.length; i += 4) {
              const r = d[i], b = d[i + 2], a = d[i + 3];
              if (a > 8) {
                nonZero += 1;
                if (b > r + 20) blueDom += 1;
                if (r > b + 20) redDom += 1;
              }
            }
          }
          const draws = window.__r2DustDraws || 0;
          if (reset) window.__r2DustDraws = 0;
          return {
            draws,
            nonZero,
            blueDom,
            redDom,
            dataUrl: c ? c.toDataURL() : '',
          };
        }""", reset_draws)

    r2_dust_init = sample_r2_dust(True)
    rm_page.locator("#t5-r2-01-accent-btn").click()
    rm_page.wait_for_timeout(80)
    r2_dust_crimson = sample_r2_dust(True)

    rm_page.locator("#t5-r2-01-theme-btn").click()
    rm_page.wait_for_timeout(80)
    r2_dust_light = sample_r2_dust(True)

    rm_page.locator("#t5-r2-01-intensity-btn").click()
    rm_page.wait_for_timeout(80)
    r2_dust_intensity = sample_r2_dust(True)

    rm_ctx.close()
    browser.close()

    print(json.dumps({
      "csp_violations": csp_violations,
      "console_errors": console_errors,
      "page_errors": page_errors,
      "csp_state": csp_state,
      "second_title": second_title,
      "concurrent_log": concurrent_log,
      "stale_override_visible": stale_override_visible,
      "child_open": child_open,
      "child_after_unmount_dialogs": child_after_unmount_dialogs,
      "unmount_log": unmount_log,
      "copy_fallback_result": copy_fallback_result,
      "copy_fallback_toasts": copy_fallback_toasts,
      "copy_fail_result": copy_fail_result,
      "copy_fail_toasts": copy_fail_toasts,
      "chart_audit": chart_audit,
      "nan_asc": nan_asc,
      "nan_desc": nan_desc,
      "row_tab_index": row_tab_index,
      "row_click_log": row_click_log,
      "sw_after_click": sw_after_click,
      "sw_after_space": sw_after_space,
      "rolebtn_after_click": rolebtn_after_click,
      "rolebtn_after_enter": rolebtn_after_enter,
      "int_row_after_sw_click": int_row_after_sw_click,
      "int_row_after_sw_space": int_row_after_sw_space,
      "int_row_after_rb_click": int_row_after_rb_click,
      "int_row_after_rb_enter": int_row_after_rb_enter,
      "int_row_after_plain_cell": int_row_after_plain_cell,
      "portal_select_val": portal_select_val,
      "portal_log_after_select": portal_log_after_select,
      "portal_menu_checked": portal_menu_checked,
      "portal_log_after_menu": portal_log_after_menu,
      "portal_log_after_popover": portal_log_after_popover,
      "portal_log_after_dialog": portal_log_after_dialog,
      "portal_log_after_summary": portal_log_after_summary,
      "portal_tab_count": portal_tab_count,
      "portal_log_after_tab": portal_log_after_tab,
      "portal_log_after_plain_edit": portal_log_after_plain_edit,
      "portal_log_after_plain_cell": portal_log_after_plain_cell,
      "portal_log_after_row_enter": portal_log_after_row_enter,
      "tree_menu_clicks": tree_menu_clicks,
      "tree_log_after_menu": tree_log_after_menu,
      "tree_expanded_after_menu": tree_expanded_after_menu,
      "tree_log_after_pop_click": tree_log_after_pop_click,
      "tree_log_after_pop_enter": tree_log_after_pop_enter,
      "tree_active_after_pop_arrow": tree_active_after_pop_arrow,
      "tree_log_after_pop_arrow": tree_log_after_pop_arrow,
      "tree_expanded_after_pop": tree_expanded_after_pop,
      "tree_log_after_label_click": tree_log_after_label_click,
      "tree_expanded_after_label_click": tree_expanded_after_label_click,
      "tree_active_after_tree_arrow": tree_active_after_tree_arrow,
      "ime_count": ime_count,
      "palette_still_open": palette_still_open,
      "spark_audit": spark_audit,
      "t5_01": t5_01,
      "t5_02": {
        "input": t5_02_input,
        "tabs": t5_02_tabs,
        "tree": t5_02_tree,
        "menu": t5_02_menu,
        "select": t5_02_select,
        "palette": t5_02_palette,
      },
      "t5_03": t5_03,
      "t5_04": t5_04,
      "t5_05": t5_05,
      "t5_06_initial": t5_06_initial,
      "t5_06_updated": t5_06_updated,
      "t5_08": t5_08,
      "t5_09": t5_09,
      "t5_12": {
        "pressed": t5_12_pressed,
        "current": t5_12_current,
        "tab": t5_12_tab,
        "tree": t5_12_tree,
        "menu": t5_12_menu,
        "select": t5_12_select,
      },
      "t5_10": {
        "trFocus": t5_10_tr_focus,
        "before": t5_10_before,
        "asc": t5_10_asc,
        "desc": t5_10_desc,
        "selectedVisible": t5_10_selected_visible,
        "docScrollW": t5_10_scroll_w,
      },
      "t5_14": {
        "before": t5_14_before,
        "after": t5_14_after,
      },
      "t5_15": {
        "before": t5_15_before,
        "ariaCheckedAfter": t5_15_aria_checked_after,
      },
      "t5_new_03": {
        "scrubLog": t5_new_03_scrub_log,
        "edges": t5_new_03_edges,
      },
      "t5_r2_01": {
        "consoleErrors": rm_console_errors,
        "pageErrors": rm_page_errors,
        "init": r2_dust_init,
        "crimson": r2_dust_crimson,
        "light": r2_dust_light,
        "intensity": r2_dust_intensity,
      },
      "t5_r2_02": {
        "lens": {
          "errorsDelta": r2_lens_errors_delta,
          "draggingDuring": r2_lens_dragging_during,
          "transformDuring": r2_lens_down_state["transformDuring"] if r2_lens_down_state else "",
          "upDispatched": bool(r2_lens_up_state),
          "draggingAfter": r2_lens_dragging_after,
          "textAfter": r2_lens_text_after,
        },
        "telemetry": {
          "errorsDelta": r2_telemetry_errors_delta,
          "state": r2_telemetry_state,
        },
      },
    }))
`;

  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawn(PYTHON_BIN, ['-', baseUrl], {
      cwd: repoRoot,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    child.on('error', rejectPromise);
    child.stdin.end(script);
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.on('close', (code) => {
      if (code !== 0) {
        rejectPromise(
          new Error(`Playwright adversarial check failed (exit ${code}): ${stderr}\n${stdout}`),
        );
        return;
      }
      resolvePromise(JSON.parse(stdout) as Record<string, unknown>);
    });
  });
}

const ADVERSARIAL_MAIN_TSX = `import './index.css';
import { StrictMode, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ChartBridge, selectXAxisTicks } from '@/components/ui/chart-bridge';
import { CommandPalette, type PaletteItem } from '@/components/ui/command-palette';
import { OpenLinkOSCSPProvider } from '@/components/ui/csp-provider';
import { type Column, DataTable } from '@/components/ui/data-table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  useConfirm,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/field';
import { KineticSlider } from '@/components/ui/kinetic-slider';
import { LiquidGlassLens } from '@/components/ui/liquid-glass-lens';
import { Menu, MenuCheckboxItem, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu';
import { type OpticalAccentId, OpticalDustCanvas } from '@/components/ui/optical-dust-canvas';
import { OpticalTelemetryCard } from '@/components/ui/optical-telemetry-card';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkline } from '@/components/ui/stat-card';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Toaster, copyText, toast } from '@/components/ui/toast';
import { Tree, type TreeNode } from '@/components/ui/tree';

function ChildConfirm({ onLog }: { onLog: (msg: string) => void }) {
  const { confirm, confirmDialog } = useConfirm();
  return (
    <div>
      <Button
        onClick={() => {
          void confirm({
            title: 'Child Dialog',
            description: 'Mounted child confirm',
            onConfirm: async () => undefined,
          }).then((ok) => onLog('unmount:' + String(ok)));
        }}
      >
        Open Child Confirm
      </Button>
      {confirmDialog}
    </div>
  );
}

interface ScoreRow {
  id: string;
  score: number;
}

const NAN_ROWS: readonly ScoreRow[] = [
  { id: 'r1', score: 10 },
  { id: 'r2', score: Number.NaN },
  { id: 'r3', score: 2 },
  { id: 'r4', score: 30 },
];

const CLICK_ROWS: readonly ScoreRow[] = [
  { id: 'alpha', score: 1 },
  { id: 'beta', score: 2 },
];

const INTERACTIVE_ROWS: readonly ScoreRow[] = [
  { id: 'row-1', score: 1 },
  { id: 'row-2', score: 2 },
];

const PORTAL_ROWS: readonly ScoreRow[] = [
  { id: 'portal-1', score: 1 },
  { id: 'portal-2', score: 2 },
];

interface LongHostRow {
  id: string;
  host: string;
}

const LONG_HOST_ROWS: readonly LongHostRow[] = [
  {
    id: 'long-1',
    host: 'super-long-unbroken-edge-service-hostname-with-many-segments.internal.example.openlinkos.dev/v1/telemetry/ingest',
  },
];

interface T510Row {
  id: string;
  name: string;
  points: number;
}

const T5_10_ROWS: readonly T510Row[] = [
  { id: 'r1', name: 'beta-node', points: 20 },
  { id: 'r2', name: 'alpha-node', points: 10 },
  { id: 'r3', name: 'gamma-node', points: 30 },
];

function AdversarialApp() {
  const { confirm, confirmDialog } = useConfirm();
  const [concurrentLog, setConcurrentLog] = useState<string[]>([]);
  const [showChild, setShowChild] = useState(false);
  const [unmountLog, setUnmountLog] = useState('');
  const [copyResult, setCopyResult] = useState('');
  const [rowClickLog, setRowClickLog] = useState('');
  const [intSwitchMap, setIntSwitchMap] = useState<Record<string, boolean>>({});
  const [intRoleBtnCount, setIntRoleBtnCount] = useState(0);
  const [intRowClickLog, setIntRowClickLog] = useState<string[]>([]);
  const [portalRowSelect, setPortalRowSelect] = useState<string | null>('alpha');
  const [portalMenuChecked, setPortalMenuChecked] = useState(false);
  const [portalDialogOpen, setPortalDialogOpen] = useState(false);
  const [portalTabCount, setPortalTabCount] = useState(0);
  const [portalRowClickLog, setPortalRowClickLog] = useState<string[]>([]);
  const [treeMenuClicks, setTreeMenuClicks] = useState(0);
  const [treeSelectedId, setTreeSelectedId] = useState<string | null>(null);
  const [treeSelectLog, setTreeSelectLog] = useState<string[]>([]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [imeCount, setImeCount] = useState(0);
  const [scopedAccent, setScopedAccent] = useState<'crimson' | 'solar'>('crimson');
  const [t5SelectVal, setT5SelectVal] = useState<string | null>('s1');
  const [scrubLog, setScrubLog] = useState<number[]>([]);
  const [tinyVal, setTinyVal] = useState(0.0000004);
  const [zeroStepVal, setZeroStepVal] = useState(5);
  const [r2DustAccent, setR2DustAccent] = useState<OpticalAccentId>('cobalt');
  const [r2DustTheme, setR2DustTheme] = useState<'dark' | 'light'>('dark');
  const [r2DustIntensity, setR2DustIntensity] = useState(1);
  const r2LensStageRef = useRef<HTMLDivElement | null>(null);

  const scoreCols: readonly Column<ScoreRow>[] = [
    {
      key: 'score',
      header: 'Score',
      sortable: true,
      value: (r) => r.score,
      render: (r) => (Number.isNaN(r.score) ? 'NaN' : String(r.score)),
    },
  ];

  const clickCols: readonly Column<ScoreRow>[] = [
    {
      key: 'id',
      header: 'ID',
      value: (r) => r.id,
      render: (r) => r.id,
    },
  ];

  const interactiveCols: readonly Column<ScoreRow>[] = [
    {
      key: 'id',
      header: 'Row',
      value: (r) => r.id,
      render: (r) => r.id,
    },
    {
      key: 'toggle',
      header: 'Toggle',
      render: (r) => (
        <Switch
          aria-label={'Toggle ' + r.id}
          checked={Boolean(intSwitchMap[r.id])}
          onCheckedChange={(checked) =>
            setIntSwitchMap((prev) => ({ ...prev, [r.id]: checked }))
          }
        />
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (r) => (
        <div
          role="button"
          tabIndex={0}
          onClick={() => setIntRoleBtnCount((c) => c + 1)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIntRoleBtnCount((c) => c + 1);
            }
          }}
        >
          Trigger {r.id}
        </div>
      ),
    },
  ];

  const portalCols: readonly Column<ScoreRow>[] = [
    {
      key: 'id',
      header: 'Row',
      value: (r) => r.id,
      render: (r) => r.id,
    },
    {
      key: 'widgets',
      header: 'Widgets',
      render: (r) =>
        r.id === 'portal-1' ? (
          <div className="flex flex-wrap items-center gap-2">
            <Select value={portalRowSelect} onValueChange={setPortalRowSelect}>
              <SelectTrigger aria-label="Row Select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="alpha">Option Alpha</SelectItem>
                <SelectItem value="beta">Option Beta</SelectItem>
              </SelectContent>
            </Select>

            <Menu>
              <MenuTrigger render={<Button size="xs" variant="secondary" />}>Row Menu</MenuTrigger>
              <MenuContent>
                <MenuCheckboxItem
                  checked={portalMenuChecked}
                  onCheckedChange={setPortalMenuChecked}
                >
                  Row Menu Check
                </MenuCheckboxItem>
              </MenuContent>
            </Menu>

            <Popover>
              <PopoverTrigger render={<Button size="xs" variant="secondary" />}>
                Row Popover
              </PopoverTrigger>
              <PopoverContent>
                <PopoverTitle>Row Popover Title</PopoverTitle>
                <PopoverDescription>Row Popover Body</PopoverDescription>
              </PopoverContent>
            </Popover>

            <Dialog open={portalDialogOpen} onOpenChange={setPortalDialogOpen}>
              <DialogTrigger render={<Button size="xs" variant="secondary" />}>
                Row Dialog
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Row Dialog Title</DialogTitle>
                  <DialogDescription>Row Dialog Body</DialogDescription>
                </DialogHeader>
                <Input aria-label="Row Dialog Input" defaultValue="focusable" />
              </DialogContent>
            </Dialog>

            <details>
              <summary>Row Summary</summary>
              <span>Details body</span>
            </details>

            <div
              role="tab"
              tabIndex={0}
              onClick={() => setPortalTabCount((c) => c + 1)}
            >
              Row Tab
            </div>

            <div contentEditable="plaintext-only" suppressContentEditableWarning>
              Plain Edit
            </div>
          </div>
        ) : (
          <span>Plain {r.id}</span>
        ),
    },
  ];

  const paletteItems: readonly PaletteItem[] = [
    {
      id: 'item-1',
      label: 'First Action',
      shortcut: '⌘1',
      onSelect: () => setImeCount((c) => c + 1),
    },
    {
      id: 'item-2',
      label: 'Second Action',
      shortcut: '⌘2',
      onSelect: () => setImeCount((c) => c + 1),
    },
  ];

  const treeNodes: readonly TreeNode[] = [
    {
      id: 'folder-1',
      label: 'Folder One',
      children: [{ id: 'child-1', label: 'Child One' }],
      action: (
        <div className="flex items-center gap-1">
          <Menu>
            <MenuTrigger render={<Button size="xs" variant="secondary" />}>
              Folder Menu
            </MenuTrigger>
            <MenuContent>
              <MenuItem onClick={() => setTreeMenuClicks((c) => c + 1)}>Rename Folder</MenuItem>
            </MenuContent>
          </Menu>
          <Popover>
            <PopoverTrigger render={<Button size="xs" variant="secondary" />}>
              Folder Popover
            </PopoverTrigger>
            <PopoverContent>
              <PopoverTitle>Folder Popover Title</PopoverTitle>
              <Input aria-label="Folder Note Input" defaultValue="note" />
            </PopoverContent>
          </Popover>
        </div>
      ),
    },
    {
      id: 'folder-2',
      label: 'Folder Two',
    },
  ];

  return (
    <OpenLinkOSCSPProvider>
      <Toaster>
        <main className="flex flex-col gap-4 p-6 bg-bg text-fg">
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                setConcurrentLog([]);
                void confirm({
                  title: 'First',
                  description: 'First dialog',
                  onConfirm: async () => undefined,
                }).then((ok) => setConcurrentLog((prev) => [...prev, 'p1:' + String(ok)]));
                void confirm({
                  title: 'Second',
                  description: 'Second dialog',
                  onConfirm: async () => undefined,
                }).then((ok) => setConcurrentLog((prev) => [...prev, 'p2:' + String(ok)]));
              }}
            >
              Concurrent Confirm
            </Button>

            <Button
              onClick={() => {
                void confirm({
                  title: 'Slow First',
                  description: 'Slow async onConfirm',
                  onConfirm: () => new Promise<void>((r) => setTimeout(r, 200)),
                });
              }}
            >
              Stale Async Confirm
            </Button>

            <Button
              data-adv-override=""
              onClick={() => {
                void confirm({
                  title: 'Newer Override',
                  description: 'Should remain open',
                  onConfirm: async () => undefined,
                });
              }}
            >
              Override Confirm
            </Button>

            <Button
              onClick={() => {
                setShowChild(true);
              }}
            >
              Mount Child Confirm
            </Button>
            {showChild && (
              <Button
                data-adv-unmount=""
                onClick={() => {
                  setShowChild(false);
                }}
              >
                Unmount Child
              </Button>
            )}

            <Button
              onClick={() => {
                void copyText('secret-xyz', 'Copied OK', {
                  secret: true,
                  failMessage: 'Copy failed warning',
                }).then((ok) => setCopyResult(String(ok)));
              }}
            >
              Copy Text
            </Button>

            <Button onClick={() => setPaletteOpen(true)}>Open Adv Palette</Button>
          </div>

          {showChild && <ChildConfirm onLog={setUnmountLog} />}

          <div id="concurrent-log">{concurrentLog.join(',')}</div>
          <div id="unmount-log">{unmountLog}</div>
          <div id="copy-result">{copyResult}</div>
          <div id="row-click-log">{rowClickLog}</div>
          <div id="int-rolebtn-count">{intRoleBtnCount}</div>
          <div id="int-row-click-log">{intRowClickLog.join(',')}</div>
          <div id="portal-select-val">{portalRowSelect ?? ''}</div>
          <div id="portal-menu-checked">{String(portalMenuChecked)}</div>
          <div id="portal-tab-count">{portalTabCount}</div>
          <div id="portal-row-click-log">{portalRowClickLog.join(',')}</div>
          <div id="tree-menu-clicks">{treeMenuClicks}</div>
          <div id="tree-select-log">{treeSelectLog.join(',')}</div>
          <div id="ime-count">{imeCount}</div>

          <div id="chart-8">
            <ChartBridge
              series={Array.from({ length: 8 }, (_, idx) => ({
                id: 's' + (idx + 1),
                label: 'S' + (idx + 1),
                values: [10 + idx, 20 + idx],
              }))}
              labels={['A', 'B']}
            />
          </div>
          <div id="chart-neg">
            <ChartBridge series={[{ id: 'neg', label: 'Neg', values: [-50, -10] }]} />
          </div>
          <div id="chart-single">
            <ChartBridge series={[{ id: 'one', label: 'One', values: [42] }]} />
          </div>
          <div id="chart-nan">
            <ChartBridge series={[{ id: 'nan', label: 'NaN', values: [Number.NaN, 10, 20] }]} />
          </div>
          <div id="chart-ticks-probe" className="break-all text-xs">
            {JSON.stringify({
              mobile: selectXAxisTicks(
                8,
                243,
                44,
                ['13:30', '13:38', '13:46', '13:54', '14:02', '14:10', '14:18', '14:26'],
                () => 33,
              ),
              desktop: selectXAxisTicks(
                8,
                642,
                44,
                ['13:30', '13:38', '13:46', '13:54', '14:02', '14:10', '14:18', '14:26'],
                () => 33,
              ),
              narrow: selectXAxisTicks(
                8,
                70,
                44,
                ['13:30', '13:38', '13:46', '13:54', '14:02', '14:10', '14:18', '14:26'],
                () => 33,
              ),
              edgeZero: selectXAxisTicks(0, 243, 44, [], () => 33),
              edgeOne: selectXAxisTicks(1, 243, 44, ['13:30'], () => 33),
            })}
          </div>

          <div id="nan-table">
            <DataTable rows={NAN_ROWS} columns={scoreCols} rowKey={(r) => r.id} searchable={false} />
          </div>

          <div id="click-table">
            <DataTable
              rows={CLICK_ROWS}
              columns={clickCols}
              rowKey={(r) => r.id}
              searchable={false}
              onRowClick={(r) => setRowClickLog(r.id)}
            />
          </div>

          <div id="interactive-click-table">
            <DataTable
              rows={INTERACTIVE_ROWS}
              columns={interactiveCols}
              rowKey={(r) => r.id}
              searchable={false}
              onRowClick={(r) => setIntRowClickLog((prev) => [...prev, r.id])}
            />
          </div>

          <div id="portal-click-table">
            <DataTable
              rows={PORTAL_ROWS}
              columns={portalCols}
              rowKey={(r) => r.id}
              searchable={false}
              onRowClick={(r) => setPortalRowClickLog((prev) => [...prev, r.id])}
            />
          </div>

          <div id="portal-tree">
            <Tree
              nodes={treeNodes}
              selectedId={treeSelectedId}
              ariaLabel="Portal Tree"
              onSelect={(node) => {
                setTreeSelectedId(node.id);
                setTreeSelectLog((prev) => [...prev, node.id]);
              }}
            />
          </div>

          <div id="spark-single">
            <Sparkline values={[42]} />
          </div>
          <div id="spark-nan">
            <Sparkline values={[Number.NaN, 10]} />
          </div>

          {/* T5-01: Card inside .ol-concentric-parent */}
          <div
            data-testid="t5-01-parent"
            data-ol-radius="2xl"
            data-ol-inset="3"
            className="ol-concentric-parent ol-glass-regular border"
          >
            <Card data-testid="t5-01-card" className="ol-concentric-child">
              <CardContent>Concentric Card</CardContent>
            </Card>
          </div>
          <div
            data-testid="t5-01-control-parent"
            data-ol-radius="2xl"
            data-ol-inset="5"
            className="ol-concentric-parent ol-glass-regular border"
          >
            <Card data-testid="t5-01-control-card" className="ol-concentric-child-control">
              <CardContent>Floored Concentric Card</CardContent>
            </Card>
          </div>

          {/* T5-02: forced-colors: active fixtures */}
          <Input id="t5-02-input" aria-label="T5 Forced Input" defaultValue="hello" />
          <div id="t5-02-menu">
            <Menu>
              <MenuTrigger render={<Button size="xs" variant="secondary" />}>T5 Menu</MenuTrigger>
              <MenuContent>
                <MenuItem>Item Alpha</MenuItem>
                <MenuItem>Item Beta</MenuItem>
              </MenuContent>
            </Menu>
          </div>
          <div id="t5-02-select">
            <Select value={t5SelectVal} onValueChange={setT5SelectVal}>
              <SelectTrigger aria-label="T5 Select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="s1">Sel One</SelectItem>
                <SelectItem value="s2">Sel Two</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div id="t5-02-tabs">
            <Tabs defaultValue="t1">
              <TabsList variant="segmented">
                <TabsTrigger value="t1">Tab One</TabsTrigger>
                <TabsTrigger value="t2">Tab Two</TabsTrigger>
              </TabsList>
              <TabsContent value="t1">T1</TabsContent>
              <TabsContent value="t2">T2</TabsContent>
            </Tabs>
          </div>

          {/* T5-03: Long unbroken hostname/URL inside Card + DataTable */}
          <Card data-testid="t5-03-card">
            <CardContent>
              <DataTable
                rows={LONG_HOST_ROWS}
                columns={[
                  { key: 'host', header: 'Endpoint', primary: true, render: (r) => r.host },
                ]}
                rowKey={(r) => r.id}
                searchable={false}
              />
            </CardContent>
          </Card>

          {/* T5-04: DataTable loading skeleton under prefers-reduced-motion */}
          <div id="t5-04-loading-table">
            <DataTable
              rows={[]}
              columns={clickCols}
              rowKey={(r) => r.id}
              searchable={false}
              loading
            />
          </div>

          {/* T5-05: Nested dark container under prefers-contrast: more */}
          <div
            data-testid="t5-05-nested-dark"
            data-theme="dark"
            className="dark rounded-container bg-bg p-4 text-fg"
          >
            <div data-testid="t5-05-nested-card" className="ol-surface-card rounded-container p-3">
              Nested Dark Contrast Card
            </div>
          </div>

          {/* T5-06: Scoped [data-theme]/[data-accent] subtree for ChartBridge */}
          <div
            id="t5-06-scoped-chart"
            data-theme="dark"
            data-accent={scopedAccent}
            className="dark rounded-container bg-bg p-4 text-fg"
          >
            <Button size="xs" onClick={() => setScopedAccent('solar')}>
              Switch Scoped Accent
            </Button>
            <ChartBridge
              series={[{ id: 'scoped', label: 'Scoped', values: [15, 35, 25] }]}
              labels={['t0', 't1', 't2']}
            />
          </div>

          {/* T5-08: Switch forced-colors states */}
          <div id="t5-08-switches" className="flex items-center gap-4">
            <Switch
              data-testid="t5-08-checked"
              checked={true}
              onCheckedChange={() => undefined}
              aria-label="Checked Switch"
            />
            <Switch
              data-testid="t5-08-unchecked"
              checked={false}
              onCheckedChange={() => undefined}
              aria-label="Unchecked Switch"
            />
            <Switch
              data-testid="t5-08-disabled"
              checked={true}
              disabled={true}
              onCheckedChange={() => undefined}
              aria-label="Disabled Switch"
            />
            <Switch
              data-testid="t5-15-labeled-disabled"
              checked={false}
              disabled={true}
              onCheckedChange={() => undefined}
              label="Disabled Labeled Switch"
            />
          </div>

          {/* T5-14 & T5-15 fixtures */}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={() => {
                for (let i = 1; i <= 6; i += 1) {
                  toast('Burst Toast ' + i, { duration: 10_000 });
                }
              }}
            >
              Trigger 6 Toasts
            </Button>
            <Tabs defaultValue="active-tab">
              <TabsList>
                <TabsTrigger value="active-tab">Active Tab</TabsTrigger>
                <TabsTrigger data-testid="t5-15-disabled-tab" value="disabled-tab" disabled>
                  Disabled Tab
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* T5-09: [aria-pressed="true"] and [aria-current="true"] forced-colors states */}
          <div id="t5-09-states" className="flex items-center gap-2">
            <Button data-testid="t5-09-pressed" aria-pressed="true">
              Pressed
            </Button>
            <Button data-testid="t5-09-unpressed" aria-pressed="false">
              Unpressed
            </Button>
            <Button data-testid="t5-09-current" aria-current="true">
              Current
            </Button>
            <Button data-testid="t5-09-idle">Idle</Button>
          </div>

          {/* T5-10: Mobile 375px DataTable sort/select-all + tr:focus-visible outline-offset */}
          <div id="t5-10-table">
            <DataTable
              rows={T5_10_ROWS}
              columns={[
                {
                  key: 'name',
                  header: 'Name',
                  primary: true,
                  sortable: true,
                  value: (r) => r.name,
                  render: (r) => r.name,
                },
                {
                  key: 'points',
                  header: 'Points',
                  align: 'right',
                  sortable: true,
                  value: (r) => r.points,
                  render: (r) => String(r.points),
                },
              ]}
              rowKey={(r) => r.id}
              searchable={false}
              bulkActions={[{ id: 'ping', label: 'Ping', onAction: () => undefined }]}
              onRowClick={() => undefined}
            />
          </div>

          <div id="t5-new-03-sliders" className="flex flex-col gap-3">
            <KineticSlider
              id="t5-new-03-scrub"
              label="Scrub Sync"
              value={50}
              min={0}
              max={100}
              step={1}
              onScrub={(v) => setScrubLog((prev) => [...prev, v])}
              onChange={() => undefined}
            />
            <div id="t5-new-03-scrub-log">{scrubLog.map((v) => v.toFixed(2)).join(',')}</div>
            <KineticSlider
              id="t5-new-03-nan"
              label="NaN Guard"
              value={Number.NaN}
              min={0}
              max={100}
              step={1}
              onChange={() => undefined}
            />
            <KineticSlider
              id="t5-new-03-tiny"
              label="Tiny Step"
              value={tinyVal}
              min={0}
              max={1}
              step={1e-7}
              formatValue={(v) => v.toFixed(7)}
              onChange={setTinyVal}
            />
            <KineticSlider
              id="t5-new-03-zero-step"
              label="Zero Step"
              value={zeroStepVal}
              min={0}
              max={100}
              step={0}
              onChange={setZeroStepVal}
            />
            <KineticSlider
              id="t5-new-03-inverted"
              label="Inverted Bounds"
              value={50}
              min={100}
              max={10}
              step={1}
              onChange={() => undefined}
            />
          </div>

          <div id="t5-r2-01-box" className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              <Button
                id="t5-r2-01-accent-btn"
                size="xs"
                onClick={() => setR2DustAccent((a) => (a === 'cobalt' ? 'crimson' : 'cobalt'))}
              >
                Switch Dust Accent
              </Button>
              <Button
                id="t5-r2-01-theme-btn"
                size="xs"
                onClick={() => setR2DustTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              >
                Switch Dust Theme
              </Button>
              <Button
                id="t5-r2-01-intensity-btn"
                size="xs"
                onClick={() => setR2DustIntensity((v) => (v === 1 ? 0.35 : 1))}
              >
                Switch Dust Intensity
              </Button>
            </div>
            <div id="t5-r2-01-dust-wrap" className="relative h-28 w-72 overflow-hidden bg-bg">
              <OpticalDustCanvas
                accent={r2DustAccent}
                theme={r2DustTheme}
                intensity={r2DustIntensity}
                className="absolute inset-0"
              />
            </div>
          </div>

          <div id="t5-r2-02-wrap" className="flex flex-col gap-4">
            <div
              ref={r2LensStageRef}
              id="t5-r2-02-lens-stage"
              className="relative h-40 w-full overflow-hidden rounded-container border border-border bg-surface/60"
            >
              <LiquidGlassLens stageRef={r2LensStageRef} locale="en" />
            </div>
            <div id="t5-r2-02-telemetry-wrap">
              <OpticalTelemetryCard title="Synthetic Telemetry" subtitle="PointerCapture Guard" />
            </div>
          </div>

          <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} items={paletteItems} />
          {confirmDialog}
        </main>
      </Toaster>
    </OpenLinkOSCSPProvider>
  );
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <AdversarialApp />
    </StrictMode>,
  );
}
`;

describe('downstream React 19 + Vite 8 + Tailwind v4 consumer integration (Feature #11)', () => {
  const tmpBase = process.env.OPENLINKOS_TEST_TMP || tmpdir();
  let tokensTgz = '';
  let packScratch = '';

  beforeAll(async () => {
    if (!existsSync(join(distR, 'registry.json'))) {
      execFileSync(process.execPath, [join(pkgRoot, 'scripts', 'build.ts')], {
        cwd: pkgRoot,
        stdio: 'pipe',
      });
    }
    packScratch = mkdtempSync(join(tmpBase, 'ol-reg-pack-'));
    tokensTgz = await packTokensTarball(packScratch);
  }, 120_000);

  afterAll(() => {
    if (packScratch) rmSync(packScratch, { recursive: true, force: true });
  });

  it('builds and verifies all 62 registry items in a real Vite + Tailwind v4 app under strict CSP', async () => {
    const scratch = mkdtempSync(join(tmpBase, 'ol-reg-full-'));
    let srv: { url: string; close: () => Promise<void> } | null = null;
    try {
      const allItemNames = (
        JSON.parse(readFileSync(join(distR, 'registry.json'), 'utf8')) as {
          items: Array<{ name: string }>;
        }
      ).items.map((i) => i.name);
      expect(allItemNames).toHaveLength(62);

      const { appDir } = createConsumerProject(scratch, tokensTgz, allItemNames, FULL_MAIN_TSX);

      // Strict TypeScript check (skipLibCheck: false)
      runCmd('pnpm', ['exec', 'tsc', '--noEmit'], appDir);

      // Real Vite 8 + Tailwind v4 production build
      runCmd('pnpm', ['exec', 'vite', 'build'], appDir);

      const distDir = join(appDir, 'dist');
      const assetsDir = join(distDir, 'assets');
      expect(existsSync(join(distDir, 'index.html'))).toBe(true);
      const cssFile = readdirSync(assetsDir).find((f) => f.endsWith('.css'));
      expect(cssFile).toBeDefined();
      const builtCss = readFileSync(join(assetsDir, cssFile!), 'utf8');
      expect(builtCss).not.toContain('light-dark(');
      expect(builtCss).not.toContain('corner-shape: squircle');
      expect(builtCss).not.toContain('squircle');
      expect(builtCss).not.toContain('#047857');
      expect(builtCss).not.toContain('#10b981');
      expect(builtCss).toContain('--ol-color-accent-solid');
      expect(builtCss).toContain('--ol-color-fg');
      expect(builtCss).toContain('--ol-glass-regular-bg');
      expect(builtCss).toContain('--ol-rim-specular');
      expect(builtCss).toContain('--ol-radius-frame');
      expect(builtCss).toContain('prefers-reduced-transparency');
      expect(builtCss).toContain('ol-concentric-child');
      expect(builtCss).toContain('.ol-glass-dock');
      expect(builtCss).toContain('.ol-kinetic-track');
      expect(builtCss).toContain('.ol-sliding-tabs-pill');
      expect(builtCss).toContain('.ol-micro-switch-chip');
      expect(builtCss).toContain('.ol-liquid-lens');
      expect(builtCss).toContain('.ol-jewel-swirl-a');
      expect(builtCss).toContain('.ol-telemetry-dot');
      expect(builtCss).toContain('.ol-dust-canvas');
      expect(builtCss).toContain('.ol-chamber');
      expect(builtCss).toContain('.ol-segmented-thumb');
      expect(builtCss).toContain('.ol-tab-indicator');
      expect(builtCss).toContain('.ol-nav-tabs');
      expect(builtCss).toContain('.ol-thinking-orb');
      expect(builtCss).toContain('.ol-border-beam-layer');
      expect(builtCss).toContain('.ol-border-beam-bloom');
      expect(builtCss).toContain('.ol-popover-arrow');
      expect(builtCss).toContain('.ol-tabs-stable-grid');
      expect(builtCss).toContain('.ol-tabs-stable-panel');
      expect(builtCss).toContain('.ol-liquid-gooey');
      expect(builtCss).toContain('.ol-metal-ring');
      expect(builtCss).toContain('.ol-voice-wave');
      expect(builtCss).toContain('.ol-image-reveal');
      expect(builtCss).toContain('.ol-bezel-card');
      expect(builtCss).toContain('.ol-scrub-slider-bar');
      expect(builtCss).toContain('.ol-spring-curve-path');

      // Serve under strict CSP and drive all interactive components in headless Chromium
      srv = await startStrictCspServer(distDir);
      const pw = await runPythonPlaywrightCheck(srv.url);

      const initialCsp = pw.initial_csp as {
        violations: unknown[];
        styleTags: number;
        patternStyleAttrs: number;
        nonOpticalStyleAttrElements: Array<{
          tag: string;
          type: string | null;
          role: string | null;
          className: string;
        }>;
        opticalStyleAttrElements: Array<{
          tag: string;
          className: string;
          hasTelemetryDotChild: boolean;
        }>;
      };
      const finalCsp = pw.final_csp as {
        violations: unknown[];
        styleTags: number;
        patternStyleAttrs: number;
        patternStyleAttrElements?: unknown[];
        litGlassCount: number;
      };

      expect(initialCsp.violations).toEqual([]);
      expect(initialCsp.styleTags).toBe(0);
      expect(initialCsp.patternStyleAttrs).toBe(0);
      // Any remaining [style] attributes outside [data-ol-optical-primitives] come strictly from
      // Base UI internal CSSOM (hidden native inputs, focus guards, Tabs/Segmented indicators, or Progress.Indicator).
      for (const el of initialCsp.nonOpticalStyleAttrElements) {
        const isBaseUiProgressIndicator =
          el.tag === 'DIV' && el.className.includes('ol-progress-indicator');
        expect(
          ['INPUT', 'SPAN'].includes(el.tag) || isBaseUiProgressIndicator,
          `Unexpected non-optical [style] element: ${JSON.stringify(el)}`,
        ).toBe(true);
      }
      // Inside [data-ol-optical-primitives], only documented CSSOM-driven nodes carry [style] on mount.
      expect(initialCsp.opticalStyleAttrElements.length).toBeGreaterThan(0);
      const allowedOpticalClasses = [
        'ol-kinetic-fill',
        'ol-kinetic-grip',
        'ol-kinetic-spot',
        'ol-sliding-tabs-pill',
        'ol-dock-icon',
        'ol-liquid-lens',
        'ol-telemetry-crosshair',
        'ol-telemetry-halo',
      ];
      for (const el of initialCsp.opticalStyleAttrElements) {
        const isAllowedClass = allowedOpticalClasses.some((cls) => el.className.includes(cls));
        expect(
          isAllowedClass || (el.tag === 'SPAN' && el.hasTelemetryDotChild),
          `Unexpected optical [style] node: ${el.tag} ${el.className}`,
        ).toBe(true);
        if (el.className.includes('ol-kinetic-fill')) expect(el.tag).toBe('DIV');
        else if (el.className.includes('ol-liquid-lens')) expect(el.tag).toBe('BUTTON');
        else expect(el.tag).toBe('SPAN');
      }

      expect(finalCsp.violations).toEqual([]);
      expect(finalCsp.styleTags).toBe(0);
      expect(
        finalCsp.patternStyleAttrs,
        `Unexpected [data-ol-patterns] [style] elements: ${JSON.stringify(finalCsp.patternStyleAttrElements ?? [])}`,
      ).toBe(0);
      expect(finalCsp.litGlassCount).toBe(0);
      expect(pw.console_errors).toEqual([]);
      expect(pw.page_errors).toEqual([]);
      expect(pw.failed_requests).toEqual([]);

      expect(pw.dialog_visible).toBe(true);
      expect(pw.drawer_visible).toBe(true);
      expect(pw.popover_visible).toBe(true);
      expect(pw.menu_visible).toBe(true);
      expect(pw.tab_panel_visible).toBe(true);
      expect(pw.toast_visible).toBe(true);
      expect(pw.async_visible).toBe(true);
      expect(pw.bulk_visible).toBe(true);
      expect(pw.hb_tooltip_visible).toBe(true);
      expect(pw.depth_count).toBeGreaterThan(0);
      expect(pw.canvas_changed).toBe(true);
      expect(pw.dust_theme_changed).toBe(true);

      const expectAchromaticRgb = (rgb: string) => {
        const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(rgb);
        expect(m, `Expected rgb() color, got "${rgb}"`).not.toBeNull();
        expect(m![1]).toBe(m![2]);
        expect(m![2]).toBe(m![3]);
      };
      const lightTokens = pw.light_tokens as Record<string, string>;
      const darkTokens = pw.dark_tokens as Record<string, string>;
      expect(lightTokens.bg).toBe('#f6f6f6');
      expect(lightTokens.surfaceCanvas).toBe('#f6f6f6');
      expect(lightTokens.mark).toBe('#2563eb');
      expect(lightTokens.accent).toBe('#006bfc');
      expect(lightTokens.cardBg).toBe('rgb(255, 255, 255)');
      expect(lightTokens.cardBackdrop).toBe('none');
      expect(lightTokens.bezelBg).toBe('rgb(255, 255, 255)');
      expect(lightTokens.bezelBackdrop).toBe('none');
      expect(lightTokens.bezelBorderTop).toBe('0px');
      expectAchromaticRgb(lightTokens.cardBg);
      expectAchromaticRgb(lightTokens.bezelBg);

      expect(darkTokens.bg).toBe('#121212');
      expect(darkTokens.surfaceCanvas).toBe('#121212');
      expect(darkTokens.mark).toBe('#ff7728');
      expect(darkTokens.accent).toBe('#c31851');
      expect(darkTokens.cardBg).toBe('rgb(24, 24, 24)');
      expect(darkTokens.cardBackdrop).toBe('none');
      expect(darkTokens.bezelBg).toBe('rgb(24, 24, 24)');
      expect(darkTokens.bezelBackdrop).toBe('none');
      expect(darkTokens.bezelBorderTop).toBe('0px');
      expectAchromaticRgb(darkTokens.cardBg);
      expectAchromaticRgb(darkTokens.bezelBg);

      // Tabs 0px sibling layout shift invariant
      const tabsZeroShift = pw.tabs_zero_shift as { count: number; maxDx: number; maxDw: number };
      expect(tabsZeroShift.count).toBe(3);
      expect(tabsZeroShift.maxDx).toBeLessThan(0.1);
      expect(tabsZeroShift.maxDw).toBeLessThan(0.1);

      const accentMap = pw.accent_map as Record<string, string>;
      expect(accentMap).toEqual({
        cobalt: '#006bfc',
        iris: '#4656de',
        amethyst: '#7143d4',
        cerulean: '#007a9f',
        solar: '#b84400',
        crimson: '#c31851',
      });

      const concentric = pw.concentric as {
        frameRadius: string;
        frameRadiiMatch: boolean;
        frameCornerShape: string;
        cardCornerShape: string;
        cardRadius: string;
        cardRadiiMatch: boolean;
        framePadding: string;
        innerRadius: string;
        collapseRadius: string;
        concentricStyleAttrs: number;
        glassRegularBackdrop: string;
        glassRegularBg: string;
        glassThickBackdrop: string;
        glassThickBg: string;
      };
      expect(concentric.frameRadius).toBe('20px');
      expect(concentric.frameRadiiMatch).toBe(true);
      expect(concentric.frameCornerShape).not.toBe('squircle');
      expect(concentric.cardCornerShape).not.toBe('squircle');
      expect(Number.parseFloat(concentric.cardRadius)).toBeGreaterThan(0);
      expect(concentric.cardRadiiMatch).toBe(true);
      expect(concentric.framePadding).toBe('8px');
      expect(concentric.innerRadius).toBe('12px');
      expect(concentric.collapseRadius).toBe('0px');
      expect(concentric.concentricStyleAttrs).toBe(0);
      expect(concentric.glassRegularBackdrop).toContain('blur(');
      expect(concentric.glassThickBackdrop).toContain('blur(');

      // 1. usePointerLightField
      const pointerLight = pw.pointer_light as {
        initial: { lit: string | null; px: string; py: string };
        lit: { lit: string | null; px: string; py: string };
        cleared: { lit: string | null; px: string; py: string };
      };
      expect(pointerLight.initial.lit).toBeNull();
      expect(pointerLight.initial.px).toBe('');
      expect(pointerLight.initial.py).toBe('');
      expect(pointerLight.lit.lit).toBe('1');
      expect(pointerLight.lit.px).toMatch(/^-?\d+px$/);
      expect(pointerLight.lit.py).toMatch(/^-?\d+px$/);
      expect(pointerLight.cleared.lit).toBeNull();
      expect(pointerLight.cleared.px).toBe('');
      expect(pointerLight.cleared.py).toBe('');

      // 2. KineticSlider
      const kineticSlider = pw.kinetic_slider as {
        init: { min: string; max: string; now: string; text: string; readoutContain: string };
        arrowRight: string;
        pageUp: string;
        home: string;
        end: string;
        arrowLeft: string;
        dragVal: string;
        disabled: { ariaDisabled: string; tabIndex: string; before: string; after: string };
      };
      expect(kineticSlider.init).toEqual({
        min: '0',
        max: '100',
        now: '50',
        text: '50%',
        readoutContain: 'strict',
      });
      expect(kineticSlider.arrowRight).toBe('55');
      expect(kineticSlider.pageUp).toBe('100');
      expect(kineticSlider.home).toBe('0');
      expect(kineticSlider.end).toBe('100');
      expect(kineticSlider.arrowLeft).toBe('95');
      expect(Number(kineticSlider.dragVal)).toBeGreaterThanOrEqual(65);
      expect(Number(kineticSlider.dragVal)).toBeLessThanOrEqual(85);
      expect(kineticSlider.disabled).toEqual({
        ariaDisabled: 'true',
        tabIndex: '-1',
        before: '40',
        after: '40',
      });

      // 3. SlidingGlassTabs (radiogroup adapter over SegmentedControl with GPU transform thumb)
      const slidingTabs = pw.sliding_tabs as {
        init: {
          tabCount: number;
          pillReady: string | null;
          pillWidth: number;
          activeLabel: string;
        };
        afterClick: {
          activeLabel: string;
          pillLeft: number;
          btnLeft: number;
          pillOffsetLeft: number;
          pillTransform: string;
          pillBg: string;
        };
        danger: { activeLabel: string; pillTone: string };
        home: string;
        end: string;
        left: string;
      };
      expect(slidingTabs.init).toEqual({
        tabCount: 3,
        pillReady: 'true',
        pillWidth: expect.any(Number),
        activeLabel: 'Liquid',
      });
      expect(slidingTabs.init.pillWidth).toBeGreaterThan(0);
      expect(slidingTabs.afterClick.activeLabel).toBe('Spatial');
      expect(slidingTabs.afterClick.pillOffsetLeft).toBe(0);
      expect(slidingTabs.afterClick.pillTransform).toContain('matrix');
      expect(slidingTabs.afterClick.pillBg).toBe('rgba(255, 255, 255, 0.12)');
      expect(
        Math.abs(slidingTabs.afterClick.pillLeft - slidingTabs.afterClick.btnLeft),
      ).toBeLessThanOrEqual(2);
      expect(slidingTabs.danger).toEqual({ activeLabel: 'Velocity', pillTone: 'danger' });
      expect(slidingTabs.home).toBe('Liquid');
      expect(slidingTabs.end).toBe('Velocity');
      expect(slidingTabs.left).toBe('Spatial');

      // 4. MicroSwitchChip
      const microChip = pw.micro_chip as {
        boxBefore: { width: number; height: number };
        boxAfter: { width: number; height: number };
        checkedInit: string;
        checkedOff: string;
        checkedSpace: string;
        disabledState: { disabled: boolean; ariaChecked: string; ariaDisabled: string };
      };
      expect(microChip.checkedInit).toBe('true');
      expect(microChip.checkedOff).toBe('false');
      expect(microChip.checkedSpace).toBe('true');
      expect(Math.abs(microChip.boxBefore.width - microChip.boxAfter.width)).toBeLessThan(0.5);
      expect(Math.abs(microChip.boxBefore.height - microChip.boxAfter.height)).toBeLessThan(0.5);
      expect(microChip.disabledState).toEqual({
        disabled: true,
        ariaChecked: 'true',
        ariaDisabled: 'true',
      });

      // 5. OpticalDustCanvas rAF gating
      const dustCanvas = pw.dust_canvas as {
        rafEnabled: { count: number; nonZero: number };
        rafDisabled: { count: number; maxAlpha: number };
      };
      expect(dustCanvas.rafEnabled.count).toBeGreaterThan(0);
      expect(dustCanvas.rafEnabled.nonZero).toBeGreaterThan(0);
      expect(dustCanvas.rafDisabled.count).toBe(0);
      expect(dustCanvas.rafDisabled.maxAlpha).toBe(0);

      // 6. MagneticDock
      const magneticDock = pw.magnetic_dock as {
        hover: { contain: string; opacity: number; text: string };
        activeAfterClick: string;
        kbdRight: string;
        kbdEnd: string;
        kbdHome: string;
        kbdLeft: string;
      };
      expect(magneticDock.hover.contain).toBe('strict');
      expect(magneticDock.hover.opacity).toBeGreaterThan(0);
      expect(magneticDock.hover.text).toBe('Depth');
      expect(magneticDock.activeAfterClick).toBe('true');
      expect(magneticDock.kbdRight).toBe('Depth');
      expect(magneticDock.kbdEnd).toBe('Prism');
      expect(magneticDock.kbdHome).toBe('Explore');
      expect(magneticDock.kbdLeft).toBe('Prism');

      // 7. LiquidGlassLens
      const liquidLens = pw.liquid_lens as {
        init: {
          hasFilter: boolean;
          dispScale: string | null;
          styleBackdrop: string;
          computedBackdrop: string;
        };
        duringDrag: { dragging: string; tag: string; dxDelta: number; dyDelta: number };
        afterDropTag: string;
        keyMovedLeft: boolean;
        disabled: {
          dataDisabled: string | null;
          ariaLabel: string;
          dispCount: number;
          backdrop: string;
        };
      };
      expect(liquidLens.init.hasFilter).toBe(true);
      expect(liquidLens.init.dispScale).toBe('11');
      expect(liquidLens.init.styleBackdrop).toMatch(/url\(["']?#ol-liquid-lens-filter-/);
      expect(liquidLens.init.computedBackdrop).toMatch(/url\(["']?#ol-liquid-lens-filter-/);
      expect(liquidLens.duringDrag.dragging).toBe('true');
      expect(liquidLens.duringDrag.tag).toBe('n = 1.52');
      expect(liquidLens.duringDrag.dxDelta).toBeLessThanOrEqual(3);
      expect(liquidLens.duringDrag.dyDelta).toBeLessThanOrEqual(3);
      expect(liquidLens.afterDropTag).toBe('Liquid Lens');
      expect(liquidLens.keyMovedLeft).toBe(true);
      expect(liquidLens.disabled.dataDisabled).toBe('true');
      expect(liquidLens.disabled.ariaLabel).toContain('液态玻璃折射镜');
      expect(liquidLens.disabled.dispCount).toBe(0);
      expect(liquidLens.disabled.backdrop).toBe('none');

      // 8. LiquidJewelOrb
      const liquidJewels = pw.liquid_jewels as {
        accents: string[];
        cobaltActive: string | null;
        gradCount: number;
        uniqueGradCount: number;
        uniqueGlowCount: number;
        smWidth: string;
        mdWidth: string;
      };
      expect(liquidJewels.accents).toEqual([
        'cobalt',
        'iris',
        'amethyst',
        'cerulean',
        'solar',
        'crimson',
      ]);
      expect(liquidJewels.cobaltActive).toBe('true');
      expect(liquidJewels.gradCount).toBe(18);
      expect(liquidJewels.uniqueGradCount).toBe(18);
      expect(liquidJewels.uniqueGlowCount).toBe(6);
      expect(liquidJewels.smWidth).toBe('14px');
      expect(liquidJewels.mdWidth).toBe('18px');

      // 9. OpticalTelemetryCard
      const opticalTelemetry = pw.optical_telemetry as {
        init: { valuenow: string; containAllStrict: boolean; msLiquid: string };
        scrubVal: string;
        arrowVal: string;
        escapeVal: string;
        msVelocity: string;
      };
      expect(opticalTelemetry.init.valuenow).toBe('282');
      expect(opticalTelemetry.init.containAllStrict).toBe(true);
      expect(opticalTelemetry.scrubVal).not.toBe('282');
      expect(opticalTelemetry.arrowVal).toBe('296');
      expect(opticalTelemetry.escapeVal).toBe('282');
      expect(
        Number(
          (
            Number.parseFloat(opticalTelemetry.init.msLiquid) -
            Number.parseFloat(opticalTelemetry.msVelocity)
          ).toFixed(1),
        ),
      ).toBe(3.1);

      // Wave 2 v3 Primitives runtime craft verification (Strict CSP)
      const v3 = pw.v3_primitives as {
        segmented: {
          radioCount: number;
          tabRoleCount: number;
          activeLabel: string;
          thumbBg: string;
          thumbTransform: string;
          thumbOffsetLeft: number;
          dx: number;
        };
        navBefore: { exists: boolean; tabRoles: number; currentText: string };
        navAfter: string;
        alertDialog: {
          cancelFocused: boolean;
          disabledInit: boolean;
          disabledPartial: boolean;
          disabledExact: boolean;
          closed: boolean;
        };
        checkbox: { before: string; after: string; mixed: string };
        radioHaChecked: string;
        otp: { slotCount: number; value: string };
        alerts: { infoRole: string; infoLive: string; dangerRole: string; dangerLive: string };
        codeBlock: {
          hasFilename: boolean;
          hasLang: boolean;
          hasCopyBtn: boolean;
          lineCount: number;
        };
        orbStates: Record<string, { state: string; statusText: string }>;
        borderBeam: {
          active: { state: string; layerHidden: string; hasRotor: boolean };
          idle: string;
        };
        progressNow: string;
      };
      expect(v3.segmented.radioCount).toBe(3);
      expect(v3.segmented.tabRoleCount).toBe(0);
      expect(v3.segmented.activeLabel).toBe('Grid');
      expect(v3.segmented.thumbBg).toBe('rgba(255, 255, 255, 0.12)');
      expect(v3.segmented.thumbTransform).toContain('matrix');
      expect(v3.segmented.thumbOffsetLeft).toBe(0);
      expect(v3.segmented.dx).toBeLessThanOrEqual(2);

      expect(v3.navBefore.exists).toBe(true);
      expect(v3.navBefore.tabRoles).toBe(0);
      expect(v3.navBefore.currentText).toContain('Overview');
      expect(v3.navAfter).toContain('Nodes');

      expect(v3.alertDialog).toEqual({
        cancelFocused: true,
        disabledInit: true,
        disabledPartial: true,
        disabledExact: false,
        closed: true,
      });

      expect(v3.checkbox).toEqual({ before: 'false', after: 'true', mixed: 'mixed' });
      expect(v3.radioHaChecked).toBe('true');
      expect(v3.otp).toEqual({ slotCount: 6, value: '482915' });
      expect(v3.alerts).toEqual({
        infoRole: 'status',
        infoLive: 'polite',
        dangerRole: 'alert',
        dangerLive: 'assertive',
      });
      expect(v3.codeBlock).toEqual({
        hasFilename: true,
        hasLang: true,
        hasCopyBtn: true,
        lineCount: 2,
      });
      const expectedOrbStates = [
        'idle',
        'listening',
        'thinking',
        'planning',
        'searching',
        'tool-calling',
        'streaming',
        'waiting-approval',
        'done',
      ];
      expect(Object.keys(v3.orbStates)).toEqual(expectedOrbStates);
      for (const st of expectedOrbStates) {
        expect(v3.orbStates[st]?.state).toBe(st);
        expect((v3.orbStates[st]?.statusText ?? '').length).toBeGreaterThan(0);
      }
      expect(v3.borderBeam.active).toEqual({
        state: 'active',
        layerHidden: 'true',
        hasRotor: true,
      });
      expect(v3.borderBeam.idle).toBe('idle');
      expect(v3.progressNow).toBe('68');

      // v4 Automated Craft CI Gates (Vertical Stability, Smart Popover Placement,
      // Combobox Multi-Select + Groups, and 6 Canvas/SVG Physics FX Engines)
      const v4 = pw.v4_craft as {
        stableTabs: {
          short1: {
            height: number;
            anchorY: number;
            shortInert: boolean;
            shortVis: string;
            tallInert: boolean;
            tallAriaHidden: string | null;
            tallVis: string;
          };
          tall: {
            height: number;
            anchorY: number;
            shortInert: boolean;
            shortAriaHidden: string | null;
            shortVis: string;
            tallInert: boolean;
            tallVis: string;
          };
          short2: { height: number; anchorY: number };
          maxDeltaH: number;
          maxDeltaY: number;
        };
        stableField: {
          init: { height: number; anchorY: number; hasError: boolean; hasReservedSlot: boolean };
          err: { height: number; anchorY: number; hasError: boolean; hasReservedSlot: boolean };
          cleared: { height: number; anchorY: number; hasError: boolean };
          maxDeltaH: number;
          maxDeltaY: number;
        };
        popover: {
          triggerPopupOpen: boolean;
          popupVisible: boolean;
          side: string;
          align: string;
          arrowWidth: number;
          arrowHeight: number;
          inViewportBounds: boolean;
          aboveTrigger: boolean;
          alignedStart: boolean;
        };
        combobox: {
          chipsInit: number;
          groups: {
            hasComputeGroup: boolean;
            hasEdgeGroup: boolean;
            optionCount: number;
          };
          chipsAfterAdd: number;
          chipsAfterRemove: number;
          remainingText: string;
        };
        physics: {
          chamberHeightPx: number;
          thinkingOrb: { exists: boolean; width: number; height: number; nonZero: number };
          metalRing: { exists: boolean; width: number; height: number; nonZero: number };
          voiceWaveEdge: { exists: boolean; width: number; height: number; nonZero: number };
          voiceWaveRing: { exists: boolean; width: number; height: number; nonZero: number };
          imageReveal: {
            exists: boolean;
            width: number;
            height: number;
            nonZero: number;
            hasReplayBtn: boolean;
          };
          liquidGooey: {
            hasFilter: boolean;
            hasBlur: boolean;
            hasColorMatrix: boolean;
            hasFilteredGroup: boolean;
            circleCount: number;
            nonZeroPixels: number;
          };
          borderBeam: {
            hasBloom: boolean;
            hasRotor: boolean;
            rotorAnim: string;
            bloomAnim: string;
            ditherFamily: string;
            ditherLook: string;
            nonZeroPixels: number;
          };
          cspViolations: number;
          styleTags: number;
        };
      };

      // 1. Tabs stabilizeHeight: 0px vertical height jump (|ΔH| <= 1px, |ΔY| <= 1px) + inert hidden panels
      expect(v4.stableTabs.short1.height).toBeGreaterThan(100);
      expect(v4.stableTabs.maxDeltaH).toBeLessThanOrEqual(1);
      expect(v4.stableTabs.maxDeltaY).toBeLessThanOrEqual(1);
      expect(v4.stableTabs.short1.tallInert).toBe(true);
      expect(v4.stableTabs.short1.tallAriaHidden).toBe('true');
      expect(v4.stableTabs.short1.tallVis).toBe('hidden');
      expect(v4.stableTabs.tall.shortInert).toBe(true);
      expect(v4.stableTabs.tall.shortAriaHidden).toBe('true');
      expect(v4.stableTabs.tall.shortVis).toBe('hidden');
      expect(v4.stableTabs.tall.tallVis).toBe('visible');

      // 2. FormField reserveMessageSpace: 0px vertical shift when toggling error message
      expect(v4.stableField.init.hasReservedSlot).toBe(true);
      expect(v4.stableField.init.hasError).toBe(false);
      expect(v4.stableField.err.hasError).toBe(true);
      expect(v4.stableField.cleared.hasError).toBe(false);
      expect(v4.stableField.maxDeltaH).toBeLessThanOrEqual(1);
      expect(v4.stableField.maxDeltaY).toBeLessThanOrEqual(1);

      // 3. Popover side="top" align="start" showArrow={true}: arrow visible, >=12px bounds, [data-popup-open]
      expect(v4.popover.triggerPopupOpen).toBe(true);
      expect(v4.popover.popupVisible).toBe(true);
      expect(v4.popover.side).toBe('top');
      expect(v4.popover.align).toBe('start');
      expect(v4.popover.arrowWidth).toBeGreaterThan(0);
      expect(v4.popover.arrowHeight).toBeGreaterThan(0);
      expect(v4.popover.inViewportBounds).toBe(true);
      expect(v4.popover.aboveTrigger).toBe(true);
      expect(v4.popover.alignedStart).toBe(true);

      // 4. Combobox multi-select chips + grouped options
      expect(v4.combobox.chipsInit).toBe(1);
      expect(v4.combobox.groups.hasComputeGroup).toBe(true);
      expect(v4.combobox.groups.hasEdgeGroup).toBe(true);
      expect(v4.combobox.groups.optionCount).toBe(4);
      expect(v4.combobox.chipsAfterAdd).toBe(2);
      expect(v4.combobox.chipsAfterRemove).toBe(1);
      expect(v4.combobox.remainingText).toContain('EU Central');

      // 5. All 6 Canvas/SVG Physics FX engines: 0 CSP, 0 <style>, locked chamber height, non-zero painted pixels
      expect(v4.physics.cspViolations).toBe(0);
      expect(v4.physics.styleTags).toBe(0);
      expect(v4.physics.chamberHeightPx).toBe(240);
      expect(v4.physics.thinkingOrb.exists).toBe(true);
      expect(v4.physics.thinkingOrb.nonZero).toBeGreaterThan(0);
      expect(v4.physics.metalRing.exists).toBe(true);
      expect(v4.physics.metalRing.nonZero).toBeGreaterThan(0);
      expect(v4.physics.voiceWaveEdge.exists).toBe(true);
      expect(v4.physics.voiceWaveEdge.nonZero).toBeGreaterThan(0);
      expect(v4.physics.voiceWaveRing.exists).toBe(true);
      expect(v4.physics.voiceWaveRing.nonZero).toBeGreaterThan(0);
      expect(v4.physics.imageReveal.exists).toBe(true);
      expect(v4.physics.imageReveal.nonZero).toBeGreaterThan(0);
      expect(v4.physics.imageReveal.hasReplayBtn).toBe(true);
      expect(v4.physics.liquidGooey.hasFilter).toBe(true);
      expect(v4.physics.liquidGooey.hasBlur).toBe(true);
      expect(v4.physics.liquidGooey.hasColorMatrix).toBe(true);
      expect(v4.physics.liquidGooey.hasFilteredGroup).toBe(true);
      expect(v4.physics.liquidGooey.circleCount).toBeGreaterThanOrEqual(5);
      expect(v4.physics.liquidGooey.nonZeroPixels).toBeGreaterThan(0);
      expect(v4.physics.borderBeam.hasBloom).toBe(true);
      expect(v4.physics.borderBeam.hasRotor).toBe(true);
      expect(v4.physics.borderBeam.rotorAnim).not.toBe('none');
      expect(v4.physics.borderBeam.bloomAnim).not.toBe('none');
      expect(v4.physics.borderBeam.ditherFamily).toBe('pulse');
      expect(v4.physics.borderBeam.ditherLook).toBe('dither');
      expect(v4.physics.borderBeam.nonZeroPixels).toBeGreaterThan(0);

      // v5 Hardware Craft CI Gates: ScrubSlider / Slider SVG Strict-CSP & SpringCurve SVG plotter
      type V5Snapshot = {
        scrubVal: string;
        scrubText: string;
        scrubFillW: number;
        scrubGripX: number;
        scrubTicks: number;
        trackVal: string;
        trackFillW: number;
        curveMode: string;
        curvePathD: string;
        curveMetrics: string;
        hasTargetLine: boolean;
        inlineStyleCount: number;
        styleTags: number;
        cspViolations: number;
      };
      const v5 = pw.v5_craft as {
        init: V5Snapshot;
        afterKbd: V5Snapshot;
        afterDrag: V5Snapshot;
        afterDamping: V5Snapshot;
        timeInit: V5Snapshot;
        timeBounce: V5Snapshot;
        timeDuration: V5Snapshot;
      };
      for (const snap of [
        v5.init,
        v5.afterKbd,
        v5.afterDrag,
        v5.afterDamping,
        v5.timeInit,
        v5.timeBounce,
        v5.timeDuration,
      ]) {
        expect(snap.cspViolations).toBe(0);
        expect(snap.styleTags).toBe(0);
        expect(snap.inlineStyleCount).toBe(0);
        expect(snap.curvePathD.startsWith('M ')).toBe(true);
        expect(snap.curvePathD).not.toContain('NaN');
        expect(snap.hasTargetLine).toBe(true);
      }
      expect(v5.init.scrubVal).toBe('260');
      expect(v5.init.scrubText).toBe('260 N/m');
      expect(v5.init.scrubTicks).toBe(8);
      expect(v5.init.scrubFillW).toBeGreaterThan(0);
      expect(v5.afterKbd.scrubVal).toBe('280');
      expect(v5.afterKbd.scrubFillW).toBeGreaterThan(v5.init.scrubFillW);
      expect(v5.afterKbd.scrubGripX).toBeGreaterThan(v5.init.scrubGripX);
      expect(v5.afterKbd.curvePathD).not.toBe(v5.init.curvePathD);
      expect(Number(v5.afterDrag.scrubVal)).toBeGreaterThan(450);
      expect(v5.afterDrag.scrubFillW).toBeGreaterThan(v5.afterKbd.scrubFillW);
      expect(v5.afterDrag.curvePathD).not.toBe(v5.afterKbd.curvePathD);
      expect(v5.afterDamping.trackVal).toBe('24');
      expect(v5.afterDamping.trackFillW).toBeGreaterThan(v5.init.trackFillW);
      expect(v5.afterDamping.curvePathD).not.toBe(v5.afterDrag.curvePathD);
      expect(v5.timeInit.curveMode).toBe('time');
      expect(v5.timeBounce.curvePathD).not.toBe(v5.timeInit.curvePathD);
      expect(v5.timeDuration.curvePathD).not.toBe(v5.timeBounce.curvePathD);
      expect(v5.timeDuration.curveMetrics).not.toBe(v5.timeBounce.curveMetrics);

      const reducedTransparency = pw.reduced_transparency as {
        glassRegularBackdrop: string;
        glassRegularBg: string;
        glassThickBackdrop: string;
        glassThickBg: string;
        lensBackdrop: string;
        lensBg: string;
        lensDispCount: number;
        lensGlintDisplay: string;
        dockBackdrop: string;
        dockBg: string;
      };
      expect(reducedTransparency.glassRegularBackdrop).toBe('none');
      expect(reducedTransparency.glassThickBackdrop).toBe('none');
      expect(reducedTransparency.glassRegularBg).toBe('rgb(24, 24, 24)');
      expect(reducedTransparency.glassThickBg).toBe('rgb(32, 32, 32)');
      expect(reducedTransparency.lensBackdrop).toBe('none');
      expect(reducedTransparency.lensBg).toBe('rgb(32, 32, 32)');
      expect(reducedTransparency.lensDispCount).toBe(0);
      expect(reducedTransparency.lensGlintDisplay).toBe('none');
      expect(reducedTransparency.dockBackdrop).toBe('none');
      expect(reducedTransparency.dockBg).toBe('rgb(24, 24, 24)');

      const lensRestored = pw.lens_restored_after_rt as {
        backdrop: string;
        dispCount: number;
      };
      expect(lensRestored.backdrop).toContain('ol-liquid-lens-filter-');
      expect(lensRestored.dispCount).toBe(1);

      const selectReducedTransparency = pw.select_reduced_transparency as {
        popupBg: string;
        popupBackdrop: string;
        listboxBg: string;
      };
      expect(selectReducedTransparency.popupBackdrop).toBe('none');
      expect(selectReducedTransparency.popupBg).toBe('rgb(24, 24, 24)');
      expect(selectReducedTransparency.listboxBg).toBe('rgba(0, 0, 0, 0)');

      expect(pw.contrast_border_width).toBe('2px');
      expect(pw.optical_contrast_borders).toEqual({
        chip: '2px',
        kineticWell: '2px',
        segmented: '2px',
      });

      const buttonTrim = pw.button_trim as {
        leadBare: { pl: string; pr: string };
        trailBare: { pl: string; pr: string };
        leadSpan: { pl: string; pr: string };
        loadingText: { pl: string; pr: string };
        singleIcon: { pl: string; pr: string };
        loadingIconText: { pl: string; pr: string };
        overridePlSpan: { pl: string; pr: string };
        loadingOverridePr: { pl: string; pr: string };
        renderBare: { pl: string; pr: string };
        renderOverridePl: { pl: string; pr: string };
      };
      expect(buttonTrim.leadBare).toEqual({ pl: '12px', pr: '16px' });
      expect(buttonTrim.trailBare).toEqual({ pl: '16px', pr: '12px' });
      expect(buttonTrim.leadSpan).toEqual({ pl: '12px', pr: '16px' });
      expect(buttonTrim.loadingText).toEqual({ pl: '16px', pr: '16px' });
      expect(buttonTrim.singleIcon).toEqual({ pl: '16px', pr: '16px' });
      expect(buttonTrim.loadingIconText).toEqual({ pl: '12px', pr: '16px' });
      expect(buttonTrim.overridePlSpan).toEqual({ pl: '32px', pr: '16px' });
      expect(buttonTrim.loadingOverridePr).toEqual({ pl: '12px', pr: '32px' });
      expect(buttonTrim.renderBare).toEqual({ pl: '12px', pr: '16px' });
      expect(buttonTrim.renderOverridePl).toEqual({ pl: '32px', pr: '16px' });

      const zhSubtree = pw.zh_subtree as {
        headingFont: string;
        headingTracking: string;
        codeFont: string;
        monoFont: string;
      };
      expect(zhSubtree.headingFont).toContain('Geist ZH');
      expect(zhSubtree.headingTracking).toBe('normal');
      expect(zhSubtree.codeFont).toContain('Geist Mono');
      expect(zhSubtree.monoFont).toContain('Geist Mono');

      const reducedMotionDuration = String(pw.reduced_motion_duration);
      expect(Number.parseFloat(reducedMotionDuration)).toBeLessThanOrEqual(0.001);

      expect(pw.lit_before_rm).toBe('1');
      expect(pw.optical_reduced_motion).toEqual({
        jewelSwirlA: 'none',
        jewelSwirlB: 'none',
        pointerLitAfterRm: null,
      });
      expect(pw.dust_raf_during_rm).toBe(0);
      expect(pw.dust_raf_resumed).toBeGreaterThan(0);

      const forcedColors = pw.optical_forced_colors as {
        dustDisplay: string;
        disabledChipColor: string;
        disabledChipBg: string;
        disabledChipBorder: string;
        enabledChipBg: string;
        enabledChipBorder: string;
        kineticFillBgImage: string;
        dockIconBorderStyle: string;
        dockIconBorderWidth: string;
        jewelSphereBgImage: string;
      };
      expect(forcedColors.dustDisplay).toBe('none');
      expect(forcedColors.disabledChipColor).not.toBe(forcedColors.disabledChipBg);
      expect(forcedColors.disabledChipBg).not.toBe(forcedColors.enabledChipBg);
      expect(forcedColors.disabledChipBorder).not.toBe(forcedColors.enabledChipBorder);
      expect(forcedColors.kineticFillBgImage).toBe('none');
      expect(forcedColors.dockIconBorderStyle).toBe('solid');
      expect(forcedColors.dockIconBorderWidth).toBe('1px');
      expect(forcedColors.jewelSphereBgImage).toBe('none');

      const initialReducedLoad = pw.initial_reduced_load as {
        violations: unknown[];
        lensBackdrop: string;
        dispCount: number;
        dockBackdrop: string;
        jewelAnim: string;
        rafCount: number;
        consoleErrors: unknown[];
        pageErrors: unknown[];
      };
      expect(initialReducedLoad.violations).toEqual([]);
      expect(initialReducedLoad.consoleErrors).toEqual([]);
      expect(initialReducedLoad.pageErrors).toEqual([]);
      expect(initialReducedLoad.lensBackdrop).toBe('none');
      expect(initialReducedLoad.dispCount).toBe(0);
      expect(initialReducedLoad.dockBackdrop).toBe('none');
      expect(initialReducedLoad.jewelAnim).toBe('none');
      expect(initialReducedLoad.rafCount).toBe(0);
    } finally {
      if (srv) await srv.close().catch(() => {});
      rmSync(scratch, { recursive: true, force: true });
    }
  }, 240_000);

  it('compiles cleanly for a minimal subset install (openlinkos-style, csp-provider, button, dialog)', () => {
    const scratch = mkdtempSync(join(tmpBase, 'ol-reg-subset-'));
    try {
      const { appDir } = createConsumerProject(
        scratch,
        tokensTgz,
        ['openlinkos-style', 'csp-provider', 'button', 'dialog'],
        SUBSET_MAIN_TSX,
      );
      runCmd('pnpm', ['exec', 'tsc', '--noEmit'], appDir);
      runCmd('pnpm', ['exec', 'vite', 'build'], appDir);
      expect(existsSync(join(appDir, 'dist', 'index.html'))).toBe(true);
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }, 180_000);

  it('passes adversarial regression probes under strict CSP (GAP-03, GAP-04, GAP-06, GAP-07, GAP-09, GAP-10, GAP-12, GAP-15, GAP-16)', async () => {
    const scratch = mkdtempSync(join(tmpBase, 'ol-reg-adv-'));
    let srv: { url: string; close: () => Promise<void> } | null = null;
    try {
      const allItemNames = (
        JSON.parse(readFileSync(join(distR, 'registry.json'), 'utf8')) as {
          items: Array<{ name: string }>;
        }
      ).items.map((i) => i.name);

      const { appDir } = createConsumerProject(
        scratch,
        tokensTgz,
        allItemNames,
        ADVERSARIAL_MAIN_TSX,
      );
      runCmd('pnpm', ['exec', 'tsc', '--noEmit'], appDir);
      runCmd('pnpm', ['exec', 'vite', 'build'], appDir);

      srv = await startStrictCspServer(join(appDir, 'dist'));
      const res = await runPythonAdversarialCheck(srv.url);

      expect(res.console_errors).toEqual([]);
      expect(res.page_errors).toEqual([]);
      const cspState = res.csp_state as {
        violations: unknown[];
        styleTags: number;
        bodyStyleAttrs: string[];
      };
      expect(cspState.violations).toEqual([]);
      expect(cspState.styleTags).toBe(0);

      // GAP-03
      expect(res.second_title).toBe(true);
      const concurrent = String(res.concurrent_log).split(',').filter(Boolean);
      expect(concurrent).toContain('p1:false');
      expect(concurrent).toContain('p2:true');
      expect(res.stale_override_visible).toBe(true);
      expect(res.unmount_log).toBe('unmount:false');
      expect(res.child_after_unmount_dialogs).toBe(0);

      // GAP-04
      expect(res.copy_fallback_result).toBe('true');
      expect((res.copy_fallback_toasts as string[]).some((t) => t.includes('Copied OK'))).toBe(
        true,
      );
      expect(res.copy_fail_result).toBe('false');
      const failToasts = res.copy_fail_toasts as string[];
      expect(failToasts.some((t) => t.includes('Copy failed warning'))).toBe(true);
      expect(failToasts.some((t) => t.includes('Copied OK'))).toBe(false);

      // GAP-06
      const chart = res.chart_audit as {
        expectedColors: string[];
        dotColors: string[];
        neg: { ok: boolean; aboveTop: number; inPlot: number };
        single: { ok: boolean; inPlot: number };
        nan: { ok: boolean; inPlot: number };
        ticksProbe: {
          mobile: Array<{ index: number; x: number; align: string; text: string }>;
          desktop: Array<{ index: number; x: number; align: string; text: string }>;
          narrow: Array<{ index: number; x: number; align: string; text: string }>;
          edgeZero: unknown[];
          edgeOne: unknown[];
        };
      };
      expect(chart.dotColors).toEqual(chart.expectedColors);
      expect(chart.neg.ok).toBe(true);
      expect(chart.neg.aboveTop).toBe(0);
      expect(chart.single.ok).toBe(true);
      expect(chart.nan.ok).toBe(true);
      expect(chart.ticksProbe.desktop).toHaveLength(8);
      expect(chart.ticksProbe.mobile.length).toBeGreaterThanOrEqual(2);
      expect(chart.ticksProbe.mobile.length).toBeLessThan(8);
      expect(chart.ticksProbe.mobile[0]?.index).toBe(0);
      expect(chart.ticksProbe.mobile[chart.ticksProbe.mobile.length - 1]?.index).toBe(7);
      for (let i = 1; i < chart.ticksProbe.mobile.length; i += 1) {
        const prev = chart.ticksProbe.mobile[i - 1]!;
        const cur = chart.ticksProbe.mobile[i]!;
        const prevRight =
          prev.align === 'left' ? prev.x + 33 : prev.align === 'right' ? prev.x : prev.x + 16.5;
        const curLeft =
          cur.align === 'left' ? cur.x : cur.align === 'right' ? cur.x - 33 : cur.x - 16.5;
        expect(curLeft - prevRight).toBeGreaterThanOrEqual(10);
      }
      expect(chart.ticksProbe.narrow).toHaveLength(1);
      expect(chart.ticksProbe.edgeZero).toEqual([]);
      expect(chart.ticksProbe.edgeOne).toEqual([]);

      // GAP-07
      expect(res.nan_asc).toEqual(['2', '10', '30', 'NaN']);
      expect(res.nan_desc).toEqual(['30', '10', '2', 'NaN']);
      expect(res.row_tab_index).toBe('0');
      expect(res.row_click_log).toBe('alpha');

      // GAP-12
      expect(res.sw_after_click).toBe('true');
      expect(res.sw_after_space).toBe('false');
      expect(res.rolebtn_after_click).toBe('1');
      expect(res.rolebtn_after_enter).toBe('2');
      expect(res.int_row_after_sw_click).toBe('');
      expect(res.int_row_after_sw_space).toBe('');
      expect(res.int_row_after_rb_click).toBe('');
      expect(res.int_row_after_rb_enter).toBe('');
      expect(res.int_row_after_plain_cell).toBe('row-1');

      // GAP-15
      expect(res.portal_select_val).toBe('beta');
      expect(res.portal_log_after_select).toBe('');
      expect(res.portal_menu_checked).toBe('true');
      expect(res.portal_log_after_menu).toBe('');
      expect(res.portal_log_after_popover).toBe('');
      expect(res.portal_log_after_dialog).toBe('');
      expect(res.portal_log_after_summary).toBe('');
      expect(res.portal_tab_count).toBe('1');
      expect(res.portal_log_after_tab).toBe('');
      expect(res.portal_log_after_plain_edit).toBe('');
      expect(res.portal_log_after_plain_cell).toBe('portal-1');
      expect(res.portal_log_after_row_enter).toBe('portal-1,portal-2');

      // GAP-16
      expect(res.tree_menu_clicks).toBe('1');
      expect(res.tree_log_after_menu).toBe('');
      expect(res.tree_expanded_after_menu).toBe('false');
      expect(res.tree_log_after_pop_click).toBe('');
      expect(res.tree_log_after_pop_enter).toBe('');
      expect(res.tree_active_after_pop_arrow).toBe('Folder Note Input');
      expect(res.tree_log_after_pop_arrow).toBe('');
      expect(res.tree_expanded_after_pop).toBe('false');
      expect(res.tree_log_after_label_click).toBe('folder-1');
      expect(res.tree_expanded_after_label_click).toBe('true');
      expect(res.tree_active_after_tree_arrow).toBe('Child One');

      // GAP-09
      expect(res.ime_count).toBe('0');
      expect(res.palette_still_open).toBe(true);

      // GAP-10
      const spark = res.spark_audit as {
        s1HasCircle: boolean;
        s1Html: string;
        s2HasCircle: boolean;
        s2Html: string;
      };
      expect(spark.s1HasCircle).toBe(true);
      expect(spark.s1Html).not.toContain('NaN');
      expect(spark.s2HasCircle).toBe(true);
      expect(spark.s2Html).not.toContain('NaN');

      // T5-01: .ol-concentric-child / .ol-concentric-child-control override Card rounded-container
      const t5_01 = res.t5_01 as {
        parentRadius: string;
        parentPad: string;
        cardRadius: string;
        controlParentRadius: string;
        controlParentPad: string;
        controlCardRadius: string;
      };
      expect(t5_01.parentRadius).toBe('20px');
      expect(t5_01.parentPad).toBe('12px');
      expect(t5_01.cardRadius).toBe('8px');
      expect(t5_01.controlParentRadius).toBe('20px');
      expect(t5_01.controlParentPad).toBe('20px');
      expect(t5_01.controlCardRadius).toBe('4px');

      // T5-02: forced-colors: active focus & active/highlighted states
      const t5_02 = res.t5_02 as {
        input: { focusVisible: boolean; outlineStyle: string; outlineWidth: string };
        tabs: { actBg: string; inactBg: string; actOutlineStyle: string; actColor: string };
        tree: { selBg: string; unselBg: string; selOutlineStyle: string; selColor: string };
        menu: { hlBg: string; normBg: string; hlOutlineStyle: string };
        select: { hlBg: string; normBg: string; hlOutlineStyle: string };
        palette: { actBg: string; inactBg: string; actOutlineStyle: string; actColor: string };
      };
      expect(t5_02.input.focusVisible).toBe(true);
      expect(t5_02.input.outlineStyle).not.toBe('none');
      expect(Number.parseFloat(t5_02.input.outlineWidth)).toBeGreaterThan(0);

      expect(t5_02.tabs.actOutlineStyle).not.toBe('none');
      expect(t5_02.tabs.actBg).not.toBe(t5_02.tabs.inactBg);
      expect(t5_02.tree.selOutlineStyle).not.toBe('none');
      expect(t5_02.tree.selBg).not.toBe(t5_02.tree.unselBg);
      expect(t5_02.menu.hlOutlineStyle).not.toBe('none');
      expect(t5_02.menu.hlBg).not.toBe(t5_02.menu.normBg);
      expect(t5_02.select.hlOutlineStyle).not.toBe('none');
      expect(t5_02.select.hlBg).not.toBe(t5_02.select.normBg);
      expect(t5_02.palette.actOutlineStyle).not.toBe('none');
      expect(t5_02.palette.actBg).not.toBe(t5_02.palette.inactBg);

      // T5-03: 375x812 mobile DataTable + CardContent overflow check
      const t5_03 = res.t5_03 as {
        docScrollW: number;
        innerW: number;
        cardScrollW: number;
        cardClientW: number;
      };
      expect(t5_03.docScrollW).toBeLessThanOrEqual(375);
      expect(t5_03.cardScrollW).toBeLessThanOrEqual(t5_03.cardClientW);

      // T5-04: Standalone reduced-motion collapses DataTable skeleton animation
      const t5_04 = res.t5_04 as {
        animationDuration: string;
        animationName: string;
        animationIterationCount: string;
      };
      expect(Number.parseFloat(t5_04.animationDuration)).toBeLessThanOrEqual(0.001);
      expect(t5_04.animationName).toBe('none');

      // T5-05: prefers-contrast: more promotes --ol-color-border inside nested dark container
      const t5_05 = res.t5_05 as {
        border: string;
        borderInput: string;
        borderStrong: string;
        borderInputHover: string;
        borderWidth: string;
        cardBorderTopWidth: string;
      };
      expect(t5_05.border).toBe(t5_05.borderInput);
      expect(t5_05.borderStrong).toBe(t5_05.borderInputHover);
      expect(t5_05.borderWidth).toBe('2px');
      expect(t5_05.cardBorderTopWidth).toBe('2px');

      // T5-06: ChartBridge resolves scoped [data-theme]/[data-accent] subtree & updates on mutation
      const t5_06_init = res.t5_06_initial as {
        expectedSeries1: string;
        expRgb: number[];
        dotRgb: number[];
        matchedExpPixels: number;
        cobaltPixels: number;
        dataUrl: string;
      };
      const t5_06_upd = res.t5_06_updated as {
        expectedSeries1: string;
        expRgb: number[];
        dotRgb: number[];
        matchedExpPixels: number;
        cobaltPixels: number;
        dataUrl: string;
      };
      expect(t5_06_init.dotRgb).toEqual(t5_06_init.expRgb);
      expect(t5_06_init.matchedExpPixels).toBeGreaterThan(20);
      expect(t5_06_init.cobaltPixels).toBe(0);
      expect(t5_06_upd.expectedSeries1).not.toBe(t5_06_init.expectedSeries1);
      expect(t5_06_upd.dotRgb).toEqual(t5_06_upd.expRgb);
      expect(t5_06_upd.matchedExpPixels).toBeGreaterThan(20);
      expect(t5_06_upd.dataUrl).not.toBe(t5_06_init.dataUrl);

      // T5-08: Switch under forced-colors: active
      const t5_08 = res.t5_08 as {
        checked: {
          trackBg: string;
          trackBorderColor: string;
          thumbBg: string;
          thumbBorderWidth: string;
          thumbBorderColor: string;
        };
        unchecked: {
          trackBg: string;
          trackBorderColor: string;
          thumbBg: string;
          thumbBorderWidth: string;
          thumbBorderColor: string;
        };
        disabled: {
          trackBg: string;
          trackBorderColor: string;
          thumbBg: string;
          thumbBorderWidth: string;
          thumbBorderColor: string;
        };
      };
      expect(t5_08.checked.trackBg).not.toBe(t5_08.unchecked.trackBg);
      expect(t5_08.checked.thumbBg).not.toBe(t5_08.checked.trackBg);
      expect(t5_08.unchecked.thumbBg).not.toBe(t5_08.unchecked.trackBg);
      expect(Number.parseFloat(t5_08.checked.thumbBorderWidth)).toBeGreaterThanOrEqual(1);
      expect(Number.parseFloat(t5_08.unchecked.thumbBorderWidth)).toBeGreaterThanOrEqual(1);
      expect(t5_08.disabled.trackBorderColor).not.toBe(t5_08.checked.trackBorderColor);

      // T5-09: [aria-pressed="true"] and [aria-current="true"] under forced-colors: active
      const t5_09 = res.t5_09 as {
        pressed: { bg: string; color: string; outlineStyle: string; outlineWidth: string };
        unpressed: { bg: string; color: string; outlineStyle: string; outlineWidth: string };
        current: { bg: string; color: string; outlineStyle: string; outlineWidth: string };
        idle: { bg: string; color: string; outlineStyle: string; outlineWidth: string };
      };
      expect(t5_09.pressed.outlineStyle).not.toBe('none');
      expect(t5_09.pressed.bg).not.toBe(t5_09.unpressed.bg);
      expect(t5_09.current.outlineStyle).not.toBe('none');
      expect(t5_09.current.bg).not.toBe(t5_09.idle.bg);

      // T5-12: Active/selected/pressed controls preserve outward :focus-visible ring under forced-colors: active
      const t5_12 = res.t5_12 as Record<
        'pressed' | 'current' | 'tab' | 'tree' | 'menu' | 'select',
        {
          isActive: boolean;
          focusVisible: boolean;
          outlineStyle: string;
          outlineWidth: string;
          outlineOffset: string;
          bg: string;
        }
      >;
      for (const key of ['pressed', 'current', 'tab', 'tree', 'menu', 'select'] as const) {
        expect(t5_12[key].isActive, `T5-12 ${key} activeElement`).toBe(true);
        expect(t5_12[key].focusVisible, `T5-12 ${key} :focus-visible`).toBe(true);
        expect(t5_12[key].outlineStyle, `T5-12 ${key} outlineStyle`).toBe('solid');
        expect(
          Number.parseFloat(t5_12[key].outlineWidth),
          `T5-12 ${key} outlineWidth`,
        ).toBeGreaterThan(0);
        expect(t5_12[key].outlineOffset, `T5-12 ${key} outlineOffset`).toBe('2px');
      }

      // T5-10: DataTable mobile sort/select-all at 375x812 + tr:focus-visible outlineOffset === '-2px'
      const t5_10 = res.t5_10 as {
        trFocus: {
          isActive: boolean;
          focusVisible: boolean;
          outlineStyle: string;
          outlineOffset: string;
        };
        before: string[];
        asc: string[];
        desc: string[];
        selectedVisible: boolean;
        docScrollW: number;
      };
      expect(t5_10.trFocus.isActive).toBe(true);
      expect(t5_10.trFocus.focusVisible).toBe(true);
      expect(t5_10.trFocus.outlineStyle).not.toBe('none');
      expect(t5_10.trFocus.outlineOffset).toBe('-2px');
      expect(t5_10.before).toEqual(['beta-node', 'alpha-node', 'gamma-node']);
      expect(t5_10.asc).toEqual(['alpha-node', 'beta-node', 'gamma-node']);
      expect(t5_10.desc).toEqual(['gamma-node', 'beta-node', 'alpha-node']);
      expect(t5_10.selectedVisible).toBe(true);
      expect(t5_10.docScrollW).toBeLessThanOrEqual(375);

      // T5-14: Toast limit={4} hides data-limited + inert toasts and keeps visible toasts dismissible
      const t5_14 = res.t5_14 as {
        before: {
          totalCount: number;
          visibleCount: number;
          allNonInert: boolean;
          allTopNonNegative: boolean;
          visibleTitles: string[];
        };
        after: {
          totalCount: number;
          visibleCount: number;
          allNonInert: boolean;
          visibleTitles: string[];
        };
      };
      expect(t5_14.before.totalCount).toBe(6);
      expect(t5_14.before.visibleCount).toBeGreaterThan(0);
      expect(t5_14.before.visibleCount).toBeLessThanOrEqual(4);
      expect(t5_14.before.allNonInert).toBe(true);
      expect(t5_14.before.allTopNonNegative).toBe(true);
      expect(t5_14.after.totalCount).toBe(5);
      expect(t5_14.after.visibleCount).toBeLessThanOrEqual(4);
      expect(t5_14.after.allNonInert).toBe(true);
      expect(t5_14.after.visibleTitles[0]).not.toBe(t5_14.before.visibleTitles[0]);

      // T5-15: Disabled Switch (& TabsTrigger) dim and show not-allowed cursor in normal mode
      const t5_15 = res.t5_15 as {
        before: {
          opacity: number;
          cursor: string;
          ariaCheckedBefore: string;
          labeledOpacity: number;
          labelOpacity: number;
          labelCursor: string;
          disTabOpacity: number;
        };
        ariaCheckedAfter: string;
      };
      expect(t5_15.before.opacity).toBeLessThan(0.6);
      expect(t5_15.before.opacity).toBeCloseTo(0.45, 2);
      expect(t5_15.before.cursor).toBe('not-allowed');
      expect(t5_15.before.ariaCheckedBefore).toBe('true');
      expect(t5_15.ariaCheckedAfter).toBe('true');
      expect(t5_15.before.labeledOpacity).toBeCloseTo(0.45, 2);
      expect(t5_15.before.labelOpacity).toBeCloseTo(0.45, 2);
      expect(t5_15.before.labelCursor).toBe('not-allowed');
      expect(t5_15.before.disTabOpacity).toBeCloseTo(0.45, 2);

      // T5-NEW-03: KineticSlider multi-move onScrub + NaN / 1e-7 / step<=0 / min>max edge cases
      const t5New03 = res.t5_new_03 as {
        scrubLog: string;
        edges: Record<
          'nan' | 'tiny' | 'zeroStep' | 'inverted',
          { min: string; max: string; now: string; text: string; readout: string }
        >;
      };
      const scrubNums = t5New03.scrubLog
        .split(',')
        .filter(Boolean)
        .map((s) => Number.parseFloat(s));
      expect(scrubNums.length).toBeGreaterThan(0);
      expect(scrubNums[scrubNums.length - 1]).toBeGreaterThan(75);
      expect(t5New03.edges.nan.now).toBe('0');
      expect(t5New03.edges.nan.readout).toBe('0');
      expect(t5New03.edges.tiny.now).toBe('5e-7');
      expect(t5New03.edges.tiny.readout).toBe('0.0000005');
      expect(Number.isFinite(Number(t5New03.edges.zeroStep.now))).toBe(true);
      expect(Number(t5New03.edges.zeroStep.now)).toBeGreaterThan(5);
      expect(t5New03.edges.zeroStep.readout).not.toContain('NaN');
      expect(t5New03.edges.inverted.min).toBe('100');
      expect(t5New03.edges.inverted.max).toBe('100');
      expect(t5New03.edges.inverted.now).toBe('100');
      expect(t5New03.edges.inverted.readout).toBe('100');

      // T5-R2-01: OpticalDustCanvas under prefers-reduced-motion: reduce redraws on accent/theme/intensity changes
      const t5R201 = res.t5_r2_01 as {
        consoleErrors: string[];
        pageErrors: string[];
        init: { draws: number; nonZero: number; blueDom: number; redDom: number; dataUrl: string };
        crimson: {
          draws: number;
          nonZero: number;
          blueDom: number;
          redDom: number;
          dataUrl: string;
        };
        light: { draws: number; nonZero: number; blueDom: number; redDom: number; dataUrl: string };
        intensity: {
          draws: number;
          nonZero: number;
          blueDom: number;
          redDom: number;
          dataUrl: string;
        };
      };
      expect(t5R201.consoleErrors).toEqual([]);
      expect(t5R201.pageErrors).toEqual([]);
      expect(t5R201.init.nonZero).toBeGreaterThan(0);
      expect(t5R201.init.blueDom).toBeGreaterThan(t5R201.init.redDom);
      expect(t5R201.crimson.draws).toBeGreaterThan(0);
      expect(t5R201.crimson.redDom).toBeGreaterThan(t5R201.crimson.blueDom);
      expect(t5R201.crimson.dataUrl).not.toBe(t5R201.init.dataUrl);
      expect(t5R201.light.draws).toBeGreaterThan(0);
      expect(t5R201.light.dataUrl).not.toBe(t5R201.crimson.dataUrl);
      expect(t5R201.intensity.draws).toBeGreaterThan(0);
      expect(t5R201.intensity.dataUrl).not.toBe(t5R201.light.dataUrl);

      // T5-R2-02: Synthetic PointerEvent (pointerId=999) on LiquidGlassLens & OpticalTelemetryCard
      const t5R202 = res.t5_r2_02 as {
        lens: {
          errorsDelta: number;
          draggingDuring: string | null;
          transformDuring: string;
          upDispatched: boolean;
          draggingAfter: string | null;
          textAfter: string;
        };
        telemetry: {
          errorsDelta: number;
          state: { beforeNow: string; downNow: string; moveNow: string };
        };
      };
      expect(t5R202.lens.errorsDelta).toBe(0);
      expect(t5R202.lens.draggingDuring).toBe('true');
      expect(t5R202.lens.transformDuring).toContain('translate3d(');
      expect(t5R202.lens.upDispatched).toBe(true);
      expect(t5R202.lens.draggingAfter).toBeNull();
      expect(t5R202.lens.textAfter).toContain('Liquid Lens');
      expect(t5R202.telemetry.errorsDelta).toBe(0);
      expect(t5R202.telemetry.state.beforeNow).toBe('282');
      expect(Number(t5R202.telemetry.state.downNow)).toBeLessThan(150);
      expect(Number(t5R202.telemetry.state.moveNow)).toBeGreaterThan(
        Number(t5R202.telemetry.state.downNow),
      );
    } finally {
      if (srv) await srv.close().catch(() => {});
      rmSync(scratch, { recursive: true, force: true });
    }
  }, 240_000);
});
