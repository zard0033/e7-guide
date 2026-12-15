// 攻略模式的一章（e7blocks.py:429-451）：章節標題、開頭說明、（有步驟時）進度條、條目；名詞對照章是同義詞表。
// 章節頁首：金色英文大字（裝飾）＋「編號、章名」（shell/PageHead.tsx）。
import type { ReactNode } from 'react';
import { DATA } from '@/content/load.ts';
import type { Chapter as ChapterData } from '@/content/schema.ts';
import { Blocks, RowMarkCtx } from '@/blocks/Blocks.tsx';
import { CHAPTER_MOUNTS } from '@/shell/mounts.ts';
import { DONE_SAVE_WARN, useChapterProgress, useDoneSaveFailed } from '@/shell/progress.ts';
import { PageHead } from '@/shell/PageHead.tsx';
import { Chrome } from '@/ui/Chrome.tsx';
import { cn } from '@/ui/cn.ts';
import { Emph } from '@/ui/hero.tsx';
import { Article } from './Article.tsx';
import { Stages } from './Stages.tsx';
import { abyssRowMark, trackOf } from './here.tsx';

/** 章節頁首（方向 F）：金色英文大字＋「編號、章名」；hideTitle 的章只留給報讀器的標題 */
function ChapterTitle({ ch, meta }: { ch: ChapterData; meta?: ReactNode }) {
  if (ch.hideTitle) return <h2 className="sr-only">{ch.title}</h2>;
  return <PageHead view={ch.id} title={<>{ch.num && <span className="page-num">{ch.num}、</span>}{ch.title}</>} meta={meta} />;
}

/** 刻意不同 7：名詞對照顯示全部的同義詞（舊頁只有前 62 組） */
function Glossary() {
  return (
    <dl className="gloss">
      {DATA.aliases.synonyms.map((g, i) => [<dt key={`t${i}`}>{g.names[0]}</dt>, <dd key={`d${i}`}>{g.names.slice(1).join('、')}</dd>])}
    </dl>
  );
}

function Progress({ chapterId }: { chapterId: string }) {
  const p = useChapterProgress(chapterId);
  const failed = useDoneSaveFailed();
  if (!p) return null;
  return (
    <>
      <Chrome as="div" className="progress">
        <span className="bar"><i style={{ width: `${(p.n / p.total) * 100}%` }} /></span>
        已完成 <b className="num">{p.n}</b> / <b className="num">{p.total}</b> 步
      </Chrome>
      {failed && <Chrome as="p" className="save-warn" role="alert">{DONE_SAVE_WARN}</Chrome>}
    </>
  );
}

/** afterHead：頁首正下方要放的東西（<1280 的「這章用到誰」橫列） */
export function Chapter({ ch, afterHead }: { ch: ChapterData; afterHead?: ReactNode }) {
  const Mount = CHAPTER_MOUNTS[ch.id];
  const track = trackOf(ch.id);
  return (
    <section className={cn('chapter', ch.wide && 'wide')} id={ch.id} data-short={ch.short} data-num={ch.num}>
      <ChapterTitle ch={ch} meta={track?.meta} />
      {afterHead}
      {ch.intro && <div className="intro"><Emph on><Blocks blocks={ch.intro} /></Emph></div>}
      {ch.kind === 'glossary' ? <Glossary /> : (
        <>
          <Progress chapterId={ch.id} />
          <RowMarkCtx.Provider value={ch.id === 'ch-abyss' ? abyssRowMark : null}>
            {ch.items.map(it => (it.kind === 'article' ? <Article key={it.id} it={it} /> : <Stages key={it.id} it={it} />))}
          </RowMarkCtx.Provider>
          {Mount && <Mount />}
        </>
      )}
    </section>
  );
}
