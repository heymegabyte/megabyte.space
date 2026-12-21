#!/usr/bin/env node
/**
 * verify-login-gate — PUBLIC-FRONT-DOOR contract: the apex is NO LONGER a force-login front door.
 * An ANONYMOUS visitor's "/" now returns 200 and SERVES THE SPA SHELL (`id="root"`) — which React
 * renders into the public "Megabyte Labs" marketing homepage (rendered-DOM markers `.mbh-root` /
 * "MEGABYTE LABS" are asserted in the browser by verify-anon-console.mjs; they are NOT in the raw
 * first-load bytes). The raw "/" must NOT be the inlined login gate and must NOT 302 to /login or
 * /signin. The Better Auth sign-in gate still lives at /login (body: "Continue with Google"). An
 * AUTHED visitor (session cookie) gets the OS SPA. Pure HTTP against the RAW HTML. Authed leg needs
 * BA_E2E_EMAIL / BA_E2E_PASSWORD.
 */
const APEX = 'https://megabyte.space'
const email = process.env.BA_E2E_EMAIL, password = process.env.BA_E2E_PASSWORD
const R = []
const rec = (name, pass, note = '') => { R.push(pass); console.log(`${pass ? '✅' : '❌'} ${name}${note ? ' — ' + note : ''}`) }

async function getHtml(path, cookie) {
  const res = await fetch(APEX + path, {
    headers: { accept: 'text/html,application/xhtml+xml', ...(cookie ? { cookie } : {}) },
    redirect: 'manual',
  })
  return { status: res.status, ctype: res.headers.get('content-type') || '', body: await res.text() }
}

// 1. ANON / → serves the SPA shell (public front door), NOT the inlined login gate, NOT a redirect.
//    React renders this shell into the public "Megabyte Labs" homepage (verify-anon-console.mjs
//    asserts the rendered-DOM `.mbh-root` / "MEGABYTE LABS" markers in a real browser).
{
  const res = await fetch(APEX + '/', { headers: { accept: 'text/html,application/xhtml+xml' }, redirect: 'manual' })
  const ctype = res.headers.get('content-type') || ''
  const loc = res.headers.get('location') || ''
  const body = await res.text()
  rec('anon / → 200 text/html', res.status === 200 && /text\/html/.test(ctype), `status=${res.status}`)
  rec('anon / → serves the SPA shell (id="root"), not a static page', /id="root"/.test(body))
  rec('anon / → NOT the inlined login gate', !/data-testid="login-gate"/.test(body))
  rec('anon / → NOT a 302 to /login or /signin', !/\/(login|signin)\b/.test(loc), `loc=${loc || '(none)'}`)
}

// 2. ANON /login → the inlined Better Auth sign-in gate (Google + GitHub + magic-link), in RAW HTML.
{
  const { status, body } = await getHtml('/login')
  rec('anon /login → 200', status === 200, `status=${status}`)
  rec('anon /login → inlined login-gate in raw HTML', /data-testid="login-gate"/.test(body))
  rec('anon /login → Google SSO (Better Auth social)', /Continue with Google/i.test(body) && /sign-in\/social/.test(body))
  rec('anon /login → GitHub SSO', /GitHub/i.test(body))
  rec('anon /login → magic-link email', /type="email"/i.test(body) && /sign-in\/magic-link/.test(body))
}

// 3. AUTHED / → the OS SPA, NOT the gate (no authed flash).
if (email && password) {
  const si = await fetch(APEX + '/api/auth/sign-in/email', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json', origin: APEX },
    body: JSON.stringify({ email, password }),
    redirect: 'manual',
  })
  const set = typeof si.headers.getSetCookie === 'function' ? si.headers.getSetCookie() : [si.headers.get('set-cookie')].filter(Boolean)
  const cookie = set.map((c) => c.split(';')[0]).join('; ')
  const gotCookie = /better-auth\.session_token=/.test(cookie)
  rec('ba-e2e email sign-in → session cookie', gotCookie)
  if (gotCookie) {
    const { status, body } = await getHtml('/', cookie)
    rec('authed / → OS SPA (id="root"), NOT the gate', status === 200 && /id="root"/.test(body) && !/data-testid="login-gate"/.test(body), `status=${status}`)
  }
} else {
  rec('authed leg (skipped — no BA_E2E creds)', true)
}

const passed = R.filter(Boolean).length
console.log(`\n${passed}/${R.length} assertions green`)
if (passed === R.length) console.log('✅ LOGIN-GATE GREEN')
else { console.log('❌ LOGIN-GATE RED'); process.exit(1) }
