// 外框手寫的章節對照表（content/ 沒有這些欄位）：頁首的金色英文大字、左側導覽的分組。
// 每個 id 都要在 content/ 裡、每一章都要有分組，由 tests/page-tables.test.mjs 擋下寫錯。
import { HOME_VIEW } from './locate.ts';

/** 頁首的金色英文大字（方向 F，純裝飾、aria-hidden） */
export const PAGE_WORD: Readonly<Record<string, string>> = {
  [HOME_VIEW]: 'NOW',
  'ch-overview': 'OVERVIEW',
  'ch-start': 'BEFORE',
  'core-team': 'CORE',
  'ch-day1': 'DAY ONE',
  'ch-guide': 'GUIDE',
  'ch-story': 'STORY',
  'ch-abyss': 'ABYSS',
  'ch-modes': 'MODES',
  'ch-res': 'SUMMON',
  'ch-daily': 'DAILY',
  'ch-gear': 'GEAR',
  'ch-pvp': 'PVP',
  'ch-faq': 'FAQ',
  'ch-teams': 'TEAMS',
  'ch-plan': 'PLAN',
  'ch-wardrobe': 'WARDROBE',
  'ch-roster': 'ROSTER',
  glossary: 'GLOSSARY',
};

/** 左側導覽的分組：「我的」在前（就是 content 裡 group: 'me' 的章），章節依推進／日常與資源／對戰／入門 */
export const RAIL_GROUPS: readonly { label: string; ids: readonly string[] }[] = [
  { label: '我的', ids: ['ch-teams', 'ch-roster', 'ch-wardrobe', 'ch-plan'] },
  { label: '推進', ids: ['ch-story', 'ch-abyss', 'ch-modes', 'ch-day1', 'ch-guide'] },
  { label: '日常與資源', ids: ['ch-daily', 'ch-res', 'ch-gear'] },
  { label: '對戰', ids: ['ch-pvp'] },
  { label: '入門', ids: ['ch-overview', 'ch-start', 'core-team', 'ch-faq', 'glossary'] },
];
