import { useCallback, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, BookOpen, Search, Shield, Swords, Users } from 'lucide-react'
import {
  ATTR, CHAPTER, GEAR, MODE_NAME, TEAMS, avBest, dispOk, hero, type Entry, type Hit, type Member, type StageGroup, type Team,
} from '@/shared/data'
import { useJumpNav, type JumpNav } from '@/shared/nav'
import { Avatar, HeroRef, Inline, Sigil, Stars, decorate, elClass } from '@/shared/ui'
import { GearBody } from '@/shared/gear'
import { Palette, useSlashKey } from '@/shared/Palette'
import { useRoster, type Roster } from '@/shared/roster'
import { cn } from '@/lib/utils'
import './a.css'

const TABS = [
  ['guide', '攻略', BookOpen],
  ['teams', '陣容', Swords],
  ['gear', '配裝', Shield],
  ['roster', '角色', Users],
] as const
const EASE = [0.23, 1, 0.32, 1] as const

const Disp = ({ text, as: Tag = 'span', className }: { text: string; as?: 'h1' | 'h2' | 'h3' | 'span'; className?: string }) => (
  <Tag className={cn(className, dispOk(text) ? 'disp' : 'disp-sys')}>{text}</Tag>
)

/** 自己畫的角飾：雙線轉角＋菱形寶石＋捲草 */
function Corner({ pos }: { pos: 'tl' | 'tr' | 'bl' | 'br' }) {
  return (
    <svg className={`a-corner a-corner-${pos}`} viewBox="0 0 56 56" aria-hidden="true">
      <path className="ln" d="M2 54V14Q2 2 14 2h40" />
      <path className="ln thin" d="M9 54V19q0-10 10-10h35" />
      <path className="ln thin" d="M27 9c7 0 9 7 3.5 9.5C26 20.5 22 16 25 12.5" />
      <path className="gem" d="M15 9.5 20.5 15 15 20.5 9.5 15z" />
      <circle className="gem" cx="54" cy="2" r="1.6" />
      <circle className="gem" cx="2" cy="54" r="1.6" />
    </svg>
  )
}
function Frame({ children, className, as: Tag = 'div', ...rest }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article'; id?: string; 'data-target'?: boolean }) {
  return (
    <Tag className={cn('a-frame', className)} {...rest}>
      <Corner pos="tl" /><Corner pos="tr" /><Corner pos="bl" /><Corner pos="br" />
      {children}
    </Tag>
  )
}

/** 星空：位置固定的點，不用亂數，每次畫面一樣 */
const SKY = Array.from({ length: 64 }, (_, i) => {
  const x = (i * 97.3) % 100
  const y = (i * 53.7 + (i % 7) * 11) % 100
  const r = i % 9 === 0 ? 1.6 : i % 3 === 0 ? 1 : 0.6
  return { x, y, r }
})
const CONSTELLATION = '8,70 18,42 31,55 44,24 57,38 70,18 84,46 93,30'

function Sky() {
  return (
    <svg className="a-sky" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {SKY.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r * 0.18} className={i % 9 === 0 ? 'big' : ''} />)}
      <polyline points={CONSTELLATION} className="lines" vectorEffect="non-scaling-stroke" />
      {CONSTELLATION.split(' ').map(p => {
        const [x, y] = p.split(',').map(Number)
        return <circle key={p} cx={x} cy={y} r={0.5} className="node" />
      })}
    </svg>
  )
}

export function DirA() {
  const root = useRef<HTMLDivElement>(null)
  const gearView = useCallback(() => 'gear', [])
  const nav = useJumpNav({ dir: 'a', initialView: 'guide', gearView, root })
  const roster = useRoster()
  const calm = useReducedMotion()
  const [pal, setPal] = useState(false)
  const [query, setQuery] = useState('')
  const openPal = useCallback(() => setPal(true), [])
  useSlashKey(openPal)

  const pick = (h: Hit) => {
    setPal(false)
    if (h.kind === 'gear') nav.jump(h.code)
    else if (h.kind === 'team') nav.reveal('teams', h.id, [h.id])
    else if (h.kind === 'entry') nav.reveal('guide', h.id, [h.id])
    else if (h.kind === 'stage') nav.reveal('guide', h.id, [h.group])
    else { roster.setQ(hero(h.code).name); nav.reveal('roster', 'a-roster') }
  }

  return (
    <div ref={root} className="dir-a">
      <header className="a-mast">
        <Sky />
        <div className="a-crest">
          <svg className="a-wing" viewBox="0 0 120 24" aria-hidden="true"><path d="M118 12H40M40 12c-10 0-14-8-24-8 6 3 6 13 0 16 10 0 14-8 24-8M30 12h-6" /><path className="gem" d="M118 7l5 5-5 5-5-5z" /></svg>
          <Disp as="h1" text="原石鑄界攻略" className="a-title" />
          <svg className="a-wing r" viewBox="0 0 120 24" aria-hidden="true"><path d="M118 12H40M40 12c-10 0-14-8-24-8 6 3 6 13 0 16 10 0 14-8 24-8M30 12h-6" /><path className="gem" d="M118 7l5 5-5 5-5-5z" /></svg>
        </div>
        <button type="button" className="a-search" onClick={openPal}>
          <Search aria-hidden="true" /><span>搜尋</span><kbd>/</kbd>
        </button>
      </header>

      <nav className="a-tabs" aria-label="主選單">
        {TABS.map(([v, label]) => (
          <button key={v} type="button" className="a-tab" aria-current={nav.view === v ? 'page' : undefined} onClick={() => nav.setView(v)}>
            <span>{label}</span>
            {nav.view === v && <motion.i layoutId="a-tab-gem" className="a-tab-gem" transition={{ type: 'spring', bounce: 0, duration: 0.35 }} />}
          </button>
        ))}
      </nav>

      <main className="a-stage">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={nav.view}
            data-view={nav.view}
            initial={calm ? { opacity: 0 } : { opacity: 0, y: 14, filter: 'blur(6px)' }}
            animate={calm ? { opacity: 1 } : { opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={calm ? { opacity: 0 } : { opacity: 0, y: -6, filter: 'blur(4px)', transition: { duration: 0.12, ease: 'easeIn' } }}
            transition={{ duration: 0.28, ease: EASE }}
          >
            {nav.view === 'guide' && <GuideA nav={nav} />}
            {nav.view === 'teams' && <TeamsA nav={nav} />}
            {nav.view === 'gear' && <GearA nav={nav} />}
            {nav.view === 'roster' && <RosterA r={roster} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <nav className="a-dock" aria-label="主選單">
        {TABS.map(([v, label, Icon]) => (
          <button key={v} type="button" aria-current={nav.view === v ? 'page' : undefined} onClick={() => nav.setView(v)}>
            <Icon aria-hidden="true" /><span>{label}</span>
          </button>
        ))}
      </nav>

      <AnimatePresence>
        {nav.canBack && (
          <motion.button
            type="button" className="a-back" onClick={nav.back}
            initial={{ opacity: 0, y: 12, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 8, x: '-50%' }}
            transition={{ duration: 0.22, ease: EASE }}
          >
            <ArrowLeft aria-hidden="true" />返回
          </motion.button>
        )}
      </AnimatePresence>

      <Palette open={pal} onOpenChange={setPal} onPick={pick} skin="pal-a" query={query} setQuery={setQuery} />
    </div>
  )
}

/* ---------- 攻略 ---------- */
function ChipA({ m, nav }: { m: Member; nav: JumpNav }) {
  return (
    <HeroRef code={m.code} onJump={nav.jump} className="a-chip" label={m.code ? hero(m.code).name : undefined}>
      {m.code ? <Avatar code={m.code} size={26} className="a-chip-av" /> : <span className="a-chip-av none" />}
      <span className="a-chip-tx">{m.label}{m.star && <sup>＊</sup>}</span>
    </HeroRef>
  )
}
const teamA = (nav: JumpNav) => (ms: Member[], key: string) => (
  <span className="a-team" key={key}>{ms.map((m, i) => <ChipA key={i} m={m} nav={nav} />)}</span>
)

function GuideA({ nav }: { nav: JumpNav }) {
  return (
    <div className="a-guide">
      <Frame className="a-opener" as="section">
        <div className="a-seal" aria-hidden="true">
          <svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="37" /><circle cx="40" cy="40" r="31" className="thin" />
            {Array.from({ length: 12 }, (_, i) => <path key={i} d="M40 3v5" transform={`rotate(${i * 30} 40 40)`} />)}</svg>
          <Disp text={CHAPTER.num} />
        </div>
        <Disp as="h2" text={CHAPTER.title} className="a-ch-title" />
      </Frame>
      {CHAPTER.items.map(it => it.kind === 'entry'
        ? <EntryA key={it.id} e={it} nav={nav} />
        : <StagesA key={it.id} g={it} nav={nav} />)}
    </div>
  )
}

function EntryA({ e, nav }: { e: Entry; nav: JumpNav }) {
  return (
    <Frame as="article" className="a-entry" id={e.id}>
      <Disp as="h3" text={e.title} className="a-h3" />
      {e.blocks.map((b, i) => {
        if (b.t === 'p') return <p key={i}><Inline segs={b.v} onJump={nav.jump} team={teamA(nav)} /></p>
        if (b.t === 'ul') return <ul key={i} className="a-ul">{b.items.map((li, j) => <li key={j}><Inline segs={li} onJump={nav.jump} team={teamA(nav)} /></li>)}</ul>
        return (
          <div key={i} className="a-table-wrap">
            <table className="a-table">
              <thead><tr>{b.head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
              <tbody>
                {b.rows.map((r, j) => (
                  <tr key={j}>
                    <th scope="row" className="num">{r[0].map(s => ('v' in s ? s.v : '')).join('')}</th>
                    <td><Inline segs={r[1]} onJump={nav.jump} team={teamA(nav)} /></td>
                    <td><Inline segs={r[2]} onJump={nav.jump} team={teamA(nav)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      })}
      {e.refs.length > 0 && (
        <details className="a-refs" open={nav.open.includes(e.id)} onToggle={ev => { if ((ev.target as HTMLDetailsElement).open !== nav.open.includes(e.id)) nav.toggle(e.id) }}>
          <summary>原文出處 <span className="num">{e.refs.length}</span> 則</summary>
          {e.refs.map((r, i) => (
            <blockquote key={i}>
              <p>{r.text}</p>
              <footer><a href={r.url} target="_blank" rel="noopener noreferrer">{r.where}</a></footer>
            </blockquote>
          ))}
        </details>
      )}
    </Frame>
  )
}

function StagesA({ g, nav }: { g: StageGroup; nav: JumpNav }) {
  const isOpen = nav.open.includes(g.id)
  return (
    <section className={cn('a-stages', isOpen && 'is-open')} id={g.id}>
      <button type="button" className="a-stages-h" aria-expanded={isOpen} onClick={() => nav.toggle(g.id)}>
        <Disp text={g.title} className="a-stages-title" />
        <span className="a-stages-n num">{g.count}</span>
        <svg className="a-caret" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div className="a-stages-body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.26, ease: EASE }}>
            {g.lead && <p className="a-lead">{g.lead}</p>}
            {g.src && <p className="a-src">出處 <a href={g.src.url} target="_blank" rel="noopener noreferrer">{g.src.where}</a></p>}
            <ol className="a-stage-list">
              {g.stages.map(s => (
                <li key={s.id} id={s.id} className="a-stg">
                  <span className="a-floor num">{s.key.replace(/\D/g, '')}</span>
                  <div className="a-stage-body">
                    {s.team.length > 0 && <span className="a-team">{s.team.map((m, i) => <ChipA key={i} m={m} nav={nav} />)}</span>}
                    <p><Inline segs={s.text} onJump={nav.jump} team={teamA(nav)} /></p>
                    {s.thumbs.length > 0 && (
                      <p className="a-thumbs">{s.thumbs.map((u, i) => <a key={u} href={u} target="_blank" rel="noopener noreferrer">附圖 {i + 1}</a>)}</p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

/* ---------- 陣容 ---------- */
function Portrait({ code, nav, size = 'm' }: { code: string; nav: JumpNav; size?: 'm' | 'l' }) {
  const h = hero(code)
  return (
    <HeroRef code={code} onJump={nav.jump} className={cn('a-portrait', `sz-${size}`)} label={h.name}>
      <span className="a-diamond"><img src={avBest(code)} alt="" width={112} height={112} draggable={false} /></span>
      <Sigil attr={h.attr} className="a-p-sigil" />
      <Stars n={h.grade} className="a-p-stars" />
      <span className="a-p-name">{h.name}</span>
    </HeroRef>
  )
}

function TeamCardA({ t, nav }: { t: Team; nav: JumpNav }) {
  const isOpen = nav.open.includes(t.id)
  return (
    <motion.article layout="position" className={cn('a-card', isOpen && 'is-open')} id={t.id} transition={{ duration: 0.3, ease: EASE }}>
      <Frame className="a-card-frame">
        {isOpen && <span className="a-sweep" aria-hidden="true" />}
        <header className="a-card-h">
          <Disp as="h3" text={t.name} className="a-card-title" />
          <span className="a-size num">{t.size}</span>
        </header>
        <div className="a-members">
          {t.members.map(c => <Portrait key={c} code={c} nav={nav} />)}
        </div>
        <button type="button" className="a-expand" aria-expanded={isOpen} onClick={() => nav.toggle(t.id)}>
          {isOpen ? '收起' : '打法'}
          <svg className="a-caret" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
        </button>
        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div className="a-card-more" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }}>
              <dl>
                <dt>打法</dt><dd>{decorate(t.how, nav.jump)}</dd>
                <dt>出處</dt><dd>{decorate(t.src, nav.jump)}</dd>
              </dl>
            </motion.div>
          )}
        </AnimatePresence>
      </Frame>
    </motion.article>
  )
}

function TeamsA({ nav }: { nav: JumpNav }) {
  return (
    <div className="a-teams">
      {(['gvg', 'arena'] as const).map(m => (
        <section key={m} className="a-team-sec">
          <h2 className="a-sec-title"><Disp text={MODE_NAME[m]} /></h2>
          <div className="a-cards">{TEAMS.filter(t => t.mode === m).map(t => <TeamCardA key={t.id} t={t} nav={nav} />)}</div>
        </section>
      ))}
    </div>
  )
}

/* ---------- 配裝 ---------- */
function GearA({ nav }: { nav: JumpNav }) {
  return (
    <div className="a-gear">
      {GEAR.map(g => {
        const h = hero(g.code)
        return (
          <Frame as="section" key={g.code} id={`gear-${g.code}`} className={cn('a-gear-sec', elClass(g.code))}
            data-target={nav.target === g.code ? true : undefined}>
            <header className="a-gear-h" key={nav.target === g.code ? nav.tick : 0}>
              <span className="a-diamond lg"><img src={avBest(g.code)} alt="" width={112} height={112} /></span>
              <div>
                <Disp as="h2" text={h.name} className="a-gear-name" />
                <p className="a-gear-meta">
                  <Sigil attr={h.attr} /><span className="el-word">{ATTR[h.attr]}</span>
                  <Stars n={h.grade} className="a-p-stars" />
                  {h.nick && <span className="a-nick">{h.nick}</span>}
                </p>
              </div>
            </header>
            <GearBody g={g} />
          </Frame>
        )
      })}
    </div>
  )
}

/* ---------- 角色 ---------- */
function RosterA({ r }: { r: Roster }) {
  return (
    <Frame as="section" className="a-roster" id="a-roster">
      <div className="a-roster-bar">
        <input type="search" value={r.q} onChange={e => r.setQ(e.target.value)} placeholder="找角色" aria-label="找角色，名字或暱稱" />
        <div className="a-seg" role="group" aria-label="屬性">
          <button type="button" aria-pressed={r.attr === -1} onClick={() => r.setAttr(-1)}>全</button>
          {ATTR.map((t, i) => (
            <button key={t} type="button" aria-pressed={r.attr === i} onClick={() => r.setAttr(r.attr === i ? -1 : i)} aria-label={t}>
              <Sigil attr={i} />
            </button>
          ))}
        </div>
        <div className="a-seg" role="group" aria-label="星級">
          {[5, 4, 3].map(g => (
            <button key={g} type="button" aria-pressed={r.grade === g} onClick={() => r.setGrade(r.grade === g ? 0 : g)}>
              <span className="num">{g}</span><Stars n={1} />
            </button>
          ))}
        </div>
        <button type="button" className="a-mine" aria-pressed={r.mine} onClick={() => r.setMine(!r.mine)}>只看已勾</button>
        <span className="a-count"><b className="num">{r.owned.size}</b><span className="num">/{r.total}</span></span>
      </div>
      <motion.ul className="a-wall" layout>
        <AnimatePresence initial={false}>
          {r.shown.map(c => {
            const h = hero(c)
            const on = r.owned.has(c)
            return (
              <motion.li key={c} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.18, ease: EASE }}>
                <label className={cn('a-tile', elClass(c), on && 'is-on')}>
                  <input type="checkbox" checked={on} onChange={() => r.toggle(c)} />
                  <span className="a-tile-av"><Avatar code={c} size={64} /></span>
                  <Sigil attr={h.attr} className="a-tile-sigil" />
                  <span className="a-tile-name">{h.name}</span>
                  <Stars n={h.grade} className="a-tile-stars" />
                </label>
              </motion.li>
            )
          })}
        </AnimatePresence>
      </motion.ul>
      {r.shown.length === 0 && <p className="a-empty">沒有符合的角色</p>}
    </Frame>
  )
}
