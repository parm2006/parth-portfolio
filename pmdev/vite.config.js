import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __dirname = dirname(fileURLToPath(import.meta.url));

function briefCleanUrl() {
  const rewrite = (req, _res, next) => {
    if (req.url) {
      const qIdx = req.url.indexOf('?');
      const pathname = qIdx === -1 ? req.url : req.url.slice(0, qIdx);
      const query = qIdx === -1 ? '' : req.url.slice(qIdx);
      if (pathname === '/brief' || pathname === '/brief/') {
        req.url = `/brief/index.html${query}`;
      } else if (pathname === '/resume' || pathname === '/resume/') {
        req.url = `/resume/index.html${query}`;
      }
    }
    next();
  };
  return {
    name: 'brief-clean-url',
    configureServer(server) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite);
    },
  };
}

export default defineConfig({
  plugins: [briefCleanUrl()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        brief: resolve(__dirname, 'brief/index.html'),
        resume: resolve(__dirname, 'resume/index.html'),
      },
    },
  },
});
