// 神器名（階段 5.3）：滑過、聚焦或點一下（觸控）顯示星級、職業與效果（官方神器清單，content/derived.ts 的 artifactInfo）。
// 取得方式官方資料沒有，不寫（docs/roadmap.md：查不到的不寫）。Base UI Popover：openOnHover 給滑鼠，點一下給觸控與鍵盤。
// 彈出從觸發的神器名長出來（transform-origin 用 Base UI 給的 --transform-origin），減少動態時只剩淡入。
import { Popover } from '@base-ui/react/popover';
import type { ReactNode } from 'react';
import { DATA } from '@/content/load.ts';
import { Stars } from '@/ui/glyphs.tsx';

export function ArtName({ name, icon }: { name: string; icon: ReactNode }) {
  const a = DATA.artInfo[name];
  if (!a) return <>{icon}{name}</>;
  return (
    <Popover.Root>
      <Popover.Trigger openOnHover delay={250} className="art-tr" data-art={name} aria-label={`${name}：神器資訊`}>
        {icon}<span className="art-tr-n">{name}</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="start" sideOffset={6} collisionPadding={12} className="art-pos">
          <Popover.Popup className="art-pop" data-art-info={name}>
            <Popover.Title className="art-pop-h">{name}</Popover.Title>
            <p className="art-pop-meta">
              {a.grade !== null && <Stars n={a.grade} className="art-pop-grade" />}
              {a.job && <span>{a.job}專用</span>}
            </p>
            {a.text && <Popover.Description className="art-pop-t">{a.text}</Popover.Description>}
            {a.text && /～/.test(a.text) && <p className="art-pop-note">數值：1 級～滿級</p>}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
