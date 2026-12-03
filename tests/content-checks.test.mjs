// 2.3：content/ 的格式與規則檢查（web/src/content/validate.ts），取代舊建置的中止條件。一條規則一個測試。
import { describe, expect, test } from 'vitest';
import { fixed0, pyLen, strip } from '../web/src/content/py.ts';
import { scanInline } from '../web/src/content/inline.ts';
import { RULES, elementIds, validateContent } from '../web/src/content/validate.ts';
import { iconAssets, loadContent, readBaseline } from './content-load.mjs';

const { content, problems } = validateContent(loadContent(), iconAssets);
const ALWAYS_RUN = new Set(['schema', 'inline-whitelist']); // 格式或白名單沒過時，其他規則不會跑

test.each(Object.keys(RULES))('%s', rule => {
  if (!ALWAYS_RUN.has(rule)) expect(content, '格式或白名單沒過（看 schema、inline-whitelist），這條規則沒有跑').toBeDefined();
  const found = problems.filter(p => p.rule === rule).map(p => `${p.where}：${p.message}`);
  expect(found, RULES[rule]).toEqual([]);
});

describe('規則抓得到錯', () => {
  test('set-icons：配裝的套裝名打錯（破滅→破壞）會報出來', () => {
    const input = loadContent();
    const gear = structuredClone(input.gear);
    const sets = gear.gear.find(g => g.code === 'c1176').builds[0].sets[0][1];
    sets[sets.indexOf('破滅')] = '破壞';
    const found = validateContent({ ...input, gear }, iconAssets).problems.filter(p => p.rule === 'set-icons');
    expect(found.map(p => p.message)).toEqual(['這些套裝在 icons.json 沒有圖示：破壞']);
  });
  test('set-icons：亞服統計的套裝名（帶「套裝」）打錯也會報出來', () => {
    const input = loadContent();
    const official = structuredClone(input.official);
    official['eq_c1176.json'].value.guide_list[0].equip_name = '破壞套裝';
    const found = validateContent({ ...input, official }, iconAssets).problems.filter(p => p.rule === 'set-icons');
    expect(found.map(p => `${p.where}：${p.message}`)).toEqual(['official/eq_c1176.json：這些套裝在 icons.json 沒有圖示：破壞']);
  });
  test('set-icons：刷裝表的套裝名打錯也會報出來', () => {
    const input = loadContent();
    const plan = structuredClone(input.plan);
    plan.farm[0].sets[0] = '速度速度';
    const found = validateContent({ ...input, plan }, iconAssets).problems.filter(p => p.rule === 'set-icons');
    expect(found.map(p => `${p.where}：${p.message}`)).toEqual(['mine/plan.json farm：這些套裝在 icons.json 沒有圖示：速度速度']);
  });
  test('set-icons：原型鏈上的名字（toString）不算有圖示', () => {
    const input = loadContent();
    const plan = structuredClone(input.plan);
    plan.farm[0].sets[0] = 'toString';
    const found = validateContent({ ...input, plan }, iconAssets).problems.filter(p => p.rule === 'set-icons');
    expect(found.map(p => p.message)).toEqual(['這些套裝在 icons.json 沒有圖示：toString']);
  });
});

describe('檢查真的有跑到全部內容', () => {
  test('167 個原條目、343 段引文、89 列速查都在', () => {
    expect(content.entries.entries).toHaveLength(167);
    expect(content.entries.entries.flatMap(e => e.quotes)).toHaveLength(343);
    const rows = content.chapters.flatMap(ch => ch.items.flatMap(it => (it.kind === 'stages' ? it.stages : [])));
    expect(rows).toHaveLength(89);
  });
  test('元素 id 和基準 ids.json 相同（ids.json 不收角色勾選牆 #roster-app）', () => {
    const { ids, dups } = elementIds(content);
    expect(dups).toEqual([]);
    expect([...ids].filter(id => id !== 'roster-app').sort()).toEqual(Object.keys(readBaseline('ids.json')).sort());
  });
});

describe('Python 相容的小工具', () => {
  test('fixed0 照 Python 四捨六入五成雙', () => {
    expect([44.5, 45.5, 0.5, 63.82, 61.0, 28.49].map(fixed0)).toEqual(['44', '46', '0', '64', '61', '28']);
  });
  test('strip 的空白範圍同 Python（不含 \\ufeff，含 \\x1c、\\u3000）', () => {
    expect(strip('　\x1c 暗槍 ﻿')).toBe('暗槍 ﻿');
  });
  test('pyLen 算 code point', () => {
    expect(pyLen('😀暗槍')).toBe(3);
  });
  test('白名單：四條規則加 &gt; 可以，其他擋下', () => {
    expect(scanInline('<strong>a</strong><br><a href="#x">b</a><span class="team"><span>暗槍</span></span> &gt;')).toMatchObject({ ok: true, hrefs: ['x'] });
    for (const bad of ['<em>a</em>', '<a href="https://x">a</a>', '&amp;', 'a > b', '<strong class="x">a</strong>', '<span class="team">a</span>']) {
      expect(scanInline(bad).ok, bad).toBe(false);
    }
  });
});
