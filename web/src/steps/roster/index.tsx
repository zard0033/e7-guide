// 我有誰（計畫 3.5、DESIGN.md「我有誰 tile」）：上方是角色勾選牆，下方是 roster 條目的說明。
// 功能照舊頁 build/content/roster.js：屬性與星級篩選、名字搜尋、只看已勾、清除（先確認）、複製預覽與備援、複製（D8）。
// 階段 5.3 加：貼上還原（手機 Safari 7 天沒點會清掉儲存，靠之前複製的文字還原）、勾上時那一格的勾彈一下、
// 按篩選鈕時格子淡入（打字不做：每個鍵都會觸發）。動畫用 Web Animations，減少動態時不播。
// 版面照樣張 C：分「有 N」「還沒有 N」兩組，有的頭像右下打勾，沒有的只把頭像變灰。
// 整面牆包在 #roster-app 裡：它是操作介面，tests/baseline/chrome-selectors.json 把它排除在文字比對之外。
// 勾選只經過 useRoster()（e7-guide-roster）；篩選留在畫面狀態，不存。
import { Check } from 'lucide-react';
import { Fragment, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ATTRS } from '@/content/derived.ts';
import { ATTR_NAME, itemsOf } from '@/content/load.ts';
import { Article } from '@/guide/Article.tsx';
import { Stages } from '@/guide/Stages.tsx';
import type { MountModule } from '@/shell/mounts.ts';
import { useRoster } from '@/shell/roster.ts';
import { cn } from '@/ui/cn.ts';
import { Sigil, Stars, elClass } from '@/ui/glyphs.tsx';
import { Avatar } from '@/ui/hero.tsx';
import { GRADES, WALL, copyText, parseCopy, type Parsed, type WallHero } from './copy.ts';
import './roster.css';

/** 篩選（roster.js:19）：grade 0＝全部，attr -1＝全部 */
interface Filter { grade: number; attr: number; q: string; mine: boolean }
const NO_FILTER: Filter = { grade: 0, attr: -1, q: '', mine: false };

const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)'; // --ease-out
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 狀態訊息：預設 2.5 秒後消失，keep 時留著（roster.js:49-53） */
function useMessage() {
  const [text, setText] = useState('');
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const say = useCallback((t: string, keep = false) => {
    setText(t);
    clearTimeout(timer.current);
    if (!keep) timer.current = window.setTimeout(() => setText(''), 2500);
  }, []);
  return [text, say] as const;
}

const Tile = memo(function Tile({ h, on, onToggle }: { h: WallHero; on: boolean; onToggle(code: string, keyboard: boolean): void }) {
  return (
    <li>
      <label className={cn('who-tile', elClass(h.attrKey), on && 'is-on')} data-roster-code={h.code}>
        <input type="checkbox" checked={on} onChange={e => onToggle(h.code, e.currentTarget.matches(':focus-visible'))} />
        <span className="who-av">
          <Avatar code={h.code} size={56} />
          {on && <Check className="who-tick" aria-hidden="true" />}
        </span>
        <span className="who-name">{h.name}</span>
      </label>
    </li>
  );
});

function Wall() {
  const { codes, owned, toggle, replace, saveFailed } = useRoster();
  const [f, setF] = useState<Filter>(NO_FILTER);
  const [confirming, setConfirming] = useState(false);
  const [msg, say] = useMessage();
  const rootRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDetailsElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const refocus = useRef<string | null>(null);
  /** 剛勾上的那一隻：換組重掛後，只有它的勾彈一下（進頁、篩選時重掛的勾不彈） */
  const popped = useRef<string | null>(null);
  const set = (p: Partial<Filter>) => setF(x => ({ ...x, ...p }));
  const [restoring, setRestoring] = useState(false);
  const [pasted, setPasted] = useState('');
  const [plan, setPlan] = useState<Parsed | null>(null);

  // 認得的勾選（WALL 的順序）。存著的認不得的代碼不算數、不顯示，但照存（刻意不同 4）
  const mine = useMemo(() => WALL.filter(h => owned.has(h.code)), [owned]);
  const count = mine.length;
  const q = f.q.trim().toLowerCase();
  const shown = WALL.filter(h => (!f.grade || h.grade === f.grade) && (f.attr < 0 || h.attr === f.attr) && (!q || h.key.includes(q)));
  const have = shown.filter(h => owned.has(h.code));
  const rest = f.mine ? [] : shown.filter(h => !owned.has(h.code));

  // 切換後格子會換到另一組（重新掛上）；用鍵盤切換的，把焦點帶到新位置
  const onToggle = useCallback((code: string, keyboard: boolean) => {
    if (keyboard) refocus.current = code;
    popped.current = code;
    toggle(code);
  }, [toggle]);
  useEffect(() => {
    const pop = popped.current;
    popped.current = null;
    if (pop && !reduced()) {
      rootRef.current?.querySelector(`[data-roster-code="${pop}"] .who-tick`)
        ?.animate([{ opacity: 0, transform: 'scale(0.6)' }, {}], { duration: 160, easing: EASE });
    }
    const code = refocus.current;
    if (!code) return;
    refocus.current = null;
    rootRef.current?.querySelector<HTMLInputElement>(`[data-roster-code="${code}"] input`)?.focus();
  }, [owned]);

  // 按篩選鈕（屬性、星級、只看已勾）時格子區淡入；第一次畫不播
  const firstFilter = useRef(true);
  useEffect(() => {
    if (firstFilter.current) {
      firstFilter.current = false;
      return;
    }
    if (reduced()) return;
    rootRef.current?.querySelectorAll('.who-tiles').forEach(el => el.animate([{ opacity: 0 }, {}], { duration: 120, easing: EASE }));
  }, [f.attr, f.grade, f.mine]);

  // 貼上還原：先解析、顯示認得幾隻，按「確定還原」才整份取代。一隻都不認得時不能還原（亂貼不會清掉勾選）。
  // 存著的認不得的代碼照留（刻意不同 4）。
  const onParse = () => {
    const r = parseCopy(pasted);
    if (!r.codes.length) {
      setPlan(null);
      say('認不得任何角色。請貼上「複製」產生的整段文字。', true);
      return;
    }
    setPlan(r);
    say('');
  };
  const doRestore = () => {
    if (!plan) return;
    const known = new Set(WALL.map(h => h.code));
    replace([...plan.codes, ...codes.filter(c => !known.has(c))]);
    say(`已還原 ${plan.codes.length} 隻。`);
    setPlan(null);
    setPasted('');
    setRestoring(false);
  };
  const closeRestore = () => {
    setRestoring(false);
    setPlan(null);
  };

  // clipboard API 不能用（file://、舊瀏覽器）：打開預覽、選取後用 execCommand（roster.js:117-124）
  const fallback = (t: string) => {
    const d = previewRef.current;
    const ta = textRef.current;
    if (!d || !ta) return;
    d.open = true;
    ta.value = t;
    ta.focus();
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    if (ok) say(`已複製 ${count} 隻角色。`);
    else say('瀏覽器不讓網頁直接複製。下面的內容已選取，請手動複製。', true);
  };

  // 剪貼簿在點擊處理裡直接呼叫，前面不 await（計畫 3.5）
  const onCopy = () => {
    if (!count) {
      say('還沒勾任何角色。');
      return;
    }
    const t = copyText(mine, new Date());
    let p: Promise<void>;
    try {
      p = navigator.clipboard.writeText(t);
    } catch {
      fallback(t);
      return;
    }
    p.then(() => say(`已複製 ${count} 隻角色。`), () => fallback(t));
  };

  const onClear = () => {
    if (count) setConfirming(true);
  };
  const doClear = () => {
    replace([]);
    setConfirming(false);
    say('已清除。');
  };

  return (
    <div id="roster-app" className="who" ref={rootRef}>
      <div className="who-bar">
        <div className="who-row">
          <input
            className="who-q" type="search" value={f.q} placeholder="找角色" aria-label="找角色，名字或暱稱都可以" autoComplete="off" spellCheck={false}
            onChange={e => set({ q: e.target.value })}
            onKeyDown={e => { if (e.key === 'Escape') set({ q: '' }); }}
          />
          <div className="who-seg" role="group" aria-label="屬性">
            {ATTRS.map((a, i) => (
              <button
                key={a} type="button" className={cn('who-attr', elClass(a))} aria-pressed={f.attr === i} aria-label={ATTR_NAME[a]} title={ATTR_NAME[a]}
                data-roster-attr={a} onClick={() => set({ attr: f.attr === i ? -1 : i })}
              >
                <Sigil attr={a} />
              </button>
            ))}
          </div>
        </div>
        <div className="who-row">
          <div className="who-seg" role="group" aria-label="星級">
            {GRADES.map(([g, label]) => (
              <button
                key={g} type="button" className="who-grade" aria-pressed={f.grade === g} aria-label={label} data-roster-grade={g}
                onClick={() => set({ grade: f.grade === g ? 0 : g })}
              >
                <span className="num">{g}</span><span aria-hidden="true"><Stars n={1} /></span>
              </button>
            ))}
          </div>
          <button type="button" className="who-btn" aria-pressed={f.mine} data-roster-action="mine" onClick={() => set({ mine: !f.mine })}>
            只看已勾
          </button>
        </div>
        <div className="who-row who-actions">
          {/* 兩組按鈕用不同 key，換組時整組重新掛上：焦點不會留在原位變成「確定清除」；
              「取消」放在原本「清除」的位置，連點兩下清除不會直接清掉 */}
          {confirming ? (
            <Fragment key="ask">
              <span className="who-ask">清除全部 {count} 隻的勾選？</span>
              <button type="button" className="who-btn" data-roster-action="clear-cancel" autoFocus onClick={() => setConfirming(false)}>取消</button>
              <button type="button" className="who-btn is-danger" data-roster-action="clear-confirm" onClick={doClear}>清除</button>
            </Fragment>
          ) : (
            <Fragment key="idle">
              <span className="who-count">已勾 <b className="num">{count}</b> 隻</span>
              <button type="button" className="who-btn" data-roster-action="clear" onClick={onClear}>清除</button>
              <button type="button" className="who-btn" aria-expanded={restoring} aria-controls="who-restore" data-roster-action="restore"
                onClick={() => (restoring ? closeRestore() : setRestoring(true))}>貼上還原</button>
              <button type="button" className="who-btn is-main" data-roster-action="copy" onClick={onCopy}>複製</button>
            </Fragment>
          )}
        </div>
        {restoring && (
          <div className="who-restore" id="who-restore" data-roster-restore="">
            <label className="who-restore-h" htmlFor="who-paste">貼上之前按「複製」得到的整段文字，就能把勾選找回來。</label>
            <textarea id="who-paste" autoFocus rows={5} value={pasted} spellCheck={false} placeholder="Epic Seven（第七史詩）原石鑄界（Foundry）伺服器　我的角色…"
              onChange={e => { setPasted(e.target.value); setPlan(null); }} />
            {plan ? (
              <div className="who-row">
                <span className="who-ask">
                  認得 {plan.codes.length} 隻
                  {plan.unknown.length > 0 && `，認不得 ${plan.unknown.length} 個：${plan.unknown.join('、')}`}
                  {plan.declared !== null && plan.declared !== plan.codes.length && `；原文寫共 ${plan.declared} 隻，可能沒貼完整`}
                  {count > 0 ? `。會取代目前勾的 ${count} 隻。` : '。'}
                </span>
                <button type="button" className="who-btn" data-roster-action="restore-cancel" onClick={() => setPlan(null)}>取消</button>
                <button type="button" className="who-btn is-main" data-roster-action="restore-confirm" onClick={doRestore}>確定還原</button>
              </div>
            ) : (
              <div className="who-row">
                <button type="button" className="who-btn is-main" data-roster-action="restore-parse" disabled={!pasted.trim()} onClick={onParse}>還原</button>
              </div>
            )}
          </div>
        )}
        <p className="who-msg" role="status">{msg}</p>
        {saveFailed && <p className="who-msg is-warn" role="alert">這個瀏覽器存不了勾選，重新整理後會消失。複製前別關頁面。</p>}
        <details className="who-preview" ref={previewRef}>
          <summary>預覽要複製的內容</summary>
          <textarea ref={textRef} readOnly rows={12} aria-label="要複製的內容" value={copyText(mine, new Date())} />
        </details>
      </div>

      {have.length + rest.length === 0 ? (
        <p className="who-empty">找不到符合的角色。</p>
      ) : (
        <>
          {(have.length > 0 || (!count && !f.mine)) && (
            <p className="who-sub">
              有 <b className="num">{have.length}</b>
              {!count && <span className="who-hint">點頭像，勾你有的角色</span>}
            </p>
          )}
          {have.length > 0 && <ul className="who-tiles">{have.map(h => <Tile key={h.code} h={h} on onToggle={onToggle} />)}</ul>}
          {rest.length > 0 && (
            <>
              <p className="who-sub">還沒有 <b className="num">{rest.length}</b></p>
              <ul className="who-tiles">{rest.map(h => <Tile key={h.code} h={h} on={false} onToggle={onToggle} />)}</ul>
            </>
          )}
        </>
      )}
    </div>
  );
}

function RosterStep() {
  return (
    <div className="who-step">
      <Wall />
      {itemsOf('ch-roster').map(it => (it.kind === 'article' ? <Article key={it.id} it={it} /> : <Stages key={it.id} it={it} />))}
    </div>
  );
}

export const mount: MountModule = { steps: { 'ch-roster': RosterStep } };
