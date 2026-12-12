import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Static multi-page site. `npm run build` writes landing/dist, which Cloudflare Pages serves as is.
export default defineConfig({
  build: {
    sourcemap: false,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        privacy: resolve(__dirname, 'privacy/index.html'),
        terms: resolve(__dirname, 'terms/index.html'),
        support: resolve(__dirname, 'support/index.html'),
      },
    },
  },
});
