// 外框手寫的章節對照表（web/src/shell/pageWords.ts、web/src/guide/floorMark.ts 的 TRACK_DEFS）和 content/ 對得上。
// 寫錯 id 時頁面不會報錯（導覽少一項、頁標不畫、首頁卡片不能點），所以在這裡擋。
import { describe, expect, test } from 'vitest';
import { PAGE_WORD, RAIL_GROUPS } from '../web/src/shell/pageWords.ts';
import { HOME_VIEW } from '../web/src/shell/locate.ts';
import { TRACK_DEFS } from '../web/src/guide/floorMark.ts';
import { loadContent } from './content-load.mjs';

const c = loadContent();
const chapterIds = c.site.chapters;

describe('章節對照表', () => {
  test('site.json 的章節順序表就是 content/chapters 的全部', () => {
    expect([...chapterIds].sort()).toEqual(Object.keys(c.chapters).sort());
  });
  test('左側導覽：每一章剛好出現一次，沒有不存在的 id', () => {
    const listed = RAIL_GROUPS.flatMap(g => g.ids);
    expect([...listed].sort()).toEqual([...chapterIds].sort());
  });
  test('左側導覽：只有最後一組收起來，外面不超過 10 項', () => {
    expect(RAIL_GROUPS.map(g => !!g.fold)).toEqual(RAIL_GROUPS.map((_, i) => i === RAIL_GROUPS.length - 1));
    expect(RAIL_GROUPS.filter(g => !g.fold).flatMap(g => g.ids).length).toBeLessThanOrEqual(10);
  });
  test('英文頁標：首頁加每一章都有', () => {
    expect(Object.keys(PAGE_WORD).sort()).toEqual([HOME_VIEW, ...chapterIds].sort());
  });
  test('有進度的章都存在，模式名都在 plan.progress 裡', () => {
    for (const [id, d] of Object.entries(TRACK_DEFS)) {
      expect(chapterIds).toContain(id);
      expect(c.plan.progress.map(p => p.mode)).toContain(d.mode);
    }
  });
});
