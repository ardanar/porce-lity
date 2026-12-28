import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// two pages: the scrolling site and the standalone Studio
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        studio: resolve(import.meta.dirname, 'studio.html'),
      },
    },
  },
});
