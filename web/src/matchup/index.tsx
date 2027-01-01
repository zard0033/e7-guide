// 選對手配陣容（ch-matchup）：選對面的角色，給你現在排得出來的隊和每隻對手的處理方式。
// 規則在 content/matchup.ts（純函式）；這裡只管選人和畫面。練沒練好看進度快照，有沒有再加上「我的角色」的勾選。
// 選好的人留在模組變數：換頁看配裝再回來還在，重新整理就清空（不寫 localStorage）。
import { ImagePlus, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ATTRS, JOB } from '@/content/derived.ts';
import { ATTR_NAME, DATA, HERO, bigAvatarSrc } from '@/content/load.ts';
import {
  FOES, arenaPick, arenaTeams, commonAnswers, commonFoes, gvgPick, nearRecords, readyHeroes, type ArenaTeam, type Attack, type Mode, type Readiness,
} from '@/content/matchup.ts';
import type { Team } from '@/content/recognize.ts';
import type { Teams } from '@/content/schema.ts';
import { Html } from '@/blocks/Html.tsx';
import type { MountModule } from '@/shell/mounts.ts';
import { useRoster } from '@/shell/roster.ts';
import { WALL } from '@/steps/roster/copy.ts';
import { PlayList } from '@/steps/teams/PlayList.tsx';
import { cn } from '@/ui/cn.ts';
import { elClass } from '@/ui/glyphs.tsx';
import { Avatar, Emph, HeroLink, NameTag } from '@/ui/hero.tsx';
import { readTeams } from './shot.ts';
import './matchup.css';

const M = DATA.matchups;
const C = DATA.counters;
const READY = readyHeroes(DATA.snapshot);
const NOTE = new Map(C.notes.map(n => [n.code, n]));
const MODES: readonly (readonly [Mode, string])[] = [['gvg', '騎士團戰'], ['arena', '競技場']];
/** 沒打字時先列出來的角色：騎士團戰照出現在防守裡的場數；競技場是有寫處理方式的 */
const COMMON: Record<Mode, readonly string[]> = { gvg: commonFoes(M).slice(0, 24), arena: C.notes.map(n => n.code) };
const SHOW = 4;

const nameOf = (c: string) => HERO.get(c)?.name ?? c;
const pct = (w: number, n: number) => `${Math.round((w / n) * 1000) / 10}%`;
const n = (x: number) => x.toLocaleString('en-US');
const names = (cs: readonly string[]) => cs.map(nameOf).join('、');

interface Picked { mode: Mode; foes: Record<Mode, readonly string[]>; out: readonly string[] }
let kept: Picked = { mode: 'gvg', foes: { gvg: [], arena: [] }, out: [] };

type StateOf = (code: string) => Readiness;
const STATE: Record<Readiness, string> = { ready: '', train: '沒練好', none: '沒有' };

function Member({ code, state }: { code: string; state: Readiness }) {
  const h = HERO.get(code);
  const src = bigAvatarSrc(code);
  return (
    <li className={cn('mu-m', elClass(h?.attr), state !== 'ready' && 'is-off')}>
      <HeroLink code={code} className="mu-m-in">
        <span className="mu-m-av">{src && <img src={src} width={56} height={56} alt="" loading="lazy" decoding="async" draggable={false} />}</span>
        <span className="mu-m-name">{nameOf(code)}</span>
        {state !== 'ready' && <span className="mu-m-tag">{STATE[state]}</span>}
      </HeroLink>
    </li>
  );
}

const sameTeam = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every(c => b.includes(c));

function Play({ t }: { t: Teams[number] }) {
  return (
    <details className="mu-play">
      <summary>你的「{t.short}」打法</summary>
      <Emph on prefer={t.members}><PlayList html={t.play} /></Emph>
    </details>
  );
}

function AttackCard({ x, foes, stateOf }: { x: Attack; foes: readonly string[]; stateOf: StateOf }) {
  const mine = DATA.teams.find(t => t.mode === 'gvg' && sameTeam(t.members, x.team));
  const rest = x.against.map(d => d.d.filter(c => !foes.includes(c)));
  const exact = rest.every(r => !r.length);
  const unseen = foes.filter(c => !x.against.some(d => d.d.includes(c)));
  return (
    <article className="mu-card">
      <ol className="mu-team">{x.team.map(c => <Member key={c} code={c} state={stateOf(c)} />)}</ol>
      <p className="mu-num"><b className="num">{pct(x.wins, x.battles)}</b><span>{n(x.battles)} 場贏 {n(x.wins)} 場</span></p>
      {!exact && (
        <p className="mu-basis">
          打的是{x.against.length > 1 ? ` ${x.against.length} 種` : ''}相近的防守，例如{names(x.against[0]!.d)}
        </p>
      )}
      {unseen.length > 0 && <p className="mu-warn">這些紀錄沒碰過{names(unseen)}，出隊前先看下面怎麼處理。</p>}
      {mine && <Play t={mine} />}
    </article>
  );
}

function Cards({ list, foes, stateOf }: { list: readonly Attack[]; foes: readonly string[]; stateOf: StateOf }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <div className="mu-cards">{(all ? list : list.slice(0, SHOW)).map(x => <AttackCard key={x.team.join()} x={x} foes={foes} stateOf={stateOf} />)}</div>
      {list.length > SHOW && <button type="button" className="mu-btn" onClick={() => setAll(a => !a)}>{all ? '只看前幾隊' : `再看 ${list.length - SHOW} 隊`}</button>}
    </>
  );
}

function Gvg({ foes, out, stateOf }: { foes: readonly string[]; out: ReadonlySet<string>; stateOf: StateOf }) {
  const r = useMemo(() => gvgPick(M, foes, stateOf, out), [foes, out, stateOf]);
  const full = foes.length === FOES.gvg;
  const same = r.ready.same;
  const head = !full && same === foes.length ? `有${names(foes)}的防守，你能出的隊`
    : same === FOES.gvg ? '打這組防守，你能出的隊'
    : `沒有完全相同的紀錄可用，參考有 ${same} 隻相同的防守`;
  return (
    <>
      {full && (
        <p className="mu-sum">
          {r.exact ? <>E7GW 看到這組防守 {n(r.exact.n)} 場{r.exact.hold !== undefined && `，守住 ${r.exact.hold}%`}（紀錄到 {r.exact.at}）。</> : <>E7GW 沒有這組防守的紀錄。</>}
        </p>
      )}
      <section className="mu-sec" data-matchup="ready">
        <h3>{r.ready.teams.length ? head : '現在沒有能出的隊'}</h3>
        {r.ready.teams.length
          ? <Cards key={foes.join()} list={r.ready.teams} foes={foes} stateOf={stateOf} />
          : <p>相近防守的常用隊伍裡，沒有三隻都練好、又還能上場的。先看下面每隻怎麼處理。</p>}
      </section>
      {r.train.length > 0 && (
        <section className="mu-sec" data-matchup="train">
          <h3>練好就能用</h3>
          <Cards key={foes.join()} list={r.train} foes={foes} stateOf={stateOf} />
        </section>
      )}
      {r.lacking > 0 && <p className="mu-basis">另外 {r.lacking} 種隊伍要用到你沒有的角色，沒列出來。</p>}
    </>
  );
}

const Guess = () => <span className="mu-guess">推論</span>;

const Roster = ({ codes, stateOf }: { codes: readonly string[]; stateOf: StateOf }) => (
  <ol className="mu-team">{codes.map(c => <Member key={c} code={c} state={stateOf(c)} />)}</ol>
);

function ArenaCard({ t, stateOf }: { t: ArenaTeam; stateOf: StateOf }) {
  const mine = DATA.teams.find(x => x.mode === 'arena' && sameTeam(x.members, t.members));
  const open = t.cover.filter(x => !x.by.length).map(x => x.foe);
  return (
    <article className="mu-card">
      <Roster codes={t.members} stateOf={stateOf} />
      <ul className="mu-ul">{t.cover.filter(x => x.by.length).map(x => <li key={x.foe}>{nameOf(x.foe)}：用{names(x.by)}</li>)}</ul>
      {open.length > 0 && <p className="mu-warn">沒人專門處理{names(open)}，先看下面的對策。</p>}
      <p className="mu-basis">
        {t.trio ? `${names(t.trio.team)}在騎士團戰打有${names(t.trio.foes)}的防守，${n(t.trio.battles)} 場贏 ${n(t.trio.wins)} 場。` : '這幾隻沒有一起打這些對手的紀錄。'}
      </p>
      {mine && <Play t={mine} />}
    </article>
  );
}

function Arena({ foes, stateOf }: { foes: readonly string[]; stateOf: StateOf }) {
  const r = useMemo(() => arenaPick(C.arena, DATA.teams, foes), [foes]);
  const near = useMemo(() => nearRecords(C.arena.records, foes), [foes]);
  const made = useMemo(() => (r.team ? arenaTeams(C, M, DATA.teams, READY, foes) : []), [r, foes]);
  return (
    <>
      {r.record && (
        <section className="mu-sec" data-matchup="record">
          <h3>打贏過這四隻的隊</h3>
          <article className="mu-card"><Roster codes={r.record.mine} stateOf={stateOf} /><p className="mu-basis">{r.record.note}</p></article>
        </section>
      )}
      {near.length > 0 && (
        <section className="mu-sec" data-matchup="near">
          <h3>打贏過三隻相同的隊</h3>
          <div className="mu-cards">
            {near.map(x => (
              <article key={x.record.foes.join()} className="mu-card">
                <Roster codes={x.record.mine} stateOf={stateOf} />
                <p>那場對面有{nameOf(x.was)}{x.now ? `，這場換成${nameOf(x.now)}` : ''}。</p>
                <p className="mu-basis">{x.record.note}</p>
              </article>
            ))}
          </div>
        </section>
      )}
      <section className="mu-sec" data-matchup="arena">
        {!r.team ? <><h3>先換對手</h3><p><Html html={r.rule.why} /></p></>
          : made.length ? (
            <>
              <h3>{foes.length > 1 ? `照這 ${foes.length} 隻的對策排的隊` : '照對策排的隊'}<Guess /></h3>
              <div className="mu-cards">{made.map(t => <ArenaCard key={t.members.join()} t={t} stateOf={stateOf} />)}</div>
              <p className="mu-basis">最前面的最推薦。騎士團戰是三打三，競技場勝率不會一樣；站位沒有資料，要自己排。</p>
            </>
          ) : (
            <>
              <h3>用{r.team.short}</h3>
              <article className="mu-card"><Roster codes={r.members} stateOf={stateOf} /><p>你練好的角色裡，沒有專門處理這幾隻的。{r.rule.foes.length ? <Html html={r.rule.why} /> : '先用平常這隊。'}</p><Play t={r.team} /></article>
            </>
          )}
      </section>
    </>
  );
}

function FoeNote({ code, mode }: { code: string; mode: Mode }) {
  const x = NOTE.get(code);
  const often = useMemo(() => (mode === 'gvg' ? commonAnswers(M, code, READY) : []), [code, mode]);
  return (
    <li className="mu-note">
      <h4><NameTag code={code} text={nameOf(code)} /></h4>
      {x ? (
        <>
          <p><span className="mu-k">特點</span><Html html={x.does} /></p>
          <p><span className="mu-k">對策</span><Html html={x.answer} />{x.guess && <Guess />}</p>
          {x.use.length > 0 && <p className="mu-use"><span className="mu-k">可用</span>{x.use.map(c => <NameTag key={c} code={c} text={nameOf(c)} />)}</p>}
        </>
      ) : <p className="mu-basis">還沒整理這隻的處理方式。</p>}
      {often.length > 0 && (
        <p className="mu-basis">
          對面有這隻、進攻方打贏的場次裡，你練好的角色最常出現的是{often.map(o => `${nameOf(o.code)} ${Math.round(o.share * 100)}%`).join('、')}。
        </p>
      )}
      {x && <p className="mu-basis"><a href={x.src} target="_blank" rel="noopener">技能出處</a></p>}
    </li>
  );
}

/** 選人格子。on：已選的；用鍵盤也能操作（一般按鈕） */
function Grid({ codes, on, onPick, disabled }: { codes: readonly string[]; on: ReadonlySet<string>; onPick(code: string): void; disabled: boolean }) {
  return (
    <ul className="mu-grid">
      {codes.map(c => (
        <li key={c}>
          <button type="button" className={cn('mu-tile', elClass(HERO.get(c)?.attr), on.has(c) && 'is-on')} aria-pressed={on.has(c)}
            disabled={disabled && !on.has(c)} data-matchup-code={c} onClick={() => onPick(c)}>
            <span className="mu-tile-av"><Avatar code={c} size={48} /></span>
            <span className="mu-tile-name">{nameOf(c)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Picker({ label, common, max, on, onPick, children }: {
  label: string; common: readonly string[]; max: number; on: readonly string[]; onPick(code: string): void; children?: ReactNode;
}) {
  const [q, setQ] = useState('');
  const [attr, setAttr] = useState('');
  const [job, setJob] = useState('');
  const key = q.trim().toLowerCase();
  const found = key ? WALL.filter(h => h.key.includes(key)).map(h => h.code)
    : attr || job ? WALL.filter(({ code }) => {
      const h = HERO.get(code);
      return (!attr || h?.attr === attr) && (!job || h?.job === job);
    }).map(h => h.code)
    : common;
  return (
    <div className="mu-picker">
      <input className="mu-q" type="search" value={q} placeholder="找角色，名字或暱稱都可以" aria-label={label} autoComplete="off" spellCheck={false}
        onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setQ(''); }} />
      {children}
      {!key && (
        <details className="fold mu-filter">
          <summary>依屬性、職業找</summary>
          <div className="mu-seg" role="group" aria-label="列出哪些角色">
            <button type="button" className="mu-btn" aria-pressed={!attr && !job} data-matchup-attr="common" onClick={() => { setAttr(''); setJob(''); }}>常見</button>
            {ATTRS.map(a => <button key={a} type="button" className="mu-btn" aria-pressed={attr === a} data-matchup-attr={a} onClick={() => setAttr(attr === a ? '' : a)}>{ATTR_NAME[a]}</button>)}
          </div>
          <div className="mu-seg" role="group" aria-label="職業">
            {Object.entries(JOB).map(([j, label]) => <button key={j} type="button" className="mu-btn" aria-pressed={job === j} data-matchup-job={j} onClick={() => setJob(job === j ? '' : j)}>{label}</button>)}
          </div>
        </details>
      )}
      {found.length
        ? <Grid codes={found} on={new Set(on)} disabled={on.length >= max} onPick={c => { onPick(c); setQ(''); }} />
        : <p className="mu-basis">找不到符合的角色。</p>}
    </div>
  );
}

const SHOT_FAIL = '這張圖找不到對手的圓形頭像。騎士團戰截「配置攻擊隊」或據點頁，競技場截「交戰對手」或「戰鬥紀錄」，只截遊戲畫面。角色全身站在場上的那頁認不出來。';

/** 貼截圖選對手：Ctrl+V 或選圖片。圖片只在瀏覽器裡處理，不會上傳 */
function Shot({ mode, foes, onTeam }: { mode: Mode; foes: readonly string[]; onTeam(t: Team): void }) {
  const [state, setState] = useState<{ busy?: boolean; error?: string; teams?: readonly Team[]; at?: number }>({});
  const file = useRef<HTMLInputElement>(null);
  const turn = useRef(0);
  const pick = (teams: readonly Team[], at: number) => { setState({ teams, at }); onTeam(teams[at]!); };
  const read = async (img: Blob) => {
    const mine = ++turn.current;
    setState({ busy: true });
    try {
      const teams = await readTeams(img);
      if (mine !== turn.current) return;
      if (teams.length) pick(teams, 0); else setState({ error: SHOT_FAIL });
    } catch (e) {
      console.error(e);
      if (mine === turn.current) setState({ error: '這張圖讀不進來，換一張或重新整理再試。' });
    }
  };
  const latest = useRef(read);
  latest.current = read;
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      // 在輸入框貼文字（剪貼簿可能同時帶圖）照常貼上
      if (e.target instanceof HTMLInputElement && e.clipboardData?.getData('text/plain')) return;
      const img = [...(e.clipboardData?.files ?? [])].find(f => f.type.startsWith('image/'));
      if (img) { e.preventDefault(); void latest.current(img); }
    };
    document.addEventListener('paste', onPaste);
    return () => { turn.current++; document.removeEventListener('paste', onPaste); };
  }, []);
  const { teams, at = 0 } = state;
  const now = teams?.[at];
  // 補選之後跟著變少；重選或換模式就不再提
  const missing = now?.mode === mode && foes.length ? Math.min(now.unknown, FOES[mode] - foes.length) : 0;
  return (
    <div className="mu-shot">
      <button type="button" className="mu-btn" disabled={state.busy} onClick={() => file.current?.click()}><ImagePlus aria-hidden="true" />{state.busy ? '辨識中' : '用截圖選對手'}</button>
      <input ref={file} type="file" accept="image/*" hidden data-matchup-shot="" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void read(f); }} />
      <p className="mu-basis" role="status">
        {state.error ?? (missing ? `有 ${missing} 隻認不出來，請在下面補選。` : teams ? '' : '也可以直接按 Ctrl+V 貼上截圖。')}
      </p>
      {teams && teams.length > 1 && (
        <div className="mu-shot-teams" role="group" aria-label="截圖裡的隊伍">
          {teams.map((t, i) => (
            <button key={i} type="button" className="mu-btn" aria-pressed={i === at} aria-label={names(t.codes)} data-matchup-team="" onClick={() => pick(teams, i)}>
              {t.codes.map(c => <Avatar key={c} code={c} size={32} />)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Matchup() {
  const [s, setS] = useState(kept);
  const { owned } = useRoster();
  const put = (p: Partial<Picked>) => { kept = { ...kept, ...p }; setS(kept); };
  const { mode, out } = s;
  const foes = s.foes[mode];
  const max = FOES[mode];
  const flip = (list: readonly string[], c: string) => (list.includes(c) ? list.filter(x => x !== c) : [...list, c]);
  const setFoes = (list: readonly string[]) => put({ foes: { ...s.foes, [mode]: list } });
  const outSet = useMemo(() => new Set(out), [out]);
  const stateOf = useMemo<StateOf>(() => c => (READY.has(c) ? 'ready' : owned.has(c) || Object.hasOwn(DATA.snapshot.heroes, c) ? 'train' : 'none'), [owned]);
  const readyList = useMemo(() => WALL.filter(h => READY.has(h.code)).map(h => h.code), []);
  return (
    <div className="mu" data-chrome="">
      <div className="mu-seg" role="group" aria-label="模式">
        {MODES.map(([m, label]) => <button key={m} type="button" className="mu-btn" aria-pressed={mode === m} data-matchup-mode={m} onClick={() => put({ mode: m })}>{label}</button>)}
      </div>

      <Shot mode={mode} foes={foes} onTeam={t => put({ mode: t.mode, foes: { ...kept.foes, [t.mode]: t.codes.slice(0, FOES[t.mode]) } })} />

      <div className="mu-foes">
        <ol aria-label="對面的角色">
          {Array.from({ length: max }, (_, i) => foes[i]).map((c, i) => (
            <li key={i}>
              {c ? (
                <button type="button" className={cn('mu-foe', elClass(HERO.get(c)?.attr))} aria-label={`拿掉${nameOf(c)}`} onClick={() => setFoes(flip(foes, c))}>
                  <span className="mu-tile-av"><Avatar code={c} size={56} /><X className="mu-x" aria-hidden="true" /></span>
                  <span className="mu-tile-name">{nameOf(c)}</span>
                </button>
              ) : <span className="mu-foe is-empty"><span className="mu-tile-av" /><span className="mu-tile-name">對手 {i + 1}</span></span>}
            </li>
          ))}
        </ol>
        {foes.length > 0 && <button type="button" className="mu-btn" data-matchup-clear="" onClick={() => setFoes([])}>重選</button>}
      </div>

      {foes.length < max && (
        <Picker key={mode} label="找對面的角色" common={COMMON[mode]} max={max} on={foes} onPick={c => setFoes(flip(foes, c))} />
      )}

      {mode === 'gvg' && (
        <details className="mu-out">
          <summary>{out.length ? `已倒下、不能再上場：${names(out)}` : '有角色倒下了？標起來，建議會避開'}</summary>
          <Picker label="找倒下的角色" common={readyList} max={Infinity} on={out} onPick={c => put({ out: flip(out, c) })}>
            {out.length > 0 && <button type="button" className="mu-btn" onClick={() => put({ out: [] })}>全部清掉</button>}
          </Picker>
        </details>
      )}

      {foes.length > 0 && (
        <div className="mu-result" aria-live="polite">
          {mode === 'gvg' ? <Gvg foes={foes} out={outSet} stateOf={stateOf} /> : <Arena foes={foes} stateOf={stateOf} />}
          <section className="mu-sec" data-matchup="notes">
            <h3>對面每隻怎麼處理</h3>
            <ul className="mu-notes">{foes.map(c => <FoeNote key={c} code={c} mode={mode} />)}</ul>
          </section>
        </div>
      )}
    </div>
  );
}

export const mount: MountModule = { chapters: { 'ch-matchup': Matchup } };
