// 2.6：重跑 tools/convert.py 的結果要等於已 commit 的 content/（計畫第 4 節：content/ 不手改，改了 build/ 要重跑轉換）。
// --check 不寫檔，只比對。會呼叫本機 Python；遷移期間只在本機跑，CI（pages.yml）到階段 4 前不動。
import { spawnSync } from 'node:child_process';
import { expect, test } from 'vitest';
import { ROOT } from './content-load.mjs';

test('重跑轉換＝已 commit 的 content/', { timeout: 120_000 }, () => {
  const r = spawnSync('python', ['-I', '-B', 'tools/convert.py', '--check'], { cwd: ROOT, encoding: 'utf8' });
  expect(r.error, '叫不起 python（要在 PATH 上）').toBeUndefined();
  expect(r.status, `${r.stdout}\n${r.stderr}`).toBe(0);
  expect(r.stdout).toContain('OK content/ 和重跑轉換的結果逐位元相同');
});
