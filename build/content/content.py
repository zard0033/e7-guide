from c_modes import ABYSS, STORY
from c_other import MODE_ITEMS
from c_rest import DAILY, FAQ, GEAR, PVP, RES
from c_roster import ROSTER
from c_start import DAY1, GUIDE, OVERVIEW, START
from c_team_items import TEAM_ITEMS

TEAM = dict(id='core-team', num='三', short='練誰', title='練誰：PVE 前期的固定班底', intro=(
    '<p>先講結論，再講每隻怎麼拿、養到多少。最後用官方的原石鑄界數據和作者的實戰紀錄對照。</p>'), items=TEAM_ITEMS)
MODES = dict(id='ch-modes', num='八', short='其他單人模式', title='其他單人模式：討伐、異界之隙、祭壇、星座', items=MODE_ITEMS)

CHAPTERS = [OVERVIEW, START, TEAM, DAY1, GUIDE, STORY, ABYSS, MODES, RES, DAILY, GEAR, PVP, FAQ, ROSTER]
SITE_SUB = '原石鑄界・單人 PVE 為主'
EXAMPLES = ['前期要練誰', '討伐用誰', '寵物券要留幾張', '沒有斐妮怎麼辦', '體力太多怎麼存', '深淵92怎麼打']
EXTRA_SYNONYMS = [
    ['暗槍', '蘿里娜', '指揮官蘿里娜'], ['拉斯', '冒險家拉斯'], ['光拉斯', '起源拉斯', '五星光拉斯'],
    ['暗水奶', '罪戾的安潔莉卡'], ['水城主', '尤貝烏斯'], ['毒弓', '奇麗絲'], ['火芙蘭', '午時戲水芙蘭'],
    ['光帕', '司令官帕貝爾'], ['光艾庭', '救援者艾庭'], ['白日夢', '白日夢小丑'], ['光泰悟', '繼承人太悟'],
    ['暗迪埃妮', '黑暗牧者迪埃妮'], ['暗卡爾圖哈', '殺手卡爾圖哈'], ['光賽娜', '龍之伴侶賽娜'], ['光露娜', '新月露娜'],
    ['光泰妮', '湖畔魔女泰妮布里雅'], ['火泰妮', '泰妮布里雅'], ['瑞兒', '光之瑞兒'],
    ['暗和英', '旁觀者和英'], ['暗伊賽麗亞', '灰光森林的伊賽麗亞'], ['暗艾庭', '轉學生艾庭'], ['暗維爾蘿娜', '一輪孤月維爾蘿娜'],
    ['雙足飛龍', '飛龍', '龍討伐'], ['魔像', '哥雷姆'], ['報喪妖', '女妖'],
    ['成長的庇護', '庇護'], ['神獸', '杰翁', '神獸杰翁'], ['異界傳說級別裝備', '煙裝', '異界裝'],
    ['故事召喚', '選擇召喚'], ['光輝的里程碑', '里程碑', '里程'], ['5★月光英雄選擇券', '光暗自選', '五星自選'],
]
OVERRIDE_DROPPED = {}
