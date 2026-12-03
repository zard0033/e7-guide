// 3.3 深淺色（e7-guide-theme）：light／dark 存 key 並設 <html data-theme>；auto 刪掉 key、拿掉 data-theme，跟系統走
// （舊頁 build/content/app.js:321-336）。第一次繪製前的套用在 web/index.html 的內聯腳本。
import { useSyncExternalStore } from 'react';
import { writeKey } from './storage.ts';

export const THEME_KEY = 'e7-guide-theme';
export type Theme = 'auto' | 'light' | 'dark';
export const THEMES: readonly { id: Theme; label: string }[] = [
  { id: 'auto', label: '跟系統' },
  { id: 'light', label: '淺色' },
  { id: 'dark', label: '深色' },
];

const subs = new Set<() => void>();
const current = (): Theme => {
  const t = document.documentElement.dataset.theme;
  return t === 'light' || t === 'dark' ? t : 'auto';
};

export function applyTheme(t: Theme) {
  if (t === 'light' || t === 'dark') {
    document.documentElement.dataset.theme = t;
    writeKey(THEME_KEY, t);
  } else {
    delete document.documentElement.dataset.theme;
    writeKey(THEME_KEY, null);
  }
  subs.forEach(f => f());
}

export function useTheme(): Theme {
  return useSyncExternalStore(f => {
    subs.add(f);
    return () => subs.delete(f);
  }, current);
}
