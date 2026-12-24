// Capability ladder for the home composer's left-side nebula. Kept pure (no DOM) so the branch
// precedence is unit-tested deterministically; <NebulaField> probes the real environment and
// feeds the booleans in. Order: animated WebGL2 shader → 2D-canvas drift → static CSS glow floor.
// prefers-reduced-motion always collapses to the static floor — no animation loop ever starts.

export type NebulaMode = "webgl" | "canvas" | "static";

export interface NebulaCaps {
  /** window.matchMedia("(prefers-reduced-motion: reduce)").matches */
  reducedMotion: boolean;
  /** a WebGL2 context could be acquired */
  webgl2: boolean;
  /** a 2D canvas context could be acquired */
  canvas2d: boolean;
}

export function selectNebulaMode(caps: NebulaCaps): NebulaMode {
  if (caps.reducedMotion) return "static";
  if (caps.webgl2) return "webgl";
  if (caps.canvas2d) return "canvas";
  return "static";
}
