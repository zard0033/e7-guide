// A16 貼上還原（階段 5.3，web/src/steps/roster）：清掉勾選後，貼上之前複製的文字，確認後勾選回到原樣；
// 存著的認不得的代碼照留（刻意不同 4）；亂貼時擋下，不會清掉勾選。
import { expect, test } from '@playwright/test';
import { open, presetStorage, readContent } from './helpers.mjs';

const HEROES = readContent('heroes.json').heroes.filter(h => !h.code.startsWith('c0'));
const PICK = [HEROES[0].code, HEROES[5].code, HEROES[40].code];
const GHOST = 'c9999'; // 不存在的代碼
const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem('e7-guide-roster') ?? '[]'));
const act = (page, a) => page.locator(`[data-roster-action="${a}"]`);

test.describe('A16 貼上還原', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('A16 複製的文字貼回來，確認後勾選還原；認不得的代碼照留', async ({ page }) => {
    await presetStorage(page, { 'e7-guide-roster': JSON.stringify([...PICK, GHOST]) });
    await open(page, '#ch-roster');
    const text = await page.locator('.who-preview textarea').inputValue();
    expect(text).toContain('共 3 隻');
    // 換成只勾一隻（存著的認不得代碼還在），模擬「儲存被清掉後又勾了一點」
    await page.evaluate(c => { localStorage.setItem('e7-guide-roster', JSON.stringify(c)); dispatchEvent(new StorageEvent('storage', { key: 'e7-guide-roster' })); }, [HEROES[1].code, GHOST]);
    await expect(page.locator('.who-count b')).toHaveText('1');
    await act(page, 'restore').click();
    await expect(page.locator('[data-roster-restore] textarea'), '打開面板時焦點在貼上框').toBeFocused();
    await page.locator('[data-roster-restore] textarea').fill(text);
    await act(page, 'restore-parse').click();
    await expect(page.locator('[data-roster-restore] .who-ask')).toContainText('認得 3 隻');
    await expect(page.locator('[data-roster-restore] .who-ask')).toContainText('取代目前勾的 1 隻');
    await act(page, 'restore-confirm').click();
    await expect(page.locator('.who-count b')).toHaveText('3');
    expect(new Set(await stored(page)), '還原取代認得的、認不得的代碼照留').toEqual(new Set([...PICK, GHOST]));
    for (const c of PICK) await expect(page.locator(`[data-roster-code="${c}"] input`)).toBeChecked();
  });

  test('A16 亂貼：擋下、不改勾選', async ({ page }) => {
    await presetStorage(page, { 'e7-guide-roster': JSON.stringify(PICK) });
    await open(page, '#ch-roster');
    await act(page, 'restore').click();
    await page.locator('[data-roster-restore] textarea').fill('隨便貼的一段字');
    await act(page, 'restore-parse').click();
    await expect(page.locator('.who-msg[role="status"]')).toContainText('認不得任何角色');
    await expect(act(page, 'restore-confirm')).toHaveCount(0);
    expect(await stored(page)).toEqual(PICK);
  });
});
