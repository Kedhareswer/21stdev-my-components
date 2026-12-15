"use client"

/**
 * Afterimage: a bilingual editorial portfolio template in calm cobalt and one sharp red, for Kedhareswer.
 * Pictures are photographic plates (loaded from imageBase); what moves over them (figures, sun, light) is
 * drawn live in code, and each scene has a painted stand-in that shows until, or if never, its plate loads.
 * The page's one idea is the afterimage: light that stays where something has just been.
 *  - Preloader: the hero room fills the screen while its red panel charges, then the room pulls in to become the hero picture.
 *  - Hero: the figure in the room follows you and leaves a red afterimage behind.
 *  - Light studies: a cold blue contact sheet that your pointer paints with red light, and the light fades slowly.
 *  - Calendar: a year you scrub with a red playhead. The row under it lights up and its picture wipes in.
 *  - Statement: lines develop like a print as you scroll, and a figure walks into a widening column of light.
 *  - Profile: a portrait that smears in the direction you move.
 *  - Screenings: four short films played live, with a scrubber and thumbnails you scrub by hovering.
 *  - Horizon: drag the sun and the whole sea regrades from blue to red.
 *  - Threshold: the red band splits like doors into a hall, where your pointer carries a red light across the floor.
 *  - Footer: a wordmark that leaves afterimages; expose it to keep a print.
 */
import * as React from "react"

const useIso = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

function prefersReduced(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

const OUT = "cubic-bezier(.23,1,.32,1)"
const INOUT = "cubic-bezier(.77,0,.175,1)"

// #region af-logic
/* Pure helpers: no React, no DOM. Lifted out and run by tests. */
export function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

/** Frame-rate independent approach of a toward b. */
export function damp(a: number, b: number, lambda: number, dt: number): number {
  return lerp(a, b, 1 - Math.exp(-lambda * dt))
}

export const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]

/** A playhead at m months into the year (0..12) reads as the month it is in. */
export function monthLabel(m: number): string {
  return MONTHS[clamp(Math.floor(m), 0, 11)]
}

/** Index of the row whose span holds m; the latest start wins where spans overlap. -1 when none. */
export function activeRow(rows: { s: number; e: number }[], m: number): number {
  let best = -1
  for (let i = 0; i < rows.length; i++) if (m >= rows[i].s && m < rows[i].e && (best < 0 || rows[i].s >= rows[best].s)) best = i
  return best
}

/** Month float to the "03.15" date the table prints (month.day, days from a 30 day month). */
export function fmtDate(m: number): string {
  const mo = clamp(Math.floor(m), 0, 11)
  const day = clamp(Math.round((m - Math.floor(m)) * 30) + 1, 1, 30)
  return (mo + 1 < 10 ? "0" : "") + (mo + 1) + "." + (day < 10 ? "0" : "") + day
}

/** Seconds to a 00:07 timecode. */
export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  return (m < 10 ? "0" : "") + m + ":" + (s % 60 < 10 ? "0" : "") + (s % 60)
}

/** How far a block has travelled through its scroller: 0 when its top meets the bottom edge, 1 when its bottom meets the top. */
export function passProgress(top: number, height: number, vh: number): number {
  return clamp((vh - top) / (vh + height), 0, 1)
}

/** For a block taller than the viewport and pinned inside it: 0 when it arrives at the top, 1 when it is about to leave. */
export function pinProgress(top: number, height: number, vh: number): number {
  return clamp(-top / Math.max(1, height - vh), 0, 1)
}

/** Scale and offset that make a rect (x, y, w, h) inside a box (bw, bh) cover the whole box, centred. Origin top left. */
export function coverFrom(x: number, y: number, w: number, h: number, bw: number, bh: number): { k: number; tx: number; ty: number } {
  const k = Math.max(bw / w, bh / h) * 1.02
  return { k, tx: (bw - w * k) / 2 - x, ty: (bh - h * k) / 2 - y }
}

/** Sky warmth from the sun's height on a panorama (0 top, 1 bottom): cold high, warmest just above the horizon. */
export function sunWarmth(y: number, horizon: number): number {
  return clamp((y - 0.12) / Math.max(0.01, horizon - 0.12), 0, 1)
}

/** A loose email check for the newsletter form. */
export function isEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
}
// #endregion

/* ------------------------------------------------------------------------------------------------ */
/* Painter: every picture on the page is one of these scenes, painted once into a cached bitmap.    */
/* Positions are fractions of the frame; sizes are fractions of its height, so any aspect works.    */
/* Blur uses the shadow trick (shape drawn off canvas, its shadow pulled back), which every engine has. */
/* ------------------------------------------------------------------------------------------------ */

type Fig = { x: number; f: number; h: number; c?: string; w?: number }
type Panel = { x: number; y: number; w: number; h: number; c: string; g: number; refl?: number }
type Sun = { x: number; y: number; r: number; c: string; streak: number }
type Scene = {
  top: string
  mid: string
  bot: string
  horizon: number
  floor?: string
  haze?: string
  hazeA?: number
  panels?: Panel[]
  figs?: Fig[]
  rim?: string
  sun?: Sun
  column?: { x: number; w: number; c: string }
  portrait?: { skin: string; hair: string; coat: string; x: number }
  smear?: number
  vig?: number
  grain?: number
}

const HALL_FIGS: Fig[] = [
  { x: 0.1, f: 1.02, h: 0.66, w: 1.15 },
  { x: 0.27, f: 0.88, h: 0.44, w: 0.9 },
  { x: 0.36, f: 0.83, h: 0.33 },
  { x: 0.42, f: 0.81, h: 0.28, w: 0.85 },
  { x: 0.57, f: 0.8, h: 0.26 },
  { x: 0.63, f: 0.82, h: 0.3, w: 1.1 },
  { x: 0.76, f: 0.9, h: 0.47 },
  { x: 0.93, f: 1.05, h: 0.7, w: 1.05 },
]

const SCENES: Record<string, Scene> = {
  hero: { top: "#081236", mid: "#1d3f9e", bot: "#0a1131", horizon: 0.74, floor: "#0c1640", haze: "#7f9be6", hazeA: 0.16, panels: [{ x: 0.34, y: 0.5, w: 0.21, h: 0.46, c: "#ff3a20", g: 1, refl: 0.5 }], figs: [{ x: 0.66, f: 0.9, h: 0.64 }], rim: "#ff5a3a", smear: 0.35, vig: 0.5, grain: 0.15 },
  mist: { top: "#c4c8d0", mid: "#dedcd8", bot: "#b4b8c1", horizon: 0.62, haze: "#f3f0ea", hazeA: 0.34, panels: [{ x: 0.44, y: 0.53, w: 0.11, h: 0.2, c: "#ff4426", g: 0.75, refl: 0.55 }], figs: [{ x: 0.74, f: 0.66, h: 0.19, c: "#1b1e2c" }], smear: 0.25, vig: 0.12, grain: 0.12 },
  door: { top: "#030612", mid: "#0d1c50", bot: "#04081a", horizon: 0.72, panels: [{ x: 0.3, y: 0.46, w: 0.04, h: 0.6, c: "#ff2a1a", g: 1.2, refl: 0.7 }], figs: [{ x: 0.64, f: 0.84, h: 0.3, c: "#04060f" }], rim: "#ff3a22", vig: 0.7, grain: 0.18 },
  fire: { top: "#1c0604", mid: "#ff4a26", bot: "#140402", horizon: 0.56, haze: "#ff9a6a", hazeA: 0.16, sun: { x: 0.58, y: 0.55, r: 0.035, c: "#ffd2a8", streak: 1 }, figs: [{ x: 0.3, f: 0.6, h: 0.09, c: "#0a0302" }], smear: 0.7, vig: 0.45, grain: 0.17 },
  glance: { top: "#2a0b0a", mid: "#6e1812", bot: "#170505", horizon: 0.8, portrait: { skin: "#e0907a", hair: "#120607", coat: "#3a0a0a", x: 0.5 }, smear: 0.55, vig: 0.5, grain: 0.17 },
  gallery: { top: "#ebe8e2", mid: "#dfdbd3", bot: "#b9b2a7", horizon: 0.74, panels: [{ x: 0.62, y: 0.55, w: 0.17, h: 0.17, c: "#ff3a1f", g: 0.65 }], figs: [{ x: 0.34, f: 0.86, h: 0.32, c: "#1a1d26" }], vig: 0.12, grain: 0.12 },
  drift: { top: "#b6c6ec", mid: "#5876cc", bot: "#cbd5ef", horizon: 0.5, column: { x: 0.42, w: 0.36, c: "#eef2fd" }, panels: [{ x: 0.75, y: 0.7, w: 0.1, h: 0.06, c: "#ff4a2e", g: 0.4 }], smear: 1, vig: 0.15, grain: 0.13 },
  redroom: { top: "#341210", mid: "#6a2a1c", bot: "#260d09", horizon: 0.76, panels: [{ x: 0.5, y: 0.45, w: 0.32, h: 0.38, c: "#ff2e1c", g: 0.9, refl: 0.35 }], figs: [{ x: 0.5, f: 0.94, h: 0.38, c: "#140605" }], rim: "#ff4a30", vig: 0.5, grain: 0.16 },
  bloom: { top: "#eceae6", mid: "#e2dfd9", bot: "#cfcbc3", horizon: 0.8, sun: { x: 0.55, y: 0.42, r: 0.1, c: "#ff2e1c", streak: 0 }, figs: [{ x: 0.3, f: 0.9, h: 0.24, c: "#262a36" }], vig: 0.1, grain: 0.12 },
  column: { top: "#06134a", mid: "#13329a", bot: "#050c30", horizon: 0.82, floor: "#0a1848", column: { x: 0.5, w: 0.34, c: "#4a78ff" }, figs: [{ x: 0.5, f: 0.92, h: 0.36, c: "#040817" }], rim: "#8fb0ff", vig: 0.5, grain: 0.16 },
  portrait: { top: "#cdc9c1", mid: "#d9d5cd", bot: "#bab5ac", horizon: 0.8, portrait: { skin: "#dcab98", hair: "#16100f", coat: "#a3221a", x: 0.52 }, smear: 0.5, vig: 0.12, grain: 0.13 },
  sea: { top: "#0a1848", mid: "#4f73c9", bot: "#0a1434", horizon: 0.56, haze: "#a7bdf1", hazeA: 0.22, sun: { x: 0.68, y: 0.5, r: 0.13, c: "#ff4a22", streak: 1 }, smear: 0.6, vig: 0.35, grain: 0.15 },
  hall: { top: "#060c24", mid: "#14286e", bot: "#090f2c", horizon: 0.74, floor: "#0b1438", panels: [{ x: 0.5, y: 0.44, w: 0.3, h: 0.6, c: "#ff2a18", g: 1, refl: 0.3 }], column: { x: 0.12, w: 0.1, c: "#3a5fd8" }, figs: HALL_FIGS, rim: "#ff4a30", vig: 0.55, grain: 0.16 },
}

/** Scenes for the light studies contact sheet, in order. */
const STUDIES = [
  { key: "door", t: "Door left open", y: "2026", c: "Client 1" },
  { key: "fire", t: "Field at the red hour", y: "2026", c: "Project 01" },
  { key: "glance", t: "A turned glance", y: "2025", c: "Client 2" },
  { key: "gallery", t: "Small red room", y: "2025", c: "Project 02" },
  { key: "drift", t: "Blue drift", y: "2025", c: "Client 3" },
  { key: "redroom", t: "Standing in it", y: "2024", c: "Client 1" },
  { key: "bloom", t: "One warm thing", y: "2024", c: "Project 01" },
]

function hexRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgba(h: string, a: number): string {
  const [r, g, b] = hexRgb(h)
  return "rgba(" + r + "," + g + "," + b + "," + clamp(a, 0, 1).toFixed(3) + ")"
}

function mixHex(a: string, b: string, t: number): string {
  const x = hexRgb(a)
  const y = hexRgb(b)
  const c = [0, 1, 2].map((i) => Math.round(lerp(x[i], y[i], t)))
  return "#" + c.map((v) => (v < 16 ? "0" : "") + v.toString(16)).join("")
}

/** Seeded random so a scene paints the same every time. */
function rng(seed: number): () => number {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return ((s >>> 0) % 100000) / 100000
  }
}

const FAR = 30000

/** Fill whatever draw() traces, blurred by blur px, in colour c. */
function soft(ctx: CanvasRenderingContext2D, blur: number, c: string, draw: (x: CanvasRenderingContext2D) => void) {
  ctx.save()
  ctx.shadowColor = c
  ctx.shadowBlur = Math.max(0, blur)
  ctx.shadowOffsetX = FAR
  ctx.translate(-FAR, 0)
  ctx.fillStyle = "#000"
  ctx.strokeStyle = "#000"
  draw(ctx)
  ctx.restore()
}

function figPath(ctx: CanvasRenderingContext2D, cx: number, foot: number, h: number, wf: number) {
  const r = h * 0.068
  const top = foot - h
  const sw = h * 0.125 * wf
  const sh = top + h * 0.2
  ctx.beginPath()
  ctx.ellipse(cx, top + r, r * 0.84, r, 0, 0, Math.PI * 2)
  ctx.moveTo(cx - sw * 0.3, top + r * 1.75)
  ctx.quadraticCurveTo(cx - sw * 1.02, sh - h * 0.03, cx - sw, sh + h * 0.07)
  ctx.lineTo(cx - sw * 1.08, foot - h * 0.2)
  ctx.lineTo(cx - sw * 0.62, foot - h * 0.17)
  ctx.lineTo(cx - sw * 0.5, foot)
  ctx.lineTo(cx - sw * 0.12, foot)
  ctx.lineTo(cx, foot - h * 0.3)
  ctx.lineTo(cx + sw * 0.12, foot)
  ctx.lineTo(cx + sw * 0.5, foot)
  ctx.lineTo(cx + sw * 0.62, foot - h * 0.17)
  ctx.lineTo(cx + sw * 1.08, foot - h * 0.2)
  ctx.lineTo(cx + sw, sh + h * 0.07)
  ctx.quadraticCurveTo(cx + sw * 1.02, sh - h * 0.03, cx + sw * 0.3, top + r * 1.75)
  ctx.closePath()
}

/** One standing figure with a rim of the room's light and a contact shadow. */
function drawFig(ctx: CanvasRenderingContext2D, cx: number, foot: number, h: number, wf: number, c: string, rim: string | undefined, U: number) {
  soft(ctx, h * 0.12, "rgba(2,4,12,.55)", (x) => {
    x.beginPath()
    x.ellipse(cx, foot, h * 0.2 * wf, h * 0.022, 0, 0, Math.PI * 2)
    x.fill()
  })
  if (rim) {
    soft(ctx, h * 0.05 + U * 0.004, rgba(rim, 0.42), (x) => {
      figPath(x, cx - h * 0.01, foot - h * 0.004, h * 1.01, wf * 1.05)
      x.fill()
    })
  }
  soft(ctx, h * 0.024 + U * 0.003, c, (x) => {
    figPath(x, cx, foot, h, wf)
    x.fill()
  })
}

let GRAIN: HTMLCanvasElement | null = null
function grainTile(): HTMLCanvasElement {
  if (GRAIN) return GRAIN
  const c = document.createElement("canvas")
  c.width = c.height = 160
  const x = c.getContext("2d")
  if (x) {
    const d = x.createImageData(160, 160)
    const r = rng(7)
    for (let i = 0; i < d.data.length; i += 4) {
      const v = 90 + r() * 80
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v
      d.data[i + 3] = 255
    }
    x.putImageData(d, 0, 0)
  }
  GRAIN = c
  return c
}

/**
 * Paint a scene. variant: "" everything, "bare" without figures and sun (they are drawn live),
 * "void" also without light panels, "cold" everything graded to a blue monochrome.
 */
function paint(ctx: CanvasRenderingContext2D, W: number, H: number, s: Scene, variant: string) {
  const U = Math.min(H, W * 1.25)
  const hy = s.horizon * H
  ctx.save()
  ctx.globalCompositeOperation = "source-over"
  let g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, s.top)
  g.addColorStop(s.horizon, s.mid)
  g.addColorStop(1, s.bot)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)

  if (s.floor) {
    g = ctx.createLinearGradient(0, hy - U * 0.05, 0, H)
    g.addColorStop(0, rgba(s.floor, 0))
    g.addColorStop(0.18, rgba(s.floor, 0.85))
    g.addColorStop(1, rgba(s.floor, 1))
    ctx.fillStyle = g
    ctx.fillRect(0, hy - U * 0.05, W, H - hy + U * 0.05)
  }

  if (s.column) {
    const cw = s.column.w * W
    const cx = s.column.x * W
    ctx.globalCompositeOperation = "screen"
    soft(ctx, U * 0.12, rgba(s.column.c, 0.55), (x) => x.fillRect(cx - cw / 2, -U * 0.2, cw, H * 1.4))
    soft(ctx, U * 0.05, rgba(mixHex(s.column.c, "#ffffff", 0.35), 0.45), (x) => x.fillRect(cx - cw * 0.22, -U * 0.2, cw * 0.44, H * 1.4))
    ctx.globalCompositeOperation = "source-over"
  }

  if (variant !== "void") {
    for (const p of s.panels || []) {
      const pw = p.w * U
      const ph = p.h * U
      const px = p.x * W - pw / 2
      const py = p.y * H - ph / 2
      ctx.globalCompositeOperation = "screen"
      const rad = Math.max(pw, ph) * 1.9
      const rg = ctx.createRadialGradient(p.x * W, p.y * H, 0, p.x * W, p.y * H, rad)
      rg.addColorStop(0, rgba(p.c, 0.55 * p.g))
      rg.addColorStop(0.45, rgba(p.c, 0.18 * p.g))
      rg.addColorStop(1, rgba(p.c, 0))
      ctx.fillStyle = rg
      ctx.fillRect(p.x * W - rad, p.y * H - rad, rad * 2, rad * 2)
      ctx.globalCompositeOperation = "source-over"
      soft(ctx, U * 0.022, rgba(p.c, Math.min(1, 0.9 * p.g + 0.1)), (x) => x.fillRect(px, py, pw, ph))
      ctx.globalCompositeOperation = "screen"
      soft(ctx, U * 0.03, rgba("#ffc2a0", 0.55 * p.g), (x) => x.fillRect(px + pw * 0.22, py + ph * 0.12, pw * 0.56, ph * 0.76))
      if (p.refl) {
        soft(ctx, U * 0.05, rgba(p.c, 0.45 * p.refl), (x) => x.fillRect(px, py + ph + U * 0.01, pw, ph * 0.55))
      }
      ctx.globalCompositeOperation = "source-over"
    }
  }

  if (s.sun && variant !== "bare" && variant !== "void") paintSun(ctx, W, H, s.sun.x * W, s.sun.y * H, s.sun.r * U, s.sun.c, s.sun.streak, hy)

  if (s.portrait) paintPortrait(ctx, W, H, s.portrait)

  if (variant !== "bare" && variant !== "void") {
    for (const f of s.figs || []) {
      const hp = f.h * U
      drawSprite(ctx, figSprite(hp, f.c || "#060a1c", s.rim, f.w || 1, s.haze || s.mid, figHaze(f.h)), f.x * W, f.f * H, hp)
    }
  }

  if (s.haze && s.hazeA) {
    g = ctx.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, rgba(s.haze, s.hazeA * 0.4))
    g.addColorStop(s.horizon, rgba(s.haze, s.hazeA))
    g.addColorStop(1, rgba(s.haze, s.hazeA * 0.25))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }

  if (s.smear) smearH(ctx, W, H, s.smear * U * 0.035)

  if (s.vig) {
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.62)
    vg.addColorStop(0, "rgba(4,6,18,0)")
    vg.addColorStop(1, "rgba(4,6,18," + s.vig + ")")
    ctx.fillStyle = vg
    ctx.fillRect(0, 0, W, H)
  }

  if (variant === "cold") {
    ctx.globalCompositeOperation = "color"
    ctx.fillStyle = "#2a4fc0"
    ctx.fillRect(0, 0, W, H)
    ctx.globalCompositeOperation = "soft-light"
    ctx.fillStyle = "rgba(225,228,236,.35)"
    ctx.fillRect(0, 0, W, H)
    ctx.globalCompositeOperation = "source-over"
  }

  addGrain(ctx, W, H, s.grain || 0.14)
  ctx.restore()
}

function addGrain(ctx: CanvasRenderingContext2D, W: number, H: number, a: number) {
  const pat = ctx.createPattern(grainTile(), "repeat")
  if (!pat) return
  ctx.save()
  ctx.globalCompositeOperation = "overlay"
  ctx.globalAlpha = a
  ctx.fillStyle = pat
  ctx.fillRect(0, 0, W, H)
  ctx.restore()
}

/** Horizontal motion blur: the canvas drawn over itself, shifted, at low alpha. */
function smearH(ctx: CanvasRenderingContext2D, W: number, H: number, d: number) {
  if (d < 1) return
  const t = document.createElement("canvas")
  t.width = W
  t.height = H
  const x = t.getContext("2d")
  if (!x) return
  x.drawImage(ctx.canvas, 0, 0)
  ctx.save()
  const n = 6
  for (let i = 1; i <= n; i++) {
    ctx.globalAlpha = 0.2
    ctx.drawImage(t, (d * i) / n, 0)
    ctx.drawImage(t, (-d * i) / n, 0)
  }
  ctx.restore()
}

function paintSun(ctx: CanvasRenderingContext2D, W: number, H: number, sx: number, sy: number, r: number, c: string, streak: number, hy: number) {
  ctx.save()
  ctx.globalCompositeOperation = "screen"
  const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 4)
  rg.addColorStop(0, rgba(c, 0.6))
  rg.addColorStop(0.3, rgba(c, 0.2))
  rg.addColorStop(1, rgba(c, 0))
  ctx.fillStyle = rg
  ctx.fillRect(sx - r * 4, sy - r * 4, r * 8, r * 8)
  ctx.globalCompositeOperation = "source-over"
  ctx.save()
  if (sy + r > hy && streak) {
    ctx.beginPath()
    ctx.rect(0, 0, W, hy + r * 0.08)
    ctx.clip()
  }
  soft(ctx, r * 0.28, c, (x) => {
    x.beginPath()
    x.arc(sx, sy, r, 0, Math.PI * 2)
    x.fill()
  })
  ctx.globalCompositeOperation = "screen"
  soft(ctx, r * 0.5, rgba("#ffd6b0", 0.45), (x) => {
    x.beginPath()
    x.arc(sx - r * 0.1, sy - r * 0.1, r * 0.55, 0, Math.PI * 2)
    x.fill()
  })
  ctx.restore()
  if (streak) {
    const rnd = rng(Math.round(sx + sy))
    ctx.globalCompositeOperation = "screen"
    for (let i = 0; i < 12; i++) {
      const yy = sy + (rnd() - 0.5) * r * 1.6
      const len = r * (2 + rnd() * 4)
      soft(ctx, r * 0.2, rgba(c, 0.12 + rnd() * 0.12), (x) => {
        x.beginPath()
        x.ellipse(sx + (rnd() - 0.5) * r, yy, len, r * 0.05 + rnd() * r * 0.05, 0, 0, Math.PI * 2)
        x.fill()
      })
    }
    for (let i = 0; i < 14; i++) {
      const yy = hy + r * 0.2 + i * r * 0.22
      if (yy > H) break
      const a = 0.4 * (1 - i / 14)
      soft(ctx, r * 0.12, rgba(c, a), (x) => {
        x.beginPath()
        x.ellipse(sx + Math.sin(i * 2.1) * r * 0.2, yy, r * (0.9 - i * 0.03), r * 0.05, 0, 0, Math.PI * 2)
        x.fill()
      })
    }
  }
  ctx.restore()
}

function paintPortrait(ctx: CanvasRenderingContext2D, W: number, H: number, p: { skin: string; hair: string; coat: string; x: number }) {
  const U = H
  const cx = p.x * W
  const r = rng(11)
  soft(ctx, U * 0.03, p.coat, (x) => {
    x.beginPath()
    x.ellipse(cx, H * 1.08, U * 0.36, U * 0.36, 0, 0, Math.PI * 2)
    x.fill()
  })
  soft(ctx, U * 0.06, rgba(mixHex(p.coat, "#000000", 0.4), 0.6), (x) => {
    x.beginPath()
    x.ellipse(cx + U * 0.12, H * 1.02, U * 0.16, U * 0.3, 0, 0, Math.PI * 2)
    x.fill()
  })
  soft(ctx, U * 0.03, mixHex(p.skin, "#000000", 0.25), (x) => x.fillRect(cx - U * 0.05, H * 0.56, U * 0.1, U * 0.18))
  soft(ctx, U * 0.04, p.hair, (x) => {
    x.beginPath()
    x.ellipse(cx + U * 0.035, H * 0.43, U * 0.19, U * 0.27, 0.12, 0, Math.PI * 2)
    x.ellipse(cx + U * 0.09, H * 0.6, U * 0.12, U * 0.2, 0.2, 0, Math.PI * 2)
    x.fill()
  })
  soft(ctx, U * 0.025, p.skin, (x) => {
    x.beginPath()
    x.ellipse(cx - U * 0.04, H * 0.46, U * 0.1, U * 0.145, -0.08, 0, Math.PI * 2)
    x.fill()
  })
  soft(ctx, U * 0.03, rgba(mixHex(p.skin, "#4a1a14", 0.55), 0.7), (x) => {
    x.beginPath()
    x.ellipse(cx + U * 0.06, H * 0.46, U * 0.05, U * 0.13, -0.08, 0, Math.PI * 2)
    x.fill()
  })
  soft(ctx, U * 0.03, rgba("#3a1410", 0.28), (x) => {
    x.beginPath()
    x.ellipse(cx - U * 0.075, H * 0.425, U * 0.025, U * 0.014, 0, 0, Math.PI * 2)
    x.ellipse(cx - U * 0.005, H * 0.425, U * 0.022, U * 0.013, 0, 0, Math.PI * 2)
    x.fill()
  })
  soft(ctx, U * 0.01, rgba("#9a2a24", 0.7), (x) => {
    x.beginPath()
    x.ellipse(cx - U * 0.025, H * 0.53, U * 0.028, U * 0.01, 0, 0, Math.PI * 2)
    x.fill()
  })
  for (let i = 0; i < 16; i++) {
    const y0 = H * (0.24 + r() * 0.26)
    const x0 = cx + U * (0.1 + r() * 0.08)
    soft(ctx, U * 0.012, rgba(p.hair, 0.8), (x) => {
      x.lineWidth = U * (0.008 + r() * 0.014)
      x.beginPath()
      x.moveTo(x0, y0)
      x.bezierCurveTo(x0 + U * 0.12, y0 - U * 0.05, x0 + U * 0.22, y0 + U * (r() * 0.2 - 0.05), x0 + U * (0.25 + r() * 0.12), y0 + U * (r() * 0.3 - 0.05))
      x.stroke()
    })
  }
}

/* ------------------------------------------------------------------------------------------------ */
/* Plates: photographs that carry everything still in a scene. Code draws only what moves over them  */
/* (figures, sun, light). Until a plate has decoded, or if it never does, the painted scene stands in. */
/* A plate is used only from first paint: a canvas never swaps painted for photo while on screen.     */
/* ------------------------------------------------------------------------------------------------ */

const PLATE_BASE = "https://kedhar-components.pages.dev/afterimage-folio-template/"
/** Scene key (or key-variant) to file, and what the photo already shows of the scene's live parts. */
const PLATES: Record<string, { f: string; figs: boolean; sun: boolean }> = {
  hero: { f: "hero.webp", figs: false, sun: false },
  mist: { f: "mist.webp", figs: false, sun: false },
  door: { f: "door.webp", figs: true, sun: false },
  fire: { f: "fire.webp", figs: true, sun: true },
  glance: { f: "glance.webp", figs: true, sun: false },
  gallery: { f: "gallery.webp", figs: true, sun: false },
  drift: { f: "drift.webp", figs: true, sun: false },
  redroom: { f: "redroom.webp", figs: true, sun: false },
  bloom: { f: "bloom.webp", figs: true, sun: true },
  column: { f: "column.webp", figs: false, sun: false },
  portrait: { f: "portrait.webp", figs: true, sun: false },
  sea: { f: "sea.webp", figs: false, sun: false },
  hall: { f: "hall.webp", figs: true, sun: false },
}
const PHOTOS = new Map<string, HTMLImageElement>()
/** The red door's centre in the hero photograph, as fractions of the photo. */
const HERO_DOOR = { x: 0.28, y: 0.43 }
/** The horizon line in the sea photograph. */
const SEA_HZ = 0.572
const PLATE_OFF = new Set<string>()
const plateSubs = new Set<() => void>()
let platesFrom = ""

function startPlates(base: string) {
  if (typeof window === "undefined" || platesFrom === base) return
  platesFrom = base
  for (const k of Object.keys(PLATES)) {
    const img = new Image()
    img.decoding = "async"
    img.src = base + PLATES[k].f
    img
      .decode()
      .then(() => {
        if (PLATE_OFF.has(k)) return
        PHOTOS.set(k, img)
        for (const key of Array.from(CACHE.keys())) if (key.split("|")[0] === k.split("-")[0]) CACHE.delete(key)
        plateSubs.forEach((f) => f())
      })
      .catch(() => PLATE_OFF.add(k))
  }
}

/** Freeze a plate's source as it is now: if the photo is not in yet, this load keeps the painted scene. */
function lockPlate(k: string) {
  if (!PHOTOS.has(k)) PLATE_OFF.add(k)
}

/** Every plate has either decoded or failed. */
function platesSettled(): boolean {
  return Object.keys(PLATES).every((k) => PHOTOS.has(k) || PLATE_OFF.has(k))
}

/** Fix every scene's source for this load before the page shows, so no picture swaps on screen. */
function lockAllPlates() {
  for (const k of Object.keys(PLATES)) lockPlate(k)
}

function usePlates(): number {
  const [v, setV] = React.useState(0)
  React.useEffect(() => {
    const f = () => setV((n) => n + 1)
    plateSubs.add(f)
    return () => {
      plateSubs.delete(f)
    }
  }, [])
  return v
}

/** Cover-fit an image into W x H, centred. Returns the mapping so overlays can find photo positions. */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, W: number, H: number) {
  const k = Math.max(W / img.naturalWidth, H / img.naturalHeight)
  const dw = img.naturalWidth * k
  const dh = img.naturalHeight * k
  ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh)
}

/** A point given as fractions of a plate photo, as fractions of a W x H frame the plate covers. */
function plateAt(key: string, fx: number, fy: number, W: number, H: number): { x: number; y: number } {
  const img = PHOTOS.get(key)
  if (!img) return { x: fx, y: fy }
  const k = Math.max(W / img.naturalWidth, H / img.naturalHeight)
  const dw = img.naturalWidth * k
  const dh = img.naturalHeight * k
  return { x: ((W - dw) / 2 + fx * dw) / W, y: ((H - dh) / 2 + fy * dh) / H }
}

function paintPlate(ctx: CanvasRenderingContext2D, W: number, H: number, s: Scene, variant: string, img: HTMLImageElement, has: { figs: boolean; sun: boolean }) {
  const U = Math.min(H, W * 1.25)
  ctx.save()
  drawCover(ctx, img, W, H)
  if (s.sun && !has.sun && variant !== "bare" && variant !== "void") paintSun(ctx, W, H, s.sun.x * W, s.sun.y * H, s.sun.r * U, s.sun.c, s.sun.streak, s.horizon * H)
  if (!has.figs && variant !== "bare" && variant !== "void") {
    for (const f of s.figs || []) {
      const hp = f.h * U
      drawSprite(ctx, figSprite(hp, f.c || "#060a1c", s.rim, f.w || 1, s.haze || s.mid, figHaze(f.h)), f.x * W, f.f * H, hp)
    }
  }
  if (variant === "cold") {
    ctx.globalCompositeOperation = "color"
    ctx.fillStyle = "#2a4fc0"
    ctx.fillRect(0, 0, W, H)
    ctx.globalCompositeOperation = "soft-light"
    ctx.fillStyle = "rgba(225,228,236,.35)"
    ctx.fillRect(0, 0, W, H)
    ctx.globalCompositeOperation = "source-over"
  }
  addGrain(ctx, W, H, 0.06)
  ctx.restore()
}

/** The sea's horizon as a fraction of a W x H frame showing it. */
function seaHz(W: number, H: number): number {
  return PHOTOS.has("sea") ? plateAt("sea", 0.5, SEA_HZ, W, H).y : SCENES.sea.horizon
}

/** Where the hero's red door glows, as fractions of a W x H frame showing the hero scene. */
function heroPanel(W: number, H: number): { x: number; y: number } {
  if (PHOTOS.has("hero")) return plateAt("hero", HERO_DOOR.x, HERO_DOOR.y, W, H)
  const P = (SCENES.hero.panels as Panel[])[0]
  return { x: P.x, y: P.y }
}

const CACHE = new Map<string, HTMLCanvasElement>()

/** The scene painted at W x H device pixels, cached. */
function bitmap(key: string, W: number, H: number, variant: string): HTMLCanvasElement {
  const k = key + "|" + W + "x" + H + "|" + variant
  const hit = CACHE.get(k)
  if (hit) return hit
  if (CACHE.size > 60) CACHE.clear()
  const c = document.createElement("canvas")
  c.width = Math.max(1, W)
  c.height = Math.max(1, H)
  const ctx = c.getContext("2d")
  const pk = variant === "void" ? key + "-void" : key
  const img = PHOTOS.get(pk)
  if (ctx && img) paintPlate(ctx, c.width, c.height, SCENES[key], variant, img, PLATES[pk])
  else if (ctx) paint(ctx, c.width, c.height, SCENES[key], variant)
  CACHE.set(k, c)
  return c
}

/** A standing figure, pre-blurred, for scenes where people move. Feet at the bottom centre of the sprite. */
function figSprite(hpx: number, c: string, rim: string | undefined, wf = 1, haze = "", hazeA = 0): HTMLCanvasElement {
  const k = "fig|" + Math.round(hpx) + "|" + c + "|" + (rim || "") + "|" + wf + "|" + haze + hazeA.toFixed(2)
  const hit = CACHE.get(k)
  if (hit) return hit
  const pad = hpx * 0.3
  const cv = document.createElement("canvas")
  cv.width = Math.max(2, Math.round(hpx * 0.5 * wf + pad * 2))
  cv.height = Math.max(2, Math.round(hpx + pad * 1.2))
  const x = cv.getContext("2d")
  if (x) {
    drawFig(x, cv.width / 2, hpx + pad * 0.6, hpx, wf, c, rim, hpx)
    if (haze && hazeA > 0) {
      // air between us and the figure: more of the room's haze towards the floor
      x.globalCompositeOperation = "source-atop"
      const g = x.createLinearGradient(0, pad * 0.6, 0, hpx + pad * 0.6)
      g.addColorStop(0, rgba(haze, hazeA * 0.45))
      g.addColorStop(0.55, rgba(haze, hazeA * 0.7))
      g.addColorStop(1, rgba(haze, hazeA))
      x.fillStyle = g
      x.fillRect(0, 0, cv.width, cv.height)
    }
  }
  CACHE.set(k, cv)
  return cv
}

/** Farther (smaller) figures sit behind more air. */
function figHaze(h: number): number {
  return clamp(0.16 + (0.62 - h) * 0.55, 0.12, 0.42)
}

function drawSprite(ctx: CanvasRenderingContext2D, sp: HTMLCanvasElement, cx: number, foot: number, hpx: number) {
  const pad = hpx * 0.3
  ctx.drawImage(sp, cx - sp.width / 2, foot - hpx - pad * 0.6)
}

/** A light panel with its glow, pre-blurred, centred on its sprite. */
function panelSprite(pw: number, ph: number, c: string): HTMLCanvasElement {
  const k = "panel|" + Math.round(pw) + "x" + Math.round(ph) + "|" + c
  const hit = CACHE.get(k)
  if (hit) return hit
  const rad = Math.max(pw, ph) * 1.9
  const cv = document.createElement("canvas")
  cv.width = Math.max(2, Math.round(rad * 2))
  cv.height = Math.max(2, Math.round(rad * 2))
  const x = cv.getContext("2d")
  if (x) {
    const m = cv.width / 2
    const rg = x.createRadialGradient(m, m, 0, m, m, rad)
    rg.addColorStop(0, rgba(c, 0.55))
    rg.addColorStop(0.45, rgba(c, 0.18))
    rg.addColorStop(1, rgba(c, 0))
    x.fillStyle = rg
    x.fillRect(0, 0, cv.width, cv.height)
    soft(x, ph * 0.05, c, (y) => y.fillRect(m - pw / 2, m - ph / 2, pw, ph))
    x.globalCompositeOperation = "screen"
    soft(x, ph * 0.06, rgba("#ffc2a0", 0.55), (y) => y.fillRect(m - pw * 0.28, m - ph * 0.38, pw * 0.56, ph * 0.76))
  }
  CACHE.set(k, cv)
  return cv
}

function sunSprite(r: number, c: string): HTMLCanvasElement {
  const k = "sun|" + Math.round(r) + "|" + c
  const hit = CACHE.get(k)
  if (hit) return hit
  const cv = document.createElement("canvas")
  cv.width = cv.height = Math.max(2, Math.round(r * 8))
  const x = cv.getContext("2d")
  if (x) paintSun(x, cv.width, cv.height, cv.width / 2, cv.height / 2, r, c, 0, cv.height * 4)
  CACHE.set(k, cv)
  return cv
}

/* ------------------------------------------------------------------------------------------------ */
/* Hooks                                                                                            */
/* ------------------------------------------------------------------------------------------------ */

function useSize(ref: React.RefObject<HTMLElement | null>): { w: number; h: number } {
  const [s, setS] = React.useState({ w: 0, h: 0 })
  useIso(() => {
    const el = ref.current
    if (!el) return
    const read = () => {
      const r = el.getBoundingClientRect()
      const w = Math.round(r.width)
      const h = Math.round(r.height)
      setS((o) => (o.w === w && o.h === h ? o : { w, h }))
    }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return s
}

/** Run tick on every frame while el is on screen. */
function useLoop(ref: React.RefObject<HTMLElement | null>, tick: (dt: number, now: number) => void, enabled = true) {
  const t = React.useRef(tick)
  t.current = tick
  React.useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    let raf = 0
    let on = false
    let last = 0
    const loop = (now: number) => {
      const dt = clamp((now - last) / 1000, 0, 0.05)
      last = now
      t.current(dt, now)
      if (on) raf = requestAnimationFrame(loop)
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !on) {
          on = true
          last = performance.now()
          raf = requestAnimationFrame(loop)
        } else if (!e.isIntersecting && on) {
          on = false
          cancelAnimationFrame(raf)
        }
      },
      { rootMargin: "120px" },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      on = false
      cancelAnimationFrame(raf)
    }
  }, [ref, enabled])
}

function dpr(): number {
  return typeof window === "undefined" ? 1 : Math.min(2, window.devicePixelRatio || 1)
}

function sizeCanvas(c: HTMLCanvasElement, w: number, h: number): { W: number; H: number; d: number } {
  const d = dpr()
  const W = Math.max(1, Math.round(w * d))
  const H = Math.max(1, Math.round(h * d))
  if (c.width !== W || c.height !== H) {
    c.width = W
    c.height = H
  }
  return { W, H, d }
}

/** True once el has come near the screen: pictures paint lazily, so the first load stays light. */
function useNear(ref: React.RefObject<HTMLElement | null>): boolean {
  const [near, setNear] = React.useState(false)
  React.useEffect(() => {
    const el = ref.current
    if (!el || near) return
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "400px" })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, near])
  return near
}

/** A still scene that fills its box. */
function SceneCanvas(props: { scene: string; variant?: string; className?: string; label: string }) {
  const box = React.useRef(null as HTMLDivElement | null)
  const cv = React.useRef(null as HTMLCanvasElement | null)
  const { w, h } = useSize(box)
  const near = useNear(box)
  // plates only arrive while the preloader still covers the page; after that the set is locked
  const plates = usePlates()
  React.useEffect(() => {
    const c = cv.current
    if (!c || w < 2 || h < 2 || !near) return
    const { W, H } = sizeCanvas(c, w, h)
    const x = c.getContext("2d")
    if (x) x.drawImage(bitmap(props.scene, W, H, props.variant || ""), 0, 0)
  }, [w, h, near, props.scene, props.variant, plates])
  return (
    <div ref={box} className={"af-pic " + (props.className || "")} role="img" aria-label={props.label}>
      <canvas ref={cv} className="af-cv" />
    </div>
  )
}

/* ------------------------------------------------------------------------------------------------ */
/* Copy                                                                                             */
/* ------------------------------------------------------------------------------------------------ */

const CAL_ROWS = [
  { s: 0.2, e: 2.4, t: "Project 01", d: "Afterimage design system", k: "Identity + motion", c: "Client 1", key: "door" },
  { s: 1.6, e: 4.6, t: "Project 02", d: "Red hour campaign site", k: "Web + film", c: "Client 2", key: "fire" },
  { s: 4.2, e: 6.4, t: "Light studies", d: "Seven studies of light", k: "Research", c: "Self", key: "drift" },
  { s: 6.1, e: 8.7, t: "Project 01", d: "Gallery wayfinding", k: "Spatial UI", c: "Client 3", key: "gallery" },
  { s: 8.4, e: 10.6, t: "Project 02", d: "Screening room app", k: "Product", c: "Client 1", key: "hall" },
  { s: 10.2, e: 12, t: "Open", d: "Your project here", k: "Booking now", c: "You", key: "sea" },
]

const FILMS = [
  { key: "door", t: "Door left open", d: 12 },
  { key: "sea", t: "Low sun", d: 12 },
  { key: "hall", t: "The audience", d: 12 },
  { key: "mist", t: "Walking out", d: 12 },
]

const CJK_TEXT = "殘像螢幕熄滅之後留下的光簡介光的習作年表肖像放映室地平線門檻聯絡設計師工程我不保存影像只保存曾經在場的光停在記憶的邊緣"

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter+Tight:wght@300;400;500;600&display=swap"
const CJK_HREF = "https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@400;600&display=swap&text=" + encodeURIComponent(CJK_TEXT)
const SERIF = "'Instrument Serif', 'Times New Roman', serif"

type Theme = "paper" | "night" | "ember"
const THEMES: Record<Theme, { paper: string; ink: string; red: string; text: string; soft: string; line: string; card: string; label: string }> = {
  paper: { paper: "#d9d5cc", ink: "#1f47b5", red: "#dc3726", text: "#1a2140", soft: "#5a6178", line: "rgba(31,71,181,.28)", card: "#0a3fb0", label: "Paper" },
  night: { paper: "#0c1330", ink: "#8aa6ff", red: "#ff4a33", text: "#dcd8cf", soft: "#9aa2bd", line: "rgba(138,166,255,.26)", card: "#1d3fae", label: "Night" },
  ember: { paper: "#ddd6cb", ink: "#c3301f", red: "#1f47b5", text: "#2a1612", soft: "#6e5a52", line: "rgba(195,48,31,.28)", card: "#b52a1a", label: "Ember" },
}

/* ------------------------------------------------------------------------------------------------ */
/* Root                                                                                             */
/* ------------------------------------------------------------------------------------------------ */

export interface AfterimageFolioTemplateProps {
  /** A definite height: the page scrolls inside it. Default 100svh. */
  height?: string
  /** Name on the wordmark and in the copy. */
  name?: string
  /** Where "Start a project" and the copy button point. */
  email?: string
  /** Folder the photographic plates load from (hero.webp, mist.webp, ...). Default: the demo's CDN. */
  imageBase?: string
  /** Load the display and CJK fonts from Google Fonts. Default true. */
  loadFonts?: boolean
  className?: string
}

const NAV = [
  { id: "studies", label: "Studies" },
  { id: "calendar", label: "Calendar" },
  { id: "profile", label: "Profile" },
  { id: "screenings", label: "Screenings" },
  { id: "contact", label: "Contact" },
]

export function AfterimageFolioTemplate(props: AfterimageFolioTemplateProps) {
  const height = props.height ?? "100svh"
  const name = props.name ?? "Kedhareswer"
  const email = props.email ?? "hello@kedhareswer.com"
  const base = props.imageBase ?? PLATE_BASE
  const root = React.useRef(null as HTMLDivElement | null)
  const scroller = React.useRef(null as HTMLDivElement | null)
  const heroPic = React.useRef(null as HTMLDivElement | null)
  const [theme, setTheme] = React.useState("paper" as Theme)
  const [phase, setPhase] = React.useState("load" as "load" | "morph" | "done")
  const [reduced, setReduced] = React.useState(false)
  const [active, setActive] = React.useState("")
  const [menu, setMenu] = React.useState(false)
  const [vh, setVh] = React.useState(800)
  const [short, setShort] = React.useState(false)
  const menuBtn = React.useRef(null as HTMLButtonElement | null)
  const menuPanel = React.useRef(null as HTMLDivElement | null)
  const pal = THEMES[theme]

  useIso(() => {
    setReduced(prefersReduced())
  }, [])

  React.useEffect(() => {
    if (props.loadFonts === false || typeof document === "undefined") return
    for (const [id, href] of [
      ["af-font-latin", FONT_HREF],
      ["af-font-cjk", CJK_HREF],
    ]) {
      if (document.getElementById(id)) continue
      const l = document.createElement("link")
      l.id = id
      l.rel = "stylesheet"
      l.href = href
      document.head.appendChild(l)
    }
  }, [props.loadFonts])

  useIso(() => {
    const el = root.current
    if (!el) return
    const read = () => {
      const r = el.getBoundingClientRect()
      setVh(Math.round(r.height))
      setShort(r.height <= 520 && r.width >= 560)
    }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // current section for the nav marker
  React.useEffect(() => {
    const sc = scroller.current
    if (!sc) return
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting) setActive(e.target.id)
      },
      { root: sc, rootMargin: "-45% 0px -50% 0px" },
    )
    for (const n of NAV) {
      const s = sc.querySelector("#af-" + n.id)
      if (s) io.observe(s)
    }
    return () => io.disconnect()
  }, [])

  const go = (id: string) => {
    const sc = scroller.current
    const el = sc && (sc.querySelector("#af-" + id) as HTMLElement | null)
    if (!sc || !el) return
    const top = el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 64
    sc.scrollTo({ top, behavior: reduced ? "auto" : "smooth" })
  }

  // menu dialog: Escape closes, focus goes in and comes back
  React.useEffect(() => {
    if (!menu) return
    const first = menuPanel.current && (menuPanel.current.querySelector("button") as HTMLButtonElement | null)
    if (first) first.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false)
        if (menuBtn.current) menuBtn.current.focus({ preventScroll: true })
      }
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [menu])

  const style = {
    height,
    "--af-paper": pal.paper,
    "--af-ink": pal.ink,
    "--af-red": pal.red,
    "--af-text": pal.text,
    "--af-soft": pal.soft,
    "--af-line": pal.line,
    "--af-card": pal.card,
    "--af-vh": vh + "px",
  } as React.CSSProperties

  return (
    <div
      ref={root}
      className={"af-root" + (phase !== "load" ? " af-in" : "") + (reduced ? " af-still" : "") + (short ? " af-short" : "") + (props.className ? " " + props.className : "")}
      style={style}
      data-theme={theme}
    >
      <style>{CSS}</style>
      <header className="af-nav">
        <button type="button" className="af-logo" onClick={() => go("studies")} aria-label={name + ", back to the start"}>
          <span className="af-logo-k">K</span>
          <span className="af-logo-t">{name}</span>
        </button>
        <nav className="af-links" aria-label="Sections">
          {NAV.map((n) => (
            <button key={n.id} type="button" className="af-link" aria-current={active === "af-" + n.id ? "true" : undefined} onClick={() => go(n.id)}>
              {n.label}
            </button>
          ))}
        </nav>
        <div className="af-dots" role="group" aria-label="Page colour">
          {(Object.keys(THEMES) as Theme[]).map((t) => (
            <button key={t} type="button" className={"af-dot af-dot-" + t} aria-pressed={theme === t} aria-label={THEMES[t].label + " colour"} onClick={() => setTheme(t)} />
          ))}
        </div>
        <button ref={menuBtn} type="button" className="af-menu-btn" aria-expanded={menu} aria-controls="af-menu" onClick={() => setMenu((m) => !m)}>
          {menu ? "Close" : "Menu"}
        </button>
      </header>
      {menu ? (
        <div id="af-menu" ref={menuPanel} className="af-menu" role="dialog" aria-label="Sections">
          {NAV.map((n, i) => (
            <button
              key={n.id}
              type="button"
              className="af-menu-link"
              onClick={() => {
                setMenu(false)
                go(n.id)
                if (menuBtn.current) menuBtn.current.focus({ preventScroll: true })
              }}
            >
              <span className="af-menu-n">0{i + 1}</span>
              {n.label}
            </button>
          ))}
        </div>
      ) : null}

      <div ref={scroller} className="af-scroll" style={{ overflowY: phase === "done" ? "auto" : "hidden" }}>
        <Hero heroPic={heroPic} phase={phase} reduced={reduced} name={name} email={email} />
        <Studies reduced={reduced} />
        <Calendar reduced={reduced} />
        <Statement scroller={scroller} reduced={reduced} />
        <Profile reduced={reduced} name={name} />
        <Screenings reduced={reduced} />
        <Horizon reduced={reduced} />
        <Threshold scroller={scroller} reduced={reduced} />
        <Footer name={name} email={email} pal={pal} reduced={reduced} theme={theme} setTheme={setTheme} onTop={() => scroller.current && scroller.current.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })} />
      </div>

      {phase !== "done" ? <Preloader root={root} heroPic={heroPic} reduced={reduced} base={base} onMorph={() => setPhase("morph")} onDone={() => setPhase("done")} /> : null}
    </div>
  )
}

export default AfterimageFolioTemplate

/* ------------------------------------------------------------------------------------------------ */
/* Preloader: the hero room fills the screen, its red panel charges, then the room becomes the hero picture. */
/* ------------------------------------------------------------------------------------------------ */

function Preloader(props: { root: React.RefObject<HTMLDivElement | null>; heroPic: React.RefObject<HTMLDivElement | null>; reduced: boolean; base: string; onMorph: () => void; onDone: () => void }) {
  const layer = React.useRef(null as HTMLDivElement | null)
  const wrap = React.useRef(null as HTMLDivElement | null)
  const cv = React.useRef(null as HTMLCanvasElement | null)
  const glow = React.useRef(null as HTMLDivElement | null)
  const count = React.useRef(null as HTMLSpanElement | null)
  const meta = React.useRef(null as HTMLDivElement | null)
  const skipRef = React.useRef(() => {})
  const cb = React.useRef(props)
  cb.current = props

  useIso(() => {
    const w = wrap.current
    const c = cv.current
    const ly = layer.current
    // a child's layout effect runs before the parent's ref is attached (production builds run it once),
    // so find the root and the hero picture from the layer itself
    const rootEl = props.root.current || (ly ? (ly.closest(".af-root") as HTMLDivElement | null) : null)
    const pic = props.heroPic.current || (rootEl ? (rootEl.querySelector(".af-hero-pic") as HTMLDivElement | null) : null)
    if (!rootEl || !pic || !w || !c || !ly) return
    startPlates(props.base)
    let from = ""
    let pw = 0
    let ph = 0
    // place the room over the hero picture, scaled up to cover the frame; run again just before the morph,
    // because the headline refits when its face loads and moves the picture
    const place = () => {
      const rr = rootEl.getBoundingClientRect()
      const pr = pic.getBoundingClientRect()
      const x = pr.left - rr.left
      const y = pr.top - rr.top
      const cov = coverFrom(x, y, pr.width, pr.height, rr.width, rr.height)
      w.style.left = x + "px"
      w.style.top = y + "px"
      w.style.width = pr.width + "px"
      w.style.height = pr.height + "px"
      from = "translate(" + cov.tx + "px," + cov.ty + "px) scale(" + cov.k + ")"
      w.style.transform = from
      if (glow.current) {
        const P = heroPanel(pr.width, pr.height)
        glow.current.style.left = P.x * 100 + "%"
        glow.current.style.top = P.y * 100 + "%"
      }
      if (Math.abs(pr.width - pw) > 0.5 || Math.abs(pr.height - ph) > 0.5) {
        pw = pr.width
        ph = pr.height
        const s = Math.min(cov.k * dpr(), 2600 / Math.max(1, pr.width))
        c.width = Math.max(1, Math.round(pr.width * s))
        c.height = Math.max(1, Math.round(pr.height * s))
        const ctx = c.getContext("2d")
        if (ctx) ctx.drawImage(bitmap("hero", c.width, c.height, "bare"), 0, 0)
      }
    }
    place()

    let raf = 0
    let dead = false
    let anim: Animation | null = null
    const timers: number[] = []
    const finish = () => {
      if (dead) return
      dead = true
      const f = ly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease", fill: "forwards" })
      f.onfinish = () => cb.current.onDone()
    }
    const morph = (ms: number) => {
      cancelAnimationFrame(raf)
      place()
      lockAllPlates()
      cb.current.onMorph()
      if (meta.current) meta.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: Math.min(300, ms / 2), easing: "ease", fill: "forwards" })
      if (glow.current) glow.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms * 0.8, easing: OUT, fill: "forwards" })
      anim = w.animate([{ transform: from }, { transform: "translate(0px,0px) scale(1)" }], { duration: ms, easing: INOUT, fill: "forwards" })
      anim.onfinish = finish
    }

    if (props.reduced) {
      lockPlate("hero")
      pw = 0
      place()
      if (glow.current) glow.current.style.opacity = "1"
      if (count.current) count.current.textContent = "100"
      cb.current.onMorph()
      w.style.transform = "none"
      const r0 = performance.now()
      const reveal = () => {
        if (dead) return
        if (!platesSettled() && performance.now() - r0 < 2500) {
          timers.push(window.setTimeout(reveal, 100))
          return
        }
        lockAllPlates()
        const f = ly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "ease", fill: "forwards" })
        f.onfinish = () => cb.current.onDone()
        dead = true
      }
      timers.push(window.setTimeout(reveal, 700))
      // under reduced motion the still is the hero picture itself, at its own place
      skipRef.current = () => {
        if (dead) return
        dead = true
        lockAllPlates()
        cb.current.onDone()
      }
      return () => {
        timers.forEach(clearTimeout)
      }
    }

    c.style.opacity = "0"
    // count up once the counter's own face is ready (or after 1.2 s), then morph. The clock advances by
    // capped steps, so a busy frame holds the count instead of skipping it
    const t0 = performance.now()
    let started = false
    let clock = 0
    let last = t0
    const DUR = 2300
    const tick = (now: number) => {
      const dt = clamp(now - last, 0, 34)
      last = now
      if (!started) {
        // wait for the counter's face and the room's photograph (each capped), then fix the room's source
        // for this load and bring the room up: it is never swapped while on screen
        const font = (typeof document !== "undefined" && document.fonts && document.fonts.check("40px 'Instrument Serif'")) || now - t0 > 1200
        const plate = PHOTOS.has("hero") || PLATE_OFF.has("hero") || !PLATES.hero || now - t0 > 2500
        if (font && plate) {
          started = true
          lockPlate("hero")
          pw = 0
          place()
          c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: "ease", fill: "forwards" })
        }
      } else clock += dt
      const p = clamp(clock / DUR, 0, 1)
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
      const n = Math.round(e * 100)
      if (count.current) count.current.textContent = (n < 10 ? "0" : "") + n
      if (glow.current) glow.current.style.opacity = String(0.15 + e * 0.85)
      if (p >= 1) {
        // hold at 100 until the page's pictures are in (capped), so the page never changes picture once shown
        if (!platesSettled() && now - t0 < 4500) {
          raf = requestAnimationFrame(tick)
          return
        }
        timers.push(window.setTimeout(() => morph(1250), 260))
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    skipRef.current = () => {
      if (dead || anim) return
      morph(560)
    }
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      timers.forEach(clearTimeout)
      if (anim) anim.cancel()
    }
    // the preloader runs once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const P = SCENES.hero.panels ? SCENES.hero.panels[0] : { x: 0.34, y: 0.5 }
  return (
    <div ref={layer} className="af-pre" aria-live="polite">
      <div ref={wrap} className="af-pre-wrap">
        <canvas ref={cv} className="af-cv" />
        <div ref={glow} className="af-pre-glow" style={{ left: P.x * 100 + "%", top: P.y * 100 + "%" }} />
      </div>
      <div ref={meta} className="af-pre-meta">
        <div className="af-pre-label">
          <span className="af-cjk">殘像</span>
          <span>Afterimage, loading the light</span>
        </div>
        <span ref={count} className="af-pre-count">
          00
        </span>
      </div>
      <button type="button" className="af-skip" onClick={() => skipRef.current()}>
        Skip intro
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------------------------------------ */
/* Hero: one huge line, and a room whose figure follows you and leaves a red afterimage.              */
/* ------------------------------------------------------------------------------------------------ */

function useFitWidth(ref: React.RefObject<HTMLElement | null>, text: string, max: number): number {
  const [size, setSize] = React.useState(0)
  useIso(() => {
    const el = ref.current
    if (!el) return
    const cvs = document.createElement("canvas")
    const ctx = cvs.getContext("2d")
    const fit = () => {
      if (!ctx) return
      const w = el.getBoundingClientRect().width
      ctx.font = "400 100px " + SERIF
      const m = ctx.measureText(text).width
      if (m > 0 && w > 0) setSize(Math.min(max, Math.floor((w / m) * 100 * 0.99 * 10) / 10))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    const fonts = document.fonts
    const onFonts = () => fit()
    if (fonts) {
      fonts.addEventListener("loadingdone", onFonts)
      fonts.ready.then(fit)
    }
    return () => {
      ro.disconnect()
      if (fonts) fonts.removeEventListener("loadingdone", onFonts)
    }
  }, [ref, text, max])
  return size
}

function Hero(props: { heroPic: React.RefObject<HTMLDivElement | null>; phase: string; reduced: boolean; name: string; email: string }) {
  const head = React.useRef(null as HTMLDivElement | null)
  const size = useFitWidth(head, "AFTERIMAGE", 300)
  return (
    <section id="af-work" className="af-hero af-sec" aria-label="Introduction">
      <div ref={head} className="af-head">
        <h1 className="af-title af-b1" style={{ fontSize: size ? size + "px" : undefined }}>
          AFTERIMAGE
        </h1>
      </div>
      <div className="af-hero-sub">
        <p className="af-cjk af-hero-cjk af-b2" lang="zh-Hant">
          殘像
        </p>
        <p className="af-hero-kicker af-b2">{props.name}, design engineer. Folio 2026</p>
        <div className="af-hero-intro af-b3">
          <p>I build interfaces that stay with you after the screen goes dark: motion, light and type, made in code.</p>
          <p className="af-cjk af-small-cjk" lang="zh-Hant">
            螢幕熄滅之後，留下的光。
          </p>
        </div>
      </div>
      <div className="af-hero-grid">
        <HeroRoom picRef={props.heroPic} phase={props.phase} reduced={props.reduced} />
        <div className="af-hero-side">
          <SceneCanvas scene="mist" className="af-hero-small af-b4" label="A red light panel standing in pale mist, a small figure far off" />
          <div className="af-brief af-b5">
            <div className="af-brief-top">
              <h2 className="af-brief-h">
                BRIEF <span className="af-slash">/</span> <span className="af-cjk">簡介</span>
              </h2>
              <span className="af-ring" aria-hidden="true" />
            </div>
            <p>Seven years of interfaces for studios and products: identity systems, campaign sites and the motion between them. Client 1, Client 2 and Client 3 trust me with their first impressions.</p>
            <p className="af-cjk af-small-cjk" lang="zh-Hant">
              設計師，工程。
            </p>
            <a className="af-cta" href={"mailto:" + props.email}>
              Start a project <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

function HeroRoom(props: { picRef: React.RefObject<HTMLDivElement | null>; phase: string; reduced: boolean }) {
  const cv = React.useRef(null as HTMLCanvasElement | null)
  const { w, h } = useSize(props.picRef)
  const st = React.useRef({ x: 1.12, tx: 0.66, px: -1, inside: false, trail: [] as number[], walk: false, lean: 0 })
  const sc = SCENES.hero
  const home = sc.figs ? sc.figs[0] : { x: 0.66, f: 0.9, h: 0.64 }

  React.useEffect(() => {
    if (props.phase === "done") {
      st.current.walk = true
      if (props.reduced) st.current.x = home.x
    }
  }, [props.phase, props.reduced, home.x])

  const draw = () => {
    const c = cv.current
    if (!c || w < 2) return
    const { W, H } = sizeCanvas(c, w, h)
    const ctx = c.getContext("2d")
    if (!ctx) return
    const s = st.current
    ctx.drawImage(bitmap("hero", W, H, "bare"), 0, 0)
    const hp = home.h * H
    const foot = home.f * H
    const sp = figSprite(hp, "#060a1c", sc.rim, 1, sc.haze || sc.mid, 0.16)
    const ghost = figSprite(hp, "#ff3a20", undefined)
    // afterimage: older positions in red, fading
    ctx.save()
    ctx.globalCompositeOperation = "screen"
    const n = s.trail.length
    for (let i = 0; i < n; i += 2) {
      const a = (i / n) * 0.32
      if (Math.abs(s.trail[i] - s.x) * W < 3) continue
      ctx.globalAlpha = a
      drawSprite(ctx, ghost, s.trail[i] * W, foot, hp)
    }
    ctx.restore()
    ctx.save()
    ctx.translate(s.x * W, foot)
    ctx.transform(1, 0, -s.lean, 1, 0, 0)
    drawSprite(ctx, sp, 0, 0, hp)
    ctx.restore()
    addGrain(ctx, W, H, 0.05)
  }

  useLoop(
    props.picRef,
    (dt) => {
      const s = st.current
      if (!s.walk) {
        s.trail.length = 0
        draw()
        return
      }
      const target = s.inside && s.px >= 0 ? clamp(s.px, 0.08, 0.94) : home.x
      const nx = props.reduced ? target : damp(s.x, target, s.inside ? 3.2 : 1.6, dt)
      const v = (nx - s.x) / Math.max(dt, 0.001)
      s.lean = damp(s.lean, clamp(v * 0.18, -0.12, 0.12), 8, dt)
      s.x = nx
      s.trail.push(s.x)
      if (s.trail.length > 28) s.trail.shift()
      draw()
    },
    true,
  )

  React.useEffect(() => {
    draw()
    // redraw on resize
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h])

  const move = (e: React.PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    st.current.px = (e.clientX - r.left) / r.width
    st.current.inside = true
  }
  return (
    <div
      ref={props.picRef as React.RefObject<HTMLDivElement>}
      className="af-pic af-hero-pic"
      role="img"
      aria-label="A figure in a cobalt room beside a glowing red panel; it follows the pointer and leaves a red afterimage"
      onPointerMove={move}
      onPointerDown={move}
      onPointerLeave={() => (st.current.inside = false)}
    >
      <canvas ref={cv} className="af-cv" />
      <span className="af-pic-tag">Move across the room</span>
    </div>
  )
}

/* ------------------------------------------------------------------------------------------------ */
/* Light studies: a cold blue contact sheet; the pointer is a red light that develops what it passes. */
/* ------------------------------------------------------------------------------------------------ */

function Studies(props: { reduced: boolean }) {
  const sheet = React.useRef(null as HTMLDivElement | null)
  const cv = React.useRef(null as HTMLCanvasElement | null)
  const cells = React.useRef([] as (HTMLButtonElement | null)[])
  const { w, h } = useSize(sheet)
  const [hot, setHot] = React.useState(-1)
  const st = React.useRef({ x: -1, y: -1, lx: -1, ly: -1, touched: false, t: 0, focus: -1, mask: null as HTMLCanvasElement | null, tmp: null as HTMLCanvasElement | null, rects: [] as { x: number; y: number; w: number; h: number }[] })

  // tile rects in canvas pixels, from the buttons that sit over them
  React.useEffect(() => {
    const sh = sheet.current
    if (!sh) return
    const d = dpr()
    const sr = sh.getBoundingClientRect()
    st.current.rects = cells.current.map((b) => {
      if (!b) return { x: 0, y: 0, w: 0, h: 0 }
      const r = b.getBoundingClientRect()
      return { x: Math.round((r.left - sr.left) * d), y: Math.round((r.top - sr.top) * d), w: Math.round(r.width * d), h: Math.round(r.height * d) }
    })
  }, [w, h])

  useLoop(sheet, (dt) => {
    const c = cv.current
    const s = st.current
    if (!c || w < 2 || !s.rects.length) return
    const { W, H, d } = sizeCanvas(c, w, h)
    const ctx = c.getContext("2d")
    if (!ctx) return
    if (!s.mask || s.mask.width !== W || s.mask.height !== H) {
      s.mask = document.createElement("canvas")
      s.mask.width = W
      s.mask.height = H
      s.tmp = document.createElement("canvas")
      s.tmp.width = W
      s.tmp.height = H
    }
    const m = s.mask.getContext("2d")
    const tp = s.tmp ? s.tmp.getContext("2d") : null
    if (!m || !tp || !s.tmp) return
    // light position: the pointer, or a slow drift before anyone touches the sheet
    s.t += dt
    let lx = s.x
    let ly = s.y
    if (!s.touched && !props.reduced) {
      lx = (0.5 + 0.42 * Math.sin(s.t * 0.42)) * w
      ly = (0.5 + 0.34 * Math.sin(s.t * 0.77 + 1)) * h
    }
    // decay what was lit, slowly: the afterimage
    m.globalCompositeOperation = "destination-out"
    m.fillStyle = "rgba(0,0,0," + (1 - Math.exp(-dt * 0.9)).toFixed(4) + ")"
    m.fillRect(0, 0, W, H)
    m.globalCompositeOperation = "source-over"
    const R = Math.max(w, h) * 0.11 * d
    const stamp = (x: number, y: number) => {
      const g = m.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, "rgba(0,0,0,.55)")
      g.addColorStop(0.5, "rgba(0,0,0,.25)")
      g.addColorStop(1, "rgba(0,0,0,0)")
      m.fillStyle = g
      m.fillRect(x - R, y - R, R * 2, R * 2)
    }
    if (lx >= 0) {
      const X = lx * d
      const Y = ly * d
      if (s.lx >= 0) {
        const dist = Math.hypot(X - s.lx, Y - s.ly)
        const steps = Math.min(30, Math.ceil(dist / (R * 0.25)))
        for (let i = 1; i <= steps; i++) stamp(lerp(s.lx, X, i / steps), lerp(s.ly, Y, i / steps))
      } else stamp(X, Y)
      s.lx = X
      s.ly = Y
    }
    if (s.focus >= 0 && s.rects[s.focus]) {
      const r = s.rects[s.focus]
      m.fillStyle = "rgba(0,0,0,.2)"
      m.fillRect(r.x, r.y, r.w, r.h)
    }
    ctx.clearRect(0, 0, W, H)
    tp.globalCompositeOperation = "source-over"
    tp.clearRect(0, 0, W, H)
    s.rects.forEach((r, i) => {
      if (r.w < 2) return
      ctx.drawImage(bitmap(STUDIES[i].key, r.w, r.h, "cold"), r.x, r.y)
      tp.drawImage(bitmap(STUDIES[i].key, r.w, r.h, ""), r.x, r.y)
    })
    tp.globalCompositeOperation = "destination-in"
    tp.drawImage(s.mask, 0, 0)
    ctx.drawImage(s.tmp, 0, 0)
    // the light itself, a soft red source over the sheet
    if (lx >= 0 && (s.touched || !props.reduced)) {
      ctx.save()
      ctx.globalCompositeOperation = "screen"
      const g = ctx.createRadialGradient(lx * d, ly * d, 0, lx * d, ly * d, R * 0.9)
      g.addColorStop(0, "rgba(255,70,40,.35)")
      g.addColorStop(1, "rgba(255,70,40,0)")
      ctx.fillStyle = g
      ctx.fillRect(lx * d - R, ly * d - R, R * 2, R * 2)
      ctx.restore()
    }
  })

  const move = (e: React.PointerEvent) => {
    const r = (sheet.current as HTMLDivElement).getBoundingClientRect()
    const s = st.current
    if (!s.touched) {
      s.lx = -1
      s.touched = true
    }
    s.x = e.clientX - r.left
    s.y = e.clientY - r.top
  }

  const info = hot >= 0 ? STUDIES[hot] : null
  return (
    <section id="af-studies" className="af-sec af-studies" aria-labelledby="af-studies-h">
      <div className="af-sec-head">
        <h2 id="af-studies-h" className="af-h2">
          LIGHT STUDIES <span className="af-slash">/</span> <span className="af-cjk">光的習作</span>
        </h2>
        <p className="af-sec-note">Seven studies of one red light. Run your light across them.</p>
      </div>
      <div ref={sheet} className="af-sheet" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHot(-1)}>
        <canvas ref={cv} className="af-cv af-sheet-cv" aria-hidden="true" />
        {STUDIES.map((s, i) => (
          <button
            key={s.key}
            ref={(el) => {
              cells.current[i] = el
            }}
            type="button"
            className={"af-cell af-cell-" + i}
            aria-label={"Study 0" + (i + 1) + ": " + s.t + ", " + s.y}
            onPointerEnter={() => setHot(i)}
            onFocus={() => {
              setHot(i)
              st.current.focus = i
            }}
            onBlur={() => (st.current.focus = -1)}
          >
            <span className="af-cell-n">0{i + 1}</span>
          </button>
        ))}
      </div>
      <div className="af-caption" aria-live="polite">
        <span className="af-caption-n">{info ? "Study 0" + (hot + 1) : "Study —"}</span>
        <span className="af-caption-t">{info ? info.t : "Hover or tab to a picture"}</span>
        <span className="af-caption-c">{info ? info.c + " · " + info.y : "Seven of twenty-one"}</span>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------------------------------------ */
/* Calendar: scrub the year with a red playhead; the row under it lights and its picture wipes in.   */
/* ------------------------------------------------------------------------------------------------ */

function Calendar(props: { reduced: boolean }) {
  const [m, setM] = React.useState(6.6)
  const track = React.useRef(null as HTMLDivElement | null)
  const dragging = React.useRef(false)
  const idx = activeRow(CAL_ROWS, m)
  const [shown, setShown] = React.useState(idx)
  const [prev, setPrev] = React.useState(idx)
  const [wipe, setWipe] = React.useState(0)

  React.useEffect(() => {
    if (idx === shown || idx < 0) return
    setPrev(shown)
    setShown(idx)
    setWipe((n) => n + 1)
  }, [idx, shown])

  const fromX = (clientX: number) => {
    const t = track.current
    if (!t) return
    const r = t.getBoundingClientRect()
    setM(clamp(((clientX - r.left) / r.width) * 12, 0, 11.99))
  }
  const row = shown >= 0 ? CAL_ROWS[shown] : CAL_ROWS[0]
  const back = prev >= 0 ? CAL_ROWS[prev] : row
  return (
    <section id="af-calendar" className="af-sec af-cal" aria-labelledby="af-cal-h">
      <div className="af-sec-head">
        <h2 id="af-cal-h" className="af-h2">
          CALENDAR <span className="af-slash">/</span> <span className="af-cjk">年表</span>
        </h2>
        <p className="af-sec-note">Drag the red line through the year.</p>
      </div>
      <div className="af-cal-grid">
        <div className="af-cal-main">
          <div className="af-cal-year">
            <span className="af-cal-y">2026</span>
            <span className="af-cal-m">
              {monthLabel(m)} <span className="af-cal-d">{fmtDate(m)}</span>
            </span>
          </div>
          <div className="af-cal-table" role="table" aria-label="Projects in 2026" style={{ "--af-m": m / 12 } as React.CSSProperties}>
            <div className="af-cal-row af-cal-hrow" role="row">
              <span role="columnheader">Dates</span>
              <span role="columnheader">Work</span>
              <span role="columnheader" className="af-cal-kind">
                Kind
              </span>
              <span role="columnheader">With</span>
              <div
                ref={track}
                className="af-cal-ruler"
                role="slider"
                tabIndex={0}
                aria-label="Month of the year"
                aria-valuemin={0}
                aria-valuemax={12}
                aria-valuenow={Math.round(m * 10) / 10}
                aria-valuetext={monthLabel(m) + " " + fmtDate(m)}
                onPointerDown={(e) => {
                  dragging.current = true
                  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
                  fromX(e.clientX)
                }}
                onPointerMove={(e) => dragging.current && fromX(e.clientX)}
                onPointerUp={() => (dragging.current = false)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight" || e.key === "ArrowUp") setM((v) => clamp(v + 0.25, 0, 11.99))
                  else if (e.key === "ArrowLeft" || e.key === "ArrowDown") setM((v) => clamp(v - 0.25, 0, 11.99))
                  else if (e.key === "Home") setM(0)
                  else if (e.key === "End") setM(11.99)
                  else return
                  e.preventDefault()
                }}
              >
                {MONTHS.map((mo, i) => (
                  <span key={mo} className="af-tick" style={{ left: (i / 12) * 100 + "%" }}>
                    {i % 3 === 0 ? mo : ""}
                  </span>
                ))}
                <span className="af-head-knob" style={{ left: (m / 12) * 100 + "%" }} aria-hidden="true" />
              </div>
            </div>
            {CAL_ROWS.map((r, i) => (
              <div key={i} className={"af-cal-row" + (i === idx ? " af-on" : "")} role="row">
                <span role="cell" className="af-cal-date">
                  {fmtDate(r.s)} — {fmtDate(Math.min(r.e, 11.99))}
                </span>
                <span role="cell" className="af-cal-work">
                  <b>{r.t}</b> {r.d}
                </span>
                <span role="cell" className="af-cal-kind">
                  {r.k}
                </span>
                <span role="cell">{r.c}</span>
                <span role="cell" className="af-gantt" onPointerDown={(e) => fromX(e.clientX)}>
                  <span className="af-bar" style={{ left: (r.s / 12) * 100 + "%", width: ((r.e - r.s) / 12) * 100 + "%" }} />
                </span>
              </div>
            ))}
          </div>
        </div>
        <figure className="af-cal-preview">
          <div className="af-cal-pics">
            <SceneCanvas scene={back.key} label="" className="af-cal-back" />
            <div key={wipe} className={"af-cal-front" + (props.reduced ? "" : " af-wipe")}>
              <SceneCanvas scene={row.key} label={row.d} />
            </div>
          </div>
          <figcaption>
            <b>{row.t}</b> {row.d} · {row.c}
          </figcaption>
        </figure>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------------------------------------ */
/* Statement: the lines develop as you scroll, and a figure walks into a column of light.             */
/* ------------------------------------------------------------------------------------------------ */

const LINES = ["I don't keep pictures.", "I keep the light", "that was in the room", "when you were there."]

function Statement(props: { scroller: React.RefObject<HTMLDivElement | null>; reduced: boolean }) {
  const sec = React.useRef(null as HTMLElement | null)
  const pic = React.useRef(null as HTMLDivElement | null)
  const cv = React.useRef(null as HTMLCanvasElement | null)
  const lines = React.useRef([] as (HTMLSpanElement | null)[])
  const { w, h } = useSize(pic)
  const st = React.useRef({ p: 0, shown: -1 })

  useLoop(sec, (dt) => {
    const sc = props.scroller.current
    const el = sec.current
    const c = cv.current
    if (!sc || !el || !c || w < 2) return
    const sr = sc.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    const target = props.reduced ? 1 : passProgress(r.top - sr.top, r.height, sr.height)
    const s = st.current
    s.p = props.reduced ? 1 : damp(s.p, target, 5, dt)
    lines.current.forEach((ln, i) => {
      if (!ln) return
      const v = props.reduced ? 1 : clamp((s.p - 0.1 - i * 0.06) / 0.14, 0, 1)
      ln.style.opacity = (0.16 + v * 0.84).toFixed(3)
      ln.style.translate = "0 " + ((1 - v) * 10).toFixed(1) + "px"
    })
    const { W, H } = sizeCanvas(c, w, h)
    const ctx = c.getContext("2d")
    if (!ctx) return
    const p = clamp(s.p * 1.6 - 0.1, 0, 1)
    ctx.drawImage(bitmap("column", W, H, "bare"), 0, 0)
    // the column widens as the light comes up
    const col = SCENES.column.column as { x: number; w: number; c: string }
    ctx.save()
    ctx.globalCompositeOperation = "screen"
    const cw = col.w * W * (0.4 + p * 0.9)
    const g = ctx.createLinearGradient(col.x * W - cw / 2, 0, col.x * W + cw / 2, 0)
    g.addColorStop(0, "rgba(74,120,255,0)")
    g.addColorStop(0.5, "rgba(120,160,255," + (0.15 + p * 0.3).toFixed(3) + ")")
    g.addColorStop(1, "rgba(74,120,255,0)")
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    ctx.restore()
    const f = (SCENES.column.figs as Fig[])[0]
    const hp = f.h * H * (0.75 + p * 0.25)
    const fx = lerp(0.12, f.x, p) * W
    drawSprite(ctx, figSprite(hp, "#040817", "#8fb0ff", 1, "#3d6cff", 0.14), fx, lerp(0.86, f.f, p) * H, hp)
    addGrain(ctx, W, H, 0.05)
  })

  return (
    <section ref={sec} className="af-sec af-statement" aria-label="Statement">
      <div className="af-st-copy">
        <p className="af-cjk af-st-cjk" lang="zh-Hant">
          我不保存影像，只保存曾經在場的光。
        </p>
        <p className="af-st-lines">
          {LINES.map((l, i) => (
            <span
              key={i}
              ref={(el) => {
                lines.current[i] = el
              }}
              className="af-st-line"
            >
              {l}
            </span>
          ))}
        </p>
        <span className="af-ring af-ring-lg" aria-hidden="true" />
      </div>
      <div ref={pic} className="af-pic af-st-pic" role="img" aria-label="A figure walking into a column of blue light">
        <canvas ref={cv} className="af-cv" />
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------------------------------------ */
/* Profile: a portrait that smears in the direction you move across it.                              */
/* ------------------------------------------------------------------------------------------------ */

function Profile(props: { reduced: boolean; name: string }) {
  const pic = React.useRef(null as HTMLDivElement | null)
  const cv = React.useRef(null as HTMLCanvasElement | null)
  const { w, h } = useSize(pic)
  const st = React.useRef({ x: -1, y: -1, vx: 0, vy: 0, sx: 0, sy: 0, t: 0 })

  useLoop(pic, (dt) => {
    const c = cv.current
    if (!c || w < 2) return
    const s = st.current
    s.t += dt
    // idle breathing so the portrait is never dead still
    const ix = props.reduced ? 0 : Math.sin(s.t * 0.7) * 6
    s.sx = damp(s.sx, s.vx + ix, 4, dt)
    s.sy = damp(s.sy, s.vy, 4, dt)
    s.vx = damp(s.vx, 0, 2.2, dt)
    s.vy = damp(s.vy, 0, 2.2, dt)
    const { W, H, d } = sizeCanvas(c, w, h)
    const ctx = c.getContext("2d")
    if (!ctx) return
    const bm = bitmap("portrait", W, H, "")
    ctx.globalAlpha = 1
    ctx.drawImage(bm, 0, 0)
    const n = 7
    for (let i = 1; i <= n; i++) {
      ctx.globalAlpha = 0.16 * (1 - i / (n + 1))
      ctx.drawImage(bm, -s.sx * d * (i / n), -s.sy * d * (i / n))
    }
    ctx.globalAlpha = 1
  })

  return (
    <section id="af-profile" className="af-sec af-profile" aria-labelledby="af-profile-h">
      <div className="af-pf-copy">
        <h2 id="af-profile-h" className="af-h2">
          PROFILE <span className="af-slash">/</span> <span className="af-cjk">肖像</span>
        </h2>
        <p className="af-pf-name">{props.name}</p>
        <p className="af-cjk af-pf-role" lang="zh-Hant">
          設計師
        </p>
        <dl className="af-pf-facts">
          <div>
            <dt>Based</dt>
            <dd>India, working everywhere</dd>
          </div>
          <div>
            <dt>Practice</dt>
            <dd>Interfaces, motion, type</dd>
          </div>
          <div>
            <dt>This season</dt>
            <dd>Client 1, Client 2, Client 3</dd>
          </div>
        </dl>
      </div>
      <div
        ref={pic}
        className="af-pic af-pf-pic"
        role="img"
        aria-label={"Portrait of " + props.name + " in a red coat, blurred by movement"}
        onPointerMove={(e) => {
          const s = st.current
          if (s.x >= 0 && !props.reduced) {
            s.vx = clamp(s.vx + (e.clientX - s.x) * 0.9, -60, 60)
            s.vy = clamp(s.vy + (e.clientY - s.y) * 0.5, -30, 30)
          }
          s.x = e.clientX
          s.y = e.clientY
        }}
        onPointerLeave={() => (st.current.x = -1)}
      >
        <canvas ref={cv} className="af-cv" />
      </div>
      <div className="af-pf-note">
        <p>I came to design through code, and stayed for the moment a page feels lit from inside. I work alone or inside small teams, from the first sketch to the last easing curve.</p>
        <p className="af-pf-hint">Move across the portrait.</p>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------------------------------------ */
/* Screenings: four short films painted live, a scrubber, and thumbnails you scrub by hovering.       */
/* ------------------------------------------------------------------------------------------------ */

function drawFilm(ctx: CanvasRenderingContext2D, W: number, H: number, film: number, t: number) {
  const f = FILMS[film]
  const p = clamp(t / f.d, 0, 1)
  const e = p * p * (3 - 2 * p)
  if (f.key === "door") {
    ctx.drawImage(bitmap("hero", W, H, "bare"), 0, 0)
    const P = heroPanel(W, H)
    ctx.save()
    ctx.globalCompositeOperation = "screen"
    const a = 0.15 + 0.15 * Math.sin(t * 2.1) + e * 0.2
    const g = ctx.createRadialGradient(P.x * W, P.y * H, 0, P.x * W, P.y * H, H * 0.5)
    g.addColorStop(0, "rgba(255,60,30," + a.toFixed(3) + ")")
    g.addColorStop(1, "rgba(255,60,30,0)")
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    ctx.restore()
    const hp = H * lerp(0.64, 0.5, e)
    const x = lerp(0.92, 0.46, e) * W
    const foot = lerp(0.9, 0.8, e) * H
    const sp = figSprite(hp, "#060a1c", "#ff5a3a", 1, "#7f9be6", 0.16)
    ctx.save()
    ctx.globalCompositeOperation = "screen"
    for (let i = 1; i < 6; i++) {
      const q = clamp(p - i * 0.018, 0, 1)
      const qe = q * q * (3 - 2 * q)
      ctx.globalAlpha = 0.18 * (1 - i / 6)
      drawSprite(ctx, figSprite(hp, "#ff3a20", undefined), lerp(0.92, 0.46, qe) * W, foot, hp)
    }
    ctx.restore()
    drawSprite(ctx, sp, x, foot, hp)
  } else if (f.key === "sea") {
    ctx.drawImage(bitmap("sea", W, H, "bare"), 0, 0)
    const hz = seaHz(W, H)
    const hy = hz * H
    const r = H * 0.13
    const sy = lerp(0.3, 0.62, e) * H
    const warm = sunWarmth(sy / H, hz)
    ctx.save()
    ctx.globalCompositeOperation = "soft-light"
    ctx.fillStyle = "rgba(255,80,40," + (warm * 0.6).toFixed(3) + ")"
    ctx.fillRect(0, 0, W, H)
    ctx.restore()
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, W, hy + r * 0.06)
    ctx.clip()
    const sp = sunSprite(r, "#ff4a22")
    ctx.drawImage(sp, 0.66 * W - sp.width / 2, sy - sp.height / 2)
    ctx.restore()
    reflection(ctx, 0.66 * W, hy, r, H, 0.25 + warm * 0.4, t)
  } else if (f.key === "hall") {
    const z = 1 + e * 0.07
    const bm = bitmap("hall", W, H, "")
    ctx.drawImage(bm, (W - W * z) / 2, (H - H * z) / 2, W * z, H * z)
    ctx.save()
    ctx.globalCompositeOperation = "screen"
    const fl = 0.08 + 0.08 * Math.max(0, Math.sin(t * 7.3) * Math.sin(t * 2.3))
    ctx.fillStyle = "rgba(255,50,30," + fl.toFixed(3) + ")"
    ctx.fillRect(0, 0, W, H)
    ctx.restore()
  } else {
    ctx.drawImage(bitmap("mist", W, H, "bare"), 0, 0)
    const hp = H * 0.2
    const foot = H * 0.67
    const x = lerp(0.95, 0.12, e) * W
    ctx.save()
    for (let i = 1; i < 6; i++) {
      const q = clamp(p - i * 0.02, 0, 1)
      const qe = q * q * (3 - 2 * q)
      ctx.globalAlpha = 0.14 * (1 - i / 6)
      drawSprite(ctx, figSprite(hp, "#1b1e2c", undefined, 1, "#f3f0ea", 0.3), lerp(0.95, 0.12, qe) * W, foot, hp)
    }
    ctx.restore()
    drawSprite(ctx, figSprite(hp, "#1b1e2c", undefined, 1, "#f3f0ea", 0.3), x, foot, hp)
  }
  addGrain(ctx, W, H, 0.05)
}

function reflection(ctx: CanvasRenderingContext2D, x: number, hy: number, r: number, H: number, a: number, t: number) {
  ctx.save()
  ctx.globalCompositeOperation = "screen"
  // a soft column of light on the water, then glints that fade out at their ends
  ctx.save()
  ctx.translate(x, hy)
  ctx.scale(0.6, 3.4)
  const col = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
  col.addColorStop(0, "rgba(255,90,50," + (a * 0.45).toFixed(3) + ")")
  col.addColorStop(0.55, "rgba(255,90,50," + (a * 0.16).toFixed(3) + ")")
  col.addColorStop(1, "rgba(255,90,50,0)")
  ctx.fillStyle = col
  ctx.fillRect(-r, 0, r * 2, r)
  ctx.restore()
  for (let i = 0; i < 16; i++) {
    const y = hy + r * 0.12 + i * r * 0.19
    if (y > H) break
    const ww = r * (0.75 - i * 0.03) * (0.7 + 0.3 * Math.sin(t * 2 + i * 1.3))
    const cx = x + Math.sin(i * 1.7 + t) * r * 0.1
    const g = ctx.createLinearGradient(cx - ww, 0, cx + ww, 0)
    const al = (a * 0.8 * (1 - i / 16)).toFixed(3)
    g.addColorStop(0, "rgba(255,110,70,0)")
    g.addColorStop(0.5, "rgba(255,110,70," + al + ")")
    g.addColorStop(1, "rgba(255,110,70,0)")
    ctx.fillStyle = g
    ctx.fillRect(cx - ww, y, ww * 2, Math.max(1, r * 0.03))
  }
  ctx.restore()
}

function Screenings(props: { reduced: boolean }) {
  const screen = React.useRef(null as HTMLDivElement | null)
  const cv = React.useRef(null as HTMLCanvasElement | null)
  const { w, h } = useSize(screen)
  const [film, setFilm] = React.useState(0)
  const [playing, setPlaying] = React.useState(true)
  const [time, setTime] = React.useState(0)
  const tRef = React.useRef(0)
  const filmRef = React.useRef(0)
  filmRef.current = film
  const playRef = React.useRef(true)
  playRef.current = playing && !props.reduced

  useLoop(screen, (dt) => {
    const c = cv.current
    if (!c || w < 2) return
    const f = FILMS[filmRef.current]
    if (playRef.current) {
      tRef.current = (tRef.current + dt) % f.d
      setTime(tRef.current)
    }
    const { W, H } = sizeCanvas(c, w, h)
    const ctx = c.getContext("2d")
    if (ctx) drawFilm(ctx, W, H, filmRef.current, tRef.current)
  })

  const pick = (i: number) => {
    setFilm(i)
    tRef.current = 0
    setTime(0)
  }
  const f = FILMS[film]
  return (
    <section id="af-screenings" className="af-sec af-screen" aria-labelledby="af-screen-h">
      <div className="af-sec-head">
        <h2 id="af-screen-h" className="af-h2">
          SCREENINGS <span className="af-slash">/</span> <span className="af-cjk">放映室</span>
        </h2>
        <p className="af-sec-note">Four short loops from the studio. Hover a thumbnail to scrub it.</p>
      </div>
      <div className="af-scr-grid">
        <div className="af-scr-main">
          <div ref={screen} className="af-pic af-scr-pic" role="img" aria-label={"Film: " + f.t}>
            <canvas ref={cv} className="af-cv" />
          </div>
          <div className="af-scr-bar">
            <button type="button" className="af-play" aria-label={playing ? "Pause" : "Play"} onClick={() => setPlaying((p) => !p)}>
              {playing && !props.reduced ? <span className="af-pause-ic" aria-hidden="true" /> : <span className="af-play-ic" aria-hidden="true" />}
            </button>
            <span className="af-scr-title">
              0{film + 1} <b>{f.t}</b>
            </span>
            <input
              className="af-range"
              type="range"
              min={0}
              max={f.d}
              step={0.01}
              value={time}
              aria-label="Scrub the film"
              onChange={(e) => {
                tRef.current = Number(e.target.value)
                setTime(tRef.current)
              }}
              style={{ "--af-p": time / f.d } as React.CSSProperties}
            />
            <span className="af-scr-time">
              {fmtTime(time)} / {fmtTime(f.d)}
            </span>
          </div>
        </div>
        <div className="af-thumbs" role="list">
          {FILMS.map((fm, i) => (
            <Thumb key={fm.key} i={i} on={i === film} onPick={() => pick(i)} />
          ))}
        </div>
      </div>
    </section>
  )
}

function Thumb(props: { i: number; on: boolean; onPick: () => void }) {
  const box = React.useRef(null as HTMLDivElement | null)
  const cv = React.useRef(null as HTMLCanvasElement | null)
  const { w, h } = useSize(box)
  const [t, setT] = React.useState(FILMS[props.i].d * 0.55)
  const near = useNear(box)
  React.useEffect(() => {
    const c = cv.current
    if (!c || w < 2 || !near) return
    const { W, H } = sizeCanvas(c, w, h)
    const ctx = c.getContext("2d")
    if (ctx) drawFilm(ctx, W, H, props.i, t)
  }, [w, h, t, near, props.i])
  const f = FILMS[props.i]
  return (
    <div role="listitem" className={"af-thumb" + (props.on ? " af-on" : "")}>
      <button
        type="button"
        className="af-thumb-btn"
        aria-pressed={props.on}
        aria-label={"Play " + f.t}
        onClick={props.onPick}
        onPointerMove={(e) => {
          const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
          setT(clamp((e.clientX - r.left) / r.width, 0, 1) * f.d)
        }}
        onPointerLeave={() => setT(f.d * 0.55)}
      >
        <span className="af-thumb-meta">
          <span>0{props.i + 1}</span>
          <span>{fmtTime(t)}</span>
        </span>
        <div ref={box} className="af-pic af-thumb-pic">
          <canvas ref={cv} className="af-cv" />
          <span className="af-thumb-scrub" style={{ width: (t / f.d) * 100 + "%" }} />
        </div>
        <span className="af-thumb-t">{f.t}</span>
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------------------------------------ */
/* Horizon: drag the sun, and the whole sea regrades from blue to red.                                */
/* ------------------------------------------------------------------------------------------------ */

function Horizon(props: { reduced: boolean }) {
  const pic = React.useRef(null as HTMLDivElement | null)
  const cv = React.useRef(null as HTMLCanvasElement | null)
  const { w, h } = useSize(pic)
  const st = React.useRef({ x: 0.68, y: 0.3, tx: 0.68, ty: 0.3, drag: false, t: 0, touched: false })
  const [warmth, setWarmth] = React.useState(0)
  const lastW = React.useRef(-1)

  useLoop(pic, (dt) => {
    const c = cv.current
    if (!c || w < 2) return
    const s = st.current
    s.t += dt
    if (!s.touched && !props.reduced) {
      s.tx = 0.68 + Math.sin(s.t * 0.25) * 0.04
      s.ty = 0.3 + Math.sin(s.t * 0.33) * 0.05
    }
    s.x = props.reduced ? s.tx : damp(s.x, s.tx, 6, dt)
    s.y = props.reduced ? s.ty : damp(s.y, s.ty, 6, dt)
    const { W, H } = sizeCanvas(c, w, h)
    const ctx = c.getContext("2d")
    if (!ctx) return
    const hz = seaHz(W, H)
    const hy = hz * H
    const warm = sunWarmth(s.y, hz)
    const wq = Math.round(warm * 20) / 20
    if (wq !== lastW.current) {
      lastW.current = wq
      setWarmth(wq)
    }
    ctx.drawImage(bitmap("sea", W, H, "bare"), 0, 0)
    ctx.save()
    ctx.globalCompositeOperation = "soft-light"
    ctx.fillStyle = "rgba(255,70,30," + (warm * 0.85).toFixed(3) + ")"
    ctx.fillRect(0, 0, W, H)
    ctx.globalCompositeOperation = "screen"
    const g = ctx.createLinearGradient(0, hy - H * 0.3, 0, hy + H * 0.12)
    g.addColorStop(0, "rgba(255,90,40,0)")
    g.addColorStop(0.7, "rgba(255,90,40," + (warm * 0.35).toFixed(3) + ")")
    g.addColorStop(1, "rgba(255,90,40,0)")
    ctx.fillStyle = g
    ctx.fillRect(0, hy - H * 0.3, W, H * 0.42)
    ctx.restore()
    const r = H * 0.13
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, W, hy + r * 0.06)
    ctx.clip()
    const sp = sunSprite(r, "#ff4a22")
    ctx.drawImage(sp, s.x * W - sp.width / 2, s.y * H - sp.height / 2)
    ctx.restore()
    reflection(ctx, s.x * W, hy, r, H, 0.2 + warm * 0.45, s.t)
    addGrain(ctx, W, H, 0.05)
  })

  const set = (e: React.PointerEvent) => {
    const r = (pic.current as HTMLDivElement).getBoundingClientRect()
    const s = st.current
    s.touched = true
    s.tx = clamp((e.clientX - r.left) / r.width, 0.06, 0.94)
    s.ty = clamp((e.clientY - r.top) / r.height, 0.1, seaHz(r.width, r.height) + 0.08)
  }
  const key = (e: React.KeyboardEvent) => {
    const s = st.current
    const k = { ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, -0.03], ArrowDown: [0, 0.03] } as Record<string, number[]>
    const d = k[e.key]
    if (!d) return
    e.preventDefault()
    s.touched = true
    s.tx = clamp(s.tx + d[0], 0.06, 0.94)
    const pr = (pic.current as HTMLDivElement).getBoundingClientRect()
    s.ty = clamp(s.ty + d[1], 0.1, seaHz(pr.width, pr.height) + 0.08)
  }
  return (
    <section id="af-horizon" className="af-sec af-horizon" aria-labelledby="af-hz-h">
      <div className="af-hz-head">
        <h2 id="af-hz-h" className="af-h2 af-h2-big">
          HORIZON <span className="af-slash">/</span> <span className="af-cjk">地平線</span>
        </h2>
        <p className="af-hz-copy">Every project has a red hour, the minute where the calm turns into something you remember. I design toward that minute.</p>
      </div>
      <div
        ref={pic}
        className="af-pic af-hz-pic"
        role="slider"
        tabIndex={0}
        aria-label="Sun height over the sea; use the arrow keys"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(warmth * 100)}
        aria-valuetext={warmth > 0.7 ? "Low red sun" : warmth > 0.35 ? "Afternoon" : "High blue sky"}
        onPointerDown={(e) => {
          st.current.drag = true
          ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
          set(e)
        }}
        onPointerMove={(e) => st.current.drag && set(e)}
        onPointerUp={() => (st.current.drag = false)}
        onKeyDown={key}
      >
        <canvas ref={cv} className="af-cv" />
        <span className="af-pic-tag">Drag the sun</span>
        <span className="af-hz-read" aria-hidden="true">
          {Math.round(5400 - warmth * 3600)} K
        </span>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------------------------------------ */
/* Threshold: the red band splits like doors into a hall where your pointer is the light.            */
/* ------------------------------------------------------------------------------------------------ */

function Threshold(props: { scroller: React.RefObject<HTMLDivElement | null>; reduced: boolean }) {
  const sec = React.useRef(null as HTMLElement | null)
  const stage = React.useRef(null as HTMLDivElement | null)
  const cv = React.useRef(null as HTMLCanvasElement | null)
  const left = React.useRef(null as HTMLDivElement | null)
  const right = React.useRef(null as HTMLDivElement | null)
  const cap = React.useRef(null as HTMLDivElement | null)
  const { w, h } = useSize(stage)
  const st = React.useRef({ p: 0, lx: 0.5, tx: 0.5, t: 0, touched: false })

  useLoop(sec, (dt) => {
    const sc = props.scroller.current
    const el = sec.current
    const c = cv.current
    if (!sc || !el || !c || w < 2) return
    const s = st.current
    s.t += dt
    const sr = sc.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    const target = props.reduced ? 0 : pinProgress(r.top - sr.top, r.height, sr.height)
    s.p = props.reduced ? target : damp(s.p, target, 7, dt)
    const open = props.reduced ? 0 : clamp((s.p - 0.18) / 0.5, 0, 1)
    const eo = open * open * (3 - 2 * open)
    if (left.current) left.current.style.transform = "translateX(" + (-eo * 101).toFixed(2) + "%)"
    if (right.current) right.current.style.transform = "translateX(" + (eo * 101).toFixed(2) + "%)"
    if (cap.current) cap.current.style.opacity = clamp((open - 0.75) / 0.25, 0, 1).toFixed(3)
    if (!s.touched) s.tx = 0.5 + Math.sin(s.t * 0.35) * 0.22
    s.lx = damp(s.lx, s.tx, 4, dt)
    if (open <= 0.001 && !props.reduced) return
    const { W, H } = sizeCanvas(c, w, h)
    const ctx = c.getContext("2d")
    if (!ctx) return
    if (PHOTOS.has("hall")) {
      // the photographed hall: the doors push the camera in, the pointer pans it a little and carries a
      // red light across the floor, so the crowd's edges catch it as it passes
      const bw = Math.round(W * 1.12)
      const bh = Math.round(H * 1.12)
      const z = 1 - eo * 0.06
      const dw = bw * z
      const dh = bh * z
      const pan = (s.lx - 0.5) * -0.05 * W
      ctx.drawImage(bitmap("hall", bw, bh, ""), (W - dw) / 2 + pan, (H - dh) / 2, dw, dh)
      ctx.save()
      ctx.globalCompositeOperation = "screen"
      const lx = s.lx * W
      const ly = H * 0.7
      const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, H * 0.55)
      const a = 0.3 + 0.05 * Math.sin(s.t * 1.7)
      g.addColorStop(0, "rgba(255,52,28," + a.toFixed(3) + ")")
      g.addColorStop(0.5, "rgba(255,52,28," + (a * 0.3).toFixed(3) + ")")
      g.addColorStop(1, "rgba(255,52,28,0)")
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)
      ctx.restore()
      addGrain(ctx, W, H, 0.05)
      return
    }
    ctx.drawImage(bitmap("hall", W, H, "void"), 0, 0)
    const P = (SCENES.hall.panels as Panel[])[0]
    const lx = s.lx * W
    const ly = P.y * H
    const U = Math.min(H, W * 1.25)
    const pw = P.w * U
    const ph = P.h * U
    // shadows on the floor, cast away from the light
    const figs = SCENES.hall.figs as Fig[]
    ctx.save()
    for (const f of figs) {
      const fx = f.x * W
      const fy = f.f * H
      const dx = fx - lx
      const dy = fy - ly
      const L = Math.hypot(dx, dy) || 1
      const len = f.h * U * 0.9
      const ex = fx + (dx / L) * len
      const ey = fy + (dy / L) * len * 0.5
      const nx = (-dy / L) * f.h * U * 0.07
      const ny = (dx / L) * f.h * U * 0.03
      const g = ctx.createLinearGradient(fx, fy, ex, ey)
      g.addColorStop(0, "rgba(2,4,14,.7)")
      g.addColorStop(1, "rgba(2,4,14,0)")
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(fx - nx * 0.6, fy - ny * 0.6)
      ctx.lineTo(ex - nx * 1.6, ey - ny * 1.6)
      ctx.lineTo(ex + nx * 1.6, ey + ny * 1.6)
      ctx.lineTo(fx + nx * 0.6, fy + ny * 0.6)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
    const ps = panelSprite(pw, ph, "#ff2a18")
    ctx.save()
    ctx.globalCompositeOperation = "screen"
    ctx.drawImage(ps, lx - ps.width / 2, ly - ps.height / 2)
    ctx.restore()
    for (const f of figs) {
      const hp = f.h * U
      const rimSide = f.x * W < lx ? 1 : -1
      const sp = figSprite(hp, "#060a1c", "#ff4a30", f.w || 1, "#4a5aa8", figHaze(f.h))
      ctx.save()
      ctx.translate(rimSide * hp * 0.004, 0)
      drawSprite(ctx, sp, f.x * W, f.f * H, hp)
      ctx.restore()
    }
    addGrain(ctx, W, H, 0.05)
  })

  return (
    <section ref={sec} className={"af-thr" + (props.reduced ? " af-thr-still" : "")} aria-label="Threshold">
      <div
        ref={stage}
        className="af-thr-stage"
        onPointerMove={(e) => {
          const r = (stage.current as HTMLDivElement).getBoundingClientRect()
          st.current.touched = true
          st.current.tx = clamp((e.clientX - r.left) / r.width, 0.12, 0.88)
        }}
        onPointerLeave={() => (st.current.touched = false)}
      >
        <canvas ref={cv} className="af-cv af-thr-cv" role="img" aria-label="A crowd facing a red light in a blue hall; a red light follows the pointer across the floor" />
        <div ref={cap} className="af-thr-cap">
          <span className="af-thr-cap-k">Shown with</span>
          <span>Client 1 · Client 2 · Client 3</span>
          <span className="af-thr-cap-hint">Move to carry the light</span>
        </div>
        <div ref={left} className="af-door af-door-l">
          <div className="af-door-in">
            <h2 className="af-thr-h">
              WHERE THE
              <br />
              LIGHT STAYS
            </h2>
            <p className="af-cjk af-thr-cjk" lang="zh-Hant">
              停在記憶的邊緣
            </p>
            <span className="af-ring af-ring-dark" aria-hidden="true" />
          </div>
        </div>
        <div ref={right} className="af-door af-door-r">
          <div className="af-door-in af-door-cols">
            <p>Most screens are forgotten the moment they close. I build the few seconds after: a colour that lingers, a motion that finishes in your head.</p>
            <p>For Client 1 that was a launch film; for Client 2 a gallery you walk through with your thumb. Project 01 and Project 02 are next.</p>
            <span className="af-thr-scroll">Keep scrolling: the doors open</span>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------------------------------------ */
/* Footer: the wordmark leaves afterimages where you move; expose it to keep a print.                */
/* ------------------------------------------------------------------------------------------------ */

function Footer(props: { name: string; email: string; pal: { ink: string; red: string; paper: string }; reduced: boolean; theme: Theme; setTheme: (t: Theme) => void; onTop: () => void }) {
  const box = React.useRef(null as HTMLDivElement | null)
  const cv = React.useRef(null as HTMLCanvasElement | null)
  const { w, h } = useSize(box)
  const st = React.useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, hist: [] as number[][], t: 0, touched: false })
  const [prints, setPrints] = React.useState([] as { src: string; at: string }[])
  const [flash, setFlash] = React.useState(0)
  const [copied, setCopied] = React.useState(false)
  const [mail, setMail] = React.useState("")
  const [mailState, setMailState] = React.useState("idle" as "idle" | "bad" | "ok")
  const pal = React.useRef(props.pal)
  pal.current = props.pal
  const word = props.name.toUpperCase()

  useLoop(box, (dt) => {
    const c = cv.current
    if (!c || w < 2) return
    const s = st.current
    s.t += dt
    if (!s.touched && !props.reduced) {
      s.tx = 0.5 + Math.sin(s.t * 0.6) * 0.3
      s.ty = 0.5 + Math.sin(s.t * 1.1) * 0.25
    }
    s.x = damp(s.x, s.tx, 5, dt)
    s.y = damp(s.y, s.ty, 5, dt)
    const { W, H, d } = sizeCanvas(c, w, h)
    const ctx = c.getContext("2d")
    if (!ctx) return
    const dx = (s.x - 0.5) * w * 0.05 * d
    const dy = (s.y - 0.5) * h * 0.08 * d
    s.hist.push([dx, dy])
    if (s.hist.length > 22) s.hist.shift()
    ctx.clearRect(0, 0, W, H)
    ctx.font = "400 100px " + SERIF
    const mw = ctx.measureText(word).width || 1
    const fs = (W * 0.96 * 100) / mw
    ctx.font = "400 " + fs.toFixed(1) + "px " + SERIF
    ctx.textAlign = "center"
    ctx.textBaseline = "alphabetic"
    const by = H * 0.5 + fs * 0.34
    if (!props.reduced) {
      for (let i = 0; i < s.hist.length - 1; i += 2) {
        const [hx, hy] = s.hist[i]
        const a = (i / s.hist.length) * 0.22
        if (Math.abs(hx - dx) + Math.abs(hy - dy) < 1.5) continue
        ctx.fillStyle = rgba(pal.current.red, a)
        ctx.fillText(word, W / 2 + hx * 2.2, by + hy * 2.2)
      }
    }
    ctx.fillStyle = pal.current.ink
    ctx.fillText(word, W / 2 + dx, by + dy)
  })

  const expose = () => {
    const c = cv.current
    if (!c) return
    const t = document.createElement("canvas")
    t.width = 360
    t.height = Math.max(1, Math.round((360 * c.height) / Math.max(1, c.width)))
    const x = t.getContext("2d")
    if (!x) return
    x.fillStyle = pal.current.paper
    x.fillRect(0, 0, t.width, t.height)
    x.drawImage(c, 0, 0, t.width, t.height)
    const now = new Date()
    const at = (now.getHours() < 10 ? "0" : "") + now.getHours() + ":" + (now.getMinutes() < 10 ? "0" : "") + now.getMinutes() + ":" + (now.getSeconds() < 10 ? "0" : "") + now.getSeconds()
    setPrints((p) => [{ src: t.toDataURL("image/png"), at }, ...p].slice(0, 4))
    setFlash((n) => n + 1)
  }

  const copy = () => {
    const done = () => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(props.email).then(done, done)
    else done()
  }

  return (
    <footer id="af-contact" className="af-foot af-sec" aria-labelledby="af-foot-h">
      <div className="af-foot-top">
        <h2 id="af-foot-h" className="af-h2">
          CONTACT <span className="af-slash">/</span> <span className="af-cjk">聯絡</span>
        </h2>
        <p className="af-foot-lead">Leave a mark on it. Move across the name, then expose a print to keep.</p>
      </div>
      <div
        ref={box}
        className="af-word"
        onPointerMove={(e) => {
          const r = (box.current as HTMLDivElement).getBoundingClientRect()
          const s = st.current
          s.touched = true
          s.tx = clamp((e.clientX - r.left) / r.width, 0, 1)
          s.ty = clamp((e.clientY - r.top) / r.height, 0, 1)
        }}
        onPointerLeave={() => {
          st.current.touched = false
        }}
      >
        <canvas ref={cv} className="af-cv" role="img" aria-label={props.name + " in large serif capitals, trailing red afterimages"} />
        <span key={flash} className={flash ? "af-flash" : ""} aria-hidden="true" />
      </div>
      <div className="af-prints-row">
        <button type="button" className="af-expose" onClick={expose}>
          <span className="af-expose-dot" aria-hidden="true" />
          Expose a print
        </button>
        <ol className="af-prints" aria-label="Your prints">
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className={"af-print" + (prints[i] ? " af-has" : "")}>
              {prints[i] ? <img src={prints[i].src} alt={"Print taken at " + prints[i].at} width={360} height={90} /> : <span className="af-print-empty">0{i + 1} unexposed</span>}
              <span className="af-print-at">{prints[i] ? prints[i].at : "—"}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="af-foot-grid">
        <div className="af-foot-col">
          <span className="af-foot-k">Write</span>
          <button type="button" className="af-copy" onClick={copy} aria-live="polite">
            {copied ? "Copied to clipboard" : props.email}
          </button>
          <span className="af-foot-s">Replies within two days.</span>
        </div>
        <div className="af-foot-col">
          <span className="af-foot-k">Elsewhere</span>
          <a href="#instagram">Instagram</a>
          <a href="#github">GitHub</a>
          <a href="#read-cv">Read.cv</a>
        </div>
        <form
          className="af-foot-col af-news"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            setMailState(isEmail(mail) ? "ok" : "bad")
          }}
        >
          <label className="af-foot-k" htmlFor="af-news-in">
            One letter a season
          </label>
          {mailState === "ok" ? (
            <p className="af-news-ok" role="status">
              You are on the list. The next letter comes with the first warm light.
            </p>
          ) : (
            <div className="af-news-row">
              <input
                id="af-news-in"
                type="email"
                value={mail}
                placeholder="you@studio.com"
                aria-invalid={mailState === "bad"}
                aria-describedby={mailState === "bad" ? "af-news-err" : undefined}
                onChange={(e) => {
                  setMail(e.target.value)
                  if (mailState === "bad") setMailState("idle")
                }}
              />
              <button type="submit">Join</button>
            </div>
          )}
          {mailState === "bad" ? (
            <span id="af-news-err" className="af-news-err">
              That address looks unfinished.
            </span>
          ) : null}
        </form>
      </div>
      <div className="af-foot-bar">
        <span>© 2026 {props.name}. Shot in the blue hour.</span>
        <div className="af-dots" role="group" aria-label="Page colour">
          {(Object.keys(THEMES) as Theme[]).map((t) => (
            <button key={t} type="button" className={"af-dot af-dot-" + t} aria-pressed={props.theme === t} aria-label={THEMES[t].label + " colour"} onClick={() => props.setTheme(t)} />
          ))}
        </div>
        <button type="button" className="af-top" onClick={props.onTop}>
          Back to the light ↑
        </button>
      </div>
    </footer>
  )
}

/* ------------------------------------------------------------------------------------------------ */
/* Styles                                                                                           */
/* ------------------------------------------------------------------------------------------------ */

const CSS = [
  ".af-root{position:relative;overflow:hidden;width:100%;container:af / inline-size;background:var(--af-paper);color:var(--af-text);font-family:'Inter Tight','Helvetica Neue',Arial,sans-serif;font-size:13px;line-height:1.5;-webkit-font-smoothing:antialiased;transition:background-color .5s ease,color .5s ease}",
  ":where(.af-root) *,:where(.af-root) *::before,:where(.af-root) *::after{box-sizing:border-box}",
  ":where(.af-root) button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}",
  ":where(.af-root) a{color:inherit}",
  ":where(.af-root) :is(h1,h2,p,dl,dd,ol,figure){margin:0;padding:0}",
  ".af-root img,.af-root canvas{max-width:none}",
  ":where(.af-root) :is(img,canvas){display:block}",
  ".af-root :focus-visible{outline:2px solid var(--af-red);outline-offset:3px}",
  ".af-cjk{font-family:'Noto Serif TC','Songti TC','PMingLiU',serif;font-weight:400;letter-spacing:.04em}",
  ".af-scroll{position:absolute;inset:0;overflow-x:hidden;scrollbar-width:none;overscroll-behavior:contain}",
  ".af-scroll::-webkit-scrollbar{display:none}",
  ".af-sec{--g:clamp(16px,3.2cqw,48px);padding:0 var(--g)}",
  ".af-cv{position:absolute;inset:0;width:100%;height:100%}",
  ".af-pic{position:relative;overflow:hidden;background:#0c1640}",

  /* nav */
  ".af-nav{--g:clamp(16px,3.2cqw,48px);position:absolute;z-index:30;left:0;right:0;top:0;height:56px;display:flex;align-items:center;gap:24px;padding:0 var(--g);background:color-mix(in srgb,var(--af-paper) 86%,transparent);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid var(--af-line);transition:background-color .5s ease}",
  ".af-logo{display:flex;align-items:center;gap:10px;color:var(--af-ink)}",
  ".af-logo-k{font-family:'Instrument Serif',serif;font-size:26px;line-height:1;width:30px;height:30px;display:grid;place-items:center;border:1px solid currentColor;border-radius:50%}",
  ".af-logo-t{font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:500}",
  ".af-links{display:flex;gap:22px;margin-left:auto}",
  ".af-link{position:relative;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--af-soft);padding:6px 0;transition:color .2s ease}",
  ".af-link::after{content:'';position:absolute;left:50%;bottom:-2px;width:5px;height:5px;border-radius:50%;background:var(--af-red);transform:translateX(-50%) scale(.6);opacity:0;transition:opacity .25s ease,transform .25s " + OUT + "}",
  ".af-link[aria-current]{color:var(--af-ink)}",
  ".af-link[aria-current]::after{opacity:1;transform:translateX(-50%) scale(1)}",
  "@media (hover:hover) and (pointer:fine){.af-link:hover{color:var(--af-ink)}}",
  ".af-dots{display:flex;gap:6px;align-items:center}",
  ".af-dot{width:14px;height:14px;border-radius:50%;border:1px solid var(--af-line);transition:transform .16s " + OUT + "}",
  ".af-dot:active{transform:scale(.9)}",
  ".af-dot[aria-pressed=true]{box-shadow:0 0 0 2px var(--af-paper),0 0 0 3px var(--af-ink)}",
  ".af-dot-paper{background:#1f47b5}.af-dot-night{background:#0c1330}.af-dot-ember{background:#dc3726}",
  ".af-menu-btn{display:none;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--af-ink);padding:8px 0}",
  ".af-menu{position:absolute;z-index:29;top:56px;left:0;right:0;background:var(--af-paper);border-bottom:1px solid var(--af-line);padding:8px clamp(16px,3.2cqw,48px) 18px;display:flex;flex-direction:column;animation:af-drop .28s " + OUT + "}",
  "@keyframes af-drop{from{opacity:0;transform:translateY(-8px)}}",
  ".af-menu-link{display:flex;gap:14px;align-items:baseline;text-align:left;font-family:'Instrument Serif',serif;font-size:34px;line-height:1.15;color:var(--af-ink);padding:6px 0;border-bottom:1px solid var(--af-line)}",
  ".af-menu-n{font-family:'Inter Tight',sans-serif;font-size:11px;color:var(--af-soft)}",

  /* build-in: before the preloader hands off, everything waits a little low and clear */
  ".af-b1,.af-b2,.af-b3,.af-b4,.af-b5{opacity:0;translate:0 22px;transition:opacity .8s " + OUT + ",translate .9s " + OUT + "}",
  ".af-in .af-b1{opacity:1;translate:0 0;transition-delay:.35s}",
  ".af-in .af-b2{opacity:1;translate:0 0;transition-delay:.7s}",
  ".af-in .af-b3{opacity:1;translate:0 0;transition-delay:.95s}",
  ".af-in .af-b4{opacity:1;translate:0 0;transition-delay:1.15s}",
  ".af-in .af-b5{opacity:1;translate:0 0;transition-delay:1.35s}",
  ".af-still .af-b1,.af-still .af-b2,.af-still .af-b3,.af-still .af-b4,.af-still .af-b5{transition:none;opacity:1;translate:0 0}",

  /* preloader */
  ".af-pre{position:absolute;inset:0;z-index:60;overflow:hidden}",
  ".af-pre-wrap{position:absolute;transform-origin:0 0;overflow:hidden;background:#0c1640}",
  ".af-pre-glow{position:absolute;width:70%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(closest-side,rgba(255,80,40,.6),rgba(255,60,30,.18) 55%,rgba(255,60,30,0));mix-blend-mode:screen;opacity:.15;pointer-events:none}",
  ".af-pre-meta{position:absolute;left:clamp(16px,3.2cqw,48px);right:clamp(16px,3.2cqw,48px);bottom:clamp(16px,3cqw,40px);display:flex;align-items:flex-end;justify-content:space-between;color:#e8e4dc;pointer-events:none}",
  ".af-pre-label{display:flex;flex-direction:column;gap:2px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;opacity:.85}",
  ".af-pre-label .af-cjk{font-size:22px;letter-spacing:.2em;text-transform:none}",
  ".af-pre-count{font-family:'Instrument Serif',serif;font-size:clamp(64px,13cqw,180px);line-height:.8;font-variant-numeric:tabular-nums;order:-1}",
  ".af-skip{position:absolute;top:16px;right:clamp(16px,3.2cqw,48px);color:#e8e4dc;font-size:11px;letter-spacing:.14em;text-transform:uppercase;padding:8px 12px;border:1px solid rgba(232,228,220,.45);border-radius:999px;transition:background-color .2s ease,transform .16s " + OUT + "}",
  ".af-skip:active{transform:scale(.97)}",
  "@media (hover:hover) and (pointer:fine){.af-skip:hover{background:rgba(232,228,220,.12)}}",

  /* hero */
  ".af-hero{padding-top:72px}",
  ".af-head{width:100%}",
  ".af-title{font-family:'Instrument Serif','Times New Roman',serif;font-weight:400;color:var(--af-ink);line-height:.8;letter-spacing:0;white-space:nowrap;font-size:16cqw;margin-left:-.02em}",
  ".af-hero-sub{display:grid;grid-template-columns:repeat(12,1fr);gap:14px;align-items:start;margin-top:14px;padding-bottom:22px}",
  ".af-hero-cjk{grid-column:1 / span 3;font-size:clamp(28px,4.4cqw,64px);line-height:1;color:var(--af-ink)}",
  ".af-hero-kicker{grid-column:4 / span 4;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--af-soft);padding-top:6px}",
  ".af-hero-intro{grid-column:9 / span 4;display:flex;flex-direction:column;gap:8px;max-width:340px;justify-self:end;color:var(--af-text)}",
  ".af-small-cjk{font-size:12px;color:var(--af-soft)}",
  ".af-hero-grid{display:grid;grid-template-columns:repeat(12,1fr);gap:14px;padding-bottom:clamp(56px,8cqw,120px)}",
  ".af-hero-pic{grid-column:1 / span 7;aspect-ratio:5 / 4;cursor:crosshair;touch-action:pan-y}",
  ".af-pic-tag{position:absolute;left:14px;bottom:12px;font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:rgba(232,228,220,.8);pointer-events:none}",
  ".af-hero-side{grid-column:8 / span 5;display:grid;grid-template-rows:auto 1fr;gap:14px}",
  ".af-hero-small{aspect-ratio:16 / 10}",
  ".af-brief{position:relative;background:var(--af-card);color:#eef0f8;padding:20px 20px 18px;display:flex;flex-direction:column;gap:12px;transition:background-color .5s ease}",
  ".af-brief-top{display:flex;justify-content:space-between;align-items:flex-start}",
  ".af-brief-h{font-family:'Instrument Serif',serif;font-weight:400;font-size:clamp(24px,2.6cqw,36px);line-height:1;letter-spacing:.01em}",
  ".af-brief-h .af-cjk{font-size:.62em}",
  ".af-slash{opacity:.6}",
  ".af-ring{width:26px;height:26px;border-radius:50%;border:1px solid currentColor;position:relative;flex:none}",
  ".af-ring::after{content:'';position:absolute;inset:8px;border-radius:50%;background:currentColor}",
  ".af-brief p{max-width:44ch;color:rgba(238,240,248,.86)}",
  ".af-brief .af-small-cjk{color:rgba(238,240,248,.65)}",
  ".af-cta{margin-top:auto;align-self:flex-start;display:inline-flex;gap:10px;align-items:center;background:#eef0f8;color:var(--af-card);padding:11px 16px;font-size:12px;font-weight:500;letter-spacing:.08em;text-transform:uppercase;text-decoration:none;transition:transform .16s " + OUT + ",background-color .2s ease}",
  ".af-cta:active{transform:scale(.97)}",
  "@media (hover:hover) and (pointer:fine){.af-cta:hover{background:#fff}}",

  /* section heads */
  ".af-sec-head{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;padding:0 0 14px;border-bottom:1px solid var(--af-line);margin-bottom:14px}",
  ".af-h2{font-family:'Instrument Serif',serif;font-weight:400;font-size:clamp(26px,3cqw,44px);line-height:1;color:var(--af-ink);letter-spacing:.01em}",
  ".af-h2 .af-cjk{font-size:.62em}",
  ".af-sec-note{font-size:12px;color:var(--af-soft);max-width:34ch;text-align:right}",

  /* studies */
  ".af-studies{padding-bottom:clamp(56px,8cqw,120px)}",
  ".af-sheet{position:relative;display:grid;grid-template-columns:repeat(12,1fr);grid-auto-rows:clamp(110px,15cqw,230px);gap:10px;cursor:crosshair;touch-action:pan-y}",
  ".af-sheet-cv{pointer-events:none}",
  ".af-cell{position:relative;z-index:1;border:0;background:transparent;outline-offset:2px}",
  ".af-cell-0{grid-column:span 3}.af-cell-1{grid-column:span 3}.af-cell-2{grid-column:span 3}.af-cell-3{grid-column:span 3}",
  ".af-cell-4{grid-column:span 3}.af-cell-5{grid-column:span 5}.af-cell-6{grid-column:span 4}",
  ".af-cell-n{position:absolute;left:8px;top:8px;font-size:10px;line-height:1;letter-spacing:.14em;color:var(--af-ink);background:var(--af-paper);padding:4px 6px}",
  ".af-caption{display:grid;grid-template-columns:120px 1fr auto;gap:14px;align-items:baseline;padding-top:12px;margin-top:12px;border-top:1px solid var(--af-line);font-size:12px}",
  ".af-caption-n{color:var(--af-red);letter-spacing:.1em;text-transform:uppercase}",
  ".af-caption-t{font-family:'Instrument Serif',serif;font-size:22px;line-height:1.1;color:var(--af-ink)}",
  ".af-caption-c{color:var(--af-soft)}",

  /* calendar */
  ".af-cal{padding-bottom:clamp(56px,8cqw,120px)}",
  ".af-cal-grid{display:grid;grid-template-columns:repeat(12,1fr);gap:14px;align-items:start}",
  ".af-cal-main{grid-column:1 / span 8}",
  ".af-cal-year{display:flex;align-items:baseline;gap:18px;margin-bottom:10px}",
  ".af-cal-y{font-family:'Instrument Serif',serif;font-size:clamp(54px,7cqw,104px);line-height:.85;color:var(--af-ink)}",
  ".af-cal-m{font-size:12px;letter-spacing:.14em;color:var(--af-red);font-weight:500}",
  ".af-cal-d{color:var(--af-soft);font-weight:400}",
  ".af-cal-table{position:relative;--cols:96px minmax(0,1.5fr) minmax(0,.9fr) 66px minmax(0,2fr)}",
  ".af-cal-row{display:grid;grid-template-columns:var(--cols);gap:12px;align-items:center;min-height:38px;padding:6px 0;border-top:1px solid var(--af-line);font-size:12px;color:var(--af-soft);transition:color .25s ease,background-color .25s ease}",
  ".af-cal-hrow{font-size:10px;letter-spacing:.14em;text-transform:uppercase;border-top:0}",
  ".af-cal-row b{font-weight:500;color:var(--af-text)}",
  ".af-cal-row.af-on{color:var(--af-ink);background:color-mix(in srgb,var(--af-ink) 7%,transparent)}",
  ".af-cal-row.af-on b{color:var(--af-ink)}",
  ".af-cal-date{font-variant-numeric:tabular-nums;padding-left:6px}",
  ".af-cal-ruler{position:relative;height:30px;cursor:ew-resize;touch-action:none;border-bottom:1px solid var(--af-line)}",
  ".af-tick{position:absolute;bottom:0;height:7px;border-left:1px solid var(--af-line);font-size:9px;letter-spacing:.1em;padding-left:3px;line-height:1;transform:translateY(0)}",
  ".af-tick:not(:empty){height:22px}",
  ".af-head-knob{position:absolute;bottom:-6px;width:12px;height:12px;border-radius:50%;background:var(--af-red);transform:translateX(-50%);box-shadow:0 0 0 4px color-mix(in srgb,var(--af-red) 22%,transparent)}",
  ".af-gantt{position:relative;height:10px;cursor:ew-resize}",
  ".af-bar{position:absolute;top:2px;height:6px;background:color-mix(in srgb,var(--af-ink) 30%,transparent);transition:background-color .25s ease}",
  ".af-on .af-bar{background:var(--af-red)}",
  ".af-gantt::before{content:'';position:absolute;top:-14px;bottom:-14px;left:calc(var(--af-m) * 100%);width:1px;background:var(--af-red);pointer-events:none}",
  ".af-cal-preview{grid-column:9 / span 4;position:sticky;top:76px}",
  ".af-cal-pics{position:relative;aspect-ratio:1 / 1;overflow:hidden}",
  ".af-cal-back,.af-cal-front{position:absolute;inset:0}",
  ".af-cal-front>.af-pic{position:absolute;inset:0}",
  ".af-wipe{animation:af-wipe .7s " + INOUT + " both}",
  "@keyframes af-wipe{from{clip-path:inset(100% 0 0 0)}to{clip-path:inset(0 0 0 0)}}",
  ".af-cal-preview figcaption{font-size:12px;color:var(--af-soft);padding-top:10px}",
  ".af-cal-preview figcaption b{font-weight:500;color:var(--af-ink)}",

  /* statement */
  ".af-statement{display:grid;grid-template-columns:repeat(12,1fr);gap:14px;padding-top:clamp(40px,5cqw,80px);padding-bottom:clamp(56px,8cqw,120px);border-top:1px solid var(--af-line);margin:0 var(--g);padding-left:0;padding-right:0}",
  ".af-st-copy{grid-column:1 / span 6;display:flex;flex-direction:column;gap:22px;align-self:center}",
  ".af-st-cjk{font-size:clamp(18px,2.1cqw,30px);line-height:1.35;color:var(--af-ink)}",
  ".af-st-lines{display:flex;flex-direction:column;font-family:'Instrument Serif',serif;font-size:clamp(30px,4.4cqw,66px);line-height:1.02;color:var(--af-ink)}",
  ".af-st-line{display:block;opacity:.16}",
  ".af-still .af-st-line{opacity:1}",
  ".af-ring-lg{color:var(--af-ink)}",
  ".af-st-pic{grid-column:8 / span 5;aspect-ratio:3 / 4}",

  /* profile */
  ".af-profile{display:grid;grid-template-columns:repeat(12,1fr);gap:14px;padding-bottom:clamp(56px,8cqw,120px);align-items:start}",
  ".af-pf-copy{grid-column:1 / span 4;display:flex;flex-direction:column;gap:12px;padding-top:4px}",
  ".af-pf-name{font-family:'Instrument Serif',serif;font-size:clamp(34px,4cqw,58px);line-height:1;color:var(--af-ink);margin-top:18px}",
  ".af-pf-role{font-size:18px;color:var(--af-ink)}",
  ".af-pf-facts{display:flex;flex-direction:column;gap:8px;margin-top:8px}",
  ".af-pf-facts div{display:grid;grid-template-columns:90px 1fr;gap:10px;border-top:1px solid var(--af-line);padding-top:8px;font-size:12px}",
  ".af-pf-facts dt{color:var(--af-soft)}",
  ".af-pf-pic{grid-column:5 / span 4;aspect-ratio:4 / 5;cursor:ew-resize}",
  ".af-pf-note{grid-column:10 / span 3;display:flex;flex-direction:column;gap:12px;font-size:13px;color:var(--af-ink);align-self:start;padding-top:10px}",
  ".af-pf-hint{font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:var(--af-red)}",

  /* screenings */
  ".af-screen{padding-bottom:clamp(56px,8cqw,120px)}",
  ".af-scr-grid{display:grid;grid-template-columns:repeat(12,1fr);gap:14px}",
  ".af-scr-main{grid-column:1 / span 8;display:flex;flex-direction:column;gap:10px}",
  ".af-scr-pic{aspect-ratio:16 / 9}",
  ".af-scr-bar{display:grid;grid-template-columns:34px auto 1fr auto;gap:14px;align-items:center;font-size:12px}",
  ".af-play{width:34px;height:34px;border-radius:50%;background:var(--af-ink);display:grid;place-items:center;transition:transform .16s " + OUT + "}",
  ".af-play:active{transform:scale(.94)}",
  ".af-play-ic{width:0;height:0;border-left:10px solid var(--af-paper);border-top:6px solid transparent;border-bottom:6px solid transparent;margin-left:3px}",
  ".af-pause-ic{width:10px;height:12px;border-left:3px solid var(--af-paper);border-right:3px solid var(--af-paper)}",
  ".af-scr-title{color:var(--af-soft)}",
  ".af-scr-title b{font-weight:500;color:var(--af-ink);margin-left:6px}",
  ".af-scr-time{font-variant-numeric:tabular-nums;color:var(--af-soft)}",
  ".af-range{-webkit-appearance:none;appearance:none;width:100%;height:16px;background:transparent;cursor:pointer;margin:0}",
  ".af-range::-webkit-slider-runnable-track{height:2px;background:linear-gradient(90deg,var(--af-red) calc(var(--af-p) * 100%),var(--af-line) 0)}",
  ".af-range::-moz-range-track{height:2px;background:var(--af-line)}",
  ".af-range::-moz-range-progress{height:2px;background:var(--af-red)}",
  ".af-range::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;border-radius:50%;background:var(--af-red);margin-top:-5px;border:0}",
  ".af-range::-moz-range-thumb{width:12px;height:12px;border-radius:50%;background:var(--af-red);border:0}",
  ".af-thumbs{grid-column:9 / span 4;display:grid;grid-template-columns:1fr 1fr;gap:10px;align-content:start}",
  ".af-thumb-btn{display:flex;flex-direction:column;gap:6px;width:100%;text-align:left}",
  ".af-thumb-meta{display:flex;justify-content:space-between;font-size:10px;letter-spacing:.12em;color:var(--af-soft);font-variant-numeric:tabular-nums}",
  ".af-thumb-pic{aspect-ratio:4 / 3;outline:1px solid transparent;outline-offset:3px;transition:outline-color .2s ease}",
  ".af-on .af-thumb-pic{outline-color:var(--af-red)}",
  ".af-thumb-scrub{position:absolute;left:0;bottom:0;height:2px;background:var(--af-red)}",
  ".af-thumb-t{font-size:12px;color:var(--af-ink)}",

  /* horizon */
  ".af-horizon{padding-bottom:clamp(56px,8cqw,120px)}",
  ".af-hz-head{display:grid;grid-template-columns:repeat(12,1fr);gap:14px;align-items:end;margin-bottom:26px}",
  ".af-h2-big{grid-column:1 / span 7;font-size:clamp(40px,6.4cqw,96px);line-height:.88}",
  ".af-hz-copy{grid-column:10 / span 3;font-size:13px;color:var(--af-ink)}",
  ".af-hz-pic{aspect-ratio:21 / 8;cursor:grab;touch-action:none}",
  ".af-hz-pic:active{cursor:grabbing}",
  ".af-hz-read{position:absolute;right:14px;top:12px;font-size:10px;letter-spacing:.16em;color:rgba(232,228,220,.85);font-variant-numeric:tabular-nums}",

  /* threshold */
  ".af-thr{position:relative;height:calc(var(--af-vh) * 2.4)}",
  ".af-thr-still{height:auto}",
  ".af-thr-stage{position:sticky;top:0;height:var(--af-vh);overflow:hidden;background:#060c24}",
  ".af-thr-still .af-thr-stage{position:relative}",
  ".af-thr-cv{cursor:crosshair}",
  ".af-door{position:absolute;top:0;bottom:0;width:50%;background:var(--af-red);color:#1a0a08;will-change:transform;transition:background-color .5s ease}",
  ".af-door-l{left:0;box-shadow:inset -18px 0 26px -18px rgba(40,6,2,.55)}.af-door-r{right:0;box-shadow:inset 18px 0 26px -18px rgba(40,6,2,.55)}",
  ".af-door-in{position:absolute;inset:0;padding:calc(56px + clamp(24px,4cqw,64px)) clamp(16px,3.2cqw,48px) clamp(24px,4cqw,56px);display:flex;flex-direction:column;gap:18px}",
  ".af-door-cols{padding-left:clamp(16px,2cqw,32px);justify-content:center;max-width:520px;font-size:14px;line-height:1.55}",
  ".af-thr-h{font-family:'Instrument Serif',serif;font-weight:400;font-size:clamp(40px,6.2cqw,100px);line-height:.88;color:#160806}",
  ".af-thr-cjk{font-size:clamp(18px,2.2cqw,32px);color:#160806}",
  ".af-ring-dark{color:#160806;margin-top:auto}",
  ".af-thr-scroll{font-size:10px;letter-spacing:.16em;text-transform:uppercase;opacity:.75}",
  ".af-thr-cap{position:absolute;left:clamp(16px,3.2cqw,48px);top:72px;display:flex;flex-direction:column;gap:2px;color:#e8e4dc;font-size:12px;opacity:0;pointer-events:none}",
  ".af-thr-cap-k{font-size:10px;letter-spacing:.16em;text-transform:uppercase;opacity:.7}",
  ".af-thr-cap-hint{font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:#ff7a5e;margin-top:6px}",

  /* footer */
  ".af-foot{padding-top:clamp(56px,7cqw,110px);padding-bottom:18px}",
  ".af-foot-top{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;border-bottom:1px solid var(--af-line);padding-bottom:14px}",
  ".af-foot-lead{font-size:12px;color:var(--af-soft);max-width:36ch;text-align:right}",
  ".af-word{position:relative;height:clamp(110px,19cqw,300px);cursor:crosshair;margin:6px 0}",
  ".af-flash{position:absolute;inset:0;background:#fff;pointer-events:none;animation:af-flash .5s ease forwards}",
  "@keyframes af-flash{from{opacity:.55}to{opacity:0}}",
  ".af-prints-row{display:grid;grid-template-columns:auto 1fr;gap:18px;align-items:center;border-top:1px solid var(--af-line);border-bottom:1px solid var(--af-line);padding:12px 0}",
  ".af-expose{display:inline-flex;align-items:center;gap:10px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--af-ink);border:1px solid var(--af-ink);padding:10px 14px;transition:transform .16s " + OUT + ",background-color .2s ease}",
  ".af-expose:active{transform:scale(.97)}",
  "@media (hover:hover) and (pointer:fine){.af-expose:hover{background:color-mix(in srgb,var(--af-ink) 8%,transparent)}}",
  ".af-expose-dot{width:10px;height:10px;border-radius:50%;background:var(--af-red)}",
  ".af-prints{list-style:none;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}",
  ".af-print{display:flex;flex-direction:column;gap:4px;min-width:0}",
  ".af-print img{width:100%;height:auto;aspect-ratio:4 / 1;object-fit:cover;outline:1px solid var(--af-line);animation:af-print .6s " + OUT + " both}",
  "@keyframes af-print{from{opacity:0;transform:translateY(-10px)}}",
  ".af-print-empty{display:grid;place-items:center;aspect-ratio:4 / 1;background:#0c1330;color:rgba(220,216,207,.55);font-size:10px;letter-spacing:.18em;background-image:repeating-linear-gradient(90deg,rgba(217,213,204,.5) 0 6px,transparent 6px 14px),repeating-linear-gradient(90deg,rgba(217,213,204,.5) 0 6px,transparent 6px 14px);background-size:100% 4px,100% 4px;background-position:0 4px,0 calc(100% - 4px);background-repeat:no-repeat}",
  ".af-print-at{font-size:10px;color:var(--af-soft);font-variant-numeric:tabular-nums;letter-spacing:.08em}",
  ".af-foot-grid{display:grid;grid-template-columns:repeat(12,1fr);gap:14px;padding:22px 0 28px}",
  ".af-foot-col{display:flex;flex-direction:column;gap:6px;align-items:flex-start;font-size:13px}",
  ".af-foot-col:nth-child(1){grid-column:1 / span 4}.af-foot-col:nth-child(2){grid-column:5 / span 3}.af-foot-col:nth-child(3){grid-column:8 / span 5}",
  ".af-foot-col a{text-decoration:none;color:var(--af-ink)}",
  "@media (hover:hover) and (pointer:fine){.af-foot-col a:hover{text-decoration:underline}}",
  ".af-foot-k{font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:var(--af-soft)}",
  ".af-foot-s{font-size:11px;color:var(--af-soft)}",
  ".af-copy{font-family:'Instrument Serif',serif;font-size:clamp(22px,2.4cqw,32px);line-height:1.1;color:var(--af-ink);text-align:left;border-bottom:1px solid var(--af-line)}",
  ".af-news{width:100%}",
  ".af-news-row{display:flex;width:100%;border-bottom:1px solid var(--af-ink)}",
  ".af-news input{flex:1;min-width:0;background:transparent;border:0;padding:10px 0;font:inherit;color:var(--af-text);outline:none}",
  ".af-news input::placeholder{color:var(--af-soft)}",
  ".af-news input[aria-invalid=true]{color:var(--af-red)}",
  ".af-news-row:focus-within{border-bottom-color:var(--af-red)}",
  ".af-news button{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--af-ink);padding:0 4px}",
  ".af-news-err{font-size:11px;color:var(--af-red)}",
  ".af-news-ok{color:var(--af-ink);font-family:'Instrument Serif',serif;font-size:22px;line-height:1.15}",
  ".af-foot-bar{display:grid;grid-template-columns:1fr auto 1fr;gap:14px;align-items:center;border-top:1px solid var(--af-line);padding-top:14px;font-size:11px;color:var(--af-soft)}",
  ".af-top{justify-self:end;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--af-ink)}",

  /* tablet */
  "@container af (max-width: 1080px){.af-cal-main{grid-column:1 / -1}.af-cal-preview{grid-column:1 / -1;position:relative;top:0}.af-cal-pics{aspect-ratio:16 / 7}.af-pf-copy{grid-column:1 / span 5}.af-pf-pic{grid-column:6 / span 7}.af-pf-note{grid-column:1 / -1}.af-scr-main{grid-column:1 / -1}.af-thumbs{grid-column:1 / -1;grid-template-columns:repeat(4,minmax(0,1fr))}}",
  /* phone */
  "@container af (max-width: 760px){.af-links,.af-nav>.af-dots,.af-logo-t{display:none}.af-menu-btn{display:block;margin-left:auto}.af-hero-sub{grid-template-columns:1fr;gap:8px}.af-hero-cjk,.af-hero-kicker,.af-hero-intro{grid-column:1 / -1;justify-self:start}.af-hero-grid{grid-template-columns:1fr}.af-hero-pic,.af-hero-side{grid-column:1 / -1}.af-sheet{grid-template-columns:repeat(6,1fr);grid-auto-rows:clamp(110px,30cqw,200px)}.af-cell-0,.af-cell-1,.af-cell-2,.af-cell-3,.af-cell-4{grid-column:span 3}.af-cell-5{grid-column:span 3}.af-cell-6{grid-column:1 / -1}.af-sec-head,.af-foot-top{flex-direction:column;align-items:flex-start}.af-sec-note,.af-foot-lead{text-align:left}.af-caption{grid-template-columns:1fr;gap:2px}.af-cal-table{--cols:78px minmax(0,1fr) 56px}.af-cal-kind,.af-gantt{display:none}.af-cal-ruler{grid-column:1 / -1}.af-cal-preview{grid-column:1 / -1}.af-statement{grid-template-columns:1fr}.af-st-copy,.af-st-pic{grid-column:1 / -1}.af-profile{grid-template-columns:1fr}.af-pf-copy,.af-pf-pic,.af-pf-note{grid-column:1 / -1}.af-thumbs{grid-template-columns:1fr 1fr}.af-hz-head{grid-template-columns:1fr}.af-h2-big,.af-hz-copy{grid-column:1 / -1}.af-hz-pic{aspect-ratio:4 / 3}.af-door{width:100%}.af-door-l{height:50%;bottom:auto}.af-door-r{top:50%;height:50%}.af-door-in{padding-top:calc(56px + 18px)}.af-door-r .af-door-in{padding-top:24px}.af-prints-row{grid-template-columns:1fr}.af-prints{grid-template-columns:repeat(2,minmax(0,1fr))}.af-foot-grid{grid-template-columns:1fr;gap:22px}.af-foot-col:nth-child(n){grid-column:1 / -1}.af-foot-bar{grid-template-columns:1fr auto}.af-foot-bar>span{grid-column:1 / -1}}",
  /* short frames (21st's preview): the logo joins the links on the right, out of the toolbar corner */
  ".af-short .af-foot{padding-bottom:60px}",
  ".af-short .af-nav{justify-content:flex-end}.af-short .af-links{margin-left:0}.af-short .af-logo{order:3}",
  "@media (prefers-reduced-motion: reduce){.af-root *{animation-duration:.01ms!important;animation-iteration-count:1!important}.af-b1,.af-b2,.af-b3,.af-b4,.af-b5{transition:none!important;opacity:1;translate:0 0}}",
].join("\n")
