// content/ 各檔的 zod 格式（content/README.md 是規格）。物件一律 strict：多出不認得的鍵就算錯。
// 【HTML】欄位用 html()：白名單以外是 inline-whitelist 問題；給了 ids 時，站內連結找不到 id 是 id-ref 問題。
// validate.ts 先不給 ids 跑一次（格式＋白名單），再用算出來的 id 集合跑第二次（只取站內連結的問題）。
import { z } from 'zod';
import { scanInline } from './inline.ts';

export type RuleTag = 'inline-whitelist' | 'id-ref';
export const CODE = /^c[0-9]{4}$/;

export interface OfficialRef { mode: string; key: string; k: number }
export type Cell = string | { html: string; cls: string } | { officialTop: OfficialRef };
export interface Card { name: string; meta: string; pri?: string | undefined; rows: { k: string; v: string }[] }
export type Block =
  | { type: 'p'; html: string }
  | { type: 'lead'; html: string }
  | { type: 'h4'; html: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'phase'; steps: { title: string; text: string }[] }
  | { type: 'tldr'; k: string; body: Block[] }
  | { type: 'table'; cls: string; head: string[]; rows: Cell[][] }
  | { type: 'cards'; cards: Card[] }
  | { type: 'more'; summary: string; body: Block[] }
  | { type: 'rosterApp' }
  | { type: 'web'; date?: string | undefined; html: string; url?: string | undefined }
  | { type: 'rawQuotes'; ids: string[] }
  | { type: 'teamStats' };

export function makeSchemas(ids?: ReadonlySet<string>) {
  const text = z.string();
  const html = () => z.string().superRefine((s, ctx) => {
    const r = scanInline(s);
    if (!r.ok) {
      ctx.addIssue({ code: 'custom', message: r.error, params: { rule: 'inline-whitelist' satisfies RuleTag } });
      return;
    }
    if (ids) {
      for (const id of r.hrefs) {
        if (!ids.has(id)) ctx.addIssue({ code: 'custom', message: `站內連結 #${id} 找不到這個元素 id`, params: { rule: 'id-ref' satisfies RuleTag } });
      }
    }
  });
  const id = z.string().min(1);
  const code = z.string().regex(CODE, '角色代碼要是 c 加 4 位數字');
  const obj = z.strictObject;

  const OfficialRef = obj({ mode: text, key: text, k: z.number().int().positive() });
  const Cell = z.union([html(), obj({ html: html(), cls: text }), obj({ officialTop: OfficialRef })]);
  const Card = obj({ name: html(), meta: html(), pri: html().optional(), rows: z.array(obj({ k: html(), v: html() })) });
  const WebBody = { date: text.optional(), html: html(), url: text.optional() };
  const Block: z.ZodType<Block> = z.lazy(() => z.discriminatedUnion('type', [
    obj({ type: z.literal('p'), html: html() }),
    obj({ type: z.literal('lead'), html: html() }),
    obj({ type: z.literal('h4'), html: html() }),
    obj({ type: z.literal('ul'), items: z.array(html()) }),
    obj({ type: z.literal('ol'), items: z.array(html()) }),
    obj({ type: z.literal('phase'), steps: z.array(obj({ title: html(), text: html() })) }),
    obj({ type: z.literal('tldr'), k: html(), body: z.array(Block) }),
    obj({ type: z.literal('table'), cls: text, head: z.array(html()), rows: z.array(z.array(Cell).min(1)) }),
    obj({ type: z.literal('cards'), cards: z.array(Card) }),
    obj({ type: z.literal('more'), summary: html(), body: z.array(Block) }),
    obj({ type: z.literal('rosterApp') }),
    obj({ type: z.literal('web'), ...WebBody }),
    obj({ type: z.literal('rawQuotes'), ids: z.array(id).min(1) }),
    obj({ type: z.literal('teamStats') }),
  ]));

  const Member = obj({ raw: text, name: text, note: text, shown: text, extra: text });
  const StageRow = obj({
    entry: id, key: text, missing: text.optional(),
    team: obj({ text, stripped: z.boolean(), members: z.array(Member).min(2) }).optional(),
    lines: z.array(text),
  });
  const Article = obj({
    id, kind: z.literal('article'), label: text.optional(), title: text,
    refs: z.array(id).optional(), webrefs: z.array(id).optional(), q: z.array(text).optional(), tags: text.optional(),
    show: z.number().int().nonnegative().optional(), body: z.array(Block), web: z.array(obj(WebBody)).optional(),
  });
  const Stages = obj({ id, kind: z.literal('stages'), title: text, lead: z.array(Block).optional(), stages: z.array(StageRow).min(1) });
  const Item = z.discriminatedUnion('kind', [Article, Stages]);
  const Chapter = obj({
    id, num: text, short: text, title: text, group: z.literal('me').optional(), wide: z.literal(true).optional(),
    hideTitle: z.literal(true).optional(), kind: z.literal('glossary').optional(), intro: z.array(Block).optional(), items: z.array(Item),
  });

  const Quote = obj({ url: text, floor: z.number().int(), who: text, date: text, where: text, src: text, text });
  const Entry = obj({
    id, chapter: text, title: text, questions: z.array(text), tags: text, prose: z.array(text), quotes: z.array(Quote),
    web: z.array(obj({ text, url: text })), imgs: z.array(obj({ url: text, cap: text })), step: z.boolean(), stage: z.literal(true).optional(),
  }).refine(e => !e.stage || e.quotes.length > 0, { message: '關卡原條目至少要有一段引文（速查列從第一段拆）', path: ['quotes'] });
  // dropped：content.py 的 OVERRIDE_DROPPED，舊程式只看鍵（build/content/build.py:27）
  const Entries = obj({ dropped: z.record(id, z.unknown()), entries: z.array(Entry) });
  const Raw = z.array(obj({ id, body: text, url: text, where: text, context: text.optional() }));
  const Sources = z.array(obj({ key: text, title: text, author: text, url: text }));

  const FROM = z.enum(['build/content/data.json', 'build/content/content.py', 'build/build.py', 'build/content/build.py', 'build/render.js']);
  const pair = z.tuple([text, text]);
  const TeamNames = obj({
    names: z.array(obj({ name: id, stage: z.boolean(), stats: z.boolean(), display: pair.optional(), statsAs: text.optional() })),
    anonymous: pair.optional(),
  });
  const Aliases = obj({
    synonyms: z.array(obj({ names: z.array(id).min(2), from: FROM })),
    nicknames: z.array(z.union([obj({ name: id, nick: id, from: FROM }), obj({ code, nick: id, from: FROM })])),
    nameCodes: z.array(obj({ name: id, code, note: text.optional(), from: FROM.optional() })),
    teamNames: TeamNames,
  });
  // 欄位值由 validate.ts 的 hero-fields 規則檢查（舊程式只檢查 c0 開頭以外的英雄）
  const Heroes = obj({
    source: text,
    heroes: z.array(obj({ code: z.string(), name: text, en: text, ja: text, grade: z.number(), attr: text, job: text })),
  });
  const Derived = obj({
    officialTop: obj({ free: z.array(id) }),
    // 這幾個字串會原樣放進表格 HTML（e7blocks.py:259），所以當【HTML】檢查
    teamStats: obj({
      head: html(), rows: z.array(html()).min(1), hi: z.number().positive(),
      segments: z.array(obj({
        label: html(), titlePrefix: z.array(id).min(1), floorMax: z.number().int().optional(), floorMin: z.number().int().optional(),
      })).min(1),
    }),
    modeMatrix: obj({ columns: z.record(text, id), skip: z.array(code) }),
    farm: obj({ extraSets: z.record(code, z.array(id).min(1)) }),
    asia: obj({ sets: z.number().int().positive(), arts: z.number().int().positive() }),
  });
  const Icons = obj({ set: z.record(id, id), slot: z.record(id, id) });

  const triple = z.tuple([text, text, text]);
  const Teams = z.array(obj({ id, mode: z.enum(['gvg', 'arena']), members: z.array(code).min(1), front: z.literal(false).optional(), back: code.optional(), order: z.array(code).optional(), short: text, sub: text, play: html(), src: html() }));
  // E7GW 的騎士團戰防守與解法（tools/fetch_e7gw.py 產生）：hold 是守住的百分比，只有前 50 名的防守有；at 是那頁紀錄的日期；a 每列是三隻進攻角色、場數、勝場
  const Matchups = obj({
    source: z.url(), report: z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/),
    defenses: z.array(obj({
      d: z.tuple([code, code, code]), n: z.number().int().positive(), hold: z.number().nonnegative().max(100).optional(),
      at: z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/),
      a: z.array(z.tuple([code, code, code, z.number().int().positive(), z.number().int().nonnegative()])).min(1),
    })).min(1),
  });
  // 選對手配陣容的手寫部分（content/README.md「選對手配陣容」）。guess：推論，沒有紀錄
  const guess = z.literal(true).optional();
  const Counters = obj({
    arena: obj({
      rules: z.array(obj({ foes: z.array(code), team: id.optional(), swap: z.tuple([code, code]).optional(), why: html(), guess })).min(1),
      clash: z.array(obj({ who: z.array(code).min(1), hurts: z.array(code).min(1), foeOnly: z.literal(true).optional(), why: text })),
      records: z.array(obj({ foes: z.array(code).length(4), mine: z.array(code).length(4), note: text })),
    }),
    notes: z.array(obj({ code, does: html(), answer: html(), use: z.array(code), src: z.url(), guess })),
  });
  const Gear = obj({
    g8Date: text,
    gear: z.array(obj({
      code, page: z.url(),
      builds: z.array(obj({
        name: text, use: text, art: id,
        sets: z.array(z.union([z.tuple([z.number().int(), z.array(id).min(1)]), z.tuple([z.number().int(), z.array(id).min(1), text])])).min(1),
        main: obj({ neck: text, ring: text, boots: text, src: text }).nullable(),
        tgt: z.array(pair), why: text,
      })).min(1),
      author: z.array(triple),
      mains: z.array(obj({
        src: text, url: z.url(), date: text, build: text, neck: text.nullable(), ring: text.nullable(), boots: text.nullable(), note: text,
      })),
      warn: text.optional(),
    })).min(1),
  });
  const Plan = obj({
    // at：進度到了這裡就算「已到」，寫法同該模式的 now（web/src/content/progress.ts 的 SCALES）
    // 目前進度 now 在 mine/snapshot.json
    progress: z.array(obj({ mode: text, next: z.array(obj({ k: text, text, src: text, at: text.optional() })).min(1) })),
    plan: z.array(obj({
      tier: z.enum(['now', 'next', 'later', 'done']), code, alias: text, transit: z.boolean().optional(), why: text, target: text, gear: text, need: text.optional(), src: id,
    })),
    modes: z.array(id).min(1),
    matrix: z.record(code, z.record(id, text)),
    resources: z.array(triple),
    farm: z.array(obj({ where: text, sets: z.array(id).min(1), src: id })),
    pveSets: z.record(code, z.array(id).min(1)),
    notShown: z.array(code),
    steps: z.array(triple),
  });
  // 遊戲裡看到的現況（content/README.md「進度快照」）：沒列的模式、角色、gear 欄＝這次沒看，不能當成「沒有」
  const date = z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/, '日期寫成 2026-12-09');
  const has = z.boolean();
  const Snapshot = obj({
    date,
    // done：這個模式的節點全到、後面沒有新節點；值是畫面上顯示的字（已通關）
    progress: z.record(text, obj({ now: text, date, done: z.string().min(1).optional() })),
    heroes: z.record(code, obj({
      lv: text.nullable(), plus: z.number().int().nullable(),
      gear: obj({
        slots: obj({ weapon: has, helmet: has, armor: has, neck: has, ring: has, boots: has }),
        artifact: has, spd: z.number().int().nullable(), sets: z.array(id),
      }).optional(),
    })),
  });
  // 會隨進度變錯的句子（content/README.md「會過期的句子」）：text 是句子片段，until 任一條成立就算過期
  const Until = z.union([obj({ mode: text, at: text }), obj({ mode: text, now: text }), obj({ status: text })]);
  const Expires = z.array(obj({ text: z.string().min(1), until: z.array(Until).min(1) }));
  const Site = obj({
    title: text, robots: text, brand: obj({ name: text, tagline: html() }), searchPlaceholder: text, examples: z.array(text),
    footer: obj({ sourcesBefore: html(), sourcesAfter: html(), paragraphs: z.array(html()) }),
    chapters: z.array(id).min(1),
  });
  const Legacy = obj({
    about: text, title: text, h1: text, sub: text, footerParagraphs: z.number().int().nonnegative(), chapters: z.array(id),
    chapterItems: z.record(id, z.array(z.union([id, Item]))),
    dataChapters: z.array(obj({ id, title: text, intro: text })),
  });

  // 官方 API 原始資料：只檢查用得到的欄位
  const loose = z.looseObject;
  const Stats = z.record(text, z.record(text, obj({ n: z.number(), top: z.array(z.tuple([text, z.number().nonnegative()])) })));
  const guideList = <T extends z.ZodType>(item: T) => loose({ value: loose({ guide_list: z.array(item) }) });
  const EquipStats = guideList(loose({ equip_name: text, specific_gravity: z.number() }));
  // 排名後段有沒名字的神器（ar_c2007.json 的 eff1w），只取前幾名，所以名字可以沒有
  const ArtifactStats = guideList(loose({ artifact_name: text.optional(), specific_gravity: z.number() }));
  // 神器資訊（階段 5.3）：效果說明 info_text 的 @、@@ 對 level_list 第 1、2 組數值；有的神器沒有說明（暴君的血統）
  const ArtLevel = loose({ lv01: text, lv_max: text });
  const ArtifactList = z.array(guideList(loose({
    artifact_code: id, artifact_name: id,
    grade: z.number().optional(), job_code: text.optional(), info_text: text.optional(), level_list: z.array(ArtLevel).optional(),
  })));
  const LastUpdate = loose({ value: loose({ week_start_date: text, week_end_date: text }) });

  return {
    Block, StageRow, Item, Chapter, Entry, Entries, Raw, Sources, Aliases, TeamNames, Heroes, Derived, Icons, Teams, Matchups, Counters, Gear, Plan, Snapshot, Expires, Site, Legacy,
    Stats, EquipStats, ArtifactStats, ArtifactList, LastUpdate,
  };
}

type S = ReturnType<typeof makeSchemas>;
export type StageRow = z.infer<S['StageRow']>;
export type Item = z.infer<S['Item']>;
export type Article = Extract<Item, { kind: 'article' }>;
export type StagesItem = Extract<Item, { kind: 'stages' }>;
export type Chapter = z.infer<S['Chapter']>;
export type Entry = z.infer<S['Entry']>;
export type Entries = z.infer<S['Entries']>;
export type Raw = z.infer<S['Raw']>;
export type Sources = z.infer<S['Sources']>;
export type Aliases = z.infer<S['Aliases']>;
export type TeamNames = z.infer<S['TeamNames']>;
export type Heroes = z.infer<S['Heroes']>;
export type Hero = Heroes['heroes'][number];
export type DerivedConfig = z.infer<S['Derived']>;
export type Icons = z.infer<S['Icons']>;
export type Teams = z.infer<S['Teams']>;
export type Matchups = z.infer<S['Matchups']>;
export type Counters = z.infer<S['Counters']>;
export type Gear = z.infer<S['Gear']>;
export type Plan = z.infer<S['Plan']>;
export type Snapshot = z.infer<S['Snapshot']>;
export type Expires = z.infer<S['Expires']>;
export type Site = z.infer<S['Site']>;
export type Legacy = z.infer<S['Legacy']>;
export type Stats = z.infer<S['Stats']>;
export type EquipStats = z.infer<S['EquipStats']>;
export type ArtifactStats = z.infer<S['ArtifactStats']>;
export type ArtifactList = z.infer<S['ArtifactList']>;
export type LastUpdate = z.infer<S['LastUpdate']>;
