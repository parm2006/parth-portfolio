import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __dirname = dirname(fileURLToPath(import.meta.url));

function resumeCleanUrl() {
  const rewrite = (req, res, next) => {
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
      }
    }
    next();
  };
  return {
    name: 'resume-clean-url',
    configureServer(server) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite);
    },
  };
}

export default defineConfig({
  plugins: [resumeCleanUrl()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        resume: resolve(__dirname, 'resume/index.html'),
      },
    },
  },
});
