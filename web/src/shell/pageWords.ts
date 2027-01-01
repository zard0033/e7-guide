// 外框手寫的章節對照表（content/ 沒有這些欄位）：頁首的金色英文大字、左側導覽的分組。
// 每個 id 都要在 content/ 裡、每一章都要有分組，由 tests/page-tables.test.mjs 擋下寫錯。
import { HOME_VIEW } from './locate.ts';

/** 頁首的金色英文大字（方向 F，純裝飾、aria-hidden） */
export const PAGE_WORD: Readonly<Record<string, string>> = {
  [HOME_VIEW]: 'NOW',
  'core-team': 'CORE',
  'ch-story': 'STORY',
  'ch-abyss': 'ABYSS',
  'ch-modes': 'MODES',
  'ch-res': 'SUMMON',
  'ch-daily': 'DAILY',
  'ch-gear': 'GEAR',
  'ch-pvp': 'PVP',
  'ch-matchup': 'VERSUS',
  'ch-faq': 'FAQ',
  'ch-teams': 'TEAMS',
  'ch-priority': 'PRIORITY',
  'ch-plan': 'PLAN',
  'ch-wardrobe': 'WARDROBE',
  'ch-roster': 'ROSTER',
  glossary: 'GLOSSARY',
};

/** 左側導覽的分組（2027-01-01 精簡）：照什麼時候會打開分，不照內容種類；fold 的那組收成一行，放偶爾才查的 */
export const RAIL_GROUPS: readonly { label: string; ids: readonly string[]; fold?: true }[] = [
  { label: '對戰', ids: ['ch-matchup', 'ch-teams', 'ch-pvp'] },
  { label: '練角配裝', ids: ['ch-plan', 'ch-priority', 'ch-wardrobe'] },
  { label: '推關與日常', ids: ['ch-abyss', 'ch-modes', 'ch-story', 'ch-daily'] },
  { label: '查資料', ids: ['ch-roster', 'core-team', 'ch-gear', 'ch-res', 'ch-faq', 'glossary'], fold: true },
];
