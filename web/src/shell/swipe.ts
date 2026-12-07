// <1100 觸控：在章節內容上左右滑切到導覽順序的上一章／下一章（判定在 swipeRule.ts）。
// 只聽 passive 觸控事件、不擋捲動；下列情況整段手勢不算：多指、放大中、起手貼著螢幕左右邊、
// 有選取的文字、在輸入框裡或輸入框有焦點（鍵盤開著、貼到一半）、抽屜／搜尋／神器說明開著、手指下面有能橫捲的東西（表格、角色列）。
// 切章不帶 from（同導覽，不出返回鈕）。沒有動畫，換頁的進場由 index.css 的頁面進場負責（減少動態時本來就沒有）。
import { useEffect, useRef } from 'react';
import { useNav } from './nav.tsx';
import { SWIPE, swipeTo } from './swipeRule.ts';

const LAYER = '.drawer, .sp-panel, .art-pop';

/** 從 el 往上到 main，有沒有真的能橫捲的容器 */
function inHScroll(el: Element, stop: Element): boolean {
  for (let n: Element | null = el; n && n !== stop; n = n.parentElement) {
    if (n.scrollWidth <= n.clientWidth + 1) continue;
    const o = getComputedStyle(n).overflowX;
    if (o === 'auto' || o === 'scroll') return true;
  }
  return false;
}

const hasSelection = () => !!document.getSelection()?.toString();
const FIELD = 'input, textarea, select, [contenteditable]';
/** 正在打字：焦點在文字輸入（勾選框不算，Chromium 點了勾選框焦點會留在上面） */
const TEXT = 'textarea, select, [contenteditable]:not([contenteditable="false"]), input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=reset], [type=range])';
const typing = () => !!document.activeElement?.matches(TEXT);
const zoomed = () => (window.visualViewport?.scale ?? 1) > 1.01;

export function useChapterSwipe(): void {
  const nav = useNav();
  const navRef = useRef(nav);
  useEffect(() => { navRef.current = nav; });
  const wide = nav.wide;
  useEffect(() => {
    if (wide) return;
    let g: { x: number; y: number; t: number; lx: number; ly: number } | null = null;
    const start = (e: TouchEvent) => {
      g = null;
      if (e.touches.length !== 1) return;
      const t = e.target instanceof Element ? e.target : null;
      const main = t?.closest('main');
      if (!t || !main) return;
      const p = e.touches[0]!;
      if (p.clientX < SWIPE.edge || p.clientX > window.innerWidth - SWIPE.edge) return;
      if (zoomed() || hasSelection() || typing() || document.querySelector(LAYER)) return;
      if (t.closest(FIELD) || inHScroll(t, main)) return;
      g = { x: p.clientX, y: p.clientY, t: e.timeStamp, lx: p.clientX, ly: p.clientY };
    };
    const move = (e: TouchEvent) => {
      if (!g) return;
      if (e.touches.length !== 1) { g = null; return; }
      const p = e.touches[0]!;
      g.lx = p.clientX;
      g.ly = p.clientY;
    };
    const end = (e: TouchEvent) => {
      const s = g;
      g = null;
      if (!s || e.touches.length || zoomed() || hasSelection() || typing() || document.querySelector(LAYER)) return;
      const to = swipeTo(navRef.current.view, s.lx - s.x, s.ly - s.y, e.timeStamp - s.t);
      if (to) navRef.current.go(to);
    };
    const cancel = () => { g = null; };
    const o = { passive: true } as const;
    document.addEventListener('touchstart', start, o);
    document.addEventListener('touchmove', move, o);
    document.addEventListener('touchend', end, o);
    document.addEventListener('touchcancel', cancel, o);
    return () => {
      document.removeEventListener('touchstart', start);
      document.removeEventListener('touchmove', move);
      document.removeEventListener('touchend', end);
      document.removeEventListener('touchcancel', cancel);
    };
  }, [wide]);
}
