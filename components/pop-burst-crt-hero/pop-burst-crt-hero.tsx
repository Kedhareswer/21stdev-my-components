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
  { base: "#ff6a1a", outer: "#ee2a24", mid: "#ec2a9c", hot: "#ffb21a", blob: "#2b4fe0", core: "#ffe41c", slash: "#8be32b" },
  { base: "#ec2a9c", outer: "#ff6a1a", mid: "#ee2a24", hot: "#ffe41c", blob: "#2b4fe0", core: "#fff35c", slash: "#3fe3d4" },
  { base: "#ee2a24", outer: "#ec2a9c", mid: "#ff8a1a", hot: "#ffd21a", blob: "#2b4fe0", core: "#ffe41c", slash: "#8be32b" },
  { base: "#ff8a1a", outer: "#ee2a24", mid: "#b62ae0", hot: "#ffe41c", blob: "#2b4fe0", core: "#fff35c", slash: "#3fe3d4" },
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

  // 0: a dense ring of thin spikes, edged in ink, over the flat field
  const spikeFill = [pal.outer, "#fffaf0", pal.hot, INK, pal.mid, "#fffaf0"]
  for (let i = 0; i < 96; i++) {
    const a = spin + (i / 96) * Math.PI * 2 + (rand() - 0.5) * 0.06
    L[0].push({ d: wedgePath(cx, cy, a, R * (0.18 + rand() * 0.2), R * (0.85 + rand() * 0.3), 0.012 + rand() * 0.026), fill: spikeFill[i % spikeFill.length], stroke: INK, sw: 1.6 })
  }
  // 1: the big outer star, with a white rim
  L[1].push({ d: starPath(cx, cy, 30, R * 0.9, R * 0.5, 0.7, rand, spin), fill: "#fffaf0", stroke: INK, sw: 2.6 })
  L[1].push({ d: starPath(cx, cy, 28, R * 0.82, R * 0.44, 0.7, rand, spin + 0.05), fill: pal.outer, stroke: INK, sw: 2.6 })
  // 2: the polka-dotted middle star, then a hot inner band
  const mid = starPath(cx, cy, 24, R * 0.64, R * 0.32, 0.75, rand, spin + 0.3)
  L[2].push({ d: mid, fill: pal.mid, stroke: INK, sw: 2.6 })
  L[2].push({ d: mid, fill: "", dots: true })
  L[2].push({ d: starPath(cx, cy, 20, R * 0.44, core * 1.5, 0.7, rand, spin + 0.45), fill: pal.hot, stroke: INK, sw: 2.4 })
  // 3: a few blue polka blobs far out, and white zigzag bolts
  for (let i = 0; i < 4; i++) {
    const a = spin + (i / 4) * Math.PI * 2 + 0.4 + rand() * 0.5
    const d = R * (0.6 + rand() * 0.14)
    const bx = cx + Math.cos(a) * d, by = cy + Math.sin(a) * d * 0.8
    const s = starPath(bx, by, 11, R * (0.08 + rand() * 0.05), R * 0.05, 0.7, rand, rand() * 3)
    L[3].push({ d: s, fill: pal.blob, stroke: INK, sw: 2.2 })
    L[3].push({ d: s, fill: "", dots: true })
  }
  for (let i = 0; i < 9; i++) {
    const a = spin + 0.5 + (i / 9) * Math.PI * 2 + (rand() - 0.5) * 0.4
    L[3].push({ d: boltPath(cx, cy, a, core * 1.2, R * (0.3 + rand() * 0.3), R * 0.014, R * 0.016), fill: i % 3 ? "#fffaf0" : INK, stroke: INK, sw: 2 })
  }
  // 4: the core that hugs the monitor: lime spikes, white rim, yellow
  L[4].push({ d: starPath(cx, cy, 13, core * 2.05, core * 1.15, 0.9, rand, spin + 0.7), fill: pal.slash, stroke: INK, sw: 2.4 })
  L[4].push({ d: starPath(cx, cy, 18, core * 1.62, core * 1.08, 0.55, rand, spin + 0.12), fill: "#fffaf0", stroke: INK, sw: 2.6 })
  L[4].push({ d: starPath(cx, cy, 16, core * 1.42, core * 0.98, 0.5, rand, spin + 0.2), fill: pal.core, stroke: INK, sw: 2.2 })
  // 5: neon streaks and confetti dots
  const neon = [pal.slash, "#3fe3d4", pal.core, "#ff5bd8"]
  for (let i = 0; i < 10; i++) {
    const a = spin + 1 + i * 0.83 + rand() * 0.3
    L[5].push({ d: wedgePath(cx, cy, a, core * 1.15, R * (0.5 + rand() * 0.4), 0.004 + rand() * 0.006), fill: neon[i % 4], stroke: INK, sw: 1.6 })
  }
  for (let i = 0; i < 24; i++) {
    const a = rand() * Math.PI * 2
    const d = core * 1.3 + rand() * R * 0.6
    L[5].push({ d: circlePath(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.85, 3 + rand() * 8), fill: i % 4 ? "#3fe3d4" : "#fffaf0", stroke: INK, sw: 1.6 })
  }
  return { field: pal.base, layers: L }
}

/** Layout of the scene: where the computer sits, and its screen in root pixels. */
export const CRT_W = 1217
export const CRT_H = 1009
/** The dark glass in the photo, in image pixels. */
export const SCREEN = { x: 160, y: 53, w: 582, h: 428, r: 44 }
/** The note is laid out on a 260 x 216 board, centred on the glass. */
export const NOTE_W = 260
export const NOTE_H = 216
/** Photos live on the deployed site (21st caps a file at 200 kB). */
export const IMG = "https://kedhar-components.pages.dev/pop-burst-crt-hero/"

export function layoutScene(sceneW: number, sceneH: number, mastH: number) {
  const portrait = sceneH > sceneW * 0.95
  let crtW = Math.min(sceneH * 1.0 * (CRT_W / CRT_H), sceneW * (portrait ? 1.05 : 0.62))
  crtW = Math.max(crtW, 160)
  const crtH = crtW * (CRT_H / CRT_W)
  const k = crtW / CRT_W
  // the monitor (not the whole set) is centred; the keyboard runs off to the right
  const crtLeft = sceneW / 2 - 492 * k
  const crtTop = sceneH - crtH * 0.93
  return {
    crtW, crtH, crtLeft, crtTop, k,
    cx: crtLeft + 451 * k,
    cy: crtTop + 267 * k,
    deskY: crtTop + 690 * k,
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
  const maxW = [doodle ? 162 : 216, 192]
  const placed = out.map((l, i) => {
    const k = Math.min(l.width ? maxW[i] / l.width : 5, 5.6)
    return { ...l, k, x: 22 + (i ? 22 : 0), y: i ? 116 : 46 }
  })
  if (placed.length === 2) {
    // the second line sits one cap-height plus a gap below the first
    placed[1].y = placed[0].y + placed[0].k * 10 + 16
  } else if (placed.length === 1) {
    placed[0].y = 108 - placed[0].k * 5
  }
  return placed
}
// #endregion


const FONT_HREF = "https://fonts.googleapis.com/css2?family=Unbounded:wght@400;600;900&display=swap"
const WORD = "KEDHARESWER"

const CSS =
  ".pb-root{position:relative;box-sizing:border-box;width:100%;overflow:hidden;display:flex;flex-direction:column;container-type:size;font-family:Unbounded,'Arial Black',system-ui,sans-serif;-webkit-font-smoothing:antialiased;isolation:isolate;--g:clamp(14px,2.4cqw,40px)}" +
  ".pb-root *{box-sizing:border-box}" +
  ".pb-mast{position:relative;z-index:3;flex:none;padding:var(--g) var(--g) 0;background:#121110}" +
  ".pb-word{margin:0;white-space:nowrap;font-weight:900;line-height:.86;letter-spacing:0;color:#ffc62e;font-size:var(--ws,80px);padding:.04em 0 .02em;overflow:hidden;clip-path:inset(0 -2px)}" +
  ".pb-l{display:inline-block;position:relative;translate:0 var(--wy,-118%)}" +
  ".pb-spark{position:absolute;left:50%;top:50%;width:.2em;height:.2em;translate:-50% -50%;pointer-events:none;overflow:visible}" +
  ".pb-row{display:grid;grid-template-columns:1fr auto 1fr;align-items:stretch;margin-top:calc(var(--g) * .55);border-top:1.5px solid rgba(255,250,240,.55);border-bottom:1.5px solid rgba(255,250,240,.55);color:#fffaf0;font-size:clamp(8.5px,.82cqw,12.5px);line-height:1.15;letter-spacing:.02em}" +
  ".pb-row>*{padding:.9em 0;display:flex;align-items:center;opacity:var(--ro,0);translate:0 var(--ry,10px)}" +
  ".pb-c2{justify-content:flex-start;text-align:left;padding-right:2.2em;font-weight:600;line-height:1.45}" +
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
  ".pb-screen{position:absolute;inset:0;z-index:6;pointer-events:none;will-change:clip-path}" +
  ".pb-dark{position:absolute;inset:0;z-index:5;background:#121110;pointer-events:none}" +
  ".pb-glass{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(60,30,0,.07) 0 1px,transparent 1px 3px)}" +
  ".pb-boot{position:absolute;left:50%;top:50%;translate:-50% -50%;display:flex;flex-direction:column;align-items:center;gap:.6em;color:#151210;white-space:nowrap}" +
  ".pb-boot b{font-weight:900;font-size:clamp(56px,14cqw,220px);line-height:.85;font-variant-numeric:tabular-nums}" +
  ".pb-boot span{font-weight:600;font-size:clamp(10px,1cqw,14px);letter-spacing:.12em;text-transform:uppercase}" +
  ".pb-note{position:absolute;overflow:visible}" +
  ".pb-hint{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
  "@container (max-width: 640px){.pb-row{grid-template-columns:1fr auto}.pb-c4{display:none}.pb-c3{border-right:0;padding-right:0;padding-left:1.4em}.pb-c2{padding-right:1em}}" +
  "@container (max-height: 520px) and (max-width: 759px){.pb-mast{padding-top:60px}}" +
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
          ;(p as SVGPathElement).style.opacity = e > 0 ? "1" : "0"
          if (e < 1) allDone = false
          lastEnd = Math.max(lastEnd, st + dur)
          const k = a.glyphKeys[i]
          if (k && now >= st && now < st + 0.05 && !a.reduced) a.keyAt.set(k, now)
        })
        const dood = svg.querySelector(".pb-dd") as SVGPathElement | null
        if (dood) {
          const e = a.reduced ? 1 : Math.min(1, Math.max(0, (now - lastEnd - 0.1) / 0.6))
          dood.style.strokeDashoffset = (1 - e).toFixed(3)
          dood.style.opacity = e > 0 ? "1" : "0"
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
                  <stop offset="0" stopColor="#1d0b02" stopOpacity=".55" />
                  <stop offset=".08" stopColor="#1d0b02" stopOpacity=".12" />
                  <stop offset=".7" stopColor="#1d0b02" stopOpacity="0" />
                  <stop offset="1" stopColor="#1d0b02" stopOpacity=".25" />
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
                <image href={IMG + "desk.webp"} x={-40} y={geo.deskY} width={size.sw + 80} height={Math.max(1, size.sh - geo.deskY + 2)} preserveAspectRatio="xMidYMax slice" />
                <rect x={-40} y={geo.deskY} width={size.sw + 80} height={Math.max(1, size.sh - geo.deskY + 2)} fill={"url(#" + grain + ")"} />
              </g>
            </svg>

            <svg
              ref={crtRef}
              className="pb-crt"
              viewBox={"0 0 " + CRT_W + " " + CRT_H}
              style={{ left: geo.crtLeft, top: geo.crtTop, width: geo.crtW, height: geo.crtH }}
            >
              <defs>
                <filter id={shadow} x="-20%" y="-60%" width="140%" height="220%">
                  <feGaussianBlur stdDeviation="16" />
                </filter>
                <filter id={half} x="-20%" y="-60%" width="140%" height="220%">
                  <feGaussianBlur stdDeviation="4" />
                </filter>
              </defs>
              {/* contact shadows: light comes from the upper left, so they fall right and down */}
              <g fill="#1d0b02">
                <path d="M14 796L889 796L960 850L40 852Z" opacity=".85" filter={"url(#" + shadow + ")"} />
                <path d="M889 704L940 716L956 842L889 812Z" opacity=".8" filter={"url(#" + shadow + ")"} />
                <path d="M10 802L889 802L902 818L18 818Z" opacity=".75" filter={"url(#" + half + ")"} />
                <path d="M141 769L1156 730L1262 986L104 1030Z" opacity=".8" filter={"url(#" + shadow + ")"} />
                <path d="M1118 720L1136 726L1230 972L1214 968Z" opacity=".7" filter={"url(#" + half + ")"} />
              </g>
              {/* the diskette box sits on the desk behind the keyboard */}
              <path d="M1136 824L1354 820L1398 846L1148 850Z" fill="#1d0b02" opacity=".7" filter={"url(#" + shadow + ")"} />
              <image href={IMG + "diskbox.webp"} x={1128} y={536} width={226} height={288} />
              <image href={IMG + "computer.webp"} x={0} y={0} width={CRT_W} height={CRT_H} />
              {/* a note taped to the monitor's top-right corner */}
              <g transform="rotate(7 790 70)">
                <rect x={712} y={-8} width={150} height={150} fill="#1d0b02" opacity=".45" filter={"url(#" + half + ")"} transform="translate(8 10)" />
                <image href={IMG + "note.webp"} x={706} y={-22} width={162} height={173} />
              </g>
              <text x="200" y="526" fontFamily="Unbounded, sans-serif" fontWeight="900" fontSize="20" letterSpacing="1.5" fill="#6d6148" opacity=".85">KEDHAR-86</text>
              <rect className="pb-hole" x={SCREEN.x} y={SCREEN.y} width={SCREEN.w} height={SCREEN.h} rx={SCREEN.r} fill="none" />
            </svg>

            {/* in front: neon streaks across the desk, two small flame licks inside the burst */}
            <svg ref={frontRef} className="pb-front" width={size.sw} height={size.sh} viewBox={"0 0 " + size.sw + " " + size.sh} style={{ left: 0, top: 0 }}>
              {[
                [0.97, 0.9, -2.45, -0.06, 0.34, 0.05, "#8be32b"],
                [1.18, 0.62, -2.82, 0, 0.36, 0.04, "#ff5bd8"],
                [-0.12, 0.98, -0.42, 0, 0.3, 0.045, "#ffe41c"],
              ].map((t, i) => (
                <path key={i} d={wedgePath(geo.crtLeft + geo.crtW * (t[0] as number), geo.crtTop + geo.crtH * (t[1] as number), t[2] as number, geo.crtW * (t[3] as number), geo.crtW * (t[4] as number), t[5] as number)} fill={t[6] as string} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
              ))}
              <path d={circlePath(geo.crtLeft + geo.crtW * 0.06, geo.crtTop + geo.crtH * 0.6, Math.max(5, geo.k * 13))} fill="#3fe3d4" stroke={INK} strokeWidth="2" />
              <path d={circlePath(geo.crtLeft + geo.crtW * 0.97, geo.crtTop + geo.crtH * 0.42, Math.max(4, geo.k * 9))} fill="#fffaf0" stroke={INK} strokeWidth="2" />
              {[0, 1].map((side) => {
                const fw = Math.max(34, geo.crtW * 0.13), fh = fw * 1.15
                const x = side ? geo.crtLeft + geo.crtW * 1.2 : geo.crtLeft - geo.crtW * 0.2 - fw
                const y = geo.deskY - fh * (side ? 0.98 : 0.7)
                const lick = (sc: number, dx: number) => {
                  const w = fw * sc, h = fh * sc, x0 = x + dx * fw + (fw - w) / 2, y0 = y + fh - h
                  return "M" + r1(x0) + " " + r1(y0 + h) + "L" + r1(x0 + w * 0.08) + " " + r1(y0 + h * 0.45) + "L" + r1(x0 + w * 0.26) + " " + r1(y0 + h * 0.66) + "L" + r1(x0 + w * 0.36) + " " + r1(y0 + h * 0.1) + "L" + r1(x0 + w * 0.52) + " " + r1(y0 + h * 0.55) + "L" + r1(x0 + w * 0.66) + " " + r1(y0) + "L" + r1(x0 + w * 0.74) + " " + r1(y0 + h * 0.58) + "L" + r1(x0 + w * 0.92) + " " + r1(y0 + h * 0.36) + "L" + r1(x0 + w) + " " + r1(y0 + h) + "Z"
                }
                return (
                  <g key={side}>
                    <path d={lick(1, 0)} fill="#ee2a24" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
                    <path d={lick(0.58, 0.04)} fill="#ffe41c" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
                  </g>
                )
              })}
            </svg>
          </>
        ) : null}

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
        <svg ref={noteRef} className="pb-note" viewBox={"0 0 " + NOTE_W + " " + NOTE_H} preserveAspectRatio="xMidYMid meet" style={{ left: S.x, top: S.y, width: S.w, height: S.h }}>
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
                      style={{ strokeDashoffset: 1, opacity: 0 }}
                      transform={"translate(" + g.x + " " + g.dy + ") rotate(" + g.rot + " " + g.w / 2 + " 5)"}
                      fill="none"
                      stroke={INK}
                      strokeWidth={2.3}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )
                })}
              </g>
            ))}
            {doodle >= 0 ? (
              <path className="pb-dd" d={DOODLES[doodle]} pathLength={1} strokeDasharray="1 1" style={{ strokeDashoffset: 1, opacity: 0 }} transform="translate(188 26) scale(1.3)" fill="none" stroke={INK} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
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

function splitTyped(s: string): [string, string] {
  const t = s.replace(/\s+/g, " ").trimStart()
  if (t.length <= 11) return [t, ""]
  const mid = t.lastIndexOf(" ", 12)
  return mid > 2 ? [t.slice(0, mid), t.slice(mid + 1)] : [t.slice(0, 11), t.slice(11)]
}
