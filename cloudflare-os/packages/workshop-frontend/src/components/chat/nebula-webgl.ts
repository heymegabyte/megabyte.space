// Low-GPU WebGL2 nebula for the home composer's left gutter. A single fullscreen triangle running a
// domain-warped fBm fragment shader — no three.js, no vertex buffers, no per-frame allocation — so it
// adds nothing to the route's JS weight beyond this file. Deliberately cheap: renders at HALF the CSS
// resolution (the cloud is soft, upscaling is invisible), throttles to ~30fps, and pauses when the tab
// is hidden. Masked to the far left and faded toward the centred composer so it never fights the text.
// <NebulaField> owns the capability ladder (see nebulaMode.ts); this module is the WebGL2 rung and
// returns null when a WebGL2 context can't be acquired so the component can fall back.

const VERT = `#version 300 es
out vec2 vUv;
void main() {
  vec2 verts[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
  vec2 p = verts[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform float uTime;
uniform vec2 uRes;
uniform vec3 uColorA;
uniform vec3 uColorB;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.0;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  vec2 p = uv * vec2(uRes.x / max(uRes.y, 1.0), 1.0) * 2.4;
  float t = uTime * 0.03; // slow drift

  // Domain warp for a flowing, cloud-like field.
  vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2, 1.3) - t));
  float f = fbm(p + 1.7 * q + t * 0.5);
  f = smoothstep(0.2, 1.05, f);

  vec3 col = mix(uColorA, uColorB, clamp(q.x * 0.85 + f * 0.5, 0.0, 1.0));

  // Weight toward the far left; fade out well before the centred composer column.
  float leftMask = smoothstep(0.9, 0.02, uv.x);
  // Gentle vertical vignette so it reads as a drifting cloud, not a solid wall.
  float vMask = smoothstep(0.0, 0.28, uv.y) * smoothstep(1.0, 0.68, uv.y);
  vMask = mix(0.55, 1.0, vMask);

  float alpha = f * leftMask * vMask * 0.5;
  fragColor = vec4(col, alpha);
}`;

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * Mount the animated nebula onto a canvas.
 * @returns a cleanup function, or null when WebGL2 is unavailable (caller falls back).
 */
export function mountNebula(canvas: HTMLCanvasElement): (() => void) | null {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    powerPreference: "low-power",
  }) as WebGL2RenderingContext | null;
  if (!gl) return null;

  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);

  // A VAO must be bound for a buffer-less draw on some drivers.
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const uTime = gl.getUniformLocation(program, "uTime");
  const uRes = gl.getUniformLocation(program, "uRes");
  const uColorA = gl.getUniformLocation(program, "uColorA");
  const uColorB = gl.getUniformLocation(program, "uColorB");
  gl.uniform3f(uColorA, 0x00 / 255, 0xe5 / 255, 0xff / 255); // #00e5ff cyan
  gl.uniform3f(uColorB, 0x7c / 255, 0x3a / 255, 0xed / 255); // #7c3aed violet

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  // Half-resolution render target — the cloud is soft so CSS upscaling is invisible, and it quarters
  // the fragment work. Capped so a hi-DPI display doesn't blow the budget.
  const RES_SCALE = 0.5;
  let bufW = 0;
  let bufH = 0;
  const resize = () => {
    const w = Math.max(1, Math.round(canvas.clientWidth * RES_SCALE));
    const h = Math.max(1, Math.round(canvas.clientHeight * RES_SCALE));
    if (w === bufW && h === bufH) return;
    bufW = w;
    bufH = h;
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const start = performance.now();
  let raf = 0;
  let last = 0;
  const FRAME_MS = 1000 / 30; // throttle to ~30fps
  const render = (now: number) => {
    raf = requestAnimationFrame(render);
    if (now - last < FRAME_MS) return;
    last = now;
    gl.uniform1f(uTime, (now - start) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const onVisibility = () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) {
      last = 0;
      raf = requestAnimationFrame(render);
    }
  };
  document.addEventListener("visibilitychange", onVisibility);
  raf = requestAnimationFrame(render);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (vao) gl.deleteVertexArray(vao);
  };
}
