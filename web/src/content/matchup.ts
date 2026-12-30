// 選對手配陣容（ch-matchup）的查詢規則，純函式，有單元測試（tests/matchup.test.mjs）。
// 騎士團戰查 content/matchups.json（E7GW 的防守與解法），競技場查 content/mine/counters.json 的選隊規則。
// 兩邊分開：E7GW 只有三打三的紀錄，勝場不能拿到競技場用。
import type { Counters, Matchups, Snapshot, Teams } from './schema.ts';

export type Defense = Matchups['defenses'][number];
export type ArenaRule = Counters['arena']['rules'][number];
export type ArenaRecord = Counters['arena']['records'][number];
/** ready＝練好（滿等、裝備至少五件）；train＝有但沒練好；none＝沒有 */
export type Readiness = 'ready' | 'train' | 'none';

export const FOES = { gvg: 3, arena: 4 } as const;
export type Mode = keyof typeof FOES;

/** 進度快照裡練好的角色 */
export function readyHeroes(s: Snapshot): Set<string> {
  return new Set(Object.entries(s.heroes)
    .filter(([, h]) => h.lv === 'Max' && h.gear && Object.values(h.gear.slots).filter(Boolean).length >= 5)
    .map(([c]) => c));
}

/** 勝率的保守估計（Wilson 95% 下界）：場數少的 100% 不會排到場數多的 97% 前面 */
export function safeRate(wins: number, battles: number): number {
  if (!battles) return 0;
  const z = 1.96, p = wins / battles, k = z * z / battles;
  return (p + k / 2 - z * Math.sqrt((p * (1 - p) + k / 4) / battles)) / (1 + k);
}

export interface Attack { team: string[]; battles: number; wins: number; /** 這些紀錄打的是哪幾種防守 */ against: Defense[] }
export interface GvgResult {
  /** 三隻都相同的防守（選滿三隻而且 E7GW 有紀錄時） */
  exact: Defense | undefined;
  /** 現在就能出的隊；same＝這些紀錄的防守和對面有幾隻相同 */
  ready: { same: number; teams: Attack[] };
  /** 最像的那批防守裡，角色都有、但還有人沒練好的隊 */
  train: Attack[];
  /** 最像的那批防守裡，要用到你沒有的角色的隊有幾種 */
  lacking: number;
}

/** 把一批防守的解法照隊伍合併，勝場相加 */
function attacksOn(defenses: readonly Defense[]): Attack[] {
  const by = new Map<string, Attack>();
  for (const d of defenses) {
    for (const [a, b, c, battles, wins] of d.a) {
      const k = [a, b, c].join();
      const x = by.get(k) ?? { team: [a, b, c], battles: 0, wins: 0, against: [] };
      x.battles += battles;
      x.wins += wins;
      x.against.push(d);
      by.set(k, x);
    }
  }
  return [...by.values()].sort((x, y) => safeRate(y.wins, y.battles) - safeRate(x.wins, x.battles));
}

/**
 * 從和對面最像的防守開始找（先三隻相同，再兩隻、一隻），找到你現在能出的隊就停。
 * train、lacking 一律用最像的那一批防守算，ready 可能退到比較不像的。
 */
export function gvgPick(m: Matchups, foes: readonly string[], state: (code: string) => Readiness, out: ReadonlySet<string>): GvgResult {
  const byOverlap = (n: number) => m.defenses.filter(d => d.d.filter(c => foes.includes(c)).length === n);
  const exact = foes.length === FOES.gvg ? byOverlap(FOES.gvg)[0] : undefined;
  let nearest: Attack[] | undefined;
  let ready: GvgResult['ready'] = { same: 0, teams: [] };
  for (let n = foes.length; n > 0 && !ready.teams.length; n--) {
    const all = attacksOn(byOverlap(n));
    if (!all.length) continue;
    nearest ??= all;
    ready = { same: n, teams: all.filter(x => x.team.every(c => state(c) === 'ready' && !out.has(c))) };
  }
  const pool = nearest ?? [];
  return {
    exact,
    ready,
    train: pool.filter(x => x.team.every(c => state(c) !== 'none' && !out.has(c)) && x.team.some(c => state(c) === 'train')),
    lacking: pool.filter(x => x.team.some(c => state(c) === 'none')).length,
  };
}

/** 對面有這隻時，贏的場次裡最常出現的是你練好的哪幾隻 */
export function commonAnswers(m: Matchups, foe: string, ready: ReadonlySet<string>, top = 3): { code: string; share: number }[] {
  const wins = new Map<string, number>();
  let total = 0;
  for (const d of m.defenses) {
    if (!d.d.includes(foe)) continue;
    for (const [a, b, c, , w] of d.a) {
      total += w;
      for (const x of [a, b, c]) if (ready.has(x)) wins.set(x, (wins.get(x) ?? 0) + w);
    }
  }
  return [...wins].map(([code, w]) => ({ code, share: w / total })).filter(x => x.share >= 0.05).sort((x, y) => y.share - x.share).slice(0, top);
}

/** 最常出現在防守裡的角色，照場數 */
export function commonFoes(m: Matchups): string[] {
  const n = new Map<string, number>();
  for (const d of m.defenses) for (const c of d.d) n.set(c, (n.get(c) ?? 0) + d.n);
  return [...n].sort((a, b) => b[1] - a[1]).map(([c]) => c);
}

export interface ArenaResult {
  rule: ArenaRule;
  /** 符合規則的隊；規則是「先換對手」時沒有 */
  team: Teams[number] | undefined;
  /** 換完人的四隻 */
  members: string[];
  /** 已經套用的換人 */
  swap: readonly [string, string] | undefined;
  /** 同一隊、對面也有的其他換法：第四位只有一格，所以列出來讓人選 */
  others: ArenaRule[];
  /** 打贏過、而且對面四隻完全相同的紀錄 */
  record: ArenaRecord | undefined;
}

/** 由上往下第一條符合的規則決定隊伍；同一隊只換一個人 */
export function arenaPick(a: Counters['arena'], teams: Teams, foes: readonly string[]): ArenaResult {
  const hit = a.rules.filter(r => !r.foes.length || r.foes.some(c => foes.includes(c)));
  const rule = hit[0]!; // 最後一條 foes 是空的，一定符合（validate.ts 的 matchup 規則）
  const team = teams.find(t => t.id === rule.team);
  const swaps = team ? hit.filter(r => r.team === rule.team && r.swap) : [];
  const swap = swaps[0]?.swap;
  return {
    rule, team, swap,
    members: (team?.members ?? []).map(c => (swap && c === swap[0] ? swap[1] : c)),
    others: swaps.slice(1).filter(r => r.swap![1] !== swap![1]),
    record: a.records.find(r => r.foes.length === foes.length && r.foes.every(c => foes.includes(c))),
  };
}
