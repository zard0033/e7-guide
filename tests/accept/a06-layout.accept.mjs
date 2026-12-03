// A6：WebKit 在手機寬度 440px（計畫 1.3 實測的手機設計寬度）與 375px（更窄手機的防線）、Chromium 在 1280px 與 1920px
// （另加 15px 捲軸）：每一章、每一步、搜尋面板開啟、角色篩選開啟這幾種狀態都沒有橫向溢出；輸入框 ≥16px；沒有外部請求；沒有 404。
import { expect, test } from '@playwright/test';
import { open, readContent } from './helpers.mjs';

const CHAPTERS = readContent('site.json').chapters;
const STEPS = ['ch-roster', 'ch-teams', 'ch-wardrobe'];
const SIZES = [
  { name: '440', width: 440, height: 956, browser: 'webkit' },
  { name: '375', width: 375, height: 812, browser: 'webkit' },
  { name: '1280', width: 1280, height: 900, browser: 'chromium' },
  { name: '1920', width: 1920, height: 1080, browser: 'chromium' },
  { name: '1920+捲軸', width: 1920, height: 1080, browser: 'chromium', scrollbar: true },
];

/** 站內的來源：和 playwright.config.mjs 一樣，E7_ACCEPT_PORT 沒設時是 4179 */
const ORIGIN = `http://127.0.0.1:${process.env.E7_ACCEPT_PORT ?? 4179}`;

/** 監看外部請求與 404（watch 在開頁之前呼叫，page.url() 還是 about:blank，所以來源取自設定） */
function watch(page) {
  const bad = [];
  page.on('request', r => {
    const u = r.url();
    if (!u.startsWith('data:') && !u.startsWith('blob:') && !u.startsWith(ORIGIN + '/')) bad.push('外部請求 ' + u);
  });
  page.on('response', r => { if (r.status() === 404) bad.push('404 ' + r.url()); });
  return bad;
}

async function check(page, bad, label) {
  const r = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
    small: [...document.querySelectorAll('input, select, textarea')]
      .filter(el => el.type !== 'checkbox' && el.type !== 'radio' && el.getClientRects().length && parseFloat(getComputedStyle(el).fontSize) < 16)
      .map(el => el.outerHTML.slice(0, 80)),
  }));
  expect(r.sw, `${label}：橫向溢出`).toBeLessThanOrEqual(r.cw);
  expect(r.small, `${label}：輸入框小於 16px`).toEqual([]);
  expect(bad, `${label}：外部請求或 404`).toEqual([]);
}

for (const size of SIZES) {
  const tag = size.browser === 'webkit' ? ' @webkit' : '';
  test.describe(`A6 ${size.name}`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });
    test.beforeEach(async ({ page, browserName }) => {
      expect(browserName).toBe(size.browser);
      if (size.scrollbar) {
        await page.addInitScript(() => {
          const s = document.createElement('style');
          s.textContent = 'html { overflow-y: scroll } ::-webkit-scrollbar { width: 15px; height: 15px }';
          document.documentElement.append(s);
        });
      }
    });
    for (const id of [...CHAPTERS.filter(c => !STEPS.includes(c)), ...STEPS]) {
      test(`A6 ${size.name} #${id}${tag}`, async ({ page }) => {
        const bad = watch(page);
        await open(page, '#' + id);
        await expect(page.locator(`section#${id}`)).toBeAttached();
        await page.waitForLoadState('networkidle');
        await check(page, bad, id);
      });
    }
    test(`A6 ${size.name} 搜尋面板開啟${tag}`, async ({ page }) => {
      const bad = watch(page);
      await open(page);
      await page.keyboard.press('/');
      await page.locator('[data-search-input]').fill('斐妮');
      await expect(page.locator('[data-search-results][data-search-query="斐妮"]')).toBeAttached();
      await check(page, bad, '搜尋面板');
    });
    test(`A6 ${size.name} 角色篩選開啟${tag}`, async ({ page }) => {
      const bad = watch(page);
      await open(page, '#ch-roster');
      await page.locator('[data-roster-attr]').first().click();
      await check(page, bad, '角色篩選');
    });
  });
}
