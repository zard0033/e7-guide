const STOP = new Set(['怎麼', '什麼', '如何', '請問', '可以', '一下', '是否', '是不', '不是', '哪些', '這個', '那個',
  '的話', '時候', '要不', '應該', '怎樣', '還是', '哪個', '多少', '需要', '有沒', '比較', '一個']);
const PARTICLE = /[麼嗎呢吧啊呀的了嘛喔哦]/;
const WORD = /[a-z0-9]+(?:[-.][a-z0-9]+)*|[㐀-鿿豈-﫿]+/g;

// 中文切成相鄰兩字（「新服幾點換日」→ 新服/服幾/幾點/點換/換日），英數字整段保留
function tokenize(text) {
  const s = String(text).normalize('NFKC').toLowerCase();
  const out = [];
  for (const m of s.matchAll(WORD)) {
    const t = m[0];
    if (/^[a-z0-9]/.test(t)) { out.push(t); continue; }
    if (t.length === 1) { out.push(t); continue; }
    for (let i = 0; i < t.length - 1; i++) {
      const b = t.slice(i, i + 2);
      if (!STOP.has(b) && !PARTICLE.test(b)) out.push(b);
    }
  }
  return out;
}

function expandQuery(q) {
  const lq = q.normalize('NFKC').toLowerCase();
  const extra = [];
  for (const group of DATA.synonyms) {
    if (group.some(w => lq.includes(w.toLowerCase()))) extra.push(...group);
  }
  return extra.length ? q + ' ' + extra.join(' ') : q;
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function highlight(text, terms) {
  const src = String(text);
  const low = src.normalize('NFKC').toLowerCase();
  if (low.length !== src.length) return esc(src);
  const mask = new Array(src.length).fill(false);
  for (const t of terms) {
    if (t.length < 2 && !/[a-z0-9]/.test(t)) continue;
    let i = low.indexOf(t);
    while (i !== -1) { for (let k = i; k < i + t.length; k++) mask[k] = true; i = low.indexOf(t, i + 1); }
  }
  let out = '', open = false;
  for (let i = 0; i < src.length; i++) {
    if (mask[i] && !open) { out += '<mark>'; open = true; }
    if (!mask[i] && open) { out += '</mark>'; open = false; }
    out += esc(src[i]);
  }
  return open ? out + '</mark>' : out;
}

function bestLine(lines, terms) {
  let best = lines[0] || '', score = -1;
  for (const line of lines) {
    const low = line.normalize('NFKC').toLowerCase();
    const sc = terms.reduce((n, t) => n + (low.includes(t) ? t.length : 0), 0);
    if (sc > score) { best = line; score = sc; }
  }
  return best.length > 110 ? best.slice(0, 110) + '…' : best;
}

// ---- 章節與條目都直接從頁面讀 ----
const chapters = [...document.querySelectorAll('section.chapter')].map(el => ({
  id: el.id, num: el.dataset.num, short: el.dataset.short, el,
  title: el.querySelector('h2').textContent,
}));
const docs = {};   // 搜尋文件 id → { kind, chapter, title, lines }

function textLines(el) {
  const clone = el.cloneNode(true);
  clone.querySelectorAll('details.refs, h3, input').forEach(n => n.remove());
  clone.querySelectorAll('br').forEach(n => n.replaceWith('\n'));
  clone.querySelectorAll('li, p, tr, h4, dd, dt, .team, aside').forEach(n => n.append('\n'));
  return clone.textContent.split('\n').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

for (const ch of chapters) {
  for (const a of ch.el.querySelectorAll('article.entry')) {
    const refs = [...a.querySelectorAll('details.refs blockquote')].map(b => b.firstChild ? b.firstChild.textContent : '');
    docs[a.id] = { kind: 'entry', chapter: ch.title, title: a.querySelector('h3').textContent,
      q: a.dataset.q || '', tags: a.dataset.tags || '', lines: textLines(a), refs };
  }
  for (const s of ch.el.querySelectorAll('.stage')) {
    const g = s.closest('details.group');
    docs[s.id] = { kind: 'stage', chapter: ch.title + '・' + g.dataset.title,
      title: s.dataset.title, q: '', tags: '', lines: textLines(s.querySelector('.sbody')), refs: [] };
  }
}
const rawById = Object.fromEntries(DATA.raw.map(r => [r.id, r]));

const index = new MiniSearch({
  fields: ['title', 'questions', 'tags', 'body', 'refs'],
  storeFields: ['kind'],
  tokenize, processTerm: t => t,
  searchOptions: { tokenize, processTerm: t => t, boost: { title: 3, questions: 3, tags: 2, body: 1.2, refs: 0.5 }, combineWith: 'OR' },
});
index.addAll([
  ...Object.entries(docs).map(([id, d]) => ({
    id, kind: d.kind, title: d.title, questions: d.q, tags: d.tags, body: d.lines.join('\n'), refs: d.refs.join('\n'),
  })),
  ...DATA.raw.map(r => ({ id: r.id, kind: 'raw', title: '', questions: '', tags: '', body: (r.context ? r.context + '\n' : '') + r.body, refs: '' })),
]);

// ---- 勾選進度（沿用舊版的 key 與條目 id） ----
const STORE_KEY = 'e7-guide-done';
const done = new Set(JSON.parse(localStorage.getItem(STORE_KEY) || '[]'));
for (const box of document.querySelectorAll('input[data-step]')) {
  box.checked = done.has(box.dataset.step);
  box.closest('article').classList.toggle('done', box.checked);
}
function updateProgress() {
  for (const box of document.querySelectorAll('.progress[data-chapter]')) {
    const ch = document.getElementById(box.dataset.chapter);
    const steps = [...ch.querySelectorAll('input[data-step]')];
    const n = steps.filter(s => s.checked).length;
    box.innerHTML = `<span class="bar"><i style="width:${(n / steps.length) * 100}%"></i></span>已完成 ${n} / ${steps.length} 步`;
    const tag = document.querySelector(`[data-progress="${ch.id}"]`);
    if (tag) tag.textContent = `${n}/${steps.length}`;
  }
}
document.addEventListener('change', ev => {
  const id = ev.target.dataset && ev.target.dataset.step;
  if (!id) return;
  if (ev.target.checked) done.add(id); else done.delete(id);
  localStorage.setItem(STORE_KEY, JSON.stringify([...done]));
  document.getElementById(id).classList.toggle('done', ev.target.checked);
  updateProgress();
});

// ---- 目錄 ----
const chapterItems = {};
for (const ch of chapters) {
  chapterItems[ch.id] = [...ch.el.querySelectorAll(':scope > article.entry, :scope > details.group')].map(el => ({
    id: el.id, label: el.matches('details') ? el.dataset.title : el.querySelector('h3').textContent, group: el.matches('details'),
  }));
}
const li = c => `<li><a href="#${esc(c.id)}" data-ch="${esc(c.id)}"><span class="n">${esc(c.num)}</span>`
  + `<span>${esc(c.short)}</span><span class="p" data-progress="${esc(c.id)}"></span></a></li>`;
document.getElementById('toc').innerHTML = '<ol>'
  + chapters.filter(c => c.num).map(li).join('') + '<li class="sep" aria-hidden="true"></li>'
  + chapters.filter(c => !c.num).map(li).join('') + '</ol>';
const mob = document.createElement('details');
mob.className = 'toc-mobile';
mob.innerHTML = '<summary>目錄</summary><ol>'
  + chapters.map(c => `<li><a href="#${esc(c.id)}">${esc(c.num ? c.num + '、' : '')}${esc(c.short)}</a></li>`).join('') + '</ol>';
document.getElementById('content').prepend(mob);
updateProgress();

let currentChapter = null;
function setChapter(id) {
  if (id === currentChapter) return;
  currentChapter = id;
  for (const a of document.querySelectorAll('#toc a')) a.classList.toggle('on', a.dataset.ch === id);
  const c = chapters.find(x => x.id === id);
  const items = chapterItems[id] || [];
  document.getElementById('ontoc').innerHTML = items.length
    ? `<h2>${esc(c.short)}</h2><ol>` + items.map(it =>
      `<li${it.group ? ' class="grp"' : ''}><a href="#${esc(it.id)}" data-item="${esc(it.id)}"><span>${esc(it.label)}</span></a></li>`).join('') + '</ol>'
    : '';
}
function setItem(id) {
  for (const a of document.querySelectorAll('#ontoc a')) a.classList.toggle('on', a.dataset.item === id);
  const on = document.querySelector('#ontoc a.on');
  if (on) {
    const rail = document.getElementById('ontoc');
    const r = on.getBoundingClientRect(), rr = rail.getBoundingClientRect();
    if (r.top < rr.top || r.bottom > rr.bottom) on.scrollIntoView({ block: 'nearest' });
  }
}
function spy() {
  if (document.body.classList.contains('searching')) return;
  const line = document.querySelector('header.top').offsetHeight + 40;
  let chap = chapters[0];
  for (const c of chapters) if (c.el.getBoundingClientRect().top <= line) chap = c;
  setChapter(chap.id);
  let item = null;
  for (const it of chapterItems[chap.id] || []) {
    const el = document.getElementById(it.id);
    if (el && el.getBoundingClientRect().top <= line) item = it.id;
  }
  setItem(item);
}
let spyQueued = false;
window.addEventListener('scroll', () => {
  if (spyQueued) return;
  spyQueued = true;
  requestAnimationFrame(() => { spyQueued = false; spy(); });
}, { passive: true });

// ---- 搜尋 ----
let sel = -1;
function results() { return [...document.querySelectorAll('#results .res')]; }
function select(i) {
  const list = results();
  if (!list.length) { sel = -1; return; }
  sel = (i + list.length) % list.length;
  list.forEach((el, k) => el.classList.toggle('sel', k === sel));
  list[sel].scrollIntoView({ block: 'nearest' });
}

function search(q) {
  const box = document.getElementById('results');
  const query = q.trim();
  document.body.classList.toggle('searching', !!query);
  document.getElementById('clear').hidden = !query;
  document.getElementById('searchbox').classList.toggle('has-q', !!query);
  sel = -1;
  if (!query) { box.innerHTML = ''; return; }
  window.scrollTo(0, 0);
  const terms = [...new Set(tokenize(expandQuery(query)))].sort((a, b) => b.length - a.length);
  // 問題裡有數字（3-4-9、深淵92）多半是在查某一關，關卡筆記優先
  const stageBoost = /\d/.test(query) ? 2 : 0.85;
  const hits = index.search(expandQuery(query), {
    boostDocument: (id, term, stored) => (stored && stored.kind === 'raw' ? 0.5 : stored && stored.kind === 'stage' ? stageBoost : 1),
  });
  const top = hits.length ? hits[0].score : 0;
  // 一筆特別吻合時，其他相關條目分數會被比下去；至少留 3 筆
  const guide = hits.filter(h => h.kind !== 'raw').filter((h, i) => i < 3 || h.score >= top * 0.2).slice(0, 8);
  const raws = hits.filter(h => h.kind === 'raw' && h.score >= top * 0.25).slice(0, 5);
  if (!guide.length && !raws.length) {
    box.innerHTML = '<p class="empty">找不到相關內容。換個說法試試，例如用角色名、模式名或關卡編號（3-4-9、深淵92）。</p>';
    return;
  }
  let h = `<p class="res-head">「${esc(query)}」的結果　<kbd>↑</kbd><kbd>↓</kbd> 選擇，<kbd>Enter</kbd> 前往，<kbd>Esc</kbd> 清除</p>`;
  for (const hit of guide) {
    const d = docs[hit.id];
    const snippet = bestLine(d.lines.length ? d.lines : d.refs, terms);
    h += `<button class="res" type="button" data-go="${esc(hit.id)}"><span class="ch">${esc(d.chapter)}</span>`
      + `<span class="t">${highlight(d.title, terms)}</span><span class="s">${highlight(snippet, terms)}</span></button>`;
  }
  if (raws.length) {
    h += '<h3 class="raw-head">原文片段</h3><p class="raw-note">攻略正文沒收的細節，點了開巴哈原樓層。</p>';
    for (const hit of raws) {
      const r = rawById[hit.id];
      const body = r.body.length > 160 ? r.body.slice(0, 160) + '…' : r.body;
      h += `<a class="res" href="${esc(r.url)}" target="_blank" rel="noopener"><span class="ch">${esc(r.where)}</span>`
        + `<span class="s">${highlight(body, terms)}</span></a>`;
    }
  }
  box.innerHTML = h;
}

function go(id) {
  const input = document.getElementById('q');
  input.value = '';
  search('');
  input.blur();
  const el = document.getElementById(id);
  if (!el) return;
  const det = el.closest('details');
  if (det) det.open = true;
  history.replaceState(null, '', '#' + id);
  el.scrollIntoView({ block: 'start' });
  spy();
  el.classList.add('flash');
  setTimeout(() => el.classList.remove('flash'), 1400);
}

document.getElementById('results').addEventListener('click', ev => {
  const btn = ev.target.closest('[data-go]');
  if (btn) go(btn.dataset.go);
});
document.getElementById('ontoc').addEventListener('click', ev => {
  const a = ev.target.closest('[data-item]');
  if (!a) return;
  ev.preventDefault();
  go(a.dataset.item);
});
document.getElementById('content').addEventListener('click', ev => {
  const a = ev.target.closest('a[href^="#"]');
  if (!a) return;
  const id = decodeURIComponent(a.getAttribute('href').slice(1));
  if (!document.getElementById(id)) return;
  ev.preventDefault();
  go(id);
});

let timer = null;
const input = document.getElementById('q');
input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => search(input.value), 120); });
input.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') { input.value = ''; search(''); input.blur(); }
  else if (ev.key === 'ArrowDown') { ev.preventDefault(); select(sel + 1); }
  else if (ev.key === 'ArrowUp') { ev.preventDefault(); select(sel - 1); }
  else if (ev.key === 'Enter') {
    const list = results();
    const target = list[sel >= 0 ? sel : 0];
    if (!target) return;
    if (target.dataset.go) go(target.dataset.go); else target.click();
  }
});
document.addEventListener('keydown', ev => {
  if (ev.key !== '/' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  ev.preventDefault();
  input.focus();
});
document.getElementById('clear').addEventListener('click', () => { input.value = ''; search(''); input.focus(); });

document.getElementById('chips').innerHTML = '<span class="lbl">可以這樣問</span>'
  + DATA.examples.map(t => `<button type="button">${esc(t)}</button>`).join('');
document.getElementById('chips').addEventListener('click', ev => {
  if (ev.target.tagName !== 'BUTTON') return;
  input.value = ev.target.textContent;
  search(input.value);
});

document.getElementById('footer').innerHTML =
  '<p>正文以巴哈姆特第七史詩哈啦板兩篇新手文為底：'
  + DATA.sources.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.author)}〈${esc(s.title)}〉</a>`).join('、')
  + '。每條後面的「原文出處」保留原作者用字，著作權屬原作者，僅供個人參考。</p>'
  + '<p>標「外部資料」的段落是另外查的，附來源與日期。遊戲改版後內容可能過時，以遊戲內為準。勾選進度只存在這台裝置的瀏覽器。</p>';

// 固定頁首高度隨螢幕寬度變，跳轉與側欄位置都要扣掉它
function fitHeader() {
  document.documentElement.style.setProperty('--head-h', document.querySelector('header.top').offsetHeight + 'px');
}
window.addEventListener('resize', fitHeader);

function applyTheme(t) {
  if (t === 'light' || t === 'dark') {
    document.documentElement.dataset.theme = t;
    localStorage.setItem('e7-guide-theme', t);
  } else {
    delete document.documentElement.dataset.theme;
    localStorage.removeItem('e7-guide-theme');
    t = 'auto';
  }
  for (const b of document.querySelectorAll('#theme button')) b.setAttribute('aria-pressed', String(b.dataset.theme === t));
}
document.getElementById('theme').addEventListener('click', ev => {
  const b = ev.target.closest('button');
  if (b) applyTheme(b.dataset.theme);
});
applyTheme(document.documentElement.dataset.theme || 'auto');

// 只改網址 # 的跳轉（同頁）也要展開摺疊並對齊
window.addEventListener('hashchange', () => {
  const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (!el) return;
  const det = el.closest('details');
  if (det && !det.open) { det.open = true; el.scrollIntoView({ block: 'start' }); }
  spy();
});

fitHeader();
if (location.hash.length > 1) {
  const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (el) { const det = el.closest('details'); if (det) det.open = true; el.scrollIntoView({ block: 'start' }); }
}
spy();
