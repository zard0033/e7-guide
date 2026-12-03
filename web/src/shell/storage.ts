// localStorage 的安全包裝：封鎖儲存的瀏覽器連讀取都會丟錯；讀不到當作沒存過，存不了回傳 false 讓介面提示。
export function readKey(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeKey(key: string, value: string | null): boolean {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/** 存的是 JSON 字串陣列（e7-guide-roster、e7-guide-done）。壞掉的 JSON、不是陣列都當作空的，非字串的元素丟掉，重複的只留第一個。 */
export function readStringList(key: string): string[] {
  const raw = readKey(key);
  if (raw === null) return [];
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : [];
  } catch {
    return [];
  }
}

/**
 * 小型外部 store（給 useSyncExternalStore）：值是字串陣列，存進 localStorage 的 key；
 * 別的分頁改了同一個 key 時跟著更新（storage 事件）。
 */
export function listStore(key: string) {
  let list = readStringList(key);
  let failed = false;
  const subs = new Set<() => void>();
  const emit = () => subs.forEach(f => f());
  const set = (next: string[]) => {
    list = next;
    failed = !writeKey(key, JSON.stringify(list));
    emit();
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key !== key && e.key !== null) return;
    list = readStringList(key);
    emit();
  };
  return {
    get: () => list,
    failed: () => failed,
    set,
    subscribe(f: () => void) {
      subs.add(f);
      if (subs.size === 1) addEventListener('storage', onStorage);
      return () => {
        subs.delete(f);
        if (!subs.size) removeEventListener('storage', onStorage);
      };
    },
  };
}
