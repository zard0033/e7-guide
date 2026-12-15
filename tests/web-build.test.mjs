// 階段 3 的建置與殼（不開瀏覽器的部分）：
// - 3.1 內容載入：web/vite-content.ts 在建置時驗證 content/，任何問題都讓建置失敗；網站資料輸出成另一個 JSON 檔。
// - 3.2 深連結：content/ 推得出的每個 id 都對到它所在的章節（web/src/shell/locate.ts）。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import { buildLocator } from '../web/src/shell/locate.ts';
import { e7Content, fsAssets, readContent } from '../web/vite-content.ts';
import { elementIds, validateContent } from '../web/src/content/validate.ts';
import { ROOT } from './content-load.mjs';

const ICONS = path.join(ROOT, 'web', 'public', 'assets', 'icons');
const CONTENT = path.join(ROOT, 'content');

/** 照 build 呼叫外掛的 load 鉤子：this.error 照 Rollup 的行為丟錯，emitFile 收下輸出的檔 */
function loadVirtual(contentDir, plugin = buildPlugin(contentDir)) {
  const id = plugin.resolveId('virtual:e7-content');
  const emitted = [];
  const ctx = { addWatchFile() {}, emitFile(f) { emitted.push(f); }, error(msg) { throw new Error(msg); } };
  return { code: plugin.load.call(ctx, id), emitted, plugin };
}
function buildPlugin(contentDir) {
  const plugin = e7Content({ contentDir, iconsDir: ICONS });
  plugin.configResolved({ command: 'build', base: '/e7-guide/' });
  return plugin;
}

describe('3.1 建置時載入 content/', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'e7-content-'));
  afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

  test('目前的 content/ 通過檢查，網站資料輸出成 assets/content-<hash>.json，虛擬模組只給檔名', () => {
    const { code, emitted } = loadVirtual(CONTENT);
    expect(emitted).toHaveLength(1);
    const [f] = emitted;
    expect(f.type).toBe('asset');
    expect(f.fileName).toMatch(/^assets\/content-[0-9a-f]{10}\.json$/);
    expect(code).toBe(`export default ${JSON.stringify(f.fileName)};`);
    const data = JSON.parse(f.source);
    expect(data.chapters.map(c => c.id)).toEqual(JSON.parse(fs.readFileSync(path.join(CONTENT, 'site.json'), 'utf8')).chapters);
    expect(data.heroes.length).toBeGreaterThan(0);
  });

  test('檔名跟著內容走：同樣的內容同一個檔名（快取才用得上）', () => {
    expect(loadVirtual(CONTENT).emitted[0].fileName).toBe(loadVirtual(CONTENT).emitted[0].fileName);
  });

  test('index.html 的 preload 指到同一個檔（base＋檔名），crossorigin 對上 fetch 的預設', () => {
    const { emitted, plugin } = loadVirtual(CONTENT);
    const out = plugin.transformIndexHtml.handler('<title>%E7_TITLE%</title><meta content="%E7_ROBOTS%">');
    expect(out.html).not.toMatch(/%E7_/);
    expect(out.tags).toEqual([{ tag: 'link', attrs: { rel: 'preload', href: '/e7-guide/' + emitted[0].fileName, as: 'fetch', crossorigin: '' }, injectTo: 'head' }]);
  });

  test('vite build --watch：重建時重讀 content/，內容改了檔名就跟著換', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e7-watch-'));
    try {
      fs.cpSync(CONTENT, dir, { recursive: true });
      const plugin = buildPlugin(dir);
      const first = loadVirtual(dir, plugin).emitted[0].fileName;
      const file = path.join(dir, 'chapters', 'ch-faq.json');
      const ch = JSON.parse(fs.readFileSync(file, 'utf8'));
      ch.items[0].title += '（改）';
      fs.writeFileSync(file, JSON.stringify(ch));
      plugin.buildStart();
      expect(loadVirtual(dir, plugin).emitted[0].fileName).not.toBe(first);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('內容有任何問題（例如白名單以外的行內 HTML），建置失敗並列出問題', () => {
    fs.cpSync(CONTENT, tmp, { recursive: true });
    const file = path.join(tmp, 'chapters', 'ch-faq.json');
    const ch = JSON.parse(fs.readFileSync(file, 'utf8'));
    ch.items[0].body.unshift({ type: 'p', html: '<em>不在白名單</em>' });
    fs.writeFileSync(file, JSON.stringify(ch));
    expect(() => loadVirtual(tmp)).toThrow(/content\/ 檢查沒過.*\[inline-whitelist\]/s);
  });
});

describe('3.2 深連結', () => {
  const { content } = validateContent(readContent(CONTENT).input, fsAssets(ICONS));
  const at = buildLocator(content.chapters, content.teams, content.gear);
  test('網站認得的 id（buildLocator）和內容檢查列出的元素 id（validate.ts 的 elementIds）是同一組：A1 逐一開的就是全部', () => {
    expect([...at.keys()].sort()).toEqual([...elementIds(content).ids].sort());
  });
  test('每個章節與條目 id 都對到自己所在的章節', () => {
    for (const ch of content.chapters) {
      expect(at.get(ch.id)).toBe(ch.id);
      for (const it of ch.items) expect(at.get(it.id), it.id).toBe(ch.id);
    }
  });
  test('不認得的 id 不算', () => {
    expect(at.get('no-such-id')).toBeUndefined();
  });
});
