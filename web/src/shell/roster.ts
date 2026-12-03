// 「我的角色」勾選（e7-guide-roster）：值是角色代碼的 JSON 陣列，照勾選先後排（同舊頁 [...Set]，build/content/roster.js:52）。
// 刻意不同 4：認不得的代碼保留。舊頁載入時就丟掉不在英雄清單裡的代碼（roster.js:18），下次存檔就消失；
// 這裡整份照存，只有切換、清除時改動清單，新英雄還沒進資料的勾選不會被洗掉。
import { useMemo, useSyncExternalStore } from 'react';
import { listStore } from './storage.ts';

export const ROSTER_KEY = 'e7-guide-roster';
const store = listStore(ROSTER_KEY);

export interface Roster {
  /** 存著的全部代碼（含認不得的），照勾選先後 */
  codes: readonly string[];
  owned: ReadonlySet<string>;
  /** 勾／取消勾一隻 */
  toggle(code: string): void;
  /** 整份換掉（清除用 []） */
  replace(codes: readonly string[]): void;
  /** 上一次寫入 localStorage 失敗（瀏覽器封鎖儲存）；介面要提示「重新整理後會消失」 */
  saveFailed: boolean;
}

function toggle(code: string) {
  const cur = store.get();
  store.set(cur.includes(code) ? cur.filter(c => c !== code) : [...cur, code]);
}
function replace(codes: readonly string[]) {
  store.set([...new Set(codes)]);
}

export function useRoster(): Roster {
  const codes = useSyncExternalStore(store.subscribe, store.get);
  const failed = useSyncExternalStore(store.subscribe, store.failed);
  const owned = useMemo(() => new Set(codes), [codes]);
  return { codes, owned, toggle, replace, saveFailed: failed };
}
