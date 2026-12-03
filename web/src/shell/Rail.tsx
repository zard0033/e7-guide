// 左側導覽（方向 F）：品牌（回首頁）、「現在」、分組章節；目前這章底下展開本章條目（捲動定位）。
// ≥1100 是左欄；<1100 放在抽屜裡（TopBar.tsx）。全站只畫一份。目前頁 aria-current="page"、章節 data-toc、首頁 data-nav="now"。
import { useEffect, useMemo, useRef, useState } from 'react';
import { CHAPTER, CHAPTERS } from '@/content/load.ts';
import { cn } from '@/ui/cn.ts';
import { HOME_VIEW } from './locate.ts';
import { useNav } from './nav.tsx';
import { useChapterProgress } from './progress.ts';

/** 分組：「我的」在前，章節依推進／日常與資源／對戰／入門；site.json 有、這裡沒列到的章節自動放進「其他」 */
const GROUPS: { label: string; ids: string[] }[] = [
  { label: '我的', ids: ['ch-teams', 'ch-roster', 'ch-wardrobe', 'ch-plan'] },
  { label: '推進', ids: ['ch-story', 'ch-abyss', 'ch-modes', 'ch-day1', 'ch-guide'] },
  { label: '日常與資源', ids: ['ch-daily', 'ch-res', 'ch-gear'] },
  { label: '對戰', ids: ['ch-pvp'] },
  { label: '入門', ids: ['ch-overview', 'ch-start', 'core-team', 'ch-faq'] },
];
const LISTED = new Set(GROUPS.flatMap(g => g.ids));
export const RAIL_GROUPS = [...GROUPS, { label: '其他', ids: CHAPTERS.map(c => c.id).filter(id => !LISTED.has(id)) }]
  .map(g => ({ label: g.label, chapters: g.ids.flatMap(id => CHAPTERS.filter(c => c.id === id)) }))
  .filter(g => g.chapters.length);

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

function ProgressTag({ id }: { id: string }) {
  const p = useChapterProgress(id);
  if (!p) return null;
  return <span className={cn('toc-p', p.n === p.total && 'is-done')} aria-label={`已完成 ${p.n} / ${p.total} 步`}>{p.n}/{p.total}</span>;
}

/** go：點了要去哪裡。抽屜傳自己的版本（先關抽屜再前往） */
export function Rail({ go }: { go?: (id: string) => void }) {
  const nav = useNav();
  const to = go ?? nav.go;
  const current = CHAPTER.get(nav.view);
  const entries = useMemo(() => (current ? current.items.map(it => ({ id: it.id, label: it.title })) : []), [current]);
  const ids = useMemo(() => entries.map(e => e.id), [entries]);
  const spy = useScrollSpy(ids);
  const box = useRef<HTMLElement>(null);
  // 目前的條目捲進導覽的可見範圍
  useEffect(() => {
    const on = box.current?.querySelector<HTMLElement>('[aria-current="location"]');
    const rail = box.current;
    if (!on || !rail) return;
    const r = on.getBoundingClientRect();
    const rr = rail.getBoundingClientRect();
    if (r.top < rr.top || r.bottom > rr.bottom) on.scrollIntoView({ block: 'nearest' });
  }, [spy]);
  return (
    <nav className="h-rail" aria-label="導覽" ref={box} data-scroll-key="rail">
      <button type="button" className="brand" data-nav={HOME_VIEW} onClick={() => to(HOME_VIEW)} title="回首頁">
        <span className="brand-word">E7 GUIDE</span><span className="brand-sub">第七史詩・原石鑄界</span>
      </button>
      <ul className="h-primary">
        <li>
          <button type="button" className="r-item" data-nav={HOME_VIEW} aria-current={nav.view === HOME_VIEW ? 'page' : undefined}
            onClick={() => to(HOME_VIEW)}>現在</button>
        </li>
      </ul>
      {RAIL_GROUPS.map(g => (
        <div className="h-group" key={g.label}>
          <h2 className="h-group-h">{g.label}</h2>
          <ul>
            {g.chapters.map(c => (
              <li key={c.id}>
                <button type="button" className="r-item" data-toc={c.id} aria-current={c.id === nav.view ? 'page' : undefined}
                  title={c.title} onClick={() => to(c.id)}>
                  <span className="r-label">{c.short}</span><ProgressTag id={c.id} />
                </button>
                {c.id === nav.view && entries.length > 1 && (
                  <ol className="toc-entries" aria-label="本章條目">
                    {entries.map(e => (
                      <li key={e.id}>
                        <a href={`#${e.id}`} data-toc-item={e.id} aria-current={spy === e.id ? 'location' : undefined}
                          onClick={ev => { if (go) { ev.preventDefault(); go(e.id); } }}>{e.label}</a>
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
