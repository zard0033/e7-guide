// 首頁「現在」（2026-12-03 重做，方向 F；合約在 .impeccable/surfaces/web-src-app-tsx.md）：第一屏回答「現在該做什麼」。
// 各模式推到哪（plan.progress）、下一步（plan.steps，可勾）、這階段練誰（plan tier now）、我的陣容。
// 和養成順序章 ch-plan 用同一份資料，但是獨立的一頁（view「now」），不沿用 plan-* 的元素 id，深連結與搜尋照舊落在 ch-plan。
// 下一步的勾選存在 e7-guide-done，key 是「now:標題」（plan.steps 沒有 id；用標題不用順序，改順序也不會勾錯）。
import { CHAPTERS, DATA, HERO, avatarSrc, bigAvatarSrc } from '@/content/load.ts';
import type { MountModule } from '@/shell/mounts.ts';
import { HOME_VIEW } from '@/shell/locate.ts';
import { useNav } from '@/shell/nav.tsx';
import { setDone, useDone } from '@/shell/progress.ts';
import { cn } from '@/ui/cn.ts';
import { elClass } from '@/ui/glyphs.tsx';
import { Emph, HeroText } from '@/ui/hero.tsx';
import './home.css';

const PLAN = DATA.plan;
const MODE_LABEL: Record<string, string> = { gvg: '騎士團戰', arena: '競技場' };
const stepKey = (title: string) => `now:${title}`;

/** 左側導覽的分組：「我的」在前，章節依推進／日常與資源／對戰／入門；site.json 有、這裡沒列到的章節自動放進「其他」 */
const GROUPS: { label: string; ids: string[] }[] = [
  { label: '我的', ids: ['ch-teams', 'ch-roster', 'ch-wardrobe', 'ch-plan'] },
  { label: '推進', ids: ['ch-story', 'ch-abyss', 'ch-modes', 'ch-day1', 'ch-guide'] },
  { label: '日常與資源', ids: ['ch-daily', 'ch-res', 'ch-gear'] },
  { label: '對戰', ids: ['ch-pvp'] },
  { label: '入門', ids: ['ch-overview', 'ch-start', 'core-team', 'ch-faq'] },
];
const LISTED = new Set(GROUPS.flatMap(g => g.ids));
const RAIL = [...GROUPS, { label: '其他', ids: CHAPTERS.map(c => c.id).filter(id => !LISTED.has(id)) }]
  .map(g => ({ label: g.label, chapters: g.ids.flatMap(id => CHAPTERS.filter(c => c.id === id)) }))
  .filter(g => g.chapters.length);
/** 進度卡對到的章節：點卡片進那一章 */
const MODE_CHAPTER: Record<string, string> = { 主線: 'ch-story', 深淵: 'ch-abyss' };

function Rail() {
  const nav = useNav();
  return (
    <nav className="h-rail" aria-label="導覽">
      <p className="h-brand"><span className="h-brand-word">E7 GUIDE</span><span className="h-brand-sub">第七史詩・原石鑄界</span></p>
      <ul className="h-primary">
        <li><button type="button" data-nav={HOME_VIEW} aria-current={nav.view === HOME_VIEW ? 'page' : undefined} onClick={() => nav.go(HOME_VIEW)}>現在</button></li>
      </ul>
      {RAIL.map(g => (
        <div className="h-group" key={g.label}>
          <h2 className="h-group-h">{g.label}</h2>
          <ul>
            {g.chapters.map(c => (
              <li key={c.id}>
                <button type="button" data-toc={c.id} onClick={() => nav.go(c.id)}>{c.short}</button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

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
          const first = p.next[0];
          return (
            <li key={p.mode} className={cn('h-mode', ch && 'is-link')}>
              <span className="h-mode-name">{p.mode}</span>
              <span className="h-mode-now">{p.now}</span>
              {first && <p className="h-mode-next"><b>{first[0]}</b><Emph on><HeroText text={first[1]} /></Emph></p>}
              {ch && <button type="button" className="h-mode-go" onClick={() => nav.go(ch)}>看{p.mode}怎麼打</button>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function NextSteps() {
  const done = useDone();
  const firstOpen = PLAN.steps.find(([t]) => !done.has(stepKey(t)))?.[0];
  return (
    <section className="h-next" aria-labelledby="h-next-h">
      <h2 id="h-next-h" className="h-h2">下一步</h2>
      <ol className="h-steps">
        {PLAN.steps.map(([title, body], i) => {
          const key = stepKey(title);
          const on = done.has(key);
          return (
            <li key={title} className={cn(on && 'is-done', title === firstOpen && 'is-current')}>
              <label className="h-step">
                <input type="checkbox" checked={on} onChange={e => setDone(key, e.currentTarget.checked)} aria-describedby={`h-step-${i}`} />
                <span className="h-step-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <span className="h-step-body">
                  <span className="h-step-t">{title}</span>
                  <span className="h-step-d" id={`h-step-${i}`}><Emph on><HeroText text={body} /></Emph></span>
                </span>
              </label>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Side() {
  const train = PLAN.plan.filter(p => p.tier === 'now');
  return (
    <aside className="h-side">
      <section aria-labelledby="h-train-h">
        <h2 id="h-train-h" className="h-h2">這階段練誰</h2>
        <ul className="h-train">
          {train.map(t => (
            <li key={t.code}>
              <Av code={t.code} size={44} big />
              <span className="h-train-tx">
                <span className={cn('h-train-name', elClass(HERO.get(t.code)?.attr))}>{t.alias}</span>
                <span className="h-train-gear">{t.gear}</span>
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

export function HomeView({ onSearch }: { onSearch?: (() => void) | undefined }) {
  return (
    <div className="home" id={HOME_VIEW}>
      <Rail />
      <div className="h-main">
        <div className="h-top">
          {onSearch && (
            <button type="button" className="h-search" onClick={onSearch} aria-keyshortcuts="/">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
              <span>問關卡、角色或模式，例如：深淵 92</span>
              <kbd>/</kbd>
            </button>
          )}
        </div>
        <main className="h-page">
          <header className="h-head">
            <h1 className="h-title"><span className="h-title-big" aria-hidden="true">NOW</span><span className="h-title-zh">現在該做什麼</span></h1>
            <p className="h-head-meta">進度照你 {PLAN.statusDate}</p>
          </header>
          <Modes />
          <div className="h-cols">
            <NextSteps />
            <Side />
          </div>
        </main>
      </div>
    </div>
  );
}

export const mount: MountModule = { home: HomeView, ids: { [HOME_VIEW]: HOME_VIEW } };
