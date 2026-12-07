// 搜尋引擎（D7）：原樣移植舊頁 build/content/app.js 的斷詞器（:1-20）、同義詞展開（:22-29）、MiniSearch 參數（:91-96）、
// 結果篩選（:210-219，0.2 截斷在 :218）與摘要、標示（:33-60）。MiniSearch 版本鎖 7.2.0：npm 上 7.1.3 和 7.2.0 的
// dist/umd/index.js 都和舊頁內嵌那份逐位元相同（build/content/index.orig.html:292-2305）。純 TypeScript，Node 也能跑。
// 和舊頁刻意不同的兩處（2026-12-07，舊基準退役後）：查詢的詞去重、同義詞被別組更長的詞蓋住的不算。
// 都是為了讓同一組同義詞的名字搜出來一樣（tests/search.test.mjs）。
import MiniSearch, { type SearchResult } from 'minisearch';
import type { CorpusDoc } from './corpus.ts';

const STOP = new Set(['怎麼', '什麼', '如何', '請問', '可以', '一下', '是否', '是不', '不是', '哪些', '這個', '那個',
  '的話', '時候', '要不', '應該', '怎樣', '還是', '哪個', '多少', '需要', '有沒', '比較', '一個']);
const PARTICLE = /[麼嗎呢吧啊呀的了嘛喔哦]/;
// 第二段範圍照舊頁原樣：從「豈」U+8C48（不是相容字 U+F900）到 U+FAFF
const WORD = /[a-z0-9]+(?:[-.][a-z0-9]+)*|[㐀-鿿豈-﫿]+/g;

/** 中文切成相鄰兩字（「新服幾點換日」→ 新服/服幾/幾點/點換/換日），英數字整段保留 */
export function tokenize(text: string): string[] {
  const s = String(text).normalize('NFKC').toLowerCase();
  const out: string[] = [];
  for (const m of s.matchAll(WORD)) {
    const t = m[0];
    if (/^[a-z0-9]/.test(t)) { out.push(t); continue; }
    if (t.length === 1) { out.push(t); continue; }
    for (let i = 0; i < t.length - 1; i++) {
      const b = t.slice(i, i + 2);
      if (!STOP.has(b) && !PARTICLE.test(b)) out.push(b);
    }
  }
  return out;
}

/**
 * 查詢裡出現了哪幾組同義詞（組的索引，由小到大）。被別組更長的詞整個蓋住的不算：
 * 「月光書籤」不帶進「書籤」那組、「異界裝」不帶進「異界」那組。
 */
export function matchedGroups(q: string, synonyms: readonly (readonly string[])[]): number[] {
  const lq = q.normalize('NFKC').toLowerCase();
  const spans: { g: number; s: number; e: number }[] = [];
  synonyms.forEach((group, g) => {
    for (const w of group) {
      const lw = w.toLowerCase();
      for (let i = lq.indexOf(lw); i !== -1; i = lq.indexOf(lw, i + 1)) spans.push({ g, s: i, e: i + lw.length });
    }
  });
  const covered = (a: (typeof spans)[number]) => spans.some(b => b.g !== a.g && b.s <= a.s && b.e >= a.e && b.e - b.s > a.e - a.s);
  return [...new Set(spans.filter(a => !covered(a)).map(a => a.g))].sort((a, b) => a - b);
}

/** 查詢裡出現同義詞組的任一個詞，就把整組加進查詢 */
function expandQuery(q: string, synonyms: readonly (readonly string[])[]): string {
  const extra = matchedGroups(q, synonyms).flatMap(g => synonyms[g]!);
  return extra.length ? q + ' ' + extra.join(' ') : q;
}

export interface Hit { id: string; kind: CorpusDoc['kind']; score: number }
export interface Results {
  /** 去掉前後空白的查詢 */
  query: string;
  /** 標示用的詞：查詢展開後的斷詞，長的在前 */
  terms: string[];
  /** 攻略、關卡、陣容、配裝、養成（最多 8 筆） */
  guide: Hit[];
  /** 原文片段（最多 5 筆） */
  raw: Hit[];
}

/** 建索引（文件照 corpus 的順序加入；同分時的順序靠這個），回傳查詢函式 */
export function createSearch(corpus: readonly CorpusDoc[], synonyms: readonly (readonly string[])[]): (q: string) => Results {
  const index = new MiniSearch<CorpusDoc>({
    fields: ['title', 'questions', 'tags', 'body', 'refs'],
    storeFields: ['kind'],
    tokenize, processTerm: t => t,
    searchOptions: { tokenize, processTerm: t => t, boost: { title: 3, questions: 3, tags: 2, body: 1.2, refs: 0.5 }, combineWith: 'OR' },
  });
  index.addAll(corpus);
  return q => {
    const query = q.trim();
    if (!query) return { query, terms: [], guide: [], raw: [] };
    // 每個詞只算一次：舊頁把整組同義詞接在查詢後面，打的那個詞會算兩次，同一組的名字搜出來第一筆不同（tests/search.test.mjs）
    const unique = [...new Set(tokenize(expandQuery(query, synonyms)))];
    const terms = [...unique].sort((a, b) => b.length - a.length);
    // 問題裡有數字（3-4-9、深淵92）多半是在查某一關，關卡筆記優先
    const stageBoost = /\d/.test(query) ? 2 : 0.85;
    const hits: SearchResult[] = index.search(unique.join(' '), {
      boostDocument: (_id, _term, stored) => (stored && stored.kind === 'raw' ? 0.5 : stored && stored.kind === 'stage' ? stageBoost : 1),
    });
    const top = hits.length ? hits[0]!.score : 0;
    const hit = (h: SearchResult): Hit => ({ id: h.id as string, kind: h.kind as Hit['kind'], score: h.score });
    // 一筆特別吻合時，其他相關條目分數會被比下去；至少留 3 筆
    const guide = hits.filter(h => h.kind !== 'raw').filter((h, i) => i < 3 || h.score >= top * 0.2).slice(0, 8).map(hit);
    const raw = hits.filter(h => h.kind === 'raw' && h.score >= top * 0.25).slice(0, 5).map(hit);
    return { query, terms, guide, raw };
  };
}

/** 摘要：和查詢詞重疊最多的那一行，超過 110 字截斷（app.js:52-60） */
export function bestLine(lines: readonly string[], terms: readonly string[]): string {
  let best = lines[0] || '';
  let score = -1;
  for (const line of lines) {
    const low = line.normalize('NFKC').toLowerCase();
    const sc = terms.reduce((n, t) => n + (low.includes(t) ? t.length : 0), 0);
    if (sc > score) { best = line; score = sc; }
  }
  return best.length > 110 ? best.slice(0, 110) + '…' : best;
}

/** 標示命中的詞（app.js:33-50）：回傳 [文字, 是否標示] 的片段。正規化後長度變了就不標。 */
export function highlight(text: string, terms: readonly string[]): [string, boolean][] {
  const src = String(text);
  const low = src.normalize('NFKC').toLowerCase();
  if (low.length !== src.length) return [[src, false]];
  const mask = new Array<boolean>(src.length).fill(false);
  for (const t of terms) {
    if (t.length < 2 && !/[a-z0-9]/.test(t)) continue;
    let i = low.indexOf(t);
    while (i !== -1) {
      for (let k = i; k < i + t.length; k++) mask[k] = true;
      i = low.indexOf(t, i + 1);
    }
  }
  const out: [string, boolean][] = [];
  for (let i = 0; i < src.length; i++) {
    const last = out.at(-1);
    if (last && last[1] === mask[i]) last[0] += src[i];
    else out.push([src[i]!, mask[i]!]);
  }
  return out;
}
