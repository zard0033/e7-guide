// 2.4：衍生表格的 TS 版（web/src/content/derived.ts）和 tests/baseline/derived.json 逐筆相同。
// 涵蓋 tables 四張表、mine（MINE 物件，含模式對照、刷裝、亞服統計、圖示名稱）、avatars。
// heroTitles（角色名裝飾，D3）是階段 3 的 React 元件，不在這裡。
import { describe, expect, test } from 'vitest';
import {
  artifactNames, asia, asiaPeriod, bigAvatarCodes, farm, heroLabel, matrixRows, modeMatrix, officialTop, rosterHeroes, teamStatsTable,
} from '../web/src/content/derived.ts';
import { stageNames } from '../web/src/content/stage.ts';
import { blocksOf, validateContent } from '../web/src/content/validate.ts';
import { htmlText, iconAssets, loadContent, readBaseline } from './content-load.mjs';

const { content: c } = validateContent(loadContent(), iconAssets);
const base = readBaseline('derived.json');
const ids = readBaseline('ids.json');
const free = new Set(c.derived.officialTop.free);
const heroes = new Map(rosterHeroes(c.heroes).map(h => [h.code, h]));
const matrix = modeMatrix(c.plan, c.teams, c.derived.modeMatrix);
const farmRows = farm(c.plan, c.gear, c.derived.farm);

/** 表格區塊 → record-baseline.mjs 的 grid（每格的 textContent 與 class） */
function grid(table) {
  const cellText = cell => htmlText(typeof cell === 'string' ? cell : 'officialTop' in cell ? officialTop(cell.officialTop, c.official.stats, free) : cell.html);
  return {
    text: [table.head.map(htmlText), ...table.rows.map(r => r.map(cellText))],
    classes: [table.head.map(() => ''), ...table.rows.map(r => r.map(cell => (typeof cell === 'object' && 'cls' in cell ? cell.cls : '')))],
  };
}
function findItem(id) {
  for (const ch of c.chapters) for (const it of ch.items) if (it.id === id) return { ch, it };
  throw new Error(`找不到條目 ${id}`);
}

describe('tables', () => {
  test('stageStats：作者出場統計（#team-stats）', () => {
    expect(grid(teamStatsTable(c.entries.entries, c.derived.teamStats, stageNames(c.aliases.teamNames)))).toStrictEqual(base.tables.stageStats);
  });
  test('officialStats：官方通關統計表（#team-official）', () => {
    const tables = findItem('team-official').it.body.filter(b => b.type === 'table');
    expect(tables).toHaveLength(1);
    expect(grid(tables[0])).toStrictEqual(base.tables.officialStats);
  });
  test('官方出場比重的 15 格都出現在所屬條目的基準文字裡（討伐表的 5 格不在 derived.json）', () => {
    let n = 0;
    for (const ch of c.chapters) {
      for (const it of ch.items) {
        for (const b of blocksOf({ ...ch, intro: [], items: [it] })) {
          if (b.type !== 'table') continue;
          for (const cell of b.rows.flat()) {
            if (typeof cell !== 'object' || !('officialTop' in cell)) continue;
            n++;
            expect(ids[it.id], `${it.id} ${JSON.stringify(cell.officialTop)}`).toContain(htmlText(officialTop(cell.officialTop, c.official.stats, free)));
          }
        }
      }
    }
    expect(n).toBe(15);
  });
  test('modeMatrix：模式對照表（#plan-matrix；表頭「角色」「模式數」是 build/plan.js:63 的介面文字）', () => {
    const rows = matrixRows(c.plan, matrix, heroes);
    expect({
      text: [['角色', ...c.plan.modes, '模式數'], ...rows.map(r => [r.label, ...r.cells.map(v => v ?? ''), String(r.n)])],
      classes: [['', ...c.plan.modes.map(() => ''), 'n'], ...rows.map(r => ['', ...r.cells.map(v => (v ? 'dot' : 'dot off')), 'n'])],
    }).toStrictEqual(base.tables.modeMatrix);
  });
  test('farm：裝備去哪刷（#plan-farm；表頭是介面文字，只比資料列）', () => {
    const label = src => (/^https?:/.test(src) ? 'epic7tools' : '出處'); // build/plan.js:7-9
    expect({
      text: farmRows.map(f => [`${f.where} ${label(f.src)}`, f.sets.join(''), f.who.length ? f.who.map(x => heroLabel(c.plan, heroes.get(x))).join('') : '目前沒有']),
      classes: farmRows.map(() => ['', '', '']),
    }).toStrictEqual({ text: base.tables.farm.text.slice(1), classes: base.tables.farm.classes.slice(1) });
  });
});

describe('mine', () => {
  const P = c.plan;
  const arts = iconAssets.list('arts').filter(f => f.endsWith('.webp')).sort();
  const artName = artifactNames(c.official.artlist);
  const mine = {
    plan: {
      progress: P.progress, plan: P.plan, modes: P.modes, matrix, resources: P.resources, farm: farmRows,
      status: P.status, statusDate: P.statusDate, notShown: P.notShown, steps: P.steps,
    },
    gear: c.gear.gear.map(g => ({ ...g, asia: asia(c.official.eq[g.code], c.official.ar[g.code], c.derived.asia) })),
    teams: c.teams,
    asiaPeriod: asiaPeriod(c.official.lastUpdate),
    g8Date: c.gear.g8Date,
    icons: { set: Object.keys(c.icons.set), slot: Object.keys(c.icons.slot), art: arts.map(f => artName.get(f.slice(0, -5))) },
  };
  test('模式對照（build/build.py:210-217），鍵的順序也相同（模式數相同的列照這個順序排）', () => {
    expect(matrix).toStrictEqual(base.mine.plan.matrix);
    expect(JSON.stringify(matrix)).toBe(JSON.stringify(base.mine.plan.matrix));
  });
  test('刷裝表的 who（build/build.py:218-222）', () => {
    expect(farmRows).toStrictEqual(base.mine.plan.farm);
  });
  test('亞服穿戴統計與期間（build/build.py:82-88）', () => {
    expect(mine.gear.map(g => g.asia)).toStrictEqual(base.mine.gear.map(g => g.asia));
    expect(mine.asiaPeriod).toBe(base.mine.asiaPeriod);
  });
  // 物件鍵的順序不比：zod 解析後的物件照 schema 的欄位順序排，和 JSON 檔不一定相同（例如 gear 的 warn、mains）
  test('整個 MINE 物件相同', () => {
    expect(mine).toStrictEqual(base.mine);
  });
});

describe('avatars', () => {
  test('大頭像：陣容成員與配裝角色（build/build.py:72-76）', () => {
    expect(bigAvatarCodes(c.teams, c.gear)).toStrictEqual(base.avatars.big);
  });
  test('小頭像：角色牆英雄裡有 webp/<代碼>.webp 的（build/build.py:68-71）', () => {
    expect([...heroes.keys()].sort().filter(code => iconAssets.head(`webp/${code}.webp`))).toStrictEqual(base.avatars.small);
  });
});
