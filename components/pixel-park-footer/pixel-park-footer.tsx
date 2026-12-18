"use client"

// A site footer over a snowy pixel park. The subscribe row, links and socials sit
// above a night scene painted once into a canvas (city lights, snowy avenue,
// lamps) with the people played over it as frame-stepped sprites: stargazers who
// point at the shooting stars, a snowball fight, dancers, tag, a sled ride, a
// skater, a snowman being rolled and stacked, a kid feeding ducks, a lamplighter,
// a dog and falling snow. Every loop runs on its own clock. Nothing loads: no
// images, no fonts, no packages beyond React. Under prefers-reduced-motion the
// park is one calm still frame, and the animation sleeps while off screen.

import * as React from "react"

export type FooterLink = { label: string; href: string }
export type FooterSocial = { kind: "x" | "linkedin" | "github" | "instagram"; href: string; label?: string }

export type PixelParkFooterProps = {
  /** Used in the copyright line. */
  brand?: string
  links?: FooterLink[]
  socials?: FooterSocial[]
  subscribePlaceholder?: string
  /** Called with the address when the form is sent. Awaited; a throw shows an error. */
  onSubscribe?: (email: string) => unknown
  /** Replaces the default "© {brand} {year}" line. */
  copyright?: string
  credit?: string
  /** Re-plants the trees and the crowd. */
  seed?: number
  /** Height of the park. A definite length, so it survives any host layout. */
  height?: string
  className?: string
}

/* ------------------------------------------------------------------ logic */

// #region logic
type RGB = number[]
type Raster = { w: number; h: number; d: Uint8ClampedArray }
type Leaf = { x: number; y: number; r: number; lift: number }
type SpriteMap = { [k: string]: string }
const SPRITES = {
  walker: [
    ".hhh.",
    ".sss.",
    ".kkk.",
    "ccccC",
    "ccccC",
    "cccCC",
    "s.cC.",
    ".pp..",
    ".p.p.",
    ".p.p.",
    "bb.bb",
  ],
  kid: [
    ".hh.",
    "hhhh",
    ".ss.",
    "kkkk",
    "cccC",
    "cccC",
    ".pp.",
    ".p.p",
    "bb.b",
  ],
  snowman: [
    "..kkk..",
    "..kkk..",
    ".KKKKK.",
    "..www..",
    ".wewew.",
    "..wow..",
    ".ttttt.",
    "wwwwwtt",
    "wwewwWW",
    "wwwwwWW",
    "wwewWWW",
    ".wwWWW.",
  ],
  sled: [
    "....hh...",
    "...hhhh..",
    "....ss...",
    "...cccc..",
    "..ccccpp.",
    "rrrrrrrrr",
    ".r.....r.",
    "rrrrrrrr.",
  ],
  dog: [
    "......dd",
    "d....ddd",
    ".ddddddd",
    ".ddddd..",
    ".d.d.d..",
  ],
  lamp: [
    ".mmm.",
    "mLLLm",
    "mLLLm",
    ".mmm.",
    "..m..",
    "..m..",
    "..m..",
    "..m..",
    "..m..",
    "..m..",
    "..m..",
    "..m..",
    "..m..",
    "..m..",
    "..m..",
    "..m..",
    "..m..",
    ".mmm.",
    "mmmmm",
  ],
  duck: [
    ".hh..",
    "hhho.",
    ".bb..",
    "bbbbb",
  ],
}

function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v
}

function smoothstep(a: number, b: number, x: number): number {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return function () {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hexToRgb(hex: string): RGB {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return [0, 0, 0]
  let s = m[1]
  if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2]
  const n = parseInt(s, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToHex(c: RGB): string {
  return "#" + c.slice(0, 3).map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("")
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  const k = clamp(t, 0, 1)
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}

/** Integer lattice hash in [0, 1). */
function hash2(x: number, y: number, s: number): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 982451653)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

function vnoise(x: number, y: number, s: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const fx = x - xi
  const fy = y - yi
  const u = fx * fx * (3 - 2 * fx)
  const v = fy * fy * (3 - 2 * fy)
  const a = hash2(xi, yi, s)
  const b = hash2(xi + 1, yi, s)
  const c = hash2(xi, yi + 1, s)
  const d = hash2(xi + 1, yi + 1, s)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

function fbm(x: number, y: number, s: number): number {
  return vnoise(x, y, s) * 0.55 + vnoise(x * 2.03, y * 2.03, s + 17) * 0.3 + vnoise(x * 4.1, y * 4.1, s + 31) * 0.15
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

function bayer(x: number, y: number): number {
  return (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16
}

/**
 * A colour from a ramp, ordered-dithered between neighbouring steps. A
 * `spread` under 1 narrows the dithered band, for cleaner hand-pixelled edges.
 */
function pickRamp(ramp: RGB[], t: number, x: number, y: number, spread = 1): RGB {
  const n = ramp.length
  if (!n) return [0, 0, 0]
  const f = clamp(t, 0, 1) * (n - 1)
  const i = Math.floor(f)
  return ramp[Math.min(n - 1, f - i > 0.5 + (bayer(x, y) - 0.5) * spread ? i + 1 : i)]
}

function makeRaster(w: number, h: number): Raster {
  return { w, h, d: new Uint8ClampedArray(Math.max(0, w * h * 4)) }
}

function setPx(r: Raster, x: number, y: number, c: RGB, a = 1) {
  x = Math.floor(x)
  y = Math.floor(y)
  if (x < 0 || y < 0 || x >= r.w || y >= r.h || a <= 0) return
  const i = (y * r.w + x) * 4
  if (a >= 1) {
    r.d[i] = c[0]
    r.d[i + 1] = c[1]
    r.d[i + 2] = c[2]
    r.d[i + 3] = 255
    return
  }
  const da = r.d[i + 3] / 255
  const oa = a + da * (1 - a)
  for (let k = 0; k < 3; k++) r.d[i + k] = oa ? (c[k] * a + r.d[i + k] * da * (1 - a)) / oa : 0
  r.d[i + 3] = oa * 255
}

function getPx(r: Raster, x: number, y: number): RGB {
  x = clamp(Math.floor(x), 0, r.w - 1)
  y = clamp(Math.floor(y), 0, r.h - 1)
  const i = (y * r.w + x) * 4
  return [r.d[i], r.d[i + 1], r.d[i + 2], r.d[i + 3]]
}

/** Light spilling onto what is already painted (lamps, the moon). */
function addGlow(r: Raster, cx: number, cy: number, rad: number, c: RGB, strength: number) {
  for (let y = Math.floor(cy - rad); y <= cy + rad; y++) {
    for (let x = Math.floor(cx - rad); x <= cx + rad; x++) {
      if (x < 0 || y < 0 || x >= r.w || y >= r.h) continue
      const d = Math.hypot(x - cx, y - cy) / rad
      if (d >= 1) continue
      const k = strength * (1 - d) * (1 - d)
      // quantised to three bands so the glow stays pixel art
      const q = Math.floor(k * 3 + bayer(x, y)) / 3
      if (q <= 0) continue
      const i = (y * r.w + x) * 4
      for (let j = 0; j < 3; j++) r.d[i + j] = Math.min(255, r.d[i + j] + (c[j] - r.d[i + j] * 0.35) * q)
    }
  }
}

/**
 * Foliage: overlapping crowns, each shaded from a light direction, broken
 * into small leaf clumps (a jittered cell grid, each cell a little sphere)
 * with ragged leafy edges.
 */
function paintLeaves(r: Raster, leaves: Leaf[], ramp: RGB[], seed: number, lx: number, ly: number, clump = 4) {
  const ll = Math.hypot(lx, ly) || 1
  const nx = lx / ll
  const ny = ly / ll
  for (const b of leaves) {
    const x0 = Math.floor(b.x - b.r - 2)
    const x1 = Math.ceil(b.x + b.r + 2)
    const y0 = Math.max(0, Math.floor(b.y - b.r - 2))
    const y1 = Math.min(r.h - 1, Math.ceil(b.y + b.r + 2))
    for (let y = y0; y <= y1; y++) {
      for (let x = Math.max(0, x0); x <= Math.min(r.w - 1, x1); x++) {
        const dx = x - b.x
        const dy = y - b.y
        const d = Math.sqrt(dx * dx + dy * dy)
        const edge = b.r * (0.82 + 0.32 * vnoise(x / 3.4, y / 3.4, seed)) + (hash2(x, y, seed + 1) - 0.5) * 1.6
        if (d > edge) continue
        // nearest clump centre
        const cx = Math.floor(x / clump)
        const cy = Math.floor(y / clump)
        let best = 1e9
        let bx = 0
        let by = 0
        for (let j = -1; j <= 1; j++) {
          for (let i = -1; i <= 1; i++) {
            const px = (cx + i + 0.15 + 0.7 * hash2(cx + i, cy + j, seed + 3)) * clump
            const py = (cy + j + 0.15 + 0.7 * hash2(cx + i, cy + j, seed + 4)) * clump
            const q = (x - px) * (x - px) + (y - py) * (y - py)
            if (q < best) {
              best = q
              bx = x - px
              by = y - py
            }
          }
        }
        const local = (bx * nx + by * ny) / clump
        const n = (dx * nx + dy * ny) / Math.max(1, b.r)
        const rim = d / Math.max(1, edge)
        const t = 0.42 + 0.4 * n + 0.2 * local - 0.26 * rim * rim - 0.12 * (best / (clump * clump)) + 0.14 * (vnoise(x / 1.6, y / 1.6, seed + 5) - 0.5) + b.lift
        setPx(r, x, y, pickRamp(ramp, t, x, y, 0.4))
      }
    }
  }
}

function spriteValid(rows: string[]): boolean {
  return rows.length > 0 && rows.every((row) => row.length === rows[0].length)
}

function drawSprite(r: Raster, rows: string[], map: SpriteMap, x: number, y: number, flip = false, tint: RGB | null = null, dim = 0) {
  const w = rows[0]?.length ?? 0
  const cache: { [k: string]: RGB } = {}
  for (let j = 0; j < rows.length; j++) {
    for (let i = 0; i < w; i++) {
      const ch = rows[j][flip ? w - 1 - i : i]
      if (ch === "." || !(ch in map)) continue
      if (!cache[ch]) cache[ch] = tint ? mixRgb(hexToRgb(map[ch]), tint, dim) : hexToRgb(map[ch])
      setPx(r, x + i, y + j, cache[ch])
    }
  }
}

/** The footer: a snowy avenue of trees at night, lamps lit, everyone out. */
function paintWinter(W: number, H: number, seed: number, still: boolean) {
  const rand = mulberry32(seed)
  const r = makeRaster(W, H)
  const k = Math.max(0.6, W / 360)
  const ground = Math.round(H * 0.62)
  const sky = ["#08122e", "#0e1f4a", "#172f68", "#223f80", "#30528f"].map(hexToRgb)
  for (let y = 0; y < ground + 2; y++) for (let x = 0; x < W; x++) setPx(r, x, y, pickRamp(sky, y / ground, x, y))
  for (let i = 0; i < W / 4; i++) setPx(r, rand() * W, rand() * ground * 0.6, [255, 255, 255], 0.2 + rand() * 0.5)

  // the city at the end of the avenue
  const city = [[0.4, 0.3], [0.43, 0.18], [0.455, 0.02], [0.49, 0.22], [0.52, 0.34], [0.555, 0.28]]
  for (const c of city) {
    const x0 = Math.round(W * c[0])
    const w = Math.round(W * 0.028)
    const top = Math.round(H * c[1])
    for (let y = top; y < ground; y++) for (let x = x0; x < x0 + w; x++) {
      let col = mixRgb([52, 78, 140], [30, 50, 100], (x - x0) / w)
      if ((y - top) % 3 === 1 && (x - x0) % 2 === 1 && hash2(x, y, seed + 3) > 0.62) col = [244, 214, 132]
      setPx(r, x, y, col)
    }
  }

  // far snowy shrubs, then the ground
  const farTrees = ["#1e3268", "#2a4380", "#3d5a98", "#5d7bb6", "#8aa4d6"].map(hexToRgb)
  const shrubs: Leaf[] = []
  for (let x = -4; x < W + 4; x += (4 + rand() * 6) * k) shrubs.push({ x, y: ground - (1 + rand() * 4) * k, r: (3 + rand() * 5) * k, lift: (rand() - 0.5) * 0.2 })
  paintLeaves(r, shrubs, farTrees, seed + 4, 0.1, -1)
  const snow = ["#4864a4", "#5f7cb8", "#7f9ad0", "#a5bce5", "#cad9f2", "#e9f0fb", "#fbfdff"].map(hexToRgb)
  for (let y = ground; y < H; y++) for (let x = 0; x < W; x++) {
    const v = (y - ground) / (H - ground)
    const lane = Math.abs(x / W - 0.5) < 0.06 + v * 0.16 ? 0.1 : 0
    let t = 0.42 + 0.42 * v + 0.25 * (fbm(x / (14 * k), y / (5 * k), seed + 5) - 0.5) - lane
    t -= 0.3 * Math.max(0, 1 - Math.abs(x / W - 0.18) / 0.2) * Math.max(0, 1 - v * 1.5)
    t -= 0.3 * Math.max(0, 1 - Math.abs(x / W - 0.82) / 0.2) * Math.max(0, 1 - v * 1.5)
    setPx(r, x, y, pickRamp(snow, t, x, y))
  }

  // the avenue: trunks with bare branches, then snow-laden crowns lit from above
  const bark = hexToRgb("#0a1124")
  const barkHi = hexToRgb("#24365f")
  const trunkXs = [0.03, 0.13, 0.24, 0.33, 0.67, 0.76, 0.87, 0.97]
  for (const tx of trunkXs) {
    const x = W * tx
    const tw = Math.max(2, Math.round(2.4 * k * (Math.abs(tx - 0.5) > 0.3 ? 1.3 : 1)))
    const base = ground + Math.round((Math.abs(tx - 0.5) * 0.5) * (H - ground))
    for (let y = Math.round(H * 0.18); y < base; y++) for (let i = 0; i < tw; i++) setPx(r, x + i, y, i === 0 ? barkHi : bark)
    for (let b = 0; b < 3; b++) {
      const by = H * (0.2 + b * 0.1)
      const dir = (b % 2 ? 1 : -1) * (tx < 0.5 ? 1 : -1)
      for (let j = 0; j < 9 * k; j++) setPx(r, x + dir * j, by - j * 0.7, bark)
    }
  }
  const crowns = ["#0b1430", "#13234d", "#1d3469", "#2b4888", "#4566a6", "#7593cc", "#b4c8ec", "#eef4fd"].map(hexToRgb)
  const leaves: Leaf[] = []
  for (let i = 0; i < 70; i++) {
    const left = i % 2 === 0
    const a = rand()
    const x = left ? W * (-0.04 + a * 0.4) : W * (1.04 - a * 0.4)
    leaves.push({ x, y: H * (-0.12 + rand() * 0.52) + a * H * 0.1, r: (7 + rand() * 10) * k, lift: (rand() - 0.5) * 0.25 })
  }
  leaves.sort((a, b) => a.y - b.y)
  paintLeaves(r, leaves, crowns, seed + 6, 0.12, -1)

  // lamps and everyone out in the snow
  const lamps = [[0.07, 0], [0.86, 0], [0.36, 1], [0.62, 1]]
  const lampAt: number[][] = []
  const lampFeet: number[][] = []
  for (const l of lamps) {
    const x = Math.round(W * l[0])
    const s = l[1] ? 0.7 : 1
    const rows = SPRITES.lamp.slice(l[1] ? 5 : 0)
    const y = ground + Math.round((l[1] ? 0.08 : 0.42) * (H - ground)) - rows.length
    drawSprite(r, rows, { m: "#0b1124", L: "#ffe7a3" }, x, y)
    lampAt.push([x + 2, y + 2, s])
    lampFeet.push([x, y + rows.length])
  }
  for (const l of lampAt) addGlow(r, l[0], l[1], 14 * k * l[2], [255, 214, 140], 0.85)

  const coats = ["#c8383a", "#2f5fb3", "#e8b93a", "#3f8a5a", "#e7e2d8", "#7a3f8a", "#d86b2c"]
  const hats = ["#e7e2d8", "#c8383a", "#1d2a4a", "#2f5fb3", "#e8b93a"]
  const cast = ["walker", "kid", "snowman", "sled", "walker", "kid", "walker", "dog", "walker", "sled", "snowman", "kid", "walker", "walker", "kid"]
  // under reduced motion the crowd stays painted in, one calm still frame; otherwise the overlay plays them
  const crowd = (still ? cast : []).map((kind, i) => ({ kind, u: 0.06 + (i / cast.length) * 0.9 + (rand() - 0.5) * 0.04, v: 0.3 + rand() * 0.62, i }))
  crowd.sort((a, b) => a.v - b.v)
  for (const p of crowd) {
    const rows = (SPRITES as { [k: string]: string[] })[p.kind]
    const x = Math.round(W * p.u)
    const y = Math.round(ground + p.v * (H - ground)) - rows.length
    const coat = coats[(p.i * 3 + Math.floor(rand() * 7)) % coats.length]
    const map: SpriteMap = { h: hats[(p.i + 1) % hats.length], s: "#f0c7a6", k: coats[(p.i + 3) % coats.length], c: coat, C: rgbToHex(mixRgb(hexToRgb(coat), [10, 20, 50], 0.35)), p: "#1d2540", b: "#0d1222", w: "#f6f9ff", W: "#b9c9e6", e: "#1d2540", o: "#ff8a2a", K: "#1d2540", t: "#c8383a", r: "#8a3a22", d: "#6a4630" }
    for (let i = 0; i < rows[0].length; i++) setPx(r, x + i, y + rows.length, [70, 95, 150], 0.35)
    drawSprite(r, rows, map, x, y, hash2(p.i, 3, seed) > 0.5)
  }
  return { bg: r, lamps: lampAt, feet: lampFeet, ground }
}

function isEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
}

// #endregion logic

/* ------------------------------------------------------------------ drawing on screen */

type Overlay = {
  frame: (ctx: CanvasRenderingContext2D, t: number) => void
  point?: (x: number, y: number, on: boolean) => void
  tap?: (x: number, y: number) => void
}
type Painted = { layers: Raster[]; overlay?: Overlay }

function putRaster(cv: HTMLCanvasElement, r: Raster) {
  cv.width = r.w
  cv.height = r.h
  const ctx = cv.getContext("2d")
  if (!ctx) return
  const img = ctx.createImageData(r.w, r.h)
  img.data.set(r.d)
  ctx.putImageData(img, 0, 0)
}

/**
 * A pixel-art scene: paints its rasters once per size and key, scales them up
 * with crisp pixels, and runs an optional overlay (fireflies, snow, birds)
 * only while it is on screen.
 */
function PixelScene({
  paint,
  sig,
  pixel,
  layers,
  margin = 0,
  depth,
  overlayAt,
  animate,
  className,
  onReady,
}: {
  paint: (W: number, H: number) => Painted
  sig: string
  pixel: (cw: number) => number
  layers: number
  margin?: number
  depth?: number[]
  overlayAt?: number
  animate: boolean
  className?: string
  onReady?: () => void
}) {
  const box = React.useRef(null as HTMLDivElement | null)
  const canvases = React.useRef([] as (HTMLCanvasElement | null)[])
  const over = React.useRef(null as HTMLCanvasElement | null)
  const overlay = React.useRef(null as Overlay | null)
  const geo = React.useRef({ px: 1, m: 0 })
  const paintRef = React.useRef(paint)
  paintRef.current = paint
  const readyRef = React.useRef(onReady)
  readyRef.current = onReady
  const [drawn, setDrawn] = React.useState(false)

  React.useEffect(() => {
    const el = box.current
    if (!el) return
    let last = ""
    let timer = 0
    const draw = () => {
      const cw = el.clientWidth
      const ch = el.clientHeight
      if (!cw || !ch) return
      const px = pixel(cw)
      const W = Math.ceil(cw / px) + margin * 2
      const H = Math.ceil(ch / px) + margin * 2
      const key = W + "x" + H + ":" + sig
      if (key === last) return
      last = key
      const out = paintRef.current(W, H)
      geo.current = { px, m: margin }
      const place = (cv: HTMLCanvasElement) => {
        cv.style.width = W * px + "px"
        cv.style.height = H * px + "px"
        cv.style.left = -margin * px + "px"
        cv.style.top = -margin * px + "px"
      }
      out.layers.forEach((r, i) => {
        const cv = canvases.current[i]
        if (!cv) return
        putRaster(cv, r)
        place(cv)
      })
      if (over.current) {
        over.current.width = W
        over.current.height = H
        place(over.current)
      }
      overlay.current = out.overlay ?? null
      setDrawn(true)
      readyRef.current?.()
    }
    draw()
    if (typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer)
      timer = window.setTimeout(draw, last ? 150 : 0)
    })
    ro.observe(el)
    return () => {
      ro.disconnect()
      window.clearTimeout(timer)
    }
  }, [sig, margin, pixel])

  // the overlay runs only while visible, and never under reduced motion
  React.useEffect(() => {
    const el = box.current
    const cv = over.current
    if (!el || !cv || !animate) {
      if (cv) cv.getContext("2d")?.clearRect(0, 0, cv.width, cv.height)
      return
    }
    let raf = 0
    let on = true
    let lastT = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (!on || now - lastT < 33) return
      lastT = now
      const ctx = cv.getContext("2d")
      const o = overlay.current
      if (!ctx || !o) return
      ctx.clearRect(0, 0, cv.width, cv.height)
      o.frame(ctx, now / 1000)
    }
    raf = requestAnimationFrame(loop)
    let io: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((es) => {
        for (const e of es) on = e.isIntersecting
      })
      io.observe(el)
    }
    return () => {
      cancelAnimationFrame(raf)
      io?.disconnect()
    }
  }, [animate])

  const toArt = (e: React.PointerEvent) => {
    const r = box.current?.getBoundingClientRect()
    if (!r) return [0, 0]
    const g = geo.current
    return [(e.clientX - r.left) / g.px + g.m, (e.clientY - r.top) / g.px + g.m]
  }
  const shift = (d: number) =>
    d ? ({ transform: "translate3d(calc(var(--ppf-px, 0) * " + d + "px), calc(var(--ppf-py, 0) * " + d * 0.5 + "px), 0)" } as React.CSSProperties) : undefined
  const at = overlayAt ?? layers

  const nodes = []
  for (let i = 0; i <= layers; i++) {
    if (i === at) nodes.push(<canvas key="o" ref={over} aria-hidden="true" className="ppf-canvas" style={shift(depth?.[Math.max(0, i - 1)] ?? 0)} />)
    if (i < layers) nodes.push(<canvas key={i} ref={(n) => { canvases.current[i] = n }} aria-hidden="true" className="ppf-canvas" style={shift(depth?.[i] ?? 0)} />)
  }

  return (
    <div
      ref={box}
      className={"ppf-scene " + (className || "")}
      data-drawn={drawn ? "true" : "false"}
      onPointerMove={(e) => {
        if (e.pointerType === "touch") return
        const p = toArt(e)
        overlay.current?.point?.(p[0], p[1], true)
      }}
      onPointerLeave={() => overlay.current?.point?.(0, 0, false)}
      onPointerDown={(e) => {
        const p = toArt(e)
        overlay.current?.tap?.(p[0], p[1])
      }}
    >
      {nodes}
    </div>
  )
}

/* ------------------------------------------------------------------ the footer's cast */

// Everyone in the snow keeps their own clock. Sprites change pose on whole
// frames (the canvas twin of steps()) and move in whole pixels, and each loop
// has its own length and phase, so the park never pulses as one.
type Ctx2 = CanvasRenderingContext2D
type Actor = { fy: number; draw: (ctx: Ctx2, t: number) => void }

const COATS = ["#c8383a", "#2f5fb3", "#e8b93a", "#3f8a5a", "#e7e2d8", "#7a3f8a", "#d86b2c"]
const HATS = ["#e7e2d8", "#c8383a", "#1d2a4a", "#2f5fb3", "#e8b93a"]
function dress(i: number): SpriteMap {
  const coat = COATS[(i * 3 + 2) % COATS.length]
  return { h: HATS[(i + 1) % HATS.length], s: "#f0c7a6", k: COATS[(i + 3) % COATS.length], c: coat, C: rgbToHex(mixRgb(hexToRgb(coat), [10, 20, 50], 0.35)), p: "#1d2540", b: "#0d1222", w: "#f6f9ff", W: "#b9c9e6", e: "#1d2540", o: "#ff8a2a", K: "#1d2540", t: "#c8383a", r: "#8a3a22", d: "#6a4630" }
}
const DUCK: SpriteMap = { h: "#3f8a5a", o: "#ff9f2e", b: "#b9a68a" }

const mod = (rows: string[], over: { [row: number]: string }) => rows.map((r, i) => over[i] ?? r)
const WK_TOP = SPRITES.walker.slice(0, 7)
const WK_LEGS = { stand: SPRITES.walker.slice(7), apart: [".ppp.", "pp.pp", "p...p", "bb.bb"], together: [".ppp.", "..pp.", "..pp.", "..bb."] }
const wk = (legs: string[], over: { [row: number]: string } = {}) => mod(WK_TOP.concat(legs), over)
const WK_UP = { 1: "ssss.", 2: "skkk.", 3: "scccC", 6: "..cC." }
const WK_CHEER = { 1: "sssss", 2: "skkks", 3: "sccCs", 6: "..cC." }
const WK_LOOK = { 0: "..hhh", 1: "..sss", 2: ".kkk." }
const WK_POINT = { 0: "..hhh", 1: "s.sss", 2: "skkk.", 3: "scccC", 6: "..cC." }
const KD_TOP = SPRITES.kid.slice(0, 6)
const KD_LEGS = { stand: SPRITES.kid.slice(6), apart: [".pp.", "p..p", "b..b"], together: [".pp.", "..p.", "..b."] }
const kd = (legs: string[], over: { [row: number]: string } = {}) => mod(KD_TOP.concat(legs), over)
const KD_UP = { 1: "shhh", 2: "sss.", 3: "skkk" }
const KD_CHEER = { 1: "shhs", 2: "ssss", 3: "skks" }
const KD_LOOK = { 0: "..hh", 1: ".hhh", 2: ".sss" }
const DOG_A = SPRITES.dog
const DOG_B = mod(SPRITES.dog, { 4: "..d.d.d." })
const DOG_WAG = mod(SPRITES.dog, { 0: "d.....dd", 1: ".....ddd" })
const DOG_SNIFF = ["........", "d.......", ".ddddddd", ".ddddd.d", ".d.d.d.d"]

function blit(ctx: Ctx2, rows: string[], map: SpriteMap, x: number, y: number, flip = false, keep: ((i: number, j: number) => boolean) | null = null) {
  const w = rows[0].length
  x = Math.round(x)
  y = Math.round(y)
  for (let j = 0; j < rows.length; j++) {
    for (let i = 0; i < w; i++) {
      const ch = rows[j][flip ? w - 1 - i : i]
      if (ch === "." || !(ch in map)) continue
      if (keep && !keep(i, j)) continue
      ctx.fillStyle = map[ch]
      ctx.fillRect(x + i, y + j, 1, 1)
    }
  }
}
function stand(ctx: Ctx2, rows: string[], map: SpriteMap, x: number, fy: number, flip = false, dy = 0) {
  x = Math.round(x)
  ctx.fillStyle = "rgba(70,95,150,.35)"
  ctx.fillRect(x, fy, rows[0].length, 1)
  blit(ctx, rows, map, x, fy - rows.length + dy, flip)
}
// snow thrown or kicked up: a white fleck with a blue shadow so it reads against the white ground
function fleck(ctx: Ctx2, x: number, y: number) {
  dot(ctx, x + 1, y + 1, "#7f9ad0", 2, 2)
  dot(ctx, x, y, "#ffffff", 2, 2)
}
function dot(ctx: Ctx2, x: number, y: number, c: string, w = 1, h = 1) {
  ctx.fillStyle = c
  ctx.fillRect(Math.round(x), Math.round(y), w, h)
}
const nfr = (t: number, fps: number, ph: number) => Math.floor((t + ph) * fps)
const tri = (s: number, d: number): [number, boolean] => {
  const L = Math.max(1, 2 * d)
  const m = ((s % L) + L) % L
  return m < d ? [m, false] : [L - m, true]
}
const lerp = (a: number, b: number, u: number) => a + (b - a) * u

function winterCast(W: number, H: number, seed: number, ground: number, lamps: number[][], feet: number[][]): (ctx: Ctx2, t: number) => void {
  const rand = mulberry32(seed + 11)
  const X = (u: number) => Math.round(W * u)
  const Y = (v: number) => Math.round(ground + v * (H - ground))
  const ph = () => rand() * 30
  const actors: Actor[] = []
  let who = 0

  // a shooting star every so often; everyone looking up sees it
  const PERIOD = 13
  const starAt = (t: number) => {
    const k = Math.floor(t / PERIOD)
    const local = t - k * PERIOD - (3 + 7 * hash2(k, 1, seed))
    if (local < 0 || local > 0.9) return null
    const f = Math.floor(local * 18) / 16
    return { x: W * (0.22 + 0.5 * hash2(k, 2, seed)) + W * 0.18 * f, y: ground * 0.08 + W * 0.09 * f, f }
  }
  const twinkle: number[][] = []
  for (let i = 0; i < 14; i++) twinkle.push([Math.round(rand() * W), Math.round(rand() * ground * 0.55), rand() * 9])

  // walkers pacing their lanes
  const pacer = (u0: number, u1: number, v: number, fps: number, kid: boolean) => {
    const m = dress(who++)
    const x0 = X(u0)
    const D = Math.abs(X(u1) - x0)
    const sx = u1 < u0 ? -1 : 1
    const p = ph()
    actors.push({ fy: Y(v), draw(ctx, t) {
      const n = nfr(t, fps, p)
      const [s, back] = tri(n, D)
      const legs = n % 2 ? (kid ? KD_LEGS.together : WK_LEGS.together) : (kid ? KD_LEGS.apart : WK_LEGS.apart)
      const rows = kid ? kd(legs) : wk(legs, n % 4 < 2 ? {} : { 6: ".scC." })
      stand(ctx, rows, m, x0 + sx * s, Y(v), back !== (sx < 0))
    } })
  }
  pacer(0.44, 0.58, 0.33, 8, false)
  pacer(0.8, 0.62, 0.46, 7, false)
  pacer(0.31, 0.2, 0.5, 9, true)

  // two stargazers, heads back, one pointing when the star falls
  {
    const a = dress(who++)
    const b = dress(who++)
    const p = ph()
    actors.push({ fy: Y(0.42), draw(ctx, t) {
      const s = starAt(t)
      const bob = nfr(t, 1.2, p) % 5 === 4
      stand(ctx, s ? wk(WK_LEGS.stand, WK_POINT) : wk(WK_LEGS.stand, bob ? {} : WK_LOOK), a, X(0.15), Y(0.42))
      stand(ctx, kd(KD_LEGS.stand, s ? KD_UP : bob ? {} : KD_LOOK), b, X(0.15) + 7, Y(0.42))
    } })
  }

  // a snowball fight, each throw answered
  {
    const a = dress(who++)
    const b = dress(who++)
    const xa = X(0.26)
    const xb = X(0.4)
    const fy = Y(0.8)
    const p = ph()
    actors.push({ fy, draw(ctx, t) {
      const n = nfr(t, 10, p) % 40
      const hitA = n >= 38
      const hitB = n >= 17 && n < 21
      stand(ctx, kd(KD_LEGS.stand, n < 6 ? KD_UP : {}), a, xa, fy, false, hitA && n % 2 ? -1 : 0)
      stand(ctx, kd(KD_LEGS.stand, n >= 21 && n < 27 ? KD_UP : {}), b, xb, fy, true, hitB && n % 2 ? -1 : 0)
      let bx = -1
      let by = 0
      if (n >= 6 && n < 17) { const u = (n - 6) / 11; bx = lerp(xa + 4, xb + 1, u); by = fy - 9 - 7 * Math.sin(Math.PI * u) }
      if (n >= 27 && n < 38) { const u = (n - 27) / 11; bx = lerp(xb, xa + 3, u); by = fy - 9 - 7 * Math.sin(Math.PI * u) }
      if (bx >= 0) fleck(ctx, bx, by)
      const hit = hitB ? n - 17 : n >= 38 ? n - 38 : -1
      if (hit >= 0) {
        const hx = hitB ? xb + 2 : xa + 2
        for (let i = 0; i < 4; i++) fleck(ctx, hx + (i % 2 ? 1 : -1) * (1 + hit + i), fy - 7 - (i > 1 ? hit : -hit * 0.5))
      }
    } })
  }

  // dancers on one beat (one a beat behind), a little one spinning
  for (let i = 0; i < 3; i++) {
    const m = dress(who++)
    const x = X(0.64 + i * 0.045)
    const lag = i === 2 ? 0.25 : 0
    actors.push({ fy: Y(0.66), draw(ctx, t) {
      const n = nfr(t, 4, lag) % 4
      const hop = n % 2 === 0
      const over = n === 1 ? WK_UP : n === 3 ? WK_UP : WK_CHEER
      stand(ctx, wk(hop ? WK_LEGS.apart : WK_LEGS.stand, over), m, x, Y(0.66), n === 3, hop ? -1 : 0)
    } })
  }
  {
    const m = dress(who++)
    actors.push({ fy: Y(0.68), draw(ctx, t) {
      const n = nfr(t, 4, 0.1)
      stand(ctx, kd(n % 2 ? KD_LEGS.apart : KD_LEGS.stand, KD_CHEER), m, X(0.795), Y(0.68), n % 2 === 1, n % 2 ? -1 : 0)
    } })
  }

  // tag along the right-hand lane
  {
    const a = dress(who++)
    const b = dress(who++)
    const x0 = X(0.82)
    const D = X(0.95) - x0
    const p = ph()
    const fy = Y(0.8)
    actors.push({ fy, draw(ctx, t) {
      const n = nfr(t, 12, p)
      const [s, back] = tri(n * 2, D)
      const [s2, back2] = tri(n * 2 - 13, D)
      stand(ctx, kd(n % 2 ? KD_LEGS.apart : KD_LEGS.together, KD_UP), b, x0 + s2, fy + 1, back2)
      stand(ctx, kd(n % 2 ? KD_LEGS.apart : KD_LEGS.together), a, x0 + s, fy, back)
    } })
  }

  // a sled down the slope, then the long walk back with it in tow
  {
    const m = dress(who++)
    const x0 = X(0.08)
    const x1 = X(0.3)
    const fy = Y(0.66)
    const p = ph()
    const empty = SPRITES.sled.slice(5)
    actors.push({ fy, draw(ctx, t) {
      const n = nfr(t, 10, p) % 110
      if (n < 55) {
        const u = clamp((n - 10) / 45, 0, 1)
        const x = x0 + Math.round((x1 - x0) * u * u * (3 - 2 * u)) + (n === 4 || n === 5 ? 1 : 0)
        stand(ctx, SPRITES.sled, m, x, fy)
        if (u > 0.12 && u < 0.92) for (let i = 0; i < 3; i++) fleck(ctx, x - 3 - ((n + i * 2) % 4), fy - 2 - ((n + i) % 3))
      } else if (n < 70) {
        stand(ctx, empty, m, x1 + 2, fy)
        stand(ctx, kd(KD_LEGS.stand, n % 4 < 2 ? KD_UP : {}), m, x1 + 12, fy, true)
      } else {
        const u = (n - 70) / 40
        const kx = x1 + 12 - Math.round((x1 - x0) * u)
        dot(ctx, kx + 4, fy - 2, "#8a3a22", 5, 1)
        stand(ctx, empty, m, kx + 8, fy)
        stand(ctx, kd(n % 2 ? KD_LEGS.apart : KD_LEGS.together), m, kx, fy, true)
      }
    } })
  }

  // a skater tracing long curves
  {
    const m = dress(who++)
    const x0 = X(0.07)
    const A = X(0.1)
    const fy = Y(0.82)
    const p = ph()
    actors.push({ fy, draw(ctx, t) {
      const n = nfr(t, 10, p)
      const px = (k: number) => x0 + A + Math.round(A * Math.sin((k * Math.PI * 2) / 48))
      const x = px(n)
      const dir = px(n + 1) >= x
      for (let k = 1; k <= 6; k++) dot(ctx, px(n - k * 2) + 2, fy, "rgba(246,249,255," + (0.5 - k * 0.07).toFixed(2) + ")")
      stand(ctx, wk(["..ppp", "..pp.", "..pp.", "..bbb"], { 6: "s.cCs", 3: n % 12 < 6 ? "ccccC" : "cccCC" }), m, x, fy, !dir)
    } })
  }

  // a snowman rolled, stacked, waved at, and gone with the thaw
  {
    const m = dress(who++)
    const xa = X(0.45)
    const xb = X(0.56)
    const fy = Y(0.62)
    const p = ph()
    actors.push({ fy, draw(ctx, t) {
      const n = nfr(t, 8, p) % 120
      const ball = (cx: number, r: number, cy: number) => {
        for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
          if (i * i + j * j > r * r + r * 0.6) continue
          dot(ctx, cx + i, cy + j, i + j > r * 0.7 ? "#8fa8d8" : "#f6f9ff")
        }
      }
      if (n < 72) {
        const bx = xa + Math.round(((xb - xa) * n) / 72)
        const r = 1 + Math.floor(n / 20)
        ball(bx, r, fy - r)
        stand(ctx, kd(n % 2 ? KD_LEGS.apart : KD_LEGS.together), m, bx - r - 5, fy)
      } else if (n < 100) {
        ball(xb, 3, fy - 3)
        if (n >= 84) ball(xb, 2, fy - 9)
        stand(ctx, kd(KD_LEGS.stand, n % 4 < 2 ? KD_UP : {}), m, xb - 9, fy)
      } else {
        const fade = n >= 108 ? (n - 108) / 12 : -1
        const rows = SPRITES.snowman
        blit(ctx, rows, dress(1), xb - 3, fy - rows.length, false, fade < 0 ? null : (i, j) => hash2(i, j, seed) > fade)
        stand(ctx, kd(KD_LEGS.stand, n % 4 < 2 ? KD_CHEER : {}), m, xb - 9, fy)
      }
    } })
  }

  // crumbs for the ducks
  {
    const m = dress(who++)
    const kx = X(0.86)
    const fy = Y(0.55)
    const p = ph()
    actors.push({ fy, draw(ctx, t) {
      const n = nfr(t, 6, p) % 36
      stand(ctx, kd(KD_LEGS.stand, n < 3 ? KD_UP : {}), m, kx, fy)
      if (n >= 3 && n < 11) {
        const u = (n - 3) / 8
        dot(ctx, lerp(kx + 4, kx + 11, u), fy - 8 + 9 * u * u, "#e8b93a")
        dot(ctx, lerp(kx + 5, kx + 13, u), fy - 8 + 9 * u * u, "#e8b93a")
      }
    } })
    for (let i = 0; i < 3; i++) {
      const dp = ph()
      const dfy = fy + 3 + i
      actors.push({ fy: dfy, draw(ctx, t) {
        const n = nfr(t, 6, dp)
        const peck = n % 8 >= 5
        const hop = n % 40 >= 36
        stand(ctx, peck ? ["....." , ".hh..", "hhho.", "bbbbb"] : SPRITES.duck, DUCK, X(0.9) + i * 6 - (hop ? 1 : 0), dfy, i === 1, hop ? -1 : 0)
      } })
    }
  }

  // the lamplighter walks the avenue, lifting a pole to each lamp in turn
  if (feet.length > 3) {
    const m = dress(who++)
    const ly = feet[2][1] + 2
    const xl = feet[2][0] + 4
    const xr = feet[3][0] - 5
    const D = Math.max(4, xr - xl)
    const p = ph()
    actors.push({ fy: ly, draw(ctx, t) {
      const cyc = 2 * (D + 18)
      const n = nfr(t, 6, p) % cyc
      const leg = n < D + 18 ? 0 : 1
      const k = n - leg * (D + 18)
      const at = k >= D
      const x = leg === 0 ? xl + Math.min(k, D) : xr - Math.min(k, D)
      const lamp = leg === 0 ? 3 : 2
      const m2 = k - D
      const raised = at && m2 >= 3 && m2 < 15
      const hand = x + (leg === 0 ? 4 : 0)
      dot(ctx, hand, ly - (raised ? 22 : 14), "#3a2a1c", 1, raised ? 22 : 14)
      const legs = at ? WK_LEGS.stand : k % 2 ? WK_LEGS.together : WK_LEGS.apart
      stand(ctx, wk(legs, raised ? WK_UP : {}), m, x, ly, leg === 1)
      if (at && m2 >= 7 && m2 < 13) {
        const f = 1 - Math.abs(m2 - 10) / 3
        const l = lamps[lamp]
        dot(ctx, l[0] - 8, l[1] - 1, "rgba(255,225,160," + (0.22 * f).toFixed(2) + ")", 17, 3)
        dot(ctx, l[0] - 1, l[1] - 8, "rgba(255,225,160," + (0.22 * f).toFixed(2) + ")", 3, 17)
      }
    } })
  }

  // the dog trots, sniffs, trots back, wags
  {
    const m = dress(2)
    const x0 = X(0.58)
    const x1 = X(0.74)
    const fy = Y(0.58)
    const p = ph()
    actors.push({ fy, draw(ctx, t) {
      const n = nfr(t, 8, p) % 80
      if (n < 24) stand(ctx, n % 2 ? DOG_B : DOG_A, m, x0 + Math.round(((x1 - x0) * n) / 24), fy)
      else if (n < 40) stand(ctx, n % 2 ? DOG_SNIFF : mod(DOG_SNIFF, { 1: ".d......" }), m, x1, fy)
      else if (n < 64) stand(ctx, n % 2 ? DOG_B : DOG_A, m, x1 - Math.round(((x1 - x0) * (n - 40)) / 24), fy, true)
      else stand(ctx, n % 2 ? DOG_WAG : DOG_A, m, x0, fy)
    } })
  }

  // snowmen, scarves flapping, a hat tipped now and then
  for (const [u, v, q] of [[0.035, 0.72, 0], [0.94, 0.38, 1]]) {
    const m = dress(q)
    const sp = ph()
    actors.push({ fy: Y(v), draw(ctx, t) {
      const n = nfr(t, 3, sp)
      const tip = n % 14 === 13
      let rows = n % 2 ? SPRITES.snowman : mod(SPRITES.snowman, { 7: "wwwwwt." })
      if (tip) rows = mod(rows, { 0: "...kkk.", 1: "...kkk." })
      stand(ctx, rows, m, X(u), Y(v))
    } })
  }

  actors.sort((a, b) => a.fy - b.fy)
  return (ctx, t) => {
    for (const s of twinkle) {
      const on = Math.floor(t * 2 + s[2]) % 4
      if (on) dot(ctx, s[0], s[1], on === 3 ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.55)")
    }
    const st = starAt(t)
    if (st) for (let k = 0; k < 7; k++) dot(ctx, st.x - k * 2, st.y - k, "rgba(255,255,255," + (0.95 - k * 0.13).toFixed(2) + ")", k === 0 ? 2 : 1)
    for (const a of actors) a.draw(ctx, t)
  }
}

/** Snow falling past the lamps; the pointer is a breeze, a click a snowball's puff. */
function snowfall(W: number, H: number, seed: number, lamps: number[][], life: ((ctx: CanvasRenderingContext2D, t: number) => void) | null = null): Overlay {
  const rand = mulberry32(seed + 3)
  type Flake = { x: number; y: number; vy: number; ph: number; s: number; life: number; vx: number }
  const flakes: Flake[] = []
  const n = Math.round((W * H) / 70)
  for (let i = 0; i < n; i++) flakes.push({ x: rand() * W, y: rand() * H, vy: 0.12 + rand() * 0.3, ph: rand() * 6.28, s: rand() < 0.15 ? 2 : 1, life: -1, vx: 0 })
  const ptr = { x: 0, y: 0, on: false }
  return {
    point(x, y, on) {
      ptr.x = x
      ptr.y = y
      ptr.on = on
    },
    tap(x, y) {
      for (let i = 0; i < 24; i++) {
        const a = rand() * Math.PI * 2
        const s = 0.3 + rand() * 0.9
        flakes.push({ x, y, vy: Math.sin(a) * s - 0.3, vx: Math.cos(a) * s, ph: 0, s: 1, life: 1 })
      }
    },
    frame(ctx, t) {
      if (life) life(ctx, t)
      for (const l of lamps) {
        const f = 0.12 + 0.05 * Math.sin(t * 7 + l[0]) * Math.sin(t * 3.1 + l[1])
        ctx.fillStyle = "rgba(255,220,150," + f.toFixed(3) + ")"
        const rr = Math.round(5 * l[2])
        ctx.fillRect(l[0] - rr, l[1] - rr + 1, rr * 2 + 1, rr * 2 - 1)
        ctx.fillRect(l[0] - rr + 1, l[1] - rr, rr * 2 - 1, rr * 2 + 1)
      }
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i]
        let wind = Math.sin(t * 0.7 + f.ph) * 0.15
        if (ptr.on) {
          const dx = f.x - ptr.x
          const dy = f.y - ptr.y
          const d = Math.hypot(dx, dy)
          if (d < 30 && d > 0.5) {
            f.vx += (dx / d) * 0.08
            f.y += (dy / d) * 0.3
          }
        }
        if (f.life > 0) {
          f.vy += 0.03
          f.life -= 0.02
          if (f.life <= 0) {
            flakes.splice(i, 1)
            continue
          }
        }
        f.vx *= 0.94
        wind += f.vx
        f.x += wind
        f.y += f.vy
        if (f.life < 0) {
          if (f.y > H + 2) {
            f.y = -2
            f.x = rand() * W
          }
          if (f.x < -2) f.x = W + 1
          if (f.x > W + 2) f.x = -1
        }
        ctx.fillStyle = f.life > 0 ? "rgba(255,255,255," + f.life.toFixed(2) + ")" : "rgba(255,255,255,.85)"
        ctx.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s)
      }
    },
  }
}

/* ------------------------------------------------------------------ svg pieces */

function ArrowChip() {
  return (
    <span className="ppf-chip" aria-hidden="true">
      <svg className="ppf-svg" width="8" height="8" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M2 5h6M5.5 2.5 8 5 5.5 7.5" />
      </svg>
    </span>
  )
}


function SocialIcon({ kind }: { kind: FooterSocial["kind"] }) {
  if (kind === "x")
    return (
      <svg className="ppf-svg" width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M17.8 2.5h3.3l-7.2 8.2 8.4 11.1h-6.6l-5.2-6.8-5.9 6.8H1.3l7.7-8.8L1 2.5h6.8l4.7 6.2 5.3-6.2Zm-1.2 17.4h1.8L6.6 4.3H4.6l12 15.6Z" />
      </svg>
    )
  if (kind === "linkedin")
    return (
      <svg className="ppf-svg" width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11H3v-11Zm6.5 0h3.8v1.5h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.6 4.77 6v5.55h-4v-4.9c0-1.17-.02-2.68-1.63-2.68-1.64 0-1.89 1.28-1.89 2.6v4.98h-4V9.75Z" />
      </svg>
    )
  if (kind === "github")
    return (
      <svg className="ppf-svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 1.5a10.5 10.5 0 0 0-3.3 20.47c.52.1.72-.23.72-.5v-1.8c-2.93.64-3.55-1.4-3.55-1.4-.48-1.22-1.17-1.54-1.17-1.54-.96-.66.07-.64.07-.64 1.06.07 1.62 1.09 1.62 1.09.94 1.6 2.47 1.14 3.07.87.1-.68.37-1.14.66-1.4-2.34-.27-4.8-1.17-4.8-5.2 0-1.15.41-2.09 1.08-2.83-.1-.27-.47-1.34.1-2.8 0 0 .89-.28 2.9 1.08a10 10 0 0 1 5.27 0c2-1.36 2.9-1.08 2.9-1.08.57 1.46.2 2.53.1 2.8.67.74 1.08 1.68 1.08 2.83 0 4.04-2.47 4.93-4.81 5.19.38.33.71.97.71 1.96v2.9c0 .28.19.61.73.5A10.5 10.5 0 0 0 12 1.5Z" />
      </svg>
    )
  return (
    <svg className="ppf-svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}


const DEFAULT_LINKS: FooterLink[] = [
  { label: "Home", href: "#" },
  { label: "About", href: "#" },
  { label: "Writing", href: "#" },
  { label: "Careers", href: "#" },
  { label: "Privacy Policy", href: "#" },
]
const DEFAULT_SOCIALS: FooterSocial[] = [
  { kind: "x", href: "#", label: "X" },
  { kind: "linkedin", href: "#", label: "LinkedIn" },
]

const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect
function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false)
  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const on = () => setReduced(mq.matches)
    on()
    mq.addEventListener?.("change", on)
    return () => mq.removeEventListener?.("change", on)
  }, [])
  return reduced
}
const winterPixel = (cw: number) => Math.max(2, Math.round(cw / 340))

const PPF_CSS = `
.ppf-root{--ppf-bg:var(--color-background,#fcfcfa);--ppf-text:var(--color-foreground,#1d2029);--ppf-soft:var(--color-muted-foreground,#5d626d);--ppf-line:var(--color-border,rgba(29,32,41,.12));--ppf-card:color-mix(in oklab,var(--ppf-text) 4%,var(--ppf-bg));--ppf-faint:color-mix(in oklab,var(--ppf-soft) 70%,transparent);--ppf-stripe1:color-mix(in oklab,var(--ppf-text) 22%,var(--ppf-bg));--ppf-stripe2:color-mix(in oklab,var(--ppf-text) 10%,var(--ppf-bg));--ppf-stripe3:color-mix(in oklab,var(--ppf-text) 34%,var(--ppf-bg));--ppf-sans:"Inter","SF Pro Text",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;position:relative;isolation:isolate;display:block;width:100%;overflow-x:clip;background:var(--ppf-bg);color:var(--ppf-text);font-family:var(--ppf-sans);font-size:14px;line-height:1.5;-webkit-font-smoothing:antialiased;box-sizing:border-box}
.ppf-root :where(p,ul,li){margin:0;padding:0}
.ppf-root :where(a){color:inherit;text-decoration:none}
.ppf-root :where(button,input){font:inherit;color:inherit;background:none;border:0;margin:0;padding:0;border-radius:0}
.ppf-root :where(button){cursor:pointer;text-align:inherit}
.ppf-root :where(a,button,input):focus-visible{outline:2px solid var(--color-primary,#7ea6ff);outline-offset:3px;border-radius:6px}
.ppf-svg{display:block;max-width:none;flex:none;overflow:visible}
.ppf-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.ppf-scene{position:absolute;inset:0;overflow:hidden}
.ppf-canvas{position:absolute;display:block;max-width:none;image-rendering:pixelated;image-rendering:crisp-edges;pointer-events:none;transition:opacity .8s ease}
.ppf-scene[data-drawn="false"] .ppf-canvas{opacity:0}
.ppf-chip{display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;border-radius:50%;background:transparent;border:1px solid var(--ppf-line)}
.ppf-stripes{display:grid;gap:2px;padding:2px 0;background:var(--ppf-bg)}
.ppf-stripes i{display:block;height:3px;background:var(--ppf-stripe1)}
.ppf-stripes i:nth-child(2){height:2px;background:var(--ppf-stripe3)}
.ppf-stripes i:nth-child(3){height:2px;background:var(--ppf-stripe2)}
.ppf-stripes i:nth-child(4){height:1px;background:var(--ppf-stripe1)}
.ppf-foot{display:flex;align-items:center;justify-content:space-between;gap:20px 28px;flex-wrap:wrap;width:100%;max-width:880px;margin:0 auto;padding:34px clamp(16px,3vw,40px) 32px;box-sizing:border-box}
.ppf-footlinks{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:11px;color:var(--ppf-soft)}
.ppf-footlinks a{transition:color .2s}
@media (hover:hover) and (pointer:fine){.ppf-footlinks a:hover{color:var(--ppf-text)}}
.ppf-footend{display:flex;align-items:center;gap:8px}
.ppf-sub{position:relative;display:flex;align-items:center;height:30px;width:min(230px,58vw);padding:0 3px 0 11px;border-radius:7px;border:1px solid var(--ppf-line);background:var(--ppf-card);box-sizing:border-box;transition:border-color .2s,box-shadow .2s}
.ppf-sub:focus-within{border-color:color-mix(in oklab,var(--ppf-text) 35%,transparent)}
.ppf-sub[data-state="sending"] button{opacity:.45}
.ppf-sub[data-state="error"]{border-color:#d4545e;animation:ppf-shake .4s}
.ppf-sub input{flex:1;min-width:0;height:100%;font-size:11px;outline:none}
.ppf-sub input::placeholder{color:var(--ppf-faint)}
.ppf-sub button{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:5px;color:var(--ppf-soft);transition:background-color .2s,color .2s,transform .16s cubic-bezier(.23,1,.32,1)}
.ppf-sub button:active,.ppf-social:active{transform:scale(.97)}
@media (hover:hover) and (pointer:fine){.ppf-sub button:hover{background:color-mix(in oklab,var(--ppf-text) 7%,transparent);color:var(--ppf-text)}}
.ppf-note{position:absolute;left:0;top:calc(100% + 6px);font-size:11px;white-space:nowrap;color:var(--ppf-soft)}
.ppf-sub[data-state="error"] .ppf-note{color:#d4545e}
.ppf-social{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:7px;border:1px solid var(--ppf-line);background:var(--ppf-card);color:var(--ppf-text);transition:transform .25s cubic-bezier(.23,1,.32,1),border-color .2s}
@media (hover:hover) and (pointer:fine){.ppf-social:hover{transform:translateY(-2px);border-color:color-mix(in oklab,var(--ppf-text) 30%,transparent)}}
@keyframes ppf-shake{20%,60%{transform:translateX(-4px)}40%,80%{transform:translateX(4px)}}
.ppf-winter{position:relative;overflow:hidden;background:#0e1f4a}
.ppf-winter .ppf-scene{cursor:crosshair}
.ppf-credits{position:absolute;left:0;right:0;bottom:0;z-index:2;display:flex;justify-content:space-between;gap:16px;padding:26px clamp(16px,3vw,40px) 10px;background:linear-gradient(180deg,transparent,rgba(12,24,60,.55));font-size:11px;color:rgba(255,255,255,.88);text-shadow:0 1px 6px rgba(0,10,40,.6);pointer-events:none}
@media (max-width:720px){
  .ppf-foot{justify-content:center}
  .ppf-footlinks{justify-content:center}
}
@media (prefers-reduced-motion:reduce){
  .ppf-root *,.ppf-root *::before,.ppf-root *::after{animation:none!important;transition:none!important}
}
`

/* ------------------------------------------------------------------ component */

export default function PixelParkFooter({
  brand = "The Long Weekend Company of New York",
  links = DEFAULT_LINKS,
  socials = DEFAULT_SOCIALS,
  subscribePlaceholder = "Get updates in your inbox",
  onSubscribe,
  copyright,
  credit = "Painted pixel by pixel",
  seed = 7,
  height = "clamp(190px, 27vw, 400px)",
  className = "",
}: PixelParkFooterProps) {
  const reduced = useReducedMotion()
  const animate = !reduced
  const emailId = "ppf-email-" + React.useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const [email, setEmail] = React.useState("")
  const [subState, setSubState] = React.useState("idle" as "idle" | "error" | "sending" | "done")
  const [subNote, setSubNote] = React.useState("")
  const copy = copyright ?? "© " + brand + " " + new Date().getFullYear()

  const paintFooter = React.useCallback((W: number, H: number): Painted => {
    const p = paintWinter(W, H, seed + 3, !animate)
    return { layers: [p.bg], overlay: snowfall(W, H, seed, p.lamps, animate ? winterCast(W, H, seed, p.ground, p.lamps, p.feet) : null) }
  }, [seed, animate])

  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isEmail(email)) {
      setSubState("error")
      setSubNote("That doesn't look like an email address.")
      return
    }
    setSubState("sending")
    setSubNote("")
    try {
      if (onSubscribe) await onSubscribe(email.trim())
      setSubState("done")
      setSubNote("You're on the list. See you in the park.")
      setEmail("")
    } catch {
      setSubState("error")
      setSubNote("Something went wrong. Please try again.")
    }
  }

  return (
    <footer className={"ppf-root " + className}>
      <style>{PPF_CSS}</style>
      <div className="ppf-foot">
        <nav className="ppf-footlinks" aria-label="Footer">
          {links.map((l) => (
            <a key={l.label + l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="ppf-footend">
          <form className="ppf-sub" data-state={subState} onSubmit={subscribe} noValidate>
            <label className="ppf-sr" htmlFor={emailId}>Email address</label>
            <input
              id={emailId}
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder={subscribePlaceholder}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (subState === "error") setSubState("idle")
              }}
              aria-invalid={subState === "error"}
            />
            <button type="submit" aria-label="Subscribe" disabled={subState === "sending"}>
              <ArrowChip />
            </button>
            <span className="ppf-note" role="status">{subNote}</span>
          </form>
          {socials.map((s) => (
            <a key={s.kind + s.href} className="ppf-social" href={s.href} aria-label={s.label ?? s.kind}>
              <SocialIcon kind={s.kind} />
            </a>
          ))}
        </div>
      </div>
      <div className="ppf-stripes" aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="ppf-winter" style={{ height }}>
        <PixelScene paint={paintFooter} sig={"winter" + seed + (animate ? "a" : "s")} pixel={winterPixel} layers={1} animate={animate} />
        <div className="ppf-credits">
          <span>{copy}</span>
          <span>{credit}</span>
        </div>
      </div>
    </footer>
  )
}
