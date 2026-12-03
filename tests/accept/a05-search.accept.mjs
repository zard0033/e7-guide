// A5：搜尋索引的文件集合（984 筆）和 tests/baseline/search.json 的 corpus 逐筆相同；每個固定查詢的完整結果清單（id 與順序）
// 和基準相同；鍵盤行為和基準相同，或列在允許差異（刻意不同 6：結果在面板裡、Esc 關面板）。
// 文件集合從 web/src/search/corpus.ts 的 buildCorpus(siteData) 取（D7：索引從 content/ 產生，不讀畫面）。
import { expect, test } from '@playwright/test';
import { ROOT, open, readBaseline } from './helpers.mjs';

const SEARCH = readBaseline('search.json');

async function siteData() {
  const { fsAssets, readContent } = await import('../../web/vite-content.ts');
  const { validateContent } = await import('../../web/src/content/validate.ts');
  const { buildSiteData } = await import('../../web/src/content/sitedata.ts');
  const assets = fsAssets(`${ROOT}/web/public/assets/icons`);
  const { content, problems } = validateContent(readContent(`${ROOT}/content`).input, assets);
  expect(problems).toEqual([]);
  return buildSiteData(content, assets);
}

test('A5 索引的文件集合和 search.json 的 corpus 逐筆相同', async () => {
  const { buildCorpus } = await import('../../web/src/search/corpus.ts');
  const corpus = buildCorpus(await siteData());
  expect(corpus).toHaveLength(SEARCH.corpus.length);
  expect(corpus).toEqual(SEARCH.corpus);
});

async function runQuery(page, q) {
  const input = page.locator('[data-search-input]');
  if (!(await input.isVisible())) await page.keyboard.press('/');
  await input.fill(q);
  const box = page.locator(`[data-search-results][data-search-query="${q.replace(/"/g, '\\"')}"]`);
  await expect(box).toBeAttached();
  return box.evaluate(el => ({
    guide: [...el.querySelectorAll('[data-search-result][data-go]')].map(x => x.dataset.go),
    raw: [...el.querySelectorAll('[data-search-result][data-raw]')].map(x => x.dataset.raw),
  }));
}

test('A5 固定查詢的完整結果清單（id 與順序）和基準相同', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  const diffs = [];
  for (const q of SEARCH.queries) {
    const got = await runQuery(page, q.q);
    if (JSON.stringify(got) !== JSON.stringify({ guide: q.guide, raw: q.raw })) diffs.push({ q: q.q, got, want: { guide: q.guide, raw: q.raw } });
  }
  expect(diffs).toEqual([]);
});

// 鍵盤：照 search.json 的 keyboard 14 步重播，每一步比基準記下的結果；只有 allowed-diffs.json 的 override 列出的欄位改比新值。
const KB = SEARCH.keyboard;
const OVERRIDE = readBaseline('allowed-diffs.json').find(d => d.file === 'search.json' && d.key === 'keyboard')?.override ?? {};
const ACTIONS = [
  'load', 'press / (focus on body)', 'type query', 'ArrowUp with nothing selected', 'ArrowDown', 'ArrowDown past the last result',
  'ArrowUp past the first result', 'press / (focus in search box)', 'Escape', 'Enter with nothing selected',
  'Enter with nothing selected (stage inside details)', 'ArrowDown twice', 'Enter on the selected result', 'Enter with no results',
];

test('A5 鍵盤：override 只放行和基準真的不同的欄位', () => {
  expect(KB.steps.map(s => s.action), '基準的步驟變了，這支測試要跟著改').toEqual(ACTIONS);
  for (const [action, fields] of Object.entries(OVERRIDE)) {
    const base = KB.steps.find(s => s.action === action);
    expect(base, `override 的「${action}」不在基準裡`).toBeTruthy();
    for (const [k, v] of Object.entries(fields)) {
      expect(base, `override 的「${action}」沒有 ${k} 欄位`).toHaveProperty(k);
      expect(v, `「${action}」的 ${k} 和基準相同，不該放行`).not.toEqual(base[k]);
    }
  }
});

test('A5 鍵盤：照基準重播 / 開面板、方向鍵循環、Enter 前往、收合的關卡會展開、Esc 關面板', async ({ page }) => {
  const input = page.locator('[data-search-input]');
  const state = () => page.evaluate(() => {
    const inp = document.querySelector('[data-search-input]');
    const open = !!inp && inp.getClientRects().length > 0;
    const items = open ? [...document.querySelectorAll('[data-search-result]')] : [];
    return {
      inputValue: open ? inp.value : '',
      results: items.length,
      selected: items.findIndex(e => e.getAttribute('aria-selected') === 'true'),
      emptyMessage: open && !!document.querySelector('.sp-empty'),
      hash: location.hash,
      focusInInput: !!inp && document.activeElement === inp,
    };
  });
  let prevHash = null;
  /** 比對一步：基準值套上 override；hash 在基準裡沒變的步驟，跟著上一步實際應有的 hash（override 改過前往處時才不會連帶錯） */
  async function expectStep(i) {
    const base = KB.steps[i];
    const w = { ...base, ...OVERRIDE[base.action] };
    const hash = i > 0 && base.hash === KB.steps[i - 1].hash && !OVERRIDE[base.action]?.hash ? prevHash : w.hash;
    const want = { inputValue: w.inputValue, results: w.results, selected: w.selected, emptyMessage: w.emptyMessage, hash, focusInInput: w.focus === '#q' };
    await expect.poll(state, { message: `第 ${i + 1} 步「${base.action}」` }).toEqual(want);
    if (w.targetInViewport && !w.searching) await expect(page.locator(`[id="${hash.slice(1)}"]`), `${base.action}：前往處在畫面裡`).toBeInViewport();
    if (w.targetDetailsOpen) expect(await page.locator(`[id="${hash.slice(1)}"]`).evaluate(el => el.closest('details')?.open), `${base.action}：收合的關卡要展開`).toBe(true);
    prevHash = hash;
  }
  /** 方向鍵步驟：先把選取移到基準上一步的位置（不是 override 後的），再按鍵，比基準這一步 */
  async function arrowFrom(i, key) {
    const from = KB.steps[i - 1].selected;
    for (let n = 0; n < 20 && (await state()).selected !== from; n++) await page.keyboard.press('ArrowDown');
    expect((await state()).selected, `第 ${i + 1} 步前要先選在第 ${from} 筆`).toBe(from);
    await page.keyboard.press(key);
    await expectStep(i);
  }
  async function query(q) {
    await page.keyboard.press('/');
    await expect(input).toBeFocused();
    await expect(input, '關掉面板時要清空查詢').toHaveValue('');
    await input.fill(q);
    await expect(page.locator(`[data-search-results][data-search-query="${q}"]`)).toBeAttached();
  }
  const closeAfter = async key => { await page.keyboard.press(key); await expect(input).toBeHidden(); };

  await open(page);
  await expectStep(0);
  await page.keyboard.press('/');
  await expectStep(1);
  await input.fill(KB.steps[2].query);
  await expectStep(2);
  await page.keyboard.press('ArrowUp');
  await expectStep(3);
  await arrowFrom(4, 'ArrowDown');
  await arrowFrom(5, 'ArrowDown');
  await arrowFrom(6, 'ArrowUp');
  await page.keyboard.press('/'); // 輸入框裡打 / 是字，不是快捷鍵
  await expectStep(7);
  await closeAfter('Escape'); // 刻意不同 6：Esc 關面板
  await expectStep(8);
  await query(KB.steps[9].query);
  await closeAfter('Enter');
  await expectStep(9);
  await query(KB.steps[10].query);
  await closeAfter('Enter');
  await expectStep(10);
  await query(KB.steps[11].query);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expectStep(11);
  await closeAfter('Enter');
  await expectStep(12);
  await query(KB.steps[13].query);
  await page.keyboard.press('Enter');
  await expectStep(13);
});
