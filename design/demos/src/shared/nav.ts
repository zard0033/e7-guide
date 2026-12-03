import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { hasGear } from './data'

export type Dir = 'a' | 'b' | 'c' | 'd' | 'e' | 'f'

/** 存進 history.state 的東西：回來時要還原的畫面 */
interface Snap {
  dir: Dir
  view: string
  open: string[]
  y?: number
  scrolls?: Record<string, number>
  back?: boolean
  gear?: string
  /** 從哪裡跳來（例如隊名），給「返回」旁邊的提示用 */
  from?: string
}

type Pending =
  | { kind: 'target'; code: string }
  | { kind: 'el'; id: string }
  | { kind: 'restore'; y: number; scrolls: Record<string, number> }
  | null

const cleanUrl = () => location.pathname + location.search
const gearFromHash = () => {
  const m = location.hash.match(/^#gear-(c\d+)$/)
  return m && hasGear(m[1]) ? m[1] : null
}

function snapScrolls() {
  const out: Record<string, number> = {}
  document.querySelectorAll<HTMLElement>('[data-scroll-key]').forEach(el => {
    out[el.dataset.scrollKey!] = el.scrollTop
  })
  return out
}

/**
 * 點頭像跳到 #gear-<code>，「返回」和瀏覽器上一頁走同一條路：都是 history.back()。
 * 跳之前把目前畫面（分頁、展開的卡、捲動位置）寫進目前這筆紀錄，popstate 時照原樣還原。
 */
export function useJumpNav(opts: {
  dir: Dir
  initialView: string
  gearView: (code: string) => string
  root: RefObject<HTMLElement | null>
}) {
  const { dir, initialView, gearView, root } = opts
  const boot = useRef<{ view: string; open: string[]; target: string | null; back: boolean; from: string; pending: Pending } | null>(null)
  if (!boot.current) {
    const s = history.state as Snap | null
    const g = gearFromHash()
    if (s && s.dir === dir && s.view) {
      boot.current = {
        view: s.view, open: s.open ?? [], target: s.gear ?? null, back: !!s.back, from: s.from ?? '',
        pending: s.gear ? { kind: 'target', code: s.gear } : { kind: 'restore', y: s.y ?? 0, scrolls: s.scrolls ?? {} },
      }
    } else if (g) {
      boot.current = { view: gearView(g), open: [], target: g, back: false, from: '', pending: { kind: 'target', code: g } }
    } else {
      boot.current = { view: initialView, open: [], target: null, back: false, from: '', pending: null }
    }
  }
  const [view, setViewS] = useState(boot.current.view)
  const [open, setOpen] = useState<string[]>(boot.current.open)
  const [target, setTarget] = useState<string | null>(boot.current.target)
  const [canBack, setCanBack] = useState(boot.current.back)
  const [from, setFrom] = useState(boot.current.from)
  const [tick, setTick] = useState(0)
  const pending = useRef<Pending>(boot.current.pending)
  const live = useRef({ view, open })
  live.current = { view, open }

  // 第一次進來：把這筆紀錄標成這個方向的畫面（不新增紀錄）
  useLayoutEffect(() => {
    history.scrollRestoration = 'manual'
    const s = history.state as Snap | null
    if (!s || s.dir !== dir) history.replaceState({ dir, view: live.current.view, open: live.current.open } satisfies Snap, '', location.href)
  }, [dir])

  const write = useCallback((patch: Partial<Snap>, url?: string) => {
    const s = (history.state as Snap | null) ?? { dir, view: live.current.view, open: live.current.open }
    history.replaceState({ ...s, dir, ...patch }, '', url ?? location.href)
  }, [dir])

  /** 手動換分頁：不留紀錄，也不再顯示「返回」 */
  const setView = useCallback((v: string) => {
    setViewS(v)
    setCanBack(false)
    setTarget(null)
    write({ view: v, back: false, gear: undefined }, location.hash.startsWith('#gear-') ? cleanUrl() : undefined)
    pending.current = { kind: 'restore', y: 0, scrolls: {} }
    setTick(t => t + 1)
  }, [write])

  const toggle = useCallback((id: string) => {
    setOpen(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
      write({ open: next })
      return next
    })
  }, [write])

  const ensureOpen = useCallback((id: string) => {
    setOpen(prev => {
      if (prev.includes(id)) return prev
      const next = [...prev, id]
      write({ open: next })
      return next
    })
  }, [write])

  const jump = useCallback((code: string, fromLabel = '') => {
    if (!hasGear(code)) return
    write({ view: live.current.view, open: live.current.open, y: window.scrollY, scrolls: snapScrolls() })
    const gv = gearView(code)
    history.pushState({ dir, view: gv, open: live.current.open, back: true, gear: code, from: fromLabel } satisfies Snap, '', `${cleanUrl()}#gear-${code}`)
    setViewS(gv)
    setTarget(code)
    setCanBack(true)
    setFrom(fromLabel)
    pending.current = { kind: 'target', code }
    setTick(t => t + 1)
  }, [dir, gearView, write])

  const back = useCallback(() => history.back(), [])

  /** 搜尋結果：換到那一頁、展開外層、捲到那一條（不留紀錄） */
  const reveal = useCallback((v: string, id: string, openIds: string[] = []) => {
    setViewS(v)
    setCanBack(false)
    setTarget(null)
    setOpen(prev => {
      const next = [...new Set([...prev, ...openIds])]
      write({ view: v, open: next, back: false, gear: undefined }, location.hash ? cleanUrl() : undefined)
      return next
    })
    pending.current = { kind: 'el', id }
    setTick(t => t + 1)
  }, [write])

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const s = e.state as Snap | null
      if (!s) {
        // 手動改網址的 #gear-…：當成深連結打開，不給「返回」
        const g = gearFromHash()
        if (!g) return
        const gv = gearView(g)
        history.replaceState({ dir, view: gv, open: live.current.open } satisfies Snap, '', location.href)
        setViewS(gv)
        setCanBack(false)
        setTarget(g)
        setFrom('')
        pending.current = { kind: 'target', code: g }
        setTick(t => t + 1)
        return
      }
      if (s.dir !== dir) return
      setViewS(s.view)
      setOpen(s.open ?? [])
      setCanBack(!!s.back)
      setTarget(s.gear ?? null)
      setFrom(s.from ?? '')
      pending.current = s.gear ? { kind: 'target', code: s.gear } : { kind: 'restore', y: s.y ?? 0, scrolls: s.scrolls ?? {} }
      setTick(t => t + 1)
    }
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [dir, gearView])

  // 等換頁動畫退場完（同時只剩一個 [data-view]）、版面排好，再捲到目標或原位
  useEffect(() => {
    if (!pending.current) return
    let raf = 0
    let applied = 0
    const t0 = performance.now()
    const step = () => {
      const p = pending.current
      if (!p) return
      const views = root.current?.querySelectorAll('[data-view]').length ?? 0
      const el = p.kind === 'target' ? document.getElementById(`gear-${p.code}`) : p.kind === 'el' ? document.getElementById(p.id) : null
      const ready = views === 1 && (p.kind === 'restore' || !!el)
      if (!ready && performance.now() - t0 < 1500) {
        raf = requestAnimationFrame(step)
        return
      }
      if (p.kind !== 'restore') {
        el?.scrollIntoView({ block: 'start', behavior: 'instant' })
      } else {
        for (const [k, v] of Object.entries(p.scrolls)) {
          const box = document.querySelector<HTMLElement>(`[data-scroll-key="${k}"]`)
          if (box) box.scrollTop = v
        }
        window.scrollTo({ top: p.y, behavior: 'instant' })
      }
      // 再套一次：吸收展開卡片、字型晚到造成的位移
      if (++applied < 3) raf = requestAnimationFrame(step)
      else pending.current = null
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [tick, view, open, root])

  return { view, setView, open, toggle, ensureOpen, jump, back, reveal, canBack, target, tick, from }
}
export type JumpNav = ReturnType<typeof useJumpNav>
