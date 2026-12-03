import { Fragment, type ReactNode, type MouseEvent } from 'react'
import fx from './data/fixtures.json'
import { ATTR_KEY, av, hasGear, hero, type Member, type Seg } from './data'
import { cn } from '@/lib/utils'

const NAMES = fx.names as Record<string, string>
const AMB = fx.amb as Record<string, string[]>
const NAME_RE = new RegExp(`(${Object.keys(NAMES).sort((a, b) => b.length - a.length).join('|')})`, 'g')

export const elClass = (code: string | null | undefined) => (code && hero(code) ? `el-${ATTR_KEY[hero(code).attr]}` : 'el-none')

/** 五角星：自己畫的路徑，不用文字符號 */
export function Stars({ n, className }: { n: number; className?: string }) {
  return (
    <span className={cn('stars', className)} role="img" aria-label={`${n} 星`}>
      {Array.from({ length: n }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2.6l2.75 6.05 6.6.68-4.95 4.43 1.42 6.5L12 16.95 6.18 20.26l1.42-6.5L2.65 9.33l6.6-.68z" />
        </svg>
      ))}
    </span>
  )
}

/** 屬性紋章：火（焰）、水（冰晶）、木（葉）、光（日芒）、暗（月蝕） */
export function Sigil({ attr, className }: { attr: number; className?: string }) {
  const k = ATTR_KEY[attr]
  return (
    <svg viewBox="0 0 24 24" className={cn('sigil', `el-${k}`, className)} aria-hidden="true" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {k === 'fire' && <path d="M12 21c-3.9 0-6.5-2.6-6.5-6.1 0-3.4 2.6-5.4 3.9-8.6.6 1.9 1.6 3 2.7 3.6.3-2.6 1.6-4.8 3.6-6.4-.3 2.9.9 4.6 2.2 6.3 1.1 1.4 1.6 2.9 1.6 5.1 0 3.5-3.1 6.1-7.5 6.1zM12 21c-1.7 0-2.9-1.2-2.9-2.8 0-1.7 1.4-2.6 2.2-4.1.9 1.7 3.6 2.3 3.6 4.2 0 1.6-1.2 2.7-2.9 2.7z" />}
      {k === 'ice' && <path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9.6 3.9 12 6.2l2.4-2.3M9.6 20.1 12 17.8l2.4 2.3M4.5 11.2l3.2.8-1 3.1M19.5 11.2l-3.2.8 1 3.1" />}
      {k === 'wood' && <path d="M5 19.5C5 11 10.2 5.2 19.5 4.5c.4 8.8-4.8 14.6-12.6 14.6M5 19.5l9.2-9.4M9.8 14.7l.1-3.9M12.4 12.2l3.6-.2" />}
      {k === 'light' && <path d="M12 7.6a4.4 4.4 0 1 1 0 8.8 4.4 4.4 0 0 1 0-8.8zM12 2v2.6M12 19.4V22M2 12h2.6M19.4 12H22M4.9 4.9l1.9 1.9M17.2 17.2l1.9 1.9M4.9 19.1l1.9-1.9M17.2 6.8l1.9-1.9" />}
      {k === 'dark' && <path d="M15.8 3.4A8.8 8.8 0 1 0 20.6 15 7 7 0 0 1 15.8 3.4zM18.2 4.6l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" />}
    </svg>
  )
}

export function Avatar({ code, size = 32, className, big }: { code: string; size?: number; className?: string; big?: string }) {
  const h = hero(code)
  return (
    <img className={cn('avatar', className)} src={big ?? av(code)} width={size} height={size} alt="" decoding="async"
      draggable={false} data-code={code} title={h?.name} />
  )
}

/** GEAR 裡有的角色才是連結；其他角色是一般文字，不像能點 */
export function HeroRef({ code, onJump, className, children, label }: {
  code: string | null; onJump: (code: string) => void; className?: string; children: ReactNode; label?: string
}) {
  if (code && hasGear(code)) {
    const click = (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
      e.preventDefault()
      onJump(code)
    }
    return (
      <a href={`#gear-${code}`} className={cn('hero-ref is-link', elClass(code), className)} onClick={click}
        aria-label={label ? `${label}：看配裝` : undefined}>
        {children}
      </a>
    )
  }
  return <span className={cn('hero-ref', elClass(code), className)}>{children}</span>
}

/** 內文裡的角色名：屬性色＋小頭像 */
export function NameTag({ code, text, onJump }: { code: string; text: string; onJump: (c: string) => void }) {
  return (
    <HeroRef code={code} onJump={onJump} className="name-tag" label={hero(code)?.name}>
      <Avatar code={code} size={20} className="name-av" />
      <span className="name-tx">{text}</span>
    </HeroRef>
  )
}

/** prefer：上下文裡的角色（例如這隊成員）；同名多隻時優先用它 */
export function decorate(text: string, onJump: (c: string) => void, key = '', prefer: string[] = []) {
  const parts = text.split(NAME_RE)
  const pick = (p: string) => AMB[p]?.find(c => prefer.includes(c)) ?? NAMES[p]
  return parts.map((p, i) =>
    i % 2 === 1 && NAMES[p] ? <NameTag key={key + i} code={pick(p)} text={p} onJump={onJump} /> : <Fragment key={key + i}>{p}</Fragment>,
  )
}

/** 行內片段 → React。隊伍晶片由各方向自己畫 */
export function Inline({ segs, onJump, team }: {
  segs: Seg[]; onJump: (c: string) => void; team: (m: Member[], key: string) => ReactNode
}) {
  return (
    <>
      {segs.map((s, i) => {
        switch (s.t) {
          case 'text': return <Fragment key={i}>{decorate(s.v, onJump, `${i}-`)}</Fragment>
          case 'br': return <br key={i} />
          case 'b': return <strong key={i}>{s.v}</strong>
          case 'note': return <span key={i} className="gear-note">{s.v}</span>
          case 'team': return team(s.members, String(i))
          case 'link':
            return s.href.startsWith('#')
              ? <span key={i} className="xref">{s.v}</span>
              : <a key={i} href={s.href} target="_blank" rel="noopener noreferrer">{s.v}</a>
        }
      })}
    </>
  )
}

export function useWidth() {
  return typeof window === 'undefined' ? 0 : window.innerWidth
}
