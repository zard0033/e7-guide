// 一般條目（e7blocks.py:409-427）：標題、內文、外部資料、原文出處。
import type { ReactNode } from 'react';
import { ENTRY } from '@/content/load.ts';
import type { Article as ArticleItem } from '@/content/schema.ts';
import type { SiteEntry } from '@/content/sitedata.ts';
import { Blocks, Web } from '@/blocks/Blocks.tsx';
import { Html } from '@/blocks/Html.tsx';
import { Chrome } from '@/ui/Chrome.tsx';
import { cn } from '@/ui/cn.ts';
import { Emph } from '@/ui/hero.tsx';

type Quote = SiteEntry['quotes'][number];

/** 條目底部的原文出處（e7blocks.py:353-372）：引句以 (網址, 原文) 去重、附圖以網址去重；沒有就不畫 */
export function Refs({ ids }: { ids: readonly string[] }) {
  const qs: Quote[] = [];
  const seen = new Set<string>();
  const imgs: SiteEntry['imgs'] = [];
  for (const rid of ids) {
    const e = ENTRY.get(rid)!;
    for (const q of e.quotes) {
      const key = q.url + '\n' + q.text;
      if (seen.has(key)) continue;
      seen.add(key);
      qs.push(q);
    }
    for (const im of e.imgs) if (!imgs.some(i => i.url === im.url)) imgs.push(im);
  }
  if (!qs.length && !imgs.length) return null;
  return (
    <details className="refs">
      <summary>原文出處 {qs.length} 則</summary>
      {qs.map((q, i) => (
        <blockquote key={i}>{q.text}<footer><a href={q.url} target="_blank" rel="noopener">{q.who}・{q.where}・{q.date}</a></footer></blockquote>
      ))}
      {imgs.length > 0 && (
        <p className="ref-imgs">原文附圖：{imgs.map((im, i) => <span key={i}>{i > 0 && '、'}<a href={im.url} target="_blank" rel="noopener">{im.cap}</a></span>)}</p>
      )}
    </details>
  );
}

/** 「細節」收合區；on 是 false 時直接畫內容。跳到這個條目時由 nav.tsx 打開 */
export function Fold({ on = true, label = '細節', children }: { on?: boolean; label?: string; children: ReactNode }) {
  if (!on) return <>{children}</>;
  return <details className="fold"><summary><Chrome>{label}</Chrome></summary>{children}</details>;
}

/** 整條收起的條目：標題自己就是開關，一條一行 */
export function FoldEntry({ id, title, className, children }: { id: string; title: ReactNode; className?: string; children: ReactNode }) {
  return (
    <article className={cn('entry is-fold', className)} id={id}>
      <details className="fold"><summary><h3><span>{title}</span></h3></summary>{children}</details>
    </article>
  );
}

/** 先露出幾塊：content 有寫 show 就照寫；開頭是重點框的只露重點；其他整篇都露。剩下的收進「細節」（原生 <details>，收起時仍在 DOM） */
const shownCount = (it: ArticleItem) => it.show ?? (it.body[0]?.type === 'tldr' ? 1 : it.body.length);

/** 條目。prefer：名字裝飾的上下文角色（陣容卡、配裝段落用；攻略各章不給） */
export function Article({ it, prefer }: { it: ArticleItem; prefer?: readonly string[] }) {
  const n = shownCount(it);
  const rest = it.body.slice(n);
  const webs = [...(it.webrefs ?? []).flatMap(r => ENTRY.get(r)!.web.map(w => ({ text: w.text, url: w.url }))), ...(it.web ?? [])];
  const body = (blocks: ArticleItem['body']) => <div className="body"><Emph on prefer={prefer}><Blocks blocks={blocks} scope="body" /></Emph></div>;
  const tail = (
    <>
      {webs.length > 0 && (
        <details className="refs webs">
          <summary>外部資料 {webs.length} 則</summary>
          {webs.map((w, i) => (
            <Web key={i} date={'date' in w ? w.date : undefined} url={w.url}>{'html' in w ? <Html html={w.html} /> : w.text}</Web>
          ))}
        </details>
      )}
      <Refs ids={it.refs ?? []} />
    </>
  );
  if (n === 0) return <FoldEntry id={it.id} title={it.title}>{body(rest)}{tail}</FoldEntry>;
  return (
    <article className="entry" id={it.id}>
      <h3><span>{it.title}</span></h3>
      {body(it.body.slice(0, n))}
      <Fold on={rest.length > 0}>{rest.length > 0 && body(rest)}{tail}</Fold>
    </article>
  );
}
