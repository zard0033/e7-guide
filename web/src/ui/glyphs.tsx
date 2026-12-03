// 自己畫的圖形：屬性紋章、星星（DESIGN.md：素材自己畫，不照抄遊戲介面）。來源 design/demos/src/shared/ui.tsx:12-38，
// 屬性鍵改用資料值（wind＝木，DESIGN.md「命名對照」）。
import { cn } from './cn.ts';

export type AttrKey = 'fire' | 'ice' | 'wind' | 'light' | 'dark';

/** 屬性 → CSS class（設定 --el-tx 文字色、--el-fill 填色） */
export const elClass = (attr: string | undefined) => (attr ? `el-${attr}` : 'el-none');

export function Sigil({ attr, className }: { attr: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn('sigil', elClass(attr), className)} aria-hidden="true" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {attr === 'fire' && <path d="M12 21c-3.9 0-6.5-2.6-6.5-6.1 0-3.4 2.6-5.4 3.9-8.6.6 1.9 1.6 3 2.7 3.6.3-2.6 1.6-4.8 3.6-6.4-.3 2.9.9 4.6 2.2 6.3 1.1 1.4 1.6 2.9 1.6 5.1 0 3.5-3.1 6.1-7.5 6.1zM12 21c-1.7 0-2.9-1.2-2.9-2.8 0-1.7 1.4-2.6 2.2-4.1.9 1.7 3.6 2.3 3.6 4.2 0 1.6-1.2 2.7-2.9 2.7z" />}
      {attr === 'ice' && <path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9.6 3.9 12 6.2l2.4-2.3M9.6 20.1 12 17.8l2.4 2.3M4.5 11.2l3.2.8-1 3.1M19.5 11.2l-3.2.8 1 3.1" />}
      {attr === 'wind' && <path d="M5 19.5C5 11 10.2 5.2 19.5 4.5c.4 8.8-4.8 14.6-12.6 14.6M5 19.5l9.2-9.4M9.8 14.7l.1-3.9M12.4 12.2l3.6-.2" />}
      {attr === 'light' && <path d="M12 7.6a4.4 4.4 0 1 1 0 8.8 4.4 4.4 0 0 1 0-8.8zM12 2v2.6M12 19.4V22M2 12h2.6M19.4 12H22M4.9 4.9l1.9 1.9M17.2 17.2l1.9 1.9M4.9 19.1l1.9-1.9M17.2 6.8l1.9-1.9" />}
      {attr === 'dark' && <path d="M15.8 3.4A8.8 8.8 0 1 0 20.6 15 7 7 0 0 1 15.8 3.4zM18.2 4.6l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" />}
    </svg>
  );
}

/** 星等：自己畫的五角星；報讀為「N 星」 */
export function Stars({ n, className }: { n: number; className?: string }) {
  return (
    <span className={cn('stars', className)} role="img" aria-label={`${n} 星`}>
      {Array.from({ length: n }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2.6l2.75 6.05 6.6.68-4.95 4.43 1.42 6.5L12 16.95 6.18 20.26l1.42-6.5L2.65 9.33l6.6-.68z" />
        </svg>
      ))}
    </span>
  );
}

/** 章節標題的紋環（只給章節標題，DESIGN.md「金色只給章節標題」） */
export function Seal() {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="37" />
      <circle cx="40" cy="40" r="31" className="thin" />
      {Array.from({ length: 12 }, (_, i) => <path key={i} d="M40 3v5" transform={`rotate(${i * 30} 40 40)`} />)}
    </svg>
  );
}
