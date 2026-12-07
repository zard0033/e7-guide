// 記住最後一次是用鍵盤還是指標（滑鼠、觸控、筆）操作，寫在 <html data-input="key|pointer">。
// 用鍵盤開關的東西不做動畫（搜尋面板：按 / 打開、Esc 關、Enter 前往都是瞬間；search.css）。
// 只在換了才寫屬性，打字時不會每個鍵都重算樣式。
import { useEffect } from 'react';

export function useInputMode(): void {
  useEffect(() => {
    const root = document.documentElement;
    const set = (mode: 'key' | 'pointer') => {
      if (root.dataset.input !== mode) root.dataset.input = mode;
    };
    const onKey = (e: KeyboardEvent) => {
      if (!e.repeat) set('key');
    };
    const onPointer = () => set('pointer');
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onPointer, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onPointer, true);
    };
  }, []);
}
