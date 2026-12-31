"use client"

import * as React from "react"

/**
 * Liquid Touch Hero: a printed headline whose last word is poured in clear
 * liquid on top of a giant fingerprint. The liquid magnifies the ridges under
 * it. Drag through the word and it smears, beads up and pulls itself together.
 */

export type LiquidTouchHeroLink = { label: string; href: string }

export type LiquidTouchHeroProps = {
  /** The printed part of the headline. */
  headline?: string
  /** The last word, poured in liquid. Capitals; up to 6 letters stay clear on a phone. */
  word?: string
  /** Name at the top left. */
  name?: string
  links?: LiquidTouchHeroLink[]
  /** One line at the bottom left. */
  line?: string
  cta?: LiquidTouchHeroLink
  /** Hex colours. Every other shade is mixed from these three. */
  paper?: string
  ink?: string
  liquid?: string
  /** Any CSS length. */
  height?: number | string
  className?: string
  style?: React.CSSProperties
}

type Look = { headline: string; word: string; paper: string; ink: string; liquid: string }

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@400;500;600;800&family=Rock+Salt&display=swap"
const SANS = '"Bricolage Grotesque", system-ui, sans-serif'
const FACES = ['80px "Rock Salt"', '800 80px "Bricolage Grotesque"', '500 16px "Bricolage Grotesque"']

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

/**
 * Clear liquid on a printed sheet, seen from above. It bends the print under
 * it, makes it darker and richer the way wet paper is, and throws a shadow.
 */
const SHEET_F = `#version 300 es
precision highp float;
in vec2 u;
uniform sampler2D F0, F1, F2, TYPE, NZ;
uniform vec2 R, core;
uniform vec3 paper[3], wet[2], ink, print;
uniform float t, pitch, tall;
out vec4 o;
float ns(vec2 p) { return texture(NZ, p / 64.).r; }
vec2 gr(sampler2D T, float e) {
  vec2 d = e / R;
  return vec2(texture(T, u + vec2(d.x, 0)).r - texture(T, u - vec2(d.x, 0)).r,
              texture(T, u - vec2(0, d.y)).r - texture(T, u + vec2(0, d.y)).r) / (2. * e);
}
// a giant fingerprint
float ridge(vec2 p) {
  vec2 q = p - core;
  q.x += sin(p.y * .009 + 1.) * 16. + sin(p.y * .021 + p.x * .006) * 7.;
  q.y += sin(p.x * .008) * 18. + sin(p.x * .019 - p.y * .007) * 6.;
  float r = length(q * vec2(mix(.72, 1., tall), q.y > 0. ? .62 : .95));
  float v = sin(r / pitch * 6.2832 + atan(q.y, q.x + .001));
  float gap = sin(p.x * .05 + p.y * .031) * sin(p.y * .043 - p.x * .027);
  return smoothstep(-.1, .35, v - smoothstep(.72, .95, gap) * 1.2);
}
float type(vec2 p) { return texture(TYPE, p / R).a; }
vec3 dry(vec2 p) {
  float k = length(p - vec2(.2, -.1) * R) / length(R), y = p.y / R.y;
  vec3 c = k < .5 ? mix(paper[0], paper[1], k * 2.) : mix(paper[1], paper[2], k * 2. - 1.);
  float a = .1 + .29 * smoothstep(.2, .36, y) * smoothstep(.88, .78, y);
  return mix(mix(c, print, ridge(p) * a), ink, type(p));
}
vec3 under(vec2 p) { return mix(mix(wet[0], wet[1], ridge(p)), ink, type(p)); }
void main() {
  vec2 p = vec2(u.x, 1. - u.y) * R;
  const vec2 l = vec2(-.6, -.8);
  vec3 c = dry(p);
  vec2 e1 = vec2(-l.x, l.y) * 9. / R, e2 = vec2(-l.x, l.y) * 20. / R;
  float shade = .62 * smoothstep(.12, .62, texture(F1, u - e1).r) + .3 * smoothstep(.05, .6, texture(F2, u - e2).r);
  c = mix(c, pow(c, vec3(1.8)) * .72, min(shade, 1.));
  float f = texture(F0, u).r;
  if (f > .25) {
    vec2 g0 = gr(F0, 1.7), g1 = gr(F1, 2.5), g2 = gr(F2, 5.);
    float d = (f - .5) / max(length(g0), .02), al = smoothstep(-.8, .8, d);
    vec2 w = vec2(ns(p * .02 + t * .12), ns(p * .02 + vec2(9., -t * .1))) - .5;
    vec2 s = g1 * 19. + g2 * 46. + w * .16;
    vec2 n = s / sqrt(1. + dot(s, s));
    float k = dot(n, l);
    // a bead is a lens: the print is pulled towards its middle and grows
    vec3 b = under(p + n * 43.);
    b *= mix(1.13, .66, smoothstep(-.75, .8, k + (ns(p * .03 + t * .15) - .5) * .25));
    b += vec3(1., .95, .82) * smoothstep(-.42, -.78, k) * .12;
    b *= 1. - .42 * exp(-pow((d - .6) / 1.5, 2.)) * smoothstep(-.5, .6, k);
    float hi = smoothstep(.5, .62, k) * smoothstep(.93, .84, k) * smoothstep(.2, .75, ns(p * .05 + vec2(t * .2, -t * .1))) * smoothstep(2., 6., d) * .82;
    float sp = exp(-pow((d - 3.2) / 1.1, 2.)) * smoothstep(.3, .75, -k) * .95;
    c = mix(c, mix(b, vec3(1.), clamp(hi + sp, 0., 1.)), al);
  }
  c += (texture(NZ, gl_FragCoord.xy / 256.).g - .5) * .02;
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
const css = (c: number[]) => "rgb(" + c.map((v) => Math.round(clamp(v, 0, 1) * 255)).join(",") + ")"

/** Every shade comes from three colours: the paper, the ink and the liquid. */
function shades(look: Look) {
  const p = rgb(look.paper)
  const l = rgb(look.liquid)
  return {
    paper: [p.map((v) => v + (1 - v) * 0.14), p, p.map((v) => Math.pow(v, 1.7) * 0.985)],
    print: p.map((v) => Math.pow(v, 3) * 0.9),
    wet: [l, l.map((v) => Math.pow(v, 1.75) * 0.98)],
    ink: rgb(look.ink),
  }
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

/** Sizes the word to a frame and puts it there. `v` is 0 for the top, 1 for the bottom. */
function fitWord(w: Word, fx: number, fy: number, fw: number, fh: number, v: number) {
  const cw = 300 + [...w.text].length * 90
  const x = context(cw, 420)
  const probe = { ...w, x: 150, y: 200, size: 50 }
  const m = write(x, probe)
  void m
  const b = inkBox(x, cw, 420)
  const k = Math.min(fw / (b[2] - b[0]), Math.max(fh, 40) / (b[3] - b[1]))
  w.size = 50 * k
  w.x = fx + (fw - (b[2] - b[0]) * k) / 2 + (150 - b[0]) * k
  w.y = fy + (fh - (b[3] - b[1]) * k) * v + (200 - b[1]) * k
  return [fx + (fw - (b[2] - b[0]) * k) / 2, fy + (fh - (b[3] - b[1]) * k) * v, (b[2] - b[0]) * k, (b[3] - b[1]) * k]
}

const gutter = (W: number) => clamp(W * 0.04, 20, 64)

type Plan = { word: Word; drops: number[][]; tall: boolean; type: (x: CanvasRenderingContext2D) => void }

/** Splits the headline into the fewest lines that let it be large. */
function setHeadline(text: string, W: number, H: number, tall: boolean) {
  const x = context(8, 8)
  x.font = "800 100px " + SANS
  // from the first letter's ink to the last letter's ink
  const wide = (s: string) => x.measureText(s).actualBoundingBoxRight + x.measureText(s).actualBoundingBoxLeft - 4.5 * (s.length - 1)
  const words = text.trim().split(/\s+/)
  let best = { z: 0, lines: [""] }
  for (let n = 1; n <= Math.min(4, words.length); n++) {
    // the narrowest measure that still gives n lines
    let lines = [text.trim()]
    const steps = words.flatMap((_, i) => words.slice(i).map((__, j) => wide(words.slice(i, i + j + 1).join(" ")))).sort((a, b) => a - b)
    for (const max of steps) {
      const out: string[] = []
      for (const s of words) {
        const joined = out.length ? out[out.length - 1] + " " + s : s
        if (out.length && wide(joined) <= max) out[out.length - 1] = joined
        else out.push(s)
      }
      if (out.length <= n && out.every((s) => wide(s) <= max + 0.01)) {
        lines = out
        break
      }
    }
    const z = Math.min(((W - 2 * gutter(W)) / Math.max(...lines.map(wide))) * 100, (H * (tall ? 0.24 : 0.2)) / (0.14 + lines.length * 0.86))
    if (z > best.z * 1.15) best = { z, lines }
  }
  return best
}

function plan(look: Look, W: number, H: number, foot: number): Plan {
  const tall = W / H < 0.95
  const g = gutter(W)
  const top = Math.max(84, H * 0.1)
  const { z, lines } = setHeadline(look.headline, W, H, tall)
  const end = top + z * (0.14 + lines.length * 0.86)
  const word: Word = { text: look.word || " ", x: 0, y: 0, size: 100, cap: 1.12, drop: 0, rot: tall ? -0.42 : -0.05, skew: 0.1, track: 0.03, fat: tall ? 0.115 : 0.09 }
  const low = foot - Math.max(22, H * 0.045)
  const box = fitWord(word, g, end + H * 0.012, W - 2 * g, low - end - H * 0.012, tall ? 0.35 : 0.4)
  // a few drops that missed, in the space under the word
  const under = box[1] + box[3]
  const room = foot - 16 - under
  const drops = room < 26 ? [] : [[0.055, 0.45, 0.08], [0.092, 0.72, 0.045], [0.28, 0.74, 0.045], [0.55, 0.6, 0.06], [0.587, 0.84, 0.034]].map(([a, b, r]) => [box[0] + box[2] * a, under + room * b, clamp(r * word.size, 3, Math.min(20, room * 0.2))])
  return {
    word, drops, tall,
    type: (x) => {
      x.font = "800 " + z + "px " + SANS
      x.fillStyle = "#fff"
      x.textBaseline = "alphabetic"
      lines.forEach((s, i) => {
        const nudge = x.measureText(s[0]).actualBoundingBoxLeft
        ;[...s].forEach((ch, j, all) => {
          const before = x.measureText(all.slice(0, j + 1).join("")).width - x.measureText(ch).width
          x.fillText(ch, g + nudge + before - j * z * 0.045, top + z * (0.78 + i * 0.86))
        })
      })
    },
  }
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
  const c = shades(look)
  const bg = x.createRadialGradient(W * 0.2, -H * 0.1, 0, W * 0.2, -H * 0.1, Math.hypot(W, H))
  c.paper.forEach((v, i) => bg.addColorStop(i / 2, css(v)))
  x.fillStyle = bg
  x.fillRect(0, 0, W, H)
  x.strokeStyle = css(c.print)
  x.globalAlpha = 0.2
  const pitch = clamp(W / 92, 11, 17)
  x.lineWidth = pitch * 0.42
  for (let r = pitch * 0.6; r < Math.hypot(W, H); r += pitch) {
    x.beginPath()
    x.ellipse(W * 0.53, H * 0.5, p.tall ? r : r * 1.35, r * 1.25, 0.05, 0, 7)
    x.stroke()
  }
  x.globalAlpha = 1
  const type = context(W * D, H * D)
  type.scale(D, D)
  p.type(type)
  type.globalCompositeOperation = "source-in"
  type.fillStyle = look.ink
  type.fillRect(0, 0, W, H)
  x.drawImage(type.canvas, 0, 0, W, H)
  write(ink, p.word)
  for (const [a, b, r] of p.drops) {
    ink.beginPath()
    ink.arc(a, b, r, 0, 7)
    ink.fill()
  }
  ink.globalCompositeOperation = "source-in"
  ink.fillStyle = look.liquid
  ink.fillRect(0, 0, W, H)
  x.shadowColor = css(c.print.map((v) => v * 0.45))
  x.shadowBlur = 14 * D
  x.shadowOffsetX = 7 * D
  x.shadowOffsetY = 9 * D
  x.drawImage(ink.canvas, 0, 0, W, H)
  x.shadowColor = "transparent"
  // the lit edge: the word less a copy of itself moved down and to the right
  const edgeLight = context(W * D, H * D)
  edgeLight.drawImage(ink.canvas, 0, 0)
  edgeLight.globalCompositeOperation = "destination-out"
  edgeLight.drawImage(ink.canvas, 2.4 * D, 2.8 * D)
  edgeLight.globalCompositeOperation = "source-in"
  edgeLight.fillStyle = "rgba(255,255,255,.75)"
  edgeLight.fillRect(0, 0, W * D, H * D)
  x.drawImage(edgeLight.canvas, 0, 0, W, H)
}

/* ------------------------------------------------------------ the water */

const CELL = 10
const NEAR = 11
const FIELD = 0.62
const STEP = 1 / 60
// what a particle is doing
const HELD = 0
const LOOSE = 1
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
  const sheetP = program(FULL_V, SHEET_F)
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
  const typeT = gl.createTexture()
  const hue = shades(look)
  let laid: Plan
  let seeds: number[][] = []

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
    void m
    for (const [a, b, r] of laid.drops) {
      x.beginPath()
      x.arc(a, b, r, 0, 7)
      x.fill()
    }
    sample(2.4)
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
    const D = Math.min(2, window.devicePixelRatio || 1)
    const type = context(Math.round(W * D), Math.round(H * D))
    type.scale(D, D)
    laid.type(type)
    smooth(typeT)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, type.canvas)
  }

  /* ---------------------------------------------- one step of time */
  const hand = { x: 0, y: 0, tx: 0, ty: 0, on: false }
  // both shrink with the lettering, so a small word is not wiped out by one touch
  let reach = 54
  let burst = 95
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
    clump(dt)
    const share = Math.min(1, 10 * dt), push = Math.min(1, 52 * dt)
    for (let i = 0; i < N; i++) {
      AGE[i] += dt
      if (state[i] === WAITING) {
        if (AGE[i] <= 0) continue
        state[i] = HELD
        // lands bunched up at the middle of its drop, then spreads
        const s = seeds[link[i]]
        GROW[i] = 0.35
        homing[i] = 1
        X[i] = s[0] + (HX[i] - s[0]) * 0.16
        Y[i] = s[1] + (HY[i] - s[1]) * 0.16
        continue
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
        const q = Math.exp(-3.6 * dt)
        VX[i] *= q
        VY[i] *= q
        if (AGE[i] > 1.3 + RND[i] * 1.1 || x < 8 || y < 8 || x > W - 8 || y > H - 8) {
          state[i] = HELD
          homing[i] = 1
        }
      } else {
        let hx = HX[i], hy = HY[i]
        let ex = hx - x, ey = hy - y
        const far = ex * ex + ey * ey
        if (homing[i]) {
          if (far < 40) homing[i] = 0
          else if (far > 1600) {
            const q = 40 / Math.sqrt(far)
            ex *= q
            ey *= q
          }
        }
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
        if (far > hold * hold && time > introEnds && !homing[i]) release(i)
      }
      X[i] += VX[i] * dt
      Y[i] += VY[i] * dt
    }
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
      VY[i] += (dy / d) * f * 760 * q
      if (f > 0.36 && RND[i] < 0.75) release(i)
    }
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
    bind(dropP, f0)
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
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
    const p = sheetP
    bind(p, null)
    use(p, "F0", 0, f0.t)
    use(p, "F1", 1, f1.t)
    use(p, "F2", 2, f2.t)
    use(p, "TYPE", 3, typeT)
    use(p, "NZ", 4, noise)
    gl.uniform2f(p.u.R, W, H)
    gl.uniform2f(p.u.core, W * (laid.tall ? 0.5 : 0.53), H * (laid.tall ? 0.46 : 0.5))
    gl.uniform3fv(p.u.paper, hue.paper.flat())
    gl.uniform3fv(p.u.wet, hue.wet.flat())
    gl.uniform3fv(p.u.ink, hue.ink)
    gl.uniform3fv(p.u.print, hue.print)
    gl.uniform1f(p.u.pitch, clamp(W / 92, 11, 17))
    gl.uniform1f(p.u.tall, laid.tall ? 1 : 0)
    gl.uniform1f(p.u.t, time)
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
    // drops land along the strokes, left to right, and spread until they join
    seeds = []
    for (let k = 0; k < 900 && seeds.length < 60; k++) {
      const i = (Math.random() * N) | 0
      if (seeds.every((s) => Math.hypot(s[0] - HX[i], s[1] - HY[i]) > wide / 15)) seeds.push([HX[i], HY[i], ((HX[i] - left) / wide) * 0.55 + Math.random() * 0.25])
    }
    for (let i = 0; i < N; i++) {
      state[i] = WAITING
      GROW[i] = 0
      let near = 1e9
      seeds.forEach((s, k) => {
        const d = Math.hypot(s[0] - HX[i], s[1] - HY[i])
        if (d < near) {
          near = d
          link[i] = k
        }
      })
      AGE[i] = -(0.15 + seeds[link[i]][2] + near * 0.0035)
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

const LINKS: LiquidTouchHeroLink[] = [
  { label: "Work", href: "#work" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
]
const CTA: LiquidTouchHeroLink = { label: "See my work", href: "#work" }

const CSS =
  '.lth-root{position:relative;width:100%;min-height:400px;overflow:hidden;container-type:size;box-sizing:border-box;font:400 16px/1.4 "Bricolage Grotesque",system-ui,sans-serif;touch-action:pan-y;-webkit-user-select:none;user-select:none}' +
  ".lth-bed,.lth-bed canvas{position:absolute;inset:0;width:100%;height:100%;display:block}" +
  ".lth-bed canvas{animation:lth-in .6s ease-out}@keyframes lth-in{from{opacity:0}}" +
  ".lth-title{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}" +
  ".lth-nav,.lth-foot{position:absolute;left:clamp(20px,4cqw,64px);right:clamp(20px,4cqw,64px);display:flex;justify-content:space-between;align-items:center;pointer-events:none}" +
  ".lth-nav{top:clamp(8px,1.6cqw,20px)}" +
  ".lth-nav ul{display:flex;gap:clamp(20px,2.6cqw,40px);margin:0;padding:0;list-style:none}" +
  ".lth-root a{pointer-events:auto;color:inherit;text-decoration:none;border-radius:6px}" +
  ".lth-root a:focus-visible{outline:2px solid currentColor;outline-offset:4px}" +
  ".lth-nav a{display:block;padding:12px 0}" +
  ".lth-name{font-weight:600}" +
  ".lth-nav li a{background:linear-gradient(currentColor,currentColor) 0 calc(100% - 9px)/0 1px no-repeat;transition:background-size .35s cubic-bezier(.22,1,.36,1)}" +
  ".lth-nav li a:hover{background-size:100% 1px}" +
  ".lth-foot{bottom:clamp(20px,2.6cqw,40px);gap:20px 32px}" +
  ".lth-line{margin:0;font-weight:500;font-size:clamp(16px,1.35cqw,20px)}" +
  ".lth-root a.lth-cta{flex:none;padding:16px 28px;border-radius:99px;font-weight:600;background:var(--lth-ink);color:var(--lth-on);transition:transform .25s cubic-bezier(.22,1,.36,1)}" +
  ".lth-root a.lth-cta:focus-visible{outline-color:var(--lth-ink)}" +
  ".lth-cta:hover{transform:translateY(-2px)}.lth-cta:active{transform:scale(.97)}" +
  "@media (max-width:600px){.lth-root{min-height:560px}}" +
  "@container (max-width:600px){.lth-foot{flex-direction:column;align-items:flex-start}}" +
  "@container (max-width:360px){.lth-nav ul{gap:13px}.lth-nav{font-size:15px}}" +
  "@media (prefers-reduced-motion:reduce){.lth-bed canvas{animation:none}.lth-root a{transition:none}.lth-cta:hover,.lth-cta:active{transform:none}}"

export default function LiquidTouchHero({
  headline = "Interfaces you want to",
  word = "TOUCH",
  name = "Kedhareswer",
  links = LINKS,
  line = "Kedhareswer Naidu, design engineer",
  cta = CTA,
  paper = "#ffbf14",
  ink = "#17120a",
  liquid = "#ff6a08",
  height = "100svh",
  className,
  style,
}: LiquidTouchHeroProps) {
  const root = React.useRef(null as HTMLElement | null)
  const bed = React.useRef(null as HTMLDivElement | null)
  const foot = React.useRef(null as HTMLDivElement | null)

  React.useEffect(() => {
    const el = root.current
    const under = bed.current
    if (!el || !under) return
    return begin(under, el, { headline, word, paper, ink, liquid }, () => foot.current?.offsetTop ?? el.clientHeight * 0.88)
  }, [headline, word, paper, ink, liquid])

  const light = rgb(ink).reduce((a, b) => a + b, 0) > 1.5
  const vars = { "--lth-ink": ink, "--lth-on": light ? "#111" : "#fff" } as React.CSSProperties

  return (
    <section ref={root} className={"lth-root" + (className ? " " + className : "")} style={{ height, background: paper, color: ink, ...vars, ...style }}>
      <style>{CSS}</style>
      <div ref={bed} className="lth-bed" aria-hidden="true" />
      <h1 className="lth-title">{headline + " " + word.toLowerCase()}</h1>
      <div className="lth-nav">
        <a className="lth-name" href="#top">{name}</a>
        <nav aria-label="Main">
          <ul>
            {links.map((l) => (
              <li key={l.label}><a href={l.href}>{l.label}</a></li>
            ))}
          </ul>
        </nav>
      </div>
      <div ref={foot} className="lth-foot">
        <p className="lth-line">{line}</p>
        <a className="lth-cta" href={cta.href}>{cta.label}</a>
      </div>
    </section>
  )
}
