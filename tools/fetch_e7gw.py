"""抓 E7GW 騎士團戰「防守 → 常用解法」，寫成 content/matchups.json（格式見 content/README.md「選對手配陣容」）。

用法：python -I -X utf8 tools/fetch_e7gw.py <快取資料夾>
快取資料夾裡有的頁面不重抓；換新一期報告時換一個空資料夾。三條連線、每頁間隔 0.4 秒。
"""
import collections, concurrent.futures as cf, datetime, html, json, pathlib, re, sys, time, urllib.request

SITE = 'https://e7gw.xyz'
ROOT = pathlib.Path(__file__).resolve().parent.parent
MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()


def get(path, file):
    if file.exists():
        return file.read_text('utf8')
    for wait in (5, 15, None):
        try:
            req = urllib.request.Request(SITE + path, headers={'User-Agent': 'Mozilla/5.0'})
            text = urllib.request.urlopen(req, timeout=40).read().decode('utf8')
            break
        except OSError:
            if wait is None:
                raise
            time.sleep(wait)
    file.write_text(text, 'utf8')
    time.sleep(0.4)
    return text


def plain(s):
    s = re.sub(r'(?s)<(script|style).*?</\1>', ' ', s)
    return re.sub(r'[\s|]*\|[\s|]*', '|', html.unescape(re.sub(r'<[^>]+>', '|', s)))


def num(s):
    return int(s.replace(',', ''))


def key(name):
    return re.sub(r'[^a-z]', '', name.lower().replace('&', 'and'))


def main(cache):
    cache.mkdir(parents=True, exist_ok=True)
    heroes = json.loads((ROOT / 'content/heroes.json').read_text('utf8'))['heroes']
    code = {key(h['en']): h['code'] for h in heroes if h.get('en')}
    unknown = collections.Counter()

    def codes(names):
        out = []
        for n in names.split(' / '):
            c = code.get(key(n))
            if not c:
                unknown[n.strip()] += 1
                return None
            out.append(c)
        return sorted(out)

    index = get('/defenses', cache / '_defenses.html')
    links = sorted({html.unescape(x) for x in re.findall(r'/counters\?d1=[^"]+', index)})
    text = plain(index)
    m = re.search(r'Stats from the (\w{3}) (\d+) top-50 report', text)
    if not m:
        sys.exit('防守列表頁的格式變了：找不到報告日期')
    today = datetime.date.today()
    report = datetime.date(today.year, MONTHS.index(m[1]) + 1, int(m[2]))
    if report > today:
        report = report.replace(year=today.year - 1)

    pages = lambda p: get(p, cache / (re.sub(r'[^A-Za-z0-9]+', '_', p[10:]) + '.html'))
    with cf.ThreadPoolExecutor(3) as ex:
        solved, skipped = {}, 0
        for page in ex.map(pages, links):
            title = re.search(r'How to beat (.+?) — ', html.unescape(page))
            body = plain(page)
            i = body.find('|Win rate|')
            end = body.find('attack teams recorded', i)
            if not title or i < 0:
                continue
            d = codes(title[1])
            rows, seen = [], 0
            for names, tags, b, w, l in re.findall(r'\|\d+\|([^|/]+ / [^|/]+ / [^|/]+?)\|((?:[^\d|][^|]*\|)*)([\d,]+)\|([\d,]+)\|([\d,]+)\|[\d.]+%', body[i:end if end > 0 else None]):
                if num(w) + num(l) != num(b):
                    sys.exit(f'{title[1]}：勝敗加起來不等於場數，表格格式可能變了')
                seen += 1
                if 'unverified' in tags:  # E7GW 標成未驗證的紀錄不收
                    skipped += 1
                    continue
                t = codes(names)
                if t:
                    rows.append([*t, num(b), num(w)])
            # 前 50 名的防守另有守住率，標籤也不同
            total = re.search(r'(?:\|([\d.]+)%\|Hold rate)?\|([\d,]+)\|Battles (?:recorded|observed)\|(\d+)\|Attack teams', body)
            day = re.search(r'report captured (\w{3}) (\d+), (\d{4}) UTC', body)
            if not total or not day:
                sys.exit(f'{title[1]}：找不到總場數或日期，頁面格式可能變了')
            if int(total[3]) != seen:
                sys.exit(f'{title[1]}：頁面說有 {total[3]} 隊解法，只讀到 {seen} 隊')
            if d and rows:
                at = datetime.date(int(day[3]), MONTHS.index(day[1]) + 1, int(day[2]))
                solved[tuple(d)] = {'d': d, 'n': num(total[2]), **({'hold': float(total[1])} if total[1] else {}), 'at': str(at), 'a': rows}

    defenses = sorted(solved.values(), key=lambda x: -x['n'])
    out = ROOT / 'content/matchups.json'
    lines = ',\n'.join('    ' + json.dumps(x, separators=(',', ':')) for x in defenses)
    out.write_text(f'{{\n  "source": "{SITE}/defenses",\n  "report": "{report}",\n  "defenses": [\n{lines}\n  ]\n}}\n', 'utf8', newline='\n')
    print(f'連結 {len(links)}、寫入 {len(defenses)} 種防守、{sum(len(x["a"]) for x in defenses)} 列解法、有守住率的 {sum("hold" in x for x in defenses)} 種；'
          f'未驗證略過 {skipped} 列；對不到名字 {dict(unknown)}；{out.stat().st_size // 1024} KB')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(pathlib.Path(sys.argv[1]))
