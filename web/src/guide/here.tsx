// 「你在這」的資料接線：哪一章對到 snapshot.json progress 的哪個模式、怎麼讀進度與關卡代碼、哪幾個速查群組要標星軌。
// 對照表與推導是 floorMark.ts 的純函式；content 對不上（讀不出進度、群組不在章裡）由 tests/floor-mark.test.mjs 在部署前擋下。
import type { ReactNode } from 'react';
import { CHAPTER, DATA } from '@/content/load.ts';
import { Chrome } from '@/ui/Chrome.tsx';
import { TRACK_DEFS, bandContains, trackMarks, type FloorMark } from './floorMark.ts';

/** 頁首旁的「你在 …」 */
const META: Readonly<Record<string, (now: number) => ReactNode>> = {
  'ch-story': n => <>你在 <b>EP{Math.floor(n / 100)}</b> 第 <b>{n % 100}</b> 章</>,
  'ch-abyss': n => <>你在 <b>{n}</b> 層</>,
};

/** 首頁模式卡點進哪一章（模式名 → 章 id） */
export const MODE_CHAPTER: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(TRACK_DEFS).map(([id, d]) => [d.mode, id]));

interface Track { now: number; meta: ReactNode }

const NOW = new Map<string, number>();
/** 標了 done 的章 → 顯示的字（已通關）；速查關卡全部算打過 */
const DONE = new Map<string, string>();
for (const [id, d] of Object.entries(TRACK_DEFS)) {
  const p = DATA.snapshot.progress[d.mode];
  const n = p ? d.now(p.now) : null;
  if (n !== null) NOW.set(id, n);
  if (p?.done) DONE.set(id, p.done);
}

/** 章節頁首旁的「你在 …」；這章沒有進度回傳 undefined */
export function trackOf(chapterId: string): Track | undefined {
  const n = NOW.get(chapterId);
  return n === undefined ? undefined : { now: n, meta: <Chrome>{META[chapterId]?.(n)}{DONE.has(chapterId) && <>，{DONE.get(chapterId)}</>}</Chrome> };
}

/** 速查群組 id → 每一關的星軌標示（整章一起算，只有一個下一關） */
export const GROUP_MARKS: ReadonlyMap<string, FloorMark[]> = new Map(
  [...NOW].flatMap(([id, now]) => {
    const d = TRACK_DEFS[id]!;
    const items = CHAPTER.get(id)?.items ?? [];
    const groups = d.groups.flatMap(g => items.flatMap(it => (it.kind === 'stages' && it.id === g ? [it] : [])));
    const marks = trackMarks(groups.map(g => g.stages.map(r => d.pos(r.key))), DONE.has(id) ? Infinity : now);
    return groups.map((g, i) => [g.id, marks[i]!] as const);
  }),
);

/** 深淵分段總表（表頭第一欄「樓層」）含目前層數的那一列標「你在這」 */
const abyssNow = NOW.get('ch-abyss');
export const abyssRowMark = (head: readonly string[], first: string): string | undefined =>
  abyssNow !== undefined && head[0] === '樓層' && bandContains(first, abyssNow) ? '你在這' : undefined;
