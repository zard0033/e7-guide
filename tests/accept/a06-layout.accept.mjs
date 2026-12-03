// A6：WebKit 在手機寬度 440px（計畫 1.3 實測的手機設計寬度）與 375px（更窄手機的防線）、Chromium 在 1280px 與 1920px：
// 每一章、每一步、搜尋面板開啟、角色篩選開啟這幾種狀態都沒有橫向溢出；輸入框 ≥16px；沒有外部請求；沒有 404。
// 1920＋15px 捲軸在 a06-scrollbar.accept.mjs。
import { layoutSuite } from './a06-shared.mjs';

for (const size of [
  { name: '440', width: 440, height: 956, browser: 'webkit' },
  { name: '375', width: 375, height: 812, browser: 'webkit' },
  { name: '1280', width: 1280, height: 900, browser: 'chromium' },
  { name: '1920', width: 1920, height: 1080, browser: 'chromium' },
]) layoutSuite(size);
