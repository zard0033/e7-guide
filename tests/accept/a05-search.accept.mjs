// A5 鍵盤：/ 開面板、方向鍵循環選取、Enter 前往選取的那筆、收合的關卡會展開、Esc 關面板、關掉時清空查詢、沒結果時 Enter 不動。
// 只比行為，不比結果清單：期望值都從當下的畫面讀（第一筆、最後一筆、選取的那筆前往哪裡），所以改 content/ 不會讓它失敗。
// 上線前另有語料與 90 個查詢逐筆比對舊頁基準；階段 4 上線時退役（最後一次全過在 1e40ac3）。
// cmdk 一輸入就選第一筆、Enter 只對已選取的有效（計畫 D7），所以「沒動方向鍵就按 Enter」＝前往第一筆。
import { expect, test } from '@playwright/test';
import { loadContentChecked, open } from './helpers.mjs';

const QUERY = '斐妮';
const NO_RESULT = 'qqqzzz';
/** 第一個關卡速查列的關卡編號：前往它時外層的 details 要展開 */
const STAGE = await (async () => {
  const { content } = await loadContentChecked();
  return content.chapters.flatMap(ch => ch.items.flatMap(it => (it.kind === 'stages' ? it.stages : [])))[0];
})();

test('A5 鍵盤：/ 開面板、方向鍵循環、Enter 前往、收合的關卡會展開、Esc 關面板', async ({ page }) => {
  const input = page.locator('[data-search-input]');
  const results = q => page.locator(`[data-search-results][data-search-query="${q}"] [data-search-result]`);
  const selected = q => results(q).evaluateAll(els => els.findIndex(e => e.getAttribute('aria-selected') === 'true'));
  const goOf = (q, i) => results(q).nth(i).getAttribute('data-go');
  async function query(q) {
    await page.keyboard.press('/');
    await expect(input).toBeFocused();
    await expect(input, '關掉面板時要清空查詢').toHaveValue('');
    await input.fill(q);
    await expect(page.locator(`[data-search-results][data-search-query="${q}"]`)).toBeAttached();
  }
  async function expectAt(id) {
    await expect(input).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect(page.locator(`[id="${id}"]`)).toBeInViewport();
  }

  await open(page);
  await query(QUERY);
  const n = await results(QUERY).count();
  expect(n, `前提：「${QUERY}」要有 3 筆以上結果，才測得到循環與連按`).toBeGreaterThanOrEqual(3);
  await expect.poll(() => selected(QUERY), '一輸入就選第一筆').toBe(0);
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => selected(QUERY), '在第一筆按 ↑ 繞到最後一筆').toBe(n - 1);
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => selected(QUERY), '在最後一筆按 ↓ 繞回第一筆').toBe(0);
  await page.keyboard.press('/');
  await expect(input, '輸入框裡打 / 是字，不是快捷鍵').toHaveValue(QUERY + '/');
  await page.keyboard.press('Escape'); // 刻意不同 6：Esc 關面板
  await expect(input).toBeHidden();
  await expect(page).toHaveURL(/\/e7-guide\/$/);

  // 沒動方向鍵就按 Enter：前往第一筆
  await query(QUERY);
  const first = await goOf(QUERY, 0);
  await page.keyboard.press('Enter');
  await expectAt(first);

  // 收合的關卡：前往時展開
  await query(STAGE.key);
  const stage = await goOf(STAGE.key, 0);
  await page.keyboard.press('Enter');
  await expectAt(stage);
  const det = await page.locator(`[id="${stage}"]`).evaluate(el => ({ inside: !!el.closest('details'), open: el.closest('details')?.open }));
  expect(det.inside, `前提：搜「${STAGE.key}」的第一筆要在收合區塊（details）裡`).toBe(true);
  expect(det.open, '收合的關卡要展開').toBe(true);

  // 連按兩次 ↓ 再 Enter：前往選到的那筆
  await query(QUERY);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => selected(QUERY)).toBe(2);
  const third = await goOf(QUERY, 2);
  await page.keyboard.press('Enter');
  await expectAt(third);

  // 沒有結果時按 Enter：面板留著、顯示提示、網址不動
  await query(NO_RESULT);
  await page.keyboard.press('Enter');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue(NO_RESULT);
  await expect(page.locator('.sp-empty')).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`#${third}$`));
});

// 階段 5.2：面板從觸發的搜尋框往下展開；用鍵盤開關不做動畫（search.css、shell/inputMode.ts）。
/** 搜尋面板與遮罩上正在跑的動畫（頁面進場的動畫不算） */
const running = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => r(
  document.getAnimations().filter(a => a.playState === 'running' && a.effect?.target?.closest?.('.sp-panel, .sp-scrim'))
    .map(a => `${a.transitionProperty ?? a.animationName}@${a.effect.target.className}`)))));

/** 動畫很短，電腦忙時取樣前就播完了：先掛監聽再點，回傳啟動過的動畫 */
const started = async (page, act) => {
  await page.evaluate(() => {
    window.ran = [];
    document.addEventListener('transitionrun', e => {
      if (e.target.closest?.('.sp-panel, .sp-scrim')) window.ran.push(`${e.propertyName}@${e.target.className}`);
    }, { capture: true });
  });
  await act();
  await page.waitForFunction(() => window.ran.length > 0, null, { timeout: 3000 }).catch(() => {});
  return page.evaluate(() => window.ran);
};

test('A5 面板：Ctrl+K 也開；用鍵盤開關沒有動畫、用滑鼠開有展開動畫；寬螢幕輸入框疊在頂列搜尋框原位', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, '#ch-abyss');
  const input = page.locator('[data-search-input]');

  await page.keyboard.press('Control+k');
  await expect(input).toBeFocused();
  expect(await running(page), '鍵盤打開').toEqual([]);
  await page.keyboard.press('Escape');
  expect(await running(page), 'Esc 關掉（按下後的下一格就取樣，面板還沒卸下）').toEqual([]);
  await expect(input).toBeHidden();

  // 對照組：滑鼠點開要看得到展開動畫，否則上面的空陣列沒有意義
  const trigger = page.locator('[data-search-open]');
  const t = await trigger.boundingBox();
  expect(await started(page, () => trigger.click()), '滑鼠打開').toContainEqual(expect.stringMatching(/^clip-path@.*sp-panel/));
  const i = await input.boundingBox();
  expect(Math.abs(i.x - t.x), `輸入框 x ${i.x} 對頂列搜尋框 x ${t.x}`).toBeLessThanOrEqual(2);
  expect(Math.abs(i.y - t.y), `輸入框 y ${i.y} 對頂列搜尋框 y ${t.y}`).toBeLessThanOrEqual(2);
  // 對照組：滑鼠按「關閉」要看得到收起動畫，否則上面「Esc 關掉」的空陣列沒有意義
  await page.waitForTimeout(300);
  expect(await started(page, () => page.getByRole('button', { name: '關閉' }).click()), '滑鼠關掉').not.toEqual([]);
});

test('A5 搜尋跳到配裝段落、養成順序：命中的收合內容要打開', async ({ page }) => {
  await open(page);
  for (const [q, id] of [['亞服玩家實際穿什麼', /^gear-c/], ['為什麼 養到多少', /^plan-/]]) {
    await page.keyboard.press('/');
    await page.locator('[data-search-input]').fill(q);
    const hit = page.locator(`[data-search-results][data-search-query="${q}"] [data-search-result]`).first();
    await expect(hit).toBeAttached();
    const go = await hit.getAttribute('data-go');
    expect(go).toMatch(id);
    await page.keyboard.press('Enter');
    const folds = page.locator(`[id="${go}"] details.fold`);
    await expect(folds.first()).toHaveAttribute('open', '');
    expect(await folds.evaluateAll(els => els.every(e => e.open)), `${go} 裡的收合區都要打開`).toBe(true);
  }
});

test('A5 搜尋跳到「更多」清單、隊伍卡「打法」：自動展開；直接開網址不展開', async ({ page }) => {
  await open(page, '#team-arena-a1');
  const card = page.locator('#team-arena-a1');
  await expect(card.locator('[data-team-toggle]')).toHaveAttribute('aria-expanded', 'false');
  const jump = async (q, id) => {
    await page.keyboard.press('/');
    await page.locator('[data-search-input]').fill(q);
    await expect(page.locator(`[data-search-results][data-search-query="${q}"] [data-search-result]`).first()).toHaveAttribute('data-go', id);
    await page.keyboard.press('Enter');
  };
  await jump('史寇佩特拉', 'artifacts-keep');
  const more = page.locator('#artifacts-keep details.more');
  await expect(more.first()).toHaveAttribute('open', '');
  expect(await more.evaluateAll(els => els.every(e => e.open)), '每一塊「更多」都要打開').toBe(true);

  await jump('鬥氣 滿了他就打全體', 'team-arena-a1');
  await expect(card.locator('[data-team-toggle]')).toHaveAttribute('aria-expanded', 'true');
  await expect(card.locator('.play-list')).toBeVisible();
  await expect(card).toBeInViewport();
  await expect(page.locator('[data-team-toggle][aria-expanded="true"]'), '只開命中的那一隊').toHaveCount(1);
});
