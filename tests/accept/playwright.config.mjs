// 等價里程碑的驗收（docs/plan-react-migration.md 第 6 節 A1–A14）：npm run accept。
// webServer 先建置 web/ 再用 vite preview 開（base /e7-guide/），每次都重建，不沿用舊的伺服器。
// 測試檔是 tests/accept/*.accept.mjs（不叫 .test／.spec，vitest 的 npm test 不會撿到這些慢的瀏覽器測試）。
// 標 @webkit 的測試只在 WebKit 跑，其他只在 Chromium 跑。
// 幾個人同時跑時，各自設 E7_ACCEPT_PORT（例 4181）：建置輸出、埠、測試結果資料夾都分開，不互相蓋掉。
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CUSTOM = process.env.E7_ACCEPT_PORT;
const PORT = Number(CUSTOM ?? 4179);
if (!Number.isInteger(PORT) || PORT <= 1024) throw new Error(`E7_ACCEPT_PORT 不是可用的埠：${CUSTOM}`);
const DIST = CUSTOM ? `dist-accept-${PORT}` : 'dist'; // 相對於 web/（vite 的 root）
const SERVER = CUSTOM
  // vite 8 一個專案同時只准一個 build／preview（command lock）；各自的 outDir 與埠已分開，所以略過這道鎖
  ? `npx vite build --config web/vite.config.ts --outDir ${DIST} --bypass-lock && npx vite preview --config web/vite.config.ts --outDir ${DIST} --host 127.0.0.1 --port ${PORT} --strictPort --bypass-lock`
  : 'npm run build && npm run preview -- --host 127.0.0.1';
const VIEWPORT = { width: 1280, height: 900 };

export default defineConfig({
  testDir: '.',
  testMatch: '*.accept.mjs',
  outputDir: path.join(ROOT, 'test-results', CUSTOM ? `accept-${PORT}` : 'accept'),
  fullyParallel: true,
  workers: 4,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [['line']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}/e7-guide/`,
    locale: 'zh-TW',
    timezoneId: 'Asia/Taipei',
    serviceWorkers: 'block',
    actionTimeout: 10_000, // 還沒做的區塊找不到元素時早點失敗
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: VIEWPORT }, grepInvert: /@webkit/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: VIEWPORT }, grep: /@webkit/ },
  ],
  webServer: {
    command: SERVER,
    cwd: ROOT,
    url: `http://127.0.0.1:${PORT}/e7-guide/`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
