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
    await page.locator('.step-link[data-nav="ch-wardrobe"]').click();
    await page.locator('.step-link[data-nav="ch-teams"]').click();
    await page.locator('[data-team-toggle]').first().click();
    expect(await noAnimations(page)).toEqual([]);
  });
  test('A7 勾角色、隊伍卡重排時沒有 Motion 動畫', async ({ page }) => {
    expect(await reorderTransforms(page)).toEqual([]);
  });
});

// Motion 的 layout 動畫是逐格寫行內 transform，getAnimations() 看不到，所以另外取樣。
// 對照組（不開減少動態）一定要取樣到，證明這個測法看得到 Motion；不然 A7 的空陣列沒有意義。
const TEAMS = readContent('mine/teams.json');
/** 第一隊沒有、後面某隊有的角色：只勾這一隻時，有他的隊缺得比第一隊少，會排到第一隊前面 */
const PICK = TEAMS.slice(1).flatMap(t => t.members).find(c => !TEAMS[0].members.includes(c));

/** ≥1100px 三欄並排：在左欄勾 PICK，中欄的隊伍卡重排；回傳之後 10 格內 .tcard 出現過的行內 transform */
async function reorderTransforms(page) {
  await open(page, '#ch-roster');
  const before = await page.locator('.tcard').first().getAttribute('id');
  expect(before).toBe(TEAMS[0].id);
  await page.locator(`[data-roster-code="${PICK}"]`).click();
  const seen = await page.evaluate(() => new Promise(r => {
    const out = new Set();
    let n = 0;
    const tick = () => {
      for (const el of document.querySelectorAll('.tcard')) if (el.style.transform && el.style.transform !== 'none') out.add(`${el.id} ${el.style.transform}`);
      if (++n < 10) requestAnimationFrame(tick); else r([...out]);
    };
    requestAnimationFrame(tick);
  }));
  await expect(page.locator('.tcard').first(), '前提：隊伍卡真的重排了').not.toHaveId(before);
  return seen;
}

test('A7 對照組：沒開減少動態時重排取樣得到 Motion 的 transform', async ({ page }) => {
  expect((await reorderTransforms(page)).length).toBeGreaterThan(0);
});

test('A8 noindex', async ({ page }) => {
  await open(page);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', readContent('site.json').robots);
  expect(readContent('site.json').robots).toContain('noindex');
});

test('A8 頁尾：原文出處與致謝（site.json footer）', async ({ page }) => {
  const site = readContent('site.json');
  const sources = readContent('sources.json');
  await open(page, '#ch-teams');
  const footer = page.locator('footer.site-footer');
  await expect(footer).toBeAttached();
  const text = squash(await footer.textContent());
  const first = htmlText(site.footer.sourcesBefore) + sources.map(s => `${s.author}〈${s.title}〉`).join('、') + htmlText(site.footer.sourcesAfter);
  expect(text).toContain(squash(first));
  for (const p of site.footer.paragraphs) expect(text).toContain(squash(htmlText(p)));
  for (const s of sources) await expect(footer.locator(`a[href="${s.url}"]`)).toHaveCount(1);
});
