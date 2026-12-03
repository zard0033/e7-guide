// A5 的單元版：buildCorpus 和基準 tests/baseline/search.json 的 corpus 逐筆相同（id、kind、title、questions、tags、body、refs），
// 每個固定查詢的完整結果清單（攻略與原文片段的 id、順序）和基準相同。不開瀏覽器，失敗時列出第一個不同的地方。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { fsAssets, readContent } from '../../vite-content.ts';
import { buildSiteData } from '../content/sitedata.ts';
import { validateContent } from '../content/validate.ts';
import { buildCorpus, type CorpusDoc } from './corpus.ts';
import { createSearch } from './engine.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const BASE = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'baseline', 'search.json'), 'utf8')) as {
  corpus: CorpusDoc[];
  queries: { kind: string; q: string; guide: string[]; raw: string[] }[];
};

const assets = fsAssets(path.join(ROOT, 'web', 'public', 'assets', 'icons'));
const { content, problems } = validateContent(readContent(path.join(ROOT, 'content')).input, assets);
if (!content || problems.length) throw new Error(`content/ 檢查沒過：${JSON.stringify(problems.slice(0, 3))}`);
const DATA = buildSiteData(content, assets);
const CORPUS = buildCorpus(DATA);

function firstDiff(got: string, want: string): string {
  let i = 0;
  while (i < got.length && i < want.length && got[i] === want[i]) i++;
  const at = (s: string) => JSON.stringify(s.slice(Math.max(0, i - 30), i + 50));
  return `第 ${i} 字開始不同（新 ${got.length} 字／基準 ${want.length} 字）\n  新：${at(got)}\n  基準：${at(want)}`;
}

describe('A5 搜尋索引', () => {
  test('文件 id 與順序和基準相同（984 筆）', () => {
    expect(CORPUS.map(d => d.id)).toEqual(BASE.corpus.map(d => d.id));
  });

  test('每一筆文件的欄位和基準相同', () => {
    const fields = ['kind', 'title', 'questions', 'tags', 'body', 'refs'] as const;
    const got = new Map(CORPUS.map(d => [d.id, d]));
    const diffs: string[] = [];
    for (const want of BASE.corpus) {
      const d = got.get(want.id);
      if (!d) continue; // 上一個測試會報
      for (const f of fields) if (d[f] !== want[f]) diffs.push(`${want.id}.${f}：${firstDiff(d[f], want[f])}`);
    }
    expect(diffs.slice(0, 20), `${diffs.length} 個欄位不同`).toEqual([]);
    expect(CORPUS).toEqual(BASE.corpus);
  });

  test('90 個固定查詢的結果（id 與順序）和基準相同', () => {
    const search = createSearch(CORPUS, DATA.aliases.synonyms.map(g => g.names));
    const diffs = BASE.queries
      .map(q => ({ q: q.q, got: search(q.q), want: { guide: q.guide, raw: q.raw } }))
      .filter(x => JSON.stringify({ guide: x.got.guide.map(h => h.id), raw: x.got.raw.map(h => h.id) }) !== JSON.stringify(x.want));
    expect(diffs.map(x => ({ q: x.q, got: { guide: x.got.guide.map(h => h.id), raw: x.got.raw.map(h => h.id) }, want: x.want }))).toEqual([]);
    expect(BASE.queries).toHaveLength(90);
  });
});
