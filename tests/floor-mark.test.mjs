// 深淵「你在這」與星軌標示的推導（web/src/guide/floorMark.ts）。
import { describe, expect, test } from 'vitest';
import { FLOOR_GROUPS, abyssNow, bandContains, floorMarks, floorNumber } from '../web/src/guide/floorMark.ts';
import { loadContent } from './content-load.mjs';

describe('深淵樓層標示', () => {
  test('層數從文字讀出來', () => {
    expect(floorNumber('70 層')).toBe(70);
    expect(floorNumber('第101層')).toBe(101);
    expect(floorNumber('異界')).toBeNull();
  });
  test('目前層數取 plan.progress 的「深淵」', () => {
    expect(abyssNow([{ mode: '主線', now: 'EP3 第 8 章' }, { mode: '深淵', now: '70 層' }])).toBe(70);
    expect(abyssNow([{ mode: '主線', now: 'EP3 第 8 章' }])).toBeNull();
  });
  test('分段範圍包含目前層數（含頭尾）', () => {
    expect(bandContains('67–90', 70)).toBe(true);
    expect(bandContains('67–90', 67)).toBe(true);
    expect(bandContains('67–90', 90)).toBe(true);
    expect(bandContains('91–100', 70)).toBe(false);
    expect(bandContains('樓層', 70)).toBe(false);
  });
  test('速查樓層：低於目前的是打過，第一個不低於的是下一關', () => {
    expect(floorMarks([67, 80, 82, null], 70)).toEqual(['past', 'next', undefined, undefined]);
    expect(floorMarks([67, 70, 80], 70)).toEqual(['past', 'next', undefined]);
    expect(floorMarks([101, 102], 70)).toEqual(['next', undefined]);
  });
  test('只標深淵本身的兩個速查群組，挑戰深淵不標；這兩個群組都在深淵章', () => {
    const abyss = loadContent().chapters['ch-abyss'];
    const groups = abyss.items.filter(it => it.kind === 'stages').map(it => it.id);
    expect(groups).toContain('stages-challenge');
    expect(FLOOR_GROUPS.has('stages-challenge')).toBe(false);
    for (const g of FLOOR_GROUPS) expect(groups).toContain(g);
  });
});
