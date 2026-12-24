import { useEffect, useRef } from "react";
import { mountNebula } from "./nebula-webgl";
import { selectNebulaMode } from "./nebulaMode";

// A gorgeous, brand-locked nebula that drifts in the home composer's left gutter. Purely decorative
// (aria-hidden, pointer-events-none, behind content) and built as a capability LADDER so it is
// beautiful everywhere and heavy nowhere:
//   • WebGL2 (nebula-webgl.ts)  — animated domain-warped fBm cloud, cyan→violet, ~30fps, half-res.
//   • 2D canvas (below)         — a few slow-drifting radial blobs when WebGL2 is unavailable.
//   • static CSS floor          — an always-present radial glow, shown under reduced-motion or when
//                                 neither GPU path exists (no animation loop ever starts).
// The left→right mask on the container fades every layer out before the centred composer column, so
// the cloud never competes with the prompt text in either theme.

// Low-cost 2D fallback: half-res radial blobs easing along sine paths. Normal blend (not additive) so
// it reads on the light theme's near-white base as well as the dark base.
function mount2dDrift(canvas: HTMLCanvasElement): (() => void) | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const RES = 0.5;
  let w = 0;
  let h = 0;
  const resize = () => {
    w = Math.max(1, Math.round(canvas.clientWidth * RES));
    h = Math.max(1, Math.round(canvas.clientHeight * RES));
    canvas.width = w;
    canvas.height = h;
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const blobs = [
    { cx: 0.14, cy: 0.42, r: 0.55, a: 0.2, c: "0,229,255", sx: 0.6, sy: 0.5, s: 0.00012 },
    { cx: 0.24, cy: 0.68, r: 0.46, a: 0.17, c: "124,58,237", sx: 0.5, sy: 0.7, s: 0.00017 },
    { cx: 0.05, cy: 0.16, r: 0.42, a: 0.12, c: "0,229,255", sx: 0.4, sy: 0.6, s: 0.0001 },
  ];
  const start = performance.now();
  let raf = 0;
  let last = 0;
  const FRAME_MS = 1000 / 30;
  const draw = (now: number) => {
    raf = requestAnimationFrame(draw);
    if (now - last < FRAME_MS) return;
    last = now;
    const t = now - start;
    ctx.clearRect(0, 0, w, h);
    for (const b of blobs) {
      const cx = (b.cx + Math.sin(t * b.s + b.sx) * 0.03) * w;
      const cy = (b.cy + Math.cos(t * b.s + b.sy) * 0.04) * h;
      const radius = b.r * Math.max(w, h);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      g.addColorStop(0, `rgba(${b.c},${b.a})`);
      g.addColorStop(1, `rgba(${b.c},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  };

  const onVisibility = () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) {
      last = 0;
      raf = requestAnimationFrame(draw);
    }
  };
  document.addEventListener("visibilitychange", onVisibility);
  raf = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
  };
}

export default function NebulaField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    // Probe capabilities on throwaway canvases — a real canvas is locked to the first context type
    // it hands out, so we must decide the rung before touching the mounted canvas.
    const webgl2 = (() => {
      try {
        return !!document.createElement("canvas").getContext("webgl2");
      } catch {
        return false;
      }
    })();
    const canvas2d = (() => {
      try {
        return !!document.createElement("canvas").getContext("2d");
      } catch {
        return false;
      }
    })();

    const mode = selectNebulaMode({ reducedMotion, webgl2, canvas2d });
    let cleanup: (() => void) | null = null;
    if (mode === "webgl") cleanup = mountNebula(canvas);
    else if (mode === "canvas") cleanup = mount2dDrift(canvas);
    // mode === "static" (or a failed webgl mount) → the CSS floor alone, no loop.

    return () => cleanup?.();
  }, []);

  return (
    <div
      aria-hidden="true"
      data-testid="home-nebula"
      className="pointer-events-none absolute inset-y-0 left-0 -z-10 w-full overflow-hidden"
      style={{
        maskImage:
          "linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 26%, rgba(0,0,0,0) 70%)",
        WebkitMaskImage:
          "linear-gradient(to right, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 26%, rgba(0,0,0,0) 70%)",
      }}
    >
      {/* Static CSS floor — always rendered, so reduced-motion and no-WebGL still get a gorgeous
          brand glow with zero animation. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(58% 50% at 12% 40%, rgba(0,229,255,0.16), transparent 70%)," +
            "radial-gradient(44% 42% at 22% 70%, rgba(124,58,237,0.15), transparent 72%)," +
            "radial-gradient(38% 34% at 4% 12%, rgba(0,229,255,0.09), transparent 70%)",
        }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
