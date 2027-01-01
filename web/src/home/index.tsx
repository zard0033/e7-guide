// 首頁「現在」（2026-12-03 重做，方向 F；合約在 .impeccable/surfaces/web-src-app-tsx.md）：第一屏回答「現在該做什麼」。
// 左側導覽與搜尋列由外框（shell/Frame.tsx）畫。各模式推到哪（snapshot.json 的進度）、下一步（plan.steps，可勾）、先補誰的裝備（plan tier now 的目標＋content/priority.ts 算出的空格，一隻一列）。
// 和養成順序章 ch-plan 用同一份資料，但是獨立的一頁（view「now」），不沿用 plan-* 的元素 id，深連結與搜尋照舊落在 ch-plan。
// 下一步是星軌（ui/StarSteps.tsx），勾選存在 e7-guide-done，key 是「now:標題」（plan.steps 沒有 id；用標題不用順序，改順序也不會勾錯）。
import { Fragment } from 'react';
import { DATA, HERO, avatarSrc, bigAvatarSrc } from '@/content/load.ts';
import { gapText, priority } from '@/content/priority.ts';
import { firstPending, nextState } from '@/content/progress.ts';
import type { MountModule } from '@/shell/mounts.ts';
import { SiteFooter } from '@/shell/Footer.tsx';
import { HOME_VIEW } from '@/shell/locate.ts';
import { useNav } from '@/shell/nav.tsx';
import { PageHead } from '@/shell/PageHead.tsx';
import { cn } from '@/ui/cn.ts';
import { elClass } from '@/ui/glyphs.tsx';
import { Emph, HeroText, NAMES } from '@/ui/hero.tsx';
import { SrcLink } from '@/ui/SrcLink.tsx';
import { StarSteps } from '@/ui/StarSteps.tsx';
import { MODE_CHAPTER } from '@/guide/here.tsx';
import './home.css';

const PLAN = DATA.plan;
const SNAP = DATA.snapshot;
const PRIORITY = priority({ snapshot: SNAP, plan: PLAN, teams: DATA.teams, gear: DATA.gear, chapters: DATA.chapters, names: NAMES });
/** 「2026-12-02」→「12/2」 */
const monthDay = (d: string) => d.slice(5).split('-').map(Number).join('/');


function Av({ code, size, big }: { code: string; size: number; big?: boolean }) {
  const src = big ? bigAvatarSrc(code) : avatarSrc(code);
  return (
    <span className={cn('h-av', elClass(HERO.get(code)?.attr))} style={{ width: size, height: size }}>
      {src && <img src={src} alt="" width={size} height={size} loading="lazy" decoding="async" draggable={false} />}
    </span>
  );
}

function Modes() {
  const nav = useNav();
  return (
    <section className="h-modes" aria-labelledby="h-modes-h">
      <h2 id="h-modes-h" className="h-h2">各模式推到哪</h2>
      <ul className="h-mode-list">
        {PLAN.progress.map(p => {
          const ch = MODE_CHAPTER[p.mode];
          const { now, date, done } = SNAP.progress[p.mode]!;
          const first = firstPending(p.mode, now, p.next); // 已到的節點不再當「下一步」
          const left = first && nextState(p.mode, now, first.at).left;
          return (
            <li key={p.mode} className={cn('h-mode', ch && 'is-link')}>
              <span className="h-mode-name">{p.mode}</span>
              <span className="h-mode-now">{now}</span>
              {done && <span className="h-mode-done">{done}</span>}
              {date < SNAP.date && <span className="h-mode-date">{monthDay(date)} 的資料</span>}
              {left && <span className="h-mode-left">{first!.k}，{left}</span>}
              {ch && <button type="button" className="h-mode-go" onClick={() => nav.go(ch, { from: true })}>看{p.mode}怎麼打</button>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const nameOf = (code: string, text = HERO.get(code)?.name ?? code) => <span className={cn('h-pri-name', elClass(HERO.get(code)?.attr))}>{text}</span>;

/** 養成順序「先補裝」的露在外面（寫目標，有空格也寫）；其他裝備有空格或沒練滿的收起來（寫缺什麼）。一隻只出現一次 */
const GAPS = new Map(PRIORITY.rows.map(r => [r.code, gapText(r)]));
const NOW = PLAN.plan.filter(p => p.tier === 'now');
const FIRST = NOW.map(t => ({ code: t.code, name: t.alias, need: [t.need ?? t.gear, GAPS.get(t.code)].filter(Boolean).join('；') }));
const REST = PRIORITY.rows.filter(r => !NOW.some(t => t.code === r.code)).map(r => ({ code: r.code, name: undefined, need: gapText(r) }));

function GearList({ rows }: { rows: readonly { code: string; name: string | undefined; need: string }[] }) {
  return (
    <ol className="h-pri-list">
      {rows.map(r => (
        <li key={r.code}>
          <Av code={r.code} size={44} big />
          <span className="h-pri-tx">
            {nameOf(r.code, r.name)}
            <span className="h-pri-why">{r.need}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function Gear() {
  const unseen = PRIORITY.unseen.filter(c => !NOW.some(t => t.code === c));
  return (
    <section className="h-pri" aria-labelledby="h-pri-h">
      <h2 id="h-pri-h" className="h-h2">先補誰的裝備</h2>
      <GearList rows={FIRST} />
      {REST.length + unseen.length > 0 && (
        <details className="fold">
          <summary>其他有空格或沒練滿的（{REST.length + unseen.length} 隻）</summary>
          <GearList rows={REST} />
          {unseen.length > 0 && <p className="h-pri-unseen">沒看過裝備：{unseen.map((c, i) => <Fragment key={c}>{i > 0 && '、'}{nameOf(c)}</Fragment>)}</p>}
        </details>
      )}
    </section>
  );
}

function NextSteps() {
  return (
    <section className="h-next" aria-labelledby="h-next-h">
      <h2 id="h-next-h" className="h-h2">下一步</h2>
      <StarSteps steps={PLAN.steps} idBase="h-step" title={t => <Emph on><HeroText text={t} /></Emph>} body={b => <Emph on><HeroText text={b} /></Emph>}
        tail={([, , s]) => <>{' '}<SrcLink id={s} /></>} />
    </section>
  );
}

export function HomeView() {
  return (
    <main className="h-page home" id={HOME_VIEW}>
      <PageHead view={HOME_VIEW} as="h1" title="現在該做什麼" meta={`進度照你 ${SNAP.date} 截圖`} />
      <Modes />
      <NextSteps />
      <Gear />
      <SiteFooter />
    </main>
  );
}

export const mount: MountModule = { home: HomeView, ids: { [HOME_VIEW]: HOME_VIEW } };
