// 導覽（計畫 3.2、D6）：網址只用純 #id；目前顯示哪一頁（view）一律用章節 id 表示，三步也是（ch-roster／ch-teams／ch-wardrobe）。
//
// 開啟順序：history.state 的快照（重新整理、上一頁回來）→ 網址裡合法的 #id → localStorage 的 e7-guide-view → 能配什麼。
// 歷史紀錄（刻意不同 3）：換步驟、換章節、跳到別頁的元素都 pushState；同一頁裡的跳轉 replaceState。
// 每筆紀錄的 state 存 { e7: 1, view, y, scrolls, open, anchor?, from? }，上一頁回來時還原畫面、開合與捲動位置：
// - open：頁內開著的東西。<details> 用「自己的 id#self」或「最近有 id 的祖先#序號」當鍵；React 管的開合（隊伍卡打法）
//   經過 keepOpen.ts，鍵加 k: 前綴。一開一關就記（在點擊那個 task 結束前記好，見檔尾）；回來時在第一次畫之前套上，再捲。
// - anchor：點內文連結跳到別頁時，連結所在、最近有 id 的元素與它當時離視窗頂端多遠。回來時讓它回到同一處
//   （頁高因開合變了也對）；元素不在就用 y。只在離開那一下寫，之後的寫入都不帶。
// - from：從內文連結、搜尋、首頁按鈕跳過來時記出發頁，頂列顯示返回鈕（BackButton.tsx）。導覽、抽屜換頁不記。
// #id：切到它所在的頁、展開外層 <details>、捲到那裡並閃一下；章節本身的 id 捲到頁首。不合法的值忽略。
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CHAPTER, CHAPTERS, DATA } from '@/content/load.ts';
import { keepClear, keepOpen, keepRestore, keepSnapshot, keepSubscribe } from './keepOpen.ts';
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

// 第一次用到才建：web/src/home 會 import 這支，而這支 import 的 mounts.ts 又載入 home，
// 模組載入當下 EXTRA_IDS 可能還沒填好（「now」會漏掉，go('now') 變成什麼都不做）
let LOCATOR: Map<string, string> | undefined;
/** 元素 id 在哪一頁（章節 id）；不認得回傳 undefined */
export const locate = (id: string): string | undefined => (LOCATOR ??= buildLocator(CHAPTERS, DATA.teams, DATA.gear, EXTRA_IDS)).get(id);

interface Anchor { id: string; top: number }
interface Snap { e7: 1; view: string; y: number; scrolls: Record<string, number>; open?: string[]; anchor?: Anchor; from?: string }
type Pending =
  | { kind: 'target'; id: string; flash: boolean; unfold: boolean }
  | { kind: 'top' }
  | { kind: 'restore'; y: number; scrolls: Record<string, number>; open: readonly string[] | undefined; anchor: Anchor | undefined };

const isSnap = (s: unknown): s is Snap =>
  !!s && typeof s === 'object' && (s as Snap).e7 === 1 && typeof (s as Snap).view === 'string' && isView((s as Snap).view);
/** 快照裡的欄位是別人（舊版、手動）寫的也不會壞：型別不對當作沒有 */
const openOf = (s: Snap): string[] | undefined => (Array.isArray(s.open) ? s.open.filter((k): k is string => typeof k === 'string') : undefined);
const fromOf = (s: Snap): string | undefined => (typeof s.from === 'string' && isView(s.from) ? s.from : undefined);
const anchorOf = (s: Snap): Anchor | undefined =>
  s.anchor && typeof s.anchor.id === 'string' && typeof s.anchor.top === 'number' ? s.anchor : undefined;
const restoreOf = (s: Snap): Pending => ({ kind: 'restore', y: s.y, scrolls: s.scrolls, open: openOf(s), anchor: anchorOf(s) });

const KEEP = 'k:';
const keepKeys = (open: readonly string[] | undefined) => (open ?? []).filter(k => k.startsWith(KEEP)).map(k => k.slice(KEEP.length));
/** 內容區的 <details>（導覽、搜尋面板不算） */
const contentDetails = () => document.querySelectorAll<HTMLDetailsElement>('main details');
/** <details> 的鍵：自己有 id 用「id#self」，否則「最近有 id 的祖先 id#它在祖先底下第幾個 details」；祖先不在 main 裡就不記 */
function detailsKey(d: HTMLDetailsElement): string | null {
  if (d.id) return `${d.id}#self`;
  const host = d.parentElement?.closest<HTMLElement>('[id]');
  if (!host?.closest('main')) return null;
  return `${host.id}#${[...host.querySelectorAll('details')].indexOf(d)}`;
}
/** 目前開著的鍵：React 管的（k: 前綴）＋ <details> */
function openKeys(): string[] {
  const out = keepSnapshot().map(k => KEEP + k);
  contentDetails().forEach(d => {
    const k = d.open ? detailsKey(d) : null;
    if (k) out.push(k);
  });
  return out;
}
/** 照快照開合 <details>（都是非受控、預設收起，所以不在清單裡的就收起） */
function applyOpen(keys: readonly string[]) {
  const on = new Set(keys);
  contentDetails().forEach(d => {
    const k = detailsKey(d);
    if (k && d.open !== on.has(k)) d.open = on.has(k);
  });
}

function hashId(): string | null {
  if (location.hash.length < 2) return null;
  try {
    return decodeURIComponent(location.hash.slice(1));
  } catch {
    return null;
  }
}

/** #id 對到的待辦：章節本身捲到頁首，其他元素捲過去並閃一下 */
const toPending = (id: string, view: string, flash = true, unfold = false): Pending => (id === view ? { kind: 'top' } : { kind: 'target', id, flash, unfold });

function boot(): { view: string; from: string | undefined; pending: Pending } {
  const s: unknown = history.state;
  if (isSnap(s)) {
    keepRestore(keepKeys(openOf(s))); // 頁面掛上之前就要在，隊伍卡第一次畫就是展開的
    return { view: s.view, from: fromOf(s), pending: restoreOf(s) };
  }
  const id = hashId();
  const v = id === null ? undefined : locate(id);
  if (id !== null && v) return { view: v, from: undefined, pending: toPending(id, v) };
  const saved = readKey(VIEW_KEY);
  if (saved && isView(saved)) return { view: saved, from: undefined, pending: { kind: 'top' } };
  return { view: DEFAULT_VIEW, from: undefined, pending: { kind: 'top' } };
}

/** 各自捲動的區塊（左側導覽、這章用到誰）標 data-scroll-key，上一頁回來時一起還原 */
function snapScroll(): Pick<Snap, 'y' | 'scrolls'> {
  const scrolls: Record<string, number> = {};
  document.querySelectorAll<HTMLElement>('[data-scroll-key]').forEach(el => {
    scrolls[el.dataset.scrollKey!] = Math.round(el.scrollTop);
  });
  return { y: Math.round(scrollY), scrolls };
}

/** 把目前畫面記進目前這筆紀錄（不新增紀錄）。from 沿用這筆紀錄原本的；anchor 只有離開時（go 跨頁）才給 */
function writeSnap(view: string, url?: string, anchor?: Anchor) {
  const prev: unknown = history.state;
  const from = isSnap(prev) && prev.view === view ? fromOf(prev) : undefined;
  const s: Snap = { e7: 1, view, ...snapScroll(), open: openKeys(), ...(from ? { from } : {}), ...(anchor ? { anchor } : {}) };
  history.replaceState(s, '', url ?? location.href);
}

/** 離開時的錨點：元素要有 id，記它離視窗頂端多遠 */
function anchorAt(el: Element | null | undefined): Anchor | undefined {
  return el?.id ? { id: el.id, top: Math.round(el.getBoundingClientRect().top) } : undefined;
}

/** 返回鈕上的出發頁名稱 */
const viewLabel = (v: string) => (v === HOME_VIEW ? '現在' : CHAPTER.get(v)?.short ?? v);

const stylesReady = () => [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].every(l => l.sheet);

/** unfold（搜尋跳過來）：el 裡面的「細節」「更多」和隊伍卡的「打法」也打開；原文出處、外部資料不開。
 *  展開 el 本身與外層所有 <details>（舊頁 app.js:250 用 closest，目標本身是 details 時也展開） */
function openOuter(el: Element, unfold: boolean) {
  for (let d = el.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.open = true;
  const fold = el.matches('article') ? el.querySelector<HTMLDetailsElement>(':scope > details.fold') : null;
  if (fold) fold.open = true;
  if (unfold) {
    el.querySelectorAll<HTMLDetailsElement>('details.fold, details.more').forEach(d => { d.open = true; });
    const key = el.getAttribute('data-keep');
    if (key) keepOpen(key);
  }
}

const FLASH = 'e7-flash';

/** 跳轉落點閃一下內框（舊頁 app.js:255）：條目 ink 1400ms；配裝角色列閃頂端那條 .gband、gold-ink 1200ms。
 *  用 Web Animations 播，不用 class：換頁淡入（index.css「進場」）的選擇器比較具體，class 的 animation 會被蓋掉。
 *  減少動態時不播。連續跳同一處時先停掉上一次再重播。 */
function flash(el: Element) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const gear = el.classList.contains('gear-sec') ? el.querySelector(':scope > .gband') : null;
  const box = gear ?? el;
  const color = getComputedStyle(document.documentElement).getPropertyValue(gear ? '--gold-ink' : '--ink').trim();
  for (const a of box.getAnimations()) if (a.id === FLASH) a.cancel();
  box.animate(
    [{ boxShadow: `inset 0 0 0 3px ${color}` }, { boxShadow: 'inset 0 0 0 0 transparent' }],
    { id: FLASH, duration: gear ? 1200 : 1400, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
  );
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
  /**
   * 前往任何元素 id（含章節 id）。跨頁 pushState，同頁 replaceState；網址改成 #id。
   * 章節 id 捲到頁首；其他元素展開外層 details、捲過去，flash 預設 true。不認得的 id 回傳 false、什麼都不做。
   * from：跨頁時記出發頁，新頁顯示返回鈕（內文連結、搜尋、首頁按鈕給；導覽、抽屜不給）。
   * unfold：連目標裡面的收合區一起打開（搜尋給）。
   * anchorEl：出發的元素（要有 id），上一頁回來時讓它回到同一處；只有站內連結的點擊處理會給。
   */
  go(id: string, opts?: { flash?: boolean; from?: boolean; unfold?: boolean; anchorEl?: Element | null }): boolean;
  /** 從別頁跳進來（go 的 from）時是出發頁，否則 null。返回鈕按了等於上一頁 */
  back: { view: string; label: string } | null;
  /** ≥1100px：左欄導覽與黏頂搜尋列（以下是精簡列＋抽屜） */
  wide: boolean;
}

const NavCtx = createContext<Nav | null>(null);

export function useNav(): Nav {
  const n = useContext(NavCtx);
  if (!n) throw new Error('useNav 要在 <NavProvider> 裡用');
  return n;
}

export function NavProvider({ children }: { children: ReactNode }) {
  const [init] = useState(boot);
  const [state, setState] = useState<{ view: string; seq: number; from: string | undefined }>({ view: init.view, seq: 0, from: init.from });
  const pending = useRef<Pending | null>(init.pending);
  /** 目前（或剛切過去、還沒畫出來）的頁：每個 setState 換頁的地方同步更新，不在 render 裡寫 */
  const viewRef = useRef(init.view);
  const wide = useMedia('(min-width: 1100px)');

  const nav = useMemo<Nav>(() => {
    const go: Nav['go'] = (id, opts) => {
      const v = locate(id);
      if (!v) return false;
      const cur = viewRef.current;
      pending.current = toPending(id, v, opts?.flash ?? true, opts?.unfold);
      if (v !== cur) {
        writeSnap(cur, undefined, anchorAt(opts?.anchorEl)); // 先把目前這頁的捲動、開合、錨點記進目前這筆紀錄
        keepClear(); // 新的一頁：開合從預設開始
        const from = opts?.from ? cur : undefined;
        history.pushState({ e7: 1, view: v, y: 0, scrolls: {}, ...(from ? { from } : {}) } satisfies Snap, '', '#' + id);
        viewRef.current = v;
        setState(s => ({ view: v, seq: s.seq + 1, from }));
      } else {
        writeSnap(v, '#' + id);
        setState(s => ({ ...s, seq: s.seq + 1 }));
      }
      return true;
    };
    const back = state.from ? { view: state.from, label: viewLabel(state.from) } : null;
    return { view: state.view, mode: state.view === HOME_VIEW ? 'home' : isStep(state.view) ? 'steps' : 'guide', go, back, wide };
  }, [state.view, state.from, wide]);

  // 第一次進來：這筆紀錄標上快照（不新增紀錄），捲動自己管
  useLayoutEffect(() => {
    history.scrollRestoration = 'manual';
    if (!isSnap(history.state)) writeSnap(viewRef.current);
  }, []);

  useEffect(() => {
    writeKey(VIEW_KEY, state.view);
    // 目前頁：給 CSS 與驗收測試用（導覽在抽屜裡沒掛上時也看得到）
    document.documentElement.dataset.view = state.view;
  }, [state.view]);

  // 上一頁回來：開合在第一次畫之前套上（頁面剛掛上、還沒畫），捲動才量得到對的位置
  useLayoutEffect(() => {
    const p = pending.current;
    if (p?.kind === 'restore' && p.open) applyOpen(p.open);
  }, [state.seq]);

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
        openOuter(el, p.unfold);
        el.scrollIntoView({ block: 'start', behavior: 'instant' });
        if (p.flash && !flashed) {
          flash(el);
          flashed = true;
        }
      } else if (p.kind === 'top') {
        scrollTo({ top: 0, behavior: 'instant' });
      } else {
        for (const [k, v] of Object.entries(p.scrolls)) {
          const box = document.querySelector<HTMLElement>(`[data-scroll-key="${k}"]`);
          if (box) box.scrollTop = v;
        }
        const a = p.anchor && document.getElementById(p.anchor.id);
        if (a && p.anchor) scrollTo({ top: a.getBoundingClientRect().top + scrollY - p.anchor.top, behavior: 'instant' });
        else scrollTo({ top: p.y, behavior: 'instant' });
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
      keepClear();
      history.replaceState({ e7: 1, view: v, y: 0, scrolls: {} } satisfies Snap, '', location.href);
      pending.current = toPending(id, v);
      viewRef.current = v;
      setState(s => ({ view: v, seq: s.seq + 1, from: undefined }));
    };
    const onPop = (e: PopStateEvent) => {
      const s: unknown = e.state;
      if (isSnap(s)) {
        keepRestore(keepKeys(openOf(s))); // 在畫之前（setState 之前）放好，頁面掛上時就讀得到
        pending.current = restoreOf(s);
        viewRef.current = s.view;
        setState(st => ({ view: s.view, seq: st.seq + 1, from: fromOf(s) }));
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
      // 內文的連結記出發頁與錨點；導覽、品牌不記
      nav.go(id, { from: !!a.closest('main'), anchorEl: a.closest('main [id]') });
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

  // 開合一變就記進目前這筆紀錄（按瀏覽器上一頁離開時不會經過 go()）；同一段同步程式裡的多次通知合併成一次，導覽途中不記。
  // 要在點擊那個 task 結束前就記好，緊接著的上一頁（popstate）才不會搶先：<details> 用 MutationObserver 盯 open 屬性
  // （回呼是 microtask）；不用 toggle 事件，它另排一個 task，和 popstate 誰先跑沒有保證。也不用 rAF，等下一個畫格更晚。
  useEffect(() => {
    let queued = false;
    let alive = true;
    const later = () => {
      if (queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        if (alive && !pending.current && isSnap(history.state)) writeSnap(viewRef.current);
      });
    };
    const mo = new MutationObserver(records => {
      if (records.some(r => r.target instanceof HTMLDetailsElement && r.target.closest('main'))) later();
    });
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
    const unsub = keepSubscribe(later);
    return () => {
      mo.disconnect();
      unsub();
      alive = false;
    };
  }, []);

  return <NavCtx.Provider value={nav}>{children}</NavCtx.Provider>;
}
