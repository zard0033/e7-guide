// 導覽（計畫 3.2、D6）：網址只用純 #id；目前顯示哪一頁（view）一律用章節 id 表示，三步也是（ch-roster／ch-teams／ch-wardrobe）。
//
// 開啟順序：history.state 的快照（重新整理、上一頁回來）→ 網址裡合法的 #id → localStorage 的 e7-guide-view → 能配什麼。
// 歷史紀錄（刻意不同 3）：換步驟、換章節、跳到別頁的元素都 pushState；同一頁裡的跳轉 replaceState。
// 每筆紀錄的 state 存 { e7: 1, view, y, scrolls }，上一頁回來時還原畫面與捲動位置。
// #id：切到它所在的頁、展開外層 <details>、捲到那裡並閃一下；章節本身的 id 捲到頁首。不合法的值忽略。
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CHAPTER, CHAPTERS, DATA } from '@/content/load.ts';
import { HOME_VIEW, buildLocator, isStep } from './locate.ts';
import { EXTRA_IDS } from './mounts.ts';
import { readKey, writeKey } from './storage.ts';

/** 刻意不同 9：上次停的頁（章節 id；三步也是章節 id） */
export const VIEW_KEY = 'e7-guide-view';
export { HOME_VIEW };
/** 第一次開（沒存過、沒有 #id）開首頁「現在」（2026-12-03 重做：第一屏回答現在該做什麼） */
export const DEFAULT_VIEW = HOME_VIEW;
/** 能當 view 的值：章節 id 或首頁 */
const isView = (v: string) => v === HOME_VIEW || CHAPTER.has(v);
/** 攻略模式的章節（三步以外的 15 章），照 site.json 的順序 */
export const GUIDE_CHAPTERS: readonly string[] = CHAPTERS.filter(c => !isStep(c.id)).map(c => c.id);

// 第一次用到才建：web/src/home 會 import 這支，而這支 import 的 mounts.ts 又載入 home，
// 模組載入當下 EXTRA_IDS 可能還沒填好（「now」會漏掉，go('now') 變成什麼都不做）
let LOCATOR: Map<string, string> | undefined;
/** 元素 id 在哪一頁（章節 id）；不認得回傳 undefined */
export const locate = (id: string): string | undefined => (LOCATOR ??= buildLocator(CHAPTERS, DATA.teams, DATA.gear, EXTRA_IDS)).get(id);

interface Snap { e7: 1; view: string; y: number; scrolls: Record<string, number> }
type Pending =
  | { kind: 'target'; id: string; flash: boolean }
  | { kind: 'top' }
  | { kind: 'restore'; y: number; scrolls: Record<string, number> };

const isSnap = (s: unknown): s is Snap =>
  !!s && typeof s === 'object' && (s as Snap).e7 === 1 && typeof (s as Snap).view === 'string' && isView((s as Snap).view);

function hashId(): string | null {
  if (location.hash.length < 2) return null;
  try {
    return decodeURIComponent(location.hash.slice(1));
  } catch {
    return null;
  }
}

/** #id 對到的待辦：章節本身捲到頁首，其他元素捲過去並閃一下 */
const toPending = (id: string, view: string, flash = true): Pending => (id === view ? { kind: 'top' } : { kind: 'target', id, flash });

function boot(): { view: string; pending: Pending } {
  const s: unknown = history.state;
  if (isSnap(s)) return { view: s.view, pending: { kind: 'restore', y: s.y, scrolls: s.scrolls } };
  const id = hashId();
  const v = id === null ? undefined : locate(id);
  if (id !== null && v) return { view: v, pending: toPending(id, v) };
  const saved = readKey(VIEW_KEY);
  if (saved && isView(saved)) return { view: saved, pending: { kind: 'top' } };
  return { view: DEFAULT_VIEW, pending: { kind: 'top' } };
}

/** 各自捲動的區塊（寬螢幕三欄、側欄）標 data-scroll-key，上一頁回來時一起還原 */
function snapScroll(): Pick<Snap, 'y' | 'scrolls'> {
  const scrolls: Record<string, number> = {};
  document.querySelectorAll<HTMLElement>('[data-scroll-key]').forEach(el => {
    scrolls[el.dataset.scrollKey!] = Math.round(el.scrollTop);
  });
  return { y: Math.round(scrollY), scrolls };
}

/** 把目前畫面記進目前這筆紀錄（不新增紀錄） */
function writeSnap(view: string, url?: string) {
  history.replaceState({ e7: 1, view, ...snapScroll() } satisfies Snap, '', url ?? location.href);
}

const stylesReady = () => [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].every(l => l.sheet);

/** 展開 el 本身與外層所有 <details>（舊頁 app.js:250 用 closest，目標本身是 details 時也展開） */
function openOuter(el: Element) {
  for (let d = el.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.open = true;
}

function flash(el: Element) {
  el.classList.remove('flash');
  void (el as HTMLElement).offsetWidth; // 連續跳同一處時重新開始動畫
  el.classList.add('flash');
  setTimeout(() => el.classList.remove('flash'), 1400);
}

function useMedia(query: string): boolean {
  const [on, setOn] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const m = matchMedia(query);
    const f = () => setOn(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [query]);
  return on;
}

export interface Nav {
  /** 目前的頁：章節 id（三步是 ch-roster／ch-teams／ch-wardrobe），首頁是 HOME_VIEW */
  view: string;
  mode: 'home' | 'steps' | 'guide';
  /** 按「攻略」時開哪一章：這次看過的最後一章，沒有就是第一章 */
  lastGuide: string;
  /**
   * 前往任何元素 id（含章節 id）。跨頁 pushState，同頁 replaceState；網址改成 #id。
   * 章節 id 捲到頁首；其他元素展開外層 details、捲過去，flash 預設 true。不認得的 id 回傳 false、什麼都不做。
   */
  go(id: string, opts?: { flash?: boolean }): boolean;
  /** ≥1100px：三步並排三欄、攻略有右側「這章用到誰」 */
  wide: boolean;
  /** ≥1280px：攻略的章節選單是左欄（以下是下拉） */
  rail: boolean;
}

const NavCtx = createContext<Nav | null>(null);

export function useNav(): Nav {
  const n = useContext(NavCtx);
  if (!n) throw new Error('useNav 要在 <NavProvider> 裡用');
  return n;
}

export function NavProvider({ children }: { children: ReactNode }) {
  const [init] = useState(boot);
  const [state, setState] = useState({ view: init.view, seq: 0 });
  const pending = useRef<Pending | null>(init.pending);
  const viewRef = useRef(init.view);
  viewRef.current = state.view;
  const [lastGuide, setLastGuide] = useState(() => {
    if (GUIDE_CHAPTERS.includes(init.view)) return init.view;
    const saved = readKey(VIEW_KEY);
    return saved && GUIDE_CHAPTERS.includes(saved) ? saved : GUIDE_CHAPTERS[0]!;
  });
  const wide = useMedia('(min-width: 1100px)');
  const rail = useMedia('(min-width: 1280px)');

  const nav = useMemo<Nav>(() => {
    const go: Nav['go'] = (id, opts) => {
      const v = locate(id);
      if (!v) return false;
      const cur = viewRef.current;
      if (v !== cur) {
        writeSnap(cur); // 先把目前這頁的捲動位置記進目前這筆紀錄
        history.pushState({ e7: 1, view: v, y: 0, scrolls: {} } satisfies Snap, '', '#' + id);
      } else {
        writeSnap(v, '#' + id);
      }
      pending.current = toPending(id, v, opts?.flash ?? true);
      setState(s => ({ view: v, seq: s.seq + 1 }));
      return true;
    };
    return { view: state.view, mode: state.view === HOME_VIEW ? 'home' : isStep(state.view) ? 'steps' : 'guide', lastGuide, go, wide, rail };
  }, [state.view, lastGuide, wide, rail]);

  // 第一次進來：這筆紀錄標上快照（不新增紀錄），捲動自己管
  useLayoutEffect(() => {
    history.scrollRestoration = 'manual';
    if (!isSnap(history.state)) writeSnap(viewRef.current);
  }, []);

  useEffect(() => {
    writeKey(VIEW_KEY, state.view);
    if (GUIDE_CHAPTERS.includes(state.view)) setLastGuide(state.view);
  }, [state.view]);

  // 畫好之後才捲：目標可能要等這一頁掛上去，版面也可能因字型、圖片晚到而位移，所以連套三個畫格
  useEffect(() => {
    const p = pending.current;
    if (!p) return;
    let raf = 0;
    let applied = 0;
    let flashed = false;
    const t0 = performance.now();
    const finish = () => {
      pending.current = null;
      document.documentElement.dataset.ready = '1';
      writeSnap(viewRef.current);
    };
    const step = () => {
      // 模組腳本不等樣式表：樣式還沒套上時量到的位置是錯的，先等（最多 5 秒）
      if (!stylesReady() && performance.now() - t0 < 5000) {
        raf = requestAnimationFrame(step);
        return;
      }
      if (p.kind === 'target') {
        const el = document.getElementById(p.id);
        if (!el) {
          if (performance.now() - t0 < 2000) raf = requestAnimationFrame(step);
          else finish();
          return;
        }
        openOuter(el);
        el.scrollIntoView({ block: 'start', behavior: 'instant' });
        if (p.flash && !flashed) {
          flash(el);
          flashed = true;
        }
      } else if (p.kind === 'top') {
        document.querySelectorAll<HTMLElement>(`[data-scroll-key="col-${viewRef.current}"]`).forEach(el => { el.scrollTop = 0; });
        scrollTo({ top: 0, behavior: 'instant' });
      } else {
        for (const [k, v] of Object.entries(p.scrolls)) {
          const box = document.querySelector<HTMLElement>(`[data-scroll-key="${k}"]`);
          if (box) box.scrollTop = v;
        }
        scrollTo({ top: p.y, behavior: 'instant' });
      }
      if (++applied < 3) raf = requestAnimationFrame(step);
      else finish();
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [state.seq]);

  // 上一頁／下一頁；手動改網址的 #id（state 是空的）當成深連結
  useEffect(() => {
    const fromHash = () => {
      const id = hashId();
      const v = id === null ? undefined : locate(id);
      if (id === null || !v) return;
      history.replaceState({ e7: 1, view: v, y: 0, scrolls: {} } satisfies Snap, '', location.href);
      pending.current = toPending(id, v);
      setState(s => ({ view: v, seq: s.seq + 1 }));
    };
    const onPop = (e: PopStateEvent) => {
      const s: unknown = e.state;
      if (isSnap(s)) {
        pending.current = { kind: 'restore', y: s.y, scrolls: s.scrolls };
        setState(st => ({ view: s.view, seq: st.seq + 1 }));
      } else fromHash();
    };
    const onHash = () => {
      if (!isSnap(history.state)) fromHash();
    };
    addEventListener('popstate', onPop);
    addEventListener('hashchange', onHash);
    return () => {
      removeEventListener('popstate', onPop);
      removeEventListener('hashchange', onHash);
    };
  }, []);

  // 站內連結 <a href="#id">（內文、頭像、章節選單）一律走 go()；不認得的 id 交給瀏覽器
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href^="#"]');
      if (!a) return;
      let id: string;
      try {
        id = decodeURIComponent(a.getAttribute('href')!.slice(1));
      } catch {
        return;
      }
      if (!locate(id)) return;
      e.preventDefault();
      nav.go(id);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [nav]);

  // 捲動停下來時把位置記進目前這筆紀錄，上一頁／下一頁回來才回得到原位
  useEffect(() => {
    let t = 0;
    const onScroll = () => {
      clearTimeout(t);
      t = window.setTimeout(() => {
        if (!pending.current && isSnap(history.state)) writeSnap(viewRef.current);
      }, 300);
    };
    addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      removeEventListener('scroll', onScroll, { capture: true });
      clearTimeout(t);
    };
  }, []);

  return <NavCtx.Provider value={nav}>{children}</NavCtx.Provider>;
}
