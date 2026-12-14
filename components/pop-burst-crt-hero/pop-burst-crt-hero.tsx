"use client"

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react"
import type { CSSProperties, PointerEvent as RPointerEvent } from "react"

/**
 * Pop Burst CRT Hero
 *
 * A poster-style landing hero. A black masthead carries the name edge to edge in
 * heavy yellow caps over a thin ruled info row. Below it, a beige home computer
 * sits on a wooden desk in front of a comic-book explosion. The computer's yellow
 * screen is the intro: it fills the whole frame while it boots, then pulls in to
 * the monitor, the burst fires out from behind it and the name slams in.
 *
 * The screen writes short notes in marker strokes, and the keys on the drawn
 * keyboard go down as each letter lands. Click or tap the scene to pop a new
 * burst. Hover it and type, and your own words go on the screen.
 *
 * Everything is drawn in code: React is the only import, nothing is fetched
 * except the Unbounded font from Google Fonts.
 */

// #region burst
// Pure geometry. Lifted out and run by the test.

/** Seeded random, so a burst looks the same on every render. */
export function rng(seed: number) {
  let s = Math.floor(Math.abs(seed)) % 2147483646 || 1
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

const r1 = (v: number) => Math.round(v * 10) / 10

export const INK = "#151210"
export const SCREEN_YELLOW = "#ffe500"

/** Colour sets for the burst; each pop moves to the next one. */
export const PALETTES = [
  { base: "#ff9f1c", outer: "#ee2a24", mid: "#ec2a9c", blob: "#2b4fe0", core: "#ffe41c", slash: "#8be32b" },
  { base: "#2b4fe0", outer: "#ec2a9c", mid: "#ee2a24", blob: "#8be32b", core: "#ffe41c", slash: "#3fe3d4" },
  { base: "#ec2a9c", outer: "#ff9f1c", mid: "#2b4fe0", blob: "#ee2a24", core: "#ffe41c", slash: "#8be32b" },
  { base: "#8be32b", outer: "#2b4fe0", mid: "#ee2a24", blob: "#ec2a9c", core: "#ffe41c", slash: "#ffe41c" },
]

export type Shape = { d: string; fill: string; stroke?: string; sw?: number; dots?: boolean }

/** A jagged star: `n` spikes with uneven radii and angles, like a hand-cut comic burst. */
export function starPath(cx: number, cy: number, n: number, ro: number, ri: number, jit: number, rand: () => number, rot = 0) {
  const pts: string[] = []
  for (let i = 0; i < n * 2; i++) {
    const a = rot + ((i + (rand() - 0.5) * jit) / (n * 2)) * Math.PI * 2
    const r = i % 2 ? ri * (1 + (rand() - 0.5) * jit * 0.5) : ro * (1 + (rand() - 0.5) * jit)
    pts.push(r1(cx + Math.cos(a) * r) + " " + r1(cy + Math.sin(a) * r))
  }
  return "M" + pts.join("L") + "Z"
}

/** A long thin wedge from radius r0 to r1 at angle a, `w` radians wide at the far end. */
export function wedgePath(cx: number, cy: number, a: number, rA: number, rB: number, w: number) {
  const p = (r: number, t: number) => r1(cx + Math.cos(t) * r) + " " + r1(cy + Math.sin(t) * r)
  return "M" + p(rA, a) + "L" + p(rB, a - w / 2) + "L" + p(rB, a + w / 2) + "Z"
}

/** A zigzag lightning bolt that widens as it leaves the centre. */
export function boltPath(cx: number, cy: number, a: number, rA: number, len: number, zig: number, th: number) {
  const dx = Math.cos(a), dy = Math.sin(a)
  const px = -dy, py = dx
  const top: string[] = [], bot: string[] = []
  for (let k = 0; k <= 5; k++) {
    const t = k / 5
    const bx = cx + dx * (rA + t * len), by = cy + dy * (rA + t * len)
    const off = (k % 2 ? 1 : -1) * zig * (0.4 + t)
    const w = th * (0.25 + t)
    top.push(r1(bx + px * (off + w)) + " " + r1(by + py * (off + w)))
    bot.unshift(r1(bx + px * (off - w)) + " " + r1(by + py * (off - w)))
  }
  return "M" + top.join("L") + "L" + bot.join("L") + "Z"
}

export function circlePath(cx: number, cy: number, r: number) {
  return "M" + r1(cx - r) + " " + r1(cy) + "a" + r1(r) + " " + r1(r) + " 0 1 0 " + r1(r * 2) + " 0a" + r1(r) + " " + r1(r) + " 0 1 0 " + r1(-r * 2) + " 0Z"
}

/**
 * The burst behind the computer, in scene pixels. `core` is the monitor's half
 * width, so the yellow core always peeks out around it. Returns six layers, back
 * to front; each layer pops and drifts on its own.
 */
export function makeBurst(w: number, h: number, cx: number, cy: number, core: number, seed: number) {
  const rand = rng(seed * 7919 + 17)
  const pal = PALETTES[((seed % PALETTES.length) + PALETTES.length) % PALETTES.length]
  const R = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * 1.18
  const spin = rand() * Math.PI
  const L: Shape[][] = [[], [], [], [], [], []]

  // 0: white speed spikes edged in ink, over the flat field
  for (let i = 0; i < 34; i++) {
    const a = spin + (i / 34) * Math.PI * 2 + (rand() - 0.5) * 0.12
    L[0].push({ d: wedgePath(cx, cy, a, R * (0.3 + rand() * 0.15), R * 1.05, 0.05 + rand() * 0.07), fill: i % 3 ? "#fffaf0" : INK, stroke: INK, sw: 2.5 })
  }
  // 1: the big outer star
  L[1].push({ d: starPath(cx, cy, 22, R * 0.86, R * 0.42, 0.55, rand, spin), fill: pal.outer, stroke: INK, sw: 3 })
  // 2: the middle star, polka-dotted
  const mid = starPath(cx, cy, 17, R * 0.62, R * 0.3, 0.6, rand, spin + 0.3)
  L[2].push({ d: mid, fill: pal.mid, stroke: INK, sw: 3 })
  L[2].push({ d: mid, fill: "", dots: true })
  // 3: blobs with dots around the rim, and zigzag bolts
  for (let i = 0; i < 6; i++) {
    const a = spin + (i / 6) * Math.PI * 2 + rand() * 0.6
    const d = R * (0.5 + rand() * 0.22)
    const bx = cx + Math.cos(a) * d, by = cy + Math.sin(a) * d * 0.8
    const s = starPath(bx, by, 9, R * (0.1 + rand() * 0.06), R * 0.06, 0.7, rand, rand() * 3)
    L[3].push({ d: s, fill: pal.blob, stroke: INK, sw: 2.5 })
    L[3].push({ d: s, fill: "", dots: true })
  }
  for (let i = 0; i < 6; i++) {
    const a = spin + 0.5 + (i / 6) * Math.PI * 2 + (rand() - 0.5) * 0.5
    L[3].push({ d: boltPath(cx, cy, a, core * 1.15, R * (0.35 + rand() * 0.25), R * 0.018, R * 0.022), fill: "#fffaf0", stroke: INK, sw: 2.5 })
  }
  // 4: the yellow core that hugs the monitor
  L[4].push({ d: starPath(cx, cy, 16, core * 1.6, core * 1.05, 0.5, rand, spin + 0.12), fill: "#fffaf0", stroke: INK, sw: 3 })
  L[4].push({ d: starPath(cx, cy, 14, core * 1.38, core * 0.96, 0.45, rand, spin + 0.2), fill: pal.core, stroke: INK, sw: 2.5 })
  // 5: slashes and confetti dots
  for (let i = 0; i < 5; i++) {
    const a = spin + 1 + i * 1.31 + rand() * 0.3
    L[5].push({ d: wedgePath(cx, cy, a, core * 1.25, R * (0.55 + rand() * 0.3), 0.025 + rand() * 0.02), fill: i % 2 ? pal.slash : "#3fe3d4", stroke: INK, sw: 2 })
  }
  for (let i = 0; i < 16; i++) {
    const a = rand() * Math.PI * 2
    const d = core * 1.3 + rand() * R * 0.55
    L[5].push({ d: circlePath(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.85, 4 + rand() * 9), fill: i % 4 ? "#3fe3d4" : "#fffaf0", stroke: INK, sw: 2 })
  }
  return { field: pal.base, layers: L }
}

/** Layout of the scene: where the computer sits, and its screen in root pixels. */
export const CRT_W = 640
export const CRT_H = 620
export const SCREEN = { x: 160, y: 66, w: 260, h: 216, r: 22 }

export function layoutScene(sceneW: number, sceneH: number, mastH: number) {
  const portrait = sceneH > sceneW * 0.95
  let crtW = Math.min(sceneH * 1.0 * (CRT_W / CRT_H), sceneW * (portrait ? 0.92 : 0.62))
  crtW = Math.max(crtW, 120)
  const crtH = crtW * (CRT_H / CRT_W)
  const k = crtW / CRT_W
  const crtLeft = (sceneW - crtW) / 2
  const crtTop = sceneH - crtH * 0.95
  return {
    crtW, crtH, crtLeft, crtTop, k,
    cx: crtLeft + 290 * k,
    cy: crtTop + 190 * k,
    deskY: crtTop + 448 * k,
    screen: { x: crtLeft + SCREEN.x * k, y: mastH + crtTop + SCREEN.y * k, w: SCREEN.w * k, h: SCREEN.h * k, r: SCREEN.r * k },
  }
}

export const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3))
export const easeInOut = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** Intro schedule, in seconds from mount. */
export const INTRO = { on: 0.55, count: 1.5, pull: 0.9, burst: 0.5, word: 0.6 }
export const introAt = (t: number) => {
  const pullStart = INTRO.on + INTRO.count
  return {
    power: ease(t / INTRO.on),
    count: Math.min(1, Math.max(0, (t - INTRO.on) / INTRO.count)),
    pull: easeInOut((t - pullStart) / INTRO.pull),
    burst: t - pullStart - INTRO.pull * 0.7,
    word: t - pullStart - INTRO.pull,
  }
}
// #endregion

// #region marker
/** A single-stroke marker alphabet on a 10-unit cap height: [advance, path]. */
export const GLYPHS: Record<string, [number, string]> = {
  A: [6, "M0 10L3 0L6 10M1.2 6.2L4.8 6.2"],
  B: [5.6, "M0 10L0 0L3.2 0Q5.2 0 5.2 2.4Q5.2 4.8 3 4.8L0 4.8M3 4.8Q5.6 4.8 5.6 7.4Q5.6 10 3 10L0 10"],
  C: [5.5, "M5.5 1.2Q4.6 0 3 0Q0 0 0 5Q0 10 3 10Q4.6 10 5.5 8.8"],
  D: [5.6, "M0 0L0 10L2.6 10Q5.6 10 5.6 5Q5.6 0 2.6 0Z"],
  E: [5, "M5 0L0 0L0 10L5 10M0 5L3.8 5"],
  F: [5, "M5 0L0 0L0 10M0 5L3.8 5"],
  G: [6, "M5.6 1.4Q4.6 0 3 0Q0 0 0 5Q0 10 3 10Q6 10 6 6L3.4 6"],
  H: [5.6, "M0 0L0 10M5.6 0L5.6 10M0 5L5.6 5"],
  I: [1, "M0.5 0L0.5 10"],
  J: [4.6, "M4.6 0L4.6 7Q4.6 10 2.3 10Q0 10 0 7.6"],
  K: [5.4, "M0 0L0 10M5.4 0L0 6.2M1.8 4.6L5.4 10"],
  L: [4.6, "M0 0L0 10L4.6 10"],
  M: [7, "M0 10L0.6 0L3.5 7L6.4 0L7 10"],
  N: [5.6, "M0 10L0 0L5.6 10L5.6 0"],
  O: [6, "M3 0Q0 0 0 5Q0 10 3 10Q6 10 6 5Q6 0 3 0Z"],
  P: [5.2, "M0 10L0 0L3 0Q5.2 0 5.2 2.7Q5.2 5.4 3 5.4L0 5.4"],
  Q: [6.4, "M3 0Q0 0 0 5Q0 10 3 10Q6 10 6 5Q6 0 3 0ZM3.6 7L6.4 10.6"],
  R: [5.4, "M0 10L0 0L3 0Q5.2 0 5.2 2.7Q5.2 5.4 3 5.4L0 5.4M2.4 5.4L5.4 10"],
  S: [5.2, "M5 1.2Q4.2 0 2.6 0Q0.2 0 0.2 2.5Q0.2 4.6 2.6 5Q5.2 5.5 5.2 7.6Q5.2 10 2.6 10Q0.8 10 0 8.6"],
  T: [6, "M0 0L6 0M3 0L3 10"],
  U: [5.6, "M0 0L0 7Q0 10 2.8 10Q5.6 10 5.6 7L5.6 0"],
  V: [6, "M0 0L3 10L6 0"],
  W: [8, "M0 0L1.9 10L4 2.6L6.1 10L8 0"],
  X: [5.6, "M0 0L5.6 10M5.6 0L0 10"],
  Y: [5.6, "M0 0L2.8 5L5.6 0M2.8 5L2.8 10"],
  Z: [5.4, "M0 0L5.4 0L0 10L5.4 10"],
  "0": [5, "M2.5 0Q0 0 0 5Q0 10 2.5 10Q5 10 5 5Q5 0 2.5 0Z"],
  "1": [3, "M0 2L2 0L2 10"],
  "2": [5, "M0 2Q0.6 0 2.6 0Q5 0 5 2.6Q5 4.6 0 10L5 10"],
  "3": [5.2, "M0 1Q1 0 2.5 0Q5 0 5 2.4Q5 4.8 2.2 4.8Q5.2 4.8 5.2 7.4Q5.2 10 2.5 10Q0.8 10 0 8.8"],
  "4": [5.4, "M4 10L4 0L0 7L5.4 7"],
  "5": [5, "M5 0L0.6 0L0.2 4.6Q1.2 4 2.6 4Q5 4 5 7Q5 10 2.4 10Q0.8 10 0 8.8"],
  "6": [5, "M4.6 0.8Q3.8 0 2.6 0Q0 0 0 5.6Q0 10 2.5 10Q5 10 5 7.2Q5 4.6 2.6 4.6Q0.8 4.6 0 6"],
  "7": [5, "M0 0L5 0L1.6 10"],
  "8": [5, "M2.5 4.8Q0.2 4.8 0.2 2.4Q0.2 0 2.5 0Q4.8 0 4.8 2.4Q4.8 4.8 2.5 4.8Q0 4.8 0 7.4Q0 10 2.5 10Q5 10 5 7.4Q5 4.8 2.5 4.8Z"],
  "9": [5, "M5 4Q4.2 5.4 2.4 5.4Q0 5.4 0 2.7Q0 0 2.5 0Q5 0 5 4L5 6Q5 10 2.4 10Q1 10 0.2 9"],
  "!": [1, "M0.5 0L0.5 6.8M0.5 9.4L0.5 10"],
  "?": [4.6, "M0 1.6Q0.6 0 2.4 0Q4.6 0 4.6 2.4Q4.6 4 2.4 5.2L2.4 7M2.4 9.4L2.4 10"],
  ".": [1, "M0.5 9.4L0.5 10"],
  ",": [1.4, "M0.9 9.2L0.3 11"],
  "'": [1, "M0.5 0L0.5 2.6"],
  "-": [3.6, "M0 5.4L3.6 5.4"],
  "&": [6, "M6 10L1.4 3.4Q0.6 2 1.6 0.8Q2.6 0 3.6 0.8Q4.4 2 2.6 3.8L1 5.4Q0 6.6 0 8Q0 10 2.2 10Q4 10 5.6 6.6"],
}
const SPACE = 3.2
const TRACK = 1.7
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}

export type Glyph = { ch: string; d: string; x: number; w: number; dy: number; rot: number }

/** Lays a line out in the marker alphabet, with a little hand jitter. */
export function layoutLine(text: string, seed: number) {
  const up = String(text || "").toUpperCase()
  const glyphs: Glyph[] = []
  let x = 0
  for (let i = 0; i < up.length; i++) {
    const g = GLYPHS[up[i]]
    if (!g) {
      x += SPACE
      continue
    }
    glyphs.push({ ch: up[i], d: g[1], x: r1(x), w: g[0], dy: r1((hash(i * 7.31 + seed * 13.7) - 0.5) * 1.2), rot: r1((hash(i * 3.17 + seed * 5.3) - 0.5) * 9) })
    x += g[0] + TRACK
  }
  const last = glyphs[glyphs.length - 1]
  return { glyphs, width: last ? last.x + last.w : 0 }
}

/** The notes the screen writes, two lines each, plus the doodle beside them. */
export const NOTES: { lines: [string, string]; doodle: number }[] = [
  { lines: ["HELLO, I'M", "KEDHAR!"], doodle: 0 },
  { lines: ["I MAKE UI", "THAT SHOUTS"], doodle: 1 },
  { lines: ["CLIENT 1, 2 & 3", "SAID YES"], doodle: 2 },
  { lines: ["BOOKING NOW", "FOR 2027"], doodle: 3 },
]

/** Doodles in a 40 x 30 box: a grin with a tongue, a spark, a heart, an arrow. */
export const DOODLES = [
  "M4 12Q4 2 14 2Q24 2 24 12Q24 22 14 22Q4 22 4 12ZM10 9L10 10M18 9L18 10M9 15Q14 19 19 15M14 17Q14 22 17 21Q19 20 18 17M27 6Q31 2 34 6Q37 10 40 6",
  "M20 2L22 12L32 14L22 16L20 26L18 16L8 14L18 12ZM33 3L35 7M36 1L35 4M3 22Q6 26 9 22",
  "M20 26Q4 16 6 8Q8 2 14 4Q18 5 20 10Q22 5 26 4Q32 2 34 8Q36 16 20 26ZM2 4L5 7M38 3L35 6",
  "M2 22Q12 20 20 12Q26 6 34 4M28 2L35 4L32 10M4 28Q14 26 22 28",
]

/** Places a note on the 260 x 216 screen: per line scale and offset, so it always fits. */
export function placeNote(lines: string[], seed: number, doodle = true) {
  const out = lines.filter(Boolean).slice(0, 2).map((s, i) => ({ ...layoutLine(s, seed + i * 3), i }))
  // line 1 stops short of the doodle in the top-right corner
  const maxW = [doodle ? 158 : 196, 178]
  const placed = out.map((l, i) => {
    const k = Math.min(l.width ? maxW[i] / l.width : 5, 5.2)
    return { ...l, k, x: 24 + (i ? 34 : 0), y: i ? 116 : 52 }
  })
  if (placed.length === 2) {
    // the second line sits one cap-height plus a gap below the first
    placed[1].y = placed[0].y + placed[0].k * 10 + 18
  } else if (placed.length === 1) {
    placed[0].y = 108 - placed[0].k * 5
  }
  return placed
}
// #endregion

// keyboard: rows of [key, width in key units], mapped onto a trapezoid
const ROWS: [string, number][][] = [
  [["`", 1], ["1", 1], ["2", 1], ["3", 1], ["4", 1], ["5", 1], ["6", 1], ["7", 1], ["8", 1], ["9", 1], ["0", 1], ["-", 1], ["=", 1], ["BS", 2]],
  [["TAB", 1.5], ["Q", 1], ["W", 1], ["E", 1], ["R", 1], ["T", 1], ["Y", 1], ["U", 1], ["I", 1], ["O", 1], ["P", 1], ["[", 1], ["]", 1], ["\\", 1.5]],
  [["CAP", 1.75], ["A", 1], ["S", 1], ["D", 1], ["F", 1], ["G", 1], ["H", 1], ["J", 1], ["K", 1], ["L", 1], [";", 1], ["'", 1], ["ENTER", 2.25]],
  [["SH", 2.25], ["Z", 1], ["X", 1], ["C", 1], ["V", 1], ["B", 1], ["N", 1], ["M", 1], [",", 1], [".", 1], ["/", 1], ["SH2", 2.75]],
  [["CT", 1.5], ["AL", 1.5], [" ", 9], ["AL2", 1.5], ["CT2", 1.5]],
]
// keyboard trapezoid in CRT units: top-left, top-right, bottom-right, bottom-left
const KB = [[150, 476], [536, 466], [622, 616], [86, 630]] as const

function kbPoint(u: number, v: number) {
  const tx = KB[0][0] + (KB[1][0] - KB[0][0]) * u, ty = KB[0][1] + (KB[1][1] - KB[0][1]) * u
  const bx = KB[3][0] + (KB[2][0] - KB[3][0]) * u, by = KB[3][1] + (KB[2][1] - KB[3][1]) * u
  return [tx + (bx - tx) * v, ty + (by - ty) * v]
}
function quad(u0: number, v0: number, u1: number, v1: number) {
  const p = [kbPoint(u0, v0), kbPoint(u1, v0), kbPoint(u1, v1), kbPoint(u0, v1)]
  return "M" + p.map((q) => r1(q[0]) + " " + r1(q[1])).join("L") + "Z"
}
const KEYS = (() => {
  const keys: { id: string; side: string; top: string }[] = []
  const U0 = 0.035, U1 = 0.76, V0 = 0.1, V1 = 0.92
  ROWS.forEach((row, ri) => {
    const total = row.reduce((s, k) => s + k[1], 0)
    let acc = 0
    row.forEach(([id, w]) => {
      const u0 = U0 + ((acc + 0.06) / total) * (U1 - U0)
      const u1 = U0 + ((acc + w - 0.06) / total) * (U1 - U0)
      const v0 = V0 + ((ri + 0.08) / 5) * (V1 - V0)
      const v1 = V0 + ((ri + 0.92) / 5) * (V1 - V0)
      const du = (u1 - u0) * 0.12, dv = (v1 - v0) * 0.1
      keys.push({ id, side: quad(u0, v0, u1, v1), top: quad(u0 + du, v0 + dv * 0.2, u1 - du, v1 - dv * 2.6) })
      acc += w
    })
  })
  // number pad: 4 x 5
  for (let c = 0; c < 4; c++) for (let rr = 0; rr < 5; rr++) {
    const u0 = 0.8 + c * 0.042 + 0.004, u1 = 0.8 + (c + 1) * 0.042 - 0.004
    const v0 = 0.1 + ((rr + 0.08) / 5) * 0.82, v1 = 0.1 + ((rr + 0.92) / 5) * 0.82
    const du = (u1 - u0) * 0.12, dv = (v1 - v0) * 0.1
    keys.push({ id: "N" + c + rr, side: quad(u0, v0, u1, v1), top: quad(u0 + du, v0 + dv * 0.2, u1 - du, v1 - dv * 2.6) })
  }
  return keys
})()

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Unbounded:wght@400;600;900&display=swap"
const WORD = "KEDHARESWER"

const CSS =
  ".pb-root{position:relative;box-sizing:border-box;width:100%;overflow:hidden;display:flex;flex-direction:column;container-type:size;font-family:Unbounded,'Arial Black',system-ui,sans-serif;-webkit-font-smoothing:antialiased;isolation:isolate;--g:clamp(14px,2.4cqw,40px)}" +
  ".pb-root *{box-sizing:border-box}" +
  ".pb-mast{position:relative;z-index:3;flex:none;padding:var(--g) var(--g) 0;background:#121110}" +
  ".pb-word{margin:0;white-space:nowrap;font-weight:900;line-height:.86;letter-spacing:0;color:#ffc62e;font-size:var(--ws,80px);padding:.04em 0 .02em;overflow:hidden;clip-path:inset(0 -2px)}" +
  ".pb-l{display:inline-block;position:relative;translate:0 var(--wy,-118%)}" +
  ".pb-spark{position:absolute;left:50%;top:50%;width:.2em;height:.2em;translate:-50% -50%;pointer-events:none;overflow:visible}" +
  ".pb-row{display:grid;grid-template-columns:1.05fr 1.9fr auto 1fr;align-items:stretch;margin-top:calc(var(--g) * .55);border-top:1.5px solid rgba(255,250,240,.55);border-bottom:1.5px solid rgba(255,250,240,.55);color:#fffaf0;font-size:clamp(8.5px,.82cqw,12.5px);line-height:1.15;letter-spacing:.02em}" +
  ".pb-row>*{padding:.9em 0;display:flex;align-items:center;opacity:var(--ro,0);translate:0 var(--ry,10px)}" +
  ".pb-c1{font-weight:600;text-transform:uppercase}" +
  ".pb-c2{justify-content:flex-end;text-align:right;padding-right:2.2em;font-weight:600;line-height:1.45}" +
  ".pb-c2 b{display:block;font-weight:900;font-size:1.55em;letter-spacing:0;color:#ffc62e}" +
  ".pb-c2 sup{font-size:.62em;margin-left:.3em;vertical-align:.45em;line-height:0}" +
  ".pb-c3{border-left:1.5px solid rgba(255,250,240,.55);border-right:1.5px solid rgba(255,250,240,.55);justify-content:center;padding-left:2.2em;padding-right:2.2em}" +
  ".pb-cta{display:inline-flex;align-items:center;gap:.55em;color:#ffc62e;text-decoration:none;font-weight:900;font-size:1.55em;letter-spacing:0;white-space:nowrap;border-radius:.3em;outline-offset:4px;transition:color .2s ease,transform .16s cubic-bezier(.23,1,.32,1)}" +
  ".pb-cta svg{width:.62em;height:1em;flex:none;transition:translate .25s cubic-bezier(.23,1,.32,1)}" +
  "@media (hover:hover) and (pointer:fine){.pb-cta:hover{color:#fffaf0}.pb-cta:hover .pb-bl{translate:-.18em 0}.pb-cta:hover .pb-br{translate:.18em 0}}" +
  ".pb-cta:active{transform:scale(.97)}" +
  ".pb-cta:focus-visible{outline:2px solid #ffc62e}" +
  ".pb-c4{justify-content:flex-end;text-align:right;font-weight:600;text-transform:uppercase;font-size:.78em;line-height:1.2}" +
  ".pb-scene{position:relative;flex:1 1 auto;min-height:0;overflow:hidden;background:#ff9f1c;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}" +
  ".pb-scene svg{position:absolute;display:block;max-width:none;overflow:visible}" +
  ".pb-burst{left:0;top:0}" +
  ".pb-lay{opacity:0}" +
  ".pb-crt{will-change:transform}" +
  ".pb-key .pb-kt{transition:translate .09s ease-out,fill .09s ease-out}" +
  ".pb-key.on .pb-kt{translate:0 2.4px;fill:#cfc4ae}" +
  ".pb-cap{position:absolute;left:var(--g);bottom:calc(var(--g) * .8);z-index:4;margin:0;display:flex;flex-direction:column;align-items:flex-start;gap:3px;font-size:clamp(8.5px,.78cqw,12px);font-weight:600;letter-spacing:.03em;text-transform:uppercase;color:#fffaf0;opacity:var(--co,0);translate:0 var(--cy,10px);pointer-events:none}" +
  ".pb-cap span{background:#121110;padding:.35em .6em .3em;border-radius:2px;white-space:nowrap}" +
  ".pb-mark{position:absolute;right:var(--g);bottom:calc(var(--g) * .8);z-index:4;width:clamp(40px,4.2cqw,64px);height:auto;opacity:var(--co,0);pointer-events:none}" +
  ".pb-screen{position:absolute;inset:0;z-index:6;pointer-events:none;will-change:clip-path}" +
  ".pb-dark{position:absolute;inset:0;z-index:5;background:#121110;pointer-events:none}" +
  ".pb-glass{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(60,30,0,.07) 0 1px,transparent 1px 3px)}" +
  ".pb-boot{position:absolute;left:50%;top:50%;translate:-50% -50%;display:flex;flex-direction:column;align-items:center;gap:.6em;color:#151210;white-space:nowrap}" +
  ".pb-boot b{font-weight:900;font-size:clamp(56px,14cqw,220px);line-height:.85;font-variant-numeric:tabular-nums}" +
  ".pb-boot span{font-weight:600;font-size:clamp(10px,1cqw,14px);letter-spacing:.12em;text-transform:uppercase}" +
  ".pb-note{position:absolute;overflow:visible}" +
  ".pb-hint{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
  "@container (max-width: 640px){.pb-row{grid-template-columns:1fr auto}.pb-c1,.pb-c4{display:none}.pb-c3{border-right:0;padding-right:0;padding-left:1.4em}.pb-c2{justify-content:flex-start;text-align:left;padding-right:1em}}" +
  "@container (max-width: 759px){.pb-root .pb-mark{display:none}}" +
  "@container (max-height: 520px) and (max-width: 759px){.pb-mast{padding-top:60px}}" +
  "@container (max-aspect-ratio: 1/1){.pb-cap{bottom:auto;top:calc(var(--g) * .8)}}" +
  "@media (prefers-reduced-motion: reduce){.pb-key .pb-kt,.pb-cta,.pb-cta svg{transition:none!important}}"

type Props = {
  /** Height of the hero. Any definite CSS length; defaults to the small viewport height. */
  height?: string
  /** Where the one call to action sends mail. */
  email?: string
  className?: string
  style?: CSSProperties
}

export default function PopBurstCrtHero({ height = "100svh", email = "kedhareswer.12110626@gmail.com", className, style }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "")
  const rootRef = useRef(null as null | HTMLElement)
  const mastRef = useRef(null as null | HTMLDivElement)
  const wordRef = useRef(null as null | HTMLHeadingElement)
  const sceneRef = useRef(null as null | HTMLDivElement)
  const screenRef = useRef(null as null | HTMLDivElement)
  const bootRef = useRef(null as null | HTMLDivElement)
  const darkRef = useRef(null as null | HTMLDivElement)
  const bootNum = useRef(null as null | HTMLElement)
  const noteRef = useRef(null as null | SVGSVGElement)
  const crtRef = useRef(null as null | SVGSVGElement)
  const frontRef = useRef(null as null | SVGSVGElement)
  const deskRef = useRef(null as null | SVGGElement)
  const layerRefs = useRef([] as (SVGGElement | null)[])
  const keyRefs = useRef(new Map() as Map<string, SVGGElement>)

  const [size, setSize] = useState({ w: 0, h: 0, sw: 0, sh: 0, mast: 0 })
  const [seed, setSeed] = useState(1)
  const [note, setNote] = useState(0)
  const [typed, setTyped] = useState(null as null | string)

  // animation state that changes every frame lives in refs
  const anim = useRef({
    t0: performance.now() / 1000, reduced: false, popAt: -10, popSwapAt: -10, popPending: false,
    noteAt: performance.now() / 1000 + INTRO.on + INTRO.count + INTRO.pull + 0.35, glyphStarts: [] as number[], glyphKeys: [] as string[], fadeAt: -10,
    px: 0, py: 0, tx: 0, ty: 0, keyAt: new Map() as Map<string, number>, hover: false, typedAt: -10,
    noteIndex: 0,
  })

  const geo = useMemo(() => (size.sw ? layoutScene(size.sw, size.sh, size.mast) : null), [size])
  const burst = useMemo(() => (geo ? makeBurst(size.sw, size.sh, geo.cx, geo.cy, geo.crtW * 0.36, seed) : null), [geo, seed, size.sw, size.sh])
  const lines = typed !== null ? splitTyped(typed) : NOTES[note].lines
  const placed = useMemo(() => placeNote(lines as string[], typed !== null ? 9 : note + 1, typed === null), [lines.join("|"), typed, note])
  const doodle = typed !== null ? -1 : NOTES[note].doodle

  // ---- measure -------------------------------------------------------------
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    anim.current.reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches
    const measure = () => {
      fitWord()
      const r = root.getBoundingClientRect()
      const m = mastRef.current ? mastRef.current.getBoundingClientRect().height : 0
      const s = sceneRef.current ? sceneRef.current.getBoundingClientRect() : r
      setSize((o) => (Math.abs(o.w - r.width) < 0.5 && Math.abs(o.h - r.height) < 0.5 && Math.abs(o.mast - m) < 0.5 && Math.abs(o.sw - s.width) < 0.5 && Math.abs(o.sh - s.height) < 0.5 ? o : { w: r.width, h: r.height, sw: s.width, sh: s.height, mast: m }))
    }
    // the name runs edge to edge: size it so its ink spans the gutters exactly
    const fitWord = () => {
      const h1 = wordRef.current
      const mast = mastRef.current
      if (!h1 || !mast) return
      const cs = getComputedStyle(mast)
      const avail = mast.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
      const ctx = document.createElement("canvas").getContext("2d")
      if (!ctx || avail <= 0) return
      ctx.font = "900 100px Unbounded, 'Arial Black', sans-serif"
      // each letter is its own inline-block, so sum advances (no kerning) like the DOM does
      const first = ctx.measureText(WORD[0])
      const lastM = ctx.measureText(WORD[WORD.length - 1])
      let adv = 0
      for (let i = 0; i < WORD.length - 1; i++) adv += ctx.measureText(WORD[i]).width
      const ink = first.actualBoundingBoxLeft + adv + lastM.actualBoundingBoxRight
      const fs = (avail / ink) * 100
      h1.style.setProperty("--ws", fs.toFixed(2) + "px")
      h1.style.marginLeft = (first.actualBoundingBoxLeft * fs / 100).toFixed(2) + "px"
      h1.style.marginRight = "0px"
      // the spark sits in the counter of the D, found by scanning the glyph's pixels
      const hole = counterOf("D")
      const span = h1.children[2] as HTMLElement | undefined
      const spark = span ? (span.querySelector(".pb-spark") as SVGSVGElement | null) : null
      if (hole && span && spark && span.firstChild) {
        const rg = document.createRange()
        rg.selectNodeContents(span.firstChild)
        const gr = rg.getBoundingClientRect()
        const sr = span.getBoundingClientRect()
        ctx.font = "900 " + fs + "px Unbounded, 'Arial Black', sans-serif"
        const asc = ctx.measureText("D").fontBoundingBoxAscent
        const size = hole.h * fs * 0.92
        spark.style.width = size + "px"
        spark.style.height = size + "px"
        spark.style.left = (gr.left - sr.left + hole.cx * fs).toFixed(2) + "px"
        spark.style.top = (gr.top - sr.top + asc - hole.cy * fs).toFixed(2) + "px"
      }
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(root)
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts
    const onFonts = () => measure()
    fonts?.addEventListener?.("loadingdone", onFonts)
    fonts?.ready?.then(onFonts)
    return () => {
      ro.disconnect()
      fonts?.removeEventListener?.("loadingdone", onFonts)
    }
  }, [])

  // ---- glyph schedule when the note changes ---------------------------------
  useLayoutEffect(() => {
    const a = anim.current
    const now = performance.now() / 1000
    const keys = placed.flatMap((l) => l.glyphs.map((g) => g.ch))
    if (typed !== null) {
      // keep finished glyphs, start the new ones now
      const starts = keys.map((_, i) => (i < a.glyphStarts.length && a.glyphKeys[i] === keys[i] ? a.glyphStarts[i] : now))
      a.glyphStarts = starts
    } else {
      const begin = Math.max(now, a.noteAt)
      a.glyphStarts = keys.map((_, i) => begin + i * 0.12 + (i >= (placed[0] ? placed[0].glyphs.length : 0) ? 0.25 : 0))
    }
    a.glyphKeys = keys
    a.fadeAt = -10
  }, [placed, typed])

  // ---- the loop ------------------------------------------------------------
  useEffect(() => {
    const a = anim.current
    a.t0 = performance.now() / 1000
    a.noteAt = a.t0 + INTRO.on + INTRO.count + INTRO.pull + 0.35
    let raf = 0
    let last = a.t0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const now = performance.now() / 1000
      const dt = Math.min(0.05, Math.max(0, now - last))
      last = now
      const t = a.reduced ? 99 : now - a.t0
      const I = introAt(t)
      const root = rootRef.current
      if (!root) return
      const G = geoRef.current

      // pointer parallax, lerped
      const kk = 1 - Math.exp(-dt * 4)
      a.px += (a.tx - a.px) * kk
      a.py += (a.ty - a.py) * kk
      const par = a.reduced ? 0 : 1

      // pop: the old burst squeezes, swaps, and the new one blooms out
      if (a.popPending && now >= a.popSwapAt) {
        a.popPending = false
        setSeed((s) => s + 1)
      }
      const squeeze = a.popPending ? ease((now - a.popAt) / 0.12) : 0

      // burst layers
      if (G) {
        const idle = Math.sin(t * 0.35)
        layerRefs.current.forEach((g, i) => {
          if (!g) return
          let s: number, o = 1, rot = idle * 0.6 * (i % 2 ? -1 : 1)
          const intro = (I.burst - i * 0.07) / INTRO.burst
          if (t < 90 && intro < 1) {
            const e = ease(intro)
            s = 0.15 + 0.85 * e
            o = Math.min(1, Math.max(0, intro * 4))
            rot += (1 - e) * -14
          } else {
            const p = (now - a.popAt - 0.12 - i * 0.05) / 0.55
            const bloom = a.popPending ? 0 : p < 1 && p > -1 ? 1 - ease(p) : 0
            s = 1 - squeeze * 0.12 - bloom * 0.12 + 0.006 * Math.sin(t * 1.3 + i)
            rot += bloom * 6
          }
          if (a.reduced) { s = 1; o = 1; rot = 0 }
          const d = [0.3, 0.55, 0.8, 1.1, 1.4, 1.8][i] * 10 * par
          g.setAttribute("transform", "translate(" + (a.px * d).toFixed(2) + " " + (a.py * d * 0.6).toFixed(2) + ") translate(" + G.cx.toFixed(1) + " " + G.cy.toFixed(1) + ") rotate(" + rot.toFixed(3) + ") scale(" + s.toFixed(4) + ") translate(" + (-G.cx).toFixed(1) + " " + (-G.cy).toFixed(1) + ")")
          g.style.opacity = String(o)
        })
        if (deskRef.current) deskRef.current.setAttribute("transform", "translate(" + (-a.px * 3 * par).toFixed(2) + " 0)")
        const cx = -a.px * 6 * par, cy = -a.py * 3 * par
        if (crtRef.current) crtRef.current.style.transform = "translate(" + cx.toFixed(2) + "px," + cy.toFixed(2) + "px)"
        if (frontRef.current) frontRef.current.style.transform = "translate(" + (-a.px * 16 * par).toFixed(2) + "px," + (-a.py * 8 * par).toFixed(2) + "px)"

        // the screen: full frame while booting, then it pulls in to the monitor
        const sc = screenRef.current
        if (sc) {
          const S = G.screen
          const W = root.clientWidth, H = root.clientHeight
          const p = I.pull
          const ox = cx * p, oy = cy * p
          const top = (S.y + oy) * p, left = (S.x + ox) * p
          const right = (W - S.x - S.w - ox) * p, bottom = (H - S.y - S.h - oy) * p
          // power on: a bright line opens into the field
          const pw = I.power
          const lineH = pw < 1 ? H * (0.004 + 0.996 * ease((pw - 0.35) / 0.65)) : H
          const powerInset = pw < 1 ? Math.max(0, (H - lineH) / 2) : 0
          const powerSide = pw < 1 ? W * 0.5 * (1 - ease(pw / 0.4)) : 0
          sc.style.clipPath = "inset(" + Math.max(top, powerInset).toFixed(2) + "px " + Math.max(right, powerSide).toFixed(2) + "px " + Math.max(bottom, powerInset).toFixed(2) + "px " + Math.max(left, powerSide).toFixed(2) + "px round " + (S.r * p).toFixed(2) + "px)"
          // pop: a quick flash on the glass
          const flash = Math.max(0, 1 - (now - a.popAt) / 0.3)
          sc.style.setProperty("--flash", flash.toFixed(3))
          if (noteRef.current) noteRef.current.style.transform = "translate(" + ox.toFixed(2) + "px," + oy.toFixed(2) + "px)"
        }
        const dk = darkRef.current
        if (dk) {
          const show = !a.reduced && t < INTRO.on + INTRO.count
          if (show !== (dk.style.visibility !== "hidden")) dk.style.visibility = show ? "visible" : "hidden"
        }
        if (bootRef.current) {
          const n = Math.round(ease(I.count) * 100)
          if (bootNum.current) bootNum.current.textContent = String(n).padStart(2, "0")
          const fo = Math.max(0, Math.min(1, pw01(I.power) - Math.max(0, (t - INTRO.on - INTRO.count) / 0.3)))
          bootRef.current.style.opacity = String(a.reduced ? 0 : fo)
          bootRef.current.style.visibility = fo <= 0.001 ? "hidden" : "visible"
        }
      }

      // the name slams in, letter by letter, then the ruled row and the caption
      const h1 = wordRef.current
      const sp = h1 ? (h1.querySelector(".pb-sp") as SVGPathElement | null) : null
      if (sp) sp.setAttribute("transform", a.reduced ? "" : "rotate(" + ((t * 15) % 90).toFixed(2) + ") scale(" + (1 + 0.08 * Math.sin(t * 2.1)).toFixed(3) + ")")
      if (h1) {
        const ls = h1.children
        for (let i = 0; i < ls.length; i++) {
          const e = ease((I.word - i * 0.05) / 0.42)
          ;(ls[i] as HTMLElement).style.setProperty("--wy", (a.reduced ? 0 : (1 - e) * -118).toFixed(2) + "%")
        }
      }
      const mast = mastRef.current
      if (mast) {
        const cells = mast.querySelectorAll(".pb-row>*")
        cells.forEach((c, i) => {
          const e = a.reduced ? 1 : ease((I.word - 0.55 - i * 0.12) / 0.4)
          ;(c as HTMLElement).style.setProperty("--ro", e.toFixed(3))
          ;(c as HTMLElement).style.setProperty("--ry", ((1 - e) * 10).toFixed(2) + "px")
        })
      }
      const cap = root.querySelectorAll(".pb-cap,.pb-mark")
      cap.forEach((c) => {
        const e = a.reduced ? 1 : ease((I.word - 1.1) / 0.4)
        ;(c as HTMLElement).style.setProperty("--co", e.toFixed(3))
        ;(c as HTMLElement).style.setProperty("--cy", ((1 - e) * 10).toFixed(2) + "px")
      })

      // the note writes itself; each glyph presses its key
      const svg = noteRef.current
      if (svg) {
        const paths = svg.querySelectorAll(".pb-gl")
        let allDone = true
        let lastEnd = 0
        paths.forEach((p, i) => {
          const st = a.glyphStarts[i] ?? 0
          const dur = 0.16
          const e = a.reduced ? 1 : Math.min(1, Math.max(0, (now - st) / dur))
          ;(p as SVGPathElement).style.strokeDashoffset = (1 - e).toFixed(3)
          if (e < 1) allDone = false
          lastEnd = Math.max(lastEnd, st + dur)
          const k = a.glyphKeys[i]
          if (k && now >= st && now < st + 0.05 && !a.reduced) a.keyAt.set(k, now)
        })
        const dood = svg.querySelector(".pb-dd") as SVGPathElement | null
        if (dood) {
          const e = a.reduced ? 1 : Math.min(1, Math.max(0, (now - lastEnd - 0.1) / 0.6))
          dood.style.strokeDashoffset = (1 - e).toFixed(3)
          if (e < 1) allDone = false
        }
        // hold, fade, next note (typed words stay until you stop typing for a while)
        const ink = svg.querySelector(".pb-ink") as SVGGElement | null
        if (typedRef.current === null || now - a.typedAt > 6) {
          if (typedRef.current !== null && now - a.typedAt > 6) setTyped(null)
          else if (allDone && a.fadeAt < 0 && t > 1) a.fadeAt = lastEnd + 0.6 + (a.reduced ? 4 : 2.6)
        }
        if (ink) {
          const f = a.fadeAt > 0 ? Math.min(1, Math.max(0, (now - a.fadeAt) / 0.28)) : 0
          ink.style.opacity = String(1 - f)
          if (a.fadeAt > 0 && f >= 1) {
            a.fadeAt = -10
            a.noteAt = now + 0.15
            a.noteIndex = (a.noteIndex + 1) % NOTES.length
            setNote(a.noteIndex)
            // every new note gives the burst a small pop, so touch screens see it move too
            if (!a.reduced && now - a.popAt > 1) startPop(now)
          }
        }
      }
      // keys spring back up after a moment
      a.keyAt.forEach((at, k) => {
        const el = keyRefs.current.get(k)
        if (!el) return
        const on = now - at < 0.14
        if (on !== el.classList.contains("on")) el.classList.toggle("on", on)
        if (!on) a.keyAt.delete(k)
      })
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const geoRef = useRef(geo)
  geoRef.current = geo
  const typedRef = useRef(typed)
  typedRef.current = typed

  function startPop(now: number) {
    const a = anim.current
    if (a.popPending) return
    a.popAt = now
    a.popSwapAt = now + 0.12
    a.popPending = true
  }

  // ---- input ----------------------------------------------------------------
  const onScenePointer = (e: RPointerEvent) => {
    if ((e.target as Element).closest("a,button")) return
    const a = anim.current
    if (a.reduced) {
      setSeed((s) => s + 1)
      return
    }
    if (performance.now() / 1000 - a.t0 < INTRO.on + INTRO.count + INTRO.pull) return
    const now = performance.now() / 1000
    startPop(now)
    a.keyAt.set(" ", now)
    // the screen moves on to the next note as well (typed words stay put)
    if (typedRef.current === null && (a.fadeAt < 0 || a.fadeAt > now + 0.05)) a.fadeAt = now + 0.05
  }
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const a = anim.current
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const r = root.getBoundingClientRect()
      a.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
      a.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
      a.hover = true
    }
    const leave = () => {
      a.tx = 0
      a.ty = 0
      a.hover = false
    }
    // hover the hero and type: your words go on the screen, Enter pops a burst
    const key = (e: KeyboardEvent) => {
      if (!a.hover && !root.contains(document.activeElement)) return
      const tg = e.target as HTMLElement | null
      if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT|A|BUTTON)$/.test(tg.tagName))) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const now = performance.now() / 1000
      if (now - a.t0 < INTRO.on + INTRO.count + INTRO.pull) return
      const ch = e.key.length === 1 ? e.key.toUpperCase() : ""
      if (e.key === "Enter" && typedRef.current) {
        startPop(now)
        a.keyAt.set("ENTER", now)
        return
      }
      if (e.key === "Escape") {
        a.typedAt = -10
        setTyped(null)
        return
      }
      if (e.key === "Backspace") {
        a.typedAt = now
        a.keyAt.set("BS", now)
        setTyped((s) => (s ? s.slice(0, -1) : s))
        return
      }
      if (!ch || !(GLYPHS[ch] || ch === " ")) return
      // Space scrolls the page until you have started writing
      if (ch === " " && !typedRef.current) return
      e.preventDefault()
      a.typedAt = now
      a.fadeAt = -10
      setTyped((s) => ((s ?? "") + ch).slice(0, 22))
    }
    root.addEventListener("pointermove", move)
    root.addEventListener("pointerleave", leave)
    window.addEventListener("keydown", key)
    return () => {
      root.removeEventListener("pointermove", move)
      root.removeEventListener("pointerleave", leave)
      window.removeEventListener("keydown", key)
    }
  }, [])

  const S = geo ? geo.screen : { x: 0, y: 0, w: 0, h: 0, r: 0 }
  const dots = "pbd" + uid
  const half = "pbh" + uid
  const grain = "pbg" + uid
  const brush = "pbb" + uid
  const shadow = "pbs" + uid
  const body = "pbc" + uid
  const glow = "pbw" + uid
  let gi = 0

  return (
    <section
      ref={rootRef}
      className={"pb-root" + (className ? " " + className : "")}
      style={{ height, background: "#121110", color: "#fffaf0", ...style }}
      aria-label="Kedhareswer, design engineer"
    >
      <link rel="stylesheet" href={FONT_HREF} />
      <style>{CSS}</style>

      <div className="pb-mast" ref={mastRef}>
        <h1 className="pb-word" ref={wordRef} aria-label="Kedhareswer">
          {WORD.split("").map((c, i) => (
            <span className="pb-l" key={i} aria-hidden="true">
              {c}
              {i === 2 ? (
                <svg className="pb-spark" viewBox="-20 -20 40 40" aria-hidden="true">
                  <path className="pb-sp" d="M0 -15Q1.6 -1.6 15 0Q1.6 1.6 0 15Q-1.6 1.6 -15 0Q-1.6 -1.6 0 -15Z" fill="#ffc62e" />
                </svg>
              ) : null}
            </span>
          ))}
        </h1>
        <div className="pb-row">
          <div className="pb-c1">Kedhar<br />eswer<br />Studio</div>
          <div className="pb-c2">
            <span>
              <b>Design engineer</b>
              Selected work for Client 1, 2 &amp; 3<sup>2026</sup>
            </span>
          </div>
          <div className="pb-c3">
            <a className="pb-cta" href={"mailto:" + email}>
              <svg className="pb-bl" viewBox="0 0 12 20" aria-hidden="true"><path d="M10 2Q4 2 5 7Q5.6 9.4 2 10Q5.6 10.6 5 13Q4 18 10 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Say hello
              <svg className="pb-br" viewBox="0 0 12 20" aria-hidden="true"><path d="M2 2Q8 2 7 7Q6.4 9.4 10 10Q6.4 10.6 7 13Q8 18 2 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </a>
          </div>
          <div className="pb-c4">©2026<br />Kedhareswer<br />All rights<br />reserved</div>
        </div>
      </div>

      <div className="pb-scene" ref={sceneRef} onPointerDown={onScenePointer} aria-hidden="true">
        {geo && burst ? (
          <>
            <svg className="pb-burst" width={size.sw} height={size.sh} viewBox={"0 0 " + size.sw + " " + size.sh}>
              <defs>
                <pattern id={dots} width="22" height="22" patternUnits="userSpaceOnUse">
                  <circle cx="5.5" cy="5.5" r="3.6" fill="#fffaf0" />
                  <circle cx="16.5" cy="16.5" r="3.6" fill="#fffaf0" />
                </pattern>
                <linearGradient id={grain} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#c8742f" />
                  <stop offset=".18" stopColor="#a8551c" />
                  <stop offset="1" stopColor="#5c2a0d" />
                </linearGradient>
              </defs>
              <rect x={-40} y={-40} width={size.sw + 80} height={size.sh + 80} fill={burst.field} />
              {burst.layers.map((layer, li) => (
                <g key={li} className="pb-lay" ref={(el) => { layerRefs.current[li] = el }}>
                  {layer.map((s, si) => (
                    <path key={si} d={s.d} fill={s.dots ? "url(#" + dots + ")" : s.fill} stroke={s.stroke} strokeWidth={s.sw} strokeLinejoin="round" />
                  ))}
                </g>
              ))}
              <g ref={deskRef}>
                <rect x={-40} y={geo.deskY} width={size.sw + 80} height={Math.max(0, size.sh - geo.deskY + 40)} fill={"url(#" + grain + ")"} />
                <path d={"M-40 " + r1(geo.deskY) + "H" + r1(size.sw + 40)} stroke={INK} strokeWidth="3" />
                <path d={"M-40 " + r1(geo.deskY + 2.5) + "H" + r1(size.sw + 40)} stroke="#e39a55" strokeWidth="2" opacity=".8" />
                {Array.from({ length: 9 }, (_, i) => {
                  const y = geo.deskY + 10 + i * Math.max(6, (size.sh - geo.deskY) / 9)
                  return <path key={i} d={"M-40 " + r1(y) + "C" + r1(size.sw * 0.25) + " " + r1(y - 5 + (i % 3) * 3) + " " + r1(size.sw * 0.6) + " " + r1(y + 6 - (i % 2) * 4) + " " + r1(size.sw + 40) + " " + r1(y + 1)} stroke="#3d1a06" strokeWidth="1.2" fill="none" opacity={0.22 + (i % 3) * 0.06} />
                })}
                <AcrylicBox x={geo.crtLeft + 596 * geo.k} y={geo.crtTop + 404 * geo.k} k={geo.k} />
              </g>
            </svg>

            <svg
              ref={crtRef}
              className="pb-crt"
              viewBox={"0 0 " + CRT_W + " " + CRT_H}
              style={{ left: geo.crtLeft, top: geo.crtTop, width: geo.crtW, height: geo.crtH }}
            >
              <defs>
                <linearGradient id={body} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#f4eddf" />
                  <stop offset=".55" stopColor="#e2d8c4" />
                  <stop offset="1" stopColor="#c9bca2" />
                </linearGradient>
                <pattern id={half} width="7" height="7" patternUnits="userSpaceOnUse">
                  <circle cx="3.5" cy="3.5" r="1.5" fill={INK} />
                </pattern>
                <radialGradient id={shadow}>
                  <stop offset="0" stopColor="#1d0b02" stopOpacity=".62" />
                  <stop offset=".6" stopColor="#1d0b02" stopOpacity=".28" />
                  <stop offset="1" stopColor="#1d0b02" stopOpacity="0" />
                </radialGradient>
                <radialGradient id={glow} cx=".5" cy=".5" r=".5">
                  <stop offset="0" stopColor="#fff36b" stopOpacity=".55" />
                  <stop offset="1" stopColor="#fff36b" stopOpacity="0" />
                </radialGradient>
                <clipPath id={"pbclip" + uid}><rect x="104" y="20" width="430" height="366" rx="28" /></clipPath>
              </defs>
              {/* contact shadows on the desk: darkest where things touch */}
              <ellipse cx="322" cy="505" rx="300" ry="22" fill={"url(#" + shadow + ")"} />
              <ellipse cx="356" cy="628" rx="300" ry="20" fill={"url(#" + shadow + ")"} />
              <ellipse cx="44" cy="606" rx="40" ry="10" fill={"url(#" + shadow + ")"} />
              {/* screen glow spilling on the case */}
              <ellipse cx="290" cy="174" rx="260" ry="200" fill={"url(#" + glow + ")"} />

              {/* the monitor's back shell */}
              <path d="M150 24L168 4H472L490 24Z" fill="#d2c6ae" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
              {/* monitor body */}
              <rect x="104" y="20" width="430" height="366" rx="28" fill={"url(#" + body + ")"} stroke={INK} strokeWidth="3.2" />
              <g clipPath={"url(#pbclip" + uid + ")"}>
                <path d="M470 20H540V390H440Q470 300 470 20Z" fill={"url(#" + half + ")"} opacity=".16" />
                <rect x="104" y="350" width="430" height="40" fill="#b9ab90" opacity=".55" />
              </g>
              <path d="M118 360V52Q118 34 136 34H500" stroke="#fffaf0" strokeWidth="3" fill="none" opacity=".7" strokeLinecap="round" />
              {/* bezel and the screen recess */}
              <rect x="138" y="46" width="304" height="260" rx="24" fill="#cbbea4" stroke={INK} strokeWidth="2.6" />
              <rect x="150" y="56" width="280" height="236" rx="24" fill="#3a332a" />
              <rect className="pb-hole" x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx={SCREEN.r} fill="#2a241d" />
              <text x="152" y="336" fontFamily="Unbounded, sans-serif" fontWeight="900" fontSize="15" fill="#4d4436" letterSpacing=".5">KEDHAR-86</text>
              <rect x="150" y="346" width="96" height="3" rx="1.5" fill="#a89a80" />
              {/* controls on the right */}
              <circle cx="486" cy="150" r="4.5" fill="#57e04a" stroke={INK} strokeWidth="1.6" />
              {[196, 232, 268].map((y) => (
                <g key={y}>
                  <circle cx="486" cy={y} r="13" fill="#d8ccb4" stroke={INK} strokeWidth="2.4" />
                  <circle cx="486" cy={y} r="8" fill="#9c8f78" stroke={INK} strokeWidth="1.4" />
                  <circle cx="483" cy={y - 3} r="3" fill="#fffaf0" opacity=".85" />
                </g>
              ))}
              {[326, 336, 346].map((y) => (
                <rect key={y} x="420" y={y} width="88" height="4.5" rx="2" fill="#5d5344" />
              ))}
              {/* a taped sticky note */}
              <g transform="rotate(8 496 60)">
                <rect x="452" y="18" width="86" height="80" fill="#ffbe6a" stroke={INK} strokeWidth="2.2" />
                <path d="M462 38Q478 30 494 40T526 36M462 52Q480 46 500 54M464 70L482 62L476 84Z" stroke="#7a3d0f" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="478" y="10" width="40" height="16" fill="#fffaf0" opacity=".55" transform="rotate(-6 498 18)" />
              </g>
              {/* neck */}
              <path d="M258 386H382L392 400H248Z" fill="#b8aa8f" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
              {/* base unit */}
              <rect x="66" y="398" width="508" height="104" rx="10" fill={"url(#" + body + ")"} stroke={INK} strokeWidth="3.2" />
              <path d="M80 412H560" stroke="#fffaf0" strokeWidth="2.4" opacity=".7" strokeLinecap="round" />
              <rect x="66" y="470" width="508" height="32" rx="10" fill="#b9ab90" opacity=".45" />
              <rect x="96" y="420" width="88" height="62" rx="4" fill="#3c67d8" stroke={INK} strokeWidth="2.2" />
              <path d="M106 434H172M106 446H160M106 458H168" stroke="#fffaf0" strokeWidth="3" strokeLinecap="round" />
              <circle cx="164" cy="470" r="6" fill="#ffe500" stroke={INK} strokeWidth="1.6" />
              <rect x="196" y="424" width="40" height="52" rx="3" fill="#fffaf0" stroke={INK} strokeWidth="2" />
              <path d="M202 434H230M202 444H230M202 454H230M202 464H230M210 428V472M220 428V472" stroke="#7e8db8" strokeWidth="1.2" />
              <rect x="290" y="430" width="176" height="11" rx="3" fill="#2a241d" />
              <rect x="290" y="452" width="68" height="20" rx="3" fill="#d6cab1" stroke={INK} strokeWidth="1.8" />
              <rect x="372" y="452" width="68" height="20" rx="3" fill="#d6cab1" stroke={INK} strokeWidth="1.8" />
              <circle cx="492" cy="438" r="5" fill="#57e04a" stroke={INK} strokeWidth="1.5" />
              <circle cx="512" cy="438" r="5" fill="#ff4b2b" stroke={INK} strokeWidth="1.5" />
              <circle cx="532" cy="438" r="5" fill="#ffb21a" stroke={INK} strokeWidth="1.5" />
              <path d="M490 462H548M490 472H548M490 482H548" stroke="#8a7c63" strokeWidth="3" strokeLinecap="round" />
              <rect x="470" y="400" width="104" height="100" rx="10" fill={"url(#" + half + ")"} opacity=".14" />

              {/* mouse and cable */}
              <path d="M70 584Q60 540 112 522Q140 512 150 520" stroke={INK} strokeWidth="2.4" fill="none" />
              <path d="M30 600Q22 572 46 566Q72 560 78 588Q82 610 56 612Q34 614 30 600Z" fill="#e2d8c4" stroke={INK} strokeWidth="2.6" />
              <path d="M38 578Q52 570 72 578M55 568L56 584" stroke={INK} strokeWidth="1.6" fill="none" />

              {/* keyboard */}
              <path d={"M" + KB[0].join(" ") + "L" + KB[1].join(" ") + "L" + KB[2].join(" ") + "L" + KB[3].join(" ") + "Z"} fill="#d9cfba" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
              <path d={"M" + KB[3].join(" ") + "L" + KB[2].join(" ") + "L" + (KB[2][0] - 2) + " " + (KB[2][1] + 14) + "L" + (KB[3][0] + 2) + " " + (KB[3][1] + 14) + "Z"} fill="#a3967c" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
              {KEYS.map((k) => (
                <g key={k.id} className="pb-key" ref={(el) => { if (el) keyRefs.current.set(k.id, el) }}>
                  <path d={k.side} fill="#ab9f86" stroke={INK} strokeWidth="1" />
                  <path className="pb-kt" d={k.top} fill="#f1eadb" />
                </g>
              ))}
            </svg>

            {/* in front: one slash across the desk, flames at the corners */}
            <svg ref={frontRef} className="pb-front" width={size.sw} height={size.sh} viewBox={"0 0 " + size.sw + " " + size.sh} style={{ left: 0, top: 0 }}>
              <path d={wedgePath(geo.crtLeft + geo.crtW * 0.99, geo.crtTop + geo.crtH * 0.86, -2.55, -geo.crtW * 0.1, geo.crtW * 0.26, 0.09)} fill="#8be32b" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
              <path d={circlePath(geo.crtLeft + geo.crtW * 0.06, geo.crtTop + geo.crtH * 0.6, Math.max(5, geo.k * 13))} fill="#3fe3d4" stroke={INK} strokeWidth="2" />
              <path d={circlePath(geo.crtLeft + geo.crtW * 0.97, geo.crtTop + geo.crtH * 0.42, Math.max(4, geo.k * 9))} fill="#fffaf0" stroke={INK} strokeWidth="2" />
              {[0, 1].map((side) => {
                const fw = Math.min(size.sw * 0.16, 190), fh = fw * 1.25
                const x = side ? size.sw - fw * 0.78 : -fw * 0.22
                const y = size.sh - fh * 0.82
                const f = (s: number, dx: number) => "M" + r1(x + fw * (0.5 + dx)) + " " + r1(y + fh) + "C" + r1(x + fw * (0.1 * s + 0.5 - 0.5 * s + dx)) + " " + r1(y + fh) + " " + r1(x + fw * (0.5 - 0.5 * s + dx)) + " " + r1(y + fh * (1 - 0.3 * s)) + " " + r1(x + fw * (0.5 - 0.35 * s + dx)) + " " + r1(y + fh * (1 - 0.55 * s)) + "C" + r1(x + fw * (0.5 - 0.3 * s + dx)) + " " + r1(y + fh * (1 - 0.4 * s)) + " " + r1(x + fw * (0.5 - 0.2 * s + dx)) + " " + r1(y + fh * (1 - 0.38 * s)) + " " + r1(x + fw * (0.5 - 0.18 * s + dx)) + " " + r1(y + fh * (1 - 0.5 * s)) + "C" + r1(x + fw * (0.5 - 0.22 * s + dx)) + " " + r1(y + fh * (1 - 0.7 * s)) + " " + r1(x + fw * (0.5 - 0.1 * s + dx)) + " " + r1(y + fh * (1 - 0.85 * s)) + " " + r1(x + fw * (0.5 - 0.12 * s + dx)) + " " + r1(y + fh * (1 - s)) + "C" + r1(x + fw * (0.5 + 0.05 * s + dx)) + " " + r1(y + fh * (1 - 0.82 * s)) + " " + r1(x + fw * (0.5 + 0.2 * s + dx)) + " " + r1(y + fh * (1 - 0.65 * s)) + " " + r1(x + fw * (0.5 + 0.16 * s + dx)) + " " + r1(y + fh * (1 - 0.42 * s)) + "C" + r1(x + fw * (0.5 + 0.22 * s + dx)) + " " + r1(y + fh * (1 - 0.5 * s)) + " " + r1(x + fw * (0.5 + 0.28 * s + dx)) + " " + r1(y + fh * (1 - 0.52 * s)) + " " + r1(x + fw * (0.5 + 0.3 * s + dx)) + " " + r1(y + fh * (1 - 0.62 * s)) + "C" + r1(x + fw * (0.5 + 0.48 * s + dx)) + " " + r1(y + fh * (1 - 0.4 * s)) + " " + r1(x + fw * (0.5 + 0.45 * s + dx)) + " " + r1(y + fh) + " " + r1(x + fw * (0.5 + dx)) + " " + r1(y + fh) + "Z"
                return (
                  <g key={side}>
                    <path d={f(1, 0)} fill="#ee2a24" stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
                    <path d={f(0.62, 0.02)} fill="#ffe41c" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
                  </g>
                )
              })}
            </svg>
          </>
        ) : null}

        <p className="pb-cap">
          <span>©2026 Kedhareswer</span>
          <span>Client 1 · Client 2 · Client 3</span>
        </p>
        <svg className="pb-mark" viewBox="0 0 64 64" aria-hidden="true">
          <path d={starPath(32, 32, 12, 31, 24, 0.2, rng(5))} fill="#ffc62e" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          <text x="32" y="40" textAnchor="middle" fontFamily="Unbounded, sans-serif" fontWeight="900" fontSize="21" fill={INK}>K</text>
        </svg>
      </div>
      <span className="pb-hint">Click the scene to pop a new burst. Hover and type to write on the screen.</span>

      <div className="pb-dark" ref={darkRef} aria-hidden="true" />
      {/* the screen: one surface from the boot field to the monitor glass */}
      <div
        ref={screenRef}
        className="pb-screen"
        aria-hidden="true"
        style={{
          clipPath: "inset(50% 50% 50% 50%)",
          background:
            "radial-gradient(" + (S.w * 0.78).toFixed(1) + "px " + (S.h * 0.8).toFixed(1) + "px at " + (S.x + S.w / 2).toFixed(1) + "px " + (S.y + S.h / 2).toFixed(1) + "px, #fff27c 0%, " + SCREEN_YELLOW + " 55%, #f3c300 100%)",
        }}
      >
        <div className="pb-glass" />
        <div style={{ position: "absolute", inset: 0, background: "#fffbe0", opacity: "var(--flash,0)" as unknown as number }} />
        <div className="pb-boot" ref={bootRef}>
          <b ref={(el) => { bootNum.current = el }}>00</b>
          <span>KEDHAR-86 · warming up</span>
        </div>
        <svg ref={noteRef} className="pb-note" viewBox={"0 0 " + SCREEN.w + " " + SCREEN.h} style={{ left: S.x, top: S.y, width: S.w, height: S.h }}>
          <defs>
            <filter id={brush} x="-5%" y="-5%" width="110%" height="110%">
              <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" />
              <feDisplacementMap in="SourceGraphic" scale="1.6" />
            </filter>
          </defs>
          <g className="pb-ink" filter={"url(#" + brush + ")"} transform={"rotate(-7 130 108)"}>
            {placed.map((l) => (
              <g key={l.i + "-" + note + "-" + (typed !== null ? "t" : "n")} transform={"translate(" + r1(l.x) + " " + r1(l.y) + ") scale(" + l.k.toFixed(3) + ")"}>
                {l.glyphs.map((g) => {
                  const idx = gi++
                  return (
                    <path
                      key={idx}
                      className="pb-gl"
                      d={g.d}
                      pathLength={1}
                      strokeDasharray="1 1"
                      style={{ strokeDashoffset: 1 }}
                      transform={"translate(" + g.x + " " + g.dy + ") rotate(" + g.rot + " " + g.w / 2 + " 5)"}
                      fill="none"
                      stroke={INK}
                      strokeWidth={1.35}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )
                })}
              </g>
            ))}
            {doodle >= 0 ? (
              <path className="pb-dd" d={DOODLES[doodle]} pathLength={1} strokeDasharray="1 1" style={{ strokeDashoffset: 1 }} transform="translate(188 26) scale(1.3)" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
            ) : null}
          </g>
        </svg>
      </div>
    </section>
  )
}

/**
 * Finds the enclosed counter of a glyph: draws it on a canvas, floods the
 * outside from the edges and returns the leftover hole's centre (in em, x from
 * the glyph origin, y above the baseline) and its height in em.
 */
function counterOf(ch: string) {
  const S = 200, F = 140, ox = 30, base = 170
  const c = document.createElement("canvas")
  c.width = S
  c.height = S
  const g = c.getContext("2d", { willReadFrequently: true })
  if (!g) return null
  g.font = "900 " + F + "px Unbounded, 'Arial Black', sans-serif"
  g.fillStyle = "#000"
  g.fillText(ch, ox, base)
  const d = g.getImageData(0, 0, S, S).data
  const seen = new Uint8Array(S * S)
  const ink = (i: number) => d[i * 4 + 3] > 110
  const stack: number[] = []
  for (let i = 0; i < S; i++) stack.push(i, (S - 1) * S + i, i * S, i * S + S - 1)
  while (stack.length) {
    const i = stack.pop() as number
    if (seen[i] || ink(i)) continue
    seen[i] = 1
    const x = i % S, y = (i / S) | 0
    if (x > 0) stack.push(i - 1)
    if (x < S - 1) stack.push(i + 1)
    if (y > 0) stack.push(i - S)
    if (y < S - 1) stack.push(i + S)
  }
  let x0 = S, x1 = -1, y0 = S, y1 = -1
  for (let i = 0; i < S * S; i++) {
    if (seen[i] || ink(i)) continue
    const x = i % S, y = (i / S) | 0
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
  }
  if (x1 < 0) return null
  return { cx: ((x0 + x1 + 1) / 2 - ox) / F, cy: (base - (y0 + y1 + 1) / 2) / F, h: (y1 - y0 + 1) / F, w: (x1 - x0 + 1) / F }
}

/** Ease for the boot field's own fade: on once the tube is lit. */
function pw01(p: number) {
  return Math.min(1, Math.max(0, (p - 0.6) / 0.4))
}

/** A clear desk box holding a pink diskette, drawn at the computer's scale. */
function AcrylicBox({ x, y, k }: { x: number; y: number; k: number }) {
  const P = (px: number, py: number) => r1(x + px * k) + " " + r1(y + py * k)
  return (
    <g>
      <ellipse cx={x + 66 * k} cy={y + 104 * k} rx={74 * k} ry={9 * k} fill="#1d0b02" opacity=".35" />
      <path d={"M" + P(14, 10) + "L" + P(132, 10) + "L" + P(132, 92) + "L" + P(14, 92) + "Z"} fill="#fffaf0" fillOpacity=".22" stroke={INK} strokeWidth="2" />
      <path d={"M" + P(30, 30) + "L" + P(104, 20) + "L" + P(112, 92) + "L" + P(38, 100) + "Z"} fill="#ec2a9c" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d={"M" + P(52, 27) + "L" + P(86, 23) + "L" + P(88, 44) + "L" + P(54, 48) + "Z"} fill="#d8dde6" stroke={INK} strokeWidth="1.6" />
      <path d={"M" + P(46, 66) + "L" + P(98, 60) + "L" + P(102, 92) + "L" + P(50, 98) + "Z"} fill="#fffaf0" stroke={INK} strokeWidth="1.4" />
      <path d={"M" + P(0, 24) + "L" + P(118, 24) + "L" + P(118, 108) + "L" + P(0, 108) + "Z"} fill="#e9f4ff" fillOpacity=".28" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <path d={"M" + P(0, 24) + "L" + P(14, 10) + "M" + P(118, 24) + "L" + P(132, 10) + "M" + P(118, 108) + "L" + P(132, 92)} stroke={INK} strokeWidth="2" />
      <path d={"M" + P(10, 36) + "L" + P(10, 70) + "M" + P(18, 34) + "L" + P(18, 50)} stroke="#fffaf0" strokeWidth={Math.max(1.5, 3 * k)} strokeLinecap="round" opacity=".9" />
    </g>
  )
}

/** Your typed words, broken into at most two lines at a space near the middle. */
function splitTyped(s: string): [string, string] {
  const t = s.replace(/\s+/g, " ").trimStart()
  if (t.length <= 11) return [t, ""]
  const mid = t.lastIndexOf(" ", 12)
  return mid > 2 ? [t.slice(0, mid), t.slice(mid + 1)] : [t.slice(0, 11), t.slice(11)]
}
