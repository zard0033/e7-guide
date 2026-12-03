// 階段 3 的建置與殼（不開瀏覽器的部分）：
// - 3.1 內容載入：web/vite-content.ts 在建置時驗證 content/，任何問題都讓建置失敗。
// - 3.2 深連結：基準 ids.json 的每個 id 都是合法的 #id，而且對到它所在的章節（web/src/shell/locate.ts）。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import { buildLocator } from '../web/src/shell/locate.ts';
import { e7Content, fsAssets, readContent } from '../web/vite-content.ts';
import { validateContent } from '../web/src/content/validate.ts';
import { ROOT, readBaseline } from './content-load.mjs';

const ICONS = path.join(ROOT, 'web', 'public', 'assets', 'icons');
const CONTENT = path.join(ROOT, 'content');

/** 呼叫外掛的 load 鉤子，this.error 照 Rollup 的行為丟錯 */
function loadVirtual(contentDir) {
  const plugin = e7Content({ contentDir, iconsDir: ICONS });
  const id = plugin.resolveId('virtual:e7-content');
  const ctx = { addWatchFile() {}, error(msg) { throw new Error(msg); } };
  return plugin.load.call(ctx, id);
}

describe('3.1 建置時載入 content/', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'e7-content-'));
  afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

  test('目前的 content/ 通過檢查，產生網站資料', () => {
    const code = loadVirtual(CONTENT);
    expect(code).toMatch(/^export default JSON\.parse\(/);
    const data = JSON.parse(JSON.parse(code.slice('export default JSON.parse('.length, -2)));
    expect(data.chapters.map(c => c.id)).toEqual(JSON.parse(fs.readFileSync(path.join(CONTENT, 'site.json'), 'utf8')).chapters);
    expect(data.heroes).toHaveLength(392);
  });

  test('內容有任何問題（例如白名單以外的行內 HTML），建置失敗並列出問題', () => {
    fs.cpSync(CONTENT, tmp, { recursive: true });
    const file = path.join(tmp, 'chapters', 'ch-faq.json');
    const ch = JSON.parse(fs.readFileSync(file, 'utf8'));
    ch.items[0].body.unshift({ type: 'p', html: '<em>不在白名單</em>' });
    fs.writeFileSync(file, JSON.stringify(ch));
    expect(() => loadVirtual(tmp)).toThrow(/content\/ 檢查沒過.*\[inline-whitelist\]/s);
  });

  test('網站發布的圖示（web/public/assets/icons）和舊流程的 build/assets/icons 相同（遷移期間舊流程仍是正本）', () => {
    const list = dir => fs.readdirSync(dir, { recursive: true }).filter(f => fs.statSync(path.join(dir, f)).isFile()).map(f => f.split(path.sep).join('/')).sort();
    const old = path.join(ROOT, 'build', 'assets', 'icons');
    expect(list(ICONS)).toEqual(list(old));
    for (const f of list(old)) expect(fs.readFileSync(path.join(ICONS, f)).equals(fs.readFileSync(path.join(old, f))), f).toBe(true);
  });
});

describe('3.2 深連結', () => {
  const { content } = validateContent(readContent(CONTENT).input, fsAssets(ICONS));
  const at = buildLocator(content.chapters, content.teams, content.gear);
  test('ids.json 的每個 id 都認得，而且在舊頁同一章', () => {
    // ids.json 依文件順序：章節 id 開頭，後面是它底下的 id
    const sections = new Set(content.chapters.map(c => c.id));
    let cur = null;
    const want = {};
    for (const id of Object.keys(readBaseline('ids.json'))) {
      if (sections.has(id)) cur = id;
      want[id] = cur;
    }
    expect(Object.fromEntries(Object.keys(want).map(id => [id, at.get(id)]))).toEqual(want);
  });
  test('不認得的 id 不算', () => {
    expect(at.get('no-such-id')).toBeUndefined();
  });
});
