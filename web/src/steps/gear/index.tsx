// 怎麼穿（計畫 3.2、DESIGN.md「配裝欄的屬性色帶」）：開頭說明（含「＊」的意思），每隻配裝角色一段 #gear-<代碼>：
// 屬性色帶、每套配裝（神器、套裝、主屬性、目標、說明）、各來源的主屬性、亞服穿戴統計、作者的穿法、資料出處。
// 欄位照舊配裝頁（build/render.js:207-249）；舊頁只畫在陣容卡上的 warn 也放這裡（刻意不同 8：陣容卡不再有配裝）。
// 名字裝飾的範圍同舊頁：開頭說明、配裝說明、作者的穿法；後兩者以這隻角色優先（render.js:247）。
import { Fragment, useState, type ReactNode } from 'react';
import { ATTR_NAME, CHAPTER, DATA, HERO, bigAvatarSrc, icon } from '@/content/load.ts';
import type { Gear } from '@/content/schema.ts';
import { Blocks } from '@/blocks/Blocks.tsx';
import { Html } from '@/blocks/Html.tsx';
import { Fold } from '@/guide/Article.tsx';
import type { MountModule } from '@/shell/mounts.ts';
import { Chrome } from '@/ui/Chrome.tsx';
import { cn } from '@/ui/cn.ts';
import { Sigil, Stars, elClass } from '@/ui/glyphs.tsx';
import { Emph, HeroText, useLacking } from '@/ui/hero.tsx';
import { ArtName } from './ArtName.tsx';
import './gear.css';

type GearHero = Gear['gear'][number];
type Build = GearHero['builds'][number];
type Main = NonNullable<Build['main']>;

const SLOTS = [['項鍊', 'neck'], ['戒指', 'ring'], ['鞋子', 'boots']] as const;
const INTRO = CHAPTER.get('ch-wardrobe')?.intro ?? [];
/** 「＊原文沒寫是 % 還是固定值」：開頭說明裡以＊開頭的那段。各段主屬性用到＊時，在表下再提示一次 */
const LEGEND = INTRO.find(b => b.type === 'p' && b.html.startsWith('＊'));
const hasStar = (vs: readonly (string | null)[]) => vs.some(v => v?.includes('＊'));

/** 套裝名前的圖示；亞服統計的名字帶「套裝」，去掉再查（render.js:26） */
function SetIcon({ name }: { name: string }) {
  const rel = DATA.icons.set[name.replace(/套裝$/, '')];
  return rel ? <img className="si" src={icon(rel)} width={20} height={20} alt="" loading="lazy" decoding="async" /> : null;
}
function ArtIcon({ name }: { name: string }) {
  const rel = DATA.artIcons[name];
  return rel ? <img className="ai" src={icon(rel)} width={28} height={28} alt="" loading="lazy" decoding="async" /> : null;
}
function SlotIcon({ slot }: { slot: string }) {
  const rel = DATA.icons.slot[slot];
  return rel ? <img className="slot-i" src={icon(rel)} width={18} height={18} alt="" loading="lazy" decoding="async" /> : null;
}

/** 「或」分開的選項（render.js:28）；字串原樣顯示，%、＊ 標記都在資料裡 */
function Opts({ xs, sets }: { xs: readonly string[]; sets?: boolean }) {
  return (
    <>
      {xs.map((x, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="or">或</span>}
          <span className="opt">{sets && <SetIcon name={x} />}{x}</span>
        </Fragment>
      ))}
    </>
  );
}

function MainStats({ m }: { m: Main }) {
  return (
    <div className="bmain">
      {SLOTS.map(([zh, k]) => (
        <span className="ms" key={k}>
          <span className="ms-k"><SlotIcon slot={zh} />{zh}</span>
          <span className="ms-v"><Opts xs={m[k].split('或')} /></span>
        </span>
      ))}
      <span className="by">{m.src}</span>
    </div>
  );
}

function Row({ k, className, children }: { k: string; className?: string; children: ReactNode }) {
  return (
    <div className="brow">
      <dt>{k}</dt>
      <dd className={className}>{children}</dd>
    </div>
  );
}

function BuildCard({ g, b, i }: { g: GearHero; b: Build; i: number }) {
  return (
    <section className="build">
      <header className="build-h">
        <h4>配裝 {i + 1}・{b.name}</h4>
        <span className="build-use" title="Game8 標的主要用途">{b.use}</span>
        <a className="build-g8" href={g.page} target="_blank" rel="noopener" title={`Game8 ${b.name}`}>G8</a>
      </header>
      <dl className="brows">
        <Row k="神器" className="art"><ArtName name={b.art} icon={<ArtIcon name={b.art} />} /></Row>
        <Row k="套裝" className="sets">
          {b.sets.map(([n, names, note], j) => (
            <span className="set" key={j}>
              <span className="set-n">{n} 件</span>
              <Opts xs={names} sets />
              {note && <small className="set-note">{note}</small>}
            </span>
          ))}
        </Row>
        <Row k="主屬性">
          {b.main ? <MainStats m={b.main} /> : <span className="none">{g.mains.length ? 'Game8 沒寫，見下方各來源' : '還沒找到來源'}</span>}
        </Row>
        <Row k="目標" className="tgt">
          {b.tgt.map(([k, v], j) => <span className="stat" key={j}><span className="k">{k}</span><span className="v">{v}</span></span>)}
        </Row>
      </dl>
      <p className="build-why"><Emph on prefer={[g.code]}><HeroText text={b.why} /></Emph></p>
    </section>
  );
}

/** 主屬性：各來源怎麼說（render.js:224-230）。窄欄放不下五欄，配法改寫在來源底下（樣張 C） */
function Mains({ g }: { g: GearHero }) {
  const cell = (v: string | null) => (v ? <Opts xs={v.split('或')} /> : <span className="or">沒寫</span>);
  return (
    <section className="mains">
      <h4 className="sub-h">主屬性：各來源怎麼說</h4>
      <div className="tw">
        <table className="t mtab">
          <thead>
            <tr>
              <th scope="col">來源</th>
              {SLOTS.map(([zh]) => <th scope="col" key={zh}><SlotIcon slot={zh} />{zh}</th>)}
            </tr>
          </thead>
          <tbody>
            {g.mains.map((r, i) => (
              <Fragment key={i}>
                <tr>
                  <th scope="row">
                    <a href={r.url} target="_blank" rel="noopener">{r.src}</a>
                    <small className="mtab-date">{r.date}</small>
                    <span className="mtab-build">{r.build}</span>
                  </th>
                  <td>{cell(r.neck)}</td>
                  <td>{cell(r.ring)}</td>
                  <td>{cell(r.boots)}</td>
                </tr>
                {r.note && <tr className="mtab-note"><td colSpan={4}>{r.note}</td></tr>}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <p className="gear-fine">
        epic7tools.dev、e7baron.com 是匿名的英文資料站，epic7tools 寫的是站方自己的配法；epic7x.com 的頁面沒有日期；巴哈的是玩家回覆個別提問的建議。日文站 GameWith、Altema 查不到，Reddit 擋自動存取，所以沒有。
      </p>
    </section>
  );
}

function Bar({ name, pct, art }: { name: string; pct: number; art?: boolean }) {
  return (
    <li>
      <span className="ubar-name">{art ? <ArtName name={name} icon={<ArtIcon name={name} />} /> : <><SetIcon name={name} />{name}</>}</span>
      <span className="ubar"><i style={{ width: `${Math.min(100, pct)}%` }} /></span>
      <span className="ubar-pct num">{pct.toFixed(1)}%</span>
    </li>
  );
}

/** 亞服玩家實際穿什麼（render.js:219-223） */
function Usage({ code }: { code: string }) {
  const a = DATA.official.asia[code];
  if (!a) return null;
  return (
    <section className="usage">
      <h4 className="sub-h">亞服玩家實際穿什麼<small>官方攻略圖鑑・亞洲伺服器 {DATA.official.asiaPeriod}，各項比重</small></h4>
      <div className="usage-cols">
        <div>
          <h5>套裝</h5>
          <ul className="ubars">{a.sets.map(([n, p], i) => <Bar key={i} name={n} pct={p} />)}</ul>
        </div>
        <div>
          <h5>神器</h5>
          <ul className="ubars">{a.arts.map(([n, p], i) => <Bar key={i} name={n} pct={p} art />)}</ul>
        </div>
      </div>
    </section>
  );
}

function GearSection({ g }: { g: GearHero }) {
  const h = HERO.get(g.code)!;
  const lacking = useLacking(g.code);
  const teams = DATA.teams.filter(t => t.members.includes(g.code));
  const nick = h.nick.split('、')[0];
  const star = hasStar([...g.builds.flatMap(b => (b.main ? [b.main.neck, b.main.ring, b.main.boots] : [])), ...g.mains.flatMap(m => [m.neck, m.ring, m.boots])]);
  const src = bigAvatarSrc(g.code);
  return (
    <article className={cn('gear-sec', elClass(h.attr))} id={`gear-${g.code}`}>
      <header className="gband">
        {src && <img className="gband-av" src={src} width={76} height={76} alt="" loading="lazy" decoding="async" draggable={false} />}
        <div className="gband-tx">
          <h3>{h.name}</h3>
          <p className="gband-meta">
            <Sigil attr={h.attr} />{ATTR_NAME[h.attr]}屬性<Stars n={h.grade} />
            {lacking && <Chrome className="gband-notmine">還沒有</Chrome>}
          </p>
          <p className="gband-en">{h.en}{nick && <span className="gband-nick">又叫{nick}</span>}</p>
        </div>
      </header>
      <div className="gear-body">
        <p className="gear-in">
          <span>在這些隊伍</span>
          {teams.length
            ? teams.map(t => <a key={t.id} href={`#${t.id}`}>{t.mode === 'gvg' ? '騎士團' : '競技場'} {t.short}</a>)
            : <span className="off">目前沒排進隊伍</span>}
        </p>
        {g.warn && <p className="gear-warn"><b>注意</b>{g.warn}</p>}
        {g.builds.map((b, i) => <BuildCard key={i} g={g} b={b} i={i} />)}
        {star && LEGEND?.type === 'p' && <Chrome as="p" className="gear-legend"><Html html={LEGEND.html} /></Chrome>}
        <Fold label="各來源主屬性、亞服統計、作者穿法">
        {g.mains.length > 0 && <Mains g={g} />}
        <Usage code={g.code} />
        {g.author.length > 0 && (
          <section className="author">
            {g.author.map(([who, text, url], i) => (
              <p key={i}>
                <Emph on prefer={[g.code]}><b><HeroText text={`${who}的穿法`} /></b><HeroText text={text} /></Emph>
                {' '}<a href={url} target="_blank" rel="noopener">原文</a>
              </p>
            ))}
          </section>
        )}
        <p className="gear-fine">
          配裝取自 <a href={g.page} target="_blank" rel="noopener">Game8 角色頁</a>（日文，{DATA.gear.g8Date} 查）；名稱照官方中文。亞服統計取自
          <a href="https://epic7.onstove.com/zh-TW/guide/wearingStatus?ptype=eqh&ingame=n" target="_blank" rel="noopener">官方攻略圖鑑</a>。
        </p>
        </Fold>
      </div>
    </article>
  );
}

/**
 * 上面一排頭像選一隻，下面只看那一隻。每隻是一個原生 <details name="gear">：同名的一次只開一個，
 * 深連結、搜尋、上一頁都由 nav.tsx 打開外層 details，沒開的整個不顯示（gear.css）但仍在 DOM。
 */
function GearStep() {
  const [cur, setCur] = useState(DATA.gear.gear[0]?.code);
  return (
    <div className="gear-step">
      <nav className="gear-pick" aria-label="選角色" data-chrome="">
        {DATA.gear.gear.map(({ code }) => {
          const h = HERO.get(code)!;
          return (
            <a key={code} href={`#gear-${code}`} className={elClass(h.attr)} aria-current={cur === code || undefined}>
              <img src={bigAvatarSrc(code) ?? undefined} width={52} height={52} alt="" decoding="async" draggable={false} />
              <span>{h.name}</span>
            </a>
          );
        })}
      </nav>
      {DATA.gear.gear.map((g, i) => (
        <details key={g.code} name="gear" className="gear-one" open={i === 0} onToggle={e => { if (e.target === e.currentTarget && e.currentTarget.open) setCur(g.code); }}>
          <summary>{HERO.get(g.code)!.name}</summary>
          <GearSection g={g} />
        </details>
      ))}
      {INTRO.length > 0 && <div className="intro gear-intro"><Fold label="這頁的資料怎麼來"><Emph on><Blocks blocks={INTRO} /></Emph></Fold></div>}
    </div>
  );
}

export const mount: MountModule = { steps: { 'ch-wardrobe': GearStep } };
