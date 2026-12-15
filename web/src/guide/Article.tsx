// 一般條目（e7blocks.py:409-427）：標題（步驟條目前面有勾選框）、內文、外部資料、原文出處。
import { ENTRY } from '@/content/load.ts';
import type { Article as ArticleItem } from '@/content/schema.ts';
import type { SiteEntry } from '@/content/sitedata.ts';
import { Blocks, Web } from '@/blocks/Blocks.tsx';
import { Html } from '@/blocks/Html.tsx';
import { setDone, useDone } from '@/shell/progress.ts';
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

/** 條目。prefer：名字裝飾的上下文角色（陣容卡、配裝段落用；攻略各章不給） */
export function Article({ it, prefer }: { it: ArticleItem; prefer?: readonly string[] }) {
  const done = useDone();
  const checked = !!it.step && done.has(it.id);
  const webs = [...(it.webrefs ?? []).flatMap(r => ENTRY.get(r)!.web.map(w => ({ text: w.text, url: w.url }))), ...(it.web ?? [])];
  return (
    <article className={cn('entry', it.step && 'step', checked && 'done')} id={it.id}>
      <h3>
        {it.step && (
          <input type="checkbox" data-step={it.id} aria-label={`標記完成：${it.title}`} checked={checked} onChange={e => setDone(it.id, e.target.checked)} />
        )}
        <span>{it.title}</span>
      </h3>
      <div className="body">
        <Emph on prefer={prefer}><Blocks blocks={it.body} scope="body" /></Emph>
      </div>
      {webs.map((w, i) => (
        <Web key={i} date={'date' in w ? w.date : undefined} url={w.url}>{'html' in w ? <Html html={w.html} /> : w.text}</Web>
      ))}
      <Refs ids={it.refs ?? []} />
    </article>
  );
}
