// 選對手配陣容（ch-matchup）的查詢規則，純函式，有單元測試（tests/matchup.test.mjs）。
// 騎士團戰查 content/matchups.json（E7GW 的防守與解法），競技場先找打贏過的紀錄，再照 content/mine/counters.json 每隻的對策排隊。
// E7GW 只有三打三的紀錄，在競技場只拿來排先後，不當勝率。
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

/** 對面有這幾隻時會被妨礙的角色 */
const hurtBy = (a: Counters['arena'], foes: readonly string[]): Set<string> =>
  new Set(a.clash.filter(x => x.who.some(w => foes.includes(w))).flatMap(x => x.hurts));

/** 由上往下第一條符合的規則決定隊伍，隊裡有人會被對面妨礙就看下一條；同一隊只換一個人 */
export function arenaPick(a: Counters['arena'], teams: Teams, foes: readonly string[]): ArenaResult {
  const hit = a.rules.filter(r => !r.foes.length || r.foes.some(c => foes.includes(c)));
  const hurt = hurtBy(a, foes);
  const fine = (r: ArenaRule) => !r.team || !teams.find(t => t.id === r.team)?.members.some(c => hurt.has(c) && c !== r.swap?.[0]);
  const rule = hit.find(fine) ?? hit[0]!; // 最後一條 foes 是空的，一定符合（validate.ts 的 matchup 規則）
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

export interface NearRecord { record: ArenaRecord; /** 對面不一樣的那隻：紀錄裡是 was，這場是 now（還沒選滿時沒有） */ was: string; now: string | undefined }
/** 打贏過、對面剛好三隻相同的紀錄 */
export function nearRecords(records: readonly ArenaRecord[], foes: readonly string[]): NearRecord[] {
  return records.flatMap(record => {
    const other = record.foes.filter(c => !foes.includes(c));
    return other.length === 1 ? [{ record, was: other[0]!, now: foes.find(c => !record.foes.includes(c)) }] : [];
  });
}

/** 三隻一起打贏過對面某幾隻的騎士團戰紀錄 */
export interface Trio { team: string[]; battles: number; wins: number; foes: string[] }
export interface ArenaTeam {
  members: string[];
  /** 對面每一隻由誰處理；by 空白＝沒有人專門處理 */
  cover: { foe: string; by: string[] }[];
  /** 這隊裡勝率最高的一組三隻 */
  trio: Trio | undefined;
}

/**
 * 對面四隻的對策一起看，從練好的角色裡排四隻：先比處理得到幾隻，同分再比隊裡的三隻組合在騎士團戰打贏這些對手的勝率，再同分選和自己排好的隊最像的。
 * 會互相妨礙的（clash）不排在一起，對面有人會妨礙的也不排。對面沒有一隻有對策可用時回傳空的，改用 arenaPick。
 */
export function arenaTeams(c: Counters, m: Matchups, teams: Teams, ready: ReadonlySet<string>, foes: readonly string[], top = 3): ArenaTeam[] {
  const use = new Map(c.notes.map(x => [x.code, x.use]));
  const { clash } = c.arena;
  const banned = hurtBy(c.arena, foes);
  const ok = (x: string) => ready.has(x) && !banned.has(x);

  const trios = new Map<string, Trio>();
  for (const d of m.defenses) {
    const hit = d.d.filter(x => foes.includes(x));
    if (!hit.length) continue;
    for (const [a, b, e, battles, wins] of d.a) {
      if (![a, b, e].every(ok)) continue;
      const team = [a, b, e].sort();
      const t = trios.get(team.join()) ?? { team, battles: 0, wins: 0, foes: [] };
      t.battles += battles;
      t.wins += wins;
      t.foes = foes.filter(x => t.foes.includes(x) || hit.includes(x));
      trios.set(team.join(), t);
    }
  }

  const answers = foes.map(f => (use.get(f) ?? []).filter(ok));
  const mine = [...teams.filter(t => t.mode === 'arena').map(t => t.members), ...c.arena.records.map(r => r.mine)];
  const like = (team: readonly string[]) => Math.max(0, ...mine.map(t => t.filter(x => team.includes(x)).length));
  const pool = [...new Set([...answers.flat(), ...[...trios.values()].flatMap(t => t.team), ...mine.flat().filter(ok)])].sort();
  const fights = (a: string, b: string) => clash.some(x => !x.foeOnly && ((x.who.includes(a) && x.hurts.includes(b)) || (x.who.includes(b) && x.hurts.includes(a))));
  const rate = (t: Trio) => safeRate(t.wins, t.battles);

  const all: { t: ArenaTeam; hit: number; sum: number; like: number }[] = [];
  const grow = (team: string[], from: number) => {
    if (team.length === FOES.arena) {
      const own = team.flatMap((_, i) => trios.get(team.filter((__, j) => j !== i).join()) ?? []).sort((x, y) => rate(y) - rate(x));
      const cover = foes.map((foe, i) => ({ foe, by: answers[i]!.filter(x => team.includes(x)) }));
      all.push({ t: { members: team, cover, trio: own[0] }, hit: cover.filter(x => x.by.length).length, sum: own.reduce((s, t) => s + rate(t), 0), like: like(team) });
      return;
    }
    for (let i = from; i < pool.length; i++) if (!team.some(x => fights(x, pool[i]!))) grow([...team, pool[i]!], i + 1);
  };
  grow([], 0);
  all.sort((x, y) => y.hit - x.hit || y.sum - x.sum || y.like - x.like);
  // 其他選擇要和前面的至少差兩隻，不然只是換一個補位的
  const out: ArenaTeam[] = [];
  for (const { t, hit } of all) {
    if (!hit || out.length === top) break;
    if (out.every(o => o.members.filter(x => t.members.includes(x)).length <= 2)) out.push(t);
  }
  return out;
}
