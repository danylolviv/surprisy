import { defineConfig } from 'vite';

export default defineConfig({
  base: '/surprisy/',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
});
