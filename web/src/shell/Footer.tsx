// 頁尾（計畫 3.8、A8）：原文出處與致謝，文字照舊頁（build/content/app.js:309-313，加上 build/build.py 補的圖像致謝）。
// 來源是 content/site.json 的 footer 與 content/sources.json。放在每種版面的主捲動區最後，不放進任何 section.chapter。
import { Fragment } from 'react';
import { Html } from '@/blocks/Html.tsx';
import { DATA, SITE } from '@/content/load.ts';

export function SiteFooter() {
  const f = SITE.footer;
  return (
    <footer className="site-footer">
      <p>
        <Html html={f.sourcesBefore} />
        {DATA.sources.map((s, i) => (
          <Fragment key={s.key}>
            {i > 0 && '、'}
            <a href={s.url} target="_blank" rel="noopener">{s.author}〈{s.title}〉</a>
          </Fragment>
        ))}
        <Html html={f.sourcesAfter} />
      </p>
      {f.paragraphs.map((p, i) => <p key={i}><Html html={p} /></p>)}
    </footer>
  );
}
