// A18 手機手勢（階段 5.4，web/src/shell/Frame.tsx 的 RailDrawer、swipe.ts）：
// - 抽屜打開後，手指往左拖夠遠就關；只拖一點點放開會彈回、抽屜還開著。
// - 章節內容上往左滑到下一章、往右滑到上一章（導覽順序）；在能橫捲的角色列上、斜著捲、貼著螢幕邊起手、輸入框有焦點時都不切。
// iPhone 實機（Safari 的邊緣上一頁手勢、慣性捲動中途起手）要另外手動看。
// 觸控用 CDP Input.dispatchTouchEvent（只有 Chromium 有），context 開 hasTouch。
import { expect, test } from '@playwright/test';
import { drag, open } from './helpers.mjs';

test.use({ viewport: { width: 440, height: 860 }, hasTouch: true, isMobile: true });

async function openDrawer(page) {
  await open(page, '#ch-overview');
  await page.locator('[data-rail-open]').click();
  await expect(page.locator('.drawer .h-rail')).toBeVisible();
  await page.waitForTimeout(400); // 進場結束
}

test.describe('A18 抽屜滑動', () => {
  test('A18 抽屜往左拖夠遠就關', async ({ page }) => {
    await openDrawer(page);
    await drag(page, [260, 500], [20, 505]);
    await expect(page.locator('.drawer')).toHaveCount(0);
    await expect(page.locator('html')).toHaveAttribute('data-view', 'ch-overview');
  });

  test('A18 只拖一點點放開會彈回，抽屜還開著', async ({ page }) => {
    await openDrawer(page);
    await drag(page, [260, 500], [240, 500], { steps: 4, stepMs: 60 });
    await page.waitForTimeout(500);
    await expect(page.locator('.drawer')).toBeVisible();
    const x = await page.locator('.drawer').evaluate(el => el.getBoundingClientRect().left);
    expect(x, '彈回原位').toBe(0);
  });
});

const view = page => page.locator('html').getAttribute('data-view');

/** 深淵頁頁首的中心（章節內容、不在能橫捲的東西裡） */
async function headPoint(page) {
  const b = await page.locator('main .page-head').boundingBox();
  return [b.x + b.width / 2, b.y + b.height / 2];
}

test.describe('A18 左右滑切章', () => {
  test.beforeEach(async ({ page }) => {
    await open(page, '#ch-abyss');
    await page.waitForTimeout(300);
  });

  test('A18 往左滑到下一章、往右滑到上一章', async ({ page }) => {
    let [x, y] = await headPoint(page);
    await drag(page, [x + 70, y], [x - 70, y + 6]);
    await expect.poll(() => view(page)).toBe('ch-modes');
    await expect(page.locator('[data-back]'), '切章不出返回鈕').toHaveCount(0);
    await page.waitForTimeout(300);
    [x, y] = await headPoint(page);
    await drag(page, [x - 70, y], [x + 70, y]);
    await expect.poll(() => view(page)).toBe('ch-abyss');
  });

  test('A18 甩一下（短而快）也切', async ({ page }) => {
    const [x, y] = await headPoint(page);
    await drag(page, [x + 30, y], [x - 30, y], { steps: 1, stepMs: 0 }); // 60px 不到拖滿門檻，只能靠甩；CDP 每步來回就要幾十 ms，一步拖完、不另外等
    await expect.poll(() => view(page)).toBe('ch-modes');
  });

  test('A18 在能橫捲的角色列、斜著捲、貼邊起手、拖太短：都不切', async ({ page }) => {
    const cast = page.locator('main .cast ol').first();
    expect(await cast.evaluate(el => el.scrollWidth > el.clientWidth), '前提：角色列能橫捲').toBe(true);
    const c = await cast.boundingBox();
    const cy = c.y + c.height / 2;
    const stays = async why => { await page.waitForTimeout(300); expect(await view(page), why).toBe('ch-abyss'); };
    await drag(page, [c.x + c.width - 40, cy], [c.x + 40, cy]);
    await stays('在能橫捲的角色列上');
    const [x, y] = await headPoint(page);
    await drag(page, [x + 60, y], [x - 60, y + 80]);
    await stays('斜著捲');
    await drag(page, [20, y], [200, y]); // main 從 x=16 起，20 在內文裡、離螢幕邊 < 24
    await stays('貼著螢幕邊起手');
    await drag(page, [x + 30, y], [x - 30, y], { steps: 10, stepMs: 40 });
    await stays('拖太短又慢');
  });
});

test('A18 貼上框有焦點時（鍵盤開著、貼到一半）滑動不切章', async ({ page }) => {
  await open(page, '#ch-roster');
  await page.locator('[data-roster-action="restore"]').click();
  await expect(page.locator('[data-roster-restore] textarea')).toBeFocused();
  await page.locator('[data-roster-restore] textarea').fill('貼到一半');
  const b = await page.locator('main .page-head').boundingBox();
  const y = b.y + b.height / 2;
  await drag(page, [b.x + b.width / 2 + 70, y], [b.x + b.width / 2 - 70, y]);
  await page.waitForTimeout(400);
  expect(await page.locator('html').getAttribute('data-view')).toBe('ch-roster');
  await expect(page.locator('[data-roster-restore] textarea')).toHaveValue('貼到一半');
});

test('A18 勾完步驟（勾選框留著焦點）照樣能滑動切章', async ({ page }) => {
  await open(page, '#ch-day1');
  const box = page.locator('main input[data-step]').first();
  await expect(box, '前提：第一天這章有步驟勾選框').toBeAttached();
  await box.click();
  await expect(box).toBeFocused();
  await page.locator('main .page-head').scrollIntoViewIfNeeded();
  const b = await page.locator('main .page-head').boundingBox();
  const y = b.y + b.height / 2;
  await drag(page, [b.x + b.width / 2 + 70, y], [b.x + b.width / 2 - 70, y]);
  await expect.poll(() => page.locator('html').getAttribute('data-view')).toBe('ch-guide');
});
