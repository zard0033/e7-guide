// 選對手配陣容的查詢規則（web/src/content/matchup.ts）與手寫資料（content/mine/counters.json）
import { describe, expect, test } from 'vitest';
import { arenaPick, commonAnswers, gvgPick, readyHeroes, safeRate } from '../web/src/content/matchup.ts';
import { loadContent } from './content-load.mjs';

const c = loadContent();
const code = name => c.heroes.heroes.find(h => h.name === name).code;
const codes = (...names) => names.map(code);
const M = {
  defenses: [
    { d: ['A', 'B', 'C'], n: 100, a: [['x', 'y', 'z', 50, 49], ['x', 'y', 't', 40, 40], ['x', 'y', 'q', 10, 10]] },
    { d: ['A', 'B', 'D'], n: 80, a: [['x', 'y', 'w', 30, 30], ['x', 'z', 'w', 4, 4]] },
    { d: ['A', 'B', 'E'], n: 60, a: [['x', 'y', 'w', 20, 10]] },
    { d: ['A', 'F', 'G'], n: 60, a: [['y', 'z', 'w', 20, 20]] },
  ],
};
const stateOf = (ready, train = '') => k => (ready.includes(k) ? 'ready' : train.includes(k) ? 'train' : 'none');
const none = new Set();
const teams = r => r.ready.teams.map(t => t.team.join(''));

describe('騎士團戰', () => {
  test('三隻都相同的防守優先，分成能出、練好就能用、沒有', () => {
    const r = gvgPick(M, ['C', 'A', 'B'], stateOf('xyz', 't'), none);
    expect(r.exact.n).toBe(100);
    expect(r.ready.same).toBe(3);
    expect(teams(r)).toEqual(['xyz']);
    expect(r.train.map(t => t.team.join(''))).toEqual(['xyt']);
    expect(r.lacking).toBe(1);
  });
  test('完全相同的防守沒有能出的隊時，看兩隻相同的，同一隊的勝場相加', () => {
    const r = gvgPick(M, ['A', 'B', 'C'], stateOf('xyw'), none);
    expect(r.ready.same).toBe(2);
    expect(r.ready.teams).toHaveLength(1);
    expect(r.ready.teams[0]).toMatchObject({ battles: 50, wins: 40 });
    expect(r.ready.teams[0].against).toHaveLength(2);
  });
  test('倒下的角色不再推薦', () => {
    const r = gvgPick(M, ['A', 'B', 'D'], stateOf('xyzw'), new Set(['x']));
    expect(r.ready.same).toBe(1);
    expect(teams(r)).toEqual(['yzw']);
  });
  test('倒下的角色也不出現在「練好就能用」', () => {
    const train = out => gvgPick(M, ['A', 'B', 'C'], stateOf('xyz', 't'), new Set(out)).train.map(t => t.team.join(''));
    expect(train([])).toEqual(['xyt']);
    expect(train(['y'])).toEqual([]);
  });
  test('只選一兩隻也能查；沒紀錄的對手回空的', () => {
    expect(gvgPick(M, ['F'], stateOf('yzw'), none).ready).toMatchObject({ same: 1, teams: [{ battles: 20 }] });
    const r = gvgPick(M, ['Z', 'Y', 'X'], stateOf('xyzw'), none);
    expect([r.exact, r.ready.teams, r.train, r.lacking]).toEqual([undefined, [], [], 0]);
  });
  test('場數少的全勝不會排在場數多的高勝率前面', () => {
    expect(safeRate(4, 4)).toBeLessThan(safeRate(970, 1000));
    expect(safeRate(0, 0)).toBe(0);
  });
  test('常見贏家只算練好的角色', () => {
    expect(commonAnswers(M, 'F', new Set(['y'])).map(x => [x.code, x.share])).toEqual([['y', 1]]);
  });
});

describe('競技場', () => {
  const pick = (...names) => arenaPick(c.counters.arena, c.teams, codes(...names));
  test('由上往下第一條：賽姬優先於天秤', () => {
    expect(pick('天秤之主', '賽姬').team.id).toBe('team-arena-a3');
  });
  test('都不符合時用平常那隊，不換人', () => {
    const r = pick('傑諾');
    expect([r.team.id, r.swap]).toEqual(['team-arena-a2', undefined]);
    expect(r.members).toEqual(r.team.members);
  });
  test('同一隊只換一個人，其他換法另列', () => {
    const r = pick('天秤之主', '諾托斯', '艾絲黛');
    expect(r.team.id).toBe('team-arena-a1');
    expect(r.swap).toEqual(codes('維德瑞', '卡威利'));
    expect(r.members).toContain(code('執行官維德瑞'));
    expect(r.others.map(x => x.swap)).toEqual([codes('執行官維德瑞', '魔勒')]);
  });
  test('要先換對手的', () => {
    const r = pick('一輪孤月維爾蘿娜', '賽姬');
    expect([r.team, r.members]).toEqual([undefined, []]);
  });
  test('打贏過的紀錄要四隻完全相同才出現', () => {
    expect(pick('諾托斯', '艾絲黛', '寶劍君主伊賽麗亞', '天秤之主').record.mine).toContain(code('魔勒'));
    expect(pick('諾托斯', '艾絲黛', '寶劍君主伊賽麗亞').record).toBeUndefined();
  });
  test('規則和攻略的選隊表（arena-pick）同順序、同一隊、同一種換法', () => {
    const table = c.chapters['ch-pvp'].items.find(i => i.id === 'arena-pick').body.find(b => b.type === 'table').rows;
    const nick = { 天秤: '天秤之主' };
    const name = x => c.heroes.heroes.find(h => h.code === x).name;
    const rules = c.counters.arena.rules;
    expect(table).toHaveLength(rules.length);
    rules.forEach((r, i) => {
      const [who, team, how] = table[i];
      const foes = who === '都沒有' ? [] : who.replace(/（.*?）/g, '').split('、').map(x => nick[x] ?? x);
      expect(foes).toEqual(r.foes.map(name));
      expect(team).toBe(r.team ? c.teams.find(t => t.id === r.team).short : '先換對手');
      if (r.swap) expect(how).toContain(`${name(r.swap[0])}換${name(r.swap[1])}`);
      else expect(how).not.toMatch(/換(上|成|[^對，]{2,}，)/);
    });
  });
});

test('練好＝滿等而且至少穿五件', () => {
  const slots = n => Object.fromEntries(['weapon', 'helmet', 'armor', 'neck', 'ring', 'boots'].map((k, i) => [k, i < n]));
  const s = { heroes: { a: { lv: 'Max', gear: { slots: slots(5) } }, b: { lv: 'Max', gear: { slots: slots(4) } }, c: { lv: '50', gear: { slots: slots(6) } }, d: { lv: 'Max' } } };
  expect([...readyHeroes(s)]).toEqual(['a']);
});
