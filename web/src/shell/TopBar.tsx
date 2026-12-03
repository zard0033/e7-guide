// 外框（方向 F）：≥1100 左欄導覽（Rail）＋主區頂端黏頂搜尋列；<1100 黏頂精簡列（品牌回首頁、目錄、搜尋），目錄開抽屜放同一份導覽。
// 視窗是唯一的捲動者（nav.tsx 的快照與還原都量 window）。<html data-view> 由 nav.tsx 設定，測試用它判斷目前頁。
// 深淺色選單先拿掉（decisions-pending D-1：全站只有 F 深色）；e7-guide-theme 的讀寫照舊在 theme.ts 與 index.html。
import { Dialog } from '@base-ui/react/dialog';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/ui/cn.ts';
import { HOME_VIEW } from './locate.ts';
import { useNav } from './nav.tsx';
import { Rail } from './Rail.tsx';

const SearchIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>;

/** <1100 的目錄抽屜：點了先關抽屜，關完才前往（同搜尋面板；Base UI 解除捲動鎖時會還原捲動位置，前往要在那之後） */
function RailDrawer() {
  const nav = useNav();
  const [open, setOpen] = useState(false);
  const target = useRef<string | null>(null);
  // 換頁（例如從搜尋前往）時抽屜跟著關
  useEffect(() => setOpen(false), [nav.view]);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}
      onOpenChangeComplete={o => {
        if (o) return;
        const id = target.current;
        target.current = null;
        if (id) nav.go(id);
      }}>
      <Dialog.Trigger className="m-btn" data-rail-open="">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>目錄
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="drawer-scrim" />
        <Dialog.Popup className="drawer" finalFocus={() => target.current === null}>
          <Dialog.Title className="sr-only">目錄</Dialog.Title>
          <Rail go={id => { target.current = id; setOpen(false); }} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Frame({ onSearch, children }: { onSearch?: (() => void) | undefined; children: ReactNode }) {
  const nav = useNav();
  return (
    <div className={cn('app frame', nav.wide ? 'is-wide' : 'is-narrow', `mode-${nav.mode}`)}>
      {nav.wide && <Rail />}
      <div className="frame-main">
        <header className="h-top">
          {!nav.wide && (
            <button type="button" className="brand" data-nav={HOME_VIEW} onClick={() => nav.go(HOME_VIEW)} title="回首頁">
              <span className="brand-word">E7 GUIDE</span><span className="brand-sub">第七史詩・原石鑄界</span>
            </button>
          )}
          {onSearch && (nav.wide
            ? (
              <button type="button" className="h-search" onClick={onSearch} aria-keyshortcuts="/" data-search-open="">
                <SearchIcon /><span>問關卡、角色或模式，例如：深淵 92</span><kbd>/</kbd>
              </button>
            )
            : <button type="button" className="m-btn" onClick={onSearch} aria-label="搜尋" data-search-open=""><SearchIcon /></button>)}
          {!nav.wide && <RailDrawer />}
        </header>
        {children}
      </div>
    </div>
  );
}
