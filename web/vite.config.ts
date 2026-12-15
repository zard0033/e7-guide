import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { e7Content, singleChunk } from './vite-content.ts';

const WEB = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(WEB, '..');

export default defineConfig({
  root: WEB,
  base: '/e7-guide/', // GitHub Pages 的子路徑；資產路徑一律從 import.meta.env.BASE_URL 組（D6）
  plugins: [
    react(),
    tailwindcss(),
    e7Content({ contentDir: path.join(ROOT, 'content'), iconsDir: path.join(WEB, 'public', 'assets', 'icons') }),
    singleChunk(),
  ],
  resolve: {
    alias: {
      '@': path.join(WEB, 'src'),
      // cmdk 整包引入、但這個站從不畫的 Radix dialog 換成替身（理由見替身檔頭）
      '@radix-ui/react-dialog': path.join(WEB, 'src', 'search', 'radix-dialog-stub.ts'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // 程式碼不拆塊（計畫 3.1）：React、Base UI、Motion 都在同一個 JS 檔；內容另外是一個 JSON 檔（vite-content.ts）
    chunkSizeWarningLimit: 1000,
    // 3.9：圖片、字型一律是獨立檔案，再小也不內嵌成 base64
    assetsInlineLimit: 0,
  },
  server: { port: 5180 },
  preview: { port: 4179, strictPort: true },
});
