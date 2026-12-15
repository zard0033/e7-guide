// 星軌（方向 F 的招牌，合約 FORM）：有先後、可勾的清單。做完實心、第一個沒做完的發光、未到空心。
// 首頁「下一步」和養成順序的「接下來做什麼」用同一份 plan.steps 與同一組勾選（e7-guide-done 的「now:標題」）。
import type { ReactNode } from 'react';
import { DONE_SAVE_WARN, setDone, useDone, useDoneSaveFailed } from '@/shell/progress.ts';
import { Chrome } from './Chrome.tsx';
import { cn } from './cn.ts';
import './star-steps.css';

export const stepKey = (title: string) => `now:${title}`;

/** plan.steps 的一步：[標題, 說明, 出處] */
type Step = readonly [string, string, string];

interface StarStepsProps {
  steps: readonly Step[];
  title: (t: string) => ReactNode;
  body: (b: string) => ReactNode;
  /** 說明後面要接的東西（例：出處連結） */
  tail?: (s: Step) => ReactNode;
  /** 讓 aria-describedby 的 id 不撞 */
  idBase: string;
}

export function StarSteps({ steps, title, body, tail, idBase }: StarStepsProps) {
  const done = useDone();
  const failed = useDoneSaveFailed();
  const firstOpen = steps.find(([t]) => !done.has(stepKey(t)))?.[0];
  return (
    <>
      <ol className="star-steps">
        {steps.map((step, i) => {
          const [t, b] = step;
          const key = stepKey(t);
          const on = done.has(key);
          return (
            <li key={t} className={cn(on && 'is-done', t === firstOpen && 'is-current')}>
              <label className="ss-step">
                <input type="checkbox" checked={on} onChange={e => setDone(key, e.currentTarget.checked)} aria-describedby={`${idBase}-${i}`} />
                <span className="ss-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <span className="ss-body">
                  <span className="ss-t">{title(t)}</span>
                  <span className="ss-d" id={`${idBase}-${i}`}>{body(b)}{tail?.(step)}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ol>
      {failed && <Chrome as="p" className="save-warn" role="alert">{DONE_SAVE_WARN}</Chrome>}
    </>
  );
}
