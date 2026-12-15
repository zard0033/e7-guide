// A15 跨頁返回（階段 5.3 開工前，web/src/shell/nav.tsx、BackButton.tsx、keepOpen.ts）：
// - 從隊伍卡格位跳到「怎麼穿」後有返回鈕，按了回到原卡片、原位置（±4px），「打法」仍展開。
// - 返回鈕撐得過上一頁→下一頁與重新整理；從導覽再進陣容頁是收起的、沒有返回鈕；深連結開的頁沒有返回鈕。
// - <details> 的開合跟著歷史紀錄：開了之後上一頁→下一頁，仍開著。
// - 375px WebKit 頂列放得下返回鈕。
import { expect, test } from '@playwright/test';
import { open, pickChapter, readContent } from './helpers.mjs';

const TEAMS = readContent('mine/teams.json');
const GEAR = new Set(readContent('mine/gear.json').gear.map(g => g.code));
/** 有可點格位（有配裝的成員）的第一隊，與那位成員 */
const TEAM = TEAMS.find(t => t.members.some(c => GEAR.has(c)));
const MEMBER = TEAM.members.find(c => GEAR.has(c));

const back = page => page.locator('[data-back]');
const toggle = page => page.locator(`[id="${TEAM.id}"] [data-team-toggle]`);
const view = page => page.locator('html').getAttribute('data-view');

async function jumpFromTeam(page) {
  await open(page, '#ch-teams');
  await expect(back(page), '深連結開的頁沒有返回鈕').toHaveCount(0);
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
  const card = page.locator(`[id="${TEAM.id}"]`);
  await card.evaluate(el => el.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(400); // 捲動停下來才記快照（300ms）
  const top = await card.evaluate(el => el.getBoundingClientRect().top);
  await card.locator(`a[href="#gear-${MEMBER}"]`).first().click();
  await expect.poll(() => view(page)).toBe('ch-wardrobe');
  await expect(page).toHaveURL(new RegExp(`#gear-${MEMBER}$`));
  return top;
}

test.describe('A15 跨頁返回', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('A15 隊伍卡跳配裝，返回鈕回到原卡片、原位置，打法仍展開', async ({ page }) => {
    const top = await jumpFromTeam(page);
    await expect(back(page)).toBeVisible();
    await expect(back(page)).toHaveAttribute('aria-label', /陣容/);
    await back(page).click();
    await expect.poll(() => view(page)).toBe('ch-teams');
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(() => page.locator(`[id="${TEAM.id}"]`).evaluate(el => el.getBoundingClientRect().top), '卡片回到離開前的位置')
      .toBeGreaterThanOrEqual(top - 4);
    expect(await page.locator(`[id="${TEAM.id}"]`).evaluate(el => el.getBoundingClientRect().top)).toBeLessThanOrEqual(top + 4);
    await expect(back(page), '回到出發頁後沒有返回鈕').toHaveCount(0);
  });

  test('A15 返回鈕撐得過上一頁→下一頁與重新整理', async ({ page }) => {
    await jumpFromTeam(page);
    await page.goBack();
    await expect.poll(() => view(page)).toBe('ch-teams');
    await page.goForward();
    await expect.poll(() => view(page)).toBe('ch-wardrobe');
    await expect(back(page)).toBeVisible();
    await page.reload();
    await page.waitForSelector('html[data-ready="1"]', { state: 'attached' });
    await expect(back(page)).toBeVisible();
    await back(page).click();
    await expect.poll(() => view(page)).toBe('ch-teams');
    await expect(toggle(page), '重新整理後上一頁回來，打法仍展開').toHaveAttribute('aria-expanded', 'true');
  });

  test('A15 從導覽再進陣容頁：打法收起、沒有返回鈕', async ({ page }) => {
    await jumpFromTeam(page);
    await pickChapter(page, 'ch-teams');
    await expect.poll(() => view(page)).toBe('ch-teams');
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(back(page)).toHaveCount(0);
  });

  test('A15 收合區開了之後上一頁→下一頁，仍開著', async ({ page }) => {
    await open(page, '#ch-overview');
    await pickChapter(page, 'ch-abyss');
    const group = page.locator('details.group:not([open])').first();
    const id = await group.getAttribute('id');
    expect(id, '前提：深淵頁要有預設收起、有 id 的速查組').toBeTruthy();
    await group.locator('summary').click();
    await expect(page.locator(`[id="${id}"]`)).toHaveAttribute('open', '');
    await page.goBack();
    await expect.poll(() => view(page)).toBe('ch-overview');
    await page.goForward();
    await expect.poll(() => view(page)).toBe('ch-abyss');
    await expect(page.locator(`[id="${id}"]`)).toHaveAttribute('open', '');
  });

  // 開合原本是 toggle 事件加 rAF、等下一個畫格才記，上一頁搶在那之前就漏記。這裡在同一段腳本裡點開、馬上上一頁，
  // 讓 popstate 一定比下一個畫格早到（舊寫法 40/40 失敗）。上一個測試的偶發失敗是不是這個原因沒能重現確認。
  test('A15 收合區點開後馬上上一頁（不等下一個畫格），下一頁回來仍開著', async ({ page }) => {
    await open(page, '#ch-overview');
    await pickChapter(page, 'ch-abyss');
    // 換頁的捲動做完（nav.tsx 的 finish）才寫出帶 open 的快照；在那之前的開合本來就交給 finish 記
    await page.waitForFunction(() => Array.isArray(history.state?.open));
    const id = await page.locator('details.group:not([open])').first().getAttribute('id');
    expect(id, '前提：深淵頁要有預設收起、有 id 的速查組').toBeTruthy();
    await page.evaluate(sel => {
      document.querySelector(sel).querySelector('summary').click();
      history.back();
    }, `[id="${id}"]`);
    await expect.poll(() => view(page)).toBe('ch-overview');
    await page.goForward();
    await expect.poll(() => view(page)).toBe('ch-abyss');
    await expect(page.locator(`[id="${id}"]`)).toHaveAttribute('open', '');
  });
});

test('A15 375px：頂列放得下返回鈕 @webkit', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await open(page, '#ch-teams');
  await page.locator(`[id="${TEAM.id}"] a[href="#gear-${MEMBER}"]`).first().click();
  await expect.poll(() => view(page)).toBe('ch-wardrobe');
  await expect(back(page)).toBeVisible();
  const over = await page.evaluate(() => {
    const top = document.querySelector('.h-top');
    return { doc: document.documentElement.scrollWidth - document.documentElement.clientWidth, top: top.scrollWidth - top.clientWidth };
  });
  expect(over, '頁面與頂列都沒有橫向溢出').toEqual({ doc: 0, top: 0 });
});
