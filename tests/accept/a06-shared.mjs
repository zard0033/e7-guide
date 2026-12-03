// A6 共用：a06-layout.accept.mjs（一般寬度）與 a06-scrollbar.accept.mjs（1920＋捲軸）都用這裡的 layoutSuite。
// 捲軸情境要改 Chromium 的啟動參數，Playwright 只准在測試檔頂層設 launchOptions，所以拆成兩個檔。
import { expect, test } from '@playwright/test';
import { open, presetStorage, readContent } from './helpers.mjs';

const CHAPTERS = readContent('site.json').chapters;
const STEPS = ['ch-roster', 'ch-teams', 'ch-wardrobe'];
export const SCROLLBAR = 15;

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

/** 捲軸情境的前提：捲軸真的佔掉寬度（搜尋面板開著時會鎖捲動、拿掉捲軸，所以要在開面板前量） */
async function expectScrollbar(page, size) {
  if (!size.scrollbar) return;
  const bar = await page.evaluate(() => innerWidth - document.documentElement.clientWidth);
  expect(bar, `捲軸沒有真的佔掉 ${SCROLLBAR}px`).toBe(SCROLLBAR);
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

export function layoutSuite(size) {
  const tag = size.browser === 'webkit' ? ' @webkit' : '';
  test.describe(`A6 ${size.name}`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });
    test.beforeEach(async ({ page, browserName }) => {
      expect(browserName).toBe(size.browser);
      if (size.scrollbar) {
        // 初始化腳本跑的時候 documentElement 還不存在，等 DOMContentLoaded 再插樣式
        await page.addInitScript(px => document.addEventListener('DOMContentLoaded', () => {
          const s = document.createElement('style');
          s.textContent = `html { overflow-y: scroll } ::-webkit-scrollbar { width: ${px}px; height: ${px}px }`;
          document.head.append(s);
        }), SCROLLBAR);
      }
    });
    for (const id of [...CHAPTERS.filter(c => !STEPS.includes(c)), ...STEPS]) {
      test(`A6 ${size.name} #${id}${tag}`, async ({ page }) => {
        const bad = watch(page);
        await open(page, '#' + id);
        await expect(page.locator(`section#${id}`)).toBeAttached();
        await page.waitForLoadState('networkidle');
        await expectScrollbar(page, size);
        await check(page, bad, id);
      });
    }
    test(`A6 ${size.name} 首頁「現在」${tag}`, async ({ page }) => {
      const bad = watch(page);
      // 先記住別的分頁：#now 沒被認得的話會開到深淵，不會碰巧落在預設的首頁
      await presetStorage(page, { 'e7-guide-view': 'ch-abyss' });
      await open(page, '#now');
      await expect(page.locator('.home')).toBeVisible();
      await page.waitForLoadState('networkidle');
      await expectScrollbar(page, size);
      await check(page, bad, '首頁');
    });
    if (size.width < 1100) {
      test(`A6 ${size.name} 目錄抽屜開啟${tag}`, async ({ page }) => {
        const bad = watch(page);
        await open(page, '#ch-abyss');
        await page.locator('[data-rail-open]').click();
        await expect(page.locator('.drawer .h-rail')).toBeVisible();
        await check(page, bad, '目錄抽屜');
      });
    }
    test(`A6 ${size.name} 搜尋面板開啟${tag}`, async ({ page }) => {
      const bad = watch(page);
      await open(page);
      await expectScrollbar(page, size);
      await page.keyboard.press('/');
      await page.locator('[data-search-input]').fill('斐妮');
      await expect(page.locator('[data-search-results][data-search-query="斐妮"]')).toBeAttached();
      await check(page, bad, '搜尋面板');
    });
    test(`A6 ${size.name} 角色篩選開啟${tag}`, async ({ page }) => {
      const bad = watch(page);
      await open(page, '#ch-roster');
      await page.locator('[data-roster-attr]').first().click();
      await expectScrollbar(page, size);
      await check(page, bad, '角色篩選');
    });
  });
}
