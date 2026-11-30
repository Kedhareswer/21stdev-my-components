"use client"

import * as React from "react"
import * as THREE from "three"
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js"

export type FoilPouchKeychainProps = {
  /** Height of the stage. Any CSS length; defaults to a definite 100svh. */
  height?: string | number
  /** The two pixel-type lines on the header card */
  title?: [string, string]
  /** Small line under the title */
  subtitle?: string
  /** Text in the outlined pill, top right of the card */
  version?: string
  /** Spaced spec line along the bottom of the card */
  spec?: string
  /** Word on the woven tag inside the bag */
  tag?: string
  /** Heading printed on the back of the card */
  backTitle?: string
  /** Body lines printed on the back of the card */
  backLines?: string[]
  /** Spaced line along the bottom of the back */
  backNote?: string
  /** Stage colour. The pack is lit like a product shot, so keep it dark. */
  backdrop?: string
  /** The pack sways a little while it hangs */
  sway?: boolean
  /** Hint beside the flip button. Empty string hides it. */
  hint?: string
  /** [label while the front shows, label while the back shows]. Empty strings hide the button. */
  flipLabels?: [string, string]
  onFlip?: (side: "front" | "back") => void
  className?: string
}

const CSS =
  ".fpk-root{position:relative;display:block;width:100%;overflow:hidden;isolation:isolate;color:#f2f3f1;font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased}" +
  ".fpk-root *,.fpk-root *::before,.fpk-root *::after{box-sizing:border-box}" +
  ".fpk-stage{position:absolute;left:0;right:0;top:0;bottom:0;cursor:grab;touch-action:pan-y;outline:none;user-select:none;-webkit-user-select:none}" +
  ".fpk-stage.fpk-drag{cursor:grabbing}" +
  ".fpk-stage:focus-visible{box-shadow:inset 0 0 0 2px rgba(242,243,241,.5)}" +
  ".fpk-canvas{display:block;width:100%;height:100%;max-width:none;opacity:0;transition:opacity .7s ease}" +
  ".fpk-ready .fpk-canvas{opacity:1}" +
  ".fpk-bar{position:absolute;left:0;right:0;bottom:clamp(16px,4.5vh,36px);display:flex;justify-content:center;align-items:center;gap:16px;padding:0 20px;pointer-events:none}" +
  ".fpk-hint{margin:0;font-size:13px;line-height:16px;letter-spacing:.01em;color:rgba(242,243,241,.5);white-space:nowrap}" +
  ".fpk-btn{pointer-events:auto;display:inline-flex;align-items:center;height:34px;margin:0;padding:0 16px;border:1px solid rgba(242,243,241,.22);border-radius:999px;background:rgba(242,243,241,.04);color:#f2f3f1;font:inherit;font-size:13px;line-height:16px;white-space:nowrap;cursor:pointer;transition:background-color .2s ease,border-color .2s ease}" +
  ".fpk-btn:hover{background:rgba(242,243,241,.1);border-color:rgba(242,243,241,.42)}" +
  ".fpk-btn:focus-visible{outline:2px solid #f2f3f1;outline-offset:3px}" +
  ".fpk-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}" +
  ".fpk-fallback{position:absolute;left:0;right:0;top:0;bottom:0;display:grid;place-items:center;margin:0;font-size:14px;color:rgba(242,243,241,.6)}" +
  "@media (prefers-reduced-motion:reduce){.fpk-canvas,.fpk-btn{transition:none}}"

// #region logic
/** 5×7 dot-matrix glyphs, rows top to bottom */
const GLYPHS: Record<string, string> = {
  A: "01110 10001 10001 11111 10001 10001 10001",
  B: "11110 10001 10001 11110 10001 10001 11110",
  C: "01110 10001 10000 10000 10000 10001 01110",
  D: "11110 10001 10001 10001 10001 10001 11110",
  E: "11111 10000 10000 11110 10000 10000 11111",
  F: "11111 10000 10000 11110 10000 10000 10000",
  G: "01110 10001 10000 10111 10001 10001 01111",
  H: "10001 10001 10001 11111 10001 10001 10001",
  I: "01110 00100 00100 00100 00100 00100 01110",
  J: "00111 00010 00010 00010 00010 10010 01100",
  K: "10001 10010 10100 11000 10100 10010 10001",
  L: "10000 10000 10000 10000 10000 10000 11111",
  M: "10001 11011 10101 10101 10001 10001 10001",
  N: "10001 10001 11001 10101 10011 10001 10001",
  O: "01110 10001 10001 10001 10001 10001 01110",
  P: "11110 10001 10001 11110 10000 10000 10000",
  Q: "01110 10001 10001 10001 10101 10010 01101",
  R: "11110 10001 10001 11110 10100 10010 10001",
  S: "01111 10000 10000 01110 00001 00001 11110",
  T: "11111 00100 00100 00100 00100 00100 00100",
  U: "10001 10001 10001 10001 10001 10001 01110",
  V: "10001 10001 10001 10001 10001 01010 00100",
  W: "10001 10001 10001 10101 10101 10101 01010",
  X: "10001 10001 01010 00100 01010 10001 10001",
  Y: "10001 10001 01010 00100 00100 00100 00100",
  Z: "11111 00001 00010 00100 01000 10000 11111",
  "0": "01110 10001 10011 10101 11001 10001 01110",
  "1": "00100 01100 00100 00100 00100 00100 01110",
  "2": "01110 10001 00001 00010 00100 01000 11111",
  "3": "11111 00010 00100 00010 00001 10001 01110",
  "4": "00010 00110 01010 10010 11111 00010 00010",
  "5": "11111 10000 11110 00001 00001 10001 01110",
  "6": "00110 01000 10000 11110 10001 10001 01110",
  "7": "11111 00001 00010 00100 01000 01000 01000",
  "8": "01110 10001 10001 01110 10001 10001 01110",
  "9": "01110 10001 10001 01111 00001 00010 01100",
  ".": "00000 00000 00000 00000 00000 01100 01100",
  ",": "00000 00000 00000 00000 01100 00100 01000",
  "-": "00000 00000 00000 01110 00000 00000 00000",
  "/": "00001 00001 00010 00100 01000 10000 10000",
  ":": "00000 01100 01100 00000 01100 01100 00000",
  "'": "00100 00100 01000 00000 00000 00000 00000",
  "!": "00100 00100 00100 00100 00100 00000 00100",
  "?": "01110 10001 00001 00010 00100 00000 00100",
  "+": "00000 00100 00100 11111 00100 00100 00000",
  "#": "01010 01010 11111 01010 11111 01010 01010",
  "&": "01100 10010 10100 01000 10101 10010 01101",
  " ": "00000 00000 00000 00000 00000 00000 00000",
}

/** Upper-cases and swaps anything the dot-matrix font lacks for a space */
function pixelText(text: string) {
  return text
    .toUpperCase()
    .split("")
    .map((c) => (GLYPHS[c] ? c : " "))
    .join("")
}

/** Width of a dot-matrix string in dots, with `tracking` empty columns between glyphs */
function pixelWidth(text: string, tracking: number) {
  const n = pixelText(text).length
  return n === 0 ? 0 : n * 5 + (n - 1) * tracking
}

/** Dot size that fits `text` into `width` px, capped at `max` */
function fitDot(text: string, width: number, tracking: number, max: number) {
  const w = pixelWidth(text, tracking)
  return w === 0 ? max : Math.min(max, width / w)
}

/** Tracking (in dots) that makes `text` span exactly `width` px at dot size `dot` (never below `min`) */
function spreadTracking(text: string, width: number, dot: number, min: number) {
  const n = pixelText(text).length
  if (n < 2) return min
  return Math.max(min, (width / dot - n * 5) / (n - 1))
}

/** Damped spring, sub-stepped so a long frame can't blow it up. Returns [x, v]. */
function springStep(x: number, v: number, target: number, dt: number, k: number, zeta: number) {
  const c = 2 * zeta * Math.sqrt(k)
  const n = Math.max(1, Math.ceil(dt / 0.008))
  const h = dt / n
  for (let i = 0; i < n; i++) {
    v += (k * (target - x) - c * v) * h
    x += v * h
  }
  return [x, v]
}

/** Where a released drag settles: the nearest face (multiple of π) after a short throw, never more than one face away */
function snapTarget(yaw: number, vel: number) {
  const throwBy = Math.max(-1.45, Math.min(1.45, vel * 0.12))
  return Math.round((yaw + throwBy) / Math.PI) * Math.PI
}

/** Angular velocity from one pointer step, with a floor on the interval so bursts of events can't spike it */
function dragVelocity(dx: number, dtMs: number, perPx: number) {
  const v = (dx * perPx) / (Math.max(8, dtMs) / 1000)
  return Math.max(-14, Math.min(14, v))
}

/** Which side faces the viewer at a settled yaw */
function sideAt(yaw: number): "front" | "back" {
  const k = Math.round(yaw / Math.PI)
  return ((k % 2) + 2) % 2 === 0 ? "front" : "back"
}

/** Pack bounds in scene units (fold top to bag bottom) */
const PACK_TOP = 0.06
const PACK_BOTTOM = -5.45
const PACK_W = 3.98

/** Camera distance so the pack fills ~62% of the height and never more than 80% of the width */
function fitDistance(aspect: number, fovDeg: number) {
  const th = Math.tan((fovDeg * Math.PI) / 360)
  const packH = PACK_TOP - PACK_BOTTOM
  const needH = Math.max(packH / 0.62, PACK_W / 0.8 / Math.max(aspect, 0.01))
  return needH / 2 / th
}

/** Half width of the foil bag at height y: a vacuum pinch at the waist and a faint wobble */
function bagHalfWidth(y: number) {
  return 1.8 - 0.21 * Math.exp(-Math.pow((y + 3.6) / 0.75, 2)) + 0.018 * Math.sin(y * 6.1 + 1)
}

/** Polynomial smooth max */
function smax(a: number, b: number, k: number) {
  const h = Math.min(1, Math.max(0, 0.5 + (0.5 * (b - a)) / k))
  return a + (b - a) * h + k * h * (1 - h)
}

/** Hermite step that also works with e0 > e1 */
function step(e0: number, e1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}
// #endregion

type V3 = [number, number, number]

const DEFAULT_BACK = ["I DESIGN AND BUILD", "INTERFACES THAT MOVE.", "THIS ONE KEEPS MY", "KEYS IN ORBIT."]
const INK = "#1d2523"
const PAPER = "#c6d3cd"
const MINT = "#98c6b8"

// ---------- painting ----------

function drawPixel(c: CanvasRenderingContext2D, text: string, x: number, y: number, dot: number, tracking: number, color: string) {
  const t = pixelText(text)
  c.fillStyle = color
  const s = dot * 0.92
  const o = (dot - s) / 2
  let cx = x
  for (const ch of t) {
    const rows = GLYPHS[ch].split(" ")
    for (let r = 0; r < 7; r++)
      for (let k = 0; k < 5; k++) if (rows[r][k] === "1") c.fillRect(cx + k * dot + o, y + r * dot + o, s, s)
    cx += (5 + tracking) * dot
  }
}

function paperGrain(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number) {
  const g = c.createLinearGradient(x, y, x, y + h)
  g.addColorStop(0, "rgba(255,255,255,0.10)")
  g.addColorStop(0.55, "rgba(255,255,255,0)")
  g.addColorStop(1, "rgba(0,0,0,0.05)")
  c.fillStyle = g
  c.fillRect(x, y, w, h)
  let s = seed
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)"
    c.fillRect(x + rnd() * w, y + rnd() * h, 1.6, 1.6)
  }
}

function drawLogo(c: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  const lw = r * 0.06
  c.lineJoin = "round"
  c.lineCap = "round"
  // helmet ball
  c.fillStyle = INK
  c.beginPath()
  c.arc(cx, cy, r, 0, Math.PI * 2)
  c.fill()
  c.strokeStyle = MINT
  c.lineWidth = r * 0.06
  c.beginPath()
  c.arc(cx, cy, r * 0.84, Math.PI * 0.9, Math.PI * 1.02)
  c.stroke()
  c.beginPath()
  c.arc(cx, cy, r * 0.84, Math.PI * 1.07, Math.PI * 1.13)
  c.stroke()
  // face window
  const fx = cx + r * 0.12
  const fy = cy + r * 0.22
  c.fillStyle = "#e3ebe7"
  c.beginPath()
  c.ellipse(fx, fy, r * 0.62, r * 0.56, 0, 0, Math.PI * 2)
  c.fill()
  // fringe
  c.save()
  c.beginPath()
  c.ellipse(fx, fy, r * 0.62, r * 0.56, 0, 0, Math.PI * 2)
  c.clip()
  c.fillStyle = INK
  c.beginPath()
  c.moveTo(fx - r * 0.7, fy - r * 0.7)
  c.lineTo(fx - r * 0.7, fy + r * 0.02)
  const n = 7
  for (let i = 0; i <= n; i++) {
    const x = fx - r * 0.66 + (i / n) * r * 1.32
    c.lineTo(x, fy - r * 0.1 + (i % 2 ? -r * 0.08 : r * 0.1) + (i < 3 ? r * 0.06 : 0))
  }
  c.lineTo(fx + r * 0.7, fy - r * 0.7)
  c.closePath()
  c.fill()
  c.restore()
  c.strokeStyle = INK
  c.lineWidth = lw
  c.beginPath()
  c.ellipse(fx, fy, r * 0.62, r * 0.56, 0, 0, Math.PI * 2)
  c.stroke()
  // eyes
  const eye = (x: number, y: number, rr: number, fill: string) => {
    c.fillStyle = fill
    c.beginPath()
    c.arc(x, y, rr, 0, Math.PI * 2)
    c.fill()
    c.lineWidth = lw * 0.9
    c.stroke()
    c.fillStyle = INK
    c.beginPath()
    c.arc(x + rr * 0.15, y + rr * 0.05, rr * 0.5, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = "#ffffff"
    c.beginPath()
    c.arc(x + rr * 0.32, y - rr * 0.14, rr * 0.16, 0, Math.PI * 2)
    c.fill()
  }
  eye(fx - r * 0.2, fy + r * 0.1, r * 0.14, "#ffffff")
  eye(fx + r * 0.27, fy + r * 0.1, r * 0.14, MINT)
  c.strokeStyle = INK
  c.lineWidth = lw * 0.9
  c.beginPath()
  c.ellipse(fx + r * 0.04, fy + r * 0.36, r * 0.05, r * 0.07, 0, 0, Math.PI * 2)
  c.stroke()
  // cap with ears
  c.fillStyle = MINT
  c.lineWidth = lw
  c.beginPath()
  c.moveTo(cx - r * 0.84, cy - r * 0.04)
  c.quadraticCurveTo(cx - r * 0.92, cy - r * 0.5, cx - r * 0.62, cy - r * 0.7)
  c.lineTo(cx - r * 0.56, cy - r * 1.1)
  c.lineTo(cx - r * 0.28, cy - r * 0.88)
  c.quadraticCurveTo(cx + r * 0.04, cy - r * 0.97, cx + r * 0.34, cy - r * 0.86)
  c.lineTo(cx + r * 0.7, cy - r * 1.04)
  c.lineTo(cx + r * 0.72, cy - r * 0.62)
  c.quadraticCurveTo(cx + r * 0.95, cy - r * 0.36, cx + r * 0.88, cy - r * 0.08)
  c.quadraticCurveTo(cx + r * 0.2, cy - r * 0.34, cx - r * 0.84, cy - r * 0.04)
  c.closePath()
  c.fill()
  c.stroke()
  c.beginPath()
  c.moveTo(cx - r * 0.5, cy - r * 0.95)
  c.lineTo(cx - r * 0.42, cy - r * 0.8)
  c.moveTo(cx + r * 0.62, cy - r * 0.9)
  c.lineTo(cx + r * 0.58, cy - r * 0.74)
  c.stroke()
  // headphone
  const hx = cx - r * 0.86
  const hy = cy + r * 0.16
  c.fillStyle = MINT
  c.beginPath()
  c.ellipse(hx, hy, r * 0.17, r * 0.25, 0, 0, Math.PI * 2)
  c.fill()
  c.stroke()
  c.beginPath()
  c.ellipse(hx + r * 0.02, hy, r * 0.08, r * 0.13, 0, 0, Math.PI * 2)
  c.stroke()
}

function drawPill(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, text: string) {
  c.strokeStyle = INK
  c.lineWidth = h * 0.09
  c.beginPath()
  c.roundRect(x, y, w, h, h / 2)
  c.stroke()
  c.fillStyle = INK
  c.font = "700 " + Math.round(h * 0.5) + "px ui-sans-serif, system-ui, 'Segoe UI', Roboto, Arial, sans-serif"
  c.textAlign = "center"
  c.textBaseline = "middle"
  c.fillText(text, x + w / 2, y + h * 0.53, w * 0.8)
}

function drawDashes(c: CanvasRenderingContext2D, x0: number, x1: number, y: number, t: number) {
  c.fillStyle = INK
  for (let x = x0; x < x1; x += t * 7) c.fillRect(x, y, Math.min(t * 4.4, x1 - x), t)
}

type Art = {
  title: [string, string]
  subtitle: string
  version: string
  spec: string
  tag: string
  backTitle: string
  backLines: string[]
  backNote: string
}

function paintFront(c: CanvasRenderingContext2D, W: number, H: number, a: Art) {
  drawLogo(c, W * 0.143, H * 0.33, W * 0.118)
  const tx = W * 0.355
  const pillX = W * 0.8
  const longest = a.title[0].length > a.title[1].length ? a.title[0] : a.title[1]
  const dot = fitDot(longest, pillX - W * 0.03 - tx, 1, H * 0.0197)
  drawPixel(c, a.title[0], tx, H * 0.195, dot, 1, INK)
  drawPixel(c, a.title[1], tx, H * 0.195 + dot * 9, dot, 1, INK)
  const sd = fitDot(a.subtitle, pillX - tx, 1.2, H * 0.0085)
  drawPixel(c, a.subtitle, tx + dot * 0.1, H * 0.195 + dot * 18 + H * 0.025, sd, 1.2, INK)
  if (a.version) drawPill(c, pillX, H * 0.195, W * 0.13, H * 0.095, a.version)
  drawDashes(c, W * 0.055, W * 0.955, H * 0.805, H * 0.0055)
  const specDot = H * 0.0075
  drawPixel(c, a.spec, W * 0.055, H * 0.84, specDot, spreadTracking(a.spec, W * 0.9, specDot, 1), INK)
}

function paintBack(c: CanvasRenderingContext2D, W: number, H: number, a: Art) {
  const x = W * 0.055
  const hd = fitDot(a.backTitle, W * 0.56, 1, H * 0.0125)
  drawPixel(c, a.backTitle, x, H * 0.14, hd, 1, INK)
  const ld = H * 0.0072
  a.backLines.slice(0, 5).forEach((l, i) => {
    const d = fitDot(l, W * 0.56, 1, ld)
    drawPixel(c, l, x, H * 0.36 + i * H * 0.085, d, 1, INK)
  })
  // barcode
  const bx = W * 0.68
  const bw = W * 0.265
  const by = H * 0.14
  const bh = H * 0.44
  c.fillStyle = INK
  let s = 7
  let px = bx
  while (px < bx + bw) {
    s = (s * 48271) % 2147483647
    const w = (1 + (s % 3)) * W * 0.0024
    if ((s >> 3) % 2) c.fillRect(px, by, Math.min(w, bx + bw - px), bh)
    px += w + W * 0.002
  }
  drawPixel(c, "4 006381 333931", bx, by + bh + H * 0.035, H * 0.0062, spreadTracking("4 006381 333931", bw, H * 0.0062, 0.6), INK)
  drawDashes(c, W * 0.055, W * 0.955, H * 0.805, H * 0.0055)
  const nd = H * 0.0075
  drawPixel(c, a.backNote, x, H * 0.84, nd, spreadTracking(a.backNote, W * 0.9, nd, 1), INK)
}

function paintLabel(c: CanvasRenderingContext2D, W: number, H: number, tag: string) {
  c.fillStyle = "#ee5524"
  c.fillRect(0, 0, W, H)
  for (let y = 0; y < H; y += 3) {
    c.fillStyle = y % 6 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)"
    c.fillRect(0, y, W, 1.5)
  }
  const ink = "#171513"
  const cx = W / 2
  const cy = H / 2
  // swoosh rings
  c.fillStyle = ink
  c.beginPath()
  c.ellipse(cx, cy, W * 0.4, H * 0.3, 0, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = "#ee5524"
  c.beginPath()
  c.ellipse(cx + W * 0.012, cy, W * 0.37, H * 0.235, 0, 0, Math.PI * 2)
  c.fill()
  c.fillRect(cx - W * 0.2, cy - H * 0.36, W * 0.4, H * 0.72)
  // boxed word
  const t = tag.toUpperCase()
  c.font = "900 " + Math.round(H * 0.2) + "px 'Arial Black', ui-sans-serif, system-ui, Arial, sans-serif"
  c.textAlign = "center"
  c.textBaseline = "middle"
  const tw = Math.min(W * 0.36, c.measureText(t).width)
  c.strokeStyle = ink
  c.lineWidth = H * 0.035
  c.strokeRect(cx - tw / 2 - H * 0.08, cy - H * 0.2, tw + H * 0.16, H * 0.4)
  c.fillStyle = ink
  c.fillText(t, cx, cy + H * 0.01, W * 0.36)
  c.fillRect(cx - tw / 2 - H * 0.08, cy - H * 0.34, H * 0.1, H * 0.14)
  c.fillRect(cx + tw / 2 - H * 0.02, cy + H * 0.2, H * 0.1, H * 0.14)
}

// ---------- geometry helpers ----------

/** A (nu × nv) parametric surface, welded along seams and poles, smooth normals */
function surface(nu: number, nv: number, f: (u: number, v: number) => V3, col?: (u: number, v: number) => V3) {
  const pos: number[] = []
  const cols: number[] = []
  const idx: number[] = []
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const p = f(i / nu, j / nv)
      pos.push(p[0], p[1], p[2])
      if (col) {
        const k = col(i / nu, j / nv)
        cols.push(k[0], k[1], k[2])
      }
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i
      const b = a + 1
      const d = a + nu + 1
      const e = d + 1
      idx.push(a, d, b, b, d, e)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3))
  if (col) g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3))
  g.setIndex(idx)
  const m = mergeVertices(g, 1e-5)
  g.dispose()
  m.computeVertexNormals()
  return m
}

function lathe(pts: [number, number][], seg: number) {
  const g = new THREE.LatheGeometry(
    pts.map((p) => new THREE.Vector2(p[0], p[1])),
    seg,
  )
  g.deleteAttribute("uv")
  const m = mergeVertices(g, 1e-5)
  g.dispose()
  m.computeVertexNormals()
  return m
}

class Helix extends THREE.Curve<THREE.Vector3> {
  r: number
  turns: number
  pitch: number
  constructor(r: number, turns: number, pitch: number) {
    super()
    this.r = r
    this.turns = turns
    this.pitch = pitch
  }
  getPoint(t: number, target = new THREE.Vector3()) {
    const a = t * this.turns * Math.PI * 2
    return target.set(Math.cos(a) * this.r, Math.sin(a) * this.r, (t - 0.5) * this.pitch)
  }
}

const linear = (hex: string): V3 => {
  const c = new THREE.Color(hex)
  return [c.r, c.g, c.b]
}
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

// ---------- the keychain, modelled ----------

const R = 0.6
const SQ: V3 = [1, 0.94, 0.97]

function shellPoint(d: THREE.Vector3, scale: number): V3 {
  const x = d.x * R * SQ[0] * scale
  let y = d.y * R * SQ[1] * scale
  const z = d.z * R * SQ[2] * scale
  const yb = -0.36
  const k = 0.09
  if (y < yb) y = yb - k * (1 - Math.exp((y - yb) / k))
  return [x, y, z]
}

type Mats = Record<"navy" | "cream" | "skin" | "hair" | "red" | "disc" | "blue" | "metal", THREE.Material>

function buildFigure(m: Mats) {
  const head = new THREE.Group()
  const d = new THREE.Vector3()
  const add = (g: THREE.BufferGeometry, mat: THREE.Material) => {
    const mesh = new THREE.Mesh(g, mat)
    head.add(mesh)
    return mesh
  }

  // helmet shell with an elliptical face opening and a rolled lip
  const A = new THREE.Vector3(0, -0.14, 1).normalize()
  const B1 = new THREE.Vector3(1, 0, 0)
  const B2 = new THREE.Vector3().crossVectors(A, B1).normalize()
  const ax = 0.98
  const ay = 0.84
  add(
    surface(144, 80, (u, v) => {
      const b = u * Math.PI * 2
      const cb = Math.cos(b)
      const sb = Math.sin(b)
      const a0 = 1 / Math.sqrt(Math.pow(cb / ax, 2) + Math.pow(sb / ay, 2))
      const a = a0 + (Math.PI - a0) * Math.pow(v, 1.2)
      d.copy(A)
        .multiplyScalar(Math.cos(a))
        .addScaledVector(B1, Math.sin(a) * cb)
        .addScaledVector(B2, Math.sin(a) * sb)
      const e = 0.14
      let sc = 1
      if (a < a0 + e) {
        const q = (a0 + e - a) / e
        sc = 1 - 0.075 * (1 - Math.sqrt(Math.max(0, 1 - q * q)))
      }
      return shellPoint(d, sc)
    }),
    m.navy,
  )

  // cream cap with two sculpted cat ears; its edge rolls down onto the shell
  const ears = [new THREE.Vector3(-0.6, 0.76, 0.16).normalize(), new THREE.Vector3(0.6, 0.76, 0.16).normalize()].map((e) => {
    const fb = new THREE.Vector3(0, 0, 1).addScaledVector(e, -e.z).normalize()
    const lat = new THREE.Vector3().crossVectors(e, fb).normalize()
    return { e, fb, lat }
  })
  const earBump = (p: THREE.Vector3) => {
    let h = 0
    for (const { e, fb, lat } of ears) {
      const c = p.dot(e)
      if (c <= 0.2) continue
      const pu = p.dot(lat) / c
      const pv = p.dot(fb) / c
      const q = Math.sqrt(Math.pow(pu / 0.37, 2) + Math.pow((pv + 0.03) / 0.25, 2))
      if (q < 1) h += 0.25 * Math.pow(1 - q, 1.75)
    }
    return h
  }
  const capEdge = (b: number) => 0.92 + 0.42 * (1 - Math.cos(b)) * 0.5
  add(
    surface(208, 92, (u, v) => {
      const b = u * Math.PI * 2
      const a = capEdge(b) * v
      d.set(Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b))
      const e = 0.16
      let sc = 1.045
      if (v > 1 - e) {
        const q = (v - (1 - e)) / e
        sc = 1.006 + 0.039 * Math.sqrt(Math.max(0, 1 - q * q))
      }
      return shellPoint(d, sc + earBump(d) / R)
    }),
    m.cream,
  )

  // face: an ellipsoid sculpted with puckered lips, nose and cheeks; blush in vertex colour
  const C = new THREE.Vector3(0, -0.03, 0.08)
  const RAD: V3 = [0.56, 0.5, 0.5]
  const lips = new THREE.Vector3(0, -0.47, 0.88).normalize()
  const nose = new THREE.Vector3(0, -0.12, 1).normalize()
  const cheeks = [new THREE.Vector3(-0.55, -0.32, 0.77).normalize(), new THREE.Vector3(0.55, -0.32, 0.77).normalize()]
  const g = (p: THREE.Vector3, q: THREE.Vector3) => Math.acos(Math.min(1, Math.max(-1, p.dot(q))))
  const faceAt = (p: THREE.Vector3, extra: number): V3 => {
    const gl = g(p, lips)
    let r = 0.09 * Math.exp(-Math.pow(gl / 0.17, 2)) - 0.045 * Math.exp(-Math.pow(gl / 0.05, 2))
    r += 0.028 * Math.exp(-Math.pow(g(p, nose) / 0.11, 2))
    for (const c of cheeks) r += 0.03 * Math.exp(-Math.pow(g(p, c) / 0.3, 2))
    r += extra
    return [C.x + p.x * (RAD[0] + r), C.y + p.y * (RAD[1] + r), C.z + p.z * (RAD[2] + r)]
  }
  const SKIN = linear("#f1b6a2")
  const BLUSH = linear("#ee8c84")
  const MOUTH = linear("#7c2f33")
  const fd = new THREE.Vector3()
  const fdir = (u: number, v: number) => {
    const a = 1.95 * Math.pow(v, 1.15)
    const b = u * Math.PI * 2
    return fd.set(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a))
  }
  add(
    surface(
      112,
      72,
      (u, v) => faceAt(fdir(u, v), 0),
      (u, v) => {
        const p = fdir(u, v)
        let k = SKIN
        let bl = 0
        for (const c of cheeks) bl = Math.max(bl, Math.exp(-Math.pow(g(p, c) / 0.2, 2)))
        k = mix(k, BLUSH, bl * 0.55)
        const gl = g(p, lips)
        if (gl < 0.07) k = mix(k, MOUTH, step(0.07, 0.035, gl))
        return k
      },
    ),
    m.skin,
  )

  // hair: a cap over the face whose fringe is cut into points, edge closed onto the skin
  const hd = new THREE.Vector3()
  const hairline = (phi: number) => {
    const k = ((phi / 1.7 + 1) / 2) * 6.5
    const f = k - Math.floor(k)
    const spike = 1 - Math.abs(2 * f - 1)
    return 0.26 - 0.16 * Math.pow(spike, 1.4) - 0.07 * (phi / 1.7) - 0.05 * Math.exp(-Math.pow((phi - 0.55) / 0.35, 2))
  }
  add(
    surface(220, 40, (u, v) => {
      const phi = (u * 2 - 1) * 1.7
      const e0 = hairline(phi)
      const el = e0 + (1.5 - e0) * v
      hd.set(Math.cos(el) * Math.sin(phi), Math.sin(el), Math.cos(el) * Math.cos(phi))
      return faceAt(hd, 0.034 * step(0, 0.08, v))
    }),
    m.hair,
  )

  // eyes: domed decals on the face, sclera / ring / pupil / catch-light in vertex colour
  const WHITE = linear("#f7f5ef")
  const BLACK = linear("#121214")
  for (const sx of [-1, 1]) {
    const phi = sx * 0.36
    const el = -0.07
    const ec = new THREE.Vector3(Math.cos(el) * Math.sin(phi), Math.sin(el), Math.cos(el) * Math.cos(phi))
    const t1 = new THREE.Vector3(0, 1, 0).cross(ec).normalize()
    const t2 = new THREE.Vector3().crossVectors(ec, t1).normalize()
    const ed = new THREE.Vector3()
    const at = (u: number, v: number) => {
      const rho = v
      const th = u * Math.PI * 2
      return ed
        .copy(ec)
        .addScaledVector(t1, Math.cos(th) * rho * 0.135)
        .addScaledVector(t2, Math.sin(th) * rho * 0.16)
        .normalize()
    }
    add(
      surface(
        48,
        16,
        (u, v) => faceAt(at(u, v), 0.006 + 0.016 * (1 - v * v)),
        (u, v) => {
          const th = u * Math.PI * 2
          const x = Math.cos(th) * v
          const y = Math.sin(th) * v
          if (v > 0.8) return BLACK
          const px = x - sx * 0.22
          const py = y + 0.02
          if (Math.hypot(px - sx * 0.16, py - 0.2) < 0.13) return WHITE
          if (Math.hypot(px, py) < 0.46) return BLACK
          return WHITE
        },
      ),
      m.skin,
    )
  }

  // headphones: lathed cups with a raised red ring and a domed centre
  for (const sx of [-1, 1]) {
    const dir = new THREE.Vector3(sx, -0.12, 0.04).normalize()
    const base = new THREE.Vector3(...shellPoint(dir, 1)).addScaledVector(dir, -0.03)
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
    const parts: [THREE.BufferGeometry, THREE.Material][] = [
      [lathe([[0, 0.17], [0.1, 0.171], [0.15, 0.167], [0.185, 0.154], [0.206, 0.128], [0.214, 0.09], [0.212, 0.03], [0.2, 0]], 64), m.cream],
      [lathe([[0.115, 0.166], [0.119, 0.181], [0.133, 0.189], [0.148, 0.182], [0.152, 0.164]], 64), m.red],
      [lathe([[0, 0.181], [0.05, 0.18], [0.09, 0.175], [0.117, 0.168]], 48), m.disc],
    ]
    for (const [geo, mat] of parts) {
      geo.applyQuaternion(q)
      geo.translate(base.x, base.y, base.z)
      add(geo, mat)
    }
  }

  // neck collar
  add(lathe([[0, -0.57], [0.3, -0.575], [0.42, -0.556], [0.474, -0.505], [0.482, -0.45], [0.455, -0.405], [0.4, -0.385]], 72), m.navy)

  // blue X bandage conforming to the helmet
  const p0 = new THREE.Vector3(-0.7, -0.05, -0.7).normalize()
  const ta = new THREE.Vector3(0, 1, 0).cross(p0).normalize()
  const tb = new THREE.Vector3().crossVectors(p0, ta).normalize()
  for (const ang of [Math.PI / 4, -Math.PI / 4]) {
    const L = 0.34
    const Wd = 0.085
    const along = ta.clone().multiplyScalar(Math.cos(ang)).addScaledVector(tb, Math.sin(ang))
    const across = new THREE.Vector3().crossVectors(p0, along).normalize()
    const sd = new THREE.Vector3()
    add(
      surface(28, 8, (u, v) => {
        const l = (u - 0.5) * L
        const w = (v - 0.5) * Wd * Math.sqrt(Math.max(0, 1 - Math.pow((2 * l) / L, 8)))
        sd.copy(p0)
          .addScaledVector(along, l / R)
          .addScaledVector(across, w / R)
          .normalize()
        const b = shellPoint(sd, 1)
        const off = 0.008 + 0.012 * (1 - Math.pow(2 * v - 1, 2)) + (ang > 0 ? 0.004 : 0)
        return [b[0] + sd.x * off, b[1] + sd.y * off, b[2] + sd.z * off]
      }),
      m.blue,
    )
  }

  // screw eyelet on the cap, top-back
  const ed = new THREE.Vector3(-0.12, 0.8, -0.58).normalize()
  const surf = new THREE.Vector3(...shellPoint(ed, 1.045 + earBump(ed) / R))
  return { head, eyeletAt: surf, eyeletNormal: ed }
}

function buildKeychain(m: Mats) {
  const { head, eyeletAt, eyeletNormal } = buildFigure(m)
  head.position.set(0.24, -3.68, 0)
  head.scale.setScalar(1.22)
  head.rotation.set(-0.06, 1.12, 0.1)
  head.updateMatrix()

  const chainDir = new THREE.Vector3(-0.78, 0.62, 0.04).normalize()
  const inv = new THREE.Quaternion().setFromEuler(head.rotation).invert()
  const chainLocal = chainDir.clone().applyQuaternion(inv)

  // eyelet: shank + ring standing off the cap, ring plane holding the chain direction
  const axis = new THREE.Vector3().crossVectors(eyeletNormal, chainLocal).normalize()
  const ringC = eyeletAt.clone().addScaledVector(eyeletNormal, 0.07)
  const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.013, 12, 40), m.metal)
  eyelet.position.copy(ringC)
  eyelet.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(eyeletNormal, axis), eyeletNormal, axis),
  )
  head.add(eyelet)
  const shank = lathe([[0, -0.04], [0.016, -0.04], [0.016, 0.03], [0.026, 0.035], [0.026, 0.045], [0, 0.045]], 24)
  shank.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), eyeletNormal))
  shank.translate(eyeletAt.x, eyeletAt.y, eyeletAt.z)
  head.add(new THREE.Mesh(shank, m.metal))

  const top = ringC.clone().addScaledVector(chainLocal, 0.04).applyMatrix4(head.matrix)
  const links: THREE.Mesh[] = []
  const linkGeo = new THREE.TorusGeometry(0.05, 0.012, 10, 36)
  linkGeo.scale(1.55, 1, 1)
  for (let i = 0; i < 2; i++) {
    const l = new THREE.Mesh(linkGeo, m.metal)
    l.position.copy(top).addScaledVector(chainDir, 0.035 + i * 0.105)
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), chainDir)
    const spin = new THREE.Quaternion().setFromAxisAngle(chainDir, i % 2 ? Math.PI / 2 : 0.2)
    l.quaternion.copy(spin.multiply(q))
    links.push(l)
  }
  const ringR = 0.45
  const attach = top.clone().addScaledVector(chainDir, 0.2)
  const center = attach.clone().addScaledVector(chainDir, ringR)

  const keychain = new THREE.Group()
  keychain.position.copy(center)
  head.position.sub(center)
  keychain.add(head)
  for (const l of links) {
    l.position.sub(center)
    keychain.add(l)
  }
  const ring = new THREE.Mesh(new THREE.TubeGeometry(new Helix(ringR, 1.94, 0.05), 260, 0.024, 12, false), m.metal)
  ring.rotation.set(0.32, 0.18, 0.6)
  keychain.add(ring)
  return keychain
}

// ---------- foil ----------

function hash(i: number, j: number, s: number) {
  const h = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453
  return h - Math.floor(h)
}
function vnoise(x: number, y: number, s: number) {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const fx = x - i
  const fy = y - j
  const u = fx * fx * (3 - 2 * fx)
  const v = fy * fy * (3 - 2 * fy)
  const a = hash(i, j, s)
  const b = hash(i + 1, j, s)
  const c = hash(i, j + 1, s)
  const d = hash(i + 1, j + 1, s)
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1
}

/** creases: x1, y1, x2, y2, amplitude (+ ridge / − valley), half-width */
const CREASES: Record<string, number[][]> = {
  front: [
    [-1.75, -2.2, -0.35, -3.25, 0.05, 0.24],
    [1.75, -2.15, 0.85, -2.95, -0.04, 0.2],
    [-1.65, -5.25, -0.3, -4.25, 0.05, 0.26],
    [1.65, -5.25, 0.7, -4.4, 0.045, 0.22],
    [-1.65, -4.2, 1.65, -4.35, -0.035, 0.13],
    [1.38, -2.4, 1.42, -4.1, 0.03, 0.1],
    [-1.48, -3.0, -1.52, -4.7, -0.025, 0.1],
    [-0.9, -2.3, 0.4, -2.45, -0.02, 0.12],
  ],
  back: [
    [1.75, -2.3, 0.3, -3.3, 0.045, 0.24],
    [-1.75, -2.1, -0.8, -3.0, -0.04, 0.2],
    [1.6, -5.25, 0.2, -4.3, 0.05, 0.26],
    [-1.6, -5.25, -0.7, -4.5, 0.04, 0.22],
    [-1.65, -4.45, 1.65, -4.3, -0.03, 0.12],
    [-1.36, -2.5, -1.4, -4.2, 0.03, 0.1],
  ],
}

function segDist(px: number, py: number, s: number[]) {
  const dx = s[2] - s[0]
  const dy = s[3] - s[1]
  const t = Math.max(0, Math.min(1, ((px - s[0]) * dx + (py - s[1]) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - s[0] - dx * t, py - s[1] - dy * t)
}

type Envelope = { sample: (x: number, y: number, side: number) => number }

/** Height field the foil drapes over: the keychain's own vertices, splatted with a parabolic falloff */
function buildEnvelope(obj: THREE.Object3D): Envelope {
  const x0 = -2
  const y0 = -5.6
  const cell = 0.04
  const nx = Math.ceil(4 / cell) + 1
  const ny = Math.ceil(5.1 / cell) + 1
  const hi = new Float32Array(nx * ny).fill(-9)
  const lo = new Float32Array(nx * ny).fill(-9)
  obj.updateMatrixWorld(true)
  const v = new THREE.Vector3()
  obj.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    const p = mesh.geometry.getAttribute("position")
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld)
      const ix = Math.round((v.x - x0) / cell)
      const iy = Math.round((v.y - y0) / cell)
      if (ix < 0 || iy < 0 || ix >= nx || iy >= ny) continue
      const k = iy * nx + ix
      if (v.z > hi[k]) hi[k] = v.z
      if (-v.z > lo[k]) lo[k] = -v.z
    }
  })
  const gap = 0.05
  const rho = 0.26
  const rad = 17
  const splat = (src: Float32Array) => {
    const out = new Float32Array(nx * ny).fill(-1)
    for (let iy = 0; iy < ny; iy++)
      for (let ix = 0; ix < nx; ix++) {
        const h = src[iy * nx + ix]
        if (h <= -9) continue
        for (let dy = -rad; dy <= rad; dy++) {
          const jy = iy + dy
          if (jy < 0 || jy >= ny) continue
          for (let dx = -rad; dx <= rad; dx++) {
            const jx = ix + dx
            if (jx < 0 || jx >= nx) continue
            const val = h + gap - ((dx * dx + dy * dy) * cell * cell) / (2 * rho)
            const k = jy * nx + jx
            if (val > out[k]) out[k] = val
          }
        }
      }
    for (let pass = 0; pass < 2; pass++) {
      const tmp = out.slice()
      for (let iy = 1; iy < ny - 1; iy++)
        for (let ix = 1; ix < nx - 1; ix++) {
          let s = 0
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += tmp[(iy + dy) * nx + ix + dx]
          out[iy * nx + ix] = Math.max(tmp[iy * nx + ix], s / 9)
        }
    }
    return out
  }
  const top = splat(hi)
  const bot = splat(lo)
  return {
    sample(x, y, side) {
      const f = side > 0 ? top : bot
      const gx = Math.min(nx - 1.001, Math.max(0, (x - x0) / cell))
      const gy = Math.min(ny - 1.001, Math.max(0, (y - y0) / cell))
      const ix = Math.floor(gx)
      const iy = Math.floor(gy)
      const fx = gx - ix
      const fy = gy - iy
      const a = f[iy * nx + ix]
      const b = f[iy * nx + ix + 1]
      const c = f[(iy + 1) * nx + ix]
      const d = f[(iy + 1) * nx + ix + 1]
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy
    },
  }
}

const BAG_TOP = -0.6
const SEAL_Y = PACK_BOTTOM + 0.17

function bagZ(x: number, y: number, side: number, env: Envelope) {
  const hw = bagHalfWidth(y)
  const s = Math.min(1, Math.abs(x) / hw)
  const px = Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, s / 0.93), 2)), 0.6)
  const py = step(-1.9, -2.75, y) * step(SEAL_Y, SEAL_Y + 0.6, y)
  const pillow = 0.13 * px * py
  let cr = 0
  for (const c of CREASES[side > 0 ? "front" : "back"]) {
    const dd = segDist(x, y, c)
    if (dd < c[5]) cr += 1.5 * c[4] * Math.pow(1 - dd / c[5], 2)
  }
  const sd = side > 0 ? 1 : 7
  cr += 0.035 * vnoise(x * 0.9, y * 0.9, sd + 5) + 0.016 * vnoise(x * 2.3, y * 2.3, sd) + 0.007 * vnoise(x * 5.7, y * 5.7, sd + 3)
  const mask = step(0.995, 0.9, s) * step(SEAL_Y - 0.02, SEAL_Y + 0.14, y) * step(-1.7, -2.25, y)
  return mask * smax(pillow + cr * py, env.sample(x, y, side) + 0.3 * cr, 0.08)
}

function bagGeometry(side: number, env: Envelope) {
  const nx = 120
  const ny = 168
  const pos = new Float32Array((nx + 1) * (ny + 1) * 3)
  const uv = new Float32Array((nx + 1) * (ny + 1) * 2)
  const idx: number[] = []
  const tile = 0.5
  for (let j = 0; j <= ny; j++) {
    const y = BAG_TOP + (PACK_BOTTOM - BAG_TOP) * (j / ny)
    const hw = bagHalfWidth(y)
    for (let i = 0; i <= nx; i++) {
      const x = (i / nx) * 2 * hw - hw
      const k = j * (nx + 1) + i
      pos[k * 3] = x
      pos[k * 3 + 1] = y
      pos[k * 3 + 2] = side * bagZ(x, y, side, env)
      uv[k * 2] = x / tile
      uv[k * 2 + 1] = y / tile
    }
  }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i
      const b = a + 1
      const c = a + nx + 1
      const d = c + 1
      if (side > 0) idx.push(a, c, b, b, c, d)
      else idx.push(a, b, c, b, d, c)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3))
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Diamond-dot emboss: a normal map for the sparkle, a rim map for the grey dots */
function dotTextures() {
  const N = 256
  const pitch = 64
  const h = new Float32Array(N * N)
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = x / pitch
      const v = y / pitch
      const d1 = Math.abs(u - Math.floor(u) - 0.5) + Math.abs(v - Math.floor(v) - 0.5)
      const u2 = u + 0.5
      const v2 = v + 0.5
      const d2 = Math.abs(u2 - Math.floor(u2) - 0.5) + Math.abs(v2 - Math.floor(v2) - 0.5)
      h[y * N + x] = step(0.36, 0.1, Math.min(d1, d2))
    }
  const nc = document.createElement("canvas")
  const rc = document.createElement("canvas")
  nc.width = nc.height = rc.width = rc.height = N
  const nctx = nc.getContext("2d") as CanvasRenderingContext2D
  const rctx = rc.getContext("2d") as CanvasRenderingContext2D
  const nimg = nctx.createImageData(N, N)
  const rimg = rctx.createImageData(N, N)
  const at = (x: number, y: number) => h[((y + N) % N) * N + ((x + N) % N)]
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * 2.4
      const dy = (at(x, y + 1) - at(x, y - 1)) * 2.4
      const l = Math.hypot(dx, dy, 1)
      const k = (y * N + x) * 4
      nimg.data[k] = ((-dx / l) * 0.5 + 0.5) * 255
      nimg.data[k + 1] = ((dy / l) * 0.5 + 0.5) * 255
      nimg.data[k + 2] = (1 / l) * 255
      nimg.data[k + 3] = 255
      const rim = Math.min(1, 0.07 + Math.hypot(dx, dy) * 0.9 + at(x, y) * 0.08)
      rimg.data[k] = rimg.data[k + 1] = rimg.data[k + 2] = rim * 255
      rimg.data[k + 3] = 255
    }
  nctx.putImageData(nimg, 0, 0)
  rctx.putImageData(rimg, 0, 0)
  const normal = new THREE.CanvasTexture(nc)
  const rim = new THREE.CanvasTexture(rc)
  for (const t of [normal, rim]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.colorSpace = THREE.NoColorSpace
  }
  return { normal, rim }
}

// ---------- card ----------

const CARD_H = 1.95
const FOLD_R = 0.055

function cardGeometry() {
  const W = PACK_W
  const lens = CARD_H * 2 + Math.PI * FOLD_R
  const rows: { y: number; z: number; l: number; s: number }[] = []
  const nF = 24
  const nA = 18
  for (let i = 0; i <= nF; i++) {
    const l = (CARD_H * i) / nF
    rows.push({ y: -CARD_H + l, z: FOLD_R, l, s: 1 })
  }
  for (let i = 1; i <= nA; i++) {
    const th = (Math.PI * i) / nA
    rows.push({ y: FOLD_R * Math.sin(th), z: FOLD_R * Math.cos(th), l: CARD_H + FOLD_R * th, s: 0 })
  }
  for (let i = 1; i <= nF; i++) {
    const l = (CARD_H * i) / nF
    rows.push({ y: -l, z: -FOLD_R, l: CARD_H + Math.PI * FOLD_R + l, s: -1 })
  }
  const nx = 28
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  for (const r of rows) {
    const fromFold = r.s > 0 ? CARD_H - r.l : r.s < 0 ? r.l - CARD_H - Math.PI * FOLD_R : 0
    const bowK = step(0, 0.6, fromFold)
    for (let i = 0; i <= nx; i++) {
      const x = -W / 2 + (W * i) / nx
      const bow = 0.03 * (1 - Math.pow((2 * x) / W, 2)) * bowK
      pos.push(x, r.y, r.z + Math.sign(r.s) * bow)
      uv.push(i / nx, r.l / lens)
    }
  }
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i
      const b = a + 1
      const c = a + nx + 1
      const d = c + 1
      idx.push(a, b, c, b, d, c)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return { geo: g, lens }
}

function cardTexture(a: Art, lens: number) {
  const W = 2048
  const H = Math.round((W * lens) / PACK_W)
  const panel = Math.round((H * CARD_H) / lens)
  const cv = document.createElement("canvas")
  cv.width = W
  cv.height = H
  const c = cv.getContext("2d") as CanvasRenderingContext2D
  c.fillStyle = PAPER
  c.fillRect(0, 0, W, H)
  paperGrain(c, 0, H - panel, W, panel, 11)
  paperGrain(c, 0, 0, W, panel, 29)
  c.save()
  c.translate(0, H - panel)
  paintFront(c, W, panel, a)
  c.restore()
  c.save()
  c.translate(W, panel)
  c.rotate(Math.PI)
  paintBack(c, W, panel, a)
  c.restore()
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

// ---------- component ----------

export function FoilPouchKeychain({
  height = "100svh",
  title = ["KEDHAR", "IN ORBIT"],
  subtitle = "BY KEDHARESWER",
  version = "V.1.0",
  spec = "KEYCHAIN - SOFT PVC - 31X35MM - 24G",
  tag = "KEDHAR",
  backTitle = "HI, I'M KEDHAR",
  backLines = DEFAULT_BACK,
  backNote = "MADE BY KEDHARESWER - 2026 - EDITION 01",
  backdrop = "#0b0b0c",
  sway = true,
  hint = "Drag to turn",
  flipLabels = ["See the back", "See the front"],
  onFlip,
  className = "",
}: FoilPouchKeychainProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const stageRef = React.useRef(null as HTMLDivElement | null)
  const flipRef = React.useRef(null as null | ((dir: number) => void))
  const onFlipRef = React.useRef(onFlip)
  onFlipRef.current = onFlip
  const swayRef = React.useRef(sway)
  swayRef.current = sway
  const [side, setSide] = React.useState("front" as "front" | "back")
  const [failed, setFailed] = React.useState(false)
  const art = JSON.stringify([title, subtitle, version, spec, tag, backTitle, backLines, backNote])

  React.useEffect(() => {
    const root = rootRef.current
    const stage = stageRef.current
    if (!root || !stage) return
    const a = JSON.parse(art)
    const artObj: Art = {
      title: a[0],
      subtitle: a[1],
      version: a[2],
      spec: a[3],
      tag: a[4],
      backTitle: a[5],
      backLines: a[6],
      backNote: a[7],
    }
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" })
    } catch {
      setFailed(true)
      return
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    renderer.toneMapping = THREE.NeutralToneMapping
    renderer.toneMappingExposure = 1
    renderer.setClearColor(new THREE.Color(getComputedStyle(root).backgroundColor || "#0b0b0c"), 1)
    const canvas = renderer.domElement
    canvas.className = "fpk-canvas"
    canvas.setAttribute("aria-hidden", "true")
    stage.appendChild(canvas)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100)

    // studio: soft boxes baked into an environment map, so the foil's highlights move as it turns
    const envScene = new THREE.Scene()
    envScene.background = new THREE.Color(0x030303)
    const panel = (w: number, h: number, k: number, p: V3) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(k), side: THREE.DoubleSide }),
      )
      mesh.position.set(p[0], p[1], p[2])
      mesh.lookAt(0, 0, 0)
      envScene.add(mesh)
    }
    panel(7, 5.5, 5, [-6, 5.5, 7])
    panel(1.2, 9, 4, [8, 0.5, 2.5])
    panel(7, 1.2, 1.5, [0, 9, -1])
    panel(5, 4, 0.5, [-3, 2, -8])
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envRT = pmrem.fromScene(envScene, 0.035)
    pmrem.dispose()
    envScene.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.isMesh) {
        mesh.geometry.dispose()
        ;(mesh.material as THREE.Material).dispose()
      }
    })
    scene.environment = envRT.texture

    const key = new THREE.DirectionalLight(0xffffff, 2.1)
    key.position.set(-4, 6, 8)
    const rim = new THREE.DirectionalLight(0xdfe8ff, 1.1)
    rim.position.set(5, 2, -6)
    scene.add(key, rim, new THREE.HemisphereLight(0xffffff, 0x1a1a1a, 0.45))

    const phys = (color: string, rough: number, extra?: THREE.MeshPhysicalMaterialParameters) =>
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: rough,
        clearcoat: 0.35,
        clearcoatRoughness: 0.3,
        side: THREE.DoubleSide,
        envMapIntensity: 0.7,
        ...extra,
      })
    const mats: Mats = {
      navy: phys("#1f2c42", 0.5),
      cream: phys("#d9d3c1", 0.55),
      skin: phys("#ffffff", 0.55, { vertexColors: true }),
      hair: phys("#141518", 0.36),
      red: phys("#d63c2a", 0.45),
      disc: phys("#c8c0ac", 0.5),
      blue: phys("#2b5ddf", 0.45),
      metal: new THREE.MeshStandardMaterial({ color: "#d7dade", metalness: 1, roughness: 0.2, envMapIntensity: 1.3 }),
    }

    const pack = new THREE.Group()
    scene.add(pack)

    // card
    const { geo: cardGeo, lens } = cardGeometry()
    const cardTex = cardTexture(artObj, lens)
    cardTex.anisotropy = renderer.capabilities.getMaxAnisotropy()
    const cardMat = new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.82, side: THREE.DoubleSide, envMapIntensity: 0.35 })
    pack.add(new THREE.Mesh(cardGeo, cardMat))

    // keychain, then the bag draped over it
    const keychain = buildKeychain(mats)
    pack.add(keychain)
    const env = buildEnvelope(keychain)
    const dots = dotTextures()
    dots.normal.anisotropy = dots.rim.anisotropy = renderer.capabilities.getMaxAnisotropy()
    const tint = new THREE.MeshBasicMaterial({
      color: "#b9bec4",
      transparent: true,
      opacity: 0.1,
      alphaMap: dots.rim,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
    const spec = new THREE.MeshStandardMaterial({
      color: "#62656a",
      metalness: 1,
      roughness: 0.32,
      normalMap: dots.normal,
      normalScale: new THREE.Vector2(0.4, 0.4),
      envMapIntensity: 1,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })
    for (const s of [-1, 1]) {
      const g = bagGeometry(s, env)
      const t = new THREE.Mesh(g, tint)
      const h = new THREE.Mesh(g, spec)
      t.renderOrder = s > 0 ? 4 : 1
      h.renderOrder = s > 0 ? 5 : 2
      pack.add(t, h)
    }

    // woven tag lying on the inside of the back sheet
    const lc = document.createElement("canvas")
    lc.width = 512
    lc.height = 176
    paintLabel(lc.getContext("2d") as CanvasRenderingContext2D, 512, 176, artObj.tag)
    const labelTex = new THREE.CanvasTexture(lc)
    labelTex.colorSpace = THREE.SRGBColorSpace
    labelTex.anisotropy = renderer.capabilities.getMaxAnisotropy()
    const lw = 1.3
    const lh = 0.45
    const lcx = 0.74
    const lcy = -4.88
    const rot = 0.06
    const labelGeo = (() => {
      const pos: number[] = []
      const uv: number[] = []
      const idx: number[] = []
      const nu = 20
      const nv = 6
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          const lx = (i / nu - 0.5) * lw
          const ly = (j / nv - 0.5) * lh
          const x = lcx + lx * Math.cos(rot) - ly * Math.sin(rot)
          const y = lcy + lx * Math.sin(rot) + ly * Math.cos(rot)
          pos.push(x, y, -bagZ(x, y, -1, env) + 0.016)
          uv.push(i / nu, j / nv)
        }
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          const q = j * (nu + 1) + i
          idx.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1)
        }
      const g = new THREE.BufferGeometry()
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3))
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
      g.setIndex(idx)
      g.computeVertexNormals()
      return g
    })()
    pack.add(new THREE.Mesh(labelGeo, new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.9, side: THREE.FrontSide })))
    pack.add(new THREE.Mesh(labelGeo, new THREE.MeshStandardMaterial({ color: "#d9491d", roughness: 0.9, side: THREE.BackSide })))

    // ---------- interaction ----------
    const st = {
      yaw: 0,
      vel: 0,
      target: 0,
      drag: false,
      lastX: 0,
      lastT: 0,
      downX: 0,
      downT: 0,
      moved: false,
      px: 0,
      py: 0,
      hx: 0,
      hy: 0,
      j: 0,
      jv: 0,
      prevVel: 0,
      t: 0,
      side: "front" as "front" | "back",
    }
    const settle = () => {
      const s = sideAt(st.target)
      if (s !== st.side) {
        st.side = s
        setSide(s)
        onFlipRef.current?.(s)
      }
    }
    flipRef.current = (dir: number) => {
      st.target = Math.round(st.target / Math.PI) * Math.PI + dir * Math.PI
      settle()
    }

    const rect = () => stage.getBoundingClientRect()
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      st.drag = true
      st.moved = false
      st.downX = st.lastX = e.clientX
      st.downT = st.lastT = performance.now()
      stage.setPointerCapture(e.pointerId)
      stage.classList.add("fpk-drag")
    }
    const onMove = (e: PointerEvent) => {
      const r = rect()
      st.px = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
      st.py = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
      if (!st.drag) return
      const now = performance.now()
      const dx = e.clientX - st.lastX
      st.yaw += dx * 0.0085
      st.vel += (dragVelocity(dx, now - st.lastT, 0.0085) - st.vel) * 0.5
      st.lastX = e.clientX
      st.lastT = now
      if (Math.abs(e.clientX - st.downX) > 6) st.moved = true
    }
    const onUp = (e: PointerEvent) => {
      if (!st.drag) return
      st.drag = false
      stage.classList.remove("fpk-drag")
      if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId)
      if (!st.moved && performance.now() - st.downT < 450) {
        flipRef.current?.(1)
        return
      }
      if (performance.now() - st.lastT > 90) st.vel = 0
      st.target = snapTarget(st.yaw, st.vel)
      settle()
    }
    const onLeave = () => {
      if (st.drag) return
      st.px = 0
      st.py = 0
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault()
        flipRef.current?.(e.key === "ArrowRight" ? 1 : -1)
      }
    }
    stage.addEventListener("pointerdown", onDown)
    stage.addEventListener("pointermove", onMove)
    stage.addEventListener("pointerup", onUp)
    stage.addEventListener("pointercancel", onUp)
    stage.addEventListener("pointerleave", onLeave)
    stage.addEventListener("keydown", onKey)

    const resize = () => {
      const w = Math.max(1, stage.clientWidth)
      const h = Math.max(1, stage.clientHeight)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      const dist = fitDistance(w / h, camera.fov)
      const visH = 2 * dist * Math.tan((camera.fov * Math.PI) / 360)
      const cy = (PACK_TOP + PACK_BOTTOM) / 2 - visH * 0.025
      camera.position.set(0, cy, dist)
      camera.lookAt(0, cy, 0)
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(stage)

    let raf = 0
    let last = performance.now()
    let first = true
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      st.t += dt
      if (!st.drag) {
        const r = springStep(st.yaw, st.vel, st.target, dt, reduce ? 220 : 24, reduce ? 1 : 0.62)
        st.yaw = r[0]
        st.vel = r[1]
      }
      const acc = (st.vel - st.prevVel) / Math.max(dt, 1e-3)
      st.prevVel = st.vel
      const ease = Math.min(1, dt * 3)
      st.hx += (st.px - st.hx) * ease
      st.hy += (st.py - st.hy) * ease
      const sw = swayRef.current && !reduce ? 1 : 0
      pack.rotation.set(
        st.hy * 0.07 + sw * 0.012 * Math.sin(st.t * 0.8),
        st.yaw + st.hx * 0.3 + sw * 0.05 * Math.sin(st.t * 0.55),
        sw * 0.016 * Math.sin(st.t * 0.9 + 1) - st.vel * 0.004,
        "YXZ",
      )
      if (!reduce) {
        st.jv += (-70 * st.j - 7 * st.jv - acc * 0.0008) * dt
        st.j = Math.max(-0.035, Math.min(0.035, st.j + st.jv * dt))
        keychain.rotation.z = st.j
      }
      renderer.render(scene, camera)
      if (first) {
        first = false
        root.classList.add("fpk-ready")
      }
      raf = requestAnimationFrame(frame)
    }
    let running = false
    let visible = true
    const start = () => {
      if (running || !visible || document.hidden) return
      running = true
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }
    const io = new IntersectionObserver((en) => {
      visible = en[0]?.isIntersecting ?? true
      if (visible) start()
      else stop()
    })
    io.observe(root)
    const onVis = () => (document.hidden ? stop() : start())
    document.addEventListener("visibilitychange", onVis)
    start()

    return () => {
      stop()
      io.disconnect()
      ro.disconnect()
      document.removeEventListener("visibilitychange", onVis)
      stage.removeEventListener("pointerdown", onDown)
      stage.removeEventListener("pointermove", onMove)
      stage.removeEventListener("pointerup", onUp)
      stage.removeEventListener("pointercancel", onUp)
      stage.removeEventListener("pointerleave", onLeave)
      stage.removeEventListener("keydown", onKey)
      flipRef.current = null
      const geos = new Set<THREE.BufferGeometry>()
      const ms = new Set<THREE.Material>()
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (!mesh.isMesh) return
        geos.add(mesh.geometry)
        ms.add(mesh.material as THREE.Material)
      })
      geos.forEach((g) => g.dispose())
      ms.forEach((m) => m.dispose())
      for (const t of [cardTex, labelTex, dots.normal, dots.rim]) t.dispose()
      envRT.dispose()
      renderer.dispose()
      canvas.remove()
      root.classList.remove("fpk-ready")
    }
  }, [art])

  const label = side === "front" ? flipLabels[0] : flipLabels[1]
  return (
    <div
      ref={rootRef}
      className={"fpk-root " + className}
      style={{ height: typeof height === "number" ? height + "px" : height, background: backdrop }}
    >
      <style>{CSS}</style>
      <div
        ref={stageRef}
        className="fpk-stage"
        tabIndex={0}
        role="group"
        aria-roledescription="3D product"
        aria-label={"Keychain in a foil bag on a printed card, showing the " + side + ". Drag, click or use the arrow keys to turn it over."}
      />
      {failed ? <p className="fpk-fallback">This pack needs WebGL to show.</p> : null}
      {hint || label ? (
        <div className="fpk-bar">
          {hint ? <p className="fpk-hint">{hint}</p> : null}
          {label ? (
            <button type="button" className="fpk-btn" onClick={() => flipRef.current?.(1)}>
              {label}
            </button>
          ) : null}
        </div>
      ) : null}
      <p className="fpk-sr" aria-live="polite">
        {"Showing the " + side}
      </p>
    </div>
  )
}

export default FoilPouchKeychain
