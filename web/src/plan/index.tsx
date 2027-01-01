// 養成順序（攻略模式的一章 ch-plan）：移植 build/plan.js 的 renderPlan，8 個條目 plan-*。殼畫章節標題與開頭說明，這裡畫條目。
// A2 逐字比對：文字照舊頁的順序，空白只出現在舊模板有的地方（「內文 出處」「出處 完整配裝」「地點 出處」）。外觀照 DESIGN.md。
// 名字裝飾的範圍同舊頁 emphasizeGuide（render.js:81,294-296，不給 prefer）：跳過現況牆、角色欄、目前進度、兩張表、連結、標題。
import { Fragment, type ReactNode } from 'react';
import { DATA, GEAR_CODES, HERO, avatarSrc, bigAvatarSrc, icon } from '@/content/load.ts';
import { farm, heroLabel, matrixRows, modeMatrix } from '@/content/derived.ts';
import { nextState } from '@/content/progress.ts';
import type { Plan } from '@/content/schema.ts';
import { Fold, FoldEntry } from '@/guide/Article.tsx';
import type { MountModule } from '@/shell/mounts.ts';
import { Chrome } from '@/ui/Chrome.tsx';
import { cn } from '@/ui/cn.ts';
import { elClass } from '@/ui/glyphs.tsx';
import { Emph, HeroText } from '@/ui/hero.tsx';
import { SrcLink } from '@/ui/SrcLink.tsx';
import { StarSteps } from '@/ui/StarSteps.tsx';
import './plan.css';

const P = DATA.plan;
const SNAP = DATA.snapshot;
/** 模式對照表要把陣容加進騎士團戰／競技場欄（build/build.py:210-217）；「用在 N 種模式」也照這張算 */
const MATRIX = modeMatrix(P, DATA.teams, DATA.derived.modeMatrix);
const MATRIX_ROWS = matrixRows(P, MATRIX, HERO);
const FARM = farm(P, DATA.gear, DATA.derived.farm);

type Tier = Plan['plan'][number]['tier'];
/** plan.js:2-6 */
const TIER_INFO: Record<Tier, readonly [string, string, string]> = {
  now: ['NOW', '先補裝', '競技場、騎士團最常上場、裝備還沒到目標的，照順序補。PVE 主力已經夠用，新裝備先給他們。'],
  next: ['NEXT', '再補', '在你的隊伍裡，現在的裝備可以先上場。'],
  later: ['LATER', '之後', '現在沒有隊伍用、還沒練，或深淵很後段才用的。'],
  done: ['DONE', 'PVE 主力：夠用了', '六種討伐異界和主線 Episode 6 都靠他們打過，裝備先停在這裡，卡關才回頭補。'],
};

const hero = (code: string) => {
  const h = HERO.get(code);
  if (!h) throw new Error('mine/plan.json 有不存在的角色代碼：' + code);
  return h;
};
/** 名字 4 字以內直接用名字，太長才用暱稱（render.js:19） */
const nickOf = (code: string) => {
  const h = hero(code);
  return h.name.length <= 4 || !h.nick ? h.name : h.nick.split('、')[0]!;
};

function Av({ code, size, big }: { code: string; size: number; big?: boolean }) {
  const src = big ? bigAvatarSrc(code) : avatarSrc(code);
  return src ? <img className="pav" src={src} width={size} height={size} alt="" loading="lazy" decoding="async" draggable={false} /> : null;
}

/** 等級標籤（plan.js:20-26），讀進度快照 */
function Lv({ code }: { code: string }) {
  const st = SNAP.heroes[code];
  if (!st) return P.notShown.includes(code) ? <span className="lv lv-unk">截圖沒拍到</span> : null;
  const { lv, plus } = st;
  if (lv === null) return <span className="lv lv-unk">等級看不清</span>;
  const txt = lv === 'Max' ? 'Max' : /^[0-9]+$/.test(lv) ? lv + ' 等' : lv;
  return <span className={cn('lv', lv === 'Max' ? 'lv-max' : 'lv-low')}>{txt}{plus ? ` +${plus}` : ''}</span>;
}

/** 一個條目（plan.js:10-19）：條目內文在名字裝飾範圍內 */
function Entry({ id, h3, fold, children }: { id: string; h3: ReactNode; fold?: boolean; children: ReactNode }) {
  const body = <div className="body"><Emph on>{children}</Emph></div>;
  if (fold) return <FoldEntry id={id} title={h3} className="plan">{body}</FoldEntry>;
  return (
    <article className="entry plan" id={id}>
      <h3><span>{h3}</span></h3>
      {body}
    </article>
  );
}

function StHero({ code, lv }: { code: string; lv?: boolean }) {
  const h = hero(code);
  return (
    <span className={cn('st-hero', elClass(h.attr))} title={lv ? h.name : undefined}>
      <Av code={code} size={44} /><small>{nickOf(code)}</small>{lv && <Lv code={code} />}
    </span>
  );
}

/** 接下來做什麼＋依截圖的現況（plan.js:30-39） */
function Steps() {
  const codes = Object.keys(SNAP.heroes);
  const lv = (c: string) => SNAP.heroes[c]!.lv;
  const groups: [string, string[]][] = [
    ['已練到 Max', codes.filter(c => lv(c) === 'Max')],
    ['還沒練', codes.filter(c => lv(c) !== null && lv(c) !== 'Max')],
    ['等級看不清', codes.filter(c => lv(c) === null)],
  ];
  return (
    <Entry id="plan-steps" h3="接下來做什麼">
      <p className="tier-lead"><HeroText text={`依你 ${SNAP.date} 截圖的英雄清單排。等級照截圖，清單上的 +數字照原樣標。`} /></p>
      <StarSteps steps={P.steps} idBase="plan-step" title={k => <HeroText text={k} />} body={t => <HeroText text={t} />}
        tail={([, , s]) => <>{' '}<SrcLink id={s} /></>} />
      <Fold label="每隻練到哪">
      <div className="st-wrap">
        {groups.map(([title, cs]) => (
          <div className="st-group" key={title} hidden={!cs.length}>
            <p className="st-h">{title}</p>
            <div className="st-heroes">{cs.map(c => <StHero key={c} code={c} lv />)}</div>
          </div>
        ))}
        <div className="st-group" hidden={!P.notShown.length}>
          <p className="st-h">你說有、截圖沒拍到</p>
          <div className="st-heroes">{P.notShown.map(c => <StHero key={c} code={c} />)}</div>
        </div>
      </div>
      </Fold>
    </Entry>
  );
}

/** 你的進度（plan.js:40-44）。有 at 的節點標「已到」或「再 N 階」，由目前進度算（content/progress.ts），推進時只改 now */
function Progress() {
  return (
    <Entry fold id="plan-progress" h3="你的進度：下一個節點在哪">
      <div className="prog-grid">
        {P.progress.map((p, i) => {
          const { now, done } = SNAP.progress[p.mode]!;
          return (
            <section className="prog" key={i}>
              <p className="prog-mode"><HeroText text={p.mode} /></p>
              <p className="prog-now">{now}{done && <Chrome className="prog-tag">{done}</Chrome>}</p>
              <ul>
                {p.next.map((x, j) => {
                  const st = nextState(p.mode, now, x.at);
                  return (
                    <li key={j} className={cn(st.reached && 'is-reached')}>
                      <b className="prog-k"><HeroText text={x.k} />{(st.reached || st.left) && <Chrome className="prog-tag">{st.reached ? '已到' : st.left}</Chrome>}</b>
                      <HeroText text={x.text} />{' '}<SrcLink id={x.src} />
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </Entry>
  );
}

/** 四段優先序（前三段原為 plan.js:45-60） */
function TierEntry({ tier }: { tier: Tier }) {
  const [en, zh, lead] = TIER_INFO[tier];
  return (
    <Entry fold={tier !== 'now'} id={`plan-${tier}`} h3={<><span className="en">{en}</span>{' '}{zh}</>}>
      <p className="tier-lead"><HeroText text={lead} /></p>
      <div className="prows">
        {P.plan.filter(r => r.tier === tier).map((r, i) => {
          const h = hero(r.code);
          const modes = Object.keys(MATRIX[r.code] ?? {}).length;
          return (
            <section key={i} className={cn('prow', r.transit && 'transit', elClass(h.attr))}>
              <div className="plan-id">
                <Av code={r.code} size={56} big />
                <p>
                  <b>{r.alias}</b>{r.alias !== h.name && <small>{h.name}</small>}<Lv code={r.code} />
                  {r.transit && <em className="tag">過渡，別多投</em>}
                  {modes > 0 && <span className="modes">用在 {modes} 種模式</span>}
                </p>
              </div>
              <div className="prow-main">
              {r.need && <dl><dt>先補到</dt><dd><HeroText text={r.need} /></dd></dl>}
              <Fold>
              <dl>
                <dt>為什麼</dt><dd><HeroText text={r.why} /></dd>
                <dt>養到多少</dt><dd><HeroText text={r.target} /></dd>
                <dt>套裝</dt><dd><HeroText text={r.gear} /></dd>
              </dl>
              </Fold>
              </div>
              <p className="prow-src">
                <SrcLink id={r.src} />
                {GEAR_CODES.has(r.code) && <>{' '}<SrcLink id={`gear-${r.code}`} label="完整配裝" /></>}
              </p>
            </section>
          );
        })}
      </div>
    </Entry>
  );
}

/** 模式對照表（plan.js:61-72）。格子的說明放 title，畫面上只有點（同舊頁） */
function Matrix() {
  return (
    <Entry fold id="plan-matrix" h3="模式對照表：誰在哪裡派得上用場">
      <p><HeroText text="用在越多模式的角色，資源投下去回報越大。PVE 欄來自作者的隊伍和官方攻略圖鑑的出場比重；騎士團戰、競技場欄是你的陣容。滑鼠移到點上看細節。" /></p>
      <div className="tw">
        <table className="t ptab">
          <thead>
            <tr><th>角色</th>{P.modes.map(m => <th key={m}>{m}</th>)}<th className="n">模式數</th></tr>
          </thead>
          <tbody>
            {MATRIX_ROWS.map(r => (
              <tr key={r.code} className={elClass(hero(r.code).attr)}>
                <th scope="row"><span className="pt-hero"><Av code={r.code} size={28} />{r.label}</span></th>
                {r.cells.map((v, i) => (v
                  ? <td key={i} className="dot" title={v}><i /><span>{v}</span></td>
                  : <td key={i} className="dot off" />))}
                <td className="n"><b>{r.n}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Entry>
  );
}

/** 資源給誰（plan.js:73-76） */
function Resources() {
  return (
    <Entry fold id="plan-resources" h3="資源給誰">
      <dl className="res-list">
        {P.resources.map(([k, t, s], i) => (
          <Fragment key={i}><dt><HeroText text={k} /></dt><dd><HeroText text={t} />{' '}<SrcLink id={s} /></dd></Fragment>
        ))}
      </dl>
    </Entry>
  );
}

/** 裝備去哪刷（plan.js:77-84） */
function Farm() {
  return (
    <Entry fold id="plan-farm" h3="裝備去哪刷">
      <p><HeroText text="六種討伐異界都開了，看缺哪套就去刷哪隻。速度套最通用（作者）。下表把各討伐掉的套裝，對到你的角色需要的套裝。" /></p>
      <div className="tw">
        <table className="t ftab">
          <thead>
            <tr><th>去哪刷</th><th>掉的套裝</th><th>你哪些角色要（第一套配裝或作者的 PVE 穿法）</th></tr>
          </thead>
          <tbody>
            {FARM.map((f, i) => (
              <tr key={i}>
                <th scope="row">{f.where}{' '}<SrcLink id={f.src} /></th>
                <td>
                  <span className="sets">
                    {f.sets.map(x => {
                      const rel = DATA.icons.set[x];
                      return <span className="opt" key={x}>{rel && <img className="si" src={icon(rel)} width={20} height={20} alt="" loading="lazy" decoding="async" />}{x}</span>;
                    })}
                  </span>
                </td>
                <td>
                  <span className="who">
                    {f.who.length
                      ? f.who.map(c => {
                          const h = hero(c);
                          return (
                            <a key={c} className={cn('farm-hero', elClass(h.attr))} href={`#${GEAR_CODES.has(c) ? 'gear-' + c : 'plan-' + P.plan.find(r => r.code === c)?.tier}`} title={h.name}>
                              <Av code={c} size={24} />{heroLabel(P, h)}
                            </a>
                          );
                        })
                      : <span className="or">目前沒有</span>}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Entry>
  );
}

function PlanChapter() {
  return (
    <>
      <Steps />
      <Progress />
      <TierEntry tier="now" />
      <TierEntry tier="next" />
      <TierEntry tier="later" />
      <TierEntry tier="done" />
      <Matrix />
      <Resources />
      <Farm />
    </>
  );
}

export const mount: MountModule = { chapters: { 'ch-plan': PlanChapter } };
