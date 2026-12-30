// 截圖辨識的分隊規則（web/src/content/recognize.ts）；認臉要解圖檔，在瀏覽器驗收 a19 測
import { describe, expect, test } from 'vitest';
import { teamsOf } from '../web/src/content/recognize.ts';

const at = (code, x, y) => ({ code, score: 1, x, y, r: 10 });
const diamond = (x, y, a, b, c) => [at(a, x, y), at(b, x + 23, y - 12), at(c, x + 20, y + 14)];

describe('分隊', () => {
  test('一排四隻是競技場，由上到下', () => {
    const row = (y, s) => [...s].map((c, i) => at(c, i * 22, y));
    expect(teamsOf([...row(34, 'EFGH'), ...row(0, 'ABCD')])).toEqual([
      { mode: 'arena', codes: ['A', 'B', 'C', 'D'], unknown: 0 },
      { mode: 'arena', codes: ['E', 'F', 'G', 'H'], unknown: 0 },
    ]);
  });
  test('一排中間漏掉一隻，仍是同一隊並算出缺幾隻', () => {
    expect(teamsOf([at('A', 0, 0), at('C', 44, 0), at('D', 66, 0)])).toEqual([{ mode: 'arena', codes: ['A', 'C', 'D'], unknown: 1 }]);
  });
  test('菱形三隻是騎士團戰，認不出來的算進 unknown', () => {
    expect(teamsOf(diamond(0, 20, 'A', '', 'C'))).toEqual([{ mode: 'gvg', codes: ['A', 'C'], unknown: 1 }]);
  });
  test('據點頁左右兩隊都是對手；配置攻擊隊的左邊是自己，不列', () => {
    expect(teamsOf([...diamond(0, 20, 'A', 'B', 'C'), ...diamond(68, 20, 'D', 'E', 'F')])).toHaveLength(2);
    expect(teamsOf([...diamond(0, 20, 'A', 'B', 'C'), ...diamond(100, 20, 'D', 'E', 'F')]).map(t => t.codes)).toEqual([['D', 'F', 'E']]);
  });
  test('少掉頭尾或最上面那隻，也算出缺幾隻，模式不變', () => {
    expect(teamsOf([at('A', 0, 0), at('B', 22, 0), at('C', 44, 0)])).toEqual([{ mode: 'arena', codes: ['A', 'B', 'C'], unknown: 1 }]);
    const two = [at('A', 0, 20), at('B', 23, 20)];
    expect(teamsOf([...two, ...diamond(0, 90, 'D', 'E', 'F')])[0]).toEqual({ mode: 'gvg', codes: ['A', 'B'], unknown: 1 });
  });
  test('對手整隊認不出來時，不會改拿左邊自己的隊', () => {
    expect(teamsOf([...diamond(0, 20, 'A', 'B', 'C'), ...diamond(100, 20, '', '', '')])).toEqual([]);
  });
  test('單獨一個頭像、或整排都認不出來，不算一隊', () => {
    expect(teamsOf([at('A', 0, 0)])).toEqual([]);
    expect(teamsOf(diamond(0, 0, '', '', ''))).toEqual([]);
  });
});
