// 驗收測試共用的東西，以及網站對測試承諾的 DOM 約定（第二波照這些約定做，選擇器只寫在這裡）。
//
// 外框（2026-12-03 改方向 F，web/src/shell/Frame.tsx、Rail.tsx）：
//   html[data-ready="1"]                第一次導覽完成（目標已捲到、外層已展開）
//   html[data-view="<view>"]            目前頁：章節 id、三步的章節 id，或首頁 now（導覽在抽屜裡沒掛上時也看得到）
//   .h-rail                              左側導覽（≥1100 是左欄；<1100 在抽屜裡，按 [data-rail-open] 打開；全站只有一份）
//   .h-rail [data-toc="<章節 id>"]       導覽的章節（目前頁 aria-current="page"）；三步也是章節
//   .h-rail [data-nav="now"]             導覽的「現在」
//   [data-toc-item="<條目 id>"]          導覽裡目前這章的條目；捲動定位的那個 aria-current="location"
//   .brand[data-nav="now"]               品牌，點了回首頁（≥1100 在左欄頂端，<1100 在黏頂列）
//   [data-search-open]                   開搜尋面板的鈕
//   .home                                首頁「現在」；第一次開（沒存過、沒有 #id）開這頁
//   只有深色，沒有深淺色選單；舊頁的 e7-guide-theme 不讀不寫
//   section#<章節 id>                    一次只掛目前這頁；三步各是 section#ch-roster／#ch-teams／#ch-wardrobe
//   b.hn[title=官方名][data-hero=代碼]    內文角色名（web/src/ui/hero.tsx 的 NameTag）
//   .team > [data-hero=代碼]             隊伍晶片（TeamChip），認不得的晶片沒有 data-hero
// 我有誰（第二波，web/src/steps/roster）：
//   [data-roster-code="<代碼>"]          一隻角色的勾選格（點它切換有／沒有），裡面的 input[type=checkbox] 反映勾選
//   [data-roster-attr]                   屬性篩選鈕
//   [data-roster-action="copy"]          複製按鈕
// 能配什麼（第二波，web/src/steps/teams）：
//   [data-team-toggle]                   隊伍卡的「打法」展開鈕
// 搜尋（第二波，web/src/search）：
//   [data-search-input]                  面板裡的搜尋框
//   [data-search-results][data-search-query="<查詢>"]   這次查詢畫好的結果區
//   [data-search-result][data-go="<元素 id>"]           攻略、陣容、配裝結果
//   [data-search-result][data-raw="<raw.json 的 id>"]   原文片段結果
//   .sp-empty                            查詢沒有結果時的提示（A5 鍵盤）
// 頁尾（第三波）：
//   footer.site-footer                   頁尾原文出處與致謝（site.json footer、sources.json）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect } from '@playwright/test';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const readBaseline = name => JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'baseline', name), 'utf8'));
export const readContent = rel => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', rel), 'utf8'));
export const META = readBaseline('meta.json');

/** chrome-selectors.json 的全部選擇器（含 newSiteOnly 的 [data-chrome]） */
export const CHROME = readBaseline('chrome-selectors.json').map(c => c.selector).join(', ');

/** 用網站自己的程式驗證並載入 content/（和建置同一套：web/vite-content.ts、validate.ts）；有問題就丟錯 */
export async function loadContentChecked() {
  const { fsAssets, readContent: readDir } = await import('../../web/vite-content.ts');
  const { validateContent } = await import('../../web/src/content/validate.ts');
  const assets = fsAssets(path.join(ROOT, 'web', 'public', 'assets', 'icons'));
  const { content, problems } = validateContent(readDir(path.join(ROOT, 'content')).input, assets);
  if (problems.length) throw new Error(`content/ 沒通過檢查：\n${problems.map(p => `${p.where}：${p.message}`).join('\n')}`);
  return { content, assets };
}

/** 網站拿到的資料（buildSiteData：衍生表格、亞服統計、搜尋語料都從這裡來） */
export async function loadSiteData() {
  const { buildSiteData } = await import('../../web/src/content/sitedata.ts');
  const { content, assets } = await loadContentChecked();
  return buildSiteData(content, assets);
}

/** 刻意不同 8：「我的」三頁的 id（從 content/ 推出來），A12 比資料 */
export const MINE_IDS = (() => {
  const ids = new Set(['ch-roster', 'ch-teams', 'ch-wardrobe']);
  for (const ch of ['ch-roster', 'ch-teams', 'ch-wardrobe']) for (const it of readContent(`chapters/${ch}.json`).items) ids.add(it.id);
  for (const t of readContent('mine/teams.json')) ids.add(t.id);
  for (const g of readContent('mine/gear.json').gear) ids.add(`gear-${g.code}`);
  return ids;
})();

/** 開頁（相對於 /e7-guide/），等第一次導覽完成 */
export async function open(page, hash = '') {
  await page.goto(hash);
  await page.waitForSelector('html[data-ready="1"]', { state: 'attached' });
}

/** 去掉所有空白（A12 只比「找得到」，不比排版） */
export const squash = s => String(s).replace(/\s+/g, '');

/** 【HTML】→ 文字：去標籤、解開舊程式會產生的字元參照 */
export const htmlText = html => html.replace(/<[^>]*>/g, '')
  .replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');

const STEP_VIEWS = ['ch-roster', 'ch-teams', 'ch-wardrobe'];
/** 目前頁（html[data-view]）；'guide' 表示「任一攻略章節」 */
export async function expectCurrentNav(page, view) {
  const html = page.locator('html');
  if (view === 'guide') await expect(html).toHaveAttribute('data-view', new RegExp(`^(?!(${[...STEP_VIEWS, 'now'].join('|')})$).+`));
  else await expect(html).toHaveAttribute('data-view', view);
}

/** 首頁「現在」（view now，web/src/home）：整頁是 .home，導覽的「現在」是目前頁 */
export async function expectHome(page) {
  await expect(page.locator('html')).toHaveAttribute('data-view', 'now');
  await expect(page.locator('.home')).toBeVisible();
}

/** 點品牌回首頁 */
export async function goHome(page) {
  await page.locator('.brand[data-nav="now"]').filter({ visible: true }).first().click();
  await expectHome(page);
}

/** localStorage 新站還在用的兩個舊 key，加新 key（舊頁的 e7-guide-theme 不用了，見 THEME_KEY） */
export const KEYS = ['e7-guide-done', 'e7-guide-roster'];
export const THEME_KEY = 'e7-guide-theme';
export const VIEW_KEY = 'e7-guide-view';
export const readStorage = page => page.evaluate(keys => ({
  values: Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)])),
  otherKeys: Object.keys(localStorage).filter(k => !keys.includes(k)).sort(),
}), KEYS);

/** 開頁前寫好 localStorage（每個 context 第一次載入時寫，重新整理不再覆蓋） */
export async function presetStorage(page, values) {
  await page.addInitScript(v => {
    if (sessionStorage.getItem('__preset')) return;
    sessionStorage.setItem('__preset', '1');
    for (const [k, x] of Object.entries(v)) localStorage.setItem(k, x);
  }, values);
}

/** 點導覽的一章；收在「查資料」裡的先打開 */
async function clickToc(page, sel) {
  const item = page.locator(sel);
  if (!(await item.isVisible())) await page.locator('.h-rail details > summary').click();
  await item.click();
}

/** 從左側導覽前往一頁（章節或三步）：<1100 先打開抽屜。前往後那一頁的 section 要掛上 */
export async function pickChapter(page, id) {
  const opener = page.locator('[data-rail-open]');
  if (await opener.isVisible()) {
    await opener.click();
    await clickToc(page, `.drawer [data-toc="${id}"]`);
    await expect(page.locator('.drawer')).toHaveCount(0);
  } else {
    await clickToc(page, `.h-rail [data-toc="${id}"]`);
  }
  await expect(page.locator(`section#${id}`)).toBeAttached();
  await expectCurrentNav(page, id);
}

/** 觸控（context 要 hasTouch，只有 Chromium）：一指從 from 拖到 to（各 [x, y]），分 steps 步，每步間隔 stepMs */
export async function drag(page, from, to, { steps = 10, stepMs = 16 } = {}) {
  const cdp = await page.context().newCDPSession(page);
  const at = ([x, y]) => [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(from) });
  for (let i = 1; i <= steps; i++) {
    const p = [from[0] + (to[0] - from[0]) * i / steps, from[1] + (to[1] - from[1]) * i / steps];
    await page.waitForTimeout(stepMs);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(p) });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}
