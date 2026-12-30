import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (!normalized.includes('/node_modules/')) {
            return undefined;
          }
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(normalized)) {
            return 'react-vendor';
          }
          if (/\/node_modules\/(motion|motion-dom|motion-utils|framer-motion)\//.test(normalized)) {
            return 'motion-vendor';
          }
          if (/\/node_modules\/(gsap|lenis)\//.test(normalized)) {
            return 'animation-vendor';
          }
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
