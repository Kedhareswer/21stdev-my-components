"use client"

/**
 * Event Horizon Hero
 *
 * A lensed black hole standing on dark water. A white ring arches over the dome,
 * its filaments and hot spot turn around it, a dust of particles orbits through
 * the light, and the water mirrors all of it. Move the pointer: the dust is
 * pushed out of its orbit and the surface rings outward from where you are.
 *
 * Self-contained: raw WebGL2, no textures, no network assets, React is the only
 * import. One fragment shader draws sky, ring, dome and water; one point pass
 * draws the particles (and their reflections). Honours prefers-reduced-motion
 * with one finished still frame, and drops its render scale if frames run long.
 */

import * as React from "react"

export interface EventHorizonHeroProps {
  /** Must be a definite length. Defaults to the viewport height. */
  height?: string
  className?: string
  headline?: string
  tagline?: string
  ctaLabel?: string
  ctaHref?: string
  /** Particle count on a large screen; small screens get fewer automatically. */
  particles?: number
  /** Pointer pushes the dust and rings the water. */
  interactive?: boolean
}

const EHH_CSS = `
.ehh-root{position:relative;isolation:isolate;overflow:hidden;width:100%;container-type:inline-size;font-family:"Helvetica Neue",Helvetica,Arial,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.ehh-canvas{position:absolute;left:0;top:0;display:block;width:100%;height:100%;max-width:none}
.ehh-fallback{position:absolute;inset:0}
.ehh-copy{position:absolute;left:0;right:0;bottom:0;z-index:2;box-sizing:border-box;padding:0 var(--ehh-gutter) clamp(22px,4.4cqh,44px);display:flex;flex-direction:column;pointer-events:none}
.ehh-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.ehh-row{display:grid;grid-template-columns:1fr 1fr;column-gap:var(--ehh-gutter);align-items:end}
.ehh-tag{margin:0;max-width:40ch;font-size:16px;line-height:1.5;font-weight:400;opacity:.78;grid-column:2;animation:ehh-rise 1s cubic-bezier(.2,.7,.2,1) .95s both}
.ehh-cta{grid-column:1;grid-row:1;justify-self:start;pointer-events:auto;display:inline-flex;align-items:center;height:48px;padding:0 26px;border-radius:999px;font-size:16px;font-weight:500;text-decoration:none;transition:transform .35s cubic-bezier(.2,.7,.2,1),box-shadow .35s;animation:ehh-rise 1s cubic-bezier(.2,.7,.2,1) 1.15s both}
.ehh-cta:hover{transform:translateY(-2px);box-shadow:0 0 38px rgba(255,255,255,.35)}
.ehh-cta:focus-visible{outline:2px solid #fff;outline-offset:4px}
@keyframes ehh-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@container (max-width:640px){
.ehh-row{grid-template-columns:1fr;row-gap:16px}
.ehh-tag{grid-column:1;grid-row:1}
.ehh-cta{grid-column:1;grid-row:2}
}
@media (prefers-reduced-motion:reduce){
.ehh-tag,.ehh-cta{animation:none}
.ehh-cta{transition:none}
}
`

// ---------------------------------------------------------------- shaders
const SCENE_VS = `#version 300 es
void main(){
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

const SCENE_FS = `#version 300 es
precision highp float;
uniform vec2 uCss;
uniform float uDpr, uT, uHy, uR, uCx, uIn, uTW, uTY;
uniform vec4 uRip[8];
uniform sampler2D uTx;
out vec4 o;

float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + 1.0), f.x), f.y);
}

// Everything above the waterline. p is in css px, y down.
vec3 sky(vec2 p){
  vec2 q = vec2(p.x - uCx, uHy - p.y);
  float r = length(q) / uR;
  float fy = q.y / uR;
  float fx = abs(q.x) / uR;
  float ang = atan(q.x, max(q.y, 0.0001));

  // stars, bent around the hole and turning slowly about it
  float rr = max(r, 1.0);
  vec2 s = q * (1.0 + 0.32 / (rr * rr));
  float ca = cos(uT * 0.014), sa = sin(uT * 0.014);
  s = mat2(ca, -sa, sa, ca) * s;
  vec2 g = s / 9.0; vec2 id = floor(g); vec2 f = fract(g) - 0.5;
  float hs = h21(id);
  float star = 0.0;
  if (hs > 0.93) {
    vec2 off = (vec2(h21(id + 7.1), h21(id + 3.3)) - 0.5) * 0.6;
    float d = length(f - off) * 9.0;
    star = (1.0 - smoothstep(0.0, 1.15, d)) * (hs - 0.93) / 0.07 * (0.65 + 0.35 * sin(uT * (1.0 + hs * 3.0) + hs * 40.0));
  }
  vec2 g2 = s / 64.0; vec2 id2 = floor(g2);
  float hk = h21(id2 + 11.7);
  float streak = 0.0;
  if (hk > 0.88) {
    vec2 c0 = (id2 + 0.2 + 0.6 * vec2(h21(id2 + 1.3), h21(id2 + 2.9))) * 64.0;
    vec2 tg = normalize(vec2(-c0.y, c0.x) + 0.0001);
    vec2 lc = s - c0;
    float a = dot(lc, tg), b = dot(lc, vec2(-tg.y, tg.x));
    streak = exp(-b * b / 0.9) * (1.0 - smoothstep(0.0, 16.0, abs(a))) * 0.5 * (hk - 0.88) / 0.12;
  }
  float stars = (star + streak) * smoothstep(0.98, 1.4, r);

  // ring: a thick white-hot band, a wide bloom, and filaments that turn around the hole
  float sw1 = vn(vec2(ang * 9.0 - uT * 0.55, r * 34.0));
  float sw2 = vn(vec2(ang * 27.0 - uT * 0.95, r * 84.0));
  float dop = 0.88 + 0.22 * sin(ang * 2.0 - uT * 0.6);
  float thick = 1.0 + 1.1 * exp(-fy * 7.0);
  float dr = abs(r - 1.12) / thick;
  float band = 1.0 - smoothstep(0.03, 0.07, dr);
  float bloom = exp(-dr * 6.0) * 0.8;
  float halo = exp(-(max(r, 1.0) - 1.2) * 2.4) * (0.2 + 0.2 * sw1 * (0.5 + sw2)) * (r > 1.0 ? 1.0 : 0.0);
  float flare = exp(-fy * 9.0) * smoothstep(1.0, 1.2, fx) * exp(-(fx - 1.1) * 1.15) * (0.85 + 0.4 * sw1);
  float glow = exp(-fy * 5.0) * exp(-fx * fx * 0.35) * 0.3;
  float ringI = (band * 3.2 * dop + bloom + halo + flare * 1.3 + glow) * uIn;

  vec3 col = vec3(stars * 0.9 + ringI);

  // the dome the ring bends around
  float rim = exp(-(1.0 - r) * 9.0) * 0.6;
  float lit = 0.16 * pow(clamp(1.0 - fy, 0.0, 1.0), 2.0);
  vec3 dome = vec3(0.15 + (rim + lit) * uIn);
  float m = (1.0 - smoothstep(1.0 - 0.004, 1.0 + 0.004, r));
  col = mix(col, dome, m);
  return col * vec3(0.97, 0.985, 1.0);
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uCss.y * uDpr - gl_FragCoord.y) / uDpr;
  vec3 col;
  if (p.y <= uHy) {
    col = sky(p);
  } else {
    float wy = p.y - uHy;
    float depth = wy / max(uCss.y - uHy, 1.0);
    float dx = 0.0, hl = 0.0;
    for (int i = 0; i < 8; i++) {
      vec4 rp = uRip[i];
      float age = uT - rp.z;
      if (age > 0.0 && age < 5.0) {
        vec2 d = vec2(p.x - rp.x, (p.y - rp.y) * 2.8);
        float dist = length(d);
        float front = age * 150.0;
        float w = sin((dist - front) * 0.16) * exp(-((dist - front) / 60.0) * ((dist - front) / 60.0)) * exp(-age * 0.85) * rp.w;
        dx += w * 10.0; hl += w;
      }
    }
    float amb = vn(vec2(p.x * 0.012, wy * 0.25 - uT * 0.6));
    dx += (amb - 0.5) * (6.0 + wy * 0.05) + sin(wy * 0.35 + uT * 1.1 + p.x * 0.01) * 1.5;
    float my = min(uHy - wy * 0.96 - (amb - 0.5) * 3.0 - hl * 3.0, uHy);
    vec3 rc = sky(vec2(p.x + dx, my));
    float st = vn(vec2(p.x * 0.004, wy * 0.9 - uT * 0.3));
    float fade = 1.0 - smoothstep(0.0, 0.8 * uR, wy);
    fade *= fade;
    col = rc * 0.6 * fade * (0.55 + 0.9 * st);
    col += vec3(max(hl, 0.0) * 0.05 * fade);
    col += vec3(0.03) * exp(-wy / (0.5 * uR)) * uIn;
    // the name lies on the water: still, but bent by every ripple that passes
    float th = uTW * 0.25;
    vec2 tq = vec2((p.x + dx * 0.5 - uCx) / uTW + 0.5, (p.y + (amb - 0.5) * 2.0 + hl * 3.0 - uTY) / th + 0.5);
    float tin = step(0.0, tq.x) * step(tq.x, 1.0) * step(0.0, tq.y) * step(tq.y, 1.0);
    float txt = texture(uTx, clamp(tq, 0.0, 1.0)).r * tin;
    col *= 1.0 - 0.85 * tin * smoothstep(0.0, 0.25, tq.y) * (1.0 - smoothstep(0.75, 1.0, tq.y)) * smoothstep(0.0, 0.1, tq.x) * (1.0 - smoothstep(0.9, 1.0, tq.x));
    col += vec3(txt * (0.72 + 0.28 * st) * 0.95 * uIn);
  }
  col = 1.0 - exp(-col * 1.35);
  vec2 uv = gl_FragCoord.xy / (uCss * uDpr) - 0.5;
  col *= 1.0 - 0.5 * dot(uv * vec2(1.0, 1.1), uv * vec2(1.0, 1.1));
  col += (h21(gl_FragCoord.xy + fract(uT) * 91.0) - 0.5) * 0.022;
  o = vec4(max(col, 0.0), 1.0);
}`

const PART_VS = `#version 300 es
in vec4 aP;
uniform vec2 uCss;
uniform float uDpr, uHy, uFlip, uT, uR;
out float vA;
void main(){
  vec2 p = aP.xy;
  float a = aP.w;
  float sz = aP.z;
  if (uFlip > 0.5) {
    float wy = uHy - p.y;
    p.y = uHy + wy * 0.96;
    p.x += sin(wy * 0.35 + uT * 1.1 + p.x * 0.01) * 1.5;
    a *= 0.3 * (1.0 - smoothstep(0.0, 0.7 * uR, wy));
    sz *= 1.25;
  }
  gl_Position = vec4(p.x / uCss.x * 2.0 - 1.0, 1.0 - p.y / uCss.y * 2.0, 0.0, 1.0);
  gl_PointSize = sz * uDpr;
  vA = a;
}`

const PART_FS = `#version 300 es
precision highp float;
in float vA;
out vec4 o;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float m = (1.0 - smoothstep(0.15, 1.0, d));
  o = vec4(vec3(vA * m), 1.0);
}`

// ---------------------------------------------------------------- layout
// #region layout
const horizonOf = (w: number, h: number) => h * (w > h ? 0.64 : 0.5)
const radiusOf = (w: number, h: number) => Math.min(0.26 * w, 0.36 * h)
const nameWidthOf = (w: number, h: number) => Math.min(0.62 * w, 2.4 * (h - horizonOf(w, h)), 2.0 * radiusOf(w, h))
const countFor = (w: number, base: number) => Math.round(base * (w >= 1100 ? 1 : w >= 640 ? 0.55 : 0.28))
// #endregion layout

function makeProgram(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const mk = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("shader")
    return s
  }
  const p = gl.createProgram()!
  gl.attachShader(p, mk(gl.VERTEX_SHADER, vs))
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs))
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("link")
  return p
}

export default function EventHorizonHero({
  height = "100svh",
  className = "",
  headline = "Kedhareswer",
  tagline = "I design and build web interfaces for Client 1, Client 2 and Client 3.",
  ctaLabel = "Start a project",
  ctaHref = "#contact",
  particles = 2200,
  interactive = true,
}: EventHorizonHeroProps) {
  const rootRef = React.useRef<HTMLElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = React.useState(false)
  const [reduced, setReduced] = React.useState(false)

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const on = () => setReduced(mq.matches)
    on()
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])

  React.useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    if (!root || !canvas) return
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" })
    if (!gl) {
      setFailed(true)
      return
    }
    let sceneProg: WebGLProgram, partProg: WebGLProgram
    try {
      sceneProg = makeProgram(gl, SCENE_VS, SCENE_FS)
      partProg = makeProgram(gl, PART_VS, PART_FS)
    } catch {
      setFailed(true)
      return
    }
    const U = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n)
    const su = {
      css: U(sceneProg, "uCss"), dpr: U(sceneProg, "uDpr"), t: U(sceneProg, "uT"), hy: U(sceneProg, "uHy"),
      r: U(sceneProg, "uR"), cx: U(sceneProg, "uCx"), inn: U(sceneProg, "uIn"), rip: U(sceneProg, "uRip"), tx: U(sceneProg, "uTx"), tw: U(sceneProg, "uTW"), ty: U(sceneProg, "uTY"),
    }
    const pu = {
      css: U(partProg, "uCss"), dpr: U(partProg, "uDpr"), hy: U(partProg, "uHy"),
      flip: U(partProg, "uFlip"), t: U(partProg, "uT"), r: U(partProg, "uR"),
    }
    const sceneVao = gl.createVertexArray()
    const partVao = gl.createVertexArray()
    const buf = gl.createBuffer()
    gl.bindVertexArray(partVao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    const aLoc = gl.getAttribLocation(partProg, "aP")
    gl.enableVertexAttribArray(aLoc)
    gl.vertexAttribPointer(aLoc, 4, gl.FLOAT, false, 16, 0)
    gl.bindVertexArray(null)

    // the name, drawn once into a texture the shader lays on the water
    const tc = document.createElement("canvas")
    tc.width = 2048; tc.height = 512
    const tg = tc.getContext("2d")!
    tg.fillStyle = "#000"; tg.fillRect(0, 0, 2048, 512)
    tg.fillStyle = "#fff"; tg.textBaseline = "alphabetic"; tg.textAlign = "center"
    tg.font = '300 300px "Helvetica Neue",Helvetica,Arial,sans-serif'
    const mw = tg.measureText(headline).width
    const fs = Math.floor((300 * 1900) / Math.max(mw, 1))
    tg.font = `300 ${fs}px "Helvetica Neue",Helvetica,Arial,sans-serif`
    const mt = tg.measureText(headline)
    tg.fillText(headline, 1024, 256 + (mt.actualBoundingBoxAscent - mt.actualBoundingBoxDescent) / 2)
    const tex = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

    // ---- state
    let W = 1, H = 1, hy = 1, R = 1, cx = 1, dpr = 1
    let scale = 1
    let N = 0
    let ang = new Float32Array(0), rad = new Float32Array(0), om = new Float32Array(0)
    let sd = new Float32Array(0), off = new Float32Array(0), vel = new Float32Array(0)
    let data = new Float32Array(0)
    const rip = new Float32Array(32)
    for (let i = 0; i < 8; i++) rip[i * 4 + 2] = -99
    let slot = 0
    const ptr = { x: 0, y: 0, in: false, lx: -999, ly: -999, lt: 0 }

    const seed = () => {
      N = countFor(W, particles)
      ang = new Float32Array(N); rad = new Float32Array(N); om = new Float32Array(N)
      sd = new Float32Array(N); off = new Float32Array(N * 2); vel = new Float32Array(N * 2)
      data = new Float32Array(N * 4)
      for (let i = 0; i < N; i++) {
        ang[i] = Math.random() * Math.PI * 2
        rad[i] = 1.3 + Math.pow(Math.random(), 1.5) * 1.7
        om[i] = 0.7 / Math.pow(rad[i], 1.5)
        sd[i] = Math.random()
      }
    }

    const resize = () => {
      const r = root.getBoundingClientRect()
      W = Math.max(1, r.width); H = Math.max(1, r.height)
      dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 1.5 : 2) * scale
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
      hy = horizonOf(W, H); R = radiusOf(W, H); cx = W / 2
      const want = countFor(W, particles)
      if (want !== N) seed()
    }

    const addRipple = (x: number, y: number, t: number, a: number) => {
      rip[slot * 4] = x; rip[slot * 4 + 1] = y; rip[slot * 4 + 2] = t; rip[slot * 4 + 3] = a
      slot = (slot + 1) % 8
    }

    const stepParticles = (t: number, dt: number) => {
      const k = Math.exp(-dt * 7)
      for (let i = 0; i < N; i++) {
        ang[i] -= om[i] * dt
        const wob = 1 + Math.sin(sd[i] * 40 + t * 0.5) * 0.012
        const a = ang[i], rr = rad[i] * R * wob
        const bx = cx + rr * Math.cos(a), by = hy - rr * Math.sin(a)
        let ox = off[i * 2], oy = off[i * 2 + 1], vx = vel[i * 2], vy = vel[i * 2 + 1]
        if (ptr.in) {
          const dx = bx + ox - ptr.x, dy = by + oy - ptr.y
          const d2 = dx * dx + dy * dy, reach = 190
          if (d2 < reach * reach && d2 > 1) {
            const d = Math.sqrt(d2), f = Math.pow(1 - d / reach, 2) * 1500 * dt
            vx += (dx / d) * f + (-dy / d) * f * 0.35
            vy += (dy / d) * f + (dx / d) * f * 0.35
          }
        }
        vx += -ox * 5 * dt; vy += -oy * 5 * dt
        vx *= k; vy *= k
        ox += vx * dt; oy += vy * dt
        off[i * 2] = ox; off[i * 2 + 1] = oy; vel[i * 2] = vx; vel[i * 2 + 1] = vy
        const x = bx + ox, y = by + oy
        const above = Math.min(1, Math.max(0, (hy - y) / (0.07 * R)))
        const dc = Math.hypot(x - cx, y - hy) / R
        const outside = Math.min(1, Math.max(0, (dc - 0.92) / 0.1))
                const j = i * 4
        data[j] = x; data[j + 1] = y
        data[j + 2] = 1.6 + sd[i] * 2.6
        data[j + 3] = (0.45 + 0.55 * sd[i]) * above * outside
      }
    }

    const draw = (t: number, intro: number) => {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.disable(gl.BLEND)
      gl.useProgram(sceneProg)
      gl.bindVertexArray(sceneVao)
      gl.uniform2f(su.css, W, H); gl.uniform1f(su.dpr, dpr); gl.uniform1f(su.t, t)
      gl.uniform1f(su.hy, hy); gl.uniform1f(su.r, R); gl.uniform1f(su.cx, cx); gl.uniform1f(su.inn, intro)
      gl.uniform4fv(su.rip, rip)
      gl.uniform1i(su.tx, 0)
      gl.uniform1f(su.tw, nameWidthOf(W, H)); gl.uniform1f(su.ty, hy + 0.3 * (H - hy))
      gl.drawArrays(gl.TRIANGLES, 0, 3)

      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
      gl.useProgram(partProg)
      gl.bindVertexArray(partVao)
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW)
      gl.uniform2f(pu.css, W, H); gl.uniform1f(pu.dpr, dpr); gl.uniform1f(pu.hy, hy); gl.uniform1f(pu.t, t); gl.uniform1f(pu.r, R)
      gl.uniform1f(pu.flip, 0)
      gl.drawArrays(gl.POINTS, 0, N)
      gl.uniform1f(pu.flip, 1)
      gl.drawArrays(gl.POINTS, 0, N)
      gl.bindVertexArray(null)
    }

    resize()
    seed()

    if (reduced) {
      // One finished frame: ring lit, dust placed, water still.
      stepParticles(7.5, 0.016)
      draw(7.5, 1)
      const ro = new ResizeObserver(() => { resize(); stepParticles(7.5, 0.016); draw(7.5, 1) })
      ro.observe(root)
      return () => ro.disconnect()
    }

    let raf = 0, visible = true
    const t0 = performance.now()
    let last = t0, nextAmb = 1.4, slow = 0, frames = 0
    const frame = (now: number) => {
      raf = 0
      const t = (now - t0) / 1000
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      frames++; if (dt > 0.026) slow++
      if (frames === 90) {
        if (slow > 45 && scale > 0.55) { scale *= 0.78; resize() }
        frames = 0; slow = 0
      }
      if (t > nextAmb) {
        addRipple(W * (0.2 + Math.random() * 0.6), hy + (H - hy) * (0.3 + Math.random() * 0.5), t, 0.5)
        nextAmb = t + 2.4 + Math.random() * 2
      }
      stepParticles(t, dt)
      draw(t, Math.min(1, t / 2.6) ** 2 * (3 - 2 * Math.min(1, t / 2.6)))
      if (visible) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame) }
    })
    io.observe(root)
    const ro = new ResizeObserver(resize)
    ro.observe(root)

    const local = (e: PointerEvent) => {
      const r = root.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top] as const
    }
    const onMove = (e: PointerEvent) => {
      const [x, y] = local(e)
      ptr.x = x; ptr.y = y; ptr.in = true
      const now = performance.now()
      if (now - ptr.lt > 90 && Math.hypot(x - ptr.lx, y - ptr.ly) > 14) {
        const t = (now - t0) / 1000
        if (y > hy) addRipple(x, y, t, 0.6)
        else addRipple(x, hy + (H - hy) * 0.28, t, 0.3)
        ptr.lx = x; ptr.ly = y; ptr.lt = now
      }
    }
    const onLeave = () => { ptr.in = false }
    const onDown = (e: PointerEvent) => {
      const [x, y] = local(e)
      addRipple(x, Math.max(y, hy + (H - hy) * 0.15), (performance.now() - t0) / 1000, 1.5)
    }
    if (interactive) {
      root.addEventListener("pointermove", onMove)
      root.addEventListener("pointerleave", onLeave)
      root.addEventListener("pointerdown", onDown)
    }
    const onLost = (e: Event) => { e.preventDefault(); setFailed(true) }
    canvas.addEventListener("webglcontextlost", onLost)

    return () => {
      if (raf) cancelAnimationFrame(raf)
      io.disconnect(); ro.disconnect()
      root.removeEventListener("pointermove", onMove)
      root.removeEventListener("pointerleave", onLeave)
      root.removeEventListener("pointerdown", onDown)
      canvas.removeEventListener("webglcontextlost", onLost)
    }
  }, [reduced, particles, interactive, headline])

  return (
    <section
      ref={rootRef}
      className={"ehh-root " + className}
      style={
        {
          height,
          backgroundColor: "#020203",
          color: "#f6f6f4",
          "--ehh-gutter": "clamp(20px,4cqw,56px)",
        } as React.CSSProperties
      }
      aria-label="Introduction"
    >
      <style>{EHH_CSS}</style>
      {failed ? (
        <div
          aria-hidden="true"
          className="ehh-fallback"
          style={{
            background:
              "linear-gradient(to bottom, transparent 57.5%, #0b0b0d 57.5%, #000 100%)," +
              "radial-gradient(ellipse 27% 40% at 50% 57.5%, #0b0b0d 93%, #fff 97%, rgba(255,255,255,.35) 106%, transparent 122%)",
          }}
        />
      ) : (
        <canvas ref={canvasRef} aria-hidden="true" className="ehh-canvas" style={{ maxWidth: "none" }} />
      )}
      <h1 className="ehh-sr">{headline}</h1>
      <div className="ehh-copy">
        <div className="ehh-row">
          <a className="ehh-cta" href={ctaHref} style={{ backgroundColor: "#f6f6f4", color: "#050506" }}>
            {ctaLabel}
          </a>
          <p className="ehh-tag">{tagline}</p>
        </div>
      </div>
    </section>
  )
}
