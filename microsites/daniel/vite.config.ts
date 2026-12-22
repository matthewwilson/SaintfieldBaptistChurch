import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'microsites/daniel',
  base: '/daniel/',
  plugins: [react()],
  publicDir: 'public',
  build: {
    outDir: '../../public/daniel',
    emptyOutDir: true,
    assetsDir: 'release',
    rollupOptions: {
      output: {
        entryFileNames: 'release/[name]-[hash].js',
        chunkFileNames: 'release/[name]-[hash].js',
        assetFileNames: 'release/[name]-[hash][extname]',
      },
    },
  },
});
