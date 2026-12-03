// A4：固定角色清單和日期下，複製文字在 Chromium、WebKit 各自和基準逐位元相同（D8，build/content/roster.js:66-79）。
// 剪貼簿換成記錄用的 stub；角色清單與日期取 tests/baseline/meta.json。
import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { META, ROOT, open, presetStorage } from './helpers.mjs';

function stubClipboard() {
  window.__copied = [];
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: t => { window.__copied.push(String(t)); return Promise.resolve(); } },
  });
}

for (const [browser, tag] of [['chromium', ''], ['webkit', ' @webkit']]) {
  test(`A4 複製文字和 copy.${browser}.txt 逐位元相同${tag}`, async ({ page, browserName }) => {
    expect(browserName).toBe(browser);
    const want = fs.readFileSync(path.join(ROOT, 'tests', 'baseline', `copy.${browser}.txt`));
    await page.clock.setFixedTime(new Date(META.fixedTime));
    await page.addInitScript(stubClipboard);
    await presetStorage(page, { 'e7-guide-roster': JSON.stringify(META.selected.roster) });
    await open(page, '#ch-roster');
    await page.locator('[data-roster-action="copy"]').click();
    await page.waitForFunction(() => window.__copied.length > 0);
    const copied = await page.evaluate(() => window.__copied);
    expect(copied).toHaveLength(1);
    expect(Buffer.from(copied[0], 'utf8').equals(want), `複製文字不同：\n${copied[0]}`).toBe(true);
  });
}
