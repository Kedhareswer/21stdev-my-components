"use client"

import * as React from "react"

/**
 * Water Lettering Footer: a closing footer over a calm sea, with your name
 * written in water above it. The first letter drips. Drag through the name and
 * the water tears off, falls, makes waves, and the letters fill up again.
 */

export type WaterLetteringFooterLink = { label: string; href: string }
export type WaterLetteringFooterColumn = { title: string; links: WaterLetteringFooterLink[] }

export type WaterLetteringFooterColors = {
  /** The sky from the top down to the waterline. */
  top: string
  upper: string
  lower: string
  horizon: string
  sun: string
  /** The water of the letters, and the bottom of the sea. */
  water: string
  deep: string
}

export type WaterLetteringFooterProps = {
  /** The name written in water. Capitals; up to 7 letters stay clear on a phone. */
  word?: string
  /** Large closing line. Each entry is one line. */
  headline?: string[]
  cta?: WaterLetteringFooterLink
  columns?: WaterLetteringFooterColumn[]
  /** Name after the copyright sign. */
  owner?: string
  topLabel?: string
  topHref?: string
  /** Hex colours. Leave out the ones you want to keep. */
  colors?: { [part in keyof WaterLetteringFooterColors]?: string }
  /** Any CSS length. */
  height?: number | string
  className?: string
  style?: React.CSSProperties
}

type Look = { word: string; colors: WaterLetteringFooterColors }

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&family=Rock+Salt&display=swap"
const FACES = ['80px "Rock Salt"', '500 60px "Instrument Sans"']

/* ------------------------------------------------------------ shaders */

const FULL_V = `#version 300 es
in vec2 p;
out vec2 u;
void main() { u = p * .5 + .5; gl_Position = vec4(p, 0, 1); }`

const DROP_V = `#version 300 es
in vec4 p;
uniform vec2 R;
uniform float Q;
out float A;
void main() {
  A = p.w;
  gl_PointSize = p.z * 6. * Q;
  gl_Position = vec4(p.x / R.x * 2. - 1., 1. - p.y / R.y * 2., 0, 1);
}`

const DROP_F = `#version 300 es
precision mediump float;
in float A;
out vec4 o;
void main() {
  vec2 q = (gl_PointCoord - .5) * 6.;
  float g = exp(-dot(q, q) * .5) - .0111;
  if (g <= 0.) discard;
  o = vec4(g * A, 0, 0, 1);
}`

const BLUR_F = `#version 300 es
precision mediump float;
in vec2 u;
uniform sampler2D T;
uniform vec2 D;
out vec4 o;
void main() {
  o = texture(T, u) * .1964
    + (texture(T, u + D * 1.41) + texture(T, u - D * 1.41)) * .2969
    + (texture(T, u + D * 3.29) + texture(T, u - D * 3.29)) * .0945
    + (texture(T, u + D * 5.18) + texture(T, u - D * 5.18)) * .0104;
}`

const POOL_F = `#version 300 es
precision highp float;
in vec2 u;
uniform sampler2D W;
uniform vec2 R;
uniform float L;
out vec4 o;
void main() {
  float y = (1. - u.y) * R.y;
  o = vec4(smoothstep(-6., 6., y - L - texture(W, vec2(u.x, .5)).r), 0, 0, 1);
}`

const HALF_F = `#version 300 es
precision mediump float;
in vec2 u;
uniform sampler2D T;
uniform vec2 D;
uniform float K;
out vec4 o;
void main() {
  vec4 c = (texture(T, u + D) + texture(T, u - D) + texture(T, u + vec2(D.x, -D.y)) + texture(T, u + vec2(-D.x, D.y))) * .25;
  o = vec4(max(c.rgb - K, 0.) * c.a / max(1. - K, .1), 1);
}`

// The sky down to the waterline, with the sun sitting on it.
// P: top, upper, lower, horizon, sun, water, deep.
const SKY = `
uniform vec3 P[7], sun;
uniform vec2 R;
uniform float L, t;
uniform sampler2D NZ;
float soft = 1.2;
float ns(vec2 p) { return texture(NZ, p / 64.).r; }
vec3 sky(vec2 p) {
  p.y = min(p.y, L);
  float y = clamp(p.y / L, 0., 1.);
  y += (ns(vec2(p.x * .0016 + t * .006, p.y * .012)) - .5) * .16 * y;
  vec3 c = mix(P[0], P[1], smoothstep(0., .42, y));
  c = mix(c, P[2], smoothstep(.36, .76, y));
  c = mix(c, P[3], smoothstep(.7, 1.02, y));
  float d = length((p - sun.xy) * vec2(1., 1.06));
  c += P[4] * exp(-d / (sun.z * 1.9)) * .34;
  vec3 disc = mix(P[4], P[3], smoothstep(-sun.z, sun.z * 1.1, p.y - sun.y) * .55);
  return mix(c, disc, smoothstep(soft, -soft, d - sun.z));
}
`

const WATER_F = `#version 300 es
precision highp float;
in vec2 u;
uniform sampler2D F0, F1, F2;
out vec4 o;` + SKY + `
vec2 gr(sampler2D T, float e) {
  vec2 d = e / R;
  return vec2(texture(T, u + vec2(d.x, 0)).r - texture(T, u - vec2(d.x, 0)).r,
              texture(T, u - vec2(0, d.y)).r - texture(T, u + vec2(0, d.y)).r) / (2. * e);
}
void main() {
  float f = texture(F0, u).r;
  if (f < .3) { o = vec4(0); return; }
  vec2 p = vec2(u.x, 1. - u.y) * R;
  vec3 tint = P[5], deep = P[6], glow = P[4], lite = mix(vec3(1), glow, .18), c = vec3(0);
  float sea = smoothstep(L - 10., L + 14., p.y);
  float d = (f - .5) / max(length(gr(F0, 1.7)), .02), al = smoothstep(-.7, .7, d);
  float a1 = ns(p * .045 + vec2(-t * .5, t * .2)), a3 = ns(p * .11 + vec2(t * .6, -t * .3));
  float brk = smoothstep(.3, .66, a1 * .65 + a3 * .35), rim = exp(-pow((d - 1.5) / 1.25, 2.));
  if (sea < 1.) {
    float a2 = ns(p * .013 + vec2(t * .16, 3.));
    vec2 s = gr(F1, 2.5) * 17. + gr(F2, 5.) * 30. + (vec2(a1, a2) - .5) * .5;
    vec2 n = s / sqrt(1. + dot(s, s));
    float k = dot(n, vec2(-.55, -.83));
    // a drop shows the scene behind it upside down
    soft = sun.z * .8;
    vec3 b = sky(vec2(p.x - n.x * 150., L * (.98 - .62 * p.y / L) - n.y * 210.));
    c = mix(tint * mix(.26, 1.2, smoothstep(-.7, .75, k + (a2 - .5) * .9)), b, .33);
    c += mix(tint * 1.5, glow, .35) * (smoothstep(.12, 0., abs(k - .28 - (a1 - .5) * .7)) * smoothstep(.35, .7, a2) * .55
       + smoothstep(.1, 0., abs(k + .42 + (a1 - .5) * .5)) * smoothstep(.4, .7, 1. - a2) * .3);
    c += lite * exp(-pow((d - 5.5 - 3. * a2) / 1.1, 2.)) * smoothstep(.45, .7, a1) * .28;
    float hot = exp(-pow((d - 3.) / 2.4, 2.)) * smoothstep(.55, .74, a1 * .6 + a3 * .4 + max(k, 0.) * .12)
      + smoothstep(.9, .985, 1. - abs(k - .16)) * smoothstep(.68, .82, a1) * .8;
    c = mix(c, lite, clamp(rim * (.46 + .6 * brk) + hot * .95 * (1. - sea), 0., 1.));
  }
  if (sea > 0.) {
    float y = max(p.y - L, 0.), q = y / (R.y - L);
    float w = ns(vec2(p.x * .01 + t * .22, y * .075 - t * .12)), w2 = ns(vec2(p.x * .026 - t * .3, y * .16));
    soft = sun.z * .45;
    vec3 m = sky(vec2(p.x + (w - .5) * 90., L - y * 1.5 - 8. - (w2 - .5) * 60.));
    vec3 z = mix(m * .62 + tint * .18, deep, smoothstep(0., .62, q));
    float path = exp(-pow((p.x - sun.x) / (sun.z * (.55 + q * 1.5)), 2.));
    z += glow * path * smoothstep(.52, .72, w * .5 + w2 * .5) * (1. - smoothstep(.1, .75, q)) * .85;
    z = mix(z, lite, rim * (.3 + .6 * brk) * .9);
    c = mix(c, z, sea);
    al *= mix(1., mix(.55, 1., smoothstep(0., .3, q)), sea * (1. - rim));
  }
  o = vec4(c * al, al);
}`

const SCENE_F = `#version 300 es
precision highp float;
in vec2 u;
uniform sampler2D C, B1, B2;
out vec4 o;` + SKY + `
void main() {
  vec4 w = texture(C, u);
  vec3 c = sky(vec2(u.x, 1. - u.y) * R) * (1. - w.a) + w.rgb;
  c += (texture(B1, u).rgb * .5 + texture(B2, u).rgb * .6) * .55;
  c += (texture(NZ, gl_FragCoord.xy / 256.).g - .5) * .022;
  o = vec4(c, 1);
}`

/* ------------------------------------------------------------ colour, type */

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const HAND = '"Rock Salt", "Bradley Hand", cursive'

function rgb(hex: string) {
  let h = hex.replace("#", "")
  if (h.length === 3) h = [...h].map((c) => c + c).join("")
  return [0, 2, 4].map((i) => (parseInt(h.slice(i, i + 2), 16) || 0) / 255)
}

/** Waits for the typefaces, but never for long: the piece still draws without them. */
async function typefaces(faces: string[]) {
  let link = document.querySelector('link[href="' + FONT_HREF + '"]') as HTMLLinkElement | null
  if (!link) {
    link = document.createElement("link")
    link.rel = "stylesheet"
    link.href = FONT_HREF
    document.head.append(link)
  }
  const sheet = link
  const late = new Promise((done) => setTimeout(done, 4000))
  if (!sheet.sheet) await Promise.race([late, new Promise((done) => {
    sheet.addEventListener("load", done, { once: true })
    sheet.addEventListener("error", done, { once: true })
  })])
  await Promise.race([late, Promise.all(faces.map((f) => document.fonts.load(f))).catch(() => {})])
}

/* ------------------------------------------------------------ layout */

type Word = { text: string; x: number; y: number; size: number; cap: number; drop: number; rot: number; skew: number; track: number; fat: number }

function context(w: number, h: number) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const x = c.getContext("2d", { willReadFrequently: true })!
  x.fillStyle = x.strokeStyle = "#fff"
  x.lineJoin = x.lineCap = "round"
  return x
}

/** Writes the word, first letter larger, and returns the matrix it used. */
function write(x: CanvasRenderingContext2D, w: Word) {
  x.save()
  x.translate(w.x, w.y)
  x.transform(1, Math.tan(w.rot), Math.tan(-w.skew), 1, 0, 0)
  let at = 0
  ;[...w.text].forEach((ch, i) => {
    const z = i ? w.size : w.size * w.cap
    const y = i ? 0 : w.drop * w.size
    x.font = z + "px " + HAND
    x.lineWidth = z * w.fat
    x.fillText(ch, at, y)
    x.strokeText(ch, at, y)
    at += x.measureText(ch).width + w.track * w.size
  })
  const m = x.getTransform()
  x.restore()
  return m
}

/** The box the ink fills: left, top, right, bottom. */
function inkBox(x: CanvasRenderingContext2D, w: number, h: number) {
  const d = x.getImageData(0, 0, w, h).data
  const b = [w, h, 0, 0]
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++)
      if (d[(j * w + i) * 4 + 3] > 90) {
        if (i < b[0]) b[0] = i
        if (i > b[2]) b[2] = i
        if (j < b[1]) b[1] = j
        if (j > b[3]) b[3] = j
      }
  return b[2] < b[0] ? [0, 0, 1, 1] : b
}

// A stroke that runs off the first letter, thins out and beads: x, y, radius in ems.
const TAIL = [[0, 0, 0.07], [-0.03, 0.08, 0.055], [-0.085, 0.17, 0.05], [-0.15, 0.27, 0.08], [-0.19, 0.34, 0.07], [-0.25, 0.45, 0.026], [-0.275, 0.5, 0.045], [-0.31, 0.57, 0.022], [-0.34, 0.63, 0.06]]

/** Where the first letter puts its left foot down, in ems. */
function foot(w: Word) {
  const x = context(360, 360)
  write(x, { ...w, text: [...w.text][0] || " ", x: 100, y: 200, size: 100, rot: 0, skew: 0 })
  const b = inkBox(x, 360, 360)
  const half = Math.round((b[0] + b[2]) / 2)
  const d = x.getImageData(0, 0, 360, 360).data
  for (let j = b[3]; j > b[1]; j--)
    for (let i = b[0]; i < half; i++) if (d[(j * 360 + i) * 4 + 3] > 90) return [(i - 100) / 100 + 0.05, (j - 200) / 100 - 0.08]
  return [0, 0]
}

function drawTail(x: CanvasRenderingContext2D, w: Word, m: DOMMatrix, from: number[]) {
  const q = TAIL.map(([a, b, r]) => {
    const v = m.transformPoint(new DOMPoint((from[0] + a) * w.size, (from[1] + b) * w.size))
    return [v.x, v.y, r * w.size]
  })
  const run: number[][] = []
  for (let i = 0; i < q.length - 1; i++) {
    const a = q[Math.max(0, i - 1)], b = q[i], c = q[i + 1], e = q[Math.min(q.length - 1, i + 2)]
    for (let k = 0; k < 24; k++) {
      const f = k / 24
      run.push([0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * f * f * f)))
    }
  }
  run.push(q[q.length - 1])
  for (const [a, b, r] of run) {
    x.beginPath()
    x.arc(a, b, Math.max(1.6, r), 0, 7)
    x.fill()
  }
  return run
}

/** Sizes the word to a frame and puts it there. `v` is 0 for the top, 1 for the bottom. */
function fitWord(w: Word, fx: number, fy: number, fw: number, fh: number, v: number) {
  const cw = 300 + [...w.text].length * 90
  const x = context(cw, 420)
  const probe = { ...w, x: 150, y: 200, size: 50 }
  const m = write(x, probe)
  const from = foot(w)
  drawTail(x, probe, m, from)
  const b = inkBox(x, cw, 420)
  const k = Math.min(fw / (b[2] - b[0]), Math.max(fh, 40) / (b[3] - b[1]))
  w.size = 50 * k
  w.x = fx + (fw - (b[2] - b[0]) * k) / 2 + (150 - b[0]) * k
  w.y = fy + (fh - (b[3] - b[1]) * k) * v + (200 - b[1]) * k
  return from
}

const gutter = (W: number) => clamp(W * 0.04, 20, 64)

type Plan = { word: Word; from: number[]; sea: number; sun: number[] }

/** `head` is where the text above the word ends. */
function plan(look: Look, W: number, H: number, head: number): Plan {
  const g = gutter(W)
  const sea = H - Math.round(Math.max(88, H * 0.13))
  const y = head + (W < 760 ? 20 : H * 0.012)
  const word: Word = { text: look.word || " ", x: 0, y: 0, size: 100, cap: 1.35, drop: 0.1, rot: -0.06, skew: 0.2, track: 0, fat: 0.04 }
  const from = fitWord(word, g + W * 0.02, y, W - 2 * g - W * 0.04, sea - y - H * 0.045, W < 760 ? 0.45 : 0.7)
  return { word, from, sea, sun: [W * 0.62, sea - 4, Math.min(W * 0.1, H * 0.17)] }
}

/* ------------------------------------------------------------ the still picture */

/** Used where WebGL2 is missing or has been taken away. */
function drawStill(canvas: HTMLCanvasElement, look: Look, edge: () => number) {
  const W = canvas.clientWidth
  const H = canvas.clientHeight
  const x = canvas.getContext("2d")
  if (!W || !H || !x) return
  const D = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = W * D
  canvas.height = H * D
  x.scale(D, D)
  const p = plan(look, W, H, edge())
  const ink = context(W * D, H * D)
  ink.scale(D, D)
  const P = look.colors
  const air = x.createLinearGradient(0, 0, 0, p.sea)
  ;[P.top, P.upper, P.lower, P.horizon].forEach((v, i) => air.addColorStop([0, 0.4, 0.74, 1][i], v))
  x.fillStyle = air
  x.fillRect(0, 0, W, p.sea)
  x.fillStyle = P.sun
  x.beginPath()
  x.arc(p.sun[0], p.sun[1], p.sun[2], 0, 7)
  x.fill()
  const water = x.createLinearGradient(0, p.sea, 0, H)
  water.addColorStop(0, P.lower)
  water.addColorStop(0.7, P.deep)
  x.fillStyle = water
  x.fillRect(0, p.sea, W, H - p.sea)
  x.fillStyle = "rgba(255,255,255,.7)"
  x.fillRect(0, p.sea - 1, W, 1.5)
  const m = write(ink, p.word)
  ink.save()
  ink.setTransform(1, 0, 0, 1, 0, 0)
  drawTail(ink, p.word, m, p.from)
  ink.restore()
  const rim = context(W * D, H * D)
  rim.drawImage(ink.canvas, 0, 0)
  rim.globalCompositeOperation = "source-in"
  rim.fillStyle = "rgba(255,255,255,.9)"
  rim.fillRect(0, 0, W * D, H * D)
  for (let k = 0; k < 12; k++) x.drawImage(rim.canvas, Math.cos(k * 0.5236) * 1.5, Math.sin(k * 0.5236) * 1.5, W, H)
  const body = ink.createLinearGradient(0, p.sea * 0.3, 0, p.sea)
  body.addColorStop(0, P.upper)
  body.addColorStop(1, P.water)
  ink.globalCompositeOperation = "source-in"
  ink.fillStyle = body
  ink.fillRect(0, 0, W, H)
  x.drawImage(ink.canvas, 0, 0, W, H)
}

/* ------------------------------------------------------------ the water */

const CELL = 10
const NEAR = 11
const FIELD = 0.62
const STEP = 1 / 60
// what a particle is doing
const HELD = 0
const LOOSE = 1
const GONE = 2
const WAITING = 3

type Target = { t: WebGLTexture; b: WebGLFramebuffer; w: number; h: number }
type Program = { p: WebGLProgram; u: { [name: string]: WebGLUniformLocation | null } }

/**
 * The word is a few thousand particles that each remember where they belong.
 * A drag moves them; past a point they let go, clump, and later find their way
 * back. They are splatted into a soft field whose edge is the water surface.
 * Returns null where WebGL2 cannot draw to float textures.
 */
function pour(canvas: HTMLCanvasElement, root: HTMLElement, look: Look, edge: () => number, calm: boolean, lost: () => void) {
  const ctx = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" })
  if (!ctx) return null
  const gl = ctx
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return null
  const off = new AbortController()
  const on = { signal: off.signal }

  const shader = (kind: number, text: string) => {
    const s = gl.createShader(kind)!
    gl.shaderSource(s, text)
    gl.compileShader(s)
    return s
  }
  let broken = false
  const program = (v: string, f: string): Program => {
    const p = gl.createProgram()!
    gl.attachShader(p, shader(gl.VERTEX_SHADER, v))
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, f))
    gl.bindAttribLocation(p, 0, "p")
    gl.linkProgram(p)
    const u: Program["u"] = {}
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) broken = true
    else
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
        const n = gl.getActiveUniform(p, i)!.name.replace("[0]", "")
        u[n] = gl.getUniformLocation(p, n)
      }
    return { p, u }
  }
  const dropP = program(DROP_V, DROP_F)
  const blurP = program(FULL_V, BLUR_F)
  const poolP = program(FULL_V, POOL_F)
  const halfP = program(FULL_V, HALF_F)
  const waterP = program(FULL_V, WATER_F)
  const sceneP = program(FULL_V, SCENE_F)
  if (broken) return null

  const quad = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const points = gl.createBuffer()
  gl.enableVertexAttribArray(0)

  const smooth = (t: WebGLTexture | null, wrap: number = gl.CLAMP_TO_EDGE) => {
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
  }
  const target = (tw: number, th: number, field = false): Target => {
    const w = Math.max(1, Math.round(tw)), h = Math.max(1, Math.round(th))
    const t = gl.createTexture()!
    smooth(t)
    if (field) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.HALF_FLOAT, null)
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    const b = gl.createFramebuffer()!
    gl.bindFramebuffer(gl.FRAMEBUFFER, b)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
    return { t, b, w, h }
  }

  // One small tile of noise does the work of per-pixel noise: soft in red, fine in green.
  const noise = gl.createTexture()
  {
    const n = 256
    const g = Float32Array.from({ length: 4096 }, Math.random)
    const d = new Uint8Array(n * n * 4)
    const ease = (v: number) => v * v * (3 - 2 * v)
    const pick = (a: number, b: number) => g[(b & 63) * 64 + (a & 63)]
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = x >> 2, j = y >> 2, f = ease(x / 4 - i), h = ease(y / 4 - j), k = (y * n + x) * 4
        d[k] = 255 * ((pick(i, j) * (1 - f) + pick(i + 1, j) * f) * (1 - h) + (pick(i, j + 1) * (1 - f) + pick(i + 1, j + 1) * f) * h)
        d[k + 1] = Math.random() * 256
        d[k + 3] = 255
      }
    smooth(noise, gl.REPEAT)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d)
  }
  const waveT = gl.createTexture()
  const hue = new Float32Array([look.colors.top, look.colors.upper, look.colors.lower, look.colors.horizon, look.colors.sun, look.colors.water, look.colors.deep].flatMap(rgb))
  let laid: Plan
  let L = 0
  let columns = 0
  const floats0 = new Float32Array(0)
  let wave = floats0, speed = floats0, top = floats0
  let along = floats0
  let tailWait = 1.6, tailPull = 0, tailGo = false

  let W = 0, H = 0, N = 0, scale = 1.5, time = 0, introEnds = 0
  let T: Target[] = []
  const none = new Float32Array(0)
  let X = none, Y = none, VX = none, VY = none, HX = none, HY = none, SIZE = none, AGE = none, REST = none, SWELL = none, GROW = none, RND = none, packed = none
  let state = new Uint8Array(0), homing = new Uint8Array(0)
  let link = new Int32Array(0), heads = new Int32Array(0)
  let gw = 0, gh = 0, cw = 0, ch = 0
  let mass = none, flowX = none, flowY = none

  /* ---------------------------------------------- one grid carries mass and speed */
  const deposit = () => {
    mass.fill(0)
    flowX.fill(0)
    flowY.fill(0)
    for (let i = 0; i < N; i++) {
      if (GROW[i] <= 0) continue
      const a = X[i] / CELL, b = Y[i] / CELL
      if (a < 0 || b < 0 || a >= gw - 1 || b >= gh - 1) continue
      const ix = a | 0, iy = b | 0, fx = a - ix, fy = b - iy
      const j = iy * gw + ix, k = j + gw, m = SIZE[i] * SIZE[i] * 0.00866
      const p = (1 - fx) * (1 - fy) * m, q = fx * (1 - fy) * m, r = (1 - fx) * fy * m, s = fx * fy * m
      mass[j] += p
      mass[j + 1] += q
      mass[k] += r
      mass[k + 1] += s
      const vx = VX[i], vy = VY[i]
      if (vx || vy) {
        flowX[j] += p * vx
        flowX[j + 1] += q * vx
        flowX[k] += r * vx
        flowX[k + 1] += s * vx
        flowY[j] += p * vy
        flowY[j + 1] += q * vy
        flowY[k] += r * vy
        flowY[k + 1] += s * vy
      }
    }
    for (let j = 0; j < mass.length; j++)
      if (mass[j] > 1e-5) {
        flowX[j] /= mass[j]
        flowY[j] /= mass[j]
      }
  }
  const read = (g: Float32Array, x: number, y: number) => {
    const a = x / CELL, b = y / CELL
    if (a < 0 || b < 0 || a >= gw - 1 || b >= gh - 1) return 0
    const ix = a | 0, iy = b | 0, fx = a - ix, fy = b - iy, j = iy * gw + ix
    return (g[j] * (1 - fx) + g[j + 1] * fx) * (1 - fy) + (g[j + gw] * (1 - fx) + g[j + gw + 1] * fx) * fy
  }

  /* ---------------------------------------------- filling the word with particles */
  const build = () => {
    laid = plan(look, W, H, edge())
    const x = context(W, H)
    const out: number[][] = []
    const sample = (s: number) => {
      const d = x.getImageData(0, 0, W, H).data
      let row = 0
      for (let y = s; y < H; y += s * 0.866, row++)
        for (let a = row & 1 ? s * 0.5 : 0; a < W; a += s) if (d[((y | 0) * W + (a | 0)) * 4 + 3] > 120) out.push([a, y, s, -1])
      x.clearRect(0, 0, W, H)
    }
    const m = write(x, laid.word)
    const grain = clamp(laid.word.size * 0.034, 2.6, 5.4)
    reach = clamp(laid.word.size * 0.36, 26, 54)
    burst = clamp(laid.word.size * 0.6, 44, 95)
    sample(grain)
    L = laid.sea
    const run = drawTail(x, laid.word, m, laid.from)
    const first = out.length
    sample(Math.max(2.4, grain * 0.72))
    for (let i = first; i < out.length; i++) {
      let near = 1e9
      run.forEach((r, j) => {
        const d = (r[0] - out[i][0]) ** 2 + (r[1] - out[i][1]) ** 2
        if (d < near) {
          near = d
          out[i][3] = j / run.length
        }
      })
    }
    N = out.length
    const floats = () => new Float32Array(N)
    X = floats(); Y = floats(); VX = floats(); VY = floats(); HX = floats(); HY = floats()
    SIZE = floats(); AGE = floats(); REST = floats(); RND = floats().map(Math.random)
    SWELL = floats().fill(1)
    GROW = floats().fill(1)
    packed = new Float32Array(N * 4)
    state = new Uint8Array(N)
    homing = new Uint8Array(N)
    link = new Int32Array(N)
    out.forEach(([a, b, s], i) => {
      X[i] = HX[i] = a
      Y[i] = HY[i] = b
      SIZE[i] = s
    })
    gw = ((W / CELL) | 0) + 3
    gh = ((H / CELL) | 0) + 3
    mass = new Float32Array(gw * gh)
    flowX = new Float32Array(gw * gh)
    flowY = new Float32Array(gw * gh)
    cw = ((W / NEAR) | 0) + 20
    ch = ((H / NEAR) | 0) + 20
    heads = new Int32Array(cw * ch)
    deposit()
    for (let i = 0; i < N; i++) REST[i] = read(mass, X[i], Y[i])
    along = Float32Array.from(out, (o) => o[3])
    columns = Math.ceil(W / 4) + 1
    wave = new Float32Array(columns)
    speed = new Float32Array(columns)
    top = new Float32Array(columns)
    swell()
  }

  /* ---------------------------------------------- the sea is a row of springs */
  const swell = () => {
    for (let j = 0; j < columns; j++) top[j] = 26 * Math.tanh(wave[j] / 30) + Math.sin(j * 0.031 + time * 0.9) * 2.4 + Math.sin(j * 0.074 - time * 1.35) * 1.4
  }
  const splash = (x: number, power: number) => {
    for (let k = -16; k <= 16; k++) {
      const q = Math.round(x / 4 + k)
      if (q >= 0 && q < columns) speed[q] = clamp(speed[q] + power * (Math.exp((-k * k) / 20) - 0.45 * Math.exp((-k * k) / 90)) * 0.8, -260, 260)
    }
  }
  const roll = (dt: number) => {
    const h = dt / 2
    for (let k = 0; k < 2; k++) {
      for (let j = 0; j < columns; j++) {
        const a = j ? j - 1 : 0, b = j < columns - 1 ? j + 1 : j
        speed[j] += ((wave[a] + wave[b] - 2 * wave[j]) * 687 - wave[j] * 9 - speed[j] * 0.9 + (speed[a] + speed[b] - 2 * speed[j]) * 14) * h
      }
      for (let j = 0; j < columns; j++) wave[j] += speed[j] * h
    }
    swell()
  }

  /* ---------------------------------------------- one step of time */
  const hand = { x: 0, y: 0, tx: 0, ty: 0, on: false }
  // both shrink with the lettering, so a small word is not wiped out by one touch
  let reach = 54
  let burst = 95
  const sink = (i: number) => {
    homing[i] = 0
    state[i] = GONE
    AGE[i] = -(0.35 + RND[i] * 1.1)
    GROW[i] = 0
    X[i] = HX[i]
    Y[i] = HY[i]
    VX[i] = VY[i] = 0
  }
  const release = (i: number) => {
    state[i] = LOOSE
    AGE[i] = 0
  }
  /** Loose water: neighbours pull together and even out their speed, so it beads. */
  const clump = (dt: number) => {
    heads.fill(-1)
    for (let i = 0; i < N; i++) {
      if (state[i] !== LOOSE) continue
      const a = ((X[i] / NEAR) | 0) + 8, b = ((Y[i] / NEAR) | 0) + 8
      if (a < 1 || b < 1 || a >= cw - 1 || b >= ch - 1) continue
      for (let q = -1; q <= 1; q++)
        for (let r = -1; r <= 1; r++) {
          let left = 14
          for (let j = heads[(b + r) * cw + a + q]; j >= 0 && left--; j = link[j]) {
            const dx = X[j] - X[i], dy = Y[j] - Y[i], d2 = dx * dx + dy * dy
            if (d2 > NEAR * NEAR) continue
            const d = Math.sqrt(d2) || 0.01, rest = (SIZE[i] + SIZE[j]) * 0.42
            const f = ((d < rest ? (d - rest) * 620 : (d - rest) * 130 * (1 - d / NEAR)) * dt) / d
            const v = (1 - d / NEAR) * Math.min(0.45, 9 * dt)
            const ux = dx * f + (VX[j] - VX[i]) * v, uy = dy * f + (VY[j] - VY[i]) * v
            VX[i] += ux
            VY[i] += uy
            VX[j] -= ux
            VY[j] -= uy
          }
        }
      const k = b * cw + a
      link[i] = heads[k]
      heads[k] = i
    }
  }

  const step = (dt: number) => {
    time += dt
    const lag = 1 - Math.pow(0.65, dt * 90)
    let cx = ((hand.tx - hand.x) / dt) * lag, cy = ((hand.ty - hand.y) / dt) * lag
    hand.x += (hand.tx - hand.x) * lag
    hand.y += (hand.ty - hand.y) * lag
    const pace = Math.hypot(cx, cy)
    if (pace > 1300) {
      cx *= 1300 / pace
      cy *= 1300 / pace
    }
    const pushing = hand.on && pace > 18
    deposit()
    tailWait -= dt
    if (tailWait < 0) {
      tailPull += dt / 1.15
      if (tailPull >= 1) {
        tailPull = 0
        tailWait = 2.6 + Math.random() * 3.4
        tailGo = true
      }
    }
    clump(dt)
    const share = Math.min(1, 10 * dt), push = Math.min(1, 52 * dt)
    for (let i = 0; i < N; i++) {
      AGE[i] += dt
      if (state[i] === GONE) {
        if (AGE[i] <= 0) continue
        state[i] = HELD
        GROW[i] = 0.02
      }
      if (state[i] === WAITING) {
        if (AGE[i] <= 0) continue
        state[i] = HELD
        GROW[i] = 0.3
        X[i] = HX[i] - 120 - RND[i] * 70
        Y[i] = HY[i] + (((RND[i] * 7) % 1) - 0.5) * 60 - 30
        VX[i] = 900 + RND[i] * 500
        VY[i] = (((RND[i] * 13) % 1) - 0.5) * 300
      }
      if (GROW[i] < 1) GROW[i] = Math.min(1, GROW[i] + dt * (state[i] ? 9 : GROW[i] * 3.2 + 0.5))
      const x = X[i], y = Y[i]
      let near = false
      if (pushing) {
        const dx = x - hand.x, dy = y - hand.y, d2 = (dx * dx + dy * dy) / (reach * reach)
        if (d2 < 4) {
          near = true
          const w = Math.exp(-d2 * 1.5) * push
          VX[i] += (cx - VX[i]) * w
          VY[i] += (cy - VY[i]) * w
        }
      }
      if (state[i] === LOOSE) {
        VY[i] += 1500 * dt
        VX[i] *= 1 - 0.35 * dt
        const sea = L + top[clamp((x / 4) | 0, 0, columns - 1)]
        if (y > sea + 3 && VY[i] > 0) {
          splash(x, Math.min(26, VY[i] * 0.022 * (SIZE[i] / 3)))
          if (!homing[i] && RND[i] < 0.3 && VY[i] > 240) {
            homing[i] = 1
            Y[i] = sea - 2
            VX[i] = (((RND[i] * 17) % 1) - 0.5) * 230
            VY[i] *= -(0.24 + RND[i] * 0.7)
          } else sink(i)
          continue
        }
        if (x < -60 || x > W + 60) {
          sink(i)
          continue
        }
      } else {
        let hx = HX[i], hy = HY[i]
        const ph = hx * 0.011 + hy * 0.006 - time * 1.5
        hx += Math.sin(ph) * 1.1
        hy += Math.cos(ph * 1.13) * 1.9
        if (along[i] >= 0) {
          hx += Math.sin(time * 1.1) * Math.max(0, (along[i] - 0.45) / 0.55) * 2.2
          if (tailPull) hy += tailPull * tailPull * 30 * clamp((along[i] - 0.66) / 0.2, 0, 1)
          if (tailGo && along[i] > 0.78) {
            release(i)
            continue
          }
        }
        let ex = hx - x, ey = hy - y
        const far = ex * ex + ey * ey
        // water at rest needs no physics
        if (!near && far < 1.4 && VX[i] * VX[i] + VY[i] * VY[i] < 90) {
          X[i] = x + ex * 0.2
          Y[i] = y + ey * 0.2
          VX[i] = VY[i] = 0
          continue
        }
        VX[i] += (ex * 70 - VX[i] * 5.4) * dt
        VY[i] += (ey * 70 - VY[i] * 5.4) * dt
        VX[i] += (read(flowX, x, y) - VX[i]) * share
        VY[i] += (read(flowY, x, y) - VY[i]) * share
        const hold = 66 * (0.6 + RND[i] * 0.8)
        if (far > hold * hold && time > introEnds) release(i)
      }
      X[i] += VX[i] * dt
      Y[i] += VY[i] * dt
    }
    tailGo = false
    if (pushing && Math.abs(hand.y - L) < 56) {
      const w = 1 - Math.abs(hand.y - L) / 56
      for (let k = -14; k <= 14; k++) {
        const q = Math.round(hand.x / 4 + k)
        if (q >= 0 && q < columns) speed[q] += (cy * 0.5 + Math.sign(cx * k) * Math.abs(cx) * 0.22) * w * Math.exp((-k * k) / 40) * dt * 9
      }
    }
    roll(dt)
  }

  /** A tap knocks a hole with an uneven edge. */
  const tap = (x: number, y: number) => {
    const turn = Math.random() * 6.3
    for (let i = 0; i < N; i++) {
      if (state[i] > LOOSE) continue
      const dx = X[i] - x, dy = Y[i] - y, d = Math.hypot(dx, dy) || 1
      if (d >= burst) continue
      const an = Math.atan2(dy, dx), lobe = 0.5 + 0.5 * Math.sin(an * 3 + turn) * Math.cos(an * 5 - turn * 2)
      const f = Math.pow(1 - d / burst, 1.4) * (0.35 + lobe), q = 0.25 + ((RND[i] * 31) % 1) * 1.15
      VX[i] += (dx / d) * f * 900 * q
      VY[i] += ((dy / d) * 760 - 560) * f * q
      if (f > 0.36 && RND[i] < 0.75) release(i)
    }
    if (y > L - 60) splash(x, 300)
  }

  /* ---------------------------------------------- drawing */
  const bind = (p: Program, to: Target | null) => {
    gl.useProgram(p.p)
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.b : null)
    gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height)
  }
  const use = (p: Program, name: string, unit: number, t: WebGLTexture | null) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.uniform1i(p.u[name], unit)
  }
  const fill = () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, quad)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const blur = (from: Target, a: Target, b: Target, r: number) => {
    bind(blurP, b)
    use(blurP, "T", 0, from.t)
    gl.uniform2f(blurP.u.D, r / a.w, 0)
    fill()
    bind(blurP, a)
    use(blurP, "T", 0, b.t)
    gl.uniform2f(blurP.u.D, 0, r / a.h)
    fill()
  }
  const light = (p: Program) => {
    gl.uniform3fv(p.u.P, hue)
    gl.uniform3f(p.u.sun, laid.sun[0], laid.sun[1], laid.sun[2])
    gl.uniform2f(p.u.R, W, H)
    gl.uniform1f(p.u.L, L)
    gl.uniform1f(p.u.t, time)
  }
  const draw = () => {
    let n = 0
    for (let i = 0; i < N; i++) {
      const g = GROW[i]
      if (g <= 0) continue
      // spread-out water is drawn fuller, so it stays in one piece
      let z = 1
      if (state[i] || VX[i] || VY[i] || g < 1 || SWELL[i] > 1.02) z = clamp((REST[i] * (state[i] ? 1.6 : 1)) / (read(mass, X[i], Y[i]) || 0.05), 1, 4.6)
      SWELL[i] += (z - SWELL[i]) * 0.35
      const j = n++ * 4
      packed[j] = X[i]
      packed[j + 1] = Y[i]
      packed[j + 2] = SIZE[i] * 1.05 * (0.4 + 0.6 * g) * (SWELL[i] > 3 ? 1.12 : 1)
      packed[j + 3] = 0.1365 * SWELL[i] * g
    }
    const [f0, f1, f1b, f2, f2b] = T
    gl.disable(gl.BLEND)
    bind(poolP, f0)
    gl.activeTexture(gl.TEXTURE0)
    smooth(waveT)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, columns, 1, 0, gl.RED, gl.FLOAT, top)
    gl.uniform1i(poolP.u.W, 0)
    gl.uniform2f(poolP.u.R, W, H)
    gl.uniform1f(poolP.u.L, L)
    fill()
    bind(dropP, f0)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.uniform2f(dropP.u.R, W, H)
    gl.uniform1f(dropP.u.Q, FIELD)
    gl.bindBuffer(gl.ARRAY_BUFFER, points)
    gl.bufferData(gl.ARRAY_BUFFER, packed.subarray(0, n * 4), gl.DYNAMIC_DRAW)
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)
    gl.drawArrays(gl.POINTS, 0, n)
    gl.disable(gl.BLEND)
    blur(f0, f1, f1b, 1.6)
    blur(f1, f2, f2b, 1.9)
    const [, , , , , lit, half, b1, b1b, b2, b2b] = T
    bind(waterP, lit)
    use(waterP, "F0", 0, f0.t)
    use(waterP, "F1", 1, f1.t)
    use(waterP, "F2", 2, f2.t)
    use(waterP, "NZ", 3, noise)
    light(waterP)
    fill()
    let cut = 0.55
    for (const [a, b] of [[lit, half], [half, b1], [b1, b2]]) {
      bind(halfP, b)
      use(halfP, "T", 0, a.t)
      gl.uniform2f(halfP.u.D, 0.5 / b.w, 0.5 / b.h)
      gl.uniform1f(halfP.u.K, cut)
      cut = 0
      fill()
    }
    blur(b1, b1, b1b, 1)
    blur(b2, b2, b2b, 1)
    blur(b2, b2, b2b, 1.2)
    bind(sceneP, null)
    use(sceneP, "C", 0, lit.t)
    use(sceneP, "B1", 1, b1.t)
    use(sceneP, "B2", 2, b2.t)
    use(sceneP, "NZ", 3, noise)
    light(sceneP)
    fill()
  }

  /* ---------------------------------------------- size, entrance, clock */
  const allot = () => {
    const D = Math.min(window.devicePixelRatio || 1, scale)
    canvas.width = Math.round(W * D)
    canvas.height = Math.round(H * D)
    for (const a of T) {
      gl.deleteTexture(a.t)
      gl.deleteFramebuffer(a.b)
    }
    const part = (n: number, field = false) => target(W / n, H / n, field)
    T = [target(W * FIELD, H * FIELD, true), part(2.5, true), part(2.5, true), part(5, true), part(5, true)]
    T.push(target(canvas.width, canvas.height), part(2), part(4), part(4), part(9), part(9))
  }
  const size = () => {
    W = canvas.clientWidth
    H = canvas.clientHeight
    if (!W || !H) return
    scale = Math.min(scale, Math.sqrt(3.2e6 / (W * H)))
    allot()
    build()
    // hidden until it is seen, so the finished word never flashes first
    if (!calm && !begun) enter()
    draw()
  }
  const enter = () => {
    introEnds = time + 1.9
    let left = 1e9, right = -1e9
    for (let i = 0; i < N; i++) {
      left = Math.min(left, HX[i])
      right = Math.max(right, HX[i])
    }
    const wide = right - left || 1
    for (let i = 0; i < N; i++) {
      state[i] = WAITING
      GROW[i] = 0
      AGE[i] = -(0.15 + ((HX[i] - left) / wide) * 0.75 + RND[i] * 0.12)
    }
  }

  let raf = 0, last = 0, owed = 0, slow = 0, seen = false, begun = false
  const frame = (now: number) => {
    raf = 0
    const gap = now - last
    last = now
    // Never chase lost time: two steps a frame at most.
    owed = Math.min(owed + Math.min(gap, 50) / 1000, 2 * STEP)
    while (owed >= STEP - 1e-4) {
      step(STEP)
      owed -= STEP
    }
    draw()
    // Sharpness gives way before smoothness does.
    if (gap < 200) {
      slow += ((gap > 22 ? 1 : 0) - slow) * 0.03
      if (slow > 0.45 && scale > 0.75) {
        scale = Math.max(0.75, Math.min(scale, window.devicePixelRatio || 1) * 0.8)
        slow = 0
        allot()
      }
    }
    wake()
  }
  const wake = () => {
    if (raf || calm || !seen || document.hidden || !N || off.signal.aborted) return
    begun = true
    raf = requestAnimationFrame(frame)
  }

  size()
  document.addEventListener("visibilitychange", () => {
    last = performance.now()
    wake()
  }, on)
  const sight = new IntersectionObserver(([e]) => {
    // the entrance waits until there is enough on screen to watch it
    const half = e.intersectionRatio >= 0.5 || e.intersectionRect.height >= (e.rootBounds?.height ?? 1e9) * 0.5
    seen = e.isIntersecting && (begun || half)
    last = performance.now()
    if (seen) wake()
    else {
      cancelAnimationFrame(raf)
      raf = 0
    }
  }, { threshold: [0.05, 0.15, 0.25, 0.35, 0.5] })
  sight.observe(canvas)
  let later = 0
  const fit = new ResizeObserver(() => {
    clearTimeout(later)
    later = window.setTimeout(() => {
      if (canvas.clientWidth !== W || canvas.clientHeight !== H) {
        size()
        wake()
      }
    }, 120)
  })
  fit.observe(canvas)

  if (!calm) {
    const spot = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    let down = [-99, -99]
    const leave = () => {
      hand.on = false
    }
    root.addEventListener("pointermove", (e) => {
      const [a, b] = spot(e)
      if (!hand.on) {
        hand.x = a
        hand.y = b
        hand.on = true
      }
      hand.tx = a
      hand.ty = b
    }, on)
    root.addEventListener("pointerleave", leave, on)
    root.addEventListener("pointercancel", leave, on)
    root.addEventListener("pointerup", (e) => {
      if (e.pointerType === "mouse") return
      leave()
      // a finger that moved was scrolling or dragging, not tapping
      const [a, b] = spot(e)
      if (Math.hypot(a - down[0], b - down[1]) < 10) tap(a, b)
      down = [-99, -99]
    }, on)
    root.addEventListener("pointerdown", (e) => {
      if ((e.target as Element).closest("a,button")) return
      const [a, b] = spot(e)
      hand.x = hand.tx = a
      hand.y = hand.ty = b
      if (e.pointerType === "mouse") tap(a, b)
      else down = [a, b]
    }, on)
  }
  const stop = () => {
    off.abort()
    cancelAnimationFrame(raf)
    clearTimeout(later)
    sight.disconnect()
    fit.disconnect()
  }
  canvas.addEventListener("webglcontextlost", () => {
    if (off.signal.aborted) return
    stop()
    lost()
  }, on)
  return () => {
    stop()
    gl.getExtension("WEBGL_lose_context")?.loseContext()
  }
}

/** Runs the water in `bed`, and a still picture where the water cannot run. */
function begin(bed: HTMLElement, root: HTMLElement, look: Look, edge: () => number) {
  let gone = false
  let end = () => {}
  const sheet = () => {
    const c = document.createElement("canvas")
    c.setAttribute("aria-hidden", "true")
    bed.replaceChildren(c)
    return c
  }
  const still = () => {
    if (gone) return
    const c = sheet()
    const paint = () => drawStill(c, look, edge)
    const fit = new ResizeObserver(paint)
    fit.observe(c)
    end = () => fit.disconnect()
  }
  typefaces(FACES).then(() => {
    if (gone) return
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const stop = pour(sheet(), root, look, edge, calm, still)
    if (stop) end = stop
    else still()
  })
  return () => {
    gone = true
    end()
    bed.replaceChildren()
  }
}

/* ------------------------------------------------------------ component */

const COLORS: WaterLetteringFooterColors = {
  top: "#02273a",
  upper: "#04596b",
  lower: "#17a096",
  horizon: "#c9f0b8",
  sun: "#fffbe2",
  water: "#046a86",
  deep: "#01222e",
}
const HEADLINE = ["Have an idea?", "Let’s build it."]
const CTA: WaterLetteringFooterLink = { label: "Start a project", href: "mailto:kedhareswer.12110626@gmail.com" }
const COLUMNS: WaterLetteringFooterColumn[] = [
  { title: "Pages", links: [{ label: "Work", href: "#work" }, { label: "About", href: "#about" }, { label: "Contact", href: "#contact" }] },
  { title: "Elsewhere", links: [{ label: "GitHub", href: "https://github.com/Kedhareswer" }, { label: "21st.dev", href: "https://21st.dev/@kedhareswer" }, { label: "Portfolio", href: "https://kedhar.pages.dev" }] },
]

const CSS =
  '.wlf-root{position:relative;width:100%;min-height:400px;overflow:hidden;container-type:size;box-sizing:border-box;color:#fff;font:400 16px/1.4 "Instrument Sans",system-ui,sans-serif;touch-action:pan-y;-webkit-user-select:none;user-select:none}' +
  ".wlf-bed,.wlf-bed canvas{position:absolute;inset:0;width:100%;height:100%;display:block}" +
  ".wlf-bed canvas{animation:wlf-in .6s ease-out}@keyframes wlf-in{from{opacity:0}}" +
  ".wlf-head,.wlf-legal{position:absolute;left:clamp(20px,4cqw,64px);right:clamp(20px,4cqw,64px);display:flex;justify-content:space-between;pointer-events:none}" +
  ".wlf-head{top:clamp(28px,4.4cqw,64px);gap:24px 40px}" +
  ".wlf-root a{pointer-events:auto;color:#fff;text-decoration:none;border-radius:6px}" +
  ".wlf-root a:focus-visible{outline:2px solid #fff;outline-offset:4px}" +
  ".wlf-title{margin:0;font-weight:500;font-size:clamp(34px,4.3cqw,68px);line-height:1.04;letter-spacing:-.03em}" +
  ".wlf-title span{display:block}" +
  ".wlf-root a.wlf-cta{display:inline-block;margin-top:clamp(18px,2cqw,30px);padding:16px 28px;border-radius:99px;background:#fff;color:var(--wlf-deep);font-weight:600;transition:transform .25s cubic-bezier(.22,1,.36,1)}" +
  ".wlf-cta:hover{transform:translateY(-2px)}.wlf-cta:active{transform:scale(.97)}" +
  ".wlf-cols{display:flex;gap:clamp(36px,5cqw,88px)}" +
  ".wlf-cols h3{margin:0 0 6px;font-size:14px;font-weight:500;line-height:1.4;opacity:.72}" +
  ".wlf-cols ul{margin:0;padding:0;list-style:none}" +
  ".wlf-link{display:inline-block;padding:9px 0;background:linear-gradient(currentColor,currentColor) 0 calc(100% - 7px)/0 1px no-repeat;transition:background-size .35s cubic-bezier(.22,1,.36,1)}" +
  ".wlf-link:hover{background-size:100% 1px}" +
  ".wlf-legal{bottom:clamp(10px,1.4cqw,20px);align-items:center;font-size:15px}" +
  "@media (max-width:600px){.wlf-root{min-height:620px}}" +
  "@container (max-width:560px){.wlf-head{flex-direction:column}}" +
  "@container (max-height:520px) and (min-width:560px){.wlf-head{top:24px}.wlf-title{font-size:32px}.wlf-root a.wlf-cta{margin-top:14px;padding:12px 22px}.wlf-cols .wlf-link{padding:5px 0;background-position:0 calc(100% - 3px)}}" +
  "@media (prefers-reduced-motion:reduce){.wlf-bed canvas{animation:none}.wlf-root a{transition:none}.wlf-cta:hover,.wlf-cta:active{transform:none}}"

export default function WaterLetteringFooter({
  word = "KEDHAR",
  headline = HEADLINE,
  cta = CTA,
  columns = COLUMNS,
  owner = "Kedhareswer Naidu",
  topLabel = "Back to top",
  topHref = "#top",
  colors,
  height = "100svh",
  className,
  style,
}: WaterLetteringFooterProps) {
  const root = React.useRef(null as HTMLElement | null)
  const bed = React.useRef(null as HTMLDivElement | null)
  const head = React.useRef(null as HTMLDivElement | null)
  const all = { ...COLORS, ...colors }
  const key = JSON.stringify(all)

  React.useEffect(() => {
    const el = root.current
    const under = bed.current
    if (!el || !under) return
    const edge = () => (head.current ? head.current.offsetTop + head.current.offsetHeight : el.clientHeight * 0.3)
    return begin(under, el, { word, colors: JSON.parse(key) }, edge)
  }, [word, key])

  const vars = { "--wlf-deep": all.deep } as React.CSSProperties

  return (
    <footer ref={root} className={"wlf-root" + (className ? " " + className : "")} style={{ height, background: all.deep, ...vars, ...style }}>
      <style>{CSS}</style>
      <div ref={bed} className="wlf-bed" aria-hidden="true" />
      <div ref={head} className="wlf-head">
        <div>
          <h2 className="wlf-title">
            {headline.map((l, i) => (
              <span key={i}>{l + (i < headline.length - 1 ? " " : "")}</span>
            ))}
          </h2>
          <a className="wlf-cta" href={cta.href}>{cta.label}</a>
        </div>
        <nav className="wlf-cols" aria-label="Footer">
          {columns.map((c) => (
            <div key={c.title}>
              <h3>{c.title}</h3>
              <ul>
                {c.links.map((l) => (
                  <li key={l.label}><a className="wlf-link" href={l.href}>{l.label}</a></li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="wlf-legal">
        <span suppressHydrationWarning>{"© " + new Date().getFullYear() + " " + owner}</span>
        <a className="wlf-link" href={topHref}>{topLabel}</a>
      </div>
    </footer>
  )
}
