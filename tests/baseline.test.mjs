// 檢查 tests/baseline/ 留下來的基準檔（舊頁錄的，和內容無關、上線後不會跟著 content/ 變）形狀正確、彼此對得上。
// 拿舊頁當標準的基準（ids、search、derived、allowed-diffs）在階段 4 上線時退役：content/ 是正本，改了什麼看它的 git diff。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { z } from 'zod';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'tests', 'baseline');
const readText = name => fs.readFileSync(path.join(DIR, name), 'utf8');
const readJson = name => JSON.parse(readText(name));

const str = z.string().min(1);
const code = z.string().regex(/^c\d{4}$/);
const positive = z.number().int().positive();

const Meta = z.object({
  sourceCommit: z.string().regex(/^[0-9a-f]{40}$/),
  sourceFile: z.literal('index.html'),
  fixedTime: z.iso.datetime({ offset: true }),
  timezoneId: str,
  locale: str,
  viewport: z.object({ width: positive, height: positive }).strict(),
  browsers: z.object({ chromium: str, webkit: str }).strict(),
  rules: z.object({
    ids: str, text: str, stageQueries: str, heroQueries: str, roster: str, keyboardQuery: str, storage: str,
  }).strict(),
  selected: z.object({
    stageQueries: z.array(z.object({ q: str, stage: str, title: str }).strict()).length(10),
    heroQueries: z.array(z.object({ q: str, code }).strict()).length(10),
    roster: z.array(code).min(1),
    keyboardQuery: str,
    keyboardStageQuery: str,
    noResultQuery: str,
  }).strict(),
  counts: z.object({
    ids: positive, queries: positive, corpus: positive,
    copyChromiumChars: positive, copyWebkitChars: positive, copyChromiumBytes: positive, copyWebkitBytes: positive,
  }).strict(),
  copyTextsIdentical: z.boolean(),
}).strict();

const ChromeSelectors = z.array(z.object({ selector: str, reason: str, newSiteOnly: z.literal(true).optional() }).strict()).min(1);

const STORAGE_KEYS = ['e7-guide-theme', 'e7-guide-done', 'e7-guide-roster'];
const Storage = z.object({
  keys: z.tuple([z.literal(STORAGE_KEYS[0]), z.literal(STORAGE_KEYS[1]), z.literal(STORAGE_KEYS[2])]),
  steps: z.array(z.object({
    action: str,
    values: z.object({
      'e7-guide-theme': z.enum(['light', 'dark']).nullable(),
      'e7-guide-done': z.string().nullable(),
      'e7-guide-roster': z.string().nullable(),
    }).strict(),
    otherKeys: z.array(z.string()),
    htmlDataTheme: z.enum(['light', 'dark']).nullable(),
  }).strict()).min(2),
}).strict();

// 每個檔先各自跑 schema，失敗時在對應的測試裡顯示原因
const parsed = Object.fromEntries(Object.entries({
  'meta.json': Meta, 'chrome-selectors.json': ChromeSelectors, 'storage.json': Storage,
}).map(([name, schema]) => [name, schema.safeParse(readJson(name))]));
const meta = parsed['meta.json'].data;

test.each(Object.keys(parsed))('%s 符合 schema', name => {
  expect(parsed[name].error).toBeUndefined();
});

test('chrome-selectors.json 沒有重複的選擇器', () => {
  const chrome = parsed['chrome-selectors.json'].data;
  expect(new Set(chrome.map(c => c.selector)).size).toBe(chrome.length);
});

describe('copy.*.txt', () => {
  const texts = { chromium: readText('copy.chromium.txt'), webkit: readText('copy.webkit.txt') };
  test.each(Object.keys(texts))('%s：開頭那行的隻數與日期符合固定清單與日期', browser => {
    const t = texts[browser];
    expect(t.charCodeAt(0)).not.toBe(0xfeff);
    const date = meta.fixedTime.slice(0, 10);
    expect(t.split('\n')[0]).toBe(`Epic Seven（第七史詩）原石鑄界（Foundry）伺服器　我的角色（共 ${meta.selected.roster.length} 隻，${date}）`);
    expect(t.length).toBe(meta.counts[`copy${browser[0].toUpperCase()}${browser.slice(1)}Chars`]);
  });
  test('兩個瀏覽器是否相同和 meta.json 記的一致', () => {
    expect(texts.chromium === texts.webkit).toBe(meta.copyTextsIdentical);
  });
});

describe('storage.json', () => {
  const storage = parsed['storage.json'].data;
  const last = storage.steps.at(-1);
  test('勾選與角色存成字串陣列的 JSON', () => {
    for (const step of storage.steps) {
      for (const key of ['e7-guide-done', 'e7-guide-roster']) {
        const v = step.values[key];
        if (v !== null) expect(z.array(str).parse(JSON.parse(v)).length).toBeGreaterThan(0);
      }
    }
    expect(JSON.parse(last.values['e7-guide-done'])).toHaveLength(2);
    expect(JSON.parse(last.values['e7-guide-roster'])).toHaveLength(3);
  });
  test('選深色會存 key，選自動會刪掉 key', () => {
    expect(storage.steps.some(s => s.values['e7-guide-theme'] === 'dark')).toBe(true);
    expect(last.action).toBe('click theme: auto');
    expect(last.values['e7-guide-theme']).toBeNull();
  });
});
