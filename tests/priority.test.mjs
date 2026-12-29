// 首頁「誰還有空格」的排序（web/src/content/priority.ts）。快照用 tests/fixtures/snapshot-a.json（2026-12-09 在遊戲裡看的，fixture A），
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
// 速查表只留還沒打的關卡（EP5 第 9 章、深淵 101 層起），進度換到看得到關卡的位置
A.progress['深淵'].now = '101 層';
A.progress['主線'].now = 'EP5 第 9 章';
/** fixture B：A 推到深淵 108 層、斐妮補上鞋子和神器 */
const B = structuredClone(A);
B.progress['深淵'].now = '108 層';
B.heroes.c1170.gear.slots.boots = true;
B.heroes.c1170.gear.artifact = true;

describe('往後看哪些關（只算速查表有列的）', () => {
  const at = (mode, now) => {
    const s = structuredClone(A);
    s.progress[mode].now = now;
    return stagesAhead(s, chapters, names).filter(x => x.mode === mode);
  };
  test('深淵 101 層：這段全部', () => {
    expect(at('深淵', '101 層').map(x => x.pos)).toEqual(Array.from({ length: 20 }, (_, i) => 101 + i));
  });
  test('深淵 104 層：這段不低於 104 的速查關卡', () => {
    expect(at('深淵', '104 層').map(x => x.pos)).toEqual(Array.from({ length: 17 }, (_, i) => 104 + i));
  });
  test('主線 EP5 第 10 章：EP5 不低於第 10 章的速查關卡＋EP6 全部', () => {
    const keys = at('主線', 'EP5 第 10 章').map(x => x.key);
    expect(keys[0]).toBe('5-10-8');
    expect(keys.slice(1).every(k => k.startsWith('6-'))).toBe(true);
    expect(keys).toHaveLength(1 + input.chapters['ch-story'].items.find(i => i.id === 'stages-ep6').stages.length);
  });
  test('主線標了 done（已通關）：主線一關都不列，深淵照舊', () => {
    const s = structuredClone(A);
    s.progress['主線'] = { now: 'EP6 第 9 章', date: '2026-12-26', done: '已通關' };
    const got = stagesAhead(s, chapters, names);
    expect(got.filter(x => x.mode === '主線')).toEqual([]);
    expect(got.filter(x => x.mode === '深淵').length).toBeGreaterThan(0);
  });
});

describe('誰還有空格', () => {
  test('速查表的簡稱照 plan 的 alias 對：拉斯、暗槍缺裝時也算得到用到的關卡', () => {
    const C = structuredClone(A);
    C.heroes.c5001.gear.slots.boots = false;
    C.heroes.c4035.gear.slots.ring = false;
    const { rows } = rank(C);
    expect(rows.find(r => r.code === 'c5001').stages.length).toBeGreaterThan(0);
    expect(rows.find(r => r.code === 'c4035').stages.length).toBeGreaterThan(0);
  });
  test('fixture A（PVE 主力在前）：偶像 → 斐妮 → 雪花（1 隊＋1 關、缺 6）→ 旁觀者和英（1 隊、缺 6）→ 暗伊賽麗亞（0 隊、缺 1）', () => {
    const { rows } = rank(A);
    expect(rows.map(r => r.code)).toEqual(['c1067', 'c1170', 'c1176', 'c2128', 'c2024']);
    expect(rows.map(r => [r.teams.length, r.gaps])).toEqual([[0, 3], [0, 2], [1, 6], [1, 6], [0, 1]]);
  });
  test('每一列寫理由、不寫分數：用到的關卡與隊伍、空的格子、速度（有速度目標才寫目標）', () => {
    const { rows } = rank(A);
    expect(reasons(rows[1])).toEqual([
      '關卡：深淵 101、104–110、112–114、116、118–120 層；主線 6-2-8、6-3-8、6-8-2、6-9-5',
      '空的：鞋子、神器；速度 140',
    ]);
    expect(reasons(rows[3])).toEqual([
      '隊伍：競技場防守',
      '空的：武器、頭盔、鎧甲、項鍊、戒指、鞋子；速度 102，目標 150',
    ]);
    expect(reasons(rows[2])).toEqual([
      '關卡：深淵 102 層',
      '隊伍：競技場防守',
      '空的：武器、頭盔、鎧甲、項鍊、戒指、鞋子；速度 113，目標 120–170',
    ]);
    expect(reasons(rows[4])).toEqual(['還沒 Max（5 等）；裝備沒看過']);
  });
  test('fixture B：只改快照，斐妮補齊就不再出現，偶像第一', () => {
    const { rows } = rank(B);
    expect(rows.map(r => r.code)).toEqual(['c1067', 'c1176', 'c2128', 'c2024']);
  });
  test('fixture B 換進 content/ 也過得了檢查（不用改其他檔）', () => {
    expect(validateContent({ ...input, snapshot: B }, iconAssets).problems).toEqual([]);
  });
  test('沒看過裝備又沒有已知缺口的不進排序，另外列出；Max 但裝備沒看的也一樣', () => {
    const { rows, unseen } = rank(A);
    expect(unseen).toEqual(['c2185', 'c2080', 'c2181', 'c1104', 'c2188', 'c6037', 'c1073', 'c1168', 'c2062', 'c2012', 'c1153', 'c1162', 'c2103', 'c1131', 'c2019', 'c2165', 'c2126', 'c3124', 'c1060', 'c5110', 'c1087', 'c1079']);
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
    expect(rows.map(r => r.code)).toEqual(['c1067', 'c1170', 'c1176', 'c2128']);
    expect(unseen).toContain('c2024');
  });
});
