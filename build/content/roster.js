// ---- 我的角色：勾選擁有的英雄，複製成文字貼到對話裡問陣容 ----
// 包在函式裡：app.js 是頂層宣告，同名變數會讓整段 script 失效
(() => {
  const root = document.getElementById('roster-app');
  if (!root) return;
  const KEY = 'e7-guide-roster';
  const ATTR = ['火', '水', '木', '光', '暗'];
  const GRADES = [[5, '五星'], [4, '四星'], [3, '三星']];
  const coll = new Intl.Collator('zh-Hant-TW');
  const heroes = DATA.heroes
    .map(([code, name, en, grade, attr, nick]) => ({ code, name, en, grade, attr, nick, key: (name + ' ' + nick + ' ' + en).toLowerCase() }))
    .sort((a, b) => b.grade - a.grade || a.attr - b.attr || coll.compare(a.name, b.name));
  const byCode = new Map(heroes.map(h => [h.code, h]));

  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { console.warn('roster: 讀不到上次的勾選', e); }
  if (!Array.isArray(saved)) { console.warn('roster: 上次的勾選格式不對，從空的開始', saved); saved = []; }
  const owned = new Set(saved.filter(c => byCode.has(c)));
  const filter = { grade: 0, attr: -1, q: '', mine: false };

  const seg = (f, label, opts) => `<div class="roster-seg" role="group" aria-label="${label}">`
    + opts.map(([v, t]) => `<button type="button" data-f="${f}" data-v="${v}" aria-pressed="false">${t}</button>`).join('') + '</div>';
  const card = h => `<label class="roster-hero" data-code="${h.code}"><input type="checkbox" value="${h.code}">`
    + `<span class="roster-label"><span class="roster-name">${esc(h.name)}</span>`
    + (h.nick ? `<span class="roster-nick">${esc(h.nick)}</span>` : '') + '</span>'
    + `<span class="roster-el roster-el-${h.attr}">${ATTR[h.attr]}</span></label>`;

  // 桌機整條工具列黏在頁首下；手機只黏「已勾／複製」那行（見 extra.css）
  root.innerHTML = '<div class="roster-bar">'
    + '<div class="roster-row roster-filters"><input class="roster-q" type="search" placeholder="找角色" aria-label="找角色，名字或暱稱都可以" autocomplete="off" spellcheck="false">'
    + seg('grade', '星級', [[0, '全部'], [5, '5★'], [4, '4★'], [3, '3★']])
    + seg('attr', '屬性', [[-1, '全部'], ...ATTR.map((t, i) => [i, t])]) + '</div>'
    + '<div class="roster-actions"><div class="roster-row"><span class="roster-count"></span>'
    + '<button type="button" class="roster-btn roster-mine" aria-pressed="false">只看已勾</button>'
    + '<button type="button" class="roster-btn roster-clear">清除</button>'
    + '<button type="button" class="roster-btn roster-copy">複製</button></div>'
    + '<p class="roster-msg" role="status"></p></div></div>'
    + GRADES.map(([g, t]) => `<div class="roster-group" data-grade="${g}"><div class="roster-gh">${t}<span></span></div>`
      + `<div class="roster-grid">${heroes.filter(h => h.grade === g).map(card).join('')}</div></div>`).join('')
    + '<p class="roster-empty" hidden>找不到符合的角色。</p>'
    + '<details class="roster-preview"><summary>預覽要複製的內容</summary>'
    + '<textarea readonly rows="12" aria-label="要複製的內容"></textarea></details>';

  const $ = s => root.querySelector(s);
  const cards = [...root.querySelectorAll('.roster-hero')];
  const preview = $('.roster-preview textarea');
  const msgEl = $('.roster-msg');
  let msgTimer = null;
  function msg(t, keep) {
    msgEl.textContent = t;
    clearTimeout(msgTimer);
    if (!keep) msgTimer = setTimeout(() => { msgEl.textContent = ''; }, 2500);
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify([...owned])); } catch (e) {
      msg('這個瀏覽器存不了勾選，重新整理後會消失。複製前別關頁面。', true);
    }
  }

  function today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function text() {
    const mine = heroes.filter(h => owned.has(h.code));
    let t = `Epic Seven（第七史詩）原石鑄界（Foundry）伺服器　我的角色（共 ${mine.length} 隻，${today()}）\n`;
    for (const [g, label] of GRADES) {
      const hs = mine.filter(h => h.grade === g);
      if (!hs.length) continue;
      t += `\n${label}（${hs.length}）\n`;
      ATTR.forEach((a, i) => {
        const xs = hs.filter(h => h.attr === i);
        if (xs.length) t += `${a}：${xs.map(h => `${h.name}（${h.en}）`).join('、')}\n`;
      });
    }
    return t + '\n清單以外的角色我都沒有。請依這份清單，幫我配騎士團戰（攻擊、防守）和競技場的陣容。';
  }

  function refresh() {
    const q = filter.q.trim().toLowerCase();
    let shown = 0;
    for (const el of cards) {
      const h = byCode.get(el.dataset.code);
      const on = owned.has(h.code);
      el.querySelector('input').checked = on;
      el.classList.toggle('roster-on', on);
      el.hidden = (filter.grade && h.grade !== filter.grade) || (filter.attr >= 0 && h.attr !== filter.attr)
        || (q && !h.key.includes(q)) || (filter.mine && !on);
      if (!el.hidden) shown++;
    }
    for (const grp of root.querySelectorAll('.roster-group')) {
      const g = +grp.dataset.grade;
      const all = heroes.filter(h => h.grade === g);
      grp.querySelector('.roster-gh span').textContent = `已勾 ${all.filter(h => owned.has(h.code)).length} / ${all.length}`;
      grp.hidden = !grp.querySelector('.roster-hero:not([hidden])');
    }
    $('.roster-empty').hidden = shown > 0;
    $('.roster-count').textContent = `已勾 ${owned.size} 隻`;
    for (const b of root.querySelectorAll('.roster-seg button')) b.setAttribute('aria-pressed', String(+b.dataset.v === filter[b.dataset.f]));
    $('.roster-mine').setAttribute('aria-pressed', String(filter.mine));
    preview.value = text();
  }

  async function copy() {
    if (!owned.size) { msg('還沒勾任何角色。'); return; }
    const t = text();
    preview.value = t;
    try {
      await navigator.clipboard.writeText(t);
      msg(`已複製 ${owned.size} 隻角色。`);
      return;
    } catch (e) {
      console.warn('roster: clipboard API 不能用，改用選取複製', e);
    }
    // file:// 或舊瀏覽器沒有 clipboard API：打開預覽、選取後用 execCommand
    preview.closest('details').open = true;
    preview.focus();
    preview.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { console.warn('roster: execCommand 也不能複製', e); }
    if (ok) msg(`已複製 ${owned.size} 隻角色。`);
    else msg('瀏覽器不讓網頁直接複製。下面的內容已選取，請手動複製。', true);
  }

  root.addEventListener('change', ev => {
    const box = ev.target.closest('.roster-hero input');
    if (!box) return;
    if (box.checked) owned.add(box.value); else owned.delete(box.value);
    save();
    refresh();
  });
  root.addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.f) filter[b.dataset.f] = +b.dataset.v;
    else if (b.classList.contains('roster-mine')) filter.mine = !filter.mine;
    else if (b.classList.contains('roster-copy')) { copy(); return; }
    else if (b.classList.contains('roster-clear')) {
      if (!owned.size || !confirm(`清除全部 ${owned.size} 隻的勾選？`)) return;
      owned.clear();
      save();
      msg('已清除。');
    }
    refresh();
  });
  const qInput = $('.roster-q');
  qInput.addEventListener('input', () => { filter.q = qInput.value; refresh(); });
  qInput.addEventListener('keydown', ev => { if (ev.key === 'Escape') { qInput.value = ''; filter.q = ''; refresh(); } });

  refresh();
})();
