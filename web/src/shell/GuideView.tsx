// 攻略模式（計畫 3.2、DESIGN.md「攻略閱讀」）：一次一章。
//   ≥1280px：左欄章節選單（目前這章底下展開條目清單，捲動時標出目前的條目）｜內文｜右欄「這章用到誰」
//   1100–1279：內文（上方是章節下拉）｜這章用到誰
//   <1100：這章用到誰（橫向頭像列，上方是章節下拉）→ 內文
// 章節選單每章那一列有步驟進度（3.4）；「我的」那組點了切到對應的步驟，養成順序 ch-plan 是攻略模式的一章。
import { Menu } from '@base-ui/react/menu';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CHAPTER, CHAPTERS, HERO } from '@/content/load.ts';
import type { Chapter as ChapterData } from '@/content/schema.ts';
import { chapterCast } from '@/guide/cast.ts';
import { Chapter } from '@/guide/Chapter.tsx';
import { cn } from '@/ui/cn.ts';
import { elClass } from '@/ui/glyphs.tsx';
import { Avatar, HeroLink } from '@/ui/hero.tsx';
import { SiteFooter } from './Footer.tsx';
import { isStep } from './locate.ts';
import { useNav } from './nav.tsx';
import { useChapterProgress } from './progress.ts';
import { useRoster } from './roster.ts';

const GUIDE_TOC = CHAPTERS.filter(c => c.group !== 'me');
const ME_TOC = CHAPTERS.filter(c => c.group === 'me');

/** 本章條目（文章、關卡速查群組）：id 與選單上的名字（舊頁 app.js:131-136） */
const entriesOf = (ch: ChapterData) => ch.items.map(it => ({ id: it.id, label: it.title }));

/** 捲動定位（舊頁 app.js:170-182）：頂列底下 40px 那條線以上的最後一個條目 */
function useScrollSpy(ids: readonly string[]): string | null {
  const [cur, setCur] = useState<string | null>(null);
  useEffect(() => {
    let raf = 0;
    const run = () => {
      raf = 0;
      const line = (document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0) + 40;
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
  return <span className={cn('toc-p num', p.n === p.total && 'is-done')} aria-label={`已完成 ${p.n} / ${p.total} 步`}>{p.n}/{p.total}</span>;
}

function RowLabel({ c }: { c: ChapterData }) {
  return (
    <>
      <span className="toc-num num">{c.num}</span>
      <span className="toc-t">{c.short}</span>
      <ProgressTag id={c.id} />
      {isStep(c.id) && <ChevronRight className="toc-go" aria-hidden="true" />}
    </>
  );
}

/** ≥1280px 的左欄 */
function ChapterRail({ current, spy }: { current: ChapterData; spy: string | null }) {
  const box = useRef<HTMLElement>(null);
  const entries = useMemo(() => entriesOf(current), [current]);
  useEffect(() => {
    const on = box.current?.querySelector<HTMLElement>('[aria-current="location"]');
    const rail = box.current;
    if (!on || !rail) return;
    const r = on.getBoundingClientRect();
    const rr = rail.getBoundingClientRect();
    if (r.top < rr.top || r.bottom > rr.bottom) on.scrollIntoView({ block: 'nearest' });
  }, [spy]);
  const row = (c: ChapterData) => (
    <li key={c.id}>
      <a href={`#${c.id}`} className={cn('toc-item', c.id === current.id && 'is-here')} data-toc={c.id} aria-current={c.id === current.id ? 'page' : undefined}
        title={c.title}>
        <RowLabel c={c} />
      </a>
      {c.id === current.id && entries.length > 0 && (
        <ol className="toc-entries" aria-label="本章條目">
          {entries.map(e => (
            <li key={e.id}>
              <a href={`#${e.id}`} data-toc-item={e.id} aria-current={spy === e.id ? 'location' : undefined}>{e.label}</a>
            </li>
          ))}
        </ol>
      )}
    </li>
  );
  return (
    <nav className="toc" aria-label="章節" ref={box} data-scroll-key="toc">
      <h2 className="disp">章節</h2>
      <ol className="toc-list">{GUIDE_TOC.map(row)}</ol>
      <p className="toc-group">我的</p>
      <ol className="toc-list">{ME_TOC.map(row)}</ol>
    </nav>
  );
}

/** <1280px 的章節下拉（Base UI Menu） */
function ChapterPicker({ current, spy }: { current: ChapterData; spy: string | null }) {
  const nav = useNav();
  const entries = useMemo(() => entriesOf(current), [current]);
  const item = (c: ChapterData) => [
    <Menu.Item key={c.id} className={cn('pick-item', c.id === current.id && 'is-here')} onClick={() => nav.go(c.id)} data-toc={c.id}>
      <RowLabel c={c} />
    </Menu.Item>,
    ...(c.id === current.id
      ? entries.map(e => (
          <Menu.Item key={e.id} className={cn('pick-item pick-entry', spy === e.id && 'is-spy')} onClick={() => nav.go(e.id)} data-toc-item={e.id}>
            {e.label}
          </Menu.Item>
        ))
      : []),
  ];
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="pick-trigger" data-chapter-picker="">
        {current.num && <span className="toc-num num">{current.num}</span>}
        <span>{current.short}</span>
        <span className="pick-all">全部章節</span>
        <ChevronDown aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="pick-pos" sideOffset={6} align="start" collisionPadding={10}>
          <Menu.Popup className="pick-pop">
            <Menu.Group>{GUIDE_TOC.flatMap(item)}</Menu.Group>
            <Menu.Separator className="pick-sep" />
            <Menu.Group>
              <Menu.GroupLabel className="toc-group">我的</Menu.GroupLabel>
              {ME_TOC.flatMap(item)}
            </Menu.Group>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/** 名字 4 字以內直接用名字，太長才用暱稱（舊頁 render.js:19） */
const shortName = (code: string) => {
  const h = HERO.get(code)!;
  return h.name.length <= 4 || !h.nick ? h.name : h.nick.split('、')[0]!;
};

/** 「這章用到誰」：有／沒有來自「我有誰」的勾選（e7-guide-roster） */
function CastPanel({ ch, picker }: { ch: ChapterData; picker: ReactNode }) {
  const cast = useMemo(() => chapterCast(ch).filter(([c]) => HERO.has(c)), [ch]);
  const { owned } = useRoster();
  return (
    <aside className="cast" aria-label="這章用到誰" data-chrome="" data-scroll-key="cast">
      {picker}
      {cast.length > 0 && (
        <>
          <h2 className="disp">這章用到誰</h2>
          <ol>
            {cast.map(([c, n]) => (
              <li key={c} className={cn(elClass(HERO.get(c)!.attr), owned.size > 0 && !owned.has(c) ? 'is-lacking' : 'is-mine')}>
                <HeroLink code={c} className="cast-in" title={HERO.get(c)!.name}>
                  <Avatar code={c} size={36} />
                  <span className="cast-name">{shortName(c)}</span>
                  <span className="cast-n num">{n}</span>
                </HeroLink>
              </li>
            ))}
          </ol>
          <p className="cast-key">
            {owned.size > 0 ? '灰色頭像是你還沒有的角色。' : '在「我有誰」勾選角色後，這裡會標出你還沒有的。'}
            <span className="cast-unit">數字＝在這章的隊伍裡出現幾次</span>
          </p>
        </>
      )}
    </aside>
  );
}

export function GuideView() {
  const nav = useNav();
  const ch = CHAPTER.get(nav.view)!;
  const ids = useMemo(() => ch.items.map(it => it.id), [ch]);
  const spy = useScrollSpy(ids);
  const picker = <ChapterPicker current={ch} spy={spy} />;
  return (
    <div className="read">
      {nav.rail && <ChapterRail current={ch} spy={spy} />}
      <CastPanel ch={ch} picker={nav.wide ? null : picker} />
      <main className="doc">
        {nav.wide && !nav.rail && <div className="doc-picker">{picker}</div>}
        <Chapter key={ch.id} ch={ch} />
        <SiteFooter />
      </main>
    </div>
  );
}
