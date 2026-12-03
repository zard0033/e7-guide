"""在丟棄式副本裡跑舊的 Python 產生器（build/content/build.py、build/build.py）。

兩支舊程式一執行就寫檔：build/content/build.py 沒給參數時寫 index.new.html，build/build.py 直接覆寫根目錄
index.html。所以這裡一律先把 build/ 複製到暫存資料夾，在副本裡跑，而且每次開新的子程序（兩支都會快取
content、gear_data、plan_data 模組）。

tools/convert.py 用 run() 取得舊程式的輸出與中間變數；tools/roundtrip.py 另外用 PATCHES 把舊程式裡寫死的
內容換成 content/ 的 JSON，證明 JSON 沒漏東西。

直接執行本檔（python -I -B -X utf8 tools/oldpipe.py spec.json）是子程序的入口，不要手動跑。
"""
import ast
import builtins
import html
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def copy_build(dst):
    """把 ROOT/build 複製到 dst/build（不帶 __pycache__、.omc），回傳副本路徑。"""
    out = Path(dst) / 'build'
    shutil.copytree(ROOT / 'build', out, ignore=shutil.ignore_patterns('__pycache__', '.omc'))
    return out


def run(script, argv, dump, patch=None, J=None):
    """在子程序執行 script（必須在暫存副本裡），結束後對它的全域變數 eval dump 裡的運算式，回傳結果 dict。

    patch：PATCHES 的鍵；J：給 patch 用的 JSON 資料，執行時是全域變數 J。
    中文標題字型一律退回 repo 裡已切好的 woff2（E7_NOTO_BLACK 指到不存在的檔案）。"""
    script = Path(script)
    if ROOT in script.resolve().parents:
        raise SystemExit(f'拒絕在 repo 裡執行舊程式：{script}')
    spec_path = script.parent / '_oldpipe_spec.json'
    out_path = script.parent / '_oldpipe_out.json'
    spec_path.write_text(json.dumps({'script': str(script), 'argv': argv, 'dump': dump, 'patch': patch, 'J': J,
                                     'out': str(out_path)}, ensure_ascii=False), encoding='utf-8')
    env = dict(os.environ, E7_NOTO_BLACK=str(script.parent / '_no_such_font.otf'))
    r = subprocess.run([sys.executable, '-I', '-B', '-X', 'utf8', str(Path(__file__).resolve()), str(spec_path)],
                       capture_output=True, env=env)
    log = (r.stdout + r.stderr).decode('utf-8', 'replace')
    if r.returncode:
        raise SystemExit(f'{script} 執行失敗（{r.returncode}）：\n{log}')
    out = json.loads(out_path.read_text(encoding='utf-8'))
    spec_path.unlink()
    out_path.unlink()
    return out, log


def _child(spec_path):
    spec = json.loads(Path(spec_path).read_text(encoding='utf-8'))
    script = Path(spec['script'])
    tree = ast.parse(script.read_text(encoding='utf-8'), str(script))
    if spec['patch']:
        PATCHES[spec['patch']](tree, spec['J'])
        ast.fix_missing_locations(tree)
    sys.argv = [str(script)] + spec['argv']
    g = {'__name__': '__main__', '__file__': str(script), '__builtins__': builtins, 'J': spec['J']}
    exec(compile(tree, str(script), 'exec'), g)
    out = {k: eval(expr, g) for k, expr in spec['dump'].items()}
    Path(spec['out']).write_text(json.dumps(out, ensure_ascii=False), encoding='utf-8')


# ---------------------------------------------------------------- 在 AST 裡找寫死的內容
def _expr(code):
    return ast.parse(code, mode='eval').body


def _one(nodes, what):
    nodes = list(nodes)
    if len(nodes) != 1:
        raise SystemExit(f'舊程式裡的「{what}」找到 {len(nodes)} 處，應該剛好 1 處；舊程式改過了，先更新 tools/oldpipe.py')
    return nodes[0]


def assign(tree, name):
    return _one((n for n in tree.body if isinstance(n, ast.Assign) and len(n.targets) == 1
                 and isinstance(n.targets[0], ast.Name) and n.targets[0].id == name), f'{name} = …')


def calls(tree, func):
    return [n for n in ast.walk(tree) if isinstance(n, ast.Call) and (
        (isinstance(n.func, ast.Name) and n.func.id == func) or (isinstance(n.func, ast.Attribute) and n.func.attr == func))]


def sub1_call(tree, label=None, first_prefix=None):
    def ok(c):
        kw = {k.arg: k.value for k in c.keywords}
        lab = kw.get('label', c.args[3] if len(c.args) > 3 else None)
        lab = lab.value if isinstance(lab, ast.Constant) else None
        if label is not None:
            return lab == label
        return isinstance(c.args[0], ast.Constant) and str(c.args[0].value).startswith(first_prefix)
    return _one((c for c in calls(tree, 'sub1') if ok(c)), f'sub1 {label or first_prefix}')


def str_replace_call(tree, var, prefix):
    """var.replace('<prefix…', '…')"""
    return _one((c for c in calls(tree, 'replace') if isinstance(c.func.value, ast.Name) and c.func.value.id == var
                 and isinstance(c.args[0], ast.Constant) and c.args[0].value.startswith(prefix)), f'{var}.replace({prefix}…)')


def synonym_appends(tree):
    """build/build.py:61-62 的 data["synonyms"].append([...])"""
    out = []
    for n in tree.body:
        if (isinstance(n, ast.Expr) and isinstance(n.value, ast.Call) and isinstance(n.value.func, ast.Attribute)
                and n.value.func.attr == 'append' and ast.unparse(n.value.func.value) == "data['synonyms']"):
            out.append(n)
    if not out:
        raise SystemExit('build/build.py 找不到 data["synonyms"].append')
    return out


def teams_update_loop(tree):
    """build/build.py:96-98：for t, (title, play, src) in zip(TEAMS, cards)"""
    return _one((n for n in tree.body if isinstance(n, ast.For) and ast.unparse(n.iter) == 'zip(TEAMS, cards)'),
                'for … in zip(TEAMS, cards)')


def mode_column(tree):
    """build/build.py:212：col = "騎士團戰" if t["mode"] == "gvg" else "競技場" """
    return _one((n for n in ast.walk(tree) if isinstance(n, ast.Assign) and isinstance(n.value, ast.IfExp)
                 and ast.unparse(n.targets[0]) == 'col'), 'col = … if t["mode"] == … else …')


def matrix_skip(tree):
    """build/build.py:214：if c == "c2013": continue"""
    return _one((n for n in ast.walk(tree) if isinstance(n, ast.If) and isinstance(n.test, ast.Compare)
                 and ast.unparse(n.test.left) == 'c' and isinstance(n.test.ops[0], ast.Eq)
                 and len(n.body) == 1 and isinstance(n.body[0], ast.Continue)), 'if c == …: continue')


def extra_sets(tree):
    """build/build.py:221：gear_sets.setdefault("c1183", set()).add("反擊")"""
    out = []
    for n in tree.body:
        if (isinstance(n, ast.Expr) and isinstance(n.value, ast.Call) and isinstance(n.value.func, ast.Attribute)
                and n.value.func.attr == 'add' and ast.unparse(n.value.func.value).startswith('gear_sets.setdefault(')):
            out.append(n)
    if not out:
        raise SystemExit('build/build.py 找不到 gear_sets.setdefault(…).add(…)')
    return out


def asia_slices(tree):
    """build/build.py:87-88：eq[:4]、ar[:3]"""
    found = {}
    for n in ast.walk(tree):
        if isinstance(n, ast.Subscript) and isinstance(n.slice, ast.Slice) and isinstance(n.value, ast.Name) \
                and n.value.id in ('eq', 'ar') and n.slice.lower is None and isinstance(n.slice.upper, ast.Constant):
            if n.value.id in found:
                raise SystemExit(f'build/build.py 的 {n.value.id}[:N] 不只一處')
            found[n.value.id] = n
    if set(found) != {'eq', 'ar'}:
        raise SystemExit('build/build.py 找不到 eq[:N]、ar[:N]')
    return found


def slot_files(tree):
    """build/build.py:196：for zh, f in {"項鍊": "necklace", …}.items()（部位圖示的對照寫在 for 裡）"""
    return _one((n.iter.func.value for n in ast.walk(tree) if isinstance(n, ast.For) and isinstance(n.iter, ast.Call)
                 and isinstance(n.iter.func, ast.Attribute) and n.iter.func.attr == 'items'
                 and isinstance(n.iter.func.value, ast.Dict)), 'for … in {…}.items()（部位圖示）')


def mine_dict(tree):
    node = assign(tree, 'mine').value
    keys = [k.value for k in node.keys]
    return node, keys


def brand_constant(tree):
    """build/build.py:176-177 new_head 裡寫著品牌名的字串"""
    node = assign(tree, 'new_head').value
    return _one((c for c in ast.walk(node) if isinstance(c, ast.Constant) and isinstance(c.value, str)
                 and '<div class="brand">' in c.value), 'new_head 的 <div class="brand">')


# plan.json 的鍵 ↔ build/plan_data.py 的名稱（build/build.py:223-225 組 MINE.plan 時用的也是這些）
PLAN_KEYS = [('PROGRESS', 'progress'), ('PLAN', 'plan'), ('MATRIX_MODES', 'modes'), ('MATRIX', 'matrix'),
             ('RESOURCES', 'resources'), ('FARM', 'farm'), ('PVE_SETS', 'pveSets'), ('STATUS_DATE', 'statusDate'),
             ('STATUS', 'status'), ('NOT_SHOWN', 'notShown'), ('NEXT_STEPS', 'steps')]


# ---------------------------------------------------------------- 整頁 HTML 切章
def content_region(page):
    i = page.index('<div id="content">')
    return page[i:page.index('<script', i)]


def sections(page):
    """{章節 id: <section>…</section>}，照頁面順序"""
    region = content_region(page)
    out = {}
    for m in re.finditer(r'<section class="chapter[^"]*" id="([^"]+)"', region):
        out[m.group(1)] = region[m.start():region.index('</section>', m.start()) + len('</section>')]
    return out


def item_ids(section):
    return re.findall(r'<(?:article class="entry[^"]*"|details class="group") id="([^"]+)"', section)


BRAND_RE = re.compile(r'<div class="brand"><b>(.*?)</b><span>(.*?)</span></div>')
NAMECODE_RE = re.compile(r"^( *)nameCode\.set\('([^']*)', '([^']*)'\);(?:  // (.*))?$", re.M)
FOOTER_RE = re.compile(r"document\.getElementById\('footer'\)\.innerHTML =\n  '<p>([^']*)'\n"
                       r"  \+ (DATA\.sources\.map\(.*\)\.join\('[^']*'\))\n"
                       r"  \+ '([^']*)</p>'((?:\n  \+ '<p>[^']*</p>')*);")


def footer_parts(js):
    """app.js 頁尾那一句 → (前文, 出處連結那行程式, 後文, [其餘段落])"""
    m = FOOTER_RE.search(js)
    if not m or len(FOOTER_RE.findall(js)) != 1:
        raise SystemExit('找不到頁尾 document.getElementById(\'footer\').innerHTML = … 那一句（build/content/app.js:309-313）')
    return m.group(1), m.group(2), m.group(3), re.findall(r"\n  \+ '<p>([^']*)</p>'", m.group(4)), m


def footer_js(before, sources_code, after, paragraphs):
    for x in [before, after] + paragraphs:
        if "'" in x or '\\' in x or '\n' in x:
            raise SystemExit(f'頁尾文字含單引號、反斜線或換行，產生 JS 字串前要先處理跳脫：{x!r}')
    return ("document.getElementById('footer').innerHTML =\n  '<p>" + before + "'\n  + " + sources_code
            + "\n  + '" + after + "</p>'" + ''.join(f"\n  + '<p>{p}</p>'" for p in paragraphs) + ';')


# ---------------------------------------------------------------- roundtrip 的替換：舊程式寫死的內容改從 J 拿
def _set_args(call, *values):
    for i, v in enumerate(values):
        call.args[i] = v if isinstance(v, ast.AST) else ast.Constant(v)


def patch_content_build(tree, J):
    """build/content/build.py"""
    assign(tree, 'NICK').value = _expr("dict(J['NICK'])")
    assign(tree, 'ROSTER').value = _expr("list(J['ROSTER'])")
    assign(tree, 'DISPLAY').value = _expr("{k: tuple(v) for k, v in J['DISPLAY'].items()}")
    c = str_replace_call(tree, 'head', '<title>')
    _set_args(c, c.args[0], '<title>' + html.escape(J['TITLE'], quote=True) + '</title>')
    c = str_replace_call(tree, 'body_top', '<h1>')
    _set_args(c, c.args[0], '<h1>' + html.escape(J['H1'], quote=True) + '</h1>')
    assign(tree, 'glossary').value = _expr("J['GLOSSARY']")


def patch_site_build(tree, J):
    """build/build.py"""
    assign(tree, 'NICKS').value = _expr("dict(J['NICKS'])")
    apps = synonym_appends(tree)
    i = tree.body.index(apps[0])
    for n in apps:
        tree.body.remove(n)
    tree.body.insert(i, ast.parse("data['synonyms'].extend(J['BUILD_SYNONYMS'])").body[0])
    loop = teams_update_loop(tree)
    tree.body[tree.body.index(loop)] = ast.parse(
        "for t, j in zip(TEAMS, J['TEAMS'], strict=True):\n"
        "    t.update(short=j['short'], sub=j['sub'], play=j['play'], src=j['src'])").body[0]
    _set_args(sub1_call(tree, label='roster section'), J['ROSTER_OPEN_SOURCE'], J['ROSTER_REPLACEMENT'])
    _set_args(sub1_call(tree, first_prefix='<title>'), J['TITLE_SOURCE'], J['TITLE_SITE'])
    ph = sub1_call(tree, label='placeholder')
    _set_args(ph, _expr("re.search(r'placeholder=\"[^\"]*\"', searchbox).group(0)"),
              'placeholder="' + html.escape(J['PLACEHOLDER'], quote=True) + '"')
    brand = brand_constant(tree)
    new, n = BRAND_RE.subn(lambda m: f'<div class="brand"><b>{J["BRAND_NAME"]}</b><span>{J["BRAND_TAGLINE"]}</span></div>',
                           brand.value)
    if n != 1:
        raise SystemExit('new_head 的品牌字串對不到')
    brand.value = new
    _set_args(sub1_call(tree, label='footer credit'), J['FOOTER_ANCHOR'], J['FOOTER_ANCHOR'] + J['FOOTER_MORE'])
    node, keys = mine_dict(tree)
    node.values[keys.index('g8Date')] = _expr("J['G8_DATE']")
    mode_column(tree).value = _expr("J['MODE_COLUMNS'][t['mode']]")
    skip = matrix_skip(tree)
    skip.test = _expr("c in J['MATRIX_SKIP']")
    adds = extra_sets(tree)
    i = tree.body.index(adds[0])
    for n in adds:
        tree.body.remove(n)
    tree.body.insert(i, ast.parse("for _c, _xs in J['EXTRA_SETS'].items():\n    gear_sets.setdefault(_c, set()).update(_xs)").body[0])
    sl = asia_slices(tree)
    sl['eq'].slice.upper = _expr("J['ASIA_SETS']")
    sl['ar'].slice.upper = _expr("J['ASIA_ARTS']")


PATCHES = {'content_build': patch_content_build, 'site_build': patch_site_build}

if __name__ == '__main__':
    _child(sys.argv[1])
