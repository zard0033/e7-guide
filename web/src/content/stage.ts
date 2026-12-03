// 關卡筆記的拆解（D4）：移植 tools/e7blocks.py 的 team_regex、split_team、split_member、StageNames、parse_stage，
// 演算法同 build/content/build.py:69-133。速查列的拆解結果凍結在 chapters/*.json，validate.ts 用這裡重拆一次比對。
// 數字一律用 [0-9]：Python 的 \d 認 Unicode 數字，validate.ts 另外擋下標題與引文裡的非半形數字，兩邊結果才會相同。
import { WS, lstripChars, pyLen, pyReEscape, rstripChars, strip } from './py.ts';
import type { Entry, StageRow, TeamNames } from './schema.ts';

export const STAGE_KEY = new RegExp(`^(?:主線|外傳凱隆|深淵|挑戰深淵|回頭打深淵)${WS}*`); // build/content/build.py:79
export const STAGE_DUP = new RegExp(`^(?:[0-9]-[0-9]+(?:-[0-9]+)?|深淵[0-9]+|挑戰[0-9]+|回頭打深淵[0-9]+)${WS}*`); // :80
const MISSING = new RegExp(`^${WS}*[\\(（]缺少([^)）]*)[\\)）]${WS}*`); // :78
const TEAM_HEADS = new Set(['用', '換', '換成', '如果是用']); // :127
const SEP = '，, ';

/** build/content/build.py:75-77：名字按長度由長到短（長度照 Python 算跳脫後的字串），後面可接一組括號，兩個以上用 + 連起來。 */
export function teamRegex(names: string[], anon: boolean, flags = ''): RegExp {
  const sorted = names.map(pyReEscape).sort((a, b) => pyLen(b) - pyLen(a)); // 和 Python sorted 一樣是穩定排序
  const name = `(?:${sorted.join('|')})(?:\\([^)]*\\)|（[^）]*）)?`;
  const tail = anon ? `(?:${WS}*\\+${WS}*[\\(（][^)）]*[\\)）])?` : '';
  return new RegExp(`${name}(?:${WS}*\\+${WS}*${name})+${tail}`, flags);
}

/** build/content/build.py:82-95：只在括號外的 + 切開 */
export function splitTeam(s: string): string[] {
  const out: string[] = [];
  let buf = '';
  let depth = 0;
  for (const ch of s) {
    if (ch === '(' || ch === '（') depth++;
    else if (ch === ')' || ch === '）') depth--;
    if (ch === '+' && depth === 0) {
      out.push(strip(buf));
      buf = '';
    } else buf += ch;
  }
  return [...out, strip(buf)];
}

/**
 * build/content/build.py:98-101：去掉結尾括號的名字、括號裡的字。
 * 已知問題（照搬不修）：結尾括號整段當成這個人的補充，例如「水城主(後二人是為了解成就)」。
 * Python 的 $ 也會停在結尾的換行前；這裡的輸入都已經 strip 過，沒有結尾換行。
 */
export function splitMember(m: string): [string, string] {
  const paren = /[(（]([^)）]*)[)）]$/.exec(m);
  return [strip(paren ? m.slice(0, paren.index) : m), paren ? paren[1]! : ''];
}

export interface StageNames {
  display: Map<string, readonly [string, string]>;
  norm: Map<string, string>;
  team: RegExp;
  statsTeam: RegExp;
}

/** aliases.json 的 teamNames（build/content/build.py:69-74、c_team.py:11-15） */
export function stageNames(t: TeamNames): StageNames {
  const display = new Map<string, readonly [string, string]>();
  for (const x of t.names) if (x.display) display.set(x.name, x.display);
  if (t.anonymous) display.set('', t.anonymous);
  return {
    display,
    norm: new Map(t.names.flatMap(x => (x.statsAs === undefined ? [] : [[x.name, x.statsAs] as const]))),
    team: teamRegex(t.names.filter(x => x.stage).map(x => x.name), true),
    statsTeam: teamRegex(t.names.filter(x => x.stats).map(x => x.name), false, 'g'),
  };
}

/** 把關卡引文拆成速查列（build/content/build.py:112-133）。鍵的順序和 convert.py 寫出的相同。 */
export function parseStage(e: Entry, names: StageNames): StageRow {
  const text = e.quotes[0]!.text;
  const row: Omit<StageRow, 'lines'> = { entry: e.id, key: e.title.replace(STAGE_KEY, '') };
  const dup = STAGE_DUP.exec(text);
  const rest = dup ? text.slice(dup[0].length) : text;
  const segs = rest.split(/\n| \/ /).map(strip);
  const missing = MISSING.exec(segs[0]!);
  if (missing) {
    segs[0] = segs[0]!.slice(missing[0].length);
    row.missing = missing[1]!;
  }
  let found: string | undefined;
  let stripped = false;
  for (const [i, sg] of segs.entries()) {
    const t = names.team.exec(sg);
    if (t && pyLen(sg.slice(0, t.index)) <= 6) { // Python 的位置算 code point
      found = t[0];
      stripped = true;
      let head = strip(sg.slice(0, t.index));
      const tail = lstripChars(sg.slice(t.index + t[0].length), SEP);
      if (TEAM_HEADS.has(head)) head = '';
      segs[i] = rstripChars(head, SEP) + (head && tail ? '，' : '') + tail;
      break;
    }
  }
  if (found === undefined) found = names.team.exec(rest)?.[0];
  if (found !== undefined) {
    const members = splitTeam(found).map(raw => {
      const [name, note] = splitMember(raw);
      const [shown, extra] = names.display.get(name) ?? [name, ''];
      return { raw, name, note, shown, extra };
    });
    row.team = { text: found, stripped, members };
  }
  return { ...row, lines: segs.filter(Boolean) };
}

/** e7blocks.py:261-272：一隊裡的名字（去掉括號、經 statsAs 換名），同名只算一次 */
export function statMembers(t: string, norm: Map<string, string>): Set<string> {
  const names = new Set<string>();
  let depth = 0;
  let buf = '';
  for (const ch of t + '+') {
    if (ch === '(' || ch === '（') depth++;
    if (ch === ')' || ch === '）') depth--;
    if (ch === '+' && depth === 0) {
      // Python 的 re.sub(r'[\(（].*$', '', buf)：. 只不吃 \n，$ 也停在結尾換行前
      const n = strip(buf.replace(/[(（][^\n]*(?=\n?$)/g, ''));
      names.add(norm.get(n) ?? n);
      buf = '';
    } else buf += ch;
  }
  return names;
}
