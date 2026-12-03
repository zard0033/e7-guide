// 階段 3 的建置與殼（不開瀏覽器的部分）：
// - 3.1 內容載入：web/vite-content.ts 在建置時驗證 content/，任何問題都讓建置失敗。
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
    expect(data.heroes.length).toBeGreaterThan(0);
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
