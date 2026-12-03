// 第二波的掛載點。各區塊自己建一個模組、export 一個 mount 物件，殼不用改：
//
//   web/src/steps/<名稱>/index.tsx   例：steps/roster、steps/teams、steps/gear
//   web/src/plan/index.tsx
//   web/src/search/index.tsx
//
//   import type { MountModule } from '@/shell/mounts.ts';
//   export const mount: MountModule = { steps: { 'ch-teams': TeamsStep } };
//
// 用 eager glob 收集：編譯成一般的靜態 import，不拆塊（計畫 3.1）。沒有任何模組時，對應的位置什麼都不畫。
import type { ComponentType } from 'react';
import type { StepId } from './locate.ts';

export interface StepMountProps {
  /** ≥1100px 三欄並排 */
  wide: boolean;
  /** 這一步是目前的步驟（窄螢幕只畫目前這步；寬螢幕三步都畫） */
  active: boolean;
}

export interface SearchMountProps {
  open: boolean;
  onOpenChange(open: boolean): void;
}

export interface MountModule {
  /**
   * 三步的內容。殼會畫 <section id="ch-roster|ch-teams|ch-wardrobe" class="chapter step">，元件畫在裡面，
   * 包含那一章的條目（例如 my-teams、roster；可以用 web/src/guide 的 <Article>）與 #team-…、#gear-… 這些元素。
   */
  steps?: Partial<Record<StepId, ComponentType<StepMountProps>>>;
  /** 攻略模式的章節內容。殼畫章節標題與開頭說明，元件畫在後面（養成順序 ch-plan 的 plan-* 條目） */
  chapters?: Record<string, ComponentType>;
  /** 搜尋面板。殼負責頂列的搜尋鈕與「/」快捷鍵（輸入中不搶鍵），面板開關由殼管 */
  search?: ComponentType<SearchMountProps>;
  /** content/ 推不出來的元素 id → 所在章節 id，讓 #id 深連結認得（web/src/shell/locate.ts） */
  ids?: Record<string, string>;
  /** 首頁「現在」（view HOME_VIEW）。整頁自己畫，含導覽；onSearch 開搜尋面板 */
  home?: ComponentType<{ onSearch?: (() => void) | undefined }>;
}

const found = import.meta.glob<MountModule>(['../steps/*/index.tsx', '../plan/index.tsx', '../search/index.tsx', '../home/index.tsx'], { eager: true, import: 'mount' });

const mods = Object.values(found);
const searches = mods.flatMap(m => (m.search ? [m.search] : []));
if (searches.length > 1) throw new Error('有兩個模組都登記了搜尋面板');

export const STEP_MOUNTS: Partial<Record<StepId, ComponentType<StepMountProps>>> = Object.assign({}, ...mods.map(m => m.steps));
export const CHAPTER_MOUNTS: Record<string, ComponentType> = Object.assign({}, ...mods.map(m => m.chapters));
/** 沒有搜尋模組時是 undefined，頂列就不放搜尋鈕 */
export const SEARCH_MOUNT: ComponentType<SearchMountProps> | undefined = searches[0];
export const EXTRA_IDS: Record<string, string> = Object.assign({}, ...mods.map(m => m.ids));
export const HOME_MOUNT: MountModule['home'] = mods.find(m => m.home)?.home;
