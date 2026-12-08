import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { Connect, Plugin } from 'vite';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const registryDistR = path.resolve(__dirname, '../../packages/registry/dist/r');
const registrySrc = path.resolve(__dirname, '../../packages/registry/src');
const showcaseDistR = path.resolve(__dirname, 'dist/r');

const STRICT_CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

const BENCHMARK_CSP =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

// Vite dev mode requires inline React Refresh preamble, HMR <style> tags, and HMR WebSocket.
// Production builds and `vite preview` continue enforcing STRICT_CSP (`script-src 'self'; style-src 'self'`).
const DEV_CSP =
  "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self' ws: wss:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

const ASSET_EXTENSION_RE =
  /\.(json|css|js|mjs|ts|tsx|jsx|woff2?|ttf|otf|svg|png|jpe?g|webp|ico|map|html|txt|xml)$/i;

const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy': STRICT_CSP,
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
};

const DEV_SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy': DEV_CSP,
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
};

function createRegistryAndRoutingMiddleware(
  getRegistryDir: () => string,
  { isPreview = false }: { isPreview?: boolean } = {},
): Connect.NextHandleFunction {
  return (req, res, next) => {
    const method = (req.method ?? 'GET').toUpperCase();
    const rawUrl = req.url ?? '/';
    let pathname: string;
    try {
      pathname = decodeURIComponent(rawUrl.split('?')[0] || '/');
    } catch {
      res.writeHead(400, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Bad Request');
      return;
    }

    if (pathname === '/r' || pathname.startsWith('/r/')) {
      if (method !== 'GET' && method !== 'HEAD') {
        res.writeHead(405, {
          ...SECURITY_HEADERS,
          Allow: 'GET, HEAD',
          'Content-Type': 'text/plain; charset=utf-8',
        });
        res.end('Method Not Allowed');
        return;
      }
      const dir = getRegistryDir();
      const rel = pathname.replace(/^\/r\/?/, '');
      if (!rel?.endsWith('.json') || rel.includes('..')) {
        res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      const target = path.resolve(dir, rel);
      const prefix = dir.endsWith(path.sep) ? dir : dir + path.sep;
      if (!target.startsWith(prefix) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
        res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      const body = fs.readFileSync(target);
      res.writeHead(200, {
        ...SECURITY_HEADERS,
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': String(body.byteLength),
      });
      res.end(method === 'HEAD' ? undefined : body);
      return;
    }

    if (isPreview && method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, {
        ...SECURITY_HEADERS,
        Allow: 'GET, HEAD',
        'Content-Type': 'text/plain; charset=utf-8',
      });
      res.end('Method Not Allowed');
      return;
    }

    // In Vite dev mode, skip virtual/source asset prefixes; in preview mode, validate dist/assets/* too.
    const isDevInternal =
      !isPreview &&
      (pathname.startsWith('/src/') ||
        pathname.startsWith('/@') ||
        pathname.startsWith('/node_modules/') ||
        pathname.startsWith('/assets/'));

    // Strict 404 for unknown asset paths (never mask missing assets with SPA fallback)
    if (ASSET_EXTENSION_RE.test(pathname) && !isDevInternal) {
      const rel = pathname.replace(/^\/+/, '');
      if (rel.includes('..')) {
        res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }

      const distRoot = path.resolve(__dirname, 'dist');
      const distPrefix = distRoot.endsWith(path.sep) ? distRoot : distRoot + path.sep;
      const distCandidate = path.resolve(distRoot, rel);
      const hasDistFile =
        distCandidate.startsWith(distPrefix) &&
        fs.existsSync(distCandidate) &&
        fs.statSync(distCandidate).isFile();

      let hasPublicFile = false;
      if (!isPreview) {
        const publicRoot = path.resolve(__dirname, 'public');
        const publicPrefix = publicRoot.endsWith(path.sep) ? publicRoot : publicRoot + path.sep;
        const publicCandidate = path.resolve(publicRoot, rel);
        hasPublicFile =
          publicCandidate.startsWith(publicPrefix) &&
          fs.existsSync(publicCandidate) &&
          fs.statSync(publicCandidate).isFile();
      }

      if (!hasDistFile && !hasPublicFile) {
        res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
    }

    if (pathname === '/benchmark' || pathname.startsWith('/benchmark/')) {
      if (isPreview) {
        const indexHtml = path.resolve(__dirname, 'dist/index.html');
        if (fs.existsSync(indexHtml)) {
          const html = fs.readFileSync(indexHtml);
          res.writeHead(200, {
            ...SECURITY_HEADERS,
            'Content-Security-Policy': BENCHMARK_CSP,
            'Content-Type': 'text/html; charset=utf-8',
            'Content-Length': String(html.byteLength),
          });
          res.end(method === 'HEAD' ? undefined : html);
          return;
        }
      } else {
        res.setHeader('Content-Security-Policy', DEV_CSP);
      }
    }

    next();
  };
}

const indexCssPath = path.resolve(__dirname, 'src/index.css');

function openlinkosRegistryPlugin(): Plugin {
  return {
    name: 'openlinkos-showcase-registry',
    enforce: 'pre',
    load(id) {
      const cleanId = id.split('?')[0];
      if (cleanId === indexCssPath) {
        const css = fs.readFileSync(indexCssPath, 'utf8');
        return `${css}\n@source "../../../packages/registry/src";\n`;
      }
      return null;
    },
    configureServer(server) {
      server.middlewares.use(
        createRegistryAndRoutingMiddleware(() => registryDistR, { isPreview: false }),
      );
    },
    configurePreviewServer(server) {
      server.middlewares.use(
        createRegistryAndRoutingMiddleware(
          () => (fs.existsSync(showcaseDistR) ? showcaseDistR : registryDistR),
          { isPreview: true },
        ),
      );
    },
    closeBundle() {
      if (!fs.existsSync(registryDistR)) {
        throw new Error(
          `Missing built registry output at ${registryDistR}. Run "pnpm --filter @openlinkos/tact-registry build" first.`,
        );
      }
      fs.rmSync(showcaseDistR, { recursive: true, force: true });
      fs.mkdirSync(showcaseDistR, { recursive: true });
      for (const entry of fs.readdirSync(registryDistR)) {
        if (!entry.endsWith('.json')) continue;
        fs.copyFileSync(path.join(registryDistR, entry), path.join(showcaseDistR, entry));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), openlinkosRegistryPlugin(), tailwindcss()],
  resolve: {
    alias: [
      {
        find: /^@\/components\/ui\/(.*)$/,
        replacement: `${registrySrc}/components/ui/$1`,
      },
      {
        find: /^@\/lib\/(utils|theme-bridge|use-pointer-light)$/,
        replacement: `${registrySrc}/lib/$1`,
      },
      {
        find: /^@\/styles\/openlinkos\.css$/,
        replacement: `${registrySrc}/styles/openlinkos.css`,
      },
      {
        find: '@',
        replacement: path.resolve(__dirname, 'src'),
      },
    ],
  },
  server: {
    headers: DEV_SECURITY_HEADERS,
  },
  preview: {
    headers: SECURITY_HEADERS,
  },
});
