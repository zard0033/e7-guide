// 建置時載入 content/（計畫 3.1、D1）：讀 JSON → validateContent → 有任何問題就讓建置失敗 → 組成 SiteData。
// SiteData 不進 JS：build 時輸出成 assets/content-<hash>.json，虛擬模組 virtual:e7-content 只給這個檔名，
// web/src/content/load.ts 用 top-level await 抓回來（內容和程式分開快取；index.html 先 preload，不必等 JS 跑起來才開始抓）。
// dev 時改由 middleware 每次請求重新組一份（檔名帶 hash 當版本，content/ 一改就整頁重新載入）。網站本身不在執行時驗證。
// 另外把 site.json 的網頁標題、robots 填進 index.html 的 %E7_TITLE%、%E7_ROBOTS%。
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';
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
    matchups: read('matchups.json'),
    counters: read('mine/counters.json'),
    gear: read('mine/gear.json'),
    plan: read('mine/plan.json'),
    snapshot: read('mine/snapshot.json'),
    expires: read('mine/expires.json'),
    legacy: read('legacy.json'),
    official: Object.fromEntries(dir('official').map(f => [f, read(`official/${f}`)])),
  };
  return { input, files };
}

/** 組好的網站資料：JSON 字串與它的檔名（hash 取自內容，內容沒變檔名就不變） */
interface Built { json: string; file: string; site: { title: string; robots: string } }

/** dev 時 middleware 回應的路徑（相對於 base）；?v= 是內容 hash */
export const DEV_FILE = '__e7-content.json';

export function e7Content(opts: { contentDir: string; iconsDir: string }): Plugin {
  const assets = fsAssets(opts.iconsDir);
  let command: ResolvedConfig['command'] = 'serve';
  let base = '/';
  /** build 只組一次：index.html（preload）和虛擬模組要同一個檔名 */
  let once: Built | undefined;
  /** 上一次讀到的 content/ 檔案（驗證失敗也要 watch，改好才會重新載入） */
  let watched: string[] = [];

  /** 讀、驗證、組資料；有問題就丟錯（建置失敗、dev 顯示錯誤畫面） */
  function build(): Built {
    const { input, files } = readContent(opts.contentDir);
    watched = files;
    const { content, problems } = validateContent(input, assets);
    if (!content || problems.length) {
      const list = problems.map(p => `  [${p.rule}] ${p.where}：${p.message}`).join('\n');
      throw new Error(`content/ 檢查沒過（${problems.length} 個問題），建置中止：\n${list || '  （格式錯誤，沒有解析出內容）'}`);
    }
    const json = JSON.stringify(buildSiteData(content, assets));
    const hash = createHash('sha256').update(json).digest('hex').slice(0, 10);
    const file = command === 'build' ? `assets/content-${hash}.json` : `${DEV_FILE}?v=${hash}`;
    return { json, file, site: content.site };
  }
  const built = () => (command === 'build' ? (once ??= build()) : build());

  return {
    name: 'e7-content',
    configResolved(config) {
      command = config.command;
      base = config.base;
    },
    buildStart() {
      once = undefined; // vite build --watch 每次重建都重讀 content/
    },
    resolveId(id) {
      return id === ID ? RESOLVED : undefined;
    },
    load(id) {
      if (id !== RESOLVED) return undefined;
      let b: Built;
      try {
        b = built();
      } catch (e) {
        return this.error((e as Error).message);
      } finally {
        for (const f of watched) this.addWatchFile(f);
      }
      if (command === 'build') this.emitFile({ type: 'asset', fileName: b.file, source: b.json });
      return `export default ${JSON.stringify(b.file)};`;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith(base + DEV_FILE)) return next();
        try {
          const b = build();
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(b.json);
        } catch (e) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end((e as Error).message);
        }
      });
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const b = command === 'build' ? built() : undefined;
        const s = b?.site ?? (JSON.parse(fs.readFileSync(path.join(opts.contentDir, 'site.json'), 'utf8')) as { title: string; robots: string });
        const out = html.replace('%E7_TITLE%', esc(s.title)).replace('%E7_ROBOTS%', esc(s.robots));
        if (!b) return out;
        // fetch() 預設 credentials 是 same-origin，對應 crossorigin（anonymous）；不一致的話 preload 會白抓一次
        return { html: out, tags: [{ tag: 'link', attrs: { rel: 'preload', href: base + b.file, as: 'fetch', crossorigin: '' }, injectTo: 'head' }] };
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
