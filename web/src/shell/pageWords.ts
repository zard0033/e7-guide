// 頁首的金色英文大字（方向 F，純裝飾、aria-hidden）。content/ 沒有英文欄位，這裡對照；沒列到的頁不畫大字。
import { HOME_VIEW } from './locate.ts';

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
