"""逐件判定裝備：衝、次衝、續、停、放著、可賣、問賣。規則見同資料夾 SKILL.md。

掃描檔整批：python gear_check.py scan.json [--since 舊scan.json] [--all]
單件（照遊戲畫面打）：python gear_check.py --one "鎧甲 速度 85 紅 +6 主防 | 生%5 速6/2 傷8/2 暴4"
  副屬性寫「名稱+數值」，跳過的後面加 /次數（含初始那次），不寫就當 1。
  名稱：攻% 攻 生% 生 防% 防 速 暴 傷 命 抗；等級色：紅、紫、異（異界傳說）。
"""
import argparse, functools, json, re, sys

sys.stdout.reconfigure(encoding="utf-8")

ZH = {"攻%": "AttackPercent", "攻": "Attack", "生%": "HealthPercent", "生": "Health", "防%": "DefensePercent",
      "防": "Defense", "速": "Speed", "暴": "CriticalHitChancePercent", "傷": "CriticalHitDamagePercent",
      "命": "EffectivenessPercent", "抗": "EffectResistancePercent"}
SHORT = {v: k for k, v in ZH.items()}
SLOT = {"武器": "Weapon", "頭盔": "Helmet", "鎧甲": "Armor", "項鍊": "Necklace", "戒指": "Ring", "鞋": "Boots", "鞋子": "Boots"}
SLOT_ZH = {v: k for k, v in SLOT.items()}
SETS = {"攻擊": "Attack", "防禦": "Defense", "生命": "Health", "速度": "Speed", "暴擊": "Critical", "命中": "Hit",
        "破滅": "Destruction", "吸血": "Lifesteal", "反擊": "Counter", "抵抗": "Resist", "夾攻": "Unity", "憤怒": "Rage",
        "免疫": "Immunity", "貫穿": "Penetration", "復仇": "Revenge", "傷口": "Injury", "守護": "Protection",
        "激流": "Torrent", "全力": "Fervor", "回擊": "Riposte", "逆襲": "Reversal", "追擊": "Pursuit", "開戰": "Warfare", "弱化": "Weakening"}
SET_ZH = {v: k for k, v in SETS.items()}

# 遊戲內裝備分數的權重（Epic7Tools；12/30 用遊戲畫面核對）
W = {"Speed": 2, "CriticalHitChancePercent": 1.6, "CriticalHitDamagePercent": 1.14,
     "Attack": .0972, "Defense": .135, "Health": .02}
MAIN_W = {"Attack": .0495, "Defense": .084, "Health": .009}
MAIN_BY_STAGE = {0: 5, 3: 8, 6: 11, 9: 14, 12: 18, 15: 25}
POWDER = {0: 0, 3: 18, 6: 60, 9: 158, 12: 349, 15: 730}  # 85 級紅裝，遊戲內預覽

# 每次跳的數值分布：11 份掃描檔合併的實際次數
JUMP = {85: {"pct": {4: 41, 5: 89, 6: 119, 7: 67, 8: 28}, "Speed": {2: 29, 3: 111, 4: 48},
             "CriticalHitChancePercent": {3: 32, 4: 95, 5: 20}, "CriticalHitDamagePercent": {4: 19, 5: 31, 6: 38, 7: 21}},
        88: {"pct": {5: 35, 6: 45, 7: 86, 8: 42, 9: 42}, "Speed": {3: 36, 4: 54, 5: 5},
             "CriticalHitChancePercent": {3: 6, 4: 19, 5: 24, 6: 13}, "CriticalHitDamagePercent": {4: 5, 5: 2, 6: 16, 7: 10, 8: 3}},
        # 異界傳說沒有實測跳幅，照「只跳高」假設
        "chaos": {"pct": {7: 1, 8: 1}, "Speed": {4: 1}, "CriticalHitChancePercent": {5: 1}, "CriticalHitDamagePercent": {6: 1, 7: 1}}}
# 重鑄加成，依該條被跳中的次數（含初始）；出自 Fribbels reforge.js
REFORGE = {"pct": [0, 1, 3, 4, 5, 7, 8], "Speed": [0, 0, 1, 2, 3, 4, 4],
           "CriticalHitChancePercent": [0, 1, 2, 3, 4, 5, 6], "CriticalHitDamagePercent": [0, 1, 2, 3, 4, 6, 7]}

A, H, D, S = "AttackPercent", "HealthPercent", "DefensePercent", "Speed"
CR, CD, EF, RE = "CriticalHitChancePercent", "CriticalHitDamagePercent", "EffectivenessPercent", "EffectResistancePercent"
# 用途：有效副屬性、右三件可用主屬性
USE = {"攻擊輸出": ({A, CR, CD, S}, {A, CR, CD, S}),
       "生命輸出": ({H, CR, CD, D, S}, {H, CR, CD, S}),
       "防禦輸出": ({D, CR, CD, H, S}, {D, CR, CD, S}),
       "坦補": ({H, D, S, RE}, {H, D, S, RE}),
       "控場": ({S, EF, H, D}, {S, EF, H, D}),
       "燒傷炸彈": ({A, EF, S}, {A, EF, S})}
DMG = {"攻擊輸出", "生命輸出", "防禦輸出"}
SET_USE = {"Attack": {"攻擊輸出", "燒傷炸彈"}, "Destruction": DMG, "Critical": DMG, "Rage": DMG, "Torrent": DMG, "Penetration": DMG,
           "Lifesteal": DMG, "Hit": {"控場", "燒傷炸彈"}, "Resist": {"坦補"}, "Protection": {"坦補"}}
FLAT = {"Attack", "Defense", "Health"}


def kind(t):
    return t if t in ("Speed", CR, CD) else "pct"


def score(subs):
    return sum(W.get(t, 1) * v for t, v, _ in subs)


@functools.lru_cache(None)
def line(k, lv, rolls, hits, reforge):
    """一條副屬性再中 hits 次後，多拿到的分數分布。"""
    w = W.get(k, 1)
    dist = {0: 1.0}
    j = JUMP[lv][k]
    n = sum(j.values())
    for _ in range(hits):
        new = {}
        for a, p in dist.items():
            for v, c in j.items():
                new[a + v] = new.get(a + v, 0) + p * c / n
        dist = new
    add = REFORGE[k][min(rolls + hits, 6)] if reforge else 0
    return {round((v + add) * w * 2) / 2: p for v, p in dist.items()}


@functools.lru_cache(None)
def outcome(state, lv, left, reforge, lines):
    """state：各有效副屬性的 (種類, 已中次數)。回傳最後多拿到的有效分分布。lines：會被跳到的條數。"""
    miss = lines - len(state)
    table = {(0, 0.0): 1.0}
    from math import comb
    for idx, (k, r) in enumerate(state):
        new = {}
        for (used, sc), p in table.items():
            rest = left - used
            for h in range(rest + 1):
                q = comb(rest, h)
                for v, pv in line(k, lv, r, h, reforge).items():
                    key = (used + h, sc + v)
                    new[key] = new.get(key, 0) + p * q * pv
        table = new
    out = {}
    for (used, sc), p in table.items():
        out[sc] = out.get(sc, 0) + p * (miss ** (left - used)) / lines ** left
    return out


def uses(it):
    ok = SET_USE.get(it["set"], set(USE))
    for u in USE:
        if u in ok and (it["slot"] in ("Weapon", "Helmet", "Armor") or it["main"] in USE[u][1]):
            yield u


def level_key(it):
    return "chaos" if it["chaos"] else 88 if it["lv"] == 88 else 85


def lefts(it):
    """剩幾跳會落在現有副屬性上、共幾條。紫裝 +12 那跳是長出第四條，不計分（保守）。"""
    left = (15 - it["e"]) // 3
    lines = len(it["subs"])
    if it["rank"] == "Heroic" and lines == 3:
        return max(left - 1, 0), 3
    return left, 4


def chance(it, valid, target, lines=None):
    left, n = lefts(it)
    st = tuple(sorted((kind(t), r) for t, _, r in it["subs"] if t in valid))
    now = sum(W.get(t, 1) * v for t, v, _ in it["subs"] if t in valid)
    dist = outcome(st, level_key(it), left, it["lv"] == 85, lines or n)
    return sum(p for v, p in dist.items() if now + v >= target)


# 四條都有用時，各階段放心續的遊戲顯示分（咔兔）
KEEP = {6: 48, 9: 58, 12: 68}


def useful(it, u):
    return sum(t in USE[u][0] for t, _, _ in it["subs"])


def misses(it, u):
    """跳到廢屬性幾次。"""
    return sum(r - 1 for t, _, r in it["subs"] if t not in USE[u][0])


def go_on(it):
    """續衝。紅裝：四條有用看顯示分，三條有用容許歪一次（咔兔）；另外留一條高速的路。紫裝看機率。"""
    if it["rank"] != "Epic":
        return max(it["p"], it["ps"]) >= (.15 if it["e"] < 9 else 1 / 3)
    if it["e"] < 6:
        return True
    if it["ps"] >= (.15 if it["e"] < 9 else 1 / 3):
        return True
    stage = it["e"] // 3 * 3
    if it["n"] == 4:  # 對任一用途四條有用就只看分數，不拿別的用途當三條有用放行
        return it["shown"] >= KEEP[stage]
    return any(useful(it, u) == 3 and misses(it, u) <= 1 for u in uses(it))


def judge(it, target=65, speed_goal=15):
    it["sub"] = score(it["subs"])
    base = MAIN_BY_STAGE[it["e"] // 3 * 3]
    if it["main"] in MAIN_W and it.get("mv"):
        base = it["mv"] * MAIN_W[it["main"]]
    it["shown"] = int(it["sub"] + base + 1e-6)
    best = max(((chance(it, USE[u][0], target), sum(W.get(t, 1) * v for t, v, _ in it["subs"] if t in USE[u][0]), u) for u in uses(it)),
               default=(0, 0, "無"))
    it["p"], it["eff"], it["use"] = best
    it["n"] = max((useful(it, u) for u in uses(it)), default=0)
    spd = next(((v, r) for t, v, r in it["subs"] if t == S), None)
    it["ps"] = 0
    if spd:
        left, n = lefts(it)
        d = outcome((("Speed", spd[1]),), level_key(it), left, it["lv"] == 85, n)
        it["ps"] = sum(p for v, p in d.items() if spd[0] + v / 2 >= speed_goal)
    sv = spd[0] if spd else 0
    p = max(it["p"], it["ps"])
    if it["rank"] not in ("Epic", "Heroic") or it["lv"] < 85:
        v = "列清單"
    elif it["e"] >= 15:
        v = "已滿"
    elif it["e"] >= 3:
        v = "續" if go_on(it) else "停"
    elif it["rank"] == "Epic" and it["n"] == 4:
        v = "衝"
    elif it["rank"] == "Epic" and it["n"] == 3 and it["shown"] >= 28:
        v = "次衝"
    elif it["rank"] == "Heroic" and it["shown"] < 24:
        v = "可賣"
    elif it["shown"] < 28 and sv < 4 and not (sv == 3 and any(S in USE[u][0] and sum(t in USE[u][0] for t, _, _ in it["subs"]) >= 3 for u in uses(it))):
        v = "可賣"
    else:
        v = "放著"
    if v == "可賣" and (it["chaos"] or it["lock"] or it["owner"]):
        v = "放著"
    # 有三條有效、一條廢屬性、但有一條廢屬性：魔力控制鎖掉那條再算一次
    it["pm"] = None
    if it["e"] == 0 and it["rank"] == "Epic" and it["n"] == 3 and it["use"] != "無":
        it["pm"] = chance(it, USE[it["use"]][0], target, lines=3)
    if v == "放著" and not (it["chaos"] or it["lock"] or it["owner"]) and p < .05 and (it["pm"] or 0) < .5:
        v = "問賣"
    it["v"] = v
    return it


def from_scan(path):
    data = json.load(open(path, encoding="utf-8"))
    who = {h["id"]: h["name"] for h in data["heroes"]}
    out = []
    for i in data["items"]:
        if "gear" not in i or not i.get("substats"):
            continue
        out.append(dict(id=i["id"], slot=i["gear"], set=i["set"][:-3], lv=i["level"], rank=i["rank"], e=i["enhance"],
                        main=i["main"]["type"], mv=i["main"]["value"] if i["enhance"] == 15 and i["main"]["type"] in MAIN_W else None,
                        subs=[(s["type"], s["value"], s.get("rolls") or 1) for s in i["substats"]],
                        chaos="chaos" in (i.get("code") or ""), lock=bool(i.get("l")), owner=who.get(i.get("p"))))
    return out


def from_text(t):
    head, subs = t.split("|")
    it = dict(id=0, chaos=False, rank="Epic", e=0, lv=85, main=None, mv=None, lock=False, owner=None, set=None, slot=None)
    for w in head.split():
        if w in SLOT: it["slot"] = SLOT[w]
        elif w in SETS: it["set"] = SETS[w]
        elif w in ("85", "88", "90"): it["lv"] = int(w)
        elif w in ("紅", "紫", "異"): it["rank"], it["chaos"] = ("Heroic" if w == "紫" else "Epic"), w == "異"
        elif re.fullmatch(r"\+\d+", w): it["e"] = int(w[1:])
        elif w[0] == "主" and w[1:] in ZH: it["main"] = ZH[w[1:]]
        else: raise SystemExit(f"看不懂：{w}")
    if not (it["slot"] and it["set"] and it["main"]):
        raise SystemExit("部位、套裝、主屬性都要寫")
    it["subs"] = []
    for w in subs.split():
        m = re.fullmatch(r"(攻%|生%|防%|攻|生|防|速|暴|傷|命|抗)(\d+)(?:/(\d))?", w)
        if not m: raise SystemExit(f"看不懂副屬性：{w}")
        it["subs"].append((ZH[m[1]], int(m[2]), int(m[3] or 1)))
    hits = sum(r for _, _, r in it["subs"]) - (3 if it["rank"] == "Heroic" else 4)
    if hits != it["e"] // 3:
        raise SystemExit(f"跳的次數對不上：+{it['e']} 應該跳了 {it['e'] // 3} 次，寫了 {hits} 次")
    return it


def show(it):
    subs = " ".join(f"{SHORT[t]}{v}" + (f"/{r}" if r > 1 else "") for t, v, r in it["subs"])
    tag = "異" if it["chaos"] else "紅" if it["rank"] == "Epic" else "紫"
    extra = f" 鎖廢屬性 {it['pm']:.0%}" if it["pm"] is not None else ""
    return (f"{it['v']}｜{SLOT_ZH[it['slot']]} {SET_ZH.get(it['set'], it['set'])} {it['lv']}{tag}+{it['e']} 主{SHORT[it['main']]}｜{subs}｜"
            f"顯示約 {it['shown']}｜{it['use']} 有效 {it['eff']:.0f}｜達標 {it['p']:.0%} 速15+ {it['ps']:.0%}{extra}"
            + (f"｜{it['owner']}" if it["owner"] else "") + ("｜鎖" if it["lock"] else ""))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("scan", nargs="?")
    ap.add_argument("--one")
    ap.add_argument("--since", help="只看這份舊掃描檔之後新拿到的")
    ap.add_argument("--target", type=float, default=65, help="重鑄後有效分目標（預設 65，約等於顯示 91）")
    ap.add_argument("--all", action="store_true", help="連已滿、可賣的也逐件列")
    a = ap.parse_args()
    if a.one:
        return print(show(judge(from_text(a.one), a.target)))
    if not a.scan:
        ap.error("要給掃描檔或 --one")
    items = from_scan(a.scan)
    if a.since:
        old = {i["id"] for i in from_scan(a.since)}
        items = [i for i in items if i["id"] not in old]
    for i in items:
        judge(i, a.target)
    groups = {}
    for i in items:
        groups.setdefault(i["v"], []).append(i)
    print("、".join(f"{k} {len(v)}" for k, v in groups.items()))
    for v in ("續", "停", "衝", "次衝", "放著", "列清單") + (("可賣", "問賣", "已滿") if a.all else ()):
        for i in sorted(groups.get(v, []), key=lambda i: -max(i["p"], i["ps"])):
            print(show(i))


if __name__ == "__main__":
    main()
