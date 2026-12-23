// 外框（方向 F）：≥1100 左欄導覽（Rail）＋主區頂端黏頂搜尋列；<1100 黏頂精簡列（品牌回首頁、目錄、搜尋），目錄開抽屜放同一份導覽。
// 視窗是唯一的捲動者（nav.tsx 的快照與還原都量 window）。<html data-view> 由 nav.tsx 設定，測試用它判斷目前頁。
// 只有深色（2026-12-04 決定）：沒有深淺色選單，不讀也不寫舊頁的 e7-guide-theme。
import { Drawer } from '@base-ui/react/drawer';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/ui/cn.ts';
import { BackButton } from './BackButton.tsx';
import { HOME_VIEW } from './locate.ts';
import { useNav } from './nav.tsx';
import { Rail } from './Rail.tsx';

const SearchIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>;

/** <1100 的目錄抽屜：往左滑可關；點了先關抽屜，關完才前往（同搜尋面板；Base UI 解除捲動鎖時會還原捲動位置，前往要在那之後） */
function RailDrawer() {
  const nav = useNav();
  const [open, setOpen] = useState(false);
  const target = useRef<string | null>(null);
  // 換頁（例如從搜尋前往）時抽屜跟著關
  useEffect(() => setOpen(false), [nav.view]);
  return (
    <Drawer.Root swipeDirection="left" open={open} onOpenChange={setOpen}
      onOpenChangeComplete={o => {
        if (o) return;
        const id = target.current;
        target.current = null;
        if (id) nav.go(id);
      }}>
      <Drawer.Trigger className="m-btn" data-rail-open="">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>目錄
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop className="drawer-scrim" />
        <Drawer.Viewport className="drawer-viewport">
          <Drawer.Popup className="drawer" finalFocus={() => target.current === null}>
            <Drawer.Title className="sr-only">目錄</Drawer.Title>
            <Drawer.Content className="drawer-content">
              <Rail go={id => { target.current = id; setOpen(false); }} />
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export function Frame({ onSearch, children }: { onSearch?: (() => void) | undefined; children: ReactNode }) {
  const nav = useNav();
  return (
    <div className={cn('frame', !nav.wide && 'is-narrow')}>
      {nav.wide && <Rail />}
      <div className="frame-main">
        <header className="h-top">
          {!nav.wide && (
            <a className="brand" data-nav={HOME_VIEW} href={`#${HOME_VIEW}`} title="回首頁">
              <span className="brand-word">E7 GUIDE</span><span className="brand-sub">第七史詩・原石鑄界</span>
            </a>
          )}
          {!nav.wide && <BackButton />}
          {onSearch && (nav.wide
            ? (
              <button type="button" className="h-search" onClick={onSearch} aria-keyshortcuts="/ Control+K Meta+K" data-search-open="">
                <SearchIcon /><span>問關卡、角色或模式，例如：深淵 101</span><kbd>/</kbd>
              </button>
            )
            : <button type="button" className="m-btn" onClick={onSearch} aria-label="搜尋" data-search-open=""><SearchIcon /></button>)}
          {nav.wide && <BackButton />}
          {!nav.wide && <RailDrawer />}
        </header>
        {children}
      </div>
    </div>
  );
}
