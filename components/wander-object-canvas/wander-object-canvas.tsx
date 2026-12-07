"use client"

import * as React from "react"

/**
 * Wander Object Canvas
 *
 * A product/object browsing section with two ways of looking. In Wander, the
 * objects lie on a field larger than the frame, at different depths: you drag
 * it like handling things on a table, it carries on with inertia, nearer
 * objects slide further than far ones, and whatever is under the pointer lifts
 * a little. In Scan, the same tiles settle into one tidy grid with their names
 * and numbers, so you can compare them.
 *
 * The job of the interaction: a flat grid makes every object equal and asks
 * you to read it; the field lets you browse by curiosity first, and one
 * control turns that same field into a list you can compare, without losing
 * your place (every tile travels, nothing swaps or fades out).
 *
 * The morph is measured, not faked: every frame each tile's rect in both
 * layouts is computed and the tile is laid out between them (real left/top/
 * width/height, never a scaled bitmap), each on its own eased progress that
 * starts later the further the tile is from the toggle, so the change ripples
 * out from the control. All motion is time-based, so it feels the same at 60
 * and 144 Hz. No dependencies beyond react.
 */

export type WanderObject = {
  name: string
  /** File name inside `assets`. */
  image: string
  /** Natural pixel size of the image (all images share one scale). */
  w: number
  h: number
  /** Left and right edge of the object where it meets the table, in image px (for its contact shadow). */
  foot: [number, number]
  alt: string
}

export type WanderObjectCanvasProps = {
  /** Height of the frame. Give it a definite length; the default fills the viewport. */
  height?: number | string
  eyebrow?: string
  /** The headline. The part after "|" is set in italic. */
  title?: string
  objects?: WanderObject[]
  /** The one filled call to action, top right. */
  cta?: { label: string; href: string }
  /** Which view to open in. */
  defaultMode?: "wander" | "scan"
  /** Base URL of the image set. */
  assets?: string
  className?: string
}

const FIELD = "#ece5dc"
const INK = "#1d1915"
const IMG = "https://kedhar-components.pages.dev/wander-object-canvas/"
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap"

const DEFAULT_OBJECTS: WanderObject[] = [
  { name: "Vase", image: "vase.webp", w: 177, h: 223, foot: [40, 140], alt: "A speckled cream stoneware vase" },
  { name: "Desk lamp", image: "brass-lamp.webp", w: 197, h: 241, foot: [8, 99], alt: "A brass desk lamp with a domed shade" },
  { name: "Chair", image: "bentwood-chair.webp", w: 204, h: 274, foot: [8, 125], alt: "A bentwood oak side chair" },
  { name: "Radio", image: "radio.webp", w: 275, h: 201, foot: [35, 258], alt: "A walnut table radio with a woven grille" },
  { name: "Carafe", image: "carafe.webp", w: 157, h: 250, foot: [19, 147], alt: "A ribbed clear glass carafe" },
  { name: "Olive", image: "olive-tree.webp", w: 228, h: 295, foot: [68, 160], alt: "A small olive tree in a terracotta pot" },
  { name: "Teapot", image: "teapot.webp", w: 276, h: 196, foot: [72, 220], alt: "A matte black ceramic teapot" },
  { name: "Tumbler", image: "amber-glass.webp", w: 152, h: 169, foot: [25, 133], alt: "A smoked amber drinking glass" },
  { name: "Bowl", image: "stone-bowl.webp", w: 256, h: 147, foot: [72, 202], alt: "A travertine stone bowl" },
  { name: "Table lamp", image: "sage-lamp.webp", w: 198, h: 252, foot: [52, 145], alt: "A sage green ceramic lamp with a linen shade" },
  { name: "Plates", image: "plates.webp", w: 302, h: 143, foot: [69, 230], alt: "A stack of three handmade speckled plates" },
  { name: "Stool", image: "stool.webp", w: 222, h: 221, foot: [8, 213], alt: "A round oak stool on three legs" },
  { name: "Pitcher", image: "pitcher.webp", w: 214, h: 221, foot: [30, 170], alt: "A white porcelain pitcher" },
  { name: "Clock", image: "cork-clock.webp", w: 203, h: 207, foot: [32, 180], alt: "A cork and aluminium desk clock without numerals" },
]

// #region choreography
export type WocRect = { x: number; y: number; w: number; h: number }
/** Image pixels per tile pixel: a tile this wide shows every object at its natural size, so no tile may be wider. */
export const WOC_REF = 310
/** Height of a tile's label row, in px. A tile is a square-ish picture box plus this. */
export const WOC_LABEL = 36
export const WOC_BOX = 1.02
export function wocTileH(w: number) {
  return w * WOC_BOX + WOC_LABEL
}
/** Frame-rate independent damping: two 60 Hz steps equal one 30 Hz step. */
export function wocDamp(cur: number, target: number, dt: number, tau: number) {
  return cur + (target - cur) * (1 - Math.exp(-dt / tau))
}
/** Inertia: velocity left after dt of friction. */
export function wocDecay(v: number, dt: number, tau = 0.34) {
  return v * Math.exp(-dt / tau)
}
/** The morph's easing: slow out, slow in. */
export function wocEase(p: number) {
  const t = Math.min(1, Math.max(0, p))
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2
}
export const WOC_MORPH = { dur: 1.05, stagger: 0.38 }
/** Delay of each tile, by its distance from the control that started the morph. */
export function wocStagger(dists: number[], spread = WOC_MORPH.stagger) {
  const lo = Math.min(...dists)
  const hi = Math.max(...dists)
  return dists.map((d) => (hi - lo < 1e-6 ? 0 : ((d - lo) / (hi - lo)) * spread))
}
/** A rect between two rects. */
export function wocLerpRect(a: WocRect, b: WocRect, m: number): WocRect {
  return { x: a.x + (b.x - a.x) * m, y: a.y + (b.y - a.y) * m, w: a.w + (b.w - a.w) * m, h: a.h + (b.h - a.h) * m }
}
/** Scan: the largest equal cells that fit every tile in the field, centred, last row left-aligned. */
export function wocScanLayout(n: number, cw: number, ch: number, g: number) {
  const gap = Math.max(10, Math.min(22, g * 0.5))
  const padY = Math.max(26, Math.min(36, g * 0.7))
  const aw = cw - 2 * g
  const ah = ch - 2 * padY
  let best = { cols: 1, rows: n, cell: 0 }
  for (let cols = 2; cols <= Math.min(8, n); cols++) {
    const rows = Math.ceil(n / cols)
    const byW = (aw - (cols - 1) * gap) / cols
    const byH = ((ah - (rows - 1) * gap) / rows - WOC_LABEL) / WOC_BOX
    const cell = Math.min(byW, byH, 236)
    if (cell > best.cell + 0.5) best = { cols, rows, cell }
  }
  const cell = Math.max(24, Math.floor(best.cell))
  const th = wocTileH(cell)
  const gw = best.cols * cell + (best.cols - 1) * gap
  const gh = best.rows * th + (best.rows - 1) * gap
  const x0 = (cw - gw) / 2
  const y0 = (ch - gh) / 2
  const rects: WocRect[] = []
  for (let i = 0; i < n; i++) {
    const c = i % best.cols
    const r = Math.floor(i / best.cols)
    rects.push({ x: x0 + c * (cell + gap), y: y0 + r * (th + gap), w: cell, h: th })
  }
  return { cols: best.cols, rows: best.rows, cell, gap, rects }
}
/** Wander slots: three staggered rows (5, 4, 5), each with a jitter and a depth. */
export const WOC_SLOTS = [
  { c: -2, r: -1, jx: 0.1, jy: 0.18, z: 0.86 }, { c: -1, r: -1, jx: -0.12, jy: -0.1, z: 1.1 },
  { c: 0, r: -1, jx: 0.08, jy: 0.12, z: 0.78 }, { c: 1, r: -1, jx: -0.06, jy: -0.16, z: 1.0 },
  { c: 2, r: -1, jx: 0.14, jy: 0.08, z: 0.9 },
  { c: -1.5, r: 0, jx: 0.06, jy: -0.06, z: 0.96 }, { c: -0.5, r: 0, jx: -0.1, jy: 0.14, z: 1.12 },
  { c: 0.5, r: 0, jx: 0.12, jy: -0.12, z: 0.82 }, { c: 1.5, r: 0, jx: -0.08, jy: 0.1, z: 1.06 },
  { c: -2, r: 1, jx: -0.06, jy: -0.12, z: 1.02 }, { c: -1, r: 1, jx: 0.14, jy: 0.12, z: 0.8 },
  { c: 0, r: 1, jx: -0.12, jy: -0.08, z: 0.94 }, { c: 1, r: 1, jx: 0.08, jy: 0.16, z: 1.12 },
  { c: 2, r: 1, jx: -0.1, jy: -0.1, z: 0.84 },
]
/** Wander: tile centres relative to the field's centre, a size per depth, and how far the field pans. */
export function wocWanderLayout(n: number, cw: number, ch: number) {
  const base = Math.max(108, Math.min(Math.max(cw * 0.17, Math.min(cw, ch) * 0.36), ch * 0.34, 262))
  // the pictures cap the tile size, so on big screens the spacing keeps the field larger than the frame
  const sx = Math.max(base * 1.56, cw * 0.22)
  const sy = Math.max(base * 1.34 + WOC_LABEL, ch * 0.36)
  const tiles = []
  for (let i = 0; i < n; i++) {
    const s = WOC_SLOTS[i % WOC_SLOTS.length]
    const lap = Math.floor(i / WOC_SLOTS.length)
    const w = Math.min(WOC_REF - 10, base * (0.8 + (s.z - 0.78) * 1.0))
    const h = wocTileH(w)
    const x = (s.c + s.jx) * sx + lap * sx * 0.5
    const y = (s.r + s.jy * 0.6) * sy + lap * sy * 0.5
    tiles.push({ x, y, w, h, z: s.z })
  }
  // far enough that every tile, at its own depth, can be brought fully into view
  const margin = base * 0.3
  let limX = 0
  let limY = 0
  for (const t of tiles) {
    limX = Math.max(limX, (Math.abs(t.x) + t.w / 2 + margin - cw / 2) / t.z)
    limY = Math.max(limY, (Math.abs(t.y) + t.h / 2 + margin - ch / 2) / t.z)
  }
  return { base, tiles, limX, limY }
}
/** Screen rect of a wander tile for a pan. */
export function wocWanderRect(t: { x: number; y: number; w: number; h: number; z: number }, px: number, py: number, cw: number, ch: number): WocRect {
  return { x: cw / 2 + t.x + px * t.z - t.w / 2, y: ch / 2 + t.y + py * t.z - t.h / 2, w: t.w, h: t.h }
}
/** Past an edge the field gives way to a pull, but only a third as much. */
export function wocRubber(v: number, lim: number) {
  if (v > lim) return lim + (v - lim) / 3
  if (v < -lim) return -lim + (v + lim) / 3
  return v
}
// #endregion

const WOC_CSS = `
.woc-root { position: relative; width: 100%; box-sizing: border-box; overflow: hidden; container-type: size; display: flex; flex-direction: column; font-family: "Geist", "Helvetica Neue", Arial, sans-serif; -webkit-font-smoothing: antialiased; background-image: radial-gradient(120% 90% at 14% -10%, rgba(255,251,244,0.85), rgba(255,251,244,0) 58%); }
.woc-root *, .woc-root *::before, .woc-root *::after { box-sizing: border-box; }
.woc-head { flex: 0 0 auto; display: flex; align-items: flex-end; justify-content: space-between; gap: 16px 24px; padding: clamp(18px, 4cqh, 40px) clamp(16px, 4cqw, 56px) clamp(6px, 1.4cqh, 14px); }
.woc-intro { min-width: 0; }
.woc-eyebrow { margin: 0 0 6px; font-size: 12px; letter-spacing: 0.04em; color: rgba(29,25,21,0.62); white-space: nowrap; }
.woc-title { margin: 0; font-family: "Instrument Serif", "Iowan Old Style", "Times New Roman", serif; font-weight: 400; font-size: clamp(28px, min(4.6cqw, 7.4cqh), 64px); line-height: 0.98; letter-spacing: -0.015em; color: #1d1915; }
.woc-title em { font-style: italic; color: #2c45a8; }
.woc-controls { flex: 0 0 auto; display: flex; align-items: center; gap: 10px; }
.woc-toggle { position: relative; display: grid; grid-template-columns: 1fr 1fr; height: 40px; padding: 3px; border-radius: 999px; border: 1px solid rgba(29,25,21,0.16); background: rgba(255,252,247,0.4); }
.woc-thumb { position: absolute; top: 3px; bottom: 3px; left: 3px; width: calc(50% - 3px); border-radius: 999px; background: #fbf8f3; box-shadow: 0 1px 2px rgba(29,25,21,0.12), 0 6px 14px -8px rgba(29,25,21,0.35); transition: transform 0.62s cubic-bezier(0.22, 0.7, 0.18, 1); }
.woc-root.is-scan .woc-thumb { transform: translateX(100%); }
.woc-opt { all: unset; position: relative; z-index: 1; display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-width: 82px; padding: 0 14px; border-radius: 999px; font-size: 13px; font-weight: 500; color: rgba(29,25,21,0.55); cursor: pointer; transition: color 0.5s cubic-bezier(0.22, 0.7, 0.18, 1); }
.woc-opt[aria-pressed="true"] { color: #1d1915; }
.woc-opt:hover { color: #1d1915; }
.woc-opt:focus-visible { outline: 2px solid #2c45a8; outline-offset: 1px; }
.woc-opt svg { width: 14px; height: 14px; flex: 0 0 auto; }
.woc-cta { display: inline-flex; align-items: center; height: 40px; padding: 0 18px; border-radius: 999px; background: #1d1915; color: #f6f1e9; font-size: 13px; font-weight: 500; text-decoration: none; white-space: nowrap; transition: background 0.45s cubic-bezier(0.22, 0.7, 0.18, 1); }
.woc-cta:hover { background: #2c45a8; }
.woc-cta:focus-visible { outline: 2px solid #2c45a8; outline-offset: 3px; }
.woc-field { position: relative; flex: 1 1 0; min-height: 0; overflow: hidden; outline: none; -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 24px, #000 calc(100% - 24px), transparent 100%); mask-image: linear-gradient(to bottom, transparent 0, #000 24px, #000 calc(100% - 24px), transparent 100%); touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; }
.woc-field.is-dragging { cursor: grabbing; }
.woc-root.is-scan .woc-field { cursor: default; touch-action: pan-y; }
.woc-field:focus-visible { box-shadow: inset 0 0 0 2px #2c45a8; }
.woc-tile { all: unset; position: absolute; left: 0; top: 0; display: block; container-type: inline-size; cursor: inherit; border-radius: 6px; -webkit-tap-highlight-color: transparent; }
.woc-tile:focus-visible { outline: 2px solid #2c45a8; outline-offset: 4px; }
.woc-card { position: absolute; inset: 0; border-radius: 6px; border: 1px solid rgba(29,25,21,0.13); opacity: 0; pointer-events: none; }
.woc-arrive { position: absolute; inset: 0; display: flex; flex-direction: column; opacity: 0; }
.woc-lift { position: relative; flex: 0 0 auto; width: 100%; aspect-ratio: 1 / 1.02; }
.woc-shadow { position: absolute; bottom: 6%; height: 6%; border-radius: 50%; background: radial-gradient(closest-side, rgba(46,32,18,0.42), rgba(46,32,18,0.16) 50%, rgba(46,32,18,0) 100%); }
.woc-img { position: absolute; bottom: 6%; height: auto; max-width: none; pointer-events: none; -webkit-user-drag: none; }
.woc-label { flex: 0 0 auto; height: 36px; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 6px; opacity: 0; }
.woc-name { min-width: 0; font-family: "Instrument Serif", "Iowan Old Style", "Times New Roman", serif; font-size: 17px; line-height: 1.05; color: #1d1915; white-space: nowrap; }
.woc-no { flex: 0 0 auto; font-size: 11px; letter-spacing: 0.04em; color: #2c45a8; font-variant-numeric: tabular-nums; white-space: nowrap; }
@container (max-width: 132px) {
  .woc-label { flex-direction: column; align-items: flex-start; justify-content: center; gap: 2px; }
  .woc-name { font-size: 14px; }
  .woc-no { font-size: 10px; }
}
.woc-foot { flex: 0 0 auto; display: flex; align-items: center; gap: 14px; height: clamp(40px, 7cqh, 60px); padding: 0 clamp(16px, 4cqw, 56px); font-size: 12px; color: rgba(29,25,21,0.62); }
.woc-count { display: inline-flex; align-items: center; gap: 8px; color: #1d1915; font-weight: 500; letter-spacing: 0.02em; font-variant-numeric: tabular-nums; white-space: nowrap; }
.woc-count::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: #2c45a8; }
.woc-hints { display: grid; min-width: 0; }
.woc-hint { grid-area: 1 / 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: opacity 0.5s cubic-bezier(0.22, 0.7, 0.18, 1); }
.woc-root.is-scan .woc-hint-wander, .woc-root:not(.is-scan) .woc-hint-scan { opacity: 0; }
.woc-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@container (max-width: 720px) {
  .woc-head { flex-direction: column; align-items: stretch; gap: 12px; }
  .woc-controls { justify-content: space-between; }
  .woc-eyebrow { display: none; }
}
@container (max-width: 720px) and (max-height: 520px) {
  .woc-head { flex-direction: row; align-items: flex-end; padding-top: 50px; }
  .woc-title { font-size: 26px; }
  .woc-opt { min-width: 0; padding: 0 12px; }
  .woc-opt svg { display: none; }
  .woc-cta { padding: 0 14px; }
}
@media (prefers-reduced-motion: reduce) {
  .woc-thumb, .woc-opt, .woc-cta, .woc-hint { transition: none; }
}
`

function WanderIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="1.5" y="2" width="4.5" height="4" rx="1" stroke="currentColor" strokeWidth="1.2" />
      <rect x="7.5" y="5.5" width="5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
      <rect x="2.5" y="8.5" width="3.5" height="3.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}
function ScanIcon() {
  return (
    <svg viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <rect x="1.5" y="1.5" width="4.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
      <rect x="8" y="1.5" width="4.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
      <rect x="1.5" y="8" width="4.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
      <rect x="8" y="8" width="4.5" height="4.5" rx="1" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}

type Engine = { setMode: (scan: boolean, from: HTMLElement | null) => void; focusTile: (i: number) => void }

export default function WanderObjectCanvas({
  height = "min(100svh, 900px)",
  eyebrow = "Kedhareswer, design engineer",
  title = "Things I keep |on the table",
  objects = DEFAULT_OBJECTS,
  cta = { label: "Start a project", href: "#contact" },
  defaultMode = "wander",
  assets = IMG,
  className,
}: WanderObjectCanvasProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const fieldRef = React.useRef(null as HTMLDivElement | null)
  const engineRef = React.useRef(null as Engine | null)
  const [scan, setScan] = React.useState(defaultMode === "scan")
  const n = objects.length
  const [t1, t2] = title.split("|")

  React.useEffect(() => {
    if (document.querySelector('link[href="' + FONT_HREF + '"]')) return
    const link = document.createElement("link")
    link.rel = "stylesheet"
    link.href = FONT_HREF
    document.head.appendChild(link)
  }, [])

  React.useEffect(() => {
    const root = rootRef.current
    const field = fieldRef.current
    if (!root || !field) return
    const tiles = Array.from(field.querySelectorAll(".woc-tile")) as HTMLElement[]
    const arrives = tiles.map((t) => t.querySelector(".woc-arrive") as HTMLElement)
    const lifts = tiles.map((t) => t.querySelector(".woc-lift") as HTMLElement)
    const shadows = tiles.map((t) => t.querySelector(".woc-shadow") as HTMLElement)
    const labels = tiles.map((t) => t.querySelector(".woc-label") as HTMLElement)
    const cards = tiles.map((t) => t.querySelector(".woc-card") as HTMLElement)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    let cw = 1
    let ch = 1
    let wander = wocWanderLayout(n, 1, 1)
    let grid = wocScanLayout(n, 1, 1, 16)
    // pan: target, rendered, velocity
    const T = { x: 0, y: 0 }
    const P = { x: 0, y: 0 }
    const V = { x: 0, y: 0 }
    let scanOn = root.classList.contains("is-scan")
    const m = tiles.map(() => (scanOn ? 1 : 0) as number)
    const mFrom = m.slice()
    const delay = tiles.map(() => 0)
    let morphT0 = -1
    const lift = tiles.map(() => 0)
    const hov = tiles.map(() => 0)
    let hoverIdx = -1
    let focusIdx = -1
    let pointer: { x: number; y: number } | null = null
    let drag: { id: number; sx: number; sy: number; tx: number; ty: number; lx: number; ly: number; lt: number; moved: boolean } | null = null
    let suppressClick = false
    const order = wander.tiles.map((_, i) => i)
    const arriveDelay = tiles.map(() => 0)
    let t0 = -1
    let raf = 0
    let last = 0
    let now = 0
    const written = tiles.map(() => ({ x: NaN, y: NaN, w: NaN, h: NaN }))

    const g = () => {
      const s = getComputedStyle(root.querySelector(".woc-foot") as HTMLElement)
      return parseFloat(s.paddingLeft) || 16
    }
    const measure = () => {
      cw = field.clientWidth || 1
      ch = field.clientHeight || 1
      wander = wocWanderLayout(n, cw, ch)
      grid = wocScanLayout(n, cw, ch, g())
      T.x = Math.max(-wander.limX, Math.min(wander.limX, T.x))
      T.y = Math.max(-wander.limY, Math.min(wander.limY, T.y))
      P.x = T.x
      P.y = T.y
      // build-in order and paint order: out from the centre, far tiles under near ones
      const dist = wander.tiles.map((t) => Math.hypot(t.x / cw, t.y / ch))
      const rank = dist.map((_, i) => i).sort((a, b) => dist[a] - dist[b])
      rank.forEach((i, k) => (arriveDelay[i] = 0.18 + k * 0.06))
      order.sort((a, b) => wander.tiles[a].z - wander.tiles[b].z)
      order.forEach((i, k) => (tiles[i].style.zIndex = String(k + 1)))
    }

    const paint = () => {
      for (let i = 0; i < n; i++) {
        const wr = wocWanderRect(wander.tiles[i], P.x, P.y, cw, ch)
        const r = wocLerpRect(wr, grid.rects[i], m[i])
        const el = tiles[i]
        const o = written[i]
        if (!(Math.abs(o.x - r.x) <= 0.01 && Math.abs(o.y - r.y) <= 0.01)) {
          el.style.transform = "translate3d(" + r.x.toFixed(2) + "px," + r.y.toFixed(2) + "px,0)"
          o.x = r.x
          o.y = r.y
        }
        if (!(Math.abs(o.w - r.w) <= 0.01 && Math.abs(o.h - r.h) <= 0.01)) {
          el.style.width = r.w.toFixed(2) + "px"
          el.style.height = r.h.toFixed(2) + "px"
          o.w = r.w
          o.h = r.h
        }
        // arrival
        const q = t0 < 0 ? 0 : reduce ? 1 : Math.min(1, Math.max(0, (now - t0 - arriveDelay[i]) / 0.95))
        const qe = 1 - Math.pow(1 - q, 3)
        arrives[i].style.opacity = qe.toFixed(3)
        arrives[i].style.translate = "0 " + ((1 - qe) * 28).toFixed(2) + "px"
        // lift: the picture rises, its shadow stays on the table and softens
        const l = lift[i] * (1 - m[i] * 0.6)
        lifts[i].style.translate = "0 " + (-l * 9).toFixed(2) + "px"
        shadows[i].style.opacity = (1 - l * 0.45).toFixed(3)
        shadows[i].style.translate = "0 " + (l * 9).toFixed(2) + "px"
        // labels arrive as a tile lands in the grid, or under the pointer / focus in wander
        const scanLab = Math.min(1, Math.max(0, (m[i] - 0.9) / 0.1))
        const lab = Math.max(scanLab, hov[i])
        labels[i].style.opacity = lab.toFixed(3)
        labels[i].style.translate = "0 " + ((1 - lab) * 6).toFixed(2) + "px"
        cards[i].style.opacity = scanLab.toFixed(3)
      }
    }

    const settled = () => {
      if (t0 >= 0 && now - t0 < 0.95 + 0.18 + n * 0.06) return false
      if (drag) return false
      if (Math.abs(V.x) > 1 || Math.abs(V.y) > 1) return false
      if (Math.abs(T.x - P.x) > 0.05 || Math.abs(T.y - P.y) > 0.05) return false
      if (Math.abs(T.x) > wander.limX + 0.05 || Math.abs(T.y) > wander.limY + 0.05) return false
      for (let i = 0; i < n; i++) {
        if (m[i] !== (scanOn ? 1 : 0)) return false
        const lt = liftTarget(i)
        if (Math.abs(lift[i] - lt) > 0.002) return false
        const ht = i === hoverIdx || i === focusIdx ? 1 : 0
        if (Math.abs(hov[i] - ht) > 0.002) return false
      }
      return true
    }

    const liftTarget = (i: number) => {
      if (!pointer || drag || scanOn) return i === focusIdx && !scanOn ? 1 : 0
      const r = wocLerpRect(wocWanderRect(wander.tiles[i], P.x, P.y, cw, ch), grid.rects[i], m[i])
      const d = Math.hypot(pointer.x - (r.x + r.w / 2), pointer.y - (r.y + r.w * WOC_BOX * 0.5))
      const t = Math.min(1, Math.max(0, 1 - d / (r.w * 1.15)))
      return Math.max(t * t * (3 - 2 * t), i === focusIdx ? 1 : 0)
    }

    const tick = (t: number) => {
      now = t / 1000
      if (t0 < 0) t0 = now
      const dt = last ? Math.min(0.05, now - last) : 1 / 60
      last = now
      // pan: inertia after release, then a soft return inside the edges
      if (!drag && !scanOn) {
        if (reduce) { V.x = 0; V.y = 0 }
        T.x += V.x * dt
        T.y += V.y * dt
        V.x = wocDecay(V.x, dt)
        V.y = wocDecay(V.y, dt)
        const cx = Math.max(-wander.limX, Math.min(wander.limX, T.x))
        const cy = Math.max(-wander.limY, Math.min(wander.limY, T.y))
        if (cx !== T.x) { V.x *= Math.exp(-dt / 0.06); T.x = wocDamp(T.x, cx, dt, 0.16) }
        if (cy !== T.y) { V.y *= Math.exp(-dt / 0.06); T.y = wocDamp(T.y, cy, dt, 0.16) }
        if (Math.abs(T.x - cx) < 0.05) T.x = cx
        if (Math.abs(T.y - cy) < 0.05) T.y = cy
      }
      const tau = drag ? 0.05 : 0.09
      P.x = reduce ? T.x : wocDamp(P.x, T.x, dt, tau)
      P.y = reduce ? T.y : wocDamp(P.y, T.y, dt, tau)
      if (Math.abs(P.x - T.x) < 0.05) P.x = T.x
      if (Math.abs(P.y - T.y) < 0.05) P.y = T.y
      // morph
      for (let i = 0; i < n; i++) {
        const to = scanOn ? 1 : 0
        if (morphT0 < 0 || reduce) m[i] = to
        else {
          const p = (now - morphT0 - delay[i]) / WOC_MORPH.dur
          m[i] = p >= 1 ? to : mFrom[i] + (to - mFrom[i]) * wocEase(p)
        }
        lift[i] = reduce ? 0 : wocDamp(lift[i], liftTarget(i), dt, 0.2)
        if (Math.abs(lift[i] - liftTarget(i)) < 0.002) lift[i] = liftTarget(i)
        const ht = i === hoverIdx || i === focusIdx ? 1 : 0
        hov[i] = reduce ? ht : wocDamp(hov[i], ht, dt, 0.14)
        if (Math.abs(hov[i] - ht) < 0.002) hov[i] = ht
      }
      paint()
      if (settled()) { raf = 0; last = 0 }
      else raf = requestAnimationFrame(tick)
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }

    const local = (e: { clientX: number; clientY: number }) => {
      const b = field.getBoundingClientRect()
      return { x: e.clientX - b.left, y: e.clientY - b.top }
    }
    const onDown = (e: PointerEvent) => {
      if (scanOn || e.button !== 0) return
      const p = local(e)
      drag = { id: e.pointerId, sx: p.x, sy: p.y, tx: T.x, ty: T.y, lx: p.x, ly: p.y, lt: performance.now(), moved: false }
      V.x = 0
      V.y = 0
      kick()
    }
    const onMove = (e: PointerEvent) => {
      const p = local(e)
      pointer = e.pointerType === "mouse" ? p : null
      if (drag && e.pointerId === drag.id) {
        const dx = p.x - drag.sx
        const dy = p.y - drag.sy
        if (!drag.moved && Math.hypot(dx, dy) > 4) {
          drag.moved = true
          try { field.setPointerCapture(e.pointerId) } catch { /* pointer already gone */ }
          field.classList.add("is-dragging")
        }
        if (drag.moved) {
          T.x = wocRubber(drag.tx + dx, wander.limX)
          T.y = wocRubber(drag.ty + dy, wander.limY)
          const tn = performance.now()
          const dtm = Math.max(1, tn - drag.lt) / 1000
          // smoothed release velocity, px/s
          V.x = V.x * 0.6 + ((p.x - drag.lx) / dtm) * 0.4
          V.y = V.y * 0.6 + ((p.y - drag.ly) / dtm) * 0.4
          drag.lx = p.x
          drag.ly = p.y
          drag.lt = tn
        }
      }
      kick()
    }
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return
      if (drag.moved) {
        suppressClick = true
        if (performance.now() - drag.lt > 90) { V.x = 0; V.y = 0 }
        const cap = 2600
        V.x = Math.max(-cap, Math.min(cap, V.x))
        V.y = Math.max(-cap, Math.min(cap, V.y))
      } else { V.x = 0; V.y = 0 }
      field.classList.remove("is-dragging")
      drag = null
      kick()
    }
    const onLeave = () => {
      pointer = null
      kick()
    }
    const onClick = (e: MouseEvent) => {
      if (suppressClick) {
        e.preventDefault()
        e.stopPropagation()
        suppressClick = false
      }
    }
    const canPan = (dx: number, dy: number) => {
      const ox = dx === 0 || (dx < 0 ? T.x < wander.limX - 0.5 : T.x > -wander.limX + 0.5)
      const oy = dy === 0 || (dy < 0 ? T.y < wander.limY - 0.5 : T.y > -wander.limY + 0.5)
      return (dx !== 0 && ox) || (dy !== 0 && oy)
    }
    const onWheel = (e: WheelEvent) => {
      if (scanOn) return
      const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? ch : 1
      let dx = e.deltaX * k
      let dy = e.deltaY * k
      if (e.shiftKey && dx === 0) { dx = dy; dy = 0 }
      if (!canPan(dx, dy)) return
      e.preventDefault()
      V.x = 0
      V.y = 0
      T.x = Math.max(-wander.limX, Math.min(wander.limX, T.x - dx))
      T.y = Math.max(-wander.limY, Math.min(wander.limY, T.y - dy))
      kick()
    }
    const onKey = (e: KeyboardEvent) => {
      if (scanOn) return
      const step = Math.max(80, wander.base * 0.8)
      const keys: Record<string, number[]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }
      const d = keys[e.key]
      if (!d) return
      e.preventDefault()
      V.x = 0
      V.y = 0
      T.x = Math.max(-wander.limX, Math.min(wander.limX, T.x + d[0]))
      T.y = Math.max(-wander.limY, Math.min(wander.limY, T.y + d[1]))
      kick()
    }
    // focus inside an overflow:hidden box scrolls it; undo that and pan instead
    const onScroll = () => {
      if (field.scrollLeft || field.scrollTop) { field.scrollLeft = 0; field.scrollTop = 0 }
    }
    const focusTile = (i: number) => {
      focusIdx = i
      if (i >= 0 && !scanOn) {
        const t = wander.tiles[i]
        const r = wocWanderRect(t, T.x, T.y, cw, ch)
        const pad = 16
        if (r.x < pad || r.y < pad || r.x + r.w > cw - pad || r.y + r.h > ch - pad) {
          V.x = 0
          V.y = 0
          T.x = Math.max(-wander.limX, Math.min(wander.limX, -t.x / t.z))
          T.y = Math.max(-wander.limY, Math.min(wander.limY, -t.y / t.z))
        }
      }
      kick()
    }
    const setMode = (on: boolean, from: HTMLElement | null) => {
      if (on === scanOn) return
      scanOn = on
      root.classList.toggle("is-scan", on)
      drag = null
      V.x = 0
      V.y = 0
      // the ripple starts at the control
      const fb = field.getBoundingClientRect()
      const ob = from ? from.getBoundingClientRect() : fb
      const ox = ob.left + ob.width / 2 - fb.left
      const oy = ob.top + ob.height / 2 - fb.top
      const dists = tiles.map((_, i) => {
        const r = wocLerpRect(wocWanderRect(wander.tiles[i], P.x, P.y, cw, ch), grid.rects[i], m[i])
        return Math.hypot(r.x + r.w / 2 - ox, r.y + r.h / 2 - oy)
      })
      wocStagger(dists).forEach((d, i) => (delay[i] = d))
      for (let i = 0; i < n; i++) mFrom[i] = m[i]
      morphT0 = performance.now() / 1000
      kick()
    }
    engineRef.current = { setMode, focusTile }

    measure()
    paint()
    kick()
    field.addEventListener("pointerdown", onDown)
    field.addEventListener("pointermove", onMove)
    field.addEventListener("pointerup", onUp)
    field.addEventListener("pointercancel", onUp)
    field.addEventListener("pointerleave", onLeave)
    field.addEventListener("click", onClick, true)
    field.addEventListener("wheel", onWheel, { passive: false })
    field.addEventListener("keydown", onKey)
    field.addEventListener("scroll", onScroll)
    const ro = new ResizeObserver(() => {
      measure()
      for (const o of written) { o.x = NaN; o.w = NaN }
      paint()
      kick()
    })
    ro.observe(field)
    const hoverOn = tiles.map((_, i) => () => { hoverIdx = i; kick() })
    const hoverOff = tiles.map((_, i) => () => { if (hoverIdx === i) hoverIdx = -1; kick() })
    tiles.forEach((t, i) => {
      t.addEventListener("pointerenter", hoverOn[i])
      t.addEventListener("pointerleave", hoverOff[i])
    })
    return () => {
      field.removeEventListener("pointerdown", onDown)
      field.removeEventListener("pointermove", onMove)
      field.removeEventListener("pointerup", onUp)
      field.removeEventListener("pointercancel", onUp)
      field.removeEventListener("pointerleave", onLeave)
      field.removeEventListener("click", onClick, true)
      field.removeEventListener("wheel", onWheel)
      field.removeEventListener("keydown", onKey)
      field.removeEventListener("scroll", onScroll)
      tiles.forEach((t, i) => {
        t.removeEventListener("pointerenter", hoverOn[i])
        t.removeEventListener("pointerleave", hoverOff[i])
      })
      ro.disconnect()
      cancelAnimationFrame(raf)
      engineRef.current = null
    }
  }, [n])

  const choose = (on: boolean, e: React.MouseEvent<HTMLButtonElement>) => {
    setScan(on)
    engineRef.current?.setMode(on, e.currentTarget.parentElement)
  }

  return (
    <div
      ref={rootRef}
      className={"woc-root" + (scan ? " is-scan" : "") + (className ? " " + className : "")}
      data-audit-noscroll=""
      style={{ height, backgroundColor: FIELD, color: INK }}
    >
      <style>{WOC_CSS}</style>
      <header className="woc-head">
        <div className="woc-intro">
          <p className="woc-eyebrow">{eyebrow}</p>
          <h2 className="woc-title">
            {t1}
            {t2 ? <em>{t2}</em> : null}
          </h2>
        </div>
        <div className="woc-controls">
          <div className="woc-toggle" role="group" aria-label="How to browse">
            <span className="woc-thumb" aria-hidden="true" />
            <button type="button" className="woc-opt" aria-pressed={!scan} onClick={(e) => choose(false, e)}>
              <WanderIcon />
              Wander
            </button>
            <button type="button" className="woc-opt" aria-pressed={scan} onClick={(e) => choose(true, e)}>
              <ScanIcon />
              Scan
            </button>
          </div>
          <a className="woc-cta" href={cta.href}>{cta.label}</a>
        </div>
      </header>
      <div
        ref={fieldRef}
        className="woc-field"
        tabIndex={0}
        role="region"
        aria-roledescription="object field"
        aria-label={scan ? n + " objects in a grid" : n + " objects. Drag, scroll or use the arrow keys to look around."}
      >
        {objects.map((o, i) => (
          <button
            key={o.image}
            type="button"
            className="woc-tile"
            aria-label={o.name + ", number " + (i + 1)}
            onFocus={() => engineRef.current?.focusTile(i)}
            onBlur={() => engineRef.current?.focusTile(-1)}
            onClick={(e) => e.currentTarget.focus()}
          >
            <span className="woc-card" />
            <span className="woc-arrive">
              <span className="woc-lift">
                <span
                  className="woc-shadow"
                  style={{
                    width: ((o.foot[1] - o.foot[0]) / WOC_REF) * 125 + 5 + "%",
                    left: 50 - (o.w / WOC_REF) * 50 + ((o.foot[0] + o.foot[1]) / 2 / WOC_REF) * 100 - ((o.foot[1] - o.foot[0]) / WOC_REF) * 62.5 - 1 + "%",
                  }}
                />
                <img
                  className="woc-img"
                  src={assets + o.image}
                  alt={o.alt}
                  width={o.w}
                  height={o.h}
                  draggable={false}
                  style={{
                    width: (o.w / WOC_REF) * 100 + "%",
                    left: (50 - (o.w / WOC_REF) * 50) + "%",
                    maxWidth: "none",
                  }}
                />
              </span>
              <span className="woc-label" aria-hidden="true">
                <span className="woc-name">{o.name}</span>
                <span className="woc-no">{"No. " + String(i + 1).padStart(2, "0")}</span>
              </span>
            </span>
          </button>
        ))}
      </div>
      <footer className="woc-foot">
        <span className="woc-count">{n + " objects"}</span>
        <span className="woc-hints">
          <span className="woc-hint woc-hint-wander">Drag to wander. Wheel and arrow keys work too.</span>
          <span className="woc-hint woc-hint-scan">Laid out side by side to compare.</span>
        </span>
      </footer>
    </div>
  )
}
