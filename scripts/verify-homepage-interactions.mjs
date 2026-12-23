// Turn-3 behavior verifier (Brian 2026-12-20) — the four fixes the standing verifiers don't cover:
//   A1  the public homepage SCROLLS (the reported bug: the OS shell's body{overflow:hidden} clipped it)
//   A3  a bolder, stylish Megabyte Labs font (Space Grotesk body + Sora 800 display/wordmark), CSP-clean
//   A4  double-clicking the OS "Megabyte OS" logo (authed) reveals the public homepage as a preview
//   A2  the dashboard logout lands on the public homepage (NOT the stale /cdn-cgi/access/logout)
//
// CF Browser Rendering is 403'd by edge bot-protection on megabyte.space, so this runs headless
// Playwright from a residential IP. Authed legs need the e2e creds:
//   BA_E2E_EMAIL=$(get-secret BA_E2E_EMAIL) BA_E2E_PASSWORD=$(get-secret BA_E2E_PASSWORD) node scripts/verify-homepage-interactions.mjs
import { chromium } from 'playwright'

const APEX = process.env.PROD_URL || 'https://megabyte.space'
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36'
const email = process.env.BA_E2E_EMAIL
const password = process.env.BA_E2E_PASSWORD

const results = []
const ok = (label, pass, detail = '') => {
  results.push({ label, ok: !!pass, detail })
  console.log(`${pass ? '✅ PASS' : '❌ FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`)
}

async function getSessionCookie() {
  if (!email || !password) return ''
  const r = await fetch(`${APEX}/api/auth/sign-in/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: APEX, 'User-Agent': UA },
    body: JSON.stringify({ email, password }),
  }).catch(() => null)
  if (!r) return ''
  const sc = r.headers.getSetCookie?.() ?? [r.headers.get('set-cookie')].filter(Boolean)
  const full = sc.find((c) => /better-auth\.session_token=/.test(c)) || ''
  return full.split(';')[0] || ''
}

const browser = await chromium.launch()
try {
  // ─────────── A1 scroll + A3 fonts + console (anonymous) ───────────
  {
    const ctx = await browser.newContext({ userAgent: UA, viewport: { width: 1280, height: 800 } })
    const page = await ctx.newPage()
    const errors = []
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
    await page.goto(APEX, { waitUntil: 'domcontentloaded', timeout: 45000 })
    await page.waitForSelector('.mbh-root', { timeout: 20000 })
    await page.waitForTimeout(800) // fonts + catalog settle

    const tall = await page.evaluate(() => {
      const s = document.querySelector('.mbh-root')
      return !!s && s.scrollHeight > s.clientHeight + 50
    })
    const dims = await page.evaluate(() => {
      const s = document.querySelector('.mbh-root')
      return s ? `scrollH=${Math.round(s.scrollHeight)} clientH=${Math.round(s.clientHeight)}` : '(no .mbh-root)'
    })
    ok('homepage content taller than viewport', tall, dims)

    const scrolledTop = await page.evaluate(async () => {
      const s = document.querySelector('.mbh-root')
      if (!s) return 0
      s.scrollTo(0, s.scrollHeight)
      await new Promise((r) => setTimeout(r, 300))
      return Math.round(s.scrollTop)
    })
    ok('homepage actually scrolls (the reported bug)', scrolledTop > 200, `scrollTop=${scrolledTop}`)

    const f = await page.evaluate(() => {
      const h1 = document.querySelector('.mbh-h1')
      const wm = document.querySelector('.mbh-wordmark')
      const cs = (el) => (el ? getComputedStyle(el) : null)
      const h = cs(h1)
      const w = cs(wm)
      return {
        sg: document.fonts.check("16px 'Space Grotesk'"),
        sora: document.fonts.check("800 16px 'Sora'"),
        h1Family: h?.fontFamily ?? '',
        h1Weight: h?.fontWeight ?? '',
        wmFamily: w?.fontFamily ?? '',
        wmWeight: w?.fontWeight ?? '',
      }
    })
    ok('Space Grotesk + Sora webfonts loaded', f.sg && f.sora, `spaceGrotesk=${f.sg} sora=${f.sora}`)
    ok('hero H1 = Sora @ 800 (bolder)', /sora/i.test(f.h1Family) && f.h1Weight === '800', `${f.h1Family.split(',')[0]} w=${f.h1Weight}`)
    ok('MEGABYTE LABS wordmark = Sora @ 800', /sora/i.test(f.wmFamily) && f.wmWeight === '800', `${f.wmFamily.split(',')[0]} w=${f.wmWeight}`)
    ok('zero console errors (font CSP clean)', errors.length === 0, errors.slice(0, 2).join(' | '))

    // Vertical-centering guard: logo + wordmark + nav links + Menu + Login must sit on the bar's
    // vertical center. (A grid row-gap + an empty wrapped .tt-site-navbar-utilities cell once pushed
    // every item ~12px above center; align-content:center + row-gap:0 fixed it.)
    const vc = await page.evaluate(() => {
      const nav = document.querySelector('.mbh-nav').getBoundingClientRect()
      const navCy = (nav.top + nav.bottom) / 2
      const off = (el) => (el ? Math.abs((el.getBoundingClientRect().top + el.getBoundingClientRect().bottom) / 2 - navCy) : 999)
      const els = ['.mbh-hex', '.mbh-wordmark', '.mbh-menu-btn', '.mbh-login-btn'].map((s) => off(document.querySelector(s)))
      const links = [...document.querySelectorAll('.mbh-navlink')].map((a) => off(a))
      return { max: Math.round(Math.max(...els, ...links) * 10) / 10 }
    })
    ok('navbar: logo + nav items + buttons vertically centered in the bar', vc.max <= 2, `maxOffsetFromCenter=${vc.max}px`)

    // Mega-menu regression guard: it was translucent (ink 94% + 55% scrim) so the hero bled THROUGH it.
    // Assert an OPAQUE panel stacked on top of content.
    await page.locator('.mbh-menu-btn').first().click().catch(() => {})
    await page.waitForTimeout(400)
    const mega = await page.evaluate(() => {
      const panel = document.querySelector('.mbh-mega')
      if (!panel) return { ok: false, detail: 'no .mbh-mega' }
      const cs = getComputedStyle(panel)
      const m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/)
      const parts = m ? m[1].split(',').map((s) => s.trim()) : []
      const opaque = parts.length < 4 || parts[3] === '1'
      const z = parseInt(cs.zIndex, 10) || 0
      return { ok: opaque && z >= 70, detail: `bg=${cs.backgroundColor} z=${z}` }
    })
    ok('mega menu: opaque panel on top (no content bleed-through)', mega.ok, mega.detail)
    await ctx.close()
  }

  // ─────────── A4 double-click logo preview + A2 logout→homepage (authed) ───────────
  const cookieKV = await getSessionCookie()
  if (!cookieKV) {
    ok('authed session (BA sign-in)', false, 'no BA_E2E creds / sign-in failed — authed checks skipped')
  } else {
    const eq = cookieKV.indexOf('=')
    const cname = cookieKV.slice(0, eq)
    const cval = cookieKV.slice(eq + 1)
    const ctx = await browser.newContext({ userAgent: UA, viewport: { width: 1366, height: 900 } })
    await ctx.addCookies([
      { name: cname, value: cval, domain: 'megabyte.space', path: '/', secure: true, httpOnly: true, sameSite: 'Lax' },
    ])
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem('megabyteOS_entered', '1')
      } catch {}
    })
    const page = await ctx.newPage()
    await page.goto(APEX, { waitUntil: 'domcontentloaded', timeout: 45000 })

    const brand = page.locator('[title="Double-click to preview the public homepage"]').first()
    const sidebarOk = await brand.waitFor({ timeout: 20000 }).then(() => true).catch(() => false)
    ok('authed → OS shell (logo present)', sidebarOk, sidebarOk ? '' : 'sidebar logo not found (onboarding/splash?)')

    if (sidebarOk) {
      await brand.dblclick()
      const exitBtn = await page
        .waitForSelector('.mbh-preview-exit', { timeout: 8000 })
        .then(() => true)
        .catch(() => false)
      const homeShown = await page.locator('.mbh-root').first().isVisible().catch(() => false)
      ok('double-click OS logo → public homepage preview', exitBtn && homeShown, `exitBtn=${exitBtn} homepage=${homeShown}`)

      await page.keyboard.press('Escape')
      await page.waitForTimeout(700)
      const backToOs = await brand.isVisible().catch(() => false)
      ok('Esc exits preview → back to the OS', backToOs, backToOs ? '' : 'did not return to OS shell')
    }

    const menuBtn = page.locator('button[aria-label="Open profile menu"]').first()
    const haveMenu = await menuBtn.waitFor({ timeout: 8000 }).then(() => true).catch(() => false)
    if (haveMenu) {
      await menuBtn.click()
      const signout = page.getByText('Sign out', { exact: true }).first()
      await signout.waitFor({ timeout: 6000 })
      await signout.click()
      // logout() signs out of Better Auth then window.location.assign('/') → anon homepage reload.
      const landed = await page
        .waitForSelector('.mbh-root', { timeout: 20000 })
        .then(() => true)
        .catch(() => false)
      const url = page.url()
      const atApexRoot = /\/\/megabyte\.space\/?($|[?#])/.test(url)
      const notAccess = !/cdn-cgi\/access/.test(url)
      ok('logout → public homepage (not /cdn-cgi/access)', landed && atApexRoot && notAccess, `url=${url.replace(APEX, '') || '/'} homepage=${landed}`)
    } else {
      ok('logout → public homepage', false, 'profile menu not found')
    }
    await ctx.close()
  }
} finally {
  await browser.close()
}

const failed = results.filter((r) => !r.ok)
console.log(`\n${results.length - failed.length}/${results.length} interaction checks green`)
process.exit(failed.length ? 1 : 0)
