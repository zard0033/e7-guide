// 等價里程碑的驗收（docs/plan-react-migration.md 第 6 節 A1–A14）：npm run accept。
// webServer 先建置 web/ 再用 vite preview 開（base /e7-guide/），每次都重建，不沿用舊的伺服器。
// 測試檔是 tests/accept/*.accept.mjs（不叫 .test／.spec，vitest 的 npm test 不會撿到這些慢的瀏覽器測試）。
// 標 @webkit 的測試只在 WebKit 跑，其他只在 Chromium 跑。
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PORT = 4179;
const VIEWPORT = { width: 1280, height: 900 };

export default defineConfig({
  testDir: '.',
  testMatch: '*.accept.mjs',
  outputDir: path.join(ROOT, 'test-results', 'accept'),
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
    command: 'npm run build && npm run preview -- --host 127.0.0.1',
    cwd: ROOT,
    url: `http://127.0.0.1:${PORT}/e7-guide/`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
