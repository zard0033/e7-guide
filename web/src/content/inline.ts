// 行內 HTML 白名單（D2；content/README.md「行內 HTML 白名單」）。移植 tools/e7blocks.py 的 parse_tree、check_inline。
// 階段 3 的 React 解析器只需要支援這裡的四條規則加 &gt;。
import { WS } from './py.ts';

export const INLINE_RULES = ['strong', 'br', 'a-internal', 'team'] as const;
export type InlineRule = (typeof INLINE_RULES)[number];
const ENTITIES = new Set(['&gt;']); // e7blocks.py:87

const TEXT = '#text';
const TOKEN = new RegExp(`<(/?)([a-z][a-z0-9]*)((?:${WS}+[a-z][a-z-]*="[^"]*")*)>`, 'y'); // e7blocks.py:25
const ATTR = new RegExp(`${WS}+([a-z][a-z-]*)="([^"]*)"`, 'g');
const VOID = new Set(['br', 'input']);
const ENTITY = new RegExp(`&[^;${WS.slice(1, -1)}<]*;?`, 'g'); // e7blocks.py:103 的 &[^;\s<]*;?
const HREF = /^#[A-Za-z0-9_-]+$/;

export interface Node {
  tag: string;
  attrs: [string, string][];
  children: Node[];
  start: number;
  end: number;
  istart: number;
  iend: number;
}

export class InlineError extends Error {}

/** e7blocks.py:38-71：只吃舊產生器那種整齊的 HTML（屬性一律雙引號、標籤小寫）。 */
export function parseTree(s: string): Node {
  const root: Node = { tag: '', attrs: [], children: [], start: 0, end: 0, istart: 0, iend: 0 };
  const stack = [root];
  let i = 0;
  for (;;) {
    let j = s.indexOf('<', i);
    if (j < 0) j = s.length;
    if (j > i) stack.at(-1)!.children.push({ tag: TEXT, attrs: [], children: [], start: i, end: j, istart: i, iend: j });
    if (j === s.length) break;
    TOKEN.lastIndex = j;
    const m = TOKEN.exec(s);
    if (!m) throw new InlineError(`認不得的標籤 ${JSON.stringify(s.slice(j, j + 40))}`);
    const [whole, close, tag, attrText] = m as unknown as [string, string, string, string];
    const attrs = [...attrText.matchAll(ATTR)].map(a => [a[1]!, a[2]!] as [string, string]);
    const end = j + whole.length;
    if (close) {
      const node = stack.pop()!;
      if (attrs.length || node.tag !== tag) throw new InlineError(`</${tag}> 對不上 <${node.tag}>（位置 ${j}）`);
      node.iend = j;
      node.end = end;
    } else {
      const node: Node = { tag, attrs, children: [], start: j, end: 0, istart: end, iend: 0 };
      stack.at(-1)!.children.push(node);
      if (VOID.has(tag)) node.iend = node.end = end;
      else stack.push(node);
    }
    i = end;
  }
  if (stack.length !== 1) throw new InlineError(`<${stack.at(-1)!.tag}> 沒有關閉`);
  root.end = root.iend = s.length;
  return root;
}

export type InlineScan = { ok: true; hrefs: string[]; rules: InlineRule[] } | { ok: false; error: string };

/** e7blocks.py:93-132：s 只能有白名單的標籤、屬性與字元參照。回傳站內連結的 id（不含 #）。 */
export function scanInline(s: string): InlineScan {
  const hrefs: string[] = [];
  const rules: InlineRule[] = [];
  try {
    walk(parseTree(s).children, s, hrefs, rules);
  } catch (e) {
    if (e instanceof InlineError) return { ok: false, error: e.message };
    throw e;
  }
  return { ok: true, hrefs, rules };
}

function checkText(t: string): void {
  for (const m of t.matchAll(ENTITY)) {
    if (!ENTITIES.has(m[0])) throw new InlineError(`字元參照 ${JSON.stringify(m[0])} 不在白名單`);
  }
  if (t.includes('>')) throw new InlineError(`文字裡有裸的 >：${JSON.stringify(t.slice(0, 60))}`);
}

function walk(nodes: Node[], s: string, hrefs: string[], rules: InlineRule[]): void {
  for (const n of nodes) {
    if (n.tag === TEXT) {
      checkText(s.slice(n.start, n.end));
      continue;
    }
    let rule: InlineRule;
    if (n.tag === 'strong' && !n.attrs.length) rule = 'strong';
    else if (n.tag === 'br' && !n.attrs.length) rule = 'br';
    else if (n.tag === 'a' && n.attrs.length === 1 && n.attrs[0]![0] === 'href' && HREF.test(n.attrs[0]![1])) {
      rule = 'a-internal';
      hrefs.push(n.attrs[0]![1].slice(1));
    } else if (n.tag === 'span' && n.attrs.length === 1 && n.attrs[0]![0] === 'class' && n.attrs[0]![1] === 'team') {
      if (!n.children.length || n.children.some(c => c.tag !== 'span' || c.attrs.length || c.children.some(g => g.tag !== TEXT))) {
        throw new InlineError('隊伍 <span class="team"> 裡只能放無屬性、只有文字的 <span>');
      }
      for (const c of n.children) for (const g of c.children) checkText(s.slice(g.start, g.end));
      rules.push('team');
      continue;
    } else {
      throw new InlineError(`行內 HTML 不在白名單：${JSON.stringify(s.slice(n.start, n.istart))}`);
    }
    rules.push(rule);
    walk(n.children, s, hrefs, rules);
  }
}
