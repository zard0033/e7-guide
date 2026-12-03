// 「這章用到誰」（DESIGN.md「攻略閱讀」）：這一章所有隊伍（關卡速查的隊伍、內文的 <span class="team">）裡認得的角色，
// 數字是出現在幾隊（關卡章就是上場關數）。依次數由多到少，同次數照第一次出現的順序。
import { parseTree, type Node } from '@/content/inline.ts';
import type { Block, Chapter } from '@/content/schema.ts';
import { NAMES } from '@/ui/hero.tsx';
import { rowCodes } from './Stages.tsx';

function* htmlOf(b: Block): Generator<string> {
  switch (b.type) {
    case 'p': case 'lead': case 'h4': case 'web': yield b.html; break;
    case 'ul': case 'ol': yield* b.items; break;
    case 'phase': for (const s of b.steps) yield* [s.title, s.text]; break;
    case 'tldr': yield b.k; for (const x of b.body) yield* htmlOf(x); break;
    case 'more': yield b.summary; for (const x of b.body) yield* htmlOf(x); break;
    case 'table': yield* b.head; for (const c of b.rows.flat()) if (typeof c === 'string') yield c; else if ('html' in c) yield c.html; break;
    case 'cards': for (const c of b.cards) yield* [c.name, c.meta, ...(c.pri ? [c.pri] : []), ...c.rows.flatMap(r => [r.k, r.v])]; break;
    default: break;
  }
}

function teamsIn(html: string): string[][] {
  const out: string[][] = [];
  const walk = (ns: Node[]) => {
    for (const n of ns) {
      if (n.tag === 'span') out.push(n.children.flatMap(c => {
        const code = NAMES.chipCode(c.children.map(g => html.slice(g.start, g.end)).join('').replaceAll('&gt;', '>'));
        return code ? [code] : [];
      }));
      else walk(n.children);
    }
  };
  walk(parseTree(html).children);
  return out;
}

export function chapterCast(ch: Chapter): [string, number][] {
  const n = new Map<string, number>();
  const add = (codes: string[]) => {
    for (const c of new Set(codes)) n.set(c, (n.get(c) ?? 0) + 1);
  };
  const blocks = (bs: readonly Block[]) => {
    for (const b of bs) for (const h of htmlOf(b)) teamsIn(h).forEach(add);
  };
  blocks(ch.intro ?? []);
  for (const it of ch.items) {
    if (it.kind === 'article') blocks(it.body);
    else {
      blocks(it.lead ?? []);
      for (const r of it.stages) add(rowCodes(r));
    }
  }
  return [...n].sort((a, b) => b[1] - a[1]);
}
