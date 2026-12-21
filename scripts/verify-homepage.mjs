// Verify the public apex homepage renders for an ANONYMOUS visitor (fresh context, no session):
// the gorgeous Megabyte Labs marketing page — NOT a login gate, NOT the OS shell, zero console errors,
// a live json-rendered directory, a mega menu with the blog, a login button, and the contact CTA.
// Usage: node scripts/verify-homepage.mjs   (PROD_URL overrides; writes screenshots to /tmp)
import { chromium } from 'playwright'

const URL = process.env.PROD_URL || 'https://megabyte.space/'
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36'

const browser = await chromium.launch()
const results = { url: URL, pass: 0, fail: 0, checks: [], errors: [] }
const ok = (label, cond) => {
  results.checks.push({ label, ok: !!cond })
  cond ? results.pass++ : results.fail++
}

try {
  const ctx = await browser.newContext({ userAgent: UA, viewport: { width: 1440, height: 960 } })
  const page = await ctx.newPage()
  page.on('console', (m) => m.type() === 'error' && results.errors.push(m.text().slice(0, 240)))
  page.on('pageerror', (e) => results.errors.push('pageerror: ' + e.message.slice(0, 240)))
  page.on('requestfailed', (r) => {
    const u = r.url()
    if (u.includes('/api/') || u.includes('megabyte.space')) results.errors.push('reqfail: ' + u.slice(0, 120))
  })

  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 45000 })
  await page.waitForSelector('.mbh-root', { timeout: 25000 })
  await page.waitForTimeout(2500) // let the live catalog fetch + reveal settle

  const bodyText = (await page.textContent('body')) || ''
  ok('renders PublicHomepage (.mbh-root)', await page.$('.mbh-root'))
  ok('hero tagline present', bodyText.includes('output of twenty'))
  ok('MEGABYTE LABS brand', bodyText.includes('MEGABYTE'))
  ok('Log in button', (await page.$('a.mbh-login-btn')) || bodyText.includes('Log in'))
  ok('mega-menu button', await page.$('.mbh-menu-btn'))
  ok('About section', bodyText.includes('runs itself') || bodyText.includes('What is Megabyte Labs'))
  ok('Features section', bodyText.includes('four convictions') || bodyText.includes('AI-native by default'))
  ok('Directory section', bodyText.includes('Everything we manage'))
  ok('Contact CTA → brian@megabyte.space', bodyText.includes('brian@megabyte.space'))
  const emailHref = await page.getAttribute('a[href^="mailto:brian@megabyte.space"]', 'href').catch(() => null)
  ok('mailto link to brian@megabyte.space', !!emailHref)

  const cards = await page.$$('.mbh-card')
  ok(`directory masonry populated (${cards.length} cards, expect ≥20)`, cards.length >= 20)
  ok('NO OS-shell leak (no Workspaces/sidebar)', !/Workspaces|Gatekeepers|Command Palette/.test(bodyText))
  ok('zero console errors', results.errors.length === 0)
  results.cardCount = cards.length

  await page.screenshot({ path: '/tmp/mb-home-desktop.png', fullPage: true })

  // Live search filters the masonry
  await page.fill('input[type="search"]', 'browse').catch(() => {})
  await page.waitForTimeout(500)
  const filtered = (await page.$$('.mbh-card')).length
  ok(`live search narrows results (browse → ${filtered} cards, < ${cards.length})`, filtered > 0 && filtered < cards.length)
  await page.fill('input[type="search"]', '').catch(() => {})

  // Mega menu opens + has the blog link
  await page.click('.mbh-menu-btn')
  await page.waitForTimeout(400)
  ok('mega menu opens', await page.$('.mbh-mega'))
  const blog = await page.getAttribute('.mbh-mega a[href="https://blog.megabyte.space"]', 'href').catch(() => null)
  ok('mega menu links to the blog', blog === 'https://blog.megabyte.space')
  await page.screenshot({ path: '/tmp/mb-home-menu.png' })
  await page.keyboard.press('Escape')

  // Mobile layout
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(400)
  await page.screenshot({ path: '/tmp/mb-home-mobile.png', fullPage: true })
  ok('mobile: no horizontal overflow', (await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2)))
} catch (e) {
  results.fatal = String(e).slice(0, 400)
  results.fail++
} finally {
  await browser.close()
}

console.log(JSON.stringify(results, null, 2))
process.exit(results.fail === 0 ? 0 : 1)
