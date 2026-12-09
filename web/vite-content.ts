// 建置時載入 content/（計畫 3.1、D1）：讀 JSON → validateContent → 有任何問題就讓建置失敗 → 組成 SiteData，
// 以虛擬模組 virtual:e7-content 交給網站（web/src/content/load.ts）。網站本身不讀檔、不在執行時驗證。
// 另外把 site.json 的網頁標題、robots 填進 index.html 的 %E7_TITLE%、%E7_ROBOTS%。
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { buildSiteData } from './src/content/sitedata.ts';
import { validateContent, type Assets, type ContentInput } from './src/content/validate.ts';

const ID = 'virtual:e7-content';
const RESOLVED = '\0' + ID;

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' })[c]!);

/** 圖示資料夾（網站實際發布的那份 web/public/assets/icons/） */
export function fsAssets(dir: string): Assets {
  return {
    head(rel) {
      const p = path.join(dir, ...rel.split('/'));
      if (!fs.existsSync(p) || !fs.statSync(p).isFile()) return undefined;
      const fd = fs.openSync(p, 'r');
      try {
        const buf = Buffer.alloc(8);
        return new Uint8Array(buf.subarray(0, fs.readSync(fd, buf, 0, 8, 0)));
      } finally {
        fs.closeSync(fd);
      }
    },
    list(sub) {
      return fs.readdirSync(path.join(dir, ...sub.split('/')));
    },
  };
}

export function readContent(contentDir: string): { input: ContentInput; files: string[] } {
  const files: string[] = [];
  const read = (rel: string): unknown => {
    const p = path.join(contentDir, rel);
    files.push(p);
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  };
  const dir = (rel: string) => fs.readdirSync(path.join(contentDir, rel)).filter(f => f.endsWith('.json'));
  const input: ContentInput = {
    site: read('site.json'),
    chapters: Object.fromEntries(dir('chapters').map(f => [f.slice(0, -5), read(`chapters/${f}`)])),
    entries: read('entries.json'),
    raw: read('raw.json'),
    sources: read('sources.json'),
    aliases: read('aliases.json'),
    heroes: read('heroes.json'),
    derived: read('derived.json'),
    icons: read('icons.json'),
    teams: read('mine/teams.json'),
    gear: read('mine/gear.json'),
    plan: read('mine/plan.json'),
    snapshot: read('mine/snapshot.json'),
    expires: read('mine/expires.json'),
    legacy: read('legacy.json'),
    official: Object.fromEntries(dir('official').map(f => [f, read(`official/${f}`)])),
  };
  return { input, files };
}

export function e7Content(opts: { contentDir: string; iconsDir: string }): Plugin {
  const assets = fsAssets(opts.iconsDir);
  let site: { title: string; robots: string } | undefined;
  return {
    name: 'e7-content',
    resolveId(id) {
      return id === ID ? RESOLVED : undefined;
    },
    load(id) {
      if (id !== RESOLVED) return undefined;
      const { input, files } = readContent(opts.contentDir);
      for (const f of files) this.addWatchFile(f);
      const { content, problems } = validateContent(input, assets);
      if (!content || problems.length) {
        const list = problems.map(p => `  [${p.rule}] ${p.where}：${p.message}`).join('\n');
        this.error(`content/ 檢查沒過（${problems.length} 個問題），建置中止：\n${list || '  （格式錯誤，沒有解析出內容）'}`);
      }
      site = content.site;
      const data = buildSiteData(content, assets);
      return `export default JSON.parse(${JSON.stringify(JSON.stringify(data))});`;
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const s = site ?? (JSON.parse(fs.readFileSync(path.join(opts.contentDir, 'site.json'), 'utf8')) as { title: string; robots: string });
        return html.replace('%E7_TITLE%', esc(s.title)).replace('%E7_ROBOTS%', esc(s.robots));
      },
    },
  };
}

/** 計畫 3.1：程式碼不拆塊。建置產出超過一個 JS 檔就失敗（rolldown 的 manualChunks 曾誤併，動態 import 也會拆塊）。 */
export function singleChunk(): Plugin {
  return {
    name: 'e7-single-chunk',
    apply: 'build',
    generateBundle(_, bundle) {
      const js = Object.values(bundle).filter(f => f.type === 'chunk');
      if (js.length !== 1) this.error(`建置產出 ${js.length} 個 JS 塊（${js.map(f => f.fileName).join('、')}）；計畫 3.1 規定不拆塊`);
    },
  };
}
