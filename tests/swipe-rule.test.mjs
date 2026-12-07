// 左右滑切章的判定（web/src/shell/swipeRule.ts）：門檻、方向、頭尾、首頁。
import { describe, expect, test } from 'vitest';
import { SWIPE, SWIPE_SEQ, swipeTo } from '../web/src/shell/swipeRule.ts';
import { RAIL_GROUPS } from '../web/src/shell/pageWords.ts';
import { HOME_VIEW } from '../web/src/shell/locate.ts';

const seq = ['a', 'b', 'c'];

describe('swipeTo', () => {
  test('往左滑＝下一章、往右滑＝上一章', () => {
    expect(swipeTo('b', -100, 0, 400, seq)).toBe('c');
    expect(swipeTo('b', 100, 0, 400, seq)).toBe('a');
  });
  test('頭尾不繞回', () => {
    expect(swipeTo('c', -100, 0, 400, seq)).toBeNull();
    expect(swipeTo('a', 100, 0, 400, seq)).toBeNull();
  });
  test('不在順序裡（首頁）不切', () => {
    expect(swipeTo(HOME_VIEW, -100, 0, 400)).toBeNull();
    expect(SWIPE_SEQ).not.toContain(HOME_VIEW);
  });
  test('拖不夠遠又慢：不切；剛好拖滿門檻：切', () => {
    expect(swipeTo('b', -(SWIPE.dist - 1), 0, 1000, seq)).toBeNull();
    expect(swipeTo('b', -SWIPE.dist, 0, 1000, seq)).toBe('c');
  });
  test('甩得夠快：短距離也切；太短（< flickDist）不切', () => {
    expect(swipeTo('b', -SWIPE.flickDist, 0, SWIPE.flickDist / SWIPE.flickV, seq)).toBe('c');
    expect(swipeTo('b', -(SWIPE.flickDist - 1), 0, 10, seq)).toBeNull();
    expect(swipeTo('b', -SWIPE.flickDist, 0, SWIPE.flickDist / SWIPE.flickV + 20, seq)).toBeNull();
  });
  test('斜向（|dx| ≤ 2|dy|）不切：那是在捲頁', () => {
    expect(swipeTo('b', -200, 100, 400, seq)).toBeNull();
    expect(swipeTo('b', -200, 99, 400, seq)).toBe('c');
  });
  test('預設順序＝左側導覽由上到下、沒有重複', () => {
    expect(SWIPE_SEQ).toEqual(RAIL_GROUPS.flatMap(g => g.ids));
    expect(new Set(SWIPE_SEQ).size).toBe(SWIPE_SEQ.length);
  });
});
