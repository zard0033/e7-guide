// 從遊戲截圖認出圓形頭像是哪些角色（ch-matchup 的「貼截圖」），純函式，有單元測試（tests/recognize.test.mjs）。
// 做法：遊戲的隊伍頭像下緣都有同一排覺醒六星，先用那排星星找頭像的位置和半徑，再拿站上的小頭像比對是誰。
// 截圖大小、裁切範圍都不固定，所以半徑也要一起找；同一張截圖的隊伍頭像一樣大。
import { FOES, type Mode } from './matchup.ts';

export interface Pixels { data: ArrayLike<number>; width: number; height: number }
/** code 空白＝有這個頭像但認不出是誰 */
export interface Face { code: string; score: number; x: number; y: number; r: number }
/** 一隊；mode：菱形站位三隻是騎士團戰，排成一列四隻是競技場 */
export interface Team { mode: Mode; codes: string[]; /** 這隊還缺幾隻：認不出來、被裁掉或被遮住的 */ unknown: number }

const FINE = 24;
/** 認人的門檻：實測認對的在 0.9 以上；認錯過的最高 0.86，寧可說認不出來 */
const ACCEPT = 0.88;
const LEAD = 0.04;

/** 星星列：把頭像縮成 28×28 時的第 22–27 列（RGB、已去平均），取自 2026-12-30 騎士團戰截圖的六個頭像 */
const STAR_W = 28;
const STAR_H = 6;
const STAR_Y = 22;
const STAR = 'h7rQmMPQ9Af3z/D64f0P9BMf4f0I9RIj+RYn+BUe/hoq/BQoDyU4GDA0P1FbP01YSlxqFy40Jz5LPVFgLkVPDi03ITtGHDZK7gYNIzUhsNjfg7fOiLvRhrnNstXa7QH1y+z4JSrgGxXj+BUo4P4LPjXYCBcLCyY5/hUTTTbS+AgWDB0tGykINifbGzhHIT1NNzv0HiD6KERU+BMgRzfR0uregbPIiLzRiLvRh7vRiLnKAg3RLTDTNSLBLwrFFRvcNznaOx2+IQ7TISjkR0PXOBC8EArUIyngPjTNNgzAGh/kNDvnPCjELAzKHCPlODnXPxu9J/LU1dX0kL/XiLzRh7vRiLrNJAnCMgPFyMTC/Oj3YSrQEPDEz8XHEwH8aifI4dbB3svXLxfvZiHH1c7B79nsTybbNwbGysXDBPD6Zi3NFvPE1MbMKw491AEtjsHYiLvQh7vQhrrP0M/UReL4KdIFFiNoHuztNtz5KtcT/ypfTPH1K9b6K+408xc0XO/3KdT9IhJaCv8IRuP5KNIGDiZmHevnO935LNwc4x9ThrnOkcTZir7Th7rQhbjN6uwQ+QxABNIdCQhSEQs3+wo4KOQx/BBGIiBOB/0uMPJJ/Q45GiRVFfguJgpaDAsyAxdHCNcg/whMGQ068gE2Gtox1Ag5odXqs+b8';
/** 實測：真的星星列 0.82 以上，其他畫面最高 0.67。找的時候格子對不準、分數會低，先用 STAR_MAYBE，對準後以 STAR_MIN 為準 */
const STAR_MIN = 0.74;
const STAR_MAYBE = 0.5;

/** 右上等級牌的底色就是屬性（實測中位數）。先核對屬性再認人，長得像但屬性不同的不會認錯 */
const BADGE: readonly (readonly [attr: string, r: number, g: number, b: number])[] = [
  ['fire', 190, 65, 40], ['ice', 50, 150, 195], ['wind', 120, 162, 25], ['light', 197, 163, 30], ['dark', 122, 55, 128], ['aether', 150, 175, 205],
];
const BADGE_NEAR = 60;

/** 圓內會被遊戲介面蓋住的地方不比：左上職業、右上等級、下緣星星 */
function maskOf(s: number): number[] {
  const c = (s - 1) / 2;
  const out: number[] = [];
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      if ((x - c) ** 2 + (y - c) ** 2 >= (s * 0.44) ** 2 || y >= s * 0.74) continue;
      if (y < s * 0.36 && (x < s * 0.3 || x > s * 0.7)) continue;
      out.push(y * s + x);
    }
  }
  return out;
}

interface Rgb { w: number; h: number; d: Float32Array }

/** 面積平均縮放；來源範圍可以超出圖外（取邊緣的點） */
function sample(p: Pixels, x0: number, y0: number, step: number, w: number, h: number): Rgb {
  const d = new Float32Array(w * h * 3);
  const n = Math.max(1, Math.min(4, Math.round(step)));
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0;
      for (let j = 0; j < n; j++) {
        const sy = Math.max(0, Math.min(p.height - 1, Math.floor(y0 + (y + (j + 0.5) / n) * step)));
        for (let i = 0; i < n; i++) {
          const sx = Math.max(0, Math.min(p.width - 1, Math.floor(x0 + (x + (i + 0.5) / n) * step)));
          const k = (sy * p.width + sx) * 4;
          r += p.data[k]!; g += p.data[k + 1]!; b += p.data[k + 2]!;
        }
      }
      const k = (y * w + x) * 3, m = n * n;
      d[k] = r / m; d[k + 1] = g / m; d[k + 2] = b / m;
    }
  }
  return { w, h, d };
}

/** 取一格、去掉各色平均、長度正規化；回傳 false 代表太平坦（背景） */
function vec(im: Rgb, ox: number, oy: number, s: number, mask: readonly number[], out: Float32Array): boolean {
  let r = 0, g = 0, b = 0;
  const n = mask.length;
  for (let i = 0; i < n; i++) {
    const m = mask[i]!, k = ((oy + ((m / s) | 0)) * im.w + ox + (m % s)) * 3;
    r += out[i * 3] = im.d[k]!; g += out[i * 3 + 1] = im.d[k + 1]!; b += out[i * 3 + 2] = im.d[k + 2]!;
  }
  r /= n; g /= n; b /= n;
  let q = 0;
  for (let i = 0; i < n * 3; i += 3) {
    q += (out[i]! -= r) ** 2 + (out[i + 1]! -= g) ** 2 + (out[i + 2]! -= b) ** 2;
  }
  if (q / (n * 3) < 300) return false;
  q = 1 / Math.sqrt(q);
  for (let i = 0; i < n * 3; i++) out[i]! *= q;
  return true;
}

const FINE_MASK = maskOf(FINE);

export interface Bank { codes: readonly string[]; attrs: readonly string[]; fine: Float32Array }

/** 樣板：站上的小頭像（正方形，圓剛好碰到邊）；同一隻可以有好幾張 */
export function makeBank(list: readonly { code: string; attr: string; img: Pixels }[]): Bank {
  const dim = FINE_MASK.length * 3;
  const fine = new Float32Array(list.length * dim);
  const v = new Float32Array(dim);
  list.forEach(({ img }, i) => {
    if (vec(sample(img, 0, 0, img.width / FINE, FINE, FINE), 0, 0, FINE, FINE_MASK, v)) fine.set(v, i * dim);
  });
  return { codes: list.map(x => x.code), attrs: list.map(x => x.attr), fine };
}

interface Stars { w: number; h: number; y: number; mask: readonly number[]; t: Float32Array }

/** 星星列樣板；half：每 2×2 併成一格，粗找用 */
function stars(half: boolean): Stars {
  const raw = Float32Array.from(atob(STAR), c => (c.charCodeAt(0) << 24) >> 24);
  const k = half ? 2 : 1, w = STAR_W / k, h = STAR_H / k;
  const t = new Float32Array(w * h * 3);
  for (let y = 0; y < STAR_H; y++) {
    for (let x = 0; x < STAR_W; x++) {
      for (let c = 0; c < 3; c++) t[(((y / k) | 0) * w + ((x / k) | 0)) * 3 + c]! += raw[(y * STAR_W + x) * 3 + c]!;
    }
  }
  // 只比星星本身：左右兩側和最上面兩列是底色和臉，底色換成金色時會把分數拉低
  const mask = Array.from({ length: w * h }, (_, i) => i)
    .filter(i => i >= (2 / k) * w && i % w >= 4 / k && i % w < 24 / k);
  const v = new Float32Array(mask.length * 3);
  vec({ w, h, d: t }, 0, 0, w, mask, v);
  return { w, h, y: STAR_Y / k, mask, t: v };
}
const HALF = stars(true);
const FULL = stars(false);

const dot = (a: Float32Array, b: Float32Array) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i]! * b[i]!;
  return s;
};

interface Spot { x: number; y: number; r: number; s: number }

/** 半徑 r 的頭像可能在哪：每格和星星列比 */
function scan(p: Pixels, r: number, { w, h, y: sy, mask, t }: Stars): Spot[] {
  const step = (2 * r) / w;
  const im = sample(p, 0, 0, step, Math.floor(p.width / step), Math.floor(p.height / step));
  const v = new Float32Array(t.length);
  const hits: Spot[] = [];
  for (let y = 0; y + h <= im.h; y++) {
    for (let x = 0; x + w <= im.w; x++) {
      if (!vec(im, x, y, w, mask, v)) continue;
      const s = dot(v, t);
      if (s > STAR_MAYBE) hits.push({ x: (x + w / 2) * step, y: (y - sy + w / 2) * step, r, s });
    }
  }
  const out: Spot[] = [];
  for (const a of hits.sort((m, n) => n.s - m.s)) if (!out.some(b => Math.hypot(a.x - b.x, a.y - b.y) < r)) out.push(a);
  return out;
}

/** 在粗找的位置附近把星星列對準 */
function settle(p: Pixels, c: Spot): Spot {
  const { w, h, y: sy, mask, t } = FULL;
  const v = new Float32Array(t.length);
  let at: Spot = { ...c, s: -1 };
  for (const dr of [0.92, 0.96, 1, 1.04, 1.08]) {
    const r = c.r * dr, step = (2 * r) / w;
    for (let j = -3; j <= 3; j++) {
      for (let i = -3; i <= 3; i++) {
        const x = c.x + i * step, y = c.y + j * step;
        if (!vec(sample(p, x - r, y - r + sy * step, step, w, h), 0, 0, w, mask, v)) continue;
        const s = dot(v, t);
        if (s > at.s) at = { x, y, r, s };
      }
    }
  }
  return at;
}

/** 等級牌的底色：取這塊裡比較鮮豔的一半，避開白色數字 */
function attrAt(p: Pixels, { x, y, r }: Spot): string | undefined {
  const im = sample(p, x + 0.62 * r, y - 0.78 * r, (0.46 * r) / 12, 12, 9);
  const px = Array.from({ length: 108 }, (_, i) => [im.d[i * 3]!, im.d[i * 3 + 1]!, im.d[i * 3 + 2]!] as const)
    .sort((a, b) => (Math.max(...b) - Math.min(...b)) - (Math.max(...a) - Math.min(...a))).slice(0, 54);
  const mid = [0, 1, 2].map(c => px.map(q => q[c as 0 | 1 | 2]).sort((a, b) => a - b)[27]!);
  const near = BADGE.map(([a, ...c]) => [a, Math.hypot(...c.map((z, i) => z - mid[i]!))] as const).sort((a, b) => a[1] - b[1])[0]!;
  return near[1] < BADGE_NEAR ? near[0] : undefined;
}

function whoIs(p: Pixels, c: Spot, bank: Bank): Face {
  const n = FINE_MASK.length * 3;
  const v = new Float32Array(n);
  const attr = attrAt(p, c);
  const pool = bank.codes.map((_, i) => i).filter(i => !attr || bank.attrs[i] === attr);
  let at = c, code = '', score = -1, second = -1;
  // 三輪，步伐越來越小，每輪都從目前最好的位置出發
  for (const [k, reach] of [[0.07, 2], [0.05, 1], [0.025, 1]] as const) {
    const from = at;
    for (const dr of [-1, 0, 1]) {
      const r = from.r * (1 + dr * k * 0.7);
      for (let j = -reach; j <= reach; j++) {
        for (let i = -reach; i <= reach; i++) {
          const x = from.x + i * k * r, y = from.y + j * k * r;
          if (!vec(sample(p, x - r, y - r, (2 * r) / FINE, FINE, FINE), 0, 0, FINE, FINE_MASK, v)) continue;
          let b = '', s = -1, s2 = -1;
          for (const t of pool) {
            let q = 0;
            for (let z = 0, o = t * n; z < n; z++) q += v[z]! * bank.fine[o + z]!;
            const same = bank.codes[t] === b;
            if (q > s) { if (!same) s2 = s; s = q; b = bank.codes[t]!; } else if (q > s2 && !same) s2 = q;
          }
          if (s > score) { score = s; second = s2; code = b; at = { x, y, r, s }; }
        }
      }
    }
  }
  return { code: score >= ACCEPT && score - second >= LEAD ? code : '', score, x: c.x, y: c.y, r: c.r };
}

const settled = (p: Pixels, spots: readonly Spot[], min: number) => spots.map(c => settle(p, c)).filter(c => c.s >= min);

/** 截圖裡的隊伍頭像，全部同一個大小 */
export function findFaces(p: Pixels, bank: Bank): Face[] {
  // 半解析度掃過所有可能的半徑，用第三高的分數排：一隊至少三隻，零星的雜訊撐不起第三名
  const tries: { s: number; spots: Spot[] }[] = [];
  const max = Math.min(p.height, p.width) / 1.8;
  for (let r = Math.max(10, p.height / 45); r <= max; r *= 1.08) {
    const spots = scan(p, r, HALF);
    if (spots.length > 1) tries.push({ s: (spots[2] ?? spots[1]!).s, spots });
  }
  let r = 0, sum = 0;
  for (const t of tries.sort((a, b) => b.s - a.s).slice(0, 6)) {
    const ok = settled(p, t.spots.slice(0, 8), STAR_MIN);
    const s = ok.reduce((a, b) => a + b.s - 0.6, 0);
    if (s > sum) { sum = s; r = ok.map(c => c.r).sort((a, b) => a - b)[ok.length >> 1]!; }
  }
  // 半徑確定後，用全解析度再掃一次，把粗找漏掉的補回來
  if (!r) return [];
  return settled(p, scan(p, r, FULL).slice(0, 40), STAR_MAYBE)
    .map(c => ({ star: c.s, f: whoIs(p, c, bank) }))
    .filter(({ star, f }) => star >= STAR_MIN || f.code) // 星星列不夠像，但認得出是誰，也算
    .map(({ f }) => f);
}

const mean = (list: readonly number[]) => list.reduce((a, b) => a + b, 0) / list.length;

/**
 * 把頭像分成隊，由上到下、由左到右。距離都用頭像半徑量：
 * 同一隊相鄰的頭像差 2.2～2.7 個半徑，上下兩隊最近 3.2 個；據點頁的兩隊左右緊鄰，會連成六隻，從中間切開。
 */
export function teamsOf(faces: readonly Face[]): Team[] {
  const left = new Set(faces);
  const groups: Face[][] = [];
  for (const f of faces) {
    if (!left.delete(f)) continue;
    const g = [f];
    for (const a of g) {
      for (const b of left) {
        // 同一排中間漏認一隻時，隔著空位也算同一隊
        const reach = Math.abs(a.y - b.y) < a.r * 0.3 ? 4.7 : 2.95;
        if (Math.hypot(a.x - b.x, a.y - b.y) < a.r * reach) { left.delete(b); g.push(b); }
      }
    }
    groups.push(g);
  }
  const rows = groups.flatMap(g => {
    g.sort((a, b) => a.x - b.x);
    const flat = Math.max(...g.map(a => a.y)) - Math.min(...g.map(a => a.y)) < g[0]!.r;
    const half = Math.ceil(g.length / 2);
    return (g.length > 4 ? [g.slice(0, half), g.slice(half)] : [g]).map(t => ({ t, flat, x: mean(t.map(a => a.x)), y: mean(t.map(a => a.y)), r: g[0]!.r }));
  });
  // 騎士團戰的隊少掉一隻時，剩兩隻可能剛好一樣高；同一張圖有別隊是菱形，就整張當騎士團戰
  const gvg = rows.some(g => !g.flat && g.t.length > 1);
  return rows
    // 配置攻擊隊的畫面左邊是自己的隊、右邊是對手，相隔約 10 個半徑；據點頁的兩回合只隔 7 個
    .filter(g => g.flat || !rows.some(o => Math.abs(o.y - g.y) < g.r * 2 && o.x - g.x > g.r * 8.5))
    .filter(g => g.t.length > 1 && g.t.some(f => f.code)) // 要在排除自己的隊之後：對手整隊認不出時，不能改拿自己的隊
    .sort((a, b) => (Math.abs(a.y - b.y) > a.r ? a.y - b.y : a.x - b.x))
    .map(({ t, flat }) => {
      const mode: Mode = flat && !gvg ? 'arena' : 'gvg';
      const codes = [...new Set(t.map(f => f.code).filter(Boolean))];
      // 一排頭像相鄰約 2.2 個半徑，用頭尾距離算這排有幾格
      const size = flat ? Math.max(t.length, Math.round((t.at(-1)!.x - t[0]!.x) / (t[0]!.r * 2.2)) + 1) : t.length;
      return { mode, codes, unknown: Math.max(size, FOES[mode]) - codes.length };
    });
}
