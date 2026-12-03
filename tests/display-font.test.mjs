// D10：用標題字型 E7 Display TC（自製子集 woff2）顯示的字，都要在子集裡。
// 子集收了哪些字直接讀 web/src/assets/fonts/e7-display-tc.woff2 的 cmap（網站實際發布的那份），不靠另一份字表。
// 哪些字用標題字型顯示，從程式碼找：
//   - JSX：className 字面值含 disp 的元素，子節點是字面文字，或下面 EXPR 認得的運算式（章節編號、章名、三步名稱）
//   - CSS：宣告裡用到 var(--disp) 的規則，選擇器要在 CSS_SOURCES 登記它顯示哪些字（例：搜尋面板的群組標題）
// 新增標題字型的用法而這裡認不得時，測試失敗，要求在這裡登記，免得漏檢。
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { describe, expect, test } from 'vitest';
import { isStep } from '../web/src/shell/locate.ts';
import { ROOT } from './content-load.mjs';

const SRC = path.join(ROOT, 'web', 'src');
const FONT = path.join(SRC, 'assets', 'fonts', 'e7-display-tc.woff2');

/**
 * 子集裡沒有、目前已知會用到的字 → 它們實際顯示用的字型。
 * 瀏覽器是逐字退回：只有這幾個字改用 --cjk 的系統字（Windows 是 Microsoft JhengHei UI，iOS／macOS 是 PingFang TC），
 * 以 900 的字重要求、系統字最粗的那一套畫出來；同一行的其他字照樣是 E7 Display TC。
 * 要補進子集得用 pyftsubset 和 Noto Sans CJK TC Black 重切（切字程式在階段 6 搬到 tools/subset_font.py）。
 * 這份清單必須和實際缺的字完全相同：補好了要刪掉，新缺的字要列進來。
 */
const KNOWN_MISSING = {};

// ---------- 讀 woff2 的 cmap ----------
const TAGS = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp',
  'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ',
  'sbix', 'acnt', 'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop',
  'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill'];

/** WOFF2（W3C WOFF 2.0 第 5 節）：表目錄後面是一整段 brotli；cmap 不會被轉換，解壓後照目錄順序切出來 */
function woff2Table(buf, want) {
  if (buf.toString('latin1', 0, 4) !== 'wOF2') throw new Error('不是 woff2');
  if (buf.toString('latin1', 4, 8) === 'ttcf') throw new Error('不支援字型集合');
  const numTables = buf.readUInt16BE(12);
  const compressed = buf.readUInt32BE(20);
  let p = 48;
  const base128 = () => {
    let v = 0;
    for (let i = 0; i < 5; i++) {
      const b = buf[p++];
      v = v * 128 + (b & 0x7f);
      if (!(b & 0x80)) return v;
    }
    throw new Error('UIntBase128 太長');
  };
  const dir = [];
  for (let i = 0; i < numTables; i++) {
    const flags = buf[p++];
    const tag = (flags & 0x3f) === 63 ? buf.toString('latin1', p, (p += 4)) : TAGS[flags & 0x3f];
    const version = flags >> 6;
    const orig = base128();
    const transformed = tag === 'glyf' || tag === 'loca' ? version === 0 : version !== 0;
    dir.push({ tag, length: transformed ? base128() : orig });
  }
  const data = zlib.brotliDecompressSync(buf.subarray(p, p + compressed));
  let at = 0;
  for (const t of dir) {
    if (t.tag === want) return data.subarray(at, at + t.length);
    at += t.length;
  }
  throw new Error(`沒有 ${want} 表`);
}

/** cmap 對到字形（glyph id ≠ 0）的所有碼位；讀 Windows Unicode 的 format 12（3,10）或 format 4（3,1） */
function cmapCodepoints(cmap) {
  const n = cmap.readUInt16BE(2);
  const subs = new Map();
  for (let i = 0; i < n; i++) subs.set(`${cmap.readUInt16BE(4 + i * 8)},${cmap.readUInt16BE(6 + i * 8)}`, cmap.readUInt32BE(8 + i * 8));
  const out = new Set();
  const off = subs.get('3,10') ?? subs.get('3,1');
  if (off === undefined) throw new Error('cmap 沒有 Windows Unicode 子表');
  const format = cmap.readUInt16BE(off);
  if (format === 12) {
    const groups = cmap.readUInt32BE(off + 12);
    for (let g = 0; g < groups; g++) {
      const r = off + 16 + g * 12;
      const start = cmap.readUInt32BE(r), end = cmap.readUInt32BE(r + 4), glyph = cmap.readUInt32BE(r + 8);
      for (let c = start; c <= end; c++) if (glyph + (c - start) !== 0) out.add(c);
    }
  } else if (format === 4) {
    const segs = cmap.readUInt16BE(off + 6) / 2;
    const ends = off + 14, starts = ends + segs * 2 + 2, deltas = starts + segs * 2, ranges = deltas + segs * 2;
    for (let s = 0; s < segs; s++) {
      const end = cmap.readUInt16BE(ends + s * 2), start = cmap.readUInt16BE(starts + s * 2);
      const delta = cmap.readInt16BE(deltas + s * 2), range = cmap.readUInt16BE(ranges + s * 2);
      for (let c = start; c <= end && c !== 0xffff; c++) {
        let glyph;
        if (range === 0) glyph = (c + delta) & 0xffff;
        else {
          glyph = cmap.readUInt16BE(ranges + s * 2 + range + (c - start) * 2);
          if (glyph !== 0) glyph = (glyph + delta) & 0xffff;
        }
        if (glyph !== 0) out.add(c);
      }
    }
  } else throw new Error(`cmap format ${format} 沒有實作`);
  return out;
}

// ---------- 哪些字用標題字型顯示 ----------
const readSrc = rel => fs.readFileSync(path.join(SRC, rel), 'utf8');
const walk = (dir, ext) => fs.readdirSync(dir, { recursive: true }).map(f => f.split(path.sep).join('/')).filter(f => f.endsWith(ext));

const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'site.json'), 'utf8'));
const chapters = site.chapters.map(id => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'chapters', `${id}.json`), 'utf8')));
/** 攻略模式畫章節標題（web/src/guide/Chapter.tsx 的 ChapterTitle）；三步不畫 */
const guideChapters = chapters.filter(c => !isStep(c.id));

/** 頂列與欄頭的三步名稱（web/src/shell/TopBar.tsx 的 STEP_LABEL） */
function stepLabels() {
  const m = readSrc('shell/TopBar.tsx').match(/export const STEP_LABEL[^=]*=\s*\{([^}]*)\}/);
  if (!m) throw new Error('TopBar.tsx 找不到 STEP_LABEL');
  return [...m[1].matchAll(/:\s*'([^']*)'/g)].map(x => x[1]);
}

/** JSX 裡用標題字型的運算式 → 它會顯示的字串 */
const EXPR = {
  'ch.num': () => guideChapters.map(c => c.num),
  'ch.title': () => guideChapters.map(c => c.title),
  'STEP_LABEL[id]': stepLabels,
};

/** 用 var(--disp) 的 CSS 選擇器 → 它會顯示的字串（.disp 本身由 JSX 掃描處理） */
const CSS_SOURCES = {
  '.disp': () => [],
  // 搜尋面板的群組標題：cmdk 把 <CommandGroup heading="…"> 畫成 [cmdk-group-heading]
  '.sp-panel [cmdk-group-heading]': () => [...readSrc('search/SearchPanel.tsx').matchAll(/<CommandGroup[^>]*\bheading="([^"]+)"/g)].map(m => m[1]),
  // 首頁「現在」的中文頁標
  '.h-title-zh': () => [...readSrc('home/index.tsx').matchAll(/className="h-title-zh">([^<]+)</g)].map(m => m[1]),
};

function displayStrings() {
  const found = [];
  const problems = [];
  for (const rel of walk(SRC, '.tsx')) {
    const code = readSrc(rel);
    for (const m of code.matchAll(/className=\{([^}]*)\}/g)) {
      if (/\bdisp\b/.test(m[1])) problems.push(`${rel}：className={…} 裡用到 disp，這個檢查只認字面值 className="… disp …"`);
    }
    const hasDisp = cls => cls.split(/\s+/).includes('disp');
    const literals = [...code.matchAll(/className="([^"]*)"/g)].filter(m => hasDisp(m[1])).length;
    let seen = 0;
    // 只比對開始標籤（元素會巢狀，整段比對會把裡面的 disp 元素吃掉），內容取到第一個同名結束標籤
    for (const m of code.matchAll(/<(\w+)\b[^>]*?\bclassName="([^"]*)"[^>]*>/g)) {
      if (!hasDisp(m[2])) continue;
      seen++;
      const from = m.index + m[0].length;
      const kids = code.slice(from, code.indexOf(`</${m[1]}>`, from));
      if (kids.includes('<')) {
        problems.push(`${rel}：<${m[1]} className="${m[2]}"> 裡面還有元素，這個檢查只認一層`);
        continue;
      }
      for (const part of kids.split(/(\{[^}]*\})/)) {
        if (!part.startsWith('{')) {
          if (part.trim()) found.push({ where: rel, text: part.trim() });
          continue;
        }
        const expr = part.slice(1, -1).trim();
        if (!EXPR[expr]) problems.push(`${rel}：標題字型裡的 {${expr}} 沒有登記在 EXPR`);
        else for (const t of EXPR[expr]()) found.push({ where: `${rel} {${expr}}`, text: t });
      }
    }
    if (seen !== literals) problems.push(`${rel}：有 ${literals} 個 className 含 disp，只認出 ${seen} 個元素（開始標籤的寫法這個檢查讀不懂）`);
  }
  for (const rel of walk(SRC, '.css')) {
    const css = readSrc(rel).replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sel = m[1].split(';').pop().trim().replace(/\s+/g, ' '); // 前面可能接著 @import 這類沒有大括號的敘述
      if (/E7 Display TC/.test(m[2]) && !sel.startsWith('@font-face') && !/--disp\s*:/.test(m[2])) {
        problems.push(`${rel}：${sel} 直接寫了 E7 Display TC，請改用 var(--disp)`);
      }
      if (!m[2].includes('var(--disp)')) continue;
      if (!CSS_SOURCES[sel]) problems.push(`${rel}：${sel} 用了 var(--disp)，沒有登記在 CSS_SOURCES`);
      else for (const t of CSS_SOURCES[sel]()) found.push({ where: `${rel} ${sel}`, text: t });
    }
  }
  return { found, problems };
}

describe('D10 標題字型子集', () => {
  const have = cmapCodepoints(woff2Table(fs.readFileSync(FONT), 'cmap'));
  const { found, problems } = displayStrings();

  test('找得到每一處用標題字型的地方', () => {
    expect(problems).toEqual([]);
    const all = found.map(f => f.text).join('\n');
    // 已知的幾處都要被找到，掃描規則壞掉時不會靜悄悄地變成什麼都沒檢查
    for (const t of ['原石鑄界', '攻略', '章節', '這章用到誰', '我有誰', '能配什麼', '怎麼穿', '結果', '原文片段', '十三', '深淵與挑戰深淵', '名詞對照']) {
      expect(all, t).toContain(t);
    }
  });

  test('用到的字都在子集裡（KNOWN_MISSING 以外）', () => {
    const missing = new Map();
    for (const { where, text } of found) {
      for (const ch of text) {
        if (/\s/.test(ch) || have.has(ch.codePointAt(0))) continue;
        if (!missing.has(ch)) missing.set(ch, new Set());
        missing.get(ch).add(`${where}：${text}`);
      }
    }
    const report = [...missing].map(([ch, at]) => `${ch} U+${ch.codePointAt(0).toString(16).toUpperCase()}：${[...at].join('；')}`);
    expect([...missing.keys()].sort(), report.join('\n')).toEqual(Object.keys(KNOWN_MISSING).sort());
  });
});
