"""Build the redesigned E7 guide from the 2026-12-02 backup. Every replacement must match exactly once."""
import base64
import os
import shutil
import html as H
import json
import pathlib
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from gear_data import GEAR, TEAMS  # noqa: E402
import plan_data  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
SRC = HERE / "source.html"            # 2026-12-02 改版前的攻略原檔（正文、DATA 都從這裡來）
OUT = HERE.parent / "index.html"      # GitHub Pages 發布的就是這個檔
ICONS = HERE / "assets" / "icons"
OFFICIAL = HERE / "data" / "official"
FONTS = HERE / "assets" / "fonts"
FONT = FONTS / "big-shoulders-display-latin.woff2"
# 中文標題字型子集：本機有 pyftsubset 和 Noto Sans CJK TC Black 就重切；沒有就用 repo 裡已切好的檔
NOTO_BLACK = pathlib.Path(os.environ.get("E7_NOTO_BLACK", r"C:/Users/Administrator/AppData/Local/Microsoft/Windows/Fonts/NotoSansCJKtc-Black.otf"))
PYFTSUBSET = os.environ.get("E7_PYFTSUBSET") or shutil.which("pyftsubset") or r"C:/Users/Administrator/AppData/Local/Temp/e7venv/Scripts/pyftsubset.exe"

s = SRC.read_text(encoding="utf-8")


def sub1(old: str, new: str, text: str | None = None, label: str = "") -> str:
    global s
    target = s if text is None else text
    n = target.count(old)
    if n != 1:
        sys.exit(f"replace '{label or old[:60]}' matched {n} times")
    out = target.replace(old, new)
    if text is None:
        s = out
    return out


def cut(start: str, end: str, label: str) -> tuple[int, int]:
    i = s.find(start)
    j = s.find(end, i)
    if i < 0 or j < 0 or s.count(start) != 1:
        sys.exit(f"cut {label}: start/end not found once")
    return i, j + len(end)


# ---------- 1. DATA：木飛盾 = 艾絲黛（使用者 2026-12-02 確認） ----------
m = re.search(r"const DATA = (\{.*?\});\n", s, re.S)
data = json.loads(m.group(1))
# 木飛盾 = 艾絲黛、暗蝶 = 里安娜路西艾拉、柯柯 = 利納柯：都由使用者 2026-12-02 確認
NICKS = {"c1183": "木飛盾", "c2185": "暗蝶", "c1168": "柯柯"}
for h in data["heroes"]:
    if h[0] in NICKS:
        if h[5]:
            sys.exit(h[0] + " already has a nickname: " + h[5])
        h[5] = NICKS[h[0]]
data["synonyms"].append(["木飛盾", "艾絲黛"])
data["synonyms"].append(["柯柯", "利納柯"])
codes = {h[0] for h in data["heroes"]}
s = s[: m.start(1)] + json.dumps(data, ensure_ascii=False) + s[m.end(1):]

# ---------- 2. 頭像 ----------
small, big = {}, {}
for c in sorted(codes):
    f = ICONS / "webp" / f"{c}.webp"
    if f.exists():
        small[c] = "data:image/webp;base64," + base64.b64encode(f.read_bytes()).decode()
big_codes = sorted({c for t in TEAMS for c in t["members"]} | {g["code"] for g in GEAR})
for c in big_codes:
    f = ICONS / "w112" / f"{c}.webp"
    if not f.exists():
        sys.exit(f"missing big avatar {f}")
    big[c] = "data:image/webp;base64," + base64.b64encode(f.read_bytes()).decode()
missing_av = sorted(codes - set(small))
print("avatars small", len(small), "big", len(big), "no avatar:", missing_av)

# ---------- 3. 官方亞服統計 ----------
period_raw = json.loads((OFFICIAL / "last_update.json").read_text(encoding="utf-8"))["value"]
period = f"{period_raw['week_start_date']}～{period_raw['week_end_date']}"
for g in GEAR:
    eq = json.loads((OFFICIAL / f"eq_{g['code']}.json").read_text(encoding="utf-8"))["value"]["guide_list"]
    ar = json.loads((OFFICIAL / f"ar_{g['code']}.json").read_text(encoding="utf-8"))["value"]["guide_list"]
    g["asia"] = {"sets": [[e["equip_name"], e["specific_gravity"]] for e in eq[:4]],
                 "arts": [[a["artifact_name"], a["specific_gravity"]] for a in ar[:3]]}

# ---------- 4. 從原本的 my-teams 取隊伍文字，重組陣容章 ----------
i0, i1 = cut('<article class="entry" id="my-teams"', "</article>", "my-teams")
mt = s[i0:i1]
cards = re.findall(r'<div class="card"><h4>(.*?)</h4>.*?<dt>打法</dt><dd>(.*?)</dd><dt>出處</dt><dd>(.*?)</dd>', mt, re.S)
if len(cards) != len(TEAMS):
    sys.exit(f"expected {len(TEAMS)} team cards, got {len(cards)}")
for t, (title, play, src) in zip(TEAMS, cards):
    short, _, subt = title.partition("：")
    t.update(short=short, sub=subt, play=play, src=src)
paras = re.findall(r"<p>(.*?)</p>", mt, re.S)
lists = re.findall(r"<h4>(要注意|有這幾隻就換)</h4><ul>(.*?)</ul>", mt, re.S)
aside = re.search(r'<aside class="web">.*?</aside>', mt, re.S).group(0)
refs = re.search(r'<details class="refs">.*?</details>', mt, re.S).group(0)
if len(lists) != 2:
    sys.exit("my-teams lists not found")
swap = lists[1][1]
old_ff = "柯柯、木飛盾：橘雪莉原石鑄界第一套防守的左組是柯柯＋暗刺＋木飛盾，她說這組「蠻簡單的」。這兩個暱稱還沒對到是哪兩隻。"
new_ff = "柯柯（利納柯）：橘雪莉原石鑄界第一套防守的左組是柯柯＋暗刺＋木飛盾，她說這組「蠻簡單的」。你說木飛盾就是艾絲黛、柯柯就是利納柯；暗刺和艾絲黛你都有。粉絲站 epic7tools 寫利納柯在光輝的里程碑第 40 階，你在第 29 階，再 11 階就有，這組就湊齊了。"
swap = sub1(old_ff, new_ff, swap, "木飛盾 line")
notes = ('<article class="entry" id="my-teams" data-label="陣容說明與出處" '
         'data-q="我的陣容 騎士團戰陣容 競技場陣容 GVG 怎麼配 防守放什麼" data-tags="PVP GVG 騎士團戰 競技場 配隊">'
         '<h3><span>陣容說明與出處（12/2 的清單）</span></h3><div class="body">'
         "<p>每張卡片掛的是 Game8 列的第一套配裝，底下標 Game8 寫的用途（PvP 或 PvP・PvE）；點「看全部配裝」看其他套、各來源的主屬性和亞服統計。</p>"
         "<p>＊原文沒寫是 % 還是固定值</p>"
         f"<p>{paras[0]}</p><p>{paras[1]}</p>"
         f"<h4>騎士團戰</h4><p>{paras[2]}</p><h4>競技場</h4><p>每隊 4 人，第一個是前排。</p>"
         f"<h4>要注意</h4><ul>{lists[0][1]}</ul><h4>有這幾隻就換</h4><ul>{swap}</ul>"
         f"{aside}{refs}</div></article>")
s = s[:i0] + s[i1:]
teams_sec = ('<section class="chapter wide" id="ch-teams" data-short="我的陣容" data-num="" data-group="me">'
             '<h2 class="vh">我的陣容</h2>'
             f"{notes}</section>")
wardrobe_sec = ('<section class="chapter wide" id="ch-wardrobe" data-short="角色配裝" data-num="" data-group="me">'
                '<h2>角色配裝</h2><div class="intro"><p>每隻角色列 Game8 的配裝（有幾套列幾套，標 Game8 寫的用途），'
                '下面是官方攻略圖鑑的亞服穿戴統計。Game8 的數值目標很高，新服先照套裝方向穿。'
                '主屬性每一格都標出處；官方的穿戴統計只有套裝和神器，查不到來源的主屬性就留空，不補。</p>'
                '<p>＊原文沒寫是 % 還是固定值</p></div></section>')
plan_sec = ('<section class="chapter wide" id="ch-plan" data-short="養成順序" data-num="" data-group="me">'
            '<h2>養成順序</h2><div class="intro"><p>依你 2026-12-02 的進度（主線 EP3 第 8 章、深淵 70 層、雙足飛龍異界、魔像和報喪妖地獄級）排的。'
            '每條都標出處，點了跳到攻略原文；系統送的角色依進度當作你已經有。</p></div></section>')
sub1('<section class="chapter" id="ch-roster" data-short="我的角色" data-num="">',
     teams_sec + plan_sec + wardrobe_sec + '<section class="chapter" id="ch-roster" data-short="我的角色" data-num="" data-group="me">', label="roster section")

# ---------- 5. 外框 ----------
sub1("<title>第七史詩 新手 PVE 攻略（原石鑄界）</title>", '<meta name="robots" content="noindex, nofollow">\n<title>第七史詩 我的陣容與新手攻略（原石鑄界）</title>')
st0, st1 = cut("<style>", "</style>", "style")
# 中文標題字型：只切標題、角色名、隊名、配裝名用得到的字，從本機 Noto Sans CJK TC Black 做子集
import subprocess  # noqa: E402
chars = set()
for m_ in re.finditer(r"<h[23][^>]*>(.*?)</h[23]>", s, re.S):
    chars |= set(re.sub(r"<[^>]+>", "", m_.group(1)))
for h in data["heroes"]:
    chars |= set(h[1] + h[5])
for t in TEAMS:
    chars |= set(t["short"] + t["sub"])
for g in GEAR:
    for b_ in g["builds"]:
        chars |= set(b_["name"])
chars |= set("騎士團戰競技場・：（）配裝套裝神器主屬性各來源怎麼說亞服玩家實際穿什麼我的陣容角色說明與出處0123456789")
chars |= set("".join(r["alias"] for r in plan_data.PLAN))
chars |= set("".join(x["mode"] + x["now"] for x in plan_data.PROGRESS))
chars |= set("接下來做什麼依你的截圖現況已練到還沒練等截圖沒拍到你的進度：下一個節點在哪現在練下一步之後模式對照表：誰在哪裡派得上用場資源給誰裝備去哪刷養成順序第個層章級")
chars_file = FONTS / "display_chars.txt"
new_chars = "".join(sorted(chars))
tc_out = FONTS / "e7-display-tc.woff2"
if NOTO_BLACK.exists() and pathlib.Path(PYFTSUBSET).exists():
    chars_file.write_text(new_chars, encoding="utf-8")
    subprocess.run([PYFTSUBSET, str(NOTO_BLACK), f"--text-file={chars_file}", "--flavor=woff2",
                    f"--output-file={tc_out}", "--layout-features=*", "--no-hinting"], check=True)
elif tc_out.exists():
    have = set(chars_file.read_text(encoding="utf-8")) if chars_file.exists() else set()
    missing = "".join(sorted(chars - have))
    print(f"WARNING: 找不到 pyftsubset 或 {NOTO_BLACK}，沿用 repo 裡的 {tc_out.name}"
          + (f"；這些新標題字會退回系統字型：{missing}" if missing else ""))
else:
    sys.exit("缺中文標題字型：裝 fonttools（pyftsubset）並設 E7_NOTO_BLACK 指到 NotoSansCJKtc-Black.otf")
print("display font chars", len(chars), "woff2 bytes", tc_out.stat().st_size)
css = (HERE / "new.css").read_text(encoding="utf-8").replace(
    "__FONT_LATIN__", "data:font/woff2;base64," + base64.b64encode(FONT.read_bytes()).decode()).replace(
    "__FONT_TC__", "data:font/woff2;base64," + base64.b64encode(tc_out.read_bytes()).decode())
s = s[:st0] + "<style>\n" + css + "</style>" + s[st1:]

h0, h1 = cut('<header class="top">', '<div id="results" aria-live="polite"></div>', "shell head")
old_head = s[h0:h1]
searchbox = re.search(r'<div class="searchbox" id="searchbox">.*?</button>\s*</div>', old_head, re.S).group(0)
theme = re.search(r'<div class="theme" id="theme".*?</div>', old_head, re.S).group(0)
searchbox = searchbox[: searchbox.rfind("</div>")] + '<div class="chips" id="chips" aria-label="範例問題"></div></div>'
searchbox = sub1("寵物券要留幾張", "雪花穿什麼套", searchbox, "placeholder")
new_head = ('<div class="layout">\n<nav class="rail-l" aria-label="章節"><div class="brand"><b>E7 LOOKBOOK</b>'
            '<span>第七史詩・原石鑄界<br>我的陣容與新手攻略</span></div><div id="toc"></div>' + theme + '</nav>\n'
            '<div class="center"><header class="top">' + searchbox + '</header>\n<main>\n'
            '<div id="results" aria-live="polite"></div>')
s = s[:h0] + new_head + s[h1:]
sub1('<footer class="site" id="footer"></footer>\n  </main>\n  <aside class="ontoc rail" id="ontoc" aria-label="本章條目"></aside>\n</div>',
     '</main>\n<footer class="site" id="footer"></footer></div>\n<aside class="rail-r" id="ontoc" aria-label="本頁條目"></aside>\n</div>',
     label="layout tail")

# ---------- 6. 資料與畫面程式 ----------
SET_FILES = {"速度": "speed", "命中": "hit", "抵抗": "resist", "回擊": "riposte", "破滅": "destruction", "免疫": "immunity",
             "生命力": "health", "反擊": "counter", "追擊": "pursuit", "貫穿": "penetration", "弱化": "weakening", "暴擊": "critical",
             "激流": "torrent", "攻擊": "attack", "防禦": "defense", "傷口": "injury", "吸血": "lifesteal", "守護": "protection",
             "憤怒": "rage", "逆襲": "reversal", "開戰": "warfare", "復仇": "revenge", "全力": "fervor", "夾攻": "unity"}
icons = {"set": {}, "slot": {}}
for zh, f in SET_FILES.items():
    pth = ICONS / "sets" / f"set{f}.png"
    if not pth.exists() or pth.read_bytes()[:4] != bytes([0x89, 0x50, 0x4E, 0x47]):
        sys.exit(f"bad set icon {pth}")
    icons["set"][zh] = "data:image/png;base64," + base64.b64encode(pth.read_bytes()).decode()
for zh, f in {"項鍊": "necklace", "戒指": "ring", "鞋子": "boots"}.items():
    icons["slot"][zh] = "data:image/png;base64," + base64.b64encode((ICONS / "sets" / f"gear{f}.png").read_bytes()).decode()
art_names = {}
for page in json.loads((OFFICIAL / "artlist_zh-TW.json").read_text(encoding="utf-8")):
    for a in page["value"]["guide_list"]:
        art_names[a["artifact_code"]] = a["artifact_name"]
icons["art"] = {}
for f in sorted((ICONS / "arts").glob("*.webp")):
    if f.stem not in art_names:
        sys.exit(f"unknown artifact code {f.stem}")
    icons["art"][art_names[f.stem]] = "data:image/webp;base64," + base64.b64encode(f.read_bytes()).decode()
used_arts = {b["art"] for g in GEAR for b in g["builds"]} | {n for g in GEAR for n, _ in g["asia"]["arts"]}
if used_arts - set(icons["art"]):
    sys.exit(f"artifact icons missing: {used_arts - set(icons['art'])}")
matrix = {c: dict(v) for c, v in plan_data.MATRIX.items()}
for t in TEAMS:
    col = "騎士團戰" if t["mode"] == "gvg" else "競技場"
    for c in t["members"]:
        if c == "c2013":
            continue  # 殺手卡爾圖哈還沒有
        cell = matrix.setdefault(c, {})
        cell[col] = (cell.get(col, "") + "、" if cell.get(col) else "") + t["short"]
gear_sets = {g["code"]: {n for grp in g["builds"][0]["sets"] for n in grp[1]} for g in GEAR}
for c, xs in plan_data.PVE_SETS.items():
    gear_sets.setdefault(c, set()).update(xs)
gear_sets.setdefault("c1183", set()).add("反擊")  # 橘雪莉：木飛盾穿競技場商店的反擊套
farm = [dict(f, who=[c for c in gear_sets if gear_sets[c] & set(f["sets"])]) for f in plan_data.FARM]
plan = {"progress": plan_data.PROGRESS, "plan": plan_data.PLAN, "modes": plan_data.MATRIX_MODES,
        "matrix": matrix, "resources": plan_data.RESOURCES, "farm": farm,
        "status": plan_data.STATUS, "statusDate": plan_data.STATUS_DATE, "notShown": plan_data.NOT_SHOWN, "steps": plan_data.NEXT_STEPS}
mine = {"plan": plan, "gear": GEAR, "teams": TEAMS, "asiaPeriod": period, "g8Date": "2026-12-02", "icons": icons}
data_script = ("<script>\nconst AVATARS = " + json.dumps({"small": small, "big": big}) + ";\n"
               "const MINE = " + json.dumps(mine, ensure_ascii=False) + ";\n</script>\n<script>\nconst DATA = ")
sub1("<script>\nconst DATA = ", data_script, label="DATA script")
sub1("const done = new Set(JSON.parse(localStorage.getItem(STORE_KEY) || '[]'));",
     """// 勾選進度存檔壞掉或瀏覽器擋 storage 時，從空的開始，不要讓整頁停掉
let done;
try {
  const v = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
  done = new Set(Array.isArray(v) ? v : []);
} catch (e) { console.warn('讀不到勾選進度，從空的開始', e); done = new Set(); }""", label="done store")
sub1("// ---- 章節與條目都直接從頁面讀 ----", (HERE / "plan.js").read_text(encoding="utf-8") + "\n" + (HERE / "render.js").read_text(encoding="utf-8") + "\n// ---- 章節與條目都直接從頁面讀 ----")

sub1("docs[a.id] = { kind: 'entry', chapter: ch.title, title: a.querySelector('h3').textContent,",
     "docs[a.id] = { kind: 'entry', chapter: ch.title, title: a.dataset.label || a.querySelector('h3').textContent,", label="docs title")
sub1("id: el.id, label: el.matches('details') ? el.dataset.title : el.querySelector('h3').textContent,",
     "id: el.id, label: el.dataset.label || (el.matches('details') ? el.dataset.title : el.querySelector('h3').textContent),")

n0, n1 = cut("const li = c => `<li><a href=", "document.getElementById('content').prepend(mob);", "toc build")
s = s[:n0] + (HERE / "nav.js").read_text(encoding="utf-8") + s[n1:]

sp0, sp1 = cut("function spy() {", "  setItem(item);\n}", "spy")
s = s[:sp0] + """function spy() {
  if (document.body.classList.contains('searching') || !currentChapter) return;
  const line = document.querySelector('header.top').offsetHeight + 40;
  let item = null;
  for (const it of chapterItems[currentChapter] || []) {
    const el = document.getElementById(it.id);
    if (el && el.getBoundingClientRect().top <= line) item = it.id;
  }
  const items = chapterItems[currentChapter] || [];
  setItem(item || (items[0] && items[0].id));
}""" + s[sp1:]

sub1("""  const el = document.getElementById(id);
  if (!el) return;
  const det = el.closest('details');
  if (det) det.open = true;
  history.replaceState(null, '', '#' + id);
  el.scrollIntoView({ block: 'start' });
  spy();
  el.classList.add('flash');""", """  const el = document.getElementById(id);
  if (!el) return;
  const det = el.closest('details');
  if (det) det.open = true;
  history.replaceState(null, '', '#' + id);
  const sec = el.closest('section.chapter');
  if (sec) showChapter(sec.id);
  if (el.matches('section.chapter')) { window.scrollTo(0, 0); spy(); return; }
  el.scrollIntoView({ block: 'start' });
  spy();
  el.classList.add('flash');""", label="go")

hc0, hc1 = cut("window.addEventListener('hashchange', () => {", "spy();\n\n// ---- 我的角色", "hash + init")
s = s[:hc0] + """// 網址 # 後面亂碼時 decodeURIComponent 會丟錯，整段 script 就停了；解不開就當沒有 #
const hashId = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { console.warn('網址 # 無法解碼', e); return ''; } };
window.addEventListener('hashchange', () => {
  const id = hashId();
  if (id && document.getElementById(id)) go(id);
});
fitHeader();
if (hashId() && document.getElementById(hashId())) go(hashId());
else showChapter('ch-teams');
spy();

// ---- 我的角色""" + s[hc1:]

sub1("document.getElementById('chips').addEventListener('click', ev => {",
     """input.addEventListener('focus', () => document.body.classList.add('q-focus'));
input.addEventListener('blur', () => document.body.classList.remove('q-focus'));
document.getElementById('chips').addEventListener('mousedown', ev => ev.preventDefault());
document.getElementById('chips').addEventListener('click', ev => {""", label="chips")

sub1("""  const card = h => `<label class="roster-hero" data-code="${h.code}"><input type="checkbox" value="${h.code}">`""",
     """  const card = h => `<label class="roster-hero" data-code="${h.code}"><input type="checkbox" value="${h.code}">${avImg(h.code, '', false)}`""",
     label="roster card")
sub1("""    try { localStorage.setItem(KEY, JSON.stringify([...owned])); } catch (e) {
      msg('這個瀏覽器存不了勾選，重新整理後會消失。複製前別關頁面。', true);
    }""", """    try { localStorage.setItem(KEY, JSON.stringify([...owned])); } catch (e) {
      msg('這個瀏覽器存不了勾選，重新整理後會消失。複製前別關頁面。', true);
    }
    document.dispatchEvent(new CustomEvent('roster-change'));""", label="roster save")
sub1("勾選進度只存在這台裝置的瀏覽器。</p>'",
     "勾選進度只存在這台裝置的瀏覽器。</p>'\n  + '<p>角色頭像、神器圖示取自官方攻略圖鑑的圖片伺服器；套裝與部位圖示取自 Fribbels E7 Optimizer（GitHub）。圖像著作權屬 Smilegate。</p>'",
     label="footer credit")

OUT.write_text(s, encoding="utf-8", newline="\n")
print("wrote", OUT, len(s.encode("utf-8")), "bytes")
