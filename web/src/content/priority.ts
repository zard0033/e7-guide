// 首頁「先補誰的裝備」裡的空格：依進度快照（content/mine/snapshot.json）排出該先補裝備或等級的角色。純函式（tests/priority.test.mjs），資料接線在 home/index.tsx。
// 逐鍵比、不打分數：攻略給的階段（plan tier）→ 有缺的在前 → 往後用到的次數多的在前 → 缺得多的在前。
// 三態：gear 欄沒有＝裝備沒看，不能當成全空也不能當成沒缺；lv 是 null＝等級看不清，不算缺。
import { TRACK_DEFS, bandContains } from '../guide/floorMark.ts';
import { teamCodes, type NameIndex } from './names.ts';
import type { Chapter, Gear, Plan, Snapshot, StageRow, Teams } from './schema.ts';

export const SLOT_NAMES = { weapon: '武器', helmet: '頭盔', armor: '鎧甲', neck: '項鍊', ring: '戒指', boots: '鞋子' } as const;
const TEAM_MODE: Record<string, string> = { gvg: '騎士團', arena: '競技場' };
/** done（裝備夠用了）排最前：會進排序代表又空了格子，先補回來 */
const TIERS = ['done', 'now', 'next', 'later'];

/** 往後看的一關：模式名、速查的關卡名、刻度上的位置、隊伍裡認得的角色 */
export interface AheadStage { mode: string; key: string; pos: number; codes: string[] }

export interface PriorityInput {
  snapshot: Snapshot;
  plan: Plan;
  teams: Teams;
  gear: Gear;
  chapters: readonly Chapter[];
  names: Pick<NameIndex, 'chipCode'>;
}

export interface PriorityRow {
  code: string;
  tier: Plan['plan'][number]['tier'];
  /** 往後看的速查關卡裡用到這隻的 */
  stages: AheadStage[];
  /** teams.json 裡有這隻的隊 */
  teams: Teams;
  /** 已知不是 Max 時的等級 */
  lowLv: string | null;
  /** 空的裝備格（含「神器」）；裝備沒看時是 null */
  empty: string[] | null;
  spd: number | null;
  /** gear.json 第一套配裝的速度目標 */
  spdTarget: string | null;
  /** 已知的缺：空格數＋沒神器＋沒 Max */
  gaps: number;
}

function stageRows(ch: Chapter | undefined, groups: readonly string[]): StageRow[][] {
  return groups.map(g => ch?.items.find(it => it.kind === 'stages' && it.id === g)).flatMap(it => (it?.kind === 'stages' ? [it.stages] : []));
}

/** 深淵分段總表（表頭第一欄「樓層」）的第一欄，照頁面順序 */
function abyssBands(ch: Chapter | undefined): string[] {
  const out: string[] = [];
  const walk = (x: unknown): void => {
    if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === 'object') {
      const b = x as { type?: unknown; head?: unknown[]; rows?: unknown[][] };
      if (b.type === 'table' && b.head?.[0] === '樓層') for (const r of b.rows ?? []) if (typeof r[0] === 'string') out.push(r[0]);
      Object.values(x).forEach(walk);
    }
  };
  walk(ch);
  return out;
}

/**
 * 往後看哪些關（只算速查表有列的；沒列的樓層是預設隊）。
 * 深淵：分段總表裡含目前層的那一段，不低於目前層的速查關卡＋下一段全部。
 * 主線：目前 Episode 的速查群組裡不低於目前進度的關卡＋下一個 Episode 的群組全部。
 * 快照標了 done 的模式後面沒有關卡，不列。
 */
export function stagesAhead(snapshot: Snapshot, chapters: readonly Chapter[], names: Pick<NameIndex, 'chipCode'>): AheadStage[] {
  const out: AheadStage[] = [];
  const chapter = (id: string) => chapters.find(c => c.id === id);
  const take = (mode: string, row: StageRow, pos: number) => out.push({ mode, key: row.key, pos, codes: teamCodes(row, names) });

  const abyss = TRACK_DEFS['ch-abyss']!;
  const at = (mode: string) => (snapshot.progress[mode]?.done === undefined ? snapshot.progress[mode]?.now ?? '' : '');
  const floor = abyss.now(at(abyss.mode));
  if (floor !== null) {
    const bands = abyssBands(chapter('ch-abyss'));
    const i = bands.findIndex(b => bandContains(b, floor));
    const here = bands[i];
    const next = i >= 0 ? bands[i + 1] : undefined;
    for (const rows of stageRows(chapter('ch-abyss'), abyss.groups)) {
      for (const r of rows) {
        const f = abyss.pos(r.key);
        if (f !== null && ((here && bandContains(here, f) && f >= floor) || (next && bandContains(next, f)))) take(abyss.mode, r, f);
      }
    }
  }

  const story = TRACK_DEFS['ch-story']!;
  const now = story.now(at(story.mode));
  if (now !== null) {
    const ep = Math.floor(now / 100);
    let nextEp: number | null = null;
    for (const rows of stageRows(chapter('ch-story'), story.groups)) {
      const first = rows.map(r => story.pos(r.key)).find(p => p !== null);
      if (first == null) continue;
      const g = Math.floor(first / 100);
      const isNext = g > ep && (nextEp === null || g === nextEp);
      if (g !== ep && !isNext) continue;
      if (isNext) nextEp = g;
      for (const r of rows) {
        const p = story.pos(r.key);
        if (p !== null && (isNext || p >= now)) take(story.mode, r, p);
      }
    }
  }
  return out;
}

/** 排序結果與「沒看過裝備」的角色（只列沒有任何已知缺口的；都照 plan 的順序） */
export function priority({ snapshot, plan, teams, gear, chapters, names }: PriorityInput): { rows: PriorityRow[]; unseen: string[] } {
  // 速查表的簡稱照 plan 的 alias 對（拉斯→c5001、暗槍→c4035）；晶片對照沿用舊程式，會把這兩個對到同名的別隻
  const byAlias = new Map(plan.plan.map(p => [p.alias, p.code]));
  const chip = (t: string) => byAlias.get(t.replace(/[＊*]/g, '').split(/[／/]|或/)[0]!.trim()) ?? names.chipCode(t);
  const ahead = stagesAhead(snapshot, chapters, { chipCode: chip });
  const rows: PriorityRow[] = [];
  const unseen: string[] = [];
  for (const p of plan.plan) {
    const h = snapshot.heroes[p.code];
    const g = h?.gear;
    const lowLv = h && h.lv !== null && h.lv !== 'Max' ? h.lv : null;
    const empty = g
      ? [...Object.entries(SLOT_NAMES).filter(([k]) => !g.slots[k as keyof typeof SLOT_NAMES]).map(([, v]) => v), ...(g.artifact ? [] : ['神器'])]
      : null;
    const gaps = (empty?.length ?? 0) + (lowLv !== null ? 1 : 0);
    if (!gaps) {
      if (!g) unseen.push(p.code);
      continue;
    }
    const tgt = gear.gear.find(x => x.code === p.code)?.builds[0]?.tgt.find(([k]) => k === '速度');
    rows.push({
      code: p.code, tier: p.tier,
      stages: ahead.filter(s => s.codes.includes(p.code)),
      teams: teams.filter(t => t.members.includes(p.code)),
      lowLv, empty, spd: g?.spd ?? null, spdTarget: tgt?.[1] ?? null, gaps,
    });
  }
  const uses = (r: PriorityRow) => r.stages.length + r.teams.length;
  rows.sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || Number(b.gaps > 0) - Number(a.gaps > 0) || uses(b) - uses(a) || b.gaps - a.gaps);
  return { rows, unseen };
}

/** 連續的樓層併成一段：86、90、91、92 → 86、90–92 */
function floorRuns(ns: readonly number[]): string {
  const out: string[] = [];
  for (let i = 0; i < ns.length; ) {
    let j = i;
    while (j + 1 < ns.length && ns[j + 1] === ns[j]! + 1) j++;
    out.push(j > i ? `${ns[i]}–${ns[j]}` : `${ns[i]}`);
    i = j + 1;
  }
  return out.join('、');
}

/** 缺什麼，一句話（首頁） */
export function gapText(r: PriorityRow): string {
  const out: string[] = [];
  if (r.lowLv !== null) out.push(/^[0-9]+$/.test(r.lowLv) ? `還沒練滿（${r.lowLv} 等）` : '還沒練滿');
  if (r.empty?.length) out.push(r.empty.length > Object.keys(SLOT_NAMES).length ? '裝備全空' : `缺${r.empty.join('、')}`);
  return out.join('；');
}

/** 一列的理由（不顯示分數）：哪幾關、哪幾隊用到，缺什麼，速度 */
export function reasons(r: PriorityRow): string[] {
  const out: string[] = [];
  const byMode = new Map<string, AheadStage[]>();
  for (const s of r.stages) byMode.set(s.mode, [...(byMode.get(s.mode) ?? []), s]);
  const stages = [...byMode].map(([mode, ss]) => (mode === TRACK_DEFS['ch-abyss']!.mode
    ? `${mode} ${floorRuns(ss.map(s => s.pos))} 層`
    : `${mode} ${ss.map(s => s.key).join('、')}`));
  if (stages.length) out.push(`關卡：${stages.join('；')}`);
  if (r.teams.length) out.push(`隊伍：${r.teams.map(t => TEAM_MODE[t.mode] + t.short).join('、')}`);
  const state: string[] = [];
  if (r.lowLv !== null) state.push(`還沒 Max（${/^[0-9]+$/.test(r.lowLv) ? `${r.lowLv} 等` : r.lowLv}）`);
  if (r.empty === null) state.push('裝備沒看過');
  else if (r.empty.length) state.push(`空的：${r.empty.join('、')}`);
  if (r.spd !== null) state.push(r.spdTarget ? `速度 ${r.spd}，目標 ${r.spdTarget}` : `速度 ${r.spd}`);
  out.push(state.join('；'));
  return out;
}
