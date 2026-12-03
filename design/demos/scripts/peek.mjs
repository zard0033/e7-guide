// 快速看一眼：node scripts/peek.mjs <url-query> <width> <out.png> [theme]
import { chromium } from '@playwright/test'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const [, , query = 'd=a', width = '1280', out = join(tmpdir(), 'peek.png'), theme = 'dark', action = ''] = process.argv
const base = process.env.DEMO_URL ?? 'http://localhost:5178/'
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: Number(width), height: 900 }, deviceScaleFactor: 1 })
const errs = []
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()) })
page.on('pageerror', e => errs.push(String(e)))
await page.goto(`${base}?${query}&theme=${theme}`, { waitUntil: 'networkidle' })
await page.waitForTimeout(400)
if (action) {
  for (const a of action.split(';')) {
    const [kind, arg] = a.split('=')
    if (kind === 'click') await page.locator(arg).first().click()
    if (kind === 'text') await page.getByText(arg, { exact: true }).first().click()
    if (kind === 'key') await page.keyboard.press(arg)
    if (kind === 'wait') await page.waitForTimeout(Number(arg))
    await page.waitForTimeout(450)
  }
}
const sw = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth])
await page.screenshot({ path: out, fullPage: !process.env.NOFULL })
console.log('scrollWidth/innerWidth', sw.join('/'), errs.length ? '\nERR ' + errs.join('\nERR ') : '')
await browser.close()
