#!/usr/bin/env node
/**
 * PUBLIC-FRONT-DOOR proof: an ANONYMOUS visitor (no BA session, cleared storage) to the apex now
 * lands on the PUBLIC "Megabyte Labs" marketing homepage with ZERO console errors — and the OS shell
 * must NOT leak pre-login (the sidebar nav never renders for an anonymous visitor). Captures
 * console.error + pageerror on the first anonymous load. No creds needed — this is the anonymous path.
 */
import { chromium } from 'playwright'

const APEX = 'https://megabyte.space'
const PATH = process.argv[2] || '/'
const ENTERED = process.argv.includes('--entered')
const MOBILE = process.argv.includes('--mobile')
const browser = await chromium.launch()
const page = await browser.newPage({
  viewport: MOBILE ? { width: 390, height: 844 } : { width: 1440, height: 900 },
  userAgent:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36',
})
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(`pageerror: ${String(e)}`))

// Fresh anonymous visit — clear storage (or pre-set the entered flag to test the dismissed path).
await page.addInitScript((entered) => {
  try { localStorage.clear(); if (entered) localStorage.setItem('megabyteOS_entered', '1') } catch {}
}, ENTERED)
await page.goto(`${APEX}${PATH}`, { waitUntil: 'domcontentloaded', timeout: 40000 })
await page.waitForTimeout(3500) // let the shell settle + any authed-RPC attempts fire

const fullBodyText = await page.locator('body').innerText().catch(() => '')
const bodyText = fullBodyText.slice(0, 200).replace(/\s+/g, ' ')
const url = page.url().replace(APEX, '')
// Did the PUBLIC "Megabyte Labs" homepage render for the anonymous visitor? (.mbh-root root node OR
// the "MEGABYTE LABS" brand text in the rendered DOM — a combined CSS+text locator mis-resolves, so
// check the root node's presence and the rendered body text independently.)
const mbhRootPresent = (await page.locator('.mbh-root').count().catch(() => 0)) > 0
const homepageVisible = mbhRootPresent || /MEGABYTE LABS/i.test(fullBodyText)
// Did the raw OS shell leak in anonymously? (the sidebar nav should NOT render pre-login.)
const osShellLeaked = await page.locator('aside nav').first().isVisible().catch(() => false)
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth).catch(() => 0)

await page.screenshot({ path: `scripts/.anon-console-proof${MOBILE ? '-mobile' : ''}.png` })
await browser.close()

console.log(JSON.stringify({ url, viewport: MOBILE ? '390' : '1440', homepageVisible, mbhRootPresent, osShellLeaked, overflow, consoleErrors: errors.length, bodyPreview: bodyText }, null, 2))
if (errors.length) console.log('\nERRORS:\n' + errors.map((e, i) => `  ${i + 1}. ${e}`).join('\n').slice(0, 1200))

let ok = true
if (errors.length) { console.log(`\n❌ FAIL: ${errors.length} console error(s) on the anonymous load`); ok = false }
else console.log('\n✅ PASS: 0 console errors on the anonymous load')
if (!homepageVisible) { console.log('❌ FAIL: the public "Megabyte Labs" homepage did not render for the anonymous visitor'); ok = false }
else console.log('✅ PASS: the public homepage rendered for the anonymous visitor')
if (osShellLeaked) { console.log('❌ FAIL: the OS shell (sidebar nav) rendered for an anonymous visitor — OS must not leak pre-login'); ok = false }
else console.log('✅ PASS: the OS shell did not leak pre-login')
if (overflow > 2) { console.log(`❌ FAIL: horizontal overflow ${overflow}px at ${MOBILE ? '390' : '1440'}px`); ok = false }
else console.log(`✅ PASS: no horizontal overflow (${overflow}px)`)
process.exit(ok ? 0 : 1)
