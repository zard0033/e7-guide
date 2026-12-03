import { useCallback, useEffect, useState } from 'react'
import { MotionConfig } from 'motion/react'
import type { Dir } from './shared/nav'
import { DirA } from './dirA/DirA'
import { DirB } from './dirB/DirB'
import { DirC } from './dirC/DirC'
import { DirD, DirE, DirF } from './next/Dirs'

type Theme = 'light' | 'dark'
const DIRS: [Dir, string][] = [['a', 'A 貼近遊戲'], ['b', 'B 攻略站'], ['c', 'C 重想版'], ['d', 'D 型錄延續'], ['e', 'E 星圖延續'], ['f', 'F 融合']]

/** 封鎖儲存的瀏覽器連讀取都會丟錯：讀不到當作沒存過，存不了就只留在這次 */
function getPref(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}
function setPref(key: string, val: string) {
  try { localStorage.setItem(key, val) } catch { /* 存不了就只留在這次 */ }
}

function readDir(): Dir {
  const s = history.state as { dir?: Dir } | null
  const q = new URLSearchParams(location.search).get('d')
  const d = s?.dir ?? q ?? getPref('e7demo-dir')
  return d === 'b' || d === 'c' || d === 'd' || d === 'e' || d === 'f' ? d : 'a'
}
function readTheme(): Theme {
  const q = new URLSearchParams(location.search).get('theme') ?? getPref('e7demo-theme')
  if (q === 'light' || q === 'dark') return q
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** 換方向、換深淺色都不留上一頁紀錄 */
function replaceQuery(key: string, val: string) {
  const u = new URL(location.href)
  u.searchParams.set(key, val)
  if (key === 'd') u.hash = ''
  history.replaceState(key === 'd' ? null : history.state, '', u)
}

export default function App() {
  const [dir, setDir] = useState<Dir>(readDir)
  const [theme, setTheme] = useState<Theme>(readTheme)
  const [width, setWidth] = useState(() => innerWidth)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
  }, [theme])
  useEffect(() => {
    document.documentElement.dataset.dir = dir
  }, [dir])
  useEffect(() => {
    const on = () => setWidth(innerWidth)
    addEventListener('resize', on)
    return () => removeEventListener('resize', on)
  }, [])
  // 上一頁回到另一個方向留下的紀錄時，跟著切過去
  useEffect(() => {
    const on = (e: PopStateEvent) => {
      const d = (e.state as { dir?: Dir } | null)?.dir
      if (d && d !== dir) setDir(d)
    }
    addEventListener('popstate', on)
    return () => removeEventListener('popstate', on)
  }, [dir])

  const pickDir = useCallback((d: Dir) => {
    if (d === dir) return
    replaceQuery('d', d)
    setPref('e7demo-dir', d)
    window.scrollTo(0, 0)
    setDir(d)
  }, [dir])
  const flipTheme = useCallback(() => {
    const t = theme === 'dark' ? 'light' : 'dark'
    replaceQuery('theme', t)
    setPref('e7demo-theme', t)
    setTheme(t)
  }, [theme])

  return (
    <MotionConfig reducedMotion="user">
      <div className="demo-bar" role="toolbar" aria-label="樣張切換">
        <div className="demo-seg" role="radiogroup" aria-label="方向">
          {DIRS.map(([d, label]) => (
            <button key={d} type="button" role="radio" aria-checked={dir === d} onClick={() => pickDir(d)}>
              <b>{d.toUpperCase()}</b><span>{label.slice(2)}</span>
            </button>
          ))}
        </div>
        <button type="button" className="demo-theme" onClick={flipTheme} aria-label={theme === 'dark' ? '換淺色' : '換深色'}>
          {theme === 'dark' ? '深色' : '淺色'}
        </button>
        <output className="demo-width" aria-label="視窗寬度">{width}<small>px</small></output>
      </div>
      {dir === 'a' && <DirA key="a" />}
      {dir === 'b' && <DirB key="b" />}
      {dir === 'c' && <DirC key="c" />}
      {dir === 'd' && <DirD key="d" />}
      {dir === 'e' && <DirE key="e" />}
      {dir === 'f' && <DirF key="f" />}
    </MotionConfig>
  )
}
