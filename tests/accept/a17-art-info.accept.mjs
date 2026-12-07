// A17 神器資訊（階段 5.3，web/src/steps/gear/ArtName.tsx）：怎麼穿的神器名滑過、點一下（觸控）都會顯示效果；
// 效果文字的期望值直接從官方神器清單算（@ 對第 1 組、@@ 對第 2 組數值）。
import { expect, test } from '@playwright/test';
import { open, readContent } from './helpers.mjs';

const ART = readContent('mine/gear.json').gear[0].builds[0].art;
const ITEM = readContent('official/artlist_zh-TW.json').flatMap(p => p.value.guide_list).find(a => a.artifact_name === ART);
const trim = v => v.replace(/\.0(?=%?$)/, '');
/** 效果說明的第一句（換行前），數值照網站的寫法「1 級～滿級」 */
const FIRST = ITEM.info_text.split('\n')[0].replace(/@+/g, r => {
  const l = ITEM.level_list[r.length - 1];
  return trim(l.lv01) === trim(l.lv_max) ? trim(l.lv_max) : `${trim(l.lv01)}～${trim(l.lv_max)}`;
});

test.describe('A17 神器資訊', () => {
  test('A17 滑過神器名顯示效果', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, '#ch-wardrobe');
    await page.locator(`.build [data-art="${ART}"]`).first().hover();
    await expect(page.locator(`[data-art-info="${ART}"]`)).toContainText(FIRST);
  });
});

test.describe('A17 觸控', () => {
  test.use({ viewport: { width: 440, height: 900 }, hasTouch: true, isMobile: true });
  test('A17 點一下神器名顯示效果，點別處關掉', async ({ page }) => {
    await open(page, '#ch-wardrobe');
    await page.locator(`.build [data-art="${ART}"]`).first().tap();
    await expect(page.locator(`[data-art-info="${ART}"]`)).toContainText(FIRST);
    await page.locator('.page-head').tap();
    await expect(page.locator(`[data-art-info="${ART}"]`)).toHaveCount(0);
  });
});
