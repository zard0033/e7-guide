// 搜尋結果對不對（舊頁基準在階段 4 退役後，A5 只測鍵盤）。期望值都從 content/ 推，改內容不必重錄。
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { buildSiteData } from '../web/src/content/sitedata.ts';
import { validateContent } from '../web/src/content/validate.ts';
import { buildCorpus } from '../web/src/search/corpus.ts';
import { createSearch, matchedGroups } from '../web/src/search/engine.ts';
import { fsAssets, readContent } from '../web/vite-content.ts';
import { ROOT } from './content-load.mjs';

const assets = fsAssets(path.join(ROOT, 'web', 'public', 'assets', 'icons'));
const { content } = validateContent(readContent(path.join(ROOT, 'content')).input, assets);
const data = buildSiteData(content, assets);
const groups = data.aliases.synonyms.map(g => g.names);
const search = createSearch(buildCorpus(data), groups);
const rows = data.chapters.flatMap(ch => ch.items.flatMap(it => (it.kind === 'stages' ? it.stages : [])));

describe('搜尋結果', () => {
  test('每個速查列的關卡編號，搜尋第一筆是那一關（同編號的幾關，第一筆是其中之一）', () => {
    const byKey = new Map();
    for (const r of rows) byKey.set(r.key, [...(byKey.get(r.key) ?? []), r.entry]);
    const wrong = [];
    for (const [key, entries] of byKey) {
      const first = search(key).guide[0]?.id;
      if (!entries.includes(first)) wrong.push(`「${key}」第一筆是 ${first}，應該是 ${entries.join(' 或 ')}`);
    }
    expect(byKey.size).toBeGreaterThan(0);
    expect(wrong).toEqual([]);
  });

  test('同義詞：展開成同樣幾組的名字，第一筆結果相同（「龍討伐」同時屬於兩組，只和自己比）', () => {
    const bucket = new Map();
    for (const n of new Set(groups.flat())) {
      const key = matchedGroups(n, groups).join(',');
      bucket.set(key, [...(bucket.get(key) ?? []), n]);
    }
    const wrong = [];
    for (const names of bucket.values()) {
      const firsts = names.map(n => search(n).guide[0]?.id);
      if (new Set(firsts).size !== 1) wrong.push(names.map((n, i) => `${n}→${firsts[i]}`).join('、'));
    }
    expect([...bucket.values()].filter(ns => ns.length > 1).length, '要有可以互相比的名字').toBeGreaterThan(groups.length / 2);
    expect(wrong).toEqual([]);
  });

  test('被別組更長的詞蓋住的不算', () => {
    const idx = names => groups.findIndex(g => g.includes(names));
    expect(matchedGroups('月光書籤', groups)).toEqual([idx('月光書籤')]);
    expect(matchedGroups('異界裝', groups)).toEqual([idx('異界裝')]);
    expect(matchedGroups('龍討伐', groups)).toEqual([idx('打龍'), idx('飛龍')].sort((a, b) => a - b));
  });

  test('結果數：攻略最多 8 筆、原文最多 5 筆', () => {
    const queries = [...new Set([...data.site.examples, ...rows.map(r => r.key), ...groups.flat()])];
    for (const q of queries) {
      const r = search(q);
      expect(r.guide.length, q).toBeLessThanOrEqual(8);
      expect(r.raw.length, q).toBeLessThanOrEqual(5);
    }
    // 上限真的會碰到：至少有一個查詢攻略滿 8 筆、原文滿 5 筆，不然上面的檢查是空的
    expect(queries.some(q => search(q).guide.length === 8)).toBe(true);
    expect(queries.some(q => search(q).raw.length === 5)).toBe(true);
  });
});
