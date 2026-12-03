"""Per-hero gear data. Game8 values from character pages fetched 2026-12-02 (local copies, not in the repo; see docs/roadmap.md);
artifact and set names converted with the official zh-TW/ja lists (api.onstove.com wearing-status)."""

G8 = "https://game8.jp/epic-seven/"
SNOW_URL = "https://forum.gamer.com.tw/Co.php?bsn=34880&sn=100311"
AL_URL = "https://forum.gamer.com.tw/Co.php?bsn=34880&sn=98634"

GEAR = [
    {
        "code": "c6005", "page": G8 + "713330",
        "builds": [
            {"name": "速度抵抗型", "use": "PvP", "art": "觀察者之眼",
             "sets": [[4, ["速度"]], [2, ["命中", "抵抗"]]], "main": None,
             "tgt": [["速度", "280"], ["生命", "15000–18000"], ["防禦", "1300"], ["抵抗", "50–150%"], ["命中", "0–100%"]],
             "why": "速度型。搶到先手的話，能用行動條提升促進隊友行動；為了 S1 的恐懼，多出來的屬性也可以放效果命中。"},
        ],
        "author": [["橘雪莉", "天秤穿速度套。", SNOW_URL]],
    },
    {
        "code": "c1176", "page": G8 + "714881",
        "builds": [
            {"name": "閃避反擊型", "use": "PvP", "art": "危險呢喃",
             "sets": [[4, ["回擊", "破滅"]], [2, ["免疫", "生命力"]]],
             "main": {"neck": "生命力＊也行（用破滅套時，爆傷仍容易維持）", "ring": "生命力＊", "boots": "速度或生命力＊", "src": "Game8"},
             "tgt": [["生命", "20000–25000"], ["攻擊", "2000–2500"], ["速度", "120–170"], ["暴擊", "100%"], ["爆傷", "250–300%"]],
             "why": "戒指建議生命力＊。破滅套的話，項鍊放生命力＊也比較容易維持爆傷。鞋子選生命力＊或速度，太慢會太依賴反擊，想泛用就選速度。考慮到神器之類的暈眩，副套裝選免疫。"},
        ],
        "author": [["橘雪莉", "雪花穿商店的傷口套（她說不想特地搞裝，暴擊率看運氣，只撐到 85%）。", SNOW_URL]],
    },
    {
        "code": "c1183", "page": G8 + "780995",
        "builds": [
            {"name": "生命特化型", "use": "PvP", "art": "與小同伴同行",
             "sets": [[6, ["生命力"], "2 件套 ×3，全身生命力"]], "main": None,
             "tgt": [["生命", "40000"], ["防禦", "2000"]],
             "why": "搭配神器把生命力拉到最高，用高耐久和回復量保護隊友。"},
            {"name": "反擊型", "use": "PvP", "art": "與小同伴同行",
             "sets": [[4, ["反擊"]], [2, ["生命力"]]], "main": None,
             "tgt": [["生命", "33000"], ["防禦", "2000"]],
             "why": "本體被攻擊時不留空檔的反擊型；生命力比生命特化型低一些，耐久會下降。"},
        ],
        "author": [["橘雪莉", "木飛盾（你確認就是艾絲黛）穿競技場商店的反擊套，加生命套、甚至速度套都可以。", SNOW_URL]],
    },
    {
        "code": "c6024", "page": G8 + "757863",
        "builds": [
            {"name": "反擊型", "use": "PvP", "art": "埃布利斯的寶劍",
             "sets": [[4, ["反擊"]], [2, ["免疫", "追擊"]]],
             "main": {"neck": "攻擊力＊或生命力＊", "ring": "攻擊力＊或生命力＊", "boots": "攻擊力＊或生命力＊", "src": "Game8"},
             "tgt": [["攻擊", "4000–4500"], ["生命", "18000"], ["防禦", "1500"], ["抵抗", "0–100%"]],
             "why": "重視攻擊力和生命力。想擋的減益多半 100% 左右擋不住，抵抗乾脆放 0 也沒問題。"},
            {"name": "速度追擊型", "use": "PvP", "art": "開闢之鎗",
             "sets": [[4, ["速度"]], [2, ["追擊"]]], "main": None,
             "tgt": [["攻擊", "4000–4500"], ["速度", "280"]],
             "why": "Game8 說明主要用在 RTA，讓對手誤判的速度型。"},
        ],
        "author": [],
    },
    {
        "code": "c2128", "page": G8 + "656492",
        "builds": [
            {"name": "破滅貫穿型", "use": "PvP・PvE", "art": "席格勒賽斯",
             "sets": [[4, ["破滅"]], [2, ["貫穿"]]], "main": None,
             "tgt": [["攻擊", "4000"], ["生命", "15000–18000"], ["速度", "150"], ["暴擊", "100%"], ["爆傷", "300%"]],
             "why": "被動讓她不會被上減益，所以不需要效果抵抗和免疫套；只要沒被貫穿防禦的攻擊一擊秒殺就一定能行動，所以速度也不用太高，重點是輸出屬性和撐得住的生命力。"},
            {"name": "速度型", "use": "PvP", "art": "藍玫瑰的尖刺",
             "sets": [[4, ["速度"]], [2, ["貫穿"]]], "main": None,
             "tgt": [["攻擊", "3800–4000"], ["速度", "200–230"], ["暴擊", "85%"], ["爆傷", "300–350%"]],
             "why": "瞄準光屬性諾托斯和起源拉斯的消滅，速度拉高，暴擊率壓在最低限度就好。"},
        ],
        "author": [],
    },
    {
        "code": "c5112", "page": G8 + "811021",
        "builds": [
            {"name": "最速型", "use": "PvP", "art": "黎明寶珠",
             "sets": [[4, ["速度"]], [2, ["命中"]]], "main": None,
             "tgt": [["速度", "300–310"], ["生命", "12000–14000"], ["命中", "0–150%"]],
             "why": "從最快出手，用技能冷卻增加拖住對手，靠隊友的攻擊決勝。Game8 也提到神器可用引導之光或光與暗。"},
            {"name": "速度追擊型", "use": "PvP", "art": "光與暗",
             "sets": [[4, ["速度"]], [2, ["追擊"]]], "main": None,
             "tgt": [["生命", "23000–25000"], ["速度", "180–230"], ["防禦", "1500–1700"], ["命中", "100%"]],
             "why": "利用防禦任務提高耐久；任務要受到 10 次攻擊才完成，所以自己也要耐打。"},
        ],
        "author": [],
    },
    {
        "code": "c2024", "page": G8 + "345072",
        "builds": [
            {"name": "最速型", "use": "PvP", "art": "意志昇華",
             "sets": [[4, ["速度"]], [2, ["命中"]]], "main": None,
             "tgt": [["速度", "300–315"], ["命中", "50–100%"]],
             "why": "靠神器和高速度上減益、幫隊友拉條。速度最優先，有餘裕再補效果命中。"},
            {"name": "速度追擊型", "use": "PvP", "art": "雷茵格爾特調飲料",
             "sets": [[4, ["速度", "弱化"]], [2, ["追擊"]]], "main": None,
             "tgt": [["攻擊", "5000–5500"], ["速度", "220–250"], ["命中", "100%"]],
             "why": "追加傷害型。選弱化套的話，降防的機率提高，追加傷害也跟著變多。"},
        ],
        "author": [["艾爾", "暗伊賽麗亞要記得別帶意志昇華拉條，免得對方天秤跟著拉條上來，開 S3 解掉「無法強化」。", AL_URL]],
        "warn": "艾爾提醒別帶意志昇華拉條，免得對方天秤跟著拉條上來，開 S3 解掉「無法強化」。",
    },
    {
        "code": "c2007", "page": G8 + "304384",
        "builds": [
            {"name": "泛用輸出型", "use": "PvP・PvE", "art": "雙刃下弦月",
             "sets": [[4, ["速度", "破滅"]], [2, ["暴擊", "激流"]]], "main": None,
             "tgt": [["攻擊", "3800"], ["速度", "200–230"], ["暴擊", "100%"], ["爆傷", "300%"]],
             "why": "主線和 PvP 都好用的泛用型。速度以 200～230 為準，其他拉輸出屬性。"},
            {"name": "反擊閃避型", "use": "PvP", "art": "危險呢喃",
             "sets": [[4, ["反擊", "回擊"]], [2, ["免疫"]]], "main": None,
             "tgt": [["攻擊", "3500"], ["生命", "18000"], ["速度", "150–180"], ["暴擊", "100%"]],
             "why": "搭配神器把閃避率拉到 90% 的反擊型，用反擊和減益轉移對付打全體的隊伍。"},
        ],
        "author": [],
    },
    {
        "code": "c5110", "page": G8 + "642527",
        "builds": [
            {"name": "反擊型", "use": "PvP", "art": "如夢假日",
             "sets": [[4, ["反擊", "回擊"]], [2, ["貫穿", "激流"]]], "main": None,
             "tgt": [["攻擊", "4000"], ["生命", "12000"], ["速度", "150–180"], ["爆傷", "300%"]],
             "why": "放進偏耐打的隊伍，重視輸出屬性，生命力也拉高。"},
            {"name": "速度型", "use": "PvP・PvE", "art": "如夢假日",
             "sets": [[4, ["速度"]], [2, ["貫穿"]]], "main": None,
             "tgt": [["攻擊", "3800"], ["速度", "250"], ["爆傷", "300%"]],
             "why": "速度拉高，配合隊友的先手和協攻搶回合。"},
        ],
        "author": [],
    },
]

# 隊伍：成員依卡片順序，第一個是前排。文字之後由 build.py 從原 my-teams 卡片取出，避免重打。
TEAMS = [
    {"id": "team-gvg-d1", "mode": "gvg", "members": ["c6005", "c1176", "c2128"]},
    {"id": "team-gvg-d2", "mode": "gvg", "members": ["c1183", "c6024", "c5110"]},
    {"id": "team-gvg-a1", "mode": "gvg", "members": ["c5112", "c2024", "c2007"]},
    {"id": "team-gvg-a2", "mode": "gvg", "members": ["c1183", "c6005", "c6024"]},
    {"id": "team-arena-d", "mode": "arena", "members": ["c6005", "c1176", "c1183", "c2128"]},
    {"id": "team-arena-a1", "mode": "arena", "members": ["c5112", "c2024", "c2007", "c6005"]},
    {"id": "team-arena-a2", "mode": "arena", "members": ["c2013", "c1176", "c6005", "c1183"]},
]

# 主屬性：社群來源（2026-12-02 研究 agent 查證，原文與網址存於本機，不在 repo；位置見 docs/roadmap.md）。
# 每列照來源原文翻成中文；None＝該來源沒寫這個部位。
# 攻擊力、生命力、防禦力照原文標 %（原文寫 HP%、Attack % 之類）或（固定值）；原文沒寫、或原文打不開的標＊，不自己補。
TOOLS = "epic7tools.dev"
BARON = "e7baron.com"
E7X = "epic7x.com"
MAINS = {
    "c6005": [
        {"src": BARON, "url": "https://e7baron.com/guides/lady-of-the-scales-build-guide", "date": "約 2025-12", "build": "PvP，速度＋抵抗",
         "neck": "效果抵抗或生命力%", "ring": "生命力%或防禦力%", "boots": "速度",
         "note": "巴哈 15663（2026）寫效果抵抗主屬性只出在戒指、項鍊沒有，跟這列的項鍊說法衝突。"},
        {"src": TOOLS, "url": "https://epic7tools.dev/heroes/lady-of-the-scales/", "date": "2026-11-20", "build": "速度 ×4＋免疫 ×2",
         "neck": "生命力%", "ring": "效果抵抗", "boots": "速度", "note": ""},
    ],
    "c1176": [
        {"src": BARON, "url": "https://e7baron.com/guides/setsuka-build-guide", "date": "約 2025-12", "build": "反擊＋免疫",
         "neck": "暴擊傷害", "ring": "生命力%", "boots": "速度", "note": "副屬性能湊到速度目標的話，鞋子也可以生命力%。"},
        {"src": TOOLS, "url": "https://epic7tools.dev/heroes/setsuka/", "date": "2026-11-20", "build": "回擊 ×4＋免疫 ×2",
         "neck": "暴擊率", "ring": "生命力%", "boots": "生命力%", "note": ""},
    ],
    "c1183": [
        {"src": TOOLS, "url": "https://epic7tools.dev/heroes/estelle/", "date": "2026-11-20", "build": "反擊 ×4＋免疫 ×2",
         "neck": "暴擊傷害", "ring": "生命力%", "boots": "生命力%", "note": "想比對手先動的話，鞋子換速度。"},
    ],
    "c6024": [
        {"src": TOOLS, "url": "https://epic7tools.dev/heroes/monarch-of-the-sword-iseria/", "date": "2026-11-23", "build": "反擊 ×4＋追擊 ×2",
         "neck": "攻擊力%", "ring": "攻擊力%", "boots": "生命力%", "note": "對手是減益隊的話，戒指換效果抵抗。"},
        {"src": "巴哈 Azraeldesire", "url": "https://forum.gamer.com.tw/C.php?bsn=34880&snA=15266", "date": "2026-02-09", "build": "PvP／騎士團",
         "neck": None, "ring": None, "boots": None,
         "note": "原文「目前平均配置在 攻擊4000(右2攻%+1生命%)~5000(右3攻％)」，只說右邊三件的比例，沒指定哪個部位。"},
    ],
    "c2128": [
        {"src": E7X, "url": "https://epic7x.com/character/bystander-hwayoung/", "date": "沒寫", "build": "破滅＋貫穿",
         "neck": "暴擊傷害", "ring": "攻擊力%", "boots": "速度", "note": ""},
        {"src": "巴哈 saber611522", "url": "https://forum.gamer.com.tw/C.php?bsn=34880&snA=14583", "date": "2025-01-07", "build": "破滅＋貫穿",
         "neck": None, "ring": None, "boots": "生命力＊或速度", "note": "回覆單一玩家：破滅貫穿的身板太軟，鞋子主屬性改生命＊或速度。"},
    ],
    "c5112": [
        {"src": TOOLS, "url": "https://epic7tools.dev/heroes/uncharted-pioneer-politis/", "date": "2026-11-28", "build": "速度 ×4＋追擊 ×2",
         "neck": "生命力%", "ring": "效果命中", "boots": "速度", "note": "唯一的來源。"},
    ],
    "c2024": [
        {"src": TOOLS, "url": "https://epic7tools.dev/heroes/briar-witch-iseria/", "date": "2026-11-20", "build": "速度 ×4＋暴擊 ×2",
         "neck": "暴擊傷害", "ring": "攻擊力%", "boots": "速度", "note": ""},
        {"src": E7X, "url": "https://epic7x.com/character/briar-witch-iseria/", "date": "沒寫", "build": "速度＋暴擊",
         "neck": "暴擊傷害", "ring": "攻擊力%", "boots": "速度", "note": ""},
        {"src": "巴哈 a0935025688", "url": "https://forum.gamer.com.tw/C.php?bsn=34880&snA=12870", "date": "2023-02-27（舊文）", "build": "攻擊套，競技場核爆隊",
         "neck": "攻擊力＊", "ring": "攻擊力＊", "boots": None, "note": ""},
    ],
    "c2007": [
        {"src": TOOLS, "url": "https://epic7tools.dev/heroes/arbiter-vildred/", "date": "2026-11-23", "build": "速度 ×4＋暴擊 ×2",
         "neck": "暴擊傷害", "ring": "攻擊力%", "boots": "速度", "note": "暴擊率不夠的話，項鍊換暴擊率。"},
        {"src": BARON, "url": "https://e7baron.com/guides/arbiter-vildred-build-guide", "date": "約 2025-12", "build": "競技場／騎士團，速度＋暴擊或破滅＋激流",
         "neck": "暴擊傷害", "ring": "攻擊力%", "boots": "速度", "note": ""},
        {"src": E7X, "url": "https://epic7x.com/character/arbiter-vildred/", "date": "沒寫", "build": "破滅＋暴擊",
         "neck": "暴擊傷害", "ring": "攻擊力%", "boots": "攻擊力%", "note": "同頁另一套速度＋暴擊：暴擊傷害／攻擊力%／速度。"},
    ],
    "c5110": [
        {"src": TOOLS, "url": "https://epic7tools.dev/heroes/afternoon-soak-flan/", "date": "2026-11-20", "build": "破滅 ×4＋貫穿 ×2",
         "neck": "暴擊傷害", "ring": "攻擊力%", "boots": "速度", "note": ""},
        {"src": BARON, "url": "https://e7baron.com/guides/afternoon-soak-flan-build-guide", "date": "約 2025-12", "build": "破滅／速度／吸血＋貫穿",
         "neck": "暴擊傷害", "ring": "攻擊力%", "boots": "速度", "note": "不需要暴擊率。"},
        {"src": E7X, "url": "https://epic7x.com/character/afternoon-soak-flan/", "date": "沒寫", "build": "速度＋暴擊",
         "neck": "暴擊傷害", "ring": "攻擊力%", "boots": "速度", "note": ""},
    ],
}
for _g in GEAR:
    _g["mains"] = MAINS.get(_g["code"], [])
