import { defineConfig } from 'vite';

// The original Claude Design prototype, kept as the visual reference for the port.
// Run with `npm run prototype` (serves prototype/ with the shared public/ folder).
export default defineConfig({
  root: __dirname,
  publicDir: '../public',
  server: { port: 5173, strictPort: true },
  build: {
    outDir: '../.prototype-dist',
    emptyOutDir: true,
    assetsDir: '_app',
  },
});
