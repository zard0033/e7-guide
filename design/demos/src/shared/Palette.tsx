import { useEffect } from 'react'
import { CommandDialog, Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { HITS, HIT_KEY, hero, type Hit } from './data'
import { Avatar, Sigil } from './ui'
import { cn } from '@/lib/utils'

const GROUPS: [Hit['kind'][], string][] = [
  [['entry', 'stage'], '攻略'],
  [['team'], '陣容'],
  [['gear'], '配裝'],
  [['hero'], '角色'],
]
const SAMPLES = ['92', '暗刺', '防守一', '天秤', '挑戰深淵']

/** `/` 開搜尋；在輸入框裡打字時不搶 */
export function useSlashKey(open: () => void) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, [contenteditable="true"]')) return
      e.preventDefault()
      open()
    }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [open])
}

export function Palette({ open, onOpenChange, onPick, skin, query, setQuery }: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onPick: (h: Hit) => void
  skin: string
  query: string
  setQuery: (q: string) => void
}) {
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} className={cn('palette', skin)} overlayClassName={cn('palette-overlay', skin)}>
      <Command loop className="palette-cmd">
        <div className="palette-top">
          <CommandInput value={query} onValueChange={setQuery} placeholder="關卡、角色、陣容…" aria-label="搜尋攻略" autoFocus />
          <button type="button" className="palette-close" onClick={() => onOpenChange(false)}>關閉</button>
        </div>
        <CommandList className="palette-list">
          <CommandEmpty className="palette-empty">
            沒有符合的結果
          </CommandEmpty>
          {!query && (
            <div className="palette-samples" aria-label="試試看">
              {SAMPLES.map(s => (
                <button type="button" key={s} onClick={() => setQuery(s)}>{s}</button>
              ))}
            </div>
          )}
          {GROUPS.map(([kinds, label]) => (
            <CommandGroup key={label} heading={label}>
              {HITS.filter(h => kinds.includes(h.kind)).map(h => (
                <CommandItem key={HIT_KEY(h)} value={HIT_KEY(h) + ' ' + h.title} keywords={[h.title, h.sub, ...h.keys].filter(Boolean)}
                  onSelect={() => onPick(h)} className="palette-item">
                  <HitIcon h={h} />
                  <span className="pi-text">
                    <span className="pi-title">{h.title}</span>
                    {h.sub && <span className="pi-sub">{h.sub}</span>}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
      </Command>
    </CommandDialog>
  )
}

function HitIcon({ h }: { h: Hit }) {
  if (h.kind === 'hero' || h.kind === 'gear') {
    return (
      <span className="pi-icon">
        <Avatar code={h.code} size={28} />
        <Sigil attr={hero(h.code).attr} className="pi-sigil" />
      </span>
    )
  }
  if (h.kind === 'team') return <span className="pi-icon pi-glyph" aria-hidden="true">隊</span>
  if (h.kind === 'stage') return <span className="pi-icon pi-num" aria-hidden="true">{h.title.replace(/\D/g, '')}</span>
  return <span className="pi-icon pi-glyph" aria-hidden="true">章</span>
}
