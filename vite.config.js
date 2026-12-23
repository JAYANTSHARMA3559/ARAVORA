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
        journal: resolve(process.cwd(), 'journal/index.html'),
        bestMandirStone: resolve(process.cwd(), 'journal/best-marble-for-home-mandir/index.html'),
        makranaVsBanswara: resolve(process.cwd(), 'journal/makrana-marble-vs-banswara-marble/index.html'),
        cleanMarbleTemple: resolve(process.cwd(), 'journal/how-to-clean-white-marble-temple/index.html'),
        smallPoojaRooms: resolve(process.cwd(), 'journal/pooja-room-designs-small-apartments/index.html'),
        vastuMandir: resolve(process.cwd(), 'journal/mandir-placement-home-vastu/index.html'),
        careMarbleDecor: resolve(process.cwd(), 'journal/how-to-care-for-marble-decor/index.html'),
        shipMandir: resolve(process.cwd(), 'journal/shipping-marble-mandir-from-india/index.html'),
        customMarbleDesign: resolve(process.cwd(), 'journal/custom-marble-design/index.html'),
        marbleSculpturesDecor: resolve(process.cwd(), 'journal/marble-sculptures-decorative-objects/index.html'),
        marbleCandleHolders: resolve(process.cwd(), 'journal/marble-candle-holders/index.html'),
        test: resolve(process.cwd(), 'test.html'),
      },
    },
  },
});
