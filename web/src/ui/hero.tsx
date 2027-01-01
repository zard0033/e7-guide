// D3 名字裝飾的 React 元件（DESIGN.md「頭像的四種狀態」「角色晶片」）：內文角色名加屬性色（表格裡和每段第一次出現時帶小頭像）、沒有的角色改灰字、數字加粗、隊伍晶片加頭像、
// 晶片與頭像上沒有的角色只把頭像變灰。比對規則在 web/src/content/names.ts（移植 build/render.js）。全部只加圖與樣式，不改文字（A2）。
//
// 用法：
//   <HeroText text="…" />            一段純文字；在 <Emph on> 底下才會裝飾（舊頁 emphasize 的範圍），prefer 由 <Emph> 給
//   <Emph on prefer={[代碼]}>…</Emph>  開／關裝飾，並指定上下文角色（例如這隊成員）
//   <Emph on seen={[代碼]}>…</Emph>   旁邊已經有頭像的角色，內文不再放（不寫就用 prefer）
//   <NameTag code text />            直接畫一個角色名
//   <TeamChip text note star />       隊伍晶片（.team 的一格）
//   <Avatar code size />              小頭像
import { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from 'react';
import { GEAR_CODES, HERO, HEROES, DATA, avatarSrc } from '@/content/load.ts';
import { nameIndex } from '@/content/names.ts';
import { useRoster } from '@/shell/roster.ts';
import { cn } from './cn.ts';
import { elClass } from './glyphs.tsx';

export const NAMES = nameIndex(HEROES, DATA.aliases);

interface EmphState { on: boolean; prefer: readonly string[]; seen: readonly string[] }
const EmphCtx = createContext<EmphState>({ on: false, prefer: [], seen: [] });

/** 開關名字裝飾。舊頁只裝飾條目內文、關卡筆記、章節開頭說明，且跳過連結、標題、引文、隊伍、表頭（render.js:81,294-296） */
export function Emph({ on, prefer, seen, children }: { on: boolean; prefer?: readonly string[] | undefined; seen?: readonly string[]; children: ReactNode }) {
  const parent = useContext(EmphCtx);
  return <EmphCtx.Provider value={{ on, prefer: prefer ?? parent.prefer, seen: seen ?? prefer ?? parent.seen }}>{children}</EmphCtx.Provider>;
}

/** 使用者有勾角色時，沒勾的才算「沒有」；一隻都沒勾時不標（同舊頁 render.js:192） */
export function useLacking(code: string | undefined): boolean {
  const { owned } = useRoster();
  return !!code && owned.size > 0 && !owned.has(code);
}

export function Avatar({ code, size, className }: { code: string; size: number; className?: string }) {
  const src = avatarSrc(code);
  if (!src) return <span className={cn('av av-none', className)} style={{ width: size, height: size }} aria-hidden="true" />;
  return <img className={cn('av', className)} src={src} width={size} height={size} alt="" loading="lazy" decoding="async" draggable={false} />;
}

/** 有配裝段落的角色才是連結（#gear-<代碼>）；其他角色是一般文字，不像能點 */
export function HeroLink({ code, className, title, children }: { code: string | undefined; className?: string; title?: string; children: ReactNode }) {
  if (code && GEAR_CODES.has(code)) {
    return <a href={`#gear-${code}`} className={cn('hero-link', className)} title={title} data-hero={code}>{children}</a>;
  }
  return <span className={className} title={title} data-hero={code}>{children}</span>;
}

/** 同一隻在這個範圍裡只有第一次出現帶頭像：表格算一格，其他算一條（步驟、說明、條目、選對手頁的一隻對手） */
const FACE_SCOPE = 'td, th, .star-steps > li, .mu-note, .intro, article, section';

/** 內文裡的角色名（舊頁的 b.hn，title 是官方名） */
export function NameTag({ code, text }: { code: string; text: string }) {
  const h = HERO.get(code);
  const lacking = useLacking(code);
  const { seen } = useContext(EmphCtx);
  const ref = useRef<HTMLElement>(null);
  const face = avatarSrc(code) && !seen.includes(code);
  // 「第一次」看的是畫面上的先後，元件自己不知道，掛上後再標；沒標的頭像由 CSS 收起（lazy，不會下載）
  useLayoutEffect(() => {
    const el = ref.current!;
    el.toggleAttribute('data-first', el.closest(FACE_SCOPE)?.querySelector(`:is(b.hn, .chip)[data-hero="${code}"]`) === el);
  }, [code]);
  const tag = (
    <b ref={ref} className={cn('hn', elClass(h?.attr), lacking && 'is-lacking')} title={h?.name} data-hero={code}>
      {face && <Avatar code={code} size={24} className="hn-av" />}{text}
    </b>
  );
  return GEAR_CODES.has(code) ? <a href={`#gear-${code}`} className="hn-link">{tag}</a> : tag;
}

/** 一段純文字；在裝飾範圍內就切出角色名與數字 */
export function HeroText({ text }: { text: string }) {
  const { on, prefer } = useContext(EmphCtx);
  if (!on) return <>{text}</>;
  const segs = NAMES.split(text, prefer);
  if (segs.length === 1 && typeof segs[0] === 'string') return <>{text}</>;
  return (
    <>
      {segs.map((s, i) => typeof s === 'string' ? s
        : s.kind === 'hero' ? <NameTag key={i} code={s.code} text={s.text} />
        : <b key={i} className="nb">{s.text}</b>)}
    </>
  );
}

/** 隊伍晶片（舊頁 .team > span）：認得的角色加頭像、data-hero 是角色代碼；有配裝的可點；star 是舊頁的 <i>＊</i>（補充寫在 title） */
export function TeamChip({ text, note, star }: { text: string; note?: string; star?: boolean }) {
  const code = NAMES.chipCode(text);
  const h = code ? HERO.get(code) : undefined;
  const lacking = useLacking(code);
  return (
    <HeroLink code={code} title={note || undefined} className={cn('chip', elClass(h?.attr), lacking && 'is-lacking', !code && 'chip-none')}>
      {code ? <Avatar code={code} size={24} className="chip-av" /> : <span className="chip-av av-none" aria-hidden="true" />}
      <span className="chip-tx">{text}{star && <i>＊</i>}</span>
    </HeroLink>
  );
}
