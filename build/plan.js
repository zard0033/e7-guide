// ---- 養成順序：把攻略各章的優先序、你的陣容、你的進度排在一頁 ----
const TIER_INFO = {
  now: ['NOW', 'PVE 主力', '照作者的路線，推主線、深淵、挑戰深淵都靠這幾隻；暗刺是唯一 PVE 和 PvP 都重的。依你的截圖，這幾隻都已經練到 Max。'],
  next: ['NEXT', '深淵後段與討伐', '深淵 80–100、挑戰深淵、討伐異界會用到的。'],
  later: ['LATER', '之後', '只在 PvP 用、或深淵很後段才用的。橘雪莉的原則是指南沒要求就先不打競技場，例外是衝 2000 分換完整版暗刺。'],
};
const srcLink = (id, label = '出處') => /^https?:/.test(id)
  ? `<a class="src-link" href="${esc(id)}" target="_blank" rel="noopener" title="粉絲站資料，官方只公布截圖">epic7tools</a>`
  : `<a class="src-link" href="#${id}">${label}</a>`;
function planEntry(id, label, h3, inner, q) {
  const art = document.createElement('article');
  art.className = 'entry plan';
  art.id = id;
  art.dataset.label = label;
  art.dataset.q = q;
  art.dataset.tags = '養成 優先序 練誰';
  art.innerHTML = `<h3><span>${h3}</span></h3><div class="body">${inner}</div>`;
  return art;
}
function lvBadge(code) {
  const P = MINE.plan, st = P.status[code];
  if (!st) return P.notShown.includes(code) ? '<span class="lv lv-unk">截圖沒拍到</span>' : '';
  const [lv, plus] = st;
  const txt = lv === 'Max' ? 'Max' : /^\d+$/.test(lv) ? lv + ' 等' : lv;
  return `<span class="lv ${lv === 'Max' ? 'lv-max' : 'lv-low'}">${txt}${plus ? ` +${plus}` : ''}</span>`;
}
function renderPlan() {
  const sec = document.getElementById('ch-plan');
  const P = MINE.plan;
  // 依截圖的下一步＋現況
  const groups = [['已練到 Max', c => P.status[c][0] === 'Max'], ['還沒練', c => P.status[c][0] !== 'Max']];
  const statusHtml = groups.map(([t, f]) => `<div class="st-group"><p class="st-h">${t}</p><div class="st-heroes">`
    + Object.keys(P.status).filter(f).map(c => `<span class="st-hero" title="${esc(HERO.get(c).name)}">${avImg(c, '', false)}<small>${esc(nickOf(HERO.get(c)))}</small>${lvBadge(c)}</span>`).join('')
    + '</div></div>').join('')
    + (P.notShown.length ? '' : '<!-- -->') + `<div class="st-group"${P.notShown.length ? '' : ' hidden'}><p class="st-h">你說有、截圖沒拍到</p><div class="st-heroes">${P.notShown.map(c => `<span class="st-hero">${avImg(c, '', false)}<small>${esc(nickOf(HERO.get(c)))}</small></span>`).join('')}</div></div>`;
  sec.appendChild(planEntry('plan-steps', '接下來做什麼', '<span class="en">NEXT UP</span>接下來做什麼',
    `<p class="tier-lead">依你 ${esc(P.statusDate)} 的英雄清單排。等級照截圖，清單上的 +數字照原樣標。</p>`
    + '<ol class="steps">' + P.steps.map(([k, t, s]) => `<li><b>${esc(k)}</b><span>${esc(t)} ${srcLink(s)}</span></li>`).join('') + '</ol>'
    + `<div class="st-wrap">${statusHtml}</div>`, '接下來 做什麼 現況 等級 練到哪'));
  // 你的進度
  sec.appendChild(planEntry('plan-progress', '你的進度', '你的進度：下一個節點在哪', '<div class="prog-grid">'
    + P.progress.map(p => `<section class="prog"><p class="prog-mode">${esc(p.mode)}</p><p class="prog-now">${esc(p.now)}</p><ul>`
      + p.next.map(([k, t, s]) => `<li><b>${esc(k)}</b>${esc(t)} ${srcLink(s)}</li>`).join('') + '</ul></section>').join('')
    + '</div>', '進度 下一步 深淵 主線 討伐 里程碑'));
  // 三段
  for (const tier of ['now', 'next', 'later']) {
    const [en, zh, lead] = TIER_INFO[tier];
    const rows = P.plan.filter(r => r.tier === tier).map(r => {
      const h = HERO.get(r.code);
      if (!h) throw new Error('MINE.plan 有不存在的角色代碼：' + r.code);
      const modes = Object.keys(P.matrix[r.code] || {}).length;
      return `<section class="prow${r.transit ? ' transit' : ''}" style="--ring:var(--ring-${h.attr})">`
        + `<div class="plan-id">${avImg(r.code, '', true)}<p><b>${esc(r.alias)}</b><small>${esc(h.name)}</small>`
        + `${lvBadge(r.code)}${r.transit ? '<em class="tag">過渡，別多投</em>' : ''}${modes ? `<span class="modes">用在 ${modes} 種模式</span>` : ''}</p></div>`
        + `<dl><dt>為什麼</dt><dd>${esc(r.why)}</dd><dt>養到多少</dt><dd>${esc(r.target)}</dd><dt>套裝</dt><dd>${esc(r.gear)}</dd></dl>`
        + `<p class="prow-src">${srcLink(r.src)}${GEAR.has(r.code) ? ` ${srcLink('gear-' + r.code, '完整配裝')}` : ''}</p></section>`;
    }).join('');
    sec.appendChild(planEntry(`plan-${tier}`, zh, `<span class="en">${en}</span>${zh}`, `<p class="tier-lead">${esc(lead)}</p><div class="prows">${rows}</div>`,
      `${zh} 先練誰 養成順序 優先`));
  }
  // 模式對照表
  const heroes = Object.keys(P.matrix).sort((a, b) => Object.keys(P.matrix[b]).length - Object.keys(P.matrix[a]).length);
  const table = '<div class="tw"><table class="t ptab"><thead><tr><th>角色</th>' + P.modes.map(m => `<th>${esc(m)}</th>`).join('') + '<th class="n">模式數</th></tr></thead><tbody>'
    + heroes.map(c => {
      const h = HERO.get(c), row = P.matrix[c], n = Object.keys(row).length;
      return `<tr><th><span class="pt-hero">${avImg(c, '', false)}${esc((P.plan.find(r => r.code === c) || {}).alias || h.name)}</span></th>`
        + P.modes.map(m => row[m] ? `<td class="dot" title="${esc(row[m])}"><i style="--ring:var(--ring-${h.attr})"></i><span>${esc(row[m])}</span></td>` : '<td class="dot off"></td>').join('')
        + `<td class="n"><b>${n}</b></td></tr>`;
    }).join('') + '</tbody></table></div>';
  sec.appendChild(planEntry('plan-matrix', '模式對照表', '模式對照表：誰在哪裡派得上用場',
    `<p>用在越多模式的角色，資源投下去回報越大。PVE 欄來自作者的隊伍和官方攻略圖鑑的出場比重；騎士團戰、競技場欄是你的陣容。滑鼠移到點上看細節。</p>${table}`,
    '模式 對照 哪裡用 用在哪'));
  // 資源給誰
  sec.appendChild(planEntry('plan-resources', '資源給誰', '資源給誰',
    '<dl class="res-list">' + P.resources.map(([k, t, s]) => `<dt>${esc(k)}</dt><dd>${esc(t)} ${srcLink(s)}</dd>`).join('') + '</dl>',
    '資源 宇宙晶石 催化劑 星礦晶石 成長的庇護 光譜核心 專武 給誰'));
  // 裝備去哪刷
  const farm = '<div class="tw"><table class="t ftab"><thead><tr><th>去哪刷</th><th>掉的套裝</th><th>你哪些角色要（第一套配裝或作者的 PVE 穿法）</th></tr></thead><tbody>'
    + P.farm.map(f => `<tr><th>${esc(f.where)} ${srcLink(f.src)}</th><td><span class="sets">${f.sets.map(x => `<span class="opt">${setIcon(x)}${esc(x)}</span>`).join('')}</span></td>`
      + `<td><span class="who">${f.who.length ? f.who.map(c => `<a class="who-hero" href="#${GEAR.has(c) ? 'gear-' + c : 'plan-now'}" title="${esc(HERO.get(c).name)}">${avImg(c, '', false)}${esc((P.plan.find(r => r.code === c) || {}).alias || HERO.get(c).name)}</a>`).join('') : '<span class="or">目前沒有</span>'}</span></td></tr>`).join('')
    + '</tbody></table></div>';
  sec.appendChild(planEntry('plan-farm', '裝備去哪刷', '裝備去哪刷',
    `<p>先專心刷雙足飛龍：速度套最通用（作者）。下表把各討伐掉的套裝，對到你的角色需要的套裝。</p>${farm}`,
    '刷裝備 去哪刷 套裝 討伐 掉什麼'));
}
