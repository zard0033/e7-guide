"""一次性轉換：舊 Python 產生器的內容 → content/ 的 JSON（docs/plan-react-migration.md 2.1、2.2）。

用法（repo 根目錄）：npm run convert，或 npm run convert -- --check
  --check  不寫檔，只比對重跑的結果和已 commit 的 content/ 是否逐位元相同，不同就列出並以非零結束（npm test 用）

做法：
  1. 唯讀 import build/content/ 的 content.py 與 c_*.py（不寫 .pyc），拿到章節、條目的 HTML 字串；
     同時用 sys.setprofile 記下 c_team_items.top() 每次的參數與輸出，認出哪些表格格子是官方數據算出來的。
  2. 在暫存副本裡跑兩支舊建置程式（tools/oldpipe.py），拿到 build/source.html 與根目錄 index.html 的新鮮版本；
     build/build.py 寫死的內容（陣容章、配裝與養成章開頭、網頁標題、搜尋提示、品牌、頁尾致謝）從這份輸出拆。
  3. 用 tools/e7blocks.py 把 HTML 拆成區塊；每個區塊、每一章都當場渲染回去，必須和舊輸出逐字相同。
  4. 寫出 content/。只寫檔、不刪檔；content/ 裡多出不認得的檔案就停下來列出。--check 時不寫，只比對。

轉換只照搬、不修內容（例：split_member 把結尾括號當成單一角色補充的問題，原字串與拆解結果都存，不修）。
"""
import ast
import base64
import html
import json
import re
import shutil
import sys
import tempfile
from collections import Counter
from pathlib import Path

sys.dont_write_bytecode = True
sys.stdout.reconfigure(encoding='utf-8')
sys.stderr.reconfigure(encoding='utf-8')

TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parent
BUILD = ROOT / 'build'
SRC = BUILD / 'content'
OUT = ROOT / 'content'
sys.path.insert(0, str(TOOLS))
import e7blocks as B  # noqa: E402
import oldpipe  # noqa: E402

FROM_CONTENT_BUILD = 'build/content/build.py'
FROM_RENDER_JS = 'build/render.js'
GEAR_HELPERS = {'G8', 'SNOW_URL', 'AL_URL', 'TOOLS', 'BARON', 'E7X', 'MAINS'}  # 只用來組 GEAR，值已經展開在 GEAR 裡
PLAN_KEYS = oldpipe.PLAN_KEYS
ITEM_KEYS = ['id', 'kind', 'step', 'label', 'title', 'refs', 'webrefs', 'q', 'tags', 'body', 'web', 'lead', 'stages']
CHAPTER_KEYS = ['id', 'num', 'short', 'title', 'group', 'wide', 'hideTitle', 'kind', 'intro', 'items']


def fail(msg):
    raise SystemExit('轉換失敗：' + msg)


def ordered(d, keys):
    extra = set(d) - set(keys)
    if extra:
        fail(f'多出不認得的欄位 {sorted(extra)}：{d.get("id")}')
    return {k: d[k] for k in keys if k in d}


def public_names(mod):
    return {k for k in vars(mod) if k.isupper() and not k.startswith('_')}


def json_text(obj):
    return json.dumps(obj, ensure_ascii=False, indent=2) + '\n'


def lf(b):
    return b.replace(b'\r\n', b'\n')


# ---------------------------------------------------------------- 1. 讀舊內容
def load_sources():
    data_text = (SRC / 'data.json').read_text(encoding='utf-8')
    data = json.loads(data_text)
    if json.dumps(data, ensure_ascii=False) + '\n' != data_text:
        fail('build/content/data.json 不是 json.dumps(ensure_ascii=False) 的格式，逆向檢查無法逐位元重建')
    line = (SRC / 'index.orig.html').read_text(encoding='utf-8').split('\n')[2306]
    if not line.startswith('const DATA = '):
        fail('build/content/index.orig.html:2307 不是 const DATA = 那一行（行號位移了，要一起更新這裡和 tools/roundtrip.py）')
    if line != 'const DATA = ' + data_text.rstrip('\n') + ';':
        fail('build/content/index.orig.html:2307 的 DATA 和 data.json 不同，只能留一份前要先對齊')

    sys.path.insert(0, str(SRC))
    sys.path.insert(1, str(BUILD))
    top_calls = []

    def prof(frame, event, arg):
        if event == 'return' and frame.f_code.co_name == 'top' and Path(frame.f_code.co_filename).name == 'c_team_items.py':
            top_calls.append((frame.f_locals['rows'], frame.f_locals['k'], arg))
    sys.setprofile(prof)
    import content  # noqa: F401 — 載入時 c_team_items 會呼叫 top()
    sys.setprofile(None)
    import c_team
    import c_team_items
    import gear_data
    import plan_data
    return data, content, c_team, c_team_items, gear_data, plan_data, top_calls


def run_old_pipeline():
    tmp = Path(tempfile.mkdtemp(prefix='e7-convert-'))
    try:
        b = oldpipe.copy_build(tmp)
        r1, _ = oldpipe.run(b / 'content' / 'build.py', [str(b / 'source.html')], {'glossary': 'glossary'})
        source = (b / 'source.html').read_text(encoding='utf-8')
        r2, _ = oldpipe.run(b / 'build.py', [], {'s': 's', 'TEAMS': 'TEAMS', 'synonyms': "data['synonyms']",
                                                 'icons': "{k: icons[k] for k in ('set', 'slot')}"})
        return source, r1['glossary'], r2
    finally:
        shutil.rmtree(tmp)


# ---------------------------------------------------------------- 2. 條目與章節
def convert_item(it, parser, names, entry, where):
    if not set(it) <= {'id', 'title', 'step', 'refs', 'webrefs', 'q', 'tags', 'html', 'web', 'stages', 'lead'}:
        fail(f'{where} 有不認得的欄位 {sorted(set(it))}')
    w = f'{where} {it["id"]}'
    if it.get('stages'):
        if set(it) - {'id', 'title', 'stages', 'lead'}:
            fail(f'{w}：關卡速查條目只會用 id、title、stages、lead，其他欄位會遺失')
        out = {'id': it['id'], 'kind': 'stages', 'title': it['title']}
        if 'lead' in it:
            out['lead'] = parser.parse(it['lead'], w + ' lead')
        for s in it['stages']:
            if s not in entry or not entry[s].get('stage'):
                fail(f'{w}：{s} 不是關卡條目')
        out['stages'] = [B.parse_stage(entry[s], names) for s in it['stages']]
        return out
    out = {'id': it['id'], 'kind': 'article', 'title': it['title']}
    if 'step' in it:
        if it['step'] is not True:
            fail(f'{w}：step 只接受 True')
        out['step'] = True
    for k in ('refs', 'webrefs'):
        if k in it:
            bad = [r for r in it[k] if r not in entry]
            if bad:
                fail(f'{w}：{k} 找不到 {bad}')
            out[k] = list(it[k])
    if 'q' in it:
        out['q'] = list(it['q'])
    if 'tags' in it:
        out['tags'] = it['tags']
    out['body'] = parser.parse(it['html'], w)
    if 'web' in it:
        webs = []
        for x in it['web']:
            if not set(x) <= {'date', 'html', 'text', 'url'}:
                fail(f'{w}：外部資料欄位 {sorted(x)}')
            if 'html' in x:
                parser.inline(x['html'], w + ' web')
            webs.append(dict(x))
        out['web'] = webs
    return ordered(out, ITEM_KEYS)


def convert_chapter(ch, parser, names, entry):
    if not set(ch) <= {'id', 'num', 'short', 'title', 'intro', 'items'}:
        fail(f'章節 {ch.get("id")} 有不認得的欄位 {sorted(ch)}')
    out = {'id': ch['id'], 'num': ch.get('num', ''), 'short': ch['short'], 'title': ch['title']}
    if 'intro' in ch:
        out['intro'] = parser.parse(ch['intro'], ch['id'] + ' intro')
    out['items'] = [convert_item(it, parser, names, entry, ch['id']) for it in ch['items']]
    return out


def parse_section(text, parser, renderer, aliases, source_items, where):
    """build/build.py 新加的章節（以及名詞對照）只有 HTML，從 HTML 拆。"""
    root = B.parse_tree(text, where)
    (sec,) = root.children
    names = [k for k, _ in sec.attrs]
    a = dict(sec.attrs)
    if names not in (['class', 'id', 'data-short', 'data-num'], ['class', 'id', 'data-short', 'data-num', 'data-group']):
        fail(f'{where}：section 屬性 {names}')
    ch = {'id': a['id'], 'num': html.unescape(a['data-num']), 'short': html.unescape(a['data-short'])}
    if a['class'] == 'chapter wide':
        ch['wide'] = True
    elif a['class'] != 'chapter':
        fail(f'{where}：section class {a["class"]!r}')
    if 'data-group' in a:
        ch['group'] = html.unescape(a['data-group'])
    ks = B.elements(sec, text, where)
    h2 = ks[0]
    if h2.tag != 'h2' or h2.attrs not in ([], [('class', 'vh')]):
        fail(f'{where}：章節標題要是 <h2>')
    if h2.attrs:
        ch['hideTitle'] = True
    title = text[h2.istart:h2.iend]
    m = re.match(r'<span class="cn">([^<]*)</span>', title)
    if m:
        title = title[m.end():]
    if '<' in title:
        fail(f'{where}：章節標題裡有標籤')
    ch['title'] = html.unescape(title)
    rest = ks[1:]
    if rest and (rest[0].tag, rest[0].attrs) == ('div', [('class', 'intro')]):
        ch['intro'] = parser.parse(text[rest[0].istart:rest[0].iend], where + ' intro')
        rest = rest[1:]
    if rest and (rest[0].tag, rest[0].attrs) == ('dl', [('class', 'gloss')]):
        dl = text[rest[0].start:rest[0].end]
        if dl != renderer.glossary_dl(B.glossary_groups(aliases)):
            fail(f'{where}：名詞對照的 dl 和 aliases.json 的同義詞組不同')
        ch['kind'] = 'glossary'
        rest = rest[1:]
    if rest and (rest[0].tag, rest[0].attrs[:1]) == ('div', [('class', 'progress')]):
        rest = rest[1:]  # 有 step 條目時由渲染器補上
    ch['items'] = [parse_article(n, text, parser, source_items, where) for n in rest]
    return ordered(ch, CHAPTER_KEYS)


def parse_article(n, text, parser, source_items, where):
    names = [k for k, _ in n.attrs]
    if n.tag != 'article' or names not in (['class', 'id', 'data-q', 'data-tags'], ['class', 'id', 'data-label', 'data-q', 'data-tags']):
        fail(f'{where}：認不得的條目 {text[n.start:n.istart][:80]!r}')
    a = {k: html.unescape(v) for k, v in n.attrs}
    src = source_items.get(a['id'])
    if src is None or src['kind'] != 'article':
        fail(f'{where}：{a["id"]} 在舊內容裡找不到同 id 的條目，q／tags 無法照原樣拆回清單')
    ks = B.elements(n, text, where)
    if [(k.tag, k.attrs) for k in ks] != [('h3', []), ('div', [('class', 'body')])]:
        fail(f'{where}：{a["id"]} 只支援 h3＋div.body（外部資料與原文出處要放在 body 裡）')
    h3 = ks[0]
    if [(k.tag, k.attrs) for k in h3.children] != [('span', [])]:
        fail(f'{where}：{a["id"]} 的 h3 只支援 <span>標題</span>')
    out = {'id': a['id'], 'kind': 'article'}
    if a['class'] != 'entry':
        fail(f'{where}：{a["id"]} 的 class {a["class"]!r}')
    if 'data-label' in a:
        out['label'] = a['data-label']
    out['title'] = html.unescape(text[h3.children[0].istart:h3.children[0].iend])
    for k in ('refs', 'webrefs', 'q', 'tags'):
        if k in src:
            out[k] = src[k]
    out['body'] = parser.parse(text[ks[1].istart:ks[1].iend], where + ' ' + a['id'])
    return ordered(out, ITEM_KEYS)


# ---------------------------------------------------------------- 3. 散在程式裡的設定
def literal(node):
    return ast.literal_eval(node)


def segment_rule(lam, where):
    """c_team.py:35-39 的 lambda → {'titlePrefix': [...], 'floorMax'/'floorMin': N}"""
    parts = lam.body.values if isinstance(lam.body, ast.BoolOp) and isinstance(lam.body.op, ast.And) else [lam.body]
    rule = {}
    for p in parts:
        if isinstance(p, ast.Call) and isinstance(p.func, ast.Attribute) and p.func.attr == 'startswith' \
                and ast.unparse(p.func.value) == "e['title']":
            v = literal(p.args[0])
            rule['titlePrefix'] = [v] if isinstance(v, str) else list(v)
        elif isinstance(p, ast.Compare) and ast.unparse(p.left) == '_floor(e)' and len(p.ops) == 1:
            n = literal(p.comparators[0])
            op = type(p.ops[0])
            if op is ast.LtE:
                rule['floorMax'] = n
            elif op is ast.Lt:
                rule['floorMax'] = n - 1
            elif op is ast.Gt:
                rule['floorMin'] = n + 1
            elif op is ast.GtE:
                rule['floorMin'] = n
            else:
                fail(f'{where}：看不懂 {ast.unparse(p)}')
        else:
            fail(f'{where}：看不懂 {ast.unparse(p)}')
    if 'titlePrefix' not in rule:
        fail(f'{where}：區段條件沒有標題開頭')
    return rule


def team_stats_config(c_team, stats_table, entries):
    tree = ast.parse((SRC / 'c_team.py').read_text(encoding='utf-8'))
    segs = oldpipe.assign(tree, '_SEGS').value
    segments = []
    for (label, f), node in zip(c_team._SEGS, segs.elts):
        rule = {'label': label, **segment_rule(node.elts[1], f'c_team.py {label}')}
        want = {e['id'] for e in entries if e.get('stage') and f(e)}
        got = {e['id'] for e in entries if e.get('stage') and B._in_segment(e, rule)}
        if want != got:
            fail(f'c_team.py 區段「{label}」換成規則後選到的關卡不同：{sorted(want ^ got)}')
        segments.append(rule)
    his = [n.right.value for n in ast.walk(tree) if isinstance(n, ast.BinOp) and isinstance(n.op, ast.Mult)
           and ast.unparse(n.left) == 'total' and isinstance(n.right, ast.Constant)]
    if len(his) != 1:
        fail('c_team.py 找不到 total * 門檻')
    heads = re.findall(r'<th>([^<]*)</th>', stats_table)
    rows = re.findall(r'<tr><th scope="row">([^<]*)</th>', stats_table)
    if not heads or not rows:
        fail('STATS_TABLE 拆不開')
    return {'head': heads[0], 'rows': rows, 'hi': his[0], 'segments': segments}


def site_build_facts(teams):
    tree = ast.parse((BUILD / 'build.py').read_text(encoding='utf-8'))
    col = oldpipe.mode_column(tree).value
    if not (isinstance(col.test, ast.Compare) and ast.unparse(col.test.left) == "t['mode']"):
        fail('build/build.py 的 col = … 形狀變了')
    hit = literal(col.test.comparators[0])
    modes = list(dict.fromkeys(t['mode'] for t in teams))
    columns = {m: literal(col.body) if m == hit else literal(col.orelse) for m in modes}
    skip = [literal(oldpipe.matrix_skip(tree).test.comparators[0])]
    extra = {}
    for n in oldpipe.extra_sets(tree):
        code = literal(n.value.func.value.args[0])
        extra.setdefault(code, []).append(literal(n.value.args[0]))
    sl = oldpipe.asia_slices(tree)
    node, keys = oldpipe.mine_dict(tree)
    nicks = literal(oldpipe.assign(tree, 'NICKS').value)
    appends = [literal(n.value.args[0]) for n in oldpipe.synonym_appends(tree)]
    return {'columns': columns, 'skip': skip, 'extra': extra, 'asia': {'sets': sl['eq'].slice.upper.value, 'arts': sl['ar'].slice.upper.value},
            'g8Date': literal(node.values[keys.index('g8Date')]), 'nicks': nicks, 'appends': appends,
            'iconFiles': {'set': literal(oldpipe.assign(tree, 'SET_FILES').value), 'slot': literal(oldpipe.slot_files(tree))}}


# build/build.py:192、197 組圖示路徑的寫法（相對 build/assets/icons/）；icon_map() 會用舊程式實際讀到的圖檔逐張驗證
ICON_PATHS = {'set': 'sets/set{}.png', 'slot': 'sets/gear{}.png'}


def icon_map(icon_files, old_icons):
    """套裝、部位名稱 → 圖檔路徑。每張都要和 build/build.py 實際嵌進頁面的 data: 網址同一個檔。"""
    out = {}
    for kind, pattern in ICON_PATHS.items():
        out[kind] = {zh: pattern.format(f) for zh, f in icon_files[kind].items()}
        if list(out[kind]) != list(old_icons[kind]):
            fail(f'{kind} 圖示的名稱或順序和 build/build.py 的 icons["{kind}"] 不同')
        for zh, rel in out[kind].items():
            p = BUILD / 'assets' / 'icons' / rel
            if not p.is_file() or 'data:image/png;base64,' + base64.b64encode(p.read_bytes()).decode() != old_icons[kind][zh]:
                fail(f'{kind} 圖示「{zh}」對到 {rel}，和 build/build.py 嵌進頁面的圖不同')
    return out


def free_heroes(c_team_items):
    tree = ast.parse((SRC / 'c_team_items.py').read_text(encoding='utf-8'))
    node = oldpipe.assign(tree, 'FREE').value
    if not isinstance(node, ast.Set):
        fail('c_team_items.py 的 FREE 不是集合字面值')
    free = [literal(e) for e in node.elts]  # 照原始碼順序（集合本身沒有順序，-I 下每次迭代順序不同）
    if set(free) != c_team_items.FREE or len(free) != len(set(free)):
        fail('FREE 字面值和模組裡的集合不同')
    return free


def content_build_facts():
    tree = ast.parse((SRC / 'build.py').read_text(encoding='utf-8'))

    def tag_text(call, tag):
        v = call.args[1].value
        m = re.fullmatch(f'<{tag}>([^<]*)</{tag}>', v)
        if not m:
            fail(f'build/content/build.py 的 <{tag}> 替換字串形狀變了')
        return html.unescape(m.group(1))
    return {'nick': literal(oldpipe.assign(tree, 'NICK').value), 'roster': literal(oldpipe.assign(tree, 'ROSTER').value),
            'display': literal(oldpipe.assign(tree, 'DISPLAY').value),
            'title': tag_text(oldpipe.str_replace_call(tree, 'head', '<title>'), 'title'),
            'h1': tag_text(oldpipe.str_replace_call(tree, 'body_top', '<h1>'), 'h1')}


def team_names(cb, c_team):
    roster, display = cb['roster'], cb['display']
    stats, norm = list(c_team._ROSTER), dict(c_team._NORM)
    it = iter(roster)
    if not all(n in it for n in stats):
        fail('c_team.py 的 _ROSTER 不是 build/content/build.py ROSTER 的子序列，合表會改變順序')
    if set(norm) - set(stats) or set(display) - set(roster) - {''}:
        fail('_NORM／DISPLAY 有名單外的名字')
    names = []
    for n in roster:
        x = {'name': n, 'stage': True, 'stats': n in stats}
        if n in display:
            x['display'] = list(display[n])
        if n in norm:
            x['statsAs'] = norm[n]
        names.append(x)
    out = {'names': names}
    if '' in display:
        out['anonymous'] = list(display[''])
    return out


def name_codes():
    js = (BUILD / 'render.js').read_text(encoding='utf-8')
    out = []
    for m in oldpipe.NAMECODE_RE.finditer(js):
        x = {'name': m.group(2), 'code': m.group(3)}
        if m.group(4):
            x['note'] = m.group(4)
        x['from'] = FROM_RENDER_JS
        out.append(x)
    if not out:
        fail('build/render.js 找不到 nameCode.set(…)')
    return out


# ---------------------------------------------------------------- 4. 主程式
def main():
    args = sys.argv[1:]
    if set(args) - {'--check'}:
        fail(f'看不懂的參數 {args}；只接受 --check')
    check = '--check' in args
    data, content, c_team, c_team_items, gear_data, plan_data, top_calls = load_sources()
    source_page, glossary_html, r2 = run_old_pipeline()
    final_page = r2['s']
    entries = data['entries']
    entry = {e['id']: e for e in entries}
    cb = content_build_facts()
    sb = site_build_facts(gear_data.TEAMS)

    # ---- 別名（D5：七處合成一張表）
    aliases = {
        'synonyms': [{'names': g, 'from': B.FROM_DATA} for g in data['synonyms']]
        + [{'names': g, 'from': B.FROM_CONTENT} for g in content.EXTRA_SYNONYMS]
        + [{'names': g, 'from': B.FROM_BUILD} for g in sb['appends']],
        'nicknames': [{'name': k, 'nick': v, 'from': FROM_CONTENT_BUILD} for k, v in cb['nick'].items()]
        + [{'code': k, 'nick': v, 'from': B.FROM_BUILD} for k, v in sb['nicks'].items()],
        'nameCodes': name_codes(),
        'teamNames': team_names(cb, c_team),
    }
    if [g['names'] for g in aliases['synonyms']] != r2['synonyms']:
        fail('合併後的同義詞和 build/build.py 實際用的 64 組不同')

    # ---- 衍生資料的設定（D4）
    official = json.loads(lf((SRC / 'official' / 'stats.json').read_bytes()))
    derived = {
        'officialTop': {'free': free_heroes(c_team_items)},
        'teamStats': team_stats_config(c_team, c_team.STATS_TABLE, entries),
        'modeMatrix': {'columns': sb['columns'], 'skip': sb['skip']},
        'farm': {'extraSets': sb['extra']},
        'asia': sb['asia'],
    }
    official_cells = {}
    for rows, k, out in top_calls:
        ref = [{'mode': m, 'key': key, 'k': k} for m, d in c_team_items._OFF.items() for key, v in d.items() if v['top'] is rows]
        if len(ref) != 1 or official_cells.get(out, ref[0]) != ref[0]:
            fail(f'官方出場比重的格子對不回唯一的關卡：{out[:60]!r}')
        official_cells[out] = ref[0]

    renderer = B.Renderer(entries, data['raw'], official, derived, aliases)
    if renderer.table(renderer.team_stats_table()) != c_team.STATS_TABLE:
        fail('作者出場統計用 derived.json 重算後和 c_team.STATS_TABLE 不同')
    used = Counter()
    parser = B.BlockParser(renderer, data['raw'], stats_table=c_team.STATS_TABLE, official_cells=official_cells, used=used)
    names = renderer.names

    # ---- 舊流程（build/content）的章節
    src_chapters = [convert_chapter(ch, parser, names, entry) for ch in content.CHAPTERS]
    src_items = {it['id']: it for ch in src_chapters for it in ch['items']}
    if len(src_items) != sum(len(ch['items']) for ch in src_chapters):
        fail('條目 id 重複')
    src_secs, site_secs = oldpipe.sections(source_page), oldpipe.sections(final_page)
    glossary_src = parse_section(glossary_html, parser, renderer, aliases, src_items, 'glossary')
    src_by_id = {ch['id']: ch for ch in src_chapters}
    src_by_id['glossary'] = glossary_src
    if list(src_secs) != [ch['id'] for ch in src_chapters] + ['glossary']:
        fail('source.html 的章節順序和 CHAPTERS 不同')
    for cid, text in src_secs.items():
        ch = src_by_id[cid]
        got = renderer.chapter(ch, ch['items'], site=False)
        if got != text:
            fail(f'{cid}：JSON 渲染回舊格式和 build/source.html 不同，{B.first_diff(got, text)}')

    # ---- 網站（index.html）的章節：沒變的沿用，build/build.py 新加或改過的從 HTML 拆
    site_chapters, legacy_items = [], {}
    for cid, text in site_secs.items():
        if cid in src_by_id:
            ch = dict(src_by_id[cid])
            open_tag = re.match(r'<section [^>]*>', text).group(0)
            g = re.search(r' data-group="([^"]*)"', open_tag)
            if g:
                ch['group'] = html.unescape(g.group(1))
            if ' class="chapter wide"' in open_tag:
                ch['wide'] = True
            keep = oldpipe.item_ids(text)
            have = [it['id'] for it in src_by_id[cid]['items']]
            if keep != have:
                if [x for x in have if x in keep] != keep:
                    fail(f'{cid}：index.html 的條目不是舊章節條目的子集合')
                ch['items'] = [it for it in src_by_id[cid]['items'] if it['id'] in keep]
                legacy_items[cid] = [it['id'] if it['id'] in keep else it for it in src_by_id[cid]['items']]
            ch = ordered(ch, CHAPTER_KEYS)
        else:
            ch = parse_section(text, parser, renderer, aliases, src_items, cid)
        got = renderer.chapter(ch, ch['items'], site=True)
        if got != text:
            fail(f'{cid}：JSON 渲染回網站格式和 index.html 不同，{B.first_diff(got, text)}')
        site_chapters.append(ch)
    site_ids = {it['id'] for ch in site_chapters for it in ch['items']}
    for v in legacy_items.values():
        for it in v:
            if isinstance(it, dict) and it['id'] not in site_ids:
                print(f'注意：{it["id"]} 只在 source.html，index.html 已拿掉，存在 legacy.json')

    # ---- 陣容卡：隊名、打法、出處直接寫進隊伍資料（不再照順序配對）
    legacy_cards = [c for v in legacy_items.values() for it in v if isinstance(it, dict)
                    for b in it.get('body', []) if b['type'] == 'cards' for c in b['cards']]
    if len(legacy_cards) != len(gear_data.TEAMS):
        fail(f'陣容卡 {len(legacy_cards)} 張，TEAMS {len(gear_data.TEAMS)} 隊')
    teams = []
    for t, c in zip(gear_data.TEAMS, legacy_cards):
        short, _, sub = c['name'].partition('：')
        row = {r['k']: r['v'] for r in c['rows']}
        teams.append({**t, 'short': short, 'sub': sub, 'play': row['打法'], 'src': row['出處']})
        if re.search(r'[<&]', short + sub):
            fail(f'{t["id"]} 的隊名含 HTML；render.js:174 會跳脫隊名，要先決定是純文字還是 HTML')
    if json.dumps(teams, ensure_ascii=False) != json.dumps(r2['TEAMS'], ensure_ascii=False):
        fail('陣容資料和 build/build.py 照順序配出來的不同')
    heroes_obj = json.loads(lf((SRC / 'official' / 'heroes.json').read_bytes()))
    hero_name = {h['code']: h['name'] for h in heroes_obj['heroes']}
    card_names_match = all(
        re.findall(r'<span>([^<]*)</span>', {r['k']: r['v'] for r in c['rows']}['成員']) == [hero_name[m] for m in t['members']]
        for t, c in zip(gear_data.TEAMS, legacy_cards))

    # ---- 配裝、養成
    if public_names(gear_data) - GEAR_HELPERS - {'GEAR', 'TEAMS'}:
        fail(f'gear_data.py 有沒轉到的資料 {sorted(public_names(gear_data) - GEAR_HELPERS - {"GEAR", "TEAMS"})}')
    if set(gear_data.MAINS) - {g['code'] for g in gear_data.GEAR}:
        fail('gear_data.MAINS 有 GEAR 沒有的角色，轉換會遺失')
    gear = {'g8Date': sb['g8Date'], 'gear': json.loads(json.dumps(gear_data.GEAR, ensure_ascii=False))}
    if public_names(plan_data) != {k for k, _ in PLAN_KEYS}:
        fail(f'plan_data.py 的名稱和 PLAN_KEYS 不同：{sorted(public_names(plan_data) ^ {k for k, _ in PLAN_KEYS})}')
    plan = {new: json.loads(json.dumps(getattr(plan_data, old), ensure_ascii=False)) for old, new in PLAN_KEYS}

    # ---- 網站外框
    m = re.search(r'<meta name="robots" content="([^"]*)">\n<title>([^<]*)</title>', final_page)
    brand = oldpipe.BRAND_RE.search(final_page)
    ph = re.search(r'<input id="q"[^>]*? placeholder="([^"]*)"', final_page)
    before, _, after, paras, _ = oldpipe.footer_parts(final_page)
    s_before, _, s_after, s_paras, _ = oldpipe.footer_parts((SRC / 'app.js').read_text(encoding='utf-8'))
    if (s_before, s_after) != (before, after) or paras[:len(s_paras)] != s_paras:
        fail('index.html 的頁尾不是 app.js 頁尾再加段落')
    for x in [before, after, brand.group(2)] + paras:
        parser.inline(x, 'site')
    site = {
        'title': html.unescape(m.group(2)),
        'robots': html.unescape(m.group(1)),
        'brand': {'name': html.unescape(brand.group(1)), 'tagline': brand.group(2)},
        'searchPlaceholder': html.unescape(ph.group(1)),
        'examples': list(content.EXAMPLES),
        'footer': {'sourcesBefore': before, 'sourcesAfter': after, 'paragraphs': paras},
        'chapters': [ch['id'] for ch in site_chapters],
    }
    legacy = {
        'about': ('只給 tools/roundtrip.py 重建 build/source.html 用：舊內容裡被 build/build.py 換掉或拿掉、網站不再顯示的部分。'
                  '新網站不讀這個檔；階段 6 刪舊流程時一起刪。'),
        'title': cb['title'],
        'h1': cb['h1'],
        'sub': content.SITE_SUB,
        'footerParagraphs': len(s_paras),
        'chapters': list(src_secs),
        'chapterItems': legacy_items,
        'dataChapters': data['chapters'],
    }

    # ---- 寫檔
    files = {
        'aliases.json': aliases, 'derived.json': derived, 'entries.json': {'dropped': content.OVERRIDE_DROPPED, 'entries': entries},
        'raw.json': data['raw'], 'sources.json': data['sources'], 'heroes.json': heroes_obj, 'site.json': site,
        'legacy.json': legacy, 'mine/teams.json': teams, 'mine/gear.json': gear, 'mine/plan.json': plan,
        'icons.json': icon_map(sb['iconFiles'], r2['icons']),
    }
    for ch in site_chapters:
        files[f'chapters/{ch["id"]}.json'] = ch
    blobs = {k: json_text(v).encode('utf-8') for k, v in files.items()}
    blobs['official/stats.json'] = lf((SRC / 'official' / 'stats.json').read_bytes())
    off = BUILD / 'data' / 'official'
    for name in ['last_update.json', 'artlist_zh-TW.json'] + [f'{p}_{g["code"]}.json' for g in gear_data.GEAR for p in ('eq', 'ar')]:
        blobs[f'official/{name}'] = lf((off / name).read_bytes())
    for name, b in blobs.items():
        if name.startswith('official/'):
            json.loads(b)
    check_readme(parser, used)
    if check:
        check_drift(blobs)
        return
    for name, b in sorted(blobs.items()):
        p = OUT / name
        p.parent.mkdir(parents=True, exist_ok=True)
        if not p.exists() or p.read_bytes() != b:
            p.write_bytes(b)
    extra = extra_files(blobs)
    if extra:
        fail('content/ 有轉換程式沒寫的檔案（不會自動刪，請確認後手動處理）：' + '、'.join(extra))

    n_items = sum(len(ch['items']) for ch in site_chapters)
    n_src_items = sum(len(v) for v in [legacy_items.get(ch['id'], ch['items']) for ch in src_chapters])
    n_stages = sum(len(it['stages']) for ch in site_chapters for it in ch['items'] if it['kind'] == 'stages')
    roster = [h for h in heroes_obj['heroes'] if not h['code'].startswith('c0')]
    print(f'OK content/ 共 {len(blobs)} 個檔')
    print(f'  章節：網站 {len(site_chapters)}（含名詞對照）、source.html {len(src_secs)}（含名詞對照）')
    print(f'  條目：網站 {n_items}、source.html {n_src_items}；關卡速查列 {n_stages}')
    print(f'  原條目 {len(entries)}、原文段落 {len(data["raw"])}、同義詞組 {len(aliases["synonyms"])}'
          f'（名詞對照顯示 {len(B.glossary_groups(aliases))}）、暱稱 {len(aliases["nicknames"])}')
    print(f'  英雄 {len(heroes_obj["heroes"])}（角色牆 {len(roster)}）、隊伍 {len(teams)}、配裝角色 {len(gear["gear"])}、'
          f'養成 plan {len(plan["plan"])} 列、progress {len(plan["progress"])}、resources {len(plan["resources"])}、'
          f'farm {len(plan["farm"])}、steps {len(plan["steps"])}')
    print(f'  區塊：{dict(sorted(parser.block_types.items()))}')
    print(f'  行內白名單用到：{dict(sorted(used.items()))}；官方數據格子 {len(official_cells)}')
    print(f'  陣容卡成員名{"等於" if card_names_match else "不等於"} heroes.json 的官方名')


def extra_files(blobs):
    return sorted(str(p.relative_to(OUT)).replace('\\', '/') for p in OUT.rglob('*')
                  if p.is_file() and str(p.relative_to(OUT)).replace('\\', '/') not in blobs and p.name != 'README.md')


def check_drift(blobs):
    """--check：重跑的結果要和 content/ 逐位元相同（計畫第 4 節：content/ 不手改，舊流程改了要重跑轉換）。"""
    problems = []
    for name, b in sorted(blobs.items()):
        p = OUT / name
        if not p.is_file():
            problems.append(f'content/{name}：重跑轉換會產生這個檔，但 content/ 裡沒有')
        elif p.read_bytes() != b:
            got, want = p.read_bytes().decode('utf-8', 'replace'), b.decode('utf-8', 'replace')
            n = next((k for k in range(min(len(got), len(want))) if got[k] != want[k]), min(len(got), len(want)))
            problems.append(f'content/{name}：和重跑轉換的結果不同，第 {n} 字開始不同\n'
                            f'  現有：{got[max(0, n - 60):n + 80]!r}\n  重跑：{want[max(0, n - 60):n + 80]!r}')
    problems += [f'content/{x}：轉換程式不會產生這個檔' for x in extra_files(blobs)]
    if problems:
        fail('content/ 和重跑轉換的結果不同（content/ 不能手改；改了 build/ 要跑 npm run convert 再 commit）：\n'
             + '\n'.join(problems))
    print(f'OK content/ 和重跑轉換的結果逐位元相同（{len(blobs)} 個檔）')


def check_readme(parser, used):
    p = OUT / 'README.md'
    text = p.read_text(encoding='utf-8') if p.exists() else ''
    need = set(parser.block_types) | set(B.INLINE_RULES) | {'officialTop'}
    missing = sorted(x for x in need if f'`{x}`' not in text)
    if missing:
        fail('content/README.md 沒寫到這些區塊或白名單規則：' + '、'.join(missing))
    unused = sorted(set(B.INLINE_RULES) - set(used))
    if unused:
        fail('白名單有內容裡沒用到的規則（白名單只列實際出現的）：' + '、'.join(unused))


if __name__ == '__main__':
    main()
