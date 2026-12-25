import { defineConfig } from 'vite'
export default defineConfig({
  base: process.env.VITE_BASE || './',
  build: { rollupOptions: { output: { manualChunks: { three: ['three'] } } } },
})
