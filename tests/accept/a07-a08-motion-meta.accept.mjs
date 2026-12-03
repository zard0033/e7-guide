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
    await open(page);
    await page.locator('.step-link[data-nav="ch-wardrobe"]').click();
    await page.locator('.step-link[data-nav="ch-teams"]').click();
    await page.locator('[data-team-toggle]').first().click();
    expect(await noAnimations(page)).toEqual([]);
  });
});

test('A8 noindex', async ({ page }) => {
  await open(page);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', readContent('site.json').robots);
  expect(readContent('site.json').robots).toContain('noindex');
});

test('A8 頁尾：原文出處與致謝（site.json footer）', async ({ page }) => {
  const site = readContent('site.json');
  const sources = readContent('sources.json');
  await open(page);
  const footer = page.locator('footer.site-footer');
  await expect(footer).toBeAttached();
  const text = squash(await footer.textContent());
  const first = htmlText(site.footer.sourcesBefore) + sources.map(s => `${s.author}〈${s.title}〉`).join('、') + htmlText(site.footer.sourcesAfter);
  expect(text).toContain(squash(first));
  for (const p of site.footer.paragraphs) expect(text).toContain(squash(htmlText(p)));
  for (const s of sources) await expect(footer.locator(`a[href="${s.url}"]`)).toHaveCount(1);
});
