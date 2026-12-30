// 瀏覽器端：把截圖和站上的小頭像讀成像素，交給 content/recognize.ts 認。圖片不離開這台裝置。
import { HEROES, avatarSrc, icon } from '@/content/load.ts';
import { findFaces, makeBank, teamsOf, type Bank, type Pixels, type Team } from '@/content/recognize.ts';

/** 遊戲換過頭像、官方網站還是舊圖的角色：另外從遊戲截圖裁一張（assets/icons/face/） */
const REDRAWN = ['c1176', 'c2066'];
/** 再大的圖先縮到這個寬度，手機原圖也只要一兩秒 */
const MAX_W = 1920;

async function pixels(b: Blob, bg?: string): Promise<Pixels> {
  const img = await createImageBitmap(b);
  const k = Math.min(1, MAX_W / img.width);
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  const x = c.getContext('2d', { willReadFrequently: true })!;
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
  x.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return x.getImageData(0, 0, c.width, c.height);
}

async function load(): Promise<Bank> {
  const list = HEROES.flatMap(h => {
    const src = avatarSrc(h.code);
    const urls = [...(src ? [src] : []), ...(REDRAWN.includes(h.code) ? [icon(`face/${h.code}.webp`)] : [])];
    return urls.map(url => ({ code: h.code, attr: h.attr, url }));
  });
  return makeBank(await Promise.all(list.map(async ({ code, attr, url }) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`頭像 ${url} 讀取失敗：${res.status}`);
    return { code, attr, img: await pixels(await res.blob(), 'rgb(40 20 20)') };
  })));
}

let bank: Promise<Bank> | undefined;

export async function readTeams(shot: Blob): Promise<Team[]> {
  const p = await pixels(shot);
  bank ??= load().catch((e: unknown) => { bank = undefined; throw e; });
  const b = await bank;
  await new Promise(r => setTimeout(r, 30)); // 先讓「辨識中」畫出來
  return teamsOf(findFaces(p, b));
}
