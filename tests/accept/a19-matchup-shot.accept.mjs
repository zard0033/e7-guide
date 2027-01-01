// A19 選對手配陣容：貼截圖自動選對手（web/src/matchup/、web/src/content/recognize.ts）
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { ROOT, open } from './helpers.mjs';

const shot = n => path.join(ROOT, 'tests', 'fixtures', n);
const picked = page => page.locator('.mu-foes button.mu-foe .mu-tile-name').allInnerTexts();
const ready = async page => { await open(page, '#ch-matchup'); await page.locator('.mu-shot').waitFor(); };

test('A19 騎士團戰截圖：選好第一隊，點另一隊會換', async ({ page }) => {
  await ready(page);
  await page.setInputFiles('[data-matchup-shot]', shot('shot-gvg.webp'));
  await expect(page.locator('[data-matchup-team]')).toHaveCount(2, { timeout: 20_000 });
  expect((await picked(page)).sort()).toEqual(['保健室老師律荷', '執行官維德瑞', '艾絲黛'].sort());
  await page.locator('[data-matchup-team]').nth(1).click();
  expect((await picked(page)).sort()).toEqual(['天秤之主', '卡威利', '鎮魂的羅安納'].sort());
  await expect(page.locator('.mu-result')).toBeVisible();
});

test('A19 Ctrl+V 貼上競技場截圖：切到競技場、四隻都選好', async ({ page }) => {
  await ready(page);
  await page.evaluate(b64 => {
    const d = new DataTransfer();
    d.items.add(new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], 'a.webp', { type: 'image/webp' }));
    document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true }));
  }, fs.readFileSync(shot('shot-arena.webp')).toString('base64'));
  await expect(page.locator('[data-matchup-team]')).toHaveCount(3, { timeout: 20_000 });
  await expect(page.locator('[data-matchup-mode=arena]')).toHaveAttribute('aria-pressed', 'true');
  expect(await picked(page)).toEqual(['組長亞露嘉', '雪花', '賽姬', '光之瑞兒']);
});

test('A19 金色底的競技場截圖也認得出四隻', async ({ page }) => {
  await ready(page);
  await page.setInputFiles('[data-matchup-shot]', shot('shot-arena-gold.webp'));
  await expect(page.locator('[data-matchup-mode=arena]')).toHaveAttribute('aria-pressed', 'true', { timeout: 20_000 });
  expect(await picked(page)).toEqual(['天秤之主', '午時戲水芙蘭', '雪花', '未知的開拓者佛里蒂絲']);
});

test('A19 競技場：打贏過的隊在最前面，三隻相同也列，再列照對策排的隊', async ({ page }) => {
  await ready(page);
  await page.locator('[data-matchup-mode=arena]').click();
  const add = async who => { await page.fill('.mu > .mu-picker .mu-q', who); await page.locator('.mu > .mu-picker .mu-tile').first().click(); };
  const has = s => page.locator(`[data-matchup=${s}]`);
  for (const who of ['起源拉斯', '保健室老師律荷', '天秤之主']) await add(who);
  await expect(has('near')).toContainText('那場對面有旁觀者和英');
  await add('旁觀者和英');
  await expect(has('near')).toHaveCount(0);
  await expect(has('record')).toContainText('罪戾的安潔莉卡');
  await expect(has('arena').locator('.mu-card').first()).toContainText('起源拉斯：用');
  await expect(has('arena').locator('.mu-card').first().locator('.mu-m')).toHaveCount(4);
});

test('A19 缺的那隻有提示，補選後提示消失', async ({ page }) => {
  await ready(page);
  // 把第一排最左邊的頭像蓋掉
  const b64 = fs.readFileSync(shot('shot-arena.webp')).toString('base64');
  const png = await page.evaluate(async src => {
    const img = await createImageBitmap(await (await fetch(`data:image/webp;base64,${src}`)).blob());
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0); x.fillRect(0, 0, 68, 75);
    return c.toDataURL('image/png').split(',')[1];
  }, b64);
  await page.setInputFiles('[data-matchup-shot]', { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await expect(page.locator('.mu-shot [role=status]')).toContainText('有 1 隻認不出來', { timeout: 20_000 });
  await page.fill('.mu > .mu-picker .mu-q', '組長亞露嘉');
  await page.locator('.mu > .mu-picker .mu-tile').first().click();
  await expect(page.locator('.mu-shot [role=status]')).not.toContainText('認不出來');
});

test('A19 圖裡沒有隊伍頭像時說明要截哪個畫面，原本選的不動', async ({ page }) => {
  await ready(page);
  await page.locator('.mu > .mu-picker .mu-tile').first().click();
  const before = await picked(page);
  await page.setInputFiles('[data-matchup-shot]', path.join(ROOT, 'web/public/assets/icons/w112/c1007.webp'));
  await expect(page.locator('.mu-shot [role=status]')).toContainText('配置攻擊隊', { timeout: 20_000 });
  expect(await picked(page)).toEqual(before);
});

test('A19 不打字也能照屬性列出全部角色', async ({ page }) => {
  await ready(page);
  await page.locator('.mu-filter > summary').first().click();
  await page.locator('.mu > .mu-picker [data-matchup-attr=aether]').click();
  await expect(page.locator('.mu > .mu-picker .mu-tile', { hasText: '賽姬' })).toBeVisible();
  await page.locator('.mu > .mu-picker [data-matchup-attr=fire]').click();
  expect(await page.locator('.mu > .mu-picker .mu-tile').count()).toBeGreaterThan(40);
});

test('A19 拿掉先選的對手後，留下那隻的標題還有頭像', async ({ page }) => {
  await ready(page);
  for (const who of ['諾托斯', '卡威利']) {
    await page.fill('.mu > .mu-picker .mu-q', who);
    await page.locator('.mu > .mu-picker .mu-tile').first().click();
  }
  const faces = page.locator('.mu-note h4 .hn[data-first] .hn-av');
  await expect(faces).toHaveCount(2);
  await page.locator('.mu-foes button.mu-foe').first().click();
  await expect(faces).toHaveCount(1);
  await expect(faces).toBeVisible();
});
