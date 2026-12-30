// 讀 content/ 給 web/src/content/ 的檢查用（那邊是純 TypeScript，不碰檔案系統）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = path.join(ROOT, 'content');
const ICONS = path.join(ROOT, 'web', 'public', 'assets', 'icons'); // 網站發布的圖示資料夾（正本）

const readJson = rel => JSON.parse(fs.readFileSync(path.join(CONTENT, rel), 'utf8'));
const jsonFiles = dir => fs.readdirSync(path.join(CONTENT, dir)).filter(f => f.endsWith('.json'));

export function loadContent() {
  return {
    site: readJson('site.json'),
    chapters: Object.fromEntries(jsonFiles('chapters').map(f => [f.slice(0, -5), readJson(`chapters/${f}`)])),
    entries: readJson('entries.json'),
    raw: readJson('raw.json'),
    sources: readJson('sources.json'),
    aliases: readJson('aliases.json'),
    heroes: readJson('heroes.json'),
    derived: readJson('derived.json'),
    icons: readJson('icons.json'),
    teams: readJson('mine/teams.json'),
    matchups: readJson('matchups.json'),
    counters: readJson('mine/counters.json'),
    gear: readJson('mine/gear.json'),
    plan: readJson('mine/plan.json'),
    snapshot: readJson('mine/snapshot.json'),
    expires: readJson('mine/expires.json'),
    legacy: readJson('legacy.json'),
    official: Object.fromEntries(jsonFiles('official').map(f => [f, readJson(`official/${f}`)])),
  };
}

/** validate.ts 的 Assets：圖示資料夾裡的檔案 */
export const iconAssets = {
  head(rel) {
    const p = path.join(ICONS, ...rel.split('/'));
    if (!fs.existsSync(p) || !fs.statSync(p).isFile()) return undefined;
    const buf = Buffer.alloc(8);
    const fd = fs.openSync(p, 'r');
    try {
      return new Uint8Array(buf.subarray(0, fs.readSync(fd, buf, 0, 8, 0)));
    } finally {
      fs.closeSync(fd);
    }
  },
  list(dir) {
    return fs.readdirSync(path.join(ICONS, ...dir.split('/')));
  },
};

/** 頁面 textContent 的近似：去標籤、解開舊程式會產生的字元參照，空白照 record-baseline.mjs 正規化 */
export function htmlText(html) {
  return html.replace(/<[^>]*>/g, '')
    .replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&')
    .replace(/[ \t\n\f\r]+/g, ' ').replace(/^ | $/g, '');
}
