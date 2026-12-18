"use client"

import * as React from "react"

/* ------------------------------------------------------------------ types */

export type AirbrushBleedPalette = {
  /** The sheet. A cool off-white, never cream. */
  paper: string
  /** The saturated line at the very edge of the ink. */
  rim: string
  /** The bleached body of every stroke. */
  pale: string
  /** The mid tone of the mist. */
  plum: string
  /** The darkest spray, at the tops of the strokes. */
  ink: string
  /** The small italic lines and the caption. */
  text: string
}

export type AirbrushBleedPreloaderProps = {
  /** The word sprayed onto the sheet. Short words (4–8 letters) read best. */
  word?: string
  /** First half of the sentence, tucked into the empty space above the word. */
  lineA?: string
  /** Second half, under the word on the right. */
  lineB?: string
  /** Status shown under the counter at each stage: rim, mist, drips, dry. */
  stages?: [string, string, string, string]
  /** Play again after the ink soaks back into the paper. */
  loop?: boolean
  /** Seconds for one full cycle, from bare paper back to bare paper. */
  duration?: number
  /** Drive the clock yourself: seconds into the cycle. Leave unset to run on its own. */
  time?: number
  /** Colours. Fixed on the root so the host page never bleeds into them. */
  palette?: Partial<AirbrushBleedPalette>
  /** Face for the sprayed word. The first family listed is the one fontHref loads. */
  letterFamily?: string
  /** Face for the two italic lines. */
  serifFamily?: string
  /** Face for the caption. */
  textFamily?: string
  /** Stylesheet that loads the faces. null to load nothing (bring your own). */
  fontHref?: string | null
  /** Show the skip control (top right). */
  skippable?: boolean
  /** Root height. A definite length, never a percentage. */
  height?: string
  /** Fired when a cycle finishes without looping, or after skip. */
  onComplete?: () => void
  className?: string
}

const DEFAULT_PALETTE: AirbrushBleedPalette = {
  paper: "#eeeff1",
  rim: "#ec2f6e",
  pale: "#fbe7ef",
  plum: "#6d506c",
  ink: "#141a26",
  text: "#1d2633",
}

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Sedgwick+Ave&family=Bodoni+Moda:ital,opsz,wght@1,6..96,500&family=Archivo:wght@500;600&display=swap"

const LETTER_STACK = '"Sedgwick Ave", "Segoe Print", "Bradley Hand", cursive'
const SERIF_STACK = '"Bodoni Moda", "Didot", "Bodoni 72", Georgia, serif'
const TEXT_STACK = 'Archivo, "Helvetica Neue", Arial, sans-serif'

/* --------------------------------------------------------------- timeline */

// #region timeline
// Beats in seconds for the default 6.8 s cycle. Everything scales with `duration`.
export const BEATS = {
  start: 0.35, // bare paper
  sprayEnd: 2.6, // the rim has wicked along every stroke
  mistLag: 0.5, // the dark mist follows the rim by this much
  countEnd: 4.3, // drips have run; the counter reads 100
  hold: 5.3, // touch dry
  soakEnd: 6.4, // the ink has soaked back into the sheet
  total: 6.8,
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const easeInOut = (v: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(v))
const easeOut = (v: number) => 1 - Math.pow(1 - clamp01(v), 3)

/** Where the spray front is (in word widths, -0.12 → 1.15) at time t. */
export function sprayFront(t: number) {
  const k = clamp01((t - BEATS.start) / (BEATS.sprayEnd - BEATS.start))
  // Mostly even, eased only at the ends, so the first letter never waits.
  return -0.12 + 1.27 * (0.55 * k + 0.45 * easeInOut(k))
}

/** The time the spray front reaches u (0 = left edge of the word, 1 = right edge). */
export function sprayReaches(u: number) {
  let lo = BEATS.start
  let hi = BEATS.sprayEnd
  if (u <= sprayFront(lo)) return lo
  if (u >= sprayFront(hi)) return hi
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (sprayFront(mid) < u) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** Counter value 0–100 at time t. Advances evenly, like film through a gate. */
export function countAt(t: number) {
  if (t >= BEATS.hold) return 100
  const k = clamp01((t - BEATS.start) / (BEATS.countEnd - BEATS.start))
  return Math.round(100 * (k * 0.85 + easeInOut(k) * 0.15))
}

/** Which status line (0–3) shows at time t. */
export function stageAt(t: number) {
  if (t < BEATS.start + (BEATS.sprayEnd - BEATS.start) * 0.55) return 0
  if (t < BEATS.sprayEnd + 0.35) return 1
  if (t < BEATS.countEnd) return 2
  return 3
}

/** How far the ink has soaked back (0–1). */
export function soakAt(t: number) {
  return easeInOut((t - BEATS.hold) / (BEATS.soakEnd - BEATS.hold))
}
// #endregion

/* ---------------------------------------------------------------- shaders */

const VERT = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

// Separable gaussian over the word mask. Taps are spread so any radius
// costs the same 33 samples; the caller runs it twice for a smooth field.
const BLUR = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uTex;
uniform vec2 uDir;
uniform float uW[17];
void main() {
  float s = texture(uTex, vUv).r * uW[0];
  for (int i = 1; i < 17; i++) {
    vec2 d = uDir * float(i);
    s += (texture(uTex, vUv + d).r + texture(uTex, vUv - d).r) * uW[i];
  }
  o = vec4(s, 0.0, 0.0, 1.0);
}`

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}`

// Bakes the melt once per layout: low-frequency lobes sized to the stroke,
// a downward sag (sampling from above moves ink down), and a fine ragged edge.
const WARP = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uTex;
uniform vec2 uCss;
uniform float uFs;
${NOISE}
void main() {
  vec2 pc = vUv * uCss;
  vec2 q = pc / uFs;
  float n1 = fbm(q * 2.1 + vec2(3.1, 7.7));
  float n2 = fbm(q * 2.1 + vec2(11.3, 1.9));
  float n3 = fbm(q * vec2(3.4, 1.1) + 5.0);
  vec2 off = vec2((n1 - 0.5) * 0.06, (n2 - 0.5) * 0.045 - n3 * 0.04) * uFs;
  float f = texture(uTex, (pc + off) / uCss).r;
  f += (fbm(q * 11.0 + 2.0) - 0.5) * 0.08;
  o = vec4(f, 0.0, 0.0, 1.0);
}`

const MAX_DRIPS = 28
const MAX_DROPS = 12

const DISPLAY = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uF;
uniform vec2 uCss;
uniform float uFs;
uniform vec4 uWord; // left, top, width, baseline (css px)
uniform float uSpray;
uniform float uMist;
uniform float uSoak;
uniform float uDpr;
uniform vec4 uDa[${MAX_DRIPS}]; // x, y0, width, length * grow
uniform vec2 uDb[${MAX_DRIPS}]; // grow, lean
uniform int uDn;
uniform vec4 uDrop[${MAX_DROPS}]; // x, y, r, pop
uniform int uPn;
uniform vec3 cPaper, cRim, cPale, cPlum, cInk;
${NOISE}

float sdCapsuleTaper(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}

void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 p = uv * uCss;
  float fs = uFs;
  vec2 q = p / fs;

  float f = texture(uF, uv).r;
  float fl = f;

  // Drips and droplets join the same field, so they get the same rim and body.
  for (int i = 0; i < ${MAX_DRIPS}; i++) {
    if (i >= uDn) break;
    vec4 a = uDa[i];
    if (a.w < 0.5) continue;
    vec2 top = a.xy;
    vec2 end = top + vec2(uDb[i].y * a.w, a.w);
    float bulb = a.z * uDb[i].x * (0.35 + 0.45 * fract(a.x * 0.137));
    float d = min(sdCapsuleTaper(p, top, end, a.z, a.z * 0.22), length(p - end + vec2(0.0, bulb * 0.6)) - bulb);
    d += (vnoise(p / fs * 14.0) - 0.5) * fs * 0.012;
    f = max(f, 0.5 - d / (fs * 0.07));
  }
  for (int i = 0; i < ${MAX_DROPS}; i++) {
    if (i >= uPn) break;
    vec4 b = uDrop[i];
    float d = length(p - b.xy) - b.z * b.w;
    d += (vnoise(p / fs * 18.0 + float(i) * 3.1) - 0.5) * b.z * 0.7;
    f = max(f, (0.5 - d / (fs * 0.05)) * step(0.01, b.w));
  }

  // Spray front across the word, ragged along y.
  float u = (p.x - uWord.x) / max(uWord.z, 1.0);
  u += 0.035 * sin(q.y * 7.0 + q.x * 1.3) + (fbm(q * 1.7) - 0.5) * 0.09;
  float wick = smoothstep(0.0, 1.0, (uSpray - u) / 0.22);
  float mist = smoothstep(0.0, 1.0, (uMist - u) / 0.3);

  // The soak lifts the threshold unevenly, so strokes thin back to their spines.
  float sn = fbm(q * 1.3 + 9.0);
  float soak = smoothstep(sn * 0.55, sn * 0.55 + 0.45, uSoak);

  float t0 = 0.47;
  float th = mix(1.08, t0, wick);
  th = mix(th, 1.08, soak);

  float aw = fwidth(f) * 0.9 + 0.004;
  float a = smoothstep(th - aw, th + aw, f);

  // Depth into the stroke: 0 at the rim, 1 deep inside.
  float d = clamp((f - th) / 0.3, 0.0, 1.0);
  // The rim is measured in pixels from the edge, so it never thins to a hair on small screens.
  float edgePx = (f - th) / max(fwidth(f), 1e-4);
  float rimPx = max(1.6 * uDpr, fs * uDpr * 0.007);
  float k1 = smoothstep(rimPx * 0.6, rimPx * 2.2, edgePx); // the crisp line
  float k2 = smoothstep(0.05, 0.45, d); // the soft pink that fades inward
  vec3 body = mix(cRim, cPale, k1 * (0.55 + 0.45 * k2));
  body = mix(body, mix(cPale, cRim, 0.12), smoothstep(0.55, 1.0, d) * 0.35);

  // Mist: darkest at the tops of strokes. "No ink above me" marks a top.
  // Ink above me, averaged over a few heights: a soft top-down falloff per stroke.
  float above = 0.0;
  for (int k = 1; k <= 6; k++) above += smoothstep(0.25, 0.75, texture(uF, uv - vec2(0.0, fs * 0.07 * float(k) / uCss.y)).r);
  float topOfStroke = 1.0 - above / 6.0;
  float span = max(uWord.w - uWord.y, 1.0);
  float gy = 1.0 - smoothstep(uWord.y, uWord.y + span * 1.05, p.y);
  float tone = 0.55 + 0.6 * smoothstep(0.3, 0.7, fbm(vec2(q.x * 1.1, 3.0)));
  float dark = clamp((topOfStroke * (0.25 + 0.85 * gy) + gy * gy * gy * 0.45) * tone, 0.0, 1.0);
  dark *= smoothstep(0.08, 0.5, d) * smoothstep(th, th + 0.2, fl);
  float grain = hash(floor(p * 1.5));
  dark *= 0.78 + 0.44 * grain;
  dark *= mist * (1.0 - smoothstep(0.0, 0.45, uSoak));
  vec3 mistCol = mix(mix(cPale, cPlum, smoothstep(0.0, 0.6, dark)), cInk, smoothstep(0.55, 1.0, dark));
  vec3 inkCol = mix(body, mistCol, smoothstep(0.02, 0.35, dark));

  // A few bare specks inside the ink, where the spray skipped.
  float skip = step(0.9988, hash(floor(p / 2.2) + 7.0)) * smoothstep(0.2, 0.5, d);
  a *= 1.0 - 0.85 * skip;

  // Paper: cool sheet, faint mottling, grain and dust.
  vec3 paper = cPaper * (1.0 + (fbm(q * 0.35) - 0.5) * 0.035 + (hash(p) - 0.5) * 0.025);
  vec2 cell = floor(p / 3.0);
  float speck = step(0.9982, hash(cell + 3.0));
  vec2 sc = (cell + 0.5 + (vec2(hash(cell + 1.0), hash(cell + 2.0)) - 0.5) * 1.6) * 3.0;
  float spk = speck * smoothstep(1.1, 0.4, length(p - sc));
  paper = mix(paper, vec3(0.2, 0.21, 0.24), spk * 0.75);

  // A faint stain stays where the ink sat, then dries out.
  float stain = smoothstep(t0 - 0.03, t0 + 0.03, f) * wick * soak * (1.0 - smoothstep(0.55, 1.0, uSoak)) * 0.16;
  paper = mix(paper, cRim, stain);

  // Wet haze at the spray front, only near ink.
  float haze = exp(-pow((uSpray - u) * 10.0, 2.0)) * smoothstep(-0.12, -0.04, uSpray) * smoothstep(0.08, 0.45, f) * (1.0 - a) * 0.3 * step(uSpray, 1.1);
  paper = mix(paper, cRim, haze * (0.6 + 0.4 * hash(floor(p * 0.7))));

  vec3 col = mix(paper, inkCol, a);
  col = mix(col, vec3(0.2, 0.21, 0.24), spk * a * 0.6);
  o = vec4(col, 1.0);
}`

/* ------------------------------------------------------------------ utils */

function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function hexRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "")
  const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h
  const n = parseInt(v.slice(0, 6), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function compile(gl: WebGL2RenderingContext, frag: string) {
  const mk = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader")
    return s
  }
  const p = gl.createProgram()!
  gl.attachShader(p, mk(gl.VERTEX_SHADER, VERT))
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, frag))
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link")
  return p
}

function makeTarget(gl: WebGL2RenderingContext, w: number, h: number) {
  const tex = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.HALF_FLOAT, null)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const fb = gl.createFramebuffer()!
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
  return { tex, fb }
}

/* ----------------------------------------------------------------- layout */

type Drip = { x: number; y0: number; w: number; len: number; lean: number; u: number; dur: number }
type Drop = { x: number; y: number; r: number; u: number }
type Layout = {
  w: number
  h: number
  fs: number
  left: number
  top: number
  width: number
  base: number
  bottom: number
  drips: Drip[]
  drops: Drop[]
  lineA: { x: number; y: number; size: number }
  lineB: { x: number; y: number; size: number }
  caption: { y: number; raw: number }
  mask: HTMLCanvasElement
  scale: number
}

// Draws the word into a mask, finds its ink, and places the drips, droplets,
// shard flicks and the two italic lines in the empty spaces around it.
function buildLayout(
  w: number,
  h: number,
  word: string,
  family: string,
  lineAText: string,
  lineBText: string,
  serif: string,
  shift = 0,
  fsMul = 1,
): Layout {
  const scale = Math.min(1, 1500 / Math.max(w, h))
  const mw = Math.max(2, Math.round(w * scale))
  const mh = Math.max(2, Math.round(h * scale))
  const mask = document.createElement("canvas")
  mask.width = mw
  mask.height = mh
  const ctx = mask.getContext("2d", { willReadFrequently: true })!

  const chars = Array.from(word || " ")
  const sx = 0.86 // condensed
  const sy = 1.12 // and taller
  ctx.font = `100px ${family}`
  const m100 = ctx.measureText(word || " ")
  const asc100 = m100.actualBoundingBoxAscent || 72
  const desc100 = m100.actualBoundingBoxDescent || 18
  const inkW100 = (m100.actualBoundingBoxLeft + m100.actualBoundingBoxRight || m100.width) * sx * 0.95

  const portrait = w < h * 0.9
  const targetW = w * (portrait ? 0.88 : 0.74)
  // Height budget: word + drips + caption must sit inside the root.
  const blockPerFs = ((asc100 + desc100) / 100) * sy + 0.95 + 0.3
  const capPx = 46
  let fs = (targetW / inkW100) * 100
  fs = Math.min(fs, (h * 0.84 - capPx) / blockPerFs)
  fs = Math.max(fs * fsMul, 24)

  const ascent = (asc100 / 100) * fs * sy
  const descent = (desc100 / 100) * fs * sy
  const blockH = ascent + descent + fs * 0.95 + capPx
  const base = (h - blockH) / 2 + ascent + shift
  const fitted = (inkW100 / 100) * fs
  const startX = (w - fitted) / 2 - (m100.actualBoundingBoxLeft / 100) * fs * sx * 0.95

  const r = rng(word.length * 7919 + 17)
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.fillStyle = "#000"
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = "#fff"
  ctx.strokeStyle = "#fff"
  ctx.lineJoin = "round"
  ctx.lineWidth = fs * 0.03
  ctx.font = `${fs}px ${family}`

  // Letter by letter: each gets its own lean and height, and neighbours crowd in.
  let pen = startX
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]
    const adv = ctx.measureText(c).width * sx * 0.95
    ctx.save()
    ctx.translate(pen, base + (r() - 0.5) * fs * 0.05)
    ctx.rotate((r() - 0.5) * 0.09)
    ctx.scale(sx, sy * (0.94 + r() * 0.14))
    ctx.fillText(c, 0, 0)
    ctx.restore()
    pen += adv
  }

  const img = ctx.getImageData(0, 0, mw, mh).data
  const ink = (x: number, y: number) => {
    const ix = Math.round(x * scale)
    const iy = Math.round(y * scale)
    if (ix < 0 || iy < 0 || ix >= mw || iy >= mh) return false
    return img[(iy * mw + ix) * 4] > 110
  }

  // Ink bounds.
  let left = w
  let right = 0
  let top = h
  let bottom = 0
  const step = Math.max(1, 1 / scale)
  for (let y = 0; y < h; y += step * 2) {
    for (let x = 0; x < w; x += step * 2) {
      if (ink(x, y)) {
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
      }
    }
  }
  if (right <= left) {
    left = w * 0.2
    right = w * 0.8
    top = base - ascent
    bottom = base
  }
  const width = right - left

  // Second line: under the word, right of centre.
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  const lineSize = Math.max(14, Math.min(34, fs * 0.13))
  ctx.font = `italic 500 ${lineSize}px ${serif}`
  const lineAW = ctx.measureText(lineAText).width
  const lineBW = ctx.measureText(lineBText).width
  const bX = Math.min(right - lineBW - fs * 0.05, left + width * 0.62)
  const lineB = { x: Math.max(left, bX), y: base + fs * 0.32, size: lineSize }
  const bBox = { l: lineB.x - fs * 0.08, r: lineB.x + lineBW + fs * 0.08, t: lineB.y - lineSize * 1.1, b: lineB.y + lineSize * 0.5 }

  // Drips hang from the bottoms of strokes that reach the baseline.
  const drips: Drip[] = []
  const colStep = Math.max(1, fs * 0.012)
  let run: number[] = []
  const flush = () => {
    if (run.length < 2) {
      run = []
      return
    }
    const x0 = run[0]
    const x1 = run[run.length - 1]
    const span = x1 - x0
    if (span > fs * 0.035 && r() < 0.78) {
      const cx = x0 + span * (0.3 + r() * 0.4)
      let yb = base - fs * 0.3
      for (let y = base - fs * 0.3; y < base + fs * 0.2; y += step) if (ink(cx, y)) yb = y
      const wDrip = Math.min(span * 0.42, fs * 0.05) * (0.7 + r() * 0.5)
      let len = fs * (0.14 + r() * r() * 0.62)
      const inB = cx > bBox.l - wDrip && cx < bBox.r + wDrip
      if (inB) len = Math.min(len, Math.max(0, bBox.t - yb - wDrip * 2.2))
      if (len > fs * 0.06) {
        drips.push({
          x: cx,
          y0: yb - wDrip * 0.6,
          w: wDrip,
          len,
          lean: (r() - 0.5) * 0.12,
          u: (cx - left) / width,
          dur: 1.1 + r() * 0.8,
        })
      }
    }
    run = []
  }
  for (let x = left; x <= right; x += colStep) {
    let reaches = false
    for (let y = base - fs * 0.12; y < base + fs * 0.16; y += step * 1.5) {
      if (ink(x, y)) {
        reaches = true
        break
      }
    }
    if (reaches) run.push(x)
    else flush()
  }
  flush()
  drips.sort((a, b) => a.x - b.x)
  while (drips.length > MAX_DRIPS) drips.splice(Math.floor(r() * drips.length), 1)

  // Shard flicks off the strokes, drawn into the mask so they melt with it.
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.fillStyle = "#fff"
  let shards = 0
  for (let tries = 0; tries < 400 && shards < Math.max(4, chars.length * 1.4); tries++) {
    const x = left + r() * width
    const up = r() < 0.55
    let y0 = -1
    if (up) {
      for (let y = top - fs * 0.05; y < base; y += step) if (ink(x, y)) { y0 = y; break }
    } else {
      for (let y = base + fs * 0.15; y > top; y -= step) if (ink(x, y)) { y0 = y; break }
    }
    if (y0 < 0) continue
    if (!up && x > bBox.l && x < bBox.r) continue
    const len = fs * (0.08 + r() * 0.16)
    const ang = up ? -Math.PI / 2 + (r() - 0.5) * 1.1 : Math.PI / 2 + (r() - 0.5) * 1.3
    const bw = fs * (0.022 + r() * 0.018)
    const tx = x + Math.cos(ang) * len
    const ty = y0 + Math.sin(ang) * len
    const nx = -Math.sin(ang) * bw
    const ny = Math.cos(ang) * bw
    ctx.beginPath()
    ctx.moveTo(x + nx, y0 + ny + (up ? fs * 0.03 : -fs * 0.03))
    ctx.lineTo(tx, ty)
    ctx.lineTo(x - nx, y0 - ny + (up ? fs * 0.03 : -fs * 0.03))
    ctx.closePath()
    ctx.fill()
    shards++
  }

  // First line: the widest clear run above the x-height, left to right.
  ctx.font = `${fs}px ${family}`
  const xh = (ctx.measureText("x").actualBoundingBoxAscent || fs * 0.5) * sy
  const bandT = top + fs * 0.02
  const bandB = base - xh * 0.95
  const need = lineAW + fs * 0.12
  let lineA = { x: left, y: top - lineSize * 0.6, size: lineSize }
  // A box one line tall, tucked just above the x-height, with room for the
  // melt to spread (the mask is pre-warp, so pad generously).
  const padA = fs * 0.09
  const clearBox = (l: number, r: number, t: number, b: number) => {
    for (let x = l; x <= r; x += colStep) for (let y = t; y <= b; y += step * 1.5) if (ink(x, y)) return false
    return true
  }
  const yA = bandB - padA - lineSize * 0.25
  const tA = yA - lineSize * 0.85 - padA
  if (tA > bandT - fs * 0.02) {
    for (let x = left; x + need + padA * 2 <= right; x += colStep * 2) {
      if (clearBox(x, x + lineAW + padA * 2, tA, yA + lineSize * 0.25 + padA)) {
        lineA = { x: x + padA, y: yA, size: lineSize }
        break
      }
    }
  }
  // 21st draws its own controls over the top-left corner: move the line to the right end.
  if (lineA.x < 160 && lineA.y - lineSize < 74) lineA = { x: right - lineAW, y: lineA.y, size: lineSize }

  // Loose droplets near the strokes, kept off the two lines.
  const drops: Drop[] = []
  const aBox = { l: lineA.x - fs * 0.08, r: lineA.x + lineAW + fs * 0.08, t: lineA.y - lineSize * 1.1, b: lineA.y + lineSize * 0.5 }
  for (let tries = 0; tries < 600 && drops.length < Math.min(MAX_DROPS, 2 + chars.length); tries++) {
    const x = left - fs * 0.15 + r() * (width + fs * 0.3)
    const y = top - fs * 0.1 + r() * (base - top + fs * 0.4)
    const rad = fs * (0.018 + r() * 0.026)
    const pad = rad + fs * 0.05
    if (x < pad + 8 || x > w - pad - 8 || y < pad + 8) continue
    if (x < 160 + pad && y < 74 + pad) continue
    if (x > aBox.l - pad && x < aBox.r + pad && y > aBox.t - pad && y < aBox.b + pad) continue
    if (x > bBox.l - pad && x < bBox.r + pad && y > bBox.t - pad && y < bBox.b + pad) continue
    let near = false
    let clear = true
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2
      if (ink(x + Math.cos(a) * (rad + fs * 0.06), y + Math.sin(a) * (rad + fs * 0.06))) clear = false
      if (ink(x + Math.cos(a) * fs * 0.2, y + Math.sin(a) * fs * 0.2)) near = true
    }
    if (!clear || !near) continue
    if (drops.some((d) => Math.hypot(d.x - x, d.y - y) < fs * 0.3)) continue
    drops.push({ x, y, r: rad, u: (x - left) / width })
  }

  let lowest = base
  for (const d of drips) lowest = Math.max(lowest, d.y0 + d.len + d.w * 1.2)
  const capY = Math.max(lowest + fs * 0.12, lineB.y + lineSize * 0.9, bottom + fs * 0.1)

  return {
    w,
    h,
    fs,
    left,
    top,
    width,
    base,
    bottom,
    drips,
    drops,
    lineA,
    lineB,
    caption: { y: Math.min(capY, h - capPx - 8), raw: capY },
    mask,
    scale,
  }
}

// Moves a finished layout down by dy without re-placing anything, so centring
// can never flip a placement decision.
function shiftLayout(L: Layout, dy: number): Layout {
  const mask = document.createElement("canvas")
  mask.width = L.mask.width
  mask.height = L.mask.height
  const c = mask.getContext("2d")!
  c.fillStyle = "#000"
  c.fillRect(0, 0, mask.width, mask.height)
  c.drawImage(L.mask, 0, Math.round(dy * L.scale))
  return {
    ...L,
    mask,
    top: L.top + dy,
    base: L.base + dy,
    bottom: L.bottom + dy,
    drips: L.drips.map((d) => ({ ...d, y0: d.y0 + dy })),
    drops: L.drops.map((d) => ({ ...d, y: d.y + dy })),
    lineA: { ...L.lineA, y: L.lineA.y + dy },
    lineB: { ...L.lineB, y: L.lineB.y + dy },
    caption: { y: L.caption.raw + dy, raw: L.caption.raw + dy },
  }
}

/* -------------------------------------------------------------------- css */

const ABP_CSS = `
.abp-root { position: relative; overflow: hidden; isolation: isolate; width: 100%; }
.abp-root, .abp-root :where(*, *::before, *::after) { box-sizing: border-box; }
.abp-root canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; max-width: none; }
.abp-line { position: absolute; margin: 0; white-space: nowrap; font-style: italic; font-weight: 500; line-height: 1; letter-spacing: -0.01em; clip-path: inset(-20% 100% -20% 0); opacity: 0; will-change: clip-path, opacity; }
.abp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.abp-caption { position: absolute; left: 0; right: 0; margin: 0; display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 12px; line-height: 1.25; text-align: center; }
.abp-count { font-weight: 600; font-variant-numeric: tabular-nums; letter-spacing: 0.01em; }
.abp-stage { font-weight: 500; opacity: 0.72; min-height: 15px; }
.abp-skip { position: absolute; top: 16px; right: 16px; z-index: 2; appearance: none; background: transparent; border: 0; padding: 8px 10px; margin: 0; font-family: inherit; font-size: 12px; font-weight: 500; line-height: 1; color: inherit; letter-spacing: 0.04em; text-transform: uppercase; cursor: pointer; border-radius: 999px; opacity: 0.7; transition: opacity 200ms ease, background-color 200ms ease; }
.abp-skip:hover, .abp-skip:focus-visible { opacity: 1; background: rgba(20, 26, 38, 0.06); }
.abp-skip:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  .abp-line { clip-path: none; }
  .abp-skip { transition: none; }
}
`

/* -------------------------------------------------------------- component */

export function AirbrushBleedPreloader({
  word = "kedhar",
  lineA = "Hold still,",
  lineB = "the ink is still wet.",
  stages = ["Wetting the rim", "Misting the tops", "Letting it run", "Touch dry"],
  loop = true,
  duration = 6.8,
  time,
  palette,
  letterFamily = LETTER_STACK,
  serifFamily = SERIF_STACK,
  textFamily = TEXT_STACK,
  fontHref = FONT_HREF,
  skippable = true,
  height = "100svh",
  onComplete,
  className = "",
}: AirbrushBleedPreloaderProps) {
  const colors = { ...DEFAULT_PALETTE, ...(palette || {}) }
  const rootRef = React.useRef<HTMLDivElement | null>(null)
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null)
  const lineARef = React.useRef<HTMLParagraphElement | null>(null)
  const lineBRef = React.useRef<HTMLParagraphElement | null>(null)
  const captionRef = React.useRef<HTMLDivElement | null>(null)
  const countRef = React.useRef<HTMLSpanElement | null>(null)
  const stageRef = React.useRef<HTMLSpanElement | null>(null)
  const clockRef = React.useRef(0)
  const skipRef = React.useRef(false)
  const timeRef = React.useRef(time)
  timeRef.current = time
  const onCompleteRef = React.useRef(onComplete)
  onCompleteRef.current = onComplete
  const stagesRef = React.useRef(stages)
  stagesRef.current = stages
  const [reduced, setReduced] = React.useState(false)
  const [pct, setPct] = React.useState(0)

  React.useEffect(() => {
    if (!fontHref || typeof document === "undefined") return
    const has = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).some(
      (l) => (l as HTMLLinkElement).href === fontHref,
    )
    if (has) return
    const link = document.createElement("link")
    link.rel = "stylesheet"
    link.href = fontHref
    document.head.appendChild(link)
  }, [fontHref])

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener("change", sync)
    return () => mq.removeEventListener("change", sync)
  }, [])

  const paletteKey = [colors.paper, colors.rim, colors.pale, colors.plum, colors.ink].join("|")

  React.useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    if (!root || !canvas) return
    let cancelled = false
    let raf = 0
    let layout: Layout | null = null
    let fieldReady = false
    const k = duration / BEATS.total

    const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true })
    const ext = gl ? gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float") : null
    let progs: { blur: WebGLProgram; warp: WebGLProgram; show: WebGLProgram } | null = null
    let targets: { tex: WebGLTexture; fb: WebGLFramebuffer }[] = []
    let maskTex: WebGLTexture | null = null
    let fw = 0
    let fh = 0
    const loc = new Map<string, WebGLUniformLocation | null>()
    const U = (p: WebGLProgram, n: string) => {
      const key = n + (p === progs?.show ? "s" : p === progs?.warp ? "w" : "b")
      if (!loc.has(key)) loc.set(key, gl!.getUniformLocation(p, n))
      return loc.get(key)!
    }
    if (gl && ext) {
      try {
        progs = { blur: compile(gl, BLUR), warp: compile(gl, WARP), show: compile(gl, DISPLAY) }
        gl.bindVertexArray(gl.createVertexArray())
      } catch {
        progs = null
      }
    }

    const dpr = () => Math.min(window.devicePixelRatio || 1, 2)

    const bake = () => {
      if (!layout) return
      if (!gl || !progs) {
        fieldReady = true
        return
      }
      const L = layout
      fw = L.mask.width
      fh = L.mask.height
      for (const t of targets) {
        gl.deleteTexture(t.tex)
        gl.deleteFramebuffer(t.fb)
      }
      targets = [makeTarget(gl, fw, fh), makeTarget(gl, fw, fh), makeTarget(gl, fw, fh)]
      if (maskTex) gl.deleteTexture(maskTex)
      maskTex = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, maskTex)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, L.mask)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

      // Gaussian weights for a sigma of ~4.4 taps; tap spacing sets the radius.
      const sigmaTaps = 4.4
      const wts: number[] = []
      let sum = 0
      for (let i = 0; i < 17; i++) {
        const v = Math.exp(-(i * i) / (2 * sigmaTaps * sigmaTaps))
        wts.push(v)
        sum += i === 0 ? v : v * 2
      }
      const W = new Float32Array(wts.map((v) => v / sum))
      const sigmaPx = L.fs * 0.017 * L.scale
      const stepPx = Math.max(0.6, sigmaPx / sigmaTaps)

      gl.viewport(0, 0, fw, fh)
      gl.useProgram(progs.blur)
      gl.uniform1fv(U(progs.blur, "uW"), W)
      gl.uniform1i(U(progs.blur, "uTex"), 0)
      gl.activeTexture(gl.TEXTURE0)
      const pass = (src: WebGLTexture, dst: number, dx: number, dy: number) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, targets[dst].fb)
        gl.bindTexture(gl.TEXTURE_2D, src)
        gl.uniform2f(U(progs!.blur, "uDir"), (dx * stepPx) / fw, (dy * stepPx) / fh)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      pass(maskTex!, 0, 1, 0)
      pass(targets[0].tex, 1, 0, 1)
      gl.uniform1fv(U(progs.blur, "uW"), W)
      pass(targets[1].tex, 0, 0.7, 0)
      pass(targets[0].tex, 1, 0, 0.7)

      gl.useProgram(progs.warp)
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[2].fb)
      gl.bindTexture(gl.TEXTURE_2D, targets[1].tex)
      gl.uniform1i(U(progs.warp, "uTex"), 0)
      gl.uniform2f(U(progs.warp, "uCss"), L.w, L.h)
      gl.uniform1f(U(progs.warp, "uFs"), L.fs)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      fieldReady = true
    }

    const placeText = () => {
      if (!layout) return
      const L = layout
      const a = lineARef.current
      const b = lineBRef.current
      const c = captionRef.current
      if (a) {
        a.style.left = `${L.lineA.x}px`
        a.style.top = `${L.lineA.y - L.lineA.size * 0.8}px`
        a.style.fontSize = `${L.lineA.size}px`
      }
      if (b) {
        b.style.left = `${L.lineB.x}px`
        b.style.top = `${L.lineB.y - L.lineB.size * 0.8}px`
        b.style.fontSize = `${L.lineB.size}px`
      }
      if (c) c.style.top = `${L.caption.y}px`
    }

    let lastPct = -1
    let lastStage = -1
    const paint = (tSec: number) => {
      if (!layout || !fieldReady) return
      const L = layout
      const t = tSec / k // beats are authored for the default cycle

      const spray = sprayFront(t)
      const mist = sprayFront(t - BEATS.mistLag)
      const soak = soakAt(t)
      const count = countAt(t)
      const stage = stageAt(t)

      // Text beats, written straight to the DOM.
      const lineIn = (start: number) => easeOut((t - start) / 0.75)
      const lineOut = 1 - easeInOut((t - BEATS.hold) / 0.45)
      const aT = sprayReaches((L.lineA.x - L.left) / L.width + 0.08) + 0.1
      const bT = BEATS.sprayEnd + 0.45
      const setLine = (el: HTMLElement | null, v: number, out: number) => {
        if (!el) return
        el.style.clipPath = reduced ? "none" : `inset(-20% ${(1 - v) * 100}% -20% 0)`
        el.style.opacity = String(Math.min(v * 1.4, 1) * out)
      }
      setLine(lineARef.current, lineIn(aT), lineOut)
      setLine(lineBRef.current, lineIn(bT), lineOut)
      const capIn = easeOut((t - 0.05) / 0.4)
      const capOut = 1 - easeInOut((t - (BEATS.hold + 0.5)) / 0.4)
      if (captionRef.current) captionRef.current.style.opacity = String(Math.min(capIn, capOut))
      if (count !== lastPct) {
        lastPct = count
        if (countRef.current) countRef.current.textContent = `Loading ${String(count).padStart(3, "0")}%`
        root.setAttribute("aria-valuenow", String(count))
        if (count % 10 === 0 || count === 100) setPct(count)
      }
      if (stage !== lastStage) {
        lastStage = stage
        if (stageRef.current) stageRef.current.textContent = stagesRef.current[stage] || ""
      }

      if (!gl || !progs) {
        draw2d(t)
        return
      }
      const d = dpr()
      const cw = Math.round(L.w * d)
      const ch = Math.round(L.h * d)
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw
        canvas.height = ch
      }
      const P = progs.show
      gl.viewport(0, 0, cw, ch)
      gl.useProgram(P)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, targets[2].tex)
      gl.uniform1i(U(P, "uF"), 0)
      gl.uniform2f(U(P, "uCss"), L.w, L.h)
      gl.uniform1f(U(P, "uFs"), L.fs)
      gl.uniform4f(U(P, "uWord"), L.left, L.top, L.width, L.base)
      gl.uniform1f(U(P, "uSpray"), spray)
      gl.uniform1f(U(P, "uMist"), mist)
      gl.uniform1f(U(P, "uSoak"), soak)
      gl.uniform1f(U(P, "uDpr"), d)
      const da = new Float32Array(MAX_DRIPS * 4)
      const db = new Float32Array(MAX_DRIPS * 2)
      L.drips.forEach((dr, i) => {
        const st = sprayReaches(dr.u) + 0.25
        const g = easeOut((t - st) / dr.dur) * (1 - soak)
        da.set([dr.x, dr.y0, dr.w * (0.75 + 0.25 * g), dr.len * g], i * 4)
        db.set([g, dr.lean], i * 2)
      })
      gl.uniform4fv(U(P, "uDa"), da)
      gl.uniform2fv(U(P, "uDb"), db)
      gl.uniform1i(U(P, "uDn"), L.drips.length)
      const dp = new Float32Array(MAX_DROPS * 4)
      L.drops.forEach((dr, i) => {
        const st = sprayReaches(dr.u) + 0.15
        const x = clamp01((t - st) / 0.5)
        // a small overshoot as the droplet lands, then it settles
        const pop = x <= 0 ? 0 : 1 + Math.sin(x * Math.PI) * 0.18 * (1 - x)
        dp.set([dr.x, dr.y, dr.r, pop * (1 - soak)], i * 4)
      })
      gl.uniform4fv(U(P, "uDrop"), dp)
      gl.uniform1i(U(P, "uPn"), L.drops.length)
      gl.uniform3fv(U(P, "cPaper"), hexRgb(colors.paper))
      gl.uniform3fv(U(P, "cRim"), hexRgb(colors.rim))
      gl.uniform3fv(U(P, "cPale"), hexRgb(colors.pale))
      gl.uniform3fv(U(P, "cPlum"), hexRgb(colors.plum))
      gl.uniform3fv(U(P, "cInk"), hexRgb(colors.ink))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    // No WebGL2: a still, finished frame drawn with the 2D canvas.
    const draw2d = (t: number) => {
      if (!layout) return
      const L = layout
      const c2 = canvas.getContext("2d")
      if (!c2) return
      const d = dpr()
      canvas.width = Math.round(L.w * d)
      canvas.height = Math.round(L.h * d)
      c2.setTransform(d, 0, 0, d, 0, 0)
      c2.fillStyle = colors.paper
      c2.fillRect(0, 0, L.w, L.h)
      const fade = 1 - soakAt(t)
      c2.globalAlpha = fade
      c2.drawImage(L.mask, 0, 0, L.w, L.h)
      c2.globalCompositeOperation = "multiply"
      const g = c2.createLinearGradient(0, L.top, 0, L.base)
      g.addColorStop(0, colors.ink)
      g.addColorStop(0.5, colors.plum)
      g.addColorStop(1, colors.pale)
      c2.fillStyle = g
      c2.fillRect(0, 0, L.w, L.h)
      c2.globalCompositeOperation = "screen"
      c2.fillStyle = colors.paper
      c2.fillRect(0, 0, L.w, L.h)
      c2.globalCompositeOperation = "source-over"
      c2.globalAlpha = 1
    }

    const relayout = () => {
      const rect = root.getBoundingClientRect()
      if (rect.width < 2 || rect.height < 2) return
      const W = rect.width
      const H = rect.height
      let L = buildLayout(W, H, word, letterFamily, lineA, lineB, serifFamily)
      // Fit what actually got drawn (glyph metrics lie about hand faces), then
      // centre the whole block: the first line, the ink, the drips and the caption.
      const extent = (l: Layout) => {
        let t = Math.min(l.top - l.fs * 0.04, l.lineA.y - l.lineA.size * 0.8)
        for (const d of l.drops) t = Math.min(t, d.y - d.r * 1.3)
        return { t, h: l.caption.raw + 34 - t }
      }
      const e0 = extent(L)
      const wantW = W * (W < H * 0.9 ? 0.8 : 0.7)
      // 21st lays its controls over the top-left and bottom-right corners; when
      // the word reaches under them, keep the whole block clear of both.
      const reachesCorner = (W - wantW) / 2 < 170
      const budget = Math.min(H * 0.86, reachesCorner ? H - 2 * 76 : H)
      const mul = Math.min(wantW / L.width, budget / e0.h, 2.2)
      if (Math.abs(mul - 1) > 0.02) L = buildLayout(W, H, word, letterFamily, lineA, lineB, serifFamily, 0, mul)
      const e1 = extent(L)
      const shift = (H - e1.h) / 2 - e1.t
      if (Math.abs(shift) > 1) L = shiftLayout(L, shift)
      layout = L
      fieldReady = false
      placeText()
      bake()
    }

    // Hold at 000 until the lettering face is in, so the word never re-flows mid-spray.
    const firstFamily = letterFamily.split(",")[0].trim()
    // document.fonts.check() answers "true" before the stylesheet is parsed (no
    // face declared yet), so first wait for the sheet, then load each face.
    const fontsReady = () =>
      new Promise<void>((resolve) => {
        if (typeof document === "undefined" || !document.fonts) return resolve()
        const started = performance.now()
        const specs = [
          `64px ${firstFamily}`,
          `italic 500 16px ${serifFamily.split(",")[0].trim()}`,
          `600 12px ${textFamily.split(",")[0].trim()}`,
        ]
        const sheetIn = () => {
          if (!fontHref) return true
          const link = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).find(
            (l) => (l as HTMLLinkElement).href === fontHref,
          ) as HTMLLinkElement | undefined
          if (!link) return false
          try {
            return !!link.sheet && link.sheet.cssRules.length > 0
          } catch {
            return !!link.sheet // cross-origin rules are unreadable once loaded
          }
        }
        const tick = () => {
          if (performance.now() - started > 2600) return resolve()
          if (!sheetIn()) {
            window.setTimeout(tick, 60)
            return
          }
          Promise.all(specs.map((f) => document.fonts.load(f).catch(() => [])))
            .then(() => resolve())
            .catch(() => resolve())
        }
        tick()
      })

    let ro: ResizeObserver | null = null
    let resizeTimer = 0
    let last = 0
    let done = false

    const frame = (now: number) => {
      if (cancelled) return
      const ctl = timeRef.current
      if (typeof ctl === "number") {
        paint(ctl)
      } else if (reduced) {
        paint(BEATS.countEnd * k + 0.2)
      } else {
        const dt = last ? Math.min(Math.max((now - last) / 1000, 0), 0.05) : 0
        last = now
        if (skipRef.current) {
          skipRef.current = false
          if (clockRef.current < BEATS.hold * k) clockRef.current = BEATS.hold * k
        }
        clockRef.current += dt
        if (clockRef.current >= duration) {
          if (loop) clockRef.current -= duration
          else {
            clockRef.current = duration
            if (!done) {
              done = true
              onCompleteRef.current?.()
            }
          }
        }
        if (pendingFit && (clockRef.current < BEATS.start * k * 0.9 || clockRef.current > BEATS.soakEnd * k)) {
          pendingFit = false
          relayout()
        }
        paint(clockRef.current)
      }
      raf = requestAnimationFrame(frame)
    }

    fontsReady().then(() => {
      if (cancelled) return
      relayout()
      // Prewarm: one full-strength frame before the clock starts, so the first
      // visible frame never pays for shader compilation.
      paint(BEATS.hold * k)
      paint(0)
      ro = new ResizeObserver(() => {
        window.clearTimeout(resizeTimer)
        resizeTimer = window.setTimeout(relayout, 120)
      })
      ro.observe(root)
      // A face that lands late re-fits the word, but only on bare paper, never mid-spray.
      const onFonts = () => {
        pendingFit = true
      }
      document.fonts?.addEventListener?.("loadingdone", onFonts)
      cleanupFonts = () => document.fonts?.removeEventListener?.("loadingdone", onFonts)
      raf = requestAnimationFrame(frame)
    })
    let cleanupFonts = () => {}
    let pendingFit = false

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      window.clearTimeout(resizeTimer)
      ro?.disconnect()
      cleanupFonts()
      if (gl) {
        for (const t of targets) {
          gl.deleteTexture(t.tex)
          gl.deleteFramebuffer(t.fb)
        }
        if (maskTex) gl.deleteTexture(maskTex)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word, lineA, lineB, letterFamily, serifFamily, textFamily, fontHref, duration, loop, reduced, paletteKey])

  const skip = () => {
    skipRef.current = true
    if (loop) onCompleteRef.current?.()
  }

  return (
    <div
      ref={rootRef}
      className={`abp-root ${className}`}
      style={{ height, background: colors.paper, color: colors.text, fontFamily: textFamily }}
      role="progressbar"
      aria-label={`${word}: loading`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
    >
      <style>{ABP_CSS}</style>
      <canvas ref={canvasRef} aria-hidden="true" />
      <span className="abp-sr">{word}</span>
      <p ref={lineARef} className="abp-line" style={{ fontFamily: serifFamily, color: colors.text }}>
        {lineA}
      </p>
      <p ref={lineBRef} className="abp-line" style={{ fontFamily: serifFamily, color: colors.text }}>
        {lineB}
      </p>
      <div ref={captionRef} className="abp-caption" style={{ top: "70%", opacity: 0 }}>
        <span ref={countRef} className="abp-count">
          Loading 000%
        </span>
        <span ref={stageRef} className="abp-stage">
          {stages[0]}
        </span>
      </div>
      {skippable ? (
        <button type="button" className="abp-skip" onClick={skip}>
          Skip
        </button>
      ) : null}
    </div>
  )
}

export default AirbrushBleedPreloader
