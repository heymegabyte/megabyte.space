// The public origin of a gadgets instance. Routes by path prefix to the workshop backend and
// whichever gatekeepers are bound, and serves the workshop frontend for everything else.
//
// Routing config IS the binding set: gatekeepers are discovered by scanning `GATEKEEPER_*` env
// keys, so installing a gatekeeper only requires re-deploying this worker with one more service
// binding — no code or config changes here.
//
// The same worker doubles as the dev router (`pnpm dev-server` at the repo root): dev has no
// `ASSETS` binding, so frontend requests fall through to the backend instead.

// gatekeeper-email's entrypoint: a WorkerEntrypoint whose optional email() handler is present.
type EmailEntrypoint = CloudflareWorkersModule.WorkerEntrypoint &
    Required<Pick<CloudflareWorkersModule.WorkerEntrypoint, "email">>;

export interface Env {
  WORKSHOP_BACKEND: Fetcher;
  /** Present in production (wrangler.jsonc assets stanza); absent in dev. */
  ASSETS?: Fetcher;
  /** Dormant until custom domains + Email Routing exist; the handler ships anyway. */
  GATEKEEPER_EMAIL?: Service<EmailEntrypoint>;
  /** BA-4 flip flag: "1" ⇒ redirect anonymous HTML navs to canonical Better Auth /login. */
  BA_GATE?: string;
  /** Better Auth rail (WS-11 P1): service binding to the isolated megabyte-auth worker. */
  AUTH?: Fetcher;
  /** "1" ⇒ forward /api/auth/* to AUTH (baked-in Better Auth). Unset ⇒ /api/auth/* falls to workshop. */
  BETTER_AUTH?: string;
  /** Cloudflare Flagship feature-flag binding (idea #5). Evaluated at the edge; the binding falls back
   *  to the provided default on any miss. Optional so dev (no binding) + a deploy before provisioning
   *  both stay safe (/api/flags returns the default). */
  FLAGS?: { getBooleanValue(key: string, defaultValue: boolean, context?: Record<string, unknown>): Promise<boolean> };
  /** CF version-metadata binding — the deployed router version, surfaced at GET /health (ESTATE #9). */
  CF_VERSION?: { id: string; tag: string; timestamp: string };
  [key: string]: unknown;
}

/** Validate the cookie with Better Auth instead of trusting that a token-shaped cookie exists.
 *  Stale/revoked cookies must fail closed onto /login, otherwise the SPA can expose its legacy
 *  fallback login after the edge mistakenly admits the visitor. */
async function hasValidBetterAuthSession(req: Request, env: Env): Promise<boolean> {
  if (!/better-auth\.session_token=/.test(req.headers.get("cookie") || "")) return false;
  if (env.BETTER_AUTH !== "1" || !env.AUTH) return false;
  try {
    const sessionUrl = new URL("/api/auth/get-session", req.url);
    const response = await env.AUTH.fetch(new Request(sessionUrl, {
      method: "GET",
      headers: req.headers,
    }));
    if (!response.ok) return false;
    const data = await response.json() as { user?: unknown; session?: unknown } | null;
    return Boolean(data?.user && data?.session);
  } catch {
    return false;
  }
}

/** The full-screen, undismissable sign-in screen, inlined so it paints on the FIRST byte with no SPA
 *  / React boot and no asset dependency. Better Auth Google + GitHub + magic-link; same-origin
 *  fetches so the browser supplies the Origin header Better Auth's CSRF check requires. Brand-matched
 *  to index.html's boot loader (black #060610 + cyan #00E5FF, the square-M mark). No dismiss
 *  affordance: the only way forward is to authenticate. */
const LOGIN_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>Sign in · Megabyte OS</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<meta name="description" content="Megabyte OS — an autonomous business operating system on Cloudflare. Tell it an outcome; it plans, builds, operates, and verifies until it's achieved. Sign in to enter." />
<link rel="canonical" href="https://megabyte.space/" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Megabyte OS" />
<meta property="og:url" content="https://megabyte.space/" />
<meta property="og:title" content="Megabyte OS — Autonomous Business Operating System" />
<meta property="og:description" content="Tell it an outcome; it plans, builds, operates, and verifies on Cloudflare's edge. Megabyte Labs." />
<meta name="twitter:card" content="summary" />
<meta name="twitter:title" content="Megabyte OS — Autonomous Business Operating System" />
<meta name="twitter:description" content="Tell it an outcome; it plans, builds, operates, and verifies on Cloudflare's edge." />
<script type="application/ld+json">{"@context":"https://schema.org","@type":"SoftwareApplication","name":"Megabyte OS","applicationCategory":"BusinessApplication","operatingSystem":"Cloudflare","url":"https://megabyte.space/","description":"An autonomous business operating system: tell it an outcome and it plans, builds, operates, and verifies on Cloudflare's edge.","offers":{"@type":"Offer","price":"0","priceCurrency":"USD"},"publisher":{"@type":"Organization","name":"Megabyte Labs","url":"https://megabyte.space"}}</script>
<style>
  *,*::before,*::after{box-sizing:border-box}
  :root{--bg:#060610;--cyan:#00E5FF;--line:rgba(255,255,255,.10);--sub:rgba(255,255,255,.60);--fg:#eaf6ff}
  html,body{margin:0;height:100%}
  body{background:var(--bg);color:var(--fg);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;position:fixed;inset:0;overflow:auto;display:flex;align-items:center;justify-content:center;padding:24px}
  .bg{position:fixed;inset:0;pointer-events:none;z-index:0}
  .bg-dots{position:absolute;inset:0;background-image:radial-gradient(circle,var(--line) 1px,transparent 1px);background-size:24px 24px;-webkit-mask-image:linear-gradient(to bottom,#000,transparent 72%);mask-image:linear-gradient(to bottom,#000,transparent 72%)}
  .bg-glow{position:absolute;left:50%;top:38%;width:680px;height:680px;max-width:120vw;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(0,229,255,.16),transparent 62%)}
  .card{position:relative;z-index:1;width:100%;max-width:400px;text-align:center}
  .mark{width:52px;height:52px;margin:0 auto 18px;filter:drop-shadow(0 0 14px rgba(0,229,255,.45))}
  h1{font-size:22px;font-weight:650;letter-spacing:-.01em;margin:0 0 6px}
  .sub{color:var(--sub);font-size:14px;margin:0 0 26px}
  .btn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;height:46px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.04);color:var(--fg);font-size:14.5px;font-weight:550;cursor:pointer;transition:border-color .15s,background .15s,transform .05s;margin-bottom:10px}
  .btn:hover:not(:disabled){border-color:rgba(0,229,255,.5);background:rgba(0,229,255,.06)}
  .btn:active:not(:disabled){transform:translateY(1px)}
  .btn:focus-visible{outline:2px solid var(--cyan);outline-offset:2px}
  .btn:disabled{opacity:.55;cursor:default}
  .btn svg{width:19px;height:19px;flex:0 0 auto}
  .divider{display:flex;align-items:center;gap:12px;color:var(--sub);font-size:12px;margin:18px 0}
  .divider::before,.divider::after{content:"";height:1px;flex:1;background:var(--line)}
  form{margin:0;display:flex;flex-direction:column;gap:10px}
  input{width:100%;min-width:0;height:46px;padding:0 14px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.04);color:var(--fg);font-size:14.5px}
  input::placeholder{color:rgba(255,255,255,.4)}
  input:focus{outline:none;border-color:rgba(0,229,255,.6)}
  .send{width:100%;height:46px;padding:0 16px;border-radius:12px;border:1px solid rgba(0,229,255,.5);background:rgba(0,229,255,.12);color:var(--cyan);font-weight:600;font-size:14.5px;cursor:pointer}
  .send:hover:not(:disabled){background:rgba(0,229,255,.2)}
  .send:focus-visible{outline:2px solid var(--cyan);outline-offset:2px}
  .status{min-height:20px;margin-top:16px;font-size:13px;color:var(--sub)}
  .status[data-kind=error]{color:#ff7a7a}
  .status[data-kind=ok]{color:var(--cyan)}
  .foot{margin-top:26px;color:rgba(255,255,255,.34);font-size:11.5px}
  .note{margin-top:22px;padding:12px 14px;border:1px solid var(--line);border-left:2px solid rgba(0,229,255,.55);border-radius:10px;background:rgba(0,229,255,.05);color:rgba(255,255,255,.72);font-size:12.5px;line-height:1.55;text-align:left}
  .note strong{color:var(--fg);font-weight:650}
  .note a{color:var(--cyan);text-decoration:none;font-weight:600;white-space:nowrap}
  .note a:hover{text-decoration:underline}
  .note a:focus-visible{outline:2px solid var(--cyan);outline-offset:2px;border-radius:3px}
  button[data-loading]{opacity:.6}
  @media (prefers-reduced-motion: reduce){.btn{transition:none}}
</style>
</head>
<body data-testid="login-gate">
  <div class="bg" aria-hidden="true"><div class="bg-dots"></div><div class="bg-glow"></div></div>
  <main class="card">
    <svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="7" fill="none" stroke="#00E5FF" stroke-width="2"/><path d="M8 22V10l8 7 8-7v12" fill="none" stroke="#00E5FF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <h1>Megabyte OS</h1>
    <p class="sub">Sign in to continue.</p>
    <button id="mb-google" class="btn" type="button">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.5a4.7 4.7 0 0 1-2 3.1l3.2 2.5A9.6 9.6 0 0 0 21.6 12c0-.7-.1-1.3-.2-1.8z"/><path fill="#34A853" d="M12 22c2.7 0 4.9-.9 6.5-2.4l-3.2-2.5c-.9.6-2 .9-3.3.9-2.6 0-4.7-1.7-5.5-4.1H3.1v2.6A9.9 9.9 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.5 13.9a5.9 5.9 0 0 1 0-3.8V7.5H3.1a9.9 9.9 0 0 0 0 9z"/><path fill="#4285F4" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8A9.5 9.5 0 0 0 12 2 9.9 9.9 0 0 0 3.1 7.5l3.4 2.6C7.3 7.7 9.4 6 12 6z"/></svg>
      Continue with Google
    </button>
    <button id="mb-github" class="btn" type="button">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 .5A11.5 11.5 0 0 0 .5 12a11.5 11.5 0 0 0 7.9 10.9c.6.1.8-.2.8-.5v-2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17 4.6 18 4.9 18 4.9c.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.5A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5z"/></svg>
      Continue with GitHub
    </button>
    <div class="divider">or</div>
    <form id="mb-form" novalidate>
      <input id="mb-email" type="email" name="email" autocomplete="email" inputmode="email" placeholder="you@company.com" aria-label="Email address" required />
      <button class="send" data-testid="auth-magiclink" type="submit">Email me a sign-in link</button>
    </form>
    <p id="mb-status" class="status" role="status" aria-live="polite"></p>
    <div id="mb-ok" hidden></div>
    <p class="note" role="note">This is a sample UI built on <strong>Cloudflare OS</strong>. Visit <a href="https://home.megabyte.space">home.megabyte.space</a> for a directory of all the applications under development.</p>
    <p class="foot">Secured by Better Auth · you must sign in to continue</p>
  </main>
  <script>
  (function(){
    var origin = location.origin;
    var s = document.getElementById("mb-status");
    function status(msg, kind){ s.textContent = msg || ""; if (kind){ s.setAttribute("data-kind", kind); } else { s.removeAttribute("data-kind"); } }
    function setDisabled(v){ var els = document.querySelectorAll("button,input"); for (var i=0;i<els.length;i++){ els[i].disabled = v; } }
    function social(provider){
      var label = provider === "github" ? "GitHub" : "Google";
      status("Connecting to " + label + "...", "info"); setDisabled(true);
      fetch("/api/auth/sign-in/social", { method:"POST", headers:{"content-type":"application/json"}, body: JSON.stringify({ provider: provider, callbackURL: origin + "/" }) })
        .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(d){ return { ok: r.ok, d: d }; }); })
        .then(function(x){ if (x.ok && x.d && x.d.url){ location.href = x.d.url; return; } setDisabled(false); status((x.d && x.d.message) || ("Could not start " + label + " sign-in. Please try again."), "error"); })
        .catch(function(){ setDisabled(false); status("Network hiccup. Please try again.", "error"); });
    }
    function magic(e){
      if (e) e.preventDefault();
      var email = (document.getElementById("mb-email").value || "").trim();
      if (!email){ status("Enter your email first, then use the link button.", "error"); return; }
      status("Sending your sign-in link...", "info"); setDisabled(true);
      fetch("/api/auth/sign-in/magic-link", { method:"POST", headers:{"content-type":"application/json"}, body: JSON.stringify({ email: email, callbackURL: origin + "/" }) })
        .then(function(r){ if (r.ok){ status("Check your email. We sent a one-time sign-in link to " + email + ". Open it on this device to continue.", "ok"); } else { setDisabled(false); status("Could not send the link just now. Please try again.", "error"); } })
        .catch(function(){ setDisabled(false); status("Network hiccup. Please try again.", "error"); });
    }
    document.getElementById("mb-google").addEventListener("click", function(){ social("google"); });
    document.getElementById("mb-github").addEventListener("click", function(){ social("github"); });
    document.getElementById("mb-form").addEventListener("submit", magic);
  })();
  </script>
</body>
</html>`;

// Apex Content-Security-Policy (ESTATE #2). Rolled out REPORT-ONLY first — a force-login front door
// must never be locked out by a wrong policy; report-only evaluates + reports violations to the console
// WITHOUT blocking, so we tighten empirically (authed load across home/editor/gadgets → collect
// violations → zero → flip CSP_HEADER to the enforcing name). Seeded with the known sources: the SPA
// ('self'), monaco ('unsafe-eval' + blob: workers + inline styles), the gadget srcdoc iframes, the CF
// Web Analytics beacon, and the vitals RUM beacon.
const CSP =
  "default-src 'self'; " +
  // 'unsafe-inline': a trusted runtime-injected inline script (CF Web Analytics telemetry / SPA bundle)
  // runs at load — can't hash (dynamic) + must not block (it's the CF RUM field source). External scripts
  // stay allowlist-restricted (self + the two beacons), so external-script injection is still blocked.
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://static.cloudflareinsights.com https://vitals.megabyte.space; " +
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
  "img-src 'self' data: blob: https:; " +
  "font-src 'self' data: https:; " +
  "connect-src 'self' https://home.megabyte.space wss://megabyte.space https://vitals.megabyte.space https://static.cloudflareinsights.com https://cloudflareinsights.com; " +
  "worker-src 'self' blob:; " +
  "frame-src 'self' srcdoc: blob: data:; " +
  "base-uri 'self'; form-action 'self' https:; object-src 'none'; frame-ancestors 'none'";
// ENFORCING (flipped 2026-10-29 after report-only showed 0 violations on the authed shell + login).
const CSP_HEADER = "content-security-policy";

function withCsp(res: Response): Response {
  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("text/html")) return res; // CSP governs the document, not JS/CSS/img assets
  const h = new Headers(res.headers);
  h.set(CSP_HEADER, CSP);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

/** Header consumed by the backend when it reports whether this deployment is modified. */
const ROUTER_VERSION_HEADER = "Cloudflare-OS-Router-Version";

/** Forward a request to the Workshop backend with this router's deployed version attached. */
function forwardToBackend(req: Request, env: Env): Promise<Response> {
  const headers = new Headers(req.headers);
  headers.set(ROUTER_VERSION_HEADER, env.CF_VERSION?.tag ?? "");
  return env.WORKSHOP_BACKEND.fetch(new Request(req, {headers}));
}

/** The live directory catalog, used ONLY as the SSRF allow-list for the app-icon proxy below: the
 *  proxy will only fetch an icon from a host that actually appears in the public directory. Cached
 *  ~10 min in the isolate; a fetch failure falls back to the last good set (or empty ⇒ monogram). */
const CATALOG_ICON_URL = "https://home.megabyte.space/api/catalog";
let catalogHostCache: { hosts: Set<string>; at: number } | undefined;

async function allowedIconHosts(): Promise<Set<string>> {
  const now = Date.now();
  if (catalogHostCache && now - catalogHostCache.at < 600_000) return catalogHostCache.hosts;
  try {
    const res = await fetch(CATALOG_ICON_URL, {
      cf: { cacheTtl: 300, cacheEverything: true },
      signal: AbortSignal.timeout(5000),
    });
    const data = (await res.json()) as { items?: Array<{ url?: string }> };
    const hosts = new Set<string>();
    for (const item of data.items ?? []) {
      try { hosts.add(new URL(item.url ?? "").host.replace(/^www\./, "").toLowerCase()); } catch { /* skip malformed url */ }
    }
    if (hosts.size > 0) catalogHostCache = { hosts, at: now };
    return hosts;
  } catch {
    return catalogHostCache?.hosts ?? new Set<string>();
  }
}

/** An on-brand cyan monogram tile — the guaranteed fallback so a directory card ALWAYS shows an icon
 *  (SSO-gated apps whose icons sit behind Access, and any unreachable origin, resolve to this), never
 *  a broken image. `maxAge` is short for the in-loop fallback so a transient origin outage self-heals. */
function monogramIcon(seed: string, maxAge = 86400): Response {
  const letter = (seed.replace(/[^a-z0-9]/gi, "")[0] ?? "?").toUpperCase();
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80" role="img">` +
    `<rect width="80" height="80" rx="18" fill="#0b0b18"/>` +
    `<text x="40" y="52" text-anchor="middle" font-family="Sora,'Space Grotesk',ui-sans-serif,system-ui,sans-serif" font-size="38" font-weight="800" fill="#00e5ff">${letter}</text>` +
    `</svg>`;
  return new Response(svg, {
    headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": `public, max-age=${maxAge}` },
  });
}

/** Resolve a directory app's icon SERVER-SIDE and serve it same-origin. Only hosts in the live catalog
 *  are fetched (SSRF guard). Tries the estate-curated icon, then the app's own apple-touch-icon/favicon,
 *  accepting only real image bytes (which skips the soft-404 HTML home.megabyte.space serves for apps
 *  with no curated icon). Every result is edge-cached so the ~70-card homepage burst stays cheap. */
async function serveAppIcon(url: URL, ctx: ExecutionContext): Promise<Response> {
  const host = (url.searchParams.get("host") ?? "").trim().toLowerCase().replace(/^www\./, "");
  const wellFormed = /^[a-z0-9]([a-z0-9-]*\.)+[a-z]{2,}$/.test(host);
  if (!wellFormed || !(await allowedIconHosts()).has(host)) return monogramIcon(host);

  const cache = caches.default;
  const cacheReq = new Request(`https://app-icon.megabyte.space/?host=${host}`);
  const cached = await cache.match(cacheReq);
  if (cached) return cached;

  const slug = host.replace(/\./g, "-");
  const candidates = [
    `https://home.megabyte.space/icons/${slug}.png`, // estate-curated (crowned brands)
    `https://${host}/apple-touch-icon.png`,
    `https://${host}/apple-touch-icon-precomposed.png`,
    `https://${host}/favicon.svg`,
    `https://${host}/favicon.ico`,
  ];
  let out: Response | undefined;
  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate, {
        cf: { cacheTtl: 604800, cacheEverything: true },
        redirect: "follow",
        signal: AbortSignal.timeout(4000),
      });
      const type = (res.headers.get("content-type") ?? "").toLowerCase();
      if (res.ok && type.startsWith("image/")) {
        const bytes = await res.arrayBuffer();
        if (bytes.byteLength > 70) {
          out = new Response(bytes, {
            headers: { "content-type": type, "cache-control": "public, max-age=604800, s-maxage=2592000, immutable" },
          });
          break;
        }
      }
    } catch { /* try the next candidate */ }
  }
  if (!out) out = monogramIcon(host, 3600); // short TTL so a transient origin outage self-heals
  ctx.waitUntil(cache.put(cacheReq, out.clone()));
  return out;
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);

    // Version-stamped health probe (ESTATE #9 apex half) — public, BEFORE the force-login gate so
    // monitoring + verify-prod can read the LIVE deployed apex version. Mirrors the standalone workers.
    if (req.method === "GET" && (url.pathname === "/health" || url.pathname === "/api/health")) {
      return Response.json(
        { ok: true, service: "megabyte-os", version: env.CF_VERSION ?? null, ts: new Date().toISOString() },
        { headers: { "cache-control": "no-store" } },
      );
    }

    for (const key of Object.keys(env)) {
      if (!key.startsWith("GATEKEEPER_")) continue;
      const suffix = key.slice("GATEKEEPER_".length).toLowerCase().replaceAll("_", "-");
      const prefix = `/gatekeeper/${suffix}`;
      if (url.pathname === prefix || url.pathname.startsWith(prefix + "/")) {
        return (env[key] as Fetcher).fetch(req);
      }
    }

    // Better Auth rail (WS-11 P1): forward /api/auth/* to the isolated megabyte-auth worker so Better
    // Auth is baked into whatever hostname this router owns (os.megabyte.space now; megabyte.space after
    // the apex move). MUST precede the /api → workshop check (/api/auth is a sub-path of /api). Mirrors
    // packages/home/worker.ts; flag-gated by BETTER_AUTH so it ships only when the AUTH binding exists.
    if (env.BETTER_AUTH === "1" && env.AUTH && url.pathname.startsWith("/api/auth/")) {
      return env.AUTH.fetch(req);
    }

    // Cloudflare Flagship feature flags, evaluated at the edge (estate idea #5). Router-owned, so it
    // MUST precede the /api → workshop proxy below (/api/flags is a sub-path of /api). Fail-soft: the
    // binding returns the default on any miss, and an absent binding (dev / a deploy before the app is
    // provisioned) yields the safe default too. The frontend's NativeOsModeContext reads native_os_only
    // as the SERVER-SIDE DEFAULT for the "Native OS only" toggle (a dark-launchable estate-wide default).
    if (req.method === "GET" && url.pathname === "/api/flags") {
      const nativeOsOnly = env.FLAGS
        ? await env.FLAGS.getBooleanValue("native_os_only", false, {})
        : false;
      return Response.json(
        { native_os_only: nativeOsOnly },
        { headers: { "cache-control": "no-store" } },
      );
    }

    // App-icon proxy (public-homepage directory): serve each listed app's icon SAME-ORIGIN so the
    // homepage's ~70-card icon burst is HTTP/2-multiplexed + edge-cached. Fetching icons directly from
    // the browser rate-limited the external origins (home.megabyte.space + Google's gstatic CDN both
    // reset connections under the burst → console errors). Router-owned, so it MUST precede the
    // /api → workshop proxy (/api/app-icon is a sub-path of /api). SSRF-guarded to live-catalog hosts.
    if (req.method === "GET" && url.pathname === "/api/app-icon") {
      return serveAppIcon(url, ctx);
    }

    if (url.pathname === "/api" || url.pathname.startsWith("/api/") ||
        url.pathname === "/blueprint-screenshot" ||
        url.pathname.startsWith("/blueprint-screenshot/")) {
      return forwardToBackend(req, env);
    }

    // Note: gatekeeper OAuth redirects land on the gatekeeper Workers themselves, at
    // `/gatekeeper/<name>/oauth` (handled by the loop above) — there are no backend /auth
    // callbacks.

    // PUBLIC FRONT DOOR (Brian 2026-12-20 — SUPERSEDES the 2026-10-06 force-login gate): an ANONYMOUS
    // visitor is NOT redirected to /login. Anonymous navigations fall through to the SPA (below), which
    // renders the public Megabyte Labs homepage for anon and the OS shell for an authenticated session.
    // /login stays the explicit sign-in surface (the "Log in" button target), serving the inlined
    // Better Auth gate so it paints instantly; the real DATA boundary stays at /api (backend session
    // validation). BA_GATE="0" disables the inlined /login gate (the SPA then handles sign-in itself).
    if (url.pathname === "/signin" || url.pathname === "/signup") {
      return Response.redirect(new URL("/login", req.url).toString(), 302);
    }
    if (env.ASSETS && env.BA_GATE !== "0" && url.pathname === "/login") {
      if (await hasValidBetterAuthSession(req, env)) return Response.redirect(new URL("/", req.url).toString(), 302);
      return new Response(LOGIN_HTML, {
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", [CSP_HEADER]: CSP },
      });
    }

    if (env.ASSETS) {
      return withCsp(await env.ASSETS.fetch(req));
    }

    // Dev only: with no assets binding here, everything else goes to the backend.
    //
    // In `run-local` mode the backend has a static `assets` binding configured (with
    // `run_worker_first` for the API routes), so it serves the pre-built single-page app for these
    // frontend requests. In normal dev mode the backend has no assets and frontend requests aren't
    // expected here -- run the Vite dev server with `pnpm dev-client` and open localhost:3000
    // directly instead. (We don't try to forward to localhost:3000 becaues it doesn't work well:
    // Vite's HMR socket gets disconnected every time wrangler restarts workerd.)
    return forwardToBackend(req, env);
  },

  async email(message, env) {
    if (!env.GATEKEEPER_EMAIL) {
      message.setReject("No email gatekeeper is installed on this instance.");
      return;
    }
    await env.GATEKEEPER_EMAIL.email(message);
  },
} satisfies ExportedHandler<Env>;
