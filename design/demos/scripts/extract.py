"""把樣張要用的真實內容抽成一份 JSON，並把用到的圖示、字型複製進 public/。

注意：build/ 和根目錄 index.html 在階段 6（2026-12-14）刪了，這支現在跑不起來；樣張的資料當時已抽好放在 src/shared/data/。
要重抽得先從 git 歷史 bbf9cd2 取回那兩樣。

只讀 build/、tests/、index.html，不寫回去。執行：
    python -I -B -X utf8 design/demos/scripts/extract.py
"""
import ast
import json
import re
import runpy
import shutil
import sys
from html.parser import HTMLParser
from pathlib import Path

sys.dont_write_bytecode = True
DEMO = Path(__file__).resolve().parents[1]
REPO = DEMO.parents[1]
BUILD = REPO / "build"
OUT_JSON = DEMO / "src" / "shared" / "data" / "fixtures.json"
PUB = DEMO / "public" / "assets"

# ---------- 角色 ----------
src = (BUILD / "source.html").read_text(encoding="utf-8")
DATA = json.loads(re.search(r"const DATA = (\{.*?\});\n", src, re.S).group(1))
NICKS = {"c1183": "木飛盾", "c2185": "暗蝶", "c1168": "柯柯"}  # 同 build/build.py:55
heroes = {}
for code, name, en, grade, attr, nick in DATA["heroes"]:
    heroes[code] = dict(code=code, name=name, en=en, grade=grade, attr=attr, nick=nick or NICKS.get(code, ""))
by_name = {h["name"]: c for c, h in heroes.items()}

derived = json.loads((REPO / "tests" / "baseline" / "derived.json").read_text(encoding="utf-8"))
inline_map = {t: max(v, key=v.get) for t, v in derived["heroTitles"]["inlineNames"]["byText"].items()}
chip_map = {t: max(v, key=v.get) for t, v in derived["heroTitles"]["teamChips"]["byText"].items()}


def code_of(text, chip):
    t = text.rstrip("＊").strip()
    m = (chip_map if chip else inline_map).get(text) or (chip_map if chip else inline_map).get(t)
    if not m:
        m = inline_map.get(t) or chip_map.get(t) or t
    if m not in by_name:
        return None
    return by_name[m]


# ---------- 配裝與隊伍 ----------
gd = runpy.run_path(str(BUILD / "gear_data.py"))
GEAR, TEAMS, MAINS = gd["GEAR"], gd["TEAMS"], gd["MAINS"]

art_names = {}
for page in json.loads((BUILD / "data" / "official" / "artlist_zh-TW.json").read_text(encoding="utf-8")):
    for a in page["value"]["guide_list"]:
        art_names[a["artifact_name"]] = a["artifact_code"]
SET_FILES = {"速度": "speed", "命中": "hit", "抵抗": "resist", "回擊": "riposte", "破滅": "destruction", "免疫": "immunity",
             "生命力": "health", "反擊": "counter", "追擊": "pursuit", "貫穿": "penetration", "弱化": "weakening", "暴擊": "critical",
             "激流": "torrent", "攻擊": "attack", "防禦": "defense", "傷口": "injury", "吸血": "lifesteal", "守護": "protection",
             "憤怒": "rage", "逆襲": "reversal", "開戰": "warfare", "復仇": "revenge", "全力": "fervor", "夾攻": "unity"}  # 同 build/build.py:187

used_sets, used_arts = set(), set()
gear = []
for g in GEAR:
    builds = []
    for b in g["builds"]:
        sets = []
        for s in b["sets"]:
            sets.append(dict(n=s[0], opts=s[1], note=s[2] if len(s) > 2 else ""))
            used_sets.update(s[1])
        art_code = art_names.get(b["art"])
        if art_code and (BUILD / "assets" / "icons" / "arts" / f"{art_code}.webp").exists():
            used_arts.add(art_code)
        else:
            art_code = None
        builds.append(dict(name=b["name"], use=b["use"], art=b["art"], artIcon=art_code, sets=sets,
                           tgt=b["tgt"], why=b["why"], main=b["main"]))
    mains = [dict(src=m["src"], url=m["url"], date=m["date"], build=m["build"], neck=m["neck"], ring=m["ring"],
                  boots=m["boots"], note=m["note"]) for m in MAINS.get(g["code"], [])]
    gear.append(dict(code=g["code"], page=g["page"], builds=builds, mains=mains,
                     author=[dict(who=a[0], text=a[1], url=a[2]) for a in g["author"]], warn=g.get("warn", "")))

# 隊伍文字：c_roster.py 裡 _team(...) 的字串常數，照出現順序對上 TEAMS
tree = ast.parse((BUILD / "content" / "c_roster.py").read_text(encoding="utf-8"))
calls = [n for n in ast.walk(tree) if isinstance(n, ast.Call) and getattr(n.func, "id", "") == "_team"]
calls.sort(key=lambda n: n.lineno)
team_text = []
for c in calls:
    name, meta, members, how, srcs = (ast.literal_eval(a) for a in c.args)
    team_text.append(dict(name=name, meta=meta, memberNames=members, how=how, src=srcs))
if len(team_text) != len(TEAMS):
    sys.exit(f"teams: {len(team_text)} texts vs {len(TEAMS)} TEAMS")
teams = []
for t, tx in zip(TEAMS, team_text):
    names = [heroes[c]["name"] for c in t["members"]]
    if names != tx["memberNames"]:
        sys.exit(f"{t['id']}: members {names} != {tx['memberNames']}")
    teams.append(dict(id=t["id"], mode=t["mode"], name=tx["name"], size=tx["meta"], members=t["members"],
                      how=tx["how"], src=tx["src"]))


# ---------- 攻略章節：從現在的 index.html 取 ch-abyss ----------
class Node:
    def __init__(self, tag, attrs, parent):
        self.tag, self.attrs, self.parent, self.kids = tag, dict(attrs), parent, []

    def cls(self):
        return self.attrs.get("class", "").split()

    def text(self):
        return "".join(k if isinstance(k, str) else k.text() for k in self.kids)


class Tree(HTMLParser):
    VOID = {"br", "img", "meta", "link", "input", "hr"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("root", [], None)
        self.cur = self.root

    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs, self.cur)
        self.cur.kids.append(n)
        if tag not in self.VOID:
            self.cur = n

    def handle_endtag(self, tag):
        n = self.cur
        while n is not None and n.tag != tag:
            n = n.parent
        if n is not None and n.parent is not None:
            self.cur = n.parent

    def handle_data(self, data):
        self.cur.kids.append(data)


html = (REPO / "index.html").read_text(encoding="utf-8")
i = html.find('<section class="chapter" id="ch-abyss"')
j = html.find("</section>", i) + len("</section>")
t = Tree()
t.feed(html[i:j])
section = t.root.kids[0]


def find(n, pred):
    if isinstance(n, str):
        return []
    out = [n] if pred(n) else []
    for k in n.kids:
        out += find(k, pred)
    return out


def team_of(n, chip=True):
    out = []
    for s in n.kids:
        if isinstance(s, Node) and s.tag == "span":
            label = s.text().strip()
            name = label.rstrip("＊")
            out.append(dict(label=name, code=code_of(name, chip), note=s.attrs.get("title", ""), star=label.endswith("＊")))
    return out


def inline(n):
    """節點 → 行內片段陣列"""
    out = []
    for k in n.kids:
        if isinstance(k, str):
            if out and out[-1]["t"] == "text":
                out[-1]["v"] += k
            else:
                out.append(dict(t="text", v=k))
        elif k.tag == "br":
            out.append(dict(t="br"))
        elif "team" in k.cls():
            out.append(dict(t="team", members=team_of(k)))
        elif "gearnote" in k.cls():
            out.append(dict(t="note", v=k.text()))
        elif k.tag == "a":
            out.append(dict(t="link", href=k.attrs.get("href", ""), v=k.text()))
        elif k.tag in ("b", "strong"):
            out.append(dict(t="b", v=k.text()))
        else:
            out += inline(k)
    return out


def body_blocks(body):
    blocks = []
    for k in body.kids:
        if isinstance(k, str):
            continue
        if k.tag == "div" and "tw" in k.cls():
            tbl = find(k, lambda n: n.tag == "table")[0]
            head = [th.text() for th in find(tbl, lambda n: n.tag == "th" and n.parent.parent.tag == "thead")]
            rows = []
            for tr in find(tbl, lambda n: n.tag == "tr" and n.parent.tag == "tbody"):
                cells = [c for c in tr.kids if isinstance(c, Node)]
                rows.append([inline(c) for c in cells])
            blocks.append(dict(t="table", head=head, rows=rows))
        elif k.tag == "ul":
            blocks.append(dict(t="ul", items=[inline(li) for li in k.kids if isinstance(li, Node)]))
        elif k.tag == "p":
            blocks.append(dict(t="p", v=inline(k)))
    return blocks


def refs_of(n):
    out = []
    for bq in find(n, lambda x: x.tag == "blockquote"):
        foot = find(bq, lambda x: x.tag == "footer")[0]
        a = find(foot, lambda x: x.tag == "a")[0]
        body = "".join(k for k in bq.kids if isinstance(k, str))
        out.append(dict(text=body, where=a.text(), url=a.attrs["href"]))
    return out


chapter = dict(id=section.attrs["id"], num=section.attrs.get("data-num", ""), short=section.attrs.get("data-short", ""),
               title=[k for k in find(section, lambda n: n.tag == "h2")[0].kids if isinstance(k, str)][-1], items=[])
for k in section.kids:
    if isinstance(k, str):
        continue
    if k.tag == "article":
        h3 = find(k, lambda n: n.tag == "h3")[0].text()
        body = find(k, lambda n: "body" in n.cls())[0]
        refs = find(k, lambda n: "refs" in n.cls())
        chapter["items"].append(dict(kind="entry", id=k.attrs["id"], title=h3, blocks=body_blocks(body),
                                     refs=refs_of(refs[0]) if refs else []))
    elif k.tag == "details" and "group" in k.cls():
        summ = find(k, lambda n: n.tag == "summary")[0]
        spans = [s for s in summ.kids if isinstance(s, Node)]
        src_a = find(summ, lambda n: n.tag == "a")
        lead = find(k, lambda n: "lead" in n.cls())
        stages = []
        for st in find(k, lambda n: "stage" in n.cls()):
            key = find(st, lambda n: "key" in n.cls())[0].text()
            sb = find(st, lambda n: "sbody" in n.cls())[0]
            team_n = [x for x in sb.kids if isinstance(x, Node) and "team" in x.cls()]
            ps = [x for x in sb.kids if isinstance(x, Node) and x.tag == "p"]
            thumbs = find(st, lambda n: n.tag == "a" and "thumbs" in n.parent.cls())
            stages.append(dict(id=st.attrs["id"], key=key, title=st.attrs.get("data-title", ""),
                               team=team_of(team_n[0]) if team_n else [], text=inline(ps[0]) if ps else [],
                               thumbs=[a.attrs["href"] for a in thumbs]))
        chapter["items"].append(dict(kind="stages", id=k.attrs["id"], title=spans[0].text(), count=spans[1].text(),
                                     src=dict(where=src_a[0].text(), url=src_a[0].attrs["href"]) if src_a else None,
                                     lead=lead[0].text() if lead else "", stages=stages))

# ---------- 角色牆：約 40 隻 ----------
OWNED_NAMES = ['天秤之主', '雪花', '艾絲黛', '寶劍君主伊賽麗亞', '旁觀者和英', '未知的開拓者佛里蒂絲', '灰光森林的伊賽麗亞',
               '執行官維德瑞', '午時戲水芙蘭', '僕人克蘿愛', '薩若米亞', '無神論者麗迪卡', '斐妮', '該隱', '龍之伴侶賽娜']  # c_roster.py 12/2 清單
WALL_EXTRA = ['塔瑪林爾', '布里克', '維德瑞', '冒險家拉斯', '指揮官蘿里娜', '卡蜜拉', '尤貝烏斯', '武蔚', '潔若米亞', '玫勒賽德絲',
              '賽珂蘭特', '殺手卡爾圖哈', '罪戾的安潔莉卡', '薇薇安', '蘭蒂', '起源拉斯', '諾托斯', '奇麗絲', '一輪孤月維爾蘿娜',
              '黑暗牧者迪埃妮', '泰妮布里雅', '利納柯', '轉學生艾庭', '救援者艾庭', '奧芙']
owned = [by_name[n] for n in OWNED_NAMES]
wall = owned + [by_name[n] for n in WALL_EXTRA]

# 用到的角色（牆、隊伍、章節）
used = set(wall) | {c for t in teams for c in t["members"]} | {g["code"] for g in gear}
used |= set(re.findall(r'"code": "(c\d+)"', json.dumps(chapter, ensure_ascii=False)))

# 內文裡的角色名（同 derived.json inlineNames）：只收這章真的出現過的
chapter_text = json.dumps(chapter, ensure_ascii=False) + json.dumps(teams, ensure_ascii=False)
names = {}
for txt, title in inline_map.items():
    if title in by_name and len(txt) >= 2 and txt in chapter_text:
        names[txt] = by_name[title]
used |= set(names.values())
# 同一個寫法對到多隻角色的（和英、伊賽麗亞）：列出全部候選，畫面依上下文（隊伍成員）挑
inline_raw = derived["heroTitles"]["inlineNames"]["byText"]
amb = {txt: [by_name[t] for t in v if t in by_name] for txt, v in inline_raw.items() if txt in names and len(v) > 1}
used |= {c for cs in amb.values() for c in cs}
missing_av = sorted(c for c in used if not (BUILD / "assets" / "icons" / "webp" / f"{c}.webp").exists())
if missing_av:
    print("no small avatar:", missing_av)

# ---------- 章節目錄：真實章名（只讀 content/chapters，順序照 tests/baseline/ids.json） ----------
ids_order = list(json.loads((REPO / "tests" / "baseline" / "ids.json").read_text(encoding="utf-8")).keys())
toc = []
for f in (REPO / "content" / "chapters").glob("*.json"):
    c = json.loads(f.read_text(encoding="utf-8"))
    toc.append(dict(id=c["id"], num=c.get("num", ""), short=c.get("short", ""), title=c["title"], group=c.get("group", "")))
toc.sort(key=lambda c: ids_order.index(c["id"]) if c["id"] in ids_order else 999)
if len(toc) < 15:
    sys.exit(f"chapters: only {len(toc)} found in content/chapters")

fixtures = dict(
    heroes={c: heroes[c] for c in sorted(used)},
    wall=wall, owned=owned, teams=teams, gear=gear, chapter=chapter, names=names, amb=amb, toc=toc,
    sets={zh: SET_FILES[zh] for zh in sorted(used_sets)},
    sources=dict(teams="build/content/c_roster.py（我的陣容 12/2）", gear="build/gear_data.py", chapter="index.html #ch-abyss"),
)
OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
OUT_JSON.write_text(json.dumps(fixtures, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")

# ---------- 素材 ----------
for sub in ("av", "av112", "sets", "arts"):
    (PUB / sub).mkdir(parents=True, exist_ok=True)
for c in used:
    f = BUILD / "assets" / "icons" / "webp" / f"{c}.webp"
    if f.exists():
        shutil.copy2(f, PUB / "av" / f.name)
    f = BUILD / "assets" / "icons" / "w112" / f"{c}.webp"
    if f.exists():
        shutil.copy2(f, PUB / "av112" / f.name)
for zh in used_sets:
    shutil.copy2(BUILD / "assets" / "icons" / "sets" / f"set{SET_FILES[zh]}.png", PUB / "sets")
for slot in ("necklace", "ring", "boots"):
    shutil.copy2(BUILD / "assets" / "icons" / "sets" / f"gear{slot}.png", PUB / "sets")
for a in used_arts:
    shutil.copy2(BUILD / "assets" / "icons" / "arts" / f"{a}.webp", PUB / "arts")
(DEMO / "src" / "assets" / "fonts").mkdir(parents=True, exist_ok=True)
for f in ("big-shoulders-display-latin.woff2", "e7-display-tc.woff2"):
    shutil.copy2(BUILD / "assets" / "fonts" / f, DEMO / "src" / "assets" / "fonts")
shutil.copy2(BUILD / "assets" / "fonts" / "display_chars.txt", DEMO / "scripts" / "display_chars.txt")
print("heroes", len(fixtures["heroes"]), "wall", len(wall), "teams", len(teams), "gear", len(gear),
      "chapter items", len(chapter["items"]), "sets", len(used_sets), "arts", len(used_arts))
