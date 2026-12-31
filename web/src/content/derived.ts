// 衍生資料（D4）：建置時從 content/ 重算，不凍結。規則見 content/README.md「衍生資料」，
// Python 參考實作是 tools/e7blocks.py（official_top、team_stats_table）與 build/build.py:56-88,210-222；
// 模式對照表、刷裝表的列另外照 build/plan.js:62-80 排。輸出和 tests/baseline/derived.json 逐筆比對。
import { fixed0 } from './py.ts';
import type {
  Aliases, ArtifactList, ArtifactStats, Block, DerivedConfig, Entry, EquipStats, Gear, Hero, Heroes, LastUpdate, OfficialRef, Plan, Stats, Teams,
} from './schema.ts';
import { statMembers, type StageNames } from './stage.ts';

export const ATTRS = ['fire', 'ice', 'wind', 'light', 'dark', 'aether'] as const;

/** 角色勾選牆的英雄：去掉 c0 開頭的兩筆劇情用玫勒賽德絲（build/content/build.py:223-224） */
export const rosterHeroes = (h: Heroes): Hero[] => h.heroes.filter(x => !x.code.startsWith('c0'));

/** 官方出場比重的格子（e7blocks.py:236-239）。名字不跳脫，照舊程式原樣放進 HTML。 */
export function officialTop(ref: OfficialRef, stats: Stats, free: ReadonlySet<string>): string {
  const row = stats[ref.mode]?.[ref.key];
  if (!row) throw new Error(`official/stats.json 沒有 ${ref.mode}／${ref.key}`);
  return row.top.slice(0, ref.k)
    .map(([n, g]) => (free.has(n) ? `<strong>${n}</strong>` : n) + ` <span class="muted">${fixed0(g)}%</span>`)
    .join('、');
}

/** 作者出場統計的區段（e7blocks.py:464-471）。樓層取標題裡第一個整數。 */
export function inSegment(e: Entry, seg: DerivedConfig['teamStats']['segments'][number]): boolean {
  if (!seg.titlePrefix.some(p => e.title.startsWith(p))) return false;
  if (seg.floorMax !== undefined || seg.floorMin !== undefined) {
    const m = /[0-9]+/.exec(e.title);
    if (!m) throw new Error(`${e.id} 的標題沒有樓層數字：${e.title}`);
    const f = Number(m[0]);
    if (f > (seg.floorMax ?? f) || f < (seg.floorMin ?? f)) return false;
  }
  return true;
}

export type TableBlock = Extract<Block, { type: 'table' }>;

/** 作者出場統計表（e7blocks.py:241-259，同 c_team.py 的 STATS_TABLE） */
export function teamStatsTable(entries: Entry[], cfg: DerivedConfig['teamStats'], names: StageNames): TableBlock {
  const segs = cfg.segments.map(seg => {
    const es = entries.filter(e => e.stage && inSegment(e, seg));
    const count = new Map<string, number>();
    for (const e of es) {
      for (const t of e.quotes[0]!.text.matchAll(names.statsTeam)) {
        for (const n of statMembers(t[0], names.norm)) count.set(n, (count.get(n) ?? 0) + 1);
      }
    }
    return { label: seg.label, total: es.length, count };
  });
  const rows = cfg.rows.map(name => [name, ...segs.map(({ total, count }) => {
    const n = count.get(name) ?? 0;
    return { html: n ? `${n} / ${total}` : '—', cls: n >= total * cfg.hi ? 'n hi' : n === 0 ? 'n lo' : 'n' };
  })]);
  return { type: 'table', cls: '', head: [cfg.head, ...segs.map(s => s.label)], rows };
}

/**
 * 角色暱稱（content/README.md「別名」nicknames 三步）。第 3 步遇到已經有暱稱的角色，舊程式會中止（build/build.py:56-60），
 * 這裡記成 conflicts。回傳的 nicks 只含有暱稱的角色。
 */
export function heroNicknames(heroes: Hero[], aliases: Aliases): { nicks: Map<string, string>; conflicts: string[] } {
  const official = new Set(heroes.map(h => h.name));
  const byName = new Map<string, string>();
  for (const x of aliases.nicknames) if ('name' in x) byName.set(x.name, x.nick);
  for (const g of aliases.synonyms) {
    if (g.from !== 'build/content/data.json' && g.from !== 'build/content/content.py') continue;
    const hit = g.names.filter(w => official.has(w));
    if (hit.length && !hit.includes(g.names[0]!)) for (const w of hit) byName.set(w, g.names[0]!);
  }
  const nicks = new Map<string, string>();
  for (const h of heroes) {
    const n = byName.get(h.name);
    if (n) nicks.set(h.code, n);
  }
  const conflicts: string[] = [];
  for (const x of aliases.nicknames) {
    if (!('code' in x)) continue;
    const had = nicks.get(x.code);
    if (had) conflicts.push(`${x.code} 已經有暱稱「${had}」，${x.from} 又要設成「${x.nick}」`);
    else nicks.set(x.code, x.nick);
  }
  return { nicks, conflicts };
}

export type Matrix = Record<string, Record<string, string>>;

/** 模式對照表（build/build.py:210-217）：plan.json 的 matrix，再把每隊的隊名加到成員的騎士團戰／競技場欄 */
export function modeMatrix(plan: Plan, teams: Teams, cfg: DerivedConfig['modeMatrix']): Matrix {
  const matrix: Matrix = Object.fromEntries(Object.entries(plan.matrix).map(([c, v]) => [c, { ...v }]));
  for (const t of teams) {
    const col = cfg.columns[t.mode];
    if (col === undefined) throw new Error(`derived.json 的 modeMatrix.columns 沒有 ${t.mode}`);
    for (const c of t.members) {
      if (cfg.skip.includes(c)) continue;
      const cell = (matrix[c] ??= {});
      cell[col] = (cell[col] ? cell[col] + '、' : '') + t.short;
    }
  }
  return matrix;
}

/** 表格上的角色名：養成順序的稱呼，沒有就用官方名（build/plan.js:65、80） */
export function heroLabel(plan: Plan, hero: Hero): string {
  return plan.plan.find(r => r.code === hero.code)?.alias || hero.name;
}

/** 模式對照表的列（build/plan.js:62-69）：用到的模式數由多到少（穩定排序），cells 依 plan.modes 的欄 */
export function matrixRows(plan: Plan, matrix: Matrix, heroes: ReadonlyMap<string, Hero>) {
  const n = (c: string) => Object.keys(matrix[c]!).length;
  return Object.keys(matrix).sort((a, b) => n(b) - n(a)).map(code => {
    const hero = heroes.get(code);
    if (!hero) throw new Error(`模式對照表有不存在的角色代碼 ${code}`);
    return { code, label: heroLabel(plan, hero), cells: plan.modes.map(m => matrix[code]![m]), n: n(code) };
  });
}

/** 刷裝表（build/build.py:218-222）：每個地點掉的套裝，對到需要的角色 */
export function farm(plan: Plan, gear: Gear, cfg: DerivedConfig['farm']) {
  const sets = new Map<string, Set<string>>();
  const add = (c: string, xs: Iterable<string>) => {
    if (!sets.has(c)) sets.set(c, new Set());
    for (const x of xs) sets.get(c)!.add(x);
  };
  for (const g of gear.gear) add(g.code, g.builds[0]!.sets.flatMap(grp => grp[1]));
  for (const [c, xs] of Object.entries(plan.pveSets)) add(c, xs);
  for (const [c, xs] of Object.entries(cfg.extraSets)) add(c, xs);
  return plan.farm.map(f => ({ ...f, who: [...sets].filter(([, s]) => f.sets.some(x => s.has(x))).map(([c]) => c) }));
}

export type AsiaStats = { sets: [string, number][]; arts: [string, number][] };

/** 亞服穿戴統計（build/build.py:84-88）。前幾名的神器沒有名字時丟錯（舊程式是 KeyError）。 */
export function asia(eq: EquipStats, ar: ArtifactStats, cfg: DerivedConfig['asia']): AsiaStats {
  return {
    sets: eq.value.guide_list.slice(0, cfg.sets).map(e => [e.equip_name, e.specific_gravity]),
    arts: ar.value.guide_list.slice(0, cfg.arts).map((a, i) => {
      if (a.artifact_name === undefined) throw new Error(`亞服神器統計第 ${i + 1} 名沒有 artifact_name`);
      return [a.artifact_name, a.specific_gravity];
    }),
  };
}

/** 亞服統計期間（build/build.py:82-83） */
export const asiaPeriod = (u: LastUpdate): string => `${u.value.week_start_date}～${u.value.week_end_date}`;

/** 要大頭像的角色：陣容成員和配裝角色（build/build.py:72），照代碼排序 */
export const bigAvatarCodes = (teams: Teams, gear: Gear): string[] =>
  [...new Set([...teams.flatMap(t => t.members), ...gear.gear.map(g => g.code)])].sort();

/** 神器資訊（怎麼穿的神器名滑過／點一下）：星級、職業、效果。效果讀不乾淨（缺說明、缺數值、有沒代換的 {…}）時是 null */
export interface ArtInfo { grade: number | null; job: string | null; text: string | null }

/** 官方職業代碼 → 中文；NN（不限職業）不顯示 */
export const JOB: Readonly<Record<string, string>> = { knight: '騎士', warrior: '戰士', assassin: '盜賊', ranger: '射手', mage: '魔導士', manauser: '精靈師' };
const trimZero = (v: string) => v.replace(/\.0(?=%?$)/, '');

/**
 * 效果說明：連續 k 個 @ 換成 levels 第 k 組的「1 級～滿級」數值（兩者相同只寫一個，去掉 .0）；字面的 \n（兩個字元）換成換行。
 * 官方 270 件裡帶 @ 的 251 件全照這條規則（@ 對第 1 組、@@ 對第 2 組…）；其中 3 件另把第 2 組寫成 {ps_refer2}，數值都對得上。
 */
export function artEffect(info: string | undefined, levels: readonly { lv01: string; lv_max: string }[] | undefined): string | null {
  if (!info) return null;
  let bad = false;
  const fill = (raw: string, n: number) => {
    const l = levels?.[n - 1];
    if (!l) {
      bad = true;
      return raw;
    }
    const [a, b] = [trimZero(l.lv01), trimZero(l.lv_max)];
    return a === b ? b : `${a}～${b}`;
  };
  const t = info.replace(/\\n/g, '\n').replace(/@+/g, run => fill(run, run.length)).replace(/\{ps_refer(\d)\}/g, (raw, n: string) => fill(raw, Number(n)));
  return bad || /[@{}]/.test(t) ? null : t;
}

/** 這些神器名的資訊（官方清單裡找不到的名字不收） */
export function artifactInfo(list: ArtifactList, names: Iterable<string>): Record<string, ArtInfo> {
  const byName = new Map(list.flatMap(page => page.value.guide_list).map(a => [a.artifact_name, a]));
  const out: Record<string, ArtInfo> = {};
  for (const n of names) {
    const a = byName.get(n);
    if (!a) continue;
    out[n] = { grade: a.grade ?? null, job: (a.job_code && JOB[a.job_code]) || null, text: artEffect(a.info_text, a.level_list) };
  }
  return out;
}

/** 神器代碼 → 官方中文名（build/build.py:198-201） */
export function artifactNames(list: ArtifactList): Map<string, string> {
  const out = new Map<string, string>();
  for (const page of list) for (const a of page.value.guide_list) out.set(a.artifact_code, a.artifact_name);
  return out;
}
