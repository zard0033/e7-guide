// 首頁「先搞誰」的排序（web/src/content/priority.ts）。快照用 tests/fixtures/snapshot-a.json（2026-12-09 在遊戲裡看的，fixture A），
// 不讀 content/mine/snapshot.json：之後只改快照，這裡不會跟著壞。攻略內容（plan 的 tier、teams、速查表）讀真的 content/。
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { heroNicknames, rosterHeroes } from '../web/src/content/derived.ts';
import { nameIndex } from '../web/src/content/names.ts';
import { priority, reasons, stagesAhead } from '../web/src/content/priority.ts';
import { validateContent } from '../web/src/content/validate.ts';
import { ROOT, iconAssets, loadContent } from './content-load.mjs';

const input = loadContent();
const roster = rosterHeroes(input.heroes);
const { nicks } = heroNicknames(roster, input.aliases);
const names = nameIndex(roster.map(h => ({ ...h, nick: nicks.get(h.code) ?? '' })), input.aliases);
const chapters = Object.values(input.chapters);
const rank = snapshot => priority({ snapshot, plan: input.plan, teams: input.teams, gear: input.gear, chapters, names });

const A = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'snapshot-a.json'), 'utf8'));
/** fixture B：A 推到深淵 92 層、斐妮補上鞋子和神器 */
const B = structuredClone(A);
B.progress['深淵'].now = '92 層';
B.heroes.c1170.gear.slots.boots = true;
B.heroes.c1170.gear.artifact = true;

describe('往後看哪些關（只算速查表有列的）', () => {
  test('深淵 84 層：67–90 這段不低於 84 的速查關卡＋91–100 全部', () => {
    const floors = stagesAhead(A, chapters, names).filter(s => s.mode === '深淵').map(s => s.pos);
    expect(floors).toEqual([85, 86, 88, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100]);
  });
  test('主線 EP4 第 6 章：EP4 不低於第 6 章的速查關卡＋EP5 全部', () => {
    const keys = stagesAhead(A, chapters, names).filter(s => s.mode === '主線').map(s => s.key);
    expect(keys).toEqual(['4-6-9', '4-7-5', '4-7-10', '4-8-4', '4-8-10', '4-9-6', '4-10-5', '4-10-8', '4-10-10', '5-4-8', '5-7-7', '5-9-3', '5-10-8']);
  });
  test('深淵 92 層：91–100 從 92 起＋101–120 全部', () => {
    const floors = stagesAhead(B, chapters, names).filter(s => s.mode === '深淵').map(s => s.pos);
    expect(floors[0]).toBe(92);
    expect(floors.at(-1)).toBe(120);
    expect(floors).toHaveLength(9 + 20);
  });
});

describe('先搞誰', () => {
  test('速查表的簡稱照 plan 的 alias 對：拉斯、暗槍缺裝時也算得到用到的關卡', () => {
    const C = structuredClone(A);
    C.heroes.c5001.gear.slots.boots = false;
    C.heroes.c4035.gear.slots.ring = false;
    const { rows } = rank(C);
    expect(rows.find(r => r.code === 'c5001').stages.length).toBeGreaterThan(0);
    expect(rows.find(r => r.code === 'c4035').stages.length).toBeGreaterThan(0);
  });
  test('fixture A：斐妮 → 偶像 → 雪花（5 隊、缺 6）→ 暗伊賽麗亞（2 隊、缺 1）→ 旁觀者和英（1 隊、缺 6）', () => {
    const { rows } = rank(A);
    expect(rows.map(r => r.code)).toEqual(['c1170', 'c1067', 'c1176', 'c2024', 'c2128']);
    expect(rows.map(r => [r.teams.length, r.gaps])).toEqual([[0, 2], [0, 3], [5, 6], [2, 1], [1, 6]]);
  });
  test('每一列寫理由、不寫分數：用到的關卡與隊伍、空的格子、速度（有速度目標才寫目標）', () => {
    const { rows } = rank(A);
    expect(reasons(rows[0])).toEqual([
      '關卡：深淵 86、90–96、98–100 層；主線 4-6-9、4-7-5、4-10-5、4-10-10、5-4-8、5-7-7',
      '空的：鞋子、神器；速度 140',
    ]);
    expect(reasons(rows[2])).toEqual([
      '隊伍：騎士團防守二、騎士團進攻三、競技場防守、競技場進攻二、競技場進攻三',
      '空的：武器、頭盔、鎧甲、項鍊、戒指、鞋子；速度 113，目標 120–170',
    ]);
    expect(reasons(rows[3])).toEqual(['隊伍：騎士團進攻一、競技場進攻一', '還沒 Max（5 等）；裝備沒看過']);
    expect(reasons(rows[4])).toEqual([
      '隊伍：競技場防守',
      '空的：武器、頭盔、鎧甲、項鍊、戒指、鞋子；速度 102，目標 150',
    ]);
  });
  test('fixture B：只改快照，斐妮補齊就不再出現，偶像第一', () => {
    const { rows } = rank(B);
    expect(rows.map(r => r.code)).toEqual(['c1067', 'c1176', 'c2024', 'c2128']);
  });
  test('fixture B 換進 content/ 也過得了檢查（不用改其他檔）', () => {
    expect(validateContent({ ...input, snapshot: B }, iconAssets).problems).toEqual([]);
  });
  test('沒看過裝備又沒有已知缺口的不進排序，另外列出；Max 但裝備沒看的也一樣', () => {
    const { rows, unseen } = rank(A);
    expect(unseen).toEqual(['c5110', 'c1087', 'c1079', 'c2188', 'c1153', 'c2185', 'c6037', 'c2165', 'c2126', 'c1168', 'c3124']);
    expect(rows.some(r => unseen.includes(r.code))).toBe(false);
    const noGear = structuredClone(A);
    delete noGear.heroes.c1176.gear;
    const after = rank(noGear);
    expect(after.rows.map(r => r.code)).not.toContain('c1176');
    expect(after.unseen).toContain('c1176');
  });
  test('等級看不清（null）不算缺；不在 plan 的角色不排', () => {
    const s = structuredClone(A);
    s.heroes.c2024.lv = null;
    s.heroes.c1141.gear = { slots: { weapon: false, helmet: false, armor: false, neck: false, ring: false, boots: false }, artifact: false, spd: null, sets: [] };
    const { rows, unseen } = rank(s);
    expect(rows.map(r => r.code)).toEqual(['c1170', 'c1067', 'c1176', 'c2128']);
    expect(unseen).toContain('c2024');
  });
});
