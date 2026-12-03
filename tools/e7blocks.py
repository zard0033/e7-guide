"""content/ 的區塊 JSON 與舊產生器 HTML 互轉（docs/plan-react-migration.md 階段 2）。

tools/convert.py 用它把舊產生器的 HTML 拆回區塊（HTML → JSON），tools/roundtrip.py 用它把 JSON
渲染回 HTML（JSON → HTML）。這裡的模板逐字照抄：
  - build/content/h.py 的 12 個小工具
  - build/content/c_modes.py:17（lead）、c_roster.py:11（roster-app）、:20-22（原話引用）、:95（外部資料）
  - build/content/build.py:36-66（原文出處、外部資料）、:69-163（關卡速查）、:165-192（條目、章節）、:194-198（名詞對照）
  - build/build.py:109-129 加的章節外框（wide、data-group、h2.vh、data-label）
  - 衍生表格：c_team.py（作者出場統計）、c_team_items.py:16-21（官方出場比重）
逐字相同由 tools/roundtrip.py 檢查。
"""
import html
import re
from collections import Counter

esc = lambda s: html.escape(str(s), quote=True)  # noqa: E731 — 和 build/content/build.py:17 相同


class ContentError(Exception):
    pass


# ---------------------------------------------------------------- HTML 樹（只吃舊產生器那種整齊的 HTML）
TEXT = '#text'
TOKEN = re.compile(r'<(/?)([a-z][a-z0-9]*)((?:\s+[a-z][a-z-]*="[^"]*")*)>')
ATTR = re.compile(r'\s+([a-z][a-z-]*)="([^"]*)"')
VOID = {'br', 'input'}


class Node:
    __slots__ = ('tag', 'attrs', 'children', 'start', 'end', 'istart', 'iend')

    def __init__(self, tag, attrs, start, istart):
        self.tag, self.attrs, self.start, self.istart = tag, attrs, start, istart
        self.children, self.end, self.iend = [], None, None


def parse_tree(s, where):
    root = Node(None, [], 0, 0)
    stack, i = [root], 0
    while True:
        j = s.find('<', i)
        if j < 0:
            j = len(s)
        if j > i:
            t = Node(TEXT, [], i, i)
            t.end = t.iend = j
            stack[-1].children.append(t)
        if j == len(s):
            break
        m = TOKEN.match(s, j)
        if not m:
            raise ContentError(f'{where}：認不得的標籤 {s[j:j + 40]!r}')
        close, tag, attrs = m.group(1), m.group(2), ATTR.findall(m.group(3))
        if close:
            node = stack.pop()
            if attrs or node.tag != tag:
                raise ContentError(f'{where}：</{tag}> 對不上 <{node.tag}>（位置 {j}）')
            node.iend, node.end = j, m.end()
        else:
            node = Node(tag, attrs, j, m.end())
            stack[-1].children.append(node)
            if tag in VOID:
                node.iend = node.end = m.end()
            else:
                stack.append(node)
        i = m.end()
    if len(stack) != 1:
        raise ContentError(f'{where}：<{stack[-1].tag}> 沒有關閉')
    root.end = root.iend = len(s)
    return root


def first_diff(a, b):
    n = next((k for k in range(min(len(a), len(b))) if a[k] != b[k]), min(len(a), len(b)))
    return f'第 {n} 字開始不同\n  舊：{b[max(0, n - 60):n + 80]!r}\n  新：{a[max(0, n - 60):n + 80]!r}'


# ---------------------------------------------------------------- 行內 HTML 白名單（D2）
# 規則 id → 說明。tools/convert.py 會檢查每條都寫進 content/README.md。
INLINE_RULES = {
    'strong': '<strong>…</strong> 粗體，無屬性',
    'br': '<br> 換行，無屬性',
    'a-internal': '<a href="#id">…</a> 站內連結，只有 href，值是 # 加元素 id',
    'team': '<span class="team"><span>名字</span>…</span> 隊伍，裡面只能是無屬性的 <span>，<span> 裡只有文字',
}
ENTITIES = ('&gt;',)  # 行內文字裡實際出現的字元參照；其他的一律擋下
# 外部連結、灰字（span.muted）不在行內白名單：內容裡的外部連結都在外部資料、原文出處這些區塊，由渲染器產生；
# 灰字只出現在官方出場比重的衍生格子，也由渲染器產生。
EXTERNAL = [('target', '_blank'), ('rel', 'noopener')]  # 渲染器產生的外部連結屬性


def check_inline(s, where, used=None):
    """s 是行內 HTML：只能有白名單裡的標籤、屬性與字元參照。回傳 s 本身。"""
    if not isinstance(s, str):
        raise ContentError(f'{where}：行內欄位要是字串，拿到 {type(s).__name__}')
    root = parse_tree(s, where)
    _inline_nodes(root.children, s, where, used if used is not None else Counter())
    return s


def _check_text(t, where):
    for m in re.finditer(r'&[^;\s<]*;?', t):
        if m.group(0) not in ENTITIES:
            raise ContentError(f'{where}：字元參照 {m.group(0)!r} 不在白名單')
    if '>' in t:
        raise ContentError(f'{where}：文字裡有裸的 >：{t[:60]!r}')


def _inline_nodes(nodes, s, where, used):
    for n in nodes:
        if n.tag == TEXT:
            _check_text(s[n.start:n.end], where)
            continue
        if n.tag == 'strong' and not n.attrs:
            rule = 'strong'
        elif n.tag == 'br' and not n.attrs:
            rule = 'br'
        elif n.tag == 'a' and len(n.attrs) == 1 and n.attrs[0][0] == 'href' and re.fullmatch(r'#[A-Za-z0-9_-]+', n.attrs[0][1]):
            rule = 'a-internal'
        elif n.tag == 'span' and n.attrs == [('class', 'team')]:
            if not n.children or any(c.tag != 'span' or c.attrs or any(g.tag != TEXT for g in c.children) for c in n.children):
                raise ContentError(f'{where}：隊伍 <span class="team"> 裡只能放無屬性、只有文字的 <span>')
            for c in n.children:
                for g in c.children:
                    _check_text(s[g.start:g.end], where)
            used['team'] += 1
            continue
        else:
            raise ContentError(f'{where}：行內 HTML 不在白名單：{s[n.start:n.istart]!r}')
        used[rule] += 1
        _inline_nodes(n.children, s, where, used)


# ---------------------------------------------------------------- 關卡速查（build/content/build.py:69-154）
STAGE_KEY = re.compile(r'^(主線|外傳凱隆|深淵|挑戰深淵|回頭打深淵)\s*')
STAGE_DUP = re.compile(r'^(\d-\d+(?:-\d+)?|深淵\d+|挑戰\d+|回頭打深淵\d+)\s*')
MISSING = re.compile(r'^\s*[\(（]缺少([^)）]*)[\)）]\s*')
TEAM_HEADS = ('用', '換', '換成', '如果是用')


def team_regex(names, anon):
    name = '(?:' + '|'.join(sorted(map(re.escape, names), key=len, reverse=True)) + r')(?:\([^)]*\)|（[^）]*）)?'
    tail = r'(?:\s*\+\s*[\(（][^)）]*[\)）])?' if anon else ''
    return re.compile(name + r'(?:\s*\+\s*' + name + r')+' + tail)


def split_team(s):
    out, buf, depth = [], '', 0
    for ch in s:
        if ch in '(（':
            depth += 1
        elif ch in ')）':
            depth -= 1
        if ch == '+' and depth == 0:
            out.append(buf.strip())
            buf = ''
        else:
            buf += ch
    return out + [buf.strip()]


def split_member(m):
    # 已知問題（照搬不修）：結尾括號整段當成這個人的補充，例如「水城主(後二人是為了解成就)」
    paren = re.search(r'[\(（]([^)）]*)[\)）]$', m)
    name = m[:paren.start()] if paren else m
    return name.strip(), (paren.group(1) if paren else '')


class StageNames:
    """aliases.json 的 teamNames：關卡筆記裡的隊伍寫法（build/content/build.py:69-74、c_team.py:11-15）。"""

    def __init__(self, team_names):
        self.stage = [x['name'] for x in team_names['names'] if x['stage']]
        self.stats = [x['name'] for x in team_names['names'] if x['stats']]
        self.display = {x['name']: tuple(x['display']) for x in team_names['names'] if 'display' in x}
        if 'anonymous' in team_names:
            self.display[''] = tuple(team_names['anonymous'])
        self.norm = {x['name']: x['statsAs'] for x in team_names['names'] if 'statsAs' in x}
        self.team = team_regex(self.stage, anon=True)
        self.stats_team = team_regex(self.stats, anon=False)


def parse_stage(e, names):
    """把關卡引文拆成速查列（演算法同 build/content/build.py:69-133）。回傳 JSON 物件。"""
    text = e['quotes'][0]['text']
    row = {'entry': e['id'], 'key': STAGE_KEY.sub('', e['title'])}
    m = STAGE_DUP.match(text)
    rest = text[m.end():] if m else text
    segs = [x.strip() for x in re.split(r'\n| / ', rest)]
    missing = MISSING.match(segs[0])
    if missing:
        segs[0] = segs[0][missing.end():]
        row['missing'] = missing.group(1)
    found, stripped = None, False
    for i, sg in enumerate(segs):
        t = names.team.search(sg)
        if t and t.start() <= 6:
            found, stripped = t.group(0), True
            head, tail = sg[:t.start()].strip(), sg[t.end():].lstrip('，, ')
            if head in TEAM_HEADS:
                head = ''
            segs[i] = head.rstrip('，, ') + ('，' if head and tail else '') + tail
            break
    if found is None:
        t = names.team.search(rest)
        if t:
            found = t.group(0)
    if found is not None:
        members = []
        for raw in split_team(found):
            name, note = split_member(raw)
            shown, extra = names.display.get(name, (name, ''))
            members.append({'raw': raw, 'name': name, 'note': note, 'shown': shown, 'extra': extra})
        row['team'] = {'text': found, 'stripped': stripped, 'members': members}
    row['lines'] = [x for x in segs if x]
    return row


# ---------------------------------------------------------------- 渲染（JSON → HTML）
class Renderer:
    """data：entries（list）、raw（list）、stats（official/stats.json）、derived（derived.json）、
    aliases（aliases.json）。"""

    def __init__(self, entries, raw, stats, derived, aliases):
        self.entries = entries
        self.entry = {e['id']: e for e in entries}
        self.raw = {r['id']: r for r in raw}
        self.stats = stats
        self.derived = derived
        self.aliases = aliases
        self.names = StageNames(aliases['teamNames'])
        self.free = set(derived['officialTop']['free'])

    # ---- 衍生資料
    def official_top(self, ref):
        rows = self.stats[ref['mode']][ref['key']]['top'][:ref['k']]
        return '、'.join((f'<strong>{n}</strong>' if n in self.free else n) + f' <span class="muted">{g:.0f}%</span>'
                        for n, g in rows)

    def team_stats_table(self):
        cfg = self.derived['teamStats']
        segs = []
        for seg in cfg['segments']:
            es = [e for e in self.entries if e.get('stage') and _in_segment(e, seg)]
            c = Counter()
            for e in es:
                for t in self.names.stats_team.findall(e['quotes'][0]['text']):
                    c.update(self._stat_members(t))
            segs.append((seg['label'], len(es), c))
        rows = []
        for name in cfg['rows']:
            cells = [name]
            for _, total, c in segs:
                n = c.get(name, 0)
                cls = 'n hi' if n >= total * cfg['hi'] else ('n lo' if n == 0 else 'n')
                cells.append({'html': f'{n} / {total}' if n else '—', 'cls': cls})
            rows.append(cells)
        return {'type': 'table', 'cls': '', 'head': [cfg['head']] + [s[0] for s in segs], 'rows': rows}

    def _stat_members(self, t):
        names, depth, buf = set(), 0, ''
        for ch in t + '+':
            depth += ch in '(（'
            depth -= ch in ')）'
            if ch == '+' and depth == 0:
                n = re.sub(r'[\(（].*$', '', buf).strip()
                names.add(self.names.norm.get(n, n))
                buf = ''
            else:
                buf += ch
        return names

    # ---- 區塊
    def blocks(self, bs):
        return ''.join(self.block(b) for b in bs)

    def block(self, b):
        t = b['type']
        if t == 'p':
            return f'<p>{b["html"]}</p>'
        if t == 'lead':
            return f'<p class="lead">{b["html"]}</p>'
        if t == 'h4':
            return f'<h4>{b["html"]}</h4>'
        if t in ('ul', 'ol'):
            return f'<{t}>' + ''.join(f'<li>{x}</li>' for x in b['items']) + f'</{t}>'
        if t == 'phase':
            return '<ol class="phase">' + ''.join(f'<li><b>{x["title"]}</b><span>{x["text"]}</span></li>' for x in b['steps']) + '</ol>'
        if t == 'tldr':
            return f'<div class="tldr"><b class="k">{b["k"]}</b>{self.blocks(b["body"])}</div>'
        if t == 'table':
            return self.table(b)
        if t == 'cards':
            return '<div class="cards">' + ''.join(self.card(c) for c in b['cards']) + '</div>'
        if t == 'more':
            return f'<details class="more"><summary>{b["summary"]}</summary>{self.blocks(b["body"])}</details>'
        if t == 'rosterApp':
            return '<div id="roster-app" class="roster-app"></div>'
        if t == 'web':
            return self.web([b])
        if t == 'rawQuotes':
            qs = ''.join(f'<blockquote>{esc(self.raw[i]["body"])}<footer><a href="{esc(self.raw[i]["url"])}" target="_blank" '
                         f'rel="noopener">{esc(self.raw[i]["where"])}</a></footer></blockquote>' for i in b['ids'])
            return f'<details class="refs"><summary>原文出處 {len(b["ids"])} 則</summary>{qs}</details>'
        if t == 'teamStats':
            return self.table(self.team_stats_table())
        raise ContentError(f'不認得的區塊 {t}')

    def cell(self, c):
        if isinstance(c, str):
            return c
        if 'officialTop' in c:
            return self.official_top(c['officialTop'])
        raise ContentError(f'不認得的表格格子 {c}')

    def table(self, b):
        th = ''.join(f'<th>{c}</th>' for c in b['head'])
        tr = ''
        for r in b['rows']:
            cells = ''
            for i, c in enumerate(r):
                tag = 'th scope="row"' if i == 0 else 'td'
                close = 'th' if i == 0 else 'td'
                if isinstance(c, dict) and 'cls' in c:
                    cells += f'<{tag} class="{c["cls"]}">{c["html"]}</{close}>'
                else:
                    cells += f'<{tag}>{self.cell(c)}</{close}>'
            tr += f'<tr>{cells}</tr>'
        return f'<div class="tw"><table class="t {b["cls"]}"><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table></div>'

    @staticmethod
    def card(c):
        badge = f'<span class="pri">{c["pri"]}</span>' if c.get('pri') else ''
        dl = ''.join(f'<dt>{r["k"]}</dt><dd>{r["v"]}</dd>' for r in c['rows'])
        return f'<div class="card">{badge}<h4>{c["name"]}</h4><p class="meta">{c["meta"]}</p><dl>{dl}</dl></div>'

    @staticmethod
    def web(webs):
        out = ''
        for w in webs:
            src = f' <a href="{esc(w["url"])}" target="_blank" rel="noopener">來源</a>' if w.get('url') else ''
            date = f'（{esc(w["date"])}）' if w.get('date') else ''
            out += f'<aside class="web"><b>外部資料{date}</b>{w["html"] if "html" in w else esc(w["text"])}{src}</aside>'
        return out

    # ---- 原文出處（build/content/build.py:36-55）
    @staticmethod
    def quote(q):
        return (f'<blockquote>{esc(q["text"])}<footer><a href="{esc(q["url"])}" target="_blank" rel="noopener">'
                f'{esc(q["who"])}・{esc(q["where"])}・{esc(q["date"])}</a></footer></blockquote>')

    def refs(self, ids):
        qs, seen, imgs = [], set(), []
        for rid in ids:
            e = self.entry[rid]
            for q in e['quotes']:
                key = (q['url'], q['text'])
                if key in seen:
                    continue
                seen.add(key)
                qs.append(q)
            for im in e['imgs']:
                if im['url'] not in {i['url'] for i in imgs}:
                    imgs.append(im)
        if not qs and not imgs:
            return ''
        body = ''.join(self.quote(q) for q in qs)
        if imgs:
            body += '<p class="ref-imgs">原文附圖：' + '、'.join(
                f'<a href="{esc(i["url"])}" target="_blank" rel="noopener">{esc(i["cap"])}</a>' for i in imgs) + '</p>'
        return f'<details class="refs"><summary>原文出處 {len(qs)} 則</summary>{body}</details>'

    # ---- 關卡速查
    def stage_row(self, row):
        e = self.entry[row['entry']]
        team = row.get('team')
        members = [(m['shown'], '，'.join(v for v in (m['extra'], m['note']) if v)) for m in team['members']] if team else []
        stripped = bool(team and team['stripped'])
        team_html = ''
        if members:
            team_html = '<div class="team">' + ''.join(
                f'<span title="{esc(note)}">{esc(n)}{"<i>＊</i>" if note and stripped else ""}</span>'
                for n, note in members) + '</div>'
        lines = []
        if 'missing' in row:
            lines.append(f'<span class="gearnote">作者沒達成的條件：{esc(row["missing"])}</span>')
        if stripped:
            notes = [f'{n}：{x}' for n, x in members if x]
            if notes:
                lines.append('<span class="gearnote">＊' + esc('；'.join(notes)) + '</span>')
        lines += [esc(x) for x in row['lines']]
        thumbs = ''
        if e['imgs']:
            thumbs = '<div class="thumbs">' + ''.join(
                f'<a href="{esc(i["url"])}" target="_blank" rel="noopener">附圖 {k + 1}</a>' for k, i in enumerate(e['imgs'])) + '</div>'
        return (f'<div class="stage" id="{esc(e["id"])}" data-title="{esc(e["title"])}"><div class="key">{esc(row["key"])}</div>'
                f'<div class="sbody">{team_html}<p>{"<br>".join(lines)}</p></div>{thumbs}</div>')

    def stages_item(self, it):
        rows = ''.join(self.stage_row(r) for r in it['stages'])
        q = self.entry[it['stages'][0]['entry']]['quotes'][0]
        src = f'<a href="{esc(q["url"])}" target="_blank" rel="noopener">{esc(q["who"])}・{esc(q["where"])}</a>'
        return (f'<details class="group" id="{esc(it["id"])}" data-title="{esc(it["title"])}"><summary><span>{esc(it["title"])}</span>'
                f'<span class="cnt">{len(it["stages"])} 關</span><span class="src">{src}</span></summary>'
                f'{self.blocks(it.get("lead", []))}{rows}</details>')

    # ---- 條目、章節
    def item(self, it):
        if it['kind'] == 'stages':
            return self.stages_item(it)
        refs = it.get('refs', [])
        qs = []
        for rid in refs:
            qs += self.entry[rid]['questions']
        qs += it.get('q', [])
        tags = ' '.join([it.get('tags', '')] + [self.entry[r]['tags'] for r in refs]).strip()
        cls = 'entry' + (' step' if it.get('step') else '')
        label = f' data-label="{esc(it["label"])}"' if 'label' in it else ''
        h = (f'<article class="{cls}" id="{esc(it["id"])}"{label} data-q="{esc(" ".join(dict.fromkeys(qs)))}" '
             f'data-tags="{esc(tags)}"><h3>')
        if it.get('step'):
            h += f'<input type="checkbox" data-step="{esc(it["id"])}" aria-label="標記完成">'
        h += f'<span>{esc(it["title"])}</span></h3><div class="body">{self.blocks(it["body"])}</div>'
        h += self.web([w for r in it.get('webrefs', []) for w in self.entry[r]['web']] + it.get('web', []))
        h += self.refs(refs)
        return h + '</article>'

    def chapter_open(self, ch, site):
        """site=False：build/content/build.py:180-182 的樣子；site=True 再加 build/build.py:118-129 的 wide、data-group。"""
        cls = 'chapter' + (' wide' if site and ch.get('wide') else '')
        group = f' data-group="{esc(ch["group"])}"' if site and 'group' in ch else ''
        return f'<section class="{cls}" id="{esc(ch["id"])}" data-short="{esc(ch["short"])}" data-num="{esc(ch["num"])}"{group}>'

    def glossary_dl(self, groups):
        return '<dl class="gloss">' + ''.join(f'<dt>{esc(g[0])}</dt><dd>{esc("、".join(g[1:]))}</dd>' for g in groups) + '</dl>'

    def chapter(self, ch, items, site):
        """items：要放進這章的條目（site 與 legacy 的條目清單不同，由呼叫端決定）。"""
        num = f'<span class="cn">{esc(ch["num"])}</span>' if ch['num'] else ''
        vh = ' class="vh"' if site and ch.get('hideTitle') else ''
        h = self.chapter_open(ch, site) + f'<h2{vh}>{num}{esc(ch["title"])}</h2>'
        if ch.get('intro'):
            h += f'<div class="intro">{self.blocks(ch["intro"])}</div>'
        if ch.get('kind') == 'glossary':
            return h + self.glossary_dl(glossary_groups(self.aliases)) + '</section>'
        if any(it.get('step') for it in items):
            h += f'<div class="progress" data-chapter="{esc(ch["id"])}"></div>'
        for it in items:
            h += self.item(it)
        return h + '</section>'


def glossary_groups(aliases):
    """舊版名詞對照只列 data.json 與 content.py 的組（build/content/build.py:194-198）；build/build.py 加的兩組不在表上。"""
    return [g['names'] for g in aliases['synonyms'] if g['from'] in (FROM_DATA, FROM_CONTENT)]


FROM_DATA = 'build/content/data.json'
FROM_CONTENT = 'build/content/content.py'
FROM_BUILD = 'build/build.py'


def _in_segment(e, seg):
    if not e['title'].startswith(tuple(seg['titlePrefix'])):
        return False
    if 'floorMax' in seg or 'floorMin' in seg:
        f = int(re.search(r'\d+', e['title']).group())
        if f > seg.get('floorMax', f) or f < seg.get('floorMin', f):
            return False
    return True


# ---------------------------------------------------------------- 解析（HTML → JSON），每個區塊都當場渲染回去比對
class BlockParser:
    def __init__(self, renderer, raw, stats_table=None, official_cells=None, used=None):
        self.r = renderer
        self.raw_index = {}
        for x in raw:
            self.raw_index.setdefault((esc(x['body']), esc(x['url']), esc(x['where'])), []).append(x['id'])
        self.stats_table = stats_table
        self.official_cells = official_cells or {}
        self.used = used if used is not None else Counter()
        self.block_types = Counter()

    def inline(self, s, where):
        return check_inline(s, where, self.used)

    def parse(self, s, where):
        root = parse_tree(s, where)
        out = [self.block(n, s, where) for n in elements(root, s, where)]
        got = self.r.blocks(out)
        if got != s:
            raise ContentError(f'{where}：拆成區塊後渲染不回原樣，{first_diff(got, s)}')
        return out

    def block(self, n, s, where):
        b = self._block(n, s, where)
        self.block_types[b['type']] += 1
        got, want = self.r.block(b), s[n.start:n.end]
        if got != want:
            raise ContentError(f'{where}：<{n.tag}> 區塊渲染不回原樣，{first_diff(got, want)}')
        return b

    def _block(self, n, s, where):
        t, a, inner = n.tag, n.attrs, s[n.istart:n.iend]
        if self.stats_table is not None and s[n.start:n.end] == self.stats_table:
            return {'type': 'teamStats'}
        if t == 'p' and not a:
            return {'type': 'p', 'html': self.inline(inner, where)}
        if t == 'p' and a == [('class', 'lead')]:
            return {'type': 'lead', 'html': self.inline(inner, where)}
        if t == 'h4' and not a:
            return {'type': 'h4', 'html': self.inline(inner, where)}
        if t in ('ul', 'ol') and not a:
            return {'type': t, 'items': [self.inline(s[li.istart:li.iend], where) for li in kids(n, s, where, 'li')]}
        if t == 'ol' and a == [('class', 'phase')]:
            steps = []
            for li in kids(n, s, where, 'li'):
                ks = elements(li, s, where)
                if [(k.tag, k.attrs) for k in ks] != [('b', []), ('span', [])]:
                    raise ContentError(f'{where}：phase 的每一步要是 <b>…</b><span>…</span>')
                steps.append({'title': self.inline(s[ks[0].istart:ks[0].iend], where),
                              'text': self.inline(s[ks[1].istart:ks[1].iend], where)})
            return {'type': 'phase', 'steps': steps}
        if t == 'div' and a == [('class', 'tldr')]:
            ks = elements(n, s, where)
            if not ks or (ks[0].tag, ks[0].attrs) != ('b', [('class', 'k')]):
                raise ContentError(f'{where}：tldr 開頭要是 <b class="k">')
            return {'type': 'tldr', 'k': self.inline(s[ks[0].istart:ks[0].iend], where),
                    'body': [self.block(k, s, where) for k in ks[1:]]}
        if t == 'div' and a == [('class', 'tw')]:
            return self.table(n, s, where)
        if t == 'div' and a == [('class', 'cards')]:
            return {'type': 'cards', 'cards': [self.card(c, s, where) for c in kids(n, s, where, 'div', [('class', 'card')])]}
        if t == 'details' and a == [('class', 'more')]:
            ks = elements(n, s, where)
            if not ks or (ks[0].tag, ks[0].attrs) != ('summary', []):
                raise ContentError(f'{where}：more 開頭要是 <summary>')
            return {'type': 'more', 'summary': self.inline(s[ks[0].istart:ks[0].iend], where),
                    'body': [self.block(k, s, where) for k in ks[1:]]}
        if t == 'div' and a == [('id', 'roster-app'), ('class', 'roster-app')] and not n.children:
            return {'type': 'rosterApp'}
        if t == 'aside' and a == [('class', 'web')]:
            return self.web(n, s, where)
        if t == 'details' and a == [('class', 'refs')]:
            return self.raw_quotes(n, s, where)
        raise ContentError(f'{where}：不認得的區塊 {s[n.start:n.istart]!r}')

    def table(self, n, s, where):
        (tbl,) = elements(n, s, where)
        if tbl.tag != 'table' or len(tbl.attrs) != 1 or tbl.attrs[0][0] != 'class' or not tbl.attrs[0][1].startswith('t '):
            raise ContentError(f'{where}：表格要是 <table class="t …">')
        thead, tbody = elements(tbl, s, where)
        if (thead.tag, thead.attrs, tbody.tag, tbody.attrs) != ('thead', [], 'tbody', []):
            raise ContentError(f'{where}：表格要有 thead、tbody')
        (htr,) = kids(thead, s, where, 'tr')
        head = [self.inline(s[c.istart:c.iend], where) for c in kids(htr, s, where, 'th')]
        rows = []
        for tr in kids(tbody, s, where, 'tr'):
            cells = []
            for i, c in enumerate(elements(tr, s, where)):
                attrs = c.attrs
                if i == 0:
                    if c.tag != 'th' or attrs[:1] != [('scope', 'row')]:
                        raise ContentError(f'{where}：每列第一格要是 <th scope="row">')
                    attrs = attrs[1:]
                elif c.tag != 'td':
                    raise ContentError(f'{where}：第二格以後要是 <td>')
                inner = s[c.istart:c.iend]
                if attrs:
                    if len(attrs) != 1 or attrs[0][0] != 'class':
                        raise ContentError(f'{where}：格子只能有 class 屬性')
                    cells.append({'html': self.inline(inner, where), 'cls': attrs[0][1]})
                elif inner in self.official_cells:
                    cells.append({'officialTop': self.official_cells[inner]})
                else:
                    cells.append(self.inline(inner, where))
            rows.append(cells)
        return {'type': 'table', 'cls': tbl.attrs[0][1][2:], 'head': head, 'rows': rows}

    def card(self, c, s, where):
        ks = elements(c, s, where)
        out = {}
        if ks and (ks[0].tag, ks[0].attrs) == ('span', [('class', 'pri')]):
            out['pri'] = self.inline(s[ks[0].istart:ks[0].iend], where)
            ks = ks[1:]
        if [(k.tag, k.attrs) for k in ks] != [('h4', []), ('p', [('class', 'meta')]), ('dl', [])]:
            raise ContentError(f'{where}：卡片要是 [pri] h4、p.meta、dl')
        h4, meta, dl = ks
        pairs = elements(dl, s, where)
        if len(pairs) % 2 or any((x.tag, x.attrs) != (tag, []) for x, tag in zip(pairs, ['dt', 'dd'] * len(pairs))):
            raise ContentError(f'{where}：卡片的 dl 要是 dt、dd 成對')
        rows = [{'k': self.inline(s[k.istart:k.iend], where), 'v': self.inline(s[v.istart:v.iend], where)}
                for k, v in zip(pairs[::2], pairs[1::2])]
        res = {'name': self.inline(s[h4.istart:h4.iend], where), 'meta': self.inline(s[meta.istart:meta.iend], where)}
        if 'pri' in out:
            res['pri'] = out['pri']
        res['rows'] = rows
        return res

    def web(self, n, s, where):
        b = n.children[0] if n.children else None
        if b is None or (b.tag, b.attrs) != ('b', []) or any(g.tag != TEXT for g in b.children):
            raise ContentError(f'{where}：外部資料開頭要是 <b>外部資料（日期）</b>')
        label = s[b.istart:b.iend]
        out = {'type': 'web'}
        if label != '外部資料':
            m = re.fullmatch(r'外部資料（(.+)）', label)
            if not m:
                raise ContentError(f'{where}：外部資料標題 {label!r} 看不懂')
            out['date'] = html.unescape(m.group(1))
        end, url = n.iend, None
        last = n.children[-1]
        if (last is not b and last.tag == 'a' and len(last.attrs) == 3 and last.attrs[1:] == EXTERNAL
                and s[last.istart:last.iend] == '來源' and last.end == n.iend and s[last.start - 1] == ' '):
            end, url = last.start - 1, html.unescape(last.attrs[0][1])
        out['html'] = self.inline(s[b.end:end], where)
        if url is not None:
            out['url'] = url
        return out

    def raw_quotes(self, n, s, where):
        ks = elements(n, s, where)
        if not ks or (ks[0].tag, ks[0].attrs) != ('summary', []):
            raise ContentError(f'{where}：原文出處開頭要是 <summary>')
        ids = []
        for bq in ks[1:]:
            fs = [c for c in bq.children if c.tag != TEXT]
            if bq.tag != 'blockquote' or len(fs) != 1 or fs[0].tag != 'footer' or bq.children[-1] is not fs[0]:
                raise ContentError(f'{where}：原文出處裡要是 <blockquote>…<footer>…</footer></blockquote>')
            (a,) = elements(fs[0], s, where)
            key = (s[bq.istart:fs[0].start], a.attrs[0][1] if a.attrs else '', s[a.istart:a.iend])
            hit = self.raw_index.get(key, [])
            if len(hit) != 1:
                raise ContentError(f'{where}：原文引句對到 {len(hit)} 段 raw：{key[0][:40]!r}')
            ids.append(hit[0])
        return {'type': 'rawQuotes', 'ids': ids}


def elements(n, s, where):
    """n 的子節點都要是元素（不能夾文字，連空白也不行）。"""
    for c in n.children:
        if c.tag == TEXT:
            raise ContentError(f'{where}：<{n.tag}> 裡不該有文字：{s[c.start:c.end][:40]!r}')
    return n.children


def kids(n, s, where, tag, attrs=None):
    ks = elements(n, s, where)
    for k in ks:
        if k.tag != tag or k.attrs != (attrs or []):
            raise ContentError(f'{where}：<{n.tag}> 裡只能放 <{tag}>，看到 {s[k.start:k.istart]!r}')
    return ks
