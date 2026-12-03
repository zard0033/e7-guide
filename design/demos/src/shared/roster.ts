import { useCallback, useMemo, useState } from 'react'
import { OWNED_1202, WALL, hero } from './data'

const KEY = 'e7demo-roster'
const coll = new Intl.Collator('zh-Hant-TW')

function load(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (Array.isArray(v)) return v.filter(x => typeof x === 'string')
  } catch { /* 壞掉的值當作沒存過 */ }
  return OWNED_1202
}

/** 勾選牆：勾選存本機；篩選（屬性、星級、只看已勾、名字） */
export function useRoster() {
  const [owned, setOwned] = useState(() => new Set(load()))
  const [attr, setAttr] = useState(-1)
  const [grade, setGrade] = useState(0)
  const [mine, setMine] = useState(false)
  const [q, setQ] = useState('')

  const toggle = useCallback((code: string) => {
    setOwned(prev => {
      const next = new Set(prev)
      if (next.has(code)) next.delete(code)
      else next.add(code)
      try { localStorage.setItem(KEY, JSON.stringify([...next])) } catch { /* 存不了就只留在這次 */ }
      return next
    })
  }, [])

  const sorted = useMemo(
    () => [...WALL].sort((a, b) => hero(b).grade - hero(a).grade || hero(a).attr - hero(b).attr || coll.compare(hero(a).name, hero(b).name)),
    [],
  )
  const shown = useMemo(() => {
    const k = q.trim().toLowerCase()
    return sorted.filter(c => {
      const h = hero(c)
      if (attr >= 0 && h.attr !== attr) return false
      if (grade && h.grade !== grade) return false
      if (mine && !owned.has(c)) return false
      if (k && !`${h.name} ${h.nick} ${h.en}`.toLowerCase().includes(k)) return false
      return true
    })
  }, [sorted, attr, grade, mine, q, owned])

  return { owned, toggle, attr, setAttr, grade, setGrade, mine, setMine, q, setQ, shown, total: WALL.length }
}
export type Roster = ReturnType<typeof useRoster>
