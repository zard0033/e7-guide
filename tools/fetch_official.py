"""抓官方攻略圖鑑（亞服）的穿戴統計與名稱表。

網站用的寫進 content/official/：last_update.json、eq_<代碼>.json、ar_<代碼>.json（角色取 content/mine/gear.json）、artlist_zh-TW.json。
只當對照用的寫進 tools/official-names/：equiplist_ja.json、equiplist_zh-TW.json（Game8 日文套裝名對官方中文）、artlist_ja.json。
stats.json（深淵與討伐的出場比重）不是這支抓的，不會動到。
用法：python tools/fetch_official.py
"""
import json
import pathlib
import sys
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / "content" / "official"
NAMES = ROOT / "tools" / "official-names"
BASE = "https://api.onstove.com/pub-meta/v1.0/epic7/guide/wearing-status"
HEROES = [g["code"] for g in json.loads((ROOT / "content" / "mine" / "gear.json").read_text(encoding="utf-8"))["gear"]]


def get(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.loads(r.read().decode("utf-8"))
    if data.get("code") != 0:
        sys.exit(f"bad response {url}: {str(data)[:200]}")
    return data


def save(out: pathlib.Path, name: str, data: object) -> None:
    out.mkdir(parents=True, exist_ok=True)
    (out / name).write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8", newline="\n")


save(SITE, "last_update.json", get(f"{BASE}/last-update-time?world_code=world_asia"))
for h in HEROES:
    save(SITE, f"eq_{h}.json", get(f"{BASE}/hero-equip-ranking?world_code=world_asia&lang_code=zh-TW&hero_code={h}&current_page=1"))
    save(SITE, f"ar_{h}.json", get(f"{BASE}/hero-artifact-ranking?world_code=world_asia&lang_code=zh-TW&hero_code={h}&current_page=1"))
for lang in ["zh-TW", "ja"]:
    save(NAMES, f"equiplist_{lang}.json", get(f"{BASE}/equip-list?world_code=world_asia&lang_code={lang}&current_page=1&is_paging=N"))
    pages, p = [], 1
    while True:
        d = get(f"{BASE}/artifact-list?world_code=world_asia&lang_code={lang}&current_page={p}&is_paging=Y")
        pages.append(d)
        v = d["value"]
        lst = v.get("guide_list") or v.get("list") or []
        if not lst or p >= 20:
            break
        p += 1
    save(SITE if lang == "zh-TW" else NAMES, f"artlist_{lang}.json", pages)
print("ok", HEROES)
