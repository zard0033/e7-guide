// 遊戲推進後內容不過時：progress.next 的「已到／再 N 階」由進度算（web/src/content/progress.ts），
// 會變錯的句子列在 content/mine/expires.json，條件成立時建置失敗（validate.ts 的 progress、expires 規則）。
import { describe, expect, test } from 'vitest';
import { firstPending, nextState } from '../web/src/content/progress.ts';
import { validateContent } from '../web/src/content/validate.ts';
import { iconAssets, loadContent } from './content-load.mjs';

describe('節點到了沒', () => {
  test('有單位的刻度算剩幾格，到了就是已到（含剛好等於）', () => {
    expect(nextState('光輝的里程碑', '第 29 階', '第 40 階')).toEqual({ reached: false, left: '再 11 階' });
    expect(nextState('光輝的里程碑', '第 40 階', '第 40 階')).toEqual({ reached: true, left: null });
    expect(nextState('深淵', '70 層', '81 層')).toEqual({ reached: false, left: '再 11 層' });
    expect(nextState('繼承者之路', '第 40 組', '第 44 組')).toEqual({ reached: false, left: '再 4 組' });
  });
  test('主線跨 Episode 算不出距離：只判斷到了沒', () => {
    expect(nextState('主線', 'EP3 第 8 章', 'EP3 第 10 章')).toEqual({ reached: false, left: null });
    expect(nextState('主線', 'EP4 第 1 章', 'EP3 第 10 章')).toEqual({ reached: true, left: null });
  });
  test('沒有 at 的節點永遠算還沒到', () => {
    expect(nextState('雙足飛龍', '異界', undefined)).toEqual({ reached: false, left: null });
  });
  test('首頁顯示第一條寫了 at 且還沒到的；放在前面的附註（沒寫 at）不會卡住卡片', () => {
    const next = [{ k: '附註' }, { k: 'a', at: '第 7 階' }, { k: 'b', at: '第 40 階' }];
    expect(firstPending('光輝的里程碑', '第 29 階', next)?.k).toBe('b');
    expect(firstPending('光輝的里程碑', '第 40 階', next)).toBeUndefined();
  });
  test('沒刻度的模式（討伐）顯示第一條', () => {
    expect(firstPending('雙足飛龍', '異界', [{ k: '現在' }, { k: '之後' }])?.k).toBe('現在');
  });
});

/** 改一份內容後跑檢查，只看某條規則的問題 */
function problemsAfter(rule, edit) {
  const input = loadContent();
  const plan = structuredClone(input.plan);
  const snapshot = structuredClone(input.snapshot);
  const expires = structuredClone(input.expires);
  edit({ plan, snapshot, expires });
  return validateContent({ ...input, plan, snapshot, expires }, iconAssets).problems.filter(p => p.rule === rule).map(p => `${p.where}：${p.message}`);
}
const mode = (plan, m) => plan.progress.find(p => p.mode === m);
/** 測試自己塞一句會過期的話（下一步多一條）和它的條件，不綁真實內容 */
const plant = (plan, expires, text, until) => {
  plan.steps.push(['測試', text, 'plan-steps']);
  expires.push({ text, until });
};
const planted = found => found.filter(f => f.includes('測試句'));

describe('progress 規則抓得到錯', () => {
  test('有刻度的模式，寫了 at 的都到了就要補，前面有沒寫 at 的附註也一樣（繼承者之路的「獎勵」）', () => {
    const found = problemsAfter('progress', ({ snapshot }) => { snapshot.progress['繼承者之路'] = { now: '第 70 組', date: '2026-12-09' }; });
    expect(found).toEqual(['mine/plan.json progress 繼承者之路：寫了 at 的節點都已經到了（進度 第 70 組），補上新的節點；後面沒有了就在 snapshot.json 標 done']);
  });
  test('進度推過所有有 at 的節點，又沒有不寫 at 的：要補新節點', () => {
    const found = problemsAfter('progress', ({ snapshot }) => { snapshot.progress['深淵'].now = '120 層'; });
    expect(found).toEqual(['mine/plan.json progress 深淵：寫了 at 的節點都已經到了（進度 120 層），補上新的節點；後面沒有了就在 snapshot.json 標 done']);
  });
  test('節點全到了、快照標 done：不用補節點', () => {
    expect(problemsAfter('progress', ({ snapshot }) => { snapshot.progress['深淵'] = { now: '120 層', date: '2026-12-09', done: '已完成' }; })).toEqual([]);
  });
  test('還有節點沒到就標 done：擋下', () => {
    const found = problemsAfter('progress', ({ snapshot }) => { snapshot.progress['深淵'] = { now: '101 層', date: '2026-12-09', done: '已完成' }; });
    expect(found).toEqual(['mine/snapshot.json progress 深淵：標了 done「已完成」，但還有 1 個節點沒到（進度 101 層）：拿掉 done 或更新 now']);
  });
  test('at 讀不出數字、沒刻度的模式寫了 at', () => {
    const found = problemsAfter('progress', ({ plan, snapshot }) => {
      snapshot.progress['深淵'].now = '84 層';
      mode(plan, '深淵').next[1].at = '八十層';
      mode(plan, '雙足飛龍').next[0].at = '異界';
    });
    expect(found).toHaveLength(2);
    expect(found[0]).toMatch(/at「八十層」讀不出數字/);
    expect(found[1]).toMatch(/「雙足飛龍」沒有刻度/);
  });
  test('快照的 now 讀不出數字', () => {
    const found = problemsAfter('progress', ({ snapshot }) => { snapshot.progress['深淵'].now = '八十四層'; });
    expect(found).toEqual(['mine/snapshot.json progress 深淵：now「八十四層」讀不出數字']);
  });
});

describe('snapshot 規則抓得到錯', () => {
  test('快照少了模式、多了 plan.json 沒有的模式', () => {
    const found = problemsAfter('snapshot', ({ snapshot }) => {
      delete snapshot.progress['繼承者之路'];
      snapshot.progress['競技場'] = { now: '銀牌', date: '2026-12-09' };
    });
    expect(found).toEqual([
      'mine/snapshot.json progress 競技場：plan.json 的 progress 沒有「競技場」',
      'mine/snapshot.json progress：少了「繼承者之路」的進度（這次沒看就留上次的值和日期）',
    ]);
  });
  test('角色代碼要在 heroes.json', () => {
    const found = problemsAfter('id-ref', ({ snapshot }) => { snapshot.heroes.c9999 = { lv: 'Max', plus: 0 }; });
    expect(found).toEqual(['mine/snapshot.json heroes：角色代碼 c9999 不在 heroes.json']);
  });
});

describe('expires 規則抓得到錯', () => {
  test('目前的內容沒有過期的句子', () => {
    expect(problemsAfter('expires', () => {})).toEqual([]);
  });
  test('{mode, now}：快照的進度變了，寫著舊進度的句子過期', () => {
    const until = [{ mode: '光輝的里程碑', now: '第 31 階' }];
    expect(planted(problemsAfter('expires', ({ plan, snapshot, expires }) => {
      plant(plan, expires, '測試句：你在第 31 階', until);
      snapshot.progress['光輝的里程碑'].now = '第 31 階';
    }))).toEqual([]);
    const found = problemsAfter('expires', ({ plan, snapshot, expires }) => {
      plant(plan, expires, '測試句：你在第 31 階', until);
      snapshot.progress['光輝的里程碑'].now = '第 33 階';
    });
    expect(planted(found)).toEqual(['mine/expires.json「測試句：你在第 31 階」：寫的時候光輝的里程碑是「第 31 階」，現在是「第 33 階」：重寫這句，再更新或刪掉這條']);
  });
  test('{status}：快照換了日期，照舊快照寫的句子過期', () => {
    const until = [{ status: '2026-12-09' }];
    expect(planted(problemsAfter('expires', ({ plan, snapshot, expires }) => {
      plant(plan, expires, '測試句：照 12-09 的截圖', until);
      snapshot.date = '2026-12-09';
    }))).toEqual([]);
    const found = problemsAfter('expires', ({ plan, snapshot, expires }) => {
      plant(plan, expires, '測試句：照 12-09 的截圖', until);
      snapshot.date = '2026-12-20';
    });
    expect(planted(found)).toEqual(['mine/expires.json「測試句：照 12-09 的截圖」：寫的時候快照是「2026-12-09」，現在是「2026-12-20」：照新快照重寫這句，再更新或刪掉這條']);
  });
  test('{mode, at}：進度到了就過期，還沒到不算', () => {
    const until = [{ mode: '深淵', at: '92 層' }];
    expect(planted(problemsAfter('expires', ({ plan, snapshot, expires }) => {
      plant(plan, expires, '測試句：先推深淵到 92', until);
      snapshot.progress['深淵'].now = '84 層';
    }))).toEqual([]);
    const found = problemsAfter('expires', ({ plan, snapshot, expires }) => {
      plant(plan, expires, '測試句：先推深淵到 92', until);
      snapshot.progress['深淵'].now = '92 層';
    });
    expect(planted(found)).toEqual(['mine/expires.json「測試句：先推深淵到 92」：深淵已經到 92 層（過期條件：到 92 層）：重寫這句，再更新或刪掉這條']);
  });
  test('句子已經改寫、找不到了：提醒刪掉這條', () => {
    const found = problemsAfter('expires', ({ expires }) => { expires.push({ text: '不存在的句子', until: [{ status: 'x' }] }); });
    expect(found).toEqual(['mine/expires.json「不存在的句子」：內容裡找不到這段文字：已經改寫的話，刪掉這條（還會過期就照新的寫法更新 text）']);
  });
});
