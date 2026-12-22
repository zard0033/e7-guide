// A4：固定角色清單和日期下，複製文字符合格式（D8，build/content/roster.js:66-79）。剪貼簿換成記錄用的 stub；角色清單與日期取 tests/baseline/meta.json。
// 期望值在同一個瀏覽器裡從 content/heroes.json 組出來（同屬性的排序用該瀏覽器的 Intl.Collator('zh-Hant-TW')），
// 所以改官方名、英文名不會讓它失敗；格式在這裡另寫一份，不呼叫網站的 copy.ts。
// 上線前比的是舊頁錄的 copy.<瀏覽器>.txt，2026-12-07 改成這樣（改角色名會讓舊基準永久失敗）。
import { expect, test } from '@playwright/test';
import { META, open, presetStorage, readContent } from './helpers.mjs';

const HEROES = new Map(readContent('heroes.json').heroes.map(h => [h.code, h]));
const ATTR = [['fire', '火'], ['ice', '水'], ['wind', '木'], ['light', '光'], ['dark', '暗'], ['aether', '以太']];

function stubClipboard() {
  window.__copied = [];
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: t => { window.__copied.push(String(t)); return Promise.resolve(); } },
  });
}

/** 在瀏覽器裡組期望的文字：開頭一行、星級高到低分段、段內依屬性一行、同屬性照名字排序、結尾一行 */
function expectedText({ mine, attrs, day }) {
  const coll = new Intl.Collator('zh-Hant-TW');
  let t = `Epic Seven（第七史詩）原石鑄界（Foundry）伺服器　我的角色（共 ${mine.length} 隻，${day}）\n`;
  for (const [g, label] of [[5, '五星'], [4, '四星'], [3, '三星']]) {
    const hs = mine.filter(h => h.grade === g);
    if (!hs.length) continue;
    t += `\n${label}（${hs.length}）\n`;
    for (const [a, zh] of attrs) {
      const xs = hs.filter(h => h.attr === a).sort((x, y) => coll.compare(x.name, y.name));
      if (xs.length) t += `${zh}：${xs.map(h => `${h.name}（${h.en}）`).join('、')}\n`;
    }
  }
  return t + '\n清單以外的角色我都沒有。請依這份清單，幫我配騎士團戰（攻擊、防守）和競技場的陣容。';
}

for (const [browser, tag] of [['chromium', ''], ['webkit', ' @webkit']]) {
  test(`A4 複製文字符合格式（${browser}）${tag}`, async ({ page, browserName }) => {
    expect(browserName).toBe(browser);
    const mine = META.selected.roster.map(c => {
      const h = HEROES.get(c);
      expect(h, `meta.json 的角色 ${c} 不在 heroes.json`).toBeTruthy();
      return h;
    });
    await page.clock.setFixedTime(new Date(META.fixedTime));
    await page.addInitScript(stubClipboard);
    await presetStorage(page, { 'e7-guide-roster': JSON.stringify(META.selected.roster) });
    await open(page, '#ch-roster');
    await page.locator('[data-roster-action="copy"]').click();
    await page.waitForFunction(() => window.__copied.length > 0);
    const copied = await page.evaluate(() => window.__copied);
    const want = await page.evaluate(expectedText, { mine, attrs: ATTR, day: META.fixedTime.slice(0, 10) });
    expect(copied).toHaveLength(1);
    expect(copied[0]).toBe(want);
  });
}
