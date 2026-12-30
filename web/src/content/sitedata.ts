// 網站要用的資料（建置時組好、整包放進 JS）。純 TypeScript，不讀檔、不碰 React：
// web/vite-content.ts 讀 content/、跑 validateContent，再用這裡組成 SiteData，網站從 web/src/content/load.ts 取用。
// 官方 API 原始檔很大（artlist 150 KB、ar_*.json 各 17 KB），只取網站用得到的部分：亞服統計、神器圖示對照。
import { artifactInfo, artifactNames, asia, asiaPeriod, heroNicknames, rosterHeroes, teamStatsTable, type ArtInfo, type AsiaStats, type TableBlock } from './derived.ts';
import type {
  Aliases, Chapter, Counters, DerivedConfig, Entry, Gear, Hero, Icons, Matchups, Plan, Raw, Site, Snapshot, Sources, Stats, Teams,
} from './schema.ts';
import { stageNames } from './stage.ts';
import type { Assets, Content } from './validate.ts';

/** 勾選牆用的英雄（394 隻，build/content/build.py:222-237）加上暱稱（舊頁英雄陣列第 6 欄） */
export interface SiteHero extends Hero { nick: string }

/** entries.json 的原條目；prose 兩支舊程式都沒用到，不帶進網站 */
export type SiteEntry = Omit<Entry, 'prose'>;

export interface SiteData {
  site: Site;
  /** 照 site.json 的 chapters 排 */
  chapters: Chapter[];
  entries: SiteEntry[];
  raw: Raw;
  sources: Sources;
  aliases: Aliases;
  heroes: SiteHero[];
  derived: DerivedConfig;
  icons: Icons;
  teams: Teams;
  matchups: Matchups;
  counters: Counters;
  gear: Gear;
  plan: Plan;
  snapshot: Snapshot;
  /** 作者出場統計表（teamStats 區塊，D4：建置時重算） */
  teamStats: TableBlock;
  official: {
    /** official/stats.json（officialTop 格子用） */
    stats: Stats;
    /** 每隻配裝角色的亞服穿戴統計（build/build.py:84-88） */
    asia: Record<string, AsiaStats>;
    /** 亞服統計期間 */
    asiaPeriod: string;
  };
  /** 神器官方中文名 → 圖示路徑（相對於圖示資料夾，例 arts/efm01.webp），只收有圖的（build/build.py:198-206） */
  artIcons: Record<string, string>;
  /** 神器資訊：網站上出現的神器（配裝與亞服統計），名字 → 星級、職業、效果（derived.ts 的 artifactInfo） */
  artInfo: Record<string, ArtInfo>;
  /** 有小頭像 webp/<代碼>.webp、大頭像 w112/<代碼>.webp 的角色代碼 */
  avatars: { small: string[]; big: string[] };
}

export function buildSiteData(c: Content, assets: Assets): SiteData {
  const order = new Map(c.site.chapters.map((id, i) => [id, i]));
  const chapters = [...c.chapters].sort((a, b) => order.get(a.id)! - order.get(b.id)!);
  const roster = rosterHeroes(c.heroes);
  const { nicks } = heroNicknames(roster, c.aliases);
  const artName = artifactNames(c.official.artlist);
  const artIcons: Record<string, string> = {};
  for (const f of assets.list('arts').filter(f => f.endsWith('.webp')).sort()) {
    const name = artName.get(f.slice(0, -5));
    if (name !== undefined) artIcons[name] = `arts/${f}`;
  }
  const gearAsia = Object.fromEntries(c.gear.gear.map(g => [g.code, asia(c.official.eq[g.code]!, c.official.ar[g.code]!, c.derived.asia)]));
  const codesIn = (dir: string) => new Set(assets.list(dir).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)));
  const small = codesIn('webp');
  const big = codesIn('w112');
  return {
    site: c.site,
    chapters,
    entries: c.entries.entries.map(({ prose: _prose, ...e }) => e),
    raw: c.raw,
    sources: c.sources,
    aliases: c.aliases,
    heroes: roster.map(h => ({ ...h, nick: nicks.get(h.code) ?? '' })),
    derived: c.derived,
    icons: c.icons,
    teams: c.teams,
    matchups: c.matchups,
    counters: c.counters,
    gear: c.gear,
    plan: c.plan,
    snapshot: c.snapshot,
    teamStats: teamStatsTable(c.entries.entries, c.derived.teamStats, stageNames(c.aliases.teamNames)),
    official: {
      stats: c.official.stats,
      asia: gearAsia,
      asiaPeriod: asiaPeriod(c.official.lastUpdate),
    },
    artIcons,
    artInfo: artifactInfo(c.official.artlist, new Set([
      ...c.gear.gear.flatMap(g => g.builds.map(b => b.art)),
      ...Object.values(gearAsia).flatMap(a => a.arts.map(([n]) => n)),
    ])),
    avatars: { small: roster.map(h => h.code).filter(x => small.has(x)), big: [...big].sort() },
  };
}
