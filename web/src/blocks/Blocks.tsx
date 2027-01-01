// 區塊渲染（D2）：content/README.md「區塊」的每一種 type。標籤結構照舊產生器（tools/e7blocks.py 的 Renderer.block），
// 所以有 id 的元素裡文字的順序和舊頁相同（A2）；外觀由 CSS 換成樣張 C。收合的內容（more、原文出處）用原生 <details>，收起時仍在 DOM。
import { createContext, useContext, type ReactNode } from 'react';
import { DATA, HEROES, RAW } from '@/content/load.ts';
import { fixed0 } from '@/content/py.ts';
import type { Block, Cell, OfficialRef } from '@/content/schema.ts';
import { Chrome } from '@/ui/Chrome.tsx';
import { cn } from '@/ui/cn.ts';
import { Emph, HeroText, NameTag } from '@/ui/hero.tsx';
import { Html, HtmlWithLead } from './Html.tsx';

/**
 * 條列導語的範圍（舊頁 render.js:289-293）：重點框裡的每一條（；：。 32 字內），
 * 條目內文直屬的 ul／ol 的每一條（：14 字內）。其他地方的條列不切導語。
 */
type ListScope = 'body' | 'tldr' | 'none';
const ListCtx = createContext<ListScope>('none');
const LEAD: Record<Exclude<ListScope, 'none'>, { marks: readonly string[]; max: number }> = {
  tldr: { marks: ['；', '：', '。'], max: 32 },
  body: { marks: ['：'], max: 14 },
};

/** 一串區塊。scope="body"：條目內文（.body）的直屬區塊 */
export function Blocks({ blocks, scope }: { blocks: readonly Block[]; scope?: 'body' }) {
  const parent = useContext(ListCtx);
  const s: ListScope = scope ?? (parent === 'tldr' ? 'tldr' : 'none');
  return <ListCtx.Provider value={s}>{blocks.map((b, i) => <BlockView key={i} b={b} />)}</ListCtx.Provider>;
}

function Li({ html }: { html: string }) {
  const scope = useContext(ListCtx);
  return <li>{scope === 'none' ? <Html html={html} /> : <HtmlWithLead html={html} {...LEAD[scope]} />}</li>;
}

function BlockView({ b }: { b: Block }) {
  switch (b.type) {
    case 'p':
      return <p><Html html={b.html} /></p>;
    case 'lead':
      return <p className="lead"><Html html={b.html} /></p>;
    case 'h4':
      return <h4><Emph on={false}><Html html={b.html} /></Emph></h4>;
    case 'ul':
      return <ul>{b.items.map((x, i) => <Li key={i} html={x} />)}</ul>;
    case 'ol':
      return <ol>{b.items.map((x, i) => <Li key={i} html={x} />)}</ol>;
    case 'phase':
      return (
        <ol className="phase">
          {b.steps.map((x, i) => <li key={i}><b><Html html={x.title} /></b><span><Html html={x.text} /></span></li>)}
        </ol>
      );
    case 'tldr':
      return (
        <div className="tldr">
          <b className="k"><Html html={b.k} /></b>
          <ListCtx.Provider value="tldr"><Blocks blocks={b.body} /></ListCtx.Provider>
        </div>
      );
    case 'table':
      return <Table cls={b.cls} head={b.head} rows={b.rows} />;
    case 'teamStats':
      return <Table cls={DATA.teamStats.cls} head={DATA.teamStats.head} rows={DATA.teamStats.rows} />;
    case 'cards':
      return (
        <div className="cards">
          {b.cards.map((c, i) => (
            <div className="card" key={i}>
              {c.pri && <span className="pri"><Html html={c.pri} /></span>}
              <h4><Emph on={false}><Html html={c.name} /></Emph></h4>
              <p className="meta"><Html html={c.meta} /></p>
              <dl>{c.rows.map((r, j) => [<dt key={`k${j}`}><Html html={r.k} /></dt>, <dd key={`v${j}`}><Html html={r.v} /></dd>])}</dl>
            </div>
          ))}
        </div>
      );
    case 'more':
      return (
        <details className="more">
          <summary><Emph on={false}><Html html={b.summary} /></Emph></summary>
          <Blocks blocks={b.body} />
        </details>
      );
    case 'rosterApp':
      // 角色勾選牆由「我有誰」那一步畫（web/src/steps/roster），內文裡不重複畫
      return null;
    case 'web':
      return <Web date={b.date} url={b.url}><Html html={b.html} /></Web>;
    case 'rawQuotes':
      return <RawQuotes ids={b.ids} />;
  }
}

const FREE = new Set(DATA.derived.officialTop.free);

/** 官方統計給的是正式全名，直接照全名對（「拉斯」在攻略裡是冒險家拉斯的簡稱，這裡不是） */
const BY_NAME = new Map(HEROES.map(h => [h.name, h.code]));
function OfficialName({ n }: { n: string }) {
  const code = BY_NAME.get(n);
  return code ? <NameTag code={code} text={n} /> : <>{n}</>;
}

/** 官方出場比重的格子（e7blocks.py:236-239）：名字（免費的加粗）＋比重，名字之間用「、」 */
function OfficialTop({ r }: { r: OfficialRef }) {
  const rows = DATA.official.stats[r.mode]?.[r.key]?.top.slice(0, r.k) ?? [];
  return (
    <>
      {rows.map(([n, g], i) => (
        <span key={i}>
          {i > 0 && '、'}
          {FREE.has(n) ? <><strong><OfficialName n={n} /></strong>{' '}</> : <><OfficialName n={n} />{' '}</>}
          <span className="muted"><HeroText text={`${fixed0(g)}%`} /></span>
        </span>
      ))}
    </>
  );
}

function CellBody({ c }: { c: Cell }) {
  if (typeof c === 'string') return <Html html={c} />;
  if ('officialTop' in c) return <OfficialTop r={c.officialTop} />;
  return <Html html={c.html} />;
}

/**
 * 表格列的標示（方向 F，例：深淵分段總表的「你在這」）：由章節提供，給表頭與列標題文字，回傳要顯示的標籤或 undefined。
 * 標籤包在 <Chrome> 裡，不算進內文。
 */
export const RowMarkCtx = createContext<((head: readonly string[], first: string) => string | undefined) | null>(null);

/** 列標題是數字或範圍（「67–90」「1-46」），用數字字型 */
const NUM_HEAD = /^[\d\s–-]+$/;

/** 表頭的純文字（手機堆疊時當欄名） */
const plainText = (html: string) => html.replace(/<[^>]*>/g, '');

/** 表格（e7blocks.py:317-330）：每列第一格是列標題 */
export function Table({ cls, head, rows }: { cls: string; head: readonly string[]; rows: readonly (readonly Cell[])[] }) {
  const markOf = useContext(RowMarkCtx);
  // cls 含 plain：整張表不裝飾角色名（神器名常含角色名，例如「紅丸之刀」「雪花石膏瓶」）
  const plain = cls.split(' ').includes('plain');
  return (
    <div className="tw">
      <table className={cn('t', cls, head.length >= 3 && 'stack')}>
        <thead><tr>{head.map((h, i) => <th key={i}><Emph on={false}><Html html={h} /></Emph></th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => {
            const first = r[0];
            const mark = markOf && typeof first === 'string' ? markOf(head, first) : undefined;
            return (
              <tr key={i} className={mark ? 'is-here' : undefined}>
                {r.map((c, j) => {
                  const cc = typeof c === 'object' && 'cls' in c ? c.cls : undefined;
                  return j === 0
                    ? <th key={j} scope="row" className={cn(cc, typeof c === 'string' && NUM_HEAD.test(c) && 'num-h')}>{plain ? <Emph on={false}><CellBody c={c} /></Emph> : <CellBody c={c} />}{mark && <Chrome className="here-tag">{mark}</Chrome>}</th>
                    : <td key={j} className={cc} data-h={j >= 2 ? plainText(head[j] ?? '') : undefined}>{plain ? <Emph on={false}><CellBody c={c} /></Emph> : <CellBody c={c} />}</td>;
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** 外部資料（e7blocks.py:339-345）：「外部資料（日期）」＋內容＋空白＋「來源」連結 */
export function Web({ date, url, children }: { date?: string | undefined; url?: string | undefined; children: ReactNode }) {
  return (
    <aside className="web">
      <Emph on={false}>
        <b>外部資料{date ? `（${date}）` : ''}</b>
        {children}
        {url && <>{' '}<a href={url} target="_blank" rel="noopener">來源</a></>}
      </Emph>
    </aside>
  );
}

/** 作者原話引用（c_roster.py:19-22）：每段原文加樓層連結，收在「原文出處 N 則」裡 */
function RawQuotes({ ids }: { ids: readonly string[] }) {
  return (
    <details className="refs">
      <summary>原文出處 {ids.length} 則</summary>
      <Emph on={false}>
        {ids.map(id => {
          const r = RAW.get(id)!;
          return <blockquote key={id}>{r.body}<footer><a href={r.url} target="_blank" rel="noopener">{r.where}</a></footer></blockquote>;
        })}
      </Emph>
    </details>
  );
}
