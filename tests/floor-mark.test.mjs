// 章節「你在這」與星軌標示的推導（web/src/guide/floorMark.ts），以及它和真的 content/ 對得上。
import { describe, expect, test } from 'vitest';
import { floorNumber, storyPos } from '../web/src/content/progress.ts';
import { TRACK_DEFS, bandContains, stagePos, trackMarks } from '../web/src/guide/floorMark.ts';
import { loadContent } from './content-load.mjs';

describe('進度與關卡代碼的讀法', () => {
  test('深淵層數', () => {
    expect(floorNumber('70 層')).toBe(70);
    expect(floorNumber('第101層')).toBe(101);
    expect(floorNumber('異界')).toBeNull();
  });
  test('主線進度與關卡代碼都換成 Episode×100＋章', () => {
    expect(storyPos('EP3 第 8 章')).toBe(308);
    expect(storyPos('EP10 第 2 章')).toBe(1002);
    expect(storyPos('70 層')).toBeNull();
    expect(stagePos('3-8-7')).toBe(308);
    expect(stagePos('3-10-10')).toBe(310);
    expect(stagePos('3-2')).toBe(302);
    expect(stagePos('挑戰1')).toBeNull();
  });
  test('分段範圍包含目前層數（含頭尾）', () => {
    expect(bandContains('67–90', 70)).toBe(true);
    expect(bandContains('67–90', 67)).toBe(true);
    expect(bandContains('67–90', 90)).toBe(true);
    expect(bandContains('91–100', 70)).toBe(false);
    expect(bandContains('樓層', 70)).toBe(false);
  });
});

describe('星軌：整章一起標', () => {
  test('低於目前的是打過，整章第一個不低於的是下一關', () => {
    expect(trackMarks([[67, 80, 82, null]], 70)).toEqual([['past', 'next', undefined, undefined]]);
    expect(trackMarks([[67, 70, 80]], 70)).toEqual([['past', 'next', undefined]]);
  });
  test('下一關整章只有一個：後面的群組不再發光，同一章的幾關也只標第一關', () => {
    expect(trackMarks([[67, 80], [101, 102]], 70)).toEqual([['past', 'next'], [undefined, undefined]]);
    expect(trackMarks([[304, 304, 306]], 304)).toEqual([['next', undefined, undefined]]);
  });
});

describe('和 content/ 對得上（對不上時頁面會默默不標，所以在部署前擋下）', () => {
  const c = loadContent();
  for (const [chId, d] of Object.entries(TRACK_DEFS)) {
    test(`${chId}：plan.progress 的「${d.mode}」讀得出進度，群組都在章裡、關卡代碼都讀得懂`, () => {
      const p = c.plan.progress.find(x => x.mode === d.mode);
      expect(p, `plan.progress 沒有「${d.mode}」`).toBeTruthy();
      expect(d.now(p.now), `讀不出「${p.now}」`).not.toBeNull();
      const stages = c.chapters[chId].items.filter(it => it.kind === 'stages');
      for (const g of d.groups) {
        const it = stages.find(s => s.id === g);
        expect(it, `${chId} 沒有速查群組 ${g}`).toBeTruthy();
        for (const r of it.stages) expect(d.pos(r.key), `${g} 的「${r.key}」讀不懂`).not.toBeNull();
      }
    });
  }
  test('只有挑戰深淵、外傳不標', () => {
    const marked = new Set(Object.values(TRACK_DEFS).flatMap(d => d.groups));
    const unmarked = Object.keys(TRACK_DEFS).flatMap(id => c.chapters[id].items.filter(it => it.kind === 'stages' && !marked.has(it.id)).map(it => it.id));
    expect(unmarked.sort()).toEqual(['stages-challenge', 'stages-kayron']);
  });
  test('深淵分段總表（表頭「樓層」）有一段包含目前層數', () => {
    const now = TRACK_DEFS['ch-abyss'].now(c.plan.progress.find(x => x.mode === '深淵').now);
    const tables = [];
    const walk = x => {
      if (Array.isArray(x)) x.forEach(walk);
      else if (x && typeof x === 'object') {
        if (x.type === 'table' && x.head?.[0] === '樓層') tables.push(x);
        Object.values(x).forEach(walk);
      }
    };
    walk(c.chapters['ch-abyss']);
    expect(tables).toHaveLength(1);
    expect(tables[0].rows.filter(r => typeof r[0] === 'string' && bandContains(r[0], now))).toHaveLength(1);
  });
});
