// 搜尋面板（D7、計畫 3.7、DESIGN.md「搜尋面板」）。殼管開關、頂列搜尋鈕與「/」快捷鍵，這裡畫面板。
// - 結果和舊頁一模一樣（A5）：攻略、陣容、配裝、養成依分數一張清單（最多 8 筆），後面是原文片段（最多 5 筆）。
//   DESIGN.md 的「攻略／陣容／配裝／角色」四組會打亂分數順序，所以不分組，改在每筆標出它在哪一頁。
// - 刻意不同 6：結果在面板裡、Esc 關面板，範例詞在空白狀態。
// - 鍵盤交給 cmdk（關掉它自帶的篩選）：方向鍵循環、Enter 前往選中的那筆；打字後第一筆預先選取，所以沒動過方向鍵按 Enter
//   就是前往第一筆（同舊頁 app.js:287）。關卡前往時展開外層 details（nav.go 處理）。
// - 位置與動態（階段 5.2）在 search.css：從觸發的搜尋框／搜尋鈕往下展開，鍵盤開關不做動畫。
// - 前往時先關面板、等關完再 go()：Base UI 的捲動鎖解開時會把頁面捲回打開前的位置，在那之前捲動會被蓋掉。
import { BookOpen, ListOrdered, Quote, UserCheck, Users } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CHAPTERS, DATA, GEAR_CODES, HERO, RAW, SITE } from '@/content/load.ts';
import { PLAN_IDS, isStep } from '@/shell/locate.ts';
import type { SearchMountProps } from '@/shell/mounts.ts';
import { useNav } from '@/shell/nav.tsx';
import { Sigil } from '@/ui/glyphs.tsx';
import { Avatar } from '@/ui/hero.tsx';
import { Command, CommandDialog, CommandGroup, CommandInput, CommandItem, CommandList, DialogClose } from './command.tsx';
import { buildCorpus, type CorpusDoc } from './corpus.ts';
import { bestLine, createSearch, highlight, type Hit, type Results } from './engine.ts';
import './search.css';

interface Engine { search(q: string): Results; doc: Map<string, CorpusDoc>; where: Map<string, string> }

/** 每筆結果在哪一頁：攻略章節「七、深淵」（舊頁目錄的寫法，app.js:145），關卡再接群組名；「我的」用章名（我的陣容…，同左側導覽） */
function whereLabels(): Map<string, string> {
  const m = new Map<string, string>();
  const label = new Map(CHAPTERS.map(c => [c.id, isStep(c.id) || !c.num ? c.short : `${c.num}、${c.short}`]));
  for (const ch of CHAPTERS) {
    for (const it of ch.items) {
      if (it.kind === 'stages') for (const r of it.stages) m.set(r.entry, `${label.get(ch.id)}・${it.title}`);
      else m.set(it.id, label.get(ch.id)!);
    }
  }
  for (const t of DATA.teams) m.set(t.id, label.get('ch-teams')!);
  for (const g of DATA.gear.gear) m.set(`gear-${g.code}`, label.get('ch-wardrobe')!);
  for (const id of PLAN_IDS) m.set(id, label.get('ch-plan') ?? '');
  return m;
}

/** 索引第一次打開面板時才建（984 筆，不拖慢首頁） */
let ENGINE: Engine | null = null;
function engine(): Engine {
  if (!ENGINE) {
    const corpus = buildCorpus(DATA);
    ENGINE = {
      search: createSearch(corpus, DATA.aliases.synonyms.map(g => g.names)),
      doc: new Map(corpus.map(d => [d.id, d])),
      where: whereLabels(),
    };
  }
  return ENGINE;
}

function Marked({ text, terms }: { text: string; terms: readonly string[] }) {
  return <>{highlight(text, terms).map(([s, on], i) => (on ? <mark key={i}>{s}</mark> : s))}</>;
}

// 攻略條目也有 gear-、team- 開頭的 id（gear-version、team-answer），所以照資料認，不看前綴
const TEAM_IDS = new Set([...DATA.teams.map(t => t.id), 'my-teams']);
const PLAN = new Set(PLAN_IDS);

function HitIcon({ hit, doc }: { hit: Hit; doc: CorpusDoc }) {
  const code = hit.id.slice(5);
  if (hit.id.startsWith('gear-') && GEAR_CODES.has(code)) {
    return (
      <span className="sp-icon" aria-hidden="true">
        <Avatar code={code} size={32} />
        {HERO.get(code) && <Sigil attr={HERO.get(code)!.attr} className="sp-sigil" />}
      </span>
    );
  }
  // 關卡標題是「主線 3-1-10」「深淵 第92層」：方塊只放數字（數字字型沒有中文字）
  if (hit.kind === 'stage') return <span className="sp-icon sp-num num" aria-hidden="true">{/[0-9]+(?:-[0-9]+)*/.exec(doc.title)?.[0]}</span>;
  const Icon = TEAM_IDS.has(hit.id) ? Users
    : PLAN.has(hit.id) ? ListOrdered
    : hit.id === 'roster' ? UserCheck
    : BookOpen;
  return <span className="sp-icon sp-glyph" aria-hidden="true"><Icon /></span>;
}

function ResultList({ results, eng, onGo, onRaw }: {
  results: Results;
  eng: Engine;
  onGo(id: string): void;
  onRaw(url: string): void;
}) {
  const { terms, guide, raw } = results;
  return (
    <>
      {guide.length > 0 && (
        <CommandGroup heading="結果">
          {guide.map(hit => {
            const d = eng.doc.get(hit.id)!;
            const lines = d.body ? d.body.split('\n') : d.refs ? d.refs.split('\n') : [];
            return (
              <CommandItem key={hit.id} value={hit.id} onSelect={() => onGo(hit.id)} className="sp-item"
                data-search-result="" data-go={hit.id}>
                <HitIcon hit={hit} doc={d} />
                <span className="sp-text">
                  <span className="sp-where">{eng.where.get(hit.id)}</span>
                  <span className="sp-title"><Marked text={d.title} terms={terms} /></span>
                  <span className="sp-sub"><Marked text={bestLine(lines, terms)} terms={terms} /></span>
                </span>
              </CommandItem>
            );
          })}
        </CommandGroup>
      )}
      {raw.length > 0 && (
        <CommandGroup heading="原文片段">
          <p className="sp-note">攻略正文沒收的細節，選了在新分頁開巴哈原樓層。</p>
          {raw.map(hit => {
            const r = RAW.get(hit.id)!;
            const body = r.body.length > 160 ? r.body.slice(0, 160) + '…' : r.body;
            return (
              <CommandItem key={hit.id} value={hit.id} onSelect={() => onRaw(r.url)} className="sp-item"
                data-search-result="" data-raw={hit.id}>
                <span className="sp-icon sp-glyph" aria-hidden="true"><Quote /></span>
                <span className="sp-text">
                  <span className="sp-where">{r.where}</span>
                  <span className="sp-sub sp-raw"><Marked text={body} terms={terms} /></span>
                </span>
              </CommandItem>
            );
          })}
        </CommandGroup>
      )}
    </>
  );
}

export function SearchPanel({ open, onOpenChange }: SearchMountProps) {
  const nav = useNav();
  const [q, setQ] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  /** 選了攻略結果：面板關完才前往 */
  const goAfterClose = useRef<string | null>(null);
  /** 關的動畫結束時讀：期間又被打開就不清查詢（在 layout effect 更新，不在 render 裡寫） */
  const openRef = useRef(open);
  // 選了結果、關的動畫還沒完又打開時，上一次的前往作廢
  useLayoutEffect(() => {
    openRef.current = open;
    if (open) goAfterClose.current = null;
  }, [open]);
  // 建索引要幾百毫秒：頁面閒下來時先建好，打開面板才不會卡；還沒建好就在打開時當場建
  useEffect(() => {
    if (typeof requestIdleCallback === 'function') {
      const h = requestIdleCallback(() => engine(), { timeout: 3000 });
      return () => cancelIdleCallback(h);
    }
    const t = setTimeout(() => engine(), 500);
    return () => clearTimeout(t);
  }, []);
  const eng = open || q ? engine() : null;
  const results = useMemo(() => (eng ? eng.search(q) : null), [eng, q]);

  const onGo = useCallback((id: string) => {
    goAfterClose.current = id;
    onOpenChange(false);
  }, [onOpenChange]);
  const onRaw = useCallback((url: string) => {
    window.open(url, '_blank', 'noopener');
  }, []);

  let body: ReactNode = null;
  if (results && eng) {
    if (!results.query) {
      body = (
        <div className="sp-samples" role="group" aria-label="可以這樣問">
          <span className="sp-samples-h">可以這樣問</span>
          {SITE.examples.map(s => (
            <button type="button" key={s} onClick={() => { setQ(s); inputRef.current?.focus(); }}>{s}</button>
          ))}
        </div>
      );
    } else if (!results.guide.length && !results.raw.length) {
      body = <p className="sp-empty">找不到相關內容。換個說法試試，例如用角色名、模式名或關卡編號（3-4-9、深淵92）。</p>;
    } else {
      body = <ResultList results={results} eng={eng} onGo={onGo} onRaw={onRaw} />;
    }
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={o => onOpenChange(o)}
      onOpenChangeComplete={o => {
        if (o || openRef.current) return; // 關的動畫還沒完又被打開時，不清查詢
        // 關掉時清空查詢（舊頁 Esc 與前往都會清空，app.js:245,282）
        setQ('');
        const id = goAfterClose.current;
        goAfterClose.current = null;
        if (id) nav.go(id, { from: true, unfold: true }); // 跳過去的頁顯示返回鈕
      }}
      title="搜尋"
      description="輸入問題、角色名、模式名或關卡編號"
      className="sp-panel"
      overlayClassName="sp-scrim"
      initialFocus={inputRef}
      // 前往結果時焦點不回到頂列的搜尋鈕（舊頁前往後是 blur，焦點在 body，app.js:247）
      finalFocus={() => goAfterClose.current === null}
    >
      <Command shouldFilter={false} loop label="搜尋攻略" className="sp-cmd">
        <div className="sp-top">
          <CommandInput ref={inputRef} value={q} onValueChange={setQ} placeholder={SITE.searchPlaceholder}
            aria-label="搜尋攻略" data-search-input="" enterKeyHint="search" />
          <DialogClose className="sp-close">關閉</DialogClose>
        </div>
        {/* 手指捲結果時收起手機鍵盤（iOS 不會自己收），多看幾筆；鍵盤選取的 scrollIntoView 不是觸控，不受影響 */}
        <CommandList className="sp-list" onTouchMove={() => { if (document.activeElement === inputRef.current) inputRef.current?.blur(); }}>
          <div data-search-results="" data-search-query={q}>{body}</div>
        </CommandList>
        <p className="sp-keys" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> 選擇　<kbd>Enter</kbd> 前往　<kbd>Esc</kbd> 關閉</p>
      </Command>
    </CommandDialog>
  );
}
