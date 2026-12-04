// 章節「你在這」與星軌標示（方向 F）的推導，純函式（tests/floor-mark.test.mjs）。資料接線在 here.tsx。
// 進度取自 content/mine/plan.json 的 progress：深淵「70 層」、主線「EP3 第 8 章」，解讀成「目前推到這裡」：
//   比它低的速查關卡＝打過；整章速查裡第一個不低於它的那一關＝下一關（整章只有一個）；分段總表裡範圍含它的那一段＝你在這。

/** 「70 層」「第 70 層」→ 70；沒有數字回傳 null */
export function floorNumber(text: string): number | null {
  const m = /(\d+)\s*層/.exec(text);
  return m ? Number(m[1]) : null;
}

/** 主線進度「EP3 第 8 章」→ 308（Episode×100＋章）；認不得回傳 null */
export function storyPos(text: string): number | null {
  const m = /EP\s*(\d+)\s*第\s*(\d+)\s*章/.exec(text);
  return m ? Number(m[1]) * 100 + Number(m[2]) : null;
}

/** 主線關卡代碼「3-8-7」「3-2」→ 308、302（只看 Episode 與章）；認不得回傳 null */
export function stagePos(key: string): number | null {
  const m = /^\s*(\d+)-(\d+)/.exec(key);
  return m ? Number(m[1]) * 100 + Number(m[2]) : null;
}

/** 分段總表的第一欄「67–90」是否包含 now（範圍用 – 或 -） */
export function bandContains(band: string, now: number): boolean {
  const m = /^\s*(\d+)\s*[–-]\s*(\d+)\s*$/.exec(band);
  return !!m && now >= Number(m[1]) && now <= Number(m[2]);
}

export type FloorMark = 'past' | 'next' | undefined;

/** 一章的幾個速查群組（照頁面順序）一起標：低於 now 是 past；整章第一個不低於 now 的那一關是 next，只標一個 */
export function trackMarks(groups: readonly (readonly (number | null)[])[], now: number): FloorMark[][] {
  let nextLeft = true;
  return groups.map(g => g.map(n => {
    if (n === null) return undefined;
    if (n < now) return 'past';
    if (nextLeft) {
      nextLeft = false;
      return 'next';
    }
    return undefined;
  }));
}

export interface TrackDef {
  /** plan.progress 的模式名 */
  mode: string;
  /** 進度文字 → 可比較的數 */
  now: (text: string) => number | null;
  /** 速查關卡代碼 → 可比較的數 */
  pos: (key: string) => number | null;
  /** 要標的速查群組，照頁面順序（挑戰深淵、外傳是另一套編號，不標） */
  groups: readonly string[];
}

/** 有進度的章：章 id → 怎麼對到 plan.progress 與速查群組 */
export const TRACK_DEFS: Readonly<Record<string, TrackDef>> = {
  'ch-story': { mode: '主線', now: storyPos, pos: stagePos, groups: ['stages-ep3', 'stages-ep4', 'stages-ep5', 'stages-ep6'] },
  'ch-abyss': { mode: '深淵', now: floorNumber, pos: floorNumber, groups: ['stages-abyss', 'stages-abyss2'] },
};
