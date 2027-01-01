// 左側導覽（方向 F）：品牌（回首頁）、「現在」、分組章節（最後一組「查資料」收成一行）；目前這章底下展開本章條目（捲動定位）。
// ≥1100 是左欄；<1100 放在抽屜裡（Frame.tsx）。全站只畫一份。目前頁 aria-current="page"、章節 data-toc、首頁 data-nav="now"。
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { CHAPTER } from '@/content/load.ts';
import { HOME_VIEW } from './locate.ts';
import { RAIL_GROUPS } from './pageWords.ts';
import { useNav } from './nav.tsx';

const GROUPS = RAIL_GROUPS.map(g => ({ label: g.label, fold: !!g.fold, chapters: g.ids.map(id => CHAPTER.get(id)!) }));

/** 捲動定位：黏頂列底下 40px 那條線以上的最後一個條目（舊頁 app.js:170-182） */
function useScrollSpy(ids: readonly string[]): string | null {
  const [cur, setCur] = useState<string | null>(null);
  useEffect(() => {
    let raf = 0;
    const run = () => {
      raf = 0;
      const line = (document.querySelector('.h-top')?.getBoundingClientRect().bottom ?? 0) + 40;
      let c: string | null = null;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) c = id;
      }
      setCur(c);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(run);
    };
    run();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => {
      removeEventListener('scroll', on);
      removeEventListener('resize', on);
      cancelAnimationFrame(raf);
    };
  }, [ids]);
  return cur;
}

/** go：點了要去哪裡。抽屜傳自己的版本（先關抽屜再前往） */
export function Rail({ go }: { go?: (id: string) => void }) {
  const nav = useNav();
  // 都是 <a href="#id">：桌機可以中鍵、開新分頁。一般點擊由 nav.tsx 的站內連結處理走 go()；抽屜改走自己的 go（先關再前往）
  const link = (id: string) => ({
    href: `#${id}`,
    onClick: (ev: MouseEvent<HTMLAnchorElement>) => {
      if (!go || ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      ev.preventDefault();
      go(id);
    },
  });
  const current = CHAPTER.get(nav.view);
  const entries = useMemo(() => (current ? current.items.map(it => ({ id: it.id, label: it.title })) : []), [current]);
  const ids = useMemo(() => entries.map(e => e.id), [entries]);
  const spy = useScrollSpy(ids);
  const box = useRef<HTMLElement>(null);
  // 收起的那組：目前頁在裡面就打開，離開就收回去
  const fold = useRef<HTMLDetailsElement>(null);
  useLayoutEffect(() => {
    if (fold.current) fold.current.open = GROUPS.some(g => g.fold && g.chapters.some(c => c.id === nav.view));
  }, [nav.view]);
  // 目前的條目（沒有就目前這頁）捲進導覽的可見範圍；換頁時也做，下半段的章節才看得到目前項
  useEffect(() => {
    const on = box.current?.querySelector<HTMLElement>('[aria-current="location"]') ?? box.current?.querySelector<HTMLElement>('[aria-current="page"]');
    const rail = box.current;
    if (!on || !rail) return;
    const r = on.getBoundingClientRect();
    const rr = rail.getBoundingClientRect();
    if (r.top < rr.top || r.bottom > rr.bottom) on.scrollIntoView({ block: 'nearest' });
  }, [spy, nav.view]);
  const list = (chapters: (typeof GROUPS)[number]['chapters']) => (
    <ul>
      {chapters.map(c => (
        <li key={c.id}>
          <a className="r-item" data-toc={c.id} aria-current={c.id === nav.view ? 'page' : undefined} title={c.title} {...link(c.id)}>
            <span className="r-label">{c.short}</span>
          </a>
          {c.id === nav.view && entries.length > 1 && (
            <ol className="toc-entries" aria-label="本章條目">
              {entries.map(e => (
                <li key={e.id}>
                  <a data-toc-item={e.id} aria-current={spy === e.id ? 'location' : undefined} {...link(e.id)}>{e.label}</a>
                </li>
              ))}
            </ol>
          )}
        </li>
      ))}
    </ul>
  );
  return (
    <nav className="h-rail" aria-label="導覽" ref={box} data-scroll-key="rail">
      <a className="brand" data-nav={HOME_VIEW} {...link(HOME_VIEW)} title="回首頁">
        <span className="brand-word">E7 GUIDE</span><span className="brand-sub">第七史詩・原石鑄界</span>
      </a>
      <ul className="h-primary">
        <li>
          <a className="r-item" data-nav={HOME_VIEW} aria-current={nav.view === HOME_VIEW ? 'page' : undefined} {...link(HOME_VIEW)}>現在</a>
        </li>
      </ul>
      {GROUPS.map(g => g.fold
        ? (
          <details className="h-group" key={g.label} ref={fold}>
            {/* 它在最底下，點開時捲到底，整組才看得到 */}
            <summary className="h-group-h" onClick={() => requestAnimationFrame(() => {
              if (fold.current?.open && box.current) box.current.scrollTop = box.current.scrollHeight;
            })}>{g.label}</summary>
            {list(g.chapters)}
          </details>
        )
        : (
          <div className="h-group" key={g.label}>
            <h2 className="h-group-h">{g.label}</h2>
            {list(g.chapters)}
          </div>
        ))}
    </nav>
  );
}
