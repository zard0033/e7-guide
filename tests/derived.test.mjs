// 衍生資料（web/src/content/derived.ts）的單元測試。用手寫的小資料、手算的期望值，不拿網站同一支程式算的結果當答案
// （A12 比的是畫面和這裡的結果一致，這裡才確認結果本身對）。
import { describe, expect, test } from 'vitest';
import {
  artifactNames, asia, asiaPeriod, bigAvatarCodes, farm, heroNicknames, inSegment, matrixRows, modeMatrix, officialTop, rosterHeroes, teamStatsTable,
} from '../web/src/content/derived.ts';
import { stageNames } from '../web/src/content/stage.ts';

describe('officialTop：官方出場比重的格子', () => {
  const stats = { pve: { k: { n: 9, top: [['甲', 44.5], ['乙', 45.5], ['丙', 1]] } } };
  test('取前 k 名，比重照 Python 四捨六入五成雙，免費角色加粗', () => {
    expect(officialTop({ mode: 'pve', key: 'k', k: 2 }, stats, new Set(['乙'])))
      .toBe('甲 <span class="muted">44%</span>、<strong>乙</strong> <span class="muted">46%</span>');
  });
  test('找不到模式或鍵就丟錯', () => {
    expect(() => officialTop({ mode: 'pve', key: 'x', k: 1 }, stats, new Set())).toThrow(/pve／x/);
  });
});

describe('inSegment：作者出場統計的區段', () => {
  const seg = { label: '91–', titlePrefix: ['深淵'], floorMin: 91, floorMax: 100 };
  test('標題開頭對、標題裡第一個數字在範圍內（含頭尾）才算', () => {
    expect(inSegment({ id: 'a', title: '深淵 第91層' }, seg)).toBe(true);
    expect(inSegment({ id: 'a', title: '深淵 第100層' }, seg)).toBe(true);
    expect(inSegment({ id: 'a', title: '深淵 第90層' }, seg)).toBe(false);
    expect(inSegment({ id: 'a', title: '挑戰深淵 第95層' }, seg)).toBe(false);
  });
  test('有樓層範圍但標題沒有數字：丟錯', () => {
    expect(() => inSegment({ id: 'a', title: '深淵 異界' }, seg)).toThrow(/沒有樓層數字/);
  });
});

describe('teamStatsTable：作者出場統計表', () => {
  const names = stageNames({
    names: ['拉斯', '暗槍', '暗刺', '風刺'].map(name => ({ name, stage: true, stats: true, ...(name === '風刺' ? { statsAs: '暗刺' } : {}) })),
  });
  const stage = (title, text) => ({ id: title, title, stage: true, quotes: [{ text }] });
  const entries = [
    stage('深淵 第70層', '拉斯+暗槍+暗刺 auto'),
    stage('深淵 第80層', '先手 拉斯+暗槍(專武)+風刺'), // 括號註記去掉、風刺算成暗刺
    stage('深淵 第85層', '拉斯+暗槍'),
    stage('深淵 第95層', '拉斯+暗槍'),
    stage('主線 3-1', '拉斯+暗刺'), // 不在任何區段
    { id: 'x', title: '深淵 第60層', quotes: [{ text: '拉斯+暗刺' }] }, // 不是關卡條目
  ];
  const cfg = {
    head: '角色', rows: ['拉斯', '暗槍', '暗刺'], hi: 0.7,
    segments: [{ label: '1–90', titlePrefix: ['深淵'], floorMax: 90 }, { label: '91–', titlePrefix: ['深淵'], floorMin: 91 }],
  };
  test('每區段算「出場關數 / 區段關數」；達 hi 比例標 hi、沒出場標 lo、顯示 —', () => {
    expect(teamStatsTable(entries, cfg, names)).toEqual({
      type: 'table', cls: '', head: ['角色', '1–90', '91–'],
      rows: [
        ['拉斯', { html: '3 / 3', cls: 'n hi' }, { html: '1 / 1', cls: 'n hi' }],
        ['暗槍', { html: '3 / 3', cls: 'n hi' }, { html: '1 / 1', cls: 'n hi' }],
        ['暗刺', { html: '2 / 3', cls: 'n' }, { html: '—', cls: 'n lo' }],
      ],
    });
  });
});

describe('heroNicknames：角色暱稱', () => {
  const heroes = [{ code: 'c1', name: '暗槍' }, { code: 'c2', name: '拉斯' }, { code: 'c3', name: '雪花' }];
  const aliases = {
    nicknames: [{ name: '暗槍', nick: '槍' }, { code: 'c3', nick: '雪', from: 'build/render.js' }, { code: 'c2', nick: '甲', from: 'build/render.js' }],
    synonyms: [
      { names: ['冒險家', '拉斯'], from: 'build/content/data.json' }, // 官方名不是第一個 → 第一個當暱稱
      { names: ['無關', '暗槍'], from: 'build/build.py' }, // 來源不算
    ],
  };
  test('依名字、同義詞、依代碼三步；依代碼遇到已有暱稱記成衝突', () => {
    const { nicks, conflicts } = heroNicknames(heroes, aliases);
    expect(Object.fromEntries(nicks)).toEqual({ c1: '槍', c2: '冒險家', c3: '雪' });
    expect(conflicts).toEqual(['c2 已經有暱稱「冒險家」，build/render.js 又要設成「甲」']);
  });
});

describe('模式對照表', () => {
  const plan = {
    modes: ['深淵', '騎士團戰', '競技場'],
    matrix: { c1: { 深淵: '主力' } },
    plan: [{ code: 'c2', alias: '拉拉' }],
  };
  const teams = [
    { mode: 'gvg', members: ['c1', 'c2', 'c9'], short: '防一' },
    { mode: 'arena', members: ['c1'], short: '攻' },
    { mode: 'gvg', members: ['c1'], short: '防二' },
  ];
  const cfg = { columns: { gvg: '騎士團戰', arena: '競技場' }, skip: ['c9'] };
  const matrix = modeMatrix(plan, teams, cfg);

  test('modeMatrix：隊名加到成員的模式欄、同欄用「、」接、skip 的不加、不改原資料', () => {
    expect(matrix).toEqual({ c1: { 深淵: '主力', 騎士團戰: '防一、防二', 競技場: '攻' }, c2: { 騎士團戰: '防一' } });
    expect(plan.matrix).toEqual({ c1: { 深淵: '主力' } });
  });
  test('modeMatrix：隊伍的模式沒有對應欄就丟錯', () => {
    expect(() => modeMatrix(plan, [{ mode: 'raid', members: ['c1'], short: 'x' }], cfg)).toThrow(/raid/);
  });
  test('matrixRows：用到的模式多的在前，名稱優先用養成順序的稱呼，格子照 plan.modes', () => {
    const heroes = new Map([['c1', { code: 'c1', name: '暗槍' }], ['c2', { code: 'c2', name: '拉斯' }]]);
    expect(matrixRows(plan, matrix, heroes)).toEqual([
      { code: 'c1', label: '暗槍', cells: ['主力', '防一、防二', '攻'], n: 3 },
      { code: 'c2', label: '拉拉', cells: [undefined, '防一', undefined], n: 1 },
    ]);
    expect(() => matrixRows(plan, matrix, new Map())).toThrow(/c1/);
  });
});

test('farm：每個地點掉的套裝，對到第一套配裝、PVE 穿法、額外設定需要的角色', () => {
  const plan = {
    farm: [{ where: '飛龍', sets: ['速度', '命中'], src: 'a' }, { where: '魔像', sets: ['防禦'], src: 'b' }],
    pveSets: { c2: ['命中'] },
  };
  const gear = { gear: [{ code: 'c1', builds: [{ sets: [[4, ['速度']], [2, ['暴擊', '命中'], '註']] }, { sets: [[4, ['防禦']]] }] }] };
  expect(farm(plan, gear, { extraSets: { c3: ['防禦'] } })).toEqual([
    { where: '飛龍', sets: ['速度', '命中'], src: 'a', who: ['c1', 'c2'] },
    { where: '魔像', sets: ['防禦'], src: 'b', who: ['c3'] }, // c1 第二套的防禦不算
  ]);
});

describe('亞服統計', () => {
  const eq = { value: { guide_list: [['速度套裝', 50], ['暴擊套裝', 30], ['命中套裝', 20]].map(([equip_name, specific_gravity]) => ({ equip_name, specific_gravity })) } };
  const ar = { value: { guide_list: [{ artifact_name: '甲', specific_gravity: 40 }, { specific_gravity: 10 }] } };
  test('asia：套裝、神器各取前幾名', () => {
    expect(asia(eq, ar, { sets: 2, arts: 1 })).toEqual({ sets: [['速度套裝', 50], ['暴擊套裝', 30]], arts: [['甲', 40]] });
  });
  test('asia：前幾名的神器沒有名字就丟錯', () => {
    expect(() => asia(eq, ar, { sets: 1, arts: 2 })).toThrow(/第 2 名沒有 artifact_name/);
  });
  test('asiaPeriod', () => {
    expect(asiaPeriod({ value: { week_start_date: '2026-11-24', week_end_date: '2026-11-30' } })).toBe('2026-11-24～2026-11-30');
  });
});

test('bigAvatarCodes：陣容成員和配裝角色的聯集，照代碼排序', () => {
  expect(bigAvatarCodes([{ members: ['c3', 'c1'] }, { members: ['c1'] }], { gear: [{ code: 'c2' }, { code: 'c3' }] })).toEqual(['c1', 'c2', 'c3']);
});

test('artifactNames：所有頁的神器代碼 → 中文名', () => {
  const page = list => ({ value: { guide_list: list.map(([artifact_code, artifact_name]) => ({ artifact_code, artifact_name })) } });
  expect(Object.fromEntries(artifactNames([page([['a1', '甲']]), page([['a2', '乙']])]))).toEqual({ a1: '甲', a2: '乙' });
});

test('rosterHeroes：去掉 c0 開頭的劇情角色', () => {
  expect(rosterHeroes({ heroes: [{ code: 'c0001' }, { code: 'c1001' }] }).map(h => h.code)).toEqual(['c1001']);
});
