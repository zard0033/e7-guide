// D3 名字裝飾的比對規則（純 TypeScript）：移植 build/render.js 的 emphasize（:80-132）與 decorateTeamChips（:252-273）。
// React 元件在 web/src/ui/hero.tsx；這裡只回答「這段字裡哪些是角色名、對到哪隻」。
// 內文名字只收 2 字以上。兩者都吃 nameCodes 的強制對照（暗槍→指揮官蘿里娜、拉斯→冒險家拉斯）：攻略的簡稱和別隻的正式名撞名時用。
// 官方統計裡的名字是正式全名，不走這裡（Blocks.tsx 的 OfficialTop）。
import type { Aliases, StageRow } from './schema.ts';
import type { SiteHero } from './sitedata.ts';

export type NameSeg = string | { kind: 'hero'; text: string; code: string } | { kind: 'num'; text: string };

export interface NameIndex {
  /** 內文：切出角色名與「數字＋%／次／回合／倍」。prefer 是上下文的角色（這隊成員、這隻角色），簡稱是其中某隻全名的一部分時算那隻 */
  split(text: string, prefer?: readonly string[]): NameSeg[];
  /** 隊伍晶片（.team 裡每一格的字）對到的角色代碼；認不得回傳 undefined */
  chipCode(text: string): string | undefined;
}

/** 速查列的隊伍裡，認得的角色代碼（同隊伍晶片的對照） */
export const teamCodes = (row: StageRow, names: Pick<NameIndex, 'chipCode'>): string[] =>
  (row.team?.members ?? []).flatMap(m => {
    const c = names.chipCode(m.shown);
    return c ? [c] : [];
  });

const reEscape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // render.js:94

export function nameIndex(heroes: readonly SiteHero[], aliases: Aliases): NameIndex {
  const byCode = new Map(heroes.map(h => [h.code, h]));
  // render.js:86-93
  const nameCode = new Map<string, string>();
  for (const h of heroes) {
    for (const n of [h.name, ...h.nick.split('、')]) if (n && n.length >= 2 && !nameCode.has(n)) nameCode.set(n, h.code);
  }
  for (const g of aliases.synonyms) {
    const code = g.names.map(w => nameCode.get(w)).find(Boolean);
    if (code) for (const w of g.names) if (w.length >= 2 && !nameCode.has(w)) nameCode.set(w, code);
  }
  for (const x of aliases.nameCodes) nameCode.set(x.name, x.code);
  const keys = [...nameCode.keys()].sort((a, b) => b.length - a.length).map(reEscape);
  const source = '(' + keys.join('|') + ')|(\\d+(?:[.,]\\d+)?\\s?(?:%|％|次|回合|倍))'; // render.js:95

  // render.js:253-261
  const lookup = new Map<string, string>();
  for (const h of heroes) {
    lookup.set(h.name, h.code);
    for (const n of h.nick.split('、')) if (n && !lookup.has(n)) lookup.set(n, h.code);
  }
  for (const g of aliases.synonyms) {
    const code = g.names.map(w => lookup.get(w)).find(Boolean);
    if (code) for (const w of g.names) if (!lookup.has(w)) lookup.set(w, code);
  }
  for (const x of aliases.nameCodes) lookup.set(x.name, x.code);

  return {
    split(text, prefer = []) {
      const re = new RegExp(source, 'g');
      const out: NameSeg[] = [];
      let last = 0;
      for (let m = re.exec(text); m; m = re.exec(text)) {
        if (m.index > last) out.push(text.slice(last, m.index));
        const name = m[1];
        if (name) {
          // render.js:111
          // 同隊有人的正式名就是這個字（維德瑞和執行官維德瑞同隊）：算本人，不找全名包含它的那隻
          const near = prefer.flatMap(c => byCode.get(c) ?? []);
          const p = near.find(h => h.name === name) ?? near.find(h => h.name.includes(name) || h.nick.includes(name));
          out.push({ kind: 'hero', text: m[0], code: p ? p.code : nameCode.get(name)! });
        } else {
          out.push({ kind: 'num', text: m[0] });
        }
        last = m.index + m[0].length;
      }
      if (last < text.length) out.push(text.slice(last));
      return out;
    },
    chipCode(text) {
      const key = text.replace(/[＊*]/g, '').split(/[／/]|或/)[0]!.trim(); // render.js:265
      return lookup.get(key);
    },
  };
}
