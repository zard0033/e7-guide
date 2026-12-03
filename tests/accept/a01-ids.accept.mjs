// A1：content/ 推得出的每個 id（網站自己的 buildLocator，web/src/shell/locate.ts），開 /e7-guide/#id 都會顯示、捲到該處、外層展開。
// 上線前另有 A2 逐字比對舊頁基準；階段 4 上線時退役（content/ 是正本，最後一次全過在 1e40ac3）。
import { expect, test } from '@playwright/test';
import { loadContentChecked, open } from './helpers.mjs';

const { buildLocator } = await import('../../web/src/shell/locate.ts');
const { content } = await loadContentChecked();
const IDS = [...buildLocator(content.chapters, content.teams, content.gear).keys()];

test('A1 範圍：id 清單從 content/ 推出來，不是空的', () => {
  expect(IDS.length).toBeGreaterThan(100);
  expect(IDS).toContain('glossary');
});

for (const id of IDS) {
  test(`A1 #${id}`, async ({ page }) => {
    await open(page, '#' + id);
    const el = page.locator(`[id="${id}"]`);
    await expect(el).toHaveCount(1);
    await expect(el).toBeVisible();
    const r = await el.evaluate(node => {
      const closed = [];
      for (let d = node.closest('details'); d; d = d.parentElement?.closest('details') ?? null) if (!d.open) closed.push(d.id || d.className);
      return { top: node.getBoundingClientRect().top, height: innerHeight, closed };
    });
    expect(r.closed, '外層 details 都要展開').toEqual([]);
    expect(r.top, '捲到畫面裡').toBeGreaterThanOrEqual(0);
    expect(r.top, '捲到畫面裡').toBeLessThan(r.height);
  });
}

