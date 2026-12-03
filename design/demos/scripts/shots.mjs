// 樣張截圖＋檢查。先 `npm run demo`，再：node scripts/shots.mjs [輸出資料夾]
// 檢查：橫向溢出、中文斜體、外部請求、跳配裝後「返回」與上一頁回到原位、非配裝角色不可點
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const BASE = process.env.DEMO_URL ?? 'http://localhost:5178/'
const OUT = process.argv[2] ?? join(tmpdir(), 'e7demo-shots')
mkdirSync(OUT, { recursive: true })
const origin = new URL(BASE).origin
const report = []
const fail = []
const log = (s) => { report.push(s); console.log(s) }

const browser = await chromium.launch()

async function open(dir, theme, width, height = 900, hash = '') {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  const ext = []
  const errs = []
  page.on('request', r => { const u = r.url(); if (!u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:')) ext.push(u) })
  page.on('response', r => { if (r.status() >= 400) errs.push(`${r.status()} ${r.url()}`) })
  page.on('pageerror', e => errs.push(String(e)))
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
  await page.goto(`${BASE}?d=${dir}&theme=${theme}${hash}`, { waitUntil: 'networkidle' })
  await settle(page)
  return { ctx, page, ext, errs }
}
async function settle(page, ms = 450) {
  await page.waitForTimeout(ms)
  await page.evaluate(() => Promise.all([...document.images].map(i => (i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r })))))
  await page.evaluate(() => document.fonts.ready)
}
async function checks(page, label) {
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
  return r
}
const pos = (page) => page.evaluate(() => ({
  y: Math.round(scrollY),
  s: Object.fromEntries([...document.querySelectorAll('[data-scroll-key]')].map(e => [e.dataset.scrollKey, Math.round(e.scrollTop)])),
  hash: location.hash,
}))
const same = (a, b) => Math.abs(a.y - b.y) <= 4 && Object.keys(a.s).every(k => Math.abs((a.s[k] ?? 0) - (b.s[k] ?? 0)) <= 4)
const shot = (page, name, full = true) => page.screenshot({ path: join(OUT, name), fullPage: full })

const TEAMS_NAV = {
  a: async (p, w) => (w < 720 ? p.locator('.a-dock button', { hasText: '陣容' }).click() : p.locator('.a-tab', { hasText: '陣容' }).click()),
  b: async (p, w) => (w < 1024 ? (await p.locator('.b-menu').click(), await p.waitForTimeout(350), await p.locator('.b-drawer .b-index-h', { hasText: '我的陣容' }).click()) : p.locator('.b-side .b-index-h', { hasText: '我的陣容' }).click()),
  c: async (p, w) => (w < 1100 ? p.locator('.c-link', { hasText: '能配什麼' }).click() : null),
}
const EXPAND = { a: '.a-expand', b: '.b-more', c: '.c-team-more' }

for (const dir of ['a', 'b', 'c']) {
  for (const theme of ['light', 'dark']) {
    for (const w of [1280, 1265, 390]) {
      const { ctx, page, ext, errs } = await open(dir, theme, w, w === 390 ? 844 : 900)
      await shot(page, `${dir}-${theme}-${w}.png`)
      const r = await checks(page, `${dir}-${theme}-${w}`)
      log(`${dir}-${theme}-${w}: scrollWidth ${r.sw}/${r.iw}`)
      if (ext.length) fail.push(`${dir}-${theme}-${w}: 外部請求 ${ext.join(' ')}`)
      if (errs.length) fail.push(`${dir}-${theme}-${w}: 錯誤 ${errs.join(' | ')}`)
      await ctx.close()
    }
  }

  // 狀態：搜尋、卡片展開、跳配裝與返回（桌機深色、手機淺色）
  for (const [w, theme] of [[1280, 'dark'], [390, 'light']]) {
    const tag = `${dir}-${theme}-${w}`
    const { ctx, page, ext, errs } = await open(dir, theme, w, w === 390 ? 844 : 900)

    await page.keyboard.press('/')
    await page.waitForTimeout(350)
    await page.keyboard.type('92')
    await page.waitForTimeout(250)
    await shot(page, `${tag}-palette.png`, false)
    await checks(page, `${tag}-palette`)
    const inputFs = await page.evaluate(() => getComputedStyle(document.querySelector('[cmdk-input]')).fontSize)
    if (parseFloat(inputFs) < 16) fail.push(`${tag}: 搜尋框字級 ${inputFs}`)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(300)

    await TEAMS_NAV[dir](page, w)
    await settle(page, 600)
    await page.locator(EXPAND[dir]).first().click()
    await settle(page, 500)
    await shot(page, `${tag}-teams-expanded.png`, w !== 1280 || dir !== 'c')
    await checks(page, `${tag}-teams`)

    // 非配裝角色（殺手卡爾圖哈 c2013）不可點
    const nonGear = await page.evaluate(() => {
      const imgs = [...document.querySelectorAll('img')].filter(i => i.src.includes('c2013') && !i.closest('label'))
      return { n: imgs.length, link: imgs.filter(i => i.closest('a, button')).length, href: document.querySelectorAll('a[href="#gear-c2013"]').length,
        cursor: imgs.map(i => getComputedStyle(i.closest('.hero-ref') ?? i).cursor) }
    })
    if (!nonGear.n) fail.push(`${tag}: 找不到 c2013`)
    if (nonGear.link || nonGear.href || nonGear.cursor.includes('pointer')) fail.push(`${tag}: c2013 看起來能點 ${JSON.stringify(nonGear)}`)

    // 跳到配裝：用最後一個雪花連結，讓原位不是 0
    const link = page.locator('a.hero-ref.is-link[href="#gear-c1176"]').last()
    await link.scrollIntoViewIfNeeded()
    await link.evaluate(el => el.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(250)
    const before = await pos(page)
    await link.click()
    await settle(page, 800)
    const at = await pos(page)
    const backBtn = page.getByRole('button', { name: '返回' })
    const visible = await backBtn.isVisible()
    const gearTop = await page.evaluate(() => Math.round(document.getElementById('gear-c1176').getBoundingClientRect().top))
    await shot(page, `${tag}-gear-jump.png`, false)
    await checks(page, `${tag}-gear`)
    if (at.hash !== '#gear-c1176') fail.push(`${tag}: 跳轉後 hash=${at.hash}`)
    if (!visible) fail.push(`${tag}: 沒有「返回」`)
    if (gearTop < 0 || gearTop > 260) fail.push(`${tag}: 配裝區塊位置 ${gearTop}`)
    await backBtn.click()
    await settle(page, 800)
    const afterBtn = await pos(page)
    await shot(page, `${tag}-returned.png`, false)
    if (!same(before, afterBtn)) fail.push(`${tag}: 返回後位置 ${JSON.stringify(afterBtn)} ≠ ${JSON.stringify(before)}`)
    if (await backBtn.isVisible()) fail.push(`${tag}: 回來後「返回」還在`)
    await link.click()
    await settle(page, 800)
    await page.goBack()
    await settle(page, 800)
    const afterBack = await pos(page)
    if (!same(before, afterBack)) fail.push(`${tag}: 上一頁後位置 ${JSON.stringify(afterBack)} ≠ ${JSON.stringify(before)}`)
    log(`${tag} jump: before ${JSON.stringify(before)} | gear top ${gearTop} | 返回 ${JSON.stringify(afterBtn)} | 上一頁 ${JSON.stringify(afterBack)}`)

    // 角色牆／C 的攻略模式
    const EXTRA = {
      a: [['roster', p => (w < 720 ? p.locator('.a-dock button', { hasText: '角色' }) : p.locator('.a-tab', { hasText: '角色' })).click()]],
      b: [['roster', async p => { if (w < 1024) { await p.locator('.b-menu').click(); await p.waitForTimeout(350); await shot(p, `${tag}-drawer.png`, false); await p.locator('.b-drawer .b-index-h', { hasText: '我的角色' }).click() } else await p.locator('.b-side .b-index-h', { hasText: '我的角色' }).click() }]],
      c: [['guide', p => p.locator('.c-guide-link').click()]],
    }
    for (const [name, go] of EXTRA[dir]) {
      await go(page)
      await settle(page, 600)
      await shot(page, `${tag}-${name}.png`, false)
      await checks(page, `${tag}-${name}`)
    }

    if (ext.length) fail.push(`${tag} 狀態: 外部請求 ${ext.join(' ')}`)
    if (errs.length) fail.push(`${tag} 狀態: 錯誤 ${errs.join(' | ')}`)
    await ctx.close()
  }

  // 直接開 #gear-…：不顯示「返回」
  {
    const { ctx, page } = await open(dir, 'dark', 1280, 900, '#gear-c6005')
    const vis = await page.getByRole('button', { name: '返回' }).isVisible()
    const top = await page.evaluate(() => Math.round(document.getElementById('gear-c6005')?.getBoundingClientRect().top ?? -999))
    if (vis) fail.push(`${dir}: 深連結卻出現「返回」`)
    if (top < 0 || top > 260) fail.push(`${dir}: 深連結配裝位置 ${top}`)
    log(`${dir} deep link #gear-c6005: top ${top}, 返回 ${vis}`)
    await ctx.close()
  }

  // 減少動態：換頁後還在跑的動畫數
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
    const page = await ctx.newPage()
    await page.goto(`${BASE}?d=${dir}&theme=dark`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(300)
    await TEAMS_NAV[dir](page, 1280)
    if (dir === 'c') await page.locator('.c-guide-link').click()
    await page.waitForTimeout(60)
    const n = await page.evaluate(() => document.getAnimations().map(a => a.constructor.name + ':' + (a.effect?.getKeyframes?.().map(k => Object.keys(k).filter(x => !['offset', 'easing', 'composite', 'computedOffset'].includes(x)).join('+')).join(',') ?? '')))
    log(`${dir} reduced-motion 換頁後動畫: ${n.length ? n.join(' ') : '無'}`)
    await ctx.close()
  }
}

await browser.close()
console.log('\n==== 問題 ====')
console.log(fail.length ? fail.join('\n') : '無')
process.exitCode = fail.length ? 1 : 0
