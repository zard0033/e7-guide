// 黏頂列（DESIGN.md「頂列」）：品牌、查法三步＋「攻略」、搜尋鈕、深淺色。查法就是導覽：點一步切到那一步（留歷史紀錄）。
import { Menu } from '@base-ui/react/menu';
import { BookOpen, Check, ChevronRight, Monitor, Moon, Search, Sun } from 'lucide-react';
import { SITE } from '@/content/load.ts';
import { cn } from '@/ui/cn.ts';
import { HOME_VIEW, STEP_IDS } from './locate.ts';
import { useNav } from './nav.tsx';
import { THEMES, applyTheme, useTheme, type Theme } from './theme.ts';

export const STEP_LABEL: Record<(typeof STEP_IDS)[number], string> = { 'ch-roster': '我有誰', 'ch-teams': '能配什麼', 'ch-wardrobe': '怎麼穿' };

const THEME_ICON = { auto: Monitor, light: Sun, dark: Moon } as const;

function ThemeMenu() {
  const theme = useTheme();
  const Icon = THEME_ICON[theme];
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="icon-btn" aria-label={`深淺色：${THEMES.find(t => t.id === theme)!.label}`} data-theme-menu="">
        <Icon aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="pick-pos" sideOffset={6} align="end" collisionPadding={10}>
          <Menu.Popup className="pick-pop theme-pop">
            <Menu.RadioGroup value={theme} onValueChange={(v: Theme) => applyTheme(v)}>
              {THEMES.map(t => (
                <Menu.RadioItem key={t.id} value={t.id} className="pick-item" closeOnClick data-theme-choice={t.id}>
                  <span className="pick-check"><Menu.RadioItemIndicator><Check aria-hidden="true" /></Menu.RadioItemIndicator></span>
                  {t.label}
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

export function TopBar({ onSearch }: { onSearch?: (() => void) | undefined }) {
  const nav = useNav();
  return (
    <header className="topbar">
      <button type="button" className="brand" title={`${SITE.title}：回首頁`} data-nav={HOME_VIEW} onClick={() => nav.go(HOME_VIEW)}>
        <b className="num">E7</b><span className="disp">原石鑄界</span>
      </button>
      <nav className="chain" aria-label="查法">
        {STEP_IDS.map((id, i) => (
          <button key={id} type="button" className="step-link" data-nav={id} aria-current={nav.view === id ? 'step' : undefined} onClick={() => nav.go(id)}>
            {i > 0 && (nav.wide
              ? <svg className="step-arrow" viewBox="0 0 24 12" aria-hidden="true"><path d="M1 6h20M16 1l5 5-5 5" /></svg>
              : <ChevronRight className="step-chev" aria-hidden="true" />)}
            <span className="disp">{STEP_LABEL[id]}</span>
          </button>
        ))}
        <button type="button" className={cn('step-link guide-link')} data-nav="guide" aria-current={nav.mode === 'guide' ? 'step' : undefined}
          onClick={() => nav.go(nav.lastGuide)}>
          <BookOpen aria-hidden="true" /><span className="disp">攻略</span>
        </button>
      </nav>
      <div className="tools">
        {onSearch && (
          <button type="button" className="search-btn" onClick={onSearch} aria-label="搜尋" aria-keyshortcuts="/">
            <Search aria-hidden="true" /><kbd>/</kbd>
          </button>
        )}
        <ThemeMenu />
      </div>
    </header>
  );
}
