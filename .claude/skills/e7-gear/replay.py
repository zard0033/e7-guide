"""拿實際強化紀錄回放：身上 +15 的裝備，照現在的規則會在哪一階被叫停。改門檻前後各跑一次。

python replay.py scan.json
"""
import collections, json, sys
import gear_check as g

T = {"att_rate": g.A, "att": "Attack", "max_hp_rate": g.H, "max_hp": "Health", "def_rate": g.D, "def": "Defense",
     "speed": g.S, "cri": g.CR, "cri_dmg": g.CD, "acc": g.EF, "res": g.RE}
data = json.load(open(sys.argv[1], encoding="utf-8"))
who = {h["id"]: h["name"] for h in data["heroes"]}
tally = collections.Counter()
for i in data["items"]:
    if i["enhance"] != 15 or i["rank"] != "Epic" or i["level"] < 85 or "gear" not in i or not who.get(i.get("p")):
        continue
    ops = [o for o in i["op"] if not (len(o) > 2 and o[2] == "u")]  # u＝重鑄加成
    if len(ops) != 10 or any(len(o) > 2 and o[2] == "c" for o in ops):  # c＝轉過屬性，還原不了
        tally["還原不了，略過"] += 1
        continue

    def at(n):
        subs = {}
        for o in ops[1:5 + n]:
            t = T[o[0]]
            x = subs.setdefault(t, [0, 0])
            x[0] += o[1] if t in g.FLAT or t == g.S else round(o[1] * 100)
            x[1] += 1
        return dict(slot=i["gear"], set=i["set"][:-3], lv=88 if i["level"] == 88 else 85, rank="Epic", e=n * 3,
                    main=i["main"]["type"], mv=None, subs=[(t, v, r) for t, (v, r) in subs.items()],
                    chaos="chaos" in (i.get("code") or ""), lock=True, owner=who[i["p"]])

    end = g.judge(at(5))
    ok = "達標" if max(end["p"], end["ps"]) >= 1 else "沒達標"
    stop = next((n * 3 for n in range(1, 5) if g.judge(at(n))["v"] == "停"), None)
    tally[f"最後{ok}，" + (f"會停在 +{stop}" if stop else "一路放行")] += 1
for k, v in sorted(tally.items()):
    print(k, v)
