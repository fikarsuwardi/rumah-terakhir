/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { host: true, port: 5176 },
  preview: { host: true, port: 4176 },
  build: {
    target: 'es2022',
    outDir: 'dist',
    // Bukan 'assets': cache browser yang rusak saat deploy 1.4.0 ada di alamat /assets/ (lihat CLAUDE.md).
    assetsDir: 'app',
    sourcemap: false,
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      // Phaser dipisah supaya kode game kecil dan cache browser lebih awet.
      output: { manualChunks: { phaser: ['phaser'] } },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
