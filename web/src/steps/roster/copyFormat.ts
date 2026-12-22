// 複製文字的格式與「貼上還原」的解析（純函式、只用相對 import，單元測試直接載入；網站用 copy.ts 包好的版本）。
// 複製格式逐位元照舊頁 build/content/roster.js:61-79（D8），貼給 Claude 時靠開頭那行辨認：
//   表頭「…我的角色（共 N 隻，YYYY-MM-DD）」→ 每個星級一段「五星（12）」→ 每個屬性一行「火：名字（English）、…」→ 結語。
// 還原只讀屬性行；聊天軟體常把全形括號換成半形，兩種都收。

export const GRADES = [[5, '五星'], [4, '四星'], [3, '三星']] as const;

export interface WallHero {
  code: string;
  name: string;
  en: string;
  grade: number;
  /** heroes.json 的屬性值（fire…aether） */
  attrKey: string;
  /** attrs 的索引（舊頁英雄陣列的屬性欄） */
  attr: number;
  /** 名字搜尋比對用：官方名、暱稱、英文名，小寫（roster.js:11） */
  key: string;
}

interface HeroLike { code: string; name: string; nick: string; en: string; grade: number; attr: string }

/** 勾選牆的英雄，照舊頁的順序：星級高到低 → 屬性（attrs 的順序）→ 同屬性用 Intl.Collator('zh-Hant-TW') 比名字 */
export function buildWall(heroes: readonly HeroLike[], attrs: readonly string[]): WallHero[] {
  const coll = new Intl.Collator('zh-Hant-TW');
  return heroes
    .map(h => ({
      code: h.code, name: h.name, en: h.en, grade: h.grade, attrKey: h.attr, attr: attrs.indexOf(h.attr),
      key: (h.name + ' ' + h.nick + ' ' + h.en).toLowerCase(),
    }))
    .sort((a, b) => b.grade - a.grade || a.attr - b.attr || coll.compare(a.name, b.name));
}

const pad = (n: number) => String(n).padStart(2, '0');
const day = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** 複製的文字。mine：勾了的英雄（牆的順序）；now：取當地日期；attrName：屬性值 → 中文（火水木光暗、以太） */
export function copyText(mine: readonly WallHero[], now: Date, attrs: readonly string[], attrName: Readonly<Record<string, string>>): string {
  let t = `Epic Seven（第七史詩）原石鑄界（Foundry）伺服器　我的角色（共 ${mine.length} 隻，${day(now)}）\n`;
  for (const [g, label] of GRADES) {
    const hs = mine.filter(h => h.grade === g);
    if (!hs.length) continue;
    t += `\n${label}（${hs.length}）\n`;
    attrs.forEach((a, i) => {
      const xs = hs.filter(h => h.attr === i);
      if (xs.length) t += `${attrName[a]}：${xs.map(h => `${h.name}（${h.en}）`).join('、')}\n`;
    });
  }
  return t + '\n清單以外的角色我都沒有。請依這份清單，幫我配騎士團戰（攻擊、防守）和競技場的陣容。';
}

export interface Parsed {
  /** 認得的角色代碼，照貼上的順序、不重複 */
  codes: string[];
  /** 屬性行裡認不得的那幾筆（原文） */
  unknown: string[];
  /** 表頭寫的「共 N 隻」；沒有表頭是 null */
  declared: number | null;
}

/** 解析貼上的複製文字。英文名先對（大小寫不拘），對不到再用中文名 */
export function parseCopy(text: string, wall: readonly WallHero[], attrNames: readonly string[]): Parsed {
  const byEn = new Map(wall.map(h => [h.en.trim().toLowerCase(), h.code]));
  const byName = new Map(wall.map(h => [h.name.trim(), h.code]));
  const t = text.replace(/\r/g, '').replace(/\(/g, '（').replace(/\)/g, '）');
  const head = /共\s*(\d+)\s*隻/.exec(t);
  const attrLine = new RegExp(String.raw`^\s*(?:${attrNames.join('|')})\s*[：:]\s*(.*)$`);
  const codes: string[] = [];
  const unknown: string[] = [];
  for (const line of t.split('\n')) {
    const m = attrLine.exec(line);
    if (!m) continue;
    for (const raw of m[1]!.split(/[、，,]/)) {
      const item = raw.trim();
      if (!item) continue;
      const p = /^(.+)（([^（）]+)）$/.exec(item);
      const code = (p && byEn.get(p[2]!.trim().toLowerCase())) ?? byName.get((p ? p[1]! : item).trim());
      if (code) {
        if (!codes.includes(code)) codes.push(code);
      } else unknown.push(item);
    }
  }
  return { codes, unknown, declared: head ? Number(head[1]) : null };
}
