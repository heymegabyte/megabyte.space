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
  /** BA-4 flip flag: "1" ⇒ redirect anonymous HTML navs to Better Auth /signin. Unset ⇒ inert (dark). */
  BA_GATE?: string;
  /** Better Auth rail (WS-11 P1): service binding to the isolated megabyte-auth worker. */
  AUTH?: Fetcher;
  /** "1" ⇒ forward /api/auth/* to AUTH (baked-in Better Auth). Unset ⇒ /api/auth/* falls to workshop. */
  BETTER_AUTH?: string;
  [key: string]: unknown;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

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

    if (url.pathname === "/api" || url.pathname.startsWith("/api/") ||
        url.pathname === "/blueprint-screenshot" ||
        url.pathname.startsWith("/blueprint-screenshot/")) {
      return env.WORKSHOP_BACKEND.fetch(req);
    }

    // Note: gatekeeper OAuth redirects land on the gatekeeper Workers themselves, at
    // `/gatekeeper/<name>/oauth` (handled by the loop above) — there are no backend /auth
    // callbacks.

    // BA-4 (anonymous preview + auth-on-action): the OS shell now LOADS for anonymous visitors —
    // the frontend renders a limited preview (the Megabyte OS landing) and prompts our Better Auth
    // /signin only when a protected action is taken (BA-4b). So the router must NOT 302 an anonymous
    // HTML navigation to /signin anymore — that would deny the preview Brian asked for. The real
    // authorization boundary is /api (backend dual-accept + BA_ALLOWED_EMAILS, BA-4a): an anonymous
    // connection gets only the PublicApi surface, never per-user data. BA_GATE is therefore inert for
    // navigations and retained ONLY as a kill-switch — flip it off and nothing changes (the gate
    // already does nothing); the flag is kept so the historical rollback runbook still resolves.
    // (Supersedes BA-5's auth-on-NAVIGATION redirect: anon → shell preview, not anon → /signin.)
    void env.BA_GATE;

    if (env.ASSETS) {
      return env.ASSETS.fetch(req);
    }

    // Dev only: with no assets binding here, everything else goes to the backend.
    //
    // In `run-local` mode the backend has a static `assets` binding configured (with
    // `run_worker_first` for the API routes), so it serves the pre-built single-page app for these
    // frontend requests. In normal dev mode the backend has no assets and frontend requests aren't
    // expected here -- run the Vite dev server with `pnpm dev-client` and open localhost:3000
    // directly instead. (We don't try to forward to localhost:3000 becaues it doesn't work well:
    // Vite's HMR socket gets disconnected every time wrangler restarts workerd.)
    return env.WORKSHOP_BACKEND.fetch(req);
  },

  async email(message, env) {
    if (!env.GATEKEEPER_EMAIL) {
      message.setReject("No email gatekeeper is installed on this instance.");
      return;
    }
    await env.GATEKEEPER_EMAIL.email(message);
  },
} satisfies ExportedHandler<Env>;
