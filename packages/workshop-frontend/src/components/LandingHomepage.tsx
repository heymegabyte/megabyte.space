import { useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * First-view landing splash for Megabyte OS — the public WebGL homepage bundled
 * as a component INSIDE the OS (WS-11, Brian 2026-10-02). Shown once; the caller
 * (AuthenticatedShell in __root.tsx) gates it behind a localStorage flag and
 * dismisses it when `onEnter` fires. Self-contained by design: brand styling is
 * inline + Tailwind utilities so it renders identically regardless of the Kumo
 * theme behind it, and the ~470KB three.js field is lazy-imported so it never
 * bloats the OS shell bundle.
 *
 * @param onEnter called once when the visitor enters the OS (button / Esc / skip).
 */
export default function LandingHomepage({ onEnter }: { onEnter: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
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

  const gradientText: CSSProperties = {
    backgroundImage: "linear-gradient(104deg,#00E5FF 0%,#50AAE3 45%,#7C3AED 100%)",
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    color: "transparent",
  };

  return (
    <div
      data-testid="os-landing"
      role="dialog"
      aria-label="Welcome to Megabyte OS"
      className={`fixed inset-0 z-[9999] overflow-hidden bg-[#060610] text-white transition-opacity duration-[420ms] ${
        leaving ? "opacity-0" : "opacity-100"
      }`}
      style={{ fontFamily: '"Sora","Space Grotesk",ui-sans-serif,system-ui,sans-serif' }}
    >
      {/* WebGL field behind the hero + a LEFT-BIASED scrim: dark behind the left-aligned text
          (legible), clearing to the right so the particle field fills the empty right ~45%. */}
      <div aria-hidden className="absolute inset-0 z-0">
        <canvas ref={canvasRef} data-webgl className="h-full w-full" />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(100deg, #060610 0%, rgba(6,6,16,0.92) 30%, rgba(6,6,16,0.55) 54%, rgba(6,6,16,0) 82%), radial-gradient(90% 60% at 50% 118%, rgba(6,6,16,0.7), transparent 52%)",
          }}
        />
      </div>

      <div className="relative z-10 flex min-h-full flex-col">
        <header className="flex items-center justify-between px-6 py-5 sm:px-10">
          <div className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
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
          <button
            type="button"
            onClick={enter}
            className="rounded-full border border-white/15 px-4 py-1.5 text-sm text-white/70 transition hover:border-[#00E5FF] hover:text-white"
          >
            Skip intro
          </button>
        </header>

        <main className="flex flex-1 items-center px-6 sm:px-10">
          <div className="mx-auto w-full max-w-5xl">
            <p className="font-mono text-xs uppercase tracking-[0.28em] text-[#00E5FF]/80">
              Megabyte Labs · internal AI workspace
            </p>
            <h1 className="mt-6 max-w-4xl text-[clamp(2.4rem,7vw,5rem)] font-extrabold leading-[1.03] tracking-tight">
              The operating system for <span style={gradientText}>one human and a fleet of agents.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/70">
              Documents write themselves, apps grow their own features, and every agent action is guarded, logged,
              and yours to approve. Built on Cloudflare OS — running on our own edge.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <button
                type="button"
                data-testid="enter-os"
                onClick={enter}
                className="rounded-full px-8 py-3.5 text-base font-bold text-[#03030a] shadow-[0_0_40px_-8px_#00E5FF] transition hover:shadow-[0_0_56px_-6px_#00E5FF]"
                style={{ background: "linear-gradient(104deg,#00E5FF,#50AAE3)" }}
              >
                Enter the OS →
              </button>
              <span className="text-sm text-white/45">
                or press{" "}
                <kbd className="rounded border border-white/20 px-1.5 py-0.5 font-mono text-xs">Esc</kbd>
              </span>
            </div>
            <dl className="mt-16 grid max-w-xl grid-cols-3 gap-6 border-t border-white/10 pt-6 text-sm">
              {([
                ["6", "Workers on the edge"],
                ["∞", "Private app instances"],
                ["1", "Human in the loop"],
              ] as const).map(([n, label]) => (
                <div key={label}>
                  <dt className="sr-only">{label}</dt>
                  <dd className="text-3xl font-bold" style={{ color: "#00E5FF" }}>
                    {n}
                  </dd>
                  <dd className="mt-1 text-white/55">{label}</dd>
                </div>
              ))}
            </dl>
          </div>
        </main>

        <footer className="px-6 py-5 text-xs text-white/40 sm:px-10">
          © {new Date().getFullYear()} Megabyte Labs · built on cloudflare-os
        </footer>
      </div>
    </div>
  );
}
