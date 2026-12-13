import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// BASE_URL нужен для деплоя в подкаталог (GitHub Pages: /924opgdo/),
// локально и на Netlify/Vercel база остаётся '/'
const base = process.env.BASE_URL ?? '/'

export default defineConfig({
  base,
  assetsInclude: ['**/*.glb'],
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: true,
  },
  build: {
    rollupOptions: {
      output: {
        // разделяем вендоров, чтобы первый экран грузился быстрее
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion'],
        },
      },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: true,
  },
})
