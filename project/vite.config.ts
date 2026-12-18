import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // GitHub Pages serves the app under the repository's path, so every asset is addressed relative to the page.
  base: './',
  build: {
    rolldownOptions: {
      output: {
        // Libraries change far less often than the app, so they sit in their own files and stay cached across deploys.
        // All of them load at start, so index.html names every one and the offline worker keeps them all.
        advancedChunks: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/ },
            { name: 'telegram', test: /node_modules[\\/](@tma\.js|valibot|fp-ts)[\\/]/ },
            { name: 'query', test: /node_modules[\\/]@tanstack[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    restoreMocks: true,
  },
});
