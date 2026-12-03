// 檢查 tests/baseline/ 的基準檔（由 npm run baseline 產生）形狀正確、不是空的、彼此對得上；
// allowed-diffs.json 每一筆都要引用計畫第 2 節刻意不同的第 2–7 條。
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { z } from 'zod';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'tests', 'baseline');
const readText = name => fs.readFileSync(path.join(DIR, name), 'utf8');
const readJson = name => JSON.parse(readText(name));

const str = z.string().min(1);
const code = z.string().regex(/^c\d{4}$/);
const count = z.number().int().nonnegative();
const positive = z.number().int().positive();
// 和 record-baseline.mjs 同一套：只合併 ASCII 空白，全形空白與 NBSP 不動（String#trim 會連它們一起去掉，所以不用）
const normalized = str.refine(s => s === s.replace(/[ \t\n\f\r]+/g, ' ').replace(/^ | $/g, ''), '空白沒有正規化');

const Meta = z.object({
  sourceCommit: z.string().regex(/^[0-9a-f]{40}$/),
  sourceFile: z.literal('index.html'),
  fixedTime: z.iso.datetime({ offset: true }),
  timezoneId: str,
  locale: str,
  viewport: z.object({ width: positive, height: positive }).strict(),
  browsers: z.object({ chromium: str, webkit: str }).strict(),
  rules: z.object({
    ids: str, text: str, stageQueries: str, heroQueries: str, roster: str, keyboardQuery: str, storage: str,
  }).strict(),
  selected: z.object({
    stageQueries: z.array(z.object({ q: str, stage: str, title: str }).strict()).length(10),
    heroQueries: z.array(z.object({ q: str, code }).strict()).length(10),
    roster: z.array(code).min(1),
    keyboardQuery: str,
    keyboardStageQuery: str,
    noResultQuery: str,
  }).strict(),
  counts: z.object({
    ids: positive, queries: positive, corpus: positive,
    copyChromiumChars: positive, copyWebkitChars: positive, copyChromiumBytes: positive, copyWebkitBytes: positive,
  }).strict(),
  copyTextsIdentical: z.boolean(),
}).strict();

const Ids = z.record(str, normalized).refine(o => Object.keys(o).length > 0, 'ids.json 是空的');

const ChromeSelectors = z.array(z.object({ selector: str, reason: str, newSiteOnly: z.literal(true).optional() }).strict()).min(1);

const CorpusDoc = z.object({
  id: str, kind: z.enum(['entry', 'stage', 'raw']), title: z.string(), questions: z.string(), tags: z.string(), body: str, refs: z.string(),
}).strict();
const Query = z.object({
  kind: z.enum(['example', 'synonym', 'stage', 'hero-en']), q: str,
  guide: z.array(str).max(8), // app.js:218 最多 8 筆
  raw: z.array(str).max(5), // app.js:219 最多 5 筆
}).strict();
const KeyStep = z.object({
  action: str,
  query: str.optional(),
  detailsOpenBefore: z.boolean().optional(),
  focus: str,
  inputValue: z.string(),
  searching: z.boolean(),
  results: count,
  emptyMessage: z.boolean(),
  selected: z.number().int().min(-1),
  hash: z.string(),
  chapter: str.nullable(),
  targetDetailsOpen: z.boolean().nullable(),
  targetInViewport: z.boolean().nullable(),
}).strict();
const Search = z.object({
  corpus: z.array(CorpusDoc).min(1),
  queries: z.array(Query).min(1),
  keyboard: z.object({ query: str, stageQuery: str, steps: z.array(KeyStep).min(1) }).strict(),
}).strict();

const STORAGE_KEYS = ['e7-guide-theme', 'e7-guide-done', 'e7-guide-roster'];
const Storage = z.object({
  keys: z.tuple([z.literal(STORAGE_KEYS[0]), z.literal(STORAGE_KEYS[1]), z.literal(STORAGE_KEYS[2])]),
  steps: z.array(z.object({
    action: str,
    values: z.object({
      'e7-guide-theme': z.enum(['light', 'dark']).nullable(),
      'e7-guide-done': z.string().nullable(),
      'e7-guide-roster': z.string().nullable(),
    }).strict(),
    otherKeys: z.array(z.string()),
    htmlDataTheme: z.enum(['light', 'dark']).nullable(),
  }).strict()).min(2),
}).strict();

const TitleMap = z.object({
  byText: z.record(str, z.record(str, positive)).refine(o => Object.keys(o).length > 0, '沒有角色名'),
  ambiguous: z.array(z.object({ text: str, title: str, at: str }).strict()),
}).strict();
const Grid = z.object({ text: z.array(z.array(z.string()).min(1)).min(2), classes: z.array(z.array(z.string())) }).strict()
  .refine(g => g.classes.length === g.text.length && g.classes.every((r, i) => r.length === g.text[i].length), 'text 與 classes 形狀不同');
const triple = z.tuple([str, str, str]);
const Mine = z.object({
  plan: z.object({
    progress: z.array(z.object({ mode: str, now: str, next: z.array(triple).min(1) }).strict()).min(1),
    plan: z.array(z.object({ tier: z.enum(['now', 'next', 'later']), code, alias: str, why: str, target: str, gear: str, src: str, transit: z.boolean().optional() }).strict()).min(1),
    modes: z.array(str).min(1),
    matrix: z.record(code, z.record(str, str)).refine(o => Object.keys(o).length > 0, 'matrix 是空的'),
    resources: z.array(triple).min(1),
    farm: z.array(z.object({ where: str, sets: z.array(str).min(1), src: str, who: z.array(code) }).strict()).min(1),
    status: z.record(code, z.tuple([str, count])),
    statusDate: str,
    notShown: z.array(code),
    steps: z.array(triple).min(1),
  }).strict(),
  gear: z.array(z.object({
    code,
    page: z.url(),
    builds: z.array(z.object({ name: str, use: str, art: str }).loose()).min(1),
    author: z.array(triple),
    mains: z.array(z.object({}).loose()).optional(),
    warn: str.optional(),
    asia: z.object({ sets: z.array(z.tuple([str, z.number()])).min(1), arts: z.array(z.tuple([str, z.number()])).min(1) }).strict(),
  }).strict()).min(1),
  teams: z.array(z.object({ id: str, mode: z.enum(['gvg', 'arena']), members: z.array(code).min(1), short: str, sub: z.string(), play: str, src: str }).strict()).min(1),
  asiaPeriod: str,
  g8Date: str,
  icons: z.object({ set: z.array(str).min(1), slot: z.array(str).min(1), art: z.array(str).min(1) }).strict(),
}).strict();
const Derived = z.object({
  heroTitles: z.object({ inlineNames: TitleMap, teamChips: TitleMap }).strict(),
  mine: Mine,
  avatars: z.object({ small: z.array(code).min(1), big: z.array(code).min(1) }).strict(),
  tables: z.object({ stageStats: Grid, officialStats: Grid, modeMatrix: Grid, farm: Grid }).strict(),
}).strict();

// allowed-diffs.json 一筆的格式（說明見 tools/record-baseline.mjs 開頭）
const AllowedDiff = z.object({
  file: z.enum(['ids.json', 'search.json', 'copy.chromium.txt', 'copy.webkit.txt', 'storage.json', 'derived.json']),
  key: str,
  deviation: z.number().int().min(2).max(7), // 第 2 節刻意不同的編號；第 1 條只管樣式，不能放行差異
  reason: str,
  dropTerms: z.array(str).min(1).optional(), // 名詞對照：去掉這幾組後要和基準逐字相同（A2）
  override: z.record(str, z.record(str, z.unknown())).optional(), // 鍵盤：基準某一步（action）的哪些欄位改成什麼（A5）
}).strict();
const AllowedDiffs = z.array(AllowedDiff);

// 每個檔先各自跑 schema，失敗時在對應的測試裡顯示原因
const parsed = Object.fromEntries(Object.entries({
  'meta.json': Meta, 'ids.json': Ids, 'chrome-selectors.json': ChromeSelectors, 'search.json': Search,
  'storage.json': Storage, 'derived.json': Derived, 'allowed-diffs.json': AllowedDiffs,
}).map(([name, schema]) => [name, schema.safeParse(readJson(name))]));
const meta = parsed['meta.json'].data;
const ids = parsed['ids.json'].data;
const search = parsed['search.json'].data;

test.each(Object.keys(parsed))('%s 符合 schema', name => {
  expect(parsed[name].error).toBeUndefined();
});

describe('meta.json', () => {
  test('筆數和其他檔一致', () => {
    expect(meta.counts.ids).toBe(Object.keys(ids).length);
    expect(meta.counts.queries).toBe(search.queries.length);
    expect(meta.counts.corpus).toBe(search.corpus.length);
  });
});

describe('ids.json', () => {
  test('含每一章與名詞對照', () => {
    for (const id of ['ch-teams', 'ch-roster', 'glossary']) expect(ids[id]).toBeTruthy();
  });
  test('排除的介面元素沒有收進來', () => {
    const chrome = parsed['chrome-selectors.json'].data;
    expect(new Set(chrome.map(c => c.selector)).size).toBe(chrome.length);
    for (const { selector } of chrome) if (selector.startsWith('#')) expect(ids).not.toHaveProperty(selector.slice(1));
  });
});

describe('search.json', () => {
  const byId = new Map(search.corpus.map(d => [d.id, d]));
  test('索引文件 id 不重複', () => {
    expect(byId.size).toBe(search.corpus.length);
  });
  test('查詢集合：範例詞、每組同義詞、10 個關卡、10 個英文名', () => {
    const kinds = Object.groupBy(search.queries, q => q.kind);
    const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'site.json'), 'utf8'));
    const aliases = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'aliases.json'), 'utf8'));
    expect(kinds.example.map(q => q.q)).toEqual(site.examples);
    // 64 組都要在（名詞對照只顯示 62 組，計畫第 2 節第 7 條）
    expect(kinds.synonym.map(q => q.q)).toEqual(aliases.synonyms.map(g => g.names[0]));
    expect(kinds.stage.map(q => q.q)).toEqual(meta.selected.stageQueries.map(s => s.q));
    expect(kinds['hero-en'].map(q => q.q)).toEqual(meta.selected.heroQueries.map(s => s.q));
  });
  test('每筆結果都對得到索引文件，攻略結果也是 ids.json 裡的 id', () => {
    for (const q of search.queries) {
      for (const id of q.guide) {
        expect(byId.get(id)?.kind, `${q.q} → ${id}`).toMatch(/^(entry|stage)$/);
        expect(ids, `${q.q} → ${id}`).toHaveProperty(id);
      }
      for (const id of q.raw) expect(byId.get(id)?.kind, `${q.q} → ${id}`).toBe('raw');
    }
  });
  test('鍵盤行為涵蓋 /、方向鍵循環、Enter、Esc', () => {
    const actions = search.keyboard.steps.map(s => s.action);
    for (const a of ['press / (focus on body)', 'ArrowUp with nothing selected', 'ArrowDown past the last result',
      'ArrowUp past the first result', 'Escape', 'Enter with nothing selected', 'Enter on the selected result']) {
      expect(actions).toContain(a);
    }
  });
});

describe('copy.*.txt', () => {
  const texts = { chromium: readText('copy.chromium.txt'), webkit: readText('copy.webkit.txt') };
  test.each(Object.keys(texts))('%s：開頭那行的隻數與日期符合固定清單與日期', browser => {
    const t = texts[browser];
    expect(t.charCodeAt(0)).not.toBe(0xfeff);
    const date = meta.fixedTime.slice(0, 10);
    expect(t.split('\n')[0]).toBe(`Epic Seven（第七史詩）原石鑄界（Foundry）伺服器　我的角色（共 ${meta.selected.roster.length} 隻，${date}）`);
    expect(t.length).toBe(meta.counts[`copy${browser[0].toUpperCase()}${browser.slice(1)}Chars`]);
  });
  test('兩個瀏覽器是否相同和 meta.json 記的一致', () => {
    expect(texts.chromium === texts.webkit).toBe(meta.copyTextsIdentical);
  });
});

describe('storage.json', () => {
  const storage = parsed['storage.json'].data;
  const last = storage.steps.at(-1);
  test('勾選與角色存成字串陣列的 JSON', () => {
    for (const step of storage.steps) {
      for (const key of ['e7-guide-done', 'e7-guide-roster']) {
        const v = step.values[key];
        if (v !== null) expect(z.array(str).parse(JSON.parse(v)).length).toBeGreaterThan(0);
      }
    }
    expect(JSON.parse(last.values['e7-guide-done'])).toHaveLength(2);
    expect(JSON.parse(last.values['e7-guide-roster'])).toHaveLength(3);
  });
  test('選深色會存 key，選自動會刪掉 key', () => {
    expect(storage.steps.some(s => s.values['e7-guide-theme'] === 'dark')).toBe(true);
    expect(last.action).toBe('click theme: auto');
    expect(last.values['e7-guide-theme']).toBeNull();
  });
});

describe('derived.json', () => {
  const raw = readText('derived.json');
  const derived = parsed['derived.json'].data;
  test('不含 base64 圖片', () => {
    expect(raw).not.toContain('data:');
  });
  test('同一個名字對到多隻角色的，逐筆列在 ambiguous', () => {
    for (const { byText, ambiguous } of Object.values(derived.heroTitles)) {
      const multi = Object.keys(byText).filter(t => Object.keys(byText[t]).length > 1);
      expect(new Set(ambiguous.map(a => a.text))).toEqual(new Set(multi));
    }
  });
  test('MINE 的角色代碼都有小頭像', () => {
    const small = new Set(derived.avatars.small);
    for (const t of derived.mine.teams) for (const c of t.members) expect(small).toContain(c);
  });
});

describe('allowed-diffs.json', () => {
  test('改 ids.json 的每一筆都指到存在的 id', () => {
    for (const d of parsed['allowed-diffs.json'].data) if (d.file === 'ids.json') expect(ids).toHaveProperty(d.key);
  });
  test('schema 只收 2–7 的整數', () => {
    const entry = deviation => ({ file: 'ids.json', key: 'glossary', deviation, reason: '名詞對照多兩組' });
    for (const ok of [2, 7]) expect(AllowedDiff.safeParse(entry(ok)).success).toBe(true);
    for (const bad of [1, 8, 2.5, '3']) expect(AllowedDiff.safeParse(entry(bad)).success).toBe(false);
    expect(AllowedDiff.safeParse({ file: 'ids.json', key: 'glossary', reason: '沒寫編號' }).success).toBe(false);
  });
});

describe('基準的來源', () => {
  test('meta.json 記的來源 commit，它的 index.html 和目前的 index.html 相同（改了 build/ 要先 commit 再 npm run baseline 重錄）', () => {
    const recorded = execFileSync('git', ['-C', ROOT, 'show', `${meta.sourceCommit}:index.html`], { maxBuffer: 64 * 1024 * 1024 });
    const current = fs.readFileSync(path.join(ROOT, 'index.html'));
    expect(recorded.equals(current), `index.html 和基準來源 ${meta.sourceCommit.slice(0, 7)} 不同`).toBe(true);
  });
});
