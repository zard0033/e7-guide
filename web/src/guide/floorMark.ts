// 深淵「你在這」與星軌標示（方向 F）的推導，純函式（tests/floor-mark.test.mjs）。
// 目前層數取自 content/mine/plan.json 的 progress「深淵」那筆（例「70 層」），解讀成「目前推到第 70 層」：
//   比它低的速查樓層＝打過；速查表裡第一個不低於它的樓層＝下一關；分段總表裡範圍含它的那一段＝你在這。
// 只套深淵本身的兩個速查群組；挑戰深淵（stages-challenge，第 1–20 關）是另一套編號，不標。

/** 會標樓層的速查群組 */
export const FLOOR_GROUPS: ReadonlySet<string> = new Set(['stages-abyss', 'stages-abyss2']);

/** 「70 層」「第 70 層」→ 70；沒有數字回傳 null */
export function floorNumber(text: string): number | null {
  const m = /(\d+)\s*層/.exec(text);
  return m ? Number(m[1]) : null;
}

/** plan.progress 裡「深淵」那筆的層數 */
export function abyssNow(progress: readonly { mode: string; now: string }[]): number | null {
  const p = progress.find(x => x.mode === '深淵');
  return p ? floorNumber(p.now) : null;
}

/** 分段總表的第一欄「67–90」是否包含 now（範圍用 – 或 -） */
export function bandContains(band: string, now: number): boolean {
  const m = /^\s*(\d+)\s*[–-]\s*(\d+)\s*$/.exec(band);
  return !!m && now >= Number(m[1]) && now <= Number(m[2]);
}

export type FloorMark = 'past' | 'next' | undefined;

/** 速查樓層（照順序）各自的標示：低於 now 是 past；第一個不低於 now 的是 next */
export function floorMarks(floors: readonly (number | null)[], now: number): FloorMark[] {
  const next = floors.find(n => n !== null && n >= now);
  return floors.map(n => (n === null ? undefined : n < now ? 'past' : n === next ? 'next' : undefined));
}
