import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  root: '.', // Root è la cartella corrente (client/)
  build: {
    outDir: '../dist', // Output nella root del progetto
    emptyOutDir: true,
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/r': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/k': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'), // Ora che root è '.', src è nella cartella corrente
    },
  },
});

