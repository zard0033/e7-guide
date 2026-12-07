// 搜尋結果對不對（舊頁基準在階段 4 退役後，A5 只測鍵盤）。期望值都從 content/ 推，改內容不必重錄。
// 同義詞「同一組搜出來一樣」沒有放進來：試過的寫法都會讓一般的名字搜尋變差，見 docs/roadmap.md「搜尋排序」。
import { describe, expect, test } from 'vitest';
import { buildSiteData } from '../web/src/content/sitedata.ts';
import { validateContent } from '../web/src/content/validate.ts';
import { buildCorpus } from '../web/src/search/corpus.ts';
import { createSearch } from '../web/src/search/engine.ts';
import { iconAssets, loadContent } from './content-load.mjs';

const { content } = validateContent(loadContent(), iconAssets);
const data = buildSiteData(content, iconAssets);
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
