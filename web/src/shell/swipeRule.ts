// 左右滑切章的判定（純函式，tests/swipe-rule.test.mjs 直接測）：順序＝左側導覽由上到下，首頁不在裡面、頭尾不繞回。
import { RAIL_GROUPS } from './pageWords.ts';

/** 門檻：拖滿 dist px，或甩得夠快（≥ flickV px/ms 且 ≥ flickDist px）；都要橫向明顯大於直向（|dx| > 2|dy|）。edge：離螢幕左右邊這麼近起手不算（留給 iOS 的上一頁手勢） */
export const SWIPE = { dist: 80, flickV: 0.5, flickDist: 40, edge: 24 } as const;

/** 切章順序 */
export const SWIPE_SEQ: readonly string[] = RAIL_GROUPS.flatMap(g => g.ids);

/** 手指從起點移動 (dx, dy)、花了 ms 毫秒後放開：要切到哪一章（往左滑＝下一章）；不切回 null */
export function swipeTo(view: string, dx: number, dy: number, ms: number, seq: readonly string[] = SWIPE_SEQ): string | null {
  const ax = Math.abs(dx);
  if (ax <= 2 * Math.abs(dy)) return null;
  const far = ax >= SWIPE.dist;
  const flick = ax >= SWIPE.flickDist && ms > 0 && ax / ms >= SWIPE.flickV;
  if (!far && !flick) return null;
  const i = seq.indexOf(view);
  if (i < 0) return null;
  return seq[i + (dx < 0 ? 1 : -1)] ?? null;
}
