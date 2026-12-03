// 勾選牆的英雄排序與複製文字（D8）：逐位元照舊頁 build/content/roster.js:7-12,61-79，貼給 Claude 時靠開頭那行辨認。
// 排序照舊頁：星級高到低 → 屬性（火水木光暗，ATTRS 的順序）→ 同屬性用 Intl.Collator('zh-Hant-TW') 比名字。
import { ATTRS } from '@/content/derived.ts';
import { ATTR_NAME, HEROES } from '@/content/load.ts';

export const GRADES = [[5, '五星'], [4, '四星'], [3, '三星']] as const;

export interface WallHero {
  code: string;
  name: string;
  en: string;
  grade: number;
  /** heroes.json 的屬性值（fire…dark） */
  attrKey: string;
  /** ATTRS 的索引（舊頁英雄陣列的屬性欄） */
  attr: number;
  /** 名字搜尋比對用：官方名、暱稱、英文名，小寫（roster.js:11） */
  key: string;
}

const coll = new Intl.Collator('zh-Hant-TW');
const ATTR_KEYS: readonly string[] = ATTRS;

/** 勾選牆的 392 隻英雄，照舊頁的順序 */
export const WALL: readonly WallHero[] = HEROES
  .map(h => ({
    code: h.code, name: h.name, en: h.en, grade: h.grade, attrKey: h.attr, attr: ATTR_KEYS.indexOf(h.attr),
    key: (h.name + ' ' + h.nick + ' ' + h.en).toLowerCase(),
  }))
  .sort((a, b) => b.grade - a.grade || a.attr - b.attr || coll.compare(a.name, b.name));

const pad = (n: number) => String(n).padStart(2, '0');
const day = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** 複製的文字。mine：勾了的英雄（WALL 的順序）；now：取當地日期 */
export function copyText(mine: readonly WallHero[], now: Date): string {
  let t = `Epic Seven（第七史詩）原石鑄界（Foundry）伺服器　我的角色（共 ${mine.length} 隻，${day(now)}）\n`;
  for (const [g, label] of GRADES) {
    const hs = mine.filter(h => h.grade === g);
    if (!hs.length) continue;
    t += `\n${label}（${hs.length}）\n`;
    ATTRS.forEach((a, i) => {
      const xs = hs.filter(h => h.attr === i);
      if (xs.length) t += `${ATTR_NAME[a]}：${xs.map(h => `${h.name}（${h.en}）`).join('、')}\n`;
    });
  }
  return t + '\n清單以外的角色我都沒有。請依這份清單，幫我配騎士團戰（攻擊、防守）和競技場的陣容。';
}
