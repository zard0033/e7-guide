// 網站外框：導覽狀態（NavProvider）、外框（左側導覽＋黏頂列，shell/Frame.tsx）、首頁／三步／攻略、搜尋面板的掛載點。
import { MotionConfig } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { SITE } from '@/content/load.ts';
import { GuideView } from '@/shell/GuideView.tsx';
import { HOME_MOUNT, SEARCH_MOUNT } from '@/shell/mounts.ts';
import { NavProvider, useNav } from '@/shell/nav.tsx';
import { StepsView } from '@/shell/StepsView.tsx';
import { useInputMode } from '@/shell/inputMode.ts';
import { useDetailsReveal } from '@/shell/reveal.ts';
import { useChapterSwipe } from '@/shell/swipe.ts';
import { Frame } from '@/shell/Frame.tsx';

/** 「/」開搜尋（輸入中不搶鍵，舊頁 app.js:292-298）；Ctrl+K／⌘K 也開（常見的指令面板鍵，輸入中也可以） */
function useSlashKey(open: () => void, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const on = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || typeof e.key !== 'string') return; // 自動填入時 Chrome 會發沒有 key 的 keydown
      if (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey) && !e.shiftKey) {
        e.preventDefault();
        open();
        return;
      }
      if (e.key !== '/' || e.ctrlKey || e.metaKey) return;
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
  useDetailsReveal();
  useInputMode();
  useChapterSwipe();
  const Search = SEARCH_MOUNT;
  const Home = HOME_MOUNT;
  return (
    <>
      <Frame onSearch={Search ? openSearch : undefined}>
        {nav.mode === 'home' && Home ? <Home /> : (
          <>
            <h1 className="sr-only">{SITE.title}</h1>
            {nav.mode === 'steps' ? <StepsView /> : <GuideView />}
          </>
        )}
      </Frame>
      {Search && <Search open={searchOpen} onOpenChange={setSearchOpen} />}
    </>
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
