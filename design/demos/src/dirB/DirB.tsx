import { useCallback, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Menu, Search, X } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import {
  ATTR, CHAPTER, GEAR, MODE_NAME, TEAMS, avBest, gearOf, hero, setIcon, artIcon, type Entry, type Hit, type Member, type StageGroup, type Team,
} from '@/shared/data'
import { useJumpNav, type JumpNav } from '@/shared/nav'
import { Avatar, HeroRef, Inline, Sigil, Stars, decorate, elClass } from '@/shared/ui'
import { GearBody } from '@/shared/gear'
import { Palette, useSlashKey } from '@/shared/Palette'
import { useRoster, type Roster } from '@/shared/roster'
import { cn } from '@/lib/utils'
import './b.css'

const EASE = [0.23, 1, 0.32, 1] as const
type View = 'guide' | 'teams' | 'gear' | 'roster'
const CHAPTERS: { v: View; title: string; subs: { id: string; label: string; code?: string }[] }[] = [
  {
    v: 'guide', title: CHAPTER.title,
    subs: CHAPTER.items.map(it => ({ id: it.id, label: it.kind === 'entry' ? it.title.split('：')[0] : it.title })),
  },
  { v: 'teams', title: '我的陣容', subs: [{ id: 'b-sec-gvg', label: '騎士團戰' }, { id: 'b-sec-arena', label: '競技場' }] },
  { v: 'gear', title: '配裝', subs: GEAR.map(g => ({ id: `gear-${g.code}`, label: hero(g.code).name, code: g.code })) },
  { v: 'roster', title: '我的角色', subs: [] },
]

export function DirB() {
  const root = useRef<HTMLDivElement>(null)
  const gearView = useCallback(() => 'gear', [])
  const nav = useJumpNav({ dir: 'b', initialView: 'guide', gearView, root })
  const roster = useRoster()
  const [pal, setPal] = useState(false)
  const [query, setQuery] = useState('')
  const [drawer, setDrawer] = useState(false)
  const openPal = useCallback(() => setPal(true), [])
  useSlashKey(openPal)
  const view = nav.view as View
  const chapter = CHAPTERS.find(c => c.v === view)!

  const pick = (h: Hit) => {
    setPal(false)
    if (h.kind === 'gear') nav.jump(h.code)
    else if (h.kind === 'team') nav.reveal('teams', h.id, [h.id])
    else if (h.kind === 'entry') nav.reveal('guide', h.id, [h.id])
    else if (h.kind === 'stage') nav.reveal('guide', h.id, [h.group])
    else { roster.setQ(hero(h.code).name); nav.reveal('roster', 'b-roster') }
  }
  const goSub = (v: View, id: string) => {
    setDrawer(false)
    if (v === view) document.getElementById(id)?.scrollIntoView({ block: 'start' })
    else nav.reveal(v, id, [id])
  }

  const side = (
    <nav className="b-index" aria-label="目錄">
      {CHAPTERS.map(c => (
        <div key={c.v} className={cn('b-index-ch', c.v === view && 'is-on')}>
          <button type="button" className="b-index-h" aria-current={c.v === view ? 'page' : undefined}
            onClick={() => { setDrawer(false); nav.setView(c.v) }}>
            {c.title}
          </button>
          {c.v === view && c.subs.length > 0 && (
            <ul>
              {c.subs.map(s => (
                <li key={s.id}>
                  <button type="button" onClick={() => goSub(c.v, s.id)} className={s.code ? elClass(s.code) : undefined}>
                    {s.code && <Avatar code={s.code} size={20} className="b-index-av" />}
                    <span>{s.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </nav>
  )

  return (
    <div ref={root} className="dir-b">
      <header className="b-top">
        <button type="button" className="b-menu" onClick={() => setDrawer(true)} aria-label="目錄"><Menu aria-hidden="true" /></button>
        <div className="b-brand">
          <b className="num">E7</b>
          <span>攻略</span>
          <small>原石鑄界</small>
        </div>
        <span className="b-top-title">{chapter.title}</span>
        <AnimatePresence>
          {nav.canBack && (
            <motion.button type="button" className="b-back" onClick={nav.back}
              initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.16, ease: EASE }}>
              <ArrowLeft aria-hidden="true" />返回
            </motion.button>
          )}
        </AnimatePresence>
        <button type="button" className="b-search" onClick={openPal}>
          <Search aria-hidden="true" />
          <span className="b-search-ph">搜尋關卡、角色、陣容</span>
          <kbd>/</kbd>
        </button>
      </header>

      <div className="b-body">
        <aside className="b-side">{side}</aside>
        <main className="b-main">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={view} data-view={view} className="b-page"
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.22, ease: EASE }}>
              {view === 'guide' && <GuideB nav={nav} r={roster} />}
              {view === 'teams' && <TeamsB nav={nav} />}
              {view === 'gear' && <GearB nav={nav} />}
              {view === 'roster' && <RosterB r={roster} />}
            </motion.div>
          </AnimatePresence>
        </main>
        <aside className="b-toc" aria-label="本頁">
          {chapter.subs.length > 0 && (
            <>
              <p className="b-toc-h">本頁</p>
              <ul>{chapter.subs.map(s => <li key={s.id}><button type="button" onClick={() => goSub(view, s.id)}>{s.label}</button></li>)}</ul>
            </>
          )}
        </aside>
      </div>

      <Dialog open={drawer} onOpenChange={setDrawer}>
        <DialogContent className="b-drawer" overlayClassName="b-drawer-overlay">
          <div className="b-drawer-h">
            <DialogTitle className="b-drawer-title">目錄</DialogTitle>
            <button type="button" onClick={() => setDrawer(false)} aria-label="關閉"><X aria-hidden="true" /></button>
          </div>
          {side}
        </DialogContent>
      </Dialog>

      <Palette open={pal} onOpenChange={setPal} onPick={pick} skin="pal-b" query={query} setQuery={setQuery} />
    </div>
  )
}

/* ---------- 攻略 ---------- */
function ChipB({ m, nav }: { m: Member; nav: JumpNav }) {
  return (
    <HeroRef code={m.code} onJump={nav.jump} className="b-chip" label={m.code ? hero(m.code).name : undefined}>
      {m.code ? <Avatar code={m.code} size={22} className="b-chip-av" /> : <span className="b-chip-av none" />}
      <span className="b-chip-tx">{m.label}</span>
      {m.star && <span className="b-chip-star" title={m.note}>＊</span>}
    </HeroRef>
  )
}
const teamB = (nav: JumpNav) => (ms: Member[], key: string) => (
  <span className="b-team" key={key}>{ms.map((m, i) => <ChipB key={i} m={m} nav={nav} />)}</span>
)

function GuideB({ nav }: { nav: JumpNav; r: Roster }) {
  return (
    <article className="b-doc">
      <header className="b-doc-h">
        <h1><span className="b-chnum">{CHAPTER.num}</span>{CHAPTER.title}</h1>
      </header>
      {CHAPTER.items.map(it => it.kind === 'entry' ? <EntryB key={it.id} e={it} nav={nav} /> : <StagesB key={it.id} g={it} nav={nav} />)}
    </article>
  )
}

function EntryB({ e, nav }: { e: Entry; nav: JumpNav }) {
  return (
    <section className="b-entry" id={e.id}>
      <h2>{e.title}</h2>
      {e.blocks.map((b, i) => {
        if (b.t === 'p') return <p key={i}><Inline segs={b.v} onJump={nav.jump} team={teamB(nav)} /></p>
        if (b.t === 'ul') return <ul key={i}>{b.items.map((li, j) => <li key={j}><Inline segs={li} onJump={nav.jump} team={teamB(nav)} /></li>)}</ul>
        return (
          <div className="b-table" key={i}>
            <table>
              <thead><tr>{b.head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
              <tbody>
                {b.rows.map((r, j) => (
                  <tr key={j}>
                    <th scope="row" className="num">{r[0].map(s => ('v' in s ? s.v : '')).join('')}</th>
                    <td><Inline segs={r[1]} onJump={nav.jump} team={teamB(nav)} /></td>
                    <td><Inline segs={r[2]} onJump={nav.jump} team={teamB(nav)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      })}
      {e.refs.length > 0 && (
        <div className="b-refs">
          <button type="button" aria-expanded={nav.open.includes(e.id)} onClick={() => nav.toggle(e.id)}>
            原文出處 {e.refs.length} 則
          </button>
          <AnimatePresence initial={false}>
            {nav.open.includes(e.id) && (
              <motion.div className="b-refs-body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: EASE }}>
                {e.refs.map((r, i) => (
                  <blockquote key={i}>{r.text}<footer><a href={r.url} target="_blank" rel="noopener noreferrer">{r.where}</a></footer></blockquote>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </section>
  )
}

function StagesB({ g, nav }: { g: StageGroup; nav: JumpNav }) {
  const isOpen = nav.open.includes(g.id)
  return (
    <section className="b-stages" id={g.id}>
      <button type="button" className="b-stages-h" aria-expanded={isOpen} onClick={() => nav.toggle(g.id)}>
        <span className="b-stages-t">{g.title}</span>
        <span className="b-stages-n">{g.count}</span>
        {g.src && <span className="b-stages-src">{g.src.where}</span>}
        <svg viewBox="0 0 16 16" aria-hidden="true" className="b-caret"><path d="M4 6l4 4 4-4" /></svg>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div className="b-stages-body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24, ease: EASE }}>
            {g.lead && <p className="b-lead">{g.lead}</p>}
            <div className="b-stage-rows">
              {g.stages.map(s => (
                <div className="b-srow" id={s.id} key={s.id}>
                  <span className="b-skey num">{s.key.replace(/\D/g, '')}</span>
                  <div className="b-steam">{s.team.map((m, i) => <ChipB key={i} m={m} nav={nav} />)}</div>
                  <p className="b-stext">
                    <Inline segs={s.text} onJump={nav.jump} team={teamB(nav)} />
                    {s.thumbs.map((u, i) => <a key={u} className="b-thumb" href={u} target="_blank" rel="noopener noreferrer">附圖 {i + 1}</a>)}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

/* ---------- 陣容：角色卡為主 ---------- */
function HeroCardB({ code, nav }: { code: string; nav: JumpNav }) {
  const h = hero(code)
  const g = gearOf(code)
  const b = g?.builds[0]
  return (
    <HeroRef code={code} onJump={nav.jump} className={cn('b-hcard', !g && 'no-gear')} label={h.name}>
      <span className="b-hcard-art"><img src={avBest(code)} alt="" width={112} height={112} draggable={false} /></span>
      <span className="b-hcard-meta">
        <span className="b-hcard-name">{h.name}</span>
        <span className="b-hcard-sub"><Sigil attr={h.attr} />{ATTR[h.attr]}<Stars n={h.grade} className="b-stars" /></span>
        {b ? (
          <span className="b-hcard-kit">
            {b.sets.map(s => <img key={s.opts[0]} src={setIcon(s.opts[0])} width={20} height={20} alt={s.opts[0]} title={`${s.opts.join('或')} ${s.n} 件`} />)}
            {b.artIcon && <img src={artIcon(b.artIcon)} width={22} height={22} alt={b.art} title={b.art} className="b-art" />}
          </span>
        ) : <span className="b-hcard-kit none">沒有配裝資料</span>}
      </span>
    </HeroRef>
  )
}

function TeamB({ t, nav }: { t: Team; nav: JumpNav }) {
  const isOpen = nav.open.includes(t.id)
  return (
    <motion.section layout="position" className={cn('b-tcard', isOpen && 'is-open')} id={t.id} transition={{ duration: 0.25, ease: EASE }}>
      <header className="b-tcard-h">
        <h3>{t.name}</h3>
        <span className="b-tag">{t.size}</span>
        <button type="button" className="b-more" aria-expanded={isOpen} onClick={() => nav.toggle(t.id)}>
          {isOpen ? '收起' : '打法'}
          <svg viewBox="0 0 16 16" aria-hidden="true" className="b-caret"><path d="M4 6l4 4 4-4" /></svg>
        </button>
      </header>
      <div className="b-hcards">{t.members.map(c => <HeroCardB key={c} code={c} nav={nav} />)}</div>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div className="b-tcard-more" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24, ease: EASE }}>
            <p><b>打法</b>{decorate(t.how, nav.jump)}</p>
            <p className="b-srcline"><b>出處</b>{decorate(t.src, nav.jump)}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  )
}

function TeamsB({ nav }: { nav: JumpNav }) {
  return (
    <article className="b-doc wide">
      <header className="b-doc-h"><h1>我的陣容</h1><p className="b-dek">依 12/2 勾的 15 隻五星配的。點角色看配裝。</p></header>
      {(['gvg', 'arena'] as const).map(m => (
        <section key={m} id={`b-sec-${m}`} className="b-tsec">
          <h2>{MODE_NAME[m]}</h2>
          <div className="b-tlist">{TEAMS.filter(t => t.mode === m).map(t => <TeamB key={t.id} t={t} nav={nav} />)}</div>
        </section>
      ))}
    </article>
  )
}

/* ---------- 配裝 ---------- */
function GearB({ nav }: { nav: JumpNav }) {
  return (
    <article className="b-doc wide">
      <header className="b-doc-h"><h1>配裝</h1></header>
      {GEAR.map(g => {
        const h = hero(g.code)
        return (
          <section key={g.code} id={`gear-${g.code}`} className={cn('b-gear', elClass(g.code))} data-target={nav.target === g.code ? true : undefined}>
            <div className="b-gear-card" key={nav.target === g.code ? nav.tick : 0}>
              <img src={avBest(g.code)} alt="" width={96} height={96} />
              <div>
                <h2>{h.name}</h2>
                <p className="b-hcard-sub"><Sigil attr={h.attr} />{ATTR[h.attr]}<Stars n={h.grade} className="b-stars" /></p>
                <p className="b-gear-en">{[h.nick, h.en].filter(Boolean).join('・')}</p>
              </div>
            </div>
            <GearBody g={g} />
          </section>
        )
      })}
    </article>
  )
}

/* ---------- 角色 ---------- */
function RosterB({ r }: { r: Roster }) {
  return (
    <article className="b-doc wide" id="b-roster">
      <header className="b-doc-h"><h1>我的角色</h1></header>
      <div className="b-filter">
        <input type="search" value={r.q} onChange={e => r.setQ(e.target.value)} placeholder="找角色" aria-label="找角色，名字或暱稱" />
        <div className="b-seg" role="group" aria-label="屬性">
          <button type="button" aria-pressed={r.attr === -1} onClick={() => r.setAttr(-1)}>全部</button>
          {ATTR.map((t, i) => (
            <button key={t} type="button" aria-pressed={r.attr === i} onClick={() => r.setAttr(r.attr === i ? -1 : i)} className={`el-${['fire', 'ice', 'wood', 'light', 'dark'][i]}`}>
              <Sigil attr={i} />{t}
            </button>
          ))}
        </div>
        <div className="b-seg" role="group" aria-label="星級">
          {[5, 4, 3].map(g => (
            <button key={g} type="button" aria-pressed={r.grade === g} onClick={() => r.setGrade(r.grade === g ? 0 : g)}>
              <span className="num">{g}</span><Stars n={1} className="b-stars" />
            </button>
          ))}
        </div>
        <label className="b-check"><input type="checkbox" checked={r.mine} onChange={e => r.setMine(e.target.checked)} />只看已勾</label>
        <span className="b-count"><b className="num">{r.owned.size}</b> / <span className="num">{r.total}</span></span>
      </div>
      <ul className="b-grid">
        {r.shown.map(c => {
          const h = hero(c)
          const on = r.owned.has(c)
          return (
            <li key={c}>
              <label className={cn('b-rcard', elClass(c), on && 'is-on')}>
                <input type="checkbox" checked={on} onChange={() => r.toggle(c)} />
                <Avatar code={c} size={44} />
                <span className="b-rcard-tx">
                  <span className="b-rcard-name">{h.name}</span>
                  <span className="b-rcard-sub"><Sigil attr={h.attr} /><Stars n={h.grade} className="b-stars" /></span>
                </span>
                <svg className="b-tick" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>
              </label>
            </li>
          )
        })}
      </ul>
      {r.shown.length === 0 && <p className="b-empty">沒有符合的角色</p>}
    </article>
  )
}
