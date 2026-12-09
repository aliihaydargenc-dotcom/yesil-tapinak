import { defineConfig } from 'vite'
import { pwaBuild } from './tools/pwa-build.mjs'

export default defineConfig({
  base: './',
  plugins: [pwaBuild()],
  build: {
    chunkSizeWarningLimit: 1600,
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/phaser')) return 'phaser-vendor'
        }
      }
    }
  }
})
