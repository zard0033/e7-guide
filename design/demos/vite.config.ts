import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { e7Content } from '../../web/vite-content.ts'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '../..')
const WEB_SRC = path.join(ROOT, 'web', 'src')
const ICONS = path.join(ROOT, 'web', 'public', 'assets', 'icons')

/** `@/` 依匯入者決定：web/src 裡的檔案（D、E 方向沿用的正式站元件）指到 web/src，其餘指到樣張的 src */
function atAlias(): Plugin {
  return {
    name: 'e7-demo-at-alias',
    enforce: 'pre',
    async resolveId(source, importer) {
      if (!source.startsWith('@/')) return null
      const fromWeb = importer && path.normalize(importer).startsWith(WEB_SRC)
      const base = fromWeb ? WEB_SRC : path.join(HERE, 'src')
      return this.resolve(path.join(base, source.slice(2)), importer, { skipSelf: true })
    },
  }
}

/** 開發時把正式站的圖示（web/public/assets/icons）掛在 /assets/icons，不複製檔案 */
function webIcons(): Plugin {
  return {
    name: 'e7-demo-web-icons',
    configureServer(server) {
      server.middlewares.use('/assets/icons', (req, res, next) => {
        const rel = decodeURIComponent((req.url ?? '/').split('?')[0])
        const file = path.join(ICONS, rel)
        if (!file.startsWith(ICONS) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return next()
        res.setHeader('Content-Type', file.endsWith('.webp') ? 'image/webp' : file.endsWith('.png') ? 'image/png' : 'application/octet-stream')
        fs.createReadStream(file).pipe(res)
      })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [atAlias(), react(), tailwindcss(), e7Content({ contentDir: path.join(ROOT, 'content'), iconsDir: ICONS }), webIcons()],
  server: { port: 5178, fs: { allow: [ROOT] } },
  preview: { port: 5179 },
  // 樣張刻意不拆塊（同正式站計畫 3.1）；React＋Motion＋Base UI＋cmdk＋內容 JSON 約 620 KB
  build: { chunkSizeWarningLimit: 900 },
})
