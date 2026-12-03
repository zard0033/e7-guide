// A5：搜尋索引的文件集合（984 筆）和 tests/baseline/search.json 的 corpus 逐筆相同；每個固定查詢的完整結果清單（id 與順序）
// 和基準相同；鍵盤行為和基準相同，或列在允許差異（刻意不同 6：結果在面板裡、Esc 關面板）。
// 文件集合從 web/src/search/corpus.ts 的 buildCorpus(siteData) 取（D7：索引從 content/ 產生，不讀畫面）。
import { expect, test } from '@playwright/test';
import { ROOT, open, readBaseline } from './helpers.mjs';

const SEARCH = readBaseline('search.json');

async function siteData() {
  const { fsAssets, readContent } = await import('../../web/vite-content.ts');
  const { validateContent } = await import('../../web/src/content/validate.ts');
  const { buildSiteData } = await import('../../web/src/content/sitedata.ts');
  const assets = fsAssets(`${ROOT}/web/public/assets/icons`);
  const { content, problems } = validateContent(readContent(`${ROOT}/content`).input, assets);
  expect(problems).toEqual([]);
  return buildSiteData(content, assets);
}

test('A5 索引的文件集合和 search.json 的 corpus 逐筆相同', async () => {
  const { buildCorpus } = await import('../../web/src/search/corpus.ts');
  const corpus = buildCorpus(await siteData());
  expect(corpus).toHaveLength(SEARCH.corpus.length);
  expect(corpus).toEqual(SEARCH.corpus);
});

async function runQuery(page, q) {
  const input = page.locator('[data-search-input]');
  if (!(await input.isVisible())) await page.keyboard.press('/');
  await input.fill(q);
  const box = page.locator(`[data-search-results][data-search-query="${q.replace(/"/g, '\\"')}"]`);
  await expect(box).toBeAttached();
  return box.evaluate(el => ({
    guide: [...el.querySelectorAll('[data-search-result][data-go]')].map(x => x.dataset.go),
    raw: [...el.querySelectorAll('[data-search-result][data-raw]')].map(x => x.dataset.raw),
  }));
}

test('A5 固定查詢的完整結果清單（id 與順序）和基準相同', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  const diffs = [];
  for (const q of SEARCH.queries) {
    const got = await runQuery(page, q.q);
    if (JSON.stringify(got) !== JSON.stringify({ guide: q.guide, raw: q.raw })) diffs.push({ q: q.q, got, want: { guide: q.guide, raw: q.raw } });
  }
  expect(diffs).toEqual([]);
});

test('A5 鍵盤：/ 開面板、方向鍵循環選取、沒選取時 Enter 前往第一筆、收合的關卡會展開、Esc 關面板', async ({ page }) => {
  const { query, stageQuery } = SEARCH.keyboard;
  await open(page);
  await page.keyboard.press('/');
  const input = page.locator('[data-search-input]');
  await expect(input).toBeFocused();
  await input.fill(query);
  const results = page.locator(`[data-search-results][data-search-query="${query}"] [data-search-result]`);
  const n = await results.count();
  expect(n).toBeGreaterThan(1);
  const selected = () => results.evaluateAll(els => els.findIndex(e => e.getAttribute('aria-selected') === 'true' || e.dataset.selected === 'true'));
  // 基準：沒選取時按上，選到最後一筆；按下超過最後一筆回到第一筆（build/content/app.js:196 的循環）
  await page.keyboard.press('ArrowUp');
  expect(await selected()).toBe(n - 1);
  await page.keyboard.press('ArrowDown');
  expect(await selected()).toBe(0);
  // 輸入框裡打 / 是字，不是快捷鍵
  await page.keyboard.press('/');
  await expect(input).toHaveValue(query + '/');
  // 刻意不同 6：Esc 關面板
  await page.keyboard.press('Escape');
  await expect(input).toBeHidden();
  // 沒選取時按 Enter：前往第一筆
  await page.keyboard.press('/');
  await input.fill(query);
  const first = await results.first().getAttribute('data-go');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(new RegExp(`#${first}$`));
  await expect(page.locator(`[id="${first}"]`)).toBeInViewport();
  // 收合的關卡：前往時展開
  await page.keyboard.press('/');
  await input.fill(stageQuery);
  const stage = await page.locator(`[data-search-results][data-search-query="${stageQuery}"] [data-search-result]`).first().getAttribute('data-go');
  await page.keyboard.press('Enter');
  await expect(page.locator(`[id="${stage}"]`)).toBeInViewport();
  expect(await page.locator(`[id="${stage}"]`).evaluate(el => el.closest('details').open)).toBe(true);
});
