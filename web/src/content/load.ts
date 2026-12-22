// 網站取用內容的唯一入口。資料在建置時由 web/vite-content.ts 讀 content/、驗證、組成 SiteData（sitedata.ts），
// 存成另一個 JSON 檔；這裡用 top-level await 抓回來，import 這支的模組都等它抓完才執行，所以下面照舊是同步的查表。
// 不再驗證（建置時驗過了）。抓不到（斷線、重新部署後舊檔名 404）時網站畫不出來：把原因寫進 #root 再丟錯，
// 畫面不會只剩一片空白、錯誤只在 console。
import file from 'virtual:e7-content';
import type { Chapter, Item } from './schema.ts';
import type { SiteData, SiteEntry, SiteHero } from './sitedata.ts';

/** 載入失敗：訊息寫進 #root（React 還沒掛上，那裡是空的），回傳要丟的錯 */
function fail(msg: string, cause?: unknown): Error {
  const root = document.getElementById('root');
  if (root) root.textContent = `${msg}。重新整理再試一次。`;
  return new Error(msg, { cause });
}

async function fetchData(): Promise<SiteData> {
  const url = import.meta.env.BASE_URL + file;
  let res: Response;
  try {
    res = await fetch(url);
  } catch (e) {
    throw fail(`攻略內容載入失敗：連不上 ${url}`, e);
  }
  if (!res.ok) throw fail(`攻略內容載入失敗：${url} 回 ${res.status}`);
  try {
    return (await res.json()) as SiteData;
  } catch (e) {
    throw fail(`攻略內容載入失敗：${url} 不是完整的 JSON`, e);
  }
}

const data = await fetchData();
export const DATA = data;
export const SITE = data.site;
export const CHAPTERS: readonly Chapter[] = data.chapters;
export const CHAPTER = new Map(data.chapters.map(c => [c.id, c]));
export const ENTRY = new Map<string, SiteEntry>(data.entries.map(e => [e.id, e]));
export const RAW = new Map(data.raw.map(r => [r.id, r]));
/** 勾選牆的 394 隻英雄，照 heroes.json 的順序 */
export const HEROES: readonly SiteHero[] = data.heroes;
export const HERO = new Map(data.heroes.map(h => [h.code, h]));
/** 有配裝段落（#gear-<代碼>）的角色：只有這些角色可點（DESIGN.md「可點／不可點」） */
export const GEAR_CODES: ReadonlySet<string> = new Set(data.gear.gear.map(g => g.code));
const SMALL_AV = new Set(data.avatars.small);
const BIG_AV = new Set(data.avatars.big);

export const ATTR_NAME: Record<string, string> = { fire: '火', ice: '水', wind: '木', light: '光', dark: '暗', aether: '以太' };

/** 圖示資料夾（web/public/assets/icons/）裡的檔案網址；D6：一律從 BASE_URL 組 */
export const icon = (rel: string) => `${import.meta.env.BASE_URL}assets/icons/${rel}`;
/** 小頭像；沒有圖回傳 null */
export const avatarSrc = (code: string): string | null => (SMALL_AV.has(code) ? icon(`webp/${code}.webp`) : null);
/** 大頭像（陣容成員與配裝角色），沒有就退回小頭像 */
export const bigAvatarSrc = (code: string): string | null => (BIG_AV.has(code) ? icon(`w112/${code}.webp`) : avatarSrc(code));

/** 每章的條目（文章與關卡速查群組） */
export const itemsOf = (chapterId: string): readonly Item[] => CHAPTER.get(chapterId)?.items ?? [];
