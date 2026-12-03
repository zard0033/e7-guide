// 記錄 React 遷移的等價基準（docs/plan-react-migration.md 第 2 節、階段 0 的 0.1–0.5、0.7）。
//
//   npm run baseline              → 用最後一次改到 index.html 的 commit；index.html 有沒 commit 的改動就停下
//   npm run baseline -- <commit>  → 用指定 commit 的 index.html
//   改了 build/、重建 index.html 之後：先 commit index.html，再重錄基準（npm test 會檢查兩者對得上）
//
// 做法：git show <commit>:index.html 寫到暫存資料夾，用本機小型靜態伺服器（127.0.0.1、隨機埠）
// 給 Playwright 開。每個情境開新的 browser context（localStorage 從空的開始），外部請求一律擋掉，
// 日期用 clock.setFixedTime 固定、時區固定，輸出不含時間戳，同一個 commit 跑兩次逐位元相同。
//
// 產出（tests/baseline/）：
//   meta.json      來源 commit、固定日期與時區、各種挑選規則、挑出來的查詢與角色、筆數
//   ids.json       0.1 每個 id 的正規化 textContent
//   search.json    0.2 索引的文件集合、固定查詢的結果清單、鍵盤行為
//   copy.chromium.txt / copy.webkit.txt   0.3 複製文字（UTF-8，逐位元）
//   storage.json   0.4 三個 localStorage key 在實際操作後的值
//   derived.json   0.5 角色名的 title、MINE 與 AVATARS（只留代碼）、四張計算出來的表格
//
// 手動維護、這支程式不會改寫的檔案：
//   chrome-selectors.json  0.1 要排除的介面元素：[{ "selector": CSS 選擇器, "reason": 為什麼排除 }]
//   allowed-diffs.json     0.7 允許的差異，一開始是空陣列。每一筆的格式：
//     {
//       "file": "ids.json" | "search.json" | "copy.chromium.txt" | "copy.webkit.txt" | "storage.json" | "derived.json",
//       "key": 該檔裡哪一項（ids.json 填 id；search.json 填查詢字串或鍵盤動作；其他填 JSON 路徑）,
//       "deviation": 2–7 的整數，引用計畫第 2 節「刻意不同」的編號（第 1 條只管樣式，不能拿來放行差異）,
//       "reason": 差在哪、為什麼可以,
//       "dropTerms": （只限名詞對照）新站多出的那幾組的第一個名字；A2 去掉這幾組後要和基準逐字相同
//       "override": （只限 search.json 的 keyboard）{ 基準步驟的 action: { 欄位: 新站的值 } }；A5 照基準重播，只有這些欄位改比新值
//     }
//   ids.json 的放行一定要附可驗的條件（目前只有 dropTerms），否則 A2 不認。
//   格式由 tests/baseline.test.mjs 的 zod schema 檢查。
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, webkit } from '@playwright/test';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tests', 'baseline');
const FIXED_TIME = '2026-12-02T12:00:00+08:00';
const TIMEZONE = 'Asia/Taipei';
const LOCALE = 'zh-TW';
const VIEWPORT = { width: 1280, height: 900 };
const KEYS = ['e7-guide-theme', 'e7-guide-done', 'e7-guide-roster'];
const STAGE_QUERY_COUNT = 10;
const HERO_QUERY_COUNT = 10;
const NO_RESULT_QUERY = 'qqqzzz';

// 寫進 meta.json 的規則說明，和下面的實作一一對應
const RULES = {
  ids: '取 section.chapter 本身與其底下所有有 id 的元素（文件順序）；落在 chrome-selectors.json 任一選擇器裡的元素不收；'
    + '收的元素先複製一份、刪掉其中符合 chrome-selectors.json 的子樹，再取 textContent。'
    + '在空的 localStorage、所有 script 跑完（load 事件）之後取。',
  text: 'textContent 的 ASCII 空白（空格、\\t、\\n、\\f、\\r）連續一段換成一個空格，再去頭尾空白；全形空白與 NBSP 照原樣保留（瀏覽器排版也不會合併它們）。',
  stageQueries: `頁面上所有 .stage 依文件順序排成清單（共 n 個），取第 floor(i×n/${STAGE_QUERY_COUNT}) 個（i = 0…${STAGE_QUERY_COUNT - 1}）。`
    + '查詢字串由 data-title 轉成：「X 第N層」→「XN」（例：深淵 第92層 → 深淵92）；其他取結尾的關卡編號（例：主線 3-4-9 → 3-4-9）。',
  heroQueries: `MINE.teams 的成員與 MINE.gear 的角色代碼取聯集，依代碼字串排序，取前 ${HERO_QUERY_COUNT} 個，查詢字串是 DATA.heroes 裡的英文名；`
    + `不足 ${HERO_QUERY_COUNT} 個時，依代碼順序從 DATA.heroes 其餘角色補。`,
  roster: 'MINE.teams 的成員與 MINE.gear 的角色代碼取聯集（依代碼排序），再加上四星、三星各自的火屬、水屬中代碼最小的兩隻（共 8 隻）。'
    + '在載入前寫進 localStorage 的 e7-guide-roster。',
  keyboardQuery: '方向鍵、Esc、Enter 用查詢清單中第一個同時有至少 2 筆攻略結果和至少 1 筆原文片段的查詢；'
    + '「前往收合的關卡」另用第一個第一筆結果是關卡的關卡查詢。',
  storage: '依序：按深色主題 → 勾 input[data-step] 文件順序的前兩個 → 勾複製文字角色清單的前三隻 → 按自動主題；每一步後記錄三個 key 的原始字串（沒有就是 null）。',
};

function git(args, opts = {}) {
  return execFileSync('git', ['-C', ROOT, ...args], { maxBuffer: 64 * 1024 * 1024, ...opts });
}

/** 預設來源：最後一次改到 index.html 的 commit。工作目錄的 index.html 和它不同時停下，免得錄到舊版。 */
function defaultRef() {
  if (git(['status', '--porcelain', '--', 'index.html'], { encoding: 'utf8' }).trim()) {
    throw new Error('index.html 有還沒 commit 的改動：先 commit 再重錄基準，或用 npm run baseline -- <commit> 指定來源');
  }
  return git(['log', '-1', '--format=%H', '--', 'index.html'], { encoding: 'utf8' }).trim();
}

function loadSource(ref) {
  const sha = git(['rev-parse', '--verify', `${ref}^{commit}`], { encoding: 'utf8' }).trim();
  const html = git(['show', `${sha}:index.html`], { encoding: 'buffer' });
  return { sha, html };
}

function serve(dir) {
  const file = path.join(dir, 'index.html');
  const server = http.createServer((req, res) => {
    if (req.url === '/index.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(fs.readFileSync(file));
    } else {
      res.writeHead(404);
      res.end();
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function openPage(browser, url, { init = [] } = {}) {
  const context = await browser.newContext({ locale: LOCALE, timezoneId: TIMEZONE, viewport: VIEWPORT, serviceWorkers: 'block' });
  // 只放行本機伺服器；原文片段的巴哈連結之類的外部請求一律擋掉
  const origin = new URL(url).origin;
  await context.route('**/*', route => (route.request().url().startsWith(origin + '/') ? route.continue() : route.abort()));
  for (const [fn, arg] of init) await context.addInitScript(fn, arg);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(new Date(FIXED_TIME));
  await page.goto(url, { waitUntil: 'load' });
  const now = await page.evaluate(() => new Date().toISOString());
  if (now !== new Date(FIXED_TIME).toISOString()) throw new Error(`固定日期沒生效：${now}`);
  return { context, page, errors };
}

async function closePage({ context, errors }, label) {
  await context.close();
  if (errors.length) throw new Error(`${label}：頁面丟出錯誤\n${errors.join('\n')}`);
}

// 0.1：每個 id 的正規化 textContent
function captureIds({ all, mustMatch }) {
  const chrome = all.join(', ');
  const norm = s => s.replace(/[ \t\n\f\r]+/g, ' ').replace(/^ | $/g, '');
  const out = {};
  const dups = [];
  for (const el of document.querySelectorAll('section.chapter, section.chapter [id]')) {
    if (el.closest(chrome)) continue;
    if (Object.hasOwn(out, el.id)) dups.push(el.id);
    const clone = el.cloneNode(true);
    clone.querySelectorAll(chrome).forEach(n => n.remove());
    out[el.id] = norm(clone.textContent);
  }
  if (dups.length) throw new Error('重複的 id：' + dups.join(', '));
  // 防打錯字：舊頁上該有的選擇器都要對得到元素（newSiteOnly 的只在新站出現，不檢查）
  const unmatched = mustMatch.filter(s => !document.querySelector('section.chapter ' + s + ', section.chapter' + s));
  if (unmatched.length) throw new Error('chrome-selectors.json 有選擇器在章節裡找不到元素：' + unmatched.join(', '));
  return out;
}

// 查詢集合、複製用的角色清單都從頁面本身的資料挑，換 commit 也一致
function pickInputs({ stageCount, heroCount }) {
  const stages = [...document.querySelectorAll('section.chapter .stage')];
  const toQuery = t => {
    let m = t.match(/^(\S+)\s*第(\d+)層$/);
    if (m) return m[1] + m[2];
    m = t.match(/(\d+(?:-\d+)+)$/);
    if (m) return m[1];
    throw new Error('認不得的關卡標題：' + t);
  };
  const stageQueries = [];
  for (let i = 0; i < stageCount; i++) {
    const s = stages[Math.floor((i * stages.length) / stageCount)];
    stageQueries.push({ q: toQuery(s.dataset.title), stage: s.id, title: s.dataset.title });
  }
  const heroes = new Map(DATA.heroes.map(h => [h[0], h]));
  const teamGear = [...new Set([...MINE.teams.flatMap(t => t.members), ...MINE.gear.map(g => g.code)])].sort();
  const missing = teamGear.filter(c => !heroes.has(c));
  if (missing.length) throw new Error('MINE 裡有 DATA.heroes 沒有的角色：' + missing.join(', '));
  const heroCodes = teamGear.slice(0, heroCount);
  for (const c of [...heroes.keys()].sort()) if (heroCodes.length < heroCount && !heroCodes.includes(c)) heroCodes.push(c);
  const heroQueries = heroCodes.map(c => {
    if (!heroes.get(c)[2]) throw new Error('角色沒有英文名：' + c);
    return { q: heroes.get(c)[2], code: c };
  });
  const extra = [];
  for (const grade of [4, 3]) {
    for (const attr of [0, 1]) {
      const codes = DATA.heroes.filter(h => h[3] === grade && h[4] === attr && !teamGear.includes(h[0])).map(h => h[0]).sort();
      if (codes.length < 2) throw new Error(`${grade} 星屬性 ${attr} 不足兩隻`);
      extra.push(...codes.slice(0, 2));
    }
  }
  return {
    stageQueries, heroQueries, roster: [...teamGear, ...extra],
    examples: DATA.examples, synonymHeads: DATA.synonyms.map(g => g[0]),
    stepIds: [...document.querySelectorAll('section.chapter input[data-step]')].map(b => b.dataset.step),
  };
}

// 0.2 (a)：MiniSearch 是 UMD，載入時執行 globalThis.MiniSearch = factory()。
// 在任何 script 之前攔下這個賦值，包住 prototype.add（addAll 內部逐筆呼叫 add），記下每一筆實際被索引的文件。
function hookMiniSearch() {
  const docs = [];
  window.__baselineCorpus = docs;
  let MS;
  Object.defineProperty(window, 'MiniSearch', {
    configurable: true,
    enumerable: true,
    get: () => MS,
    set(v) {
      MS = v;
      const add = v.prototype.add;
      v.prototype.add = function (doc) {
        docs.push(JSON.parse(JSON.stringify(doc)));
        return add.call(this, doc);
      };
    },
  });
}

function corpusCheck() {
  const docs = window.__baselineCorpus;
  const ids = new Set(docs.map(d => d.id));
  const expected = document.querySelectorAll('section.chapter article.entry').length
    + document.querySelectorAll('section.chapter .stage').length + DATA.raw.length;
  return { count: docs.length, unique: ids.size, expected };
}

function readResults() {
  const box = document.getElementById('results');
  const guide = [...box.querySelectorAll('button.res[data-go]')].map(b => b.dataset.go);
  // 原文片段在畫面上沒有 id：用網址、樓層標示、截斷後的內文對回 DATA.raw，必須剛好對到一筆
  const raw = [...box.querySelectorAll('a.res')].map(a => {
    const href = a.getAttribute('href');
    const where = a.querySelector('.ch').textContent;
    const body = a.querySelector('.s').textContent;
    const hits = DATA.raw.filter(r => r.url === href && r.where === where
      && (r.body.length > 160 ? r.body.slice(0, 160) + '…' : r.body) === body);
    if (hits.length !== 1) throw new Error(`原文片段對到 ${hits.length} 筆：${where} ${body.slice(0, 30)}`);
    return hits[0].id;
  });
  if (box.querySelectorAll('.res').length !== guide.length + raw.length) throw new Error('有認不得的搜尋結果列');
  return { guide, raw };
}

async function runQuery(page, q) {
  const input = page.locator('#q');
  await input.press('Escape');
  await page.waitForFunction(() => document.getElementById('results').childElementCount === 0);
  await input.fill(q);
  await page.waitForFunction(rendered, q);
  return page.evaluate(readResults);
}

function keyboardState() {
  const list = [...document.querySelectorAll('#results .res')];
  const a = document.activeElement;
  const target = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  const det = target && target.closest('details');
  const top = target ? target.getBoundingClientRect().top : null;
  return {
    focus: !a || a === document.body ? 'body' : a.id ? '#' + a.id : a.tagName.toLowerCase(),
    inputValue: document.getElementById('q').value,
    searching: document.body.classList.contains('searching'),
    results: list.length,
    emptyMessage: !!document.querySelector('#results .empty'),
    selected: list.findIndex(el => el.classList.contains('sel')),
    hash: location.hash,
    chapter: (document.querySelector('section.chapter.current') || {}).id || null,
    targetDetailsOpen: det ? det.open : null,
    targetInViewport: target ? top >= 0 && top < innerHeight : null,
  };
}

// 搜尋結果畫好了：有結果時標題列寫著這次的查詢；沒結果時出現提示（呼叫前結果區必須是空的）
function rendered(q) {
  const head = document.querySelector('#results .res-head');
  return head ? head.textContent.startsWith('「' + q.trim() + '」') : !!document.querySelector('#results .empty');
}

// 0.2 (c)：鍵盤行為。中文是輸入法一次送出整串，用 insertText 打字，只觸發一次 input 事件
async function recordKeyboard(page, query, stageQuery) {
  const steps = [];
  const snap = async (action, extra = {}) => steps.push({ action, ...extra, ...(await page.evaluate(keyboardState)) });
  const typeQuery = async q => {
    if (await page.evaluate(() => document.getElementById('results').childElementCount)) throw new Error('打字前結果區不是空的');
    await page.keyboard.insertText(q);
    await page.waitForFunction(rendered, q);
  };
  await snap('load');
  await page.keyboard.press('/');
  await snap('press / (focus on body)');
  await typeQuery(query);
  await snap('type query', { query });
  await page.keyboard.press('ArrowUp');
  await snap('ArrowUp with nothing selected');
  await page.keyboard.press('ArrowDown');
  await snap('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await snap('ArrowDown past the last result');
  await page.keyboard.press('ArrowUp');
  await snap('ArrowUp past the first result');
  await page.keyboard.press('/');
  await page.waitForFunction(rendered, query + '/');
  await snap('press / (focus in search box)');
  await page.keyboard.press('Escape');
  await snap('Escape');
  await page.keyboard.press('/');
  await typeQuery(query);
  await page.keyboard.press('Enter');
  await snap('Enter with nothing selected', { query });
  // 關卡在收合的 details 裡，看前往時會不會展開
  await page.keyboard.press('/');
  await typeQuery(stageQuery);
  const detailsOpenBefore = await page.evaluate(() => {
    const id = document.querySelector('#results .res').dataset.go;
    return document.getElementById(id).closest('details').open;
  });
  await page.keyboard.press('Enter');
  await snap('Enter with nothing selected (stage inside details)', { query: stageQuery, detailsOpenBefore });
  await page.keyboard.press('/');
  await typeQuery(query);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await snap('ArrowDown twice', { query });
  await page.keyboard.press('Enter');
  await snap('Enter on the selected result', { query });
  await page.keyboard.press('/');
  await typeQuery(NO_RESULT_QUERY);
  await page.keyboard.press('Enter');
  await snap('Enter with no results', { query: NO_RESULT_QUERY });
  return steps;
}

// 0.3：複製文字。剪貼簿在 init script 裡換成記錄用的 stub
function stubClipboard() {
  window.__copied = [];
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText: t => { window.__copied.push(String(t)); return Promise.resolve(); } },
  });
}

function presetRoster([key, codes]) {
  if (location.protocol === 'http:' && localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(codes));
}

async function recordCopy(browserType, url, roster) {
  const browser = await browserType.launch();
  try {
    const session = await openPage(browser, url, { init: [[stubClipboard], [presetRoster, ['e7-guide-roster', roster]]] });
    const { page } = session;
    await page.click('#toc a[data-ch="ch-roster"]');
    const count = await page.locator('#roster-app .roster-count').textContent();
    if (count !== `已勾 ${roster.length} 隻`) throw new Error(`${browserType.name()}：角色清單沒有全部生效（${count}）`);
    await page.click('#roster-app .roster-copy');
    await page.waitForFunction(() => window.__copied.length > 0);
    const copied = await page.evaluate(() => window.__copied);
    const msg = await page.locator('#roster-app .roster-msg').textContent();
    if (copied.length !== 1 || msg !== `已複製 ${roster.length} 隻角色。`) throw new Error(`${browserType.name()}：複製沒有走 clipboard API（${msg}）`);
    await closePage(session, `copy ${browserType.name()}`);
    return { text: copied[0], version: browser.version() };
  } finally {
    await browser.close();
  }
}

// 0.4：實際操作後的 localStorage
async function recordStorage(page, stepIds, heroCodes) {
  const steps = [];
  const snap = async action => steps.push({
    action,
    ...(await page.evaluate(keys => ({
      values: Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)])),
      otherKeys: Object.keys(localStorage).filter(k => !keys.includes(k)).sort(),
      htmlDataTheme: document.documentElement.dataset.theme ?? null,
    }), KEYS)),
  });
  await snap('load');
  await page.click('#theme button[data-theme="dark"]');
  await snap('click theme: dark');
  for (const id of stepIds) {
    const chapter = await page.evaluate(i => document.getElementById(i).closest('section.chapter').id, id);
    await page.click(`#toc a[data-ch="${chapter}"]`);
    await page.locator(`input[data-step="${id}"]`).check();
    await snap(`tick step ${id}`);
  }
  await page.click('#toc a[data-ch="ch-roster"]');
  for (const code of heroCodes) {
    // 勾選框被頭像蓋住，使用者點的是整張卡片（label）；工具列黏在頁首下，先捲到畫面中間再點
    const card = page.locator(`#roster-app label.roster-hero[data-code="${code}"]`);
    await card.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await card.click();
    if (!(await card.locator('input').isChecked())) throw new Error('角色沒勾上：' + code);
    await snap(`tick hero ${code}`);
  }
  await page.click('#theme button[data-theme="auto"]');
  await snap('click theme: auto');
  return steps;
}

// 0.5：衍生資料
function captureDerived() {
  const norm = s => s.replace(/[ \t\n\f\r]+/g, ' ').replace(/^ | $/g, '');
  // 文字 → { title: 出現次數 }。同一個字對到不同角色時（render.js:111 的 prefer），另外逐筆記下出現在哪個 id 底下
  const titleMap = selector => {
    const els = [...document.querySelectorAll(selector)];
    const byText = {};
    for (const el of els) {
      const text = norm(el.textContent);
      byText[text] ??= {};
      byText[text][el.title] = (byText[text][el.title] || 0) + 1;
    }
    const ambiguous = els.filter(el => Object.keys(byText[norm(el.textContent)]).length > 1)
      .map(el => ({ text: norm(el.textContent), title: el.title, at: el.parentElement.closest('[id]').id }));
    return { byText, ambiguous };
  };
  const grid = selector => {
    const tables = document.querySelectorAll(selector);
    if (tables.length !== 1) throw new Error(`${selector} 對到 ${tables.length} 張表`);
    const rows = [...tables[0].querySelectorAll('tr')];
    return {
      text: rows.map(tr => [...tr.cells].map(c => norm(c.textContent))),
      classes: rows.map(tr => [...tr.cells].map(c => c.className)),
    };
  };
  const keysOnly = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Object.keys(v)]));
  const mine = { ...MINE, icons: keysOnly(MINE.icons) };
  const out = {
    heroTitles: {
      inlineNames: titleMap('section.chapter b.hn'),
      teamChips: titleMap('section.chapter .team > span.has-av'),
    },
    mine,
    avatars: keysOnly(AVATARS),
    tables: {
      stageStats: grid('#team-stats table'),
      officialStats: grid('#team-official table'),
      modeMatrix: grid('#plan-matrix table'),
      farm: grid('#plan-farm table'),
    },
  };
  if (JSON.stringify(out).includes('data:')) throw new Error('derived.json 混進了 data: 網址');
  return out;
}

function writeJson(name, value) {
  fs.writeFileSync(path.join(OUT, name), JSON.stringify(value, null, 2) + '\n', 'utf8');
}

async function main() {
  const ref = process.argv[2] || defaultRef();
  const { sha, html } = loadSource(ref);
  const chromeEntries = JSON.parse(fs.readFileSync(path.join(OUT, 'chrome-selectors.json'), 'utf8'));
  const chromeSelectors = {
    all: chromeEntries.map(c => c.selector),
    mustMatch: chromeEntries.filter(c => !c.newSiteOnly).map(c => c.selector),
  };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'e7-baseline-'));
  fs.writeFileSync(path.join(tmp, 'index.html'), html);
  const server = await serve(tmp);
  const url = `http://127.0.0.1:${server.address().port}/index.html`;
  const browser = await chromium.launch();
  try {
    // 0.1、0.5、挑選查詢：空的 localStorage、載入完成
    let session = await openPage(browser, url);
    const ids = await session.page.evaluate(captureIds, chromeSelectors);
    const derived = await session.page.evaluate(captureDerived);
    const picks = await session.page.evaluate(pickInputs, { stageCount: STAGE_QUERY_COUNT, heroCount: HERO_QUERY_COUNT });
    await closePage(session, 'ids');

    // 0.2：索引文件集合與固定查詢
    session = await openPage(browser, url, { init: [[hookMiniSearch]] });
    const check = await session.page.evaluate(corpusCheck);
    if (check.count !== check.expected || check.unique !== check.count) throw new Error('索引文件數不對：' + JSON.stringify(check));
    const corpus = await session.page.evaluate(() => window.__baselineCorpus);
    const querySet = [
      ...picks.examples.map(q => ({ kind: 'example', q })),
      ...picks.synonymHeads.map(q => ({ kind: 'synonym', q })),
      ...picks.stageQueries.map(({ q }) => ({ kind: 'stage', q })),
      ...picks.heroQueries.map(({ q }) => ({ kind: 'hero-en', q })),
    ];
    const queries = [];
    for (const item of querySet) queries.push({ ...item, ...(await runQuery(session.page, item.q)) });
    await closePage(session, 'search');

    const kbQuery = queries.find(r => r.guide.length >= 2 && r.raw.length >= 1);
    if (!kbQuery) throw new Error('找不到同時有攻略結果和原文片段的查詢');
    const stageIds = new Set(corpus.filter(d => d.kind === 'stage').map(d => d.id));
    const kbStageQuery = queries.find(r => r.kind === 'stage' && stageIds.has(r.guide[0]));
    if (!kbStageQuery) throw new Error('找不到第一筆結果是關卡的關卡查詢');
    session = await openPage(browser, url);
    const keyboard = await recordKeyboard(session.page, kbQuery.q, kbStageQuery.q);
    await closePage(session, 'keyboard');

    // 0.4
    session = await openPage(browser, url);
    const storage = await recordStorage(session.page, picks.stepIds.slice(0, 2), picks.roster.slice(0, 3));
    await closePage(session, 'storage');

    // 0.3
    const copyChromium = await recordCopy(chromium, url, picks.roster);
    const copyWebkit = await recordCopy(webkit, url, picks.roster);

    const meta = {
      sourceCommit: sha,
      sourceFile: 'index.html',
      fixedTime: FIXED_TIME,
      timezoneId: TIMEZONE,
      locale: LOCALE,
      viewport: VIEWPORT,
      browsers: { chromium: copyChromium.version, webkit: copyWebkit.version },
      rules: RULES,
      selected: {
        stageQueries: picks.stageQueries,
        heroQueries: picks.heroQueries,
        roster: picks.roster,
        keyboardQuery: kbQuery.q,
        keyboardStageQuery: kbStageQuery.q,
        noResultQuery: NO_RESULT_QUERY,
      },
      counts: {
        ids: Object.keys(ids).length,
        queries: queries.length,
        corpus: corpus.length,
        copyChromiumChars: copyChromium.text.length,
        copyWebkitChars: copyWebkit.text.length,
        copyChromiumBytes: Buffer.byteLength(copyChromium.text, 'utf8'),
        copyWebkitBytes: Buffer.byteLength(copyWebkit.text, 'utf8'),
      },
      copyTextsIdentical: copyChromium.text === copyWebkit.text,
    };

    fs.mkdirSync(OUT, { recursive: true });
    writeJson('meta.json', meta);
    writeJson('ids.json', ids);
    writeJson('search.json', { corpus, queries, keyboard: { query: kbQuery.q, stageQuery: kbStageQuery.q, steps: keyboard } });
    writeJson('storage.json', { keys: KEYS, steps: storage });
    writeJson('derived.json', derived);
    fs.writeFileSync(path.join(OUT, 'copy.chromium.txt'), copyChromium.text, 'utf8');
    fs.writeFileSync(path.join(OUT, 'copy.webkit.txt'), copyWebkit.text, 'utf8');
    console.log(`baseline ${sha}: ${meta.counts.ids} ids, ${meta.counts.queries} queries, ${meta.counts.corpus} corpus docs, `
      + `copy ${meta.counts.copyChromiumChars}/${meta.counts.copyWebkitChars} chars (chromium/webkit, ${meta.copyTextsIdentical ? 'identical' : 'DIFFERENT'})`);
  } finally {
    await browser.close();
    server.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

await main();
