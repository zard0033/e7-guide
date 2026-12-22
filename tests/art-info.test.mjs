// 神器資訊（web/src/content/derived.ts 的 artEffect、artifactInfo；怎麼穿的神器名滑過／點一下）。期望值是手寫的。
import { describe, expect, test } from 'vitest';
import { artEffect } from '../web/src/content/derived.ts';
import { buildSiteData } from '../web/src/content/sitedata.ts';
import { validateContent } from '../web/src/content/validate.ts';
import { iconAssets, loadContent } from './content-load.mjs';

const L = (lv01, lv_max) => ({ lv01, lv_max });

describe('artEffect：@ 換成數值', () => {
  test('@ 對第 1 組、@@ 對第 2 組，1 級～滿級，去掉 .0', () => {
    expect(artEffect('暴擊傷害增加@、速度提升@@。', [L('15.0%', '30.0%'), L('4', '8')])).toBe('暴擊傷害增加15%～30%、速度提升4～8。');
  });
  test('@@@ 對第 3 組；1 級和滿級一樣只寫一個；小數不是 .0 照留', () => {
    expect(artEffect('甲@乙@@丙@@@', [L('1', '2'), L('0', '0'), L('2.5%', '2.5%')])).toBe('甲1～2乙0丙2.5%');
  });
  test('字面的 \n 換成換行', () => {
    expect(artEffect('迴避增加20%。\n迴避時，以@的機率反擊。', [L('25.0%', '50.0%')])).toBe('迴避增加20%。\n迴避時，以25%～50%的機率反擊。');
  });
  test('{ps_referN} 也對第 N 組（惡夢的童話、迷惑羽翼、EXIF Detective 三件）', () => {
    expect(artEffect('以@的機率解除，並造成{ps_refer2}的追加傷害。', [L('40.0%', '80.0%'), L('1000', '2000')])).toBe('以40%～80%的機率解除，並造成1000～2000的追加傷害。');
  });
  test('讀不乾淨就不顯示效果：沒有說明、數值組不夠、有沒代換的 {…}', () => {
    expect(artEffect(undefined, [])).toBeNull();
    expect(artEffect('增加@@', [L('1', '2')])).toBeNull();
    expect(artEffect('依{ps_refer2}增加@', [L('1', '2')])).toBeNull();
    expect(artEffect('依{level}增加@', [L('1', '2')])).toBeNull();
  });
});

test('網站上出現的神器都有星級、讀得乾淨的效果', () => {
  const { content } = validateContent(loadContent(), iconAssets);
  const info = buildSiteData(content, iconAssets).artInfo;
  const used = new Set(content.gear.gear.flatMap(g => g.builds.map(b => b.art)));
  expect([...used].filter(n => !info[n]), '配裝的神器都在官方清單裡').toEqual([]);
  const bad = Object.entries(info).filter(([, a]) => !a.text || a.grade === null).map(([n]) => n);
  expect(bad, '效果讀不出來的神器').toEqual([]);
});
