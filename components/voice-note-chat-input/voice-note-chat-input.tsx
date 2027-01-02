"use client"

import * as React from "react"

/**
 * Voice Note Chat Input — a chat message box where your voice is a ribbon.
 *
 * The record button is a spool of satin. Press it and the ribbon pulls off,
 * folding higher the louder you speak, and winds onto a roll at the far side.
 * Finish, and the roll lays itself out as the whole note: drag along it and it
 * turns over where it has been heard. Send, and the same ribbon rolls up,
 * flies into the chat and unrolls there. Throw it away, and the roll waits in
 * the Undo button for a few seconds before it drops.
 *
 * All ribbons are drawn on one 2D canvas above the interface, so the thing you
 * recorded, the thing you review and the thing you sent are one object. Under
 * the canvas are ordinary buttons, sliders and a text field.
 *
 * React is the only import. No microphone, no sound: levels are generated, or
 * pass `getLevel` to use real ones.
 */

export interface VoiceNote {
  /** Length in seconds. */
  seconds: number
  /** Loudness over time, 0 to 1, evenly spaced across the note. */
  levels: number[]
}

export interface ChatMessage {
  id: string
  from: "you" | "them"
  text?: string
  voice?: VoiceNote
}

/** The two sides of a ribbon, as hex colours: [front, back]. */
export type RibbonColors = [string, string]

export interface VoiceNoteChatInputProps {
  /** Messages already in the chat. */
  messages?: ChatMessage[]
  you?: string
  them?: string
  placeholder?: string
  /** Current loudness, 0 to 1, read on every frame while recording. Left out, speech is imitated. */
  getLevel?: () => number
  /** Recording finishes by itself at this length. */
  maxSeconds?: number
  onRecordStart?: () => void
  onRecordPause?: (paused: boolean) => void
  /** Called when a recording ends, kept or thrown away. */
  onRecordEnd?: (kept: boolean) => void
  /** Called when Undo brings back a note that was cancelled or deleted, with the state it returns to. */
  onRecordRestore?: (state: "recording" | "paused" | "review") => void
  onSendVoice?: (note: VoiceNote) => void
  onSendText?: (text: string) => void
  ribbon?: RibbonColors
  theirRibbon?: RibbonColors
  /** Hex colours of the panel, the message box, and the text. */
  colors?: { panel?: string; surface?: string; ink?: string }
  /** Must be a definite length. */
  height?: string | number
  width?: string | number
  /** Google Fonts stylesheet, or null to bring your own. */
  fontHref?: string | null
  className?: string
}

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Gabarito:wght@400;500;600&display=swap"

// #region core
export type Phase = "idle" | "rec" | "paused" | "review"
/** bin: the state of a note that was just thrown away, while it can still be brought back. */
export type Composer = { phase: Phase; playing: string | null; bin: Phase | null }
export type Action =
  | { type: "start" }
  | { type: "toggle" }
  | { type: "finish"; seconds: number }
  | { type: "cancel"; seconds: number }
  | { type: "undo" }
  | { type: "forget" }
  | { type: "send" }
  | { type: "play"; id: string }
  | { type: "stop" }

/** Shorter than this and a press is a double press, not a note. */
export const MIN_SECONDS = 0.6
/** How long a note that was thrown away can be brought back. */
export const UNDO_MS = 6000
export const DRAFT = "draft"

/** Every move the composer can make. An action that makes no sense in a phase changes nothing. */
export function reduce(s: Composer, a: Action): Composer {
  const busy = s.phase === "rec" || s.phase === "paused"
  const quiet = s.playing === DRAFT ? null : s.playing
  switch (a.type) {
    case "start":
      return s.phase === "idle" ? { phase: "rec", playing: null, bin: null } : s
    case "toggle":
      if (s.phase === "rec") return { ...s, phase: "paused" }
      if (s.phase === "paused") return { ...s, phase: "rec" }
      if (s.phase === "review") return { ...s, playing: s.playing === DRAFT ? null : DRAFT }
      return s
    case "finish":
      return busy && a.seconds >= MIN_SECONDS ? { phase: "review", playing: null, bin: null } : s
    case "cancel":
      return s.phase === "idle" ? s : { phase: "idle", playing: quiet, bin: a.seconds >= MIN_SECONDS ? s.phase : null }
    case "undo":
      return s.phase === "idle" && s.bin ? { phase: s.bin, playing: s.bin === "review" ? s.playing : null, bin: null } : s
    case "forget":
      return s.bin ? { ...s, bin: null } : s
    case "send":
      return s.phase === "review" ? { phase: "idle", playing: quiet, bin: null } : s
    case "play":
      if (busy) return s
      return { ...s, playing: s.playing === a.id ? null : a.id }
    case "stop":
      return s.playing ? { ...s, playing: null } : s
  }
}

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (x: number) => {
  const t = clamp01(x)
  return t * t * (3 - 2 * t)
}
export function hash(n: number, seed: number) {
  const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453
  return s - Math.floor(s)
}
/** Loudness of imitated speech: syllables of uneven strength, in phrases with short breaths between them. */
export function speechLevel(t: number, seed: number) {
  const phrase = Math.floor(t / 2.3)
  const inPhrase = t - phrase * 2.3
  const talk = 1.55 + 0.5 * hash(phrase, seed + 3)
  const gate = smooth(inPhrase / 0.12) * smooth((talk - inPhrase) / 0.16)
  const beat = t * 4.3 + 0.35 * Math.sin(t * 1.7 + seed)
  const k = Math.floor(beat)
  const f = beat - k
  const strength = 0.2 + 0.8 * Math.pow(hash(k, seed), 1.25)
  const syllable = Math.pow(Math.sin(Math.PI * clamp01(f * 1.12)), 0.7)
  const fall = 1 - 0.3 * clamp01(inPhrase / 2.1)
  return clamp01(gate * fall * strength * (0.22 + 0.78 * syllable) + 0.02)
}
export function makeSpeech(seconds: number, seed: number, perSecond = 6) {
  const n = Math.max(1, Math.round(seconds * perSecond))
  return Array.from({ length: n }, (_, i) => {
    let m = 0
    for (let k = 0; k < 4; k++) m = Math.max(m, speechLevel((i + k / 4) / perSecond, seed))
    return m
  })
}
/**
 * Fit a note to n folds. A short note keeps each group's peak. In a long note every group has a loud
 * word in it, so peaks alone would draw a flat block: there the folds follow average loudness, spread out.
 */
export function resample(levels: number[], n: number) {
  const m = levels.length
  if (!m) return new Array<number>(n).fill(0)
  if (m <= n) {
    return Array.from({ length: n }, (_, i) => {
      const p = n === 1 ? 0 : (i / (n - 1)) * (m - 1)
      const k = Math.floor(p)
      return mix(levels[k], levels[Math.min(m - 1, k + 1)], p - k)
    })
  }
  const groups = Array.from({ length: n }, (_, i) => levels.slice(Math.floor((i * m) / n), Math.ceil(((i + 1) * m) / n)))
  const peaks = groups.map((g) => Math.max(...g))
  const means = groups.map((g) => g.reduce((x, y) => x + y, 0) / g.length)
  const top = Math.max(...peaks)
  const loud = Math.max(...means)
  if (!loud) return peaks
  const long = clamp01((m / n - 1.5) / 4)
  const out = peaks.map((v, i) => mix(v, top * Math.pow(means[i] / loud, 2.2), long))
  const high = Math.max(...out)
  return out.map((v) => (v * top) / high)
}
/** Folds for a note laid out over w pixels: one per level, but never cramped and never slack. */
export const foldCount = (bins: number, w: number) =>
  Math.max(1, Math.round(Math.min(Math.max(bins, w / 18), w / 13)))
export function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds + 1e-6))
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0")
}
// #endregion core

/* ------------------------------------------------------------------ ribbon */

const BIN = 1 / 6 // seconds per fold while recording
const PITCH = 14 // px per fold while recording
const EX = 10 // the ribbon's width, seen at an angle
const EY = -9
const SHADES = 40

type Rgb = [number, number, number]
const rgb = (h: string): Rgb => {
  const s = h.replace("#", "")
  const f = s.length === 3 ? s.replace(/./g, "$&$&") : s
  const n = parseInt(f, 16) || 0
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const blend = (a: Rgb, b: Rgb, t: number): Rgb => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const css = (c: Rgb, a = 1) => "rgba(" + c.map((v) => Math.round(v)).join(",") + "," + a + ")"

interface Dye {
  front: string[]
  back: string[]
  hem: string
  hemBack: string
  face: string
  ring: string
}
/** Shadow, colour and sheen for both sides, as ready-made fill styles. */
function dye([front, back]: RibbonColors, ink: string): Dye {
  const dark = rgb(ink)
  const ramp = (c: Rgb, deep: Rgb) =>
    Array.from({ length: SHADES }, (_, i) => {
      const t = i / (SHADES - 1)
      const lit = blend(c, [255, 255, 255], 0.5)
      return css(t < 0.55 ? blend(deep, c, smooth(t / 0.55)) : blend(c, lit, Math.pow((t - 0.55) / 0.45, 1.6)))
    })
  const f = rgb(front)
  const b = rgb(back)
  return {
    front: ramp(f, blend([f[0] * 0.55, f[1] * 0.45, f[2] * 0.55], dark, 0.12)),
    // light bounces off the front of the next fold, so the back's shadow takes its colour
    back: ramp(b, blend(b, [f[0] * 0.8, f[1] * 0.8, f[2] * 0.8], 0.78)),
    hem: css(blend(f, [255, 255, 255], 0.42)),
    hemBack: css(blend(b, [255, 255, 255], 0.55)),
    face: css(f),
    ring: css(blend(b, f, 0.12)),
  }
}

interface Strand {
  /** Visible span in px. */
  a: number
  b: number
  y: number
  /** Half height of the loudest fold. */
  reach: number
  /** Where fold 0 begins, and px per fold. */
  o: number
  pitch: number
  level: (u: number) => number
  /** Radius of the roll at either end; 0 for a cut end. */
  rollA: number
  rollB: number
  spin: number
  /** Where the ribbon turns over: left of it the back faces you. */
  turn?: number
  /** px by which amplitude fades at each end */
  endA?: number
  endB?: number
  /** A finger on the ribbon at x: the folds under it stand up. k from 0 to 1. */
  lens?: { x: number; k: number }
  /** Draw only this stretch. */
  from?: number
  to?: number
  /** All of it back side up. */
  back?: boolean
}

const TURN = 30
// across the ribbon, at a right angle to its width: light only changes in this direction
const NX = -EY / Math.hypot(EX, EY)
const NY = EX / Math.hypot(EX, EY)
// scratch space, so drawing a frame allocates almost nothing
let X = new Float32Array(0)
let Y = X
let H = X
const LENS = 56

function drawStrand(g: CanvasRenderingContext2D, s: Strand, d: Dye, shadow: string) {
  const { a, b, y, o, pitch } = s
  const from = Math.max(a, s.from ?? a)
  const to = Math.min(b, s.to ?? b)
  if (to - from > 0.5) {
    // samples sit at fixed places on the ribbon, so any stretch of it is drawn the same way every time
    const step = pitch / Math.max(13, Math.ceil(pitch / 1.2))
    const first = Math.floor((from - o) / step) + 1
    const last = Math.ceil((to - o) / step) - 1
    const n = last - first + 2
    if (X.length <= n) {
      X = new Float32Array(n + 256)
      Y = new Float32Array(n + 256)
      H = new Float32Array(n + 256)
    }
    const fa = s.endA ?? 20
    const fb = s.endB ?? 20
    for (let i = 0; i <= n; i++) {
      const x = i === 0 ? from : i === n ? to : o + (first + i - 1) * step
      const u = (x - o) / pitch
      const ease = smooth((x - a - 5) / fa) * smooth((b - x - 5) / fb)
      const lv = s.level(u)
      // silence lies flat
      let h = smooth((lv - 0.02) / 0.06) * (1.2 + s.reach * Math.pow(lv, 0.85)) * ease
      if (s.lens) h = Math.max(h, Math.min(s.reach + 5, h * (1 + 0.5 * s.lens.k * smooth(1.25 - (1.25 * Math.abs(x - s.lens.x)) / LENS))))
      const w = Math.sin(u * Math.PI * 2)
      const c = Math.tanh(2.1 * w) / 0.9705
      X[i] = x
      // light rides the height of the fold; a flat stretch has one even tone
      H[i] = w * smooth(h / 7)
      Y[i] = y - h * c + s.rollA * smooth(1 - (x - a) / 30) + s.rollB * smooth(1 - (b - x) / 30)
    }
    // one soft shadow, from a single stroke so overlaps never double up
    g.beginPath()
    for (let i = 0; i <= n; i += 2) g[i ? "lineTo" : "moveTo"](X[i] + 2, Y[i] + 7)
    g.strokeStyle = shadow
    g.lineWidth = 9
    g.lineJoin = "round"
    g.lineCap = "round"
    g.stroke()
    g.lineWidth = 0.9
    g.lineCap = "butt"

    /** Which way the ribbon is turned at x: 1 is the front, -1 the back, in between is the twist. */
    const twist = (x: number) => (s.back ? -1 : s.turn === undefined ? 1 : Math.cos(Math.PI * clamp01((s.turn - x) / TURN + 0.5)))
    const slope = (i: number) => (X[i + 1] - X[i]) * EY - (Y[i + 1] - Y[i]) * EX
    const shadeAt = (i: number, front: boolean) => {
      const dx = X[i + 1] - X[i]
      const flat = dx / (Math.hypot(dx, Y[i + 1] - Y[i]) || 1) // 1 at the crest of a fold, 0 on its side
      const t = (front ? 0.5 + 0.16 * H[i] : 0.3 + 0.2 * H[i]) + flat * flat * (0.1 + 0.32 * H[i])
      const lift = s.turn === undefined ? 0 : 0.25 * Math.sin(Math.PI * clamp01((s.turn - X[i]) / TURN + 0.5))
      return Math.round(clamp01(t + lift) * (SHADES - 1))
    }
    // One side of one fold is one shape with the light running across it, so a whole ribbon is a few
    // dozen shapes and has no seams. Only the twist, where the width itself changes, goes in slivers.
    for (let i = 0; i < n; ) {
      const w = twist(X[i])
      const whole = Math.abs(w) === 1
      const front = slope(i) * w < 0
      let j = i + 1
      if (whole) while (j < n && twist(X[j]) === w && slope(j) * w < 0 === front) j++
      const ww = Math.abs(w) < 0.14 ? (w < 0 ? -0.14 : 0.14) : w
      const ex = (EX / 2) * ww
      const ey = (EY / 2) * ww
      const endX = X[j] + 0.35
      const endY = Y[j] + (Y[j] - Y[j - 1]) * 0.12
      const ramp = front ? d.front : d.back
      const across = (X[j] - X[i]) * NX + (Y[j] - Y[i]) * NY
      let last = shadeAt(i, front)
      if (j - i > 1 && Math.abs(across) > 0.4) {
        const light = g.createLinearGradient(X[i], Y[i], X[i] + NX * across, Y[i] + NY * across)
        light.addColorStop(0, ramp[last])
        for (let k = i + 1; k < j; k++) {
          const sh = shadeAt(k, front)
          if (Math.abs(sh - last) < 3 && k < j - 1) continue
          const mx = (X[k] + X[k + 1]) / 2 - X[i]
          const my = (Y[k] + Y[k + 1]) / 2 - Y[i]
          light.addColorStop(clamp01((mx * NX + my * NY) / across), ramp[sh])
          last = sh
        }
        g.fillStyle = light
      } else g.fillStyle = ramp[last]
      g.beginPath()
      g.moveTo(X[i] - ex, Y[i] - ey)
      for (let k = i + 1; k < j; k++) g.lineTo(X[k] - ex, Y[k] - ey)
      g.lineTo(endX - ex, endY - ey)
      g.lineTo(endX + ex, endY + ey)
      for (let k = j - 1; k >= i; k--) g.lineTo(X[k] + ex, Y[k] + ey)
      g.fill()
      // the near hem catches the light
      g.strokeStyle = front ? d.hem : d.hemBack
      g.beginPath()
      g.moveTo(X[i] - ex, Y[i] - ey)
      for (let k = i + 1; k < j; k++) g.lineTo(X[k] - ex, Y[k] - ey)
      g.lineTo(endX - ex, endY - ey)
      g.stroke()
      i = j
    }
  }
}

/** Ribbon that is already drawn: paints the stretch from x0 to x1, front or back. */
type Cloth = (x0: number, x1: number, back: boolean) => void

/**
 * Draw a ribbon using cloth that is already drawn wherever it has not changed. Only the loose ends, the
 * twist and the part under a finger are drawn fresh. Everything meets on whole device pixels, so no seam shows.
 */
function layStrand(g: CanvasRenderingContext2D, s: Strand, d: Dye, shadow: string, dpr: number, cloth: Cloth, lo: number, hi: number) {
  const px = (x: number) => Math.round(x * dpr) / dpr
  const start = px(s.a - 20)
  const end = px(s.b + 20)
  const spans: [number, number][] = []
  const fresh = (p: number, q: number) => {
    const u: [number, number] = [Math.max(start, px(p)), Math.min(end, px(q))]
    if (u[1] > u[0]) spans.push(u)
  }
  if (lo > start) fresh(start, Math.max(lo, start))
  if (hi < end) fresh(Math.min(hi, end), end)
  if (s.turn !== undefined) fresh(s.turn - TURN / 2 - 2, s.turn + TURN / 2 + 2)
  if (s.lens) fresh(s.lens.x - LENS - 2, s.lens.x + LENS + 2)
  spans.sort((p, q) => p[0] - q[0])
  let at = start
  const draw = ([p, q]: [number, number]) => {
    g.save()
    g.beginPath()
    g.rect(p, s.y - 200, q - p, 400)
    g.clip()
    drawStrand(g, { ...s, from: p - 22, to: q + 22 }, d, shadow)
    g.restore()
  }
  const reuse = (p: number, q: number) => {
    if (q > p) cloth(p, q, s.turn !== undefined && p < s.turn)
  }
  for (let i = 0; i < spans.length; i++) {
    const span = spans[i]
    while (i + 1 < spans.length && spans[i + 1][0] <= span[1]) span[1] = Math.max(span[1], spans[++i][1])
    reuse(at, span[0])
    draw(span)
    at = span[1]
  }
  reuse(at, end)
  if (s.rollA > 0.6) drawRoll(g, s.a, s.y, s.rollA, s.spin, d, shadow)
  if (s.rollB > 0.6) drawRoll(g, s.b, s.y, s.rollB, -s.spin, d, shadow)
}

/** A whole note laid out flat, each side drawn once. */
interface Sheet {
  key: string
  dye: Dye
  front?: HTMLCanvasElement
  back?: HTMLCanvasElement
}
const PAD = 20
function noteCloth(g: CanvasRenderingContext2D, sheet: Sheet, s: Strand, x0: number, w: number, d: Dye, shadow: string, dpr: number): Cloth {
  const half = Math.ceil(s.reach + 22)
  const key = [w, s.reach, s.pitch, dpr, shadow].join("|")
  if (sheet.key !== key || sheet.dye !== d) {
    sheet.key = key
    sheet.dye = d
    sheet.front = sheet.back = undefined
  }
  return (p, q, back) => {
    const side = back ? "back" : "front"
    let im = sheet[side]
    if (!im) {
      im = sheet[side] = document.createElement("canvas")
      im.width = Math.ceil((w + PAD * 2) * dpr)
      im.height = Math.ceil(half * 2 * dpr)
      const ig = im.getContext("2d")
      if (ig) {
        ig.setTransform(dpr, 0, 0, dpr, 0, 0)
        drawStrand(ig, { a: PAD, b: PAD + w, y: half, reach: s.reach, o: PAD, pitch: s.pitch, level: s.level, rollA: 0, rollB: 0, spin: 0, endA: 10, endB: 10, back }, d, shadow)
      }
    }
    blit(g, im, p - x0 + PAD, p, q, s.y - half, dpr)
  }
}
/** Copy a strip one device pixel to one device pixel. */
function blit(g: CanvasRenderingContext2D, im: HTMLCanvasElement, sx: number, p: number, q: number, y: number, dpr: number) {
  const from = Math.max(0, Math.round(sx * dpr))
  const shift = from - Math.round(sx * dpr)
  const wide = Math.min(im.width - from, Math.round((q - p) * dpr) - shift)
  if (wide > 0) g.drawImage(im, from, 0, wide, im.height, p + shift / dpr, y, wide / dpr, im.height / dpr)
}

/** A recording is drawn once too, a fold at a time as it becomes final, on a few short tiles. */
interface Tiles {
  key: string
  dye: Dye | null
  at: Map<number, { im: HTMLCanvasElement; from: number; to: number }>
}
const TILE = 16 // folds
function liveCloth(g: CanvasRenderingContext2D, tiles: Tiles, s: Strand, ready: number, d: Dye, shadow: string, dpr: number): Cloth {
  const half = Math.ceil(s.reach + 22)
  const key = [s.reach, dpr, shadow].join("|")
  if (tiles.key !== key || tiles.dye !== d) {
    tiles.key = key
    tiles.dye = d
    tiles.at.clear()
  }
  const dev = (fold: number) => Math.round(fold * s.pitch * dpr)
  const first = Math.floor((s.a - 20 - s.o) / s.pitch / TILE)
  const last = Math.floor((s.b + 20 - s.o) / s.pitch / TILE)
  const spare: HTMLCanvasElement[] = []
  tiles.at.forEach((t, k) => {
    if (k >= first && k <= last) return
    spare.push(t.im)
    tiles.at.delete(k)
  })
  return (p, q) => {
    for (let k = Math.floor((p - s.o) / s.pitch / TILE); k * TILE * s.pitch + s.o < q; k++) {
      const left = dev(k * TILE)
      let t = tiles.at.get(k)
      if (!t) {
        const im = spare.pop() ?? document.createElement("canvas")
        im.width = dev((k + 1) * TILE) - left
        im.height = Math.ceil(half * 2 * dpr)
        tiles.at.set(k, (t = { im, from: k * TILE, to: k * TILE }))
      }
      const upto = Math.min((k + 1) * TILE, ready)
      if (t.to < upto) {
        const ig = t.im.getContext("2d")
        if (ig) {
          const p0 = (dev(t.to) - left) / dpr
          const p1 = (dev(upto) - left) / dpr
          ig.save()
          ig.setTransform(dpr, 0, 0, dpr, 0, 0)
          ig.beginPath()
          ig.rect(p0, 0, p1 - p0, half * 2)
          ig.clip()
          drawStrand(ig, { a: p0 - 999, b: p1 + 999, y: half, reach: s.reach, o: -left / dpr, pitch: s.pitch, level: s.level, rollA: 0, rollB: 0, spin: 0, from: p0 - 22, to: p1 + 22 }, d, shadow)
          ig.restore()
        }
        t.to = upto
      }
      const x = s.o + left / dpr
      const c0 = Math.max(p, x)
      const c1 = Math.min(q, x + t.im.width / dpr)
      if (c1 > c0) blit(g, t.im, c0 - x, c0, c1, s.y - half, dpr)
    }
  }
}

/** Fade what is already drawn in this strip towards the colour behind it, all of it or all but the part around x. */
function veil(g: CanvasRenderingContext2D, x0: number, x1: number, y: number, tall: number, behind: Rgb, k: number, x?: number) {
  if (k < 0.004) return
  const full = css(behind, +k.toFixed(3))
  g.save()
  g.globalCompositeOperation = "source-atop"
  if (x === undefined) g.fillStyle = full
  else {
    const round = g.createLinearGradient(x - 58, 0, x + 58, 0)
    const clear = css(behind, 0)
    round.addColorStop(0, full)
    round.addColorStop(0.34, clear)
    round.addColorStop(0.66, clear)
    round.addColorStop(1, full)
    g.fillStyle = round
  }
  g.fillRect(x0, y - tall / 2, x1 - x0, tall)
  g.restore()
}

/** Ribbon wound up, seen from its end. */
function drawRoll(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, spin: number, d: Dye, shadow: string) {
  const fx = cx - EX / 2
  const fy = cy - EY / 2
  g.lineCap = "round"
  g.strokeStyle = shadow
  g.lineWidth = r * 2
  g.beginPath()
  g.moveTo(cx + 3, cy + 6)
  g.lineTo(cx + 3.01, cy + 6)
  g.stroke()
  // barrel
  const side = g.createLinearGradient(cx - r * 0.7, cy - r, cx + r * 0.9, cy + r * 0.8)
  side.addColorStop(0, d.front[SHADES - 6])
  side.addColorStop(0.45, d.front[20])
  side.addColorStop(1, d.front[2])
  g.strokeStyle = side
  g.beginPath()
  g.moveTo(cx + EX / 2, cy + EY / 2)
  g.lineTo(fx, fy)
  g.stroke()
  // end face: a spiral of both sides
  g.fillStyle = d.face
  g.beginPath()
  g.arc(fx, fy, r, 0, Math.PI * 2)
  g.fill()
  const gap = 3.4
  const turns = Math.max(0.6, (r - 1.6) / gap)
  g.beginPath()
  const steps = Math.ceil(turns * 26)
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * turns * Math.PI * 2
    const q = r - 1 - (gap * th) / (Math.PI * 2)
    const px = fx + Math.cos(th + spin) * q
    const py = fy + Math.sin(th + spin) * q
    g[i ? "lineTo" : "moveTo"](px, py)
  }
  g.strokeStyle = d.ring
  g.lineWidth = 1.25
  g.stroke()
  g.strokeStyle = d.hem
  g.lineWidth = 1
  g.beginPath()
  g.arc(fx, fy, r - 0.5, Math.PI * 0.95, Math.PI * 1.7)
  g.stroke()
}

/* ------------------------------------------------------------------ motion */

interface Tween {
  v: number
  from: number
  to: number
  t: number
  d: number
  wait: number
}
const still = (v: number): Tween => ({ v, from: v, to: v, t: 1, d: 1, wait: 0 })
const glide = (w: Tween, to: number, d: number, wait = 0) => {
  w.from = w.v
  w.to = to
  w.t = 0
  w.d = d
  w.wait = wait
}
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
/** Advance one tween. True while it still has somewhere to go. */
const tick = (w: Tween, dt: number) => {
  if (w.wait > 0) {
    w.wait -= dt
    return true
  }
  if (w.t >= 1) return false
  w.t = w.d <= 0 ? 1 : Math.min(1, w.t + dt / w.d)
  w.v = w.t >= 1 ? w.to : mix(w.from, w.to, ease(w.t))
  return true
}

/** The ribbon that belongs to the composer, or one that is leaving it. */
interface Rib {
  kind: "live" | "note"
  /** bin: thrown away, but waiting in the Undo button. */
  leaving: null | "bin" | "drop" | "send"
  levels: number[]
  seconds: number
  /** Seconds shown, easing after the seconds recorded. */
  shown: number
  level: number
  seed: number
  /** live: how far the leading roll has travelled, and how much ribbon is out behind it. note: both ends. */
  a: Tween
  b: Tween
  /** Where b is heading when nothing interrupts: 1 is laid out, 0 is wound up. */
  goal: number
  /** 0: on the track. 1: in the Undo button. */
  tray: Tween
  /** 0 to 1, as the recording is paused. */
  dim: number
  folds?: { n: number; of: number[] }
  tiles: Tiles
  sheet: Sheet
  fly: Tween
  vy: number
  drop: { x: number; y: number } | null
  launched: { x: number; y: number } | null
  spin: number
  /** How much had been played when it left, easing back to nothing. */
  heard: number
  id: string
}
/** Send a ribbon towards where it belongs now, from wherever it is. */
const steer = (q: Rib, calm: boolean) => {
  const go = (w: Tween, to: number, d: number) => {
    if (w.v !== to || w.to !== to) glide(w, to, calm ? 0 : d)
  }
  if (q.leaving === "bin") {
    if (q.b.v > 0) go(q.b, 0, 0.42)
    else go(q.tray, 1, 0.5)
  } else if (q.tray.v > 0) go(q.tray, 0, 0.46)
  else go(q.b, q.goal, q.goal ? (q.kind === "live" ? 0.7 : 0.85) : 0.46)
}
interface Landed {
  open: Tween
  arrived: boolean
  folds: number[]
  foldsFor: number
  sheet?: Sheet
}
interface Head {
  at: number
  shown: number
  drag: boolean
  /** How far the ribbon has risen to the finger, 0 to 1. */
  lens: number
}

const rollSize = (seconds: number, max: number) => 7 + 9 * Math.sqrt(clamp01(seconds / Math.min(max, 30)))
const levelAt = (levels: number[], u: number) => {
  const p = u - 0.25 // crests sit a quarter fold in
  const k = Math.floor(p)
  const at = (i: number) => (i < 0 || i >= levels.length ? 0 : levels[i])
  return mix(at(k), at(k + 1), smooth(p - k))
}

/* ---------------------------------------------------------------- pieces */

/** A word that rolls to the next one, in a space that always fits it exactly. */
function Words({ words, at }: { words: string[]; at: number }) {
  const ref = React.useRef<HTMLSpanElement>(null)
  React.useLayoutEffect(() => {
    const fit = () => {
      const el = ref.current
      const word = el?.children[at] as HTMLElement | undefined
      if (el && word) el.style.width = Math.ceil(word.offsetWidth) + "px"
    }
    fit()
    document.fonts?.addEventListener?.("loadingdone", fit)
    return () => document.fonts?.removeEventListener?.("loadingdone", fit)
  }, [at])
  return (
    <span ref={ref} className="vnc-words" aria-hidden="true">
      {words.map((w, i) => (
        <span key={w} data-on={i === at} style={{ transform: "translateY(" + (i - at) * 115 + "%)" }}>
          {w}
        </span>
      ))}
    </span>
  )
}

function PlayGlyph({ playing }: { playing: boolean }) {
  return (
    <span className="vnc-play-glyph" data-playing={playing} aria-hidden="true">
      <i />
      <i />
    </span>
  )
}

const DEFAULT_MESSAGES: ChatMessage[] = [
  { id: "m1", from: "them", voice: { seconds: 9, levels: makeSpeech(9, 5) } },
  { id: "m2", from: "you", text: "Good call on the colour. Give me a second, easier to explain out loud." },
]

const CSS = `
.vnc{position:relative;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;max-width:min(100%,100vw);border-radius:36px;background:var(--vnc-panel);color:var(--vnc-ink);font-family:var(--vnc-font);font-size:17px;line-height:24px;container-type:inline-size;-webkit-font-smoothing:antialiased;text-align:left}
.vnc *{box-sizing:border-box}
.vnc button{appearance:none;border:0;margin:0;padding:0;background:none;color:inherit;font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.vnc :focus-visible{outline:3px solid var(--vnc-ink);outline-offset:3px}
.vnc-canvas{position:absolute;left:0;top:0;z-index:2;pointer-events:none;max-width:none}
.vnc-chat{flex:1 1 0;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;padding:0 28px}
.vnc-chat::-webkit-scrollbar{display:none}
.vnc-fade{position:absolute;z-index:3;left:0;right:0;top:0;height:44px;pointer-events:none;opacity:0;transition:opacity .3s;background:linear-gradient(var(--vnc-panel) 20%,transparent)}
.vnc-list{list-style:none;margin:0;padding:24px 0 24px;min-height:100%;display:flex;flex-direction:column;justify-content:flex-end}
.vnc-item{flex:none;display:flex;flex-direction:column;align-items:flex-start}
.vnc-item+.vnc-item{padding-top:24px}
.vnc-item+.vnc-item:has(.vnc-slot){padding-top:30px}
.vnc-item[data-from=you]{align-items:flex-end}
.vnc-text{margin:0;max-width:min(88%,360px);padding:12px 18px;border-radius:24px;background:var(--vnc-surface);color:var(--vnc-ink);overflow-wrap:anywhere}
.vnc-item[data-from=you] .vnc-text{background:var(--vnc-ink);color:var(--vnc-surface)}
.vnc-voice{display:flex;align-items:center;gap:14px;width:100%}
.vnc-play{flex:none;display:grid;place-items:center;width:48px;height:48px;border-radius:50%;background:var(--vnc-surface)!important;transition:transform .35s cubic-bezier(.2,0,0,1)}
.vnc-play:active{transform:scale(.92)}
.vnc-slot{position:relative;flex:1 1 0;min-width:0;height:112px;cursor:ew-resize;touch-action:pan-y;border-radius:14px}
.vnc-meta{display:flex;gap:10px;margin:4px 0 0;font-size:15px;line-height:20px}
.vnc-meta b{font-weight:600}
.vnc-fresh .vnc-play,.vnc-fresh .vnc-meta{animation:vnc-arrive .5s cubic-bezier(.2,0,0,1) both;animation-delay:1.35s}
@keyframes vnc-arrive{from{opacity:0}to{opacity:1}}
.vnc-play-glyph{position:relative;display:block;width:18px;height:18px}
.vnc-play-glyph i{position:absolute;inset:0;background:currentColor;transition:clip-path .38s cubic-bezier(.3,.65,.05,1)}
.vnc-play-glyph i:first-child{clip-path:polygon(18% 6%,56% 28.5%,56% 71.5%,18% 94%)}
.vnc-play-glyph i:last-child{clip-path:polygon(54% 27.3%,95% 50%,95% 50%,54% 72.7%)}
.vnc-play-glyph[data-playing=true] i:first-child{clip-path:polygon(14% 8%,40% 8%,40% 92%,14% 92%)}
.vnc-play-glyph[data-playing=true] i:last-child{clip-path:polygon(60% 8%,86% 8%,86% 92%,60% 92%)}

.vnc-box{flex:none;margin:0 16px 16px;border-radius:40px;background:var(--vnc-surface)}
.vnc-top{height:0;overflow:hidden;overflow:clip;transition:height .38s cubic-bezier(.2,0,0,1)}
.vnc-box[data-open=true] .vnc-top{height:64px;transition:height .55s cubic-bezier(.3,.65,.05,1)}
.vnc-top-in{height:64px;padding:16px 16px 0 26px;display:flex;align-items:center;gap:8px;opacity:0;transform:translateY(20px);transition:opacity .16s,transform .38s cubic-bezier(.2,0,0,1)}
.vnc-box[data-open=true] .vnc-top-in{opacity:1;transform:translateY(0);transition:opacity .3s .14s,transform .8s .08s cubic-bezier(.19,1,.22,1)}
.vnc-time{display:flex;font-size:32px;line-height:48px;font-weight:600;letter-spacing:0}
.vnc-time span{display:block;width:.575em;text-align:center}
.vnc-time span.vnc-colon{width:.3em}
.vnc-status{margin-left:6px;flex:1 1 0;min-width:0}
.vnc-words{position:relative;display:block;transition:width .5s cubic-bezier(.3,.65,.05,1);overflow:hidden;overflow:clip;line-height:24px;height:24px}
.vnc-words>span{position:absolute;left:0;top:0;white-space:nowrap;transition:transform .5s cubic-bezier(.3,.65,.05,1)}
.vnc-box[data-open=false] :is(.vnc-words,.vnc-words>span,.vnc-play-glyph i){transition-delay:.3s}
.vnc .vnc-pill{flex:none;display:flex;align-items:center;gap:10px;height:48px;padding:0 20px;border-radius:24px;font-weight:500;background:var(--vnc-tint);transition:background .25s,transform .35s cubic-bezier(.2,0,0,1)}
@media (hover:hover){.vnc .vnc-pill:hover{background:var(--vnc-tint2)}}
.vnc .vnc-pill:active{transform:scale(.96)}
.vnc .vnc-plain{background:transparent}
.vnc-pill .vnc-play-glyph{width:16px;height:16px}
.vnc-row{position:relative;height:80px;display:flex;align-items:center;padding:0 12px 0 0}
.vnc-field{flex:1 1 0;min-width:0;height:80px;border:0;margin:0;padding:0 16px 0 28px;border-radius:40px;background:transparent;color:var(--vnc-ink);font:inherit;font-size:19px;outline:none;transition:opacity .35s .78s}
.vnc .vnc-field::placeholder{color:var(--vnc-ink);opacity:.66;transition:opacity .3s .16s}
.vnc .vnc-field[data-undo=true]::placeholder{opacity:0;transition:none}
.vnc-field[data-undo=true]{padding-right:132px}
.vnc-hint{position:absolute;left:28px;right:80px;top:28px;height:24px;overflow:hidden;overflow:clip;color:var(--vnc-ink);font-size:19px;white-space:nowrap;line-height:24px;opacity:0;pointer-events:none;transition:opacity .14s}
.vnc-hint[data-on=true]{opacity:.66;transition:opacity .35s .78s}
.vnc-hint[data-full=true]{visibility:hidden}
.vnc .vnc-pill.vnc-undo{position:absolute;right:84px;top:16px;padding:0 18px 0 48px;opacity:0;visibility:hidden;transition:opacity .14s,visibility 0s .14s,background .25s}
.vnc .vnc-pill.vnc-undo[data-on=true]{opacity:1;visibility:visible;transition:opacity .3s .2s,visibility 0s,background .25s}
.vnc-tag{position:absolute;z-index:4;left:0;top:0;height:24px;padding:0 10px;border-radius:12px;background:var(--vnc-surface);font-size:17px;line-height:24px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .16s}
.vnc-tag[data-on=true]{opacity:1}
.vnc .vnc-field:focus-visible{outline:none}
.vnc-box:has(.vnc-field:focus-visible){box-shadow:0 0 0 3px var(--vnc-ink)}
.vnc-box[data-open=true] .vnc-field{opacity:0;transition:opacity .14s}
.vnc-track{position:absolute;left:22px;right:80px;top:4px;height:72px;cursor:ew-resize;touch-action:none;border-radius:16px}
.vnc-track[data-on=false]{pointer-events:none}
.vnc .vnc-spool{position:relative;flex:none;width:60px;height:60px;border-radius:50%;touch-action:none;user-select:none;-webkit-user-select:none}
.vnc-hub{position:absolute;z-index:3;left:12px;top:12px;width:36px;height:36px;border-radius:50%;background:var(--vnc-ink);color:var(--vnc-surface);transition:transform .35s cubic-bezier(.2,0,0,1)}
@media (hover:hover){.vnc-spool:hover .vnc-hub{transform:scale(1.08)}}
.vnc-spool:active .vnc-hub{transform:scale(.9)}
.vnc-hub svg{position:absolute;left:8px;top:8px;width:20px;height:20px;opacity:0;transform:scale(.4) rotate(-40deg);transition:opacity .12s,transform .2s cubic-bezier(.4,0,1,1)}
.vnc-hub svg[data-on=true]{opacity:1;transform:scale(1) rotate(0deg);transition:opacity .2s .14s,transform .45s .14s cubic-bezier(.19,1,.22,1)}
.vnc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@container (max-width:470px){.vnc-chat{padding:0 20px}.vnc-box{margin:0 10px 10px}.vnc-status{opacity:0}.vnc .vnc-pill{padding:0 16px}.vnc-top-in{padding-left:22px;gap:4px}}
@container (max-width:340px){.vnc-hint{display:none}.vnc-status{margin:0}.vnc-pill .vnc-play-glyph{display:none}.vnc .vnc-pill{padding:0 12px}.vnc-top-in{padding:16px 12px 0 18px}}
@media (prefers-reduced-motion:reduce){.vnc *{transition-duration:.01ms!important;transition-delay:0s!important;animation-duration:.01ms!important;animation-delay:0s!important}}
`

/* ------------------------------------------------------------- component */

export default function VoiceNoteChatInput({
  messages: given = DEFAULT_MESSAGES,
  you = "Kedhareswer",
  them = "Client 1",
  placeholder,
  getLevel,
  maxSeconds = 60,
  onRecordStart,
  onRecordPause,
  onRecordEnd,
  onRecordRestore,
  onSendVoice,
  onSendText,
  ribbon = ["#f2371f", "#ffb3c4"],
  theirRibbon = ["#2447e0", "#a9c6ff"],
  colors,
  height = "560px",
  width = "560px",
  fontHref = FONT_HREF,
  className,
}: VoiceNoteChatInputProps) {
  const panel = colors?.panel ?? "#b7c9f7"
  const surface = colors?.surface ?? "#ffffff"
  const ink = colors?.ink ?? "#161a45"

  const [state, setState] = React.useState<Composer>({ phase: "idle", playing: null, bin: null })
  const [messages, setMessages] = React.useState<ChatMessage[]>(given)
  const [fresh, setFresh] = React.useState<Record<string, boolean>>({})
  const [text, setText] = React.useState("")
  const [say, setSay] = React.useState("")

  const root = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const chat = React.useRef<HTMLDivElement>(null)
  const track = React.useRef<HTMLDivElement>(null)
  const spool = React.useRef<HTMLButtonElement>(null)
  const fade = React.useRef<HTMLDivElement>(null)
  const top = React.useRef<HTMLDivElement>(null)
  const field = React.useRef<HTMLInputElement>(null)
  const time = React.useRef<HTMLSpanElement>(null)
  const undoer = React.useRef<HTMLButtonElement>(null)
  const tag = React.useRef<HTMLSpanElement>(null)

  /** The latest composer state, so quick presses never act on an old render. */
  const now = React.useRef(state)
  const props = React.useRef({ getLevel, maxSeconds })
  props.current = { getLevel, maxSeconds }

  const eng = React.useRef({
    cur: null as Rib | null,
    /** Thrown away, and waiting in the Undo button. */
    bin: null as Rib | null,
    binTimer: 0,
    /** Just after Undo, a second press of the same button must not act on what it brought back. */
    guard: 0,
    leaving: [] as Rib[],
    landed: new Map<string, Landed>(),
    slots: new Map<string, HTMLElement>(),
    clocks: new Map<string, HTMLElement>(),
    notes: new Map<string, VoiceNote>(),
    mine: new Set<string>(),
    heads: new Map<string, Head>(),
    spin: 0,
    spinV: 0,
    awake: 0,
    follow: 0,
    raf: 0,
    last: 0,
    armed: 0,
    swallow: false,
    pressAt: 0,
    calm: false,
    seen: true,
    wake: (_ms?: number) => {},
  }).current

  for (const m of messages) {
    if (!m.voice) continue
    eng.notes.set(m.id, m.voice)
    if (m.from === "you") eng.mine.add(m.id)
  }
  const headOf = (id: string) => {
    let h = eng.heads.get(id)
    if (!h) eng.heads.set(id, (h = { at: 0, shown: 0, drag: false, lens: 0 }))
    return h
  }

  const dispatch = (a: Action) => {
    const next = reduce(now.current, a)
    if (next === now.current) return false
    now.current = next
    setState(next)
    eng.wake(900)
    return true
  }

  /* ---------------------------------------------------------- actions */

  /** The offer to undo is over: the roll drops out of its button. */
  const letGo = () => {
    window.clearTimeout(eng.binTimer)
    const q = eng.bin
    eng.bin = null
    if (q && !eng.calm) {
      q.leaving = "drop"
      eng.leaving.push(q)
    }
    // the button is going: leave the keyboard somewhere useful
    if (document.activeElement === undoer.current) spool.current?.focus({ preventScroll: true })
    dispatch({ type: "forget" })
  }

  const start = () => {
    if (performance.now() < eng.armed || !dispatch({ type: "start" })) return
    letGo()
    const d = eng.calm ? 0 : 1
    const rib: Rib = {
      kind: "live",
      leaving: null,
      levels: [],
      seconds: 0,
      shown: 0,
      level: 0,
      seed: Math.floor(Math.random() * 900) + 1,
      a: still(0),
      b: still(1),
      goal: 1,
      tray: still(0),
      dim: 0,
      tiles: { key: "", dye: null, at: new Map() },
      sheet: { key: "", dye: inks.mine },
      fly: still(0),
      vy: 0,
      drop: null,
      launched: null,
      spin: 0,
      heard: 0,
      id: "",
    }
    glide(rib.a, 1, 0.75 * d)
    eng.cur = rib
    eng.heads.set(DRAFT, { at: 0, shown: 0, drag: false, lens: 0 })
    setSay("Recording")
    onRecordStart?.()
  }

  const finish = () => {
    const c = eng.cur
    if (!c || !dispatch({ type: "finish", seconds: c.seconds })) return
    eng.armed = performance.now() + 450
    c.goal = 0
    steer(c, eng.calm)
    const n = Math.floor(c.seconds)
    setSay("Recorded " + (n < 1 ? "under a second" : n + (n === 1 ? " second" : " seconds")) + ". Play it, send it or delete it.")
    onRecordEnd?.(true)
  }

  const toggle = () => {
    const was = now.current.phase
    const h = headOf(DRAFT)
    if (!dispatch({ type: "toggle" })) return
    if (was === "review") {
      if (now.current.playing && h.at >= 1) h.at = 0
      return
    }
    setSay(was === "rec" ? "Paused" : "Recording")
    onRecordPause?.(was === "rec")
  }

  const cancel = (byKey = false) => {
    const was = now.current.phase
    const c = eng.cur
    if (!c || !dispatch({ type: "cancel", seconds: c.seconds })) return
    eng.cur = null
    // Enter pressed twice on Cancel must not start a recording with the second press
    eng.armed = byKey ? performance.now() + 450 : 0
    c.heard = headOf(DRAFT).shown
    headOf(DRAFT).drag = false
    const kept = now.current.bin !== null
    if (kept) {
      c.leaving = "bin"
      steer(c, eng.calm)
      eng.bin = c
      eng.binTimer = window.setTimeout(() => letGo(), UNDO_MS)
    } else if (!eng.calm) {
      c.leaving = "drop"
      glide(c.b, 0, 0.42)
      eng.leaving.push(c)
    }
    setSay((was === "review" ? "Voice note deleted" : "Recording cancelled") + (kept ? ". Undo is next to the record button." : ""))
    if (was !== "review") onRecordEnd?.(false)
    spool.current?.focus({ preventScroll: true })
  }

  /** The same note, back in the state it was in. Works from any point of its way out. */
  const undo = () => {
    const q = eng.bin
    if (!q || !dispatch({ type: "undo" })) return
    window.clearTimeout(eng.binTimer)
    eng.bin = null
    eng.cur = q
    q.leaving = null
    headOf(DRAFT).shown = q.heard
    steer(q, eng.calm)
    eng.armed = eng.guard = performance.now() + 450
    const p = now.current.phase
    setSay("Voice note restored" + (p === "rec" ? ". Recording" : p === "paused" ? ". Paused" : ""))
    onRecordRestore?.(p === "rec" ? "recording" : p === "paused" ? "paused" : "review")
    spool.current?.focus({ preventScroll: true })
  }

  const send = () => {
    const c = eng.cur
    if (!c || performance.now() < eng.armed || !dispatch({ type: "send" })) return
    const id = "v" + Date.now().toString(36) + Math.floor(Math.random() * 1e4)
    eng.armed = performance.now() + 350
    const note: VoiceNote = { seconds: c.seconds, levels: c.levels.slice() }
    eng.cur = null
    c.leaving = "send"
    c.heard = headOf(DRAFT).shown
    c.id = id
    eng.landed.set(id, { open: still(0), arrived: false, folds: [], foldsFor: -1 })
    eng.leaving.push(c)
    setFresh((f) => ({ ...f, [id]: true }))
    setMessages((m) => [...m, { id, from: "you", voice: note }])
    setSay("Voice note sent")
    onSendVoice?.(note)
  }

  const sendText = () => {
    const t = text.trim()
    if (!t || now.current.phase !== "idle") return
    letGo()
    const id = "t" + Date.now().toString(36) + Math.floor(Math.random() * 1e4)
    setFresh((f) => ({ ...f, [id]: true }))
    setMessages((m) => [...m, { id, from: "you", text: t }])
    setText("")
    setSay("Message sent")
    onSendText?.(t)
  }

  const play = (id: string) => {
    const h = headOf(id)
    if (!dispatch({ type: "play", id })) return
    if (now.current.playing === id && h.at >= 1) h.at = 0
  }

  const typing = state.phase === "idle" && text.trim().length > 0

  const press = () => {
    const p = now.current.phase
    if (performance.now() < eng.guard) return
    if (p === "idle") return typing ? sendText() : start()
    if (p === "review") return send()
    finish()
  }

  /* --------------------------------------------------- spool pointer */

  const spoolDown = (e: React.PointerEvent) => {
    eng.swallow = false
    if (e.button !== 0 || now.current.phase !== "idle" || typing) return
    e.currentTarget.setPointerCapture(e.pointerId)
    eng.swallow = true
    eng.pressAt = performance.now()
    start()
  }
  // hold to talk: letting go after a real hold finishes the note
  const spoolUp = () => {
    if (eng.swallow && eng.pressAt && performance.now() - eng.pressAt > MIN_SECONDS * 1000 + 100) finish()
    eng.pressAt = 0
  }

  /* ------------------------------------------------------- scrubbing */

  const seek = (id: string, at: number) => {
    const h = headOf(id)
    h.at = clamp01(at)
    eng.wake(700)
  }
  const scrub = (id: string) => ({
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || (id === DRAFT && performance.now() < eng.guard)) return
      e.currentTarget.setPointerCapture(e.pointerId)
      headOf(id).drag = true
      eng.wake(300)
      const r = e.currentTarget.getBoundingClientRect()
      seek(id, (e.clientX - r.left) / r.width)
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (!headOf(id).drag) return
      const r = e.currentTarget.getBoundingClientRect()
      seek(id, (e.clientX - r.left) / r.width)
    },
    onPointerUp: () => void (headOf(id).drag = false),
    onPointerCancel: () => void (headOf(id).drag = false),
    onLostPointerCapture: () => void (headOf(id).drag = false),
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      const h = headOf(id)
      const secs = (id === DRAFT ? eng.cur?.seconds : eng.notes.get(id)?.seconds) || 1
      const to: Record<string, number> = {
        ArrowRight: h.at + 1 / secs,
        ArrowUp: h.at + 1 / secs,
        ArrowLeft: h.at - 1 / secs,
        ArrowDown: h.at - 1 / secs,
        Home: 0,
        End: 1,
      }
      if (e.key in to) {
        e.preventDefault()
        seek(id, to[e.key])
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault()
        if (!e.repeat) play(id)
      }
    },
  })

  /* ---------------------------------------------------------- engine */

  const inks = React.useMemo(
    () => ({
      mine: dye(ribbon, ink),
      theirs: dye(theirRibbon, ink),
      shade: css(rgb(ink), 0.13),
      panel: rgb(panel),
      surface: rgb(surface),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ribbon[0], ribbon[1], theirRibbon[0], theirRibbon[1], ink, panel, surface],
  )
  const look = React.useRef(inks)
  look.current = inks
  const act = React.useRef({ finish, dispatch })
  act.current = { finish, dispatch }

  React.useLayoutEffect(() => {
    const el = root.current!
    const cv = canvas.current!
    const g = cv.getContext("2d")
    if (!g) return
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const calm = () => {
      eng.calm = mq.matches
      eng.wake(100)
    }

    const box = (n: Element, r: DOMRect) => {
      const b = n.getBoundingClientRect()
      return { x0: b.left - r.left, x1: b.right - r.left, y: b.top - r.top + b.height / 2, h: b.height }
    }
    const writeTime = (s: number) => {
      const t = clock(s).padStart(4, " ")
      const kids = time.current?.children
      if (!kids) return
      for (let i = 0; i < 4; i++) if (kids[i].textContent !== t[i]) kids[i].textContent = t[i]
    }

    const frame = (ts: number) => {
      eng.raf = 0
      const real = Math.min(1, Math.max(0, (ts - eng.last) / 1000))
      eng.last = ts
      const dt = Math.min(0.05, real)
      const r = el.getBoundingClientRect()
      const dpr = Math.min(2.5, window.devicePixelRatio || 1)
      const W = el.clientWidth
      const Hh = el.clientHeight
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hh * dpr)) {
        cv.width = Math.round(W * dpr)
        cv.height = Math.round(Hh * dpr)
        cv.style.width = W + "px"
        cv.style.height = Hh + "px"
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, W, Hh)
      let busy = ts < eng.awake
      const st = now.current
      const { mine, theirs, shade, panel, surface } = look.current

      /* playback */
      let held = ""
      eng.heads.forEach((h, id) => {
        const up = h.drag ? 1 : 0
        h.lens += (up - h.lens) * (eng.calm ? 1 : 1 - Math.exp(-dt * (up ? 15 : 9)))
        if (Math.abs(up - h.lens) > 0.004) busy = true
        else h.lens = up
        if (h.drag && id !== DRAFT) held = id
        const secs = id === DRAFT ? eng.cur?.seconds : eng.notes.get(id)?.seconds
        if (st.playing === id && !h.drag && secs) {
          h.at += real / secs
          busy = true
          if (h.at >= 1) {
            h.at = 0
            act.current.dispatch({ type: "stop" })
          }
        }
        const k = eng.calm || h.drag ? 1 : 1 - Math.exp(-dt * (st.playing === id ? 16 : 7))
        // a note on its way back lays itself out first, then turns over as far as it had been heard
        const out = id !== DRAFT || !eng.cur || (eng.cur.b.v >= 1 && eng.cur.tray.v <= 0)
        if (out) h.shown += (h.at - h.shown) * k
        if (Math.abs(h.at - h.shown) > 0.0005) busy = true
        else h.shown = h.at
        const node = id === DRAFT ? track.current : eng.slots.get(id)
        if (node && secs) {
          const s = Math.floor(h.at * secs)
          if (node.getAttribute("aria-valuenow") !== String(s)) {
            node.setAttribute("aria-valuenow", String(s))
            node.setAttribute("aria-valuetext", s + " of " + Math.floor(secs) + " seconds")
          }
        }
        const label = eng.clocks.get(id)
        if (label && secs) {
          const t = clock(h.at > 0 ? h.at * secs : secs)
          if (label.textContent !== t) label.textContent = t
        }
      })

      /* keep a new message in view while its row opens */
      if (ts < eng.follow && chat.current) chat.current.scrollTop = chat.current.scrollHeight

      /* notes in the chat */
      fade.current!.style.opacity = chat.current!.scrollTop > 2 ? "1" : "0"
      const view = chat.current!.getBoundingClientRect()
      g.save()
      g.beginPath()
      g.rect(0, view.top - r.top, W, view.height + 6)
      g.clip()
      eng.slots.forEach((node, id) => {
        const note = eng.notes.get(id)
        const land = eng.landed.get(id)
        if (!note || !land) return
        if (land.arrived && tick(land.open, dt)) busy = true
        if (!land.arrived) return
        const s = box(node, r)
        if (s.y + s.h < view.top - r.top || s.y - s.h > view.bottom - r.top) return
        const isMine = eng.mine.has(id)
        const px = (v: number) => Math.round(v * dpr) / dpr
        const w = px(s.x1 - s.x0 - 8)
        const x0 = px(s.x0 + 4)
        const y = px(s.y)
        const n = foldCount(note.levels.length, w)
        if (land.foldsFor !== n) {
          land.folds = resample(note.levels, n)
          land.foldsFor = n
          land.sheet = undefined
        }
        const o = land.open.v
        const roll = rollSize(note.seconds, props.current.maxSeconds) * Math.sqrt(1 - o)
        const h = headOf(id)
        const ink2 = isMine ? mine : theirs
        const strand: Strand = {
          a: isMine ? x0 + w * (1 - o) : x0,
          b: isMine ? x0 + w : x0 + w * o,
          y,
          reach: s.h / 2 - 7,
          o: x0,
          pitch: w / n,
          level: (u) => levelAt(land.folds, u),
          rollA: isMine ? roll : 0,
          rollB: isMine ? 0 : roll,
          spin: ((isMine ? o : -o) * w) / 16,
          turn: h.shown > 0 ? mix(x0 - TURN / 2, x0 + w + TURN / 2, h.shown) : undefined,
          endA: isMine && o < 1 ? 26 : 10,
          endB: !isMine && o < 1 ? 26 : 10,
          lens: h.lens > 0 ? { x: x0 + w * h.shown, k: h.lens } : undefined,
        }
        const sheet = (land.sheet ??= { key: "", dye: ink2 })
        const cloth = noteCloth(g, sheet, strand, x0, w, ink2, shade, dpr)
        layStrand(g, strand, ink2, shade, dpr, cloth, isMine && o < 1 ? strand.a + 36 : -1e6, !isMine && o < 1 ? strand.b - 36 : 1e6)
        if (h.lens > 0) veil(g, s.x0 - 10, s.x1 + 10, s.y, s.h + 24, panel, 0.5 * h.lens, x0 + w * h.shown)
        if (held === id && tag.current) {
          const secs = h.at * note.seconds
          const t = clock(secs) + "." + (Math.floor(secs * 10 + 1e-6) % 10)
          const el2 = tag.current
          if (el2.textContent !== t) el2.textContent = t
          const half = el2.offsetWidth / 2
          const tx = Math.min(W - half - 8, Math.max(half + 8, x0 + w * h.at))
          el2.style.transform = "translate(" + (tx - half).toFixed(1) + "px," + Math.max(0, s.y - s.h / 2 - 25).toFixed(1) + "px)"
        }
      })
      g.restore()
      if (tag.current) tag.current.dataset.on = String(held !== "")

      /* recording clock and levels */
      const c = eng.cur
      if (c && c.kind === "live" && st.phase === "rec" && c.b.v >= 1 && c.tray.v <= 0) {
        busy = true
        const before = c.seconds
        c.seconds = Math.min(props.current.maxSeconds, before + real)
        const read = props.current.getLevel
        const lv = clamp01(read ? read() || 0 : speechLevel(c.seconds, c.seed))
        c.level += (lv - c.level) * (1 - Math.exp(-dt * 26))
        const k = Math.floor(c.seconds / BIN)
        while (c.levels.length <= k) c.levels.push(c.level)
        c.levels[k] = Math.max(c.levels[k], c.level)
        if (c.seconds >= props.current.maxSeconds) act.current.finish()
      }

      /* composer ribbon, and any that are on their way out */
      const px = (v: number) => Math.round(v * dpr) / dpr
      const t = box(track.current!, r)
      t.y = px(t.y)
      const sp = box(spool.current!, r)
      const hubX = (sp.x0 + sp.x1) / 2
      const tx0 = px(t.x0)
      const tw = t.x1 - t.x0
      const reach = t.h / 2 - 7
      const wind = (c2: Rib) => rollSize(c2.seconds, props.current.maxSeconds)
      const seat = box(undoer.current!, r)
      /** Where a wound-up roll is, between the track and the Undo button. */
      const place = (q: Rib) => ({
        x: mix(tx0 + 14, seat.x0 + 27, q.tray.v),
        y: mix(t.y, seat.y, q.tray.v) - 24 * Math.sin(Math.PI * q.tray.v),
      })

      const paint = (q: Rib): boolean => {
        // pressed again already? the old ribbon hurries out before the new one is pulled
        const hold = !q.leaving && q.kind === "live" && eng.leaving.some((o) => !o.drop && !o.launched)
        const pace = q.leaving && eng.cur ? dt * 2.4 : dt
        let moving = hold || [tick(q.a, pace), tick(q.b, pace), tick(q.tray, pace)].some(Boolean)
        const R = wind(q)
        const left = tx0 + 14
        const loose = q.leaving !== "drop" && !q.drop && !q.launched
        if (!moving && loose) {
          // all wound up: the roll is now the whole note, ready to lay itself out
          if (q.kind === "live" && q.goal === 0 && q.b.v <= 0 && q.tray.v <= 0 && q.leaving !== "bin") {
            q.kind = "note"
            q.a = still(0)
            q.b = still(0)
            q.goal = 1
          }
          const at = q.leaving === "bin" ? q.tray.v >= 1 : q.b.v === q.goal && q.tray.v <= 0
          if (!at) {
            steer(q, eng.calm)
            moving = true
          }
        }
        const dimmed = q === eng.cur && st.phase === "paused" && q.b.v >= 1 && q.tray.v <= 0 ? 1 : 0
        q.dim += (dimmed - q.dim) * (eng.calm ? 1 : 1 - Math.exp(-dt * 9))
        if (Math.abs(dimmed - q.dim) > 0.004) busy = true
        else q.dim = dimmed
        if (q.leaving) q.heard = q.heard < 0.004 ? 0 : q.heard * Math.exp(-dt * 11)
        if (q.tray.v > 0) {
          if (!q.drop) {
            const at = place(q)
            drawRoll(g, at.x, at.y, R, q.spin + q.tray.v * 7, mine, shade)
          }
        } else if (q.kind === "live") {
          q.shown += (q.seconds - q.shown) * (eng.calm ? 1 : 1 - Math.exp(-dt * 16))
          if (q.seconds - q.shown > 0.002) busy = true
          const a = mix(hubX, left, q.a.v)
          const b = mix(a, hubX, q.b.v)
          const flow = eng.calm ? Math.floor(q.shown * 2) / 2 : q.shown
          q.spin = -(flow * (PITCH / BIN)) / 14 - (1 - q.b.v) * 9 - q.a.v * 7
          if (!q.drop && !q.launched) {
            const strand: Strand = {
              a,
              b,
              y: t.y,
              reach,
              o: px(hubX - 26 - (flow / BIN) * PITCH),
              pitch: PITCH,
              level: (u) => (u > q.levels.length - 1 ? q.level : levelAt(q.levels, u)),
              rollA: Math.max(0.7, R * smooth(q.a.v * 2)),
              rollB: 0,
              spin: q.spin,
              endA: 34,
              endB: q.b.v >= 1 ? 52 : 14,
            }
            // the last folds are still being spoken
            const ready = q.levels.length - 4
            const cloth = liveCloth(g, q.tiles, strand, ready, mine, shade, dpr)
            layStrand(g, strand, mine, shade, dpr, cloth, a + 42, Math.min(b - (q.b.v >= 1 ? 60 : 34), strand.o + ready * PITCH))
          }
        } else if (!q.drop && !q.launched) {
          const w = px(tw - 6)
          const n = foldCount(q.levels.length, w)
          if (q.folds?.n !== n) q.folds = { n, of: resample(q.levels, n) }
          const folds = q.folds.of
          const a = mix(tx0, tx0 + w, q.a.v)
          const b = mix(left, tx0 + w, q.b.v)
          const dh = headOf(DRAFT)
          const sh = q.leaving ? q.heard : dh.shown
          const lens = q === eng.cur ? dh.lens : 0
          q.spin = -(q.b.v * w) / 14
          const strand: Strand = {
              a: Math.min(a + (left - tx0) * (1 - q.b.v), b),
              b,
              y: t.y,
              reach,
              o: tx0,
              pitch: w / n,
              level: (u) => levelAt(folds, u),
              rollA: q.a.v > 0 ? R * Math.sqrt(q.a.v) : 0,
              rollB: q.a.v > 0 ? 0 : R * Math.sqrt(1 - q.b.v),
              spin: q.a.v > 0 ? (q.a.v * w) / 14 : q.spin,
              turn: sh > 0 ? mix(tx0 - TURN / 2, tx0 + w + TURN / 2, sh) : undefined,
              endA: q.a.v > 0 ? 26 : 10,
              endB: q.b.v < 1 ? 26 : 10,
              lens: lens > 0 ? { x: tx0 + w * sh, k: lens } : undefined,
          }
          const cloth = noteCloth(g, q.sheet, strand, tx0, w, mine, shade, dpr)
          layStrand(g, strand, mine, shade, dpr, cloth, strand.a > tx0 + 0.01 ? strand.a + 36 : -1e6, q.b.v < 1 ? b - 36 : 1e6)
          if (lens > 0) veil(g, tx0 - 20, hubX, t.y, t.h + 24, surface, 0.5 * lens, tx0 + w * sh)
        }
        if (q.dim > 0) veil(g, tx0 - 20, hubX, t.y, t.h + 24, surface, 0.56 * q.dim)
        if (moving) busy = true
        return moving
      }

      eng.leaving = eng.leaving.filter((q) => {
        busy = true
        const moving = paint(q)
        const R = wind(q)
        if (q.leaving === "drop") {
          if (moving && q.tray.v <= 0) return true
          if (!q.drop) {
            q.drop = place(q)
            q.spin += q.tray.v * 7
            q.vy = -260
            return true
          }
          q.vy += 1900 * dt
          q.drop.y += q.vy * dt
          q.drop.x += 46 * dt
          q.spin += 7 * dt
          drawRoll(g, q.drop.x, q.drop.y, R, q.spin, mine, shade)
          return q.drop.y < Hh + 40
        }
        // sending: lay out fully, roll up towards the spool, then fly
        if (moving || q.kind === "live") return true
        if (q.b.v >= 1 && q.a.v <= 0) {
          glide(q.a, 1, eng.calm ? 0 : 0.5)
          return true
        }
        const node = eng.slots.get(q.id)
        const land = eng.landed.get(q.id)
        if (!node || !land) return !!land
        if (!q.launched) {
          q.launched = { x: tx0 + tw - 6, y: t.y }
          glide(q.fly, 1, eng.calm ? 0 : 0.62)
        }
        tick(q.fly, dt)
        const s = box(node, r)
        const k = q.fly.v
        const x = mix(q.launched.x, s.x1 - 4, k) - 54 * Math.sin(Math.PI * k)
        const y = mix(q.launched.y, s.y, k)
        if (q.fly.t >= 1) {
          land.arrived = true
          glide(land.open, 1, eng.calm ? 0 : 0.8)
          land.open.v = eng.calm ? 1 : 0.001
        }
        drawRoll(g, x, y, R, (tw - 6) / 14 - k * 8, mine, shade)
        return q.fly.t < 1
      })
      if (eng.bin) paint(eng.bin)
      if (eng.cur) paint(eng.cur)

      /* the spool itself */
      const want = st.phase === "rec" && c && c.b.v >= 1 && c.tray.v <= 0 ? -(PITCH / BIN) / 15 : 0
      eng.spinV += (want - eng.spinV) * (1 - Math.exp(-dt * 7))
      if (Math.abs(eng.spinV) > 0.01) busy = true
      if (!eng.calm) eng.spin += eng.spinV * dt
      drawRoll(g, hubX + EX / 2, sp.y + EY / 2, 27, eng.spin, mine, shade)

      const dh = headOf(DRAFT)
      if (c) writeTime(st.phase === "review" && dh.at > 0 ? dh.at * c.seconds : c.seconds)

      if (busy) eng.raf = requestAnimationFrame(frame)
    }

    eng.wake = (ms = 0) => {
      const n = performance.now()
      eng.awake = Math.max(eng.awake, n + ms)
      if (!eng.raf) {
        eng.last = n
        eng.raf = requestAnimationFrame(frame)
      }
    }
    calm()
    mq.addEventListener("change", calm)
    const ro = new ResizeObserver(() => eng.wake(50))
    ro.observe(el)
    const sc = chat.current!
    const onScroll = () => eng.wake(50)
    sc.addEventListener("scroll", onScroll, { passive: true })
    document.fonts?.ready.then(() => eng.wake(50))
    return () => {
      cancelAnimationFrame(eng.raf)
      window.clearTimeout(eng.binTimer)
      eng.raf = 0
      eng.wake = () => {}
      mq.removeEventListener("change", calm)
      ro.disconnect()
      sc.removeEventListener("scroll", onScroll)
    }
  }, [eng])

  // notes that were in the chat from the start unroll once, already well under way
  React.useLayoutEffect(() => {
    for (const m of messages) {
      if (!m.voice || eng.landed.has(m.id)) continue
      const open = still(eng.calm ? 1 : 0.45)
      if (!eng.calm) glide(open, 1, 0.9, 0.1)
      eng.landed.set(m.id, { open, arrived: true, folds: [], foldsFor: -1 })
    }
    eng.wake(100)
  }, [messages, eng])

  // a new row opens from the bottom, pushing the chat up
  const count = React.useRef(messages.length)
  React.useLayoutEffect(() => {
    if (messages.length <= count.current) return
    count.current = messages.length
    const row = chat.current?.querySelector<HTMLElement>("li:last-child")
    eng.follow = performance.now() + 800
    eng.wake(800)
    if (!row || eng.calm || !row.animate) return
    const h = row.offsetHeight
    row.animate(
      [
        { height: "0px", paddingTop: "0px" },
        { height: h + "px", paddingTop: "24px" },
      ],
      { duration: 620, easing: "cubic-bezier(.3,.65,.05,1)" },
    )
  }, [messages, eng])

  React.useEffect(() => eng.wake(50), [inks, eng])

  const phase = state.phase
  const open = phase !== "idle"
  // set as a property: React 18 and 19 disagree about the attribute
  React.useLayoutEffect(() => {
    top.current!.inert = !open
    field.current!.inert = open
    // the box takes room from the chat: if the newest message was in view, keep it there
    const el = chat.current!
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 90) eng.follow = performance.now() + 700
    eng.wake(700)
  }, [open, eng])
  const draftPlaying = state.playing === DRAFT
  const offer = state.bin !== null
  // keeps its words while it fades out
  const hint = React.useRef("")
  if (state.bin) hint.current = state.bin === "review" ? "Deleted" : "Cancelled"
  const goal = typing ? "Send message" : phase === "idle" ? "Record a voice note" : phase === "review" ? "Send voice note" : "Finish recording"
  const word = phase === "paused" ? 1 : phase === "review" && !draftPlaying ? 2 : 0
  const glyph = typing || phase === "review" ? "send" : open ? "stop" : "mic"

  const vars = {
    width,
    height,
    "--vnc-panel": panel,
    "--vnc-surface": surface,
    "--vnc-ink": ink,
    "--vnc-tint": css(blend(rgb(surface), rgb(panel), 0.36)),
    "--vnc-tint2": css(blend(rgb(surface), rgb(panel), 0.62)),
    "--vnc-font": fontHref ? "Gabarito, ui-rounded, system-ui, sans-serif" : "inherit",
  } as React.CSSProperties

  return (
    <div
      ref={root}
      className={"vnc" + (className ? " " + className : "")}
      style={vars}
      role="group"
      aria-label={"Chat with " + them}
      onKeyDown={(e) => {
        if (e.key === "Escape" && now.current.phase !== "idle") {
          e.preventDefault()
          cancel()
        } else if (e.key.toLowerCase() === "z" && (e.ctrlKey || e.metaKey) && !e.shiftKey && now.current.bin && !(e.target === field.current && text)) {
          e.preventDefault()
          undo()
        }
      }}
    >
      {fontHref && <link rel="stylesheet" href={fontHref} />}
      <style>{CSS}</style>

      <div ref={chat} className="vnc-chat" tabIndex={-1}>
        <ul className="vnc-list">
          {messages.map((m) => (
            <li key={m.id} className={"vnc-item" + (fresh[m.id] && m.voice ? " vnc-fresh" : "")} data-from={m.from}>
              {m.voice ? (
                <>
                  <div className="vnc-voice">
                    <button
                      type="button"
                      className="vnc-play"
                      aria-label={(state.playing === m.id ? "Pause" : "Play") + " voice note from " + (m.from === "you" ? you : them)}
                      onClick={() => play(m.id)}
                    >
                      <PlayGlyph playing={state.playing === m.id} />
                    </button>
                    <div
                      ref={(n) => {
                        if (n) eng.slots.set(m.id, n)
                        else eng.slots.delete(m.id)
                      }}
                      className="vnc-slot"
                      role="slider"
                      tabIndex={0}
                      aria-label={"Position in voice note from " + (m.from === "you" ? you : them)}
                      aria-valuemin={0}
                      aria-valuemax={Math.floor(m.voice.seconds)}
                      aria-valuenow={0}
                      {...scrub(m.id)}
                    />
                  </div>
                  <p className="vnc-meta">
                    <b>{m.from === "you" ? you : them}</b>
                    <span
                      ref={(n) => {
                        if (n) eng.clocks.set(m.id, n)
                        else eng.clocks.delete(m.id)
                      }}
                    >
                      {clock(m.voice.seconds)}
                    </span>
                  </p>
                </>
              ) : (
                <>
                  <p className="vnc-text">{m.text}</p>
                  <p className="vnc-meta">
                    <b>{m.from === "you" ? you : them}</b>
                  </p>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div ref={fade} className="vnc-fade" aria-hidden="true" />

      <div className="vnc-box" data-open={open}>
        <div className="vnc-top" ref={top}>
          <div className="vnc-top-in">
            <span ref={time} className="vnc-time" aria-hidden="true">
              <span>0</span>
              <span className="vnc-colon">:</span>
              <span>0</span>
              <span>0</span>
            </span>
            <span className="vnc-status">
              <Words words={["Listening", "Paused", "Recorded", "Playing"]} at={draftPlaying ? 3 : word} />
            </span>
            <button type="button" className="vnc-pill vnc-plain" aria-label={phase === "review" ? "Delete voice note" : "Cancel recording"} onClick={(e) => cancel(e.detail === 0)}>
              <Words words={["Cancel", "Delete"]} at={phase === "review" ? 1 : 0} />
            </button>
            <button
              type="button"
              className="vnc-pill"
              aria-label={phase === "paused" ? "Resume recording" : phase === "review" ? (draftPlaying ? "Pause playback" : "Play voice note") : "Pause recording"}
              onClick={toggle}
            >
              <PlayGlyph playing={phase === "rec" || draftPlaying} />
              <Words words={["Pause", "Resume", "Play"]} at={draftPlaying ? 0 : word} />
            </button>
          </div>
        </div>
        <div className="vnc-row">
          <input
            className="vnc-field"
            data-undo={offer}
            type="text"
            value={text}
            ref={field}
            aria-label={placeholder ?? "Message " + them}
            placeholder={placeholder ?? "Message " + them}
            autoComplete="off"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault()
                sendText()
              }
            }}
          />
          <span className="vnc-hint" data-on={state.bin !== null} data-full={text !== ""} aria-hidden="true">
            {hint.current}
          </span>
          <div
            ref={track}
            className="vnc-track"
            data-on={phase === "review"}
            role="slider"
            aria-hidden={phase !== "review"}
            tabIndex={phase === "review" ? 0 : -1}
            aria-label="Position in your recording"
            aria-valuemin={0}
            aria-valuemax={Math.floor(eng.cur?.seconds ?? 0)}
            aria-valuenow={0}
            {...scrub(DRAFT)}
          />
          <button ref={undoer} type="button" className="vnc-pill vnc-undo" data-on={offer} aria-label="Undo, bring the voice note back" onClick={undo}>
            Undo
          </button>
          <button
            ref={spool}
            type="button"
            className="vnc-spool"
            aria-label={goal}
            onPointerDown={spoolDown}
            onPointerUp={spoolUp}
            onPointerCancel={() => void (eng.pressAt = 0)}
            onKeyDown={(e) => {
              if (e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault()
            }}
            onClick={() => {
              if (eng.swallow) {
                eng.swallow = false
                return
              }
              press()
            }}
          >
            <span className="vnc-hub" aria-hidden="true">
              <svg data-on={glyph === "mic"} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
                <rect x="7" y="1.8" width="6" height="10.4" rx="3" fill="currentColor" stroke="none" />
                <path d="M4 9.6a6 6 0 0 0 12 0M10 15.8v2.4" />
              </svg>
              <svg data-on={glyph === "stop"} viewBox="0 0 20 20" fill="currentColor">
                <rect x="4.5" y="4.5" width="11" height="11" rx="2.6" />
              </svg>
              <svg data-on={glyph === "send"} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 16.5V4M4.6 9.2 10 3.8l5.4 5.4" />
              </svg>
            </span>
          </button>
        </div>
      </div>

      <canvas ref={canvas} className="vnc-canvas" aria-hidden="true" />
      <span ref={tag} className="vnc-tag" data-on="false" aria-hidden="true" />
      <span className="vnc-sr" role="status">
        {say}
      </span>
    </div>
  )
}
