import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve, dirname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST_DIR = resolve(__dirname, 'dist');

function distFileExists(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return false;
  }
  const candidate = resolve(DIST_DIR, `.${decoded}`);
  if (candidate !== DIST_DIR && !candidate.startsWith(DIST_DIR + sep)) {
    return false;
  }
  if (!existsSync(candidate)) return false;
  const st = statSync(candidate);
  if (st.isFile()) return true;
  if (st.isDirectory()) return existsSync(resolve(candidate, 'index.html'));
  return false;
}

const PREVIEW_SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://0.peerjs.com wss://0.peerjs.com; media-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
};

function applySecurityHeaders(res) {
  for (const [key, value] of Object.entries(PREVIEW_SECURITY_HEADERS)) {
    res.setHeader(key, value);
  }
}

function sendNotFound(res, next, req, query) {
  try {
    const html = readFileSync(resolve(__dirname, 'dist/404.html'), 'utf-8');
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(html);
  } catch {
    res.statusCode = 404;
    req.url = `/404.html${query}`;
    next();
  }
}

function routeRewrites() {
  const rewrite = (isPreview) => (req, res, next) => {
    if (isPreview) {
      applySecurityHeaders(res);
    }
    if (req.url) {
      const qIdx = req.url.indexOf('?');
      const pathname = qIdx === -1 ? req.url : req.url.slice(0, qIdx);
      const query = qIdx === -1 ? '' : req.url.slice(qIdx);

      if (pathname === '/brief' || pathname === '/brief/') {
        res.statusCode = 302;
        res.setHeader('Location', `/resume${query}`);
        res.end();
        return;
      }
      if (pathname === '/resume' || pathname === '/resume/') {
        req.url = `/resume/index.html${query}`;
      } else if (pathname === '/conduit-phone' || pathname === '/conduit-phone/') {
        if (isPreview) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        req.url = `/conduit-phone/index.html${query}`;
      } else if (pathname === '/conduit-portal' || pathname === '/conduit-portal/') {
        if (isPreview) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        req.url = `/conduit-portal.html${query}`;
      } else if (pathname === '/404' || pathname === '/404/') {
        if (isPreview) {
          sendNotFound(res, next, req, query);
          return;
        }
        req.url = `/404.html${query}`;
      } else if (
        isPreview &&
        pathname !== '/' &&
        pathname !== '/index.html' &&
        !distFileExists(pathname)
      ) {
        sendNotFound(res, next, req, query);
        return;
      }
    }
    next();
  };

  return {
    name: 'route-rewrites',
    configureServer(server) {
      server.middlewares.use(rewrite(false));
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite(true));
    },
  };
}

export default defineConfig({
  plugins: [routeRewrites()],
  build: {
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        resume: resolve(__dirname, 'resume/index.html'),
        'conduit-phone': resolve(__dirname, 'conduit-phone/index.html'),
        '404': resolve(__dirname, '404.html'),
      },
    },
  },
});
