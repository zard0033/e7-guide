// 攻略模式的一章（e7blocks.py:429-451）：章節標題、開頭說明、（有步驟時）進度條、條目；名詞對照章是同義詞表。
// 章節標題的文字是「編號＋章名」：編號畫在紋環裡（報讀器略過紋環，另讀 data-chrome 的「編號・」前綴）。
import { DATA } from '@/content/load.ts';
import type { Chapter as ChapterData } from '@/content/schema.ts';
import { Blocks } from '@/blocks/Blocks.tsx';
import { CHAPTER_MOUNTS } from '@/shell/mounts.ts';
import { useChapterProgress } from '@/shell/progress.ts';
import { Chrome } from '@/ui/Chrome.tsx';
import { cn } from '@/ui/cn.ts';
import { Seal } from '@/ui/glyphs.tsx';
import { Emph } from '@/ui/hero.tsx';
import { Article } from './Article.tsx';
import { Stages } from './Stages.tsx';

export function ChapterTitle({ ch }: { ch: ChapterData }) {
  return (
    <h2 className={cn('ch-title', ch.hideTitle && 'vh')}>
      {ch.num && (
        <span className="ch-seal" aria-hidden="true"><Seal /><span className="disp">{ch.num}</span></span>
      )}
      {ch.num && <Chrome className="sr-only">{ch.num}・</Chrome>}
      <span className="disp">{ch.title}</span>
    </h2>
  );
}

/** 刻意不同 7：名詞對照顯示全部 64 組（舊頁只有前 62 組） */
function Glossary() {
  return (
    <dl className="gloss">
      {DATA.aliases.synonyms.map((g, i) => [<dt key={`t${i}`}>{g.names[0]}</dt>, <dd key={`d${i}`}>{g.names.slice(1).join('、')}</dd>])}
    </dl>
  );
}

function Progress({ chapterId }: { chapterId: string }) {
  const p = useChapterProgress(chapterId);
  if (!p) return null;
  return (
    <Chrome as="div" className="progress">
      <span className="bar"><i style={{ width: `${(p.n / p.total) * 100}%` }} /></span>
      已完成 <b className="num">{p.n}</b> / <b className="num">{p.total}</b> 步
    </Chrome>
  );
}

export function Chapter({ ch }: { ch: ChapterData }) {
  const Mount = CHAPTER_MOUNTS[ch.id];
  return (
    <section className={cn('chapter', ch.wide && 'wide')} id={ch.id} data-short={ch.short} data-num={ch.num}>
      <ChapterTitle ch={ch} />
      {ch.intro && <div className="intro"><Emph on><Blocks blocks={ch.intro} /></Emph></div>}
      {ch.kind === 'glossary' ? <Glossary /> : (
        <>
          <Progress chapterId={ch.id} />
          {ch.items.map(it => (it.kind === 'article' ? <Article key={it.id} it={it} /> : <Stages key={it.id} it={it} />))}
          {Mount && <Mount />}
        </>
      )}
    </section>
  );
}
