import fx from './data/fixtures.json'
import displayChars from '../../scripts/display_chars.txt?raw'

export type Attr = 0 | 1 | 2 | 3 | 4
export interface Hero { code: string; name: string; en: string; grade: number; attr: Attr; nick: string }
export interface Member { label: string; code: string | null; note: string; star: boolean }
export type Seg =
  | { t: 'text'; v: string }
  | { t: 'br' }
  | { t: 'team'; members: Member[] }
  | { t: 'note'; v: string }
  | { t: 'link'; href: string; v: string }
  | { t: 'b'; v: string }
export type Block =
  | { t: 'table'; head: string[]; rows: Seg[][][] }
  | { t: 'ul'; items: Seg[][] }
  | { t: 'p'; v: Seg[] }
export interface Ref { text: string; where: string; url: string }
export interface Entry { kind: 'entry'; id: string; title: string; blocks: Block[]; refs: Ref[] }
export interface Stage { id: string; key: string; title: string; team: Member[]; text: Seg[]; thumbs: string[] }
export interface StageGroup {
  kind: 'stages'; id: string; title: string; count: string; src: { where: string; url: string } | null; lead: string; stages: Stage[]
}
export type ChapterItem = Entry | StageGroup
export interface Chapter { id: string; num: string; short: string; title: string; items: ChapterItem[] }
export interface Team { id: string; mode: 'gvg' | 'arena'; name: string; size: string; members: string[]; how: string; src: string }
export interface GearSet { n: number; opts: string[]; note: string }
export interface Build {
  name: string; use: string; art: string; artIcon: string | null; sets: GearSet[]; tgt: [string, string][]; why: string
  main: { neck?: string; ring?: string; boots?: string; src?: string } | null
}
export interface MainRow { src: string; url: string; date: string; build: string; neck: string | null; ring: string | null; boots: string | null; note: string }
export interface Gear { code: string; page: string; builds: Build[]; mains: MainRow[]; author: { who: string; text: string; url: string }[]; warn: string }

export const HEROES = fx.heroes as unknown as Record<string, Hero>
export const WALL = fx.wall as string[]
export const OWNED_1202 = fx.owned as string[]
export const TEAMS = fx.teams as Team[]
export const GEAR = fx.gear as unknown as Gear[]
export const CHAPTER = fx.chapter as unknown as Chapter
export const SET_FILE = fx.sets as Record<string, string>
export interface TocItem { id: string; num: string; short: string; title: string; group: string }
export const TOC = fx.toc as TocItem[]

const GEAR_BY = new Map(GEAR.map(g => [g.code, g]))
export const hero = (code: string) => HEROES[code]
export const gearOf = (code: string) => GEAR_BY.get(code)
export const hasGear = (code: string | null | undefined) => !!code && GEAR_BY.has(code)

export const ATTR = ['火', '水', '木', '光', '暗'] as const
export const ATTR_KEY = ['fire', 'ice', 'wood', 'light', 'dark'] as const

const BASE = import.meta.env.BASE_URL
export const av = (code: string) => `${BASE}assets/av/${code}.webp`
export const av112 = (code: string) => `${BASE}assets/av112/${code}.webp`
export const BIG_AV = new Set(['c1176', 'c1183', 'c2007', 'c2013', 'c2024', 'c2128', 'c5110', 'c5112', 'c6005', 'c6024'])
export const avBest = (code: string) => (BIG_AV.has(code) ? av112(code) : av(code))
export const setIcon = (zh: string) => `${BASE}assets/sets/set${SET_FILE[zh]}.png`
export const slotIcon = (slot: 'necklace' | 'ring' | 'boots') => `${BASE}assets/sets/gear${slot}.png`
export const artIcon = (code: string) => `${BASE}assets/arts/${code}.webp`

/** 整串都在標題子集字型裡才用它；缺一個字就整串改用系統字 */
const DISP = new Set(displayChars)
export const dispOk = (s: string) => [...s].every(c => c === ' ' || DISP.has(c))

export const MODE_NAME = { gvg: '騎士團戰', arena: '競技場' } as const

/** 這章每隻角色上場幾關（速查表的隊伍格） */
export function chapterCast(ch: Chapter = CHAPTER) {
  const n = new Map<string, number>()
  for (const it of ch.items) {
    if (it.kind !== 'stages') continue
    for (const s of it.stages) for (const m of s.team) if (m.code) n.set(m.code, (n.get(m.code) ?? 0) + 1)
  }
  return [...n.entries()].sort((a, b) => b[1] - a[1])
}

export const teamsWith = (code: string) => TEAMS.filter(t => t.members.includes(code))

// ---------- 搜尋 ----------
export type Hit =
  | { kind: 'entry'; id: string; title: string; sub: string; keys: string[] }
  | { kind: 'stage'; id: string; group: string; title: string; sub: string; keys: string[] }
  | { kind: 'team'; id: string; title: string; sub: string; keys: string[] }
  | { kind: 'gear'; code: string; title: string; sub: string; keys: string[] }
  | { kind: 'hero'; code: string; title: string; sub: string; keys: string[] }

const segText = (s: Seg[]) => s.map(x => ('v' in x ? x.v : x.t === 'team' ? x.members.map(m => m.label).join(' ') : '')).join('')

export const HITS: Hit[] = [
  ...CHAPTER.items.flatMap<Hit>(it =>
    it.kind === 'entry'
      ? [{ kind: 'entry', id: it.id, title: it.title, sub: CHAPTER.title, keys: [CHAPTER.short] }]
      : [
          { kind: 'entry', id: it.id, title: it.title, sub: it.count, keys: [CHAPTER.short] },
          ...it.stages.map<Hit>(s => ({
            kind: 'stage', id: s.id, group: it.id, title: s.title, sub: s.team.map(m => m.label).join('、') || segText(s.text).slice(0, 24),
            keys: [s.key.replace(/\D/g, ''), ...s.team.map(m => m.label)],
          })),
        ],
  ),
  ...TEAMS.map<Hit>(t => ({
    kind: 'team', id: t.id, title: `${MODE_NAME[t.mode]}・${t.name}`, sub: t.members.map(c => HEROES[c].name).join('、'),
    keys: ['陣容', ...t.members.flatMap(c => [HEROES[c].name, HEROES[c].nick, HEROES[c].en])],
  })),
  ...GEAR.map<Hit>(g => ({
    kind: 'gear', code: g.code, title: `${HEROES[g.code].name}・配裝`, sub: g.builds.map(b => b.name).join('／'),
    keys: ['配裝', '套裝', '神器', HEROES[g.code].nick, HEROES[g.code].en],
  })),
  ...WALL.map<Hit>(c => ({
    kind: 'hero', code: c, title: HEROES[c].name, sub: [HEROES[c].nick, HEROES[c].en].filter(Boolean).join('・'),
    keys: [HEROES[c].nick, HEROES[c].en, ATTR[HEROES[c].attr]],
  })),
]
export const HIT_KEY = (h: Hit) => ('code' in h ? `${h.kind}:${h.code}` : `${h.kind}:${h.id}`)
