// 進度的讀法與「到了沒」。純函式：validate.ts（建置時檢查）、首頁、養成順序、章節星軌（guide/floorMark.ts）共用。
// 有數字刻度的模式各有一個讀法；snapshot.json progress 的 now、plan.progress.next 的 at、mine/expires.json 的條件都用同一個讀法，
// 所以「到了沒」＝讀出來的數 now ≥ at。主線是 Episode×100＋章，跨 Episode 算不出距離，所以沒有單位、不顯示「再幾章」。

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

/** 「第 29 階」「第 40 組」這類 */
const nth = (unit: string) => (text: string): number | null => {
  const m = new RegExp(`第\\s*(\\d+)\\s*${unit}`).exec(text);
  return m ? Number(m[1]) : null;
};

export interface Scale {
  parse: (text: string) => number | null;
  /** 有單位才顯示「再 N 單位」 */
  unit?: string;
}

/** plan.progress 的模式名 → 刻度。沒列的模式（討伐的難度名）不能用 at 與 {mode, at} 條件。 */
export const SCALES: Readonly<Record<string, Scale>> = {
  主線: { parse: storyPos },
  深淵: { parse: floorNumber, unit: '層' },
  光輝的里程碑: { parse: nth('階'), unit: '階' },
  繼承者之路: { parse: nth('組'), unit: '組' },
};

export interface NextState {
  /** 進度已經到了（now ≥ at） */
  reached: boolean;
  /** 還沒到、刻度有單位時的「再 11 階」 */
  left: string | null;
}

/** 進度 now 到了 at 沒有（now ≥ at）。這個模式沒有刻度、或讀不出數字時回傳 null。建置檢查和畫面都用這一支。 */
export function reached(mode: string, now: string, at: string): boolean | null {
  const scale = SCALES[mode];
  const n = scale?.parse(now) ?? null;
  const a = scale?.parse(at) ?? null;
  return n === null || a === null ? null : n >= a;
}

/** progress.next 一條的狀態。沒有 at 的條目是附註，不算到不到。讀不懂時丟錯（建置時 validate.ts 的 progress 規則已擋下）。 */
export function nextState(mode: string, now: string, at: string | undefined): NextState {
  if (at === undefined) return { reached: false, left: null };
  const r = reached(mode, now, at);
  if (r === null) throw new Error(`「${mode}」讀不懂：now「${now}」、at「${at}」`);
  if (r) return { reached: true, left: null };
  const scale = SCALES[mode]!;
  return { reached: false, left: scale.unit ? `再 ${scale.parse(at)! - scale.parse(now)!} ${scale.unit}` : null };
}

/**
 * 首頁模式卡要顯示的那一條。有刻度的模式：第一條寫了 at 且還沒到的（沒寫 at 的是附註，放在前面也不會卡住卡片）；
 * 沒刻度的模式（討伐）：第一條。
 */
export function firstPending<T extends { at?: string | undefined }>(mode: string, now: string, next: readonly T[]): T | undefined {
  if (!SCALES[mode]) return next[0];
  return next.find(x => x.at !== undefined && !nextState(mode, now, x.at).reached);
}
