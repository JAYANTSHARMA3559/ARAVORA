import { defineConfig, loadEnv } from 'vite';
import { resolve } from 'node:path';
import { handleGenerateConcept, handleSubmitDesign } from './lib/http-helpers.js';

function casaShilpLocalApiPlugin() {
  return {
    name: 'casa-shilp-local-api',
    configureServer(server) {
      const env = { ...process.env, ...loadEnv(server.config.mode, process.cwd(), '') };
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0];
        if (url === '/api/generate-concept') return handleGenerateConcept(req, res, env);
        if (url === '/api/submit-design') return handleSubmitDesign(req, res, env);
        return next();
      });
    },
  };
}

export default defineConfig({
  plugins: [casaShilpLocalApiPlugin()],
  server: { host: '127.0.0.1', port: 4174, strictPort: true },
  preview: { host: '127.0.0.1', port: 4174, strictPort: true },
  build: {
    rollupOptions: {
      input: {
        main: resolve(process.cwd(), 'index.html'),
        homeDecor: resolve(process.cwd(), 'marble-home-decor/index.html'),
        homeAccessories: resolve(process.cwd(), 'marble-home-accessories/index.html'),
        homeMandirs: resolve(process.cwd(), 'marble-home-mandirs/index.html'),
        test: resolve(process.cwd(), 'test.html'),
      },
    },
  },
});
