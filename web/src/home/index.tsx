// 首頁「現在」（2026-12-03 重做，方向 F；合約在 .impeccable/surfaces/web-src-app-tsx.md）：第一屏回答「現在該做什麼」。
// 左側導覽與搜尋列由外框（shell/Frame.tsx）畫。各模式推到哪（snapshot.json 的進度）、誰還有空格（content/priority.ts）、下一步（plan.steps，可勾）、先補誰的裝備（plan tier now，寫 need）、我的陣容。
// 和養成順序章 ch-plan 用同一份資料，但是獨立的一頁（view「now」），不沿用 plan-* 的元素 id，深連結與搜尋照舊落在 ch-plan。
// 下一步是星軌（ui/StarSteps.tsx），勾選存在 e7-guide-done，key 是「now:標題」（plan.steps 沒有 id；用標題不用順序，改順序也不會勾錯）。
import { Fragment } from 'react';
import { DATA, HERO, avatarSrc, bigAvatarSrc } from '@/content/load.ts';
import { priority, reasons } from '@/content/priority.ts';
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
const MODE_LABEL: Record<string, string> = { gvg: '騎士團戰', arena: '競技場' };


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
              {first && <p className="h-mode-next"><b>{first.k}</b>{left && <span className="h-mode-left">{left}</span>}<Emph on><HeroText text={first.text} /></Emph></p>}
              {first && <SrcLink id={first.src} />}{/* 在三行截斷的外面，才不會被切掉 */}
              {ch && <button type="button" className="h-mode-go" onClick={() => nav.go(ch, { from: true })}>看{p.mode}怎麼打</button>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** 關卡代碼（4-10-5）不在連字號斷行 */
const noBreakCodes = (t: string) => t.split(/([0-9]+(?:-[0-9]+)+)/).map((x, i) => (i % 2 ? <span key={i} className="h-pri-code">{x}</span> : x));

const nameOf = (code: string) => <span className={cn('h-pri-name', elClass(HERO.get(code)?.attr))}>{HERO.get(code)?.name ?? code}</span>;

function Priority() {
  const { rows, unseen } = PRIORITY;
  return (
    <section className="h-pri" aria-labelledby="h-pri-h">
      <h2 id="h-pri-h" className="h-h2">誰還有空格</h2>
      <p className="h-pri-lead">裝備格空著或還沒練滿的角色，照養成順序和用到幾次排。</p>
      {rows.length ? (
        <ol className="h-pri-list">
          {rows.slice(0, 5).map(r => (
            <li key={r.code}>
              <Av code={r.code} size={44} big />
              <span className="h-pri-tx">
                {nameOf(r.code)}
                {reasons(r).map((t, i) => <span key={i} className="h-pri-why">{noBreakCodes(t)}</span>)}
              </span>
            </li>
          ))}
        </ol>
      ) : <p className="h-pri-none">看過的角色裝備都穿滿了，照右邊的數值補。</p>}
      {unseen.length > 0 && <p className="h-pri-unseen">沒看過裝備：{unseen.map((c, i) => <Fragment key={c}>{i > 0 && '、'}{nameOf(c)}</Fragment>)}</p>}
    </section>
  );
}

function NextSteps() {
  return (
    <section className="h-next" aria-labelledby="h-next-h">
      <h2 id="h-next-h" className="h-h2">下一步</h2>
      <StarSteps steps={PLAN.steps} idBase="h-step" title={t => t} body={b => <Emph on><HeroText text={b} /></Emph>}
        tail={([, , s]) => <>{' '}<SrcLink id={s} /></>} />
    </section>
  );
}

function Side() {
  const train = PLAN.plan.filter(p => p.tier === 'now');
  return (
    <aside className="h-side">
      <section aria-labelledby="h-train-h">
        <h2 id="h-train-h" className="h-h2">先補誰的裝備</h2>
        <ul className="h-train">
          {train.map(t => (
            <li key={t.code}>
              <Av code={t.code} size={44} big />
              <span className="h-train-tx">
                <span className={cn('h-train-name', elClass(HERO.get(t.code)?.attr))}>{t.alias}</span>
                <span className="h-train-gear">{t.need ?? t.gear}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="h-teams-h">
        <h2 id="h-teams-h" className="h-h2">我的陣容</h2>
        <ul className="h-teams">
          {DATA.teams.map(t => (
            <li key={t.id}>
              <a href={`#${t.id}`} className="h-team">
                <span className="h-team-name"><span className="h-team-mode">{MODE_LABEL[t.mode]}</span>{t.short}</span>
                <span className="h-team-avs">{t.members.map(c => <Av key={c} code={c} size={32} />)}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}

export function HomeView() {
  return (
    <main className="h-page home" id={HOME_VIEW}>
      <PageHead view={HOME_VIEW} as="h1" title="現在該做什麼" meta={`進度照你 ${SNAP.date} 截圖`} />
      <Modes />
      <div className="h-cols">
        <div className="h-main">
          <Priority />
          <NextSteps />
        </div>
        <Side />
      </div>
      <SiteFooter />
    </main>
  );
}

export const mount: MountModule = { home: HomeView, ids: { [HOME_VIEW]: HOME_VIEW } };
