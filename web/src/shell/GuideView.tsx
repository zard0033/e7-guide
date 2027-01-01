// 攻略章節（方向 F）：一次一章。章節選單在左側導覽（shell/Rail.tsx），這裡畫頁首＋內文，以及「這章用到誰」：
//   收在頁首下方一行，點開才列出來；這章沒有隊伍就不畫。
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
    <details className="cast fold" data-chrome="">
      <summary>這章用到誰（{cast.length} 隻）</summary>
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
    </details>
  );
}

export function GuideView() {
  const nav = useNav();
  const ch = CHAPTER.get(nav.view)!;
  const cast = useMemo(() => chapterCast(ch).filter(([c]) => HERO.has(c)), [ch]);
  return (
    <div className="read">
      <main className="doc">
        <Chapter key={ch.id} ch={ch} afterHead={cast.length > 0 && <CastPanel cast={cast} />} />
        <SiteFooter />
      </main>
    </div>
  );
}
