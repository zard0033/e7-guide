// 收合區（<details>）被使用者點開時，內容淡入下移 200ms；收起不做動畫（要立刻收）。
// 只認使用者的點擊（滑鼠或在 summary 上按 Enter／空白鍵都會發 click）：程式打開的（深連結展開外層、上一頁還原開合）也會發 toggle，
// 那些不播，免得和頁面進場疊在一起。減少動態時不播（DESIGN.md「動態」）。
import { useEffect } from 'react';

const REVEAL: Keyframe[] = [{ opacity: 0, transform: 'translateY(-4px)' }, {}];
const TIMING: KeyframeAnimationOptions = { duration: 200, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }; // --ease-out

export function useDetailsReveal(): void {
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let clicked: HTMLDetailsElement | null = null;
    const onClick = (e: MouseEvent) => {
      const s = e.target instanceof Element ? e.target.closest('summary') : null;
      const d = s?.parentElement;
      clicked = d instanceof HTMLDetailsElement && !d.open ? d : null;
    };
    // 點擊被攔下（summary 裡的連結交給 nav.tsx）就不會 toggle：冒泡到 window 時清掉，免得之後程式打開它時誤播
    const onClickEnd = (e: MouseEvent) => { if (e.defaultPrevented) clicked = null; };
    const onToggle = (e: Event) => {
      const d = e.target;
      if (d !== clicked || !(d instanceof HTMLDetailsElement)) return;
      clicked = null;
      if (!d.open || reduce.matches) return;
      for (const c of d.children) if (c.tagName !== 'SUMMARY') c.animate(REVEAL, TIMING);
    };
    // toggle 不會冒泡，要在捕獲階段收
    document.addEventListener('click', onClick, true);
    document.addEventListener('toggle', onToggle, true);
    window.addEventListener('click', onClickEnd);
    return () => {
      window.removeEventListener('click', onClickEnd);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('toggle', onToggle, true);
    };
  }, []);
}
