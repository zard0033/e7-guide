// 左欄分三組：我的帳號、新手攻略（有章號的）、其他
const navItem = c => `<li><a href="#${esc(c.id)}" data-ch="${esc(c.id)}">`
  + (c.num ? `<span class="n">${esc(c.num)}</span>` : '')
  + `<span>${esc(c.short)}</span><span class="p" data-progress="${esc(c.id)}"></span></a></li>`;
const navGroups = [
  ['我的帳號', chapters.filter(c => c.el.dataset.group === 'me'), 'me'],
  ['新手攻略', chapters.filter(c => c.num), 'guide'],
  ['其他', chapters.filter(c => !c.num && c.el.dataset.group !== 'me'), 'me'],
];
document.getElementById('toc').innerHTML = navGroups.filter(([, cs]) => cs.length)
  .map(([title, cs, cls]) => `<h2>${title}</h2><ol class="${cls}">${cs.map(navItem).join('')}</ol>`).join('');
document.getElementById('toc').addEventListener('click', ev => {
  const a = ev.target.closest('a[data-ch]');
  if (!a) return;
  ev.preventDefault();
  go(a.dataset.ch);
});
// 一次只顯示一章；切章時右欄換成這章的條目
function showChapter(id) {
  if (!chapters.some(c => c.id === id)) throw new Error('沒有這一章：' + id);
  for (const c of chapters) c.el.classList.toggle('current', c.id === id);
  setChapter(id);
}
updateProgress();
