"use client"

import * as React from "react"

/* ------------------------------------------------------------------ types */

export type GiltRuneProject = {
  /** Inscribed on the project's plate in rune letters (A to Z, 0 to 9 and spaces). */
  title: string
  client: string
  kind: string
  /** One line on what the project was. */
  note?: string
  year: string
  href?: string
}

export type GiltRuneTemplateProps = {
  /** Hero height. A definite length, never a percentage. */
  height?: string
  /** Play the inscription preloader before the hero. Reduced motion always skips it. */
  intro?: boolean
  /** The rune wordmark: A to Z, 0 to 9 and spaces. */
  wordmark?: string
  /** Full name, for the page heading and the copyright line. */
  name?: string
  email?: string
  lede?: string
  statement?: string
  projects?: GiltRuneProject[]
  className?: string
}

/* ------------------------------------------------------------------- copy */

const EMAIL = "kedhareswer.12110626@gmail.com"
const LEDE =
  "I design and build interfaces that move: preloaders, heroes, footers and whole templates, each one drawn in code and published on 21st.dev."
const STATEMENT =
  "I start every piece from one idea and carry it all the way down the page: a preloader that becomes the hero, a footer that writes its own name. Clients bring me products that already work, and leave with ones people remember."
const PROJECTS: GiltRuneProject[] = [
  { title: "Project 01", client: "Client 1", kind: "Interface components", note: "A motion set for a product team's design system, each component one file that installs clean.", year: "2026", href: "#gr-work" },
  { title: "Project 02", client: "Client 2", kind: "Landing page and preloader", note: "A launch page that opens on its own preloader and hands the logo straight into the hero.", year: "2026", href: "#gr-work" },
  { title: "Project 03", client: "Client 3", kind: "Portfolio template", note: "A personal site where the name, the work and the footer share one drawn material.", year: "2025", href: "#gr-work" },
]

/* --------------------------------------------------------------- timeline */

// #region timeline
const BEATS = {
  inkIn: 0.9,
  rulesStart: 0.4,
  rulesEnd: 1.5,
  writeStart: 1.4,
  writeEnd: 4.6,
  countIn: 0.7,
  countOut: 4.5,
  morphStart: 4.9,
  morphEnd: 6.4,
  nav: 6.05,
  lede: 6.35,
  after: 6.65,
  end: 7.6,
}
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (v: number) => {
  const x = clamp01(v)
  return x * x * (3 - 2 * x)
}
const easeInOut = (v: number) => {
  const x = clamp01(v)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}
const easeOut = (v: number) => 1 - Math.pow(1 - clamp01(v), 3)
const inkAt = (t: number) => smooth(t / BEATS.inkIn)
const rulesAt = (t: number) => smooth((t - BEATS.rulesStart) / (BEATS.rulesEnd - BEATS.rulesStart))
const writeAt = (t: number) => smooth((t - BEATS.writeStart) / (BEATS.writeEnd - BEATS.writeStart))
const countAt = (t: number) => Math.round(100 * writeAt(t))
const counterAt = (t: number) => smooth((t - BEATS.countIn) / 0.4) * (1 - smooth((t - BEATS.countOut) / 0.35))
const morphAt = (t: number) => easeInOut((t - BEATS.morphStart) / (BEATS.morphEnd - BEATS.morphStart))
const weatherAt = (t: number) => smooth((t - 1.2) / 3.4)
const beatAt = (t: number, start: number) => easeOut((t - start) / 0.8)
const buildSchedule = (lengths: number[]) => {
  const weights = lengths.map((l) => 0.4 + l)
  const sum = weights.reduce((a, b) => a + b, 0)
  let acc = 0
  return weights.map((w) => {
    const s = acc / sum
    acc += w
    return [s, acc / sum]
  })
}
const strokeAt = (p: number, s: number, e: number) => clamp01((p - s) / (e - s))
const damp = (cur: number, target: number, dt: number, tau: number) => cur + (target - cur) * (1 - Math.exp(-dt / tau))
// #endregion

/* ------------------------------------------------------------------ runes */

// #region runes
type Pt = [number, number]
type Glyph = { w: number; s: Pt[][] }
// Angular lettering on a unit grid: x across, y down (0 cap line, 1 baseline).
// Stems overshoot the line the way carved runes do; arms lean instead of sitting square.
const GAP = 0.3
const SPACE = 0.34
const RUNES: Record<string, Glyph> = {
  A: { w: 0.56, s: [[[0.02, 1.08], [0.28, -0.12], [0.54, 1.08]], [[0.1, 0.72], [0.46, 0.72]]] },
  B: { w: 0.56, s: [[[0.06, -0.1], [0.06, 1.1]], [[0.06, 0], [0.48, 0.14], [0.08, 0.48]], [[0.08, 0.48], [0.54, 0.68], [0.06, 1.0]]] },
  C: { w: 0.56, s: [[[0.54, -0.04], [0.06, 0.14], [0.06, 0.86], [0.54, 1.06]]] },
  D: { w: 0.56, s: [[[0.06, -0.1], [0.06, 1.1]], [[0.06, 0], [0.54, 0.5], [0.06, 1]]] },
  E: { w: 0.56, s: [[[0.06, -0.12], [0.06, 1.12]], [[0.06, 0.04], [0.54, -0.1]], [[0.06, 0.5], [0.44, 0.5]], [[0.06, 0.98], [0.54, 1.1]]] },
  F: { w: 0.56, s: [[[0.06, -0.12], [0.06, 1.12]], [[0.06, 0.04], [0.54, -0.1]], [[0.06, 0.5], [0.44, 0.5]]] },
  G: { w: 0.56, s: [[[0.54, 0.0], [0.06, 0.14], [0.06, 0.88], [0.52, 1.02], [0.52, 0.56], [0.26, 0.56]]] },
  H: { w: 0.56, s: [[[0.06, -0.1], [0.06, 1.2]], [[0.52, -0.1], [0.52, 1.1]], [[0.06, 0.62], [0.52, 0.38]]] },
  I: { w: 0.2, s: [[[0.1, -0.12], [0.1, 1.12]]] },
  J: { w: 0.56, s: [[[0.5, -0.12], [0.5, 0.84], [0.26, 1.06], [0.04, 0.8]]] },
  K: { w: 0.56, s: [[[0.02, -0.1], [0.02, 1.1]], [[0.54, -0.02], [0.08, 0.58], [0.54, 1.02]]] },
  L: { w: 0.56, s: [[[0.06, -0.12], [0.06, 1.04], [0.54, 0.94]]] },
  M: { w: 0.6, s: [[[0.03, 1.12], [0.03, -0.08], [0.3, 0.52], [0.57, -0.08], [0.57, 1.12]]] },
  N: { w: 0.56, s: [[[0.06, 1.12], [0.06, -0.08], [0.5, 1.08], [0.5, -0.12]]] },
  O: { w: 0.56, s: [[[0.28, -0.1], [0.54, 0.5], [0.28, 1.1], [0.02, 0.5], [0.28, -0.1]]] },
  P: { w: 0.56, s: [[[0.06, -0.1], [0.06, 1.14]], [[0.06, 0], [0.52, 0.2], [0.06, 0.52]]] },
  Q: { w: 0.56, s: [[[0.28, -0.1], [0.54, 0.5], [0.28, 1.1], [0.02, 0.5], [0.28, -0.1]], [[0.34, 0.78], [0.56, 1.14]]] },
  R: { w: 0.56, s: [[[0.06, -0.1], [0.06, 1.1]], [[0.06, 0], [0.5, 0.1], [0.5, 0.38], [0.06, 0.5]], [[0.12, 0.5], [0.56, 1.1]]] },
  S: { w: 0.56, s: [[[0.52, 0.0], [0.06, 0.22], [0.5, 0.76], [0.04, 1.02]]] },
  T: { w: 0.56, s: [[[0.3, -0.04], [0.3, 1.14]], [[0.0, 0.08], [0.56, -0.06]]] },
  U: { w: 0.56, s: [[[0.06, -0.12], [0.06, 1.02], [0.5, 0.92], [0.5, -0.08]]] },
  V: { w: 0.56, s: [[[0.02, -0.1], [0.28, 1.1], [0.54, -0.1]]] },
  W: { w: 0.62, s: [[[0.0, -0.1], [0.15, 1.08], [0.31, 0.3], [0.47, 1.08], [0.62, -0.1]]] },
  X: { w: 0.56, s: [[[0.04, -0.1], [0.52, 1.1]], [[0.52, -0.1], [0.04, 1.1]]] },
  Y: { w: 0.56, s: [[[0.04, -0.1], [0.28, 0.46], [0.52, -0.1]], [[0.28, 0.46], [0.28, 1.12]]] },
  Z: { w: 0.56, s: [[[0.04, 0.04], [0.54, -0.06], [0.04, 1.02], [0.54, 0.94]]] },
  "0": { w: 0.56, s: [[[0.28, -0.08], [0.5, 0.18], [0.5, 0.82], [0.28, 1.08], [0.06, 0.82], [0.06, 0.18], [0.28, -0.08]]] },
  "1": { w: 0.4, s: [[[0.04, 0.2], [0.26, -0.1], [0.26, 1.12]]] },
  "2": { w: 0.56, s: [[[0.06, 0.16], [0.28, -0.06], [0.5, 0.12], [0.5, 0.36], [0.04, 1.02], [0.54, 0.96]]] },
  "3": { w: 0.56, s: [[[0.06, 0.02], [0.52, -0.04], [0.22, 0.44], [0.52, 0.6], [0.5, 0.92], [0.04, 1.04]]] },
  "4": { w: 0.56, s: [[[0.4, 1.14], [0.4, -0.1], [0.02, 0.72], [0.56, 0.72]]] },
  "5": { w: 0.56, s: [[[0.5, -0.06], [0.08, 0.02], [0.06, 0.44], [0.5, 0.52], [0.5, 0.94], [0.04, 1.04]]] },
  "6": { w: 0.56, s: [[[0.46, -0.08], [0.06, 0.5], [0.06, 0.94], [0.5, 1.04], [0.52, 0.56], [0.08, 0.52]]] },
  "7": { w: 0.56, s: [[[0.04, 0.02], [0.54, -0.06], [0.22, 1.12]]] },
  "8": { w: 0.56, s: [[[0.28, -0.08], [0.5, 0.22], [0.06, 0.74], [0.28, 1.08], [0.5, 0.74], [0.06, 0.22], [0.28, -0.08]]] },
  "9": { w: 0.56, s: [[[0.48, 0.48], [0.06, 0.44], [0.06, 0.06], [0.5, -0.04], [0.5, 0.5], [0.1, 1.08]]] },
}
/** Width of a word in letter units (one unit = cap height). */
const wordUnits = (word: string) => {
  const chars = Array.from(word)
  return chars.reduce((w, ch, i) => w + (RUNES[ch] ? RUNES[ch].w : SPACE) + (i < chars.length - 1 ? GAP : 0), 0)
}
// #endregion

type Stroke = { pts: Pt[]; cum: number[]; len: number }
type Spark = { x: number; y: number; a: number }

const layoutWord = (word: string, u: number, left: number, cy: number) => {
  const out = [] as Stroke[]
  let x = left
  for (const ch of Array.from(word)) {
    const g = RUNES[ch]
    if (g) {
      for (const poly of g.s) {
        const pts = poly.map(([px, py]) => [x + px * u, cy + (py - 0.5) * u] as Pt)
        const cum = [0]
        for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
        out.push({ pts, cum, len: cum[cum.length - 1] })
      }
    }
    x += ((g ? g.w : SPACE) + GAP) * u
  }
  return out
}

const pointAt = (s: Stroke, f: number): Pt => {
  const d = f * s.len
  for (let i = 1; i < s.pts.length; i++) {
    if (d <= s.cum[i] + 1e-6) {
      const r = (d - s.cum[i - 1]) / Math.max(1e-6, s.cum[i] - s.cum[i - 1])
      return [s.pts[i - 1][0] + (s.pts[i][0] - s.pts[i - 1][0]) * r, s.pts[i - 1][1] + (s.pts[i][1] - s.pts[i - 1][1]) * r]
    }
  }
  return s.pts[s.pts.length - 1]
}

const tracePart = (ctx: CanvasRenderingContext2D, s: Stroke, a: number, b: number) => {
  const da = a * s.len
  const db = b * s.len
  const first = pointAt(s, a)
  ctx.moveTo(first[0], first[1])
  for (let i = 1; i < s.pts.length; i++) {
    if (s.cum[i] <= da) continue
    if (s.cum[i - 1] >= db) break
    if (s.cum[i] < db) ctx.lineTo(s.pts[i][0], s.pts[i][1])
  }
  const last = pointAt(s, b)
  ctx.lineTo(last[0], last[1])
}

const distToStroke = (s: Stroke, x: number, y: number) => {
  let best = Infinity
  for (let i = 1; i < s.pts.length; i++) {
    const [ax, ay] = s.pts[i - 1]
    const [bx, by] = s.pts[i]
    const dx = bx - ax
    const dy = by - ay
    const r = clamp01(((x - ax) * dx + (y - ay) * dy) / Math.max(1e-6, dx * dx + dy * dy))
    best = Math.min(best, Math.hypot(ax + dx * r - x, ay + dy * r - y))
  }
  return best
}

const GOLD_DEEP = "#9a7842"
const GOLD_MID = "#cfa96b"
const GOLD_LIGHT = "#f0d9a4"
const COUNT_COLOR = "#cdb58a"
const ASH: [number, number, number] = [138, 130, 126]
const GILT: [number, number, number] = [240, 217, 164]

const goldGradient = (ctx: CanvasRenderingContext2D, x0: number, x1: number, sheen: number) => {
  const g = ctx.createLinearGradient(x0, 0, Math.max(x0 + 1, x1), 0)
  g.addColorStop(0, GOLD_DEEP)
  g.addColorStop(clamp01(sheen - 0.22), GOLD_MID)
  g.addColorStop(clamp01(sheen), GOLD_LIGHT)
  g.addColorStop(clamp01(sheen + 0.22), GOLD_MID)
  g.addColorStop(1, GOLD_DEEP)
  return g
}

/** Draws the visible part [a, b] of each stroke; returns the spark at the writing tip. */
const inscribe = (ctx: CanvasRenderingContext2D, strokes: Stroke[], seg: (i: number) => [number, number], lw: number, paint: CanvasGradient | string, writing: boolean) => {
  ctx.strokeStyle = paint
  ctx.lineWidth = lw
  ctx.lineCap = "butt"
  ctx.lineJoin = "miter"
  let spark = null as Spark | null
  strokes.forEach((s, i) => {
    const [a, b] = seg(i)
    if (b <= a + 0.0005) return
    ctx.beginPath()
    tracePart(ctx, s, a, b)
    ctx.stroke()
    if (writing && b > 0 && b < 1) {
      const p = pointAt(s, b)
      spark = { x: p[0], y: p[1], a: Math.pow(Math.sin(Math.PI * b), 0.5) }
    }
  })
  return spark
}

/** Clears in device pixels: a CSS-pixel clearRect at a fractional DPR leaves the last column uncleared. */
const wipe = (ctx: CanvasRenderingContext2D, s: number) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.setTransform(s, 0, 0, s, 0, 0)
}

const drawSpark = (ctx: CanvasRenderingContext2D, sp: Spark, r: number) => {
  const g = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, r)
  g.addColorStop(0, "rgba(255,244,214," + (0.95 * sp.a).toFixed(3) + ")")
  g.addColorStop(0.25, "rgba(240,200,120," + (0.55 * sp.a).toFixed(3) + ")")
  g.addColorStop(1, "rgba(240,200,120,0)")
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2)
  ctx.fill()
}

const DASH_H = [0.18, 0.05, 0.03, 0.05, 0.42, 0.07, 0.02, 0.06]
const DASH_V = [0.04, 0.03, 0.24, 0.05, 0.02, 0.1, 0.09, 0.06]

/**
 * A dash-dot gold rule from `origin` out to x0 and x1, fading at both ends.
 * `fit` (0 to 1) stretches the pattern on each side so it ends on a whole dash exactly at x0 and x1.
 */
const drawRule = (ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, origin: number, du: number, lw: number, fade: number, fit = 0) => {
  if (x1 - x0 < 0.5) return
  const g = ctx.createLinearGradient(x0, 0, x1, 0)
  const f = Math.min(0.45, Math.max(0.001, fade))
  g.addColorStop(0, "rgba(191,154,92,0)")
  g.addColorStop(f, "rgba(205,170,108,0.85)")
  g.addColorStop(1 - f, "rgba(205,170,108,0.85)")
  g.addColorStop(1, "rgba(191,154,92,0)")
  ctx.strokeStyle = g
  ctx.lineWidth = lw
  ctx.lineCap = "butt"
  const o = Math.min(x1, Math.max(x0, origin))
  const period = DASH_H.reduce((a, b) => a + b, 0)
  for (const end of [x0, x1]) {
    const len = Math.abs(end - o)
    if (len < 0.5) continue
    // n whole periods plus the first dash lands the pattern on the end point
    const n = Math.max(1, Math.round((len - DASH_H[0] * du) / (period * du)))
    const d = du + (len / (n * period + DASH_H[0]) - du) * fit
    ctx.setLineDash(DASH_H.map((v) => v * d))
    ctx.beginPath()
    ctx.moveTo(o, y)
    ctx.lineTo(end, y)
    ctx.stroke()
  }
  ctx.setLineDash([])
}

const drawRuleV = (ctx: CanvasRenderingContext2D, x: number, y: number, up: number, down: number, du: number, lw: number) => {
  if (up + down < 0.5) return
  const g = ctx.createLinearGradient(0, y - up, 0, y + down)
  g.addColorStop(0, "rgba(191,154,92,0)")
  g.addColorStop(0.16, "rgba(205,170,108,0.85)")
  g.addColorStop(0.84, "rgba(205,170,108,0.85)")
  g.addColorStop(1, "rgba(191,154,92,0)")
  ctx.strokeStyle = g
  ctx.lineWidth = lw
  ctx.setLineDash(DASH_V.map((d) => d * du))
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x, y - up)
  ctx.moveTo(x, y)
  ctx.lineTo(x, y + down)
  ctx.stroke()
  ctx.setLineDash([])
}

/* ------------------------------------------------------------ chalky wear */

const hash = (x: number, y: number) => {
  let v = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  v = Math.imul(v ^ (v >>> 13), 1274126177)
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296
}
// Value noise that repeats every px by py cells, so the wear tile has no seams.
const pnoise = (x: number, y: number, px: number, py: number) => {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const w = (i: number, j: number) => hash(((i % px) + px) % px, ((j % py) + py) % py)
  const a = w(xi, yi)
  const b = w(xi + 1, yi)
  const c = w(xi, yi + 1)
  const d = w(xi + 1, yi + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
const TILE = 512
/** Plate ink is baked this much taller than the plate, so it can drift behind the gold as the plate scrolls. */
const PLATE_OVER = 1.16
/** Each plate's weather: [oxblood, bone]. Smoke and blood, ash and bone, embers in the dark. */
const PLATE_TONES: [number, number][] = [
  [1.3, 0.5],
  [0.3, 1.15],
  [0.75, 0.22],
]
let wearTile = null as HTMLCanvasElement | null
/** One seamless tile, baked once: its opaque pixels are what gets knocked out of the gold. */
const getWear = () => {
  if (wearTile) return wearTile
  const c = document.createElement("canvas")
  c.width = TILE
  c.height = TILE
  const x = c.getContext("2d")
  if (!x) return c
  const img = x.createImageData(TILE, TILE)
  const d = img.data
  for (let j = 0; j < TILE; j++) {
    for (let i = 0; i < TILE; i++) {
      const blotch = pnoise((i * 23) / TILE, (j * 23) / TILE, 23, 23)
      const speck = hash(i, j) > 0.98 - blotch * 0.3
      const scar = pnoise((i * 10) / TILE + 9, (j * 56) / TILE, 10, 56) > 0.8 && hash(i + 7, j + 3) > 0.35
      if (speck || scar) d[(j * TILE + i) * 4 + 3] = 255
    }
  }
  x.putImageData(img, 0, 0)
  wearTile = c
  return c
}
const patterns = new WeakMap<CanvasRenderingContext2D, CanvasPattern | null>()
/** Knocks the wear out of everything drawn so far. `scale` grows the chalk with the lettering. */
const wearOut = (ctx: CanvasRenderingContext2D, w: number, h: number, scale = 1) => {
  if (!patterns.has(ctx)) patterns.set(ctx, ctx.createPattern(getWear(), "repeat"))
  const pat = patterns.get(ctx)
  if (!pat) return
  const s = Math.min(2.4, Math.max(1, scale))
  ctx.globalCompositeOperation = "destination-out"
  ctx.fillStyle = pat
  // Each band of about one letter gets its own offset, so scars never line up across a word.
  const band = Math.max(48, s * 120)
  for (let x = 0, i = 0; x < w; x += band, i++) {
    pat.setTransform(new DOMMatrix([s, 0, 0, s, hash(i, 7) * TILE, hash(i, 11) * TILE]))
    ctx.fillRect(x, 0, Math.min(band, w - x), h)
  }
  ctx.globalCompositeOperation = "source-over"
}

/* ---------------------------------------------------------------- the ink */

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"
const FRAG = `precision highp float;
uniform vec2 uRes;uniform float uT,uVis,uProg,uCalm,uDrift,uSeed;uniform vec3 uSpark;uniform vec4 uPool;uniform vec2 uTone;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(17.1,9.7);a*=.5;}return s;}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;
  vec2 p=vec2(uv.x*asp,uv.y)*1.5+vec2(uSeed*7.31,uSeed*3.17-uDrift);float t=uT;
  vec2 q=vec2(fbm(p+vec2(0.,t*.025)),fbm(p+vec2(5.2,1.3)-t*.02));
  vec2 w=vec2(fbm(p+2.6*q+vec2(1.7,9.2)+t*.015),fbm(p+2.6*q+vec2(8.3,2.8)-t*.012));
  float f=fbm(p+2.6*w);
  float bl=smoothstep(.7,.0,length((uv-vec2(0.,.36))*vec2(asp*.8,1.2)));
  float br=smoothstep(.6,.0,length((uv-vec2(1.,1.))*vec2(asp*.8,1.)));
  float bias=max(bl,br*.9);
  float dens=f*1.25+bias*.6-.34;
  float bone=min(1.,smoothstep(.5,.86,dens)*(.12+.88*uProg)*uTone.y);
  float blood=smoothstep(.4,.72,fbm(p*1.1+w*2.+9.)+bias*.3)*(.3+.7*uProg)*(1.-bone*.7)*uTone.x;
  vec3 black=vec3(.028,.024,.027),boneC=vec3(.86,.8,.79),bloodC=vec3(.37,.07,.09),ash=vec3(.13,.13,.14);
  vec3 c=mix(black,ash*(.5+f),smoothstep(.3,.7,f)*.6);
  c=mix(c,bloodC,blood*.85);
  c=mix(c,boneC,bone);
  float pool=smoothstep(.5,1.15,length((uv-uPool.xy)/uPool.zw));
  c*=mix(.06,1.,pool);
  c*=1.-.55*uCalm;
  float sd=distance(vec2(uv.x*asp,uv.y),vec2(uSpark.x*asp,uSpark.y));
  c+=vec3(1.,.72,.38)*uSpark.z*(exp(-sd*sd*900.)*(.12+.5*dot(c,vec3(.33)))+exp(-sd*sd*40.)*.05);
  c+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*.05;
  c*=1.-.7*dot(uv-.5,uv-.5);
  gl_FragColor=vec4(c*uVis,1.);
}`

type Ink = { gl: WebGLRenderingContext; loc: Record<string, WebGLUniformLocation | null> }
type InkFrame = { w: number; h: number; t: number; vis: number; prog: number; calm: number; drift: number; seed: number; spark: [number, number, number]; pool: [number, number, number, number]; tone: [number, number] }

const makeInk = (cv: HTMLCanvasElement): Ink | null => {
  let gl = null as WebGLRenderingContext | null
  try {
    gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" })
  } catch {
    gl = null
  }
  if (!gl || gl.isContextLost()) return null
  const mk = (type: number, s: string) => {
    const sh = gl!.createShader(type)
    if (!sh) return null
    gl!.shaderSource(sh, s)
    gl!.compileShader(sh)
    return sh
  }
  const vs = mk(gl.VERTEX_SHADER, VERT)
  const fs = mk(gl.FRAGMENT_SHADER, FRAG)
  const prog = gl.createProgram()
  if (!vs || !fs || !prog) return null
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const a = gl.getAttribLocation(prog, "p")
  gl.enableVertexAttribArray(a)
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
  const loc = {} as Record<string, WebGLUniformLocation | null>
  for (const k of ["uRes", "uT", "uVis", "uProg", "uCalm", "uDrift", "uSeed", "uSpark", "uPool", "uTone"]) loc[k] = gl.getUniformLocation(prog, k)
  return { gl, loc }
}

const paintInk = (ink: Ink, f: InkFrame) => {
  const { gl, loc } = ink
  gl.viewport(0, 0, f.w, f.h)
  gl.uniform2f(loc.uRes, f.w, f.h)
  gl.uniform1f(loc.uT, f.t)
  gl.uniform1f(loc.uVis, f.vis)
  gl.uniform1f(loc.uProg, f.prog)
  gl.uniform1f(loc.uCalm, f.calm)
  gl.uniform1f(loc.uDrift, f.drift)
  gl.uniform1f(loc.uSeed, f.seed)
  gl.uniform3f(loc.uSpark, f.spark[0], f.spark[1], f.spark[2])
  gl.uniform4f(loc.uPool, f.pool[0], f.pool[1], f.pool[2], f.pool[3])
  gl.uniform2f(loc.uTone, f.tone[0], f.tone[1])
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}

/* -------------------------------------------------------------------- css */

const CSS = `
.gr-root{position:relative;width:100%;box-sizing:border-box;container:gr/inline-size;overflow:clip;background:var(--color-background);color:var(--color-foreground);font-family:"Palatino Linotype",Palatino,"Book Antiqua","URW Palladio L",P052,Georgia,serif;font-size:17px;line-height:1.55;-webkit-font-smoothing:antialiased;--g:clamp(20px,4.2cqw,60px);--gr-mono:ui-monospace,SFMono-Regular,"Cascadia Mono",Menlo,Consolas,monospace;--gr-ease:cubic-bezier(.22,.7,.18,1)}
.gr-root :where(*,*::before,*::after){box-sizing:border-box}
.gr-root :where(p,h1,h2,h3){margin:0;font-size:inherit;font-weight:inherit}
.gr-root :where(a){color:inherit;text-decoration:none}
.gr-root :where(button){font:inherit;color:inherit;text-transform:inherit;letter-spacing:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer}
.gr-root :where(a,button):focus-visible{outline:1px solid #f0d9a4;outline-offset:4px}
.gr-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.gr-inkwrap{position:sticky;top:0;height:100vh;margin-bottom:-100vh;z-index:0;pointer-events:none}
.gr-root canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block;max-width:none}
.gr-label{font-family:var(--gr-mono);font-size:12px;line-height:1.4;letter-spacing:.28em;text-transform:uppercase;text-shadow:0 0 3px rgba(7,6,7,.9),0 0 10px rgba(7,6,7,.85),0 0 18px rgba(7,6,7,.6)}

.gr-nav{position:sticky;top:0;z-index:30;height:64px;margin-bottom:-64px}
.gr-nav-in{position:relative;height:100%;display:flex;align-items:center;gap:30px;padding:0 var(--g);border-bottom:1px solid transparent;transition:background-color .5s ease,border-color .5s ease}
.gr-nav-in::before{content:"";position:absolute;left:0;right:0;top:0;height:120px;background:linear-gradient(rgba(7,6,7,.9),rgba(7,6,7,.6) 50%,rgba(7,6,7,0));pointer-events:none;z-index:-1;transition:opacity .5s ease}
.gr-solid .gr-nav-in::before{opacity:0}
.gr-solid .gr-nav-in{background:#080708;border-color:var(--color-border)}
.gr-logo{display:flex;align-items:center;gap:14px;color:var(--color-foreground);white-space:nowrap}
.gr-logo svg{width:13px;height:20px;flex:none;overflow:visible}
.gr-sp{flex:1}
.gr-links{position:relative;display:flex;gap:30px}
.gr-links a{padding:10px 0;color:var(--color-muted-foreground);transition:color .35s ease}
.gr-links a:hover,.gr-links a[aria-current]{color:var(--color-foreground)}
.gr-mark{position:absolute;left:0;bottom:2px;width:10px;height:1px;background:var(--color-primary);opacity:0;transform-origin:0 0;transition:transform .55s var(--gr-ease),width .55s var(--gr-ease),opacity .35s ease}
.gr-cta{display:inline-flex;align-items:center;height:40px;padding:0 15px 0 18px;border-radius:2px;background:var(--color-primary);color:#140f0a;text-shadow:none;white-space:nowrap;transition:background-color .35s ease}
.gr-cta:hover{background:#e3c78f}
.gr-menu-btn{display:none;align-items:center;height:40px;padding:0 4px;color:var(--color-foreground)}
.gr-menu{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;padding:0 var(--g) 40px;background:#070607;opacity:0;visibility:hidden;transition:opacity .4s ease,visibility 0s linear .4s}
.gr-menu.gr-open{opacity:1;visibility:visible;transition:opacity .4s ease}
.gr-menu-top{height:64px;display:flex;align-items:center;justify-content:space-between}
.gr-menu nav{display:grid;gap:6px;margin-top:auto}
.gr-menu nav a{font-size:clamp(26px,3.3cqw,46px);line-height:1.3;color:var(--color-foreground);border-bottom:1px solid var(--color-border);padding:10px 0}
.gr-menu .gr-cta{margin-top:28px;align-self:flex-start}

.gr-hero{position:relative;z-index:1;overflow:hidden}
.gr-count{position:absolute;margin:0;font-family:var(--gr-mono);font-size:12px;line-height:1;letter-spacing:.32em;font-variant-numeric:tabular-nums;white-space:nowrap;color:#cdb58a;opacity:0}
.gr-copy{position:absolute;left:var(--g);right:var(--g);bottom:clamp(36px,8vh,80px)}
.gr-lede{margin-left:50%;max-width:30em;padding-left:20px;color:var(--color-foreground)}

.gr-about,.gr-work,.gr-foot{position:relative;z-index:1;scroll-margin-top:64px}
.gr-about{padding:clamp(120px,22vh,240px) var(--g) clamp(64px,12vh,140px)}
.gr-say{max-width:24em;margin:0 auto;font-size:clamp(26px,3.3cqw,46px);line-height:1.56;color:rgb(138,130,126)}

.gr-work{display:grid;gap:clamp(80px,15vh,170px);padding:clamp(40px,8vh,96px) var(--g) clamp(48px,8vh,96px)}
.gr-row{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:clamp(28px,4.4cqw,72px);align-items:end}
.gr-row:nth-child(even){grid-template-columns:minmax(0,5fr) minmax(0,7fr)}
.gr-row:nth-child(even) .gr-plate{order:2}
.gr-plate{position:relative;display:block;aspect-ratio:16/10;overflow:hidden;background:#0b090a}
.gr-plate canvas.gr-plate-ink{top:-8%;height:116%}
.gr-plate::after{content:"";position:absolute;inset:0;border:1px solid var(--color-border);pointer-events:none;transition:border-color .45s ease}
.gr-row.gr-hot .gr-plate::after{border-color:rgba(240,217,164,.6)}
.gr-meta{display:grid;gap:16px;padding-bottom:2px}
.gr-by{display:flex;justify-content:space-between;gap:16px;padding-top:14px;border-top:1px solid var(--color-border)}
.gr-meta .gr-label{color:var(--color-muted-foreground);transition:color .45s ease}
.gr-row.gr-hot .gr-meta .gr-label{color:var(--color-primary)}
.gr-kind{font-size:clamp(26px,3.3cqw,46px);line-height:1.18;color:var(--color-foreground)}
.gr-note{max-width:26em;color:var(--color-muted-foreground)}

.gr-foot{padding:clamp(80px,12vh,140px) var(--g) 0}
.gr-close{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:40px;align-items:end}
.gr-close-h{font-size:clamp(26px,3.3cqw,46px);line-height:1.22;color:var(--color-foreground)}
.gr-close-cta{color:var(--color-primary);background-image:linear-gradient(currentColor,currentColor);background-repeat:no-repeat;background-position:0 96%;background-size:0% 1px;transition:background-size .7s var(--gr-ease)}
.gr-close-cta:hover,.gr-close-cta:focus-visible{background-size:100% 1px}
.gr-cols{display:grid;grid-template-columns:repeat(3,auto);justify-content:end;gap:clamp(28px,4cqw,64px)}
.gr-col{display:grid;gap:10px;align-content:start}
.gr-col .gr-label{color:var(--color-muted-foreground);margin-bottom:4px}
.gr-col a{color:var(--color-foreground);transition:color .35s ease}
.gr-col a:hover{color:#f0d9a4}
.gr-base{display:flex;justify-content:space-between;align-items:center;gap:20px;margin-top:clamp(60px,11vh,120px);padding:18px 0;border-top:1px solid var(--color-border);color:var(--color-muted-foreground)}
.gr-base button{color:var(--color-muted-foreground);transition:color .35s ease}
.gr-base button:hover{color:var(--color-foreground)}
.gr-big{position:relative;width:100%;margin-top:clamp(28px,6vh,60px);touch-action:pan-y}

@container gr (max-width:760px){
  .gr-links,.gr-nav-cta{display:none}
  .gr-menu-btn{display:inline-flex}
  .gr-lede{margin-left:0;padding-left:0}
  .gr-row,.gr-row:nth-child(even){grid-template-columns:minmax(0,1fr);gap:24px}
  .gr-row:nth-child(even) .gr-plate{order:0}
  .gr-close{grid-template-columns:minmax(0,1fr);gap:48px}
  .gr-cols{grid-template-columns:minmax(0,1fr) minmax(0,1fr);justify-content:stretch;row-gap:36px}
  .gr-col-mail{grid-column:1/-1}
}
@container gr (max-width:420px){
  .gr-base{flex-direction:column;align-items:flex-start}
}
@media (max-height:520px) and (min-width:560px){
  .gr-sp{order:-1}
  .gr-copy{bottom:64px}
}
@media (prefers-reduced-motion:reduce){
  .gr-root *{transition-duration:.01s!important}
}
`

const PALETTE = {
  "--color-background": "#070607",
  "--color-foreground": "#e3d8d3",
  "--color-muted-foreground": "#bcb2aa",
  "--color-border": "rgba(207,169,107,0.3)",
  "--color-primary": "#cfa96b",
} as React.CSSProperties

const RuneK = () => (
  <svg viewBox="-0.06 -0.16 0.66 1.42" aria-hidden="true">
    {RUNES.K.s.map((poly, i) => (
      <polyline key={i} points={poly.map((p) => p.join(",")).join(" ")} fill="none" stroke={GOLD_MID} strokeWidth={0.1} strokeLinejoin="miter" />
    ))}
  </svg>
)

/* -------------------------------------------------------------- component */

export default function GiltRuneTemplate({
  height = "100svh",
  intro = true,
  wordmark = "KEDHAR",
  name = "Kedhareswer Naidu",
  email = EMAIL,
  lede = LEDE,
  statement = STATEMENT,
  projects = PROJECTS,
  className,
}: GiltRuneTemplateProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const inkWrapRef = React.useRef(null as HTMLDivElement | null)
  const inkRef = React.useRef(null as HTMLCanvasElement | null)
  const navRef = React.useRef(null as HTMLElement | null)
  const linksRef = React.useRef(null as HTMLDivElement | null)
  const markRef = React.useRef(null as HTMLSpanElement | null)
  const heroRef = React.useRef(null as HTMLElement | null)
  const heroCvRef = React.useRef(null as HTMLCanvasElement | null)
  const copyRef = React.useRef(null as HTMLDivElement | null)
  const ledeRef = React.useRef(null as HTMLParagraphElement | null)
  const countRef = React.useRef(null as HTMLSpanElement | null)
  const afterRef = React.useRef(null as HTMLDivElement | null)
  const sayRef = React.useRef(null as HTMLElement | null)
  const sayTextRef = React.useRef(null as HTMLParagraphElement | null)
  const sayCvRef = React.useRef(null as HTMLCanvasElement | null)
  const bigRef = React.useRef(null as HTMLDivElement | null)
  const bigCvRef = React.useRef(null as HTMLCanvasElement | null)
  const menuBtnRef = React.useRef(null as HTMLButtonElement | null)
  const menuRef = React.useRef(null as HTMLDivElement | null)
  const [menu, setMenu] = React.useState(false)
  const menuWasOpen = React.useRef(false)

  const word = wordmark.toUpperCase()
  const words = statement.split(/\s+/).filter(Boolean)
  const projectKey = projects.map((p) => p.title).join("|")

  // The menu dialog: Escape closes it, focus moves in, and returns to the button.
  React.useEffect(() => {
    if (menu) {
      menuWasOpen.current = true
      const first = menuRef.current?.querySelector("a,button") as HTMLElement | null
      first?.focus({ preventScroll: true })
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setMenu(false)
        if (e.key === "Tab" && menuRef.current) {
          const items = Array.from(menuRef.current.querySelectorAll("a,button")) as HTMLElement[]
          const i = items.indexOf(document.activeElement as HTMLElement)
          if (e.shiftKey && i <= 0) {
            e.preventDefault()
            items[items.length - 1].focus()
          } else if (!e.shiftKey && i === items.length - 1) {
            e.preventDefault()
            items[0].focus()
          }
        }
      }
      window.addEventListener("keydown", onKey)
      return () => window.removeEventListener("keydown", onKey)
    }
    if (menuWasOpen.current) {
      menuWasOpen.current = false
      menuBtnRef.current?.focus({ preventScroll: true })
    }
  }, [menu])

  React.useEffect(() => {
    const root = rootRef.current
    const inkWrap = inkWrapRef.current
    const inkCv = inkRef.current
    const nav = navRef.current
    const links = linksRef.current
    const mark = markRef.current
    const hero = heroRef.current
    const heroCv = heroCvRef.current
    const copy = copyRef.current
    const ledeEl = ledeRef.current
    const count = countRef.current
    const after = afterRef.current
    const say = sayRef.current
    const sayText = sayTextRef.current
    const sayCv = sayCvRef.current
    const big = bigRef.current
    const bigCv = bigCvRef.current
    if (!root || !inkWrap || !inkCv || !nav || !links || !mark || !hero || !heroCv || !copy || !ledeEl || !count || !after || !say || !sayText || !sayCv || !big || !bigCv) return
    const hctx = heroCv.getContext("2d")
    const sctx = sayCv.getContext("2d")
    const bctx = bigCv.getContext("2d")
    if (!hctx || !sctx || !bctx) return

    const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const wW = wordUnits(word)
    const wordMarks = buildSchedule(layoutWord(word, 1, 0, 0).map((s) => s.len))
    const ink = makeInk(inkCv)
    const flat = ink ? null : inkCv.getContext("2d")

    type Plate = {
      a: HTMLAnchorElement
      row: HTMLElement
      bake: HTMLCanvasElement
      cv: HTMLCanvasElement
      ctx: CanvasRenderingContext2D
      text: string
      marks: number[][]
      strokes: Stroke[]
      u: number
      w: number
      h: number
      bakedW: number
      write: number
      mode: number
      seen: boolean
      hot: boolean
      px: number
      pon: boolean
      glow: number
      sheen: number
    }
    const plates = [] as Plate[]
    ;(Array.from(root.querySelectorAll(".gr-plate")) as HTMLAnchorElement[]).forEach((a, i) => {
      const bake = a.querySelector(".gr-plate-ink") as HTMLCanvasElement | null
      const cv = a.querySelector(".gr-plate-cv") as HTMLCanvasElement | null
      const ctx = cv?.getContext("2d")
      const row = a.closest(".gr-row") as HTMLElement | null
      if (!bake || !cv || !ctx || !row) return
      const text = (projects[i]?.title ?? "").toUpperCase()
      plates.push({ a, row, bake, cv, ctx, text, marks: buildSchedule(layoutWord(text, 1, 0, 0).map((s) => s.len)), strokes: [], u: 0, w: 0, h: 0, bakedW: 0, write: 0, mode: 0, seen: false, hot: false, px: 0, pon: false, glow: 0, sheen: 0.3 })
    })

    // ---- layout (offsets, not rects: the copy may still be rising)
    let dpr = 1
    let vw = 0
    let vh = 0
    let W = 0
    let H = 0
    let navH = 64
    let g = 20
    let ruleY1 = 0
    let tickX1 = 0
    let u0 = 1
    let cx0 = 0
    let cy0 = 0
    let u1 = 1
    let cy1 = 0
    let heroBlockBottom = 0
    type Line = { x0: number; x1: number; y: number; top: number; words: { el: HTMLElement; l: number; w: number; f: number }[] }
    let lines = [] as Line[]
    let sayW = 0
    let sayH = 0
    let sayFs = 40
    let bw = 0
    let bh = 0
    let bigStrokes = [] as Stroke[]
    let uB = 1
    let linkBoxes = [] as { el: HTMLAnchorElement; x: number; w: number }[]

    const sizeCanvas = (cv: HTMLCanvasElement, w: number, h: number, s: number) => {
      const cw = Math.max(1, Math.round(w * s))
      const ch = Math.max(1, Math.round(h * s))
      if (cv.width !== cw) cv.width = cw
      if (cv.height !== ch) cv.height = ch
    }

    const bakePlates = () => {
      const need = plates.filter((p) => p.w > 1 && Math.abs(p.w - p.bakedW) > 4)
      if (!need.length) return
      const off = document.createElement("canvas")
      const ink2 = makeInk(off)
      need.forEach((p) => {
        const s = Math.min(dpr, 1.5)
        const w = Math.max(2, Math.round(p.w * s))
        const h = Math.max(2, Math.round(p.h * PLATE_OVER * s))
        p.bake.width = w
        p.bake.height = h
        const c = p.bake.getContext("2d")
        if (!c) return
        const i = plates.indexOf(p)
        if (ink2) {
          off.width = w
          off.height = h
          paintInk(ink2, { w, h, t: 3 + i * 4.7, vis: 1, prog: [0.95, 0.7, 0.85][i % 3], calm: 0, drift: 0, seed: 1.3 + i * 2.71, spark: [0.5, 0.5, 0], pool: [0.5, 0.5, 0.46, 0.34 / PLATE_OVER], tone: PLATE_TONES[i % 3] })
          c.drawImage(off, 0, 0)
        } else {
          c.fillStyle = "#0b090a"
          c.fillRect(0, 0, w, h)
        }
        p.bakedW = p.w
      })
      const lose = ink2?.gl.getExtension("WEBGL_lose_context")
      lose?.loseContext()
    }

    const layout = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      vw = inkWrap.clientWidth
      vh = inkWrap.clientHeight
      if (!vw || !vh) return
      const k = Math.min(0.6, 1400 / Math.max(vw, vh))
      sizeCanvas(inkCv, vw, vh, k)

      W = hero.clientWidth
      H = hero.clientHeight
      sizeCanvas(heroCv, W, H, dpr)
      navH = nav.offsetHeight
      g = copy.offsetLeft
      ruleY1 = copy.offsetTop - 22
      tickX1 = copy.offsetLeft + ledeEl.offsetLeft
      u0 = Math.min(((W < 640 ? 0.84 : 0.56) * W) / wW, H * 0.26)
      cx0 = W / 2
      cy0 = H / 2
      // the lettering's ink (stroke width included) never crosses the gutters
      const target = Math.min((W < 640 ? 0.9 : 0.86) * W, W - 2 * g)
      u1 = Math.max(6, Math.min(target / (wW + 0.08), (ruleY1 - 22 - navH - 18) / 1.36))
      cy1 = ruleY1 - 22 - 0.7 * u1
      heroBlockBottom = copy.offsetTop + copy.offsetHeight
      count.style.left = Math.round(cx0 + 14) + "px"
      count.style.top = Math.round(cy0 + u0 * 1.02) + "px"

      // the statement: words grouped into lines by their offsets
      sayW = say.clientWidth
      sayH = say.clientHeight
      sizeCanvas(sayCv, sayW, sayH, dpr)
      sayFs = parseFloat(getComputedStyle(sayText).fontSize) || 40
      const sayLh = parseFloat(getComputedStyle(sayText).lineHeight) || sayFs * 1.56
      lines = []
      for (const el of Array.from(sayText.querySelectorAll(".gr-w")) as HTMLElement[]) {
        const top = el.offsetTop
        const left = el.offsetLeft
        const w = el.offsetWidth
        const h = el.offsetHeight
        let line = lines[lines.length - 1]
        if (!line || Math.abs(line.top - top) > h * 0.4) {
          // the rule runs through the middle of the gap between this line's ink and the next
          line = { x0: left, x1: left + w, y: top + h + Math.max(2, (sayLh - h) / 2) - 2, top, words: [] }
          lines.push(line)
        }
        line.x0 = Math.min(line.x0, left)
        line.x1 = Math.max(line.x1, left + w)
        line.words.push({ el, l: left, w, f: -1 })
      }

      // plates
      for (const p of plates) {
        p.w = p.a.clientWidth
        p.h = p.a.clientHeight
        sizeCanvas(p.cv, p.w, p.h, dpr)
        const pw = wordUnits(p.text)
        p.u = Math.min((p.w * 0.72) / Math.max(pw, 0.5), p.h * 0.3)
        p.strokes = layoutWord(p.text, p.u, p.w / 2 - (pw * p.u) / 2, p.h * 0.5)
      }
      bakePlates()

      // the closing wordmark, inset by half a stroke so its ink stays inside the gutters
      bw = big.clientWidth
      bh = big.clientHeight
      sizeCanvas(bigCv, bw, bh, dpr)
      uB = bw / (wW + 0.08)
      bigStrokes = layoutWord(word, uB, 0.04 * uB, 0.66 * uB)

      // nav marker metrics (mono caps carry trailing tracking: end on the last glyph)
      linkBoxes = (Array.from(links.querySelectorAll("a")) as HTMLAnchorElement[]).map((el) => {
        const ls = parseFloat(getComputedStyle(el).letterSpacing) || 0
        return { el, x: el.offsetLeft, w: el.offsetWidth - ls }
      })
      drawn = -1
    }

    // ---- state
    let clock = intro && !reduce ? 0 : BEATS.end
    let inkTime = 4
    let last = performance.now()
    let raf = 0
    let drawn = -1
    let busy = clock < BEATS.end
    let sheen = 0.3
    let sayP = reduce ? 1 : 0
    let footWrite = reduce ? 1 : 0
    let footSeen = reduce
    const footA = [] as number[]
    const footB = [] as number[]
    let drift = 0
    const spark = { x: 0.5, y: 0.5, a: 0 }
    const hp = { x: 0, y: 0, on: false }
    const fp = { x: 0, y: 0, on: false, until: 0 }
    let solid = false
    let active = -1
    const styleCache = new Map<HTMLElement, string>()
    const setStyle = (el: HTMLElement, css: string) => {
      if (styleCache.get(el) === css) return
      styleCache.set(el, css)
      el.style.cssText = css
    }
    if (reduce) plates.forEach((p) => ((p.seen = true), (p.write = 1)))
    root.setAttribute("aria-busy", busy ? "true" : "false")

    // ---- pointer
    const onHeroMove = (e: PointerEvent) => {
      const r = hero.getBoundingClientRect()
      hp.x = e.clientX - r.left
      hp.y = e.clientY - r.top
      hp.on = e.pointerType !== "touch"
    }
    const onHeroLeave = () => (hp.on = false)
    const onBigMove = (e: PointerEvent) => {
      const r = big.getBoundingClientRect()
      fp.x = e.clientX - r.left
      fp.y = e.clientY - r.top
      fp.on = true
      if (e.pointerType === "touch") fp.until = performance.now() + 700
    }
    const onBigLeave = (e: PointerEvent) => {
      if (e.pointerType !== "touch") fp.on = false
    }
    hero.addEventListener("pointermove", onHeroMove)
    hero.addEventListener("pointerleave", onHeroLeave)
    big.addEventListener("pointermove", onBigMove)
    big.addEventListener("pointerdown", onBigMove)
    big.addEventListener("pointerleave", onBigLeave)
    const plateOff = [] as (() => void)[]
    plates.forEach((p) => {
      const on = () => {
        p.hot = true
        p.row.classList.add("gr-hot")
        if (!reduce && p.mode === 0 && p.write >= 1) p.mode = 2
      }
      const off = () => {
        p.hot = false
        p.pon = false
        p.row.classList.remove("gr-hot")
      }
      const move = (e: PointerEvent) => {
        if (e.pointerType === "touch") return
        const r = p.a.getBoundingClientRect()
        p.px = e.clientX - r.left
        p.pon = true
      }
      p.a.addEventListener("pointermove", move)
      p.a.addEventListener("pointerenter", on)
      p.a.addEventListener("focus", on)
      p.a.addEventListener("pointerleave", off)
      p.a.addEventListener("blur", off)
      plateOff.push(() => {
        p.a.removeEventListener("pointerenter", on)
        p.a.removeEventListener("focus", on)
        p.a.removeEventListener("pointerleave", off)
        p.a.removeEventListener("blur", off)
        p.a.removeEventListener("pointermove", move)
      })
    })

    // ---- drawing
    const drawHero = (t: number, m: number) => {
      wipe(hctx, dpr)
      const u = u0 + (u1 - u0) * m
      const cy = cy0 + (cy1 - cy0) * m
      const left = cx0 - (wW * u) / 2
      const strokes = layoutWord(word, u, left, cy)
      const write = writeAt(t)
      const sh = sheen
      const sp = inscribe(hctx, strokes, (i) => [0, strokeAt(write, wordMarks[i][0], wordMarks[i][1])], Math.max(2.2, u * 0.07), goldGradient(hctx, left, left + wW * u, sh), write < 1)
      wearOut(hctx, W, H, u / 140)
      // the hairline rules go on after the wear, so their end dashes land exactly on the gutters
      const rp = rulesAt(t)
      if (rp > 0.001) {
        const spanX = W * 0.46
        const spanY = Math.min(H * 0.43, H / 2 - 8)
        const y = cy0 + (ruleY1 - cy0) * m
        const xa = cx0 - spanX * rp + (g - (cx0 - spanX * rp)) * m
        const xb = cx0 + spanX * rp + (W - g - (cx0 + spanX * rp)) * m
        const vx = cx0 + (tickX1 - cx0) * m
        const lw = Math.max(1.5, u0 * 0.03) + (1.5 - Math.max(1.5, u0 * 0.03)) * m
        const du = u0 + (Math.min(u0, 90) - u0) * m
        drawRule(hctx, xa, xb, y, vx, du, lw, 0.16 + (0.0015 - 0.16) * m, smooth((m - 0.8) / 0.2))
        const span = spanY * rp
        drawRuleV(hctx, vx, y, span + (11 - span) * m, span + (11 - span) * m, du, lw)
      }
      if (sp) drawSpark(hctx, sp, u * 0.2)
      return sp
    }

    const drawSay = () => {
      wipe(sctx, dpr)
      const total = lines.reduce((a, l) => a + (l.x1 - l.x0), 0)
      let d = sayP * total
      let sp = null as Spark | null
      for (const l of lines) {
        const len = l.x1 - l.x0
        const run = Math.min(len, Math.max(0, d))
        d -= len
        // a finished line's rule steps back; the one being written stays bright
        sctx.globalAlpha = run >= len - 0.5 ? 0.42 : 1
        if (run > 0.5) drawRule(sctx, l.x0, l.x0 + run, l.y + 2, l.x0, sayFs * 0.9, 1.5, Math.min(0.08, 24 / Math.max(run, 1)))
        sctx.globalAlpha = 1
        const tip = l.x0 + run
        if (run > 0.5 && run < len - 0.5) sp = { x: tip, y: l.y + 2, a: 1 }
        for (const w of l.words) {
          const f = Math.round(clamp01((tip - w.l) / Math.max(1, w.w)) * 16) / 16
          if (f !== w.f) {
            w.f = f
            const c = ASH.map((a, i) => Math.round(a + (GILT[i] - a) * f))
            w.el.style.color = "rgb(" + c.join(",") + ")"
          }
        }
      }
      wearOut(sctx, sayW, sayH)
      if (sp) drawSpark(sctx, sp, sayFs * 0.36)
      return sp
    }

    const drawPlate = (p: Plate) => {
      const c = p.ctx
      wipe(c, dpr)
      const rp = smooth(p.write * 2.4)
      const cy = p.h * 0.5
      drawRule(c, p.w * 0.06 + (p.w * 0.44) * (1 - rp), p.w * 0.94 - (p.w * 0.44) * (1 - rp), cy, p.w / 2, p.u, Math.max(1.2, p.u * 0.03), 0.16)
      const lw = clamp01((p.write - 0.12) / 0.88)
      const pw = wordUnits(p.text)
      const left = p.w / 2 - (pw * p.u) / 2
      const sp = inscribe(c, p.strokes, (i) => [0, strokeAt(lw, p.marks[i][0], p.marks[i][1])], Math.max(2, p.u * 0.07), goldGradient(c, left, left + pw * p.u, p.sheen), p.mode !== 0)
      wearOut(c, p.w, p.h, p.u / 140)
      if (p.glow > 0.004) {
        // the light rides along the inscription's line, under the gold, wherever the pointer is
        const gx = left + p.sheen * pw * p.u
        const lamp = c.createRadialGradient(gx, p.h * 0.5, 0, gx, p.h * 0.5, p.h * 0.62)
        lamp.addColorStop(0, "rgba(255,196,128," + (0.28 * p.glow).toFixed(3) + ")")
        lamp.addColorStop(0.45, "rgba(200,120,70," + (0.07 * p.glow).toFixed(3) + ")")
        lamp.addColorStop(1, "rgba(200,120,70,0)")
        c.globalCompositeOperation = "destination-over"
        c.fillStyle = lamp
        c.fillRect(0, 0, p.w, p.h)
        c.globalCompositeOperation = "source-over"
      }
      if (sp) {
        const glow = c.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, p.h * 0.6)
        glow.addColorStop(0, "rgba(255,190,120," + (0.16 * sp.a).toFixed(3) + ")")
        glow.addColorStop(1, "rgba(255,190,120,0)")
        c.globalCompositeOperation = "destination-over"
        c.fillStyle = glow
        c.fillRect(0, 0, p.w, p.h)
        c.globalCompositeOperation = "source-over"
        drawSpark(c, sp, p.u * 0.22)
      }
      return sp
    }

    const drawBig = (dt: number, now: number) => {
      wipe(bctx, dpr)
      if (fp.until && now > fp.until) {
        fp.on = false
        fp.until = 0
      }
      const near = fp.on && !reduce
      let sp = null as Spark | null
      const strokes = bigStrokes
      strokes.forEach((s, i) => {
        if (footA[i] === undefined) {
          // a stroke starts whole: the hand-off from writing to burning must not flash the word off
          footA[i] = 0
          footB[i] = 1
        }
      })
      const writing = footWrite < 1
      const segs = strokes.map((s, i) => {
        if (writing) return [0, strokeAt(footWrite, wordMarks[i][0], wordMarks[i][1])] as [number, number]
        const hit = near && distToStroke(s, fp.x, fp.y) < uB * 0.34
        if (hit) {
          footA[i] = damp(footA[i], footB[i], dt, 0.16)
        } else if (footA[i] > 0.001) {
          if (footA[i] >= footB[i] - 0.02) {
            footA[i] = 0
            footB[i] = 0
          } else footA[i] = damp(footA[i], 0, dt, 0.5)
        }
        if (!hit && footB[i] < 1 && footA[i] <= 0.001) footB[i] = Math.min(1, footB[i] + dt / 0.9)
        return [footA[i], footB[i]] as [number, number]
      })
      const sh = sheen
      const res = inscribe(bctx, strokes, (i) => segs[i], Math.max(2.2, uB * 0.07), goldGradient(bctx, 0, bw, sh), true)
      if (res && (writing || segs.some(([a, b]) => a <= 0.001 && b < 1))) sp = res
      wearOut(bctx, bw, bh, uB / 140)
      if (sp) drawSpark(bctx, sp, uB * 0.2)
      return sp
    }

    const paintFlat = () => {
      if (!flat) return
      flat.fillStyle = "#070607"
      flat.fillRect(0, 0, inkCv.width, inkCv.height)
    }

    // ---- the loop: every rect is read first, then everything is written
    const frame = () => {
      const now = performance.now()
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      const rr = root.getBoundingClientRect()
      const hr = hero.getBoundingClientRect()
      const sr = say.getBoundingClientRect()
      const br = big.getBoundingClientRect()
      const prs = plates.map((p) => p.a.getBoundingClientRect())
      const secTops = [say, plates[0]?.row.parentElement ?? say, big.closest(".gr-foot") ?? big].map((el) => (el as HTMLElement).getBoundingClientRect().top)
      if (!vw) layout()
      const onScreen = rr.bottom > 0 && rr.top < vh

      if (clock < BEATS.end) {
        if (hr.bottom < vh * 0.35) clock = BEATS.end
        else clock = Math.min(BEATS.end, clock + dt)
      }
      const t = clock
      const m = morphAt(t)
      if (busy && t >= BEATS.end) {
        busy = false
        root.setAttribute("aria-busy", "false")
      }
      if (!reduce) inkTime += dt

      // sheen: drifts on its own, follows the pointer across the hero
      const heroVisible = hr.bottom > 0 && hr.top < vh
      const auto = ((inkTime * 0.16) % 1.5) - 0.25
      const u1w = wW * u1
      const target = hp.on && heroVisible && m >= 1 ? (hp.x - (cx0 - u1w / 2)) / u1w : auto
      sheen = Math.abs(target - sheen) > 0.9 ? target : damp(sheen, target, dt, 0.35)

      // ---- hero, counter and the build-in beats
      let heroSpark = null as Spark | null
      if (heroVisible && onScreen) heroSpark = drawHero(t, m)
      const c = countAt(t)
      if (count.textContent !== String(c).padStart(3, "0")) count.textContent = String(c).padStart(3, "0")
      setStyle(count, "left:" + count.style.left + ";top:" + count.style.top + ";opacity:" + (Math.round(counterAt(t) * 20) / 20).toString())
      const bNav = beatAt(t, BEATS.nav)
      const bLede = beatAt(t, BEATS.lede)
      const bAfter = beatAt(t, BEATS.after)
      setStyle(nav, bNav >= 1 ? "" : "opacity:" + bNav.toFixed(3) + ";pointer-events:" + (bNav > 0.5 ? "auto" : "none"))
      setStyle(copy, bLede >= 1 ? "" : "opacity:" + bLede.toFixed(3) + ";transform:translateY(" + ((1 - bLede) * 16).toFixed(2) + "px)")
      setStyle(after, bAfter >= 1 ? "" : "opacity:" + bAfter.toFixed(3))

      // ---- nav: a backdrop once the hero has scrolled under it, and the current section
      const isSolid = rr.top < -8
      if (isSolid !== solid) {
        solid = isSolid
        nav.classList.toggle("gr-solid", solid)
      }
      let act = -1
      secTops.forEach((top, i) => {
        if (top < vh * 0.4) act = i
      })
      if (act !== active) {
        active = act
        linkBoxes.forEach((b, i) => (i === act ? b.el.setAttribute("aria-current", "location") : b.el.removeAttribute("aria-current")))
        const b = linkBoxes[act]
        mark.style.opacity = b ? "1" : "0"
        if (b) {
          mark.style.transform = "translateX(" + b.x + "px)"
          mark.style.width = b.w + "px"
        }
      }

      // ---- the statement gilds as it scrolls through
      let saySpark = null as Spark | null
      const sayVisible = sr.bottom > 0 && sr.top < vh
      if (!reduce) {
        const target = clamp01((vh * 0.84 - sr.top) / (sr.height * 0.62 + vh * 0.3))
        sayP = Math.abs(target - sayP) < 0.0004 ? target : damp(sayP, target, dt, 0.45)
      }
      if (sayVisible && onScreen && (drawn < 0 || Math.abs(sayP - drawn) > 0.0001 || (sayP > 0 && sayP < 1))) {
        saySpark = drawSay()
        drawn = sayP
      }

      // ---- plates inscribe once in view, and again on hover
      let plateSpark = null as { sp: Spark; r: DOMRect } | null
      plates.forEach((p, i) => {
        const r = prs[i]
        const vis = r.bottom > 0 && r.top < vh
        if (!p.seen && r.top < vh * 0.82 && r.bottom > 0) {
          p.seen = true
          p.mode = 1
        }
        if (p.mode === 1) {
          p.write = Math.min(1, p.write + dt / 1.7)
          if (p.write >= 1) p.mode = 0
        } else if (p.mode === 2) {
          p.write = Math.max(0, p.write - dt / 0.6)
          if (p.write <= 0) p.mode = 1
        }
        const pw = wordUnits(p.text) * p.u
        const lit = p.pon && p.mode === 0
        const aim = lit ? (p.px - (p.w - pw) / 2) / Math.max(1, pw) : sheen
        p.sheen = Math.abs(aim - p.sheen) > 0.9 && !lit ? aim : damp(p.sheen, aim, dt, lit ? 0.18 : 0.35)
        p.glow = damp(p.glow, lit && !reduce ? 1 : 0, dt, 0.3)
        if (vis && !reduce) {
          // the ink sits deeper than the gold: it drifts against the scroll
          const off = clamp01((r.top + r.height / 2) / vh) * 2 - 1
          setStyle(p.bake, "transform:translate3d(0," + (off * p.h * 0.07).toFixed(1) + "px,0)")
        }
        if (vis && onScreen) {
          const sp = drawPlate(p)
          if (sp) plateSpark = { sp, r }
        }
      })

      // ---- the closing wordmark: written once in view, burns where the pointer passes and re-gilds
      let bigSpark = null as Spark | null
      const bigVisible = br.bottom > 0 && br.top < vh
      if (!footSeen && br.top < vh * 0.95) footSeen = true
      if (footSeen && footWrite < 1) footWrite = Math.min(1, footWrite + dt / 2.6)
      if (bigVisible && onScreen) bigSpark = drawBig(dt, now)

      // ---- the page's ink: one spark lights it, wherever the gold is being written
      let sx = spark.x
      let sy = spark.y
      let sa = 0
      const toUv = (x: number, y: number, top: number, left: number) => {
        sx = (left + x) / vw
        sy = 1 - (top + y) / vh
        sa = 1
      }
      if (heroSpark) toUv(heroSpark.x, heroSpark.y, hr.top, hr.left - rr.left)
      else if (hp.on && heroVisible && m >= 1) toUv(hp.x, hp.y, hr.top, hr.left - rr.left)
      else if (saySpark) toUv(saySpark.x, saySpark.y, sr.top, sr.left - rr.left)
      else if (plateSpark) {
        const ps = plateSpark as { sp: Spark; r: DOMRect }
        toUv(ps.sp.x, ps.sp.y, ps.r.top, ps.r.left - rr.left)
      } else if (bigSpark) toUv(bigSpark.x, bigSpark.y, br.top, br.left - rr.left)
      else if (fp.on && bigVisible) toUv(fp.x, fp.y, br.top, br.left - rr.left)
      spark.x = sa ? (spark.a < 0.05 ? sx : damp(spark.x, sx, dt, 0.08)) : spark.x
      spark.y = sa ? (spark.a < 0.05 ? sy : damp(spark.y, sy, dt, 0.08)) : spark.y
      spark.a = damp(spark.a, sa, dt, 0.25)

      if (onScreen) {
        const scrolled = Math.max(0, -rr.top)
        drift = reduce ? scrolled / Math.max(1, vh) * 0.35 : damp(drift, scrolled / Math.max(1, vh) * 0.35, dt, 0.5)
        // the dark pool sits behind the gold: on the wordmark in the hero, behind the text below it
        const asp = vw / vh
        const pre: [number, number] = asp < 1 ? [0.66, 0.2] : [0.44, 0.26]
        const heroBlockTop = cy1 - 0.62 * u1
        const hx = (hr.left - rr.left + W / 2) / vw
        const hy0 = 1 - (hr.top + cy0) / vh
        const hy1 = 1 - (hr.top + (heroBlockTop + heroBlockBottom) / 2) / vh
        const fin: [number, number] = asp < 1 ? [0.86, 0.4] : [0.62, 0.46]
        const heroPool = [hx, hy0 + (hy1 - hy0) * m, pre[0] + (fin[0] - pre[0]) * m, pre[1] + (fin[1] - pre[1]) * m]
        const secPool = [0.5, 0.5, asp < 1 ? 0.84 : 0.64, asp < 1 ? 0.6 : 0.52]
        const f = smooth((hr.bottom - vh * 0.2) / (vh * 0.5))
        const pool = heroPool.map((v, i) => secPool[i] + (v - secPool[i]) * f) as [number, number, number, number]
        if (ink) {
          paintInk(ink, {
            w: inkCv.width,
            h: inkCv.height,
            t: inkTime,
            vis: inkAt(t),
            prog: weatherAt(t),
            calm: 1 - f,
            drift,
            seed: 0,
            spark: [spark.x, spark.y, spark.a],
            pool,
            tone: [1, 1],
          })
        } else paintFlat()
      }
      raf = requestAnimationFrame(frame)
    }

    layout()
    const ro = new ResizeObserver(() => layout())
    ro.observe(root)
    ro.observe(hero)
    ro.observe(say)
    ro.observe(big)
    document.fonts?.ready.then(() => layout())
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      hero.removeEventListener("pointermove", onHeroMove)
      hero.removeEventListener("pointerleave", onHeroLeave)
      big.removeEventListener("pointermove", onBigMove)
      big.removeEventListener("pointerdown", onBigMove)
      big.removeEventListener("pointerleave", onBigLeave)
      plateOff.forEach((f) => f())
    }
  }, [word, statement, projectKey, intro])

  const toTop = () => {
    const r = rootRef.current
    if (!r) return
    const calm = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.scrollTo({ top: Math.max(0, r.getBoundingClientRect().top + window.scrollY), behavior: calm ? "auto" : "smooth" })
  }
  const mail = "mailto:" + email
  const navLinks = [
    ["About", "#gr-about"],
    ["Work", "#gr-work"],
    ["Contact", "#gr-contact"],
  ]

  return (
    <div ref={rootRef} className={"gr-root" + (className ? " " + className : "")} style={PALETTE}>
      <style>{CSS}</style>
      <div ref={inkWrapRef} className="gr-inkwrap" aria-hidden="true">
        <canvas ref={inkRef} />
      </div>

      <header ref={navRef} className="gr-nav" style={{ opacity: 0 }}>
        <div className="gr-nav-in">
          <a className="gr-logo gr-label" href="#gr-top" onClick={(e) => (e.preventDefault(), toTop())}>
            <RuneK />
            {name.split(" ")[0]}
          </a>
          <span className="gr-sp" />
          <div ref={linksRef} className="gr-links gr-label">
            {navLinks.map(([label, href]) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
            <span ref={markRef} className="gr-mark" aria-hidden="true" />
          </div>
          <a className="gr-cta gr-nav-cta gr-label" href={mail}>
            Write to me
          </a>
          <button ref={menuBtnRef} type="button" className="gr-menu-btn gr-label" aria-expanded={menu} aria-controls="gr-menu" onClick={() => setMenu(true)}>
            Menu
          </button>
        </div>
      </header>
      <div ref={menuRef} id="gr-menu" className={"gr-menu" + (menu ? " gr-open" : "")} role="dialog" aria-modal="true" aria-label="Menu" aria-hidden={!menu}>
        <div className="gr-menu-top">
          <span className="gr-logo gr-label">
            <RuneK />
            {name.split(" ")[0]}
          </span>
          <button type="button" className="gr-label" onClick={() => setMenu(false)} tabIndex={menu ? 0 : -1}>
            Close
          </button>
        </div>
        <nav aria-label="Sections">
          {navLinks.map(([label, href]) => (
            <a key={href} href={href} onClick={() => setMenu(false)} tabIndex={menu ? 0 : -1}>
              {label}
            </a>
          ))}
        </nav>
        <a className="gr-cta gr-label" href={mail} tabIndex={menu ? 0 : -1}>
          Write to me
        </a>
      </div>

      <section ref={heroRef} id="gr-top" className="gr-hero" style={{ height }}>
        <h1 className="gr-sr">{name}</h1>
        <canvas ref={heroCvRef} aria-hidden="true" />
        <span ref={countRef} className="gr-count" aria-hidden="true">
          000
        </span>
        <div ref={copyRef} className="gr-copy" style={{ opacity: 0 }}>
          <p ref={ledeRef} className="gr-lede">
            {lede}
          </p>
        </div>
      </section>

      <div ref={afterRef} style={{ opacity: 0 }}>
        <section ref={sayRef} id="gr-about" className="gr-about" aria-label="About">
          <canvas ref={sayCvRef} aria-hidden="true" />
          <p ref={sayTextRef} className="gr-say">
            {words.map((w, i) => (
              <React.Fragment key={i}>
                <span className="gr-w">{w}</span>
                {i < words.length - 1 ? " " : null}
              </React.Fragment>
            ))}
          </p>
        </section>

        <section id="gr-work" className="gr-work" aria-label="Work">
          {projects.map((p, i) => (
            <article key={i} className="gr-row">
              <a className="gr-plate" href={p.href ?? "#gr-work"}>
                <canvas className="gr-plate-ink" aria-hidden="true" />
                <canvas className="gr-plate-cv" aria-hidden="true" />
                <h3 className="gr-sr">
                  {p.title}, {p.client}
                </h3>
              </a>
              <div className="gr-meta">
                <p className="gr-kind">{p.kind}</p>
                {p.note ? <p className="gr-note">{p.note}</p> : null}
                <p className="gr-label gr-by">
                  <span>{p.client}</span>
                  <span>{p.year}</span>
                </p>
              </div>
            </article>
          ))}
        </section>

        <footer id="gr-contact" className="gr-foot">
          <div className="gr-close">
            <h2 className="gr-close-h">
              Have an interface that should move?
              <br />
              <a className="gr-close-cta" href={mail}>
                Write to me
              </a>
            </h2>
            <nav className="gr-cols" aria-label="Footer">
              <div className="gr-col">
                <p className="gr-label">Pages</p>
                <a href="#gr-about">About</a>
                <a href="#gr-work">Work</a>
              </div>
              <div className="gr-col">
                <p className="gr-label">Elsewhere</p>
                <a href="https://21st.dev/@kedhareswer">21st.dev</a>
                <a href="https://github.com/Kedhareswer">GitHub</a>
              </div>
              <div className="gr-col gr-col-mail">
                <p className="gr-label">Email</p>
                <a href={mail}>{email}</a>
              </div>
            </nav>
          </div>
          <div className="gr-base gr-label">
            <span>
              © 2026 {name}
            </span>
            <button type="button" onClick={toTop}>
              Back to top
            </button>
          </div>
          <div ref={bigRef} className="gr-big" style={{ aspectRatio: (wordUnits(word) + 0.08).toFixed(3) + " / 1.42" }} aria-hidden="true">
            <canvas ref={bigCvRef} />
          </div>
        </footer>
      </div>
    </div>
  )
}
