import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __dirname = dirname(fileURLToPath(import.meta.url));

function routeRewrites() {
  const rewrite = (isPreview) => (req, res, next) => {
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
      } else if (pathname === '/blog' || pathname === '/blog/') {
        req.url = `/blog/index.html${query}`;
      } else if (pathname === '/conduit-phone' || pathname === '/conduit-phone/') {
        req.url = `/conduit-phone/index.html${query}`;
      } else if (pathname === '/conduit-portal' || pathname === '/conduit-portal/') {
        req.url = `/conduit-portal.html${query}`;
      } else if (pathname === '/404' || pathname === '/404/') {
        req.url = `/404.html${query}`;
      } else if (
        isPreview &&
        pathname !== '/' &&
        pathname !== '/index.html' &&
        !pathname.includes('.') &&
        !pathname.startsWith('/assets/') &&
        !pathname.startsWith('/mediapipe/')
      ) {
        req.url = `/404.html${query}`;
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
        blog: resolve(__dirname, 'blog/index.html'),
        'conduit-phone': resolve(__dirname, 'conduit-phone/index.html'),
        '404': resolve(__dirname, '404.html'),
      },
    },
  },
});
