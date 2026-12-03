// A3：舊的三個 localStorage 值載入新站，勾選、角色、深淺色結果相同；寫入壞掉的 JSON 不會讓頁面掛掉。
// 操作順序照 tests/baseline/storage.json（tools/record-baseline.mjs 的 recordStorage）：按深色 → 勾前兩個步驟 → 勾前三隻角色 → 按自動。
// 新站多一個 key e7-guide-view（刻意不同 9），其他 key 不能多。
import { expect, test } from '@playwright/test';
import { KEYS, META, VIEW_KEY, expectHome, open, pickChapter, presetStorage, readBaseline, readStorage } from './helpers.mjs';

const STORAGE = readBaseline('storage.json');
const last = STORAGE.steps.at(-2).values; // 「按自動」之前：三個 key 都有值

test('A3 載入舊的三個值：深淺色、步驟勾選、角色勾選都照舊', async ({ page }) => {
  await presetStorage(page, last);
  await open(page, '#ch-day1');
  await expect(page.locator('html')).toHaveAttribute('data-theme', last['e7-guide-theme']);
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
  expect((await readStorage(page)).values).toEqual(last);
});

for (const bad of ['{', '[1,', 'null', '"c1176"', '{"a":1}']) {
  test(`A3 壞掉的值 ${JSON.stringify(bad)} 不會讓頁面掛掉`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await presetStorage(page, Object.fromEntries(KEYS.map(k => [k, bad])));
    await open(page);
    await expectHome(page);
    await pickChapter(page, 'ch-overview');
    await expect(page.locator('section.chapter')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('A3 操作後三個 key 的值和 storage.json 相同', async ({ page }) => {
  await page.clock.setFixedTime(new Date(META.fixedTime));
  await open(page, '#ch-teams');
  const got = [];
  const snap = async action => {
    const s = await readStorage(page);
    expect(s.otherKeys.filter(k => k !== VIEW_KEY), `${action}：多出 key`).toEqual([]);
    got.push({ action, values: s.values, otherKeys: [], htmlDataTheme: s.htmlDataTheme });
  };
  for (const step of STORAGE.steps) {
    const a = step.action;
    if (a === 'load') {
      // 新站開頁不會先寫三個舊 key
    } else if (a.startsWith('click theme: ')) {
      // 深淺色選單先拿掉（decisions-pending D-1）：照舊頁的存法直接寫，確認網站之後的操作不會清掉或改掉它
      await page.evaluate(t => {
        if (t === 'auto') { localStorage.removeItem('e7-guide-theme'); delete document.documentElement.dataset.theme; }
        else { localStorage.setItem('e7-guide-theme', t); document.documentElement.dataset.theme = t; }
      }, a.slice('click theme: '.length));
    } else if (a.startsWith('tick step ')) {
      const id = a.slice('tick step '.length);
      await page.goto('#' + id);
      await page.locator(`input[data-step="${id}"]`).check();
    } else if (a.startsWith('tick hero ')) {
      const code = a.slice('tick hero '.length);
      if (!(await page.locator('section#ch-roster').count())) await pickChapter(page, 'ch-roster');
      await page.locator(`[data-roster-code="${code}"]`).click();
    } else throw new Error('認不得的操作：' + a);
    await snap(a);
  }
  expect(got).toEqual(STORAGE.steps);
});
