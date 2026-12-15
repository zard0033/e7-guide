// A3：舊的 localStorage 值載入新站，步驟勾選、角色勾選結果相同；寫入壞掉的 JSON 不會讓頁面掛掉。
// 操作順序照 tests/baseline/storage.json（tools/record-baseline.mjs 的 recordStorage）：按深色 → 勾前兩個步驟 → 勾前三隻角色 → 按自動。
// 新站只有深色（2026-12-04 決定）：舊頁的 e7-guide-theme 不讀不寫，基準裡「按深色／按自動」兩步略過，比對只看 KEYS。
// 新站多一個 key e7-guide-view（刻意不同 9），其他 key 不能多。
import { expect, test } from '@playwright/test';
import { KEYS, META, THEME_KEY, VIEW_KEY, expectHome, open, pickChapter, presetStorage, readBaseline, readStorage } from './helpers.mjs';

const STORAGE = readBaseline('storage.json');
const pick = values => Object.fromEntries(KEYS.map(k => [k, values[k]]));
const last = STORAGE.steps.at(-2).values; // 「按自動」之前：三個 key 都有值

test('A3 載入舊的值：步驟勾選、角色勾選都照舊，舊的深淺色值不影響頁面', async ({ page }) => {
  await presetStorage(page, last);
  await open(page, '#ch-day1');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme');
  const done = JSON.parse(last['e7-guide-done']);
  for (const box of await page.locator('input[data-step]').all()) {
    const id = await box.getAttribute('data-step');
    if (done.includes(id)) await expect(box).toBeChecked();
    else await expect(box).not.toBeChecked();
  }
  await pickChapter(page, 'ch-roster');
  for (const code of JSON.parse(last['e7-guide-roster'])) {
    await expect(page.locator(`[data-roster-code="${code}"] input[type="checkbox"]`)).toBeChecked();
  }
  expect((await readStorage(page)).values).toEqual(pick(last));
});

for (const bad of ['{', '[1,', 'null', '"c1176"', '{"a":1}']) {
  test(`A3 壞掉的值 ${JSON.stringify(bad)} 不會讓頁面掛掉`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await presetStorage(page, Object.fromEntries([...KEYS, THEME_KEY].map(k => [k, bad])));
    await open(page);
    await expectHome(page);
    await pickChapter(page, 'ch-overview');
    await expect(page.locator('section.chapter')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('A3 操作後兩個 key 的值和 storage.json 相同', async ({ page }) => {
  await page.clock.setFixedTime(new Date(META.fixedTime));
  await open(page, '#ch-teams');
  const got = [];
  const want = [];
  for (const step of STORAGE.steps) {
    const a = step.action;
    if (a.startsWith('click theme: ')) continue;
    if (a === 'load') {
      // 新站開頁不會先寫舊 key
    } else if (a.startsWith('tick step ')) {
      const id = a.slice('tick step '.length);
      await page.goto('#' + id);
      await page.locator(`input[data-step="${id}"]`).check();
    } else if (a.startsWith('tick hero ')) {
      const code = a.slice('tick hero '.length);
      if (!(await page.locator('section#ch-roster').count())) await pickChapter(page, 'ch-roster');
      await page.locator(`[data-roster-code="${code}"]`).click();
    } else throw new Error('認不得的操作：' + a);
    const s = await readStorage(page);
    expect(s.otherKeys.filter(k => k !== VIEW_KEY), `${a}：多出 key`).toEqual([]);
    got.push({ action: a, values: s.values });
    want.push({ action: a, values: pick(step.values) });
  }
  expect(got).toEqual(want);
});

// 瀏覽器封鎖儲存（關掉網站資料、某些無痕模式）：勾得起來，但要提示重新整理後會消失（角色勾選的提示在「我有誰」，見 roster）
const blockStorage = page => page.addInitScript(() => {
  Storage.prototype.setItem = function () { throw new DOMException('blocked', 'SecurityError'); };
});

test('A3 存不了時：章節裡勾步驟照樣勾得起來，進度列下提示重新整理後會消失', async ({ page }) => {
  await blockStorage(page);
  await open(page, '#ch-day1');
  await expect(page.locator('.save-warn'), '還沒勾就不提示').toHaveCount(0);
  const box = page.locator('input[data-step]').first();
  await box.check();
  await expect(box).toBeChecked();
  await expect(page.locator('.save-warn')).toHaveText(/存不了步驟勾選/);
});

test('A3 存不了時：首頁星軌勾了也提示', async ({ page }) => {
  await blockStorage(page);
  await open(page);
  await expectHome(page);
  await expect(page.locator('.save-warn')).toHaveCount(0);
  await page.locator('.star-steps input[type="checkbox"]').first().check();
  await expect(page.locator('.star-steps + .save-warn')).toHaveText(/存不了步驟勾選/);
});
