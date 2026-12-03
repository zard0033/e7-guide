// 頁首（方向 F）：金色英文大字（aria-hidden，對照表 pageWords.ts）＋中文標題＋右側補充，2px 金線收底。首頁、章節、三步共用。
import type { ReactNode } from 'react';
import { PAGE_WORD } from './pageWords.ts';

export function PageHead({ view, title, meta, as: Tag = 'h2' }: { view: string; title: ReactNode; meta?: ReactNode; as?: 'h1' | 'h2' }) {
  const word = PAGE_WORD[view];
  return (
    <header className="page-head">
      <Tag className="page-title">
        {word && <span className="page-word" aria-hidden="true">{word}</span>}
        <span className="page-zh">{title}</span>
      </Tag>
      {meta && <p className="page-meta">{meta}</p>}
    </header>
  );
}
