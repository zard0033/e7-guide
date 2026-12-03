// 攻略章節（方向 F）：一次一章。章節選單在左側導覽（shell/Rail.tsx），這裡畫頁首＋內文，以及「這章用到誰」：
//   ≥1280px 右欄（黏在黏頂列底下）；以下在頁首下方橫列。
import { useMemo } from 'react';
import { CHAPTER, HERO } from '@/content/load.ts';
import type { Chapter as ChapterData } from '@/content/schema.ts';
import { chapterCast } from '@/guide/cast.ts';
import { Chapter } from '@/guide/Chapter.tsx';
import { cn } from '@/ui/cn.ts';
import { elClass } from '@/ui/glyphs.tsx';
import { Avatar, HeroLink } from '@/ui/hero.tsx';
import { SiteFooter } from './Footer.tsx';
import { useNav } from './nav.tsx';
import { useRoster } from './roster.ts';

/** 名字 4 字以內直接用名字，太長才用暱稱（舊頁 render.js:19） */
const shortName = (code: string) => {
  const h = HERO.get(code)!;
  return h.name.length <= 4 || !h.nick ? h.name : h.nick.split('、')[0]!;
};

/** 「這章用到誰」：有／沒有來自「我有誰」的勾選（e7-guide-roster） */
function CastPanel({ ch }: { ch: ChapterData }) {
  const cast = useMemo(() => chapterCast(ch).filter(([c]) => HERO.has(c)), [ch]);
  const { owned } = useRoster();
  return (
    <aside className="cast" aria-label="這章用到誰" data-chrome="" data-scroll-key="cast">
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
  return (
    <div className="read">
      <main className="doc">
        <Chapter key={ch.id} ch={ch} afterHead={nav.rail ? undefined : <CastPanel ch={ch} />} />
        <SiteFooter />
      </main>
      {nav.rail && <CastPanel ch={ch} />}
    </div>
  );
}
