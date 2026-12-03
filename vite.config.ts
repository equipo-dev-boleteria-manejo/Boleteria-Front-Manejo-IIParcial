// vite.config.ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    // Abre http://localhost:5173 directamente en la portada pública.
    open: true,
  },
  build: {
    chunkSizeWarningLimit: 1000,
  }
})