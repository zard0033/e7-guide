import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, BookOpen, Check, ChevronDown, ChevronRight, Search } from 'lucide-react'
import { Menu } from '@base-ui/react/menu'
import {
  ATTR, CHAPTER, GEAR, MODE_NAME, TEAMS, TOC, avBest, chapterCast, dispOk, hasGear, hero,
  type Entry, type Hit, type Member, type StageGroup, type Team,
} from '@/shared/data'
import { useJumpNav, type JumpNav } from '@/shared/nav'
import { Avatar, HeroRef, Inline, Sigil, Stars, decorate, elClass } from '@/shared/ui'
import { GearBody } from '@/shared/gear'
import { Palette, useSlashKey } from '@/shared/Palette'
import { useRoster, type Roster } from '@/shared/roster'
import { cn } from '@/lib/utils'
import './c.css'

const EASE = [0.23, 1, 0.32, 1] as const
type Step = 'who' | 'teams' | 'gear' | 'guide'
const STEPS: [Step, string][] = [['who', '我有誰'], ['teams', '能配什麼'], ['gear', '怎麼穿']]
const ORDER: Step[] = ['who', 'teams', 'gear', 'guide']
const TAB_KEY = 'e7demo-c-tab'
/** 上次停在哪個分頁；網址帶 #gear-… 或返回紀錄時由 useJumpNav 優先 */
function savedTab(): Step {
  try {
    const v = localStorage.getItem(TAB_KEY)
    if (v && (ORDER as string[]).includes(v)) return v as Step
  } catch { /* 讀不到就從第一步開始 */ }
  return 'who'
}
/** 「我的」那幾章在 C 裡就是查法的三步 */
const ME_STEP: Record<string, Step> = { 'ch-roster': 'who', 'ch-teams': 'teams', 'ch-wardrobe': 'gear' }

function useWide() {
  const q = '(min-width: 1100px)'
  const [wide, setWide] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const m = matchMedia(q)
    const on = () => setWide(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return wide
}

const Disp = ({ text, className }: { text: string; className?: string }) => (
  <span className={cn(className, dispOk(text) ? 'disp' : 'disp-sys')}>{text}</span>
)

export function DirC() {
  const root = useRef<HTMLDivElement>(null)
  const gearView = useCallback(() => 'gear', [])
  const initialTab = useMemo(savedTab, [])
  const nav = useJumpNav({ dir: 'c', initialView: initialTab, gearView, root })
  const roster = useRoster()
  const wide = useWide()
  const [pal, setPal] = useState(false)
  const [query, setQuery] = useState('')
  const openPal = useCallback(() => setPal(true), [])
  useSlashKey(openPal)
  const step = nav.view as Step
  const prev = useRef(step)
  const dirSign = ORDER.indexOf(step) >= ORDER.indexOf(prev.current) ? 1 : -1
  useEffect(() => { prev.current = step }, [step])
  useEffect(() => {
    try { localStorage.setItem(TAB_KEY, step) } catch { /* 存不了就算了 */ }
  }, [step])

  const pick = (h: Hit) => {
    setPal(false)
    if (h.kind === 'gear') nav.jump(h.code)
    else if (h.kind === 'team') nav.reveal('teams', h.id, [h.id])
    else if (h.kind === 'entry') nav.reveal('guide', h.id, [h.id])
    else if (h.kind === 'stage') nav.reveal('guide', h.id, [h.group])
    else { roster.setQ(hero(h.code).name); nav.reveal('who', 'c-who') }
  }

  const sceneKey = wide && step !== 'guide' ? 'chain' : step
  const slide = wide ? 0 : 36

  return (
    <div ref={root} className={cn('dir-c', wide ? 'is-wide' : 'is-narrow')}>
      <header className="c-top">
        {!wide && nav.canBack ? (
          <div className="c-backrow">
            <button type="button" className="c-back" onClick={nav.back}><ArrowLeft aria-hidden="true" />返回</button>
            {nav.from && <span className="c-from">{nav.from}</span>}
          </div>
        ) : (
          <div className="c-brand"><b className="num">E7</b><Disp text="原石鑄界" /></div>
        )}
        <nav className="c-chain" aria-label="查法">
          {STEPS.map(([s, label], i) => (
            <button key={s} type="button" className="c-link" aria-current={step === s ? 'step' : undefined} onClick={() => nav.setView(s)}>
              {i > 0 && (wide
                ? <svg className="c-arrow" viewBox="0 0 24 12" aria-hidden="true"><path d="M1 6h20M16 1l5 5-5 5" /></svg>
                : <ChevronRight className="c-chev" aria-hidden="true" />)}
              <Disp text={label} />
            </button>
          ))}
          <button type="button" className="c-link c-guide-link" aria-current={step === 'guide' ? 'step' : undefined} onClick={() => nav.setView('guide')}>
            <BookOpen aria-hidden="true" /><Disp text="攻略" />
          </button>
        </nav>
        <button type="button" className="c-search" onClick={openPal} aria-label="搜尋"><Search aria-hidden="true" /><kbd>/</kbd></button>
      </header>

      <AnimatePresence mode="wait" initial={false} custom={dirSign}>
        <motion.div
          key={sceneKey}
          data-view={sceneKey}
          className={cn('c-scene', `c-scene-${sceneKey}`)}
          initial={{ opacity: 0, x: dirSign * slide }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -dirSign * slide * 0.5, transition: { duration: 0.12 } }}
          transition={{ type: 'spring', bounce: 0, duration: 0.34 }}
        >
          {sceneKey === 'chain' && (
            <div className="c-work">
              <Column id="who" title="我有誰" count={`${roster.owned.size}`} active={step === 'who'}><Who r={roster} /></Column>
              <Column id="teams" title="能配什麼" active={step === 'teams'}><Teams r={roster} nav={nav} /></Column>
              <Column id="gear" title="怎麼穿" active={step === 'gear'} back={nav.canBack ? nav.back : undefined} from={nav.from}><GearCol r={roster} nav={nav} /></Column>
            </div>
          )}
          {sceneKey === 'who' && <div className="c-single" id="c-who"><Who r={roster} /></div>}
          {sceneKey === 'teams' && <div className="c-single"><Teams r={roster} nav={nav} /></div>}
          {sceneKey === 'gear' && <div className="c-single"><GearCol r={roster} nav={nav} /></div>}
          {sceneKey === 'guide' && <Guide r={roster} nav={nav} wide={wide} />}
        </motion.div>
      </AnimatePresence>

      <Palette open={pal} onOpenChange={setPal} onPick={pick} skin="pal-c" query={query} setQuery={setQuery} />
    </div>
  )
}

function Column({ id, title, count, active, back, from, children }: {
  id: string; title: string; count?: string; active: boolean; back?: () => void; from?: string; children: ReactNode
}) {
  return (
    <section className={cn('c-col', `c-col-${id}`, active && 'is-active')} aria-label={title}>
      <header className="c-col-h">
        <Disp text={title} className="c-col-title" />
        {count && <span className="c-col-n num">{count}</span>}
        <AnimatePresence>
          {back && (
            <motion.div className="c-backrow end" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.18, ease: EASE }}>
              {from && <span className="c-from">{from}</span>}
              <button type="button" className="c-back" onClick={back}><ArrowLeft aria-hidden="true" />返回</button>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      <div className="c-col-scroll" data-scroll-key={`c-${id}`}>{children}</div>
    </section>
  )
}

/* ---------- 我有誰 ---------- */
function Who({ r }: { r: Roster }) {
  const have = r.shown.filter(c => r.owned.has(c))
  const rest = r.shown.filter(c => !r.owned.has(c))
  const tile = (c: string) => {
    const h = hero(c)
    const on = r.owned.has(c)
    return (
      <motion.li key={c} layout transition={{ type: 'spring', bounce: 0, duration: 0.32 }}>
        <label className={cn('c-tile', elClass(c), on && 'is-on')}>
          <input type="checkbox" checked={on} onChange={() => r.toggle(c)} aria-label={h.name} />
          <span className="c-tile-av"><Avatar code={c} size={56} />{on && <Check className="c-tile-tick" aria-hidden="true" />}</span>
          <span className="c-tile-name">{h.name}</span>
        </label>
      </motion.li>
    )
  }
  return (
    <div className="c-who">
      <div className="c-who-bar">
        <input type="search" value={r.q} onChange={e => r.setQ(e.target.value)} placeholder="找角色" aria-label="找角色，名字或暱稱" />
        <div className="c-attrs" role="group" aria-label="屬性">
          {ATTR.map((t, i) => (
            <button key={t} type="button" aria-pressed={r.attr === i} aria-label={t} onClick={() => r.setAttr(r.attr === i ? -1 : i)}
              className={`el-${['fire', 'ice', 'wood', 'light', 'dark'][i]}`}>
              <Sigil attr={i} />
            </button>
          ))}
        </div>
      </div>
      <p className="c-sub">有 <b className="num">{have.length}</b></p>
      <motion.ul className="c-tiles" layout>{have.map(tile)}</motion.ul>
      <p className="c-sub">還沒有 <b className="num">{rest.length}</b></p>
      <motion.ul className="c-tiles dim" layout>{rest.map(tile)}</motion.ul>
    </div>
  )
}

/* ---------- 能配什麼 ---------- */
function Teams({ r, nav }: { r: Roster; nav: JumpNav }) {
  const rows = useMemo(() => TEAMS.map(t => ({ t, miss: t.members.filter(c => !r.owned.has(c)) }))
    .sort((a, b) => a.miss.length - b.miss.length), [r.owned])
  return (
    <div className="c-teams">
      {rows.map(({ t, miss }) => <TeamRow key={t.id} t={t} miss={miss} nav={nav} />)}
    </div>
  )
}

function TeamRow({ t, miss, nav }: { t: Team; miss: string[]; nav: JumpNav }) {
  const isOpen = nav.open.includes(t.id)
  const ok = miss.length === 0
  return (
    <motion.article layout="position" id={t.id} className={cn('c-team', ok ? 'is-ok' : 'is-miss', isOpen && 'is-open')}
      transition={{ type: 'spring', bounce: 0, duration: 0.3 }}>
      <header className="c-team-h">
        <span className="c-mode">{MODE_NAME[t.mode]}</span>
        <h3>{t.name}</h3>
        <span className={cn('c-status', ok ? 'ok' : 'miss')}>{ok ? '可組' : `缺 ${miss.length}`}</span>
      </header>
      <ol className="c-slots">
        {t.members.map((c, i) => {
          const h = hero(c)
          const lacking = miss.includes(c)
          return (
            <li key={c} className={cn('c-slot', elClass(c), lacking && 'is-lacking', i === 0 && 'is-front')}>
              <HeroRef code={c} onJump={code => nav.jump(code, `${MODE_NAME[t.mode]}・${t.name}`)} className="c-slot-in" label={h.name}>
                <span className="c-slot-av"><img src={avBest(c)} alt="" width={72} height={72} draggable={false} /></span>
                <span className="c-slot-name">{h.name}</span>
                {hasGear(c) && <span className="c-slot-go" aria-hidden="true">配裝</span>}
              </HeroRef>
            </li>
          )
        })}
      </ol>
      <button type="button" className="c-team-more" aria-expanded={isOpen} onClick={() => nav.toggle(t.id)}>
        {isOpen ? '收起打法' : '打法'}
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div className="c-team-body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.32 }}>
            <p>{decorate(t.how, code => nav.jump(code, `${MODE_NAME[t.mode]}・${t.name}`), '', t.members)}</p>
            <p className="c-src">{decorate(t.src, code => nav.jump(code, `${MODE_NAME[t.mode]}・${t.name}`), '', t.members)}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  )
}

/* ---------- 怎麼穿 ---------- */
function GearCol({ r, nav }: { r: Roster; nav: JumpNav }) {
  return (
    <div className="c-gear">
      {GEAR.map(g => {
        const h = hero(g.code)
        const mine = r.owned.has(g.code)
        return (
          <section key={g.code} id={`gear-${g.code}`} className={cn('c-gear-sec', elClass(g.code))} data-target={nav.target === g.code ? true : undefined}>
            <header className="c-band" key={nav.target === g.code ? nav.tick : 0}>
              <img src={avBest(g.code)} alt="" width={84} height={84} />
              <div className="c-band-tx">
                <h2>{h.name}</h2>
                <p><Sigil attr={h.attr} />{ATTR[h.attr]}<Stars n={h.grade} />{!mine && <span className="c-notmine">還沒有</span>}</p>
              </div>
            </header>
            <GearBody g={g} />
          </section>
        )
      })}
    </div>
  )
}

/* ---------- 攻略（從「我有誰」重看這章） ---------- */
function ChipC({ m, nav, r }: { m: Member; nav: JumpNav; r: Roster }) {
  const lacking = !!m.code && !r.owned.has(m.code)
  return (
    <HeroRef code={m.code} onJump={nav.jump} className={cn('c-chip', lacking && 'is-lacking')} label={m.code ? hero(m.code).name : undefined}>
      {m.code ? <Avatar code={m.code} size={24} className="c-chip-av" /> : <span className="c-chip-av none" />}
      <span className="c-chip-tx">{m.label}</span>
    </HeroRef>
  )
}

function Guide({ r, nav, wide }: { r: Roster; nav: JumpNav; wide: boolean }) {
  const cast = useMemo(() => chapterCast(), [])
  const team = (ms: Member[], key: string) => <span className="c-teamline" key={key}>{ms.map((m, i) => <ChipC key={i} m={m} nav={nav} r={r} />)}</span>
  return (
    <div className="c-read">
      <nav className="c-toc" aria-label="章節">
        <h2><Disp text="章節" /></h2>
        <ChapterList nav={nav} />
      </nav>
      <aside className="c-cast" aria-label="這章用到誰">
        {!wide && <ChapterPicker nav={nav} />}
        <h2><Disp text="這章用到誰" /></h2>
        <ol>
          {cast.map(([c, n]) => (
            <li key={c} className={cn(elClass(c), r.owned.has(c) ? 'is-mine' : 'is-lacking')}>
              <HeroRef code={c} onJump={nav.jump} className="c-cast-in" label={hero(c).name}>
                <Avatar code={c} size={36} />
                <span className="c-cast-name">{hero(c).nick || hero(c).name}</span>
                <span className="c-cast-n num">{n}</span>
              </HeroRef>
            </li>
          ))}
        </ol>
        <p className="c-cast-key">
          <Avatar code="c1170" size={20} className="sw-av" />有
          <Avatar code="c1170" size={20} className="sw-av is-lacking" />沒有
          <span className="c-cast-unit">數字＝上場關數</span>
        </p>
      </aside>
      <article className="c-doc">
        {wide && <div className="c-doc-picker"><ChapterPicker nav={nav} /></div>}
        <h1 className="c-ch-title">
          <span className="c-seal" aria-hidden="true">
            <svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="37" /><circle cx="40" cy="40" r="31" className="thin" />
              {Array.from({ length: 12 }, (_, i) => <path key={i} d="M40 3v5" transform={`rotate(${i * 30} 40 40)`} />)}</svg>
            <Disp text={CHAPTER.num} />
          </span>
          <span className="sr-only">{CHAPTER.num}・</span>
          <Disp text={CHAPTER.title} />
        </h1>
        {CHAPTER.items.map(it => it.kind === 'entry'
          ? <EntryC key={it.id} e={it} nav={nav} team={team} />
          : <StagesC key={it.id} g={it} nav={nav} r={r} />)}
      </article>
    </div>
  )
}

function EntryC({ e, nav, team }: { e: Entry; nav: JumpNav; team: (ms: Member[], k: string) => ReactNode }) {
  return (
    <section className="c-entry" id={e.id}>
      <h2>{e.title}</h2>
      {e.blocks.map((b, i) => {
        if (b.t === 'p') return <p key={i}><Inline segs={b.v} onJump={nav.jump} team={team} /></p>
        if (b.t === 'ul') return <ul key={i}>{b.items.map((li, j) => <li key={j}><Inline segs={li} onJump={nav.jump} team={team} /></li>)}</ul>
        return (
          <div className="c-floors" key={i}>
            {b.rows.map((row, j) => (
              <div className="c-floor" key={j}>
                <span className="c-floor-n num">{row[0].map(s => ('v' in s ? s.v : '')).join('')}</span>
                <div className="c-floor-team"><Inline segs={row[1]} onJump={nav.jump} team={team} /></div>
                <p className="c-floor-tx"><Inline segs={row[2]} onJump={nav.jump} team={team} /></p>
              </div>
            ))}
          </div>
        )
      })}
      {e.refs.length > 0 && (
        <details className="c-refs" open={nav.open.includes(e.id)} onToggle={ev => { if ((ev.target as HTMLDetailsElement).open !== nav.open.includes(e.id)) nav.toggle(e.id) }}>
          <summary>原文出處 {e.refs.length} 則</summary>
          {e.refs.map((x, i) => <blockquote key={i}>{x.text}<footer><a href={x.url} target="_blank" rel="noopener noreferrer">{x.where}</a></footer></blockquote>)}
        </details>
      )}
    </section>
  )
}

function StagesC({ g, nav, r }: { g: StageGroup; nav: JumpNav; r: Roster }) {
  const isOpen = nav.open.includes(g.id)
  const ready = g.stages.filter(s => s.team.length && s.team.every(m => !m.code || r.owned.has(m.code))).length
  return (
    <section className="c-stages" id={g.id}>
      <button type="button" className="c-stages-h" aria-expanded={isOpen} onClick={() => nav.toggle(g.id)}>
        <span className="c-stages-t">{g.title}</span>
        <span className="c-stages-n">{g.count}</span>
        <span className={cn('c-stages-ready', ready === 0 && 'zero')}>湊得齊 <b className="num">{ready}</b></span>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.ol className="c-stage-list" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.34 }}>
            {g.stages.map(s => {
              const miss = s.team.filter(m => m.code && !r.owned.has(m.code)).length
              return (
                <li key={s.id} id={s.id} className="c-stage">
                  <span className="c-stage-n num">{s.key.replace(/\D/g, '')}</span>
                  <div>
                    {s.team.length > 0 && (
                      <div className="c-stage-team">
                        {s.team.map((m, i) => <ChipC key={i} m={m} nav={nav} r={r} />)}
                        <span className={cn('c-status sm', miss ? 'miss' : 'ok')}>{miss ? `缺 ${miss}` : '可組'}</span>
                      </div>
                    )}
                    <p><Inline segs={s.text} onJump={nav.jump} team={(ms, k) => <span key={k}>{ms.map((m, i) => <ChipC key={i} m={m} nav={nav} r={r} />)}</span>} /></p>
                  </div>
                </li>
              )
            })}
          </motion.ol>
        )}
      </AnimatePresence>
    </section>
  )
}


/* ---------- 章節目錄（真實章名；樣張只有這一章有內容） ---------- */
type TocState = { kind: 'here' } | { kind: 'step'; step: Step } | { kind: 'off' }
const tocState = (id: string): TocState =>
  id === CHAPTER.id ? { kind: 'here' } : ME_STEP[id] ? { kind: 'step', step: ME_STEP[id] } : { kind: 'off' }
const GUIDE_TOC = TOC.filter(c => c.group !== 'me')
const ME_TOC = TOC.filter(c => c.group === 'me')

function ChapterList({ nav }: { nav: JumpNav }) {
  const row = (c: (typeof TOC)[number]) => {
    const st = tocState(c.id)
    const label = (
      <>
        <span className="c-toc-num num">{c.num}</span>
        <span className="c-toc-t">{c.short}</span>
        {st.kind === 'here' && <span className="c-toc-tag">樣張只放這章</span>}
        {st.kind === 'step' && <ChevronRight className="c-toc-go" aria-hidden="true" />}
      </>
    )
    return (
      <li key={c.id}>
        {st.kind === 'off'
          ? <span className="c-toc-item is-off" aria-disabled="true" title={c.title}>{label}</span>
          : st.kind === 'here'
            ? <span className="c-toc-item is-here" aria-current="page" title={c.title}>{label}</span>
            : <button type="button" className="c-toc-item" title={c.title} onClick={() => nav.setView(st.step)}>{label}</button>}
      </li>
    )
  }
  return (
    <>
      <ol className="c-toc-list">{GUIDE_TOC.map(row)}</ol>
      <p className="c-toc-group">我的</p>
      <ol className="c-toc-list">{ME_TOC.map(row)}</ol>
    </>
  )
}

/** 窄螢幕與 1100–1279：Base UI Menu 做的章節選單 */
function ChapterPicker({ nav }: { nav: JumpNav }) {
  const item = (c: (typeof TOC)[number]) => {
    const st = tocState(c.id)
    return (
      <Menu.Item key={c.id} className={cn('c-pick-item', st.kind === 'here' && 'is-here')} disabled={st.kind === 'off'}
        onClick={() => { if (st.kind === 'step') nav.setView(st.step) }} closeOnClick>
        <span className="c-toc-num num">{c.num}</span>
        <span className="c-toc-t">{c.short}</span>
        {st.kind === 'here' && <span className="c-toc-tag">樣張只放這章</span>}
        {st.kind === 'step' && <ChevronRight className="c-toc-go" aria-hidden="true" />}
      </Menu.Item>
    )
  }
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="c-pick-trigger">
        <span className="c-toc-num num">{CHAPTER.num}</span>
        <span>{CHAPTER.short}</span>
        <span className="c-pick-all">全部章節</span>
        <ChevronDown aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="c-pick-pos" sideOffset={6} align="start" collisionPadding={10}>
          <Menu.Popup className="c-pick-pop">
            <Menu.Group>{GUIDE_TOC.map(item)}</Menu.Group>
            <Menu.Separator className="c-pick-sep" />
            <Menu.Group>
              <Menu.GroupLabel className="c-toc-group">我的</Menu.GroupLabel>
              {ME_TOC.map(item)}
            </Menu.Group>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
