// 移植 Python（tools/e7blocks.py、build/）時，Python 和 JS 行為不同的地方都走這裡（content/README.md「給 TypeScript 單元的注意事項」）。

/** Python str 的空白（str.isspace()、re 的 \s）。JS 的 \s 少了 \x1c-\x1f、\x85，多了 ﻿，所以不用 \s。 */
export const WS = '[\\t-\\r\\x1c-\\x20\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000]';

const LEADING_WS = new RegExp(`^${WS}+`);
const TRAILING_WS = new RegExp(`${WS}+$`);

/** Python str.strip()（不給參數）。String#trim 的空白範圍和 Python 不同。 */
export const strip = (s: string): string => s.replace(LEADING_WS, '').replace(TRAILING_WS, '');

/** Python str.lstrip(chars)：chars 是字元集合，不是前綴。 */
export function lstripChars(s: string, chars: string): string {
  let i = 0;
  while (i < s.length && chars.includes(s[i]!)) i++;
  return s.slice(i);
}

/** Python str.rstrip(chars) */
export function rstripChars(s: string, chars: string): string {
  let j = s.length;
  while (j > 0 && chars.includes(s[j - 1]!)) j--;
  return s.slice(0, j);
}

/** Python 的 len(str)：算 code point，不是 UTF-16 長度。 */
export const pyLen = (s: string): number => [...s].length;

/** Python re.escape：只在特殊字元前加反斜線。JS 正規式不開 u 旗標時，這些跳脫都能用。 */
export const pyReEscape = (s: string): string => s.replace(/[()[\]{}?*+\-|^$\\.&~# \t\n\r\v\f]/g, c => '\\' + c);

/**
 * Python f'{x:.0f}'：照二進位值四捨六入五成雙（44.5 → "44"）。JS 的 toFixed(0) 遇到 .5 一律進位，所以不用。
 * 只處理非負的有限數（出場比重）。
 */
export function fixed0(x: number): string {
  if (!Number.isFinite(x) || x < 0) throw new Error(`fixed0 只接受非負的有限數：${x}`);
  const f = Math.floor(x);
  const frac = x - f; // 浮點數減掉自己的整數部分是精確的
  const n = frac > 0.5 ? f + 1 : frac < 0.5 ? f : f % 2 === 0 ? f : f + 1;
  return String(n);
}
