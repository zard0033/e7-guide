// D、E 兩個方向共用的資訊結構（2026-12-03 重想）：第一屏回答「現在該做什麼」，關卡／模式與陣容都在一步之內。
// 兩個方向只換外觀（d.css、e.css），結構與資料完全相同；資料走正式站的 virtual:e7-content，角色名裝飾沿用 web/src 的元件。
import { useState, type ReactNode } from 'react'
import { DATA, HERO, CHAPTERS, bigAvatarSrc, avatarSrc } from '../../../../web/src/content/load.ts'
import { Html } from '../../../../web/src/blocks/Html.tsx'
import { Emph, HeroText, TeamChip } from '../../../../web/src/ui/hero.tsx'
import { elClass } from '../../../../web/src/ui/glyphs.tsx'

export type View = 'now' | 'abyss'

const PLAN = DATA.plan
const TEAMS = DATA.teams
const ABYSS = CHAPTERS.find(c => c.id === 'ch-abyss')!
const MODE_LABEL: Record<string, string> = { gvg: '騎士團戰', arena: '競技場' }
/** 目前推到的深淵層數（plan.json progress 的「深淵 70 層」） */
const ABYSS_NOW = Number(PLAN.progress.find(p => p.mode === '深淵')?.now.match(/\d+/)?.[0] ?? 0)

/** 左側導覽：「現在」「關卡與模式」「陣容」在前，查單隻角色的配裝與名詞對照放後面 */
const GUIDE_GROUPS: { label: string; ids: string[] }[] = [
  { label: '推進', ids: ['ch-story', 'ch-abyss', 'ch-modes', 'ch-day1', 'ch-guide'] },
  { label: '日常與資源', ids: ['ch-daily', 'ch-res', 'ch-gear'] },
  { label: '對戰', ids: ['ch-pvp'] },
  { label: '入門', ids: ['ch-overview', 'ch-start', 'core-team', 'ch-faq'] },
]

interface RailProps { view: View; go: (v: View) => void; brand: ReactNode }

function Rail({ view, go, brand }: RailProps) {
  const ch = (id: string) => CHAPTERS.find(c => c.id === id)
  return (
    <nav className="n-rail" aria-label="導覽">
      <div className="n-brand">{brand}</div>
      <ul className="n-primary">
        <li><button type="button" aria-current={view === 'now' ? 'page' : undefined} onClick={() => go('now')}>現在</button></li>
        <li><button type="button" disabled title="樣張只做了「現在」與「深淵」">陣容</button></li>
      </ul>
      {GUIDE_GROUPS.map(g => (
        <div className="n-group" key={g.label}>
          <h2 className="n-group-h">{g.label}</h2>
          <ul>
            {g.ids.map(id => {
              const c = ch(id)
              if (!c) return null
              const here = id === 'ch-abyss' && view === 'abyss'
              return (
                <li key={id}>
                  <button type="button" aria-current={here ? 'page' : undefined} disabled={id !== 'ch-abyss'}
                    onClick={() => id === 'ch-abyss' && go('abyss')}>
                    {c.short}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
      <ul className="n-tertiary">
        <li><button type="button" disabled>角色配裝</button></li>
        <li><button type="button" disabled>名詞對照</button></li>
      </ul>
    </nav>
  )
}

function Search() {
  return (
    <label className="n-search">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
      <input type="search" placeholder="問關卡、角色或模式，例如：深淵 92" />
      <kbd>/</kbd>
    </label>
  )
}

function Av({ code, size, big }: { code: string; size: number; big?: boolean }) {
  const src = big ? bigAvatarSrc(code) : avatarSrc(code)
  const h = HERO.get(code)
  return (
    <span className={`n-av ${elClass(h?.attr)}`} style={{ width: size, height: size }}>
      {src && <img src={src} alt="" width={size} height={size} loading="lazy" draggable={false} />}
    </span>
  )
}

/** 首頁：下一步清單（plan.steps）、這階段練誰（plan tier now）、各模式推到哪（plan.progress）、陣容速覽 */
function Now({ go }: { go: (v: View) => void }) {
  const [done, setDone] = useState<Set<number>>(new Set())
  const toggle = (i: number) => setDone(d => { const n = new Set(d); if (n.has(i)) n.delete(i); else n.add(i); return n })
  const train = PLAN.plan.filter(p => p.tier === 'now')
  return (
    <div className="n-page n-now">
      <header className="n-head">
        <h1 className="n-title"><span className="n-title-big" aria-hidden="true">NOW</span><span className="n-title-zh">現在該做什麼</span></h1>
        <p className="n-head-meta">進度照你 {PLAN.statusDate}</p>
      </header>

      <section className="n-modes" aria-labelledby="modes-h">
        <h2 id="modes-h" className="n-h2">各模式推到哪</h2>
        <ul className="n-mode-list">
          {PLAN.progress.map(p => {
            const isAbyss = p.mode === '深淵'
            return (
              <li key={p.mode} className={isAbyss ? 'n-mode is-link' : 'n-mode'}>
                <div className="n-mode-top">
                  <span className="n-mode-name">{p.mode}</span>
                  <span className="n-mode-now">{p.now}</span>
                </div>
                <p className="n-mode-next"><b>{p.next[0][0]}</b><Emph on><HeroText text={p.next[0][1]} /></Emph></p>
                {isAbyss && <button type="button" className="n-mode-go" onClick={() => go('abyss')}>看深淵怎麼打</button>}
              </li>
            )
          })}
        </ul>
      </section>

      <section className="n-next" aria-labelledby="next-h">
        <h2 id="next-h" className="n-h2">下一步</h2>
        <ol className="n-steps">
          {PLAN.steps.map(([title, body], i) => (
            <li key={title} className={done.has(i) ? 'is-done' : undefined}>
              <label className="n-step">
                <input type="checkbox" checked={done.has(i)} onChange={() => toggle(i)} />
                <span className="n-step-num">{String(i + 1).padStart(2, '0')}</span>
                <span className="n-step-body">
                  <span className="n-step-t">{title}</span>
                  <span className="n-step-d"><Emph on><HeroText text={body} /></Emph></span>
                </span>
              </label>
            </li>
          ))}
        </ol>
      </section>

      <aside className="n-side">
        <section aria-labelledby="train-h">
          <h2 id="train-h" className="n-h2">這階段練誰</h2>
          <ul className="n-train">
            {train.map(t => (
              <li key={t.code}>
                <Av code={t.code} size={44} big />
                <span className="n-train-tx">
                  <span className={`n-train-name ${elClass(HERO.get(t.code)?.attr)}`}>{t.alias}</span>
                  <span className="n-train-gear">{t.gear}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="teams-h">
          <h2 id="teams-h" className="n-h2">我的陣容</h2>
          <ul className="n-teams">
            {TEAMS.map(t => (
              <li key={t.id}>
                <span className="n-team-name"><span className="n-team-mode">{MODE_LABEL[t.mode]}</span>{t.short}</span>
                <span className="n-team-avs">{t.members.map(c => <Av key={c} code={c} size={32} />)}</span>
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  )
}

type Stages = Extract<(typeof ABYSS.items)[number], { kind: 'stages' }>
type Article = Extract<(typeof ABYSS.items)[number], { kind: 'article' }>

/** 深淵：分段換隊的總表（標出「你在這」），接著樓層速查 */
function Abyss() {
  const general = ABYSS.items.find((it): it is Article => it.id === 'abyss-general')!
  const table = general.body.find(b => b.type === 'table') as { type: 'table'; head: string[]; rows: string[][] }
  const rest = general.body.filter(b => b.type !== 'table')
  const floors = ABYSS.items.filter((it): it is Stages => it.kind === 'stages' && it.id !== 'stages-challenge')
  /** 下一個要打的：速查表裡第一個不低於目前層數的樓層 */
  const nextFloor = floors.flatMap(g => g.stages.map(s => Number(s.key.match(/\d+/)?.[0] ?? 0))).find(n => n >= ABYSS_NOW)
  const inBand = (band: string) => {
    const [a, b] = band.split('–').map(Number)
    return ABYSS_NOW >= a && ABYSS_NOW <= b
  }
  return (
    <div className="n-page n-abyss">
      <header className="n-head">
        <h1 className="n-title"><span className="n-title-big" aria-hidden="true">ABYSS</span><span className="n-title-zh">{ABYSS.title}</span></h1>
        <p className="n-head-meta">你在 <b className="n-now-num">{ABYSS_NOW}</b> 層</p>
      </header>

      <section aria-labelledby="bands-h">
        <h2 id="bands-h" className="n-h2">{general.title}</h2>
        <table className="n-table n-bands">
          <thead><tr>{table.head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
          <tbody>
            {table.rows.map(r => (
              <tr key={r[0]} className={inBand(r[0]) ? 'is-here' : undefined}>
                <th scope="row"><span className="n-band">{r[0]}</span>{inBand(r[0]) && <span className="n-here">你在這</span>}</th>
                <td><Html html={r[1]} /></td>
                <td><Emph on><Html html={r[2]} /></Emph></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="n-prose">
          {rest.map((b, i) => b.type === 'ul'
            ? <ul key={i}>{b.items.map((x, j) => <li key={j}><Emph on><Html html={x} /></Emph></li>)}</ul>
            : b.type === 'p' ? <p key={i}><Emph on><Html html={b.html} /></Emph></p> : null)}
        </div>
      </section>

      {floors.map(g => (
        <section key={g.id} aria-labelledby={`${g.id}-h`}>
          <h2 id={`${g.id}-h`} className="n-h2">{g.title}</h2>
          <ol className="n-floors">
            {g.stages.map(s => {
              const n = Number(s.key.match(/\d+/)?.[0] ?? 0)
              return (
                <li key={s.entry} className={n === nextFloor ? 'is-here' : n < ABYSS_NOW ? 'is-past' : undefined}>
                  <span className="n-floor"><span>{n}<small>層</small></span>{n === nextFloor && <span className="n-here">下一關</span>}</span>
                  {s.team
                    ? <span className="team">{s.team.members.map(m => <TeamChip key={m.raw} text={m.shown} note={m.note || undefined} />)}</span>
                    : <span className="n-floor-same">同上一段的隊伍</span>}
                  <span className="n-floor-note"><Emph on><HeroText text={s.lines.join(' ')} /></Emph></span>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </div>
  )
}

export function NextShell({ root, brand }: { root: string; brand: ReactNode }) {
  const [view, setView] = useState<View>(() => (new URLSearchParams(location.search).get('v') === 'abyss' ? 'abyss' : 'now'))
  const go = (v: View) => {
    const u = new URL(location.href)
    u.searchParams.set('v', v)
    history.replaceState(history.state, '', u)
    window.scrollTo(0, 0)
    setView(v)
  }
  return (
    <div className={`n-root ${root}`}>
      <Rail view={view} go={go} brand={brand} />
      <div className="n-main">
        <div className="n-top"><Search /></div>
        {view === 'now' ? <Now go={go} /> : <Abyss />}
      </div>
    </div>
  )
}
