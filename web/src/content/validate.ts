// 2.3 的內容檢查：取代舊建置的中止條件（每條規則註明對應的舊程式位置）。純 TypeScript，不讀檔：
// 檔案由呼叫端讀好傳進來，圖示與頭像只透過 Assets 介面問「有沒有這個檔、開頭幾個位元組」。
import { z } from 'zod';
import {
  ATTRS, artifactNames, asia, bigAvatarCodes, heroNicknames, rosterHeroes, type AsiaStats,
} from './derived.ts';
import { SCALES, reached } from './progress.ts';
import { WS } from './py.ts';
import {
  makeSchemas, type Aliases, type ArtifactList, type ArtifactStats, type Block, type Chapter, type DerivedConfig, type Entries,
  type Counters, type EquipStats, type Expires, type Gear, type Heroes, type Icons, type LastUpdate, type Legacy, type Matchups, type Plan, type Raw, type Site, type Snapshot,
  type Sources, type Stats, type Teams,
} from './schema.ts';
import { STAGE_DUP, parseStage, stageNames } from './stage.ts';

export const RULES = {
  schema: 'content/ 各檔符合 zod 格式（content/README.md）',
  'inline-whitelist': '【HTML】欄位只用白名單（content/README.md「行內 HTML 白名單」，tools/e7blocks.py:81-132）',
  'entries-used': '每個原條目都被條目的 refs 或速查列用到，或列在 dropped（build/content/build.py:19-29）',
  'stage-dup': '關卡原條目只放進一個條目（build/content/build.py:30-32）',
  'hero-fields': '英雄欄位：星級 3–5、六種屬性之一、有中文名和英文名（build/content/build.py:225-227）',
  'hero-names': '英雄名不重複，否則暱稱會對錯人（build/content/build.py:228-230）',
  nicknames: '依代碼補的暱稱不能蓋掉已有的暱稱（build/build.py:56-60）',
  'big-avatars': '陣容成員與配裝角色都有大頭像 w112/<代碼>.webp（build/build.py:72-76）',
  icons: '套裝圖示是 PNG、部位圖示存在、神器圖示都對得到官方名、用到的神器都有圖示（build/build.py:190-209）',
  'set-icons': '配裝和亞服統計用到的套裝都在 icons.json 的 set 裡（舊建置沒查：build/render.js:26 找不到圖示就不畫，套裝名寫錯不會報錯）',
  quotes: '每段引文都是作者原文的子字串：去掉開頭關卡標籤、去空白、同網址段落接起來比（docs/roadmap.md「引用比對規則」）',
  'id-ref': '所有參照都對得到：站內連結、refs、webrefs、速查列 entry、rawQuotes、plan.json 的 src、角色代碼、官方資料'
    + '（refs 找不到原條目是 build/content/build.py:24-25；其他是舊程式執行時才會壞，例如 build/plan.js:50 的 throw）',
  'stage-parse': '凍結的速查列和用 aliases.json 的 teamNames 重拆的結果相同（D4，build/content/build.py:112-133）',
  matchup: '選對手配陣容的資料說得通：防守不重複、勝場不多於場數、競技場規則的隊伍與換下的人都在 teams.json、最後一條是都不符合時用的',
  snapshot: 'mine/snapshot.json 的模式和 plan.json 的 progress 一一對應（content/README.md「進度快照」）',
  progress: 'snapshot.json 的進度讀得懂：有刻度的模式 now 與 next 的 at 讀得出數字、沒刻度的模式不寫 at、有刻度的模式至少留一條寫了 at 且還沒到的節點（web/src/content/progress.ts）',
  expires: 'mine/expires.json 列的句子還在 content/ 裡，而且條件（比的是 snapshot.json）都還沒成立；成立就是那句話過時了，要重寫（content/README.md「會過期的句子」）',
} as const;
export type Rule = keyof typeof RULES;

export interface Problem { rule: Rule; where: string; message: string }

/** 圖示資料夾（現在是 web/public/assets/icons/）。路徑一律用 / 分隔。 */
export interface Assets {
  /** 檔案開頭的位元組（至少 4 個）；沒有這個檔回傳 undefined */
  head(path: string): Uint8Array | undefined;
  /** 子資料夾裡的檔名 */
  list(dir: string): string[];
}

/** 從 content/ 讀進來、還沒驗證的 JSON。chapters 以檔名（不含 .json）為鍵，official 以檔名為鍵。 */
export interface ContentInput {
  site: unknown; chapters: Record<string, unknown>; entries: unknown; raw: unknown; sources: unknown; aliases: unknown;
  heroes: unknown; derived: unknown; icons: unknown; teams: unknown; matchups: unknown; counters: unknown; gear: unknown; plan: unknown; snapshot: unknown; expires: unknown; legacy: unknown;
  official: Record<string, unknown>;
}

export interface Content {
  site: Site; chapters: Chapter[]; entries: Entries; raw: Raw; sources: Sources; aliases: Aliases; heroes: Heroes;
  derived: DerivedConfig; icons: Icons; teams: Teams; matchups: Matchups; counters: Counters; gear: Gear; plan: Plan; snapshot: Snapshot; expires: Expires; legacy: Legacy;
  official: { stats: Stats; eq: Record<string, EquipStats>; ar: Record<string, ArtifactStats>; artlist: ArtifactList; lastUpdate: LastUpdate };
}

/** 執行時由 build/plan.js 產生的元素 id（plan.js:36-82 的 planEntry），不在 content/ 裡 */
export const PLAN_IDS = ['plan-steps', 'plan-progress', 'plan-now', 'plan-next', 'plan-later', 'plan-done', 'plan-matrix', 'plan-resources', 'plan-farm'];
const PNG = [0x89, 0x50, 0x4e, 0x47];
const ALL_WS = new RegExp(`${WS}+`, 'g');
const NON_ASCII_DIGIT = /(?![0-9])\p{Nd}/u;

type Schemas = ReturnType<typeof makeSchemas>;
type Parsed = { content?: Content; problems: Problem[] };

function issues(file: string, error: z.ZodError, keep: (rule: Rule) => boolean): Problem[] {
  return error.issues.flatMap(i => {
    const tag = i.code === 'custom' ? (i.params?.['rule'] as Rule | undefined) : undefined;
    const rule: Rule = tag ?? 'schema';
    return keep(rule) ? [{ rule, where: [file, ...i.path].join(' › '), message: i.message }] : [];
  });
}

/** 依檔名決定官方資料用哪個 schema */
function officialSchema(s: Schemas, name: string) {
  if (name === 'stats.json') return s.Stats;
  if (name === 'artlist_zh-TW.json') return s.ArtifactList;
  if (name === 'last_update.json') return s.LastUpdate;
  if (/^eq_c[0-9]{4}\.json$/.test(name)) return s.EquipStats;
  if (/^ar_c[0-9]{4}\.json$/.test(name)) return s.ArtifactStats;
  return undefined;
}

/** 用 schema 解析整份內容；ids 有給時只回報站內連結的問題（第二輪）。 */
function parseAll(input: ContentInput, ids?: ReadonlySet<string>): Parsed {
  const s = makeSchemas(ids);
  const problems: Problem[] = [];
  const keep = (rule: Rule) => (ids ? rule === 'id-ref' : rule !== 'id-ref');
  let allParsed = true; // 任何一檔沒過（含白名單）就不跑後面的規則，免得少了一章而報出連帶的錯
  const one = <T>(file: string, schema: z.ZodType<T>, data: unknown): T | undefined => {
    const r = schema.safeParse(data);
    if (!r.success) {
      allParsed = false;
      problems.push(...issues(file, r.error, keep));
    }
    return r.success ? r.data : undefined;
  };
  const chapters: Chapter[] = [];
  for (const [name, data] of Object.entries(input.chapters)) {
    const ch = one(`chapters/${name}.json`, s.Chapter, data);
    if (ch) chapters.push(ch);
  }
  const official: Partial<Content['official']> & { eq: Record<string, EquipStats>; ar: Record<string, ArtifactStats> } = { eq: {}, ar: {} };
  for (const [name, data] of Object.entries(input.official)) {
    const schema = officialSchema(s, name);
    if (!schema) {
      if (!ids) problems.push({ rule: 'schema', where: `official/${name}`, message: '認不得的官方資料檔' });
      continue;
    }
    const v = one(`official/${name}`, schema as z.ZodType<unknown>, data);
    if (v === undefined) continue;
    if (name === 'stats.json') official.stats = v as Stats;
    else if (name === 'artlist_zh-TW.json') official.artlist = v as ArtifactList;
    else if (name === 'last_update.json') official.lastUpdate = v as LastUpdate;
    else (name.startsWith('eq_') ? official.eq : official.ar)[name.slice(3, -5)] = v as EquipStats & ArtifactStats;
  }
  const c = {
    site: one('site.json', s.Site, input.site), entries: one('entries.json', s.Entries, input.entries), raw: one('raw.json', s.Raw, input.raw),
    sources: one('sources.json', s.Sources, input.sources), aliases: one('aliases.json', s.Aliases, input.aliases),
    heroes: one('heroes.json', s.Heroes, input.heroes), derived: one('derived.json', s.Derived, input.derived),
    icons: one('icons.json', s.Icons, input.icons), teams: one('mine/teams.json', s.Teams, input.teams),
    matchups: one('matchups.json', s.Matchups, input.matchups), counters: one('mine/counters.json', s.Counters, input.counters),
    gear: one('mine/gear.json', s.Gear, input.gear), plan: one('mine/plan.json', s.Plan, input.plan),
    snapshot: one('mine/snapshot.json', s.Snapshot, input.snapshot),
    expires: one('mine/expires.json', s.Expires, input.expires), legacy: one('legacy.json', s.Legacy, input.legacy),
  };
  for (const k of ['stats', 'artlist', 'lastUpdate'] as const) {
    if (!(k in official) && !ids) problems.push({ rule: 'schema', where: 'official/', message: `少了 ${k}` });
  }
  if (!allParsed || Object.values(c).some(v => v === undefined) || !official.stats || !official.artlist || !official.lastUpdate) return { problems };
  return { content: { ...(c as Omit<Content, 'chapters' | 'official'>), chapters, official: official as Content['official'] }, problems };
}

/** 一章裡所有的區塊（含 tldr、more 裡層與關卡速查的 lead） */
export function* blocksOf(ch: Chapter): Generator<Block> {
  function* walk(bs: Block[]): Generator<Block> {
    for (const b of bs) {
      yield b;
      if (b.type === 'tldr' || b.type === 'more') yield* walk(b.body);
    }
  }
  yield* walk(ch.intro ?? []);
  for (const it of ch.items) yield* walk(it.kind === 'article' ? it.body : (it.lead ?? []));
}

/** 頁面上的元素 id（content/README.md「id 與連結」）：重複的另外回傳 */
export function elementIds(c: Content): { ids: Set<string>; dups: string[] } {
  const all = [
    ...c.site.chapters,
    ...c.chapters.flatMap(ch => ch.items.flatMap(it => [it.id, ...(it.kind === 'stages' ? it.stages.map(r => r.entry) : [])])),
    ...c.chapters.flatMap(ch => [...blocksOf(ch)].filter(b => b.type === 'rosterApp').map(() => 'roster-app')),
    ...c.teams.map(t => t.id),
    ...c.gear.gear.map(g => `gear-${g.code}`), // build/render.js:235
    ...PLAN_IDS,
  ];
  const ids = new Set<string>();
  const dups: string[] = [];
  for (const id of all) {
    if (ids.has(id)) dups.push(id);
    ids.add(id);
  }
  return { ids, dups };
}

/** 檔案格式＋白名單＋所有規則。content 是解析後的內容（格式有錯時沒有）。 */
export function validateContent(input: ContentInput, assets: Assets): { content?: Content; problems: Problem[] } {
  const first = parseAll(input);
  const c = first.content;
  if (!c) return first;
  const problems = [...first.problems];
  const add = (rule: Rule, where: string, message: string) => problems.push({ rule, where, message });

  const entry = new Map(c.entries.entries.map(e => [e.id, e]));
  const order = new Map(c.site.chapters.map((id, i) => [id, i]));
  const chapters = [...c.chapters].sort((a, b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity));
  const items = chapters.flatMap(ch => ch.items.map(it => ({ ch, it })));
  const heroes = rosterHeroes(c.heroes);
  const codes = new Set(c.heroes.heroes.map(h => h.code));

  // ---- entries-used、stage-dup（build/content/build.py:19-32：只算 refs 與速查列，webrefs 不算）
  const used = new Map<string, string[]>();
  for (const { it } of items) {
    for (const rid of it.kind === 'article' ? (it.refs ?? []) : it.stages.map(r => r.entry)) {
      if (!used.has(rid)) used.set(rid, []);
      used.get(rid)!.push(it.id);
    }
  }
  const unused = c.entries.entries.filter(e => !used.has(e.id) && !(e.id in c.entries.dropped)).map(e => e.id);
  if (unused.length) add('entries-used', 'entries.json', `這些原條目沒被引用也沒列入刪除清單：${unused.join(', ')}`);
  for (const [rid, by] of used) {
    if (entry.get(rid)?.stage && by.length > 1) add('stage-dup', rid, `關卡條目被重複放入：${by.join('、')}`);
  }

  // ---- hero-fields、hero-names（build/content/build.py:222-230：只看 c0 開頭以外的英雄）
  for (const h of heroes) {
    if (![3, 4, 5].includes(h.grade) || !(ATTRS as readonly string[]).includes(h.attr) || !h.name || !h.en) {
      add('hero-fields', `heroes.json ${h.code}`, `英雄資料欄位不對：${JSON.stringify(h)}`);
    }
  }
  const seen = new Map<string, string>();
  for (const h of heroes) {
    const other = seen.get(h.name);
    if (other) add('hero-names', `heroes.json ${h.code}`, `英雄清單有同名角色「${h.name}」（${other}、${h.code}），暱稱會對錯人`);
    seen.set(h.name, h.code);
  }

  // ---- nicknames
  for (const m of heroNicknames(heroes, c.aliases).conflicts) add('nicknames', 'aliases.json nicknames', m);

  // ---- big-avatars
  for (const code of bigAvatarCodes(c.teams, c.gear)) {
    if (!assets.head(`w112/${code}.webp`)) add('big-avatars', code, `缺大頭像 w112/${code}.webp`);
  }

  // ---- icons
  const isPng = (b: Uint8Array | undefined) => !!b && PNG.every((x, i) => b[i] === x);
  for (const [zh, path] of Object.entries(c.icons.set)) {
    if (!isPng(assets.head(path))) add('icons', `icons.json set ${zh}`, `套裝圖示 ${path} 不存在或不是 PNG`);
  }
  for (const [zh, path] of Object.entries(c.icons.slot)) {
    if (!assets.head(path)) add('icons', `icons.json slot ${zh}`, `部位圖示 ${path} 不存在`);
  }
  const artName = artifactNames(c.official.artlist);
  const artIcons = new Set<string>();
  for (const f of assets.list('arts').filter(f => f.endsWith('.webp')).sort()) {
    const name = artName.get(f.slice(0, -5));
    if (name === undefined) add('icons', `arts/${f}`, `神器圖示的代碼 ${f.slice(0, -5)} 在 official/artlist_zh-TW.json 找不到`);
    else artIcons.add(name);
  }
  const asiaOf = new Map<string, AsiaStats>();
  for (const g of c.gear.gear) {
    const eq = c.official.eq[g.code];
    const ar = c.official.ar[g.code];
    if (!eq || !ar) continue; // id-ref 回報
    const unnamed = ar.value.guide_list.slice(0, c.derived.asia.arts).findIndex(a => a.artifact_name === undefined);
    if (unnamed >= 0) add('icons', `official/ar_${g.code}.json`, `亞服神器統計第 ${unnamed + 1} 名沒有 artifact_name，配裝頁顯示不出名字和圖示`);
    else asiaOf.set(g.code, asia(eq, ar, c.derived.asia));
  }
  const usedArts = new Set([...c.gear.gear.flatMap(g => g.builds.map(b => b.art)), ...[...asiaOf.values()].flatMap(a => a.arts.map(([n]) => n))]);
  const noIcon = [...usedArts].filter(n => !artIcons.has(n));
  if (noIcon.length) add('icons', 'arts/', `這些神器沒有圖示：${noIcon.join('、')}`);

  // ---- set-icons：畫套裝圖示的三處（配裝、亞服統計、刷裝表 build/plan.js:79）。亞服統計的名字帶「套裝」，和 build/render.js:26 一樣去掉再查
  const checkSets = (where: string, names: string[]) => {
    const noSetIcon = [...new Set(names.map(n => n.replace(/套裝$/, '')))].filter(n => !Object.hasOwn(c.icons.set, n));
    if (noSetIcon.length) add('set-icons', where, `這些套裝在 icons.json 沒有圖示：${noSetIcon.join('、')}`);
  };
  for (const g of c.gear.gear) {
    checkSets(`mine/gear.json ${g.code}`, g.builds.flatMap(b => b.sets.flatMap(s => s[1])));
    checkSets(`official/eq_${g.code}.json`, (asiaOf.get(g.code)?.sets ?? []).map(([n]) => n));
  }
  checkSets('mine/plan.json farm', c.plan.farm.flatMap(f => f.sets));

  // ---- quotes：原文同網址的段落接起來、去空白；引文去開頭關卡標籤、去空白，要是它的子字串
  const original = new Map<string, string>();
  for (const r of c.raw) original.set(r.url, (original.get(r.url) ?? '') + r.body.replace(ALL_WS, ''));
  for (const e of c.entries.entries) {
    e.quotes.forEach((q, i) => {
      const src = original.get(q.url);
      const t = q.text.replace(STAGE_DUP, '').replace(ALL_WS, '');
      if (src === undefined) add('quotes', `${e.id} quotes[${i}]`, `raw.json 沒有網址 ${q.url} 的原文`);
      else if (!src.includes(t)) add('quotes', `${e.id} quotes[${i}]`, `引文不是 ${q.url}（${q.where}）原文的子字串：「${q.text.slice(0, 40)}…」`);
    });
  }

  // ---- id-ref
  const { ids, dups } = elementIds(c);
  for (const d of dups) add('id-ref', d, `元素 id 重複：${d}`);
  problems.push(...parseAll(input, ids).problems); // 站內連結 <a href="#id">
  const files = new Set(c.chapters.map(ch => ch.id));
  for (const ch of c.chapters) if (!order.has(ch.id)) add('id-ref', `chapters/${ch.id}.json`, '這章不在 site.json 的 chapters 裡');
  for (const id of c.site.chapters) if (!files.has(id)) add('id-ref', 'site.json chapters', `章節 ${id} 沒有 chapters/${id}.json`);
  for (const [name, data] of Object.entries(input.chapters)) {
    const cid = (data as { id?: unknown }).id;
    if (cid !== name) add('id-ref', `chapters/${name}.json`, `檔名和章節 id（${String(cid)}）不同`);
  }
  const raw = new Set(c.raw.map(r => r.id));
  for (const { ch, it } of items) {
    const where = `chapters/${ch.id}.json ${it.id}`;
    if (it.kind === 'article') {
      for (const k of ['refs', 'webrefs'] as const) {
        for (const rid of it[k] ?? []) if (!entry.has(rid)) add('id-ref', where, `${k} 找不到原條目 ${rid}`);
      }
    } else {
      for (const r of it.stages) {
        if (!entry.get(r.entry)?.stage) add('id-ref', where, `速查列的 entry ${r.entry} 不是 entries.json 裡的關卡原條目`);
      }
    }
  }
  for (const ch of chapters) {
    for (const b of blocksOf(ch)) {
      if (b.type === 'rawQuotes') for (const r of b.ids) if (!raw.has(r)) add('id-ref', `chapters/${ch.id}.json`, `rawQuotes 找不到原文 ${r}`);
      if (b.type === 'table') {
        for (const cell of b.rows.flat()) {
          if (typeof cell === 'object' && 'officialTop' in cell) {
            const { mode, key } = cell.officialTop;
            if (!c.official.stats[mode]?.[key]) add('id-ref', `chapters/${ch.id}.json`, `officialTop 找不到 official/stats.json 的 ${mode}／${key}`);
          }
        }
      }
    }
  }
  const P = c.plan;
  const srcs = [
    ...P.progress.flatMap(p => p.next.map(x => ['progress', x.src])), ...P.plan.map(r => ['plan', r.src]),
    ...P.resources.map(x => ['resources', x[2]]), ...P.farm.map(f => ['farm', f.src]), ...P.steps.map(x => ['steps', x[2]]),
  ];
  for (const [k, s] of srcs) {
    if (!/^https?:/.test(s!) && !ids.has(s!)) add('id-ref', `mine/plan.json ${k}`, `src「${s}」不是網址，也找不到這個元素 id（build/plan.js:7-9）`);
  }
  for (const t of c.teams) {
    if (t.back && (t.back === t.members[0] || !t.members.includes(t.back))) add('id-ref', `mine/teams.json ${t.id}`, 'back 要是這隊的成員，而且不是前排');
    if (t.order && [...t.order].sort().join() !== [...t.members].sort().join()) add('id-ref', `mine/teams.json ${t.id}`, 'order 和 members 要是同一批人');
  }
  const heroRefs: [string, string][] = [
    ...c.teams.flatMap(t => [...t.members, ...(t.back ? [t.back] : []), ...(t.order ?? [])].map(m => [`mine/teams.json ${t.id}`, m] as [string, string])),
    ...c.gear.gear.map(g => ['mine/gear.json', g.code] as [string, string]),
    ...c.matchups.defenses.flatMap(d => [...d.d, ...d.a.flatMap(a => a.slice(0, 3) as string[])].map(m => ['matchups.json', m] as [string, string])),
    ...[
      ...c.counters.arena.rules.flatMap(r => [...r.foes, ...(r.swap ?? [])]), ...c.counters.arena.records.flatMap(r => [...r.foes, ...r.mine]),
      ...c.counters.arena.clash.flatMap(r => [...r.who, ...r.hurts]),
      ...c.counters.notes.flatMap(n => [n.code, ...n.use]),
    ].map(m => ['mine/counters.json', m] as [string, string]),
    ...P.plan.map(r => ['mine/plan.json plan', r.code] as [string, string]),
    ...[P.matrix, P.pveSets].flatMap((o, i) => Object.keys(o).map(k => [`mine/plan.json ${['matrix', 'pveSets'][i]}`, k] as [string, string])),
    ...Object.keys(c.snapshot.heroes).map(k => ['mine/snapshot.json heroes', k] as [string, string]),
    ...P.notShown.map(k => ['mine/plan.json notShown', k] as [string, string]),
    ...c.derived.modeMatrix.skip.map(k => ['derived.json modeMatrix.skip', k] as [string, string]),
    ...Object.keys(c.derived.farm.extraSets).map(k => ['derived.json farm.extraSets', k] as [string, string]),
    ...c.aliases.nicknames.flatMap(x => ('code' in x ? [['aliases.json nicknames', x.code] as [string, string]] : [])),
    ...c.aliases.nameCodes.map(x => ['aliases.json nameCodes', x.code] as [string, string]),
  ];
  for (const [where, code] of heroRefs) if (!codes.has(code)) add('id-ref', where, `角色代碼 ${code} 不在 heroes.json`);
  for (const g of c.gear.gear) {
    for (const p of ['eq', 'ar'] as const) {
      if (!c.official[p][g.code]) add('id-ref', `mine/gear.json ${g.code}`, `缺官方亞服統計 official/${p}_${g.code}.json（build/build.py:85-86）`);
    }
  }

  // ---- matchup：選對手配陣容
  const seenD = new Set<string>();
  for (const { d, a } of c.matchups.defenses) {
    const k = [...d].sort().join();
    if (new Set(d).size !== 3 || seenD.has(k)) add('matchup', `matchups.json ${d.join('／')}`, '防守的角色重複，或同一種防守出現兩次');
    seenD.add(k);
    if (a.some(x => x[4] > x[3])) add('matchup', `matchups.json ${d.join('／')}`, '勝場比場數多');
  }
  const arena = new Map(c.teams.filter(t => t.mode === 'arena').map(t => [t.id, t]));
  c.counters.arena.rules.forEach((r, i, all) => {
    const where = `mine/counters.json arena.rules[${i}]`;
    if (!r.foes.length !== (i === all.length - 1)) add('matchup', where, '只有最後一條的 foes 是空的（都不符合時用）');
    if (r.team && !arena.has(r.team)) add('matchup', where, `teams.json 沒有競技場隊伍 ${r.team}`);
    if (r.swap && !(r.team && arena.get(r.team)?.members.includes(r.swap[0]))) add('matchup', where, `要換下的 ${r.swap[0]} 不在 ${r.team ?? '（沒寫隊伍）'} 裡`);
  });
  if (new Set(c.counters.notes.map(n => n.code)).size !== c.counters.notes.length) add('matchup', 'mine/counters.json notes', '同一隻角色寫了兩次');

  // ---- stage-parse：凍結的速查列要和重拆的結果相同；拆解用 [0-9]，所以關卡標題與引文不能有非半形數字
  for (const e of c.entries.entries) {
    if (e.stage && (NON_ASCII_DIGIT.test(e.title) || NON_ASCII_DIGIT.test(e.quotes[0]!.text))) {
      add('stage-parse', e.id, '關卡標題或第一段引文有非半形數字；舊程式的 \\d 認得、TS 版只認 0-9，結果會不同');
    }
  }
  const names = stageNames(c.aliases.teamNames);
  for (const { ch, it } of items) {
    if (it.kind !== 'stages') continue;
    for (const row of it.stages) {
      const e = entry.get(row.entry);
      if (!e) continue; // id-ref 已回報
      const got = JSON.stringify(parseStage(e, names));
      const want = JSON.stringify(row);
      if (got !== want) add('stage-parse', `chapters/${ch.id}.json ${it.id} ${row.entry}`, `凍結的速查列和重拆的結果不同\n  凍結：${want}\n  重拆：${got}`);
    }
  }

  // ---- snapshot：快照的模式和 plan.progress 一一對應
  const S = c.snapshot;
  const modes = new Set(P.progress.map(p => p.mode));
  for (const m of Object.keys(S.progress)) if (!modes.has(m)) add('snapshot', `mine/snapshot.json progress ${m}`, `plan.json 的 progress 沒有「${m}」`);
  for (const m of modes) if (!Object.hasOwn(S.progress, m)) add('snapshot', 'mine/snapshot.json progress', `少了「${m}」的進度（這次沒看就留上次的值和日期）`);

  // ---- progress：每個 at 都讀得懂，而且有刻度的模式還有一條寫了 at 的沒到（全到了＝該補新節點，或後面真的沒有了就在快照標 done；沒寫 at 的是附註，不算）
  for (const p of P.progress) {
    const where = `mine/plan.json progress ${p.mode}`;
    const pnow = S.progress[p.mode]?.now;
    if (pnow === undefined) continue; // snapshot 規則回報
    const scale = SCALES[p.mode];
    const ats = p.next.filter(x => x.at !== undefined);
    if (!scale) {
      if (ats.length) add('progress', where, `「${p.mode}」沒有刻度（web/src/content/progress.ts 的 SCALES），不能寫 at`);
      continue;
    }
    const now = scale.parse(pnow);
    if (now === null) {
      add('progress', `mine/snapshot.json progress ${p.mode}`, `now「${pnow}」讀不出數字`);
      continue;
    }
    let pending = 0;
    for (const x of ats) {
      const r = reached(p.mode, pnow, x.at!);
      if (r === null) add('progress', `${where}「${x.k}」`, `at「${x.at}」讀不出數字`);
      else if (!r) pending++;
    }
    const done = S.progress[p.mode]?.done;
    if (!pending && done === undefined) add('progress', where, `寫了 at 的節點都已經到了（進度 ${pnow}），補上新的節點；後面沒有了就在 snapshot.json 標 done`);
    if (pending && done !== undefined) add('progress', `mine/snapshot.json progress ${p.mode}`, `標了 done「${done}」，但還有 ${pending} 個節點沒到（進度 ${pnow}）：拿掉 done 或更新 now`);
  }

  // ---- expires：句子還在、條件沒成立
  const texts = allStrings([c.chapters, c.plan, c.teams, c.gear]);
  for (const e of c.expires) {
    const where = `mine/expires.json「${e.text}」`;
    if (!texts.some(t => t.includes(e.text))) {
      add('expires', where, '內容裡找不到這段文字：已經改寫的話，刪掉這條（還會過期就照新的寫法更新 text）');
      continue;
    }
    for (const u of e.until) {
      if ('status' in u) {
        if (S.date !== u.status) add('expires', where, `寫的時候快照是「${u.status}」，現在是「${S.date}」：照新快照重寫這句，再更新或刪掉這條`);
        continue;
      }
      const now = S.progress[u.mode]?.now;
      if (now === undefined) {
        add('expires', where, `snapshot.json progress 沒有「${u.mode}」`);
        continue;
      }
      if ('now' in u) {
        if (now !== u.now) add('expires', where, `寫的時候${u.mode}是「${u.now}」，現在是「${now}」：重寫這句，再更新或刪掉這條`);
        continue;
      }
      const r = reached(u.mode, now, u.at);
      if (r === null) add('expires', where, `「${u.mode}」沒有刻度或讀不懂 at「${u.at}」`);
      else if (r) add('expires', where, `${u.mode}已經到 ${now}（過期條件：到 ${u.at}）：重寫這句，再更新或刪掉這條`);
    }
  }
  return { content: c, problems };
}

/** 物件裡所有的字串值（深入陣列與物件） */
function allStrings(x: unknown): string[] {
  if (typeof x === 'string') return [x];
  if (Array.isArray(x)) return x.flatMap(allStrings);
  if (x && typeof x === 'object') return Object.values(x).flatMap(allStrings);
  return [];
}
