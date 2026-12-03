// 關卡速查群組（e7blocks.py:375-406）：原生 <details>，收起時關卡列仍在 DOM（#stage-… 深連結要找得到）。
// 樣張 C 另加的「湊得齊 N」「可組／缺 N」包在 <Chrome> 裡，不算進文字比對。
import { Fragment } from 'react';
import { DATA, ENTRY } from '@/content/load.ts';
import type { StageRow, StagesItem } from '@/content/schema.ts';
import { Blocks } from '@/blocks/Blocks.tsx';
import { useRoster } from '@/shell/roster.ts';
import { Chrome } from '@/ui/Chrome.tsx';
import { cn } from '@/ui/cn.ts';
import { Emph, HeroText, NAMES, TeamChip } from '@/ui/hero.tsx';
import { FLOOR_GROUPS, abyssNow, floorMarks, floorNumber, type FloorMark } from './floorMark.ts';

const ABYSS_NOW = abyssNow(DATA.plan.progress);

/** 補充：extra、note 兩者中非空的，用「，」接（content/README.md「速查列」渲染） */
const noteOf = (m: NonNullable<StageRow['team']>['members'][number]) => [m.extra, m.note].filter(Boolean).join('，');

/** 這一列的隊伍裡，認得的角色代碼 */
export const rowCodes = (row: StageRow): string[] =>
  (row.team?.members ?? []).flatMap(m => {
    const c = NAMES.chipCode(m.shown);
    return c ? [c] : [];
  });

function StageRowView({ row, mark }: { row: StageRow; mark?: FloorMark }) {
  const e = ENTRY.get(row.entry)!;
  const { owned } = useRoster();
  const members = row.team?.members ?? [];
  const stripped = !!row.team?.stripped;
  const notes = stripped ? members.filter(m => noteOf(m)).map(m => `${m.shown}：${noteOf(m)}`) : [];
  const lines: { text: string; note?: boolean }[] = [
    ...(row.missing !== undefined ? [{ text: `作者沒達成的條件：${row.missing}`, note: true }] : []),
    ...(notes.length ? [{ text: '＊' + notes.join('；'), note: true }] : []),
    ...row.lines.map(text => ({ text })),
  ];
  const codes = rowCodes(row);
  const miss = owned.size ? codes.filter(c => !owned.has(c)).length : 0;
  return (
    <div className={cn('stage', mark && `is-${mark}`)} id={e.id} data-title={e.title}>
      <div className="key">{row.key}{mark === 'next' && <Chrome className="here-tag">下一關</Chrome>}</div>
      <div className="sbody">
        {members.length > 0 && (
          <div className="team">
            {members.map((m, i) => <TeamChip key={i} text={m.shown} note={noteOf(m)} star={stripped && !!noteOf(m)} />)}
            {owned.size > 0 && codes.length > 0 && (
              <Chrome className={cn('status sm', miss ? 'miss' : 'ok')}>{miss ? `缺 ${miss}` : '可組'}</Chrome>
            )}
          </div>
        )}
        <p>
          <Emph on>
            {lines.map((l, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {l.note ? <span className="gearnote"><HeroText text={l.text} /></span> : <HeroText text={l.text} />}
              </Fragment>
            ))}
          </Emph>
        </p>
      </div>
      {e.imgs.length > 0 && (
        <div className="thumbs">
          {e.imgs.map((im, k) => <a key={k} href={im.url} target="_blank" rel="noopener">附圖 {k + 1}</a>)}
        </div>
      )}
    </div>
  );
}

export function Stages({ it }: { it: StagesItem }) {
  const q = ENTRY.get(it.stages[0]!.entry)!.quotes[0]!;
  const { owned } = useRoster();
  const ready = owned.size
    ? it.stages.filter(r => {
        const cs = rowCodes(r);
        return cs.length > 0 && cs.every(c => owned.has(c));
      }).length
    : null;
  // 深淵本身的兩個速查群組：星軌（打過實心、下一關發光、未到空心）；挑戰深淵不標
  const marks = ABYSS_NOW !== null && FLOOR_GROUPS.has(it.id) ? floorMarks(it.stages.map(r => floorNumber(r.key)), ABYSS_NOW) : null;
  return (
    <details className={cn('group', marks && 'track')} id={it.id} data-title={it.title}>
      <summary>
        <span className="g-title">{it.title}</span>
        <span className="cnt">{it.stages.length} 關</span>
        <span className="src"><a href={q.url} target="_blank" rel="noopener">{q.who}・{q.where}</a></span>
        {ready !== null && <Chrome className={cn('ready', ready === 0 && 'zero')}>湊得齊 <b className="num">{ready}</b></Chrome>}
      </summary>
      <Blocks blocks={it.lead ?? []} />
      {it.stages.map((r, i) => <StageRowView key={r.entry} row={r} mark={marks?.[i]} />)}
    </details>
  );
}
