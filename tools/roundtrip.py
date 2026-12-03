"""逆向檢查（docs/plan-react-migration.md 2.5）：證明 content/ 沒漏東西。

用法（repo 根目錄）：npm run roundtrip，或 npm run roundtrip -- --keep
  --keep  保留暫存資料夾（印出路徑），方便自己再用 cmp 比

(a) 逐條比對：用 content/ 的 JSON 渲染每個條目、每列關卡速查、每一章，和舊產生器在暫存副本裡跑出來的
    item_html()／stage_row()／chapter_html()／名詞對照，以及 build/build.py 產出的每個章節，逐字相同。
(b) 重建 build/source.html：暫存副本裡刪掉 c_*.py、h.py、content.py、data.json、official/，全部改由 content/
    產生；index.orig.html:2307 的 DATA 換成 JSON 組回來的；build/content/build.py 寫死的內容（暱稱、關卡隊伍
    名單、標題、h1、名詞對照）用 AST 換成 JSON 的值；app.js 頁尾也換。跑完和 repo 的 build/source.html 逐位元比。
(c) 重建根目錄 index.html：沿用 (b) 的 source.html；gear_data.py、plan_data.py、data/official/ 由 content/ 產生；
    build/build.py 寫死的內容（暱稱、同義詞、陣容卡資料、陣容／養成／配裝章、標題、搜尋提示、品牌、頁尾致謝、
    衍生表格的設定）換成 JSON 的值；render.js 的別名也換。中文標題字型退回 repo 裡的 woff2。和 repo 的 index.html 逐位元比。
任何一處不同就印出第一個不同的條目並以非零結束。不會動到 repo 的 build/ 與 index.html。
"""
import json
import shutil
import sys
import tempfile
from pathlib import Path

sys.dont_write_bytecode = True
sys.stdout.reconfigure(encoding='utf-8')
sys.stderr.reconfigure(encoding='utf-8')

TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parent
CONTENT = ROOT / 'content'
sys.path.insert(0, str(TOOLS))
import e7blocks as B  # noqa: E402
import oldpipe  # noqa: E402

esc = B.esc


class Mismatch(SystemExit):
    pass


def mismatch(what, got, want):
    raise Mismatch(f'不一致：{what}\n{B.first_diff(got, want)}')


def write(path, text):
    Path(path).write_bytes(text.encode('utf-8'))


def load(name):
    return json.loads((CONTENT / name).read_text(encoding='utf-8'))


class Content:
    def __init__(self):
        self.site = load('site.json')
        self.legacy = load('legacy.json')
        self.aliases = load('aliases.json')
        self.derived = load('derived.json')
        ent = load('entries.json')
        self.entries, self.dropped = ent['entries'], ent['dropped']
        self.raw = load('raw.json')
        self.sources = load('sources.json')
        self.heroes = load('heroes.json')
        self.teams = load('mine/teams.json')
        self.gear = load('mine/gear.json')
        self.plan = load('mine/plan.json')
        self.chapters = {c: load(f'chapters/{c}.json') for c in self.site['chapters']}
        files = sorted(p.stem for p in (CONTENT / 'chapters').glob('*.json'))
        if files != sorted(self.chapters):
            raise SystemExit(f'content/chapters/ 的檔案和 site.json 的章節清單不同：{sorted(set(files) ^ set(self.chapters))}')
        self.r = B.Renderer(self.entries, self.raw, load('official/stats.json'), self.derived, self.aliases)

    def source_chapters(self):
        """build/source.html 那一版的章節：(章節 JSON, 條目清單)，照 legacy.chapters 的順序"""
        out = []
        for cid in self.legacy['chapters']:
            ch = self.chapters.get(cid)
            if ch is None:
                raise SystemExit(f'legacy.json 的章節 {cid} 在 content/chapters/ 找不到')
            items = ch['items']
            if cid in self.legacy['chapterItems']:
                by_id = {it['id']: it for it in ch['items']}
                items = [by_id[x] if isinstance(x, str) else x for x in self.legacy['chapterItems'][cid]]
            out.append((ch, items))
        return out

    def synonyms(self, frm):
        return [g['names'] for g in self.aliases['synonyms'] if g['from'] == frm]


# ---------------------------------------------------------------- (a)
def check_items(c, tmp):
    orig = oldpipe.copy_build(tmp / 'orig')
    ref, _ = oldpipe.run(orig / 'content' / 'build.py', [str(orig / 'source.html')], {
        'items': "{it['id']: item_html(it) for ch in CHAPTERS for it in ch['items']}",
        'stages': "{s: stage_row(ENTRY[s]) for ch in CHAPTERS for it in ch['items'] for s in it.get('stages', [])}",
        'chapters': "{ch['id']: chapter_html(ch) for ch in CHAPTERS}",
        'glossary': 'glossary'})
    site_ref, _ = oldpipe.run(orig / 'build.py', [], {'s': 's'})
    n_items = n_stages = 0
    seen_items, seen_stages, seen_chapters = set(), set(), set()
    for ch, items in c.source_chapters():
        for it in items:
            if it['kind'] == 'stages':
                for row in it['stages']:
                    got, want = c.r.stage_row(row), ref['stages'].get(row['entry'])
                    if got != want:
                        mismatch(f'(a) 關卡 {row["entry"]}（{it["id"]}）', got, want or '')
                    seen_stages.add(row['entry'])
                    n_stages += 1
            got, want = c.r.item(it), ref['items'].get(it['id'])
            if got != want:
                mismatch(f'(a) 條目 {it["id"]}（{ch["id"]}）', got, want or '')
            seen_items.add(it['id'])
            n_items += 1
        if ch.get('kind') == 'glossary':
            got, want = c.r.chapter(ch, [], site=False), ref['glossary']
        else:
            got, want = c.r.chapter(ch, items, site=False), ref['chapters'].get(ch['id'])
            seen_chapters.add(ch['id'])
        if got != want:
            mismatch(f'(a) 章節 {ch["id"]}（舊格式）', got, want or '')
    for kind, seen, want in (('條目', seen_items, ref['items']), ('關卡', seen_stages, ref['stages']),
                             ('章節', seen_chapters, ref['chapters'])):
        if seen != set(want):
            raise Mismatch(f'不一致：(a) JSON 少了或多了{kind}：{sorted(set(want) ^ seen)}')
    site_secs = oldpipe.sections(site_ref['s'])
    if list(site_secs) != c.site['chapters']:
        raise Mismatch(f'不一致：(a) index.html 的章節順序 {list(site_secs)} 和 site.json 不同')
    n_site_items = 0
    for cid, text in site_secs.items():
        ch = c.chapters[cid]
        got = c.r.chapter(ch, ch['items'], site=True)
        if got != text:
            for it in ch['items']:
                if c.r.item(it) not in text:
                    mismatch(f'(a) 條目 {it["id"]}（{cid}，網站格式）', c.r.item(it), text)
            mismatch(f'(a) 章節 {cid}（網站格式）', got, text)
        n_site_items += len(ch['items'])
    print(f'(a) OK：舊格式條目 {n_items}、關卡速查列 {n_stages}、章節 {len(c.legacy["chapters"])}（含名詞對照）；'
          f'網站格式章節 {len(site_secs)}、條目 {n_site_items}，逐字相同')


# ---------------------------------------------------------------- (b)
def html_blocks(c, bs):
    return c.r.blocks(bs)


def old_item(c, it):
    """content/ 的條目 → build/content/content.py 的 dict 形狀"""
    if it['kind'] == 'stages':
        out = {'id': it['id'], 'title': it['title'], 'stages': [r['entry'] for r in it['stages']]}
        if 'lead' in it:
            out['lead'] = html_blocks(c, it['lead'])
        return out
    out = {'id': it['id']}
    for k in ('step', 'title', 'refs', 'webrefs', 'q', 'tags'):
        if k in it:
            out[k] = it[k]
    out['html'] = html_blocks(c, it['body'])
    if 'web' in it:
        out['web'] = it['web']
    return out


def rebuild_source(c, rb):
    content_dir = rb / 'content'
    for p in list(content_dir.glob('c_*.py')) + [content_dir / 'h.py', content_dir / 'content.py', content_dir / 'data.json',
                                                  rb / 'source.html']:
        p.unlink()
    shutil.rmtree(content_dir / 'official')
    (content_dir / 'official').mkdir()
    write(content_dir / 'official' / 'heroes.json', json.dumps(c.heroes, ensure_ascii=False, indent=0))

    chapters = []
    for ch, items in c.source_chapters():
        if ch.get('kind') == 'glossary':
            continue
        d = {'id': ch['id'], 'num': ch['num'], 'short': ch['short'], 'title': ch['title']}
        if 'intro' in ch:
            d['intro'] = html_blocks(c, ch['intro'])
        d['items'] = [old_item(c, it) for it in items]
        chapters.append(d)
    gen = {'CHAPTERS': chapters, 'EXTRA_SYNONYMS': c.synonyms(B.FROM_CONTENT), 'EXAMPLES': c.site['examples'],
           'SITE_SUB': c.legacy['sub'], 'OVERRIDE_DROPPED': c.dropped}
    write(content_dir / '_from_content.json', json.dumps(gen, ensure_ascii=False))
    write(content_dir / 'content.py', '# tools/roundtrip.py 產生：內容全部來自 content/ 的 JSON\nimport json\nfrom pathlib import Path\n\n'
          "_d = json.loads((Path(__file__).resolve().parent / '_from_content.json').read_text(encoding='utf-8'))\n"
          "CHAPTERS, EXTRA_SYNONYMS, EXAMPLES = _d['CHAPTERS'], _d['EXTRA_SYNONYMS'], _d['EXAMPLES']\n"
          "SITE_SUB, OVERRIDE_DROPPED = _d['SITE_SUB'], _d['OVERRIDE_DROPPED']\n")

    data = {'chapters': c.legacy['dataChapters'], 'entries': c.entries, 'raw': c.raw,
            'synonyms': c.synonyms(B.FROM_DATA), 'sources': c.sources}
    data_text = json.dumps(data, ensure_ascii=False)
    write(content_dir / 'data.json', data_text + '\n')
    orig_html = (content_dir / 'index.orig.html').read_text(encoding='utf-8').split('\n')
    if not orig_html[2306].startswith('const DATA = '):
        raise SystemExit('index.orig.html:2307 不是 const DATA = 那一行')
    orig_html[2306] = 'const DATA = ' + data_text + ';'
    write(content_dir / 'index.orig.html', '\n'.join(orig_html))
    same_data = (content_dir / 'data.json').read_bytes() == (ROOT / 'build/content/data.json').read_bytes()
    same_orig = (content_dir / 'index.orig.html').read_bytes() == (ROOT / 'build/content/index.orig.html').read_bytes()
    if not (same_data and same_orig):
        raise Mismatch(f'不一致：(b) 由 JSON 組回的 data.json（{same_data}）／index.orig.html（{same_orig}）和 repo 不同')

    app = content_dir / 'app.js'
    js = app.read_text(encoding='utf-8')
    _, code, _, _, m = oldpipe.footer_parts(js)
    f = c.site['footer']
    js = js[:m.start()] + oldpipe.footer_js(f['sourcesBefore'], code, f['sourcesAfter'],
                                            f['paragraphs'][:c.legacy['footerParagraphs']]) + js[m.end():]
    write(app, js)

    names = c.aliases['teamNames']
    display = {x['name']: x['display'] for x in names['names'] if 'display' in x}
    if 'anonymous' in names:
        display[''] = names['anonymous']
    glossary = c.chapters['glossary']
    J = {'NICK': {x['name']: x['nick'] for x in c.aliases['nicknames'] if 'name' in x},
         'ROSTER': [x['name'] for x in names['names'] if x['stage']], 'DISPLAY': display,
         'TITLE': c.legacy['title'], 'H1': c.legacy['h1'], 'GLOSSARY': c.r.chapter(glossary, [], site=False)}
    oldpipe.run(rb / 'content' / 'build.py', [str(rb / 'source.html')], {}, patch='content_build', J=J)
    compare_page('(b) build/source.html', rb / 'source.html', ROOT / 'build' / 'source.html')
    print('(b) OK：c_*.py、h.py、content.py、data.json、official/ 全部由 content/ 產生（data.json、index.orig.html 組回來逐位元相同），'
          '重建的 build/source.html 和 repo 逐位元相同')


# ---------------------------------------------------------------- (c)
def rebuild_index(c, rb):
    base = [{k: v for k, v in t.items() if k not in ('short', 'sub', 'play', 'src')} for t in c.teams]
    mine = {'GEAR': c.gear['gear'], 'TEAMS': base}
    write(rb / '_mine.json', json.dumps(mine, ensure_ascii=False))
    write(rb / 'gear_data.py', '# tools/roundtrip.py 產生：內容來自 content/mine/\nimport json\nfrom pathlib import Path\n\n'
          "_d = json.loads((Path(__file__).resolve().parent / '_mine.json').read_text(encoding='utf-8'))\n"
          "GEAR, TEAMS = _d['GEAR'], _d['TEAMS']\n")
    write(rb / '_plan.json', json.dumps({old: c.plan[new] for old, new in oldpipe.PLAN_KEYS}, ensure_ascii=False))
    write(rb / 'plan_data.py', '# tools/roundtrip.py 產生：內容來自 content/mine/plan.json\nimport json\nfrom pathlib import Path\n\n'
          "globals().update(json.loads((Path(__file__).resolve().parent / '_plan.json').read_text(encoding='utf-8')))\n")
    off = rb / 'data' / 'official'
    shutil.rmtree(off)
    off.mkdir()
    for p in sorted((CONTENT / 'official').glob('*.json')):
        if p.name != 'stats.json':
            shutil.copyfile(p, off / p.name)

    render_js = rb / 'render.js'
    js = render_js.read_text(encoding='utf-8')
    ms = list(oldpipe.NAMECODE_RE.finditer(js))
    if not ms or js[ms[0].start():ms[-1].end()].count('\n') != len(ms) - 1:
        raise SystemExit('render.js 的 nameCode.set(…) 不是連續幾行')
    indent = ms[0].group(1)
    lines = []
    for x in c.aliases['nameCodes']:
        if any(ch in x['name'] + x['code'] for ch in "'\\\n"):
            raise SystemExit(f'nameCodes 有需要 JS 跳脫的字元：{x}')
        lines.append(f"{indent}nameCode.set('{x['name']}', '{x['code']}');" + (f"  // {x['note']}" if 'note' in x else ''))
    write(render_js, js[:ms[0].start()] + '\n'.join(lines) + js[ms[-1].end():])

    # build/build.py 把網站才有的章節插在某一章前面，同時改那一章的開頭（現在是 ch-roster）
    site_only = [x for x in c.site['chapters'] if x not in c.legacy['chapters']]
    order = c.site['chapters']
    if site_only:
        at = order.index(site_only[0])
        if order[at:at + len(site_only)] != site_only or order[at + len(site_only)] not in c.legacy['chapters']:
            raise SystemExit('網站才有的章節不是連在一起插在某一章前面，build/build.py 的替換方式要跟著改')
        target = c.chapters[order[at + len(site_only)]]
    for cid in c.legacy['chapters']:
        ch = c.chapters[cid]
        if (not site_only or ch is not target) and c.r.chapter_open(ch, site=True) != c.r.chapter_open(ch, site=False):
            raise SystemExit(f'{cid} 的網站版章節開頭和舊版不同，但 build/build.py 只改了一章')
    sections = ''.join(c.r.chapter(c.chapters[x], c.chapters[x]['items'], site=True) for x in site_only)
    f, n = c.site['footer'], c.legacy['footerParagraphs']
    anchor = f"'<p>{f['paragraphs'][n - 1]}</p>'" if n else f"'{f['sourcesAfter']}</p>'"
    d = c.derived
    J = {'NICKS': {x['code']: x['nick'] for x in c.aliases['nicknames'] if 'code' in x},
         'BUILD_SYNONYMS': c.synonyms(B.FROM_BUILD),
         'TEAMS': [{k: t[k] for k in ('short', 'sub', 'play', 'src')} for t in c.teams],
         'ROSTER_OPEN_SOURCE': c.r.chapter_open(target, site=False),
         'ROSTER_REPLACEMENT': sections + c.r.chapter_open(target, site=True),
         'TITLE_SOURCE': f'<title>{esc(c.legacy["title"])}</title>',
         'TITLE_SITE': f'<meta name="robots" content="{esc(c.site["robots"])}">\n<title>{esc(c.site["title"])}</title>',
         'PLACEHOLDER': c.site['searchPlaceholder'],
         'BRAND_NAME': esc(c.site['brand']['name']), 'BRAND_TAGLINE': c.site['brand']['tagline'],
         'FOOTER_ANCHOR': anchor, 'FOOTER_MORE': ''.join(f"\n  + '<p>{p}</p>'" for p in f['paragraphs'][n:]),
         'G8_DATE': c.gear['g8Date'],
         'MODE_COLUMNS': d['modeMatrix']['columns'], 'MATRIX_SKIP': d['modeMatrix']['skip'],
         'EXTRA_SETS': d['farm']['extraSets'], 'ASIA_SETS': d['asia']['sets'], 'ASIA_ARTS': d['asia']['arts']}
    _, log = oldpipe.run(rb / 'build.py', [], {}, patch='site_build', J=J)
    font = [x for x in log.splitlines() if 'woff2' in x]
    compare_page('(c) index.html', rb.parent / 'index.html', ROOT / 'index.html')
    print('(c) OK：gear_data.py、plan_data.py、data/official/ 由 content/ 產生，build/build.py 寫死的內容換成 JSON，'
          '重建的 index.html 和 repo 逐位元相同')
    for x in font:
        print('    字型：' + x)


def compare_page(what, got_path, want_path):
    got, want = got_path.read_bytes(), want_path.read_bytes()
    if got == want:
        return
    g, w = got.decode('utf-8'), want.decode('utf-8')
    gs, ws = oldpipe.sections(g), oldpipe.sections(w)
    for cid in list(dict.fromkeys(list(ws) + list(gs))):
        if gs.get(cid) != ws.get(cid):
            mismatch(f'{what} 的章節 {cid}', gs.get(cid, ''), ws.get(cid, ''))
    mismatch(what, g, w)


def main():
    args = sys.argv[1:]
    if set(args) - {'--keep'}:
        raise SystemExit(f'看不懂的參數 {args}；只接受 --keep')
    keep = '--keep' in args
    c = Content()
    tmp = Path(tempfile.mkdtemp(prefix='e7-roundtrip-'))
    try:
        check_items(c, tmp)
        rb = oldpipe.copy_build(tmp / 'rebuild')
        rebuild_source(c, rb)
        rebuild_index(c, rb)
    finally:
        if keep:
            print(f'暫存資料夾保留在 {tmp}（rebuild/build/source.html、rebuild/index.html）')
        else:
            shutil.rmtree(tmp)
    print('逆向檢查全部通過')


if __name__ == '__main__':
    main()
