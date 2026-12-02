// ---- 我的陣容／角色配裝：從 MINE 資料畫出來，畫完才建搜尋索引，內容才搜得到 ----
const ATTR_NAME = ['火', '水', '木', '光', '暗'];
const HERO = new Map(DATA.heroes.map(([code, name, en, grade, attr, nick]) => [code, { code, name, en, grade, attr, nick }]));
const GEAR = new Map(MINE.gear.map(g => [g.code, g]));
const ROSTER_KEY = 'e7-guide-roster';
function ownedSet() {
  try {
    const v = JSON.parse(localStorage.getItem(ROSTER_KEY) || '[]');
    return new Set(Array.isArray(v) ? v.filter(c => HERO.has(c)) : []);
  } catch (e) { console.warn('roster: 讀不到勾選', e); return new Set(); }
}
const avSrc = (code, big) => (big && AVATARS.big[code]) || AVATARS.small[code] || '';
function avImg(code, cls, big) {
  const src = avSrc(code, big);
  const h = HERO.get(code);
  return src ? `<img class="av ${cls}" src="${src}" alt="" loading="lazy" style="--ring:var(--ring-${h ? h.attr : 0})">` : '';
}
// 名字 4 字以內直接用名字，太長才用暱稱（天秤之主、艾絲黛照名字；執行官維德瑞用暗刺）
const nickOf = h => (h.name.length <= 4 || !h.nick) ? h.name : h.nick.split('、')[0];
const otherOf = h => nickOf(h) === h.name ? (h.nick ? '又叫' + h.nick.split('、')[0] : '') : h.name;
const lenCls = t => t.length > 6 ? 'len-l' : t.length > 4 ? 'len-m' : '';
const teamsOf = code => MINE.teams.filter(t => t.members.includes(code));
const teamLabel = t => `${t.mode === 'gvg' ? '騎士團' : '競技場'} ${t.short}`;

// 套裝名前面放遊戲的套裝圖示（圖取自 Fribbels E7 Optimizer）
const setIcon = name => { const src = MINE.icons.set[name.replace(/套裝$/, '')]; return src ? `<img class="si" src="${src}" alt="">` : ''; };
const artIcon = name => { const src = MINE.icons.art[name]; return src ? `<img class="ai" src="${src}" alt="">` : ''; };
const opts = (xs, icon) => xs.map(x => `<span class="opt">${icon ? setIcon(x) : ''}${esc(x)}</span>`).join('<span class="or">或</span>');
function setsHtml(sets) {
  return sets.map(([n, names, note]) => `<span class="set"><i class="pc">${n} 件</i>${opts(names, true)}${note ? `<small>${esc(note)}</small>` : ''}</span>`).join('');
}
// Game8 沒寫主屬性時，從社群來源算每個部位被提到最多次的選項（同票就都列）
function communityMain(g) {
  const rows = (g.mains || []).filter(r => r.neck || r.ring || r.boots);
  if (!rows.length) return null;
  const pick = slot => {
    const cnt = new Map();
    for (const r of rows) if (r[slot]) for (const v of r[slot].split('或')) cnt.set(v, (cnt.get(v) || 0) + 1);
    if (!cnt.size) return '沒有來源';
    const top = Math.max(...cnt.values());
    if (top === 1 && cnt.size > 1) return '說法不一，見配裝頁';
    return [...cnt].filter(([, n]) => n === top).map(([v]) => v).join('或');
  };
  return { neck: pick('neck'), ring: pick('ring'), boots: pick('boots'), src: `社群 ${rows.length} 筆` };
}
function mainHtml(m, none = '還沒找到來源') {
  if (!m) return `<li class="none"><b>3</b><span>主屬性</span>${none}</li>`;
  const val = v => v.startsWith('說法不一') || v === '沒有來源' ? `<span class="split">${esc(v)}</span>` : opts(v.split('或'));
  const row = (k, v) => `<span class="ms"><i><img class="slot" src="${MINE.icons.slot[k]}" alt="">${k}</i><span class="mv">${val(v)}</span></span>`;
  return `<li><b>3</b><span>主屬性 <em class="by">${esc(m.src)}</em></span>${row('項鍊', m.neck)}${row('戒指', m.ring)}${row('鞋子', m.boots)}</li>`;
}
function spine(b, none) {
  return '<ol class="spine">'
    + `<li><b>1</b><span>神器</span><span class="art">${artIcon(b.art)}${esc(b.art)}</span></li>`
    + `<li><b>2</b><span>套裝</span>${setsHtml(b.sets)}</li>`
    + mainHtml(b.main || b.community, none) + '</ol>';
}

// 說明文字裡的角色名改成屬性色粗體，百分比和次數加粗，掃讀比較快
// 行內小頭像：同一隻角色的圖只轉一次 blob 網址，正文裡重複出現幾百次也不會複製圖檔
const blobUrl = new Map();
function inlineAv(code) {
  if (!blobUrl.has(code)) {
    const src = avSrc(code, false);
    if (!src) { blobUrl.set(code, ''); return null; }
    const [head, b64] = src.split(',');
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    blobUrl.set(code, URL.createObjectURL(new Blob([bytes], { type: head.slice(5, head.indexOf(';')) })));
  }
  const url = blobUrl.get(code);
  if (!url) return null;
  const img = document.createElement('img');
  img.className = 'av-in';
  img.src = url;
  img.alt = '';
  return img;
}
let nameRe = null;
const SKIP_EMPH = '.st-wrap, .plan-id, .ptab, .ftab, .prog-now, a, .hn, .nb, b.lead, blockquote, details.refs, .team, .roster-app, .spine, h3, h4, summary, th, .tiles, .bars, aside.web, .look, .gear-id, textarea';
const nameCode = new Map();
// prefer：這一隊或這一頁的角色。簡稱（和英）若是其中某隻全名的一部分，就算那隻（旁觀者和英），不算同名的原版角色
function emphasize(root, prefer = []) {
  if (!nameRe) {
    for (const h of HERO.values()) {
      for (const n of [h.name, ...(h.nick || '').split('、')]) if (n && n.length >= 2 && !nameCode.has(n)) nameCode.set(n, h.code);
    }
    for (const group of DATA.synonyms) {
      const code = group.map(w => nameCode.get(w)).find(Boolean);
      if (code) for (const w of group) if (w.length >= 2 && !nameCode.has(w)) nameCode.set(w, code);
    }
    nameCode.set('暗槍', 'c4035');  // 攻略：暗槍是轉職後的指揮官蘿里娜
    const keys = [...nameCode.keys()].sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    nameRe = new RegExp('(' + keys.join('|') + ')|(\\d+(?:[.,]\\d+)?\\s?(?:%|％|次|回合|倍))', 'g');
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) if (!walker.currentNode.parentElement.closest(SKIP_EMPH)) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const t = node.nodeValue;
    nameRe.lastIndex = 0;
    if (!nameRe.test(t)) continue;
    nameRe.lastIndex = 0;
    const frag = document.createDocumentFragment();
    let last = 0, m;
    while ((m = nameRe.exec(t))) {
      frag.append(t.slice(last, m.index));
      const el = document.createElement('b');
      if (m[1]) {
        const p = prefer.map(c => HERO.get(c)).find(h => h && h.name !== m[1] && (h.name.includes(m[1]) || (h.nick || '').includes(m[1])));
        const h = p || HERO.get(nameCode.get(m[1]));
        el.className = 'hn';
        el.title = h.name;
        el.style.color = `var(--el-${h.attr})`;
        el.style.setProperty('--ring', `var(--ring-${h.attr})`);
        el.textContent = m[0];
        const img = inlineAv(h.code);
        if (img) el.prepend(img);
        frag.append(el);
        last = m.index + m[0].length;
        continue;
      }
      else el.className = 'nb';
      el.textContent = m[0];
      frag.append(el);
      last = m.index + m[0].length;
    }
    frag.append(t.slice(last));
    node.replaceWith(frag);
  }
}

function lookCard(code, i, t) {
  const h = HERO.get(code);
  if (!h) throw new Error('MINE.teams 有不存在的角色代碼：' + code);
  const g = GEAR.get(code);
  const front = i === 0 ? '<em>前排</em>' : '';
  const head = `<div class="look-no">LOOK ${String(i + 1).padStart(2, '0')}${front}</div>`;
  const big = nickOf(h), other = otherOf(h);
  const name = `<div class="look-name"><b class="${lenCls(big)}">${esc(big)}</b><small>${other ? esc(other) + '・' : ''}${ATTR_NAME[h.attr]}屬性</small></div>`;
  if (!g) {
    return `<div class="look${i === 0 ? ' front' : ''} look-nogear" data-code="${code}" style="--ring:var(--ring-${h.attr})">${head}`
      + `<div class="look-fig">${avImg(code, '', true) || '<span class="ghost">?</span>'}${name}</div>`
      + '<p class="miss-note">這隻還沒整理配裝。</p></div>';
  }
  const b = { ...g.builds[0], community: communityMain(g) };
  return `<div class="look${i === 0 ? ' front' : ''}" data-code="${code}" style="--ring:var(--ring-${h.attr})">${head}`
    + `<a class="look-src" href="${esc(g.page)}" target="_blank" rel="noopener" title="Game8 ${esc(b.name)}">G8</a>`
    + `<div class="look-fig">${avImg(code, '', true)}${name}</div>`
    + spine(b)
    + (g.warn ? `<p class="look-warn"><b>注意</b>${esc(g.warn)}</p>` : '')
    + `<ul class="tiles mini">${b.tgt.slice(0, 3).map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join('')}</ul>`
    + alsoChips(code, t)
    + `<p class="look-build">卡片上是配裝 1・${esc(b.name)}<span class="use">${esc(b.use)}</span></p>`
    + `<a class="look-more" href="#gear-${code}">${g.builds.length > 1 ? `看全部 ${g.builds.length} 套配裝` : '看完整配裝'}</a></div>`;
}

function alsoChips(code, t) {
  const others = teamsOf(code).filter(x => x.id !== t.id);
  return `<div class="also"><span>也在</span>${others.length ? others.map(x => `<a class="chip-link" href="#${x.id}">${esc(teamLabel(x))}</a>`).join('') : '<span class="chip-link off">只在這隊</span>'}</div>`;
}
function renderTeams() {
  const sec = document.getElementById('ch-teams');
  const anchor = document.getElementById('my-teams');
  for (const t of MINE.teams) {
    const art = document.createElement('article');
    art.className = 'entry lookset';
    art.id = t.id;
    art.dataset.label = teamLabel(t) + (t.sub ? '：' + t.sub : '');
    art.dataset.q = `${t.mode === 'gvg' ? '騎士團戰 GVG 公會戰' : '競技場 PVP'} ${t.short} ${t.sub || ''} 陣容 配隊`;
    art.dataset.tags = t.mode === 'gvg' ? '騎士團戰 GVG' : '競技場 PVP';
    art.innerHTML = `<h3><span class="en">${t.mode === 'gvg' ? 'GUILD WAR' : 'ARENA'}</span>`
      + `<span class="zh">${t.mode === 'gvg' ? '騎士團戰' : '競技場'}・${esc(t.short)}${t.sub ? '：' + esc(t.sub) : ''}</span>`
      + `<span class="meta">${t.members.length} 人・第一個是前排</span></h3>`
      + `<div class="body">`
      + `<div class="looks" style="--n:${t.members.length}">${t.members.map((c, i) => lookCard(c, i, t)).join('')}</div>`
      + '<div class="team-alert" hidden></div>'
      + `<dl class="team-notes"><dt>打法</dt><dd>${t.play}</dd><dt>出處</dt><dd>${t.src}</dd></dl></div>`;
    sec.insertBefore(art, anchor);
    art.querySelectorAll('.team-notes dd').forEach(dd => emphasize(dd, t.members));
  }
  markMissing();
}

// 「我的角色」有勾東西時，沒勾的角色在隊伍裡印成灰色空位
function markMissing() {
  const owned = ownedSet();
  for (const t of MINE.teams) {
    const art = document.getElementById(t.id);
    if (!art) continue;
    const miss = owned.size ? t.members.filter(c => !owned.has(c)) : [];
    for (const card of art.querySelectorAll('.look')) {
      const isMiss = miss.includes(card.dataset.code);
      card.classList.toggle('missing', isMiss);
      const img = card.querySelector('.look-fig img.av');
      if (img) img.style.filter = isMiss ? 'grayscale(1) opacity(.45)' : '';
    }
    const box = art.querySelector('.team-alert');
    box.hidden = !miss.length;
    box.innerHTML = miss.length
      ? `<b>缺 ${miss.length} 隻</b><span>${miss.map(c => esc(HERO.get(c).name)).join('、')}還沒勾在「<a href="#roster">我的角色</a>」，這隊先組不起來。</span>`
      : '';
  }
}
document.addEventListener('roster-change', markMissing);

function renderGear() {
  const sec = document.getElementById('ch-wardrobe');
  for (const g of MINE.gear) {
    const h = HERO.get(g.code);
    if (!h) throw new Error('MINE.gear 有不存在的角色代碼：' + g.code);
    const inTeams = teamsOf(g.code);
    const builds = g.builds.map((b, i) => `<section class="build"><div class="build-h"><b>配裝 ${i + 1}・${esc(b.name)}</b>`
      + `<span class="use" title="Game8 標的主要用途">${esc(b.use)}</span>`
      + `<a href="${esc(g.page)}" target="_blank" rel="noopener">G8</a></div>`
      + `<div class="build-body">${spine(b, g.mains && g.mains.length ? 'Game8 沒寫，見下方各來源' : undefined)}<ul class="tiles">${b.tgt.map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join('')}</ul>`
      + `<p class="build-why">${esc(b.why)}</p></div></section>`).join('');
    const bar = ([name, pct]) => `<li><span>${setIcon(name)}${esc(name)}</span><span class="bar"><i style="width:${Math.min(100, pct)}%"></i></span><span class="pct">${pct.toFixed(1)}%</span></li>`;
    const artBar = ([name, pct]) => bar([name, pct]).replace(setIcon(name), '').replace('<li><span>', `<li><span>${artIcon(name)}`);
    const usage = `<section class="usage"><div class="usage-h"><b>亞服玩家實際穿什麼</b><span>官方攻略圖鑑・亞洲伺服器 ${esc(MINE.asiaPeriod)}，各項比重</span></div>`
      + `<div class="usage-cols"><div><h5>套裝</h5><ul class="bars">${g.asia.sets.map(bar).join('')}</ul></div>`
      + `<div><h5>神器</h5><ul class="bars">${g.asia.arts.map(artBar).join('')}</ul></div></div></section>`;
    const slotCell = v => v ? opts(v.split('或')) : '<span class="or">沒寫</span>';
    const mains = g.mains && g.mains.length ? `<section class="mains"><div class="usage-h"><b>主屬性：各來源怎麼說</b><span>卡片上「社群 N 筆」是這張表每個部位最多的那個</span></div>`
      + `<table class="t mtab"><thead><tr><th>來源</th><th>配法</th><th><img class="slot" src="${MINE.icons.slot['項鍊']}" alt="">項鍊</th><th><img class="slot" src="${MINE.icons.slot['戒指']}" alt="">戒指</th><th><img class="slot" src="${MINE.icons.slot['鞋子']}" alt="">鞋子</th></tr></thead><tbody>`
      + g.mains.map(r => `<tr><td><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.src)}</a><small>${esc(r.date)}</small></td><td>${esc(r.build)}</td>`
        + `<td>${slotCell(r.neck)}</td><td>${slotCell(r.ring)}</td><td>${slotCell(r.boots)}</td></tr>`
        + (r.note ? `<tr class="note"><td></td><td colspan="4">${esc(r.note)}</td></tr>` : '')).join('')
      + '</tbody></table><p class="gear-src">epic7tools.dev、e7baron.com 是匿名的英文資料站，epic7tools 寫的是站方自己的配法；epic7x.com 的頁面沒有日期；巴哈的是玩家回覆個別提問的建議。日文站 GameWith、Altema 查不到，Reddit 擋自動存取，所以沒有。</p></section>' : '';
    const author = g.author.length ? '<section class="author">' + g.author.map(([who, text, url]) =>
      `<p><b>${esc(who)}的穿法</b>${esc(text)} <a href="${esc(url)}" target="_blank" rel="noopener">原文</a></p>`).join('') + '</section>' : '';
    const art = document.createElement('article');
    art.className = 'entry gear';
    art.id = 'gear-' + g.code;
    art.dataset.label = nickOf(h) + (otherOf(h) && nickOf(h) !== h.name ? '（' + h.name + '）' : '');
    art.dataset.q = `${h.name} ${h.nick || ''} 配裝 穿什麼 神器 套裝 主屬性`;
    art.dataset.tags = '配裝 神器 套裝';
    art.style.setProperty('--ring', `var(--ring-${h.attr})`);
    art.innerHTML = `<h3><span>${esc(h.name)} 的配裝</span></h3><div class="body gear-grid">`
      + `<div class="gear-id">${avImg(g.code, '', true)}<p class="en-name">${esc(h.en)}</p><p class="nick">${esc(nickOf(h))}</p>`
      + `<p class="full">${otherOf(h) ? esc(otherOf(h)) + '・' : ''}${ATTR_NAME[h.attr]}屬性・${h.grade} 星</p>`
      + `<div class="in"><span>在這些隊伍</span>${inTeams.length ? inTeams.map(t => `<a class="chip-link" href="#${t.id}">${esc(teamLabel(t))}</a>`).join('') : '<span class="chip-link off">目前沒排進隊伍</span>'}</div></div>`
      + `<div class="builds">${builds}${mains}${usage}${author}`
      + `<p class="gear-src">配裝取自 <a href="${esc(g.page)}" target="_blank" rel="noopener">Game8 角色頁</a>（日文，${esc(MINE.g8Date)} 查）；名稱照官方中文。亞服統計取自<a href="https://epic7.onstove.com/zh-TW/guide/wearingStatus?ptype=eqh&amp;ingame=n" target="_blank" rel="noopener">官方攻略圖鑑</a>。</p></div></div>`;
    sec.appendChild(art);
    art.querySelectorAll('.build-why, .author p').forEach(el => emphasize(el, [g.code]));
  }
}

// 攻略正文裡的隊伍標籤：認得的角色名、暱稱、同義詞前面加頭像
function decorateTeamChips() {
  const lookup = new Map();
  for (const h of HERO.values()) {
    lookup.set(h.name, h.code);
    for (const n of (h.nick || '').split('、')) if (n && !lookup.has(n)) lookup.set(n, h.code);
  }
  for (const group of DATA.synonyms) {
    const code = group.map(w => lookup.get(w)).find(Boolean);
    if (code) for (const w of group) if (!lookup.has(w)) lookup.set(w, code);
  }
  for (const span of document.querySelectorAll('.team > span')) {
    if (span.querySelector('img')) continue;
    const raw = span.firstChild && span.firstChild.nodeType === 3 ? span.firstChild.nodeValue.trim() : span.textContent.trim();
    const key = raw.replace(/[＊*]/g, '').split(/[／/]|或/)[0].trim();
    const code = lookup.get(key);
    if (!code) continue;
    const h = HERO.get(code);
    span.classList.add('has-av');
    span.style.setProperty('--ring', `var(--ring-${h.attr})`);
    span.title = h.name;
    span.insertAdjacentHTML('afterbegin', avImg(code, 'av-xs', false));
  }
}

// 條列開頭「XX：」的小標、重點框裡「；」前面的結論，加粗方便掃讀
function leadIn(li, marks, max) {
  const t = li.firstChild;
  if (!t || t.nodeType !== 3) return;
  let idx = -1;
  for (const m of marks) { const i = t.nodeValue.indexOf(m); if (i > 0 && i <= max && (idx < 0 || i < idx)) idx = i; }
  if (idx < 0) return;
  const b = document.createElement('b');
  b.className = 'lead';
  b.textContent = t.nodeValue.slice(0, idx + 1);
  t.nodeValue = t.nodeValue.slice(idx + 1);
  li.insertBefore(b, t);
}
function emphasizeGuide() {
  for (const li of document.querySelectorAll('.tldr li')) leadIn(li, ['；', '：', '。'], 32);
  for (const li of document.querySelectorAll('section.chapter .body > ul > li, section.chapter .body > ol > li')) {
    if (!li.closest('.tldr')) leadIn(li, ['：'], 14);
  }
  for (const el of document.querySelectorAll('section.chapter article.entry .body, .stage .sbody, section.chapter > .intro')) {
    if (!el.closest('.gear, .lookset')) emphasize(el);
  }
}

renderTeams();
renderGear();
renderPlan();
decorateTeamChips();
emphasizeGuide();
