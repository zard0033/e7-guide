// 「我的」三步（2026-12-03 改方向 F）：每步一頁單欄（不再三欄並排）。頁首是金色英文大字＋章名（content 的 short）。
// 每一步是 <section id="ch-…" class="chapter step">，內容由第二波的模組畫（mounts.ts 的 steps）；沒有模組時是空的。
import { CHAPTER } from '@/content/load.ts';
import { SiteFooter } from './Footer.tsx';
import type { StepId } from './locate.ts';
import { STEP_MOUNTS } from './mounts.ts';
import { useNav } from './nav.tsx';
import { PageHead } from './PageHead.tsx';

export function StepsView() {
  const nav = useNav();
  const id = nav.view as StepId;
  const Mount = STEP_MOUNTS[id];
  const ch = CHAPTER.get(id)!;
  return (
    <main className="single" key={id}>{/* 換步時重掛，頁面進場動畫才會重播（index.css「進場」） */}
      <PageHead view={id} title={ch.short} />
      <section id={id} className="chapter step" aria-label={ch.short}>
        {Mount && <Mount />}
      </section>
      <SiteFooter />
    </main>
  );
}
