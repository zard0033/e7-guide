// 「貼上還原」（web/src/steps/roster/copyFormat.ts）：複製出去的文字貼回來要得回同一組角色；亂貼不會清掉勾選。
import { describe, expect, test } from 'vitest';
import { ATTRS } from '../web/src/content/derived.ts';
import { buildSiteData } from '../web/src/content/sitedata.ts';
import { validateContent } from '../web/src/content/validate.ts';
import { buildWall, copyText, parseCopy } from '../web/src/steps/roster/copyFormat.ts';
import { iconAssets, loadContent } from './content-load.mjs';

const { content } = validateContent(loadContent(), iconAssets);
const wall = buildWall(buildSiteData(content, iconAssets).heroes, ATTRS);
const NAME = { fire: '火', ice: '水', wind: '木', light: '光', dark: '暗', aether: '以太' };
const names = ATTRS.map(a => NAME[a]);
const fmt = mine => copyText(mine, new Date(2026, 11, 7), ATTRS, NAME);
const parse = t => parseCopy(t, wall, names);
/** 每個星級、屬性各挑幾隻，照牆的順序 */
const SOME = wall.filter((_, i) => i % 9 === 0);

describe('貼上還原', () => {
  test('前提：牆上英文名、中文名都不重複（重複的話認不出是哪一隻）', () => {
    expect(new Set(wall.map(h => h.en.toLowerCase())).size).toBe(wall.length);
    expect(new Set(wall.map(h => h.name)).size).toBe(wall.length);
  });
  test('複製出去的文字貼回來，得回同一組代碼；表頭的隻數對得上', () => {
    const r = parse(fmt(SOME));
    expect(new Set(r.codes)).toEqual(new Set(SOME.map(h => h.code)));
    expect(r.codes).toHaveLength(SOME.length);
    expect(r.unknown).toEqual([]);
    expect(r.declared).toBe(SOME.length);
  });
  test('轉貼時被縮排、冒號前多了空白也認得', () => {
    const t = fmt(SOME).split('\n').map(l => (/^(火|水|木|光|暗)：/.test(l) ? '  ' + l.replace('：', ' ：') : l)).join('\n');
    expect(t).toMatch(/^ {2}(火|水|木|光|暗) ：/m);
    expect(new Set(parse(t).codes)).toEqual(new Set(SOME.map(h => h.code)));
  });
  test('聊天軟體轉成半形括號、Windows 換行也認得；表頭和星級行不會被當成角色', () => {
    const t = fmt(SOME).replace(/（/g, '(').replace(/）/g, ')').replace(/\n/g, '\r\n');
    const r = parse(t);
    expect(r.codes).toHaveLength(SOME.length);
    expect(r.unknown).toEqual([]);
  });
  test('認不得的名字列出來，認得的照收；只有中文名也認得', () => {
    const [a, b] = SOME;
    const r = parse(`火：${a.name}（${a.en}）、不存在的角色（Nobody）\n水：${b.name}`);
    expect(r.codes).toEqual([a.code, b.code]);
    expect(r.unknown).toEqual(['不存在的角色（Nobody）']);
    expect(r.declared).toBeNull();
  });
  test('亂貼、空字串：一隻都不認得（介面據此擋下還原，不會清掉勾選）', () => {
    expect(parse('').codes).toEqual([]);
    expect(parse('隨便打的一段字\n五星（3）').codes).toEqual([]);
  });
});
