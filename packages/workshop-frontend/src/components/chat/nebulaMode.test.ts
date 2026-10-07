import { describe, expect, it } from "vitest";
import { selectNebulaMode } from "./nebulaMode";

// The nebula renders through a capability LADDER: animated WebGL2 shader (best) → 2D-canvas drift
// (good) → static CSS glow (floor). prefers-reduced-motion always collapses to the static floor so
// no animation loop ever runs. These are the exact branch guarantees the <NebulaField> relies on.
describe("selectNebulaMode", () => {
  it("collapses to static under reduced-motion even when WebGL2 is available", () => {
    expect(selectNebulaMode({ reducedMotion: true, webgl2: true, canvas2d: true })).toBe("static");
  });

  it("prefers the animated WebGL2 shader when motion is allowed and WebGL2 exists", () => {
    expect(selectNebulaMode({ reducedMotion: false, webgl2: true, canvas2d: true })).toBe("webgl");
  });

  it("falls back to the 2D canvas when WebGL2 is unavailable but canvas is", () => {
    expect(selectNebulaMode({ reducedMotion: false, webgl2: false, canvas2d: true })).toBe("canvas");
  });

  it("falls back to the static floor when neither WebGL2 nor canvas is available", () => {
    expect(selectNebulaMode({ reducedMotion: false, webgl2: false, canvas2d: false })).toBe("static");
  });

  it("reduced-motion wins over a total absence of GPU paths too", () => {
    expect(selectNebulaMode({ reducedMotion: true, webgl2: false, canvas2d: false })).toBe("static");
  });
});
