// 勾選牆的英雄與複製文字（D8）：格式與解析在 copyFormat.ts（純函式，有單元測試），這裡接上網站的資料。
import { ATTRS } from '@/content/derived.ts';
import { ATTR_NAME, HEROES } from '@/content/load.ts';
import { buildWall, copyText as format, parseCopy as parse, type Parsed, type WallHero } from './copyFormat.ts';

export { GRADES, type Parsed, type WallHero } from './copyFormat.ts';

/** 勾選牆的 392 隻英雄，照舊頁的順序 */
export const WALL: readonly WallHero[] = buildWall(HEROES, ATTRS);

/** 複製的文字。mine：勾了的英雄（WALL 的順序）；now：取當地日期 */
export const copyText = (mine: readonly WallHero[], now: Date): string => format(mine, now, ATTRS, ATTR_NAME);

/** 解析貼上的複製文字（貼上還原） */
export const parseCopy = (text: string): Parsed => parse(text, WALL, ATTRS.map(a => ATTR_NAME[a]!));
