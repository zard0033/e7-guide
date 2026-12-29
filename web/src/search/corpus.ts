// 搜尋索引的文件集合（D7、計畫 3.7、A5）。從 content/ 產生，不讀畫面；結果要和舊頁 MiniSearch 實際收到的文件逐筆相同
// （tests/baseline/search.json 的 corpus）。純 TypeScript、不碰 DOM：A5 與 vitest 直接在 Node 裡 import。
//
// 舊頁的做法（build/content/app.js:62-102，經 build/build.py:239-242 修改）：每個 section.chapter 依序收
//   1. 章節裡所有 article.entry：title＝data-label 或 h3 文字、questions＝data-q、tags＝data-tags、body＝textLines(article)、
//      refs＝每個 details.refs 裡 blockquote 的第一個子節點文字
//   2. 章節裡所有 .stage：title＝data-title、body＝textLines(.sbody)
// 最後接上 raw.json 每一段（context 換行接 body）。
// 「我的」三頁的卡片（隊伍、配裝、養成）是 build/render.js、build/plan.js 在建索引前畫進頁面的，這裡照舊卡片的
// 樣子重建（D7：搜到的隊伍可能是因為成員的神器或套裝，新版隊伍卡不印這些）。角色勾選牆在建索引之後才畫，不收。
//
// 做法：把舊的 HTML 樣板（tools/e7blocks.py 的 Renderer、build/render.js、build/plan.js）照抄成一棵小節點樹，
// 再用一支 textLines 照 app.js:69-74 的規則走一遍。只有影響文字與換行的部分要對：標籤、class、文字；圖片沒有文字，省略。
import { farm, matrixRows, modeMatrix, officialTop } from '../content/derived.ts';
import { srcName } from '../content/srcName.ts';
import { parseTree, type Node as InlineNode } from '../content/inline.ts';
import { strip } from '../content/py.ts';
import type { Article, Block, Cell, Chapter, Entry, StageRow, StagesItem } from '../content/schema.ts';
import type { SiteData, SiteEntry, SiteHero } from '../content/sitedata.ts';

/** 索引的一筆文件（欄位同舊頁 app.js:98-101） */
export interface CorpusDoc {
  id: string;
  kind: 'entry' | 'stage' | 'raw';
  title: string;
  questions: string;
  tags: string;
  body: string;
  refs: string;
}

// ---------------------------------------------------------------- 節點樹

/** 文字節點是已經解開字元參照的字串 */
type N = string | El;
interface El { t: string; cls: string[]; k: N[] }
type Kid = N | readonly Kid[] | false | null | undefined;

/** 建一個元素。相鄰的文字併成一個節點、空字串不算節點（同瀏覽器解析 HTML 的結果，blockquote 的 firstChild 才對得上） */
function h(tag: string, cls: string, ...kids: Kid[]): El {
  const k: N[] = [];
  const add = (x: Kid) => {
    if (x === false || x === null || x === undefined || x === '') return;
    if (Array.isArray(x)) {
      for (const y of x as readonly Kid[]) add(y);
      return;
    }
    const n = x as N;
    if (typeof n === 'string' && typeof k.at(-1) === 'string') k[k.length - 1] += n;
    else k.push(n);
  };
  for (const x of kids) add(x);
  return { t: tag, cls: cls ? cls.split(' ') : [], k };
}

const ENTITY: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = (s: string) => s.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (m, e: string) => {
  if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  return ENTITY[e.toLowerCase()] ?? m;
});

/** 【HTML】欄位（白名單子集，validate.ts 已檢查過）→ 節點 */
function html(s: string): N[] {
  const conv = (nodes: InlineNode[]): N[] => nodes.map(n => (n.tag === '#text'
    ? decode(s.slice(n.start, n.end))
    : h(n.tag, n.attrs.find(([k]) => k === 'class')?.[1] ?? '', conv(n.children))));
  return conv(parseTree(s).children);
}

const hasClass = (n: El, c: string) => n.cls.includes(c);

/** app.js:69-74 的 textLines */
const BREAK_AFTER = new Set(['li', 'p', 'tr', 'h4', 'dd', 'dt', 'aside']);
function textLines(root: El): string[] {
  let s = '';
  const walk = (n: N, isRoot: boolean) => {
    if (typeof n === 'string') {
      s += n;
      return;
    }
    // querySelectorAll 只找後代，根元素本身不套規則
    if (!isRoot) {
      if (n.t === 'h3' || n.t === 'input' || (n.t === 'details' && hasClass(n, 'refs'))) return;
      if (n.t === 'br') {
        s += '\n';
        return;
      }
    }
    for (const k of n.k) walk(k, false);
    if (!isRoot && (BREAK_AFTER.has(n.t) || hasClass(n, 'team'))) s += '\n';
  };
  walk(root, true);
  return s.split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

const textContent = (n: N): string => (typeof n === 'string' ? n : n.k.map(textContent).join(''));

/** app.js:79：details.refs 裡每個 blockquote 的第一個子節點文字（不正規化），依文件順序 */
function refTexts(root: El): string[] {
  const out: string[] = [];
  const quotes = (n: N) => {
    if (typeof n === 'string') return;
    if (n.t === 'blockquote') out.push(n.k[0] === undefined ? '' : textContent(n.k[0]));
    n.k.forEach(quotes);
  };
  const walk = (n: N) => {
    if (typeof n === 'string') return;
    if (n.t === 'details' && hasClass(n, 'refs')) n.k.forEach(quotes);
    else n.k.forEach(walk);
  };
  walk(root);
  return out;
}

// ---------------------------------------------------------------- 攻略條目（tools/e7blocks.py 的 Renderer）

interface Ctx {
  data: SiteData;
  entry: Map<string, SiteEntry>;
  raw: Map<string, SiteData['raw'][number]>;
  hero: Map<string, SiteHero>;
  free: Set<string>;
}

function blocks(c: Ctx, bs: readonly Block[]): N[] {
  return bs.map(b => block(c, b));
}

function block(c: Ctx, b: Block): N {
  switch (b.type) {
    case 'p': return h('p', '', html(b.html));
    case 'lead': return h('p', 'lead', html(b.html));
    case 'h4': return h('h4', '', html(b.html));
    case 'ul':
    case 'ol': return h(b.type, '', b.items.map(x => h('li', '', html(x))));
    case 'phase': return h('ol', 'phase', b.steps.map(x => h('li', '', h('b', '', html(x.title)), h('span', '', html(x.text)))));
    case 'tldr': return h('div', 'tldr', h('b', 'k', html(b.k)), blocks(c, b.body));
    case 'table': return table(c, b);
    case 'cards': return h('div', 'cards', b.cards.map(card => h('div', 'card',
      card.pri && h('span', 'pri', html(card.pri)),
      h('h4', '', html(card.name)),
      h('p', 'meta', html(card.meta)),
      h('dl', '', card.rows.map(r => [h('dt', '', html(r.k)), h('dd', '', html(r.v))])))));
    case 'more': return h('details', 'more', h('summary', '', html(b.summary)), blocks(c, b.body));
    case 'rosterApp': return h('div', 'roster-app'); // 勾選牆在建索引之後才畫，這時是空的
    case 'web': return web(b);
    case 'rawQuotes': return h('details', 'refs', h('summary', '', `原文出處 ${b.ids.length} 則`), b.ids.map(id => {
      const r = c.raw.get(id)!;
      return h('blockquote', '', r.body, h('footer', '', h('a', '', r.where)));
    }));
    case 'teamStats': return table(c, c.data.teamStats);
  }
}

function cell(c: Ctx, x: Cell): N[] {
  if (typeof x === 'string') return html(x);
  if ('officialTop' in x) return html(officialTop(x.officialTop, c.data.official.stats, c.free));
  return html(x.html);
}

function table(c: Ctx, b: Extract<Block, { type: 'table' }>): El {
  return h('div', 'tw', h('table', `t ${b.cls}`,
    h('thead', '', h('tr', '', b.head.map(x => h('th', '', html(x))))),
    h('tbody', '', b.rows.map(r => h('tr', '', r.map((x, i) => h(i === 0 ? 'th' : 'td', '', cell(c, x))))))));
}

/** e7blocks.py:339-345：外部資料（entries.json 的 web 是純文字，條目自己的 web 是【HTML】） */
function web(w: { date?: string | undefined; html?: string; text?: string; url?: string | undefined }): El {
  return h('aside', 'web',
    h('b', '', '外部資料', w.date ? `（${w.date}）` : ''),
    w.html !== undefined ? html(w.html) : w.text,
    w.url ? [' ', h('a', '', '來源')] : null);
}

/** e7blocks.py:349-372：條目底下的原文出處（同網址同文字只列一次） */
function refs(c: Ctx, ids: readonly string[]): El | null {
  const seen = new Set<string>();
  const qs: Entry['quotes'] = [];
  let imgs = false;
  for (const id of ids) {
    const e = c.entry.get(id)!;
    for (const q of e.quotes) {
      const key = JSON.stringify([q.url, q.text]);
      if (seen.has(key)) continue;
      seen.add(key);
      qs.push(q);
    }
    if (e.imgs.length) imgs = true;
  }
  if (!qs.length && !imgs) return null;
  // 附圖那段（p.ref-imgs）在 details.refs 裡，body 不收、也不是 blockquote，省略
  return h('details', 'refs', h('summary', '', `原文出處 ${qs.length} 則`),
    qs.map(q => h('blockquote', '', q.text, h('footer', '', h('a', '', `${q.who}・${q.where}・${q.date}`)))));
}

function articleDoc(c: Ctx, it: Article): CorpusDoc {
  const ids = it.refs ?? [];
  const qs = [...ids.flatMap(r => c.entry.get(r)!.questions), ...(it.q ?? [])];
  const tags = strip([it.tags ?? '', ...ids.map(r => c.entry.get(r)!.tags)].join(' '));
  const webs = [...(it.webrefs ?? []).flatMap(r => c.entry.get(r)!.web), ...(it.web ?? [])];
  const el = h('article', 'entry',
    h('h3', '', h('span', '', it.title)),
    h('div', 'body', blocks(c, it.body)),
    webs.map(web),
    refs(c, ids));
  return {
    id: it.id, kind: 'entry', title: it.label || it.title,
    questions: [...new Set(qs)].join(' '), tags, body: textLines(el).join('\n'), refs: refTexts(el).join('\n'),
  };
}

/** e7blocks.py:375-398：關卡速查的一列；索引只收 .sbody */
function stageDoc(c: Ctx, row: StageRow): CorpusDoc {
  const e = c.entry.get(row.entry)!;
  const team = row.team;
  const members = team ? team.members.map(m => [m.shown, [m.extra, m.note].filter(Boolean).join('，')] as const) : [];
  const stripped = !!team?.stripped;
  const lines: N[] = [];
  if (row.missing !== undefined) lines.push(h('span', 'gearnote', `作者沒達成的條件：${row.missing}`));
  if (stripped) {
    const notes = members.filter(([, x]) => x).map(([n, x]) => `${n}：${x}`);
    if (notes.length) lines.push(h('span', 'gearnote', '＊' + notes.join('；')));
  }
  lines.push(...row.lines);
  const sbody = h('div', 'sbody',
    members.length > 0 && h('div', 'team', members.map(([n, note]) => h('span', '', n, note && stripped ? h('i', '', '＊') : null))),
    h('p', '', lines.flatMap((x, i) => (i ? [h('br', ''), x] : [x]))));
  return { id: e.id, kind: 'stage', title: e.title, questions: '', tags: '', body: textLines(sbody).join('\n'), refs: '' };
}

// ---------------------------------------------------------------- 我的陣容、角色配裝（build/render.js）

const ATTR_NAME: Record<string, string> = { fire: '火', ice: '水', wind: '木', light: '光', dark: '暗', aether: '以太' };
/** render.js:19-20：名字 4 字以內直接用名字，太長才用暱稱 */
const nickOf = (x: SiteHero) => (x.name.length <= 4 || !x.nick ? x.name : x.nick.split('、')[0]!);
const otherOf = (x: SiteHero) => (nickOf(x) === x.name ? (x.nick ? '又叫' + x.nick.split('、')[0] : '') : x.name);
const teamLabel = (t: SiteData['teams'][number]) => `${t.mode === 'gvg' ? '騎士團' : '競技場'} ${t.short}`;

type Build = SiteData['gear']['gear'][number]['builds'][number];
type GearRow = SiteData['gear']['gear'][number];
interface Main { neck: string; ring: string; boots: string; src: string }

/** render.js:28 */
const opts = (xs: readonly string[]): N[] => xs.flatMap((x, i) => [i ? h('span', 'or', '或') : null, h('span', 'opt', x)].filter(Boolean) as N[]);
const setsHtml = (sets: Build['sets']) => sets.map(([n, names, note]) => h('span', 'set', h('i', 'pc', `${n} 件`), opts(names), note && h('small', '', note)));

/** render.js:33-45：Game8 沒寫主屬性時，從社群來源算每個部位被提到最多次的選項 */
function communityMain(g: GearRow): Main | null {
  const rows = g.mains.filter(r => r.neck || r.ring || r.boots);
  if (!rows.length) return null;
  const pick = (slot: 'neck' | 'ring' | 'boots') => {
    const cnt = new Map<string, number>();
    for (const r of rows) if (r[slot]) for (const v of r[slot].split('或')) cnt.set(v, (cnt.get(v) ?? 0) + 1);
    if (!cnt.size) return '沒有來源';
    const top = Math.max(...cnt.values());
    if (top === 1 && cnt.size > 1) return '說法不一，見配裝頁';
    return [...cnt].filter(([, n]) => n === top).map(([v]) => v).join('或');
  };
  return { neck: pick('neck'), ring: pick('ring'), boots: pick('boots'), src: `社群 ${rows.length} 筆` };
}

/** render.js:46-51 */
function mainHtml(m: Main | null | undefined, none = '還沒找到來源'): El {
  if (!m) return h('li', 'none', h('b', '', '3'), h('span', '', '主屬性'), none);
  const val = (v: string) => (v.startsWith('說法不一') || v === '沒有來源' ? h('span', 'split', v) : opts(v.split('或')));
  const row = (k: string, v: string) => h('span', 'ms', h('i', '', k), h('span', 'mv', val(v)));
  return h('li', '', h('b', '', '3'), h('span', '', '主屬性 ', h('em', 'by', m.src)), row('項鍊', m.neck), row('戒指', m.ring), row('鞋子', m.boots));
}

/** render.js:52-57 */
function spine(b: Build, main: Main | null | undefined, none?: string): El {
  return h('ol', 'spine',
    h('li', '', h('b', '', '1'), h('span', '', '神器'), h('span', 'art', b.art)),
    h('li', '', h('b', '', '2'), h('span', '', '套裝'), setsHtml(b.sets)),
    mainHtml(main, none));
}

function alsoChips(c: Ctx, code: string, t: SiteData['teams'][number]): El {
  const others = c.data.teams.filter(x => x.members.includes(code) && x.id !== t.id);
  return h('div', 'also', h('span', '', '也在'), others.length ? others.map(x => h('a', 'chip-link', teamLabel(x))) : h('span', 'chip-link off', '只在這隊'));
}

/** render.js:134-157 */
function lookCard(c: Ctx, code: string, i: number, t: SiteData['teams'][number]): El {
  const x = c.hero.get(code);
  if (!x) throw new Error('teams.json 有不存在的角色代碼：' + code);
  const g = c.data.gear.gear.find(y => y.code === code);
  const head = h('div', 'look-no', `LOOK ${String(i + 1).padStart(2, '0')}`, i === 0 && h('em', '', '前排'));
  const other = otherOf(x);
  const name = h('div', 'look-name', h('b', '', nickOf(x)), h('small', '', other ? other + '・' : '', `${ATTR_NAME[x.attr]}屬性`));
  if (!g) {
    // avImg 沒有圖時放一個「?」（build/render.js:144）
    const av = c.data.avatars.big.includes(code) || c.data.avatars.small.includes(code);
    return h('div', 'look', head, h('div', 'look-fig', av ? null : h('span', 'ghost', '?'), name), h('p', 'miss-note', '這隻還沒整理配裝。'));
  }
  const b = g.builds[0]!;
  return h('div', 'look', head,
    h('a', 'look-src', 'G8'),
    h('div', 'look-fig', name),
    spine(b, b.main || communityMain(g)),
    g.warn && h('p', 'look-warn', h('b', '', '注意'), g.warn),
    h('ul', 'tiles mini', b.tgt.slice(0, 3).map(([k, v]) => h('li', '', h('span', '', k), h('b', '', v)))),
    alsoChips(c, code, t),
    h('p', 'look-build', `卡片上是配裝 1・${b.name}`, h('span', 'use', b.use)),
    h('a', 'look-more', g.builds.length > 1 ? `看全部 ${g.builds.length} 套配裝` : '看完整配裝'));
}

/** render.js:163-184（沒有勾任何角色時 team-alert 是空的） */
function teamDoc(c: Ctx, t: SiteData['teams'][number]): CorpusDoc {
  const gvg = t.mode === 'gvg';
  const el = h('article', 'entry lookset',
    h('h3', ''),
    h('div', 'body',
      h('div', 'looks', t.members.map((code, i) => lookCard(c, code, i, t))),
      h('div', 'team-alert'),
      h('dl', 'team-notes', h('dt', '', '打法'), h('dd', '', html(t.play)), h('dt', '', '出處'), h('dd', '', html(t.src)))));
  return {
    id: t.id, kind: 'entry', title: teamLabel(t) + (t.sub ? '：' + t.sub : ''),
    questions: `${gvg ? '騎士團戰 GVG 公會戰' : '競技場 PVP'} ${t.short} ${t.sub || ''} 陣容 配隊`,
    tags: gvg ? '騎士團戰 GVG' : '競技場 PVP',
    body: textLines(el).join('\n'), refs: '',
  };
}

/** render.js:208-249 */
function gearDoc(c: Ctx, g: GearRow): CorpusDoc {
  const x = c.hero.get(g.code);
  if (!x) throw new Error('gear.json 有不存在的角色代碼：' + g.code);
  const inTeams = c.data.teams.filter(t => t.members.includes(g.code));
  const none = g.mains.length ? 'Game8 沒寫，見下方各來源' : undefined;
  const builds = g.builds.map((b, i) => h('section', 'build',
    h('div', 'build-h', h('b', '', `配裝 ${i + 1}・${b.name}`), h('span', 'use', b.use), h('a', '', 'G8')),
    h('div', 'build-body', spine(b, b.main, none), h('ul', 'tiles', b.tgt.map(([k, v]) => h('li', '', h('span', '', k), h('b', '', v)))),
      h('p', 'build-why', b.why))));
  const bar = ([name, pct]: [string, number]) => h('li', '', h('span', '', name), h('span', 'bar', h('i', '')), h('span', 'pct', `${pct.toFixed(1)}%`));
  const asia = c.data.official.asia[g.code]!;
  const usage = h('section', 'usage',
    h('div', 'usage-h', h('b', '', '亞服玩家實際穿什麼'), h('span', '', `官方攻略圖鑑・亞洲伺服器 ${c.data.official.asiaPeriod}，各項比重`)),
    h('div', 'usage-cols', h('div', '', h('h5', '', '套裝'), h('ul', 'bars', asia.sets.map(bar))), h('div', '', h('h5', '', '神器'), h('ul', 'bars', asia.arts.map(bar)))));
  const slotCell = (v: string | null) => (v ? opts(v.split('或')) : h('span', 'or', '沒寫'));
  const mains = g.mains.length > 0 && h('section', 'mains',
    h('div', 'usage-h', h('b', '', '主屬性：各來源怎麼說'), h('span', '', '卡片上「社群 N 筆」是這張表每個部位最多的那個')),
    h('table', 't mtab',
      h('thead', '', h('tr', '', ['來源', '配法', '項鍊', '戒指', '鞋子'].map(k => h('th', '', k)))),
      h('tbody', '', g.mains.map(r => [
        h('tr', '', h('td', '', h('a', '', r.src), h('small', '', r.date)), h('td', '', r.build),
          h('td', '', slotCell(r.neck)), h('td', '', slotCell(r.ring)), h('td', '', slotCell(r.boots))),
        r.note && h('tr', 'note', h('td', ''), h('td', '', r.note)),
      ]))),
    h('p', 'gear-src', 'epic7tools.dev、e7baron.com 是匿名的英文資料站，epic7tools 寫的是站方自己的配法；epic7x.com 的頁面沒有日期；巴哈的是玩家回覆個別提問的建議。日文站 GameWith、Altema 查不到，Reddit 擋自動存取，所以沒有。'));
  const author = g.author.length > 0 && h('section', 'author', g.author.map(([who, text]) => h('p', '', h('b', '', `${who}的穿法`), text, ' ', h('a', '', '原文'))));
  const other = otherOf(x);
  const el = h('article', 'entry gear',
    h('h3', ''),
    h('div', 'body gear-grid',
      h('div', 'gear-id', h('p', 'en-name', x.en), h('p', 'nick', nickOf(x)),
        h('p', 'full', other ? other + '・' : '', `${ATTR_NAME[x.attr]}屬性・${x.grade} 星`),
        h('div', 'in', h('span', '', '在這些隊伍'), inTeams.length ? inTeams.map(t => h('a', 'chip-link', teamLabel(t))) : h('span', 'chip-link off', '目前沒排進隊伍'))),
      h('div', 'builds', builds, mains, usage, author,
        h('p', 'gear-src', '配裝取自 ', h('a', '', 'Game8 角色頁'), `（日文，${c.data.gear.g8Date} 查）；名稱照官方中文。亞服統計取自`, h('a', '', '官方攻略圖鑑'), '。'))));
  return {
    id: 'gear-' + g.code, kind: 'entry',
    title: nickOf(x) + (other && nickOf(x) !== x.name ? '（' + x.name + '）' : ''),
    questions: `${x.name} ${x.nick || ''} 配裝 穿什麼 神器 套裝 主屬性`,
    tags: '配裝 神器 套裝',
    body: textLines(el).join('\n'), refs: '',
  };
}

// ---------------------------------------------------------------- 養成順序（build/plan.js）

const TIER_INFO = {
  now: ['先補裝', '競技場、騎士團最常上場、裝備還沒到目標的，照順序補。PVE 主力已經夠用，新裝備先給他們。'],
  next: ['再補', '在你的隊伍裡，現在的裝備可以先上場。'],
  later: ['之後', '現在沒有隊伍用、還沒練，或深淵很後段才用的。'],
  done: ['PVE 主力：夠用了', '六種討伐異界和主線 Episode 6 都靠他們打過，裝備先停在這裡，卡關才回頭補。'],
} as const;

/** plan.js:7-9 */
const srcLink = (id: string, label = '出處') => h('a', 'src-link', /^https?:/.test(id) ? srcName(id) : label);

function planDocs(c: Ctx): CorpusDoc[] {
  const P = c.data.plan;
  const S = c.data.snapshot;
  const hero = (code: string) => {
    const x = c.hero.get(code);
    if (!x) throw new Error('plan.json 有不存在的角色代碼：' + code);
    return x;
  };
  const matrix = modeMatrix(P, c.data.teams, c.data.derived.modeMatrix);
  const gearCodes = new Set(c.data.gear.gear.map(g => g.code));
  const lvBadge = (code: string) => {
    const st = S.heroes[code];
    if (!st) return P.notShown.includes(code) ? h('span', 'lv lv-unk', '截圖沒拍到') : null;
    const { lv, plus } = st;
    if (lv === null) return h('span', 'lv lv-unk', '等級看不清');
    const txt = lv === 'Max' ? 'Max' : /^\d+$/.test(lv) ? lv + ' 等' : lv;
    return h('span', 'lv', `${txt}${plus ? ` +${plus}` : ''}`);
  };
  const doc = (id: string, label: string, q: string, ...inner: Kid[]): CorpusDoc => ({
    id, kind: 'entry', title: label, questions: q, tags: '養成 優先序 練誰',
    body: textLines(h('article', 'entry plan', h('h3', ''), h('div', 'body', ...inner))).join('\n'), refs: '',
  });
  const out: CorpusDoc[] = [];
  // 依截圖的下一步＋現況（plan.js:31-39）。「截圖沒拍到」那組沒有人時是 hidden，文字仍在
  const lv = (x: string) => S.heroes[x]!.lv;
  const groups: [string, (code: string) => boolean][] = [
    ['已練到 Max', x => lv(x) === 'Max'], ['還沒練', x => lv(x) !== null && lv(x) !== 'Max'], ['等級看不清', x => lv(x) === null],
  ];
  const status = [
    ...groups.map(([t, f]) => h('div', 'st-group', h('p', 'st-h', t), h('div', 'st-heroes',
      Object.keys(S.heroes).filter(f).map(x => h('span', 'st-hero', h('small', '', nickOf(hero(x))), lvBadge(x)))))),
    h('div', 'st-group', h('p', 'st-h', '你說有、截圖沒拍到'), h('div', 'st-heroes', P.notShown.map(x => h('span', 'st-hero', h('small', '', nickOf(hero(x))))))),
  ];
  out.push(doc('plan-steps', '接下來做什麼', '接下來 做什麼 現況 等級 練到哪',
    h('p', 'tier-lead', `依你 ${S.date} 截圖的英雄清單排。等級照截圖，清單上的 +數字照原樣標。`),
    h('ol', 'steps', P.steps.map(([k, t, s]) => h('li', '', h('b', '', k), h('span', '', `${t} `, srcLink(s))))),
    h('div', 'st-wrap', status)));
  out.push(doc('plan-progress', '你的進度', '進度 下一步 深淵 主線 討伐 里程碑',
    h('div', 'prog-grid', P.progress.map(p => h('section', 'prog', h('p', 'prog-mode', p.mode), h('p', 'prog-now', S.progress[p.mode]!.now, S.progress[p.mode]!.done && ` ${S.progress[p.mode]!.done}`),
      h('ul', '', p.next.map(x => h('li', '', h('b', '', x.k), `${x.text} `, srcLink(x.src)))))))));
  for (const tier of ['now', 'next', 'later', 'done'] as const) {
    const [zh, lead] = TIER_INFO[tier];
    const rows = P.plan.filter(r => r.tier === tier).map(r => {
      const x = hero(r.code);
      const modes = Object.keys(matrix[r.code] ?? {}).length;
      return h('section', 'prow',
        h('div', 'plan-id', h('p', '', h('b', '', r.alias), h('small', '', x.name), lvBadge(r.code),
          r.transit && h('em', 'tag', '過渡，別多投'), modes > 0 && h('span', 'modes', `用在 ${modes} 種模式`))),
        h('dl', '', r.need && [h('dt', '', '先補到'), h('dd', '', r.need)], h('dt', '', '為什麼'), h('dd', '', r.why), h('dt', '', '養到多少'), h('dd', '', r.target), h('dt', '', '套裝'), h('dd', '', r.gear)),
        h('p', 'prow-src', srcLink(r.src), gearCodes.has(r.code) && [' ', srcLink('gear-' + r.code, '完整配裝')]));
    });
    out.push(doc(`plan-${tier}`, zh, `${zh} 先練誰 養成順序 優先`, h('p', 'tier-lead', lead), h('div', 'prows', rows)));
  }
  // 模式對照表（plan.js:62-72）
  const mrows = matrixRows(P, matrix, c.hero);
  out.push(doc('plan-matrix', '模式對照表', '模式 對照 哪裡用 用在哪',
    h('p', '', '用在越多模式的角色，資源投下去回報越大。PVE 欄來自作者的隊伍和官方攻略圖鑑的出場比重；騎士團戰、競技場欄是你的陣容。滑鼠移到點上看細節。'),
    h('div', 'tw', h('table', 't ptab',
      h('thead', '', h('tr', '', h('th', '', '角色'), P.modes.map(m => h('th', '', m)), h('th', 'n', '模式數'))),
      h('tbody', '', mrows.map(r => h('tr', '', h('th', '', h('span', 'pt-hero', r.label)),
        r.cells.map(v => (v ? h('td', 'dot', h('i', ''), h('span', '', v)) : h('td', 'dot off'))),
        h('td', 'n', h('b', '', String(r.n))))))))));
  // 資源給誰（plan.js:74-76）
  out.push(doc('plan-resources', '資源給誰', '資源 宇宙晶石 催化劑 星礦晶石 成長的庇護 光譜核心 專武 給誰',
    h('dl', 'res-list', P.resources.map(([k, t, s]) => [h('dt', '', k), h('dd', '', `${t} `, srcLink(s))]))));
  // 裝備去哪刷（plan.js:78-84）
  const label = (code: string) => P.plan.find(r => r.code === code)?.alias || hero(code).name;
  out.push(doc('plan-farm', '裝備去哪刷', '刷裝備 去哪刷 套裝 討伐 掉什麼',
    h('p', '', '六種討伐異界都開了，看缺哪套就去刷哪隻。速度套最通用（作者）。下表把各討伐掉的套裝，對到你的角色需要的套裝。'),
    h('div', 'tw', h('table', 't ftab',
      h('thead', '', h('tr', '', h('th', '', '去哪刷'), h('th', '', '掉的套裝'), h('th', '', '你哪些角色要（第一套配裝或作者的 PVE 穿法）'))),
      h('tbody', '', farm(P, c.data.gear, c.data.derived.farm).map(f => h('tr', '',
        h('th', '', `${f.where} `, srcLink(f.src)),
        h('td', '', h('span', 'sets', f.sets.map(x => h('span', 'opt', x)))),
        h('td', '', h('span', 'who', f.who.length ? f.who.map(x => h('a', 'who-hero', label(x))) : h('span', 'or', '目前沒有'))))))))));
  return out;
}

// ---------------------------------------------------------------- 整份

/** 各章依網站順序（site.json）；章內先條目、後關卡；「我的」三頁的卡片照舊頁插入的位置（render.js:166-180、plan.js、render.js:209-246） */
export function buildCorpus(data: SiteData): CorpusDoc[] {
  const c: Ctx = {
    data,
    entry: new Map(data.entries.map(e => [e.id, e])),
    raw: new Map(data.raw.map(r => [r.id, r])),
    hero: new Map(data.heroes.map(x => [x.code, x])),
    free: new Set(data.derived.officialTop.free),
  };
  const out: CorpusDoc[] = [];
  for (const ch of data.chapters) out.push(...chapterDocs(c, ch));
  for (const r of data.raw) {
    out.push({ id: r.id, kind: 'raw', title: '', questions: '', tags: '', body: (r.context ? r.context + '\n' : '') + r.body, refs: '' });
  }
  return out;
}

function chapterDocs(c: Ctx, ch: Chapter): CorpusDoc[] {
  const entries: CorpusDoc[] = [];
  const stages: CorpusDoc[] = [];
  for (const it of ch.items) {
    if (it.kind === 'stages') {
      stages.push(...(it as StagesItem).stages.map(r => stageDoc(c, r)));
      continue;
    }
    // 隊伍卡插在陣容說明 my-teams 前面（render.js:165-180）
    if (ch.id === 'ch-teams' && it.id === 'my-teams') entries.push(...c.data.teams.map(t => teamDoc(c, t)));
    entries.push(articleDoc(c, it));
  }
  if (ch.id === 'ch-plan') entries.push(...planDocs(c));
  if (ch.id === 'ch-wardrobe') entries.push(...c.data.gear.gear.map(g => gearDoc(c, g)));
  return [...entries, ...stages];
}
