"use client"

import { useEffect, useRef, useState } from "react"

/**
 * YarnSignatureFooter
 *
 * A footer signed in wool. When it comes into view a ball of yarn rolls in from
 * the right, lays the divider line under the links, then writes your name across
 * the full width and runs out on the last letter. After that nothing moves.
 */
export interface YarnFooterLink {
  label: string
  href: string
}

export interface YarnSignatureFooterProps {
  /** The closing line, set large at the top left. */
  heading?: string
  ctaLabel?: string
  ctaHref?: string
  /** Two short columns of links. */
  links?: [YarnFooterLink[], YarnFooterLink[]]
  /** The word the yarn writes. Letters a to z, three to nine look best. One unbroken line, so t has no bar and i no dot. */
  word?: string
  /** Small print, bottom left. */
  note?: string
  /** Yarn colour, hex. */
  yarn?: string
  /** Seconds the yarn takes to run out. */
  duration?: number
  /** Minimum height, a definite length. The footer grows if the links need more room. */
  height?: string | number
  className?: string
}

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Caprasimo&family=Figtree:wght@500;600&display=swap"

const CSS =
  ".ysf-root{--ysf-field:#f7c43c;--ysf-ink:#2b1650;--ysf-on:#fff6dc;position:relative;box-sizing:border-box;width:100%;min-height:var(--ysf-h);overflow:clip;container-type:inline-size;display:flex;flex-direction:column;background:var(--ysf-field);color:var(--ysf-ink);font-family:Figtree,ui-sans-serif,system-ui,sans-serif;font-weight:500;-webkit-font-smoothing:antialiased}" +
  ":where(.dark) .ysf-root{--ysf-field:#21113f;--ysf-ink:#f7c43c;--ysf-on:#21113f}" +
  ".ysf-root :where(*){box-sizing:border-box}" +
  ".ysf-root>canvas,.ysf-wool{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;pointer-events:none;z-index:2}.ysf-wool canvas{position:absolute;left:0;top:0;max-width:none}" +
  ".ysf-top{position:relative;z-index:1;display:grid;grid-template-columns:1fr auto;gap:40px 8cqw;align-items:start;padding:calc(var(--ysf-h)*.075) 5cqw 0;opacity:0;transition:opacity .6s ease}" +
  ".ysf-typed .ysf-top{opacity:1}" +
  ".ysf-head{margin:0;max-width:12.5em;font-family:Caprasimo,Georgia,serif;font-weight:400;font-size:clamp(40px,min(6cqw,calc(var(--ysf-h)*.09)),100px);line-height:1.02;letter-spacing:-.01em;text-wrap:balance}" +
  ".ysf-cta{display:inline-flex;align-items:center;justify-content:center;margin-top:28px;min-height:56px;padding:0 32px;border-radius:999px;background:var(--ysf-ink);color:var(--ysf-on);font-size:clamp(17px,1.4cqw,21px);font-weight:600;text-decoration:none;transition:background-color .35s ease,color .35s ease;box-shadow:inset 0 0 0 2px var(--ysf-ink)}" +
  "@media (hover:hover){.ysf-cta:hover{background-color:transparent;color:var(--ysf-ink)}}" +
  ".ysf-nav{display:flex;gap:clamp(48px,6cqw,110px)}" +
  ".ysf-nav ul{margin:0;padding:0;list-style:none}" +
  ".ysf-link{display:flex;align-items:center;min-height:44px;font-size:clamp(18px,1.5cqw,23px);color:inherit;text-decoration:underline;text-decoration-color:transparent;text-decoration-thickness:2px;text-underline-offset:.28em;transition:text-decoration-color .3s ease}" +
  ".ysf-link:hover{text-decoration-color:currentColor}" +
  ".ysf-cta:focus-visible,.ysf-link:focus-visible{outline:3px solid var(--ysf-ink);outline-offset:4px;border-radius:999px}" +
  // The room the yarn draws in: divider first, then the name.
  ".ysf-pen{flex:1 0 auto;min-height:max(calc(var(--ysf-h)*.46),min(29.5cqw,calc(var(--ysf-h) - 330px)))}" +
  ".ysf-note{position:relative;z-index:1;margin:0;padding:0 5cqw calc(var(--ysf-h)*.045);font-size:16px;line-height:1.4;opacity:0;transition:opacity .9s ease}" +
  // The small print waits for the signature, so the ball never rolls over it.
  ".ysf-signed .ysf-note{opacity:1}" +
  ".ysf-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}" +
  "@container (max-width:640px){.ysf-top{grid-template-columns:1fr}.ysf-pen{min-height:62cqw}.ysf-nav{gap:0}.ysf-nav ul{width:50%}}" +
  "@media (prefers-reduced-motion:reduce){.ysf-top,.ysf-cta,.ysf-link,.ysf-note{transition:none}}"

// #region path
type Pt = [number, number]
type Box = { l: number; t: number; r: number; b: number }

// Joined-up letters drawn as one line. y is up: 0 baseline, 1 x-height, 2.2 ascender.
// Each glyph is [advance, ...points]; the first point follows the previous letter's exit at (0, .14).
const GLYPHS: Record<string, [number, ...Pt[]]> = {
  a: [1.14, [0.1, 0.62], [0.38, 1], [0.68, 0.72], [0.6, 0.16], [0.32, 0], [0.08, 0.36], [0.24, 0.88], [0.56, 0.98], [0.76, 0.62], [0.82, 0.14], [1, 0]],
  b: [1.12, [0.2, 0.9], [0.42, 1.8], [0.3, 2.2], [0.12, 1.8], [0.1, 0.8], [0.18, 0.12], [0.48, 0], [0.76, 0.32], [0.68, 0.8], [0.5, 0.86], [0.62, 0.62], [0.9, 0.62]],
  c: [0.94, [0.06, 0.6], [0.28, 1.02], [0.62, 1.06], [0.72, 0.88], [0.58, 0.82], [0.36, 0.93], [0.14, 0.56], [0.28, 0.08], [0.6, 0]],
  d: [1.2, [0.1, 0.62], [0.38, 1], [0.66, 0.72], [0.6, 0.16], [0.32, 0], [0.08, 0.36], [0.22, 0.86], [0.54, 0.96], [0.8, 1.4], [0.92, 1.95], [0.8, 2.2], [0.68, 1.9], [0.72, 0.9], [0.84, 0.14], [1.04, 0]],
  e: [0.9, [0.28, 0.4], [0.54, 0.74], [0.42, 1], [0.16, 0.8], [0.12, 0.34], [0.38, 0], [0.7, 0.04]],
  f: [0.95, [0.24, 0.8], [0.52, 1.8], [0.4, 2.2], [0.22, 1.8], [0.2, 0.5], [0.18, -0.6], [0.32, -0.85], [0.46, -0.5], [0.34, 0], [0.56, 0.18]],
  g: [1.12, [0.1, 0.62], [0.38, 1], [0.68, 0.72], [0.58, 0.18], [0.3, 0.06], [0.08, 0.42], [0.24, 0.9], [0.56, 0.98], [0.72, 0.5], [0.68, -0.5], [0.42, -0.85], [0.2, -0.6], [0.5, -0.14], [0.86, 0.06]],
  h: [1.24, [0.2, 0.9], [0.44, 1.8], [0.32, 2.2], [0.14, 1.8], [0.08, 0.9], [0.06, 0.12], [0.15, 0.02], [0.24, 0.52], [0.48, 0.98], [0.74, 0.8], [0.76, 0.3], [0.94, 0]],
  i: [0.78, [0.08, 0.6], [0.18, 0.94], [0.28, 0.98], [0.35, 0.7], [0.34, 0.3], [0.52, 0]],
  j: [0.8, [0.24, 0.6], [0.38, 1], [0.38, 0], [0.3, -0.7], [0.08, -0.8], [0.06, -0.5], [0.4, -0.06]],
  k: [1.18, [0.2, 0.9], [0.44, 1.8], [0.32, 2.2], [0.14, 1.8], [0.08, 0.9], [0.06, 0.12], [0.16, 0.02], [0.24, 0.5], [0.54, 1.02], [0.8, 0.84], [0.6, 0.54], [0.36, 0.5], [0.4, 0.42], [0.62, 0.34], [0.8, 0.04], [1, 0]],
  l: [0.76, [0.2, 0.8], [0.46, 1.8], [0.34, 2.2], [0.16, 1.8], [0.16, 0.6], [0.28, 0.06], [0.54, 0]],
  m: [1.9, [0.1, 0.6], [0.22, 0.98], [0.3, 0.6], [0.28, 0.1], [0.38, 0], [0.48, 0.5], [0.7, 0.98], [0.86, 0.7], [0.86, 0.1], [0.96, 0], [1.06, 0.5], [1.28, 0.98], [1.46, 0.74], [1.46, 0.26], [1.64, 0]],
  n: [1.34, [0.1, 0.6], [0.22, 0.98], [0.3, 0.6], [0.28, 0.1], [0.38, 0], [0.48, 0.5], [0.72, 0.98], [0.92, 0.74], [0.92, 0.26], [1.1, 0]],
  o: [1.02, [0.1, 0.6], [0.36, 1], [0.66, 0.7], [0.58, 0.16], [0.32, 0], [0.08, 0.36], [0.22, 0.86], [0.46, 0.9], [0.66, 0.72], [0.86, 0.72]],
  p: [1.12, [0.16, 0.7], [0.24, 1], [0.24, 0], [0.18, -0.8], [0.12, -0.5], [0.2, 0.5], [0.46, 1], [0.76, 0.7], [0.66, 0.14], [0.38, 0.02], [0.68, 0.02], [0.94, 0.06]],
  q: [1.12, [0.1, 0.62], [0.38, 1], [0.68, 0.72], [0.58, 0.18], [0.3, 0.06], [0.08, 0.42], [0.24, 0.9], [0.56, 0.98], [0.72, 0.5], [0.68, -0.6], [0.8, -0.8], [0.9, -0.5], [0.78, 0]],
  r: [1.1, [0.1, 0.6], [0.22, 0.98], [0.3, 0.6], [0.28, 0.1], [0.38, 0], [0.48, 0.5], [0.7, 0.97], [0.96, 0.9]],
  s: [1.08, [0.26, 0.6], [0.44, 1.1], [0.56, 0.74], [0.66, 0.34], [0.5, 0.02], [0.2, 0], [0.12, 0.2], [0.34, 0.27], [0.72, 0.1]],
  t: [0.86, [0.26, 0.9], [0.44, 1.55], [0.35, 1.8], [0.23, 1.5], [0.22, 0.5], [0.34, 0.06], [0.6, 0]],
  u: [1.32, [0.08, 0.6], [0.16, 0.94], [0.26, 0.98], [0.32, 0.7], [0.3, 0.3], [0.48, 0], [0.7, 0.32], [0.76, 0.9], [0.86, 1], [0.95, 0.86], [0.92, 0.34], [1.08, 0]],
  v: [1, [0.12, 0.8], [0.22, 0.98], [0.28, 0.4], [0.44, 0], [0.66, 0.5], [0.66, 0.92], [0.88, 0.86]],
  w: [1.6, [0.08, 0.6], [0.16, 0.94], [0.26, 0.98], [0.32, 0.7], [0.3, 0.3], [0.46, 0], [0.66, 0.34], [0.71, 0.9], [0.81, 1], [0.9, 0.86], [0.88, 0.34], [1.05, 0], [1.28, 0.5], [1.28, 0.92], [1.48, 0.86]],
  x: [1, [0.12, 0.86], [0.32, 0.9], [0.44, 0.5], [0.6, 0.04], [0.8, 0.2], [0.72, 0.4], [0.44, 0.44], [0.2, 0.1], [0.5, 0.06]],
  y: [1.12, [0.12, 0.7], [0.18, 0.98], [0.2, 0.4], [0.4, 0.06], [0.62, 0.36], [0.74, 0.98], [0.7, -0.4], [0.44, -0.85], [0.22, -0.6], [0.5, -0.14], [0.86, 0.06]],
  z: [1, [0.14, 0.8], [0.36, 0.98], [0.52, 0.72], [0.24, 0.3], [0.46, 0.2], [0.5, -0.4], [0.28, -0.8], [0.14, -0.55], [0.44, -0.12], [0.74, 0.06]],
}

function lettersOf(word: string) {
  return word.normalize("NFD").toLowerCase().replace(/[^a-z]/g, "")
}

/** The word as one line, scaled to fit a box and centred in it. */
function writeWord(word: string, box: Box, stretch = 1): Pt[] {
  const text = lettersOf(word) || "a"
  const raw: Pt[] = []
  let x = 0
  for (const c of text) {
    const [adv, ...pts] = GLYPHS[c]
    for (const p of pts) raw.push([x + p[0], p[1]])
    x += adv
    raw.push([x, "borvw".includes(c) ? 0.7 : 0.14])
  }
  const xs = raw.map((p) => p[0])
  const ys = raw.map((p) => p[1])
  const x0 = Math.min(...xs)
  const x1 = Math.max(...xs)
  const y0 = Math.min(...ys)
  const y1 = Math.max(...ys)
  const k = Math.min((box.r - box.l) / (x1 - x0), (box.b - box.t) / (y1 - y0))
  // A little wider than drawn, if there is room for it.
  const kx = Math.min(k * stretch, (box.r - box.l) / (x1 - x0))
  const ox = (box.l + box.r - (x0 + x1) * kx) / 2
  const oy = (box.t + box.b + (y0 + y1) * k) / 2
  return raw.map((p) => [ox + p[0] * kx, oy - p[1] * k])
}

/** How much wider than drawn the word may be: more in a low, wide footer, so it still fills the width. */
function stretchOf(pen: Box) {
  return 1.24 * Math.max(1, Math.min(1.35, (pen.r - pen.l) / (pen.b - pen.t) / 3.5))
}

/** Every point the yarn passes through: in from the right as a divider, round at the left, then the word. */
function routeOf(o: { W: number; T: number; R: number; pen: Box; word: string }): Pt[] {
  const { W, T, R, pen } = o
  const h = pen.b - pen.t
  const y = pen.t + Math.max(R * 1.05, h * 0.12)
  const inL = Math.max(R * 0.9 + T * 0.5, W * 0.05)
  const word = writeWord(o.word, { l: W * 0.07, r: W * 0.93, t: y + Math.max(T * 2.2, h * 0.1), b: pen.b - h * 0.05 }, stretchOf(pen))
  const pts: Pt[] = [[W + T * 5, y - T * 0.3]]
  const n = 7
  const from = W * 0.97
  const to = inL + W * 0.07
  for (let k = 0; k <= n; k++) pts.push([from + ((to - from) * k) / n, y + (k % 2 ? 1 : -1) * T * 0.42])
  pts.push([inL * 0.9 + T * 0.4, y + T * 1.2], [Math.max(T * 1.2, word[0][0] - W * 0.028), (y + word[0][1]) / 2 + T * 0.6], ...word)
  return pts
}

/** Centripetal Catmull-Rom through the points, resampled every `ds` px. marks[i] is the sample nearest pts[i]. */
function resample(pts: Pt[], ds: number) {
  const x: number[] = [pts[0][0]]
  const y: number[] = [pts[0][1]]
  const marks = [0]
  let px = pts[0][0]
  let py = pts[0][1]
  let carry = 0
  const at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))]
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = at(i)
    const p2 = at(i + 1)
    const p0 = i ? at(i - 1) : ([2 * p1[0] - p2[0], 2 * p1[1] - p2[1]] as Pt)
    const p3 = i + 2 < pts.length ? at(i + 2) : ([2 * p2[0] - p1[0], 2 * p2[1] - p1[1]] as Pt)
    const knot = (a: Pt, b: Pt) => Math.max(1e-3, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])))
    const d1 = knot(p0, p1)
    const d2 = knot(p1, p2)
    const d3 = knot(p2, p3)
    const tan = (k: 0 | 1, a: Pt, b: Pt, c: Pt, u: number, v: number) => d2 * ((b[k] - a[k]) / u - (c[k] - a[k]) / (u + v) + (c[k] - b[k]) / v)
    const m1: Pt = [tan(0, p0, p1, p2, d1, d2), tan(1, p0, p1, p2, d1, d2)]
    const m2: Pt = [tan(0, p1, p2, p3, d2, d3), tan(1, p1, p2, p3, d2, d3)]
    const n = Math.max(6, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 2))
    for (let k = 1; k <= n; k++) {
      const u = k / n
      const u2 = u * u
      const u3 = u2 * u
      const a = 2 * u3 - 3 * u2 + 1
      const b = u3 - 2 * u2 + u
      const c = 3 * u2 - 2 * u3
      const d = u3 - u2
      const nx = a * p1[0] + b * m1[0] + c * p2[0] + d * m2[0]
      const ny = a * p1[1] + b * m1[1] + c * p2[1] + d * m2[1]
      const seg = Math.hypot(nx - px, ny - py)
      let need = ds - carry
      while (need <= seg && seg > 0) {
        x.push(px + ((nx - px) * need) / seg)
        y.push(py + ((ny - py) * need) / seg)
        need += ds
      }
      carry = seg - (need - ds)
      px = nx
      py = ny
    }
    marks.push(x.length - 1)
  }
  // Yarn can't fold sharper than its own thickness: relax the bends, keep the ends.
  for (let pass = 0; pass < 24; pass++)
    for (const v of [x, y]) {
      let prev = v[0]
      for (let i = 1; i < v.length - 1; i++) {
        const here = v[i]
        v[i] = here * 0.5 + (prev + v[i + 1]) * 0.25
        prev = here
      }
      // The loose end lies straight rather than being pinned into a hook.
      const z = v.length - 1
      if (z > 2) v[z] = 2 * v[z - 1] - v[z - 2]
    }
  // Relaxing bunches the samples up in the bends, so space them evenly again.
  const ex = [x[0]]
  const ey = [y[0]]
  const to = new Int32Array(x.length)
  let run = 0
  for (let i = 1; i < x.length; i++) {
    const seg = Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1])
    while (run + seg >= ex.length * ds) {
      const f = (ex.length * ds - run) / seg
      ex.push(x[i - 1] + (x[i] - x[i - 1]) * f)
      ey.push(y[i - 1] + (y[i] - y[i - 1]) * f)
    }
    run += seg
    to[i] = ex.length - 1
  }
  return { x: Float32Array.from(ex), y: Float32Array.from(ey), marks: marks.map((m) => to[m]) }
}

const STRIDE = 11
/** How many pieces ahead a shadow is drawn, so a later pass darkens the one it crosses but never itself. */
const LEAD = 18

/**
 * The whole yarn as quads, built once per layout: quad 2i is the shadow of piece i + LEAD, quad 2i + 1 is piece i.
 * On the inside of a bend an edge stops where it would meet its neighbours' edges, so pieces never fold over.
 */
function meshOf(X: Float32Array, Y: Float32Array, T: number, ds: number, grain: number, under: Uint8Array) {
  const n = X.length
  const tx = new Float32Array(n)
  const ty = new Float32Array(n)
  const bend = new Float32Array(n)
  const room = [new Float32Array(n), new Float32Array(n)]
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1)
    const b = Math.min(n - 1, i + 1)
    const l = Math.hypot(X[b] - X[a], Y[b] - Y[a]) || 1
    tx[i] = (X[b] - X[a]) / l
    ty[i] = (Y[b] - Y[a]) / l
  }
  const span = Math.ceil((T * 1.6) / ds)
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 2)
    const b = Math.min(n - 1, i + 2)
    bend[i] = Math.atan2(tx[a] * ty[b] - ty[a] * tx[b], tx[a] * tx[b] + ty[a] * ty[b]) / ((b - a) * ds)
    // The largest circle that touches the yarn here, on each side, without holding any nearby part of it.
    let left = 1e6
    let right = 1e6
    for (let j = Math.max(0, i - span); j <= Math.min(n - 1, i + span); j++) {
      const dx = X[j] - X[i]
      const dy = Y[j] - Y[i]
      const side = dy * tx[i] - dx * ty[i]
      const c = (dx * dx + dy * dy) / (2 * Math.abs(side) + 1e-6)
      if (side > 1e-4) right = Math.min(right, c)
      else if (side < -1e-4) left = Math.min(left, c)
    }
    room[0][i] = left * 0.97
    room[1][i] = right * 0.97
  }
  const out = new Float32Array(Math.max(0, n - 1) * 2 * 4 * STRIDE)
  for (let q = 0; q < (n - 1) * 2; q++) {
    const kind = q & 1
    const i = (q >> 1) + (kind ? 0 : LEAD)
    if (i > n - 2) continue
    const half = T * (kind ? 0.77 : 1.02)
    const l = Math.hypot(X[i + 1] - X[i], Y[i + 1] - Y[i]) || 1
    let o = q * 4 * STRIDE
    for (let j = i; j <= i + 1; j++)
      for (let m = 0; m < 2; m++) {
        const w = Math.min(half, room[m][j]) * (m ? 1 : -1)
        out[o++] = X[j] - ty[j] * w + (kind ? 0 : T * 0.2)
        out[o++] = Y[j] + tx[j] * w + (kind ? 0 : T * 0.36)
        out[o++] = (i + 0.5) / grain
        out[o++] = (bend[i] + bend[i + 1]) / 2
        out[o++] = (X[i] + X[i + 1]) / 2
        out[o++] = (Y[i] + Y[i + 1]) / 2
        out[o++] = (X[i + 1] - X[i]) / l
        out[o++] = (Y[i + 1] - Y[i]) / l
        out[o++] = kind
        out[o++] = under[i] || 0
        out[o++] = w / half
      }
  }
  return out
}
// #endregion

const NOISE = `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
// Loose fibres standing off the edge: d is how far out (0 at the edge, 1 at the tips), u runs along it.
float fuzz(float u,float d,float k){
  float bend=(vn(vec2(u*1.7,k))-.5)*3.2+(vn(vec2(u*5.,k+9.))-.5)*1.1;
  float a=1.-abs(vn(vec2(u*9.+d*bend*2.4,k+3.+d*.6))*2.-1.);
  float b=1.-abs(vn(vec2(u*15.-d*bend*3.6,k+31.-d*.8))*2.-1.);
  float len=.35+.65*vn(vec2(u*3.3,k+60.));
  float f=smoothstep(.86,1.,a)*.6+smoothstep(.88,1.,b)*.5;
  return (f+.3*(1.-d))*smoothstep(len,len*.25,d);
}
const vec3 L=vec3(-.46,-.62,.635);
uniform vec3 uYarn;
// t: -1..1 across the strand, S: length along it in strand widths. Returns ply coordinates.
vec3 ply(float t,float S){
  float th=asin(clamp(t,-1.,1.));
  float a=th*.6366-S*1.55;
  float v=fract(a);
  return vec3(v,floor(a),sqrt(max(0.,1.-(2.*v-1.)*(2.*v-1.))));
}
vec3 wool(vec3 n,vec3 pl,float S,float t,float ao){
  float fib=vn(vec2(pl.x*8.+pl.y*17.,S*2.2+pl.x*2.2))*.45+vn(vec2(pl.x*19.+pl.y*7.,S*5.+pl.x*4.))*.35+vn(vec2(pl.x*41.+pl.y*3.,S*11.+pl.x*9.))*.2;
  float d=dot(n,L)+(fib-.5)*.5;
  float w=clamp(d*.62+.4,0.,1.);
  float cre=smoothstep(.0,.8,pl.z);
  vec3 deep=uYarn*uYarn*.5+uYarn*.12;
  vec3 pale=mix(uYarn,vec3(1.,.95,.92),.42);
  vec3 c=mix(deep,uYarn,smoothstep(.05,.68,w)*mix(.5,1.,cre));
  c=mix(c,pale,smoothstep(.6,1.1,w)*.7*cre);
  c*=mix(.86,1.1,fib);
  return c*ao;
}`

const VERT = `#version 300 es
layout(location=0) in vec4 aP;layout(location=1) in vec4 aArc;layout(location=2) in vec3 aK;
uniform vec2 uView;uniform float uTop;
out vec2 vP;out float vT;flat out vec2 vSC;flat out vec4 vArc;flat out vec2 vK;
void main(){vP=aP.xy;vSC=aP.zw;vArc=aArc;vK=aK.xy;vT=aK.z;gl_Position=vec4(aP.x/uView.x*2.-1.,1.-(aP.y-uTop)/uView.y*2.,0.,1.);}`

const FRAG = `#version 300 es
precision highp float;
in vec2 vP;in float vT;flat in vec2 vSC;flat in vec4 vArc;flat in vec2 vK;out vec4 o;
uniform sampler2D uInk;uniform vec4 uInkBox;uniform float uEnd;uniform float uT;uniform float uShade;uniform float uPix;
${NOISE}
float ink(vec2 p){vec2 q=(p-uInkBox.xy)/uInkBox.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 0.;return texture(uInk,q).a;}
void main(){
  float under=step(.5,vK.y);
  if(vK.x<.5){
    // Shadow: blended from the shared edges, so neighbouring pieces always meet without a seam.
    float a=pow(clamp(1.-smoothstep(0.,1.,abs(vT)),1e-5,1.),1.35)*uShade*smoothstep(.1,1.2,uEnd-vSC.x-dot(vP-vArc.xy-vec2(.2,.36)*uT,vArc.zw)/uT);
    if(under>.5)a*=1.-ink(vP);
    o=vec4(vec3(.1,.02,.13)*a,a);return;
  }
  // Each piece knows the arc it sits on, so twist and width stay true round tight bends.
  vec2 rel=vP-vArc.xy;
  vec2 vD=vArc.zw,vN=vec2(-vD.y,vD.x);
  float ax=dot(rel,vD),ay=dot(rel,vN),k=vSC.y;
  if(abs(k)*uT>.004){float rad=1./k,sg=sign(k);float q=length(vec2(ax,ay-rad));ay=rad-sg*q;ax=rad*atan(ax*sg,max(1e-3,(rad-dot(rel,vN))*sg));}
  float S=vSC.x+ax/uT,t=ay/(uT*.5);
  float left=uEnd-S;
  // The loose end: rounded, with fibres of uneven length.
  vec3 pl=ply(t,S);
  float at=abs(t);
  float cut=smoothstep(-.02,.1,left-.3*(1.-sqrt(max(0.,1.-at*at)))-.34*vn(vec2(t*6.,3.))-.3*vn(vec2(t*19.,5.)));
  float rim=.9+.1*pl.z+(vn(vec2(S*16.,t>0.?3.:9.))-.5)*.07;
  float px=1.7*uPix/uT;
  float body=smoothstep(rim+px,rim-px,at);
  float hair=at>.86?fuzz(S,clamp((at-.92)/.62,0.,1.),t>0.?2.:40.)*.75:0.;
  float a=max(body,hair*(1.-body));
  a*=cut;
  if(a<.004)discard;
  float tt=clamp(t,-.999,.999);
  vec2 tg=vec2(vN.y,-vN.x);
  float b=(2.*pl.x-1.)*.62;
  vec3 n=vec3(vN*(tt+b*.72)+tg*(-b*.7),sqrt(1.-tt*tt)+.18);
  n=normalize(n);
  float ao=mix(.66,1.,smoothstep(0.,.7,pl.z))*mix(.8,1.,sqrt(max(0.,1.-tt*tt)));
  vec3 c=mix(mix(uYarn,vec3(1.,.95,.92),.22),wool(n,pl,S,tt,ao),body);
  if(under>.5){
    a*=1.-ink(vP);
    float sh=0.;
    for(int i=1;i<=4;i++)sh+=ink(vP-vec2(.1,.17)*uT*float(i)*.9);
    c*=mix(1.,.42,clamp(sh*.32,0.,1.));
  }
  o=vec4(c*a,a);
}`

const BALL_VERT = `#version 300 es
in vec2 aQ;uniform vec2 uView;uniform float uTop;uniform vec3 uBall;uniform vec2 uOff;uniform float uGrow;out vec2 vQ;
void main(){vQ=aQ*uGrow;vec2 p=uBall.xy+uOff+vQ*uBall.z;gl_Position=vec4(p.x/uView.x*2.-1.,1.-(p.y-uTop)/uView.y*2.,0.,1.);}`

const BALL_FRAG = `#version 300 es
precision highp float;
in vec2 vQ;out vec4 o;uniform mat3 uRot;uniform vec3 uBall;uniform float uT;uniform float uShade;uniform float uMode;
${NOISE}
vec3 axis(float i){float z=fract(i*.6180339+.21)*2.-1.;float a=i*2.39996+.7;float r=sqrt(1.-z*z);return vec3(r*cos(a),r*sin(a),z);}
vec4 look(vec2 vQ,float px){
  float r=length(vQ);
  float ang=atan(vQ.y,vQ.x);
  float w=uT/uBall.z*1.02;
  float q=min(r,.9995);
  vec3 p=vec3(vQ/max(r,1e-4)*q,sqrt(1.-q*q));
  vec3 ob=p*uRot;
  float ao=1.;vec3 a=axis(0.);float lat=0.;
  for(int i=0;i<17;i++){
    a=axis(float(i));lat=asin(clamp(dot(ob,a),-1.,1.));
    float half_=i>15?9.:(.15+.2*fract(float(i)*.37));
    half_=max(w*1.5,floor(half_/w)*w);
    float e=abs(lat+sin(float(i)*4.)*.12)-half_;
    if(e<0.)break;
    ao*=mix(.55,1.,smoothstep(0.,w*.85,e));
  }
  float c=(lat+3.)/w;
  float t=(fract(c)-.5)*2.;
  vec3 north=normalize(a-ob*dot(a,ob)+1e-5);
  vec3 east=cross(north,ob);
  vec3 ref=normalize(cross(a,abs(a.z)<.8?vec3(0,0,1):vec3(1,0,0)));
  float lon=atan(dot(ob,cross(a,ref)),dot(ob,ref));
  float S=lon*cos(lat)/w+floor(c)*3.7;
  vec3 pl=ply(t,S);
  float b=(2.*pl.x-1.)*.55;
  vec3 n=ob*(sqrt(max(0.,1.-t*t))+.35)+north*(t*.82+b*.6)+east*(-b*.6);
  n=normalize(uRot*n);
  ao*=mix(.42,1.,smoothstep(0.,.6,sqrt(max(0.,1.-t*t))))*mix(.72,1.,smoothstep(0.,.6,pl.z));
  ao*=mix(.62,1.,smoothstep(0.,.75,p.z));
  ao*=1.-.3*smoothstep(-.1,1.,dot(p.xy,vec2(.55,.8)));
  vec3 col=wool(n,pl,S,t,ao);
  float rim=.985-.035*abs(t)*smoothstep(.75,1.,r);
  float body=smoothstep(rim+px,rim-px,r);
  float hair=r>.95?fuzz((ang+3.2)/w,clamp((r-.96)/(.42*w),0.,1.),5.)*.75:0.;
  float al=max(body,hair*(1.-body));
  col=mix(mix(uYarn,vec3(1.,.95,.92),.18),col,body);
  return vec4(col*al,al);
}
void main(){
  float r=length(vQ);
  if(uMode<.5){float a=pow(smoothstep(1.3,.35,r),1.6)*uShade*1.25;o=vec4(vec3(.1,.02,.13)*a,a);return;}
  if(r>1.4)discard;
  vec2 dx=dFdx(vQ),dy=dFdy(vQ);
  float px=length(dx)*.8;
  o=(look(vQ+dx*.125+dy*.375,px)+look(vQ-dx*.125-dy*.375,px)+look(vQ+dx*.375-dy*.125,px)+look(vQ-dx*.375+dy*.125,px))*.25;
}`

/** Samples per strand width. */
const GRAIN = 7
const REDUCE = "(prefers-reduced-motion: reduce)"

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "")
  const f = h.length === 3 ? h.replace(/./g, "$&$&") : h
  const n = parseInt(f, 16)
  return Number.isFinite(n) ? [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] : [0.92, 0.2, 0.42]
}

// #region wool
// The same wool without WebGL. Everything the shaders draw stands still except the loose end and the ball, so the strand
// is painted once, piece by piece, into small tiles, and the ball's surface once into a map that the light turns over.
const NOISE_TILE = (() => {
  const t = new Float32Array(65536)
  const fr = (x: number) => x - Math.floor(x)
  for (let i = 0; i < 65536; i++) {
    const x = fr((i & 255) * 123.34)
    const y = fr((i >> 8) * 456.21)
    const d = x * (x + 45.32) + y * (y + 45.32)
    t[i] = fr((x + d) * (y + d))
  }
  return t
})()
function vn(x: number, y: number) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const u = x - ix
  const v = y - iy
  const f = u * u * (3 - 2 * u)
  const g = v * v * (3 - 2 * v)
  const a = ix & 255
  const b = (ix + 1) & 255
  const c = (iy & 255) << 8
  const d = ((iy + 1) & 255) << 8
  const p = NOISE_TILE[c | a]
  const q = NOISE_TILE[d | a]
  const top = p + (NOISE_TILE[c | b] - p) * f
  return top + (q + (NOISE_TILE[d | b] - q) * f - top) * g
}
function ease(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
function fuzz(u: number, d: number, k: number) {
  const bend = (vn(u * 1.7, k) - 0.5) * 3.2 + (vn(u * 5, k + 9) - 0.5) * 1.1
  const a = 1 - Math.abs(vn(u * 9 + d * bend * 2.4, k + 3 + d * 0.6) * 2 - 1)
  const b = 1 - Math.abs(vn(u * 15 - d * bend * 3.6, k + 31 - d * 0.8) * 2 - 1)
  const len = 0.35 + 0.65 * vn(u * 3.3, k + 60)
  return (ease(0.86, 1, a) * 0.6 + ease(0.88, 1, b) * 0.5 + 0.3 * (1 - d)) * (1 - ease(len * 0.25, len, d))
}
function fibre(v: number, ply: number, S: number) {
  return vn(v * 8 + ply * 17, S * 2.2 + v * 2.2) * 0.45 + vn(v * 19 + ply * 7, S * 5 + v * 4) * 0.35 + vn(v * 41 + ply * 3, S * 11 + v * 9) * 0.2
}
/** ease() and the shadows' falloff, looked up: at 0 to 1 in 512 steps. */
const curve = (f: (x: number) => number) => Float32Array.from({ length: 514 }, (_, i) => f(Math.min(1, i / 512)))
const TOWARDS_YARN = curve((w) => ease(0.05, 0.68, w))
const TOWARDS_PALE = curve((w) => ease(0.6, 1.1, w) * 0.7)
const FALL = curve((t) => Math.pow(1 - ease(0, 1, t), 1.35) * 0.5)
const LIGHT = [-0.46, -0.62, 0.635]
type Ink = { a: Uint8ClampedArray; w: number; h: number; box: number[] }
type Tile = { x: number; y: number; w: number; h: number; d: Uint8ClampedArray }
type Skin = { w: number; N: number; map: Float32Array; halo: Float32Array; row: number }

/** The three colours wool is lit between, and the colour of its loose fibres. */
function dye(yarn: number[], loose: number) {
  const towards = (k: number) => yarn.map((c, i) => c + ([1, 0.95, 0.92][i] - c) * k)
  return { deep: yarn.map((c) => c * c * 0.5 + c * 0.12), pale: towards(0.42), loose: towards(loose) }
}

/** Paints yarn pieces i0 to i1 (or their shadows) into a tile of whole pixels; each pixel belongs to one piece, so tiles meet without seams. */
function strandTile(mesh: Float32Array, i0: number, i1: number, kind: number, o: { q: number; T: number; end: number; yarn: number[]; ink: Ink | null }): Tile | null {
  const { q, T, end } = o
  const first = kind ? i0 * 2 + 1 : (i0 - LEAD) * 2
  const past = kind ? i1 * 2 + 3 : (i1 - LEAD) * 2 + 2
  let x0 = 1e9
  let y0 = 1e9
  let x1 = -1e9
  let y1 = -1e9
  for (let k = first; k < past; k += 2) for (let v = 0; v < 4; v++) {
    const at = (k * 4 + v) * STRIDE
    x0 = Math.min(x0, mesh[at])
    x1 = Math.max(x1, mesh[at])
    y0 = Math.min(y0, mesh[at + 1])
    y1 = Math.max(y1, mesh[at + 1])
  }
  x0 = Math.floor(x0 * q)
  y0 = Math.floor(y0 * q)
  const w = Math.ceil(x1 * q) - x0
  const h = Math.ceil(y1 * q) - y0
  if (!(w > 0 && h > 0)) return null
  const step = kind ? 4 : 1
  const d = new Uint8ClampedArray(w * h * step)
  const { deep, pale, loose } = dye(o.yarn, 0.22)
  const [y0r, y0g, y0b] = o.yarn
  const ink = (x: number, y: number) => {
    const m = o.ink!
    const u = ((x - m.box[0]) / m.box[2]) * m.w - 0.5
    const v = ((y - m.box[1]) / m.box[3]) * m.h - 0.5
    const a = Math.floor(u)
    const b = Math.floor(v)
    if (a < 0 || b < 0 || a >= m.w - 1 || b >= m.h - 1) return 0
    const f = u - a
    const g = v - b
    const at = b * m.w + a
    return ((m.a[at] * (1 - f) + m.a[at + 1] * f) * (1 - g) + (m.a[at + m.w] * (1 - f) + m.a[at + m.w + 1] * f) * g) / 255
  }
  // The strand's shader, one pixel at a time.
  let S0 = 0
  let bend = 0
  let mx = 0
  let my = 0
  let dx = 0
  let dy = 0
  let under = false
  const plot = (at: number, x: number, y: number, vt: number) => {
    const rx = x - mx
    const ry = y - my
    if (!kind) {
      let a = FALL[Math.min(512, Math.abs(vt) * 512) | 0]
      if (end < 1e5) a *= ease(0.1, 1.2, end - S0 - ((rx - 0.2 * T) * dx + (ry - 0.36 * T) * dy) / T)
      if (under) a *= 1 - ink(x, y)
      const b = d[at] / 255
      d[at] = 255 * (a + b * (1 - a))
      return
    }
    let ax = rx * dx + ry * dy
    let ay = ry * dx - rx * dy
    if (Math.abs(bend) * T > 0.004) {
      const rad = 1 / bend
      const sg = Math.sign(bend)
      const away = (rad - ay) * sg
      const far = Math.sqrt(ax * ax + (ay - rad) * (ay - rad))
      ay = rad - sg * far
      ax = rad * Math.atan((ax * sg) / Math.max(1e-3, away))
    }
    const S = S0 + ax / T
    const t = ay / (T * 0.5)
    const at1 = Math.abs(t)
    const left = end - S
    const th = Math.asin(Math.max(-1, Math.min(1, t))) * 0.6366 - S * 1.55
    const ply = Math.floor(th)
    const v = th - ply
    const pz = Math.sqrt(Math.max(0, 1 - (2 * v - 1) * (2 * v - 1)))
    const cut = left > 1.2 ? 1 : ease(-0.02, 0.1, left - 0.3 * (1 - Math.sqrt(Math.max(0, 1 - t * t))) - 0.34 * vn(t * 6, 3) - 0.3 * vn(t * 19, 5))
    if (!cut) return
    const rim = 0.9 + 0.1 * pz + (vn(S * 16, t > 0 ? 3 : 9) - 0.5) * 0.07
    const px = 1.7 / q / T
    const body = 1 - ease(rim - px, rim + px, at1)
    let a = body
    if (at1 > 0.86 && body < 1) a = Math.max(body, fuzz(S, Math.max(0, Math.min(1, (at1 - 0.92) / 0.62)), t > 0 ? 2 : 40) * 0.75 * (1 - body))
    a *= cut
    if (a < 0.004) return
    let shade = 1
    if (under) {
      a *= 1 - ink(x, y)
      let sh = 0
      for (let i = 1; i <= 4; i++) sh += ink(x - 0.09 * T * i, y - 0.153 * T * i)
      shade = 1 - 0.58 * Math.max(0, Math.min(1, sh * 0.32))
    }
    let r = loose[0]
    let g = loose[1]
    let b = loose[2]
    if (body > 0) {
      const tt = Math.max(-0.999, Math.min(0.999, t))
      const b1 = (2 * v - 1) * 0.62
      const up = Math.sqrt(1 - tt * tt)
      const across = tt + b1 * 0.72
      const along = -b1 * 0.7
      const nx = -dy * across + dx * along
      const ny = dx * across + dy * along
      const nz = up + 0.18
      const fib = fibre(v, ply, S)
      const w = ((nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / Math.sqrt(nx * nx + ny * ny + nz * nz) + (fib - 0.5) * 0.5) * 0.62 + 0.4
      const m = (0.86 + 0.24 * fib) * (0.66 + 0.34 * ease(0, 0.7, pz)) * (0.8 + 0.2 * Math.sqrt(up))
      const cre = ease(0, 0.8, pz)
      const lw = (Math.max(0, Math.min(1, w)) * 512) | 0
      const near = TOWARDS_YARN[lw] * (0.5 + 0.5 * cre)
      const high = TOWARDS_PALE[lw] * cre
      const cr = deep[0] + (y0r - deep[0]) * near
      const cg = deep[1] + (y0g - deep[1]) * near
      const cb = deep[2] + (y0b - deep[2]) * near
      r += ((cr + (pale[0] - cr) * high) * m - r) * body
      g += ((cg + (pale[1] - cg) * high) * m - g) * body
      b += ((cb + (pale[2] - cb) * high) * m - b) * body
    }
    over(d, at * 4, r * shade * 255, g * shade * 255, b * shade * 255, a)
  }
  const tri = (k: number, p: number, s: number, u: number) => {
    const c0 = k * 4
    const ids = [(c0 + p) * STRIDE, (c0 + s) * STRIDE, (c0 + u) * STRIDE]
    const ys = ids.map((i) => mesh[i + 1] * q - y0)
    const lo = Math.max(0, Math.ceil(Math.min(ys[0], ys[1], ys[2]) - 0.5))
    const hi = Math.min(h - 1, Math.ceil(Math.max(ys[0], ys[1], ys[2]) - 0.5) - 1)
    for (let y = lo; y <= hi; y++) {
      const yc = y + 0.5
      let xa = 0
      let xb = 0
      let ta = 0
      let tb = 0
      let hits = 0
      for (let e = 0; e < 3; e++) {
        let i = e
        let j = (e + 1) % 3
        if (ys[i] <= yc === ys[j] <= yc) continue
        // Always walk an edge from its upper end, so the two pieces that share it agree on every pixel.
        if (ys[i] > ys[j]) [i, j] = [j, i]
        const m = (yc - ys[i]) / (ys[j] - ys[i])
        const xi = mesh[ids[i]] * q - x0
        const x = xi + (mesh[ids[j]] * q - x0 - xi) * m
        const t = mesh[ids[i] + 10] + (mesh[ids[j] + 10] - mesh[ids[i] + 10]) * m
        if (hits++) { xb = x; tb = t } else { xa = x; ta = t }
      }
      if (hits < 2) continue
      if (xa > xb) { [xa, xb] = [xb, xa]; [ta, tb] = [tb, ta] }
      const stop = Math.min(w, Math.ceil(xb - 0.5))
      for (let x = Math.max(0, Math.ceil(xa - 0.5)); x < stop; x++) plot(y * w + x, (x + 0.5 + x0) / q, (yc + y0) / q, ta + ((tb - ta) * (x + 0.5 - xa)) / (xb - xa || 1))
    }
  }
  for (let k = first; k < past; k += 2) {
    const c0 = k * 4 * STRIDE
    S0 = mesh[c0 + 2]
    bend = mesh[c0 + 3]
    mx = mesh[c0 + 4]
    my = mesh[c0 + 5]
    dx = mesh[c0 + 6]
    dy = mesh[c0 + 7]
    under = !!o.ink && mesh[c0 + 9] > 0.5
    tri(k, 0, 1, 2)
    tri(k, 2, 1, 3)
  }
  return { x: x0, y: y0, w, h, d }
}

/** Source over destination, neither premultiplied. */
function over(d: Uint8ClampedArray, i: number, r: number, g: number, b: number, a: number) {
  const was = d[i + 3] / 255
  if (a > 0.998 || was === 0) {
    d[i] = r
    d[i + 1] = g
    d[i + 2] = b
    d[i + 3] = a * 255
    return
  }
  const keep = was * (1 - a)
  const sum = a + keep
  d[i] = (r * a + d[i] * keep) / sum
  d[i + 1] = (g * a + d[i + 1] * keep) / sum
  d[i + 2] = (b * a + d[i + 2] * keep) / sum
  d[i + 3] = sum * 255
}

/** Lays a tile (four bytes a pixel, or one for a shadow) over part of a picture that starts at (x0, y0). */
function lay(d: Uint8ClampedArray, x0: number, y0: number, w: number, h: number, t: Tile) {
  const l = Math.max(x0, t.x)
  const r = Math.min(x0 + w, t.x + t.w)
  const b = Math.min(y0 + h, t.y + t.h)
  const whole = new Uint32Array(d.buffer)
  const from = t.d.length === t.w * t.h * 4 ? new Uint32Array(t.d.buffer) : null
  for (let y = Math.max(y0, t.y); y < b; y++) {
    let i = ((y - y0) * w + l - x0) * 4
    let j = (y - t.y) * t.w + l - t.x
    for (let x = l; x < r; x++, i += 4, j++) {
      if (from) {
        const a = from[j] >>> 24
        if (a === 255) whole[i >> 2] = from[j]
        else if (a) over(d, i, t.d[j * 4], t.d[j * 4 + 1], t.d[j * 4 + 2], a / 255)
      } else if (t.d[j]) over(d, i, 25.5, 5.1, 33.2, t.d[j] / 255)
    }
  }
}

/** Side of the picture of loose fibres round the ball. */
const HALO = 360
const WRAPS = Array.from({ length: 17 }, (_, i) => {
  const z = ((i * 0.6180339 + 0.21) % 1) * 2 - 1
  const a = i * 2.39996 + 0.7
  const r = Math.sqrt(1 - z * z)
  const v = [r * Math.cos(a), r * Math.sin(a), z]
  // Two directions square to the axis, to measure round it.
  let e = Math.abs(z) < 0.8 ? [v[1], -v[0], 0] : [0, v[2], -v[1]]
  const l = Math.hypot(e[0], e[1], e[2])
  e = e.map((c) => c / l)
  return { v, e, f: [v[1] * e[2] - v[2] * e[1], v[2] * e[0] - v[0] * e[2], v[0] * e[1] - v[1] * e[0]], tilt: Math.sin(i * 4) * 0.12, half: 0.15 + 0.2 * ((i * 0.37) % 1) }
})

/** The ball's surface on the six faces of a cube, for strands w radians wide. Call until it returns true. */
function bakeSkin(s: Skin, rows: number) {
  const { N, w, map } = s
  const stop = Math.min(N * 6, s.row + rows)
  for (; s.row < stop; s.row++) {
    const face = Math.floor(s.row / N)
    // Two looks at each spot, averaged, so the seams between strands stay smooth.
    for (let c = 0; c < N * 2; c++) {
      const v = ((s.row % N) + 0.25 + (c & 1) * 0.5) * (2 / N) - 1
      const u = ((c >> 1) + 0.25 + (c & 1) * 0.5) * (2 / N) - 1
      const l = 1 / Math.sqrt(1 + u * u + v * v)
      const m = face & 1 ? -l : l
      const x = face < 2 ? m : u * l
      const y = face < 2 ? u * l : face < 4 ? m : v * l
      const z = face < 4 ? v * l : m
      let ao = 1
      let lat = 0
      let k = WRAPS[0]
      for (let i = 0; i < 17; i++) {
        k = WRAPS[i]
        lat = Math.asin(Math.max(-1, Math.min(1, x * k.v[0] + y * k.v[1] + z * k.v[2])))
        const half = Math.max(w * 1.5, Math.floor((i > 15 ? 9 : k.half) / w) * w)
        const e = Math.abs(lat + k.tilt) - half
        if (e < 0) break
        ao *= 0.55 + 0.45 * ease(0, w * 0.85, e)
      }
      const turn = (lat + 3) / w
      const wrap = Math.floor(turn)
      const t = (turn - wrap - 0.5) * 2
      const d = Math.sin(lat)
      const g = 1 / (Math.cos(lat) || 1e-4)
      const nx = (k.v[0] - x * d) * g
      const ny = (k.v[1] - y * d) * g
      const nz = (k.v[2] - z * d) * g
      const S = (Math.atan2(x * k.f[0] + y * k.f[1] + z * k.f[2], x * k.e[0] + y * k.e[1] + z * k.e[2]) * Math.cos(lat)) / w + wrap * 3.7
      const th = Math.asin(t) * 0.6366 - S * 1.55
      const ply = Math.floor(th)
      const pv = th - ply
      const pz = Math.sqrt(Math.max(0, 1 - (2 * pv - 1) * (2 * pv - 1)))
      const b = (2 * pv - 1) * 0.55
      const round = Math.sqrt(1 - t * t)
      const p = round + 0.35
      const n = t * 0.82 + b * 0.6
      const e = -b * 0.6
      const qx = x * p + nx * n + (ny * z - nz * y) * e
      const qy = y * p + ny * n + (nz * x - nx * z) * e
      const qz = z * p + nz * n + (nx * y - ny * x) * e
      const size = 0.31 / Math.sqrt(qx * qx + qy * qy + qz * qz)
      const fib = fibre(pv, ply, S)
      const at = (s.row * N + (c >> 1)) * 7
      map[at] += qx * size
      map[at + 1] += qy * size
      map[at + 2] += qz * size
      map[at + 3] += (fib - 0.5) * 0.155 + 0.2
      map[at + 4] += ease(0, 0.8, pz) / 2
      map[at + 5] += (ao / 2) * (0.42 + 0.58 * ease(0, 0.6, round)) * (0.72 + 0.28 * ease(0, 0.6, pz)) * (0.86 + 0.24 * fib)
      map[at + 6] += Math.abs(t) / 2
    }
  }
  if (s.row < N * 6) return false
  const reach = 1 + 0.42 * w
  if (!s.halo[0]) for (let y = 0; y < HALO; y++) for (let x = 0; x < HALO; x++) {
    const vx = ((x + 0.5) / HALO) * 2 * reach - reach
    const vy = ((y + 0.5) / HALO) * 2 * reach - reach
    const d = Math.sqrt(vx * vx + vy * vy)
    if (d > 0.94 && d < reach) s.halo[y * HALO + x] = fuzz((Math.atan2(vy, vx) + 3.2) / w, Math.max(0, (d - 0.96) / (0.42 * w)), 5) * 0.75
  }
  s.halo[0] = 1
  return true
}

/** The ball, centred at (cx, cy) in an empty picture w pixels square; r is its radius in pixels. */
function ballPicture(d: Uint32Array, w: number, cx: number, cy: number, r: number, rot: Float32Array, s: Skin, yarn: number[]) {
  const { N, map, halo } = s
  const { deep, pale, loose } = dye(yarn, 0.18)
  const [dr, dg, db] = deep
  const [pr, pg, pb] = pale
  const yr = yarn[0] - dr
  const yg = yarn[1] - dg
  const yb = yarn[2] - db
  const [r0, r1, r2, r3, r4, r5, r6, r7, r8] = rot
  const lx = LIGHT[0] * r0 + LIGHT[1] * r1 + LIGHT[2] * r2
  const ly = LIGHT[0] * r3 + LIGHT[1] * r4 + LIGHT[2] * r5
  const lz = LIGHT[0] * r6 + LIGHT[1] * r7 + LIGHT[2] * r8
  const reach = 1 + 0.42 * s.w
  const grid = HALO / 2 / reach
  const soft = 1.1 / r
  const half = N / 2
  const top = N - 1.001
  const row = N * 7
  for (let y = 0; y < w; y++) {
    const vy = (y + 0.5 - cy) / r
    for (let x = 0; x < w; x++) {
      const vx = (x + 0.5 - cx) / r
      const r2d = vx * vx + vy * vy
      if (r2d < reach * reach) {
        const rr = Math.sqrt(r2d)
        let al = 0
        let R = loose[0]
        let G = loose[1]
        let B = loose[2]
        if (rr < 1 + soft) {
          const k = rr > 0.9995 ? 0.9995 / rr : 1
          const px = vx * k
          const py = vy * k
          const pz = Math.sqrt(1 - px * px - py * py)
          const ox = px * r0 + py * r1 + pz * r2
          const oy = px * r3 + py * r4 + pz * r5
          const oz = px * r6 + py * r7 + pz * r8
          const mx = Math.abs(ox)
          const my = Math.abs(oy)
          const mz = Math.abs(oz)
          let face = 0
          let u = 0
          let v = 0
          if (mx >= my && mx >= mz) { face = ox < 0 ? 1 : 0; u = oy / mx; v = oz / mx }
          else if (my >= mz) { face = oy < 0 ? 3 : 2; u = ox / my; v = oz / my }
          else { face = oz < 0 ? 5 : 4; u = ox / mz; v = oy / mz }
          let fu = (u + 1) * half - 0.5
          let fv = (v + 1) * half - 0.5
          fu = fu < 0 ? 0 : fu > top ? top : fu
          fv = fv < 0 ? 0 : fv > top ? top : fv
          const iu = fu | 0
          const iv = fv | 0
          const a = fu - iu
          const b = fv - iv
          const at = ((face * N + iv) * N + iu) * 7
          const dn = at + row
          const w3 = a * b
          const w1 = a - w3
          const w2 = b - w3
          const w0 = 1 - a - w2
          const nx = map[at] * w0 + map[at + 7] * w1 + map[dn] * w2 + map[dn + 7] * w3
          const ny = map[at + 1] * w0 + map[at + 8] * w1 + map[dn + 1] * w2 + map[dn + 8] * w3
          const nz = map[at + 2] * w0 + map[at + 9] * w1 + map[dn + 2] * w2 + map[dn + 9] * w3
          const base = map[at + 3] * w0 + map[at + 10] * w1 + map[dn + 3] * w2 + map[dn + 10] * w3
          const cre = map[at + 4] * w0 + map[at + 11] * w1 + map[dn + 4] * w2 + map[dn + 11] * w3
          let m = map[at + 5] * w0 + map[at + 12] * w1 + map[dn + 5] * w2 + map[dn + 12] * w3
          if (rr > 0.9) {
            const rim = 0.985 - 0.035 * map[at + 6] * ease(0.75, 1, rr)
            al = 1 - ease(rim - soft, rim + soft, rr)
          } else al = 1
          let e = pz > 0.75 ? 1 : pz / 0.75
          m *= 0.62 + 0.38 * e * e * (3 - 2 * e)
          e = (px * 0.55 + py * 0.8 + 0.1) / 1.1
          if (e > 0) m *= 1 - 0.3 * e * e * (3 - 2 * e)
          let lit = nx * lx + ny * ly + nz * lz + base
          lit = lit < 0 ? 0 : lit > 1 ? 1 : lit
          const l = (lit * 512) | 0
          const near = TOWARDS_YARN[l] * (0.5 + 0.5 * cre)
          const high = TOWARDS_PALE[l] * cre
          const cr = dr + yr * near
          const cg = dg + yg * near
          const cb = db + yb * near
          R += ((cr + (pr - cr) * high) * m - R) * al
          G += ((cg + (pg - cg) * high) * m - G) * al
          B += ((cb + (pb - cb) * high) * m - B) * al
          if (R > 1) R = 1
          if (G > 1) G = 1
          if (B > 1) B = 1
        }
        if (rr > 0.95 && al < 1) {
          const f = halo[(((vy + reach) * grid) | 0) * HALO + (((vx + reach) * grid) | 0)] * (1 - al)
          if (f > al) al = f
        }
        d[y * w + x] = ((al * 255 + 0.5) << 24) | ((B * 255) << 16) | ((G * 255) << 8) | (R * 255)
      }
    }
  }
}
// #endregion

/** Height of one band, in canvas pixels. */
const BAND = 320
/** Pieces in one tile. LEAD must be a whole number of tiles, so shadows keep their place in the order. */
const TILE = 6

/** Draws the yarn with 2D canvases: still bands down the page, repainted only where yarn was laid or taken back, and one small canvas for the ball. */
function createWool(host: HTMLElement, yarn: number[]) {
  type Band = { el: HTMLCanvasElement; y: number; on: boolean; box: number[] | null }
  let mesh: Float32Array = new Float32Array(0)
  let n = 0
  let T = 20
  let q = 1
  let W = 0
  let R0 = 1
  let ink: Ink | null = null
  let bands: Band[] = []
  let tiles: (Tile | null | undefined)[][] = [[], []]
  let bounds = new Int32Array(0)
  let skins: Skin[] = []
  let shown = { end: -1, last: -1, cut: 1e6 }
  let low = 0
  let timer = 0
  const ball = document.createElement("canvas")
  // The ball's shadow, drawn once and stretched to size: it is soft enough.
  const shadow = document.createElement("canvas")
  shadow.width = shadow.height = 128
  const sg = shadow.getContext("2d")!
  const sp = sg.createImageData(128, 128)
  for (let i = 0; i < 16384; i++) {
    const d = Math.sqrt(((i & 127) - 63.5) ** 2 + ((i >> 7) - 63.5) ** 2) * (1.3 / 64)
    sp.data.set([25, 5, 33, Math.pow(1 - ease(0.35, 1.3, d), 1.6) * 159], i * 4)
  }
  sg.putImageData(sp, 0, 0)
  const px = () => ({ q, T, end: 1e6, yarn, ink })
  const chunk = (kind: number, k: number) => {
    const have = tiles[kind][k]
    if (have !== undefined) return have
    return (tiles[kind][k] = strandTile(mesh, k * TILE, Math.min(n - 2, k * TILE + TILE - 1), kind, px()))
  }
  const LEVEL = Math.log(1.12)
  const levelOf = (r: number) => Math.max(0, Math.round(Math.log(R0 / r) / LEVEL))
  const skin = (i: number) => {
    if (skins[i]) return skins[i]
    const r = R0 * Math.exp(-i * LEVEL)
    const N = Math.max(24, Math.min(160, Math.ceil(r * q * 1.7)))
    return (skins[i] = { w: (T / r) * 1.02, N, map: new Float32Array(N * N * 42), halo: new Float32Array(HALO * HALO), row: 0 })
  }
  const ready = (s?: Skin) => !!s && s.row >= s.N * 6 && s.halo[0] > 0

  /** Marks part of the page, in canvas pixels, to be painted again. */
  const mark = (l: number, t: number, r: number, b: number) => {
    for (const band of bands) {
      const c = [Math.max(0, l), Math.max(0, t - band.y), Math.min(band.el.width || 1e9, r), Math.min(BAND, b - band.y)]
      if (c[2] <= c[0] || c[3] <= c[1] || !band.on) continue
      band.box = band.box ? [Math.min(band.box[0], c[0]), Math.min(band.box[1], c[1]), Math.max(band.box[2], c[2]), Math.max(band.box[3], c[3])] : c
    }
  }
  const markPieces = (a: number, b: number) => {
    for (let k = Math.floor(Math.max(0, a) / TILE); k <= Math.floor(Math.min(n - 2, b) / TILE); k++)
      for (let kind = 0; kind < 2; kind++) {
        const at = (k * 2 + kind) * 4
        if (bounds[at + 2] > bounds[at]) mark(bounds[at], bounds[at + 1], bounds[at + 2], bounds[at + 3])
      }
  }
  const paint = (band: Band) => {
    const [l, t, r, b] = band.box!
    band.box = null
    const g = band.el.getContext("2d")!
    const w = r - l
    const h = b - t
    const pic = g.createImageData(w, h)
    const y = band.y + t
    const put = (kind: number, k: number, upto: number) => {
      const i0 = k * TILE
      const at = (k * 2 + kind) * 4
      if (i0 > upto || i0 > n - 2 || (!kind && i0 < LEAD)) return
      if (bounds[at] >= r || bounds[at + 2] <= l || bounds[at + 1] >= y + h || bounds[at + 3] <= y) return
      const i1 = Math.min(n - 2, i0 + TILE - 1)
      // The tile at the ball is only partly laid, and the last few end in loose fibres.
      const own = i1 > upto || (shown.cut < 1e5 && i1 > n - 4 * GRAIN)
      const tile = own ? strandTile(mesh, i0, Math.min(i1, upto), kind, { ...px(), end: shown.cut }) : chunk(kind, k)
      if (tile) lay(pic.data, l, y, w, h, tile)
    }
    for (let k = 0; k * TILE <= shown.end; k++) {
      put(0, k + LEAD / TILE, shown.last)
      put(1, k, shown.end)
    }
    g.putImageData(pic, l, t)
  }

  /** Gets the next tiles and ball surfaces ready while nothing else is happening, a few milliseconds at a time. */
  const ahead = () => {
    timer = 0
    const until = performance.now() + 5
    const from = levelOf(low || R0)
    while (performance.now() < until) {
      let i = Math.max(0, from - 1)
      while (i <= from + 2 && ready(skins[i])) i++
      if (i <= from + 2) { bakeSkin(skin(i), 8); continue }
      let k = Math.floor(Math.max(0, shown.end) / TILE)
      const max = Math.floor((n - 2) / TILE)
      while (k <= max && tiles[1][k] !== undefined && (tiles[0][k] !== undefined || k * TILE < LEAD)) k++
      if (k > max) return
      chunk(1, k)
      if (k * TILE >= LEAD) chunk(0, k)
    }
    timer = window.setTimeout(ahead, 0)
  }

  return {
    setInk(a: Uint8ClampedArray, w: number, h: number, box: number[]) {
      ink = { a, w, h, box }
    },
    setYarn(verts: Float32Array, size: { W: number; H: number; T: number; R: number }) {
      mesh = verts
      n = verts.length / 8 / STRIDE + 1
      W = size.W
      T = size.T
      const wide = Math.min(1.5, window.devicePixelRatio || 1)
      if (wide !== q || R0 !== size.R) skins = []
      q = wide
      R0 = size.R
      tiles = [[], []]
      const count = Math.floor((n - 2) / TILE) + 1
      bounds = new Int32Array(count * 8)
      for (let k = 0; k < count; k++) for (let kind = 0; kind < 2; kind++) {
        let l = 1e9
        let t = 1e9
        let r = -1e9
        let b = -1e9
        for (let i = k * TILE; i <= Math.min(n - 2, k * TILE + TILE - 1); i++) {
          const at = (kind ? i * 2 + 1 : (i - LEAD) * 2) * 4 * STRIDE
          if (at < 0) continue
          for (let v = 0; v < 4; v++) {
            l = Math.min(l, mesh[at + v * STRIDE])
            r = Math.max(r, mesh[at + v * STRIDE])
            t = Math.min(t, mesh[at + v * STRIDE + 1])
            b = Math.max(b, mesh[at + v * STRIDE + 1])
          }
        }
        if (r > l) bounds.set([Math.floor(l * q), Math.floor(t * q), Math.ceil(r * q), Math.ceil(b * q)], (k * 2 + kind) * 4)
      }
      const rows = Math.ceil((size.H * q) / BAND)
      while (bands.length > rows) bands.pop()!.el.remove()
      while (bands.length < rows) {
        const el = document.createElement("canvas")
        el.width = el.height = 0
        host.insertBefore(el, ball.parentNode ? ball : null)
        bands.push({ el, y: 0, on: false, box: null })
      }
      if (!ball.parentNode) host.appendChild(ball)
      bands.forEach((b, i) => {
        b.y = i * BAND
        b.on = false
        b.el.style.cssText = "top:" + b.y / q + "px;width:" + Math.ceil(W * q) / q + "px;height:" + BAND / q + "px"
      })
      shown = { end: -1, last: -1, cut: 1e6 }
      if (!timer) timer = window.setTimeout(ahead, 0)
    },
    draw(f: { to: number; last: number; end: number; h: number; top: number; ball: { x: number; y: number; r: number; rot: Float32Array } | null }) {
      const cut = f.end
      // While the ball hides the end of the yarn, lay it a whole tile at a time.
      const to = f.ball && f.to >= 0 && f.ball.r > T * 1.3 ? Math.floor((f.to + 1) / TILE) * TILE - 1 : f.to
      if (shown.end !== to || shown.cut !== cut) {
        const a = Math.min(shown.end, to)
        const b = Math.max(shown.end, to)
        shown = { end: to, last: to < f.to ? to : f.last, cut }
        markPieces(cut < 1e5 || a > n - 4 * GRAIN ? Math.min(a, n - 4 * GRAIN) : a, b)
      }
      for (const b of bands) {
        const near = b.y + BAND > f.top * q && b.y < (f.top + f.h) * q
        if (near && !b.on) {
          b.on = true
          b.el.width = Math.ceil(W * q)
          b.el.height = BAND
          b.box = [0, 0, b.el.width, BAND]
        } else if (b.on && (b.y + BAND < (f.top - f.h) * q || b.y > (f.top + f.h * 2) * q)) {
          // Far away: give the memory back.
          b.on = false
          b.box = null
          b.el.width = b.el.height = 0
        }
        if (near && b.box) paint(b)
      }
      ball.style.display = f.ball ? "block" : "none"
      if (f.ball) {
        const { x, y, r, rot } = f.ball
        low = r
        let i = levelOf(r)
        if (!ready(skins[i])) {
          // Use the nearest surface that is ready; only the very first ball has to wait for one.
          let j = -1
          skins.forEach((s, k) => { if (ready(s) && (j < 0 || Math.abs(k - i) < Math.abs(j - i))) j = k })
          if (j < 0) while (!bakeSkin(skin(i), 64));
          else i = j
        }
        const s = skins[i]
        const R = r * q
        const reach = Math.ceil(R * (1 + 0.42 * s.w)) + 1
        const side = Math.ceil((reach + Math.max(reach, R * 1.68)) / 16) * 16
        const l = Math.floor(x * q) - reach
        const t = Math.floor(y * q) - reach
        if (ball.width !== side) {
          ball.width = ball.height = side
          ball.style.width = ball.style.height = side / q + "px"
        }
        const g = ball.getContext("2d")!
        const pic = g.createImageData(reach * 2 + 1, reach * 2 + 1)
        ballPicture(new Uint32Array(pic.data.buffer), pic.width, x * q - l, y * q - t, R, rot, s, yarn)
        g.clearRect(0, 0, side, side)
        g.putImageData(pic, 0, 0)
        // Its shadow, slipped in underneath.
        g.globalCompositeOperation = "destination-over"
        const far = R * 1.3
        g.drawImage(shadow, x * q - l + R * 0.2 - far, y * q - t + R * 0.36 - far, far * 2, far * 2)
        ball.style.transform = "translate(" + l / q + "px," + t / q + "px)"
      } else if (f.end < 1e5) ball.width = ball.height = 0
      if (!timer) timer = window.setTimeout(ahead, 0)
    },
    /** Whether the ball has a surface to show yet. */
    ready: () => ready(skins[0]),
    stop() {
      clearTimeout(timer)
      host.replaceChildren()
    },
  }
}

function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false })
  if (!gl) return null
  const build = (vs: string, fs: string) => {
    const pr = gl.createProgram()!
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as [number, string][]) {
      const sh = gl.createShader(type)!
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        if (!gl.isContextLost()) console.warn("YarnSignatureFooter shader:", gl.getShaderInfoLog(sh))
        return null
      }
      gl.attachShader(pr, sh)
    }
    gl.linkProgram(pr)
    const names: Record<string, WebGLUniformLocation | null> = {}
    const count = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS) || 0
    for (let i = 0; i < count; i++) {
      const u = gl.getActiveUniform(pr, i)!
      names[u.name] = gl.getUniformLocation(pr, u.name)
    }
    return { pr, u: names }
  }
  const strand = build(VERT, FRAG)
  const ball = build(BALL_VERT, BALL_FRAG)
  if (!strand || !ball) return null

  const vao = gl.createVertexArray()
  const vbo = gl.createBuffer()
  const ibo = gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo)
  for (const [i, size, from] of [[0, 4, 0], [1, 4, 4], [2, 3, 8]]) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, STRIDE * 4, from * 4)
  }
  const quadVao = gl.createVertexArray()
  const quad = gl.createBuffer()
  gl.bindVertexArray(quadVao)
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  const q = gl.getAttribLocation(ball.pr, "aQ")
  gl.enableVertexAttribArray(q)
  gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0)
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))

  return {
    gl,
    setInk(src: HTMLCanvasElement) {
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src)
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    },
    setYarn(verts: Float32Array) {
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW)
      const quads = verts.length / 4 / STRIDE
      const idx = new Uint32Array(quads * 6)
      for (let i = 0; i < quads; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW)
    },
    /** Draws pieces from..to; `last` is the newest piece laid, so shadows stop there too. */
    draw(f: { from: number; to: number; last: number; end: number; w: number; h: number; top: number; T: number; yarn: [number, number, number]; shade: number; inkBox: number[]; ball: { x: number; y: number; r: number; rot: Float32Array } | null }) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      if (f.to >= f.from) {
        gl.bindVertexArray(vao)
        gl.useProgram(strand.pr)
        gl.uniform2f(strand.u.uView, f.w, f.h)
        gl.uniform1f(strand.u.uTop, f.top)
        gl.uniform1f(strand.u.uEnd, f.end)
        gl.uniform1f(strand.u.uT, f.T)
        gl.uniform1f(strand.u.uPix, f.w / canvas.width)
        gl.uniform1f(strand.u.uShade, f.shade)
        gl.uniform3fv(strand.u.uYarn, f.yarn)
        gl.uniform4fv(strand.u.uInkBox, f.inkBox)
        gl.bindTexture(gl.TEXTURE_2D, tex)
        const run = (a: number, b: number) => gl.drawElements(gl.TRIANGLES, (b - a) * 6, gl.UNSIGNED_INT, a * 24)
        const from = Math.max(0, f.from - LEAD)
        const both = Math.min(f.to, f.last - LEAD)
        if (both >= from) run(from * 2, both * 2 + 2)
        for (let i = Math.max(from, both + 1); i <= f.to; i++) run(i * 2 + 1, i * 2 + 2)
      }
      if (f.ball) {
        gl.bindVertexArray(quadVao)
        gl.useProgram(ball.pr)
        gl.uniform2f(ball.u.uView, f.w, f.h)
        gl.uniform1f(ball.u.uTop, f.top)
        gl.uniform1f(ball.u.uT, f.T)
        gl.uniform1f(ball.u.uShade, f.shade)
        gl.uniform3fv(ball.u.uYarn, f.yarn)
        gl.uniform3f(ball.u.uBall, f.ball.x, f.ball.y, f.ball.r)
        gl.uniformMatrix3fv(ball.u.uRot, false, f.ball.rot)
        gl.uniform1f(ball.u.uGrow, 1.42)
        for (const mode of [0, 1]) {
          gl.uniform1f(ball.u.uMode, mode)
          gl.uniform2f(ball.u.uOff, mode ? 0 : f.ball.r * 0.2, mode ? 0 : f.ball.r * 0.36)
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        }
      }
    },
  }
}

export function YarnSignatureFooter({
  heading = "Pull the thread and see where it goes.",
  ctaLabel = "Write to me",
  ctaHref = "mailto:kedhareswer.12110626@gmail.com",
  links = [
    [{ label: "Project 01", href: "#project-01" }, { label: "Project 02", href: "#project-02" }, { label: "About", href: "#about" }],
    [{ label: "GitHub", href: "https://github.com/Kedhareswer" }, { label: "21st.dev", href: "https://21st.dev/@kedhareswer" }],
  ],
  word = "kedhar",
  note = "Designed and built by Kedhareswer.",
  yarn = "#ee2f6b",
  duration = 5,
  height = "100svh",
  className = "",
}: YarnSignatureFooterProps) {
  const rootRef = useRef(null as HTMLElement | null)
  const canvasRef = useRef(null as HTMLCanvasElement | null)
  const woolRef = useRef(null as HTMLDivElement | null)
  const penRef = useRef(null as HTMLDivElement | null)
  const [signed, setSigned] = useState(false)
  const [typed, setTyped] = useState(false)

  // Show the words once, in their own typeface; after a second and a half, show them in whatever there is.
  useEffect(() => {
    let live = true
    const show = () => { if (live) setTyped(true) }
    const late = window.setTimeout(show, 1500)
    const wait = async () => {
      while (live) {
        await document.fonts.load("20px Caprasimo").catch(() => null)
        if ([...document.fonts].some((f) => /Caprasimo/.test(f.family) && f.status === "loaded")) return show()
        await new Promise((r) => setTimeout(r, 60))
      }
    }
    void wait()
    return () => { live = false; clearTimeout(late) }
  }, [])

  useEffect(() => {
    const root = rootRef.current!
    const canvas = canvasRef.current!
    const pen = penRef.current!
    const still = window.matchMedia(REDUCE)
    const color = hexToRgb(yarn)
    let gpu = createRenderer(canvas)
    let wool = gpu ? null : createWool(woolRef.current!, color)
    let dead = false
    let raf = 0
    let W = 0
    let H = 0
    let T = 20
    let ds = 3
    let n = 0
    let R0 = 60
    let X = new Float32Array(0)
    let Y = X
    // How much of the yarn has left the ball, 0 to 1. It only ever goes up.
    let done = 0
    let seen = false
    let last = 0
    let rolled = -1
    const rot = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1])

    const spin = (dx: number, dy: number, r: number) => {
      const d = Math.hypot(dx, dy)
      if (d < 1e-4) return
      // Rolling towards (dx, dy): the face we see travels that way, about the axis across it.
      const ang = d / r
      const ax = -dy / d
      const ay = dx / d
      const c = Math.cos(ang)
      const s = Math.sin(ang)
      const k = 1 - c
      // Column-major rotation about (ax, ay, 0).
      const m = [c + ax * ax * k, ax * ay * k, -ay * s, ax * ay * k, c + ay * ay * k, ax * s, ay * s, -ax * s, c]
      const o = rot.slice()
      for (let col = 0; col < 3; col++) for (let row = 0; row < 3; row++) rot[col * 3 + row] = m[row] * o[col * 3] + m[3 + row] * o[col * 3 + 1] + m[6 + row] * o[col * 3 + 2]
      // Keep it a rotation: tiny errors add up over a long scroll.
      for (const [a, b] of [[0, -1], [1, 0], [2, 1]]) {
        if (b >= 0) for (let p = 0; p <= b; p++) {
          const dot = rot[a * 3] * rot[p * 3] + rot[a * 3 + 1] * rot[p * 3 + 1] + rot[a * 3 + 2] * rot[p * 3 + 2]
          for (let i = 0; i < 3; i++) rot[a * 3 + i] -= dot * rot[p * 3 + i]
        }
        const len = Math.hypot(rot[a * 3], rot[a * 3 + 1], rot[a * 3 + 2]) || 1
        for (let i = 0; i < 3; i++) rot[a * 3 + i] /= len
      }
    }

    const layout = () => {
      const rr = root.getBoundingClientRect()
      const pr = pen.getBoundingClientRect()
      W = root.clientWidth
      H = root.offsetHeight
      if (!W || !H) return
      const box: Box = { l: 0, r: W, t: pr.top - rr.top, b: pr.bottom - rr.top }
      // Yarn as thick as the written letters can carry.
      const probe = writeWord(word, { l: W * 0.07, r: W * 0.93, t: 0, b: (box.b - box.t) * 0.66 }, 1.24)
      const xs = probe.map((p) => p[0])
      T = Math.max(7, Math.min(40, (Math.max(...xs) - Math.min(...xs)) / Math.max(3, lettersOf(word).length) / 5.6))
      ds = T / GRAIN
      R0 = T * 2.7
      const line = resample(routeOf({ W, T, R: R0, pen: box, word }), ds)
      X = line.x
      Y = line.y
      n = X.length
      rolled = -1
      const mesh = meshOf(X, Y, T, ds, GRAIN, new Uint8Array(n))
      if (wool) wool.setYarn(mesh, { W, H, T, R: R0 })
      if (!gpu) return
      gpu.setYarn(mesh)
      const q = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(W * q)
      canvas.height = Math.round(H * q)
    }

    const frame = (now: number) => {
      raf = 0
      if (dead || !n) return
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
      last = now
      if (still.matches) done = 1
      else if (seen && (!wool || wool.ready())) done = Math.min(1, done + dt / Math.max(0.5, duration))
      // Slow start, steady hand, slow finish.
      const e = done < 0.2 ? (done * done) / 0.32 : done > 0.8 ? 1 - ((1 - done) * (1 - done)) / 0.32 : (done - 0.1) / 0.8
      const tip = e * (n - 1)
      const end = Math.max(0, Math.min(n - 2, Math.floor(tip)))
      const f = tip - end
      const r = T * 0.42 + (R0 - T * 0.42) * Math.cbrt(1 - e)
      const bx = X[end] + (X[end + 1] - X[end]) * f
      const by = Y[end] + (Y[end + 1] - Y[end]) * f
      if (rolled >= 0 && rolled !== tip) {
        // Roll along the yarn that was laid (or taken back) this frame, in short steps.
        const dir = Math.sign(tip - rolled)
        let i = rolled
        for (let guard = 0; guard < 80 && (tip - i) * dir > 1e-4; guard++) {
          const j = dir > 0 ? Math.min(tip, i + Math.max(2, (tip - rolled) / 40)) : Math.max(tip, i - Math.max(2, (rolled - tip) / 40))
          const p = Math.min(n - 1, Math.round(i))
          const q = Math.min(n - 1, Math.round(j))
          spin(X[q] - X[p], Y[q] - Y[p], r)
          i = j
        }
      }
      rolled = tip
      const gone = tip >= n - 1.5
      const f1 = { from: 0, to: tip > 0 ? end : -1, last: end, end: gone ? tip / GRAIN : 1e6, w: W, h: H, top: 0, T, yarn: color, shade: 0.5, inkBox: [0, 0, 1, 1], ball: gone || tip <= 0 ? null : { x: bx, y: by, r, rot } }
      if (wool) wool.draw(f1)
      else gpu?.draw(f1)
      if (done >= 1) setSigned(true)
      if (done < 1 && seen) raf = requestAnimationFrame(frame)
      else last = 0
    }
    const wake = () => {
      if (!raf && !dead) raf = requestAnimationFrame(frame)
    }

    const relayout = () => { layout(); wake() }
    // If the graphics card is lost and does not come back, carry on without it.
    let wait = 0
    const swap = () => {
      if (dead || wool) return
      gpu = null
      canvas.style.display = "none"
      wool = createWool(woolRef.current!, color)
      again()
    }
    const onLost = (e: Event) => {
      e.preventDefault()
      wait = window.setTimeout(swap, 1500)
    }
    const again = relayout
    const onBack = () => {
      clearTimeout(wait)
      if (wool) return
      gpu = createRenderer(canvas)
      if (gpu) again()
      else swap()
    }
    relayout()
    // The headline's font changes where the links end, and so where the yarn starts.
    const ro = new ResizeObserver(relayout)
    ro.observe(root)
    ro.observe(pen)
    // Start once a good part of the drawing area is on screen; pause if it is scrolled away half-way.
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (seen) wake()
    }, { threshold: 0.35 })
    io.observe(pen)
    canvas.addEventListener("webglcontextlost", onLost)
    canvas.addEventListener("webglcontextrestored", onBack)
    still.addEventListener("change", wake)
    return () => {
      dead = true
      clearTimeout(wait)
      wool?.stop()
      canvas.style.display = ""
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      canvas.removeEventListener("webglcontextlost", onLost)
      canvas.removeEventListener("webglcontextrestored", onBack)
      still.removeEventListener("change", wake)
    }
  }, [word, yarn, duration])

  const h = typeof height === "number" ? height + "px" : height
  return (
    <footer ref={rootRef} className={"ysf-root " + (typed ? "ysf-typed " : "") + (signed ? "ysf-signed " : "") + className} style={{ "--ysf-h": h } as React.CSSProperties}>
      <link rel="stylesheet" href={FONT_HREF} />
      <style>{CSS}</style>
      <canvas ref={canvasRef} aria-hidden="true" />
      <div ref={woolRef} className="ysf-wool" aria-hidden="true" />
      <div className="ysf-top">
        <div>
          <p className="ysf-head">{heading}</p>
          <a className="ysf-cta" href={ctaHref}>{ctaLabel}</a>
        </div>
        <nav className="ysf-nav" aria-label="Footer">
          {links.map((col, i) => (
            <ul key={i}>
              {col.map((l) => (
                <li key={l.label}>
                  <a className="ysf-link" href={l.href}>{l.label}</a>
                </li>
              ))}
            </ul>
          ))}
        </nav>
      </div>
      <div ref={penRef} className="ysf-pen">
        <span className="ysf-sr">{word}</span>
      </div>
      <p className="ysf-note">{note}</p>
    </footer>
  )
}

export default YarnSignatureFooter
