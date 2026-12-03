# 內容檔用的小工具：產生正文 HTML 片段（內容是自己寫的，不跳脫標籤）
from html import escape as esc


def p(*xs):
    return ''.join(f'<p>{x}</p>' for x in xs)


def ul(*xs):
    return '<ul>' + ''.join(f'<li>{x}</li>' for x in xs) + '</ul>'


def ol(*xs):
    return '<ol>' + ''.join(f'<li>{x}</li>' for x in xs) + '</ol>'


def h4(x):
    return f'<h4>{x}</h4>'


def tldr(*xs, k='重點'):
    body = xs[0] if len(xs) == 1 and xs[0].startswith('<') else ul(*xs)
    return f'<div class="tldr"><b class="k">{k}</b>{body}</div>'


def table(head, rows, cls=''):
    th = ''.join(f'<th>{c}</th>' for c in head)
    tr = ''
    for r in rows:
        cells = ''
        for i, c in enumerate(r):
            tag = 'th scope="row"' if i == 0 else 'td'
            close = 'th' if i == 0 else 'td'
            if isinstance(c, tuple):  # (文字, class)
                cells += f'<{tag} class="{c[1]}">{c[0]}</{close}>'
            else:
                cells += f'<{tag}>{c}</{close}>'
        tr += f'<tr>{cells}</tr>'
    return f'<div class="tw"><table class="t {cls}"><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table></div>'


def team(*names):
    return '<span class="team">' + ''.join(f'<span>{n}</span>' for n in names) + '</span>'


def card(name, meta, rows, pri=''):
    badge = f'<span class="pri">{pri}</span>' if pri else ''
    dl = ''.join(f'<dt>{k}</dt><dd>{v}</dd>' for k, v in rows)
    return f'<div class="card">{badge}<h4>{name}</h4><p class="meta">{meta}</p><dl>{dl}</dl></div>'


def cards(*cs):
    return '<div class="cards">' + ''.join(cs) + '</div>'


def phase(*steps):
    return '<ol class="phase">' + ''.join(f'<li><b>{a}</b><span>{b}</span></li>' for a, b in steps) + '</ol>'


def more(summary, body):
    return f'<details class="more"><summary>{summary}</summary>{body}</details>'


def link(id_, text):
    return f'<a href="#{id_}">{text}</a>'
