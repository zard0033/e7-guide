// A9：TS 檢查全過；衍生表格和 derived.json 逐筆相同（npm test）；2.5 逆向檢查通過（npm run roundtrip）。
// A10：先後開兩章，按上一頁回到前一章（刻意不同 3）。
// A11：角色清單含一個不存在的代碼，勾選另一隻存檔後，那個代碼仍在（刻意不同 4）。
// A12：「我的」三頁比資料（刻意不同 8）：逐欄對 content/mine/*.json 與 content/chapters/，不比順序與版面；21 個 id 都開得到。
// A13：記住分頁（刻意不同 9）。A14：切換步驟後按上一頁回到前一步（刻意不同 3 延伸到步驟）。
import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';
import {
  CHROME, MINE_IDS, ROOT, VIEW_KEY, expectCurrentNav, htmlText, open, pickChapter, presetStorage, readBaseline, readContent, squash,
} from './helpers.mjs';

const run = (cmd, args) => execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32', stdio: 'pipe' });

test.describe('A9 檢查', () => {
  test.describe.configure({ timeout: 300_000 });
  test('A9 tsc --noEmit', () => { run('npx', ['tsc', '--noEmit']); });
  test('A9 npm test（衍生表格、內容檢查、基準）', () => { run('npx', ['vitest', 'run']); });
  test('A9 逆向檢查 npm run roundtrip', () => { run('python', ['-I', '-B', 'tools/roundtrip.py']); });
});

// A9 的衍生表格裡，derived.json 的 heroTitles（D3 名字裝飾，階段 2.4 延到階段 3）：
// 內文角色名 b.hn 的 title、隊伍晶片（.team 裡的 [data-hero]）對到的角色，依文字統計次數，和基準逐筆相同。
// 攻略各章一次開一章；三步在 1280px 是三欄並排，開一次全部掛上。
test('A9 heroTitles：每個名字對到哪隻角色（D3）', async ({ page }) => {
  test.setTimeout(120_000);
  const base = readBaseline('derived.json').heroTitles;
  const names = Object.fromEntries(readContent('heroes.json').heroes.map(h => [h.code, h.name]));
  const all = { inlineNames: [], teamChips: [] };
  const views = [...readContent('site.json').chapters.filter(c => !['ch-roster', 'ch-teams', 'ch-wardrobe'].includes(c)), 'ch-teams'];
  for (const v of views) {
    await open(page, '#' + v);
    const got = await page.evaluate(names => {
      const norm = s => s.replace(/[ \t\n\f\r]+/g, ' ').replace(/^ | $/g, '');
      const at = el => el.parentElement.closest('[id]')?.id ?? null;
      return {
        inlineNames: [...document.querySelectorAll('section.chapter b.hn')].map(el => ({ text: norm(el.textContent), title: el.title, at: at(el) })),
        teamChips: [...document.querySelectorAll('section.chapter .team > [data-hero]')].map(el => ({ text: norm(el.textContent), title: names[el.dataset.hero], at: at(el) })),
      };
    }, names);
    all.inlineNames.push(...got.inlineNames);
    all.teamChips.push(...got.teamChips);
  }
  const summarize = list => {
    const byText = {};
    for (const x of list) {
      byText[x.text] ??= {};
      byText[x.text][x.title] = (byText[x.text][x.title] || 0) + 1;
    }
    const ambiguous = list.filter(x => Object.keys(byText[x.text]).length > 1).map(x => ({ text: x.text, title: x.title, at: x.at }));
    return { byText, ambiguous };
  };
  const got = { inlineNames: summarize(all.inlineNames), teamChips: summarize(all.teamChips) };
  expect(got.teamChips.byText).toEqual(base.teamChips.byText);
  expect(got.inlineNames.byText).toEqual(base.inlineNames.byText);
  const key = x => `${x.text}|${x.title}|${x.at}`;
  expect(got.inlineNames.ambiguous.map(key).sort()).toEqual(base.inlineNames.ambiguous.map(key).sort());
  expect(got.teamChips.ambiguous.map(key).sort()).toEqual(base.teamChips.ambiguous.map(key).sort());
});

for (const width of [1280, 440]) {
  test.describe(`寬 ${width}`, () => {
    test.use({ viewport: { width, height: 900 } });

    test(`A10 先後開兩章，上一頁回到前一章（${width}）`, async ({ page }) => {
      await open(page, '#ch-overview');
      await pickChapter(page, 'ch-abyss');
      await expect(page.locator('section#ch-overview')).toHaveCount(0);
      await page.goBack();
      await expect(page.locator('section#ch-overview')).toBeVisible();
      await expect(page.locator('section#ch-abyss')).toHaveCount(0);
      await page.goForward();
      await expect(page.locator('section#ch-abyss')).toBeVisible();
    });

    test(`A14 換步驟後上一頁回到前一步（${width}）`, async ({ page }) => {
      await open(page);
      await expectCurrentNav(page, 'ch-teams');
      await page.locator('.step-link[data-nav="ch-roster"]').click();
      await expectCurrentNav(page, 'ch-roster');
      await page.locator('.step-link[data-nav="ch-wardrobe"]').click();
      await expectCurrentNav(page, 'ch-wardrobe');
      await page.goBack();
      await expectCurrentNav(page, 'ch-roster');
      await page.goBack();
      await expectCurrentNav(page, 'ch-teams');
    });

    test(`A13 記住分頁（${width}）`, async ({ page, context }) => {
      await open(page);
      await page.locator('.step-link[data-nav="ch-wardrobe"]').click();
      await expectCurrentNav(page, 'ch-wardrobe');
      await page.reload();
      await expectCurrentNav(page, 'ch-wardrobe');
      // 新開一頁（沒有 history.state）：照 e7-guide-view
      const p2 = await context.newPage();
      await open(p2);
      await expectCurrentNav(p2, 'ch-wardrobe');
      // 攻略：存章節 id，下次開回那一章
      await p2.locator('.step-link[data-nav="guide"]').click();
      await pickChapter(p2, 'ch-abyss');
      expect(await p2.evaluate(k => localStorage.getItem(k), VIEW_KEY)).toBe('ch-abyss');
      const p3 = await context.newPage();
      await open(p3);
      await expectCurrentNav(p3, 'guide');
      await expect(p3.locator('section#ch-abyss')).toBeVisible();
      // 網址有合法的 #id 時以網址為準
      const p4 = await context.newPage();
      await open(p4, '#ch-roster');
      await expectCurrentNav(p4, 'ch-roster');
      // 不合法的 #id 忽略，照記住的分頁
      const p5 = await context.newPage();
      await open(p5, '#no-such-id');
      await expectCurrentNav(p5, 'ch-roster');
      // 清空 localStorage：第一次開到能配什麼
      await p5.evaluate(() => localStorage.clear());
      const p6 = await context.newPage();
      await open(p6);
      await expectCurrentNav(p6, 'ch-teams');
    });
  });
}

test('A11 認不得的角色代碼保留', async ({ page }) => {
  await presetStorage(page, { 'e7-guide-roster': JSON.stringify(['c9999', 'c1176']) });
  await open(page, '#ch-roster');
  await page.locator('[data-roster-code="c1183"]').click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('e7-guide-roster')))).toEqual(['c9999', 'c1176', 'c1183']);
  await page.locator('[data-roster-code="c1176"]').click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('e7-guide-roster')))).toEqual(['c9999', 'c1183']);
});

// ---- A12
const HEROES = new Map(readContent('heroes.json').heroes.map(h => [h.code, h]));
const MODE = { gvg: '騎士團戰', arena: '競技場' };

/** 元素裡（去掉 chrome）的文字，去掉全部空白 */
async function textAt(page, id) {
  await open(page, '#' + id);
  const el = page.locator(`[id="${id}"]`);
  await expect(el).toHaveCount(1);
  await expect(el).toBeInViewport();
  return squash(await el.evaluate((node, chrome) => {
    const c = node.cloneNode(true);
    c.querySelectorAll(chrome).forEach(n => n.remove());
    return c.textContent;
  }, CHROME));
}

function expectAll(text, parts, label) {
  const missing = parts.map(String).filter(p => p && !text.includes(squash(p)));
  expect(missing, `${label} 找不到這些內容`).toEqual([]);
}

test('A12 21 個 id 都能用 #id 開到', async ({ page }) => {
  for (const id of MINE_IDS) {
    await open(page, '#' + id);
    await expect(page.locator(`[id="${id}"]`), `#${id}`).toBeVisible();
  }
});

for (const t of readContent('mine/teams.json')) {
  test(`A12 隊伍 ${t.id}：隊名、模式、副標、成員官方名、打法、出處`, async ({ page }) => {
    const text = await textAt(page, t.id);
    expectAll(text, [t.short, t.sub, MODE[t.mode], ...t.members.map(c => HEROES.get(c).name), htmlText(t.play), htmlText(t.src)], t.id);
  });
}

const blockTexts = blocks => blocks.flatMap(b => {
  if ('html' in b) return [htmlText(b.html)];
  if ('items' in b) return b.items.map(htmlText);
  if (b.type === 'rawQuotes') return [];
  return [];
});
for (const ch of ['ch-teams', 'ch-roster']) {
  for (const it of readContent(`chapters/${ch}.json`).items) {
    test(`A12 條目 ${it.id} 的文字`, async ({ page }) => {
      const text = await textAt(page, it.id);
      const raw = new Map(readContent('raw.json').map(r => [r.id, r]));
      const quotes = it.body.filter(b => b.type === 'rawQuotes').flatMap(b => b.ids.map(i => [raw.get(i).body, raw.get(i).where]).flat());
      expectAll(text, [it.title, ...blockTexts(it.body), ...quotes], it.id);
    });
  }
}

const GEAR = readContent('mine/gear.json');
const DERIVED_BASE = readBaseline('derived.json');
for (const g of GEAR.gear) {
  test(`A12 配裝 gear-${g.code}：每套配裝的欄位、各來源主屬性、亞服統計`, async ({ page }) => {
    const text = await textAt(page, `gear-${g.code}`);
    const parts = [HEROES.get(g.code).name];
    for (const b of g.builds) {
      parts.push(b.name, b.use, b.art, ...b.sets.flatMap(s => s[1]), ...b.sets.flatMap(s => (s[2] ? [s[2]] : [])), ...b.tgt.flat(), b.why);
      if (b.main) parts.push(...b.main.neck.split('或'), ...b.main.ring.split('或'), ...b.main.boots.split('或'), b.main.src);
    }
    for (const m of g.mains) parts.push(m.src, m.date, m.build, ...[m.neck, m.ring, m.boots].filter(Boolean).flatMap(v => v.split('或')), m.note);
    const asia = DERIVED_BASE.mine.gear.find(x => x.code === g.code).asia;
    for (const [n, pct] of [...asia.sets, ...asia.arts]) parts.push(n, `${pct.toFixed(1)}%`);
    for (const [who, words] of g.author) parts.push(who, words);
    if (g.warn) parts.push(g.warn);
    expectAll(text, parts, `gear-${g.code}`);
  });
}
