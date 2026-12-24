import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * First-view landing homepage for Megabyte OS — the FULL public marketing page
 * (ported from the apex `packages/home/src/App.tsx`) bundled as a component INSIDE
 * the OS (WS-11, Brian 2026-10-02/03). A scrollable, full-screen page with every
 * marketing section (hero · features bento · how-it-works timeline · trust · CTA),
 * shown once; the caller (AuthenticatedShell / anonymous preview in __root.tsx)
 * gates it behind the `megabyteOS_entered` localStorage flag and dismisses it when
 * `onEnter` fires. The ~470KB three.js field is lazy-imported so it never bloats
 * the OS shell bundle. Styling is a SCOPED `.os-landing` stylesheet (in styles.css)
 * so the apex look renders identically regardless of the Kumo theme behind it.
 *
 * OMITTED vs the apex App.tsx (data/API-dependent on the OS, where no apex worker
 * backs them): the `/status` "System status" footer link + the `VITE_FIRST_RUN_OVERLAY`
 * return-visit redirect (the caller's localStorage gate replaces it). Everything else
 * ports verbatim. External links (View source, footer repos) stay as real links.
 *
 * @param onEnter called once when the visitor enters the OS (button / Esc / skip).
 */

// Asymmetric bento (ported from apex): span + featured drive a 3×3 lg grid that
// breaks the uniform 3×2 — card 0 is a wide hero tile, card 1 is tall, card 4 is
// wide. Gap-free on lg; a 1-col stack on mobile (spans are sm/lg-only, no overflow @390).
const FEATURES = [
  {
    kicker: "Agent chat",
    title: "Agents that know the company",
    body: "Ask for work, not files. Every agent is preloaded with how Megabyte Labs operates — context, tools, and rules included.",
    accent: "from-cyan-400/20",
    span: "sm:col-span-2 lg:col-span-2",
    featured: true,
  },
  {
    kicker: "Gadgets",
    title: "Apps that build themselves",
    body: "Every slide deck, dashboard, and tool is your private instance. Missing a feature? Ask the agent to add it — safely.",
    accent: "from-violet-500/20",
    span: "lg:row-span-2",
    featured: true,
  },
  {
    kicker: "Gatekeepers",
    title: "Security that says yes",
    body: "Capability-scoped access to GitHub, Google, email, and more. Every action logged, simulated ahead, approved in bulk.",
    accent: "from-sky-400/20",
    span: "",
    featured: false,
  },
  {
    kicker: "Blueprints",
    title: "From prompt to product",
    body: "Slides for tomorrow's meeting, an issue dashboard for a repo, a collaborative whiteboard — one sentence each.",
    accent: "from-cyan-400/20",
    span: "",
    featured: false,
  },
  {
    kicker: "Scheduler",
    title: "Work while you sleep",
    body: "Agents run on timers and recurrences. Schedule research, reports, and follow-ups — they arrive finished.",
    accent: "from-violet-500/20",
    span: "lg:col-span-2",
    featured: true,
  },
  {
    kicker: "Your cloud",
    title: "Yours, all the way down",
    body: "Open source, running entirely on the Megabyte Labs Cloudflare account. No SaaS middleman, no data leaving home.",
    accent: "from-sky-400/20",
    span: "",
    featured: false,
  },
] as const;

// Each step carries a cyan line-icon echoing the per-step accent cap above it:
// shield+keyhole = sign-in/identity, chat bubble = ask/describe, check = approve,
// share arrow = ship/share. Decorative (aria-hidden) — the number + title carry meaning.
const STEPS = [
  {
    n: "01",
    title: "Enter the OS",
    body: "One click into your workspace — no login wall. Sign-in is prompted only the moment you run a protected action.",
    icon: (
      <>
        <path d="M12 3l7 2.6v5.1c0 4.3-2.9 7.4-7 8.6-4.1-1.2-7-4.3-7-8.6V5.6L12 3z" />
        <circle cx="12" cy="10.5" r="1.6" />
        <path d="M12 12.1v2.4" />
      </>
    ),
  },
  {
    n: "02",
    title: "Ask",
    body: "Describe the document, app, or task. Attach repos, docs, or data through Gatekeepers.",
    icon: (
      <>
        <path d="M4 5.5h16v10H8l-4 3.5z" />
        <path d="M8 9h8M8 12h5" />
      </>
    ),
  },
  {
    n: "03",
    title: "Approve",
    body: "Agents queue side-effects instead of stalling. Review the log, approve in one sweep.",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M8 12.2l2.6 2.6L16 9.4" />
      </>
    ),
  },
  {
    n: "04",
    title: "Ship",
    body: "Share the Gadget with the team — each person gets their own safe, remixable copy.",
    icon: (
      <>
        <path d="M21 4L3 11l6.5 2.5L12 20l3-6.5L21 4z" />
        <path d="M9.5 13.5L21 4" />
      </>
    ),
  },
] as const;

// Trust pillars — each row carries a cyan line-icon + staggers in on reveal
// (.trust-row, mirrors the how-it-works step cascade) + glows on hover. Honest
// static properties, not a fabricated "audit ticker".
const TRUST = [
  {
    k: "access",
    v: "capability-scoped auth on every action",
    icon: <path d="M12 3l7 2.6v5.1c0 4.3-2.9 7.4-7 8.6-4.1-1.2-7-4.3-7-8.6V5.6L12 3z" />,
  },
  {
    k: "simulate",
    v: "side-effects queued, never auto-fired",
    icon: <path d="M8 5.5l9.5 6.5L8 18.5z" />,
  },
  {
    k: "audit",
    v: "every read + write logged per gadget",
    icon: (
      <>
        <path d="M2 12s3.6-6.3 10-6.3 10 6.3 10 6.3-3.6 6.3-10 6.3S2 12 2 12z" />
        <circle cx="12" cy="12" r="2.6" />
      </>
    ),
  },
  {
    k: "sandbox",
    v: "each app isolated in its own runtime",
    icon: (
      <>
        <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
        <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
      </>
    ),
  },
] as const;

export default function LandingHomepage({ onEnter }: { onEnter: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const firedRef = useRef(false);
  const [leaving, setLeaving] = useState(false);

  // Lazy-load the three.js field: hero text paints first, the field fades in a
  // beat later. No-ops under prefers-reduced-motion (handled in the module).
  useEffect(() => {
    if (!canvasRef.current) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    void import("./landing-webgl").then(({ mountHeroField }) => {
      if (cancelled || !canvasRef.current) return;
      cleanup = mountHeroField(canvasRef.current);
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  // Scroll-reveal the marketing sections (ported from the apex useReveals), scoped
  // to this component's own scroll container so it never observes OS-shell nodes.
  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>(".os-reveal"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        }
      },
      { root, threshold: 0.18 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Enter once — guarded against a double-fire from a stale closure.
  function enter(): void {
    if (firedRef.current) return;
    firedRef.current = true;
    setLeaving(true);
    window.setTimeout(onEnter, 420); // let the fade-out play before the shell mounts
  }

  // Esc enters the OS too (keyboard-first).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") enter();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      data-testid="os-landing"
      role="dialog"
      aria-label="Welcome to Megabyte OS"
      className={`os-landing fixed inset-0 z-[9999] overflow-hidden bg-[#060610] text-white transition-opacity duration-[420ms] ${
        leaving ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* WebGL field — fixed behind the hero, fades out as the page scrolls past it. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-0">
        <canvas ref={canvasRef} data-webgl className="h-full w-full" />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(80% 60% at 50% 20%, transparent 0%, #060610 78%)",
          }}
        />
      </div>

      {/* The single scroll container — the whole homepage scrolls inside the fixed dialog. */}
      <div ref={scrollRef} className="os-landing-scroll relative z-10 h-full overflow-y-auto overflow-x-hidden">
        <header className="os-glass fixed inset-x-0 top-0 z-50">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
            <div className="flex items-center gap-2.5 text-lg font-bold tracking-tight" aria-label="Megabyte OS">
              <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden className="shrink-0">
                <rect x="1" y="1" width="30" height="30" rx="7" fill="none" stroke="#00E5FF" strokeWidth="2" />
                <path
                  d="M8 22V10l8 7 8-7v12"
                  fill="none"
                  stroke="#00E5FF"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="whitespace-nowrap">
                Megabyte <span style={{ color: "#00E5FF" }}>OS</span>
              </span>
            </div>
            <nav className="hidden items-center gap-7 text-sm text-white/70 sm:flex" aria-label="Primary">
              <a className="transition hover:text-[#00E5FF]" href="#os-features">Features</a>
              <a className="transition hover:text-[#00E5FF]" href="#os-how">How it works</a>
              <a className="transition hover:text-[#00E5FF]" href="#os-trust">Trust</a>
            </nav>
            <button
              type="button"
              onClick={enter}
              className="os-cta-primary rounded-full px-5 py-2 text-sm font-semibold text-[#03030a]"
            >
              Enter the OS
            </button>
          </div>
        </header>

        <main id="os-main" className="relative">
          {/* Hero */}
          <section className="flex min-h-[100svh] items-center px-5 pt-24">
            <div className="mx-auto w-full max-w-6xl">
              <p className="os-eyebrow os-reveal">Megabyte Labs · internal AI workspace</p>
              <h1 className="mt-5 max-w-4xl text-[clamp(2.6rem,7vw,5.2rem)] font-extrabold leading-[1.02] tracking-tight">
                {["The", "operating", "system", "for"].map((w, i) => (
                  <Fragment key={w}>
                    <span className="os-kinetic-word" style={{ "--w": i } as CSSProperties}>
                      {w}
                    </span>{" "}
                  </Fragment>
                ))}
                <span className="os-text-gradient os-kinetic-fade">one human and a fleet of agents.</span>
              </h1>
              <p className="os-reveal mt-6 max-w-2xl text-lg leading-relaxed text-white/70">
                Megabyte OS is where documents write themselves, apps grow their own features, and every agent action
                is guarded, logged, and yours to approve. Built on Cloudflare OS — running on our own edge.
              </p>
              <div className="os-reveal mt-10 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  data-testid="enter-os"
                  onClick={enter}
                  className="os-cta-primary rounded-full px-8 py-3.5 text-base font-bold text-[#03030a]"
                >
                  Enter the OS →
                </button>
                <a
                  href="https://github.com/heymegabyte/cloudflare-os"
                  rel="noreferrer"
                  target="_blank"
                  className="rounded-full border border-white/15 px-7 py-3.5 text-base text-white/80 transition hover:border-[#00E5FF] hover:text-white"
                >
                  View source
                </a>
                <span className="text-sm text-white/45">
                  or press{" "}
                  <kbd className="rounded border border-white/20 px-1.5 py-0.5 font-mono text-xs">Esc</kbd>
                </span>
              </div>
              <dl className="os-reveal mt-16 grid max-w-xl grid-cols-3 gap-6 border-t border-white/10 pt-6 text-sm">
                {([
                  ["6", "Workers on the edge"],
                  ["∞", "Private app instances"],
                  ["1", "Human in the loop"],
                ] as const).map(([n, label]) => (
                  <div key={label}>
                    <dt className="sr-only">{label}</dt>
                    <dd className="text-3xl font-bold" style={{ color: "#00E5FF" }}>{n}</dd>
                    <dd className="mt-1 text-white/55">{label}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          {/* Features */}
          <section id="os-features" className="relative px-5 py-28">
            <div className="mx-auto max-w-6xl">
              <p className="os-eyebrow os-reveal">What lives inside</p>
              <h2 className="os-reveal mt-4 max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
                A workspace that <span className="os-text-gradient">does the work</span>
              </h2>
              <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:auto-rows-fr lg:grid-cols-3">
                {FEATURES.map((f) => (
                  <article
                    key={f.title}
                    className={`os-card os-reveal os-grain relative flex flex-col overflow-hidden p-7 ${f.span}`}
                  >
                    <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${f.accent} to-transparent opacity-60`} />
                    <p className="os-eyebrow relative">{f.kicker}</p>
                    <h3 className={`relative mt-3 font-semibold ${f.featured ? "text-2xl" : "text-xl"}`}>
                      {f.title}
                    </h3>
                    <p className="relative mt-3 max-w-prose leading-relaxed text-white/65">{f.body}</p>
                    {f.featured && (
                      <div className="relative mt-auto flex items-center gap-3 pt-7">
                        <span className="h-px flex-1 bg-gradient-to-r from-[#00E5FF]/50 to-transparent" aria-hidden />
                        <span className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-[#00E5FF]/70">{f.kicker}</span>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* How it works */}
          <section id="os-how" className="px-5 py-28">
            <div className="mx-auto max-w-6xl">
              <p className="os-eyebrow os-reveal">How it works</p>
              <h2 className="os-reveal mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
                Four moves, <span className="os-text-gradient">zero friction</span>
              </h2>
              <ol className="os-timeline os-reveal mt-14 grid gap-5 md:mt-24 md:grid-cols-4 md:pt-10">
                {STEPS.map(({ n, title, body, icon }, i) => (
                  <li key={n} className="os-card os-step-card p-7" style={{ "--step-i": i } as CSSProperties}>
                    <span className="os-step-node" aria-hidden="true" />
                    <div className="flex items-center gap-3">
                      <span className="os-step-icon grid h-9 w-9 shrink-0 place-items-center rounded-lg border text-[#00E5FF] transition duration-300">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          {icon}
                        </svg>
                      </span>
                      <span className="os-step-num font-mono text-sm text-[#00E5FF]">{n}</span>
                    </div>
                    <h3 className="mt-3 text-lg font-semibold">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/72">{body}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* Trust */}
          <section id="os-trust" className="px-5 py-28">
            <div className="os-card os-reveal os-grain mx-auto max-w-6xl overflow-hidden p-10 sm:p-14">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_120%_at_100%_0%,rgba(124,58,237,0.18),transparent_60%)]" />
              <div className="relative grid items-center gap-10 lg:grid-cols-2">
                <div>
                  <p className="os-eyebrow">Gatekeeper security</p>
                  <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                    Agents move fast. <span className="os-text-gradient">Nothing bad happens.</span>
                  </h2>
                  <p className="mt-5 leading-relaxed text-white/70">
                    Gatekeepers wrap every external service in a capability-scoped API. Side-effects are simulated so
                    agents never stall waiting for you — then you approve the queue in one pass, with a full audit log.
                    Sign-in is prompted only the moment you run a protected action — never a wall at the door.
                  </p>
                </div>
                <ul className="space-y-3.5 font-mono text-sm">
                  {TRUST.map(({ k, v, icon }, i) => (
                    <li
                      key={k}
                      className="os-trust-row group flex items-center gap-4 rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 transition duration-300 hover:border-[#00E5FF]/40 hover:bg-black/50"
                      style={{ "--row-i": i } as CSSProperties}
                    >
                      <span className="os-trust-icon grid h-9 w-9 shrink-0 place-items-center rounded-lg border text-[#00E5FF] transition duration-300 motion-safe:group-hover:scale-110">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          {icon}
                        </svg>
                      </span>
                      <span className="text-[#00E5FF]">{k}</span>
                      <span className="text-white/60">{v}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* CTA */}
          <section className="px-5 pb-32 pt-8 text-center">
            <div className="os-reveal mx-auto max-w-3xl">
              <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">
                Ready when <span className="os-text-gradient">you are.</span>
              </h2>
              <p className="mt-5 text-white/60">One click. Every agent, gadget, and blueprint on the other side.</p>
              <button
                type="button"
                data-testid="footer-enter-os"
                onClick={enter}
                className="os-cta-primary mt-9 inline-block rounded-full px-10 py-4 text-lg font-bold text-[#03030a]"
              >
                Enter Megabyte OS →
              </button>
            </div>
          </section>
        </main>

        <footer className="relative z-10 border-t border-white/10 px-5 py-10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 text-sm text-white/60">
            <p className="flex flex-wrap items-center gap-x-1.5">
              © {new Date().getFullYear()} Megabyte Labs ·{" "}
              <a className="transition hover:text-[#00E5FF]" href="mailto:hey@megabyte.space">hey@megabyte.space</a>
            </p>
            <p className="font-mono">
              built on{" "}
              <a className="text-white/60 transition hover:text-[#00E5FF]" href="https://github.com/heymegabyte/cloudflare-os" rel="noreferrer" target="_blank">
                cloudflare-os
              </a>{" "}
              · deployed from{" "}
              <a className="text-white/60 transition hover:text-[#00E5FF]" href="https://github.com/heymegabyte/megabyte.space" rel="noreferrer" target="_blank">
                heymegabyte/megabyte.space
              </a>
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
