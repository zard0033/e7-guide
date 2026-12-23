// 3.4 步驟勾選（e7-guide-done）：值是勾了的步驟（首頁、養成順序頁的星軌） 的 JSON 陣列，照勾選先後（舊頁 build/content/app.js:105-128）。
// 認不得的 id 照舊保留。壞掉的 JSON 當作沒勾（舊頁會整頁掛掉，A3）。
import { useMemo, useSyncExternalStore } from 'react';
import { listStore } from './storage.ts';

export const DONE_KEY = 'e7-guide-done';
const store = listStore(DONE_KEY);

export function setDone(id: string, checked: boolean) {
  const cur = store.get();
  if (checked === cur.includes(id)) return;
  store.set(checked ? [...cur, id] : cur.filter(x => x !== id));
}

/** 上一次寫入 localStorage 失敗（瀏覽器封鎖儲存）；介面要提示「重新整理後會消失」（同 roster.ts 的 saveFailed） */
export function useDoneSaveFailed(): boolean {
  return useSyncExternalStore(store.subscribe, store.failed);
}

/** 存不了勾選時的提示文字（星軌用） */
export const DONE_SAVE_WARN = '這個瀏覽器存不了步驟勾選，重新整理後會消失。';

export function useDone(): ReadonlySet<string> {
  const list = useSyncExternalStore(store.subscribe, store.get);
  return useMemo(() => new Set(list), [list]);
}
