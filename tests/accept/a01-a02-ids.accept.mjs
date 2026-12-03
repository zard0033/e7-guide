// A1：ids.json 的每個 id，開 /e7-guide/#id 都會顯示、捲到該處、外層展開。
// A2：新站的步驟和攻略章節不會同時掛在畫面上，所以逐一開 /e7-guide/#id（空的 localStorage）再取該元素，
//     正規化與 chrome 排除同 tools/record-baseline.mjs 的 captureIds。第 2 節第 8 條以外的 184 個 id，文字和基準相同；
//     不同的只能是 allowed-diffs.json 列出的，而且引用第 2 節 2–7 的編號。
import { expect, test } from '@playwright/test';
import { CHROME, MINE_IDS, elementText, firstDiff, open, readBaseline } from './helpers.mjs';

const IDS = readBaseline('ids.json');
const ALLOWED = readBaseline('allowed-diffs.json').filter(d => d.file === 'ids.json');
const A2_IDS = Object.keys(IDS).filter(id => !MINE_IDS.has(id));

/** 名詞對照去掉 terms 那幾組（dt 和緊接的 dd）後的文字，正規化同 elementText */
function glossaryWithout(page, id, terms) {
  return page.evaluate(({ id, terms, chrome }) => {
    const clone = document.getElementById(id).cloneNode(true);
    clone.querySelectorAll(chrome).forEach(n => n.remove());
    const dropped = [];
    for (const dt of [...clone.querySelectorAll('dl.gloss > dt')]) {
      if (!terms.includes(dt.textContent)) continue;
      if (dt.nextElementSibling?.tagName === 'DD') dt.nextElementSibling.remove();
      dt.remove();
      dropped.push(dt.textContent);
    }
    return { dropped, text: clone.textContent.replace(/[ \t\n\f\r]+/g, ' ').replace(/^ | $/g, '') };
  }, { id, terms, chrome: CHROME });
}

test('A2 範圍：刻意不同 8 的 21 個 id 以外共 184 個', () => {
  expect(MINE_IDS.size).toBe(21);
  expect([...MINE_IDS].filter(id => !(id in IDS))).toEqual([]);
  expect(A2_IDS).toHaveLength(184);
});

for (const id of Object.keys(IDS)) {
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

for (const id of A2_IDS) {
  test(`A2 #${id}`, async ({ page }) => {
    await open(page, '#' + id);
    const r = await elementText(page, id);
    expect(r.error).toBeUndefined();
    if (r.text === IDS[id]) return;
    const allow = ALLOWED.find(d => d.key === id);
    expect(allow, `文字和基準不同，allowed-diffs.json 也沒有放行\n${firstDiff(r.text, IDS[id])}`).toBeTruthy();
    expect(allow.deviation, '只能引用第 2 節 2–7').toBeGreaterThanOrEqual(2);
    expect(allow.deviation, '只能引用第 2 節 2–7').toBeLessThanOrEqual(7);
    expect(allow.dropTerms, '放行要附可驗的條件（dropTerms）').toBeTruthy();
    const d = await glossaryWithout(page, id, allow.dropTerms);
    expect(d.dropped.toSorted(), '要去掉的每一組都要剛好出現一次').toEqual(allow.dropTerms.toSorted());
    expect(d.text === IDS[id], `去掉 ${allow.dropTerms.join('、')} 後仍和基準不同\n${firstDiff(d.text, IDS[id])}`).toBe(true);
  });
}
