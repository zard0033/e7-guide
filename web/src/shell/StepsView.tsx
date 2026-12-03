// 「我的」三步（計畫 3.2）：≥1100px 三欄並排（340 | 1fr | 460，每欄各自捲動），窄螢幕一次一步。
// 每一步是 <section id="ch-…" class="chapter step">，內容由第二波的模組畫（mounts.ts 的 steps）；沒有模組時是空的。
import { HERO } from '@/content/load.ts';
import { cn } from '@/ui/cn.ts';
import { SiteFooter } from './Footer.tsx';
import { STEP_IDS, type StepId } from './locate.ts';
import { STEP_MOUNTS } from './mounts.ts';
import { useNav } from './nav.tsx';
import { useRoster } from './roster.ts';
import { STEP_LABEL } from './TopBar.tsx';

function StepSection({ id, wide, active }: { id: StepId; wide: boolean; active: boolean }) {
  const Mount = STEP_MOUNTS[id];
  return (
    <section id={id} className="chapter step" aria-label={STEP_LABEL[id]}>
      {Mount && <Mount wide={wide} active={active} />}
    </section>
  );
}

export function StepsView() {
  const nav = useNav();
  const { codes } = useRoster();
  if (!nav.wide) {
    return <div className="single"><StepSection id={nav.view as StepId} wide={false} active /><SiteFooter /></div>;
  }
  // 寬螢幕的頁尾放在中間欄（能配什麼）捲到底：工作區是固定高度，放在外面會多出整頁捲動
  return (
    <div className="work">
      {STEP_IDS.map(id => (
        <div key={id} className={cn('col', `col-${id}`, nav.view === id && 'is-active')}>
          <header className="col-h">
            <span className="disp col-title">{STEP_LABEL[id]}</span>
            {id === 'ch-roster' && <span className="col-n num" aria-label="已勾">{codes.filter(c => HERO.has(c)).length}</span>}
          </header>
          <div className="col-scroll" data-scroll-key={`col-${id}`}>
            <StepSection id={id} wide active={nav.view === id} />
            {id === 'ch-teams' && <SiteFooter />}
          </div>
        </div>
      ))}
    </div>
  );
}
