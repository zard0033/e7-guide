// 【HTML】欄位 → React（D2）。只認白名單的四條規則加 &gt;（content/README.md「行內 HTML 白名單」），
// 建置時 validateContent 已經擋掉白名單以外的寫法，這裡遇到認不得的標籤直接丟錯。
// 文字照原順序輸出（A2）：隊伍 <span class="team"> 的每一格變成晶片，格與格之間不加字，間距由 CSS 畫。
import { Fragment, useMemo, type ReactNode } from 'react';
import { parseTree, type Node } from '@/content/inline.ts';
import { Emph, HeroText, TeamChip } from '@/ui/hero.tsx';

const TEXT = '#text';
const decode = (s: string) => s.replaceAll('&gt;', '>');

function render(nodes: Node[], s: string): ReactNode[] {
  return nodes.map((n, i) => {
    if (n.tag === TEXT) return <HeroText key={i} text={decode(s.slice(n.start, n.end))} />;
    if (n.tag === 'strong') return <strong key={i}>{render(n.children, s)}</strong>;
    if (n.tag === 'br') return <br key={i} />;
    if (n.tag === 'a') {
      const href = n.attrs.find(([k]) => k === 'href')?.[1] ?? '';
      // 站內連結：點了由 shell/nav.tsx 接手；連結裡的字不裝飾（舊頁 SKIP_EMPH 的 a）
      return <a key={i} href={href} className="xref"><Emph on={false}>{render(n.children, s)}</Emph></a>;
    }
    if (n.tag === 'span') {
      return (
        <span key={i} className="team">
          {n.children.map((c, j) => <TeamChip key={j} text={decode(c.children.map(g => s.slice(g.start, g.end)).join(''))} />)}
        </span>
      );
    }
    throw new Error(`行內 HTML 不在白名單：<${n.tag}>`);
  });
}

/** 一個【HTML】欄位 */
export function Html({ html }: { html: string }) {
  const tree = useMemo(() => parseTree(html), [html]);
  return <Fragment>{render(tree.children, html)}</Fragment>;
}

/** 【HTML】欄位，開頭可切出加粗的導語（舊頁 render.js:277-288 的 leadIn：條列開頭「XX：」、重點框「；」前的結論） */
export function HtmlWithLead({ html, marks, max }: { html: string; marks: readonly string[]; max: number }) {
  const tree = useMemo(() => parseTree(html), [html]);
  const first = tree.children[0];
  if (!first || first.tag !== TEXT) return <Html html={html} />;
  const t = decode(html.slice(first.start, first.end));
  let idx = -1;
  for (const m of marks) {
    const i = t.indexOf(m);
    if (i > 0 && i <= max && (idx < 0 || i < idx)) idx = i;
  }
  if (idx < 0) return <Html html={html} />;
  return (
    <>
      <b className="lead">{t.slice(0, idx + 1)}</b>
      <HeroText text={t.slice(idx + 1)} />
      {render(tree.children.slice(1), html)}
    </>
  );
}
