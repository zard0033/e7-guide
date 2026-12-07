// 返回鈕（階段 5.3）：從內文連結、搜尋、首頁按鈕跳到別頁後，頂列出現「← 回到〈出發頁〉」，按了等於上一頁，
// 回到原本的位置與開合（nav.tsx 的快照）。手機不一定會按瀏覽器的上一頁，所以要有明顯的鈕。窄螢幕只寫「返回」。
// 不做進場動畫：每次跳轉都會出現，是高頻的東西。
import { ArrowLeft } from 'lucide-react';
import { useNav } from './nav.tsx';

export function BackButton() {
  const nav = useNav();
  if (!nav.back) return null;
  const full = `回到${nav.back.label}`;
  return (
    <button type="button" className="m-btn back-btn" onClick={() => history.back()} aria-label={full} title={full} data-back="">
      <ArrowLeft aria-hidden="true" />
      <span>{nav.wide ? full : '返回'}</span>
    </button>
  );
}
