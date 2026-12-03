# 重組第七史詩攻略：原始資料（data.json）＋新內容（content_*.py）→ 靜態 HTML
import html, io, json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ORIG = HERE / 'index.orig.html'
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / 'index.new.html'

orig_text = ORIG.read_text(encoding='utf-8')
lines = orig_text.split('\n')
data = json.loads(lines[2306][len('const DATA = '):].rstrip().rstrip(';'))
ENTRY = {e['id']: e for e in data['entries']}

sys.path.insert(0, str(HERE))
from content import CHAPTERS, EXTRA_SYNONYMS, EXAMPLES, SITE_SUB, OVERRIDE_DROPPED  # noqa: E402

esc = lambda s: html.escape(str(s), quote=True)

# ---- 對帳：原條目每一條都要被新內容引用，或列在刻意刪除清單 ----
used = {}
for ch in CHAPTERS:
    for it in ch['items']:
        for rid in it.get('refs', []) + it.get('stages', []):
            if rid not in ENTRY:
                raise SystemExit(f'找不到原條目 {rid}（在 {it["id"]}）')
            used.setdefault(rid, []).append(it['id'])
missing = [e['id'] for e in data['entries'] if e['id'] not in used and e['id'] not in OVERRIDE_DROPPED]
if missing:
    raise SystemExit('這些原條目沒被引用也沒列入刪除清單：' + ', '.join(missing))
dup_stage = [k for k, v in used.items() if ENTRY[k].get('stage') and len(v) > 1]
if dup_stage:
    raise SystemExit('關卡條目被重複放入：' + ', '.join(dup_stage))

# ---- 原文出處 ----
def quote_html(q):
    return (f'<blockquote>{esc(q["text"])}<footer><a href="{esc(q["url"])}" target="_blank" rel="noopener">'
            f'{esc(q["who"])}・{esc(q["where"])}・{esc(q["date"])}</a></footer></blockquote>')

def refs_html(ids):
    qs, seen, imgs = [], set(), []
    for rid in ids:
        e = ENTRY[rid]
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
    body = ''.join(quote_html(q) for q in qs)
    if imgs:
        body += '<p class="ref-imgs">原文附圖：' + '、'.join(
            f'<a href="{esc(i["url"])}" target="_blank" rel="noopener">{esc(i["cap"])}</a>' for i in imgs) + '</p>'
    return f'<details class="refs"><summary>原文出處 {len(qs)} 則</summary>{body}</details>'

def web_html(webs):
    out = ''
    for w in webs:
        src = f' <a href="{esc(w["url"])}" target="_blank" rel="noopener">來源</a>' if w.get('url') else ''
        date = f'（{esc(w["date"])}）' if w.get('date') else ''
        out += f'<aside class="web"><b>外部資料{date}</b>{w["html"] if "html" in w else esc(w["text"])}{src}</aside>'
    return out

# ---- 關卡筆記：拆出隊伍 ----
ROSTER = ['暗槍', '拉斯', '暗刺', '木刺', '斐妮', '布里克', '偶像', '卡蜜拉', '木飛盾', '四星暗水奶', '暗水奶',
          '討伐送四星水城主湊數', '討伐送四星水城主', '水城主', '卡威利', '毒弓', '雪花', '火芙蘭', '修尼爾', '魔勒', '羅安納',
          '查爾斯', '神獸杰翁', '木艾蓮西雅']
# 筆記裡帶修飾的寫法 → 標籤上顯示的名字＋補充
DISPLAY = {'四星暗水奶': ('暗水奶', '四星'), '討伐送四星水城主': ('水城主', '四星，討伐送'),
           '討伐送四星水城主湊數': ('水城主', '四星，討伐送，湊數用'), '': ('隨便一隻', '')}
NAME = '(?:' + '|'.join(sorted(map(re.escape, ROSTER), key=len, reverse=True)) + r')(?:\([^)]*\)|（[^）]*）)?'
ANON = r'(?:\s*\+\s*[\(（][^)）]*[\)）])?'  # 「+(我隨便放了一隻空裝三星)」這種沒寫名字的第四人
TEAM = re.compile(NAME + r'(?:\s*\+\s*' + NAME + r')+' + ANON)
MISSING = re.compile(r'^\s*[\(（]缺少([^)）]*)[\)）]\s*')
STAGE_KEY = re.compile(r'^(主線|外傳凱隆|深淵|挑戰深淵|回頭打深淵)\s*')
STAGE_DUP = re.compile(r'^(\d-\d+(?:-\d+)?|深淵\d+|挑戰\d+|回頭打深淵\d+)\s*')

def split_team(s):
    # 只在括號外的 + 切開：「雪花(活動+15券自選)+火芙蘭」→ 兩人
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
    paren = re.search(r'[\(（]([^)）]*)[\)）]$', m)
    name = m[:paren.start()] if paren else m
    return name.strip(), (paren.group(1) if paren else '')

def parse_team(t):
    out = []
    for x in split_team(t):
        name, note = split_member(x)
        shown, extra = DISPLAY.get(name, (name, ''))
        out.append((shown, '，'.join(v for v in (extra, note) if v)))
    return out


def stage_row(e):
    text = e['quotes'][0]['text']
    key = STAGE_KEY.sub('', e['title'])
    m = STAGE_DUP.match(text)
    rest = text[m.end():] if m else text
    segs = [x.strip() for x in re.split(r'\n| / ', rest)]
    missing = MISSING.match(segs[0])
    if missing:
        segs[0] = segs[0][missing.end():]
    members, stripped = None, False
    for i, sg in enumerate(segs):  # 隊伍寫在某一行開頭（容許「用」「換」「手動打，」這類短字頭）：拆成標籤，從筆記拿掉
        t = TEAM.search(sg)
        if t and t.start() <= 6:
            members, stripped = parse_team(t.group(0)), True
            head, tail = sg[:t.start()].strip(), sg[t.end():].lstrip('，, ')
            if head in ('用', '換', '換成', '如果是用'):
                head = ''
            segs[i] = head.rstrip('，, ') + ('，' if head and tail else '') + tail
            break
    if members is None:  # 隊伍夾在句子中間：只加標籤，筆記原樣保留
        t = TEAM.search(rest)
        if t:
            members = parse_team(t.group(0))
    team_html = ''
    if members:
        team_html = '<div class="team">' + ''.join(
            f'<span title="{esc(note)}">{esc(n)}{"<i>＊</i>" if note and stripped else ""}</span>'
            for n, note in members) + '</div>'
    lines = []
    if missing:
        lines.append(f'<span class="gearnote">作者沒達成的條件：{esc(missing.group(1))}</span>')
    if stripped:
        notes = [f'{n}：{x}' for n, x in members if x]
        if notes:
            lines.append('<span class="gearnote">＊' + esc('；'.join(notes)) + '</span>')
    lines += [esc(x) for x in segs if x]
    thumbs = ''
    if e['imgs']:
        thumbs = '<div class="thumbs">' + ''.join(
            f'<a href="{esc(i["url"])}" target="_blank" rel="noopener">附圖 {k + 1}</a>' for k, i in enumerate(e['imgs'])) + '</div>'
    return (f'<div class="stage" id="{esc(e["id"])}" data-title="{esc(e["title"])}"><div class="key">{esc(key)}</div>'
            f'<div class="sbody">{team_html}<p>{"<br>".join(lines)}</p></div>{thumbs}</div>')


def stages_html(it):
    rows = ''.join(stage_row(ENTRY[s]) for s in it['stages'])
    q = ENTRY[it['stages'][0]]['quotes'][0]
    src = f'<a href="{esc(q["url"])}" target="_blank" rel="noopener">{esc(q["who"])}・{esc(q["where"])}</a>'
    return (f'<details class="group" id="{esc(it["id"])}" data-title="{esc(it["title"])}"><summary><span>{esc(it["title"])}</span>'
            f'<span class="cnt">{len(it["stages"])} 關</span><span class="src">{src}</span></summary>'
            f'{it.get("lead", "")}{rows}</details>')

# ---- 條目 ----
def item_html(it):
    if it.get('stages'):
        return stages_html(it)
    qs = []
    for rid in it.get('refs', []):
        qs += ENTRY[rid]['questions']
    qs += it.get('q', [])
    tags = ' '.join([it.get('tags', '')] + [ENTRY[r]['tags'] for r in it.get('refs', [])]).strip()
    cls = 'entry' + (' step' if it.get('step') else '')
    h = f'<article class="{cls}" id="{esc(it["id"])}" data-q="{esc(" ".join(dict.fromkeys(qs)))}" data-tags="{esc(tags)}"><h3>'
    if it.get('step'):
        h += f'<input type="checkbox" data-step="{esc(it["id"])}" aria-label="標記完成">'
    h += f'<span>{esc(it["title"])}</span></h3><div class="body">{it["html"]}</div>'
    h += web_html([w for r in it.get('webrefs', []) for w in ENTRY[r]['web']] + it.get('web', []))
    h += refs_html(it.get('refs', []))
    return h + '</article>'

def chapter_html(ch):
    num = f'<span class="cn">{esc(ch["num"])}</span>' if ch.get('num') else ''
    h = (f'<section class="chapter" id="{esc(ch["id"])}" data-short="{esc(ch["short"])}" data-num="{esc(ch.get("num", ""))}">'
         f'<h2>{num}{esc(ch["title"])}</h2>')
    if ch.get('intro'):
        h += f'<div class="intro">{ch["intro"]}</div>'
    if any(it.get('step') for it in ch['items']):
        h += f'<div class="progress" data-chapter="{esc(ch["id"])}"></div>'
    for it in ch['items']:
        h += item_html(it)
    return h + '</section>'

glossary = ('<section class="chapter" id="glossary" data-short="名詞對照" data-num="">'
            '<h2>名詞對照</h2><div class="intro"><p>同一個角色或系統常有好幾種叫法。搜尋時打任何一種都會一起找。</p></div>'
            '<dl class="gloss">' + ''.join(
                f'<dt>{esc(g[0])}</dt><dd>{esc("、".join(g[1:]))}</dd>' for g in data['synonyms'] + EXTRA_SYNONYMS) +
            '</dl></section>')

content = ''.join(chapter_html(ch) for ch in CHAPTERS) + glossary

# ---- 組檔 ----
head_end = orig_text.index('</style>')
extra_css = (HERE / 'extra.css').read_text(encoding='utf-8')
head = orig_text[:head_end] + extra_css + orig_text[head_end:orig_text.index('<body>')]
head = head.replace('<title>第七史詩 新手攻略（原石鑄界）</title>', '<title>第七史詩 新手 PVE 攻略（原石鑄界）</title>')

body_top = orig_text[orig_text.index('<body>'):orig_text.index('<div class="layout">')]
body_top = body_top.replace('<span class="sub">原石鑄界・整理自巴哈兩篇新手文</span>', f'<span class="sub">{esc(SITE_SUB)}</span>')
body_top = body_top.replace('<h1>第七史詩 新手攻略</h1>', '<h1>第七史詩 新手 PVE 攻略</h1>')

layout = ('<div class="layout">\n  <nav class="toc rail" id="toc" aria-label="章節"></nav>\n  <main>\n'
          '    <div class="chips" id="chips" aria-label="範例問題"></div>\n    <div id="results" aria-live="polite"></div>\n'
          f'    <div id="content">{content}</div>\n    <footer class="site" id="footer"></footer>\n  </main>\n'
          '  <aside class="ontoc rail" id="ontoc" aria-label="本章條目"></aside>\n</div>\n')

mini_start = orig_text.index('<script>(function (global, factory)')
mini_end = orig_text.index('</script>', mini_start) + len('</script>')
minisearch = orig_text[mini_start:mini_end]

# ---- 我的角色：官方英雄清單（official/heroes.json）＋名詞對照裡的暱稱 ----
ATTRS = ['fire', 'ice', 'wind', 'light', 'dark']
HEROES = [h for h in json.loads((HERE / 'official' / 'heroes.json').read_text(encoding='utf-8'))['heroes']
          if not h['code'].startswith('c0')]  # c0001／c0002 是劇情用的玫勒賽德絲，和 c1005 重複
for h in HEROES:
    if h['grade'] not in (3, 4, 5) or h['attr'] not in ATTRS or not h['name'] or not h['en']:
        raise SystemExit(f'英雄資料欄位不對：{h}')
hero_names = [h['name'] for h in HEROES]
if len(set(hero_names)) != len(hero_names):
    raise SystemExit('英雄清單有同名角色，暱稱會對錯人')
NICK = {'維德瑞': '木刺'}  # 名詞對照的木刺組沒有官方名；正文寫「木刺（維德瑞）」
for g in data['synonyms'] + EXTRA_SYNONYMS:
    official = [w for w in g if w in set(hero_names)]
    if official and g[0] not in official:  # 暗槍組對到蘿里娜和轉職後的指揮官蘿里娜，兩隻都標
        for w in official:
            NICK[w] = g[0]
heroes = [[h['code'], h['name'], h['en'], h['grade'], ATTRS.index(h['attr']), NICK.get(h['name'], '')] for h in HEROES]

slim = {'raw': data['raw'], 'synonyms': data['synonyms'] + EXTRA_SYNONYMS, 'sources': data['sources'], 'examples': EXAMPLES,
        'heroes': heroes}
app = (HERE / 'app.js').read_text(encoding='utf-8') + '\n' + (HERE / 'roster.js').read_text(encoding='utf-8')
script = '<script>\nconst DATA = ' + json.dumps(slim, ensure_ascii=False) + ';\n' + app + '\n</script>\n'

out = head + body_top + layout + minisearch + '\n' + script + '</body>\n</html>\n'
OUT.write_text(out, encoding='utf-8', newline='\n')

n_items = sum(len(ch['items']) for ch in CHAPTERS)
n_quotes = len({(q['url'], q['text']) for rid in used for q in ENTRY[rid]['quotes']})
n_stage = sum(1 for k in used if ENTRY[k].get('stage'))
print(f'OK {OUT} {len(out.encode("utf-8"))} bytes; 章 {len(CHAPTERS)}、條目 {n_items}；'
      f'引用原條目 {len(used)}/{len(data["entries"])}（刻意刪除 {len(OVERRIDE_DROPPED)}）、關卡 {n_stage}、原文引句 {n_quotes}；'
      f'英雄 {len(heroes)}（標暱稱 {len(NICK)}）')
