"""Fetch official Epic Seven guide wear stats (Asia) and name lists into a fresh data dir."""
import json
import pathlib
import sys
import urllib.request

OUT = pathlib.Path(__file__).resolve().parent / "data" / "official"
OUT.mkdir(parents=True, exist_ok=True)
BASE = "https://api.onstove.com/pub-meta/v1.0/epic7/guide/wearing-status"
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from gear_data import GEAR  # noqa: E402
HEROES = [g["code"] for g in GEAR]


def get(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.loads(r.read().decode("utf-8"))
    if data.get("code") != 0:
        sys.exit(f"bad response {url}: {str(data)[:200]}")
    return data


def save(name: str, data: dict) -> None:
    (OUT / name).write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")


save("last_update.json", get(f"{BASE}/last-update-time?world_code=world_asia"))
for h in HEROES:
    save(f"eq_{h}.json", get(f"{BASE}/hero-equip-ranking?world_code=world_asia&lang_code=zh-TW&hero_code={h}&current_page=1"))
    save(f"ar_{h}.json", get(f"{BASE}/hero-artifact-ranking?world_code=world_asia&lang_code=zh-TW&hero_code={h}&current_page=1"))
for lang in ["zh-TW", "ja"]:
    save(f"equiplist_{lang}.json", get(f"{BASE}/equip-list?world_code=world_asia&lang_code={lang}&current_page=1&is_paging=N"))
    pages, p = [], 1
    while True:
        d = get(f"{BASE}/artifact-list?world_code=world_asia&lang_code={lang}&current_page={p}&is_paging=Y")
        pages.append(d)
        v = d["value"]
        lst = v.get("guide_list") or v.get("list") or []
        if not lst or p >= 20:
            break
        p += 1
    save(f"artlist_{lang}.json", pages)
print("ok", sorted(x.name for x in OUT.iterdir()))
