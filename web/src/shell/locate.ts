// 元素 id → 它在哪一頁（章節 id；三步也用章節 id 表示）。只認 content/ 推得出來的 id（content/README.md「id 與連結」），
// 加上各區塊模組（mounts.ts）另外登記的 id。純 TypeScript，測試可直接 import。
import type { Chapter, Gear, Teams } from '../content/schema.ts';

/** 我的三步（計畫 3.2）：我的角色＝ch-roster、我的陣容＝ch-teams、角色配裝＝ch-wardrobe */
export const STEP_IDS = ['ch-roster', 'ch-teams', 'ch-wardrobe'] as const;
export type StepId = (typeof STEP_IDS)[number];
export const isStep = (id: string): id is StepId => (STEP_IDS as readonly string[]).includes(id);
/** 首頁「現在」的 view 與元素 id（不是章節；由 web/src/home 的 mount.ids 登記給深連結） */
export const HOME_VIEW = 'now';

/** build/plan.js 執行時產生的元素 id（同 web/src/content/validate.ts 的 PLAN_IDS；那邊會帶進 zod，網站不 import 它） */
export const PLAN_IDS = ['plan-steps', 'plan-progress', 'plan-now', 'plan-next', 'plan-later', 'plan-done', 'plan-matrix', 'plan-resources', 'plan-farm'];

export function buildLocator(chapters: readonly Chapter[], teams: Teams, gear: Gear, extra: Record<string, string> = {}): Map<string, string> {
  const at = new Map<string, string>();
  for (const ch of chapters) {
    at.set(ch.id, ch.id);
    for (const it of ch.items) {
      at.set(it.id, ch.id);
      if (it.kind === 'stages') for (const r of it.stages) at.set(r.entry, ch.id);
    }
  }
  if (chapters.some(c => c.id === 'ch-roster')) at.set('roster-app', 'ch-roster');
  for (const t of teams) at.set(t.id, 'ch-teams');
  for (const g of gear.gear) at.set(`gear-${g.code}`, 'ch-wardrobe');
  for (const id of PLAN_IDS) at.set(id, 'ch-plan');
  for (const [id, ch] of Object.entries(extra)) at.set(id, ch);
  return at;
}
