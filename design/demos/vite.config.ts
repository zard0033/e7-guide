import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': '/src' } },
  server: { port: 5178 },
  preview: { port: 5179 },
  // 樣張刻意不拆塊（同正式站計畫 3.1）；React＋Motion＋Base UI＋cmdk＋內容 JSON 約 620 KB
  build: { chunkSizeWarningLimit: 900 },
})
