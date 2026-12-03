import json
from pathlib import Path

from h import link, p, table, team, tldr, ul

_data = json.loads((Path(__file__).resolve().parent / 'data.json').read_text(encoding='utf-8'))


def stage_ids(tag):
    ids = [e['id'] for e in _data['entries'] if e.get('stage') and e['tags'] == tag]
    if not ids:
        raise SystemExit(f'沒有關卡屬於 {tag}')
    return ids


def lead(x):
    return f'<p class="lead">{x}</p>'


STORY = dict(id='ch-story', num='六', short='主線', title='主線 Episode 3–6', items=[
    dict(id='story-general', title='通用打法：一隊打到底，要求水屬才換人', refs=['story-general'],
         q=['主線用什麼隊', '主線卡關'], html=(
        tldr(
            '沒要求水屬的關卡：' + team('暗槍', '拉斯', '暗刺', '木刺') + '，全穿里程送的 +15 裝備。',
            '要求放水屬（3-2、3-6、3-8-7 等）：把暗槍換成斐妮，打完再換回來。',
            'Episode 5 起布里克常上場；速查表沒列的關卡，作者都是 auto 一次過或手動一次過。',
        )
        + ul('進第三世界之前，先幫拉斯轉職：用委託戰鬥打火、暗精靈祭壇的地獄級湊素材。技能樹先簡單點。',
             '第三世界開始，注意畫面中下方交易所左邊的紅點。有些章節要先點開，裡面的條件才會開始計算（大約到 3-5、3-6 都是這樣）。',
             '第三世界打完會跳到第四世界。記得回 3-10，會多出 3-10-11，打了拿神器。',
             '3-4 前後暗槍的轉職任務（打 1500 隻怪）差不多解完，先去轉職。')
        + p('手動關常見的動作是「燒魂」：消耗戰鬥中累積的靈魂，強化技能效果。作者打王常用的流程是拉斯燒魂放二技破防，再讓暗槍燒魂開大收尾。')
    )),
    dict(id='copy-teams', title='打不過怎麼辦', refs=['copy-teams'], q=['打不過', '卡關怎麼辦', '攻掠情報'], html=(
        ul('大部分副本下方都有「<strong>攻掠情報</strong>」，找一隊自己有的角色照抄，打一遍就知道要幹嘛。',
           '手動燒魂，用拉斯二技破防夾攻。',
           '借好友或系統支援的 60 等角色。作者通常直接點第一個支援（多半是系統給的）。',
           '討伐的難度已經下修，現在很好打。')
    )),
    dict(id='stages-ep3', title='Episode 3 卡關速查', stages=stage_ids('主線 Episode 3')),
    dict(id='stages-ep4', title='Episode 4 卡關速查', stages=stage_ids('主線 Episode 4')),
    dict(id='stages-ep5', title='Episode 5 卡關速查', stages=stage_ids('主線 Episode 5')),
    dict(id='stages-ep6', title='Episode 6 卡關速查', stages=stage_ids('主線 Episode 6'),
         lead=lead('6-4-6 如果只是想過劇情，作者建議整隊換成攻掠情報裡的英雄，比較穩。')),
    dict(id='stages-kayron', title='外傳 Episode 凱隆', stages=stage_ids('外傳 Episode 凱隆')),
])

ABYSS = dict(id='ch-abyss', num='七', short='深淵', title='深淵與挑戰深淵', items=[
    dict(id='abyss-general', title='深淵：一段一段換隊', refs=['abyss-general'],
         q=['深淵用什麼隊', '深淵要練誰', '深淵卡關'], html=(
        table(['樓層', '隊伍', '說明'], [
            ['1–46', team('暗刺', '木刺'), '第一天就能 auto 完，開金幣加成順便賺錢。' + link('d1-abyss46', '見第一天路線')],
            ['47–66', team('拉斯', '暗刺', '暗槍', '木刺'), '應該都能 auto。'],
            ['67–90', team('拉斯', '暗刺', '暗槍', '木刺／斐妮'), '67 起木刺專武換成技能三。67、80、82、85、86、88、90 有手動步驟，見速查表。'],
            ['91–100', team('拉斯', '暗槍', '斐妮', '偶像'), '91 起暗刺穿專武。92 起偶像、布里克、神獸杰翁輪流上。'],
            ['101–120', team('拉斯', '偶像', '斐妮', '布里克或暗槍'), '難度明顯提升。第四格常換人：卡蜜拉（115–119）、木飛盾（107、111、114）、毒弓等。毒弓、火芙蘭和 115 層的卡蜜拉，作者是放成長的庇護借來的。'],
        ])
        + ul('速查表沒列的樓層，都是拉斯＋暗刺＋暗槍＋木刺 auto 過。',
             '神獸杰翁非常好用。「神獸」是戰鬥中消耗靈魂召喚的系統，跟寵物是兩回事，作者用它消白盾、躲機制。',
             '打贏 100 層會解鎖歐多馬頓塔第四階段，可以直接打。',
             '深淵第 25、35、40、50、60、88、99、109 層會送大量神秘召喚。')
        + p('作者特別提醒：暗槍只在深淵系列最亮眼，其他模式幾乎用不到。深淵是很舊的關卡，獎勵好但不急，可以和其他模式並行慢慢推。')
    )),
    dict(id='challenge-general', title='挑戰深淵：打贏深淵 80 層後開放', q=['挑戰深淵', '挑戰深淵怎麼補星'], html=(
        ul('每關 30 體力，共 20 關。每關有三個星級條件。',
           '已經打贏的關卡重打補星不用體力，所以三個條件可以分次達成。',
           '奇數關都送神秘召喚。',
           '隊伍底子是 ' + team('暗槍', '拉斯', '暗刺', '斐妮') + '，再依條件換人（例如要三星角、要光屬或木屬）。四星暗水奶（罪戾的安潔莉卡）、四星水城主（尤貝烏斯）很適合拿來湊條件。')
        + p('速查表每關括號裡寫的，是作者那隊沒達成的條件，自己有對應角色再回來補。')
    )),
    dict(id='stages-abyss', title='深淵 67–100 層速查', stages=stage_ids('深淵 1–100 層')),
    dict(id='stages-abyss2', title='深淵 101–120 層速查', stages=stage_ids('深淵 101–120 層（難度提升，可能要多打幾次）'),
         lead=lead('難度明顯提升，作者有幾關也重打了好幾次。')),
    dict(id='stages-challenge', title='挑戰深淵 1–20 關速查', stages=stage_ids('挑戰深淵 1–20 層（打贏深淵 80 層後開放）')),
])
