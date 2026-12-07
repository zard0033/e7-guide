// A7：開 reduced motion，切章節、展開卡片後，document.getAnimations() 為空。
// A8：noindex 和頁尾致謝都在。
import { expect, test } from '@playwright/test';
import { htmlText, open, pickChapter, readContent, squash } from './helpers.mjs';

const noAnimations = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() =>
  r(document.getAnimations().map(a => `${a.constructor.name} ${a.animationName ?? ''} ${a.effect?.target?.className ?? ''}`))))));

test.describe('A7 減少動態', () => {
  // reducedMotion 不是 Playwright Test 的選項（寫在 test.use 會被靜默忽略），要放進 contextOptions 才生效
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('A7 前提：頁面真的收到「減少動態」', async ({ page }) => {
    await open(page, '#ch-overview');
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  });
  test('A7 切章節後沒有動畫', async ({ page }) => {
    await open(page, '#ch-overview');
    await pickChapter(page, 'ch-abyss');
    await expect(page.locator('html[data-ready="1"]')).toBeAttached();
    expect(await noAnimations(page)).toEqual([]);
  });
  test('A7 切步驟、展開隊伍卡後沒有動畫', async ({ page }) => {
    await open(page, '#ch-teams');
    await pickChapter(page, 'ch-wardrobe');
    await pickChapter(page, 'ch-teams');
    await page.locator('[data-team-toggle]').first().click();
    expect(await noAnimations(page)).toEqual([]);
  });
  test('A7 勾角色、隊伍卡重排時沒有 Motion 動畫', async ({ page }) => {
    const frames = await reorderTransforms(page);
    expect(frames.length, `帶 transform 的格數（${JSON.stringify(frames.slice(0, 3))}）`).toBeLessThanOrEqual(1);
  });
});

// Motion 的 layout 動畫是逐格寫行內 transform，getAnimations() 看不到，所以另外取樣。
// 對照組（不開減少動態）一定要取樣到，證明這個測法看得到 Motion；不然 A7 的空陣列沒有意義。
const TEAMS = readContent('mine/teams.json');
/** 第一隊沒有、後面某隊有的角色：只勾這一隻時，有他的隊缺得比第一隊少，會排到第一隊前面 */
const PICK = TEAMS.slice(1).flatMap(t => t.members).find(c => !TEAMS[0].members.includes(c));

/**
 * 三步各自一頁，「我有誰」不和隊伍卡同畫面。勾選存在 localStorage，別處改了會發 storage 事件、隊伍卡跟著重排（web/src/shell/storage.ts）；
 * 這裡在「我的陣容」頁直接寫入 PICK 並發出同樣的 storage 事件（另開分頁去勾的話，這頁在背景，畫格排程不代表使用者看到的）。
 * 回傳重排開始後 10 格裡，每一格 .tcard 帶的行內 transform（沒有就不列）。
 * Motion 的 layout 動畫是 FLIP：不論有沒有減少動態，重排那一格都先停在舊位置；減少動態時下一格就直接到定位（實測），
 * 正常時逐格往定位移動。所以「沒有動畫」＝最多 1 格帶 transform；「有動畫」＝連續好幾格都帶、而且數值在變。
 */
async function reorderTransforms(page) {
  await open(page, '#ch-teams');
  const before = await page.locator('.tcard').first().getAttribute('id');
  expect(before).toBe(TEAMS[0].id);
  const { moved, seen } = await page.evaluate(({ first, pick }) => new Promise(r => {
    const frames = [];
    let n = -1;
    const t0 = performance.now();
    const tick = () => {
      if (n < 0 && document.querySelector('.tcard')?.id !== first) n = 0;
      if (n >= 0) {
        const f = [...document.querySelectorAll('.tcard')].filter(el => el.style.transform && el.style.transform !== 'none').map(el => `${el.id} ${el.style.transform}`);
        if (f.length) frames.push(f);
        n++;
      }
      if (n >= 10 || performance.now() - t0 > 5000) r({ moved: n >= 0, seen: frames });
      else requestAnimationFrame(tick);
    };
    localStorage.setItem('e7-guide-roster', JSON.stringify([pick]));
    dispatchEvent(new StorageEvent('storage', { key: 'e7-guide-roster' }));
    requestAnimationFrame(tick);
  }), { first: before, pick: PICK });
  expect(moved, '前提：隊伍卡真的重排了').toBe(true);
  return seen;
}

test('A7 對照組：沒開減少動態時重排取樣得到 Motion 的 transform', async ({ page }) => {
  const frames = await reorderTransforms(page);
  expect(frames.length, '正常時要連續好幾格都在移動').toBeGreaterThanOrEqual(3);
  expect(new Set(frames.map(f => f.join())).size, '每格的位移要不一樣（真的在動）').toBeGreaterThanOrEqual(3);
});

// 階段 5 的互動（收合區點開、跳轉落點閃框、勾角色、篩選、神器說明）：每一步做完兩格後取樣。
// 對照組不開減少動態，每一步都要取樣得到動畫，證明取樣時機抓得到；開了減少動態時每一步都要是空的。
/** 兩格後還在跑、時長超過 1ms 的動畫（名字＋目標）。減少動態下全站 transition 壓成 1ms（index.css 檔尾），機器忙時兩格內不一定跑完，那些不算在動；
 *  階段 5 最短的是 120ms，對照組仍抓得到 */
const runningNow = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(
  document.getAnimations().filter(a => a.playState === 'running' && Number(a.effect?.getComputedTiming().duration) > 1)
    .map(a => `${a.id || a.animationName || a.transitionProperty || a.constructor.name}@${a.effect?.target?.className ?? ''}`))))));
async function settled(page) {
  await expect.poll(() => runningNow(page), { message: '頁面進場跑完' }).toEqual([]);
}

async function stage5Samples(page) {
  const out = {};
  await open(page, '#ch-abyss');
  await settled(page);
  await page.locator('main details.group:not([open]) > summary').first().click();
  out.details = await runningNow(page);
  await settled(page);
  const entry = await page.locator('main article.entry[id]').first().getAttribute('id');
  await page.evaluate(id => { const a = document.createElement('a'); a.href = `#${id}`; document.querySelector('main').append(a); a.click(); a.remove(); }, entry);
  out.flash = await runningNow(page);

  await open(page, '#ch-roster');
  await settled(page);
  await page.locator('[data-roster-code]').first().click();
  out.tick = await runningNow(page);
  await settled(page);
  await page.locator('[data-roster-attr]').first().click();
  out.filter = await runningNow(page);

  await open(page, '#ch-wardrobe');
  await settled(page);
  await page.locator('.art-tr').first().click();
  out.art = await runningNow(page);
  return out;
}

test('A7 對照組：沒開減少動態時，階段 5 的每個互動都取樣得到動畫', async ({ page }) => {
  const s = await stage5Samples(page);
  for (const [k, v] of Object.entries(s)) expect(v.length, `${k}：${JSON.stringify(v)}`).toBeGreaterThan(0);
  expect(s.flash, '跳到條目時落點閃框（不被換頁淡入蓋掉）').toContainEqual(expect.stringMatching(/^e7-flash@entry/));
});

test.describe('A7 減少動態：階段 5 的互動', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('A7 收合區點開、跳轉閃框、勾角色、篩選、神器說明都沒有動畫', async ({ page }) => {
    const s = await stage5Samples(page);
    expect(s).toEqual({ details: [], flash: [], tick: [], filter: [], art: [] });
  });
});

test('A8 noindex', async ({ page }) => {
  await open(page);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', readContent('site.json').robots);
  expect(readContent('site.json').robots).toContain('noindex');
});

// 首頁（第一次開站的預設頁）、三步頁、章節頁都要有
for (const [where, hash] of [['首頁', ''], ['我的陣容', '#ch-teams'], ['章節', '#ch-abyss']]) {
  test(`A8 頁尾：原文出處與致謝（site.json footer）——${where}`, async ({ page }) => {
    const site = readContent('site.json');
    const sources = readContent('sources.json');
    await open(page, hash || undefined);
    const footer = page.locator('footer.site-footer');
    await expect(footer).toBeAttached();
    const text = squash(await footer.textContent());
    const first = htmlText(site.footer.sourcesBefore) + sources.map(s => `${s.author}〈${s.title}〉`).join('、') + htmlText(site.footer.sourcesAfter);
    expect(text).toContain(squash(first));
    for (const p of site.footer.paragraphs) expect(text).toContain(squash(htmlText(p)));
    for (const s of sources) await expect(footer.locator(`a[href="${s.url}"]`)).toHaveCount(1);
  });
}
