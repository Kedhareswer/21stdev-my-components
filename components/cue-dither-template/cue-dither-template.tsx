"use client"

import * as React from "react"

/* ================================================================================================ */
/* Cue Dither — a dark landing page about Kedhareswer, told like a live-answer assistant.          */
/* Every picture is a landscape drawn in code and printed with an ordered (Bayer) dither. When a    */
/* question, tab or step changes, the picture does not crossfade: it re-prints, cell by cell, in    */
/* Bayer order. The intro resolves the whole hero as a coarse print and closes it into a window.    */
/* ================================================================================================ */

// #region logic
/** 8x8 Bayer matrix: the order in which a print's cells switch on. */
const B8 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21]

/** Threshold of a cell, in (0, 1). Every value appears exactly once in each 8x8 tile. */
export function bayer(x: number, y: number): number {
  return (B8[(y & 7) * 8 + (x & 7)] + 0.5) / 64
}

/** Quantise one channel to `levels` steps, rounding up where the cell's threshold says so. */
export function quant(c: number, levels: number, t: number): number {
  const s = Math.min(1, Math.max(0, c)) * (levels - 1)
  const f = Math.floor(s)
  return Math.min(levels - 1, f + (s - f > t ? 1 : 0)) / (levels - 1)
}

export function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v
}

export function easeOut(t: number): number {
  const x = clamp(t, 0, 1)
  return 1 - Math.pow(1 - x, 3)
}

export function easeInOut(t: number): number {
  const x = clamp(t, 0, 1)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

/** Intro clock: where each beat sits, in ms. Kept here so the test can check the order. */
export const INTRO = { reveal: 1500, refineEnd: 2400, matStart: 2300, matEnd: 3500, ready: 2500, typing: 3700 }

/** Cell size and colour levels while the print refines, by intro time. */
export function refineAt(ms: number): { cell: number; levels: number } {
  const steps = [
    [0, 18, 3],
    [1500, 12, 3],
    [1680, 8, 4],
    [1860, 6, 5],
    [2040, 4, 6],
    [2220, 3, 8],
  ]
  let s = steps[0]
  for (const st of steps) if (ms >= st[0]) s = st
  return { cell: s[1], levels: s[2] }
}

/** Opacity of word i of n when the statement is p of the way through its fill. */
export function wordFill(p: number, i: number, n: number): number {
  return clamp(p * (n + 2) - i, 0.26, 1)
}

/** Text typed after `ms`, at `cps` characters a second. */
export function typed(text: string, ms: number, cps: number): string {
  return text.slice(0, clamp(Math.floor((ms / 1000) * cps), 0, text.length))
}
// #endregion

const OUT = "cubic-bezier(.22,1,.36,1)"
const EMAIL = "kedhareswer.12110626@gmail.com"
const prefersReduced = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

/* ------------------------------------------------------------------------------------------------ */
/* Scenes: colour as a function of position. u, v in [0, 1]; a is the panel's aspect (w / h).       */
/* ------------------------------------------------------------------------------------------------ */

const NS = 64
const NOISE = (() => {
  const n = new Float32Array(NS * NS)
  let s = 1234567
  for (let i = 0; i < n.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0
    n[i] = s / 4294967296
  }
  return n
})()

function vnoise(x: number, y: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  let xf = x - xi
  let yf = y - yi
  xf = xf * xf * (3 - 2 * xf)
  yf = yf * yf * (3 - 2 * yf)
  const x0 = xi & (NS - 1)
  const y0 = yi & (NS - 1)
  const x1 = (x0 + 1) & (NS - 1)
  const y1 = (y0 + 1) & (NS - 1)
  const a = NOISE[y0 * NS + x0]
  const b = NOISE[y0 * NS + x1]
  const c = NOISE[y1 * NS + x0]
  const d = NOISE[y1 * NS + x1]
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf
}

function fbm(x: number, y: number): number {
  return (vnoise(x, y) * 0.5 + vnoise(x * 2.03 + 17, y * 2.03 + 9) * 0.25 + vnoise(x * 4.1 + 3, y * 4.1 + 41) * 0.125) / 0.875
}

type RGB = Float32Array
type SceneFn = (u: number, v: number, t: number, a: number, o: RGB) => void

function set(o: RGB, r: number, g: number, b: number) {
  o[0] = r
  o[1] = g
  o[2] = b
}
function mixTo(o: RGB, r: number, g: number, b: number, k: number) {
  o[0] += (r - o[0]) * k
  o[1] += (g - o[1]) * k
  o[2] += (b - o[2]) * k
}

const HILLS = [
  { base: 0.5, amp: 0.05, f: 2.1, ph: 0.4, c: [0.6, 0.64, 0.6] },
  { base: 0.57, amp: 0.07, f: 3.3, ph: 2.1, c: [0.47, 0.55, 0.43] },
  { base: 0.66, amp: 0.08, f: 2.6, ph: 4.2, c: [0.34, 0.49, 0.27] },
  { base: 0.77, amp: 0.09, f: 1.9, ph: 1.1, c: [0.23, 0.41, 0.17] },
  { base: 0.9, amp: 0.08, f: 2.4, ph: 5.3, c: [0.13, 0.29, 0.1] },
]

/** Ridge heights for the column being painted: they depend on u alone. */
const RIDGE = new Float32Array(HILLS.length)
let ridgeU = -1
let ridgeA = -1

/* Painted photographs for two scenes. They load from his site and are printed through the same
   dither; until one arrives (or if it can't), the scene is drawn in code instead. */
const PHOTO_SITE = "https://kedhar-components.pages.dev/cue-dither-template/"
type Photo = { d: Uint8ClampedArray; w: number; h: number }
const PHOTOS: Record<string, Photo | undefined> = {}
const PHOTO_SRC: Record<string, string> = {}

function loadPhoto(key: string, src: string) {
  if (typeof window === "undefined" || PHOTO_SRC[key] === src) return
  PHOTO_SRC[key] = src
  const im = new Image()
  im.crossOrigin = "anonymous"
  im.decoding = "async"
  im.onload = () => {
    if (PHOTO_SRC[key] !== src || !im.naturalWidth) return
    try {
      // a small, smoothly scaled copy: the print samples one colour per few cells, and fine
      // brushwork sampled that sparsely aliases into confetti
      const w = Math.min(360, im.naturalWidth)
      const h = Math.max(1, Math.round((w * im.naturalHeight) / im.naturalWidth))
      const c = document.createElement("canvas")
      c.width = w
      c.height = h
      const x = c.getContext("2d")
      if (!x) return
      x.imageSmoothingEnabled = true
      x.imageSmoothingQuality = "high"
      x.drawImage(im, 0, 0, w, h)
      PHOTOS[key] = { d: x.getImageData(0, 0, w, h).data, w, h }
      // a panel already showing this scene re-prints into the photo in Bayer order, like any scene
      // change, rather than jumping from the drawn picture
      const now = performance.now()
      for (const pl of PANELS) {
        if (pl.scene === key && pl.p >= 1 && !prefersReduced()) {
          pl.from = (key + "Drawn") as SceneKey
          pl.p = 0
          pl.t0 = now
        }
        pl.dirty = true
      }
      startLoop()
    } catch {
      // a host without CORS taints the canvas: keep the drawn scene
    }
  }
  im.src = src
}

/**
 * Sample a photo cover-fitted to a frame of aspect a, zoomed by z and panned by px (fractions).
 * k lifts contrast and s saturation, so soft painted light still reads after a few colour levels.
 */
function photo(p: Photo, u: number, v: number, a: number, z: number, px: number, k: number, s: number, o: RGB) {
  const ia = p.w / p.h
  let su = (u - 0.5) / z
  let sv = (v - 0.5) / z
  if (a > ia) sv *= ia / a
  else su *= a / ia
  const x = clamp(Math.floor((0.5 + su + px) * p.w), 0, p.w - 1)
  const y = clamp(Math.floor((0.5 + sv) * p.h), 0, p.h - 1)
  const i = (y * p.w + x) * 4
  const r = p.d[i] / 255
  const g = p.d[i + 1] / 255
  const b = p.d[i + 2] / 255
  const l = r * 0.3 + g * 0.59 + b * 0.11
  set(o, clamp(0.5 + (l + (r - l) * s - 0.5) * k, 0, 1), clamp(0.5 + (l + (g - l) * s - 0.5) * k, 0, 1), clamp(0.5 + (l + (b - l) * s - 0.5) * k, 0, 1))
}

const SCENES: Record<string, SceneFn> = {
  /** Misty rolling hills at dawn, sun low behind the haze. */
  dawn(u, v, t, a, o) {
    const ph = PHOTOS.dawn
    if (ph) photo(ph, u, v, a, 1, 0, 1.35, 1.3, o)
    else SCENES.dawnDrawn(u, v, t, a, o)
  },
  dawnDrawn(u, v, _t, a, o) {
    const x = u * a
    if (u !== ridgeU || a !== ridgeA) {
      ridgeU = u
      ridgeA = a
      for (let i = 0; i < HILLS.length; i++) {
        const h = HILLS[i]
        RIDGE[i] = h.base - h.amp * (0.5 + 0.5 * Math.sin(x * h.f + h.ph)) - 0.045 * fbm(x * 2.6 + i * 7, i * 3.1)
      }
    }
    const k = clamp(v / 0.55, 0, 1)
    set(o, 0.8 + 0.18 * k, 0.74 + 0.13 * k, 0.64 + 0.04 * k)
    const g = Math.exp(-((x - 0.64 * a) ** 2 + (v - 0.44) ** 2 * 3) * 9)
    o[0] += 0.18 * g
    o[1] += 0.12 * g
    o[2] += 0.02 * g
    for (let i = HILLS.length - 1; i >= 0; i--) {
      const h = HILLS[i]
      const top = RIDGE[i]
      if (v >= top) {
        const d = v - top
        const tex = fbm(x * 9 + i * 5, v * 9) - 0.5
        const sh = 1 - 0.28 * clamp(d * 4, 0, 1) + tex * 0.16
        const haze = i < HILLS.length - 1 ? Math.exp(-d * 16) * 0.38 : Math.exp(-d * 22) * 0.18
        set(o, h.c[0] * sh, h.c[1] * sh, h.c[2] * sh)
        mixTo(o, 0.93, 0.88, 0.78, haze)
        return
      }
    }
  },
  /** Painterly cumulus over a gold-green meadow. Clouds drift. */
  meadow(u, v, t, a, o) {
    const ph = PHOTOS.meadow
    // the painting drifts slowly sideways, the way the drawn clouds do
    if (ph) photo(ph, u, v, a, 1.08, 0.03 * Math.sin(t * 0.06), 1.3, 1.45, o)
    else SCENES.meadowDrawn(u, v, t, a, o)
  },
  meadowDrawn(u, v, t, a, o) {
    const x = u * a
    const hz = 0.6 + 0.03 * Math.sin(x * 2.2 + 1) + 0.03 * fbm(x * 3, 2)
    if (v < hz) {
      const k = v / hz
      set(o, 0.36 + 0.36 * k, 0.55 + 0.25 * k, 0.86 + 0.02 * k)
      const c = fbm(x * 2.4 + t * 0.035, v * 3.4 + 0.5) * (1.15 - k * 0.5)
      if (c > 0.46) {
        const lit = fbm(x * 5 + t * 0.035 + 7, v * 5) * 0.5 + 0.55 - k * 0.2
        mixTo(o, 0.99 * lit + 0.2, 0.94 * lit + 0.14, 0.78 * lit, clamp((c - 0.46) * 7, 0, 1))
      }
      return
    }
    const d = v - hz
    if (d < 0.05 + 0.04 * fbm(x * 8, 1)) {
      set(o, 0.16, 0.24, 0.12)
      return
    }
    const n = fbm(x * 6, v * 10)
    set(o, 0.4 + 0.42 * n, 0.52 + 0.26 * n, 0.16 + 0.16 * n)
    if (fbm(x * 18, v * 18) > 0.7) set(o, 0.86, 0.78, 0.36)
  },
  /** Low sun over a still sea. */
  dusk(u, v, _t, a, o) {
    const x = u * a
    const hz = 0.6
    if (v < hz) {
      const k = v / hz
      set(o, 0.17 + 0.78 * k * k, 0.13 + 0.42 * k * k, 0.32 + 0.06 * k)
      const g = Math.exp(-((x - 0.52 * a) ** 2 + ((v - 0.52) * 1.6) ** 2) * 30)
      mixTo(o, 1, 0.86, 0.6, g)
      if (fbm(x * 3 + 4, v * 12) > 0.62) mixTo(o, 0.5, 0.26, 0.4, 0.5)
      return
    }
    const d = v - hz
    set(o, 0.12 + 0.05 * d, 0.12 + 0.04 * d, 0.26 - 0.1 * d)
    const col = Math.exp(-((x - 0.52 * a) ** 2) * (14 + d * 40))
    if (fbm(x * 2, v * 40) * col > 0.18) mixTo(o, 1, 0.72, 0.44, 0.8)
  },
  /** A warm field: yellow into orange into cream. */
  gold(u, v, t, a, o) {
    const x = u * a
    const n = fbm(x * 1.4 + t * 0.02, v * 1.6 - t * 0.01)
    set(o, 1, 0.86, 0.22)
    mixTo(o, 0.98, 0.52, 0.16, clamp(v * 0.9 + (n - 0.5) * 0.9, 0, 1))
    mixTo(o, 1, 0.97, 0.84, clamp((0.42 - u) * 1.6 + (n - 0.5), 0, 1) * (1 - v))
    if (u > 0.82) mixTo(o, 0.72, 0.42, 0.78, (u - 0.82) * 3 * v)
  },
  /** Soft pastel blobs that wander. */
  pastel(u, v, t, a, o) {
    const x = u * a
    set(o, 0.97, 0.95, 0.98)
    const b = (cx: number, cy: number, r: number, cr: number, cg: number, cb: number) => {
      const k = Math.exp(-((x - cx * a) ** 2 + (v - cy) ** 2) / (r * r))
      mixTo(o, cr, cg, cb, k)
    }
    b(0.12 + 0.05 * Math.sin(t * 0.3), 0.15, 0.32, 1, 0.42, 0.36)
    b(0.82, 0.18 + 0.06 * Math.sin(t * 0.25 + 1), 0.34, 0.78, 0.56, 1)
    b(0.62 + 0.06 * Math.cos(t * 0.2), 0.62, 0.3, 1, 0.72, 0.4)
    b(0.22, 0.72 + 0.05 * Math.cos(t * 0.33), 0.28, 1, 0.6, 0.82)
    const n = fbm(x * 3 + t * 0.05, v * 3) - 0.5
    o[0] += n * 0.08
    o[1] += n * 0.08
    o[2] += n * 0.08
  },
  /** Deep blue water, lighter at the top. */
  tide(u, v, t, a, o) {
    const x = u * a
    const n = fbm(x * 2 + t * 0.03, v * 7)
    set(o, 0.42 - 0.36 * v, 0.6 - 0.44 * v, 0.95 - 0.5 * v)
    o[0] += (n - 0.5) * 0.12
    o[1] += (n - 0.5) * 0.14
    o[2] += (n - 0.5) * 0.1
  },
  /** The same water once the answer lands: brighter, with a lit band. */
  tideLit(u, v, t, a, o) {
    SCENES.tide(u, v, t, a, o)
    const band = Math.exp(-((v - 0.55) ** 2) * 18)
    mixTo(o, 0.5, 0.86, 0.9, band * 0.55)
  },
}

type SceneKey = keyof typeof SCENES

/* ------------------------------------------------------------------------------------------------ */
/* Print engine: one rAF loop for every dithered canvas on the page.                                  */
/* ------------------------------------------------------------------------------------------------ */

/**
 * Live controls for one panel. fx..fh is the frame the picture is composed for, and cx..ch the part
 * that can be seen (the mat's window), both as fractions of the canvas. Only cells in view are printed.
 */
type Ctl = { cell: number; levels: number; reveal: number; dirty: boolean; fx: number; fy: number; fw: number; fh: number; cx: number; cy: number; cw: number; ch: number }
type Panel = {
  cv: HTMLCanvasElement
  ctx: CanvasRenderingContext2D | null
  img: ImageData | null
  scene: SceneKey
  from: SceneKey
  p: number
  t0: number
  cell: number
  levels: number
  animate: boolean
  visible: boolean
  dirty: boolean
  last: number
  w: number
  h: number
  ctl: Ctl | null
  sig: string
}

const PANELS = new Set<Panel>()
let loopId = 0
const DISSOLVE = 1100
const BG = [11, 11, 13]
const tmp = new Float32Array(3)
let colBuf = new Float32Array(0)

function paint(pl: Panel, now: number) {
  const cell = pl.ctl ? pl.ctl.cell : pl.cell
  const levels = pl.ctl ? pl.ctl.levels : pl.levels
  const cols = Math.max(1, Math.ceil(pl.w / cell))
  const rows = Math.max(1, Math.ceil(pl.h / cell))
  if (pl.cv.width !== cols || pl.cv.height !== rows || !pl.img) {
    pl.cv.width = cols
    pl.cv.height = rows
    pl.ctx = pl.cv.getContext("2d")
    if (!pl.ctx) return
    pl.img = pl.ctx.createImageData(cols, rows)
  }
  const ctx = pl.ctx
  const img = pl.img
  if (!ctx || !img) return
  const d = img.data
  const c = pl.ctl
  const fx = c ? c.fx : 0
  const fy = c ? c.fy : 0
  const fw = c ? Math.max(0.01, c.fw) : 1
  const fh = c ? Math.max(0.01, c.fh) : 1
  const a = (pl.w * fw) / Math.max(1, pl.h * fh)
  const t = now / 1000
  const reveal = c ? Math.round(c.reveal * 24) / 24 : 1
  // only cells in view are printed; the rest stays page colour (the mat covers it)
  let x0 = c ? Math.max(0, Math.floor(c.cx * cols) - 1) : 0
  const x1 = c ? Math.min(cols, Math.ceil((c.cx + c.cw) * cols) + 1) : cols
  let y0 = c ? Math.max(0, Math.floor(c.cy * rows) - 1) : 0
  const y1 = c ? Math.min(rows, Math.ceil((c.cy + c.ch) * rows) + 1) : rows
  const to = SCENES[pl.scene]
  const from = SCENES[pl.from]
  const p = pl.p
  // fine prints sample the scene once per 2x2 cells and dither every cell: the grain stays fine,
  // the cost drops by four
  const sub = cell <= 3 ? 2 : 1
  x0 -= x0 % sub
  y0 -= y0 % sub
  if (colBuf.length < rows * 3) colBuf = new Float32Array(rows * 3)
  // column by column, so scenes can cache what depends on u alone (ridge lines)
  for (let x = 0; x < cols; x++) {
    const sx = x - (x % sub)
    const fresh = x % sub === 0
    const u = ((sx + sub * 0.5) / cols - fx) / fw
    for (let y = 0; y < rows; y++) {
      const i = (y * cols + x) * 4
      const sy = y - (y % sub)
      const th = bayer(x, y)
      const seen = x >= x0 && x < x1 && y >= y0 && y < y1
      const k = sy * 3
      if (seen && fresh && y === sy) {
        // the dissolve walks a coarser Bayer grid, so the new print arrives in visible clusters
        const fn = p >= 1 || bayer(x >> 1, y >> 1) < p ? to : from
        fn(u, ((sy + sub * 0.5) / rows - fy) / fh, t, a, tmp)
        colBuf[k] = tmp[0]
        colBuf[k + 1] = tmp[1]
        colBuf[k + 2] = tmp[2]
      }
      if (th > reveal || !seen) {
        d[i] = BG[0]
        d[i + 1] = BG[1]
        d[i + 2] = BG[2]
        d[i + 3] = 255
        continue
      }
      d[i] = quant(colBuf[k], levels, th) * 255
      d[i + 1] = quant(colBuf[k + 1], levels, th) * 255
      d[i + 2] = quant(colBuf[k + 2], levels, th) * 255
      d[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  pl.last = now
  pl.dirty = false
}

function tick(now: number) {
  for (const pl of PANELS) {
    if (!pl.visible || pl.w < 2 || pl.h < 2) continue
    if (pl.p < 1) pl.p = Math.min(1, (now - pl.t0) / DISSOLVE)
    let changed = false
    if (pl.ctl) {
      const c = pl.ctl
      // the reveal is printed in 24 steps: each step lights one more slice of the Bayer order
      const sig = c.cell + "|" + c.levels + "|" + Math.round(c.reveal * 24)
      changed = c.dirty || sig !== pl.sig
      pl.sig = sig
      c.dirty = false
    }
    const moving = pl.p < 1 || changed
    if (pl.dirty || moving || (pl.animate && now - pl.last > 66)) paint(pl, now)
  }
  loopId = PANELS.size ? requestAnimationFrame(tick) : 0
}

function startLoop() {
  if (!loopId) loopId = requestAnimationFrame(tick)
}

function Dither(props: { scene: SceneKey; cell?: number; levels?: number; animate?: boolean; ctl?: Ctl; className?: string; label?: string }) {
  const ref = React.useRef(null as HTMLCanvasElement | null)
  const pRef = React.useRef(null as Panel | null)
  React.useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const reduced = prefersReduced()
    const pl: Panel = {
      cv,
      ctx: null,
      img: null,
      scene: props.scene,
      from: props.scene,
      p: 1,
      t0: 0,
      cell: props.cell ?? 3,
      levels: props.levels ?? 4,
      animate: !!props.animate && !reduced,
      visible: false,
      dirty: true,
      last: 0,
      w: cv.clientWidth,
      h: cv.clientHeight,
      ctl: props.ctl ?? null,
      sig: "",
    }
    pRef.current = pl
    PANELS.add(pl)
    const ro = new ResizeObserver(() => {
      pl.w = cv.clientWidth
      pl.h = cv.clientHeight
      pl.dirty = true
    })
    ro.observe(cv)
    const io = new IntersectionObserver((es) => {
      for (const e of es) pl.visible = e.isIntersecting
      if (pl.visible) startLoop()
    }, { rootMargin: "120px" })
    io.observe(cv)
    startLoop()
    return () => {
      ro.disconnect()
      io.disconnect()
      PANELS.delete(pl)
    }
    // the panel lives as long as the canvas; scene changes go through the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  React.useEffect(() => {
    const pl = pRef.current
    if (!pl || pl.scene === props.scene) return
    pl.from = pl.p < 1 ? pl.scene : pl.scene
    pl.scene = props.scene
    if (prefersReduced()) {
      pl.p = 1
      pl.dirty = true
    } else {
      pl.p = 0
      pl.t0 = performance.now()
    }
    startLoop()
  }, [props.scene])
  return <canvas ref={ref} className={"cd-print " + (props.className ?? "")} role={props.label ? "img" : undefined} aria-label={props.label} aria-hidden={props.label ? undefined : true} style={{ maxWidth: "none" }} />
}

/* ------------------------------------------------------------------------------------------------ */
/* Dot matrices for the privacy cells.                                                                */
/* ------------------------------------------------------------------------------------------------ */

type DotMode = "share" | "wave" | "lock" | "globe"

function dotAlpha(mode: DotMode, x: number, y: number, t: number, a: number): number {
  const X = x * a
  if (mode === "share") {
    const inA = X > 0.04 * a && X < 0.46 * a && y > 0.12 && y < 0.88
    const inB = X > 0.54 * a && X < 0.96 * a && y > 0.12 && y < 0.88
    const hide = 0.5 + 0.5 * Math.sin(t * 1.4)
    if (inA) return y < 0.26 ? 0.9 : 0.55 + 0.35 * fbm(x * 9, y * 9 + t * 0.4)
    if (inB) {
      const card = X > 0.7 * a && X < 0.92 * a && y > 0.34 && y < 0.7
      return card ? 0.85 * (1 - hide) + 0.08 : y < 0.26 ? 0.9 : 0.4
    }
    return 0
  }
  if (mode === "wave") {
    const col = Math.floor(x * 46)
    const amp = 0.08 + 0.34 * Math.abs(Math.sin(col * 0.9 + t * 3.1) * Math.sin(col * 0.23 + t * 1.3)) * (0.4 + 0.6 * vnoise(col * 0.7, t * 2))
    return Math.abs(y - 0.5) < amp ? 0.85 - Math.abs(y - 0.5) * 1.2 : 0.05
  }
  if (mode === "lock") {
    const cx = 0.36 * a
    const bx = Math.abs(X - cx) < 0.15 && y > 0.48 && y < 0.9
    const r = Math.hypot(X - cx, (y - 0.48) * 1)
    const shackle = y < 0.5 && r > 0.07 && r < 0.11
    if (bx) return Math.hypot(X - cx, y - 0.66) < 0.03 ? 0.15 : 0.85
    if (shackle) return 0.8
    for (let k = 0; k < 3; k++) {
      const sx = 0.62 * a + k * 0.12
      const on = (t * 1.6 - k * 0.6) % 3 > 0 && (t * 1.6 - k * 0.6) % 3 < 2.2
      if (Math.hypot(X - sx, y - 0.66) < 0.035) return on ? 0.9 : 0.18
    }
    return 0
  }
  // globe
  const cx = 0.5 * a
  const dx = (X - cx) / 0.36
  const dy = (y - 0.5) / 0.36
  const r2 = dx * dx + dy * dy
  if (r2 > 1) return 0
  const z = Math.sqrt(1 - r2)
  const lon = Math.atan2(dx, z) + t * 0.5
  const lat = Math.asin(clamp(dy, -1, 1))
  const land = fbm(lon * 1.6 + 10, lat * 2.2 + 3)
  return (land > 0.52 ? 0.9 : 0.22) * (0.35 + 0.65 * z)
}

function DotField(props: { mode: DotMode }) {
  const ref = React.useRef(null as HTMLCanvasElement | null)
  React.useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const ctx = cv.getContext("2d")
    if (!ctx) return
    const reduced = prefersReduced()
    let raf = 0
    let vis = false
    let last = 0
    const draw = (now: number) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = cv.clientWidth
      const h = cv.clientHeight
      if (cv.width !== Math.round(w * dpr)) {
        cv.width = Math.round(w * dpr)
        cv.height = Math.round(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const s = 6
      const a = w / Math.max(1, h)
      const t = reduced ? 1.2 : now / 1000
      ctx.fillStyle = "#f3f3f2"
      for (let y = s / 2; y < h; y += s) {
        for (let x = s / 2; x < w; x += s) {
          const al = dotAlpha(props.mode, x / w, y / h, t, a)
          if (al <= 0.02) continue
          ctx.globalAlpha = al * 0.62
          ctx.fillRect(x - 0.9, y - 0.9, 1.8, 1.8)
        }
      }
      ctx.globalAlpha = 1
    }
    const loop = (now: number) => {
      if (vis && now - last > 40) {
        draw(now)
        last = now
      }
      raf = vis && !reduced ? requestAnimationFrame(loop) : 0
    }
    const io = new IntersectionObserver((es) => {
      vis = es[0].isIntersecting
      if (vis) {
        draw(performance.now())
        if (!raf && !reduced) raf = requestAnimationFrame(loop)
      }
    })
    io.observe(cv)
    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [props.mode])
  return <canvas ref={ref} className="cd-dots" aria-hidden="true" style={{ maxWidth: "none" }} />
}

/* ------------------------------------------------------------------------------------------------ */
/* Small helpers                                                                                     */
/* ------------------------------------------------------------------------------------------------ */

/** True once the element has scrolled into the root scroller (stays true). */
function useSeen(ref: React.RefObject<HTMLElement | null>, threshold = 0.35): boolean {
  const [seen, setSeen] = React.useState(false)
  React.useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    const io = new IntersectionObserver((es) => {
      if (es[0].isIntersecting) {
        setSeen(true)
        io.disconnect()
      }
    }, { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, seen, threshold])
  return seen
}

/** Types `text` once `on` turns true; restarts when the text changes. */
function useTyped(text: string, on: boolean, cps = 52): string {
  const [ms, setMs] = React.useState(0)
  React.useEffect(() => {
    if (!on) {
      setMs(0)
      return
    }
    if (prefersReduced()) {
      setMs(1e9)
      return
    }
    let raf = 0
    const t0 = performance.now()
    const step = (now: number) => {
      setMs(now - t0)
      if (now - t0 < (text.length / cps) * 1000 + 50) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [text, on, cps])
  return typed(text, ms, cps)
}

function Mark(props: { size?: number }) {
  const s = props.size ?? 22
  return (
    <span className="cd-mark" style={{ width: s, height: s }} aria-hidden="true">
      <span className="cd-mark-bar" />
    </span>
  )
}

type Src = { icon: "doc" | "call" | "spark"; title: string; sub: string }

function Source(props: Src) {
  return (
    <span className="cd-src">
      <span className={"cd-src-ic cd-ic-" + props.icon} aria-hidden="true">
        {props.icon === "call" ? "K" : props.icon === "doc" ? "" : ""}
      </span>
      <span className="cd-src-t">
        <b>{props.title}</b>
        <i>{props.sub}</i>
      </span>
    </span>
  )
}

/** A card whose size is reserved by every variant, so changing variant never moves the page. */
function Reserve(props: { variants: React.ReactNode[]; active: React.ReactNode }) {
  return (
    <div className="cd-stack">
      {props.variants.map((v, i) => (
        <div key={i} className="cd-ghost" aria-hidden="true">
          {v}
        </div>
      ))}
      <div className="cd-live">{props.active}</div>
    </div>
  )
}

const Icon = {
  wifi: (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M2 6.2a8.5 8.5 0 0 1 12 0M4.3 8.6a5.2 5.2 0 0 1 7.4 0M6.6 11a2 2 0 0 1 2.8 0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
      <circle cx="7" cy="7" r="4.3" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10.3 10.3 14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  mail: (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <rect x="2.5" y="4.5" width="15" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="m3.5 6 6.5 5 6.5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  ),
  cal: (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <rect x="3" y="4.5" width="14" height="12" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3 8.5h14M7 2.8v3.4M13 2.8v3.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  doc: (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d="M5 2.8h6.5L15.5 7v10.2H5z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M7.5 10.5h5.5M7.5 13.5h5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  chat: (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path d="M3 5.5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6.5a2 2 0 0 1-2 2H9l-4 3v-3H5a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <rect x="3" y="3" width="14" height="14" rx="3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="m6.8 10.2 2.2 2.2 4.4-4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  cam: (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <rect x="2.5" y="6.5" width="13" height="11" rx="2.5" fill="currentColor" />
      <path d="m16.5 10.5 5-3v9l-5-3z" fill="currentColor" />
    </svg>
  ),
  phone: (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M6.6 3.5h3l1.5 4-2 1.3a11 11 0 0 0 6 6l1.3-2 4 1.5v3a2 2 0 0 1-2 2A17 17 0 0 1 4.6 5.5a2 2 0 0 1 2-2z" fill="currentColor" />
    </svg>
  ),
  grid: (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" fill="currentColor" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" fill="currentColor" opacity=".7" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" fill="currentColor" opacity=".7" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" fill="currentColor" />
    </svg>
  ),
  wave: (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  ),
  more: (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <circle cx="4.5" cy="10" r="1.6" fill="currentColor" />
      <circle cx="10" cy="10" r="1.6" fill="currentColor" />
      <circle cx="15.5" cy="10" r="1.6" fill="currentColor" />
    </svg>
  ),
  arrow: (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  branch: (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <circle cx="4.5" cy="3.5" r="1.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="4.5" cy="12.5" r="1.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="11.5" cy="6" r="1.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M4.5 5.1v5.8M11.5 7.6c0 2.4-3 2.2-6.2 3.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  ),
}

/* ------------------------------------------------------------------------------------------------ */
/* Copy                                                                                               */
/* ------------------------------------------------------------------------------------------------ */

const ASK: { chip: string; q: string; a: string; scene: SceneKey; src: Src[] }[] = [
  {
    chip: "What does he build?",
    q: "What does Kedhareswer build?",
    a: "Interfaces that feel alive: React components, landing pages and full templates, each shipped as one file you can drop into any app.",
    scene: "dawn",
    src: [
      { icon: "doc", title: "Project 01 case study", sub: "kedhar · components" },
      { icon: "call", title: "Intro call with Client 1", sub: "Past call · 2w ago" },
    ],
  },
  {
    chip: "How fast does he ship?",
    q: "How fast can he ship a landing page?",
    a: "Most landing pages go from first call to live in about a week, with a working preview to click through by day two.",
    scene: "meadow",
    src: [
      { icon: "doc", title: "Project 02 timeline", sub: "kedhar · templates" },
      { icon: "call", title: "Retro with Client 2", sub: "Past call · 1mo ago" },
    ],
  },
  {
    chip: "Who has he worked with?",
    q: "Who has Kedhareswer worked with?",
    a: "Founders and design teams at Client 1, Client 2 and Client 3, usually as the one engineer who turns a design file into motion.",
    scene: "dusk",
    src: [
      { icon: "call", title: "Kickoff with Client 3", sub: "Past call · 3d ago" },
      { icon: "doc", title: "Project 01 notes", sub: "kedhar · process" },
    ],
  },
]

const SIGNAL: { tab: string; follow: string; scene: SceneKey }[] = [
  { tab: "Context", follow: "What changed on the page around the time visits began to drop?", scene: "meadow" },
  { tab: "Go deeper", follow: "Which section do most visitors leave from, and on which device?", scene: "gold" },
  { tab: "Intent", follow: "Is the goal more sign-ups, or fewer of the wrong ones?", scene: "dusk" },
]

const PAST: { chip: string; q: string; from: string; a: string }[] = [
  { chip: "Motion budget", q: "Q. Will the animations slow the page down?", from: "Past answer from Project 01 (shipped)", a: "Everything animates on transform and opacity, so the page holds 60 fps even on a mid-range phone." },
  { chip: "Tight timeline", q: "Q. The timeline feels too tight.", from: "Past answer from Project 02 (shipped)", a: "I hear you, but most teams end up faster once the components are shared and the review loop is daily." },
  { chip: "Dark mode", q: "Q. Do we need a separate dark theme?", from: "Past answer from Client 1 (in review)", a: "No. Every piece reads its colours from tokens, so dark mode is one switch, not a second design." },
]

const DOCS: { q: string; from: string; a: string; hi: number }[] = [
  { q: "Q. Do the components support dark mode?", from: "Answer found in docs and Client 1's call", a: "Yes. Every component ships light and dark tokens, and swaps without a reload.", hi: 1 },
  { q: "Q. Can we install just one piece?", from: "Answer found in docs and Project 01's notes", a: "Yes. Each piece is a single file with its demo, so you install only what you use.", hi: 2 },
]

const BRIEF_ROWS: { k: string; v: string; src: "mail" | "cal" | "doc" | "chat" }[] = [
  { k: "Founded", v: "2019", src: "doc" },
  { k: "Industry", v: "Fintech", src: "doc" },
  { k: "Location", v: "Remote", src: "mail" },
  { k: "Team", v: "20–50", src: "chat" },
  { k: "Kickoff", v: "Thu, 10:00", src: "cal" },
]

const REVIEW: { tab: string; title: string; quote: string; time: string; note: string; say: string }[] = [
  {
    tab: "Growth areas",
    title: "Scope grew before the brief settled",
    quote: "“Can we also add a pricing page and the blog?”",
    time: "(0:53)",
    note: "The scope widened before the first review, so the timeline slipped by two days.",
    say: "“Let’s ship the landing first and park the blog for the next sprint.”",
  },
  {
    tab: "Went well",
    title: "The preview landed on day two",
    quote: "“Oh, it already moves. That’s exactly the feel.”",
    time: "(4:12)",
    note: "A clickable preview early turned the review from opinions into small, concrete notes.",
    say: "“I’ll send a preview link after every review, same time each day.”",
  },
  {
    tab: "Follow-ups",
    title: "Two questions left open",
    quote: "“Who signs off on the hero copy?”",
    time: "(11:40)",
    note: "Copy owner and launch date were never pinned down. Both block the last review.",
    say: "“Could you confirm who owns the copy, and the launch date, by Friday?”",
  },
]

const PRIVATE = "Private by design. No bots join your calls. No screens recorded. Your code stays in your repo and never leaves your control."

/* ------------------------------------------------------------------------------------------------ */
/* Styles                                                                                             */
/* ------------------------------------------------------------------------------------------------ */

const CSS = [
  ".cd-root{width:100%;min-width:0;--cd-bg:#0b0b0d;--cd-panel:#0e0e10;--cd-raise:#16161a;--cd-card:#1b1b1f;--cd-line:rgba(255,255,255,.09);--cd-line2:rgba(255,255,255,.16);--cd-fg:#f3f3f2;--cd-mute:#8d8d93;--cd-dim:#5d5d63;--cd-green:#3ddc84;--cd-g:clamp(12px,2.4cqi,28px);position:relative;overflow-x:hidden;overflow-y:auto;container-type:inline-size;isolation:isolate;background:var(--cd-bg);color:var(--cd-fg);font-family:'Geist',ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;line-height:1.35;scrollbar-width:thin;scrollbar-color:#2a2a2f transparent}",
  ".cd-root,.cd-root :where(*,*::before,*::after){box-sizing:border-box}",
  ".cd-root :where(button){font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent}",
  ".cd-root :where(a){color:inherit;text-decoration:none}",
  ".cd-root :where(h1,h2,h3,p){margin:0;font-weight:inherit}",
  ".cd-root :where(button,a):focus-visible{outline:2px solid var(--cd-green);outline-offset:3px;border-radius:10px}",
  ".cd-print{display:block;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges}",
  ".cd-dots{display:block;width:100%;height:100%}",
  ".cd-mono{font-family:'Geist Mono',ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--cd-mute)}",
  ".cd-serif{font-family:'Instrument Serif',Georgia,serif;font-style:italic;font-weight:400;letter-spacing:0}",
  /* hero */
  ".cd-hero{position:relative;min-height:max(var(--cd-h),600px);display:flex;flex-direction:column;overflow:hidden}",
  ".cd-hero-print{position:absolute;inset:0;z-index:0}",
  ".cd-nav{position:relative;z-index:3;height:64px;flex:none;display:flex;align-items:center;justify-content:space-between;padding:0 calc(var(--cd-g) + 10px)}",
  ".cd-brand{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:600;letter-spacing:-.02em}",
  ".cd-mark{position:relative;display:inline-grid;place-items:center;border-radius:30%;background:var(--cd-green);box-shadow:inset 0 -3px 0 rgba(0,0,0,.18)}",
  ".cd-mark-bar{width:12%;height:52%;border-radius:2px;background:#0b0b0d;animation:cd-blink 1.1s steps(1) infinite}",
  "@keyframes cd-blink{0%{opacity:1}55%{opacity:0}100%{opacity:1}}",
  ".cd-links{display:flex;gap:30px;margin-left:46px;margin-right:auto;font-size:14px;color:var(--cd-mute)}",
  ".cd-links a{transition:color .3s}",
  ".cd-links a:hover{color:var(--cd-fg)}",
  ".cd-ghost-btn{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 16px;border-radius:999px;border:1px solid var(--cd-line2);font-size:14px;transition:background-color .3s,border-color .3s}",
  ".cd-ghost-btn:hover{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.26)}",
  ".cd-head{position:relative;z-index:3;flex:none;display:flex;flex-direction:column;align-items:center;text-align:center;padding:clamp(18px,4.2cqi,46px) 20px 0}",
  ".cd-h1{font-size:clamp(34px,6.6cqi,84px);line-height:.98;letter-spacing:-.045em;font-weight:500;max-width:15ch}",
  ".cd-h1 span{display:block}",
  ".cd-sub{margin-top:clamp(14px,2cqi,22px);max-width:560px;font-size:clamp(14px,1.45cqi,17px);line-height:1.55;color:var(--cd-mute)}",
  ".cd-cta-row{margin-top:clamp(16px,2.4cqi,30px);display:flex;align-items:center;gap:12px}",
  ".cd-btn{display:inline-flex;align-items:center;gap:9px;height:44px;padding:0 20px;border-radius:999px;background:#ececea;color:#0b0b0d;font-size:15px;font-weight:500;box-shadow:inset 0 -2px 0 rgba(0,0,0,.12);transition:background-color .3s,transform .35s " + OUT + "}",
  ".cd-btn:hover{background:#fff;transform:translateY(-1px)}",
  ".cd-btn svg{transition:transform .35s " + OUT + "}",
  ".cd-btn:hover svg{transform:translateX(2px)}",
  ".cd-trust{margin-top:clamp(12px,1.6cqi,18px);display:flex;gap:6px;align-items:center;font-size:12px;color:var(--cd-dim)}",
  ".cd-trust b{color:var(--cd-mute);font-weight:500}",
  ".cd-slot{position:relative;z-index:2;flex:1 1 auto;min-height:330px;margin:clamp(18px,3.6cqi,48px) var(--cd-g) 0}",
  ".cd-menubar{position:absolute;left:0;right:0;top:0;height:32px;display:flex;align-items:center;gap:22px;padding:0 18px;font-size:13px;font-weight:500;color:#1a1a1a;background:linear-gradient(rgba(255,250,240,.55),rgba(255,250,240,.38));border-radius:14px 14px 0 0}",
  ".cd-menubar b{font-weight:700}",
  ".cd-menubar .cd-mb-r{margin-left:auto;display:flex;gap:16px;align-items:center;font-variant-numeric:tabular-nums}",
  ".cd-askwrap{position:absolute;left:50%;top:clamp(46px,6cqi,62px);width:min(500px,calc(100% - 36px));transform:translate3d(-50%,0,0)}",
  ".cd-askline{display:flex;gap:10px;align-items:flex-start}",
  ".cd-askline>.cd-mark{flex:none;margin-top:4px;box-shadow:0 0 0 3px rgba(11,11,13,.35)}",
  ".cd-card{flex:1 1 auto;min-width:0;padding:16px 18px 14px;border-radius:18px;background:linear-gradient(160deg,rgba(64,60,52,.86),rgba(34,34,32,.9));border:1px solid rgba(255,255,255,.14);box-shadow:0 24px 48px -24px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.12)}",
  ".cd-q{font-size:15px;font-weight:500;color:var(--cd-fg)}",
  ".cd-from{margin-top:3px;font-size:12.5px;color:rgba(243,243,242,.55)}",
  ".cd-a{margin-top:8px;font-size:clamp(14px,1.4cqi,16px);line-height:1.42;color:#fff}",
  ".cd-caret{display:inline-block;width:2px;height:1em;margin-left:1px;vertical-align:-.14em;background:var(--cd-green);animation:cd-blink 1s steps(1) infinite}",
  ".cd-srcs{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}",
  ".cd-src{display:inline-flex;align-items:center;gap:8px;min-width:0;max-width:100%;padding:6px 10px 6px 7px;border-radius:10px;background:rgba(0,0,0,.22);border:1px solid rgba(255,255,255,.08)}",
  ".cd-src-ic{flex:none;width:18px;height:18px;border-radius:50%;display:grid;place-items:center;font-size:9px;font-weight:700;color:#0b0b0d;background:var(--cd-green)}",
  ".cd-ic-call{background:#d9c7b0}",
  ".cd-ic-doc{border-radius:5px;background:linear-gradient(135deg,#6fe3a5,#2fa86a)}",
  ".cd-src-t{display:flex;flex-direction:column;min-width:0;line-height:1.15}",
  ".cd-src-t b{font-size:11.5px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
  ".cd-src-t i{font-style:normal;font-size:10.5px;color:rgba(243,243,242,.5)}",
  ".cd-chips{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:12px}",
  ".cd-chip{height:30px;padding:0 12px;border-radius:999px;font-size:12.5px;color:rgba(255,255,255,.86);background:rgba(20,20,22,.62);border:1px solid rgba(255,255,255,.14);transition:background-color .3s,color .3s,border-color .3s}",
  ".cd-chip:hover{background:rgba(20,20,22,.82)}",
  ".cd-chip[aria-pressed=true]{background:#ececea;color:#0b0b0d;border-color:#ececea}",
  ".cd-stack{display:grid}",
  ".cd-stack>*{grid-area:1/1}",
  ".cd-ghost{visibility:hidden}",
  ".cd-short .cd-nav{height:56px}",
  ".cd-short .cd-head{padding-top:clamp(8px,1.6cqi,20px)}",
  ".cd-short .cd-h1{font-size:clamp(30px,5.4cqi,70px)}",
  ".cd-short .cd-sub{margin-top:12px}",
  ".cd-short .cd-cta-row{margin-top:18px}",
  ".cd-short .cd-slot{margin-top:clamp(16px,2.2cqi,28px)}",
  /* intro */
  ".cd-intro{position:absolute;inset:0;z-index:5;display:grid;place-items:center;pointer-events:none;transition:opacity .5s " + OUT + "}",
  ".cd-intro-c{display:flex;flex-direction:column;align-items:center;gap:14px;padding:14px 20px;border-radius:16px;background:rgba(11,11,13,.82)}",
  ".cd-count{font-family:'Geist Mono',ui-monospace,monospace;font-size:13px;letter-spacing:.14em;color:var(--cd-mute);font-variant-numeric:tabular-nums}",
  ".cd-intro-name{font-size:clamp(22px,3cqi,32px);font-weight:500;letter-spacing:-.03em}",
  ".cd-skip{position:absolute;z-index:6;right:calc(var(--cd-g) + 10px);top:76px;height:30px;padding:0 12px;border-radius:999px;font-size:12px;color:var(--cd-mute);background:rgba(11,11,13,.7);border:1px solid var(--cd-line2);transition:opacity .4s,color .3s}",
  ".cd-skip:hover{color:var(--cd-fg)}",
  ".cd-beat{opacity:0;transform:translate3d(0,16px,0);will-change:opacity,transform;transition:opacity .7s " + OUT + ",transform .9s " + OUT + ";transition-delay:var(--d,0ms)}",
  ".cd-ready .cd-beat{opacity:1;transform:translate3d(0,0,0)}",
  ".cd-card-in{opacity:0;transform:translate3d(0,18px,0);will-change:opacity,transform;transition:opacity .7s " + OUT + ",transform .9s " + OUT + ";transition-delay:var(--d,0ms)}",
  ".cd-ready .cd-card-in{opacity:1;transform:translate3d(0,0,0)}",
  /* frame */
  ".cd-frame{position:relative;margin:0 var(--cd-g);border-left:1px solid var(--cd-line);border-right:1px solid var(--cd-line);background:repeating-linear-gradient(135deg,rgba(255,255,255,.028) 0 1px,transparent 1px 7px)}",
  ".cd-col{position:relative;max-width:860px;margin:0 auto;background:var(--cd-bg);border-left:1px solid var(--cd-line);border-right:1px solid var(--cd-line)}",
  ".cd-label{position:relative;height:56px;display:flex;align-items:center;border-top:1px solid var(--cd-line);border-bottom:1px solid var(--cd-line);background:var(--cd-bg)}",
  ".cd-label>div{width:100%;max-width:860px;margin:0 auto;display:flex;justify-content:space-between;padding:0 2px}",
  ".cd-lead{padding:clamp(44px,6cqi,64px) 24px;text-align:center;font-size:clamp(22px,2.6cqi,30px);line-height:1.18;letter-spacing:-.025em;border-bottom:1px solid var(--cd-line)}",
  ".cd-lead .cd-serif{font-size:1.08em}",
  ".cd-grid{display:grid;grid-template-columns:1fr 1fr}",
  ".cd-cell{position:relative;padding:34px 28px 0;min-width:0;border-bottom:1px solid var(--cd-line)}",
  ".cd-grid>.cd-cell:nth-child(odd){border-right:1px solid var(--cd-line)}",
  ".cd-cell h3{font-size:clamp(19px,1.9cqi,22px);line-height:1.2;letter-spacing:-.02em;max-width:15ch}",
  ".cd-cell p{margin-top:10px;font-size:15px;line-height:1.5;color:var(--cd-mute);max-width:36ch}",
  ".cd-vis{position:relative;height:330px;margin:26px -28px 0;overflow:hidden}",
  ".cd-vis-pad{position:absolute;inset:0;display:grid;place-items:center;padding:0 28px}",
  ".cd-split{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid var(--cd-line)}",
  ".cd-split>.cd-cell{border-bottom:0;border-right:1px solid var(--cd-line);display:flex;flex-direction:column;padding-bottom:28px}",
  ".cd-split>.cd-paint{position:relative;overflow:hidden}",
  ".cd-paint>.cd-print{position:absolute;inset:0}",
  ".cd-paint>.cd-over{position:relative;min-height:360px;height:100%;display:grid;place-items:center;padding:24px}",
  ".cd-tabs{margin-top:auto;padding-top:26px;display:flex;gap:6px;flex-wrap:wrap}",
  ".cd-tab{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 13px;border-radius:999px;font-size:13px;color:var(--cd-mute);border:1px solid var(--cd-line2);transition:background-color .35s,color .35s,border-color .35s}",
  ".cd-tab:hover{color:var(--cd-fg)}",
  ".cd-tab[aria-selected=true]{background:#ececea;color:#0b0b0d;border-color:#ececea}",
  /* mock windows */
  ".cd-win{width:100%;max-width:400px;border-radius:14px;background:#141417;border:1px solid var(--cd-line2);box-shadow:0 30px 60px -30px rgba(0,0,0,.8)}",
  ".cd-win-top{display:flex;align-items:center;gap:8px;height:38px;padding:0 12px;border-bottom:1px solid var(--cd-line)}",
  ".cd-dot3{display:flex;gap:6px}",
  ".cd-dot3 i{width:10px;height:10px;border-radius:50%;background:#ff5f57}",
  ".cd-dot3 i:nth-child(2){background:#febc2e}",
  ".cd-dot3 i:nth-child(3){background:#28c840}",
  ".cd-url{flex:1;min-width:0;height:24px;display:flex;align-items:center;gap:6px;padding:0 9px;border-radius:7px;background:rgba(255,255,255,.06);font-size:11.5px;color:var(--cd-mute);white-space:nowrap;overflow:hidden}",
  ".cd-win-b{padding:14px 16px 16px}",
  ".cd-docline{height:7px;border-radius:4px;background:rgba(255,255,255,.07);margin-top:8px;transition:background-color .5s}",
  ".cd-docline[data-hi=true]{background:rgba(61,220,132,.45)}",
  ".cd-doctitle{font-size:14px;color:rgba(243,243,242,.6)}",
  ".cd-mini{position:relative;margin:-26px 0 0 36px;padding:13px 15px;border-radius:14px;background:#0f0f12;border:1px solid var(--cd-line2);box-shadow:0 18px 40px -18px rgba(0,0,0,.9);text-align:left;cursor:pointer;width:calc(100% - 36px);display:block;transition:border-color .3s}",
  ".cd-mini:hover{border-color:rgba(255,255,255,.28)}",
  ".cd-mini .cd-q{font-size:13.5px}",
  ".cd-mini .cd-from{font-size:11.5px;color:var(--cd-mute)}",
  ".cd-mini .cd-a{font-size:14px;margin-top:6px}",
  ".cd-mini-hint{position:absolute;right:12px;top:12px;font-size:10.5px;color:var(--cd-dim)}",
  /* rings */
  ".cd-rings{position:absolute;inset:0}",
  ".cd-ring{position:absolute;left:50%;top:34%;border-radius:50%;border:1px dashed rgba(90,130,255,.45);transform:translate3d(-50%,-50%,0)}",
  ".cd-avatar{position:absolute;left:50%;top:34%;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-weight:600;font-size:15px;color:#0b0b0d;background:linear-gradient(140deg,#f0dfc8,#b89c7a);transform:translate3d(-50%,-50%,0);box-shadow:0 0 0 4px rgba(11,11,13,.9)}",
  ".cd-orb{position:absolute;left:0;top:0;height:30px;padding:0 12px;border-radius:999px;font-size:12.5px;white-space:nowrap;color:rgba(243,243,242,.72);background:#1a1a1e;border:1px solid var(--cd-line2);transition:color .35s,background-color .35s,border-color .35s,box-shadow .35s}",
  ".cd-orb:hover{color:#fff}",
  ".cd-orb[aria-pressed=true]{color:#fff;background:#23232a;border-color:rgba(120,150,255,.6);box-shadow:0 0 0 4px rgba(90,130,255,.16)}",
  ".cd-past{position:absolute;left:28px;right:28px;bottom:18px;padding:13px 16px;border-radius:16px;background:linear-gradient(180deg,#16161b,#101014);border:1px solid var(--cd-line2)}",
  ".cd-past .cd-q{font-size:14px}",
  ".cd-past .cd-from{color:var(--cd-mute);font-size:12px}",
  ".cd-past .cd-a{font-size:14.5px;margin-top:6px}",
  /* signal */
  ".cd-signal{width:min(380px,100%);padding:16px 18px;border-radius:16px;background:rgba(22,22,24,.9);border:1px solid rgba(255,255,255,.12);box-shadow:0 30px 60px -30px rgba(0,0,0,.7)}",
  ".cd-signal-h{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--cd-mute)}",
  ".cd-signal-h i{width:18px;height:18px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:10px;background:rgba(255,255,255,.1)}",
  ".cd-signal-q{margin-top:12px;font-size:15.5px;line-height:1.35}",
  ".cd-signal-q b{font-weight:600}",
  ".cd-follow{margin-top:12px;display:flex;gap:10px;font-size:14px;line-height:1.45;color:rgba(243,243,242,.82)}",
  ".cd-follow>span:first-child{color:var(--cd-green);flex:none}",
  /* brief */
  ".cd-brief{width:min(420px,100%);border-radius:14px;background:#151518;border:1px solid var(--cd-line2);box-shadow:0 34px 70px -30px rgba(0,0,0,.75)}",
  ".cd-brief h4{margin:0;font-size:15px;font-weight:600;display:flex;align-items:center;gap:8px}",
  ".cd-brief-p{margin-top:10px;padding:11px 12px;border-radius:10px;background:rgba(255,255,255,.04);font-size:13px;line-height:1.45;color:rgba(243,243,242,.82)}",
  ".cd-brief-g{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:12px}",
  ".cd-kv{display:grid;grid-template-columns:72px 1fr;row-gap:2px;font-size:12.5px}",
  ".cd-kv>span{padding:3px 6px;border-radius:6px;transition:background-color .45s}",
  ".cd-kv>span:nth-child(odd){color:var(--cd-mute);padding-left:0}",
  ".cd-kv>span[data-hi=true]{background:rgba(255,196,60,.18)}",
  ".cd-kv-h{grid-column:1/-1;font-size:11px;color:var(--cd-dim);margin-bottom:4px}",
  ".cd-who{display:flex;gap:8px;align-items:center;margin-top:8px;font-size:12.5px;line-height:1.2}",
  ".cd-who i{flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:10px;font-weight:700;color:#0b0b0d;background:#d9c7b0}",
  ".cd-who small{display:block;font-size:11px;color:var(--cd-mute)}",
  ".cd-srcrow{display:flex;gap:4px;margin-top:auto;padding-top:26px}",
  ".cd-srcbtn{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;color:var(--cd-mute);transition:color .3s,background-color .3s}",
  ".cd-srcbtn:hover{color:var(--cd-fg);background:rgba(255,255,255,.06)}",
  ".cd-srcbtn[aria-pressed=true]{color:#0b0b0d;background:#ffd25a}",
  /* platform */
  ".cd-pill{display:flex;align-items:center;gap:10px;height:52px;padding:0 7px 0 9px;border-radius:999px;background:rgba(40,40,46,.86);border:1px solid rgba(255,255,255,.16);box-shadow:0 16px 40px -16px rgba(0,0,0,.6);color:#fff;transition:background-color .5s}",
  ".cd-pill-t{display:flex;flex-direction:column;line-height:1.15;min-width:0;width:150px}",
  ".cd-pill-t b{font-size:14px;font-weight:500}",
  ".cd-pill-t i{font-style:normal;font-size:11.5px;color:rgba(255,255,255,.55);font-variant-numeric:tabular-nums}",
  ".cd-pill-btn{flex:none;white-space:nowrap;height:38px;padding:0 16px;border-radius:999px;background:#21c07a;color:#fff;font-size:14px;font-weight:500;transition:background-color .35s}",
  ".cd-pill-btn:hover{background:#29d488}",
  ".cd-pill-btn[aria-pressed=true]{background:rgba(255,255,255,.12)}",
  ".cd-bars{display:flex;gap:2px;align-items:center;height:22px;width:42px}",
  ".cd-bars i{flex:1;border-radius:2px;background:#21c07a;animation:cd-bar .9s ease-in-out infinite alternate}",
  "@keyframes cd-bar{0%{height:25%}100%{height:100%}}",
  ".cd-dock{position:absolute;left:50%;bottom:26px;display:flex;gap:10px;padding:9px;border-radius:20px;background:rgba(255,255,255,.4);border:1px solid rgba(255,255,255,.55);transform:translate3d(-50%,0,0)}",
  ".cd-app{width:46px;height:46px;border-radius:12px;display:grid;place-items:center;color:#fff;box-shadow:inset 0 -2px 0 rgba(0,0,0,.18);transition:transform .5s " + OUT + "}",
  ".cd-app[data-on=true]{transform:translate3d(0,-10px,0)}",
  /* review + automate */
  ".cd-rev-tabs{display:flex;gap:4px;margin-bottom:12px;flex-wrap:wrap}",
  ".cd-rev-tabs button{height:28px;padding:0 10px;border-radius:8px;font-size:12px;color:var(--cd-mute);transition:background-color .3s,color .3s}",
  ".cd-rev-tabs button[aria-selected=true]{background:rgba(255,255,255,.09);color:var(--cd-fg)}",
  ".cd-rev h4{margin:0;font-size:13.5px;font-weight:500}",
  ".cd-bub{display:flex;gap:8px;margin-top:9px;font-size:12.5px;line-height:1.45}",
  ".cd-bub>i{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:9.5px;font-weight:700;color:#0b0b0d;background:#d9c7b0}",
  ".cd-bub>span{padding:7px 10px;border-radius:10px;background:rgba(255,160,60,.14);color:rgba(255,236,214,.92)}",
  ".cd-bub-k>span{background:rgba(255,255,255,.06);color:rgba(243,243,242,.86)}",
  ".cd-rev-note{margin-top:9px;font-size:12.5px;line-height:1.45;color:rgba(243,243,242,.7)}",
  ".cd-rev-try{margin-top:10px;font-size:11px;color:var(--cd-dim)}",
  ".cd-apps{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:20px}",
  ".cd-apps-row{display:flex;gap:clamp(12px,2.4cqi,26px)}",
  ".cd-tile{width:clamp(76px,9cqi,104px);aspect-ratio:1;border-radius:24px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:linear-gradient(180deg,#26262b,#1a1a1e);border:1px solid var(--cd-line2);box-shadow:0 20px 40px -20px rgba(0,0,0,.8),inset 0 1px 0 rgba(255,255,255,.08);font-size:12px;color:var(--cd-mute);transition:transform .5s " + OUT + ",border-color .3s,color .3s}",
  ".cd-tile svg{width:30px;height:30px;color:var(--cd-fg)}",
  ".cd-tile:hover{transform:translate3d(0,-4px,0);border-color:rgba(255,255,255,.28);color:var(--cd-fg)}",
  ".cd-log{width:min(320px,100%);display:flex;flex-direction:column;gap:6px;min-height:104px}",
  ".cd-log-i{display:flex;align-items:center;gap:8px;height:30px;padding:0 12px;border-radius:10px;font-size:12.5px;background:rgba(61,220,132,.1);border:1px solid rgba(61,220,132,.22);color:rgba(220,255,236,.9);animation:cd-rise .6s " + OUT + " both}",
  ".cd-log-i b{margin-left:auto;font-weight:500;color:var(--cd-green)}",
  ".cd-log-empty{height:30px;display:grid;place-items:center;font-size:12.5px;color:var(--cd-dim);border:1px dashed var(--cd-line2);border-radius:10px}",
  "@keyframes cd-rise{0%{opacity:0;transform:translate3d(0,10px,0)}100%{opacity:1;transform:translate3d(0,0,0)}}",
  /* smarter */
  ".cd-learn{display:flex;flex-direction:column;align-items:center;gap:16px;width:min(330px,100%)}",
  ".cd-lcard{width:100%;padding:12px 14px;border-radius:14px;background:rgba(14,30,70,.78);border:1px solid rgba(160,200,255,.24);transition:opacity .6s " + OUT + ",transform .8s " + OUT + "}",
  ".cd-lcard .cd-q{font-size:13.5px}",
  ".cd-lcard .cd-from{font-size:11.5px;color:rgba(200,220,255,.6)}",
  ".cd-lcard .cd-a{font-size:14px;margin-top:5px}",
  ".cd-lcard[data-off=true]{opacity:.4;transform:translate3d(0,0,0) scale(.97)}",
  ".cd-lcard-new{opacity:0;transform:translate3d(0,14px,0)}",
  ".cd-lcard-new[data-on=true]{opacity:1;transform:translate3d(0,0,0)}",
  ".cd-release{display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 13px;border-radius:999px;font-size:12.5px;color:#e8f0ff;background:rgba(120,160,255,.22);border:1px solid rgba(160,200,255,.3);transition:opacity .5s " + OUT + "}",
  /* private */
  ".cd-priv{padding:clamp(70px,10cqi,120px) 0 0}",
  ".cd-priv-box{max-width:860px;margin:0 auto;border:1px solid var(--cd-line);background:var(--cd-bg)}",
  ".cd-statement{padding:clamp(34px,5cqi,54px) clamp(22px,4cqi,40px);font-size:clamp(22px,2.6cqi,30px);line-height:1.22;letter-spacing:-.025em;border-bottom:1px solid var(--cd-line)}",
  ".cd-statement span{opacity:clamp(.26,calc(var(--p,0) * (var(--n) + 2) - var(--i)),1);transition:opacity .2s linear}",
  ".cd-statement span.cd-strong{font-weight:600}",
  ".cd-pgrid{display:grid;grid-template-columns:1fr 1fr}",
  ".cd-pcell{padding:26px 22px 0;min-width:0;border-bottom:1px solid var(--cd-line)}",
  ".cd-pgrid>.cd-pcell:nth-child(odd){border-right:1px solid var(--cd-line)}",
  ".cd-pgrid>.cd-pcell:nth-last-child(-n+2){border-bottom:0}",
  ".cd-pcell h3{font-size:18px;letter-spacing:-.015em}",
  ".cd-pcell p{margin-top:8px;font-size:14.5px;line-height:1.5;color:var(--cd-mute)}",
  ".cd-pvis{height:140px;margin:16px -6px 18px}",
  ".cd-dotbg{background:radial-gradient(rgba(255,255,255,.055) 1px,transparent 1.3px) 0 0/8px 8px}",
  /* cta + footer */
  ".cd-end{position:relative;padding:clamp(70px,10cqi,110px) var(--cd-g) 0;overflow:hidden}",
  ".cd-cta{position:relative;z-index:1;max-width:862px;margin:0 auto;padding:clamp(30px,4.4cqi,44px) clamp(22px,4cqi,40px);border-radius:4px;background:#1f1f22;border:1px solid var(--cd-line)}",
  ".cd-cta h2{font-size:clamp(28px,3.4cqi,38px);letter-spacing:-.035em;line-height:1.05}",
  ".cd-cta p{margin-top:12px;font-size:16px;color:var(--cd-mute)}",
  ".cd-cta .cd-btn{margin-top:clamp(26px,4cqi,44px)}",
  ".cd-word{position:relative;z-index:0;margin-top:-10px;text-align:center;font-weight:600;font-size:clamp(64px,15.4cqi,200px);line-height:.8;letter-spacing:-.06em;color:rgba(255,255,255,.035);white-space:nowrap;user-select:none;height:.62em;overflow:hidden}",
  ".cd-foot{border-top:1px solid var(--cd-line)}",
  ".cd-foot>.cd-frame{background:none}",
  ".cd-foot-row{max-width:860px;margin:0 auto;padding:26px 2px;font-size:13.5px;line-height:1.6;color:var(--cd-mute);display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap}",
  ".cd-foot-row+.cd-foot-row{border-top:1px solid var(--cd-line)}",
  ".cd-foot-row a{color:var(--cd-fg);transition:color .3s}",
  ".cd-foot-row a:hover{color:var(--cd-green)}",
  ".cd-foot-links{display:flex;gap:16px}",
  /* reveal on scroll */
  ".cd-rise{opacity:0;transform:translate3d(0,22px,0);transition:opacity .8s " + OUT + ",transform 1s " + OUT + ";transition-delay:var(--d,0ms)}",
  ".cd-rise[data-in=true]{opacity:1;transform:translate3d(0,0,0)}",
  /* narrow */
  "@container (max-width:760px){.cd-grid,.cd-split,.cd-pgrid{grid-template-columns:1fr}.cd-grid>.cd-cell:nth-child(odd),.cd-split>.cd-cell,.cd-pgrid>.cd-pcell:nth-child(odd){border-right:0}.cd-split>.cd-cell{border-bottom:1px solid var(--cd-line)}.cd-pgrid>.cd-pcell:nth-last-child(2){border-bottom:1px solid var(--cd-line)}.cd-links,.cd-nav .cd-ghost-btn{display:none}.cd-nav{justify-content:center}.cd-menubar .cd-mb-m{display:none}.cd-col{border-left:0;border-right:0}.cd-label>div{padding:0 16px}.cd-foot-row{padding:22px 16px}}",
  "@container (max-width:480px){.cd-h1{font-size:clamp(30px,9cqi,44px)}.cd-cell{padding:28px 18px 0}.cd-vis{margin:22px -18px 0;height:380px}.cd-pill-t{width:auto;flex:1 1 auto}.cd-pill-t i{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cd-brief-g{grid-template-columns:1fr}.cd-vis-pad{padding:0 18px}.cd-chips .cd-chip:nth-child(3){display:none}.cd-menubar{gap:12px;padding:0 12px}.cd-mb-r>:not(:last-child){display:none}}",
  "@media (prefers-reduced-motion:reduce){.cd-root *,.cd-root *::before,.cd-root *::after{transition-duration:.01ms!important;transition-delay:0ms!important;animation-duration:.01ms!important;animation-iteration-count:1!important}}",
].join("\n")

/* ------------------------------------------------------------------------------------------------ */
/* Hero                                                                                               */
/* ------------------------------------------------------------------------------------------------ */

function useClock(): string {
  const [s, setS] = React.useState("")
  React.useEffect(() => {
    const f = () => {
      const d = new Date()
      const day = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }).replace(",", "")
      const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
      setS(day + " " + time)
    }
    f()
    const id = window.setInterval(f, 15000)
    return () => window.clearInterval(id)
  }, [])
  return s
}

function Hero(props: { intro: boolean; onDone: () => void; scroller: React.RefObject<HTMLDivElement | null> }) {
  const heroRef = React.useRef(null as HTMLDivElement | null)
  const slotRef = React.useRef(null as HTMLDivElement | null)
  const matRef = React.useRef(null as HTMLDivElement | null)
  const introRef = React.useRef(null as HTMLDivElement | null)
  const countRef = React.useRef(null as HTMLSpanElement | null)
  const ctl = React.useRef({ cell: 3, levels: 8, reveal: 1, dirty: true, fx: 0, fy: 0, fw: 1, fh: 1, cx: 0, cy: 0, cw: 1, ch: 1 } as Ctl).current
  const [ready, setReady] = React.useState(false)
  const [phase, setPhase] = React.useState(props.intro ? "intro" : "done")
  const [qi, setQi] = React.useState(0)
  const [typing, setTyping] = React.useState(false)
  const [touched, setTouched] = React.useState(false)
  const skipRef = React.useRef(false)
  const clock = useClock()
  const [short, setShort] = React.useState(false)
  React.useEffect(() => {
    const sc = props.scroller.current
    if (!sc) return
    const ro = new ResizeObserver(() => setShort(sc.clientHeight < 860))
    ro.observe(sc)
    return () => ro.disconnect()
  }, [props.scroller])
  const ask = ASK[qi]
  const q = useTyped(ask.q, typing, 40)
  const qDone = q.length === ask.q.length
  const [aOn, setAOn] = React.useState(false)
  const a = useTyped(ask.a, aOn, 70)
  const aDone = a.length === ask.a.length

  // place the mat on the window slot
  const placeMat = React.useCallback((k: number) => {
    const hero = heroRef.current
    const slot = slotRef.current
    const mat = matRef.current
    if (!hero || !slot || !mat) return
    const H = hero.getBoundingClientRect()
    const S = slot.getBoundingClientRect()
    const e = easeInOut(k)
    const l = (S.left - H.left) * e
    const t = (S.top - H.top) * e
    const w = H.width + (S.width - H.width) * e
    const h = H.height + (S.bottom - H.top - t - H.height) * e
    // the window: a clip on the print layer (a huge box-shadow mat stalled the GPU for ~100 ms)
    const r = Math.max(0, H.width - l - w)
    const b = Math.max(0, H.height - t - h - 40 * e)
    mat.style.clipPath = "inset(" + t.toFixed(1) + "px " + r.toFixed(1) + "px " + b.toFixed(1) + "px " + l.toFixed(1) + "px round " + (14 * e).toFixed(1) + "px " + (14 * e).toFixed(1) + "px 0 0)"
    // the landscape is composed for the window it ends in; while the mat closes it only crops
    const fx = (S.left - H.left) / H.width
    const fy = (S.top - H.top) / H.height
    const fw = S.width / H.width
    const fh = (S.bottom - S.top) / H.height
    const moved = Math.abs(fx - ctl.fx) + Math.abs(fy - ctl.fy) + Math.abs(fw - ctl.fw) + Math.abs(fh - ctl.fh) > 1e-4
    ctl.fx = fx
    ctl.fy = fy
    ctl.fw = fw
    ctl.fh = fh
    ctl.cx = l / H.width
    ctl.cy = t / H.height
    ctl.cw = w / H.width
    ctl.ch = 1 - ctl.cy
    if (moved) ctl.dirty = true
  }, [ctl])

  React.useEffect(() => {
    const reduced = prefersReduced()
    if (!props.intro || reduced) {
      placeMat(1)
      setReady(true)
      setPhase("done")
      props.onDone()
      const id = window.setTimeout(() => setTyping(true), reduced ? 0 : 500)
      return () => window.clearTimeout(id)
    }
    ctl.reveal = 0
    ctl.cell = 18
    ctl.levels = 3
    placeMat(0)
    let raf = 0
    let clockMs = 0
    let prev = -1
    let fontsOk = false
    const fontsReady = () => {
      try {
        return document.fonts ? document.fonts.check("500 20px Geist") : true
      } catch {
        return true
      }
    }
    const started = performance.now()
    const step = (now: number) => {
      if (prev < 0) prev = now
      const dt = clamp(now - prev, 0, 100)
      prev = now
      // hold at 00 until the type has arrived (at most 1.2 s), so nothing swaps font mid-count
      if (!fontsOk) fontsOk = fontsReady() || now - started > 1200
      if (fontsOk) clockMs += dt
      if (skipRef.current) clockMs = Math.max(clockMs, INTRO.matEnd + 600)
      const ms = clockMs
      ctl.reveal = easeOut(ms / INTRO.reveal)
      const r = refineAt(ms)
      ctl.cell = r.cell
      ctl.levels = r.levels
      if (countRef.current) countRef.current.textContent = String(Math.min(100, Math.floor((ms / 2100) * 100))).padStart(2, "0") + " / 100"
      if (introRef.current) introRef.current.style.opacity = ms > 2150 ? "0" : "1"
      placeMat((ms - INTRO.matStart) / (INTRO.matEnd - INTRO.matStart))
      if (ms >= INTRO.ready) setReady(true)
      if (ms >= INTRO.matEnd) {
        ctl.reveal = 1
        ctl.cell = 3
        ctl.levels = 8
        setPhase("done")
        props.onDone()
        window.setTimeout(() => setTyping(true), Math.max(0, INTRO.typing - INTRO.matEnd))
        return
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
    // runs once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // keep the mat on the slot when the page resizes
  React.useEffect(() => {
    if (phase !== "done") return
    const hero = heroRef.current
    if (!hero) return
    placeMat(1)
    const ro = new ResizeObserver(() => placeMat(1))
    ro.observe(hero)
    return () => ro.disconnect()
  }, [phase, placeMat])

  // answer types once the question has
  React.useEffect(() => {
    setAOn(false)
    if (!typing || !qDone) return
    const id = window.setTimeout(() => setAOn(true), 350)
    return () => window.clearTimeout(id)
  }, [typing, qDone, qi])

  // cycle on its own until someone asks
  React.useEffect(() => {
    if (touched || !aDone || prefersReduced()) return
    const id = window.setTimeout(() => setQi((i) => (i + 1) % ASK.length), 5200)
    return () => window.clearTimeout(id)
  }, [touched, aDone, qi])

  const pick = (i: number) => {
    setTouched(true)
    if (i === qi) return
    setQi(i)
    setTyping(true)
  }

  const words = ["Design engineer who", "answers before you ask"]
  return (
    <section ref={heroRef} className={"cd-hero" + (ready ? " cd-ready" : "") + (short ? " cd-short" : "")} id="cd-top" aria-label="Kedhareswer, design engineer">
      <div ref={matRef} className="cd-hero-print">
        <Dither scene={ask.scene} ctl={ctl} label={"A dithered landscape: " + (ask.scene === "dawn" ? "misty hills at dawn" : ask.scene === "meadow" ? "clouds over a meadow" : "a low sun over the sea")} />
      </div>
      <nav className="cd-nav cd-beat" style={{ "--d": "0ms" } as React.CSSProperties} aria-label="Main">
        <a className="cd-brand" href="#cd-top">
          <Mark />
          Kedhareswer
        </a>
        <div className="cd-links">
          <a href="#cd-during">Work</a>
          <a href="#cd-before">Process</a>
          <a href="#cd-contact">Contact</a>
        </div>
        <a className="cd-ghost-btn" href={"mailto:" + EMAIL}>
          Email
        </a>
      </nav>
      <div className="cd-head">
        <h1 className="cd-h1" aria-label={words.join(" ")}>
          {words.map((w, i) => (
            <span key={i} className="cd-beat" style={{ "--d": 150 + i * 300 + "ms" } as React.CSSProperties} aria-hidden="true">
              {w}
            </span>
          ))}
        </h1>
        <p className="cd-sub cd-beat" style={{ "--d": "750ms" } as React.CSSProperties}>
          Kedhareswer builds interfaces, components and templates that think on their feet. Ask the window anything about his work.
        </p>
        <div className="cd-cta-row cd-beat" style={{ "--d": "1050ms" } as React.CSSProperties}>
          <a className="cd-btn" href={"mailto:" + EMAIL}>
            Work with Kedhar {Icon.arrow}
          </a>
        </div>
        <p className="cd-trust cd-beat" style={{ "--d": "1300ms" } as React.CSSProperties}>
          Trusted by <b>Client 1</b>·<b>Client 2</b>·<b>Client 3</b>
        </p>
      </div>
      <div ref={slotRef} className="cd-slot">
        <div className="cd-menubar cd-beat" style={{ "--d": "800ms" } as React.CSSProperties} aria-hidden="true">
          <b>Kedhar</b>
          <span className="cd-mb-m">File</span>
          <span className="cd-mb-m">Edit</span>
          <span className="cd-mb-m">View</span>
          <span className="cd-mb-m">Window</span>
          <span className="cd-mb-m">Help</span>
          <span className="cd-mb-r">
            {Icon.wifi}
            {Icon.search}
            <span>{clock}</span>
          </span>
        </div>
        <div className="cd-askwrap">
          <div className="cd-card-in" style={{ "--d": "1100ms" } as React.CSSProperties}>
          <div className="cd-askline">
            <Mark size={30} />
            <div className="cd-card" aria-live="polite">
              <Reserve
                variants={ASK.map((x, i) => (
                  <div key={i}>
                    <div className="cd-q">Q. {x.q}</div>
                    <div className="cd-from">Best answer from past work</div>
                    <div className="cd-a">{x.a}</div>
                    <div className="cd-srcs">
                      {x.src.map((s) => (
                        <Source key={s.title} {...s} />
                      ))}
                    </div>
                  </div>
                ))}
                active={
                  <div>
                    <div className="cd-q">
                      Q. {q}
                      {!qDone && typing ? <span className="cd-caret" /> : null}
                    </div>
                    <div className="cd-from" style={{ opacity: qDone ? 1 : 0, transition: "opacity .4s" }}>
                      Best answer from past work
                    </div>
                    <div className="cd-a">
                      {a}
                      {aOn && !aDone ? <span className="cd-caret" /> : null}
                    </div>
                    <div className="cd-srcs" style={{ opacity: aDone ? 1 : 0, transform: aDone ? "translate3d(0,0,0)" : "translate3d(0,6px,0)", transition: "opacity .5s, transform .6s " + OUT }}>
                      {ask.src.map((s) => (
                        <Source key={s.title} {...s} />
                      ))}
                    </div>
                  </div>
                }
              />
            </div>
          </div>
          <div className="cd-chips" role="group" aria-label="Ask about Kedhareswer">
            {ASK.map((x, i) => (
              <button key={x.chip} className="cd-chip" aria-pressed={i === qi} onClick={() => pick(i)}>
                {x.chip}
              </button>
            ))}
          </div>
          </div>
        </div>
      </div>
      {phase === "intro" ? (
        <>
          <div ref={introRef} className="cd-intro" aria-hidden="true">
            <div className="cd-intro-c">
              <span className="cd-intro-name">
                Kedhareswer<span className="cd-caret" />
              </span>
              <span ref={countRef} className="cd-count">
                00 / 100
              </span>
            </div>
          </div>
          <button className="cd-skip" onClick={() => (skipRef.current = true)}>
            Skip intro
          </button>
        </>
      ) : null}
    </section>
  )
}

/* ------------------------------------------------------------------------------------------------ */
/* Sections                                                                                           */
/* ------------------------------------------------------------------------------------------------ */

function Label(props: { n: string; left: string; right: string; id?: string }) {
  return (
    <div className="cd-label" id={props.id}>
      <div>
        <span className="cd-mono">
          [{props.n}] {props.left}
        </span>
        <span className="cd-mono">/ {props.right}</span>
      </div>
    </div>
  )
}

function DocsCell() {
  const ref = React.useRef(null as HTMLDivElement | null)
  const seen = useSeen(ref)
  const [i, setI] = React.useState(0)
  const d = DOCS[i]
  const a = useTyped(d.a, seen, 60)
  return (
    <div className="cd-cell">
      <h3 className="cd-rise">Instant answers from your docs</h3>
      <p className="cd-rise" style={{ "--d": "80ms" } as React.CSSProperties}>
        He finds the right answer in your docs in under a second, so the build never stalls.
      </p>
      <div className="cd-vis" ref={ref}>
        <div className="cd-vis-pad" style={{ alignItems: "start", paddingTop: 6 }}>
          <div style={{ width: "100%", maxWidth: 400 }}>
            <div className="cd-win">
              <div className="cd-win-top">
                <span className="cd-dot3" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="cd-url">
                  <Mark size={12} /> Project 01 docs
                </span>
              </div>
              <div className="cd-win-b" style={{ paddingBottom: 40 }}>
                <div className="cd-doctitle">Shipping the new design system</div>
                {[0, 1, 2, 3].map((k) => (
                  <div key={k} className="cd-docline" data-hi={seen && a.length > 8 && k === d.hi} style={{ width: [92, 84, 70, 58][k] + "%" }} />
                ))}
              </div>
            </div>
            <button className="cd-mini" onClick={() => setI((x) => (x + 1) % DOCS.length)} aria-label="Show the next answer">
              <span className="cd-mini-hint">Next ↻</span>
              <Reserve
                variants={DOCS.map((x, k) => (
                  <div key={k}>
                    <div className="cd-q">{x.q}</div>
                    <div className="cd-from">{x.from}</div>
                    <div className="cd-a">{x.a}</div>
                  </div>
                ))}
                active={
                  <div>
                    <div className="cd-q">{d.q}</div>
                    <div className="cd-from">{d.from}</div>
                    <div className="cd-a">{a}</div>
                  </div>
                }
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function PastCell() {
  const [i, setI] = React.useState(1)
  const [touched, setTouched] = React.useState(false)
  const visRef = React.useRef(null as HTMLDivElement | null)
  const orbRefs = React.useRef([] as (HTMLButtonElement | null)[])
  const seen = useSeen(visRef, 0.2)
  React.useEffect(() => {
    const vis = visRef.current
    if (!vis) return
    const reduced = prefersReduced()
    let raf = 0
    let ang = 0
    let prev = -1
    const place = (now: number) => {
      const dt = prev < 0 ? 0 : clamp(now - prev, 0, 50)
      prev = now
      if (!reduced) ang += dt * 0.001
      const w = vis.clientWidth
      const h = vis.clientHeight
      const card = vis.querySelector(".cd-past") as HTMLElement | null
      const floor = (card ? card.offsetTop : h) - 8
      const cx = w / 2
      const cy = h * 0.34
      // each topic sways around its own anchor on its own ring, so they never meet
      orbRefs.current.forEach((el, k) => {
        if (!el) return
        const base = [-2.62, -0.32, 2.0][k]
        const r = k === 2 ? Math.max(0.2 * w, 130) : [0.34, 0.37][k] * w
        const a = base + 0.1 * Math.sin(ang * [0.55, 0.42, 0.7][k] + k * 2)
        const x = clamp(cx + Math.cos(a) * r - el.offsetWidth / 2, 8, w - el.offsetWidth - 8)
        const y = clamp(cy + Math.sin(a) * r * 0.5 - el.offsetHeight / 2, 6, floor - el.offsetHeight)
        el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)"
      })
      raf = requestAnimationFrame(place)
    }
    raf = requestAnimationFrame(place)
    return () => cancelAnimationFrame(raf)
  }, [])
  React.useEffect(() => {
    if (touched || !seen || prefersReduced()) return
    const id = window.setTimeout(() => setI((x) => (x + 1) % PAST.length), 4200)
    return () => window.clearTimeout(id)
  }, [touched, seen, i])
  const p = PAST[i]
  const a = useTyped(p.a, seen, 70)
  return (
    <div className="cd-cell">
      <h3 className="cd-rise">Learn from what worked before</h3>
      <p className="cd-rise" style={{ "--d": "80ms" } as React.CSSProperties}>
        Answers from past projects become suggestions for the next one.
      </p>
      <div className="cd-vis" ref={visRef}>
        <div className="cd-rings" aria-hidden="true">
          {[90, 170, 250, 330].map((d) => (
            <span key={d} className="cd-ring" style={{ width: d * 1.6, height: d }} />
          ))}
        </div>
        <span className="cd-avatar" aria-hidden="true">
          K
        </span>
        {PAST.map((x, k) => (
          <button
            key={x.chip}
            ref={(el) => {
              orbRefs.current[k] = el
            }}
            className="cd-orb"
            aria-pressed={k === i}
            onClick={() => {
              setTouched(true)
              setI(k)
            }}
          >
            {x.chip}
          </button>
        ))}
        <div className="cd-past" aria-live="polite">
          <Reserve
            variants={PAST.map((x, k) => (
              <div key={k}>
                <div className="cd-q">{x.q}</div>
                <div className="cd-from">{x.from}</div>
                <div className="cd-a">{x.a}</div>
              </div>
            ))}
            active={
              <div>
                <div className="cd-q">{p.q}</div>
                <div className="cd-from">{p.from}</div>
                <div className="cd-a">{a}</div>
              </div>
            }
          />
        </div>
      </div>
    </div>
  )
}

function SignalRow() {
  const [i, setI] = React.useState(0)
  const ref = React.useRef(null as HTMLDivElement | null)
  const seen = useSeen(ref)
  const s = SIGNAL[i]
  const f = useTyped(s.follow, seen, 55)
  return (
    <div className="cd-split" ref={ref}>
      <div className="cd-cell">
        <h3 className="cd-rise">Know the right question to ask</h3>
        <p className="cd-rise" style={{ "--d": "80ms" } as React.CSSProperties}>
          He picks up on context and suggests follow-up questions to keep the project moving.
        </p>
        <div className="cd-tabs" role="tablist" aria-label="Follow-up lens">
          {SIGNAL.map((x, k) => (
            <button key={x.tab} role="tab" aria-selected={k === i} className="cd-tab" onClick={() => setI(k)}>
              <span aria-hidden="true">{["◆", "?", "✳"][k]}</span>
              {x.tab}
            </button>
          ))}
        </div>
      </div>
      <div className="cd-paint">
        <Dither scene={s.scene} cell={4} levels={6} animate />
        <div className="cd-over">
          <div className="cd-signal" role="tabpanel" aria-live="polite">
            <div className="cd-signal-h">
              <i aria-hidden="true">?</i>Signal
            </div>
            <div className="cd-signal-q">
              Q. 40K visitors a month, but it <b>keeps dropping</b>.
            </div>
            <div className="cd-follow">
              <span aria-hidden="true">↳</span>
              <Reserve variants={SIGNAL.map((x) => x.follow)} active={<span>{f}</span>} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function BriefRow() {
  const [src, setSrc] = React.useState("" as "" | "mail" | "cal" | "doc" | "chat")
  const srcs: { k: "mail" | "cal" | "doc" | "chat"; label: string }[] = [
    { k: "mail", label: "Inbox" },
    { k: "cal", label: "Calendar" },
    { k: "doc", label: "Docs" },
    { k: "chat", label: "Chat" },
  ]
  return (
    <div className="cd-split">
      <div className="cd-cell">
        <h3 className="cd-rise">Quick briefs before every kickoff</h3>
        <p className="cd-rise" style={{ "--d": "80ms" } as React.CSSProperties}>
          He pulls what matters from your calendar, inbox and docs into one view. Pick a source to see what came from it.
        </p>
        <div className="cd-srcrow" role="group" aria-label="Brief sources">
          {srcs.map((s) => (
            <button key={s.k} className="cd-srcbtn" aria-pressed={src === s.k} aria-label={s.label} onClick={() => setSrc((x) => (x === s.k ? "" : s.k))}>
              {Icon[s.k]}
            </button>
          ))}
          <span className="cd-srcbtn" aria-hidden="true" style={{ cursor: "default" }}>
            {Icon.more}
          </span>
        </div>
      </div>
      <div className="cd-paint">
        <Dither scene="gold" cell={4} levels={6} animate />
        <div className="cd-over">
          <div className="cd-brief">
            <div className="cd-win-top">
              <span className="cd-dot3" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            </div>
            <div className="cd-win-b">
              <h4>
                <span aria-hidden="true">{Icon.doc}</span>Briefing
              </h4>
              <div className="cd-brief-p">This is a first call with Client 2. Last time they asked for a landing page and a component kit for their launch.</div>
              <div className="cd-brief-g">
                <div className="cd-kv">
                  <span className="cd-kv-h">Company</span>
                  {BRIEF_ROWS.map((r) => (
                    <React.Fragment key={r.k}>
                      <span data-hi={src === r.src}>{r.k}</span>
                      <span data-hi={src === r.src}>{r.v}</span>
                    </React.Fragment>
                  ))}
                </div>
                <div>
                  <span className="cd-kv-h" style={{ display: "block", fontSize: 11, color: "var(--cd-dim)" }}>
                    Participants
                  </span>
                  <div className="cd-who">
                    <i>C2</i>
                    <span>
                      Client 2<small>Founder</small>
                    </span>
                  </div>
                  <div className="cd-who">
                    <i style={{ background: "var(--cd-green)" }}>K</i>
                    <span>
                      Kedhareswer<small>Design engineer</small>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function PlatformRow() {
  const [on, setOn] = React.useState(false)
  const [sec, setSec] = React.useState(0)
  const [app, setApp] = React.useState(0)
  React.useEffect(() => {
    if (!on) {
      setSec(0)
      return
    }
    const id = window.setInterval(() => setSec((s) => s + 1), 1000)
    return () => window.clearInterval(id)
  }, [on])
  React.useEffect(() => {
    if (on || prefersReduced()) return
    const id = window.setInterval(() => setApp((a) => (a + 1) % 5), 2400)
    return () => window.clearInterval(id)
  }, [on])
  const apps = [
    { ic: Icon.cam, bg: "linear-gradient(160deg,#3b82f6,#1d4ed8)", name: "Video call" },
    { ic: Icon.chat, bg: "linear-gradient(160deg,#f59e0b,#d97706)", name: "Chat" },
    { ic: Icon.phone, bg: "linear-gradient(160deg,#22c55e,#15803d)", name: "Phone" },
    { ic: Icon.grid, bg: "linear-gradient(160deg,#8b5cf6,#6d28d9)", name: "Workspace" },
    { ic: Icon.wave, bg: "linear-gradient(160deg,#111827,#374151)", name: "Voice" },
  ]
  const mm = String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0")
  return (
    <div className="cd-split">
      <div className="cd-cell">
        <h3 className="cd-rise">Works with any tool</h3>
        <p className="cd-rise" style={{ "--d": "80ms" } as React.CSSProperties}>
          Calls, chats or docs: he works where your team already does, with no extra bots in the room.
        </p>
      </div>
      <div className="cd-paint">
        <Dither scene="pastel" cell={4} levels={6} animate />
        <div className="cd-over" style={{ alignItems: "start", paddingTop: 28 }}>
          <div className="cd-pill" aria-live="polite">
            <Mark size={30} />
            <span className="cd-pill-t">
              <b>{on ? "Taking notes" : "Call detected"}</b>
              <i>{on ? "Client 3 kickoff · " + mm : apps[app].name + " · Client 3 kickoff"}</i>
            </span>
            {on ? (
              <span className="cd-bars" aria-hidden="true">
                {[0, 1, 2, 3, 4, 5].map((k) => (
                  <i key={k} style={{ animationDelay: k * -0.17 + "s" }} />
                ))}
              </span>
            ) : null}
            <button className="cd-pill-btn" aria-pressed={on} onClick={() => setOn((x) => !x)}>
              {on ? "Stop" : "Take notes"}
            </button>
          </div>
        </div>
        <div className="cd-dock" aria-hidden="true">
          {apps.map((x, k) => (
            <span key={k} className="cd-app" data-on={!on && k === app} style={{ background: x.bg }}>
              {x.ic}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function ReviewCell() {
  const [i, setI] = React.useState(0)
  const r = REVIEW[i]
  const body = (x: (typeof REVIEW)[number]) => (
    <div className="cd-rev">
      <h4>{x.title}</h4>
      <div className="cd-bub">
        <i>C2</i>
        <span>
          {x.quote} {x.time}
        </span>
      </div>
      <div className="cd-rev-note">{x.note}</div>
      <div className="cd-rev-try">Try saying</div>
      <div className="cd-bub cd-bub-k">
        <i style={{ background: "var(--cd-green)" }}>K</i>
        <span>{x.say}</span>
      </div>
    </div>
  )
  return (
    <div className="cd-cell">
      <h3 className="cd-rise">Review what matters</h3>
      <p className="cd-rise" style={{ "--d": "80ms" } as React.CSSProperties}>
        See what shipped, what slipped and what to follow up on.
      </p>
      <div className="cd-vis" style={{ height: "auto", minHeight: 330 }}>
        <div style={{ padding: "6px 28px 28px", display: "grid", placeItems: "center" }}>
          <div className="cd-win">
            <div className="cd-win-top">
              <span className="cd-dot3" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            </div>
            <div className="cd-win-b">
              <div className="cd-rev-tabs" role="tablist" aria-label="Review">
                {REVIEW.map((x, k) => (
                  <button key={x.tab} role="tab" aria-selected={k === i} onClick={() => setI(k)}>
                    {k === 0 ? "▲ " : ""}
                    {x.tab}
                  </button>
                ))}
              </div>
              <div role="tabpanel">
                <Reserve variants={REVIEW.map((x) => body(x))} active={<div key={i} style={{ animation: "cd-rise .6s " + OUT + " both" }}>{body(r)}</div>} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function AutomateCell() {
  const [log, setLog] = React.useState([] as { id: number; t: string }[])
  const n = React.useRef(0)
  const tiles = [
    { ic: Icon.doc, name: "Notes", t: "Call notes updated" },
    { ic: Icon.check, name: "Tasks", t: "3 tasks created" },
    { ic: Icon.mail, name: "Mail", t: "Follow-up drafted" },
  ]
  const run = (k: number) => {
    n.current += 1
    const id = n.current
    setLog((l) => [{ id, t: tiles[k].t }, ...l].slice(0, 3))
  }
  return (
    <div className="cd-cell">
      <h3 className="cd-rise">Automate the busywork</h3>
      <p className="cd-rise" style={{ "--d": "80ms" } as React.CSSProperties}>
        Follow-ups drafted, tasks created and notes updated on their own. Tap a tool.
      </p>
      <div className="cd-vis" style={{ height: "auto", minHeight: 330 }}>
        <div className="cd-apps" style={{ position: "relative", minHeight: 330 }}>
          <div className="cd-apps-row">
            {tiles.map((x, k) => (
              <button key={x.name} className="cd-tile" onClick={() => run(k)}>
                {x.ic}
                {x.name}
              </button>
            ))}
          </div>
          <div className="cd-log" aria-live="polite">
            {log.length === 0 ? <div className="cd-log-empty">Nothing yet. Tap Notes, Tasks or Mail.</div> : null}
            {log.map((l) => (
              <div key={l.id} className="cd-log-i">
                {Icon.check}
                {l.t}
                <b>Done</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function SmarterRow() {
  const ref = React.useRef(null as HTMLDivElement | null)
  const seen = useSeen(ref)
  const [step, setStep] = React.useState(0)
  const [run, setRun] = React.useState(0)
  // one timeline per run: a replay cancels the timers of the run before it, so steps never race
  React.useEffect(() => {
    if (!seen) return
    if (prefersReduced()) {
      setStep(2)
      return
    }
    setStep(0)
    const a = window.setTimeout(() => setStep(1), run ? 700 : 900)
    const b = window.setTimeout(() => setStep(2), run ? 1800 : 2100)
    return () => {
      window.clearTimeout(a)
      window.clearTimeout(b)
    }
  }, [seen, run])
  const replay = () => setRun((r) => r + 1)
  return (
    <div className="cd-split" ref={ref}>
      <div className="cd-cell">
        <h3 className="cd-rise">Gets smarter over time</h3>
        <p className="cd-rise" style={{ "--d": "80ms" } as React.CSSProperties}>
          Every project teaches the next one, so your team’s knowledge keeps growing.
        </p>
        <div className="cd-tabs">
          <button className="cd-tab" onClick={replay}>
            ↻ Replay
          </button>
        </div>
      </div>
      <div className="cd-paint">
        <Dither scene={step === 2 ? "tideLit" : "tide"} cell={4} levels={6} animate />
        <div className="cd-over">
          <div className="cd-learn" aria-live="polite">
            <div className="cd-lcard" data-off={step === 2}>
              <div className="cd-q">Do the templates support right-to-left?</div>
              <div className="cd-from">From a past project</div>
              <div className="cd-a">Not yet, it’s planned.</div>
            </div>
            <span className="cd-release" style={{ opacity: step >= 1 ? 1 : 0.25 }}>
              {Icon.branch} Shipped in Project 02
            </span>
            <div className="cd-lcard cd-lcard-new" data-on={step === 2}>
              <div className="cd-q">Do the templates support right-to-left?</div>
              <div className="cd-from">Based on the Project 02 release</div>
              <div className="cd-a">Yes, every template now supports right-to-left.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Private(props: { scroller: React.RefObject<HTMLDivElement | null> }) {
  const ref = React.useRef(null as HTMLDivElement | null)
  React.useEffect(() => {
    const el = ref.current
    const sc = props.scroller.current
    if (!el || !sc) return
    if (prefersReduced()) {
      el.style.setProperty("--p", "1")
      return
    }
    let raf = 0
    let cur = 0
    let target = 0
    const measure = () => {
      const r = el.getBoundingClientRect()
      const s = sc.getBoundingClientRect()
      // 0 when the statement's top reaches 85% of the frame, 1 when it reaches 35%
      target = clamp((s.top + s.height * 0.85 - r.top) / (s.height * 0.5), 0, 1)
      if (!raf) raf = requestAnimationFrame(step)
    }
    const step = () => {
      cur += (target - cur) * 0.12
      if (Math.abs(target - cur) < 0.002) cur = target
      el.style.setProperty("--p", cur.toFixed(4))
      raf = cur !== target ? requestAnimationFrame(step) : 0
    }
    sc.addEventListener("scroll", measure, { passive: true })
    window.addEventListener("resize", measure)
    measure()
    return () => {
      sc.removeEventListener("scroll", measure)
      window.removeEventListener("resize", measure)
      cancelAnimationFrame(raf)
    }
  }, [props.scroller])
  const words = PRIVATE.split(" ")
  const cells: { t: string; d: string; m: DotMode }[] = [
    { t: "Hidden while you share", d: "Only you can see the notes.", m: "share" },
    { t: "No bot participants", d: "Notes are taken on your machine, not by a meeting guest.", m: "wave" },
    { t: "Your code stays yours", d: "Work happens in your repo, on your branches, under your keys.", m: "lock" },
    { t: "Never used to train AI", d: "Your projects stay yours. Nothing you share trains a model.", m: "globe" },
  ]
  return (
    <section className="cd-priv cd-dotbg" aria-label="Privacy">
      <div className="cd-frame" style={{ background: "none", padding: "0 0 clamp(70px,10cqi,120px)" }}>
        <div className="cd-priv-box">
          <p ref={ref} className="cd-statement" style={{ "--n": words.length } as React.CSSProperties}>
            {words.map((w, i) => (
              <React.Fragment key={i}>
                <span className={i < 3 ? "cd-strong" : undefined} style={{ "--i": i } as React.CSSProperties}>
                  {w}
                </span>{" "}
              </React.Fragment>
            ))}
          </p>
          <div className="cd-pgrid">
            {cells.map((c) => (
              <div key={c.t} className="cd-pcell">
                <h3>{c.t}</h3>
                <p>{c.d}</p>
                <div className="cd-pvis">
                  <DotField mode={c.m} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------------------------------------ */
/* The template                                                                                       */
/* ------------------------------------------------------------------------------------------------ */

export type CueDitherTemplateProps = {
  /** Definite height of the scrolling frame. Never a percentage. */
  height?: string
  /** Play the print-and-close intro. It always plays unless this is false or motion is reduced. */
  intro?: boolean
  /** Inject the Google Fonts link (Geist, Geist Mono, Instrument Serif). */
  loadFonts?: boolean
  /**
   * Painted photographs for the dawn and meadow scenes, printed through the dither. Pass your own
   * URLs (their host must allow CORS), or false to keep both scenes drawn in code.
   */
  photos?: { dawn?: string; meadow?: string } | false
  className?: string
}

export function CueDitherTemplate(props: CueDitherTemplateProps) {
  const height = props.height ?? "100svh"
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const lockRef = React.useRef(props.intro !== false)
  const loadFonts = props.loadFonts !== false

  React.useEffect(() => {
    if (!loadFonts || typeof document === "undefined") return
    const id = "cd-fonts"
    if (document.getElementById(id)) return
    const l = document.createElement("link")
    l.id = id
    l.rel = "stylesheet"
    l.href = "https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@1&display=swap"
    document.head.appendChild(l)
  }, [loadFonts])

  const photos = props.photos
  const dawnSrc = photos === false ? "" : photos?.dawn ?? PHOTO_SITE + "hills-dawn.webp"
  const meadowSrc = photos === false ? "" : photos?.meadow ?? PHOTO_SITE + "field-clouds.webp"
  React.useEffect(() => {
    if (dawnSrc) loadPhoto("dawn", dawnSrc)
    if (meadowSrc) loadPhoto("meadow", meadowSrc)
  }, [dawnSrc, meadowSrc])

  // the scroller stays overflow:auto; during the intro it is held at the top with listeners
  React.useEffect(() => {
    const sc = rootRef.current
    if (!sc) return
    const stop = (e: Event) => {
      if (lockRef.current) e.preventDefault()
    }
    const keys = (e: KeyboardEvent) => {
      if (lockRef.current && [" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "End", "Home"].includes(e.key)) e.preventDefault()
    }
    const pin = () => {
      if (lockRef.current && sc.scrollTop !== 0) sc.scrollTop = 0
    }
    sc.addEventListener("wheel", stop, { passive: false })
    sc.addEventListener("touchmove", stop, { passive: false })
    sc.addEventListener("keydown", keys)
    sc.addEventListener("scroll", pin, { passive: true })
    return () => {
      sc.removeEventListener("wheel", stop)
      sc.removeEventListener("touchmove", stop)
      sc.removeEventListener("keydown", keys)
      sc.removeEventListener("scroll", pin)
    }
  }, [])

  // reveal-on-scroll for everything marked cd-rise
  React.useEffect(() => {
    const sc = rootRef.current
    if (!sc) return
    const els = Array.from(sc.querySelectorAll(".cd-rise"))
    if (prefersReduced()) {
      els.forEach((e) => e.setAttribute("data-in", "true"))
      return
    }
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es)
          if (e.isIntersecting) {
            e.target.setAttribute("data-in", "true")
            io.unobserve(e.target)
          }
      },
      { root: sc, threshold: 0.15 }
    )
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [])

  return (
    <div ref={rootRef} className={"cd-root " + (props.className ?? "")} style={{ height, "--cd-h": height } as React.CSSProperties} tabIndex={-1}>
      <style>{CSS}</style>
      <Hero intro={props.intro !== false} onDone={() => (lockRef.current = false)} scroller={rootRef} />

      <Label n="01" left="During the build" right="Craft" id="cd-during" />
      <div className="cd-frame">
        <div className="cd-col">
          <h2 className="cd-lead cd-rise">
            Kedhareswer gives you <span className="cd-serif">live answers</span> while you build.
            <br />
            Never get stuck on a hand-off again.
          </h2>
          <div className="cd-grid">
            <DocsCell />
            <PastCell />
          </div>
          <SignalRow />
        </div>
      </div>

      <Label n="02" left="Before the build" right="Prepare" id="cd-before" />
      <div className="cd-frame">
        <div className="cd-col">
          <BriefRow />
          <PlatformRow />
        </div>
      </div>

      <Label n="03" left="After the build" right="Memory" />
      <div className="cd-frame">
        <div className="cd-col">
          <div className="cd-grid">
            <ReviewCell />
            <AutomateCell />
          </div>
          <SmarterRow />
        </div>
      </div>

      <Private scroller={rootRef} />

      <section className="cd-end" id="cd-contact" aria-label="Contact">
        <div className="cd-cta cd-rise">
          <h2>Work with Kedhareswer</h2>
          <p>Fewer stalled hand-offs. Better answers. Focus on the product.</p>
          <a className="cd-btn" href={"mailto:" + EMAIL}>
            Email Kedhareswer {Icon.arrow}
          </a>
        </div>
        <div className="cd-word" aria-hidden="true">
          Kedhareswer
        </div>
      </section>
      <footer className="cd-foot">
        <div className="cd-frame" style={{ background: "none" }}>
          <div className="cd-foot-row">
            <span>
              Kedhareswer Naidu
              <br />
              Design engineer
              <br />
              Building components in public
            </span>
          </div>
          <div className="cd-foot-row">
            <span>© 2026 Kedhareswer. All rights reserved.</span>
            <span className="cd-foot-links">
              <a href={"mailto:" + EMAIL}>Email</a>
              <a href="https://21st.dev/@kedhareswer">21st.dev profile</a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default CueDitherTemplate
