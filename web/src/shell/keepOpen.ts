// 頁內的開合狀態（React 管的那種，例如隊伍卡的「打法」）：跟著那一筆歷史紀錄走，上一頁回來時還原（nav.tsx）。
// 原生 <details> 不經過這裡，nav.tsx 直接讀寫 DOM。不寫 localStorage：換頁（不是上一頁）回來就是預設的收起。
import { useCallback, useSyncExternalStore } from 'react';

let open = new Set<string>();
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());

function subscribe(f: () => void): () => void {
  subs.add(f);
  return () => subs.delete(f);
}

/** 目前開著的鍵（寫進歷史紀錄） */
export function keepSnapshot(): string[] {
  return [...open];
}

/** 整份換成這些鍵（上一頁回來、重新整理）；不是合併 */
export function keepRestore(keys: readonly string[]): void {
  open = new Set(keys);
  emit();
}

/** 換到別頁時清空：從導覽再進同一頁要是收起的 */
export function keepClear(): void {
  if (!open.size) return;
  open = new Set();
  emit();
}

/** 打開這一個（搜尋跳過來時，nav.tsx） */
export function keepOpen(key: string): void {
  if (open.has(key)) return;
  open = new Set(open).add(key);
  emit();
}

/** 有變動時通知（nav.tsx 用來把開合記進目前這筆紀錄） */
export const keepSubscribe = subscribe;

/** 一個要記住開合的元件：key 在全站唯一（例 team:<隊伍 id>） */
export function useKeepOpen(key: string): [boolean, (next: boolean | ((cur: boolean) => boolean)) => void] {
  const isOpen = useSyncExternalStore(subscribe, () => open.has(key));
  const set = useCallback((next: boolean | ((cur: boolean) => boolean)) => {
    const cur = open.has(key);
    const v = typeof next === 'function' ? next(cur) : next;
    if (v === cur) return;
    open = new Set(open);
    if (v) open.add(key);
    else open.delete(key);
    emit();
  }, [key]);
  return [isOpen, set];
}
