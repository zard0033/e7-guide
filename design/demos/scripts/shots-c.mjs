// 方向 C 定案後的截圖＋檢查：node scripts/shots-c.mjs [輸出資料夾]
// 先 `npm run demo`。檢查每張的橫向溢出與中文斜體，另驗分頁記憶、#gear 優先、跳配裝與返回、返回不蓋內容。
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const BASE = process.env.DEMO_URL ?? 'http://localhost:5178/'
const OUT = process.argv[2] ?? join(tmpdir(), 'e7demo-shots', 'c-final')
mkdirSync(OUT, { recursive: true })
const origin = new URL(BASE).origin
const fail = []
const log = s => console.log(s)
const browser = await chromium.launch()

async function ctxPage(width, theme, height = width === 390 ? 844 : 900) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  const bad = []
  page.on('request', r => { const u = r.url(); if (!u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:')) bad.push('外部 ' + u) })
  page.on('response', r => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`) })
  page.on('pageerror', e => bad.push(String(e)))
  page.on('console', m => { if (m.type() === 'error') bad.push(m.text()) })
  return { ctx, page, bad, url: (hash = '') => `${BASE}?d=c&theme=${theme}${hash}` }
}
async function settle(page, ms = 500) {
  await page.waitForTimeout(ms)
  await page.evaluate(() => Promise.all([...document.images].map(i => (i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r })))))
  await page.evaluate(() => document.fonts.ready)
}
async function check(page, label) {
  const r = await page.evaluate(() => {
    const cjk = /[\u3400-\u9fff]/
    const italic = []
    for (const el of document.querySelectorAll('body *')) {
      if (getComputedStyle(el).fontStyle !== 'normal' && [...el.childNodes].some(n => n.nodeType === 3 && cjk.test(n.textContent))) italic.push(el.tagName + '.' + el.className)
    }
    return { sw: document.documentElement.scrollWidth, iw: innerWidth, italic }
  })
  if (r.sw > r.iw) fail.push(`${label}: 橫向溢出 ${r.sw} > ${r.iw}`)
  if (r.italic.length) fail.push(`${label}: 中文斜體 ${r.italic.slice(0, 3).join(', ')}`)
  log(`${label}: ${r.sw}/${r.iw}${r.italic.length ? ' 斜體!' : ''}`)
}
async function shot(page, name, full = false) {
  await page.screenshot({ path: join(OUT, name), fullPage: full })
  await check(page, name)
}
const pos = page => page.evaluate(() => ({
  y: Math.round(scrollY),
  s: Object.fromEntries([...document.querySelectorAll('[data-scroll-key]')].map(e => [e.dataset.scrollKey, Math.round(e.scrollTop)])),
}))
const same = (a, b) => Math.abs(a.y - b.y) <= 4 && Object.keys(a.s).every(k => Math.abs((a.s[k] ?? 0) - (b.s[k] ?? 0)) <= 4)
/** 「返回」有沒有蓋到內容：按鈕必須在黏住的頂列或欄標題裡 */
const backInChrome = page => page.evaluate(() => {
  const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('返回') && x.offsetParent)
  return b ? !!b.closest('.c-top, .c-col-h') : null
})

for (const theme of ['light', 'dark']) {
  for (const w of [1280, 1265, 390]) {
    const { ctx, page, bad, url } = await ctxPage(w, theme)
    await page.goto(url(), { waitUntil: 'networkidle' })
    await settle(page)
    await shot(page, `c-${theme}-${w}.png`, w === 390)
    // 攻略
    await page.locator('.c-guide-link').click()
    await settle(page, 600)
    await shot(page, `c-${theme}-${w}-guide.png`, false)
    if (w === 390 || w === 1280) {
      await page.evaluate(() => document.querySelector('.c-doc')?.scrollIntoView({ block: 'start' }))
      await settle(page, 200)
      await shot(page, `c-${theme}-${w}-guide-title.png`, false)
      await page.evaluate(() => scrollTo(0, 0))
    }
    // 章節選單（手機與 1100–1279 是下拉；1280 起是左欄）
    if (w === 390) {
      await page.locator('.c-pick-trigger').first().click()
      await settle(page, 400)
      await shot(page, `c-${theme}-${w}-chapter-menu.png`, false)
      await page.keyboard.press('Escape')
    }
    if (bad.length) fail.push(`c-${theme}-${w}: ${bad.join(' | ')}`)
    await ctx.close()
  }
}

// 1180 寬：章節下拉在文件上方
{
  const { ctx, page, url } = await ctxPage(1180, 'dark')
  await page.goto(url(), { waitUntil: 'networkidle' })
  await page.locator('.c-guide-link').click()
  await settle(page, 600)
  await page.locator('.c-doc-picker .c-pick-trigger').click()
  await settle(page, 400)
  await shot(page, 'c-dark-1180-chapter-menu.png')
  await ctx.close()
}

// 跳配裝與返回（桌機深色、手機淺色）
for (const [w, theme] of [[1280, 'dark'], [390, 'light']]) {
  const tag = `c-${theme}-${w}`
  const { ctx, page, url } = await ctxPage(w, theme)
  await page.goto(url(), { waitUntil: 'networkidle' })
  if (w === 390) await page.locator('.c-link', { hasText: '能配什麼' }).click()
  await settle(page, 600)
  const link = page.locator('a.hero-ref.is-link[href="#gear-c1176"]').last()
  await link.evaluate(el => el.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(250)
  const before = await pos(page)
  await link.click()
  await settle(page, 800)
  const top = await page.evaluate(() => Math.round(document.getElementById('gear-c1176').getBoundingClientRect().top))
  const chrome = await backInChrome(page)
  await shot(page, `${tag}-gear-jump.png`)
  if (chrome !== true) fail.push(`${tag}: 返回不在頂列／欄標題（${chrome}）`)
  if (top < 0 || top > 200) fail.push(`${tag}: 配裝落點 ${top}`)
  await page.getByRole('button', { name: '返回' }).click()
  await settle(page, 800)
  const back1 = await pos(page)
  await shot(page, `${tag}-returned.png`)
  await link.click()
  await settle(page, 800)
  await page.goBack()
  await settle(page, 800)
  const back2 = await pos(page)
  if (!same(before, back1)) fail.push(`${tag}: 返回後 ${JSON.stringify(back1)} ≠ ${JSON.stringify(before)}`)
  if (!same(before, back2)) fail.push(`${tag}: 上一頁後 ${JSON.stringify(back2)} ≠ ${JSON.stringify(before)}`)
  log(`${tag} jump: 原位 ${JSON.stringify(before)} 配裝頂 ${top} 返回 ${JSON.stringify(back1)} 上一頁 ${JSON.stringify(back2)}`)
  await ctx.close()
}

// 隊伍展開：打法裡的「和英」要對到這隊的旁觀者和英（配裝連結）；章節選單的「我的陣容」切到能配什麼
for (const [w, theme] of [[1280, 'dark'], [390, 'light']]) {
  const tag = `c-${theme}-${w}`
  const { ctx, page, url } = await ctxPage(w, theme)
  await page.goto(url(), { waitUntil: 'networkidle' })
  if (w === 390) await page.locator('.c-link', { hasText: '能配什麼' }).click()
  await settle(page, 500)
  const card = page.locator('#team-gvg-d1')
  await card.locator('.c-team-more').click()
  await settle(page, 600)
  await card.scrollIntoViewIfNeeded()
  await shot(page, `${tag}-team-expanded.png`)
  const href = await card.locator('.c-team-body a.name-tag', { hasText: '和英' }).first().getAttribute('href').catch(() => null)
  if (href !== '#gear-c2128') fail.push(`${tag}: 防守一打法的「和英」連到 ${href}`)
  log(`${tag} 防守一「和英」→ ${href}`)
  if (w === 390) {
    await page.locator('.c-guide-link').click()
    await settle(page, 500)
    await page.locator('.c-pick-trigger').first().click()
    await settle(page, 400)
    await page.getByRole('menuitem', { name: /我的陣容/ }).click()
    await settle(page, 600)
    const cur = await page.evaluate(() => document.querySelector('.c-link[aria-current="step"]')?.textContent)
    if (!cur?.includes('能配什麼')) fail.push(`章節選單「我的陣容」→ ${cur}`)
    log(`章節選單「我的陣容」→ ${cur}`)
  }
  await ctx.close()
}

// 手機：換分頁後重新整理，回到同一頁；網址帶 #gear 時以 #gear 為準
{
  const made = await ctxPage(390, 'light')
  const { ctx, url } = made
  let page = made.page
  await page.goto(url(), { waitUntil: 'networkidle' })
  await page.locator('.c-link', { hasText: '能配什麼' }).click()
  await settle(page, 500)
  await page.reload({ waitUntil: 'networkidle' })
  await settle(page, 500)
  const curReload = await page.evaluate(() => document.querySelector('.c-link[aria-current="step"]')?.textContent)
  if (!curReload?.includes('能配什麼')) fail.push(`reload 後分頁是「${curReload}」`)
  // 新開同一網址（沒有上一頁紀錄）：只能靠 localStorage
  await page.goto(url(), { waitUntil: 'networkidle' })
  await settle(page, 500)
  const cur = await page.evaluate(() => document.querySelector('.c-link[aria-current="step"]')?.textContent)
  const saved = await page.evaluate(() => localStorage.getItem('e7demo-c-tab'))
  await shot(page, 'c-light-390-reload-tab.png')
  if (!cur?.includes('能配什麼')) fail.push(`重新整理後分頁是「${cur}」`)
  log(`reload: ${curReload}；新開網址: ${cur}；e7demo-c-tab=${saved}`)
  // 同一頁只改 #：當成深連結
  await page.goto(url('#gear-c6005'), { waitUntil: 'networkidle' })
  await settle(page, 600)
  const sameDoc = await page.evaluate(() => [document.querySelector('.c-link[aria-current="step"]')?.textContent, Math.round(document.getElementById('gear-c6005')?.getBoundingClientRect().top ?? -999)])
  log(`同頁改 #gear-c6005: ${sameDoc.join(' / ')}`)
  if (!String(sameDoc[0]).includes('怎麼穿')) fail.push(`同頁改 # 沒切到配裝：${sameDoc}`)
  // 新分頁直接開帶 # 的網址（localStorage 存的是能配什麼）
  await page.close()
  const page2 = await ctx.newPage()
  page = page2
  await page.goto(url('#gear-c6005'), { waitUntil: 'networkidle' })
  await settle(page, 600)
  const cur2 = await page.evaluate(() => document.querySelector('.c-link[aria-current="step"]')?.textContent)
  const top = await page.evaluate(() => Math.round(document.getElementById('gear-c6005')?.getBoundingClientRect().top ?? -999))
  const backVis = await page.getByRole('button', { name: '返回' }).isVisible().catch(() => false)
  await shot(page, 'c-light-390-hash-wins.png')
  if (!cur2?.includes('怎麼穿') || top < 0 || top > 200) fail.push(`#gear 沒有優先：分頁 ${cur2}，位置 ${top}`)
  if (backVis) fail.push('深連結卻出現返回')
  const keys = await page.evaluate(() => Object.keys(localStorage))
  if (keys.some(k => k.startsWith('e7-guide-'))) fail.push(`動到正式站的 key：${keys}`)
  log(`hash: 分頁 ${cur2}，天秤之主位置 ${top}，localStorage keys ${keys.join(',')}`)
  await ctx.close()
}

await browser.close()
console.log('\n==== 問題 ====\n' + (fail.length ? fail.join('\n') : '無'))
process.exitCode = fail.length ? 1 : 0
