import json
import re
from collections import Counter
from pathlib import Path

from h import card, cards, h4, link, more, p, table, team, tldr, ul

_data = json.loads((Path(__file__).resolve().parent / 'data.json').read_text(encoding='utf-8'))

# ---- 從作者的關卡筆記統計出場（只數「A+B+C」隊伍字串裡的角色） ----
_ROSTER = ['暗槍', '拉斯', '暗刺', '木刺', '斐妮', '布里克', '偶像', '卡蜜拉', '木飛盾', '四星暗水奶', '暗水奶',
           '討伐送四星水城主', '水城主', '卡威利', '毒弓', '雪花', '火芙蘭', '修尼爾', '魔勒', '羅安納', '神獸杰翁']
_NAME = '(?:' + '|'.join(sorted(map(re.escape, _ROSTER), key=len, reverse=True)) + r')(?:\([^)]*\)|（[^）]*）)?'
_TEAM = re.compile(_NAME + r'(?:\s*\+\s*' + _NAME + r')+')
_NORM = {'四星暗水奶': '暗水奶', '討伐送四星水城主': '水城主', '神獸杰翁': '杰翁'}


def _members(t):
    names, depth, buf = set(), 0, ''
    for ch in t + '+':
        depth += ch in '(（'
        depth -= ch in ')）'
        if ch == '+' and depth == 0:
            n = re.sub(r'[\(（].*$', '', buf).strip()
            names.add(_NORM.get(n, n))
            buf = ''
        else:
            buf += ch
    return names


def _floor(e):
    return int(re.search(r'\d+', e['title']).group())


_SEGS = [
    ('深淵 67–100', lambda e: e['title'].startswith('深淵 第') and _floor(e) <= 100),
    ('深淵 101–120', lambda e: e['title'].startswith('深淵 第') and _floor(e) > 100),
    ('挑戰深淵', lambda e: e['title'].startswith(('挑戰深淵', '回頭打深淵'))),
]
STATS = {}
for _name, _f in _SEGS:
    _es = [e for e in _data['entries'] if e.get('stage') and _f(e)]
    _c = Counter()
    for _e in _es:
        for _t in _TEAM.findall(_e['quotes'][0]['text']):
            _c.update(_members(_t))
    STATS[_name] = (len(_es), _c)


def _row(name):
    cells = [name]
    for seg, (total, c) in STATS.items():
        n = c.get(name, 0)
        cls = 'n hi' if n >= total * 0.6 else ('n lo' if n == 0 else 'n')
        cells.append((f'{n} / {total}' if n else '—', cls))
    return cells


STATS_TABLE = table(['角色'] + list(STATS), [_row(n) for n in ['暗槍', '拉斯', '斐妮', '暗刺', '偶像', '布里克', '木刺', '卡蜜拉']])

