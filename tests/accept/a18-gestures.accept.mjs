// A18 手機手勢（階段 5.4，web/src/shell/Frame.tsx 的 RailDrawer）：
// - 抽屜打開後，手指往左拖夠遠就關；只拖一點點放開會彈回、抽屜還開著。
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
