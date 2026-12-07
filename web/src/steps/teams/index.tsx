// 能配什麼（計畫 3.2、DESIGN.md「隊伍卡」）：每隊一張精簡的隊伍卡（模式、隊名、副標、成員格位、可收合的打法與出處），
// 下面是陣容說明 my-teams。刻意不同 8：舊隊伍卡裡每位成員的配裝摘要（build/render.js:134-162）不放這裡，配裝集中在「怎麼穿」。
// 名字裝飾的範圍同舊頁：只有打法、出處，以這隊成員優先（render.js:181）；my-teams 照一般條目，不給 prefer。
import { motion } from 'motion/react';
import { DATA, GEAR_CODES, HERO, bigAvatarSrc, itemsOf } from '@/content/load.ts';
import type { Article as ArticleItem, Teams } from '@/content/schema.ts';
import { Html } from '@/blocks/Html.tsx';
import { Article } from '@/guide/Article.tsx';
import type { MountModule } from '@/shell/mounts.ts';
import { useKeepOpen } from '@/shell/keepOpen.ts';
import { useRoster } from '@/shell/roster.ts';
import { Chrome } from '@/ui/Chrome.tsx';
import { cn } from '@/ui/cn.ts';
import { elClass } from '@/ui/glyphs.tsx';
import { Emph, HeroLink } from '@/ui/hero.tsx';
import './teams.css';

type Team = Teams[number];

const MODE: Record<Team['mode'], string> = { gvg: '騎士團戰', arena: '競技場' };
/** 隊伍卡依缺人數重排（DESIGN.md「動態」：隊伍卡重排 0.3s、bounce 0）；減少動態時 MotionConfig 會關掉 layout 動畫 */
const REORDER = { type: 'spring', bounce: 0, duration: 0.3 } as const;
const NOTES: readonly ArticleItem[] = itemsOf('ch-teams').filter((it): it is ArticleItem => it.kind === 'article');

/** 成員格位：有配裝的角色整格是 #gear-<代碼> 連結，名字下加「配裝」小標；沒有的角色只是一般文字 */
function Slot({ code, front, lacking }: { code: string; front: boolean; lacking: boolean }) {
  const h = HERO.get(code);
  const src = bigAvatarSrc(code);
  return (
    <li className={cn('slot', elClass(h?.attr), lacking && 'is-lacking')}>
      <HeroLink code={code} className="slot-in">
        <span className="slot-av">
          {src && <img src={src} width={72} height={72} alt="" loading="lazy" decoding="async" draggable={false} />}
          {front && <Chrome className="slot-front">前</Chrome>}
        </span>
        <span className="slot-name">{h?.name ?? code}</span>
        {GEAR_CODES.has(code) && <Chrome className="slot-go">配裝</Chrome>}
      </HeroLink>
    </li>
  );
}

/**
 * 一張隊伍卡。打法、出處收起時仍在 DOM（計畫 3.2），用 inert 讓裡面的連結收起時點不到也跳不進去；
 * 展開的高度與透明度用 CSS 轉場（減少動態時 teams.css 直接開合）。收合區不放 id：A9 用最近的 id 判斷名字出現在哪一隊。
 */
function TeamCard({ t, owned }: { t: Team; owned: ReadonlySet<string> }) {
  const [open, setOpen] = useKeepOpen(`team:${t.id}`); // 跳去配裝再上一頁回來時，打法維持展開（nav.tsx）
  const lacking = (c: string) => owned.size > 0 && !owned.has(c);
  const miss = t.members.filter(lacking).length;
  return (
    <motion.article layout="position" transition={REORDER} id={t.id} className={cn('tcard', miss > 0 && 'is-miss')}>
      <header className="tcard-h">
        <span className="tcard-mode">{MODE[t.mode]}</span>
        <h3 className="tcard-name">
          {t.short}
          {t.sub && <span className="tcard-sub">{t.sub}</span>}
        </h3>
        {owned.size > 0 && <Chrome className={cn('status', miss ? 'miss' : 'ok')}>{miss ? `缺 ${miss}` : '可組'}</Chrome>}
      </header>
      <ol className="slots">
        {t.members.map((c, i) => <Slot key={c} code={c} front={i === 0} lacking={lacking(c)} />)}
      </ol>
      <button type="button" className="tcard-toggle" data-team-toggle="" data-chrome="" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        {open ? '收起打法' : '打法'}
      </button>
      <div className={cn('tcard-more', open && 'is-open')} inert={!open}>
        <div className="tcard-more-in">
          <Emph on prefer={t.members}>
            <p className="tcard-play"><Html html={t.play} /></p>
            <p className="tcard-src"><span className="tcard-k">出處</span><Html html={t.src} /></p>
          </Emph>
        </div>
      </div>
    </motion.article>
  );
}

function TeamsStep() {
  const { owned } = useRoster();
  const missOf = (t: Team) => t.members.filter(c => !owned.has(c)).length;
  // 沒有勾任何角色時照 teams.json 的順序；有勾時依缺人數由少到多（穩定排序，計畫 3.2）
  const teams = owned.size > 0 ? [...DATA.teams].sort((a, b) => missOf(a) - missOf(b)) : DATA.teams;
  return (
    <div className="teams-step">
      <div className="tcards">
        {teams.map(t => <TeamCard key={t.id} t={t} owned={owned} />)}
      </div>
      {NOTES.map(it => <Article key={it.id} it={it} />)}
    </div>
  );
}

export const mount: MountModule = { steps: { 'ch-teams': TeamsStep } };
