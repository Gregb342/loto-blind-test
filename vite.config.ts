/// <reference types="vitest/config" />
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative base so the build works on GitHub Pages whatever the repository name.
  base: './',
  plugins: [svelte()],
  // The PDF chunk (pdf-lib + fontkit, ~1.1 MB) is loaded on demand only, at export time.
  build: { chunkSizeWarningLimit: 1200 },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
})
