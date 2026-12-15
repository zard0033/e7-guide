// 3.4 步驟勾選（e7-guide-done）：值是勾了的步驟條目 id 的 JSON 陣列，照勾選先後（舊頁 build/content/app.js:105-128）。
// 認不得的 id 照舊保留。壞掉的 JSON 當作沒勾（舊頁會整頁掛掉，A3）。
import { useMemo, useSyncExternalStore } from 'react';
import { CHAPTERS } from '@/content/load.ts';
import { listStore } from './storage.ts';

export const DONE_KEY = 'e7-guide-done';
const store = listStore(DONE_KEY);

/** 每章的步驟條目 id（有 step 的條目，文件順序） */
export const STEP_IDS: ReadonlyMap<string, readonly string[]> = new Map(
  CHAPTERS.map(c => [c.id, c.items.filter(it => it.kind === 'article' && it.step).map(it => it.id)] as const).filter(([, ids]) => ids.length),
);

export function setDone(id: string, checked: boolean) {
  const cur = store.get();
  if (checked === cur.includes(id)) return;
  store.set(checked ? [...cur, id] : cur.filter(x => x !== id));
}

/** 上一次寫入 localStorage 失敗（瀏覽器封鎖儲存）；介面要提示「重新整理後會消失」（同 roster.ts 的 saveFailed） */
export function useDoneSaveFailed(): boolean {
  return useSyncExternalStore(store.subscribe, store.failed);
}

/** 存不了勾選時的提示文字（步驟章節的進度列、星軌共用） */
export const DONE_SAVE_WARN = '這個瀏覽器存不了步驟勾選，重新整理後會消失。';

export function useDone(): ReadonlySet<string> {
  const list = useSyncExternalStore(store.subscribe, store.get);
  return useMemo(() => new Set(list), [list]);
}

/** 一章的進度：{ n: 勾了幾步, total }；沒有步驟的章回傳 null */
export function useChapterProgress(chapterId: string): { n: number; total: number } | null {
  const done = useDone();
  const ids = STEP_IDS.get(chapterId);
  if (!ids) return null;
  return { n: ids.filter(id => done.has(id)).length, total: ids.length };
}
