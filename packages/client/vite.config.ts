import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const SERVIDOR = process.env.BI_SERVIDOR ?? 'http://localhost:3000';

export default defineConfig({
  plugins: [svelte()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/socket.io': { target: SERVIDOR, ws: true, changeOrigin: true },
      '/api': { target: SERVIDOR, changeOrigin: true },
    },
  },
  preview: { host: true, port: 4173 },
  build: { target: 'es2020', chunkSizeWarningLimit: 700 },
});
