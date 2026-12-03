// 網站外框：導覽狀態（NavProvider）、頂列、三步或攻略、搜尋面板的掛載點。
import { MotionConfig } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { SITE } from '@/content/load.ts';
import { GuideView } from '@/shell/GuideView.tsx';
import { HOME_MOUNT, SEARCH_MOUNT } from '@/shell/mounts.ts';
import { NavProvider, useNav } from '@/shell/nav.tsx';
import { StepsView } from '@/shell/StepsView.tsx';
import { TopBar } from '@/shell/TopBar.tsx';
import { cn } from '@/ui/cn.ts';

/** 「/」開搜尋（輸入中不搶鍵，舊頁 app.js:292-298） */
function useSlashKey(open: () => void, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const on = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const a = document.activeElement as HTMLElement | null;
      if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return;
      e.preventDefault();
      open();
    };
    document.addEventListener('keydown', on);
    return () => document.removeEventListener('keydown', on);
  }, [open, enabled]);
}

function Shell() {
  const nav = useNav();
  const [searchOpen, setSearchOpen] = useState(false);
  const openSearch = useCallback(() => setSearchOpen(true), []);
  useSlashKey(openSearch, !!SEARCH_MOUNT);
  const Search = SEARCH_MOUNT;
  const Home = HOME_MOUNT;
  if (nav.mode === 'home' && Home) {
    return (
      <>
        <Home onSearch={Search ? openSearch : undefined} />
        {Search && <Search open={searchOpen} onOpenChange={setSearchOpen} />}
      </>
    );
  }
  return (
    <div className={cn('app', nav.wide ? 'is-wide' : 'is-narrow', nav.mode === 'guide' ? 'mode-guide' : 'mode-steps')}>
      <h1 className="sr-only">{SITE.title}</h1>
      <TopBar onSearch={Search ? openSearch : undefined} />
      {nav.mode === 'steps' ? <StepsView /> : <GuideView />}
      {Search && <Search open={searchOpen} onOpenChange={setSearchOpen} />}
    </div>
  );
}

export default function App() {
  return (
    // 3.8：Motion 跟隨系統的「減少動態」
    <MotionConfig reducedMotion="user">
      <NavProvider>
        <Shell />
      </NavProvider>
    </MotionConfig>
  );
}
