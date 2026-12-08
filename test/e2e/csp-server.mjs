import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const STRICT_CSP_HEADER =
  "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; " +
  "img-src 'self' data:; connect-src 'self'; base-uri 'none'; " +
  "form-action 'none'; frame-ancestors 'none'";

export const DOCS_CSP_HEADER =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; " +
  "img-src 'self' data:; connect-src 'self'; base-uri 'none'; " +
  "form-action 'none'; frame-ancestors 'none'";

export const BENCHMARK_CSP_HEADER =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; " +
  "img-src 'self' data:; connect-src 'self'; base-uri 'none'; " +
  "form-action 'none'; frame-ancestors 'none'";

const VALID_CSP_MODES = new Set(['strict', 'docs', 'benchmark', 'none']);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.ts': 'text/plain; charset=utf-8',
  '.tsx': 'text/plain; charset=utf-8',
  '.jsx': 'text/plain; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.webmanifest': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const ASSET_EXTENSION_RE =
  /\.(json|css|js|mjs|ts|tsx|jsx|woff2|woff|ttf|otf|svg|png|jpg|jpeg|webp|ico|html|webmanifest|txt|md|map|xml)$/i;

function securityHeaders(contentType, cspMode = 'strict', extraHeaders = {}) {
  const headers = {
    'Content-Type': contentType,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  };
  if (cspMode === 'strict') {
    headers['Content-Security-Policy'] = STRICT_CSP_HEADER;
  } else if (cspMode === 'docs') {
    headers['Content-Security-Policy'] = DOCS_CSP_HEADER;
  } else if (cspMode === 'benchmark') {
    headers['Content-Security-Policy'] = BENCHMARK_CSP_HEADER;
  }
  return headers;
}

function sendStatus(res, status, message, cspMode = 'strict', extraHeaders = {}) {
  res.writeHead(status, securityHeaders('text/plain; charset=utf-8', cspMode, extraHeaders));
  res.end(message);
}

function hasRawTraversalSegment(rawUrl) {
  const rawPath = String(rawUrl ?? '/').split(/[?#]/)[0] ?? '/';
  for (const seg of rawPath.split('/')) {
    if (seg === '..') return true;
    try {
      if (decodeURIComponent(seg) === '..') return true;
    } catch {
      // Malformed escape sequences are handled by the 400 Bad Request check below.
    }
  }
  return false;
}

function isSubpath(rootAbs, targetAbs) {
  return targetAbs === rootAbs || targetAbs.startsWith(`${rootAbs}${path.sep}`);
}

function resolveRealSubpath(rootReal, filePath) {
  try {
    const realTarget = fs.realpathSync(filePath);
    return isSubpath(rootReal, realTarget) ? realTarget : null;
  } catch {
    return null;
  }
}

function resolveCandidate(rootAbs, rootReal, relPath) {
  const candidate = path.resolve(rootAbs, `.${relPath}`);
  if (!isSubpath(rootAbs, candidate)) {
    return { forbidden: true, filePath: null };
  }
  try {
    const stat = fs.lstatSync(candidate);
    if (stat.isSymbolicLink()) {
      const realTarget = resolveRealSubpath(rootReal, candidate);
      if (!realTarget) {
        return { forbidden: true, filePath: null };
      }
      const targetStat = fs.statSync(realTarget);
      if (targetStat.isFile()) {
        return { forbidden: false, filePath: realTarget };
      }
      if (targetStat.isDirectory()) {
        const indexFile = path.join(realTarget, 'index.html');
        if (fs.existsSync(indexFile)) {
          const realIndex = resolveRealSubpath(rootReal, indexFile);
          if (!realIndex) return { forbidden: true, filePath: null };
          if (fs.statSync(realIndex).isFile()) {
            return { forbidden: false, filePath: realIndex };
          }
        }
      }
      return { forbidden: false, filePath: null };
    }
    if (stat.isFile()) {
      const realFile = resolveRealSubpath(rootReal, candidate);
      if (!realFile) return { forbidden: true, filePath: null };
      return { forbidden: false, filePath: realFile };
    }
    if (stat.isDirectory()) {
      const indexFile = path.join(candidate, 'index.html');
      if (fs.existsSync(indexFile)) {
        const realIndex = resolveRealSubpath(rootReal, indexFile);
        if (!realIndex) return { forbidden: true, filePath: null };
        if (fs.statSync(realIndex).isFile()) {
          return { forbidden: false, filePath: realIndex };
        }
      }
    }
  } catch {
    // Fall through when missing
  }
  return { forbidden: false, filePath: null };
}

export async function startCspServer({
  rootDir,
  spaFallback = true,
  cspMode = 'strict',
  benchmarkRouteCsp = false,
  host = '127.0.0.1',
  port = 0,
  mounts = [],
} = {}) {
  if (!rootDir) {
    throw new Error('startCspServer requires rootDir');
  }
  if (!VALID_CSP_MODES.has(cspMode)) {
    throw new Error(`Invalid cspMode "${cspMode}". Expected: strict | docs | benchmark | none`);
  }
  const rootAbs = path.resolve(rootDir);
  const rootReal = fs.existsSync(rootAbs) ? fs.realpathSync(rootAbs) : rootAbs;
  const resolvedMounts = mounts.map((m) => {
    const dirAbs = path.resolve(m.dir);
    return {
      prefix: m.prefix.endsWith('/') ? m.prefix.slice(0, -1) : m.prefix,
      dirAbs,
      dirReal: fs.existsSync(dirAbs) ? fs.realpathSync(dirAbs) : dirAbs,
    };
  });

  const server = http.createServer((req, res) => {
    const method = req.method ?? 'GET';
    if (method !== 'GET' && method !== 'HEAD') {
      sendStatus(res, 405, 'Method Not Allowed', cspMode, { Allow: 'GET, HEAD' });
      return;
    }

    if (hasRawTraversalSegment(req.url)) {
      sendStatus(res, 403, 'Forbidden', cspMode);
      return;
    }

    let pathname = '/';
    try {
      const parsed = new URL(req.url ?? '/', 'http://127.0.0.1');
      pathname = decodeURIComponent(parsed.pathname);
    } catch {
      sendStatus(res, 400, 'Bad Request', cspMode);
      return;
    }

    if (pathname.includes('\0')) {
      sendStatus(res, 403, 'Forbidden', cspMode);
      return;
    }

    const isRegistryRoute = pathname === '/r' || pathname.startsWith('/r/');
    if (isRegistryRoute && pathname !== '/r' && !pathname.endsWith('.json')) {
      sendStatus(res, 404, 'Not Found', cspMode);
      return;
    }

    for (const mount of resolvedMounts) {
      if (pathname === mount.prefix || pathname.startsWith(`${mount.prefix}/`)) {
        const subPath = pathname.slice(mount.prefix.length) || '/';
        const hit = resolveCandidate(mount.dirAbs, mount.dirReal, subPath);
        if (hit.forbidden) {
          sendStatus(res, 403, 'Forbidden', cspMode);
          return;
        }
        if (hit.filePath) {
          const ext = path.extname(hit.filePath).toLowerCase();
          const mime = MIME_TYPES[ext] ?? 'application/octet-stream';
          const body = fs.readFileSync(hit.filePath);
          res.writeHead(200, securityHeaders(mime, cspMode));
          res.end(method === 'HEAD' ? undefined : body);
          return;
        }
        sendStatus(res, 404, 'Not Found', cspMode);
        return;
      }
    }

    let resolved = resolveCandidate(rootAbs, rootReal, pathname);
    if (resolved.forbidden) {
      sendStatus(res, 403, 'Forbidden', cspMode);
      return;
    }

    if (!resolved.filePath) {
      const isAssetExtension = ASSET_EXTENSION_RE.test(pathname);
      if (isRegistryRoute || isAssetExtension || !spaFallback) {
        sendStatus(res, 404, 'Not Found', cspMode);
        return;
      }
      const fallbackFile = path.join(rootAbs, 'index.html');
      if (fs.existsSync(fallbackFile)) {
        const realFallback = resolveRealSubpath(rootReal, fallbackFile);
        if (!realFallback) {
          sendStatus(res, 403, 'Forbidden', cspMode);
          return;
        }
        if (fs.statSync(realFallback).isFile()) {
          resolved = { forbidden: false, filePath: realFallback };
        } else {
          sendStatus(res, 404, 'Not Found', cspMode);
          return;
        }
      } else {
        sendStatus(res, 404, 'Not Found', cspMode);
        return;
      }
    }

    const ext = path.extname(resolved.filePath).toLowerCase();
    const mime = MIME_TYPES[ext] ?? 'application/octet-stream';
    const isBenchmarkHtml =
      benchmarkRouteCsp &&
      cspMode === 'strict' &&
      (pathname === '/benchmark' || pathname.startsWith('/benchmark/')) &&
      ext === '.html';
    const effectiveCspMode = isBenchmarkHtml ? 'benchmark' : cspMode;
    const body = fs.readFileSync(resolved.filePath);
    res.writeHead(200, securityHeaders(mime, effectiveCspMode));
    res.end(method === 'HEAD' ? undefined : body);
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      server.off('error', reject);
      resolve();
    });
  });

  const addr = server.address();
  const boundPort = typeof addr === 'object' && addr ? addr.port : port;
  const url = `http://${host}:${boundPort}`;

  return {
    server,
    url,
    port: boundPort,
    cspMode,
    benchmarkRouteCsp,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

const invokedDirectly =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (invokedDirectly) {
  const args = process.argv.slice(2);
  let rootDir = '';
  let port = 0;
  let spaFallback = true;
  let cspMode = 'strict';
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--root' && args[i + 1]) {
      rootDir = args[i + 1];
      i += 1;
    } else if (args[i] === '--port' && args[i + 1]) {
      port = Number(args[i + 1]);
      i += 1;
    } else if (args[i] === '--csp-mode' && args[i + 1]) {
      cspMode = args[i + 1];
      i += 1;
    } else if (args[i] === '--no-spa') {
      spaFallback = false;
    }
  }
  if (!rootDir) {
    console.error(
      'Usage: node test/e2e/csp-server.mjs --root <dir> [--port <n>] [--csp-mode strict|docs|none] [--no-spa]',
    );
    process.exit(2);
  }
  const srv = await startCspServer({ rootDir, port, spaFallback, cspMode });
  console.log(`CSP server (${cspMode}) listening on ${srv.url}`);
  const shutdown = async () => {
    await srv.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
