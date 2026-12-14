"use client"

/**
 * Bubble Wire: a news template for Kedhareswer's newsroom. Everything on the page is drawn in code: two glossy
 * anchors (Folio, a green newspaper, and Ping, a blue broadcast triangle), a bitmap face for the headlines, a pixel
 * speech bubble and a globe built with d3-geo. A preloader starts as a flat sticker of the anchors in a pixel bubble;
 * the bubble's cloud grows into the hero field, its outline flies apart into the headline's pixels and the anchors
 * gain their gloss on the way to their seat. The same pair then travels from section to section.
 */
import * as React from "react"
import { gsap } from "gsap"
import { geoArea, geoDistance, geoGraticule10, geoOrthographic, geoPath } from "d3-geo"
import PixelHeadline, { layoutPixels } from "@/components/ui/pixel-headline"

const useIso = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

function prefersReduced(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

// #region bw-logic
/* Pure helpers: no React, no DOM. Lifted out and run by tests. */
export type Cell = [number, number]
export type BoldLine = { w: number; h: number; cells: Cell[]; glyphs: { x: number; w: number; cells: Cell[] }[] }
export type LayoutFn = (text: string) => { width: number; height: number; glyphs: { x: number; w: number; cells: number[][] }[] }

/** Rows of the bold face: row 0 is the bracket's top overhang, capitals sit on rows 1 to 7, descenders on 8, the bracket ends on 9. */
export const BOLD_ROWS = 10

/**
 * Sets a line in the bold bitmap face: each lit pixel of the base face is smeared one cell right (the classic bitmap
 * bold), with one blank column between glyphs. `[` and `]` are drawn here, taller than the capitals.
 */
export function layoutBold(text: string, layout: LayoutFn): BoldLine {
  const glyphs: { x: number; w: number; cells: Cell[] }[] = []
  let x = 0
  for (const ch of text) {
    if (ch === " ") {
      x += 4
      continue
    }
    let cells: Cell[] = []
    let w = 0
    if (ch === "[" || ch === "]") {
      w = 3
      for (let y = 0; y < BOLD_ROWS; y++) cells.push([0, y], [1, y])
      cells.push([2, 0], [2, BOLD_ROWS - 1])
      if (ch === "]") cells = cells.map(([cx, cy]) => [2 - cx, cy] as Cell)
    } else {
      const g = layout(ch).glyphs[0]
      if (!g) {
        x += 4
        continue
      }
      const seen: { [k: string]: 1 } = {}
      for (const [cx, cy] of g.cells) {
        for (const dx of [0, 1]) {
          const k = cx + dx + "," + cy
          if (seen[k]) continue
          seen[k] = 1
          cells.push([cx + dx, cy + 1])
        }
      }
      w = g.w + 1
    }
    glyphs.push({ x, w, cells: cells.map(([cx, cy]) => [cx + x, cy] as Cell) })
    x += w + 1
  }
  const all: Cell[] = []
  for (const g of glyphs) for (const c of g.cells) all.push(c)
  return { w: Math.max(1, x - 1), h: BOLD_ROWS, cells: all, glyphs }
}

/** One SVG path for a set of cells, each a 1 by 1 square. */
export function cellsPath(cells: Cell[]): string {
  let d = ""
  for (const [x, y] of cells) d += "M" + x + " " + y + "h1v1h-1z"
  return d
}

/**
 * The pixel speech bubble's outline, one cell thick, on a grid cols by rows: corners step in two cells, and a tail
 * hangs under the bottom edge at column `tail` (leaning right), `tailRows` deep.
 */
export function bubbleCells(cols: number, rows: number, tail: number, tailRows = 4): Cell[] {
  const out: Cell[] = []
  const c = Math.max(8, Math.round(cols))
  const r = Math.max(8, Math.round(rows))
  for (let x = 3; x <= c - 4; x++) out.push([x, 0])
  for (let y = 3; y <= r - 4; y++) out.push([c - 1, y])
  for (let x = c - 4; x >= 3; x--) if (x < tail || x > tail + 3) out.push([x, r - 1])
  for (let y = r - 4; y >= 3; y--) out.push([0, y])
  // stepped corners
  out.push([1, 2], [2, 1], [c - 3, 1], [c - 2, 2], [c - 2, r - 3], [c - 3, r - 2], [1, r - 3], [2, r - 2])
  // the tail: two walls that meet at a point down and to the right
  for (let i = 0; i < tailRows; i++) {
    out.push([tail + Math.min(i, 2), r - 1 + i])
    out.push([tail + 3 + Math.floor(i / 2), r - 1 + i])
  }
  return out
}

/** The interior fill of the same bubble as three rectangles (x, y, w, h), so the stepped corners stay stepped. */
export function bubbleFill(cols: number, rows: number): number[][] {
  const c = Math.max(8, Math.round(cols))
  const r = Math.max(8, Math.round(rows))
  return [[1, 3, c - 2, r - 6], [2, 2, c - 4, r - 4], [3, 1, c - 6, r - 2]]
}

/**
 * Pairs every target cell with a source cell for the hand-off: both sets are walked by angle around their own centre,
 * so the bubble's outline unrolls into the headline without crossing paths more than it must.
 */
export function angleMap(sources: Cell[], targets: Cell[]): number[] {
  if (!sources.length) return targets.map(() => -1)
  const centre = (cs: Cell[]) => {
    let x = 0
    let y = 0
    for (const [cx, cy] of cs) {
      x += cx
      y += cy
    }
    return [x / cs.length, y / cs.length]
  }
  const [sx, sy] = centre(sources)
  const [tx, ty] = centre(targets.length ? targets : sources)
  const sa = sources.map((c, i) => [Math.atan2(c[1] - sy, c[0] - sx), i]).sort((a, b) => a[0] - b[0])
  const ta = targets.map((c, i) => [Math.atan2(c[1] - ty, c[0] - tx), i]).sort((a, b) => a[0] - b[0])
  const out: number[] = new Array(targets.length).fill(-1)
  ta.forEach(([, ti], k) => {
    out[ti] = sa[Math.min(sa.length - 1, Math.floor((k * sa.length) / ta.length))][1]
  })
  return out
}

/** Keeps only what the bitmap face can draw, collapses spaces and caps the length. */
export function sanitizePitch(raw: string, can: (ch: string) => boolean, max = 22): string {
  let s = ""
  for (const ch of raw) {
    if (ch === " " || can(ch)) s += ch
  }
  return s.replace(/\s+/g, " ").replace(/^\s+/, "").slice(0, max)
}

/** Breaks a pitch into at most two lines at a space, as evenly as it can. */
export function wrapPitch(text: string, maxLine = 12): string[] {
  const t = text.trim()
  if (t.length <= maxLine) return [t]
  let best = -1
  for (let i = 0; i < t.length; i++) {
    if (t[i] !== " ") continue
    if (best < 0 || Math.abs(i - t.length / 2) < Math.abs(best - t.length / 2)) best = i
  }
  if (best < 0) return [t.slice(0, maxLine), t.slice(maxLine)]
  return [t.slice(0, best), t.slice(best + 1)]
}

/** Shortest signed turn from a to b in degrees, so a globe never spins the long way round. */
export function turnTo(a: number, b: number): number {
  let d = (b - a) % 360
  if (d > 180) d -= 360
  if (d < -180) d += 360
  return d
}

/** 7 -> "007". */
export function pad3(n: number): string {
  const v = Math.max(0, Math.min(999, Math.round(n)))
  return (v < 10 ? "00" : v < 100 ? "0" : "") + v
}

/** Next index in a ring of n. */
export function step(i: number, d: number, n: number): number {
  return (((i + d) % n) + n) % n
}
// #endregion bw-logic

const can = (ch: string) => layoutPixels(ch).glyphs.length > 0
const bold = (t: string) => layoutBold(t, layoutPixels)

/* ---------------------------------------------------------------- content */

type Pose = "idle" | "wink" | "cheer" | "read" | "gasp"
type Story = { kicker: string; head: string; dek: string; by: "Folio" | "Ping"; time: string; pose: Pose }
type Dispatch = { city: string; lat: number; lon: number; client: string; time: string; head: string }

const STORIES: Story[] = [
  { kicker: "Design", head: "Client 1 ships Project 01 in nine days", dek: "A booking flow, a type system and one very patient build. Kedhareswer walks through what got cut, and why that made it faster.", by: "Ping", time: "2 min", pose: "cheer" },
  { kicker: "Code", head: "Kedhareswer rebuilds his toolkit from scratch", dek: "Forty components, one folder each, and a test for every rule that ever broke an install. Nothing ships on trust.", by: "Folio", time: "3 min", pose: "read" },
  { kicker: "Studio", head: "Client 2 asked for a loading screen. It became the whole morning.", dek: "A preloader that turns into the page it was loading. Here it is, frame by frame, with the bits that didn't make it.", by: "Ping", time: "4 min", pose: "gasp" },
  { kicker: "Field test", head: "Client 3's launch page, tested on forty phones", dek: "What broke at 390 pixels, what broke in dark mode, and the one bug that only showed up on a cracked screen.", by: "Folio", time: "2 min", pose: "wink" },
]

const DISPATCHES: Dispatch[] = [
  { city: "Lisbon", lat: 38.7, lon: -9.1, client: "Client 1", time: "06:40", head: "Project 01 goes live in three languages before breakfast." },
  { city: "Tokyo", lat: 35.7, lon: 139.7, client: "Client 2", time: "14:05", head: "A preloader ships before the coffee does. The team asks for two more." },
  { city: "Sao Paulo", lat: -23.5, lon: -46.6, client: "Client 3", time: "03:20", head: "Forty phones, one stubborn bug, fixed by lunch." },
  { city: "New York", lat: 40.7, lon: -74, client: "Open desk", time: "Soon", head: "Nothing filed here yet. Your project could be the next dispatch." },
]

const TILT = [-4, 3, 2, -3]
const STARS = [[6, 12, 0], [14, 40, 1.2], [22, 18, 2.1], [31, 8, .6], [44, 30, 1.7], [57, 10, 2.6], [66, 26, .3], [78, 14, 1.4], [87, 36, 2.2], [93, 9, .9], [9, 62, 1.9], [90, 58, .4]]
const hashStr = (t: string) => {
  let h = 7
  for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 9973
  return h
}

const TICKER = ["Kedhareswer files three stories before 9", "Client 1: Project 01 is live", "Client 2 signs for a second round", "Weather: 100% chance of pixels", "Client 3 tests on 40 phones"]
const CHIPS = ["Cat elected mayor", "Kedhar ships it", "Rain, then pizza"]

/* Hand-drawn coastlines, [lon, lat]. Cartoon accuracy on purpose: the globe is a prop, not a map. */
const LAND: number[][][] = [
  [[-166, 66], [-140, 70], [-112, 72], [-84, 72], [-64, 60], [-55, 51], [-67, 45], [-76, 36], [-81, 26], [-90, 30], [-97, 27], [-97, 19], [-88, 15], [-80, 9], [-84, 12], [-92, 15], [-106, 22], [-113, 31], [-118, 34], [-124, 41], [-125, 49], [-134, 57], [-150, 60], [-164, 59]],
  [[-79, 9], [-62, 11], [-51, 2], [-35, -6], [-39, -16], [-41, -23], [-49, -28], [-58, -36], [-66, -46], [-69, -55], [-74, -50], [-73, -38], [-71, -19], [-77, -11], [-81, -4], [-79, 2]],
  [[-9, 37], [-9, 43], [-1, 46], [-4, 48], [3, 51], [8, 54], [5, 59], [10, 64], [20, 70], [31, 70], [44, 68], [60, 70], [80, 73], [105, 77], [130, 72], [160, 70], [178, 66], [160, 59], [143, 52], [135, 44], [128, 38], [122, 39], [121, 31], [116, 23], [108, 21], [106, 11], [100, 13], [99, 8], [95, 16], [91, 22], [86, 20], [80, 14], [77, 8], [72, 20], [67, 25], [58, 25], [59, 22], [53, 16], [44, 13], [38, 21], [34, 28], [35, 33], [36, 36], [29, 37], [26, 40], [23, 38], [20, 40], [16, 38], [12, 44], [8, 44], [3, 43], [-2, 37]],
  [[-17, 15], [-16, 22], [-10, 29], [-6, 35], [10, 37], [21, 32], [32, 31], [34, 28], [43, 12], [51, 12], [41, -2], [40, -15], [35, -24], [27, -33], [19, -35], [14, -23], [12, -12], [9, -1], [7, 4], [-4, 5], [-13, 7]],
  [[114, -22], [122, -17], [130, -12], [136, -12], [142, -11], [146, -19], [153, -26], [151, -35], [144, -39], [138, -35], [131, -31], [117, -35], [114, -28]],
  [[-56, 60], [-43, 60], [-22, 70], [-20, 78], [-35, 83], [-60, 82], [-72, 77], [-58, 70]],
  [[-6, 50], [2, 51], [0, 55], [-3, 59], [-6, 57]],
  [[130, 31], [136, 34], [141, 37], [142, 41], [141, 45], [139, 40], [133, 35]],
  [[44, -25], [48, -25], [50, -16], [49, -12], [44, -17]],
  [[95, 5], [104, -3], [114, -8], [122, -9], [112, -5], [104, 1]],
  [[109, 1], [118, 7], [119, 0], [116, -4], [110, -2]],
]

const OUT = "cubic-bezier(.23,1,.32,1)"

/* ---------------------------------------------------------------- styles */

const FONT = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'

const CSS = [
  ".bw{--bw-field:#36c8d6;--bw-ink:#0c1020;--bw-paper:#f2f6f9;--bw-card:#ffffff;--bw-soft:#a8f2f7;--bw-muted:#4a5568;--bw-line:rgba(12,16,32,.14);--bw-band:#0c1020;--bw-band-ink:#eafcff;--bw-wire:#0d1631;--bw-wire-ink:#eafcff;--bw-pink:#ff3f8e;--bw-sun:#ffd23f;--bw-pitch:#ff6fae;--bw-pitch-ink:#0c1020;--bw-btn:#0c1020;--bw-btn-ink:#ffffff;--bw-g:0;position:relative;isolation:isolate;color:var(--bw-ink);background:var(--bw-paper);font-family:" + FONT + ";-webkit-font-smoothing:antialiased;container-type:inline-size;scrollbar-width:none}",
  ".bw::-webkit-scrollbar{display:none}",
  ":where(.dark) .bw[data-edition=auto],.bw[data-edition=night]{--bw-field:#0e1d44;--bw-ink:#eafbff;--bw-paper:#070c1c;--bw-card:#0f1a37;--bw-soft:#1b3a6e;--bw-muted:#a9b8cf;--bw-line:rgba(234,251,255,.16);--bw-band:#36c8d6;--bw-band-ink:#0c1020;--bw-wire:#0a1430;--bw-pitch:#4a1037;--bw-pitch-ink:#ffe3f0;--bw-btn:#36c8d6;--bw-btn-ink:#0c1020}",
  ".bw *,.bw *::before,.bw *::after{box-sizing:border-box}",
  ".bw svg,.bw img{max-width:none}",
  ":where(.bw) button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer}",
  ":where(.bw) h1,:where(.bw) h2,:where(.bw) h3,:where(.bw) p{margin:0}",
  ":where(.bw) a{color:inherit;text-decoration:none}",
  ".bw ::selection{background:var(--bw-pink);color:#fff}",
  ".bw-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}",
  ".bw[data-lock] {overflow:hidden !important}",
  ".bw-px{display:block;shape-rendering:crispEdges;fill:currentColor}",
  ".bw-content{position:relative}",
  ".bw-gut{padding-left:clamp(16px,3cqw,48px);padding-right:clamp(16px,3cqw,48px)}",
  // the travelling anchors
  ".bw-duo{position:absolute;left:0;top:0;z-index:3;pointer-events:none;will-change:transform}",
  ".bw-duo-in{transform-origin:0 0;width:100%}",
  ".bw-duo svg{display:block;width:100%;height:auto;overflow:visible;clip-path:inset(-30% -8% 0 -8%)}",
  ".bw-duo[data-pre]{z-index:30}",
  ".bw-spot{aspect-ratio:570/450;pointer-events:none}",
  ".bw-flat{opacity:calc(1 - var(--bw-g))}",
  ".bw-gloss{opacity:var(--bw-g)}",
  ".bw-eye-w{opacity:0}",
  ".bw-mascots[data-pose=wink] .bw-eye-o{opacity:0}.bw-mascots[data-pose=wink] .bw-eye-w{opacity:1}",
  ".bw-mascots[data-pose=gasp] .bw-mouth-s{opacity:0}.bw-mouth-o{opacity:0}.bw-mascots[data-pose=gasp] .bw-mouth-o{opacity:1}",
  ".bw-look{transition:transform .5s " + OUT + "}",
  ".bw-mascots[data-pose=read] .bw-look{transform:translate(-5px,5px)}",
  ".bw-thumb,.bw-heart,.bw-body-f,.bw-body-p{transform-box:fill-box}",
  ".bw-thumb{transform-origin:50% 100%}",
  ".bw-heart{transform-origin:50% 50%}",
  ".bw-body-f,.bw-body-p{transform-origin:50% 100%}",
  "@keyframes bw-breathe{0%,100%{transform:none}50%{transform:scale(1.012,1.018)}}",
  "@keyframes bw-beat{0%,100%{transform:none}14%{transform:scale(1.16)}28%{transform:scale(.96)}42%{transform:scale(1.1)}}",
  "@keyframes bw-thumb{0%,100%{transform:none}30%{transform:translateY(-12px) rotate(-6deg)}60%{transform:translateY(2px)}}",
  "@keyframes bw-sig{0%{opacity:0}30%{opacity:.9}100%{opacity:0}}",
  "@keyframes bw-twinkle{0%,100%{opacity:.25;transform:scale(.8)}50%{opacity:1;transform:none}}",
  ".bw-body-f{animation:bw-breathe 4.2s ease-in-out infinite}",
  ".bw-body-p{animation:bw-breathe 3.6s ease-in-out .6s infinite}",
  ".bw-heart{animation:bw-beat 2.4s ease-in-out infinite}",
  ".bw-mascots[data-pose=cheer] .bw-thumb{animation:bw-thumb .9s " + OUT + " 2}",
  ".bw-mascots[data-pose=cheer] .bw-heart{animation-duration:.9s}",
  ".bw-sig{animation:bw-sig 2.2s ease-out infinite}.bw-sig2{animation-delay:.5s}",
  ".bw-spark{transform-box:fill-box;transform-origin:50% 50%;animation:bw-twinkle 2.6s ease-in-out infinite}",
  // preloader
  ".bw-pre{position:absolute;left:0;top:0;width:100%;z-index:20;overflow:hidden;cursor:pointer;background:var(--bw-card)}",
  ".bw-pre svg{position:absolute;inset:0;width:100%;height:100%}",
  ".bw-pre-skip{position:absolute;right:auto;left:50%;bottom:clamp(14px,3cqh,28px);transform:translateX(-50%);font:600 11px/1 " + FONT + ";letter-spacing:.14em;text-transform:uppercase;color:var(--bw-muted);opacity:.8}",
  // hero
  ".bw-hero{position:relative;display:grid;grid-template-rows:auto 1fr auto;overflow:hidden;background:var(--bw-field)}",
  ".bw-nav{position:relative;z-index:4;display:flex;align-items:center;justify-content:space-between;gap:16px;height:clamp(48px,6cqw,64px)}",
  ".bw-logo{display:flex;align-items:center;gap:10px;color:var(--bw-ink)}",
  ".bw-logo svg{height:15px;width:auto}",
  ".bw-links{display:flex;gap:clamp(14px,2.4cqw,34px);font-size:14px;font-weight:600}",
  ".bw-links button,.bw-sub{position:relative;padding:6px 0}",
  ".bw-links button::after,.bw-sub::after{content:'';position:absolute;left:0;right:0;bottom:2px;height:2px;background:currentColor;transform:scaleX(0);transform-origin:right;transition:transform .35s " + OUT + "}",
  "@media (hover:hover){.bw-links button:hover::after,.bw-sub:hover::after{transform:scaleX(1);transform-origin:left}}",
  ".bw-links button:focus-visible::after,.bw-sub:focus-visible::after{transform:scaleX(1)}",
  ".bw-sub{display:inline-flex;align-items:center;gap:8px;font-size:14px;font-weight:700}",
  ".bw-sub svg{height:9px;width:auto}",
  ".bw-stage{position:relative;display:flex;flex-direction:column;justify-content:flex-end;min-height:0}",
  ".bw-dateline{position:absolute;left:0;right:0;top:clamp(8px,2.2cqw,30px);display:flex;justify-content:center;font-size:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;opacity:.72;pointer-events:none}",
  ".bw-hrow{--duo:min(62cqw,calc((var(--bw-h) - 118px) * 1.08),1180px);--cell:min(.52cqw,10px);display:grid;grid-template-columns:1fr calc(var(--duo) * .77) 1fr;column-gap:clamp(6px,1.2cqw,22px);align-items:start;margin-bottom:calc(var(--duo) * -.04)}",
  ".bw-side{position:relative;z-index:4;padding-top:calc(var(--duo) * .7895 * .52 - var(--cell) * 5);display:flex;flex-direction:column;gap:clamp(12px,1.6cqw,22px)}",
  ".bw-hrow>.bw-spot{width:var(--duo);justify-self:start;margin-left:calc(var(--duo) * -.06)}",
  ".bw-side-l{align-items:flex-end;text-align:right}",
  ".bw-side-r{align-items:flex-start}",
  ".bw-word{display:block;height:calc(var(--cell) * 10);width:auto}",
  ".bw-lede{max-width:27ch;font-size:clamp(13px,1.15cqw,16px);line-height:1.45;font-weight:500}",
  ".bw-cta{display:inline-flex;align-items:center;gap:10px;height:46px;padding:0 20px;border-radius:999px;background:var(--bw-btn);color:var(--bw-btn-ink);font-size:15px;font-weight:700;white-space:nowrap;transition:transform .16s " + OUT + ",box-shadow .3s " + OUT + ";box-shadow:0 6px 0 rgba(12,16,32,.18)}",
  ".bw-cta svg{height:10px;width:auto}",
  ".bw-cta:active{transform:translateY(2px) scale(.97)}",
  "@media (hover:hover){.bw-cta:hover{box-shadow:0 9px 0 rgba(12,16,32,.2);transform:translateY(-2px)}}",
  ".bw-cta:focus-visible,.bw button:focus-visible,.bw input:focus-visible{outline:3px solid var(--bw-pink);outline-offset:3px}",
  ".bw-globe-h{position:absolute;right:clamp(16px,7cqw,150px);top:clamp(24px,3.5cqw,70px);width:min(11cqw,190px);pointer-events:none}",
  ".bw-spark-h{position:absolute;width:clamp(12px,1.6cqw,22px);color:#fff}",
  // intro beats
  ".bw-in{transition:opacity .6s " + OUT + " var(--d,0ms),translate .7s " + OUT + " var(--d,0ms)}",
  ".bw[data-intro=pre] .bw-in{opacity:0;translate:0 12px}",
  ".bw[data-intro=pre] .bw-hl{opacity:0}",
  // ticker
  ".bw-tick{position:relative;z-index:5;height:clamp(40px,4.2cqw,54px);background:var(--bw-band);color:var(--bw-band-ink);overflow:hidden;cursor:grab;touch-action:pan-y;user-select:none;-webkit-user-select:none}",
  ".bw-tick[data-drag]{cursor:grabbing}",
  ".bw-tick-track{position:absolute;left:0;top:0;bottom:0;display:flex;align-items:center;will-change:transform}",
  ".bw-tick-item{display:flex;align-items:center;gap:clamp(14px,2cqw,26px);padding-right:clamp(14px,2cqw,26px);flex:none}",
  ".bw-tick-item svg{height:clamp(14px,1.5cqw,18px);width:auto;flex:none}",
  ".bw-tick-item[data-new] svg:first-child{color:var(--bw-pink)}",
  ".bw-tick-tag{position:absolute;left:0;top:0;bottom:0;z-index:2;display:flex;align-items:center;gap:8px;padding:0 16px 0 clamp(16px,3cqw,48px);background:var(--bw-pink);color:#fff;font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase}",
  ".bw-tick-tag::after{content:'';position:absolute;right:-14px;top:0;bottom:0;width:14px;background:linear-gradient(90deg,var(--bw-band),transparent);opacity:0}",
  // section frame
  ".bw-sec{position:relative;padding-top:clamp(64px,8cqw,130px);padding-bottom:clamp(64px,8cqw,130px)}",
  // die-cut sticker: a white edge that follows any shape, then a soft lift
  ".bw-stk{--bw-card:#ffffff;--bw-ink:#0c1020;--bw-muted:#4a5568;color:#0c1020;filter:drop-shadow(3px 0 0 #fff) drop-shadow(-3px 0 0 #fff) drop-shadow(0 3px 0 #fff) drop-shadow(0 -3px 0 #fff) drop-shadow(0 10px 12px rgba(12,16,32,.24))}",
  "@keyframes bw-rise{from{opacity:0;translate:0 10px;filter:blur(4px)}}",
  ".bw-rise{animation:bw-rise .6s " + OUT + " both}",
  // pixel bubble
  ".bw-bub{position:relative;color:var(--bw-ink)}",
  ".bw-bub-svg{position:absolute;left:0;top:0;overflow:visible;pointer-events:none;color:var(--bw-ink)}",
  ".bw-bub-fill{fill:var(--bw-card)}",
  ".bw-bub-body{position:relative}",
  // 01 desk: peel a story off the sheet onto Folio's front page
  ".bw-desk{background:var(--bw-paper);overflow:hidden}",
  ".bw-cloud{position:absolute;border-radius:50%;background:var(--bw-soft);opacity:.7;pointer-events:none}",
  ".bw-desk-grid{position:relative;display:grid;grid-template-columns:minmax(0,4fr) minmax(0,7fr);column-gap:clamp(28px,4.5cqw,80px);align-items:start}",
  ".bw-sheet{position:relative;border-radius:24px;padding:clamp(18px,2cqw,28px);background:#36c8d6;box-shadow:inset 0 0 0 2px rgba(12,16,32,.1),0 22px 44px -24px rgba(12,16,32,.45)}",
  ".bw-sheet-top{display:flex;flex-direction:column;align-items:flex-start;gap:8px;margin-bottom:clamp(16px,1.8cqw,24px);color:#0c1020}",
  ".bw-sheet-top svg{height:clamp(18px,1.7cqw,24px);width:auto}",
  ".bw-sheet-top span{font-size:13px;font-weight:700;opacity:.75}",
  ".bw-slots{display:grid;grid-template-columns:1fr 1fr;gap:clamp(14px,1.6cqw,22px)}",
  ".bw-slot{position:relative;padding-bottom:16px}",
  ".bw-slot[data-empty]::before{content:'';position:absolute;inset:0 0 16px;border-radius:14px;background:rgba(255,255,255,.22);box-shadow:inset 0 0 0 2px rgba(12,16,32,.16)}",
  ".bw-slot-ghost{position:absolute;inset:0 0 16px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#0c1020;opacity:0;transition:opacity .3s ease}",
  ".bw-slot[data-empty] .bw-slot-ghost{opacity:.5}",
  ".bw-slot[data-empty] .bw-chip-s{visibility:hidden}",
  ".bw-chip-s{position:relative;display:block;width:100%;text-align:left;touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none;rotate:var(--r,0deg);transition:rotate .35s " + OUT + ",translate .35s " + OUT + "}",
  ".bw-chip-s[data-lift]{cursor:grabbing;z-index:6}",
  "@media (hover:hover){.bw-slots .bw-chip-s:hover{translate:0 -4px;rotate:calc(var(--r,0deg) * .3)}}",
  ".bw-peel{position:absolute;right:4px;bottom:16px;width:0;height:0;background:linear-gradient(135deg,transparent 50%,#dfe9ef 50%);box-shadow:-2px -2px 4px rgba(12,16,32,.14);border-radius:0 0 4px 0;transition:width .35s " + OUT + ",height .35s " + OUT + "}",
  "@media (hover:hover){.bw-slots .bw-chip-s:hover .bw-peel{width:24px;height:24px}}",
  ".bw-stk-in{display:flex;flex-direction:column;gap:9px;padding:14px 14px 16px}",
  ".bw-stk-k{display:flex;align-items:center;justify-content:space-between;gap:8px}",
  ".bw-stk-k svg{height:10px;width:auto}",
  ".bw-stk-h{font-size:clamp(14px,1.1cqw,16px);line-height:1.22;font-weight:800;letter-spacing:-.01em}",
  ".bw-stk-by{display:flex;align-items:center;gap:7px;font-size:12px;font-weight:700;color:#4a5568}",
  ".bw-stk-by i{width:10px;height:10px;border-radius:3px}",
  ".bw-page{position:relative;background:#fffdf6;color:#0c1020;border-radius:6px;padding:clamp(18px,2.4cqw,40px) clamp(18px,2.4cqw,40px) clamp(22px,2.6cqw,44px);box-shadow:0 1px 0 rgba(12,16,32,.06),0 34px 60px -30px rgba(12,16,32,.5)}",
  "@keyframes bw-fade{from{opacity:0}}",
  ".bw-drop{position:absolute;inset:-12px;display:none;border:3px dashed var(--bw-pink);border-radius:14px;pointer-events:none;animation:bw-fade .2s ease both}",
  ".bw-page[data-hot] .bw-drop{display:block}",
  ".bw-mast{display:block;width:100%;height:auto;color:#0c1020}",
  ".bw-mast-rule{display:flex;justify-content:space-between;gap:12px;margin-top:clamp(10px,1.2cqw,16px);padding:8px 0;border-top:4px solid #0c1020;border-bottom:1.5px solid #0c1020;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}",
  ".bw-lead{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.7fr);column-gap:clamp(18px,2.4cqw,40px);margin-top:clamp(20px,2.4cqw,34px);align-items:start}",
  ".bw-lead-slot .bw-chip-s{--r:-4deg;cursor:default}",
  ".bw-lead-txt{display:flex;flex-direction:column;gap:clamp(10px,1.2cqw,16px)}",
  ".bw-lead-txt h3{font-size:clamp(24px,2.8cqw,46px);line-height:1.02;font-weight:900;letter-spacing:-.03em;text-wrap:balance}",
  ".bw-lead-txt p{font-size:clamp(14px,1.1cqw,16px);line-height:1.5;color:#3d4657;max-width:46ch}",
  ".bw-by{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:700}",
  ".bw-by i{display:inline-block;width:12px;height:12px;border-radius:3px}",
  ".bw-cols{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(14px,1.8cqw,26px);margin-top:clamp(22px,2.6cqw,36px);padding-top:16px;border-top:1.5px solid #0c1020}",
  ".bw-cols i{display:block;height:7px;border-radius:2px;background:rgba(12,16,32,.13);margin-bottom:10px}",
  ".bw-page>.bw-spot{position:absolute;right:-5%;bottom:-17%;width:36%}",
  // 02 wire: a planet on the horizon; dispatches pop out of the pins
  ".bw-wire{position:relative;background:var(--bw-wire);color:var(--bw-wire-ink);overflow:hidden;padding-top:clamp(56px,7cqw,110px)}",
  ".bw-star{position:absolute;width:6px;height:6px;background:#eafcff;animation:bw-twinkle 3s ease-in-out infinite}",
  ".bw-wire-sub{position:relative;display:flex;justify-content:center;align-items:center;gap:10px;font-size:13px;font-weight:600;color:#a9c4dd}",
  ".bw-wire-sub svg{height:11px;width:auto;color:#36c8d6}",
  ".bw-wire-title{position:relative;display:block;width:min(100%,1180px);height:auto;margin:clamp(14px,1.6cqw,22px) auto 0;color:#36c8d6}",
  ".bw-orb{position:relative;z-index:1;width:min(76cqw,860px);margin:calc(min(76cqw,860px) * -.15) auto calc(min(76cqw,860px) * -.3)}",
  ".bw-orb .bw-globe-w{width:100%}",
  ".bw-globe-w{position:relative;aspect-ratio:1;touch-action:none;cursor:grab}",
  ".bw-globe-w[data-drag]{cursor:grabbing}",
  ".bw-globe-w svg,.bw-globe-h svg{display:block;width:100%;height:auto;overflow:visible}",
  ".bw-call{position:absolute;left:0;top:0;z-index:4;width:clamp(230px,23cqw,330px);pointer-events:none;opacity:0;transition:opacity .3s ease;will-change:transform}",
  "@keyframes bw-popin{from{opacity:0;transform:translateY(10px) scale(.94)}}",
  ".bw-call-pop{transform-origin:50% 100%;animation:bw-popin .45s " + OUT + " both}",
  ".bw-call .bw-bub{--bw-card:#ffffff;--bw-ink:#0c1020;color:#0c1020}",
  ".bw-call-in{display:flex;flex-direction:column;gap:9px;padding:14px 16px 16px}",
  ".bw-call-top{display:flex;justify-content:space-between;align-items:center;gap:10px;color:#0c1020}",
  ".bw-call-top svg{height:10px;width:auto}",
  ".bw-call p{font-size:clamp(15px,1.2cqw,17px);line-height:1.28;font-weight:800;letter-spacing:-.01em;color:#0c1020}",
  ".bw-stem{position:absolute;left:0;top:0;width:100%;height:100%;z-index:3;pointer-events:none;overflow:visible}",
  ".bw-stamps{position:absolute;z-index:5;left:clamp(16px,3cqw,48px);right:clamp(16px,3cqw,48px);bottom:clamp(40px,5cqw,80px);display:flex;justify-content:space-between;pointer-events:none}",
  ".bw-stamp-col{display:flex;flex-direction:column;gap:18px;pointer-events:auto}",
  ".bw-stamp{display:block;padding:6px;background:#fff;border-radius:3px;rotate:var(--r);box-shadow:0 14px 22px -10px rgba(0,0,0,.6);transition:rotate .35s " + OUT + ",translate .35s " + OUT + "}",
  ".bw-stamp-in{display:flex;flex-direction:column;align-items:flex-start;gap:7px;min-width:128px;padding:11px 13px;border:2px dashed rgba(12,16,32,.4);background:var(--c);color:#0c1020;text-align:left}",
  ".bw-stamp-in svg{height:11px;width:auto}",
  ".bw-stamp-in span{font-size:12px;font-weight:700}",
  ".bw-stamp[aria-pressed=true]{translate:0 -6px;rotate:0deg}",
  ".bw-stamp[aria-pressed=true] .bw-stamp-in{border:2px solid var(--bw-pink)}",
  "@media (hover:hover){.bw-stamp:hover{rotate:0deg;translate:0 -4px}}",
  ".bw-stamp:active{scale:.97}",
  // 03 pitch: type straight into the bubble, press it, slap it on the wall
  ".bw-pitch{background:var(--bw-pitch);color:var(--bw-pitch-ink)}",
  ".bw-pitch-grid{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,4fr);column-gap:clamp(24px,4cqw,70px);align-items:end}",
  ".bw-pad{position:relative;border-radius:10px}",
  ".bw-pad .bw-bub{--bw-card:#ffffff;--bw-ink:#0c1020;color:#0c1020}",
  ".bw-pad .bw-bub-body{padding:clamp(44px,4.8cqw,74px) clamp(24px,3.4cqw,54px) clamp(30px,3.6cqw,56px)}",
  ".bw-pad:focus-within{outline:3px solid var(--bw-pitch-ink);outline-offset:8px}",
  ".bw-pad-in{position:absolute;inset:0;z-index:1;width:100%;height:100%;margin:0;padding:0;border:0;opacity:0;cursor:text;font-size:16px}",
  ".bw-tag{position:absolute;z-index:2;left:clamp(16px,2.2cqw,34px);top:calc(-1 * clamp(14px,1.4cqw,20px));display:flex;align-items:center;gap:10px;padding:9px 13px;border-radius:5px;background:var(--bw-sun);rotate:-4deg;pointer-events:none}",
  ".bw-tag svg{height:12px;width:auto}",
  ".bw-tag h2{font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}",
  ".bw-pitch-out{display:block;width:100%;height:auto;color:#0c1020}",
  ".bw-pitch-out path{transform-box:fill-box;transform-origin:50% 100%}",
  "@keyframes bw-stamp{0%{opacity:0;transform:translateY(-35%) scale(1,1.15)}60%{opacity:1;transform:translateY(4%) scale(1,.94)}100%{opacity:1;transform:none}}",
  ".bw-pitch-out path[data-pop]{animation:bw-stamp .42s " + OUT + " both}",
  "@keyframes bw-blink{50%{opacity:0}}",
  ".bw-caret{opacity:0;fill:var(--bw-pink)}",
  ".bw-pad:focus-within .bw-caret{opacity:1;animation:bw-blink 1s steps(1) infinite}",
  "@keyframes bw-filed{0%{opacity:0;transform:rotate(-8deg) scale(1.25)}55%{opacity:1;transform:rotate(-8deg) scale(.96)}100%{opacity:1;transform:rotate(-8deg) scale(1)}}",
  ".bw-filed{position:absolute;right:clamp(16px,3cqw,46px);top:clamp(14px,2.4cqw,34px);padding:8px 12px;border:3px solid var(--bw-pink);color:var(--bw-pink);border-radius:6px;transform:rotate(-8deg);animation:bw-filed .5s " + OUT + " both}",
  ".bw-filed svg{height:16px;width:auto;display:block}",
  ".bw-press{display:flex;align-items:center;gap:clamp(14px,1.8cqw,24px);margin-top:clamp(26px,2.8cqw,38px);flex-wrap:wrap}",
  ".bw-press-btn{display:inline-flex;align-items:center;gap:12px;height:56px;padding:0 26px;border-radius:999px;background:#0c1020;color:#fff;font-size:16px;font-weight:800;white-space:nowrap;transition:transform .16s " + OUT + "}",
  ".bw-press-btn svg{height:10px;width:auto}",
  ".bw-press-btn:active{transform:scale(.97)}",
  "@media (hover:hover){.bw-press-btn:hover{transform:translateY(-2px) rotate(-2deg)}}",
  ".bw-hint{font-size:14px;font-weight:600;max-width:34ch}",
  ".bw-wall{margin-top:clamp(36px,4cqw,58px)}",
  ".bw-wall-h{display:flex;align-items:center;gap:12px;font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase}",
  ".bw-wall-h svg{height:13px;width:auto}",
  ".bw-wall-row{display:flex;flex-wrap:wrap;align-items:flex-start;gap:26px clamp(14px,1.6cqw,22px);margin-top:20px;min-height:72px}",
  ".bw-wall-s{position:relative;display:block;rotate:var(--r);transition:rotate .35s " + OUT + ",translate .35s " + OUT + "}",
  ".bw-wall-s .bw-bub-body{padding:12px 15px 13px}",
  ".bw-wall-s svg.bw-px{height:16px;width:auto}",
  "@media (hover:hover){.bw-wall-s:hover{rotate:0deg;translate:0 -4px}}",
  ".bw-wall-s:active{scale:.97}",
  ".bw-note{min-height:20px;margin-top:12px;font-size:13px;font-weight:600;color:inherit;opacity:.85}",
  ".bw-note[data-bad]{opacity:1;font-weight:800}",
  ".bw-pitch-side{display:flex;flex-direction:column;justify-content:flex-end}",
  ".bw-pitch-side .bw-spot{width:100%}",
  ".bw-form{display:flex;gap:10px;margin-top:clamp(20px,2.2cqw,28px)}",
  ".bw-field{flex:1;min-width:0;height:52px;padding:0 18px;border-radius:14px;border:2px solid var(--bw-ink);background:var(--bw-card);color:var(--bw-ink);font:600 16px/1 " + FONT + "}",
  ".bw-field::placeholder{color:var(--bw-muted);opacity:.8}",
  ".bw-field[aria-invalid=true]{border-color:var(--bw-pink)}",
  ".bw-btn{height:52px;padding:0 22px;border-radius:14px;background:var(--bw-btn);color:var(--bw-btn-ink);font-size:15px;font-weight:800;white-space:nowrap;transition:transform .16s " + OUT + "}",
  ".bw-btn:active{transform:scale(.97)}",
  // footer: the anchors sign off in a bubble; the links are stickers
  ".bw-foot{position:relative;background:#0b0f1d;color:#eafbff;overflow:hidden}",
  ".bw[data-edition=night] .bw-foot,:where(.dark) .bw[data-edition=auto] .bw-foot{background:#03060f}",
  ".bw-foot::before{content:'';position:absolute;left:0;right:0;top:0;height:16px;background:linear-gradient(90deg,var(--bw-pitch) 50%,transparent 0) 0 0/32px 16px}",
  ".bw-foot::after{content:'';position:absolute;left:0;right:0;top:16px;height:8px;background:linear-gradient(90deg,var(--bw-pitch) 25%,transparent 0) 4px 0/32px 8px}",
  ".bw-foot-top{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,5fr) minmax(0,4fr);column-gap:clamp(20px,3cqw,48px);padding-top:clamp(80px,8cqw,130px);align-items:end}",
  ".bw-foot .bw-spot{width:100%}",
  ".bw-say .bw-bub{--bw-card:#ffffff;--bw-ink:#36c8d6;color:#0c1020}",
  ".bw-say-in{padding:clamp(22px,2.6cqw,40px) clamp(22px,2.6cqw,40px) clamp(26px,2.8cqw,44px);color:#0c1020}",
  ".bw-say-h{display:block;height:clamp(24px,2.6cqw,40px);width:auto;color:#0c1020}",
  ".bw-say p.bw-say-l{margin-top:14px;font-size:15px;line-height:1.5;color:#3d4657;max-width:40ch}",
  ".bw-say .bw-field{background:#fff;border-color:#0c1020;color:#0c1020}",
  ".bw-say .bw-field::placeholder{color:#6b7587}",
  ".bw-say .bw-btn{background:#0c1020;color:#fff}",
  ".bw-say .bw-note{color:#3d4657;opacity:1}",
  ".bw-say .bw-note[data-bad]{color:#d61f69}",
  ".bw-links-s{display:flex;flex-wrap:wrap;gap:16px 12px;align-content:flex-end;padding-bottom:8px}",
  ".bw-ls-h{width:100%;font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#a9b8cf}",
  ".bw-ls-h~.bw-ls-h{margin-top:8px}",
  ".bw-ls{display:inline-flex;align-items:center;height:44px;padding:0 18px;border-radius:999px;background:var(--c);color:#0c1020;font-size:15px;font-weight:800;rotate:var(--r);box-shadow:0 0 0 3px #fff,0 14px 22px -10px rgba(0,0,0,.7);transition:rotate .35s " + OUT + ",translate .35s " + OUT + "}",
  "@media (hover:hover){.bw-ls:hover{rotate:0deg;translate:0 -4px}}",
  ".bw-ls:active{scale:.97}",
  ".bw-env{position:absolute;left:0;top:0;z-index:6;width:30px;height:auto;pointer-events:none;opacity:0;shape-rendering:crispEdges}",
  ".bw-foot-mark{padding-top:clamp(40px,6cqw,90px);padding-bottom:clamp(18px,2.4cqw,32px)}",
  ".bw-foot-bar{display:flex;justify-content:space-between;gap:16px;padding-top:18px;padding-bottom:22px;border-top:1px solid rgba(234,251,255,.14);font-size:13px;font-weight:600;color:#a9b8cf}",
  // compact frame (21st preview)
  ".bw[data-compact] .bw-dateline{display:none}",
  ".bw[data-compact] .bw-nav{justify-content:flex-end;gap:28px}",
  ".bw[data-compact] .bw-hero>.bw-tick{display:none}",
  ".bw[data-compact] .bw-foot-bar{padding-bottom:64px}",
  ".bw[data-compact] .bw-links-s{justify-content:flex-end}.bw[data-compact] .bw-ls-h{display:none}", // keep 21st's top-left toolbar clear
  ".bw[data-compact] .bw-globe-h{width:min(8cqw,170px);top:56px}",
  // phones
  "@container (max-width:719px){" +
    ".bw-links{display:none}" +
    ".bw-stage{justify-content:flex-start;padding-top:clamp(22px,7cqw,40px)}" +
    ".bw-dateline{position:static;margin-bottom:18px}" +
    ".bw-hrow{--duo:min(calc(100cqw - 32px),460px);--cell:min(2.05cqw,9px);grid-template-columns:1fr;row-gap:0;justify-items:center;margin-bottom:-4cqw}" +
    ".bw-side{padding-top:0;align-items:center;text-align:center}" +
    ".bw-side-l{order:1}.bw-side-r{order:2;margin-top:10px}.bw-hrow>.bw-spot{order:3;margin:22px 0 0;justify-self:center}" +
    ".bw-side-l .bw-lede{order:9}" +
    ".bw-globe-h{width:15cqw;top:auto;bottom:calc(min(calc(100cqw - 32px),460px) * .68);right:4cqw}" +
    ".bw-desk-grid,.bw-pitch-grid{grid-template-columns:1fr}" +
    ".bw-sheet{order:2;margin-top:clamp(64px,16cqw,96px)}" +
    ".bw-lead{grid-template-columns:1fr;row-gap:18px}" +
    ".bw-lead-slot{width:min(72%,250px)}" +
    ".bw-mast-rule span:nth-child(2){display:none}" +
    ".bw-cols{grid-template-columns:1fr 1fr}.bw-cols>:nth-child(3){display:none}" +
    ".bw-page>.bw-spot{width:48%;right:-3%;bottom:-15%}" +
    ".bw-orb{width:100%;margin:4cqw 0 -30cqw}" +
    ".bw-stamps{position:relative;bottom:auto;z-index:5;justify-content:center;margin-top:20px}" +
    ".bw-stamp-col{flex-direction:row;flex-wrap:wrap;justify-content:center;gap:12px}" +
    ".bw-stamp-in{min-width:0;padding:9px 11px}" +
    ".bw-pitch-side .bw-spot{width:min(72%,320px);margin:36px auto 0}" +
    ".bw-foot-top{grid-template-columns:1fr;row-gap:28px}" +
    ".bw-foot-top>.bw-spot{order:2;max-width:240px;justify-self:center}" +
    ".bw-links-s{order:3}" +
    ".bw-form{flex-direction:column}.bw-form .bw-field{flex:none}" +
    ".bw-foot-bar{flex-direction:column;gap:6px}" +
  "}",
  // short, mid-width frames (21st preview 674x420): keep the desktop row so the duo stays in view
  "@container (min-width:560px) and (max-width:719px){" +
    ".bw[data-compact] .bw-stage{justify-content:flex-end;padding-top:0}" +
    ".bw[data-compact] .bw-hrow{--duo:min(52cqw,calc((var(--bw-h) - 100px) * 1.08));--cell:min(.6cqw,10px);grid-template-columns:1fr calc(var(--duo) * .77) 1fr;justify-items:stretch;margin-bottom:calc(var(--duo) * -.04)}" +
    ".bw[data-compact] .bw-side{padding-top:calc(var(--duo) * .7895 * .3)}" +
    ".bw[data-compact] .bw-side-l{order:0;align-items:flex-end;text-align:right}.bw[data-compact] .bw-side-r{order:0;margin-top:0;align-items:flex-start;text-align:left}" +
    ".bw[data-compact] .bw-hrow>.bw-spot{order:0;margin:0 0 0 calc(var(--duo) * -.06);justify-self:start}" +
    ".bw[data-compact] .bw-side-l .bw-lede{order:0;font-size:12px}" +
    ".bw[data-compact] .bw-globe-h{top:56px;bottom:auto;right:24px;width:8cqw}" +
  "}",
  "@media (prefers-reduced-motion:reduce){.bw *{animation:none !important}.bw-rise{translate:none !important;filter:none !important}.bw-in{translate:none !important}}",
].join("\n")

/* ---------------------------------------------------------------- drawing */

function Px({ text, boldFace, className, style, title }: { text: string; boldFace?: boolean; className?: string; style?: React.CSSProperties; title?: string }) {
  const L = React.useMemo(() => {
    if (boldFace) {
      const b = bold(text)
      return { w: b.w, h: b.h, d: cellsPath(b.cells) }
    }
    const l = layoutPixels(text)
    const cells: Cell[] = []
    for (const g of l.glyphs) for (const c of g.cells) cells.push([c[0], c[1]] as Cell)
    return { w: l.width, h: 7, d: cellsPath(cells) }
  }, [text, boldFace])
  return (
    <svg className={"bw-px" + (className ? " " + className : "")} style={style} viewBox={"0 0 " + L.w + " " + L.h} width={L.w} height={L.h} aria-hidden={title ? undefined : true} role={title ? "img" : undefined} aria-label={title}>
      <path d={L.d} />
    </svg>
  )
}

function Arrow() {
  return (
    <svg className="bw-px" viewBox="0 0 7 5" width="7" height="5" aria-hidden="true">
      <path d={cellsPath([[0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [4, 1], [3, 0], [4, 3], [3, 4], [6, 2]])} />
    </svg>
  )
}

function Sparkle({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg className={className} style={style} viewBox="0 0 20 20" aria-hidden="true">
      <path className="bw-spark" fill="currentColor" d="M10 0C10.8 6.2 13.8 9.2 20 10 13.8 10.8 10.8 13.8 10 20 9.2 13.8 6.2 10.8 0 10 6.2 9.2 9.2 6.2 10 0Z" />
    </svg>
  )
}

const HEART: Cell[] = [[1, 0], [2, 0], [4, 0], [5, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [2, 4], [3, 4], [4, 4], [3, 5]]

/** Folio (the green newspaper) and Ping (the blue broadcast triangle). Flat sticker at --bw-g 0, glossy at 1. */
function Mascots({ pose, uid }: { pose: Pose; uid: string }) {
  const id = (s: string) => uid + s
  const u = (s: string) => "url(#" + uid + s + ")"
  const INK = "#0c1020"
  const pingD = "M454 40Q472 40 482 60L682 446Q694 474 664 474L276 474Q246 474 258 446L426 60Q436 40 454 40Z"
  const handL = "M366 340Q362 306 392 300Q400 286 414 294Q428 296 434 312Q444 336 430 356Q412 374 388 370Q368 364 366 340Z"
  const handR = "M542 340Q546 306 516 300Q508 286 494 294Q480 296 474 312Q464 336 478 356Q496 374 520 370Q540 364 542 340Z"
  const FINGERS = "M384 304a13 13 0 1 1 22-12a13 13 0 1 1 24 4zM524 304a13 13 0 1 0-22-12a13 13 0 1 0-24 4z"
  const thumb = "M170 334Q166 316 182 312L196 310Q198 286 208 270Q220 258 228 272Q234 286 226 310L246 312Q260 316 258 334L254 368Q250 384 232 384L190 384Q172 384 170 368Z"
  return (
    <svg viewBox="110 -10 570 450" aria-hidden="true" className="bw-mascots" data-pose={pose}>
      <defs>
        <linearGradient id={id("fg")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5df5b9" />
          <stop offset=".5" stopColor="#21d49b" />
          <stop offset="1" stopColor="#12b4c8" />
        </linearGradient>
        <linearGradient id={id("pg")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a90ff" />
          <stop offset=".55" stopColor="#2458f6" />
          <stop offset="1" stopColor="#6a3cf0" />
        </linearGradient>
        <radialGradient id={id("hl")} cx=".3" cy=".22" r=".6">
          <stop offset="0" stopColor="#fff" stopOpacity=".78" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".16" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id("hf")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8affd0" />
          <stop offset="1" stopColor="#2cc6a6" />
        </linearGradient>
        <linearGradient id={id("hp")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fb2ff" />
          <stop offset="1" stopColor="#3a5cf4" />
        </linearGradient>
        <linearGradient id={id("ht")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff8ab9" />
          <stop offset="1" stopColor="#ff2f7f" />
        </linearGradient>
        <filter id={id("b6")} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6" /></filter>
        <filter id={id("b12")} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="12" /></filter>
        <filter id={id("b3")} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3" /></filter>
        <clipPath id={id("fc")}><rect x="176" y="64" width="196" height="430" rx="42" /></clipPath>
        <clipPath id={id("pc")}><path d={pingD} /></clipPath>
      </defs>

      {/* Folio */}
      <g transform="matrix(1 0 -.112 1 0 0)">
        <g className="bw-body-f">
          <rect className="bw-flat" x="176" y="64" width="196" height="430" rx="42" fill="#25d79e" />
          <g className="bw-gloss">
            <rect x="176" y="64" width="196" height="430" rx="42" fill={u("fg")} />
            <g clipPath={u("fc")}>
              <ellipse cx="236" cy="118" rx="96" ry="104" fill={u("hl")} />
              <rect x="181" y="69" width="186" height="420" rx="38" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="5" filter={u("b3")} />
              <rect x="346" y="64" width="44" height="430" fill="#0a7f8f" opacity=".22" filter={u("b12")} />
            </g>
          </g>
          {/* masthead band and printed column: it's a newspaper */}
          <rect x="200" y="92" width="150" height="13" rx="6.5" fill="#fff" opacity=".42" />
          <rect x="200" y="114" width="84" height="7" rx="3.5" fill="#fff" opacity=".3" />
          <rect x="284" y="398" width="70" height="7" rx="3.5" fill="#fff" opacity=".3" />
          <rect x="284" y="414" width="60" height="7" rx="3.5" fill="#fff" opacity=".3" />
          <rect x="284" y="430" width="66" height="7" rx="3.5" fill="#fff" opacity=".3" />
          <g className="bw-look">
            <g className="bw-eyes-f">
              <g className="bw-eye-o">
                <ellipse cx="252" cy="200" rx="8.5" ry="12.5" fill={INK} />
                <circle cx="255" cy="195" r="3" fill="#fff" />
              </g>
              <path className="bw-eye-w" d="M241 203Q252 189 263 203" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
              <ellipse cx="300" cy="200" rx="8.5" ry="12.5" fill={INK} />
              <circle cx="303" cy="195" r="3" fill="#fff" />
              <path className="bw-mouth-s" d="M266 228Q276 238 286 228" fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
              <ellipse className="bw-mouth-o" cx="276" cy="233" rx="7" ry="8.5" fill={INK} />
            </g>
          </g>
          <ellipse cx="236" cy="226" rx="11" ry="6" fill="#ff6fae" opacity=".55" />
          <ellipse cx="318" cy="224" rx="11" ry="6" fill="#ff6fae" opacity=".55" />
        </g>
        <g className="bw-thumb"><g transform="translate(-62 -84) scale(1.34)">
          <path className="bw-gloss" d={thumb} transform="translate(-6 14)" fill="#06505b" opacity=".3" filter={u("b6")} style={{ opacity: "calc(var(--bw-g) * .3)" }} />
          <path className="bw-flat" d={thumb} fill="#25d79e" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          <g className="bw-gloss">
            <path d={thumb} fill={u("hf")} />
            <path d="M184 322Q192 316 202 318" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="5" strokeLinecap="round" filter={u("b3")} />
            <ellipse cx="214" cy="280" rx="5" ry="8" fill="#fff" opacity=".7" filter={u("b3")} />
          </g>
          <path d="M196 340H246M198 358H244" stroke={INK} strokeOpacity=".22" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        </g></g>
      </g>
      <g transform="translate(184 138) scale(1.6)"><path className="bw-spark" fill="#ffd23f" d="M10 0C10.8 6.2 13.8 9.2 20 10 13.8 10.8 10.8 13.8 10 20 9.2 13.8 6.2 10.8 0 10 6.2 9.2 9.2 6.2 10 0Z" /></g>

      {/* Ping */}
      <path className="bw-gloss" d={pingD} transform="translate(-14 8)" fill="#0a2a6a" filter={u("b12")} style={{ opacity: "calc(var(--bw-g) * .32)" }} />
      <g className="bw-body-p">
        <path d="M454 42V16" stroke="#22306a" strokeWidth="6" strokeLinecap="round" />
        <circle cx="454" cy="10" r="11" fill="#ffd23f" />
        <circle className="bw-gloss" cx="451" cy="6" r="4" fill="#fff" opacity=".85" />
        <path className="bw-sig" d="M432 -8Q454 -28 476 -8" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        <path className="bw-sig bw-sig2" d="M420 -20Q454 -50 488 -20" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
        <path className="bw-flat" d={pingD} fill="#2563ff" />
        <g className="bw-gloss">
          <path d={pingD} fill={u("pg")} />
          <g clipPath={u("pc")}>
            <ellipse cx="420" cy="150" rx="90" ry="140" fill={u("hl")} />
            <path d={pingD} fill="none" stroke="#bcd4ff" strokeOpacity=".7" strokeWidth="6" filter={u("b3")} />
            <path d="M600 280L700 474H560Z" fill="#2a0f8a" opacity=".25" filter={u("b12")} />
          </g>
        </g>
        <g className="bw-look">
          <g className="bw-eyes-p">
            <ellipse cx="434" cy="236" rx="8.5" ry="12.5" fill={INK} />
            <ellipse cx="474" cy="236" rx="8.5" ry="12.5" fill={INK} />
            <circle cx="437" cy="231" r="2.6" fill="#fff" />
            <circle cx="477" cy="231" r="2.6" fill="#fff" />
            <path className="bw-mouth-s" d="M446 258Q454 265 462 258" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
            <ellipse className="bw-mouth-o" cx="454" cy="262" rx="6" ry="7.5" fill={INK} />
          </g>
        </g>
        <path d="M408 250l10 6m0-12l-10 6M500 250l-10 6m0-12l10 6" stroke="#ff4f98" strokeWidth="4" strokeLinecap="round" />
        {/* hands holding a pixel heart */}
        <g className="bw-gloss" style={{ opacity: "calc(var(--bw-g) * .3)" }}>
          <ellipse cx="454" cy="380" rx="96" ry="16" fill="#0a1a55" filter={u("b6")} />
        </g>
        <path className="bw-flat" d={FINGERS} fill="#2563ff" stroke={INK} strokeWidth="4.5" />
        <g className="bw-gloss"><path d={FINGERS} fill={u("hp")} /></g>
        <path className="bw-flat" d={handL} fill="#2563ff" stroke={INK} strokeWidth="4.5" />
        <path className="bw-flat" d={handR} fill="#2563ff" stroke={INK} strokeWidth="4.5" />
        <g className="bw-gloss">
          <path d={handL} fill={u("hp")} />
          <path d={handR} fill={u("hp")} />
          <ellipse cx="392" cy="310" rx="11" ry="6" fill="#fff" opacity=".75" filter={u("b3")} />
          <ellipse cx="516" cy="310" rx="11" ry="6" fill="#fff" opacity=".75" filter={u("b3")} />
        </g>
        <g className="bw-heart">
          <g transform="translate(426 300) scale(8)">
            <path d={cellsPath(HEART)} fill={u("ht")} shapeRendering="crispEdges" />
            <path className="bw-gloss" d="M1 1h1v1h-1z" fill="#fff" opacity=".85" shapeRendering="crispEdges" />
          </g>
        </g>
      </g>
    </svg>
  )
}

/** The pixel speech bubble: measures itself and draws a stepped outline and fill at whole cells. */
function Bubble({ children, cell = 6, tailAt = 0.78, className }: { children: React.ReactNode; cell?: number; tailAt?: number; className?: string }) {
  const ref = React.useRef(null as HTMLDivElement | null)
  const [box, setBox] = React.useState([0, 0] as number[])
  useIso(() => {
    const el = ref.current
    if (!el) return
    const m = () => setBox([el.offsetWidth, el.offsetHeight])
    m()
    if (typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(m)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const cols = Math.max(8, Math.floor(box[0] / cell))
  const rows = Math.max(8, Math.floor(box[1] / cell))
  const tail = Math.max(4, Math.min(cols - 9, Math.round(cols * tailAt)))
  const fill = bubbleFill(cols, rows)
  return (
    <div className={"bw-bub" + (className ? " " + className : "")} ref={ref}>
      {box[0] > 0 ? (
        <svg className="bw-bub-svg" width={cols * cell} height={(rows + 4) * cell} viewBox={"0 0 " + cols + " " + (rows + 4)} shapeRendering="crispEdges" aria-hidden="true">
          {fill.map((r, i) => (
            <rect key={i} className="bw-bub-fill" x={r[0]} y={r[1]} width={r[2]} height={r[3]} />
          ))}
          <path className="bw-bub-fill" d={cellsPath([[tail + 1, rows - 1], [tail + 2, rows - 1], [tail + 2, rows], [tail + 3, rows - 1], [tail + 3, rows]])} />
          <path d={cellsPath(bubbleCells(cols, rows, tail))} fill="currentColor" />
        </svg>
      ) : null}
      <div className="bw-bub-body">{children}</div>
    </div>
  )
}

/** A story as a die-cut pixel-bubble sticker. */
function StoryStk({ st, i }: { st: Story; i: number }) {
  return (
    <Bubble cell={4} tailAt={st.by === "Ping" ? 0.72 : 0.2}>
      <span className="bw-stk-in">
        <span className="bw-stk-k">
          <Px text={st.kicker} />
          <Px text={"0" + (i + 1)} />
        </span>
        <span className="bw-stk-h">{st.head}</span>
        <span className="bw-stk-by">
          <i style={{ background: st.by === "Ping" ? "#2563ff" : "#25d79e" } as React.CSSProperties} />
          {st.by} reads it
        </span>
      </span>
    </Bubble>
  )
}

type GlobeApi = { focus: (lon: number, lat: number) => void }
type PinPt = { x: number; y: number; on: boolean; d: number }

/** A glossy cartoon globe drawn with d3-geo, with an orbit ring and optional dispatch pins you can tap. */
function Globe({ uid, interactive, pins, active, onPick, onFrame, apiRef, speed = 6 }: { uid: string; interactive?: boolean; pins?: Dispatch[]; active?: number; onPick?: (i: number) => void; onFrame?: (pts: PinPt[]) => void; apiRef?: React.MutableRefObject<GlobeApi | null>; speed?: number }) {
  const frameCb = React.useRef(onFrame)
  frameCb.current = onFrame
  const wrap = React.useRef(null as HTMLDivElement | null)
  const landRef = React.useRef(null as SVGPathElement | null)
  const gratRef = React.useRef(null as SVGPathElement | null)
  const pinRefs = React.useRef([] as (SVGGElement | null)[])
  const sat = React.useRef([null, null] as (SVGCircleElement | null)[])
  const rot = React.useRef([20, -18] as number[])
  const vel = React.useRef(0)
  const target = React.useRef(null as number[] | null)
  const drag = React.useRef(null as { x: number; y: number; r: number[]; t: number; lx: number } | null)
  const land = React.useMemo(() => {
    return {
      type: "FeatureCollection" as const,
      features: LAND.map((ring) => {
        let r = ring.concat([ring[0]])
        const f = { type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: [r] } }
        if (geoArea(f) > 2 * Math.PI) {
          r = r.slice().reverse()
          f.geometry.coordinates = [r]
        }
        return f
      }),
    }
  }, [])
  const grat = React.useMemo(() => geoGraticule10(), [])
  const id = (s: string) => uid + s
  const u = (s: string) => "url(#" + uid + s + ")"

  React.useEffect(() => {
    if (apiRef)
      apiRef.current = {
        focus: (lon, lat) => {
          target.current = [-lon, Math.max(-40, Math.min(40, -lat * 0.8))]
          vel.current = 0
        },
      }
  }, [apiRef])

  React.useEffect(() => {
    const proj = geoOrthographic().scale(84).translate([100, 100]).clipAngle(90).precision(0.6)
    const path = geoPath(proj)
    const reduced = prefersReduced()
    let raf = 0
    let last = performance.now()
    let t = 0
    let visible = true
    const draw = () => {
      proj.rotate([rot.current[0], rot.current[1], 0])
      if (landRef.current) landRef.current.setAttribute("d", path(land) || "")
      if (gratRef.current) gratRef.current.setAttribute("d", path(grat) || "")
      if (pins) {
        const centre: [number, number] = [-rot.current[0], -rot.current[1]]
        const pts: PinPt[] = []
        pins.forEach((p, i) => {
          const xy = proj([p.lon, p.lat])
          const dd = geoDistance([p.lon, p.lat], centre)
          const on = dd < Math.PI / 2 - 0.08
          pts.push({ x: xy ? xy[0] : 100, y: xy ? xy[1] : 100, on: !!xy && on, d: dd })
          const g = pinRefs.current[i]
          if (!g) return
          if (!xy || !on) {
            g.setAttribute("opacity", "0")
            g.style.pointerEvents = "none"
            return
          }
          g.setAttribute("opacity", "1")
          g.style.pointerEvents = "auto"
          g.setAttribute("transform", "translate(" + xy[0].toFixed(2) + " " + xy[1].toFixed(2) + ")")
        })
        if (frameCb.current) frameCb.current(pts)
      }
      // a moon on the ring: behind the sphere on the far half, in front on the near half
      const a = t * 0.6
      const x = 100 + Math.cos(a) * 99
      const y = 100 + Math.sin(a) * 24
      const ca = Math.cos((-16 * Math.PI) / 180)
      const sa = Math.sin((-16 * Math.PI) / 180)
      const X = 100 + (x - 100) * ca - (y - 100) * sa
      const Y = 100 + (x - 100) * sa + (y - 100) * ca
      const front = Math.sin(a) > 0
      sat.current.forEach((c, k) => {
        if (!c) return
        c.setAttribute("cx", X.toFixed(2))
        c.setAttribute("cy", Y.toFixed(2))
        c.setAttribute("opacity", (k === 1) === front ? "1" : "0")
      })
    }
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      if (visible) {
        if (!reduced) t += dt
        if (target.current) {
          const tr = target.current
          const dl = turnTo(rot.current[0], tr[0])
          const dp = tr[1] - rot.current[1]
          const k = 1 - Math.exp(-dt * (reduced ? 60 : 4.2))
          rot.current[0] += dl * k
          rot.current[1] += dp * k
          if (Math.abs(dl) < 0.05 && Math.abs(dp) < 0.05) target.current = null
        } else if (!drag.current) {
          if (Math.abs(vel.current) > 0.5) {
            rot.current[0] += vel.current * dt
            vel.current *= Math.exp(-dt * 2.2)
          } else if (!reduced) rot.current[0] += speed * dt
        }
        draw()
      }
      raf = requestAnimationFrame(tick)
    }
    draw()
    raf = requestAnimationFrame(tick)
    let io: IntersectionObserver | null = null
    if (wrap.current && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((es) => {
        visible = es.some((e) => e.isIntersecting)
      })
      io.observe(wrap.current)
    }
    return () => {
      cancelAnimationFrame(raf)
      if (io) io.disconnect()
    }
  }, [land, grat, pins, speed])

  const onDown = (e: React.PointerEvent) => {
    if (!interactive) return
    if ((e.target as Element).closest("[data-pin]")) return
    const el = wrap.current
    if (!el) return
    el.setPointerCapture(e.pointerId)
    el.setAttribute("data-drag", "")
    target.current = null
    drag.current = { x: e.clientX, y: e.clientY, r: rot.current.slice(), t: performance.now(), lx: e.clientX }
    vel.current = 0
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    const el = wrap.current
    if (!d || !el) return
    const k = 180 / Math.max(120, el.offsetWidth)
    rot.current[0] = d.r[0] + (e.clientX - d.x) * k
    rot.current[1] = Math.max(-40, Math.min(40, d.r[1] - (e.clientY - d.y) * k))
    const now = performance.now()
    const dt = Math.max(1, now - d.t)
    vel.current = ((e.clientX - d.lx) * k * 1000) / dt
    d.t = now
    d.lx = e.clientX
  }
  const onUp = () => {
    drag.current = null
    if (wrap.current) wrap.current.removeAttribute("data-drag")
  }

  return (
    <div ref={wrap} className={interactive ? "bw-globe-w" : undefined} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <svg viewBox="-12 -12 224 224" aria-hidden={interactive ? undefined : true} role={interactive ? "group" : undefined} aria-label={interactive ? "Globe of dispatches. Drag to spin." : undefined}>
        <defs>
          <radialGradient id={id("sea")} cx=".36" cy=".3" r=".78">
            <stop offset="0" stopColor="#7fc4ff" />
            <stop offset=".55" stopColor="#2f7ff0" />
            <stop offset="1" stopColor="#1c3fc4" />
          </radialGradient>
          <linearGradient id={id("land")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7cf0a0" />
            <stop offset="1" stopColor="#24b875" />
          </linearGradient>
          <radialGradient id={id("shine")} cx=".32" cy=".26" r=".42">
            <stop offset="0" stopColor="#fff" stopOpacity=".75" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={id("shade")} cx=".62" cy=".66" r=".62">
            <stop offset=".55" stopColor="#0a1a55" stopOpacity="0" />
            <stop offset="1" stopColor="#0a1a55" stopOpacity=".5" />
          </radialGradient>
        </defs>
        <g transform="rotate(-16 100 100)">
          <path d="M1 100A99 24 0 0 1 199 100" fill="none" stroke="#0c1020" strokeWidth="5" strokeLinecap="round" />
        </g>
        <circle ref={(n) => { sat.current[0] = n }} r="5" fill="#ffd23f" stroke="#0c1020" strokeWidth="2" />
        <circle cx="100" cy="100" r="84" fill={u("sea")} />
        <path ref={gratRef} fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth=".5" />
        <path ref={landRef} fill={u("land")} stroke="#1a9a64" strokeWidth=".8" strokeLinejoin="round" />
        <circle cx="100" cy="100" r="84" fill={u("shade")} />
        <circle cx="100" cy="100" r="84" fill={u("shine")} />
        <circle cx="100" cy="100" r="82.5" fill="none" stroke="#bfe0ff" strokeOpacity=".55" strokeWidth="2" />
        {pins
          ? pins.map((p, i) => (
              <g key={p.city} ref={(n) => { pinRefs.current[i] = n }} data-pin="" style={{ cursor: "pointer" }} onClick={() => onPick && onPick(i)}>
                <circle r="11" fill="transparent" />
                {i === active ? <circle r="9" fill="none" stroke="#ff3f8e" strokeWidth="2" opacity=".7" /> : null}
                <rect x="-3.5" y="-3.5" width="7" height="7" fill={i === active ? "#ff3f8e" : "#ffd23f"} stroke="#0c1020" strokeWidth="1.6" shapeRendering="crispEdges" />
              </g>
            ))
          : null}
        <g transform="rotate(-16 100 100)">
          <path d="M199 100A99 24 0 0 1 1 100" fill="none" stroke="#0c1020" strokeWidth="5" strokeLinecap="round" />
          <path d="M14 86L1 101 20 105" fill="none" stroke="#0c1020" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <circle ref={(n) => { sat.current[1] = n }} r="5" fill="#ffd23f" stroke="#0c1020" strokeWidth="2" />
      </svg>
    </div>
  )
}

/* ---------------------------------------------------------------- the page */

export type BubbleWireNewsTemplateProps = {
  /** Height of the scrolling page. Any definite CSS length. */
  height?: string
  /** "auto" follows a `.dark` ancestor; "day" and "night" force an edition. */
  edition?: "auto" | "day" | "night"
  /** Called with a valid email from the footer form. Return false or throw to show the error state. */
  onSubscribe?: (email: string) => void | boolean | Promise<void | boolean>
  /** Called when a reader files a headline. */
  onPitch?: (headline: string) => void
  className?: string
}

type SpotName = "hero" | "desk" | "pitch" | "foot"

export function BubbleWireNewsTemplate(props: BubbleWireNewsTemplateProps) {
  const height = props.height ?? "100svh"
  const edition = props.edition ?? "auto"
  const uid = "bw" + React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const contentRef = React.useRef(null as HTMLDivElement | null)
  const duoRef = React.useRef(null as HTMLDivElement | null)
  const duoInRef = React.useRef(null as HTMLDivElement | null)
  const preRef = React.useRef(null as HTMLDivElement | null)
  const preSvgRef = React.useRef(null as SVGSVGElement | null)
  const wordL = React.useRef(null as SVGSVGElement | null)
  const wordR = React.useRef(null as SVGSVGElement | null)
  const spots = React.useRef({} as { [k: string]: HTMLDivElement | null })
  const skipRef = React.useRef(null as (() => void) | null)
  const curSpot = React.useRef("hero" as SpotName)
  const globeApi = React.useRef(null as GlobeApi | null)

  const [pre, setPre] = React.useState(false as boolean)
  const [pose, setPose] = React.useState("idle" as Pose)
  const [story, setStory] = React.useState(0)
  const [disp, setDisp] = React.useState(0)
  const [ticker, setTicker] = React.useState(TICKER.map((t) => ({ t, fresh: false })))
  const [pitch, setPitch] = React.useState("Kedhar ships it")
  const [filed, setFiled] = React.useState(0)
  const [pitchNote, setPitchNote] = React.useState({ msg: "", bad: false })
  const [email, setEmail] = React.useState("")
  const [mail, setMail] = React.useState({ state: "idle" as "idle" | "busy" | "done" | "bad", msg: "" })

  /* ---------- travelling anchors */
  const place = React.useCallback((name: SpotName, animate: boolean) => {
    const duo = duoRef.current
    const content = contentRef.current
    const spot = spots.current[name]
    if (!duo || !content || !spot) return
    const c = content.getBoundingClientRect()
    const s = spot.getBoundingClientRect()
    const x = s.left - c.left
    const y = s.top - c.top
    const w = s.width
    curSpot.current = name
    gsap.killTweensOf(duo, "x,y,width,opacity") // leave the preloader gloss tween alone
    if (!animate) {
      gsap.set(duo, { x, y, width: w, opacity: 1 })
      return
    }
    if (prefersReduced()) {
      gsap.to(duo, { opacity: 0, duration: 0.18, onComplete: () => { gsap.set(duo, { x, y, width: w }); gsap.to(duo, { opacity: 1, duration: 0.25 }) } })
      return
    }
    const from = { x: Number(gsap.getProperty(duo, "x")), y: Number(gsap.getProperty(duo, "y")) }
    // A jump of several screens would leave the new section empty while they travel: start them
    // just past the screen edge they come from instead.
    const vh = content.parentElement ? content.parentElement.clientHeight : 800
    if (Math.abs(y - from.y) > vh) {
      from.y = y + Math.sign(from.y - y) * vh * 0.85
      gsap.set(duo, { y: from.y })
    }
    const lift = Math.min(160, Math.abs(y - from.y) * 0.18 + 40)
    gsap.to(duo, { x, width: w, duration: 1.05, ease: "power3.inOut" })
    gsap.to(duo, {
      keyframes: [
        { y: Math.min(from.y, y) - lift + (from.y < y ? (y - from.y) * 0.35 : 0), duration: 0.5, ease: "power2.out" },
        { y, duration: 0.55, ease: "power2.in" },
      ],
    })
  }, [])

  // Which section is on screen decides where the anchors sit.
  React.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    let raf = 0
    const check = () => {
      raf = 0
      if (root.hasAttribute("data-lock")) return
      const r = root.getBoundingClientRect()
      const mid = r.top + r.height * 0.55
      let best: SpotName = curSpot.current
      root.querySelectorAll("[data-spot-sec]").forEach((sec) => {
        const b = sec.getBoundingClientRect()
        if (b.top <= mid && b.bottom > mid) best = sec.getAttribute("data-spot-sec") as SpotName
      })
      if (best !== curSpot.current) {
        place(best, true)
        setPose(best === "pitch" ? "read" : best === "foot" ? "wink" : best === "desk" ? STORIES[story].pose : "idle")
      }
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check)
    }
    root.addEventListener("scroll", onScroll, { passive: true })
    const onResize = () => place(curSpot.current, false)
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== "undefined" && contentRef.current) {
      ro = new ResizeObserver(onResize)
      ro.observe(contentRef.current)
    }
    return () => {
      root.removeEventListener("scroll", onScroll)
      if (raf) cancelAnimationFrame(raf)
      if (ro) ro.disconnect()
    }
  }, [place, story])

  // Eyes follow the pointer, eased.
  React.useEffect(() => {
    const root = rootRef.current
    if (!root || prefersReduced()) return
    let tx = 0
    let ty = 0
    let x = 0
    let y = 0
    let raf = 0
    const loop = () => {
      x += (tx - x) * 0.12
      y += (ty - y) * 0.12
      const els = root.querySelectorAll(".bw-duo .bw-eyes-f, .bw-duo .bw-eyes-p")
      els.forEach((e) => e.setAttribute("transform", "translate(" + x.toFixed(2) + " " + y.toFixed(2) + ")"))
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.02 ? requestAnimationFrame(loop) : 0
    }
    const onMove = (e: PointerEvent) => {
      const d = duoRef.current
      if (!d) return
      const r = d.getBoundingClientRect()
      const cx = r.left + r.width * 0.6
      const cy = r.top + r.height * 0.5
      const dx = e.clientX - cx
      const dy = e.clientY - cy
      const len = Math.max(1, Math.hypot(dx, dy))
      const m = Math.min(1, len / 400) * 6
      tx = (dx / len) * m
      ty = (dy / len) * m
      if (!raf) raf = requestAnimationFrame(loop)
    }
    root.addEventListener("pointermove", onMove)
    return () => {
      root.removeEventListener("pointermove", onMove)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  /* ---------- boot: lock the page for the preloader on every load */
  useIso(() => {
    const root = rootRef.current
    if (!root) return
    const compact = () => {
      if (root.clientHeight < 520) root.setAttribute("data-compact", "")
      else root.removeAttribute("data-compact")
    }
    compact()
    place("hero", false)
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(compact)
      ro.observe(root)
    }
    root.scrollTop = 0
    root.setAttribute("data-lock", "")
    root.setAttribute("data-intro", "pre")
    setPre(true)
    return () => {
      if (ro) ro.disconnect()
    }
  }, [place])

  /* ---------- the preloader */
  useIso(() => {
    if (!pre) return
    const root = rootRef.current
    const preEl = preRef.current
    const svg = preSvgRef.current
    const duo = duoRef.current
    const duoIn = duoInRef.current
    const wl = wordL.current
    const wr = wordR.current
    if (!root || !preEl || !svg || !duo || !duoIn || !wl || !wr) return
    const reduced = prefersReduced()
    const W = root.clientWidth
    const H = root.clientHeight
    preEl.style.height = H + "px"
    svg.setAttribute("viewBox", "0 0 " + W + " " + H)
    const NS = "http://www.w3.org/2000/svg"
    const mk = (tag: string, attrs: { [k: string]: string | number }, parent: Element) => {
      const n = document.createElementNS(NS, tag)
      for (const k in attrs) n.setAttribute(k, String(attrs[k]))
      parent.appendChild(n)
      return n
    }
    const css = getComputedStyle(root)
    const field = css.getPropertyValue("--bw-field").trim() || "#36c8d6"
    const soft = css.getPropertyValue("--bw-soft").trim() || "#bdf0f4"
    const ink = css.getPropertyValue("--bw-ink").trim() || "#0c1020"

    // The anchors start small inside the bubble, flat; they are the hero's own pair, scaled down (never up).
    place("hero", false)
    const rb = root.getBoundingClientRect()
    const db = duo.getBoundingClientRect()
    const mobile = W < 720 && H > W
    const preH0 = Math.min(H * 0.56, W * (mobile ? 0.58 : 0.33), 500)
    const s = Math.min(1, preH0 / Math.max(1, db.height))
    const preW = db.width * s
    const preH = db.height * s
    // pixel size follows the bubble, so every frame gets the same chunky outline
    const cell = Math.max(4, Math.round((preW * 1.14) / (mobile ? 46 : 66)))
    const cols = Math.round((preW * 1.14) / cell)
    const rows = Math.round(preH / 0.9 / cell)
    const bx = Math.round((W - cols * cell) / 2)
    const by = Math.round((H - (rows + 4) * cell) / 2)
    // the anchors sit right of centre, cut by the bubble's bottom edge, as on the sticker
    const preX = bx + (cols * cell - preW) * 0.62
    const preY = by + (rows - 1) * cell - preH
    const dx = preX - (db.left - rb.left)
    const dy = preY - (db.top - rb.top)
    duo.setAttribute("data-pre", "")

    // cloud, outline cells, counter
    const cloud = mk("g", { fill: soft }, svg)
    const puffs = [[0.2, 0.46, 0.3], [0.44, 0.3, 0.34], [0.7, 0.36, 0.3], [0.9, 0.6, 0.26], [0.12, 0.74, 0.26], [0.5, 0.66, 0.4], [0.8, 0.84, 0.22]]
    const circles = puffs.map(([px, py, pr]) => mk("circle", { cx: bx + px * cols * cell, cy: by + py * rows * cell, r: pr * rows * cell }, cloud) as SVGCircleElement)
    const sparks = mk("g", { stroke: "#fff", "stroke-width": Math.max(2, cell * 0.45), "stroke-linecap": "square", fill: "none" }, svg)
    ;[[0.08, 0.62, 1], [0.86, 0.2, 1.3], [0.62, 0.12, 0.8]].forEach(([px, py, k]) => {
      const x = bx + px * cols * cell
      const y = by + py * rows * cell
      const r = cell * 2.2 * k
      mk("path", { d: "M" + x + " " + (y - r) + "V" + (y - r * 0.35) + "M" + x + " " + (y + r * 0.35) + "V" + (y + r) + "M" + (x - r) + " " + y + "H" + (x - r * 0.35) + "M" + (x + r * 0.35) + " " + y + "H" + (x + r) }, sparks)
    })
    const tailAt = Math.round(cols * 0.72)
    // a hand-cut outline: the top edge steps up for a stretch, and a few loose pixels sit off the edges
    const ja = Math.round(cols * 0.56)
    const jb = cols - 6
    const src: Cell[] = bubbleCells(cols, rows, tailAt).map(([x, y]) => (y === 0 && x > ja && x < jb ? [x, -1] : [x, y]) as Cell)
    src.push([ja, -1], [jb, -1], [-3, Math.round(rows * 0.42)], [-2, Math.round(rows * 0.42) + 1], [cols + 1, Math.round(rows * 0.58)], [cols + 2, Math.round(rows * 0.58)])
    // the tail is a solid wedge, as on the sticker
    for (let i = 0; i < 7; i++) for (let x = tailAt + i; x <= tailAt + 5 + Math.floor(i / 3); x++) if (!src.some((c) => c[0] === x && c[1] === rows - 1 + i)) src.push([x, rows - 1 + i])
    // the headline's own cells, in page pixels
    const targets: { x: number; y: number; s: number }[] = []
    const tcells: Cell[] = []
    ;[wl, wr].forEach((sv) => {
      const r = sv.getBoundingClientRect()
      const vb = sv.viewBox.baseVal
      const k = r.width / Math.max(1, vb.width)
      const text = sv.getAttribute("data-text") || ""
      bold(text).cells.forEach(([cx, cy]) => {
        targets.push({ x: r.left - rb.left + cx * k, y: r.top - rb.top + cy * k, s: k })
        tcells.push([r.left - rb.left + cx * k, r.top - rb.top + cy * k])
      })
    })
    const map = angleMap(src.map(([x, y]) => [bx + x * cell, by + y * cell] as Cell), tcells)
    const outG = mk("g", { "shape-rendering": "crispEdges", fill: ink }, svg)
    const rects = targets.map((_, i) => {
      const c = src[map[i] < 0 ? 0 : map[i]]
      return mk("rect", { x: bx + c[0] * cell, y: by + c[1] * cell, width: cell, height: cell, opacity: 0 }, outG) as SVGRectElement
    })
    // The outline draws itself in perimeter order: the first rect that lands on each source cell shows it.
    const firstFor: { [k: number]: SVGRectElement } = {}
    map.forEach((m, i) => {
      if (m >= 0 && !firstFor[m]) firstFor[m] = rects[i]
    })
    const spare = src.map((c, i) => (firstFor[i] ? null : (mk("rect", { x: bx + c[0] * cell, y: by + c[1] * cell, width: cell, height: cell, opacity: 0 }, outG) as SVGRectElement)))
    const order = src.map((_, i) => firstFor[i] || spare[i]).filter(Boolean) as SVGRectElement[]
    const ck = Math.max(2, Math.round(cell * 0.32))
    const cnt = mk("g", { fill: ink, "shape-rendering": "crispEdges", transform: "translate(" + (bx + cell * 3) + " " + (by + (rows + 1.6) * cell) + ") scale(" + ck + ")" }, svg)
    const cntPath = mk("path", { d: "" }, cnt)
    const label = layoutPixels("Issue 214")
    const lab: Cell[] = []
    for (const g of label.glyphs) for (const c of g.cells) lab.push([c[0], c[1]] as Cell)
    mk("path", { d: cellsPath(lab), transform: "translate(22 0)" }, cnt)
    const setCount = (v: number) => {
      const l = layoutPixels(pad3(v))
      const cs: Cell[] = []
      for (const g of l.glyphs) for (const c of g.cells) cs.push([c[0], c[1]] as Cell)
      cntPath.setAttribute("d", cellsPath(cs))
    }
    setCount(0)
    gsap.set(duoIn, { x: dx, y: dy, scale: s, opacity: 0 })
    gsap.set(duo, { ["--bw-g" as string]: 0 })

    let done = false
    let warm = 0
    const tl = gsap.timeline({ paused: true })
    const finish = () => {
      if (done) return
      done = true
      if (warm) cancelAnimationFrame(warm)
      tl.kill()
      gsap.set(duoIn, { x: 0, y: 0, scale: 1, opacity: 1 })
      gsap.set(duo, { ["--bw-g" as string]: 1 })
      duo.removeAttribute("data-pre")
      root.removeAttribute("data-lock")
      root.setAttribute("data-intro", "go")
      setPose("idle")
      setPre(false)
    }
    skipRef.current = finish
    // Rasterise the glossy layers (blur filters) once, invisibly, before anything moves: their first paint
    // otherwise stalls a frame for a few hundred ms in the middle of the hand-off.
    const warmThenPlay = (g: number, o = 0) => {
      gsap.set(duo, { ["--bw-g" as string]: Math.max(g, 0.004) })
      gsap.set(duoIn, { opacity: Math.max(o, 0.004) })
      warm = requestAnimationFrame(() => {
        warm = requestAnimationFrame(() => {
          warm = 0
          gsap.set(duo, { ["--bw-g" as string]: g })
          gsap.set(duoIn, { opacity: o })
          tl.play()
        })
      })
    }

    if (reduced) {
      // A still sticker with the anchors inside it. It fades out whole, then the hero fades in: nothing moves.
      order.forEach((r) => r.setAttribute("opacity", "1"))
      setCount(100)
      tl.to([cnt, outG, cloud, sparks, duoIn], { opacity: 0, duration: 0.3 }, 1.1)
      tl.set(duoIn, { x: 0, y: 0, scale: 1 }, 1.42)
      tl.set(duo, { ["--bw-g" as string]: 1 }, 1.42)
      tl.add(() => root.setAttribute("data-intro", "go"), 1.42)
      tl.to(preEl, { opacity: 0, duration: 0.35 }, 1.42)
      tl.to(duoIn, { opacity: 1, duration: 0.35 }, 1.5)
      tl.add(finish, 1.9)
      warmThenPlay(0, 1)
    } else {
      const counter = { v: 0 }
      // 0 to 1.45 s: the outline stamps in around the bubble while the issue loads
      tl.to(counter, { v: 100, duration: 1.45, ease: "power1.inOut", onUpdate: () => setCount(counter.v) }, 0)
      tl.to(order, { attr: { opacity: 1 }, duration: 0.01, stagger: 1.4 / Math.max(1, order.length) }, 0)
      gsap.set(sparks, { opacity: 0 })
      tl.to(sparks, { opacity: 1, duration: 0.4 }, 1.0)
      tl.to(sparks, { opacity: 0, duration: 0.25 }, 1.95)
      // 0.35 s: the cloud puffs up behind
      circles.forEach((c, i) => {
        const r0 = Number(c.getAttribute("r"))
        gsap.set(c, { attr: { r: r0 * 0.4 }, opacity: 0 })
        tl.to(c, { attr: { r: r0 }, opacity: 1, duration: 0.6, ease: "power3.out" }, 0.35 + i * 0.05)
      })
      // 0.7 s: the anchors rise into the bubble
      gsap.set(duoIn, { y: dy + 26 })
      tl.to(duoIn, { y: dy, opacity: 1, duration: 0.55, ease: "power3.out" }, 0.7)
      tl.add(() => setPose("wink"), 1.3)
      tl.add(() => setPose("cheer"), 1.75)
      // 1.95 s: hand-off. The counter goes first, then the cloud floods the screen with the hero field,
      // the outline flies apart into the headline, and the anchors gain their gloss on the way to their seat.
      tl.to(cnt, { opacity: 0, duration: 0.2 }, 1.95)
      const cover = Math.hypot(W, H)
      circles.forEach((c, i) => {
        tl.to(c, { attr: { r: cover * (0.75 + i * 0.04) }, duration: 0.9, ease: "power2.inOut" }, 2.0 + i * 0.03)
      })
      tl.to(cloud, { attr: { fill: field }, duration: 0.7, ease: "power1.inOut" }, 2.05)
      spare.forEach((r) => {
        if (r) tl.to(r, { attr: { opacity: 0 }, duration: 0.25 }, 2.0)
      })
      rects.forEach((r, i) => {
        const t = targets[i]
        tl.to(r, { attr: { opacity: 1, x: t.x, y: t.y, width: t.s, height: t.s }, duration: 0.8, ease: "power3.inOut" }, 2.05 + (t.x / Math.max(1, W)) * 0.22)
      })
      tl.to(duoIn, { x: 0, y: 0, scale: 1, duration: 0.95, ease: "power3.inOut" }, 2.05)
      tl.to(duo, { ["--bw-g" as string]: 1, duration: 0.7, ease: "power1.inOut" }, 2.2)
      tl.add(() => {
        // The flying pixels now sit exactly on the headline: show it under them, then lift the sheet.
        root.setAttribute("data-intro", "go")
        setPose("idle")
      }, 3.1)
      tl.set(preEl, { opacity: 0 }, 3.12)
      tl.add(finish, 3.15)
      warmThenPlay(0)
    }
    const onKey = () => finish()
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      skipRef.current = null
      if (warm) cancelAnimationFrame(warm)
      tl.kill()
      while (svg.firstChild) svg.removeChild(svg.firstChild)
    }
  }, [pre, place])

  /* ---------- ticker: drifts, pauses on hover, drags to scrub */
  const tickRef = React.useRef(null as HTMLDivElement | null)
  const trackRef = React.useRef(null as HTMLDivElement | null)
  React.useEffect(() => {
    const band = tickRef.current
    const track = trackRef.current
    if (!band || !track) return
    const reduced = prefersReduced()
    let off = 0
    let raf = 0
    let last = performance.now()
    let hover = false
    let drag: { x: number; o: number } | null = null
    let visible = true
    const half = () => track.scrollWidth / 2
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      if (visible && !hover && !drag && !reduced) off -= 60 * dt
      const h = half()
      if (h > 0) {
        while (off <= -h) off += h
        while (off > 0) off -= h
      }
      track.style.transform = "translate3d(" + off.toFixed(2) + "px,0,0)"
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    const enter = () => (hover = true)
    const leave = () => (hover = false)
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, o: off }
      band.setPointerCapture(e.pointerId)
      band.setAttribute("data-drag", "")
    }
    const move = (e: PointerEvent) => {
      if (drag) off = drag.o + (e.clientX - drag.x)
    }
    const up = () => {
      drag = null
      band.removeAttribute("data-drag")
    }
    band.addEventListener("pointerenter", enter)
    band.addEventListener("pointerleave", leave)
    band.addEventListener("pointerdown", down)
    band.addEventListener("pointermove", move)
    band.addEventListener("pointerup", up)
    band.addEventListener("pointercancel", up)
    let io: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((es) => (visible = es.some((e) => e.isIntersecting)))
      io.observe(band)
    }
    return () => {
      cancelAnimationFrame(raf)
      if (io) io.disconnect()
      band.removeEventListener("pointerenter", enter)
      band.removeEventListener("pointerleave", leave)
      band.removeEventListener("pointerdown", down)
      band.removeEventListener("pointermove", move)
      band.removeEventListener("pointerup", up)
      band.removeEventListener("pointercancel", up)
    }
  }, [])

  /* ---------- the desk: peel a sticker off the sheet, stick it on the front page */
  const sheetRefs = React.useRef([] as (HTMLButtonElement | null)[])
  const leadRef = React.useRef(null as HTMLDivElement | null)
  const pageRef = React.useRef(null as HTMLDivElement | null)
  const flight = React.useRef(null as null | { i: number; from: DOMRect; rot: number; old: number; back: DOMRect | null })
  const dragS = React.useRef(null as null | { i: number; x: number; y: number; moved: boolean; lx: number; t: number; rot: number })
  const justDragged = React.useRef(false)
  const [hot, setHot] = React.useState(false as boolean)

  React.useEffect(() => {
    if (curSpot.current === "desk") setPose(STORIES[story].pose)
  }, [story])

  const commitStory = (i: number, rot: number) => {
    if (i === story) return
    const el = sheetRefs.current[i]
    const lead = leadRef.current
    if (el) flight.current = { i, from: el.getBoundingClientRect(), rot: TILT[i] + rot, old: story, back: lead ? lead.getBoundingClientRect() : null }
    setStory(i)
  }
  useIso(() => {
    const f = flight.current
    if (!f) return
    flight.current = null
    const el = sheetRefs.current[f.i]
    if (el) gsap.set(el, { x: 0, y: 0, rotation: 0, clearProps: "zIndex" })
    if (prefersReduced()) return
    const lead = leadRef.current
    if (lead) {
      // the lead sticker starts exactly where the peeled one was let go, then slaps down on the page
      const to = lead.getBoundingClientRect()
      gsap.fromTo(
        lead,
        { x: f.from.left + f.from.width / 2 - (to.left + to.width / 2), y: f.from.top + f.from.height / 2 - (to.top + to.height / 2), rotation: f.rot + 4, scale: f.from.width / Math.max(1, to.width), zIndex: 7 },
        { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.8, delay: 0.1, ease: "power3.inOut", onComplete: () => { gsap.set(lead, { clearProps: "zIndex" }) } },
      )
    }
    const back = sheetRefs.current[f.old]
    if (back && f.back) {
      // the story it replaces peels off the page and goes back to its slot
      const to = back.getBoundingClientRect()
      gsap.fromTo(
        back,
        { x: f.back.left + f.back.width / 2 - (to.left + to.width / 2), y: f.back.top + f.back.height / 2 - (to.top + to.height / 2), rotation: -4 - TILT[f.old], scale: f.back.width / Math.max(1, to.width), zIndex: 6 },
        { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.7, ease: "power3.out", onComplete: () => { gsap.set(back, { clearProps: "zIndex" }) } },
      )
    }
  }, [story])

  const overPage = (x: number, y: number) => {
    const p = pageRef.current
    if (!p) return false
    const r = p.getBoundingClientRect()
    return x > r.left && x < r.right && y > r.top && y < r.bottom
  }
  const stickDown = (e: React.PointerEvent, i: number) => {
    if (i === story || e.pointerType === "touch" || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragS.current = { i, x: e.clientX, y: e.clientY, moved: false, lx: e.clientX, t: performance.now(), rot: 0 }
  }
  const stickMove = (e: React.PointerEvent) => {
    const d = dragS.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 6) return
    const el = e.currentTarget as HTMLElement
    if (!d.moved) {
      d.moved = true
      el.setAttribute("data-lift", "")
    }
    const now = performance.now()
    const v = (e.clientX - d.lx) / Math.max(1, now - d.t)
    d.lx = e.clientX
    d.t = now
    d.rot += (Math.max(-14, Math.min(14, v * 18)) - d.rot) * 0.25
    gsap.set(el, { x: dx, y: dy, rotation: d.rot, zIndex: 6 })
    const h = overPage(e.clientX, e.clientY)
    if (h !== hot) setHot(h)
  }
  const stickUp = (e: React.PointerEvent) => {
    const d = dragS.current
    dragS.current = null
    if (!d || !d.moved) return
    const el = e.currentTarget as HTMLElement
    el.removeAttribute("data-lift")
    justDragged.current = true
    setHot(false)
    if (overPage(e.clientX, e.clientY)) commitStory(d.i, d.rot)
    else gsap.to(el, { x: 0, y: 0, rotation: 0, duration: 0.55, ease: "back.out(1.6)", onComplete: () => { gsap.set(el, { clearProps: "zIndex" }) } })
  }
  const stickClick = (i: number) => {
    if (justDragged.current) {
      justDragged.current = false
      return
    }
    commitStory(i, 0)
  }

  /* ---------- the wire: the pin facing you speaks */
  const wireRef = React.useRef(null as HTMLElement | null)
  const orbRef = React.useRef(null as HTMLDivElement | null)
  const callRef = React.useRef(null as HTMLDivElement | null)
  const stemRef = React.useRef(null as SVGPathElement | null)
  const stampsRef = React.useRef(null as HTMLDivElement | null)
  const dispRef = React.useRef(0)
  const lockUntil = React.useRef(0)
  const onGlobeFrame = (pts: PinPt[]) => {
    const orb = orbRef.current
    const call = callRef.current
    const sec = wireRef.current
    if (!orb || !call || !sec || !pts.length) return
    let cur = dispRef.current
    if (performance.now() > lockUntil.current) {
      let best = -1
      let bd = 9
      pts.forEach((p, i) => {
        if (p.on && p.d < bd) {
          bd = p.d
          best = i
        }
      })
      if (best >= 0 && best !== cur && (!pts[cur].on || bd < pts[cur].d - 0.2)) {
        cur = best
        dispRef.current = best
        setDisp(best)
      }
    }
    const p = pts[cur]
    const s = orb.offsetWidth / 224
    const px = orb.offsetLeft + (p.x + 12) * s
    const py = orb.offsetTop + (p.y + 12) * s
    const cw = call.offsetWidth
    const ch = call.offsetHeight
    const W = sec.clientWidth
    const gut = parseFloat(getComputedStyle(sec).paddingLeft) || 16
    const cx = Math.max(gut, Math.min(W - cw - gut, px - cw / 2))
    // on phones the stamps sit in the flow above the globe: never cover them
    const stamps = stampsRef.current
    const floor = stamps && getComputedStyle(stamps).position !== "absolute" ? stamps.offsetTop + stamps.offsetHeight + 10 : 8
    const cy = Math.max(floor, py - ch - 64)
    call.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)"
    const vis = p.on && p.d < 1.25 && py < sec.clientHeight - 20 && py > cy + ch + 24
    call.style.opacity = vis ? "1" : "0"
    const st = stemRef.current
    if (st) {
      const tx = cx + cw / 2 + 12
      const ty = cy + ch + 18
      st.setAttribute("d", vis ? "M" + tx.toFixed(1) + " " + ty.toFixed(1) + "L" + px.toFixed(1) + " " + (py - 8).toFixed(1) : "")
    }
  }

  const pickDispatch = (i: number) => {
    dispRef.current = i
    lockUntil.current = performance.now() + 6000
    setDisp(i)
    if (globeApi.current) globeApi.current.focus(DISPATCHES[i].lon, DISPATCHES[i].lat)
  }

  /* ---------- pitch */
  const lines = wrapPitch(pitch.trim() ? pitch : " ")
  const pitchLayout = React.useMemo(() => {
    const ls = lines.map((l) => bold(l))
    const W = Math.max(56, ...ls.map((l) => l.w))
    return { W, ls }
  }, [lines.join("|")])
  const prevLen = React.useRef(pitch.length)
  React.useEffect(() => {
    prevLen.current = pitch.length
  }, [pitch])

  const padRef = React.useRef(null as HTMLDivElement | null)
  const wallRef = React.useRef(null as HTMLDivElement | null)
  const [wall, setWall] = React.useState(CHIPS.slice())
  const wallFlip = React.useRef(null as null | { pad: DOMRect; rects: { [k: string]: DOMRect } })
  const typeT = React.useRef(0)
  const typing = () => {
    if (curSpot.current !== "pitch") return
    setPose("gasp")
    window.clearTimeout(typeT.current)
    typeT.current = window.setTimeout(() => setPose(curSpot.current === "pitch" ? "read" : "idle"), 650)
  }
  useIso(() => {
    const f = wallFlip.current
    const row = wallRef.current
    if (!f || !row) return
    wallFlip.current = null
    if (prefersReduced()) return
    row.querySelectorAll("[data-k]").forEach((n, idx) => {
      const el = n as HTMLElement
      const k = el.getAttribute("data-k") || ""
      const r = el.getBoundingClientRect()
      const was = f.rects[k]
      if (idx === 0 && !was) {
        // the new sticker pops off the bubble and flies to the wall
        const fx = f.pad.left + f.pad.width / 2 - (r.left + r.width / 2)
        const fy = f.pad.top + f.pad.height * 0.45 - (r.top + r.height / 2)
        gsap.fromTo(el, { x: fx, y: fy, rotation: -12, opacity: 0, zIndex: 6 }, { x: 0, y: 0, rotation: 0, duration: 0.85, ease: "power3.inOut", onComplete: () => { gsap.set(el, { clearProps: "zIndex" }) } })
        gsap.to(el, { opacity: 1, duration: 0.2 })
      } else if (was) {
        gsap.fromTo(el, { x: was.left - r.left, y: was.top - r.top }, { x: 0, y: 0, duration: 0.6, delay: 0.1, ease: "power3.inOut" })
      }
    })
  }, [wall])

  const filePitch = (e: React.FormEvent) => {
    e.preventDefault()
    const t = pitch.trim()
    if (t.length < 3) {
      setPitchNote({ msg: "Give the desk at least three letters to work with.", bad: true })
      return
    }
    setFiled((n) => n + 1)
    const pad = padRef.current
    const row = wallRef.current
    if (pad && row) {
      const rects: { [k: string]: DOMRect } = {}
      row.querySelectorAll("[data-k]").forEach((n) => { rects[n.getAttribute("data-k") || ""] = n.getBoundingClientRect() })
      wallFlip.current = { pad: pad.getBoundingClientRect(), rects }
    }
    setWall((w) => [t].concat(w.filter((x) => x !== t)).slice(0, 6))
    setTicker((tk) => [{ t: "Reader pitch: " + t, fresh: true }, ...tk.map((x) => ({ t: x.t, fresh: false }))].slice(0, 7))
    setPitchNote({ msg: "Pressed. It's on the wall below and running on the ticker up top.", bad: false })
    setPose("cheer")
    window.setTimeout(() => setPose(curSpot.current === "pitch" ? "read" : "idle"), 1900)
    if (props.onPitch) props.onPitch(t)
  }

  /* ---------- subscribe: a pixel envelope flies up to Ping's antenna */
  const footRef = React.useRef(null as HTMLElement | null)
  const subBtnRef = React.useRef(null as HTMLButtonElement | null)
  const envRef = React.useRef(null as SVGSVGElement | null)
  const sendEnvelope = () => {
    const foot = footRef.current
    const btn = subBtnRef.current
    const env = envRef.current
    const duo = spots.current.foot // where the anchors sit (they may still be flying in)
    if (!foot || !btn || !env || !duo || prefersReduced()) {
      setPose("cheer")
      return
    }
    const f = foot.getBoundingClientRect()
    const b = btn.getBoundingClientRect()
    const d = duo.getBoundingClientRect()
    const x0 = b.left + b.width / 2 - f.left - 15
    const y0 = b.top - f.top - 10
    const x1 = d.left + d.width * 0.63 - f.left - 15
    const y1 = d.top + d.height * 0.02 - f.top
    gsap.killTweensOf(env)
    gsap.set(env, { x: x0, y: y0, rotation: 0, scale: 1, opacity: 1 })
    gsap.to(env, { x: x1, duration: 0.9, ease: "power2.inOut" })
    gsap.to(env, { keyframes: [{ y: Math.min(y0, y1) - 90, rotation: -14, duration: 0.45, ease: "power2.out" }, { y: y1, rotation: 6, scale: 0.6, duration: 0.45, ease: "power2.in" }] })
    gsap.to(env, { opacity: 0, duration: 0.2, delay: 0.88, onComplete: () => setPose("cheer") })
  }

  /* ---------- subscribe */
  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault()
    const v = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
      setMail({ state: "bad", msg: "That address is missing something. Try name@example.com." })
      return
    }
    setMail({ state: "busy", msg: "Sending..." })
    try {
      const ok = props.onSubscribe ? await props.onSubscribe(v) : await new Promise((r) => window.setTimeout(() => r(true), 700))
      if (ok === false) throw new Error("no")
      setMail({ state: "done", msg: "You're on the list. First edition lands at 7." })
      setEmail("")
      sendEnvelope()
    } catch {
      setMail({ state: "bad", msg: "The desk couldn't take that one. Try again in a moment." })
    }
  }

  const goTo = (id: string) => {
    const root = rootRef.current
    if (!root) return
    const el = id === "top" ? null : (root.querySelector("#" + uid + id) as HTMLElement | null)
    root.scrollTo({ top: el ? el.offsetTop : 0, behavior: prefersReduced() ? "auto" : "smooth" })
  }

  const spotRef = (name: SpotName) => (n: HTMLDivElement | null) => {
    spots.current[name] = n
  }

  const tickerItems = ticker.concat(ticker)

  return (
    <div
      ref={rootRef}
      className={"bw" + (props.className ? " " + props.className : "")}
      data-edition={edition}
      style={{ height, ["--bw-h" as string]: height, overflowY: "auto", overflowX: "hidden" } as React.CSSProperties}
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="bw-content" ref={contentRef}>
        {pre ? (
          <div className="bw-pre" ref={preRef} onClick={() => skipRef.current && skipRef.current()} aria-hidden="true">
            <svg ref={preSvgRef} />
            <span className="bw-pre-skip">Click to skip</span>
          </div>
        ) : null}
        <div className="bw-duo" ref={duoRef} style={{ ["--bw-g" as string]: 1 } as React.CSSProperties}>
          <div className="bw-duo-in" ref={duoInRef}>
            <Mascots pose={pose} uid={uid + "m"} />
          </div>
        </div>

        {/* hero */}
        <section className="bw-hero" data-spot-sec="hero" style={{ minHeight: height } as React.CSSProperties}>
          <nav className="bw-nav bw-gut bw-in" style={{ ["--d" as string]: "0ms" } as React.CSSProperties} aria-label="Main">
            <button className="bw-logo" type="button" onClick={() => goTo("top")} aria-label="Bubble Wire, back to top">
              <Px text="Bubble Wire" />
            </button>
            <div className="bw-links">
              <button type="button" onClick={() => goTo("desk")}>The desk</button>
              <button type="button" onClick={() => goTo("wire")}>On the wire</button>
              <button type="button" onClick={() => goTo("pitch")}>Pitch</button>
            </div>
            <button type="button" className="bw-sub" onClick={() => goTo("foot")}>
              Subscribe <Arrow />
            </button>
          </nav>
          <div className="bw-stage bw-gut">
            <div className="bw-globe-h bw-in" style={{ ["--d" as string]: "320ms" } as React.CSSProperties}>
              <Globe uid={uid + "gh"} speed={14} />
            </div>
            <Sparkle className="bw-spark-h bw-in" style={{ left: "9%", top: "24%", ["--d" as string]: "360ms" } as React.CSSProperties} />
            <Sparkle className="bw-spark-h bw-in" style={{ right: "33%", top: "16%", ["--d" as string]: "420ms" } as React.CSSProperties} />
            <h1 className="bw-sr">Fresh Press: news from the desk of Kedhareswer</h1>
            <div className="bw-hrow">
              <div className="bw-side bw-side-l">
                <svg ref={wordL} className="bw-px bw-word bw-hl" data-text="[Fresh" viewBox={"0 0 " + bold("[Fresh").w + " " + BOLD_ROWS} aria-hidden="true">
                  <path d={cellsPath(bold("[Fresh").cells)} />
                </svg>
                <p className="bw-lede bw-in" style={{ ["--d" as string]: "160ms" } as React.CSSProperties}>
                  Kedhareswer's newsroom for design, code and the odd experiment. Two anchors read you the day in under a minute.
                </p>
              </div>
              <div className="bw-spot" ref={spotRef("hero")} />
              <div className="bw-side bw-side-r">
                <svg ref={wordR} className="bw-px bw-word bw-hl" data-text="Press]" viewBox={"0 0 " + bold("Press]").w + " " + BOLD_ROWS} aria-hidden="true">
                  <path d={cellsPath(bold("Press]").cells)} />
                </svg>
                <button type="button" className="bw-cta bw-in" style={{ ["--d" as string]: "240ms" } as React.CSSProperties} onClick={() => goTo("desk")}>
                  Read today's issue <Arrow />
                </button>
              </div>
            </div>
          </div>
          <div className="bw-tick bw-in" ref={tickRef} style={{ ["--d" as string]: "280ms" } as React.CSSProperties} role="marquee" aria-label={"Ticker: " + ticker.map((x) => x.t).join(". ")}>
            <div className="bw-tick-track" ref={trackRef} aria-hidden="true">
              {tickerItems.map((x, i) => (
                <div className="bw-tick-item" key={i} data-new={x.fresh ? "" : undefined}>
                  <Px text={x.t} />
                  <svg className="bw-px" viewBox="0 0 5 7" width="5" height="7" style={{ color: "var(--bw-pink)", height: "clamp(9px,1cqw,12px)" } as React.CSSProperties}>
                    <path d={cellsPath([[2, 1], [2, 2], [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [2, 4], [2, 5], [1, 2], [3, 2], [1, 4], [3, 4]])} />
                  </svg>
                </div>
              ))}
            </div>
            <span className="bw-tick-tag" aria-hidden="true">Live</span>
          </div>
        </section>

        {/* the desk */}
        <section className="bw-sec bw-gut bw-desk" id={uid + "desk"} data-spot-sec="desk">
          <span className="bw-cloud" aria-hidden="true" style={{ left: "-6%", top: "8%", width: "34cqw", height: "34cqw" } as React.CSSProperties} />
          <span className="bw-cloud" aria-hidden="true" style={{ left: "18%", top: "-10%", width: "22cqw", height: "22cqw" } as React.CSSProperties} />
          <span className="bw-cloud" aria-hidden="true" style={{ right: "-8%", bottom: "-14%", width: "30cqw", height: "30cqw" } as React.CSSProperties} />
          <div className="bw-desk-grid">
            <div className="bw-sheet">
              <div className="bw-sheet-top">
                <Px text="01 The desk" boldFace />
                <span>Peel a story off the sheet and stick it on the front page.</span>
              </div>
              <div className="bw-slots" role="group" aria-label="Today's stories">
                {STORIES.map((st, i) => (
                  <div key={i} className="bw-slot" data-empty={i === story ? "" : undefined}>
                    <span className="bw-slot-ghost" aria-hidden="true">On the page</span>
                    <button
                      ref={(n) => { sheetRefs.current[i] = n }}
                      type="button"
                      className="bw-chip-s bw-stk"
                      style={{ ["--r" as string]: TILT[i] + "deg" } as React.CSSProperties}
                      aria-pressed={i === story}
                      aria-label={"Put on the front page: " + st.head}
                      tabIndex={i === story ? -1 : 0}
                      onPointerDown={(e) => stickDown(e, i)}
                      onPointerMove={stickMove}
                      onPointerUp={stickUp}
                      onPointerCancel={stickUp}
                      onClick={() => stickClick(i)}
                    >
                      <StoryStk st={st} i={i} />
                      <span className="bw-peel" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div className="bw-page" ref={pageRef} data-hot={hot ? "" : undefined}>
              <span className="bw-drop" aria-hidden="true" />
              <h2 className="bw-sr">The desk: today's front page</h2>
              <Px text="Bubble Wire" boldFace className="bw-mast" />
              <div className="bw-mast-rule">
                <span>No. 214</span>
                <span>From Kedhareswer's desk</span>
                <span>Morning edition</span>
              </div>
              <div className="bw-lead">
                <div className="bw-lead-slot">
                  <div className="bw-chip-s bw-stk" ref={leadRef} aria-hidden="true">
                    <StoryStk st={STORIES[story]} i={story} />
                  </div>
                </div>
                <div className="bw-lead-txt" key={story} aria-live="polite">
                  <h3 className="bw-rise">{STORIES[story].head}</h3>
                  <p className="bw-rise" style={{ animationDelay: "80ms" } as React.CSSProperties}>{STORIES[story].dek}</p>
                  <div className="bw-by bw-rise" style={{ animationDelay: "150ms" } as React.CSSProperties}>
                    <i style={{ background: STORIES[story].by === "Ping" ? "#2563ff" : "#25d79e" } as React.CSSProperties} />
                    Read by {STORIES[story].by} / {STORIES[story].time}
                  </div>
                </div>
              </div>
              <div className="bw-cols" aria-hidden="true">
                {[0, 1, 2].map((c) => (
                  <div key={c}>
                    {[96, 88, 100, 72, 94, 60].map((w, k) => (
                      <i key={k} style={{ width: ((w + c * 7 + k * 3) % 41) + 60 + "%" } as React.CSSProperties} />
                    ))}
                  </div>
                ))}
              </div>
              <div className="bw-spot" ref={spotRef("desk")} />
            </div>
          </div>
        </section>

        {/* on the wire */}
        <section className="bw-wire bw-gut" id={uid + "wire"} ref={wireRef}>
          {STARS.map((s, i) => (
            <span key={i} className="bw-star" aria-hidden="true" style={{ left: s[0] + "%", top: s[1] + "%", animationDelay: s[2] + "s" } as React.CSSProperties} />
          ))}
          <div className="bw-wire-sub">
            <Px text="02" boldFace />
            <span>Drag the globe. Dispatches pop up as they come round.</span>
          </div>
          <h2 className="bw-sr">On the wire</h2>
          <Px text="On the wire" boldFace className="bw-wire-title" />
          <div className="bw-stamps" ref={stampsRef}>
            {[0, 2].map((c) => (
              <div key={c} className="bw-stamp-col">
                {DISPATCHES.slice(c, c + 2).map((d, k) => {
                  const i = c + k
                  return (
                    <button key={d.city} type="button" className="bw-stamp" style={{ ["--r" as string]: [-5, 4, 5, -3][i] + "deg" } as React.CSSProperties} aria-pressed={i === disp} onClick={() => pickDispatch(i)}>
                      <span className="bw-stamp-in" style={{ ["--c" as string]: ["#ffd23f", "#a8f2f7", "#7cf0a0", "#ffc2dc"][i] } as React.CSSProperties}>
                        <Px text={d.city} />
                        <span>{d.client} / {d.time}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
          <div className="bw-orb" ref={orbRef}>
            <Globe uid={uid + "gw"} interactive pins={DISPATCHES} active={disp} onPick={pickDispatch} onFrame={onGlobeFrame} apiRef={globeApi} speed={5} />
          </div>
          <svg className="bw-stem" aria-hidden="true">
            <path ref={stemRef} fill="none" stroke="#ffffff" strokeWidth="3" strokeDasharray="5 5" />
          </svg>
          <div className="bw-call" ref={callRef} aria-live="polite">
            <div className="bw-call-pop" key={disp}>
              <Bubble cell={5} tailAt={0.5}>
                <div className="bw-call-in">
                  <div className="bw-call-top">
                    <Px text={DISPATCHES[disp].client + " / " + DISPATCHES[disp].city} />
                    <Px text={DISPATCHES[disp].time} />
                  </div>
                  <p>{DISPATCHES[disp].head}</p>
                </div>
              </Bubble>
            </div>
          </div>
        </section>

        {/* pitch */}
        <section className="bw-sec bw-gut bw-pitch" id={uid + "pitch"} data-spot-sec="pitch">
          <div className="bw-pitch-grid">
            <div>
              <form onSubmit={filePitch} noValidate>
                <div className="bw-pad" ref={padRef}>
                  <div className="bw-tag bw-stk">
                    <Px text="03" boldFace />
                    <h2>Pitch a headline</h2>
                  </div>
                  <Bubble cell={7} tailAt={0.84}>
                    <svg className="bw-px bw-pitch-out" viewBox={"0 0 " + pitchLayout.W + " " + (BOLD_ROWS * 2 + 2)} role="img" aria-label={pitch || "Empty headline"}>
                      {pitchLayout.ls.map((l, li) => {
                        const ox = Math.round((pitchLayout.W - l.w) / 2)
                        const oy = (pitchLayout.ls.length === 1 ? (BOLD_ROWS + 2) / 2 : 0) + li * (BOLD_ROWS + 2)
                        const lastLine = li === pitchLayout.ls.length - 1
                        return (
                          <g key={li} transform={"translate(" + ox + " " + oy + ")"}>
                            {l.glyphs.map((g, gi) => (
                              <path key={gi + ":" + g.x + ":" + lines[li]} data-pop="" d={cellsPath(g.cells)} style={{ animationDelay: gi * 22 + "ms" } as React.CSSProperties} />
                            ))}
                            {lastLine ? <rect className="bw-caret" x={pitch.trim() ? l.w + 1 : Math.round(l.w / 2)} y="1" width="2" height={BOLD_ROWS - 2} /> : null}
                          </g>
                        )
                      })}
                    </svg>
                    {filed ? (
                      <span className="bw-filed" key={filed} aria-hidden="true">
                        <Px text="FILED" boldFace />
                      </span>
                    ) : null}
                  </Bubble>
                  <label className="bw-sr" htmlFor={uid + "pin"}>Your headline</label>
                  <input
                    id={uid + "pin"}
                    className="bw-pad-in"
                    value={pitch}
                    maxLength={22}
                    autoComplete="off"
                    spellCheck={false}
                    aria-invalid={pitchNote.bad}
                    aria-describedby={uid + "pnote"}
                    onChange={(e) => {
                      setPitch(sanitizePitch(e.target.value, can))
                      if (pitchNote.msg) setPitchNote({ msg: "", bad: false })
                      typing()
                    }}
                  />
                </div>
                <div className="bw-press">
                  <button className="bw-press-btn bw-stk" type="submit">
                    Press it <Arrow />
                  </button>
                  <span className="bw-hint">Click the bubble and type. It sets itself in pixels, up to 22 letters.</span>
                </div>
              </form>
              <p className="bw-note" id={uid + "pnote"} data-bad={pitchNote.bad ? "" : undefined} aria-live="polite">{pitchNote.msg}</p>
              <div className="bw-wall">
                <div className="bw-wall-h">
                  <Px text="Tomorrow" boldFace />
                  <span>Stuck on the wall</span>
                </div>
                <div className="bw-wall-row" ref={wallRef}>
                  {wall.map((w, k) => (
                    <button
                      key={w}
                      data-k={w}
                      type="button"
                      className="bw-wall-s bw-stk"
                      style={{ ["--r" as string]: ((hashStr(w) % 11) - 5) + "deg" } as React.CSSProperties}
                      aria-label={"Set this headline: " + w}
                      onClick={() => { setPitch(sanitizePitch(w, can)); setPitchNote({ msg: "", bad: false }) }}
                    >
                      <Bubble cell={4} tailAt={k % 2 ? 0.72 : 0.2}>
                        <Px text={w} />
                      </Bubble>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="bw-pitch-side">
              <div className="bw-spot" ref={spotRef("pitch")} />
            </div>
          </div>
        </section>

        {/* footer */}
        <footer className="bw-foot" id={uid + "foot"} data-spot-sec="foot" ref={footRef}>
          <div className="bw-foot-top bw-gut">
            <div className="bw-spot" ref={spotRef("foot")} />
            <div className="bw-say">
              <Bubble cell={6} tailAt={0.06}>
                <div className="bw-say-in">
                  <h2 className="bw-sr">Get the morning edition</h2>
                  {mail.state === "done" ? <Px text="See you at 7" boldFace className="bw-say-h bw-rise" /> : <Px text="Get it at 7" boldFace className="bw-say-h" />}
                  <p className="bw-say-l">One email at 7 with three stories from Kedhareswer's desk. No noise, and one tap to unsubscribe.</p>
                  <form className="bw-form" onSubmit={subscribe} noValidate>
                    <label className="bw-sr" htmlFor={uid + "mail"}>Email address</label>
                    <input
                      id={uid + "mail"}
                      className="bw-field"
                      type="email"
                      value={email}
                      placeholder="you@example.com"
                      aria-invalid={mail.state === "bad"}
                      aria-describedby={uid + "mnote"}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        if (mail.state === "bad") setMail({ state: "idle", msg: "" })
                      }}
                    />
                    <button className="bw-btn" type="submit" ref={subBtnRef} disabled={mail.state === "busy"}>{mail.state === "busy" ? "Sending" : "Subscribe"}</button>
                  </form>
                  <p className="bw-note" id={uid + "mnote"} data-bad={mail.state === "bad" ? "" : undefined} aria-live="polite">{mail.msg}</p>
                </div>
              </Bubble>
            </div>
            <nav className="bw-links-s" aria-label="Footer">
              <span className="bw-ls-h">Sections</span>
              <button type="button" className="bw-ls" style={{ ["--c" as string]: "#36c8d6", ["--r" as string]: "-4deg" } as React.CSSProperties} onClick={() => goTo("desk")}>The desk</button>
              <button type="button" className="bw-ls" style={{ ["--c" as string]: "#ffd23f", ["--r" as string]: "3deg" } as React.CSSProperties} onClick={() => goTo("wire")}>On the wire</button>
              <button type="button" className="bw-ls" style={{ ["--c" as string]: "#7cf0a0", ["--r" as string]: "-2deg" } as React.CSSProperties} onClick={() => goTo("pitch")}>Pitch a headline</button>
              <span className="bw-ls-h">Elsewhere</span>
              <a className="bw-ls" href="#" style={{ ["--c" as string]: "#ffc2dc", ["--r" as string]: "4deg" } as React.CSSProperties}>Instagram</a>
              <a className="bw-ls" href="#" style={{ ["--c" as string]: "#b9ccff", ["--r" as string]: "-3deg" } as React.CSSProperties}>LinkedIn</a>
              <a className="bw-ls" href="#" style={{ ["--c" as string]: "#ffffff", ["--r" as string]: "2deg" } as React.CSSProperties}>GitHub</a>
            </nav>
          </div>
          <div className="bw-foot-mark bw-gut">
            <PixelHeadline lines={["Bubble Wire"]} as="p" color="#36c8d6" accent="#ff3f8e" assemble="view" repel shimmer align="center" pixelSize="clamp(4px, 1.05cqw, 15px)" />
          </div>
          <div className="bw-foot-bar bw-gut">
            <span>&copy; 2026 Kedhareswer. Placeholder stories, real pixels.</span>
            <button type="button" onClick={() => goTo("top")}>Back to the front page</button>
          </div>
          <svg className="bw-env" ref={envRef} viewBox="0 0 10 7" aria-hidden="true">
            <rect x="0" y="0" width="10" height="7" fill="#ffffff" />
            <path d={cellsPath([[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [5, 4], [6, 3], [7, 2], [8, 1], [9, 0]])} fill="#ff3f8e" />
            <path d="M0 0h10v7H0z" fill="none" stroke="#0c1020" strokeWidth=".8" />
          </svg>
        </footer>
      </div>
    </div>
  )
}

export default BubbleWireNewsTemplate
