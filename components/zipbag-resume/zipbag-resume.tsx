"use client"

import * as React from "react"

/*
 * Zipbag Resume: a CV packed into a clear press-seal bag on a dark desk.
 * The intro drops every piece into the open bag and runs the slider shut.
 * Drag the zip pull (or press the button) to open it: the pieces lift out
 * and, on wide frames, spread across the desk. Drag them anywhere, tap one
 * to read it up close, zip it to pack everything back in. The plastic's
 * creases catch a light that follows the pointer.
 *
 * Every coordinate is in "units". The bag is 600 x 820 units, centred on
 * the world origin; the world is scaled to fit the stage.
 */

export type ZipbagClient = {
  name: string
  from: string
  to: string
  role: string[]
  notes: string[]
}

export type ZipbagResumeProps = {
  /** Height of the piece. Must be a definite length. */
  height?: string | number
  name?: string
  role?: string
  /** Three short upper-case lines on the ID card. */
  bio?: string[]
  /** Portrait for the ID card. Omit it for a monogram block. */
  photo?: string
  /** Encoded into the ID card's QR (a real, scannable one) and linked. */
  portfolioUrl?: string
  profileUrl?: string
  email?: string
  /** Exactly three rows on the work sheet. */
  clients?: ZipbagClient[]
  /** Start with the bag already open (skips the packing intro). */
  defaultOpen?: boolean
  className?: string
}

// #region layout
export type PieceId = "card" | "holo" | "ticket" | "barcode" | "sheet" | "skills" | "sticker"
export type Pose = { x: number; y: number; r: number }

export const BAG = { w: 600, h: 820 }
/* Piece sizes in units. */
export const SIZE: Record<PieceId, { w: number; h: number }> = {
  card: { w: 392, h: 206 },
  holo: { w: 100, h: 122 },
  ticket: { w: 152, h: 388 },
  barcode: { w: 88, h: 44 },
  sheet: { w: 364, h: 312 },
  skills: { w: 462, h: 150 },
  sticker: { w: 80, h: 80 },
}
export const ORDER: PieceId[] = ["card", "holo", "ticket", "barcode", "sheet", "skills", "sticker"]

/* Where each piece rests inside the bag (centre, rotation). */
export const HOME: Record<PieceId, Pose> = {
  card: { x: 84, y: -175, r: -1 },
  holo: { x: -212, y: -232, r: -7 },
  ticket: { x: -190, y: 56, r: -1.5 },
  barcode: { x: 252, y: -50, r: 22 },
  sheet: { x: 92, y: 88, r: 1.2 },
  skills: { x: 40, y: 328, r: -0.6 },
  sticker: { x: 254, y: 356, r: 0 },
}
/* Wide frames: the pieces come out and spread either side of the bag. */
export const SPREAD: Record<PieceId, Pose> = {
  card: { x: -545, y: -250, r: -4 },
  holo: { x: -360, y: -10, r: 9 },
  ticket: { x: -560, y: 60, r: -6 },
  barcode: { x: 405, y: 352, r: -12 },
  sheet: { x: 548, y: -212, r: 3 },
  skills: { x: 532, y: 176, r: -2.5 },
  sticker: { x: 372, y: 22, r: 0 },
}
/* Tall frames: no desk to spread on, so they lift out just above the plastic. */
export const LIFT: Record<PieceId, Pose> = {
  card: { x: 80, y: -180, r: -3 },
  holo: { x: -218, y: -242, r: -11 },
  ticket: { x: -196, y: 60, r: -3.5 },
  barcode: { x: 256, y: -58, r: 28 },
  sheet: { x: 96, y: 94, r: 2.6 },
  skills: { x: 36, y: 334, r: -1.6 },
  sticker: { x: 260, y: 364, r: 9 },
}

/* The box the camera fits, per state. */
export const BOX = { closed: { w: 680, h: 900 }, wide: { w: 1620, h: 900 } }

export function layoutFor(w: number, h: number): "wide" | "tall" {
  return w / Math.max(1, h) >= 1.25 ? "wide" : "tall"
}

export function fitScale(w: number, h: number, spread: boolean) {
  const b = spread ? BOX.wide : BOX.closed
  return Math.min(w / b.w, h / b.h, 1.15)
}

/* Opening between the zip ridges at x, for a pull at `pull`. The slider
   seals what it has passed: left of the pull is shut, right of it is open. */
export function zipGap(x: number, pull: number, max = 7) {
  const t = Math.min(1, Math.max(0, (x - pull) / 70))
  return max * t * t * (3 - 2 * t)
}

/* Pull positions: sealed at the right end, open at the left. */
export const PULL = { open: -272, sealed: 272 }

/* The sequence, in ms. Opening: zip, then the plastic slackens, then the
   pieces lift above it and travel. Closing runs it backwards: pieces home,
   then under the plastic, then the zip. */
export const TIMING = { zip: 720, dip: 320, travel: 900, stagger: 70, inspect: 520, introDrop: 950, introGap: 260 }

export function openSchedule() {
  const lift = TIMING.zip + TIMING.dip
  const settle = lift + TIMING.travel + TIMING.stagger * (ORDER.length - 1)
  return { zipEnd: TIMING.zip, lift, filmBack: lift + 140, settle }
}
export function closeSchedule() {
  const home = TIMING.dip
  const under = home + TIMING.travel + TIMING.stagger * (ORDER.length - 1)
  const zip = under + TIMING.dip
  return { home, under, zip, done: zip + TIMING.zip }
}

/* Keep a dragged piece's centre on screen. */
export function clampPose(p: Pose, halfW: number, halfH: number, mx = 46, my = mx): Pose {
  const ax = Math.min(mx, halfW)
  const ay = Math.min(my, halfH)
  return {
    x: Math.min(halfW - ax, Math.max(-halfW + ax, p.x)),
    y: Math.min(halfH - ay, Math.max(-halfH + ay, p.y)),
    r: p.r,
  }
}

/* Inspect: centre of the stage, upright, as big as fits, never past 1:1. */
export function inspectScale(id: PieceId, stageW: number, stageH: number, s: number) {
  const z = SIZE[id]
  const fit = Math.min((stageW * 0.9) / (z.w * s), (stageH * 0.8) / (z.h * s))
  return Math.min(fit, Math.max(1, 1 / s))
}
// #endregion

// #region qr
/* A QR encoder, byte mode, error-correction level M, versions 1-10 (up to 213
   bytes — every URL anyone puts on a CV). A decorative QR is worse than none
   on a resume, so this produces a real, scannable matrix. */

const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)
for (let i = 0, x = 1; i < 255; i++) {
  GF_EXP[i] = x
  GF_LOG[x] = i
  x <<= 1
  if (x & 0x100) x ^= 0x11d
}
for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255]

const gmul = (a: number, b: number) => (a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]])

/* ecPerBlock, group1 blocks, group1 data codewords, group2 blocks, group2 data */
const EC_M = [
  [10, 1, 16, 0, 0],
  [16, 1, 28, 0, 0],
  [26, 1, 44, 0, 0],
  [18, 2, 32, 0, 0],
  [24, 2, 43, 0, 0],
  [16, 4, 27, 0, 0],
  [18, 4, 31, 0, 0],
  [22, 2, 38, 2, 39],
  [22, 3, 36, 2, 37],
  [26, 4, 43, 1, 44],
]
const ALIGN: number[][] = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]]
const REMAINDER = [0, 7, 7, 7, 7, 7, 0, 0, 0, 0]

function genPoly(n: number) {
  let p = [1]
  for (let i = 0; i < n; i++) {
    const next = new Array(p.length + 1).fill(0)
    for (let j = 0; j < p.length; j++) {
      next[j] ^= p[j]
      next[j + 1] ^= gmul(p[j], GF_EXP[i])
    }
    p = next
  }
  return p
}

function ecBytes(data: number[], n: number) {
  const gen = genPoly(n)
  const res = new Array(data.length + n).fill(0)
  for (let i = 0; i < data.length; i++) res[i] = data[i]
  for (let i = 0; i < data.length; i++) {
    const c = res[i]
    if (c === 0) continue
    for (let j = 0; j < gen.length; j++) res[i + j] ^= gmul(gen[j], c)
  }
  return res.slice(data.length)
}

function bch(value: number, poly: number, bits: number) {
  let v = value << bits
  const deg = poly.toString(2).length - 1
  while (v.toString(2).length - 1 >= deg) v ^= poly << (v.toString(2).length - 1 - deg)
  return (value << bits) | v
}

export function qrMatrix(text: string) {
  const bytes: number[] = []
  for (const b of new TextEncoder().encode(text)) bytes.push(b)

  let version = -1
  for (let v = 1; v <= 10; v++) {
    const spec = EC_M[v - 1]
    const capacity = spec[1] * spec[2] + spec[3] * spec[4]
    if (bytes.length * 8 + 4 + (v < 10 ? 8 : 16) <= capacity * 8) {
      version = v
      break
    }
  }
  if (version < 0) return null

  const [ecLen, g1, d1, g2, d2] = EC_M[version - 1]
  const dataCodewords = g1 * d1 + g2 * d2
  const countBits = version < 10 ? 8 : 16

  /* bit stream */
  const bits: number[] = []
  const push = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1)
  }
  push(0b0100, 4)
  push(bytes.length, countBits)
  for (const b of bytes) push(b, 8)
  const cap = dataCodewords * 8
  for (let i = 0; i < 4 && bits.length < cap; i++) bits.push(0)
  while (bits.length % 8 !== 0) bits.push(0)
  const words: number[] = []
  for (let i = 0; i < bits.length; i += 8) {
    let w = 0
    for (let j = 0; j < 8; j++) w = (w << 1) | bits[i + j]
    words.push(w)
  }
  const PAD = [0xec, 0x11]
  for (let i = 0; words.length < dataCodewords; i++) words.push(PAD[i % 2])

  /* split into blocks, compute EC, interleave */
  const blocks: number[][] = []
  let at = 0
  for (let i = 0; i < g1; i++) {
    blocks.push(words.slice(at, at + d1))
    at += d1
  }
  for (let i = 0; i < g2; i++) {
    blocks.push(words.slice(at, at + d2))
    at += d2
  }
  const ecs = blocks.map((b) => ecBytes(b, ecLen))

  const stream: number[] = []
  const maxData = Math.max(d1, d2)
  for (let i = 0; i < maxData; i++) {
    for (const b of blocks) if (i < b.length) stream.push(b[i])
  }
  for (let i = 0; i < ecLen; i++) {
    for (const e of ecs) stream.push(e[i])
  }

  /* matrix */
  const size = version * 4 + 17
  const m: number[][] = Array.from({ length: size }, () => new Array(size).fill(-1))

  const finder = (r: number, c: number) => {
    for (let i = -1; i <= 7; i++) {
      for (let j = -1; j <= 7; j++) {
        const rr = r + i
        const cc = c + j
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue
        const on =
          i >= 0 && i <= 6 && j >= 0 && j <= 6 &&
          (i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4))
        m[rr][cc] = on ? 1 : 0
      }
    }
  }
  finder(0, 0)
  finder(0, size - 7)
  finder(size - 7, 0)

  for (let i = 8; i < size - 8; i++) {
    const on = i % 2 === 0 ? 1 : 0
    m[6][i] = on
    m[i][6] = on
  }

  const onFinder = (r: number, c: number) =>
    (r <= 8 && c <= 8) || (r <= 8 && c >= size - 9) || (r >= size - 9 && c <= 8)
  for (const r of ALIGN[version - 1]) {
    for (const c of ALIGN[version - 1]) {
      if (onFinder(r, c)) continue
      for (let i = -2; i <= 2; i++) {
        for (let j = -2; j <= 2; j++) {
          m[r + i][c + j] = Math.max(Math.abs(i), Math.abs(j)) !== 1 ? 1 : 0
        }
      }
    }
  }

  m[size - 8][8] = 1 /* dark module */

  /* reserve format areas */
  const reserved: number[][] = []
  for (let i = 0; i < 9; i++) {
    if (m[8][i] < 0) { m[8][i] = 0; reserved.push([8, i]) }
    if (m[i][8] < 0) { m[i][8] = 0; reserved.push([i, 8]) }
  }
  for (let i = 0; i < 8; i++) {
    if (m[8][size - 1 - i] < 0) { m[8][size - 1 - i] = 0; reserved.push([8, size - 1 - i]) }
    if (m[size - 1 - i][8] < 0) { m[size - 1 - i][8] = 0; reserved.push([size - 1 - i, 8]) }
  }
  if (version >= 7) {
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 3; j++) {
        m[size - 11 + j][i] = 0
        m[i][size - 11 + j] = 0
        reserved.push([size - 11 + j, i], [i, size - 11 + j])
      }
    }
  }
  const isReserved = new Set(reserved.map(([r, c]) => r * size + c))

  /* place the stream */
  const dataBits: number[] = []
  for (const w of stream) for (let i = 7; i >= 0; i--) dataBits.push((w >> i) & 1)
  for (let i = 0; i < REMAINDER[version - 1]; i++) dataBits.push(0)

  let bi = 0
  let up = true
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--
    for (let k = 0; k < size; k++) {
      const row = up ? size - 1 - k : k
      for (const c of [col, col - 1]) {
        if (m[row][c] >= 0) continue
        m[row][c] = bi < dataBits.length ? dataBits[bi] : 0
        bi++
      }
    }
    up = !up
  }

  /* masks */
  const MASKS = [
    (r: number, c: number) => (r + c) % 2 === 0,
    (r: number) => r % 2 === 0,
    (r: number, c: number) => c % 3 === 0,
    (r: number, c: number) => (r + c) % 3 === 0,
    (r: number, c: number) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r: number, c: number) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r: number, c: number) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r: number, c: number) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ]

  const functional: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false))
  const mark = (r: number, c: number) => { if (r >= 0 && r < size && c >= 0 && c < size) functional[r][c] = true }
  for (let i = -1; i <= 7; i++) for (let j = -1; j <= 7; j++) {
    mark(i, j); mark(i, size - 7 + j); mark(size - 7 + i, j)
  }
  for (let i = 0; i < size; i++) { mark(6, i); mark(i, 6) }
  for (const r of ALIGN[version - 1]) for (const c of ALIGN[version - 1]) {
    if (onFinder(r, c)) continue
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) mark(r + i, c + j)
  }
  for (const [r, c] of reserved) mark(r, c)
  mark(size - 8, 8)

  const penalty = (g: number[][]) => {
    let score = 0
    for (let r = 0; r < size; r++) {
      let run = 1
      for (let c = 1; c < size; c++) {
        if (g[r][c] === g[r][c - 1]) run++
        else { if (run >= 5) score += run - 2; run = 1 }
      }
      if (run >= 5) score += run - 2
    }
    for (let c = 0; c < size; c++) {
      let run = 1
      for (let r = 1; r < size; r++) {
        if (g[r][c] === g[r - 1][c]) run++
        else { if (run >= 5) score += run - 2; run = 1 }
      }
      if (run >= 5) score += run - 2
    }
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = g[r][c]
        if (v === g[r][c + 1] && v === g[r + 1][c] && v === g[r + 1][c + 1]) score += 3
      }
    }
    const pat1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0]
    const pat2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1]
    const hit = (arr: number[], p: number[]) => p.every((v: number, i: number) => arr[i] === v)
    for (let r = 0; r < size; r++) {
      for (let c = 0; c + 11 <= size; c++) {
        const row = g[r].slice(c, c + 11)
        if (hit(row, pat1) || hit(row, pat2)) score += 40
      }
    }
    for (let c = 0; c < size; c++) {
      for (let r = 0; r + 11 <= size; r++) {
        const col = []
        for (let k = 0; k < 11; k++) col.push(g[r + k][c])
        if (hit(col, pat1) || hit(col, pat2)) score += 40
      }
    }
    let dark = 0
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) dark += g[r][c]
    const pct = (dark * 100) / (size * size)
    score += Math.floor(Math.abs(pct - 50) / 5) * 10
    return score
  }

  let best: number[][] = []
  let bestScore = Infinity
  for (let mask = 0; mask < 8; mask++) {
    const g = m.map((row) => row.slice())
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!functional[r][c] && MASKS[mask](r, c)) g[r][c] ^= 1
      }
    }
    /* format info: level M is 0b00 */
    const fmt = bch((0b00 << 3) | mask, 0b10100110111, 10) ^ 0b101010000010010
    for (let i = 0; i <= 5; i++) g[8][i] = (fmt >> (14 - i)) & 1
    g[8][7] = (fmt >> 8) & 1
    g[8][8] = (fmt >> 7) & 1
    g[7][8] = (fmt >> 6) & 1
    for (let i = 9; i <= 14; i++) g[14 - i][8] = (fmt >> (14 - i)) & 1
    for (let i = 0; i <= 7; i++) g[size - 1 - i][8] = (fmt >> i) & 1
    for (let i = 8; i <= 14; i++) g[8][size - 15 + i] = (fmt >> i) & 1
    g[size - 8][8] = 1
    if (version >= 7) {
      const vinfo = bch(version, 0b1111100100101, 12)
      for (let i = 0; i < 18; i++) {
        const bit = (vinfo >> i) & 1
        g[Math.floor(i / 3)][size - 11 + (i % 3)] = bit
        g[size - 11 + (i % 3)][Math.floor(i / 3)] = bit
      }
    }
    const sc = penalty(g)
    if (sc < bestScore) { bestScore = sc; best = g }
  }
  return best
}
// #endregion

/* Bars for a decorative barcode, from a string (stable per text). */
function barPath(text: string, w: number, h: number) {
  let d = ""
  let x = 0
  let seed = 7
  for (let i = 0; i < text.length; i++) seed = (seed * 31 + text.charCodeAt(i)) % 9973
  while (x < w) {
    seed = (seed * 1103 + 12345) % 9973
    const bw = 1 + (seed % 3) * 0.9
    if (x + bw > w) break
    d += "M" + x.toFixed(1) + " 0h" + bw.toFixed(1) + "v" + h + "h-" + bw.toFixed(1) + "z"
    x += bw + 1 + ((seed >> 3) % 3) * 0.8
  }
  return d
}

/* Seeded random, so the plastic creases are the same on every load. */
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

/* Paints the plastic's creases once, white on transparent, 2x the bag. */
function paintCrinkle(canvas: HTMLCanvasElement) {
  const k = 2
  canvas.width = BAG.w * k
  canvas.height = BAG.h * k
  const g = canvas.getContext("2d")
  if (!g) return
  const r = rng(20261214)
  g.scale(k, k)
  g.lineCap = "round"
  g.lineJoin = "round"
  /* soft patches where the film bulges */
  for (let i = 0; i < 9; i++) {
    const x = r() * BAG.w
    const y = r() * BAG.h
    const rad = 60 + r() * 140
    const grd = g.createRadialGradient(x, y, 0, x, y, rad)
    grd.addColorStop(0, "rgba(255,255,255," + (0.05 + r() * 0.06).toFixed(3) + ")")
    grd.addColorStop(1, "rgba(255,255,255,0)")
    g.fillStyle = grd
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  /* creases: a jittered curve drawn three times, broad and blurred, then a
     softer mid line, then (on some) a sharp bright core along part of it */
  const crease = (x0: number, y0: number, ang: number, len: number, a: number, wide: number, core: boolean) => {
    const pts: number[][] = []
    let x = x0
    let y = y0
    let th = ang
    const n = 8
    for (let i = 0; i <= n; i++) {
      pts.push([x, y])
      th += (r() - 0.5) * 0.5
      x += Math.cos(th) * (len / n)
      y += Math.sin(th) * (len / n)
    }
    const path = (from: number, to: number) => {
      g.beginPath()
      g.moveTo(pts[from][0], pts[from][1])
      for (let i = from + 1; i < to; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2
        const my = (pts[i][1] + pts[i + 1][1]) / 2
        g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my)
      }
      g.lineTo(pts[to][0], pts[to][1])
      g.stroke()
    }
    g.filter = "blur(" + (wide * 0.45).toFixed(1) + "px)"
    g.strokeStyle = "rgba(255,255,255," + (a * 0.32).toFixed(3) + ")"
    g.lineWidth = wide
    path(0, n)
    g.filter = "blur(" + (wide * 0.12).toFixed(1) + "px)"
    g.strokeStyle = "rgba(255,255,255," + (a * 0.4).toFixed(3) + ")"
    g.lineWidth = Math.max(1.5, wide * 0.2)
    path(0, n)
    if (core) {
      const from = Math.floor(r() * 3)
      const to = Math.min(n, from + 2 + Math.floor(r() * 2))
      g.filter = "blur(0.4px)"
      g.strokeStyle = "rgba(255,255,255," + Math.min(0.85, a * 1.4).toFixed(3) + ")"
      g.lineWidth = 1.1
      path(from, to)
      /* a specular glint where the fold turns */
      const [gx, gy] = pts[Math.floor((from + to) / 2)]
      g.filter = "blur(2.5px)"
      g.fillStyle = "rgba(255,255,255," + Math.min(0.7, a * 1.2).toFixed(3) + ")"
      g.beginPath()
      g.ellipse(gx, gy, 3 + r() * 6, 1.5 + r() * 2, r() * Math.PI, 0, Math.PI * 2)
      g.fill()
    }
    g.filter = "none"
  }
  /* broad folds: wide soft bands, a few with a short sharp edge */
  for (let i = 0; i < 12; i++) {
    const edge = r()
    const x0 = edge < 0.5 ? r() * BAG.w : edge < 0.75 ? 0 : BAG.w
    const y0 = edge < 0.5 ? (r() < 0.5 ? 40 : BAG.h) : r() * BAG.h
    const ang = Math.atan2(BAG.h / 2 - y0, BAG.w / 2 - x0) + (r() - 0.5) * 1.1
    crease(x0, y0, ang, 260 + r() * 420, 0.2 + r() * 0.22, 26 + r() * 34, r() < 0.45)
  }
  /* crumples where the film bunches at the seams */
  for (let c = 0; c < 7; c++) {
    const side = r()
    const cx = side < 0.3 ? 10 + r() * 34 : side < 0.6 ? BAG.w - 10 - r() * 34 : r() * BAG.w
    const cy = side < 0.6 ? 80 + r() * (BAG.h - 160) : side < 0.8 ? 64 + r() * 30 : BAG.h - 10 - r() * 34
    for (let i = 0; i < 4; i++) {
      crease(cx + (r() - 0.5) * 50, cy + (r() - 0.5) * 50, r() * Math.PI * 2, 28 + r() * 60, 0.22 + r() * 0.22, 8 + r() * 10, r() < 0.35)
    }
  }
}

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .2 0 0 0 0 .17 0 0 0 0 .12 0 0 0 .5 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>\")"

const CSS = [
  ".zb-root{position:relative;box-sizing:border-box;width:100%;overflow:hidden;isolation:isolate;font-family:Montserrat,ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none}",
  ".zb-root *,.zb-root *::before,.zb-root *::after{box-sizing:border-box}",
  ".zb-stage{position:absolute;inset:0;touch-action:pan-y}",
  ".zb-desk{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 38%,#202020 0%,#151515 55%,#0c0c0c 100%)}",
  ".zb-desk::after{content:'';position:absolute;inset:0;background-image:" + GRAIN + ";opacity:.35;mix-blend-mode:screen}",
  ".zb-world{position:absolute;left:50%;top:50%;width:0;height:0;transform-origin:0 0}",
  ".zb-bag{position:absolute;left:-300px;top:-410px;width:600px;height:820px;border-radius:20px 20px 26px 26px;background:linear-gradient(170deg,rgba(255,255,255,.06),rgba(255,255,255,.025) 40%,rgba(255,255,255,.045));box-shadow:0 46px 90px -20px rgba(0,0,0,.75),0 10px 26px rgba(0,0,0,.45)}",
  ".zb-intro .zb-bag,.zb-intro .zb-film,.zb-intro .zb-print,.zb-intro .zb-decor,.zb-intro .zb-pull{animation:zb-rise .9s cubic-bezier(.22,1,.36,1) both}",
  "@keyframes zb-rise{from{opacity:0;translate:0 34px}to{opacity:1;translate:0 0}}",
  ".zb-print{position:absolute;left:-300px;top:-410px;width:600px;height:820px;pointer-events:none}",
  ".zb-title{position:absolute;left:0;right:0;top:56px;text-align:center;font-family:Rubik,Montserrat,sans-serif;font-weight:900;font-size:46px;line-height:1;letter-spacing:.015em;color:#e2b62a;text-shadow:0 1px 0 rgba(0,0,0,.35)}",
  ".zb-spec{position:absolute;right:30px;top:94px;text-align:right;font-family:'Chakra Petch',monospace;font-weight:700;color:rgba(255,255,255,.34);line-height:1}",
  ".zb-spec b{display:inline-block;border:1.5px solid rgba(255,255,255,.32);border-radius:3px;padding:3px 5px 2px;font-size:15px;letter-spacing:.06em}",
  ".zb-spec i{display:block;font-style:normal;font-size:12px;letter-spacing:.14em;margin-top:8px}",
  ".zb-decor{position:absolute;left:-300px;top:-410px;width:600px;height:820px;border-radius:20px 20px 26px 26px;overflow:hidden;pointer-events:none}",
  ".zb-tape{position:absolute;height:22px;background:#e2b62a;color:#141414;font-weight:800;font-style:italic;font-size:11px;letter-spacing:.08em;line-height:22px;white-space:nowrap;overflow:hidden;box-shadow:0 2px 4px rgba(0,0,0,.35)}",
  ".zb-tape span{padding:0 10px}",
  ".zb-mask{position:absolute;width:104px;height:38px;background:linear-gradient(90deg,rgba(226,203,140,.92),rgba(236,216,160,.86) 50%,rgba(220,198,132,.92));clip-path:polygon(0 8%,6% 0,12% 10%,18% 2%,82% 3%,88% 12%,94% 1%,100% 9%,99% 92%,93% 100%,87% 90%,80% 98%,20% 96%,13% 88%,7% 99%,1% 90%);box-shadow:0 2px 3px rgba(0,0,0,.3)}",
  ".zb-mask::after{content:'';position:absolute;inset:0;background-image:" + GRAIN + ";opacity:.5;mix-blend-mode:multiply}",
  ".zb-piece{position:absolute;left:0;top:0;transform-origin:0 0;touch-action:none;outline:none;color:#141414;cursor:pointer;opacity:0}",
  ".zb-piece>.zb-face{position:absolute;inset:0;transition:box-shadow .5s ease}",
  ".zb-piece.is-out>.zb-face{box-shadow:0 22px 34px -12px rgba(0,0,0,.65),0 4px 10px rgba(0,0,0,.35)}",
  ".zb-piece.is-out{z-index:30}",
  ".zb-open .zb-piece{cursor:grab}",
  ".zb-open .zb-piece.is-drag{cursor:grabbing}",
  ".zb-piece:focus-visible>.zb-face{outline:3px solid #e2b62a;outline-offset:4px}",
  ".zb-film{position:absolute;left:-300px;top:-410px;width:600px;height:820px;border-radius:20px 20px 26px 26px;pointer-events:none;z-index:20;transition:opacity .32s ease;overflow:hidden}",
  ".zb-film.is-dip{opacity:.22}",
  ".zb-haze{position:absolute;inset:0;background:linear-gradient(160deg,rgba(210,214,222,.1),rgba(180,186,196,.04) 45%,rgba(220,224,230,.09))}",
  ".zb-crinkle{position:absolute;inset:0;background-size:100% 100%;opacity:.5}",
  ".zb-glint{position:absolute;inset:0;-webkit-mask-size:100% 100%;mask-size:100% 100%}",
  ".zb-light{position:absolute;left:-330px;top:-330px;width:660px;height:660px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,1),rgba(255,255,255,.55) 38%,rgba(255,255,255,0))}",
  ".zb-band{position:absolute;left:-60%;top:-20%;width:220%;height:140%;background:linear-gradient(112deg,rgba(255,255,255,0) 42%,rgba(255,255,255,.075) 47%,rgba(255,255,255,.02) 52%,rgba(255,255,255,0) 58%)}",
  ".zb-seal{position:absolute;inset:0;border-radius:inherit;border:1px solid rgba(255,255,255,.2);box-shadow:inset 0 0 0 9px rgba(255,255,255,.03),inset 0 0 0 10px rgba(255,255,255,.09),inset 0 -14px 24px -10px rgba(255,255,255,.08)}",
  ".zb-zip{position:absolute;left:0;top:28px;width:600px;height:40px;max-width:none;overflow:visible}",
  ".zb-pull{position:absolute;left:0;top:0;width:34px;height:46px;margin:-14px 0 0 -17px;z-index:50;touch-action:none;cursor:grab;border-radius:8px 8px 12px 12px;background:linear-gradient(180deg,rgba(250,250,252,.9),rgba(196,200,208,.82));box-shadow:0 6px 10px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.9),inset 0 -2px 4px rgba(0,0,0,.18)}",
  ".zb-pull::before{content:'';position:absolute;left:50%;top:21px;width:12px;height:14px;margin-left:-6px;border-radius:6px;background:#141414;box-shadow:inset 0 2px 2px rgba(0,0,0,.6)}",
  ".zb-pull::after{content:'';position:absolute;left:-14px;right:-14px;top:-16px;bottom:-4px}",
  ".zb-pull.is-drag{cursor:grabbing}",
  ".zb-backdrop{position:absolute;left:-6000px;top:-6000px;width:12000px;height:12000px;z-index:60;background:rgba(8,8,8,.72);opacity:0;pointer-events:none;transition:opacity .4s ease}",
  ".zb-backdrop.is-on{opacity:1;pointer-events:auto;cursor:zoom-out}",
  ".zb-ui{position:absolute;left:clamp(14px,3.2vw,32px);bottom:clamp(14px,3.2vw,30px);z-index:80;display:flex;flex-direction:column;align-items:flex-start;gap:9px;max-width:min(300px,calc(100% - 28px))}",
  ".zb-cta{appearance:none;border:0;display:inline-flex;align-items:center;gap:9px;height:42px;padding:0 17px 0 13px;border-radius:999px;background:#e2b62a;color:#141414;font:800 13px/1 Montserrat,ui-sans-serif,system-ui,sans-serif;letter-spacing:.01em;cursor:pointer;box-shadow:0 8px 20px -8px rgba(226,182,42,.6);transition:transform .16s cubic-bezier(.23,1,.32,1),background-color .2s ease}",
  ".zb-cta:active{transform:scale(.97)}",
  ".zb-cta:focus-visible{outline:2px solid #f2efe8;outline-offset:3px}",
  "@media (hover:hover) and (pointer:fine){.zb-cta:hover{background:#efc63a}}",
  ".zb-cta svg{width:18px;height:18px;flex:none}",
  ".zb-hint{font:500 12px/1.35 Montserrat,ui-sans-serif,system-ui,sans-serif;color:rgba(242,239,232,.62);margin:0;padding-left:4px}",
  ".zb-ui{transition:opacity .5s ease .2s}",
  ".zb-intro .zb-ui{opacity:0}",
  /* ID card */
  ".zb-card{background:#e4e4e2;border-radius:9px}",
  ".zb-card::after{content:'';position:absolute;inset:0;border-radius:inherit;background-image:" + GRAIN + ";opacity:.22;mix-blend-mode:multiply;pointer-events:none}",
  ".zb-photo{position:absolute;left:14px;top:16px;width:120px;height:174px;border-radius:5px;overflow:hidden;background:#2b2b2b}",
  ".zb-photo img{display:block;width:100%;height:100%;max-width:none;object-fit:cover;filter:grayscale(1) contrast(1.05)}",
  ".zb-mono{position:absolute;left:-20px;top:-24px;width:60px;height:52px;border-radius:7px;background:#e2b62a;display:grid;place-items:center;box-shadow:0 4px 8px rgba(0,0,0,.35)}",
  ".zb-name{position:absolute;left:148px;top:15px;font-family:Rubik,Montserrat,sans-serif;font-weight:900;font-size:24px;line-height:1;letter-spacing:.01em;white-space:nowrap}",
  ".zb-name sup{font-size:10px;vertical-align:top;margin-left:2px;position:relative;top:2px}",
  ".zb-sub{position:absolute;left:149px;top:43px;font-size:9.5px;font-weight:700;letter-spacing:.42em;white-space:nowrap}",
  ".zb-bio{position:absolute;left:148px;top:60px;width:232px;font-size:9.5px;font-weight:600;line-height:1.32;letter-spacing:.01em;margin:0}",
  ".zb-facts{position:absolute;left:148px;top:104px;width:232px;border:1.3px solid #141414;display:grid;grid-template-columns:1fr 1.25fr 1.05fr;font-size:9.5px;line-height:1}",
  ".zb-facts span{padding:4px 4px;white-space:nowrap}",
  ".zb-facts .h{font-weight:800;border-bottom:1.3px solid #141414}",
  ".zb-facts .v{font-weight:500}",
  ".zb-links{position:absolute;left:148px;top:144px;margin:0;padding:0;list-style:none;display:grid;gap:5px;font-size:9.5px;font-weight:700}",
  ".zb-links li{display:flex;align-items:center;gap:6px;white-space:nowrap}",
  ".zb-links a{color:inherit;text-decoration:none}",
  ".zb-links a:hover{text-decoration:underline}",
  ".zb-links svg{width:12px;height:12px;flex:none}",
  ".zb-qr{position:absolute;right:12px;bottom:12px;width:52px;height:52px;max-width:none}",
  ".zb-scan{position:absolute;right:67px;bottom:12px;writing-mode:vertical-rl;transform:rotate(180deg);font-size:8px;font-weight:800;letter-spacing:.18em}",
  /* holographic pieces */
  ".zb-holo{border-radius:6px;overflow:visible}",
  ".zb-foil{position:absolute;inset:0;border-radius:6px;overflow:hidden;background:linear-gradient(125deg,#5ef2d8,#7b8cff 22%,#ff8ad8 40%,#ffe58a 58%,#62f0ff 76%,#b68bff);background-size:260% 260%;background-position:calc(50% + var(--hx,0) * 40%) calc(50% + var(--hy,0) * 30%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.5)}",
  ".zb-foil::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(60deg,rgba(255,255,255,.16) 0 2px,rgba(255,255,255,0) 2px 6px),repeating-linear-gradient(-60deg,rgba(0,0,0,.08) 0 1px,rgba(0,0,0,0) 1px 6px)}",
  ".zb-holo-tag{position:absolute;left:10px;right:10px;bottom:10px;background:rgba(20,20,20,.82);color:#f2efe8;border-radius:3px;padding:5px 6px;font-family:'Chakra Petch',monospace;font-weight:700;font-size:10px;letter-spacing:.12em;line-height:1.15}",
  ".zb-holo-mark{position:absolute;left:50%;top:16px;width:52px;height:52px;margin-left:-26px}",
  ".zb-note{position:absolute;left:66px;top:108px;width:92px;height:62px;color:#e2b62a}",
  ".zb-note span{position:absolute;left:4px;top:24px;font-family:Caveat,'Comic Sans MS',cursive;font-weight:600;font-size:21px;line-height:1;transform:rotate(-8deg);white-space:nowrap}",
  ".zb-note svg{position:absolute;left:52px;top:-30px;width:56px;height:40px;overflow:visible}",
  ".zb-sticker{border-radius:50%}",
  ".zb-sticker .zb-foil{border-radius:50%}",
  ".zb-sticker text{font-family:'Chakra Petch',monospace;font-weight:700;font-size:9.5px;letter-spacing:.2em;fill:rgba(20,20,20,.78)}",
  /* ticket */
  ".zb-ticket{background:#ddb426;-webkit-mask:radial-gradient(circle 9px at 0 268px,transparent 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 9px at 100% 268px,transparent 98%,#000) right/51% 100% no-repeat;mask:radial-gradient(circle 9px at 0 268px,transparent 98%,#000) left/51% 100% no-repeat,radial-gradient(circle 9px at 100% 268px,transparent 98%,#000) right/51% 100% no-repeat;border-radius:3px}",
  ".zb-ticket::after{content:'';position:absolute;inset:0;background-image:" + GRAIN + ";opacity:.45;mix-blend-mode:multiply;pointer-events:none}",
  ".zb-tk-no{position:absolute;left:12px;right:12px;top:9px;font-family:'Chakra Petch',monospace;font-weight:700;font-size:12px;letter-spacing:.12em;padding-bottom:6px;border-bottom:1.5px solid #141414;white-space:nowrap}",
  ".zb-tk-rot{position:absolute;left:0;top:264px;width:236px;height:152px;transform-origin:0 0;transform:rotate(-90deg)}",
  ".zb-tk-school{position:absolute;left:10px;top:10px;font-family:'Chakra Petch',monospace;font-weight:700;font-size:20px;letter-spacing:.16em;line-height:1;white-space:nowrap}",
  ".zb-tk-uni{position:absolute;left:12px;top:35px;font-family:'Chakra Petch',monospace;font-weight:600;font-size:9.5px;letter-spacing:.88em;white-space:nowrap}",
  ".zb-tk-fac{position:absolute;left:10px;top:56px;font-family:'Chakra Petch',monospace;font-weight:600;font-size:11.5px;letter-spacing:.12em;line-height:1.25;white-space:nowrap}",
  ".zb-tk-band{position:absolute;left:10px;right:76px;top:94px;height:48px;border-top:1.5px solid #141414;padding-top:6px}",
  ".zb-tk-band b{display:block;font-weight:900;font-size:12.5px;letter-spacing:.02em;line-height:1;white-space:nowrap}",
  ".zb-tk-band span{display:block;font-weight:600;font-size:10.5px;margin-top:6px;white-space:nowrap}",
  ".zb-tk-years{position:absolute;right:10px;top:58px;width:58px;text-align:right;font-family:'Chakra Petch',monospace;font-weight:700;font-size:20px;line-height:1.02;border-left:1.5px solid #141414;padding-left:6px}",
  ".zb-tk-years small{display:block;font-size:9.5px;font-weight:600;letter-spacing:.1em;margin:2px 0}",
  ".zb-tk-perf{position:absolute;left:12px;right:12px;top:267px;border-top:2px dashed rgba(20,20,20,.55)}",
  ".zb-tk-stub{position:absolute;left:12px;right:12px;top:276px;bottom:8px}",
  ".zb-tk-edu{position:absolute;left:44px;top:0;font-family:'Chakra Petch',monospace;font-weight:700;font-size:15px;letter-spacing:.16em;line-height:1}",
  ".zb-tk-mark{position:absolute;left:0;top:2px;width:34px;height:44px}",
  ".zb-tk-serial{position:absolute;left:0;right:0;top:54px;font-size:9.5px;font-weight:700;letter-spacing:.06em;text-align:center}",
  ".zb-tk-bars{position:absolute;left:0;top:67px;width:128px;height:20px;max-width:none}",
  ".zb-tk-digits{position:absolute;left:0;right:0;top:90px;text-align:center;font-family:'Chakra Petch',monospace;font-weight:600;font-size:10px;line-height:12px;letter-spacing:.34em}",
  /* barcode label */
  ".zb-label{background:#d6e8f6;border-radius:3px;padding:5px 7px;box-shadow:inset 0 0 0 1px rgba(30,60,90,.25)}",
  ".zb-label svg{display:block;width:74px;height:20px;max-width:none}",
  ".zb-label span{display:block;margin-top:3px;font-family:'Chakra Petch',monospace;font-weight:700;font-size:9.5px;letter-spacing:.12em;color:#16314a}",
  /* work sheet */
  ".zb-sheet{background:#e8e5e2;border-radius:2px}",
  ".zb-sheet::before{content:'';position:absolute;inset:0;background:linear-gradient(97deg,rgba(0,0,0,0) 30%,rgba(0,0,0,.05) 31%,rgba(255,255,255,.35) 32%,rgba(0,0,0,0) 34%),linear-gradient(8deg,rgba(0,0,0,0) 62%,rgba(0,0,0,.04) 63%,rgba(255,255,255,.3) 64%,rgba(0,0,0,0) 66%);pointer-events:none}",
  ".zb-sheet::after{content:'';position:absolute;inset:0;background-image:" + GRAIN + ";opacity:.42;mix-blend-mode:multiply;pointer-events:none}",
  ".zb-sh-tag{position:absolute;left:50%;top:12px;transform:translateX(-50%);background:#c4def0;border:1.5px solid #1f4d74;color:#16314a;font-weight:800;font-size:11px;letter-spacing:.04em;padding:4px 9px;white-space:nowrap}",
  ".zb-row{position:absolute;left:14px;right:14px;height:84px;border-top:1.3px solid rgba(20,20,20,.45)}",
  ".zb-row-logo{position:absolute;top:8px;width:74px;height:62px;max-width:none}",
  ".zb-row-role{position:absolute;top:8px;height:64px;writing-mode:vertical-rl;transform:rotate(180deg);font-weight:800;font-size:9.5px;line-height:1.15;letter-spacing:.02em;white-space:nowrap}",
  ".zb-row-dates{position:absolute;top:8px;display:flex;align-items:flex-end;gap:7px;font-family:'Chakra Petch',monospace;font-weight:700;font-size:17px;line-height:1;white-space:nowrap}",
  ".zb-row-dates small{display:block;font-family:Montserrat,sans-serif;font-size:9.5px;font-weight:600;text-align:center;margin-bottom:2px}",
  ".zb-row-dates svg{width:16px;height:10px;margin-bottom:3px}",
  ".zb-row-notes{position:absolute;top:42px;margin:0;font-size:9.5px;line-height:1.3;white-space:nowrap}",
  ".zb-row-notes b{display:block;font-weight:800;font-style:italic}",
  ".zb-row-notes span{display:block;font-weight:500;font-style:italic;padding-left:6px}",
  ".zb-dot{position:absolute;width:48px;height:48px;border-radius:50%}",
  /* skills */
  ".zb-skills{background:#1b1b1b;color:#f2efe8;border-radius:2px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.06)}",
  ".zb-sk-frame{position:absolute;inset:9px;border:1.3px solid rgba(242,239,232,.75)}",
  ".zb-sk-craft{position:absolute;left:22px;top:20px;font-weight:700;font-size:12px}",
  ".zb-sk-icons{position:absolute;left:18px;top:44px;display:flex;gap:8px}",
  ".zb-sk-icons div{width:56px;text-align:center;font-size:9.5px;line-height:1.2;font-weight:500;color:rgba(242,239,232,.85)}",
  ".zb-sk-icons svg{display:block;width:28px;height:28px;margin:0 auto 5px;border:1.3px solid rgba(242,239,232,.85);border-radius:3px;padding:5px;overflow:visible}",
  ".zb-sk-div{position:absolute;left:206px;top:20px;bottom:46px;border-left:1.3px solid rgba(242,239,232,.6)}",
  ".zb-sk-tools{position:absolute;left:220px;top:20px;font-size:9.5px;font-weight:600;line-height:1.2}",
  ".zb-sk-tiles{position:absolute;left:268px;top:18px;display:flex;gap:6px}",
  ".zb-sk-tiles svg{display:block;width:30px;height:30px;border:1.3px solid rgba(242,239,232,.85);border-radius:3px;padding:6px;overflow:visible}",
  ".zb-sk-word{position:absolute;left:226px;top:58px;font-weight:900;font-style:italic;font-size:42px;line-height:1;letter-spacing:-.01em;white-space:nowrap}",
  ".zb-sk-word sup{font-size:14px;font-style:normal;font-weight:700;vertical-align:top;position:relative;top:2px;margin-left:2px}",
  ".zb-sk-line{position:absolute;left:20px;right:20px;bottom:40px;border-top:1.3px solid rgba(242,239,232,.6)}",
  ".zb-sk-lang{position:absolute;left:22px;bottom:19px;font-weight:700;font-size:11px;white-space:nowrap}",
  /* reduced motion: no travel, no intro drop */
  "@media (prefers-reduced-motion:reduce){.zb-intro .zb-bag,.zb-intro .zb-film,.zb-intro .zb-print,.zb-intro .zb-decor,.zb-intro .zb-pull{animation:none}.zb-film{transition:none}}",
].join("")

type Tween = { from: number; to: number; t0: number; dur: number; done?: () => void }

const ease = (t: number) => 1 - Math.pow(1 - t, 3)
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function poseTransform(p: Pose, k = 1) {
  return "translate(" + p.x.toFixed(2) + "px," + p.y.toFixed(2) + "px) rotate(" + p.r.toFixed(2) + "deg) scale(" + k.toFixed(4) + ") translate(-50%,-50%)"
}

/* Stacking inside the bag; lifted pieces keep the same order, 30 higher. */
const BASE_Z: Record<PieceId, number> = { ticket: 11, holo: 12, sheet: 12, card: 13, skills: 14, barcode: 15, sticker: 16 }

const DEFAULT_CLIENTS: ZipbagClient[] = [
  { name: "Client 1", from: "2021", to: "2022", role: ["DESIGN ENGINEER", "MOTION"], notes: ["component APIs", "shipping every week"] },
  { name: "Client 2", from: "2022", to: "2024", role: ["FRONTEND", "PROTOTYPER"], notes: ["prototypes at speed", "a design system", "running reviews"] },
  { name: "Client 3", from: "2024", to: "NOW", role: ["DESIGN ENGINEER", "UI LEAD"], notes: [] },
]

export default function ZipbagResume({
  height = "100svh",
  name = "KEDHARESWER",
  role = "DESIGN ENGINEER",
  bio = ["I BUILD INTERFACE PIECES THAT MOVE:", "DRAWN, TESTED AND SHIPPED BY HAND,", "ONE COMPONENT AT A TIME."],
  photo,
  portfolioUrl = "https://kedhar.pages.dev",
  profileUrl = "https://21st.dev/@kedhareswer",
  email = "kedhareswer.12110626@gmail.com",
  clients = DEFAULT_CLIENTS,
  defaultOpen = false,
  className,
}: ZipbagResumeProps) {
  const uid = "zb" + React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const qr = React.useMemo(() => qrMatrix(portfolioUrl), [portfolioUrl])
  const qrPath = React.useMemo(() => {
    if (!qr || qr.length === 0) return { d: "", n: 1 }
    const quiet = 2
    let d = ""
    for (let r = 0; r < qr.length; r++) for (let c = 0; c < qr.length; c++) if (qr[r][c] === 1) d += "M" + (c + quiet) + " " + (r + quiet) + "h1v1h-1z"
    return { d, n: qr.length + quiet * 2 }
  }, [qr])

  const rootRef = React.useRef(null as HTMLDivElement | null)
  const stageRef = React.useRef(null as HTMLDivElement | null)
  const worldRef = React.useRef(null as HTMLDivElement | null)
  const filmGlint = React.useRef(null as HTMLDivElement | null)
  const lightRef = React.useRef(null as HTMLDivElement | null)
  const bandRef = React.useRef(null as HTMLDivElement | null)
  const crinkleRef = React.useRef(null as HTMLDivElement | null)
  const pullRef = React.useRef(null as HTMLDivElement | null)
  const zipTop = React.useRef(null as SVGPathElement | null)
  const zipBot = React.useRef(null as SVGPathElement | null)
  const zipGapRef = React.useRef(null as SVGPathElement | null)
  const pieceEls = React.useRef({} as Record<string, HTMLDivElement | null>)
  const holoEls = React.useRef([] as (HTMLDivElement | null)[])

  const [stage, setStage] = React.useState({ w: 0, h: 0 })
  const [phase, setPhase] = React.useState("pre" as "pre" | "intro" | "closed" | "opening" | "open" | "closing")
  const [out, setOut] = React.useState(false)
  const [dip, setDip] = React.useState(false)
  const [spread, setSpread] = React.useState(false)
  const [inspect, setInspect] = React.useState(null as PieceId | null)

  const layout = layoutFor(stage.w, stage.h)
  const s = stage.w ? fitScale(stage.w, stage.h, spread && layout === "wide") : 0.5

  /* live values the handlers read without re-rendering */
  const live = React.useRef({
    s: 0.5,
    stage: { w: 0, h: 0 },
    layout: "wide" as "wide" | "tall",
    phase: "pre" as string,
    pull: PULL.open as number,
    pullTween: null as Tween | null,
    pose: {} as Record<string, Pose>,
    z: {} as Record<string, number>,
    zTop: 50,
    timers: [] as number[],
    reduce: false,
    touched: false,
    light: { x: 420, y: 160, tx: 420, ty: 160 },
    raf: 0,
    last: 0,
    drag: null as null | { id: PieceId; pid: number; sx: number; sy: number; ox: number; oy: number; moved: boolean },
    pullDrag: null as null | { pid: number; sx: number; p0: number; moved: boolean },
    inspect: null as PieceId | null,
  })
  live.current.s = s
  live.current.stage = stage
  live.current.layout = layout
  live.current.phase = phase
  live.current.inspect = inspect

  /* ---------- placement ---------- */
  const place = React.useCallback((id: PieceId, p: Pose, ms: number, delay = 0, k = 1) => {
    const el = pieceEls.current[id]
    live.current.pose[id] = p
    if (!el) return
    el.style.transition = ms > 0 && !live.current.reduce ? "transform " + ms + "ms cubic-bezier(.22,1,.36,1) " + delay + "ms, opacity .45s ease " + delay + "ms" : "opacity .3s ease"
    el.style.transform = poseTransform(p, k)
    el.style.opacity = "1"
  }, [])

  const targetFor = React.useCallback((id: PieceId) => {
    return live.current.layout === "wide" ? SPREAD[id] : LIFT[id]
  }, [])

  /* ---------- the zip ---------- */
  const drawZip = React.useCallback((pull: number) => {
    live.current.pull = pull
    const step = 10
    let top = ""
    let bot = ""
    let gapTop = ""
    let gapBot = ""
    for (let x = -300; x <= 300; x += step) {
      const g = zipGap(x, pull)
      const yt = 18 - g / 2
      const yb = 22 + g / 2
      top += (x === -300 ? "M" : "L") + x + " " + yt.toFixed(2)
      bot += (x === -300 ? "M" : "L") + x + " " + yb.toFixed(2)
      gapTop += (x === -300 ? "M" : "L") + x + " " + (yt + 1.2).toFixed(2)
      gapBot = "L" + x + " " + (yb - 1.2).toFixed(2) + gapBot
    }
    zipTop.current?.setAttribute("d", top)
    zipBot.current?.setAttribute("d", bot)
    zipGapRef.current?.setAttribute("d", gapTop + gapBot + "Z")
    if (pullRef.current) pullRef.current.style.transform = "translate(" + pull.toFixed(2) + "px,-362px)"
  }, [])

  const tweenPull = React.useCallback((to: number, dur: number, done?: () => void) => {
    const L = live.current
    if (L.reduce || dur <= 0) {
      L.pullTween = null
      drawZip(to)
      done?.()
      return
    }
    L.pullTween = { from: L.pull, to, t0: performance.now(), dur, done }
    kick()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawZip])

  /* ---------- one frame loop for light, holo foil and the zip tween ---------- */
  const frame = React.useCallback((now: number) => {
    const L = live.current
    L.raf = 0
    const dt = Math.min(0.05, Math.max(0, (now - (L.last || now)) / 1000))
    L.last = now
    let busy = false
    const a = 1 - Math.exp(-dt / 0.32)
    const li = L.light
    li.x += (li.tx - li.x) * a
    li.y += (li.ty - li.y) * a
    if (Math.abs(li.tx - li.x) > 0.3 || Math.abs(li.ty - li.y) > 0.3) busy = true
    if (lightRef.current) lightRef.current.style.transform = "translate(" + li.x.toFixed(1) + "px," + li.y.toFixed(1) + "px)"
    const nx = (li.x - BAG.w / 2) / (BAG.w / 2)
    const ny = (li.y - BAG.h / 2) / (BAG.h / 2)
    if (bandRef.current) bandRef.current.style.transform = "translate(" + (nx * 90).toFixed(1) + "px," + (ny * 40).toFixed(1) + "px)"
    for (const h of holoEls.current) {
      if (!h) continue
      h.style.setProperty("--hx", nx.toFixed(3))
      h.style.setProperty("--hy", ny.toFixed(3))
    }
    const tw = L.pullTween
    if (tw) {
      const t = Math.min(1, (now - tw.t0) / tw.dur)
      drawZip(tw.from + (tw.to - tw.from) * easeInOut(t))
      if (t >= 1) {
        L.pullTween = null
        tw.done?.()
      } else busy = true
    }
    if (busy) kick()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawZip])

  function kick() {
    const L = live.current
    if (!L.raf) {
      L.last = 0
      L.raf = requestAnimationFrame(frame)
    }
  }

  const later = (fn: () => void, ms: number) => {
    const L = live.current
    if (L.reduce) ms = Math.min(ms, 30)
    L.timers.push(window.setTimeout(fn, ms))
  }
  const clearTimers = () => {
    for (const t of live.current.timers) clearTimeout(t)
    live.current.timers = []
  }

  /* ---------- open / close ---------- */
  const open = React.useCallback(() => {
    const L = live.current
    if (L.phase !== "closed") return
    clearTimers()
    L.phase = "opening"
    setPhase("opening")
    const sch = openSchedule()
    const left = Math.abs(L.pull - PULL.open) / (PULL.sealed - PULL.open)
    tweenPull(PULL.open, TIMING.zip * Math.max(0.15, left))
    later(() => setDip(true), sch.zipEnd)
    later(() => {
      setOut(true)
      setSpread(true)
      ORDER.forEach((id, i) => place(id, targetFor(id), TIMING.travel, i * TIMING.stagger))
    }, sch.lift)
    later(() => setDip(false), sch.filmBack)
    later(() => setPhase("open"), sch.settle)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, targetFor, tweenPull])

  const close = React.useCallback(() => {
    const L = live.current
    if (L.phase !== "open") return
    clearTimers()
    L.phase = "closing"
    setPhase("closing")
    setInspect(null)
    const sch = closeSchedule()
    setDip(true)
    later(() => {
      setSpread(false)
      ORDER.slice().reverse().forEach((id, i) => place(id, HOME[id], TIMING.travel, i * TIMING.stagger))
    }, sch.home)
    later(() => {
      setOut(false)
      for (const id of ORDER) {
        L.z[id] = 0
        const el = pieceEls.current[id]
        if (el) el.style.zIndex = String(BASE_Z[id])
      }
      setDip(false)
    }, sch.under)
    later(() => tweenPull(PULL.sealed, TIMING.zip), sch.zip)
    later(() => setPhase("closed"), sch.done)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, tweenPull])

  /* ---------- inspect ---------- */
  const showInspect = React.useCallback((id: PieceId | null) => {
    const L = live.current
    const prev = L.inspect
    if (prev && prev !== id) {
      const el = pieceEls.current[prev]
      if (el) {
        el.style.transition = "transform " + TIMING.inspect + "ms cubic-bezier(.22,1,.36,1)"
        el.style.transform = poseTransform(L.pose[prev])
        window.setTimeout(() => {
          if (live.current.inspect !== prev && el) el.style.zIndex = String(L.z[prev] || 30 + BASE_Z[prev])
        }, TIMING.inspect)
      }
    }
    setInspect(id)
    if (!id) return
    const el = pieceEls.current[id]
    if (!el) return
    const k = inspectScale(id, L.stage.w, L.stage.h, L.s)
    el.style.zIndex = "70"
    el.style.transition = L.reduce ? "none" : "transform " + TIMING.inspect + "ms cubic-bezier(.22,1,.36,1)"
    el.style.transform = poseTransform({ x: 0, y: 0, r: 0 }, k)
  }, [])

  /* ---------- mount: measure, fonts, crinkle, intro ---------- */
  React.useLayoutEffect(() => {
    const st = stageRef.current
    if (!st) return
    const ro = new ResizeObserver(() => setStage({ w: st.clientWidth, h: st.clientHeight }))
    ro.observe(st)
    setStage({ w: st.clientWidth, h: st.clientHeight })
    return () => ro.disconnect()
  }, [])

  React.useEffect(() => {
    let url = ""
    let gone = false
    const c = document.createElement("canvas")
    paintCrinkle(c)
    c.toBlob((b) => {
      if (!b || gone) return
      url = URL.createObjectURL(b)
      const v = "url(" + url + ")"
      if (crinkleRef.current) crinkleRef.current.style.backgroundImage = v
      if (filmGlint.current) {
        filmGlint.current.style.maskImage = v
        filmGlint.current.style.setProperty("-webkit-mask-image", v)
      }
    })
    return () => {
      gone = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [])

  React.useEffect(() => {
    const L = live.current
    L.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let cancelled = false
    const startAt = (fn: () => void) => {
      const fonts = (document as Document & { fonts?: FontFaceSet }).fonts
      let fired = false
      const go = () => {
        if (fired || cancelled) return
        fired = true
        fn()
      }
      window.setTimeout(go, 1600)
      if (fonts && fonts.load) {
        Promise.all(["900 24px Rubik", "800 13px Montserrat", "700 17px 'Chakra Petch'", "600 21px Caveat"].map((f) => fonts.load(f).catch(() => null)))
          .then(() => fonts.ready)
          .then(go, go)
      } else go()
    }

    if (defaultOpen) {
      drawZip(PULL.open)
      for (const id of ORDER) place(id, HOME[id], 0)
      startAt(() => {
        setPhase("closed")
        live.current.phase = "closed"
        open()
      })
      return () => {
        cancelled = true
        clearTimers()
      }
    }

    if (L.reduce) {
      drawZip(PULL.sealed)
      for (const id of ORDER) place(id, HOME[id], 0)
      setPhase("closed")
      return () => clearTimers()
    }

    drawZip(PULL.open)
    for (const id of ORDER) {
      const el = pieceEls.current[id]
      const h = HOME[id]
      if (el) {
        el.style.transition = "none"
        el.style.transform = poseTransform({ x: h.x, y: h.y - 640, r: h.r - 6 })
        el.style.opacity = "0"
      }
    }
    startAt(() => {
      setPhase("intro")
      /* pieces drop in through the open mouth, biggest first */
      const drop: PieceId[] = ["ticket", "card", "sheet", "skills", "holo", "barcode", "sticker"]
      drop.forEach((id, i) => {
        later(() => place(id, HOME[id], TIMING.introDrop), 380 + i * TIMING.introGap)
      })
      const sealAt = 380 + (drop.length - 1) * TIMING.introGap + TIMING.introDrop - 120
      later(() => tweenPull(PULL.sealed, TIMING.zip + 280), sealAt)
      later(() => {
        setPhase("closed")
        if (window.matchMedia("(hover: none)").matches) {
          later(() => {
            if (!live.current.touched) open()
          }, 2600)
        }
      }, sealAt + TIMING.zip + 300)
    })
    return () => {
      cancelled = true
      clearTimers()
      if (L.raf) cancelAnimationFrame(L.raf)
      L.raf = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* the world's scale follows the stage; it eases while pieces travel */
  React.useLayoutEffect(() => {
    const w = worldRef.current
    if (!w) return
    const moving = phase === "opening" || phase === "closing"
    w.style.transition = moving && !live.current.reduce ? "transform " + (TIMING.travel + 200) + "ms cubic-bezier(.45,0,.2,1)" : "none"
    w.style.transform = "scale(" + s.toFixed(4) + ")"
  }, [s, phase])

  /* a resize between wide and tall re-targets open pieces */
  const lastLayout = React.useRef(layout)
  React.useEffect(() => {
    if (lastLayout.current === layout) return
    lastLayout.current = layout
    if (phase === "open") ORDER.forEach((id) => place(id, targetFor(id), TIMING.travel))
    if (inspect) showInspect(inspect)
  }, [layout, phase, inspect, place, targetFor, showInspect])

  React.useEffect(() => {
    if (!inspect) return
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") showInspect(null)
    }
    window.addEventListener("keydown", k)
    return () => window.removeEventListener("keydown", k)
  }, [inspect, showInspect])

  /* ---------- pointer ---------- */
  const toWorld = (cx: number, cy: number) => {
    const st = stageRef.current
    const L = live.current
    if (!st) return { x: 0, y: 0 }
    const r = st.getBoundingClientRect()
    return { x: (cx - r.left - r.width / 2) / L.s, y: (cy - r.top - r.height / 2) / L.s }
  }

  const onStageMove = (e: React.PointerEvent) => {
    const L = live.current
    const p = toWorld(e.clientX, e.clientY)
    L.light.tx = Math.max(-200, Math.min(BAG.w + 200, p.x + BAG.w / 2))
    L.light.ty = Math.max(-200, Math.min(BAG.h + 200, p.y + BAG.h / 2))
    kick()
    const d = L.drag
    if (d && d.pid === e.pointerId) {
      const dx = p.x - d.sx
      const dy = p.y - d.sy
      if (!d.moved && Math.hypot(dx, dy) * L.s > 5) {
        d.moved = true
        pieceEls.current[d.id]?.classList.add("is-drag")
      }
      if (d.moved) {
        const half = { w: L.stage.w / (2 * L.s), h: L.stage.h / (2 * L.s) }
        const cur = L.pose[d.id]
        const z = SIZE[d.id]
        place(d.id, clampPose({ x: d.ox + dx, y: d.oy + dy, r: cur.r }, half.w, half.h, z.w / 2 + 10, z.h / 2 + 10), 0)
      }
    }
    const pd = L.pullDrag
    if (pd && pd.pid === e.pointerId) {
      const dx = p.x - pd.sx
      if (Math.abs(dx) * L.s > 3) pd.moved = true
      drawZip(Math.max(PULL.open, Math.min(PULL.sealed, pd.p0 + dx)))
    }
  }

  const onPieceDown = (id: PieceId) => (e: React.PointerEvent) => {
    const L = live.current
    L.touched = true
    if (e.button !== 0) return
    if (L.inspect) return
    if (L.phase !== "open") return
    e.stopPropagation()
    const p = toWorld(e.clientX, e.clientY)
    const pose = L.pose[id]
    L.drag = { id, pid: e.pointerId, sx: p.x, sy: p.y, ox: pose.x, oy: pose.y, moved: false }
    L.zTop += 1
    L.z[id] = L.zTop
    const el = pieceEls.current[id]
    if (el) el.style.zIndex = String(L.zTop)
    try {
      stageRef.current?.setPointerCapture(e.pointerId)
    } catch {
      /* synthetic pointers have nothing to capture */
    }
  }

  const onPullDown = (e: React.PointerEvent) => {
    const L = live.current
    L.touched = true
    if (e.button !== 0) return
    if (L.phase !== "closed" && L.phase !== "open") return
    e.stopPropagation()
    clearTimers()
    L.pullTween = null
    const p = toWorld(e.clientX, e.clientY)
    L.pullDrag = { pid: e.pointerId, sx: p.x, p0: L.pull, moved: false }
    pullRef.current?.classList.add("is-drag")
    try {
      stageRef.current?.setPointerCapture(e.pointerId)
    } catch {
      /* synthetic pointers have nothing to capture */
    }
  }

  const onStageUp = (e: React.PointerEvent) => {
    const L = live.current
    const d = L.drag
    if (d && d.pid === e.pointerId) {
      L.drag = null
      pieceEls.current[d.id]?.classList.remove("is-drag")
      if (!d.moved) showInspect(d.id)
      return
    }
    const pd = L.pullDrag
    if (pd && pd.pid === e.pointerId) {
      L.pullDrag = null
      pullRef.current?.classList.remove("is-drag")
      const mid = (PULL.open + PULL.sealed) / 2
      if (L.phase === "closed") {
        if (!pd.moved || L.pull < mid) open()
        else tweenPull(PULL.sealed, 260)
      } else if (L.phase === "open") {
        if (!pd.moved || L.pull > mid) {
          tweenPull(L.pull, 0)
          close()
        } else tweenPull(PULL.open, 260)
      }
      return
    }
  }

  const onStageClick = (e: React.MouseEvent) => {
    const L = live.current
    L.touched = true
    if (L.phase !== "closed") return
    /* a tap on the bag itself opens it */
    const p = toWorld(e.clientX, e.clientY)
    if (Math.abs(p.x) <= BAG.w / 2 && Math.abs(p.y) <= BAG.h / 2) open()
  }

  const onPieceKey = (id: PieceId) => (e: React.KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return
    e.preventDefault()
    const L = live.current
    if (L.phase === "closed") open()
    else if (L.phase === "open") showInspect(L.inspect === id ? null : id)
  }

  const isOpen = phase === "open" || phase === "opening"
  const ctaLabel = isOpen ? "Zip it back up" : "Unzip the résumé"
  const busy = phase === "pre" || phase === "intro" || phase === "opening" || phase === "closing"
  const onCta = () => {
    live.current.touched = true
    if (phase === "closed") open()
    else if (phase === "open") close()
  }

  React.useEffect(() => () => {
    const L = live.current
    if (L.raf) cancelAnimationFrame(L.raf)
    L.raf = 0
  }, [])

  const pieceProps = (id: PieceId, label: string, z: number) => ({
    ref: (el: HTMLDivElement | null) => {
      pieceEls.current[id] = el
    },
    className: "zb-piece" + (out ? " is-out" : ""),
    "data-piece": id,
    role: "button",
    tabIndex: phase === "open" || phase === "closed" ? 0 : -1,
    "aria-label": label + (phase === "open" ? (inspect === id ? ", shown up close. Press Enter or Escape to put it back." : ". Press Enter to read it up close.") : ". Press Enter to unzip the bag."),
    onPointerDown: onPieceDown(id),
    onKeyDown: onPieceKey(id),
    style: { width: SIZE[id].w, height: SIZE[id].h, zIndex: out ? 30 + z : z } as React.CSSProperties,
  })

  const arrow = (
    <svg viewBox="0 0 16 10" fill="none" stroke="#141414" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 5h13M10 1l4 4-4 4" />
    </svg>
  )

  const c = (i: number): ZipbagClient => clients[i] || DEFAULT_CLIENTS[i]

  return (
    <div
      ref={rootRef}
      className={"zb-root" + (phase === "pre" || phase === "intro" ? " zb-intro" : "") + (phase === "open" ? " zb-open" : "") + (className ? " " + className : "")}
      style={{
        height,
        ["--color-background" as string]: "#141414",
        ["--color-foreground" as string]: "#f2efe8",
        background: "var(--color-background)",
        color: "var(--color-foreground)",
      } as React.CSSProperties}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Caveat:wght@600&family=Chakra+Petch:wght@600;700&family=Montserrat:ital,wght@0,500;0,600;0,700;0,800;0,900;1,500;1,800;1,900&family=Rubik:wght@900&display=swap"
      />
      <style>{CSS}</style>
      <div
        ref={stageRef}
        className="zb-stage"
        onPointerMove={onStageMove}
        onPointerUp={onStageUp}
        onPointerCancel={onStageUp}
        onClick={onStageClick}
      >
        <div className="zb-desk" aria-hidden="true" />
        <div ref={worldRef} className="zb-world">
          <div className="zb-bag" aria-hidden="true" />

          <div className="zb-print" aria-hidden="true">
            <div className="zb-title">RÉSUMÉ</div>
            <div className="zb-spec">
              <b>CV·01</b>
            </div>
          </div>

          <div className="zb-decor" aria-hidden="true">
            <div className="zb-tape" style={{ left: -24, top: 706, width: 190, transform: "rotate(24deg)" }}>
              <span>TOOLKIT</span><span>TOOLKIT</span><span>TOOLKIT</span>
            </div>
            <div className="zb-tape" style={{ left: 40, top: 798, width: 300, transform: "rotate(-3deg)" }}>
              <span>MOTION</span><span>COMPONENTS</span><span>MOTION</span><span>COMPONENTS</span>
            </div>
            <div className="zb-tape" style={{ left: 380, top: 804, width: 240, transform: "rotate(5deg)" }}>
              <span>COMPONENTS</span><span>MOTION</span><span>COMPONENTS</span>
            </div>
            <div className="zb-mask" style={{ left: 26, top: 736, transform: "rotate(-26deg)" }} />
          </div>

          {/* ---------- ID card ---------- */}
          <div {...pieceProps("card", "ID card: " + name + ", " + role.toLowerCase(), 13)}>
            <div className="zb-face zb-card">
              <div className="zb-photo">
                {photo ? (
                  <img src={photo} alt={"Portrait of " + name} width={120} height={174} draggable={false} />
                ) : (
                  <svg viewBox="0 0 120 174" width={120} height={174} style={{ display: "block", maxWidth: "none" }} aria-hidden="true">
                    <rect width="120" height="174" fill="#2b2b2b" />
                    <text x="60" y="106" textAnchor="middle" fontFamily="Rubik, Montserrat, sans-serif" fontWeight="900" fontSize="54" fill="#e2b62a">
                      {name.slice(0, 2)}
                    </text>
                  </svg>
                )}
              </div>
              <div className="zb-mono" aria-hidden="true">
                <svg viewBox="0 0 60 52" width={60} height={52} style={{ maxWidth: "none" }}>
                  <path d="M17 12v28M17 28l10-10M21 25l8 15" stroke="#141414" strokeWidth="5.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M45 10v30M45 34c0 4-3 6-7 6s-7-3-7-8 3-8 7-8 7 3 7 6" stroke="#141414" strokeWidth="5.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="zb-name">
                {name}
                <sup>™</sup>
              </div>
              <div className="zb-sub">{role}</div>
              <p className="zb-bio">
                {bio.map((l, i) => (
                  <React.Fragment key={i}>
                    {l}
                    {i < bio.length - 1 ? <br /> : null}
                  </React.Fragment>
                ))}
              </p>
              <div className="zb-facts">
                <span className="h">Focus</span>
                <span className="h">Stack</span>
                <span className="h">Status</span>
                <span className="v">Components</span>
                <span className="v">React + motion</span>
                <span className="v">Open to work</span>
              </div>
              <ul className="zb-links">
                <li>
                  <svg viewBox="0 0 12 12" fill="none" stroke="#141414" strokeWidth="1.5" aria-hidden="true">
                    <rect x="1" y="1" width="10" height="10" rx="2" />
                    <path d="M4 8V5M4 3.4v.1M6 8V6.2c0-.8.6-1.2 1.2-1.2S8.4 5.4 8.4 6.2V8" />
                  </svg>
                  <a href={profileUrl} target="_blank" rel="noreferrer" tabIndex={phase === "open" ? 0 : -1}>
                    {profileUrl.replace(/^https?:\/\//, "")}
                  </a>
                </li>
                <li>
                  <svg viewBox="0 0 12 12" fill="none" stroke="#141414" strokeWidth="1.5" aria-hidden="true">
                    <circle cx="6" cy="6" r="5" />
                    <path d="M1 6h10M6 1c2 2.4 2 7.6 0 10M6 1c-2 2.4-2 7.6 0 10" />
                  </svg>
                  <a href={portfolioUrl} target="_blank" rel="noreferrer" tabIndex={phase === "open" ? 0 : -1}>
                    {portfolioUrl.replace(/^https?:\/\//, "")}
                  </a>
                </li>
                <li>
                  <svg viewBox="0 0 12 12" fill="none" stroke="#141414" strokeWidth="1.5" aria-hidden="true">
                    <rect x="1" y="2.2" width="10" height="7.6" rx="1.4" />
                    <path d="M1.5 3l4.5 3.6L10.5 3" />
                  </svg>
                  <a href={"mailto:" + email} tabIndex={phase === "open" ? 0 : -1}>
                    Say hello
                  </a>
                </li>
              </ul>
              <span className="zb-scan" aria-hidden="true">SCAN ME</span>
              <svg className="zb-qr" viewBox={"0 0 " + qrPath.n + " " + qrPath.n} width={52} height={52} aria-label={"QR code for " + portfolioUrl} role="img">
                <rect width={qrPath.n} height={qrPath.n} fill="#f7f7f4" />
                <path d={qrPath.d} fill="#141414" shapeRendering="crispEdges" />
              </svg>
            </div>
          </div>

          {/* ---------- holo mark card ---------- */}
          <div {...pieceProps("holo", "Holographic card with the KD mark", 12)}>
            <div className="zb-face zb-holo">
              <div
                className="zb-foil"
                ref={(el) => {
                  holoEls.current[0] = el
                }}
              />
              <svg className="zb-holo-mark" viewBox="0 0 60 52" width={52} height={52} aria-hidden="true" style={{ maxWidth: "none" }}>
                <path d="M17 12v28M17 28l10-10M21 25l8 15" stroke="rgba(20,20,20,.82)" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M45 10v30M45 34c0 4-3 6-7 6s-7-3-7-8 3-8 7-8 7 3 7 6" stroke="rgba(20,20,20,.82)" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <div className="zb-holo-tag">
                MARK
                <br />
                NO. 01
              </div>
              <div className="zb-note" aria-hidden="true">
                <svg viewBox="0 0 56 40" fill="none" stroke="#e2b62a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 34C16 32 30 24 44 8" />
                  <path d="M36 9l8-1 0 8" />
                </svg>
                <span>my mark</span>
              </div>
            </div>
          </div>

          {/* ---------- education ticket ---------- */}
          <div {...pieceProps("ticket", "Education ticket: Institute 01, computer science, 2020 to 2024", 11)}>
            <div className="zb-face zb-ticket">
              <div className="zb-tk-no">NO. 0001-2024</div>
              <div className="zb-tk-rot">
                <div className="zb-tk-school">INSTITUTE 01</div>
                <div className="zb-tk-uni">UNIVERSITY</div>
                <div className="zb-tk-fac">
                  FACULTY OF
                  <br />
                  COMPUTER SCIENCE
                </div>
                <div className="zb-tk-band">
                  <b>DESIGN ENGINEERING</b>
                  <span>Main campus, City 01</span>
                </div>
                <div className="zb-tk-years">
                  2020
                  <small>TO</small>
                  2024
                </div>
              </div>
              <div className="zb-tk-perf" />
              <div className="zb-tk-stub">
                <svg className="zb-tk-mark" viewBox="0 0 36 52" aria-hidden="true" style={{ maxWidth: "none" }}>
                  <path d="M4 6h28L22 20h10L8 46l6-18H4z" fill="#141414" />
                </svg>
                <div className="zb-tk-edu">
                  EDU-
                  <br />
                  CA-
                  <br />
                  TION
                </div>
                <div className="zb-tk-serial">Admit one</div>
                <svg className="zb-tk-bars" viewBox="0 0 128 22" preserveAspectRatio="none" aria-hidden="true">
                  <path d={barPath("institute-01-2024", 128, 22)} fill="#141414" />
                </svg>
                <div className="zb-tk-digits">0420 2024</div>
              </div>
            </div>
          </div>

          {/* ---------- barcode label ---------- */}
          <div {...pieceProps("barcode", "Barcode label", 15)}>
            <div className="zb-face zb-label">
              <svg viewBox="0 0 74 20" preserveAspectRatio="none" aria-hidden="true">
                <path d={barPath("kd-2026", 74, 20)} fill="#16314a" />
              </svg>
              <span>KD-2026</span>
            </div>
          </div>

          {/* ---------- work sheet ---------- */}
          <div {...pieceProps("sheet", "Work experience: " + c(0).name + ", " + c(1).name + ", " + c(2).name, 12)}>
            <div className="zb-face zb-sheet">
              <div className="zb-sh-tag">WORK EXPERIENCE</div>

              <div className="zb-row" style={{ top: 44 }}>
                <svg className="zb-row-logo" style={{ left: 0 }} viewBox="0 0 74 62" aria-hidden="true">
                  <path d="M8 34L22 14l9 12 7-9 14 17z" fill="#e2b62a" stroke="#141414" strokeWidth="2.4" strokeLinejoin="round" />
                  <path d="M40 18h22M44 24h16M48 30h12" stroke="#141414" strokeWidth="2.6" strokeLinecap="round" />
                  <text x="37" y="52" textAnchor="middle" fontFamily="Montserrat, sans-serif" fontWeight="900" fontSize="10.5" fill="#141414">{c(0).name.toUpperCase()}</text>
                </svg>
                <div className="zb-row-role" style={{ left: 82 }}>
                  {c(0).role.map((r, i) => (
                    <React.Fragment key={i}>
                      {r}
                      <br />
                    </React.Fragment>
                  ))}
                </div>
                <div className="zb-row-dates" style={{ left: 128 }}>
                  <div>
                    <small>from</small>
                    {c(0).from}
                  </div>
                  {arrow}
                  <div>
                    <small>to</small>
                    {c(0).to}
                  </div>
                </div>
                <div className="zb-dot" style={{ left: 196, top: 36, background: "#ecd257" }} />
                <p className="zb-row-notes" style={{ left: 128 }}>
                  <b>what stuck with me</b>
                  {c(0).notes.map((n, i) => (
                    <span key={i}>- {n}</span>
                  ))}
                </p>
              </div>

              <div className="zb-row" style={{ top: 128, height: 96 }}>
                <div className="zb-row-dates" style={{ left: 0 }}>
                  <div>
                    <small>from</small>
                    {c(1).from}
                  </div>
                  {arrow}
                  <div>
                    <small>to</small>
                    {c(1).to}
                  </div>
                </div>
                <div className="zb-dot" style={{ left: 30, top: 38, background: "#8ea98f" }} />
                <p className="zb-row-notes" style={{ left: 0 }}>
                  <b>what stuck with me</b>
                  {c(1).notes.map((n, i) => (
                    <span key={i}>- {n}</span>
                  ))}
                </p>
                <div className="zb-row-role" style={{ left: 182 }}>
                  {c(1).role.map((r, i) => (
                    <React.Fragment key={i}>
                      {r}
                      <br />
                    </React.Fragment>
                  ))}
                </div>
                <svg className="zb-row-logo" style={{ right: 0 }} viewBox="0 0 74 62" aria-hidden="true">
                  <defs>
                    <path id={uid + "-arc"} d="M13 31a24 24 0 1 1 48 0a24 24 0 1 1 -48 0" />
                  </defs>
                  <circle cx="37" cy="31" r="29" fill="#f1efe9" stroke="#2f5a3c" strokeWidth="2" />
                  <circle cx="37" cy="31" r="17" fill="#2f5a3c" />
                  <path d="M37 19l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#f1efe9" />
                  <text fontFamily="Montserrat, sans-serif" fontWeight="800" fontSize="6.4" letterSpacing="1.6" fill="#2f5a3c">
                    <textPath href={"#" + uid + "-arc"} startOffset="2%">{c(1).name.toUpperCase() + " · EST. 2022 · " + c(1).name.toUpperCase()}</textPath>
                  </text>
                </svg>
              </div>

              <div className="zb-row" style={{ top: 224, height: 80 }}>
                <div className="zb-row-dates" style={{ left: 104 }}>
                  <div>
                    <small>from</small>
                    {c(2).from}
                  </div>
                  {arrow}
                  <div>
                    <small>to</small>
                    {c(2).to}
                  </div>
                </div>
                <div className="zb-row-role" style={{ left: 36, writingMode: "horizontal-tb", transform: "none", top: 44, height: "auto", textAlign: "center", width: 110 }}>
                  {c(2).role.map((r, i) => (
                    <React.Fragment key={i}>
                      {r}
                      <br />
                    </React.Fragment>
                  ))}
                </div>
                <svg className="zb-row-logo" style={{ left: 168, top: 32, width: 64, height: 44 }} viewBox="0 0 64 44" aria-hidden="true">
                  <circle cx="32" cy="22" r="21" fill="#df6a4c" />
                  <text x="32" y="27" textAnchor="middle" fontFamily="Montserrat, sans-serif" fontWeight="900" fontSize="13" fill="#fff">
                    {"C" + c(2).name.replace(/\D/g, "").slice(0, 1)}
                  </text>
                </svg>
              </div>
            </div>
          </div>

          {/* ---------- toolkit panel ---------- */}
          <div {...pieceProps("skills", "Toolkit: interface design, motion, 3D and WebGL", 14)}>
            <div className="zb-face zb-skills">
              <div className="zb-sk-frame" />
              <div className="zb-sk-craft">Craft</div>
              <div className="zb-sk-icons">
                <div>
                  <svg viewBox="0 0 16 16" fill="none" stroke="#f2efe8" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
                    <path d="M8 1l5 6-5 8-5-8z" />
                    <circle cx="8" cy="8" r="1.4" />
                  </svg>
                  Interface
                  <br />
                  design
                </div>
                <div>
                  <svg viewBox="0 0 16 16" fill="none" stroke="#f2efe8" strokeWidth="1.4" aria-hidden="true">
                    <circle cx="8" cy="8" r="6.5" />
                    <path d="M6.5 5.2v5.6L11 8z" fill="#f2efe8" />
                  </svg>
                  Motion &amp;
                  <br />
                  micro-play
                </div>
                <div>
                  <svg viewBox="0 0 16 16" fill="none" stroke="#f2efe8" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
                    <path d="M8 1.5l6 3.3v6.4L8 14.5l-6-3.3V4.8z" />
                    <path d="M2 4.8l6 3.3 6-3.3M8 8.1v6.4" />
                  </svg>
                  3D &amp;
                  <br />
                  WebGL
                </div>
              </div>
              <div className="zb-sk-div" />
              <div className="zb-sk-tools">
                Daily
                <br />
                tools
              </div>
              <div className="zb-sk-tiles" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none" stroke="#f2efe8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 4L1.5 8 5 12M11 4l3.5 4-3.5 4M9.5 2.5l-3 11" />
                </svg>
                <svg viewBox="0 0 16 16" fill="none" stroke="#f2efe8" strokeWidth="1.6" strokeLinecap="round">
                  <path d="M2 13C5 13 6 3 14 3" />
                  <circle cx="2" cy="13" r="1.4" fill="#f2efe8" />
                  <circle cx="14" cy="3" r="1.4" fill="#f2efe8" />
                </svg>
                <svg viewBox="0 0 16 16" fill="none" stroke="#f2efe8" strokeWidth="1.6" strokeLinecap="round">
                  <path d="M1.5 12.5c3 0 3.5-9 6.5-9s3.5 9 6.5 9" />
                </svg>
                <svg viewBox="0 0 16 16" fill="none" stroke="#f2efe8" strokeWidth="1.6" strokeLinejoin="round">
                  <rect x="2" y="2" width="12" height="12" rx="2" />
                  <path d="M2 6h12M6 6v8" />
                </svg>
                <svg viewBox="0 0 16 16" fill="none" stroke="#f2efe8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 4l4 4-4 4M8 12h6" />
                </svg>
              </div>
              <div className="zb-sk-word">
                Toolkit<sup>®</sup>
              </div>
              <div className="zb-sk-line" />
              <div className="zb-sk-lang">Ships in: React · TypeScript · WebGL</div>
            </div>
          </div>

          {/* ---------- holo sticker ---------- */}
          <div {...pieceProps("sticker", "Holographic sticker", 16)}>
            <div className="zb-face zb-sticker">
              <div
                className="zb-foil"
                ref={(el) => {
                  holoEls.current[1] = el
                }}
              />
              <svg viewBox="0 0 80 80" width={80} height={80} style={{ position: "absolute", inset: 0, maxWidth: "none" }} aria-hidden="true">
                <defs>
                  <path id={uid + "-ring"} d="M40 40m-29 0a29 29 0 1 1 58 0a29 29 0 1 1 -58 0" />
                </defs>
                <text>
                  <textPath href={"#" + uid + "-ring"} textLength={176} lengthAdjust="spacing">MADE BY HAND · KD · 2026 ·</textPath>
                </text>
              </svg>
            </div>
          </div>

          {/* ---------- the plastic ---------- */}
          <div className={"zb-film" + (dip ? " is-dip" : "")} aria-hidden="true">
            <div className="zb-haze" />
            <div ref={bandRef} className="zb-band" />
            <div ref={crinkleRef} className="zb-crinkle" />
            <div ref={filmGlint} className="zb-glint">
              <div ref={lightRef} className="zb-light" />
            </div>
            <div className="zb-seal" />
            <svg className="zb-zip" viewBox="-300 0 600 40" width={600} height={40} aria-hidden="true">
              <path ref={zipGapRef} fill="#060606" />
              <path ref={zipTop} fill="none" stroke="rgba(255,255,255,.42)" strokeWidth="2.6" />
              <path ref={zipBot} fill="none" stroke="rgba(255,255,255,.26)" strokeWidth="2.6" />
            </svg>
          </div>

          <div ref={pullRef} className="zb-pull" aria-hidden="true" onPointerDown={onPullDown} />

          <div className={"zb-backdrop" + (inspect ? " is-on" : "")} onPointerDown={(e) => { e.stopPropagation(); showInspect(null) }} />
        </div>

        <div className="zb-ui" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
          <button type="button" className="zb-cta" onClick={onCta} aria-disabled={busy} aria-pressed={isOpen}>
            <svg viewBox="0 0 18 18" fill="none" stroke="#141414" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 6h14" />
              <path d={isOpen ? "M2 10h14" : "M2 10h5l2 2 2-2h5"} />
              <rect x="7" y="3.5" width="4" height="5" rx="1" fill="#141414" />
            </svg>
            {ctaLabel}
          </button>
          <p className="zb-hint" aria-live="polite">
            {inspect ? "Tap anywhere to put it back" : phase === "open" ? "Drag the pieces around · tap one to read it" : "or drag the zip pull across"}
          </p>
        </div>
      </div>
    </div>
  )
}
