// 攻略章節（方向 F）：一次一章。章節選單在左側導覽（shell/Rail.tsx），這裡畫頁首＋內文，以及「這章用到誰」：
//   ≥1280px 右欄（黏在黏頂列底下）；以下在頁首下方橫列；這章沒有隊伍就不畫，也不留欄。
import { useMemo } from 'react';
import { CHAPTER, HERO } from '@/content/load.ts';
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

/** 「這章用到誰」：有／沒有來自「我的角色」的勾選（e7-guide-roster）；這章沒有隊伍時整塊不畫 */
function CastPanel({ cast }: { cast: readonly (readonly [string, number])[] }) {
  const { owned } = useRoster();
  return (
    <aside className="cast" aria-label="這章用到誰" data-chrome="" data-scroll-key="cast">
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
        {owned.size > 0 ? '灰色頭像是你還沒有的角色。' : `在「${CHAPTER.get('ch-roster')!.short}」勾選角色後，這裡會標出你還沒有的。`}
        <span className="cast-unit">數字＝在這章的隊伍裡出現幾次</span>
      </p>
    </aside>
  );
}

export function GuideView() {
  const nav = useNav();
  const ch = CHAPTER.get(nav.view)!;
  const cast = useMemo(() => chapterCast(ch).filter(([c]) => HERO.has(c)), [ch]);
  const panel = cast.length > 0 ? <CastPanel key={ch.id} cast={cast} /> : null; // key：換章重掛，右欄跟內文一起淡入
  return (
    <div className={cn('read', panel && 'has-cast')}>
      <main className="doc">
        <Chapter key={ch.id} ch={ch} afterHead={nav.rail ? undefined : panel} />
        <SiteFooter />
      </main>
      {nav.rail && panel}
    </div>
  );
}
