"use client"

/**
 * Prism Monolith 404: a "page not found" told as a night landscape.
 *
 * A glass monolith stands in a clearing between windswept junipers, under a
 * bank of moonlit cloud and a sky full of stars. Its face is a live screen:
 * two families of scanlines beat against each other into moiré, a slow ripple
 * runs through them with a rainbow caustic ring, and its edges refract into
 * iridescent colour. The screen powers on, types "no route", scans in a
 * pixel-font 404 and "Not Found", then offers one way home. After that it
 * idles: the cursor blinks, the 404 glitches now and then, stars twinkle and
 * the odd shooting star crosses the sky. The pointer moves the layers in
 * parallax (sky, clouds, monolith, trees and ground).
 *
 * The painted sky, cloud bank and trees-and-ground are images served from the
 * site (SITE). The monolith, its moiré, the pixel type and the stars are
 * HTML, SVG and canvas. React is the only import.
 *
 * The intro and the glitches run on one Web Animations clock (id
 * "prism-monolith-404-clock") on the root, so they can be paused, seeked and
 * inspected with document.getAnimations(). It starts when the piece scrolls
 * into view, pauses off-screen and in hidden tabs, and with
 * prefers-reduced-motion shows the finished screen as a still.
 */

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react"
import type { CSSProperties, MutableRefObject, PointerEvent as ReactPointerEvent, RefObject } from "react"

// #region logic
export const SITE = "https://kedhar-components.pages.dev/prism-monolith-404/"

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1)
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3)

// Intro beats, seconds on the clock.
export const BEATS = {
  power: 0, // glass wakes, moiré fades up
  word: 0.55, // "no route" types in
  scan: 1.25, // the 404 scans in, glitching
  sub: 1.85, // "Not Found" types in
  copy: 2.45, // the line of copy rises
  link: 2.85, // the way home rises
  end: 3.5,
}
export const WORD = "no route"
export const SUB = "Not Found"
export const BIG = "404"
export const WORD_RATE = 0.065
export const SUB_RATE = 0.055

// The plates. Boxes are fractions of the plate, measured on the cut-out
// foreground: the stack sits in the clearing between the trees, the small
// word above the canopy that pokes into it.
export type Box = { x: number; y: number; w: number; h: number }
type Plate = {
  w: number
  h: number
  fy: number
  face: Box
  small: { x: number; y: number }
  stack: Box
  sky: number
  /** centre of the caustic ring, as fractions of the face, clear of the type */
  ring: { x: number; y: number }
}
export const PLATES: Record<"wide" | "tall", Plate> = {
  wide: {
    w: 2304,
    h: 1536,
    fy: 0.55,
    face: { x: 0.2875, y: 0.27, w: 0.425, h: 0.6 },
    small: { x: 0.352, y: 0.302 },
    stack: { x: 0.352, y: 0.462, w: 0.305, h: 0.335 },
    sky: 0.3,
    ring: { x: 0.8, y: 0.31 },
  },
  tall: {
    w: 1536,
    h: 2304,
    fy: 0.45,
    face: { x: 0.2, y: 0.13, w: 0.6, h: 0.75 },
    small: { x: 0.245, y: 0.15 },
    stack: { x: 0.245, y: 0.186, w: 0.5, h: 0.18 },
    sky: 0.4,
    ring: { x: 0.64, y: 0.64 },
  },
}
// Room for the parallax: the plate is laid out this much larger than cover.
export const OVERSCAN = 1.04
// How far each layer travels at full pointer deflection, as a fraction of the
// plate width (x) and height (y).
export const DEPTH = { sky: 0.15, clouds: 0.32, mono: 0.55, fg: 1 }
export const TRAVEL = 0.016

// 5 x 7 pixel glyphs, one string of 35 cells each (row by row).
const G: Record<string, string> = {
  "4": "00010" + "00110" + "01010" + "10010" + "11111" + "00010" + "00010",
  "0": "01110" + "10001" + "10001" + "10001" + "10001" + "10001" + "01110",
  N: "10001" + "11001" + "10101" + "10011" + "10001" + "10001" + "10001",
  F: "11111" + "10000" + "10000" + "11110" + "10000" + "10000" + "10000",
  o: "00000" + "00000" + "01110" + "10001" + "10001" + "10001" + "01110",
  t: "01000" + "01000" + "11100" + "01000" + "01000" + "01001" + "00110",
  u: "00000" + "00000" + "10001" + "10001" + "10001" + "10011" + "01101",
  n: "00000" + "00000" + "10110" + "11001" + "10001" + "10001" + "10001",
  d: "00001" + "00001" + "01101" + "10011" + "10001" + "10011" + "01101",
  s: "00000" + "00000" + "01111" + "10000" + "01110" + "00001" + "11110",
  i: "00100" + "00000" + "01100" + "00100" + "00100" + "00100" + "01110",
  g: "00000" + "01111" + "10001" + "10001" + "01111" + "00001" + "01110",
  a: "00000" + "00000" + "01110" + "00001" + "01111" + "10001" + "01111",
  l: "01100" + "00100" + "00100" + "00100" + "00100" + "00100" + "01110",
  r: "00000" + "00000" + "10110" + "11001" + "10000" + "10000" + "10000",
  e: "00000" + "00000" + "01110" + "10001" + "11111" + "10000" + "01110",
  " ": "0".repeat(35),
}
export const hasGlyph = (c: string) => c in G

/** One SVG path per character, in cell units (advance 6 cells). */
export function glyphPaths(text: string) {
  return [...text].map((c, i) => {
    const g = G[c] || G[" "]
    let d = ""
    for (let r = 0; r < 7; r++)
      for (let k = 0; k < 5; k++) if (g[r * 5 + k] === "1") d += "M" + (i * 6 + k) + " " + r + "h1v1h-1z"
    return d
  })
}
export const glyphWidth = (n: number) => n * 6 - 1

export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Glitch bursts after the intro: [start, length] pairs on the clock. */
export const GLITCHES: [number, number][] = (() => {
  const r = rng(404)
  const out: [number, number][] = []
  let t = BEATS.end + 1.6
  while (t < 3600) {
    out.push([t, 0.16 + r() * 0.12])
    t += 3.6 + r() * 3.4
  }
  return out
})()
export function glitchAt(t: number) {
  if (t >= BEATS.scan && t < BEATS.scan + 0.5) return 1 - seg(t, BEATS.scan + 0.3, BEATS.scan + 0.5)
  let lo = 0
  let hi = GLITCHES.length - 1
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1
    if (GLITCHES[m][0] <= t) lo = m
    else hi = m - 1
  }
  const [s, len] = GLITCHES[lo]
  return t >= s && t < s + len ? 1 : 0
}

export const COPY_LH = 1.45

export function layout(W: number, H: number, copyLen = 60) {
  const v: "wide" | "tall" = W / H < 0.9 ? "tall" : "wide"
  const P = PLATES[v]
  const s = Math.max(W / P.w, H / P.h) * OVERSCAN
  const pw = P.w * s
  const ph = P.h * s
  const px = (W - pw) / 2
  const py = (H - ph) * P.fy
  const r = (b: Box): Box => ({ x: px + b.x * pw, y: py + b.y * ph, w: b.w * pw, h: b.h * ph })
  const face = r(P.face)
  const stack = r(P.stack)

  // Size the stack to the clearing: the biggest 404 cell that lets everything fit.
  let big = Math.max(2, Math.floor(Math.min((stack.w * 0.62) / glyphWidth(3), (stack.h * 0.34) / 7)))
  let fit
  for (; ; big--) {
    const mid = Math.max(2, Math.round(big * 0.42))
    const fs = clamp(big * 1.7, 11, 21)
    const gap = Math.max(6, Math.round(big * 1.5))
    const cw = Math.min(stack.w, fs * 0.61 * 46)
    const cpl = Math.max(12, Math.floor(cw / (fs * 0.61)))
    const lines = Math.ceil((copyLen * 1.12) / cpl)
    const btn = Math.max(34, Math.round(fs * 2.35))
    const hgt = 7 * big + gap + 7 * mid + gap * 1.1 + lines * fs * COPY_LH + gap * 1.1 + btn
    fit = { big, mid, fs, gap, lines, btn, hgt, cw }
    if ((hgt <= stack.h && glyphWidth(SUB.length) * mid <= stack.w) || big <= 2) break
  }
  const { mid, fs, gap, lines, btn, cw } = fit
  big = fit.big
  const small = Math.max(2, Math.round(big * 0.27))
  const x = Math.round(stack.x)
  let y = Math.round(stack.y)
  const bigBox = { x, y, w: glyphWidth(3) * big, h: 7 * big }
  y += bigBox.h + gap
  const subBox = { x, y, w: glyphWidth(SUB.length) * mid, h: 7 * mid }
  y += subBox.h + Math.round(gap * 1.1)
  const copyBox = { x, y, w: Math.floor(cw), h: Math.ceil(lines * fs * COPY_LH) }
  y += copyBox.h + Math.round(gap * 1.1)
  const linkBox = { x, y, w: 0, h: btn }
  const wordBox = {
    x,
    y: Math.round(py + P.small.y * ph),
    w: (WORD.length * 6 + 5) * small,
    h: 7 * small,
  }
  return {
    v,
    W,
    H,
    plate: { x: px, y: py, w: pw, h: ph },
    face,
    stack,
    skyLine: P.sky,
    ring: { x: face.x + P.ring.x * face.w, y: face.y + P.ring.y * face.h, rx: face.w * 0.095, ry: face.w * 0.095 * 0.36 },
    big,
    mid,
    small,
    fs,
    bigBox,
    subBox,
    copyBox,
    linkBox,
    wordBox,
    travel: { x: TRAVEL * pw, y: TRAVEL * 0.5 * ph },
  }
}
export type Layout = ReturnType<typeof layout>

/** Stars that twinkle, in plate fractions, kept above the cloud line. */
export function stars(n: number, skyLine: number, seed = 7) {
  const r = rng(seed)
  return Array.from({ length: n }, () => {
    const big = r() < 0.16
    return {
      x: r(),
      y: r() * skyLine,
      size: big ? 2.2 + r() * 1.2 : 1.1 + r() * 0.9,
      flare: big && r() < 0.6,
      dur: 2.2 + r() * 4.2,
      delay: -r() * 6,
      lo: 0.15 + r() * 0.25,
      hue: r() < 0.3 ? "#cfe0ff" : r() < 0.5 ? "#fff3dc" : "#ffffff",
    }
  })
}
// #endregion

const INK = "#eaf2ff"
const NIGHT = "#05070d"

const CSS =
  ".pm4-root{position:relative;overflow:hidden;width:100%;isolation:isolate;font-family:ui-sans-serif,system-ui,sans-serif}" +
  ".pm4-layer{position:absolute;left:0;top:0;will-change:transform}" +
  ".pm4-img{position:absolute;display:block;max-width:none;user-select:none;pointer-events:none;opacity:0;transition:opacity .9s ease}" +
  ".pm4-img[data-on]{opacity:1}" +
  ".pm4-star{position:absolute;border-radius:50%;transform:translate(-50%,-50%);animation:pm4-tw var(--d) ease-in-out var(--dl) infinite alternate}" +
  ".pm4-flare::before,.pm4-flare::after{content:'';position:absolute;left:50%;top:50%;background:linear-gradient(90deg,transparent,currentColor,transparent);opacity:.7}" +
  ".pm4-flare::before{width:900%;height:1px;transform:translate(-50%,-50%)}" +
  ".pm4-flare::after{width:1px;height:900%;transform:translate(-50%,-50%);background:linear-gradient(180deg,transparent,currentColor,transparent)}" +
  "@keyframes pm4-tw{from{opacity:var(--lo)}to{opacity:1}}" +
  ".pm4-shoot{position:absolute;height:1.5px;border-radius:2px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(235,244,255,.95));opacity:0;transform-origin:100% 50%;animation:pm4-shoot var(--d) linear var(--dl) infinite}" +
  "@keyframes pm4-shoot{0%{opacity:0;transform:rotate(var(--rot)) translateX(0) scaleX(.3)}1.5%{opacity:1}7%{opacity:0;transform:rotate(var(--rot)) translateX(var(--run)) scaleX(1)}100%{opacity:0;transform:rotate(var(--rot)) translateX(var(--run)) scaleX(1)}}" +
  ".pm4-root[data-still] .pm4-star,.pm4-root[data-still] .pm4-shoot{animation:none}" +
  ".pm4-root[data-still] .pm4-shoot{display:none}" +
  ".pm4-root[data-paused] .pm4-star,.pm4-root[data-paused] .pm4-shoot{animation-play-state:paused}" +
  ".pm4-face{position:absolute;overflow:hidden;-webkit-backdrop-filter:blur(7px) saturate(1.25) brightness(1.08);backdrop-filter:blur(7px) saturate(1.25) brightness(1.08);" +
  "background:linear-gradient(172deg,rgba(205,220,255,.16),rgba(70,86,128,.16) 45%,rgba(12,18,34,.44));box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 1px 0 0 rgba(255,255,255,.35),inset -1px 0 0 rgba(255,255,255,.18)}" +
  ".pm4-side{position:absolute;-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);background:linear-gradient(176deg,rgba(255,150,215,.42),rgba(255,214,140,.3) 16%,rgba(150,255,205,.3) 32%,rgba(130,205,255,.36) 50%,rgba(176,140,255,.26) 68%,rgba(20,26,44,.4))}" +
  ".pm4-streak{position:absolute;height:1px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(225,236,255,.55));transform-origin:0 50%;pointer-events:none}" +
  ".pm4-iris{position:absolute;pointer-events:none;mix-blend-mode:screen;" +
  "background:conic-gradient(from var(--pm4-a,0deg),#ff7ad9,#ffd37a,#8affc1,#79d8ff,#ae88ff,#ff7ad9);" +
  "-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}" +
  ".pm4-smear{position:absolute;pointer-events:none;mix-blend-mode:screen;filter:blur(10px);border-radius:50%}" +
  ".pm4-scan{position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(180deg,rgba(255,255,255,.05) 0 1px,transparent 1px 3px)}" +
  ".pm4-sweep{position:absolute;left:0;right:0;height:22%;pointer-events:none;background:linear-gradient(180deg,transparent,rgba(220,235,255,.10),transparent)}" +
  ".pm4-pix{position:absolute;overflow:visible;max-width:none;filter:drop-shadow(0 0 5px rgba(170,210,255,.7))}" +
  ".pm4-copy{position:absolute;margin:0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.01em;text-wrap:pretty;text-shadow:0 1px 10px rgba(5,8,20,.95),0 0 3px rgba(5,8,20,.9)}" +
  ".pm4-link{position:absolute;display:inline-flex;align-items:center;gap:.6em;white-space:nowrap;text-decoration:none;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-weight:600;letter-spacing:.02em;" +
  "border:1px solid rgba(235,244,255,.62);background:rgba(10,16,32,.42);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);transition:background .25s ease,border-color .25s ease,box-shadow .25s ease}" +
  ".pm4-link:hover{background:rgba(235,244,255,.16);border-color:#fff;box-shadow:0 0 18px rgba(160,205,255,.35)}" +
  ".pm4-link:focus-visible{outline:2px solid #9fd0ff;outline-offset:3px}" +
  ".pm4-link span{transition:transform .25s ease}" +
  ".pm4-link:hover span{transform:translateX(-3px)}" +
  ".pm4-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
  "@media (prefers-reduced-motion: reduce){.pm4-link,.pm4-link span,.pm4-img{transition:none}}"

export type PrismMonolith404Props = {
  /** Height of the scene. Any CSS length; it must be definite once installed. */
  height?: CSSProperties["height"]
  /** Where the way home goes. */
  homeHref?: string
  /** The line of copy under "Not Found". */
  message?: string
  /** The label of the way home. */
  linkLabel?: string
  className?: string
}

const BIG_PATHS = glyphPaths(BIG)
const SUB_PATHS = glyphPaths(SUB)
const WORD_PATHS = glyphPaths(WORD)

export default function PrismMonolith404({
  height = "100svh",
  homeHref = "/",
  message = "This page drifted off the edge of the map. The trail home is still lit.",
  linkLabel = "Back home",
  className,
}: PrismMonolith404Props) {
  const rootRef = useRef(null as HTMLDivElement | null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "")
  const L = useMemo(() => (size ? layout(size.w, size.h, message.length) : null), [size, message.length])
  const starList = useMemo(() => (L ? stars(L.v === "tall" ? 70 : 90, L.skyLine) : []), [L?.v, L?.skyLine])

  const skyRef = useRef(null as HTMLDivElement | null)
  const cloudRef = useRef(null as HTMLDivElement | null)
  const monoRef = useRef(null as HTMLDivElement | null)
  const fgRef = useRef(null as HTMLDivElement | null)
  const canvasRef = useRef(null as HTMLCanvasElement | null)
  const wordRefs = useRef<(SVGPathElement | null)[]>([])
  const subRefs = useRef<(SVGPathElement | null)[]>([])
  const cursorRef = useRef(null as SVGRectElement | null)
  const bigRef = useRef(null as SVGSVGElement | null)
  const sliceRefs = useRef<(SVGGElement | null)[]>([])
  const ghostRefs = useRef<(SVGGElement | null)[]>([])
  const scanClipRef = useRef(null as SVGRectElement | null)
  const wholeRef = useRef(null as SVGGElement | null)
  const slicesRef = useRef(null as SVGGElement | null)
  const copyRef = useRef(null as HTMLParagraphElement | null)
  const linkRef = useRef(null as HTMLAnchorElement | null)
  const faceFxRef = useRef(null as HTMLDivElement | null)
  const sweepRef = useRef(null as HTMLDivElement | null)
  const smearRefs = useRef<(HTMLDivElement | null)[]>([])
  const clock = useRef(null as Animation | null)
  const reduced = useRef(false)
  const live = useRef({ tx: 0, ty: 0, px: 0, py: 0, hover: false })
  const [loaded, setLoaded] = useState<Record<string, boolean>>({})

  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      const w = Math.round(r.width)
      const h = Math.round(r.height)
      setSize((s) => (s && s.w === w && s.h === h ? s : w > 0 && h > 0 ? { w, h } : s))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // ---- one frame of the screen
  const drawRef = useRef<() => void>(() => {})
  drawRef.current = () => {
    if (!L) return
    const a = clock.current
    const t = reduced.current ? 1e4 : a ? Number(a.currentTime || 0) / 1000 : 0
    const lv = live.current
    const tr = L.travel
    const move = (el: HTMLDivElement | null, d: number) => {
      if (el) el.style.transform = "translate3d(" + (-lv.px * d * tr.x).toFixed(2) + "px," + (-lv.py * d * tr.y).toFixed(2) + "px,0)"
    }
    move(skyRef.current, DEPTH.sky)
    move(cloudRef.current, DEPTH.clouds)
    move(monoRef.current, DEPTH.mono)
    move(fgRef.current, DEPTH.fg)

    const tt = reduced.current ? 0 : t
    const root = rootRef.current
    if (root) root.style.setProperty("--pm4-a", ((tt * 18) % 360).toFixed(1) + "deg")

    // power-on
    const power = easeOut(seg(t, BEATS.power, BEATS.power + 0.9))
    if (faceFxRef.current) faceFxRef.current.style.opacity = String(power)
    if (sweepRef.current) {
      const p = (tt * 0.11) % 1
      sweepRef.current.style.top = (p * 140 - 30).toFixed(2) + "%"
    }
    smearRefs.current.forEach((el, i) => {
      if (!el) return
      const k = i === 0 ? 1 : -1
      el.style.transform = "translate3d(" + (Math.sin(tt * 0.21 + i * 2) * 14 * k).toFixed(2) + "px," + (Math.cos(tt * 0.17 + i) * 10).toFixed(2) + "px,0)"
      el.style.opacity = String((0.55 + 0.25 * Math.sin(tt * 0.3 + i * 1.7)) * power)
    })

    // "no route" types in; the cursor follows it, then blinks
    const nWord = Math.floor((t - BEATS.word) / WORD_RATE) + 1
    wordRefs.current.forEach((el, i) => el && (el.style.opacity = i < nWord ? "1" : "0"))
    if (cursorRef.current) {
      const typed = clamp(nWord, 0, WORD.length)
      const on = t >= BEATS.word - 0.2 && (t < BEATS.word + WORD.length * WORD_RATE ? true : Math.floor(tt * 1.6) % 2 === 0)
      cursorRef.current.setAttribute("x", String(typed * 6))
      cursorRef.current.style.opacity = on || reduced.current ? "1" : "0"
    }

    // the 404 scans in top to bottom, then glitches now and then
    const scan = seg(t, BEATS.scan, BEATS.scan + 0.42)
    if (scanClipRef.current) scanClipRef.current.setAttribute("height", (scan * 7.6).toFixed(3))
    const g = reduced.current ? 0 : glitchAt(t)
    const jit = rng(Math.floor(t * 30) + 11)
    // at rest the 404 is one unclipped copy; only a glitch splits it into slices
    if (wholeRef.current) wholeRef.current.style.opacity = g ? "0" : "1"
    if (slicesRef.current) slicesRef.current.style.opacity = g ? "1" : "0"
    sliceRefs.current.forEach((el) => {
      if (!el) return
      const dx = g ? (jit() - 0.5) * 2.4 * g : 0
      el.setAttribute("transform", "translate(" + dx.toFixed(2) + " 0)")
    })
    ghostRefs.current.forEach((el, i) => {
      if (!el) return
      el.style.opacity = g ? String(0.75 * g) : "0"
      el.setAttribute("transform", "translate(" + ((i ? 0.5 : -0.5) * (1 + jit()) * g).toFixed(2) + " 0)")
    })

    // "Not Found", the copy and the way home
    const nSub = Math.floor((t - BEATS.sub) / SUB_RATE) + 1
    subRefs.current.forEach((el, i) => el && (el.style.opacity = i < nSub ? "1" : "0"))
    const rise = (el: HTMLElement | null, at: number) => {
      if (!el) return
      const p = easeOut(seg(t, at, at + 0.6))
      el.style.opacity = String(p)
      el.style.transform = "translate3d(0," + ((1 - p) * 8).toFixed(2) + "px,0)"
    }
    rise(copyRef.current, BEATS.copy)
    rise(linkRef.current, BEATS.link)

    drawMoire(canvasRef.current, L, tt, power)
  }

  // ---- clock, visibility, reduced motion, pointer easing
  useEffect(() => {
    const el = rootRef.current
    if (!el || !L) return
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    reduced.current = mq.matches
    el.toggleAttribute("data-still", reduced.current)
    if (!clock.current) {
      const a = el.animate([], { duration: 1e9, id: "prism-monolith-404-clock" })
      a.pause()
      a.currentTime = 0
      clock.current = a
    }
    const a = clock.current
    let raf = 0
    let visible = false
    const tick = () => {
      raf = 0
      const lv = live.current
      const idle = Number(a.currentTime || 0) / 1000
      const sway = lv.hover ? 0 : 1
      lv.px = lerp(lv.px, lv.tx + sway * Math.sin(idle * 0.23) * 0.18, 0.06)
      lv.py = lerp(lv.py, lv.ty + sway * Math.cos(idle * 0.19) * 0.14, 0.06)
      drawRef.current()
      if (visible && !reduced.current && !document.hidden) raf = requestAnimationFrame(tick)
    }
    const run = () => {
      el.toggleAttribute("data-still", reduced.current)
      if (reduced.current) {
        a.pause()
        live.current.px = live.current.py = 0
        drawRef.current()
        return
      }
      const on = visible && !document.hidden
      el.toggleAttribute("data-paused", !on)
      if (on) {
        if (a.playState !== "running") a.play()
        if (!raf) raf = requestAnimationFrame(tick)
      } else {
        a.pause()
        if (raf) cancelAnimationFrame(raf)
        raf = 0
      }
    }
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting)
      run()
    })
    io.observe(el)
    const onVis = () => run()
    const onMq = () => {
      reduced.current = mq.matches
      run()
    }
    document.addEventListener("visibilitychange", onVis)
    mq.addEventListener("change", onMq)
    drawRef.current()
    return () => {
      io.disconnect()
      document.removeEventListener("visibilitychange", onVis)
      mq.removeEventListener("change", onMq)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [L])

  useEffect(() => () => clock.current?.cancel(), [])

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || !size) return
    const r = e.currentTarget.getBoundingClientRect()
    live.current.tx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1)
    live.current.ty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1)
    live.current.hover = true
  }
  const onLeave = () => {
    live.current.tx = 0
    live.current.ty = 0
    live.current.hover = false
  }

  const vars = {
    "--pm4-ink": INK,
    "--pm4-night": NIGHT,
    background: "var(--pm4-night)",
    color: "var(--pm4-ink)",
  } as CSSProperties

  const img = (name: string, p: Layout["plate"]) => {
    const key = name + "-" + (L ? L.v : "")
    return (
      <img
        key={key}
        src={SITE + key + ".webp"}
        alt=""
        draggable={false}
        decoding="async"
        onLoad={() => setLoaded((s) => ({ ...s, [key]: true }))}
        data-on={loaded[key] ? "" : undefined}
        className="pm4-img"
        style={{ left: p.x, top: p.y, width: p.w, height: p.h, maxWidth: "none" }}
      />
    )
  }

  const titleId = uid + "t"
  return (
    <section
      ref={rootRef}
      className={"pm4-root" + (className ? " " + className : "")}
      style={{ ...vars, height }}
      aria-labelledby={titleId}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <style>{CSS}</style>
      <h1 id={titleId} className="pm4-sr">
        404, page not found
      </h1>
      {L && (
        <>
          {/* sky and stars */}
          <div ref={skyRef} className="pm4-layer" style={{ width: L.W, height: L.H }} aria-hidden="true">
            {img("sky", L.plate)}
            <div style={{ position: "absolute", left: L.plate.x, top: L.plate.y, width: L.plate.w, height: L.plate.h }}>
              {starList.map((s, i) => (
                <i
                  key={i}
                  className={"pm4-star" + (s.flare ? " pm4-flare" : "")}
                  style={
                    {
                      left: (s.x * 100).toFixed(3) + "%",
                      top: (s.y * 100).toFixed(3) + "%",
                      width: s.size,
                      height: s.size,
                      background: s.hue,
                      color: s.hue,
                      boxShadow: "0 0 " + (s.size * 2.5).toFixed(1) + "px " + s.hue,
                      "--d": s.dur.toFixed(2) + "s",
                      "--dl": s.delay.toFixed(2) + "s",
                      "--lo": s.lo.toFixed(2),
                    } as CSSProperties
                  }
                />
              ))}
              {[
                { x: 0.86, y: 0.07, w: 0.1, rot: 152, run: -0.34, d: 13, dl: 2.5 },
                { x: 0.42, y: 0.04, w: 0.08, rot: 148, run: -0.3, d: 19, dl: 9 },
              ].map((m, i) => (
                <i
                  key={"m" + i}
                  className="pm4-shoot"
                  style={
                    {
                      left: (m.x * 100).toFixed(2) + "%",
                      top: (m.y * 100).toFixed(2) + "%",
                      width: m.w * L.plate.w,
                      "--rot": m.rot + "deg",
                      "--run": (m.run * L.plate.w).toFixed(1) + "px",
                      "--d": m.d + "s",
                      "--dl": m.dl + "s",
                    } as CSSProperties
                  }
                />
              ))}
              {[
                { x: 0.3, y: 0.62, w: 0.07, rot: -28 },
                { x: 0.6, y: 0.5, w: 0.055, rot: -32 },
              ].map((m, i) => (
                <i
                  key={"st" + i}
                  className="pm4-streak"
                  style={{ left: (m.x * 100).toFixed(2) + "%", top: (m.y * L.skyLine * 100).toFixed(2) + "%", width: m.w * L.plate.w, transform: "rotate(" + m.rot + "deg)" }}
                />
              ))}
            </div>
          </div>

          {/* cloud bank */}
          <div ref={cloudRef} className="pm4-layer" style={{ width: L.W, height: L.H }} aria-hidden="true">
            {img("clouds", L.plate)}
          </div>

          {/* the monolith: glass, moiré, pixel type, the way home */}
          <div ref={monoRef} className="pm4-layer" style={{ width: L.W, height: L.H }}>
            <Monolith
              L={L}
              canvasRef={canvasRef}
              faceFxRef={faceFxRef}
              sweepRef={sweepRef}
              smearRefs={smearRefs}
            />
            <svg
              className="pm4-pix"
              aria-hidden="true"
              width={L.wordBox.w}
              height={L.wordBox.h}
              viewBox={"0 0 " + (WORD.length * 6 + 5) + " 7"}
              shapeRendering="crispEdges"
              style={{ left: L.wordBox.x, top: L.wordBox.y, maxWidth: "none", opacity: 0.88 }}
              data-pm4="word"
            >
              {WORD_PATHS.map((d, i) => (
                <path key={i} ref={(n) => void (wordRefs.current[i] = n)} d={d} fill="currentColor" style={{ opacity: 0 }} />
              ))}
              <rect ref={cursorRef} x={0} y={0} width={4} height={7} fill="currentColor" style={{ opacity: 0 }} />
            </svg>
            <svg
              ref={bigRef}
              className="pm4-pix"
              aria-hidden="true"
              width={L.bigBox.w}
              height={L.bigBox.h}
              viewBox={"0 0 " + glyphWidth(3) + " 7"}
              shapeRendering="crispEdges"
              style={{ left: L.bigBox.x, top: L.bigBox.y, maxWidth: "none" }}
              data-pm4="big"
            >
              <defs>
                <clipPath id={uid + "scan"}>
                  <rect ref={scanClipRef} x={-4} y={0} width={glyphWidth(3) + 8} height={0} />
                </clipPath>
                {[0, 1, 2].map((k) => (
                  <clipPath key={k} id={uid + "s" + k}>
                    <rect x={-4} y={[-1, 2, 5][k]} width={glyphWidth(3) + 8} height={[3, 3, 3][k]} />
                  </clipPath>
                ))}
              </defs>
              <g clipPath={"url(#" + uid + "scan)"}>
                {["#ff5fa8", "#5fe1ff"].map((c, i) => (
                  <g key={c} ref={(n) => void (ghostRefs.current[i] = n)} style={{ opacity: 0, mixBlendMode: "screen" }}>
                    {BIG_PATHS.map((d, k) => (
                      <path key={k} d={d} fill={c} />
                    ))}
                  </g>
                ))}
                <g ref={wholeRef}>
                  {BIG_PATHS.map((d, j) => (
                    <path key={j} d={d} fill="currentColor" />
                  ))}
                </g>
                <g ref={slicesRef} style={{ opacity: 0 }}>
                  {[0, 1, 2].map((k) => (
                    <g key={k} clipPath={"url(#" + uid + "s" + k + ")"}>
                      <g ref={(n) => void (sliceRefs.current[k] = n)}>
                        {BIG_PATHS.map((d, j) => (
                          <path key={j} d={d} fill="currentColor" />
                        ))}
                      </g>
                    </g>
                  ))}
                </g>
              </g>
            </svg>
            <svg
              className="pm4-pix"
              aria-hidden="true"
              width={L.subBox.w}
              height={L.subBox.h}
              viewBox={"0 0 " + glyphWidth(SUB.length) + " 7"}
              shapeRendering="crispEdges"
              style={{ left: L.subBox.x, top: L.subBox.y, maxWidth: "none" }}
              data-pm4="sub"
            >
              {SUB_PATHS.map((d, i) => (
                <path key={i} ref={(n) => void (subRefs.current[i] = n)} d={d} fill="currentColor" style={{ opacity: 0 }} />
              ))}
            </svg>
            <p
              ref={copyRef}
              className="pm4-copy"
              style={{
                left: L.copyBox.x,
                top: L.copyBox.y,
                width: L.copyBox.w,
                fontSize: L.fs,
                lineHeight: COPY_LH,
                color: "#eef4ff",
                opacity: 0,
              }}
            >
              {message}
            </p>
            <a
              ref={linkRef}
              href={homeHref}
              className="pm4-link"
              style={{
                left: L.linkBox.x,
                top: L.linkBox.y,
                height: L.linkBox.h,
                padding: "0 " + Math.round(L.fs * 1.1) + "px",
                fontSize: L.fs,
                color: "var(--pm4-ink)",
                borderRadius: 2,
                opacity: 0,
              }}
            >
              <span aria-hidden="true">&larr;</span>
              {linkLabel}
            </a>
          </div>

          {/* trees and the slope in front */}
          <div ref={fgRef} className="pm4-layer" style={{ width: L.W, height: L.H, pointerEvents: "none" }} aria-hidden="true">
            {img("fg", L.plate)}
          </div>
        </>
      )}
    </section>
  )
}

function Monolith({
  L,
  canvasRef,
  faceFxRef,
  sweepRef,
  smearRefs,
}: {
  L: Layout
  canvasRef: RefObject<HTMLCanvasElement>
  faceFxRef: RefObject<HTMLDivElement>
  sweepRef: RefObject<HTMLDivElement>
  smearRefs: MutableRefObject<(HTMLDivElement | null)[]>
}) {
  const f = L.face
  const side = Math.max(8, f.w * 0.07)
  const lift = f.h * 0.022
  const dpr = typeof window === "undefined" ? 1 : Math.min(1.5, window.devicePixelRatio || 1)
  const cw = Math.round(f.w * dpr)
  const ch = Math.round(f.h * dpr)
  return (
    <>
      {/* the thickness of the slab, catching the light on its right */}
      <div
        className="pm4-side"
        aria-hidden="true"
        style={{
          left: f.x + f.w - 1,
          top: f.y - lift,
          width: side,
          height: f.h + lift,
          clipPath: "polygon(0 " + lift + "px,100% 0,100% 100%,0 100%)",
        }}
      />
      <div
        className="pm4-iris"
        aria-hidden="true"
        style={{
          left: f.x + f.w - 1,
          top: f.y - lift,
          width: side,
          height: f.h + lift,
          padding: 1.5,
          opacity: 0.6,
          clipPath: "polygon(0 " + lift + "px,100% 0,100% 100%,0 100%)",
        }}
      />
      <div className="pm4-face" data-pm4="face" style={{ left: f.x, top: f.y, width: f.w, height: f.h }} aria-hidden="true">
        <div ref={faceFxRef} style={{ position: "absolute", inset: 0, opacity: 0 }}>
          <canvas
            ref={canvasRef}
            width={cw}
            height={ch}
            style={{ position: "absolute", left: 0, top: 0, width: f.w, height: f.h, maxWidth: "none" }}
          />
          <div
            ref={(n) => void (smearRefs.current[0] = n)}
            className="pm4-smear"
            style={{
              left: -f.w * 0.04,
              top: f.h * 0.18,
              width: f.w * 0.16,
              height: f.h * 0.5,
              background: "linear-gradient(160deg,rgba(255,120,210,.0),rgba(255,140,200,.45),rgba(120,220,255,.5),rgba(160,255,190,.35),rgba(0,0,0,0))",
            }}
          />
          <div
            ref={(n) => void (smearRefs.current[1] = n)}
            className="pm4-smear"
            style={{
              left: f.w * 0.52,
              top: -f.h * 0.06,
              width: f.w * 0.42,
              height: f.h * 0.14,
              background: "linear-gradient(90deg,rgba(0,0,0,0),rgba(255,210,120,.42),rgba(150,255,200,.38),rgba(120,200,255,.42),rgba(200,140,255,.32),rgba(0,0,0,0))",
            }}
          />
          <div className="pm4-scan" />
          <div ref={sweepRef} className="pm4-sweep" />
        </div>
      </div>
      {/* iridescent refraction along the edges, sharp and blurred */}
      <div className="pm4-iris" aria-hidden="true" style={{ left: f.x - 1, top: f.y - 1, width: f.w + 2, height: f.h + 2, padding: 2.5, opacity: 0.9 }} />
      <div
        className="pm4-iris"
        aria-hidden="true"
        style={{ left: f.x - 5, top: f.y - 5, width: f.w + 10, height: f.h + 10, padding: 10, opacity: 0.45, filter: "blur(5px)" }}
      />
    </>
  )
}

/** Two families of scanlines beating into moiré, bent by a slow ripple. */
function drawMoire(cv: HTMLCanvasElement | null, L: Layout, t: number, power: number) {
  if (!cv) return
  const ctx = cv.getContext("2d")
  if (!ctx) return
  const fw = L.face.w
  const fh = L.face.h
  const k = cv.width / fw
  ctx.setTransform(k, 0, 0, k, 0, 0)
  ctx.clearRect(0, 0, fw, fh)
  if (power <= 0) return
  const u = fw / 400 // scale unit
  // the ripple wanders a little around the ring; the ring stays inside L.ring
  const cx = L.ring.x - L.face.x + fw * 0.012 * Math.sin(t * 0.13)
  const cy = L.ring.y - L.face.y + fh * 0.01 * Math.cos(t * 0.11)
  const R = fw * 0.28
  const amp = 6 * u
  const ripple = (x: number, y: number) => {
    const dx = x - cx
    const dy = (y - cy) * 1.9
    const r = Math.sqrt(dx * dx + dy * dy)
    return amp * Math.sin(r / (7 * u) - t * 1.6) * Math.exp(-r / R)
  }
  const step = Math.max(2.4, 3.1 * u)
  const seg = Math.max(5, 7 * u)
  ctx.lineWidth = Math.max(0.8, 0.95 * u)
  // family A: near-horizontal waves
  ctx.strokeStyle = "rgba(230,240,255," + (0.26 * power).toFixed(3) + ")"
  ctx.beginPath()
  for (let y0 = -step * 4; y0 < fh + step * 4; y0 += step) {
    for (let x = 0; x <= fw + seg; x += seg) {
      const y = y0 + 2.6 * u * Math.sin(x / (55 * u) + y0 / (40 * u) + t * 0.5) + ripple(x, y0)
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
  }
  ctx.stroke()
  // family B: slightly tilted, slightly wider pitch; the beat between them is the moiré
  ctx.strokeStyle = "rgba(205,224,255," + (0.2 * power).toFixed(3) + ")"
  ctx.beginPath()
  const stepB = step * 1.075
  for (let y0 = -fh * 0.2; y0 < fh * 1.1; y0 += stepB) {
    for (let x = 0; x <= fw + seg; x += seg) {
      const y = y0 + x * 0.045 + 3.2 * u * Math.sin(x / (90 * u) - t * 0.35) + ripple(x, y0) * 0.6
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
  }
  ctx.stroke()
  // the caustic ring the ripple throws
  const rr = fw * (0.08 + 0.01 * Math.sin(t * 0.9))
  if (typeof ctx.createConicGradient === "function") {
    const cg = ctx.createConicGradient(t * 0.4, cx, cy)
    const hues = ["#ff7ad9", "#ffd37a", "#8affc1", "#79d8ff", "#ae88ff", "#ff7ad9"]
    hues.forEach((c, i) => cg.addColorStop(i / (hues.length - 1), c))
    ctx.strokeStyle = cg
  } else ctx.strokeStyle = "rgba(160,220,255,.8)"
  ctx.globalAlpha = 0.6 * power
  ctx.lineWidth = Math.max(1.5, 3.2 * u)
  ctx.shadowColor = "rgba(150,210,255,.8)"
  ctx.shadowBlur = 8 * u
  ctx.beginPath()
  ctx.ellipse(cx, cy, rr, rr * 0.36, -0.08, 0, Math.PI * 2)
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.globalAlpha = 1
}
