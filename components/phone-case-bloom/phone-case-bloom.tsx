"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"

/**
 * PhoneCaseBloom
 *
 * Six phones in graphic cases, held like a hand of cards on a black field. They bloom
 * open into a six-petal flower, drift, whip round and fold shut into a single stack,
 * hold there with one case on top, and bloom open again. Every fold lands a different
 * case on top, and the corner caption names it.
 *
 * - The case art is drawn in code (one stroke alphabet used three ways: solid, inline
 *   and dot-matrix), so it stays sharp at any size and needs no fonts or images.
 * - The phones are thin 3D slabs with a camera module, an edge and a fixed light, so
 *   the sheen stays put while the phones turn.
 * - Pointer: the whole hand tilts toward the pointer, a hovered phone lifts, and a click
 *   (or Enter) picks that case to land on top at the next fold.
 * - A pause button stops the loop. Reduced motion: the flower stands still, open.
 *
 * Install-safe: one file, React only, a fixed palette on its own root, a definite height
 * from the `height` prop, sizes in container units, no layout reads.
 */

export interface PhoneCase {
  /** Shown in the caption when this case lands on top. */
  title: string
  /** A second, quieter line in the caption. */
  client: string
}

export interface PhoneCaseBloomProps {
  /** Six cases, in ring order. Their art is fixed; their labels are yours. */
  cases?: PhoneCase[]
  /** Small line above the headline. */
  name?: string
  /** The headline, two lines. */
  headline?: [string, string]
  /** The one call to action. */
  cta?: { label: string; href: string }
  /** A definite length. */
  height?: string
  className?: string
  style?: CSSProperties
}

const EMAIL = "kedhareswer.12110626@gmail.com"

const DEFAULT_CASES: PhoneCase[] = [
  { title: "Project 01", client: "Client 1 · Studio card" },
  { title: "Project 02", client: "Client 2 · Launch site" },
  { title: "Project 03", client: "Client 3 · Field kit" },
  { title: "Project 04", client: "Client 1 · Booking flow" },
  { title: "Project 05", client: "Client 2 · Dashboard" },
  { title: "Project 06", client: "Client 3 · Type system" },
]

// #region timeline
export const N = 6
const STEP = 360 / N
/** One half of the loop: stack, bloom, drift, whip, fold into the next stack (seconds). */
export const HALF = 3.4
export const HOLD = 0.35
export const OPEN = 0.78
export const SWITCH = 2.25
export const WHIP_AT = 1.75
export const FOLD = 0.82
export const DRIFT = -48
/** The smallest turn a whip makes before it lands. */
export const MIN_WHIP = 200

const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3)
const easeInOut = (x: number) => {
  const t = clamp(x)
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

/** Angle of the landing phone and spread while blooming and drifting (before the whip). */
export function bloomAngle(u: number) {
  if (u <= HOLD) return 0
  const o = (u - HOLD) / OPEN
  if (o < 1) return DRIFT * 0.4 * easeOut(o) * OPEN
  return DRIFT * 0.4 * OPEN + DRIFT * (u - HOLD - OPEN)
}

/** Where the whip of the next landing phone ends: the first upright angle at least MIN_WHIP away. */
export function whipTarget(start: number) {
  let t = Math.floor(start / 360) * 360
  while (start - t < MIN_WHIP) t -= 360
  return t
}

/**
 * The state of the hand at time u (0..HALF) of a half, for a landing phone `from` that
 * hands over to `to` at SWITCH.
 * ref: the phone the ring is measured from, ang: its angle, s: spread 0..1, lift: bloom swell.
 */
export function pose(u: number, from: number, to: number) {
  let s = 1
  if (u < HOLD) s = 0
  else if (u < HOLD + OPEN) s = (1 - Math.cos(Math.PI * clamp((u - HOLD) / OPEN))) / 2
  const foldStart = HALF - FOLD
  if (u > foldStart) s = 1 - easeInOut((u - foldStart) / FOLD)
  const swell = u > HOLD && u < HOLD + OPEN + 0.5 ? Math.sin(Math.PI * clamp((u - HOLD - OPEN * 0.55) / 0.75)) : 0
  if (u < WHIP_AT) return { ref: from, ang: bloomAngle(u), s, swell }
  // the whip is planned for the next landing phone; the ring order hands over to it mid-whip,
  // while the hand is spinning fastest and fully open
  const shift = (((to - from) % N) + N) % N
  const start = bloomAngle(WHIP_AT) - STEP * shift
  const w = (u - WHIP_AT) / (HALF - WHIP_AT)
  // ease in hard, land soft: the turn is fastest just before the fold closes
  const e = easeInOut(Math.pow(clamp(w), 1.4))
  const ang = start + (whipTarget(start) - start) * e
  if (u < SWITCH) return { ref: from, ang: ang + STEP * shift, s, swell }
  return { ref: to, ang, s, swell }
}

/**
 * clip-path for the phone on top of the order: its box minus the footprint of the phone that
 * closes the ring (which lies over it). Angles in degrees, r in phone units (width 17.7, length 36.4).
 */
export function seamHole(aTop: number, aLast: number, bTop: number, bLast: number, r: number) {
  const W = 17.7
  const L = 36.4
  const rad = Math.PI / 180
  const cLast = Math.cos(bLast * rad)
  const cTop = Math.max(0.2, Math.cos(bTop * rad))
  const pts: string[] = []
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]) {
    // a corner of the last phone, in the ring plane
    const qx = (x * W) / 2 * cLast
    const qy = (y * L) / 2 - r
    const c1 = Math.cos(aLast * rad)
    const s1 = Math.sin(aLast * rad)
    const px = qx * c1 - qy * s1
    const py = qx * s1 + qy * c1
    // into the top phone's own box
    const c0 = Math.cos(-aTop * rad)
    const s0 = Math.sin(-aTop * rad)
    const lx = (px * c0 - py * s0) / cTop
    const ly = px * s0 + py * c0 + r
    pts.push(((lx + W / 2) / W * 100).toFixed(2) + "% " + ((ly + L / 2) / L * 100).toFixed(2) + "%")
  }
  return "polygon(evenodd,-60% -40%,160% -40%,160% 140%,-60% 140%,-60% -40%," + pts.join(",") + ")"
}

/** Angle of phone i given the pose (negative = counter-clockwise). */
export function phoneAngle(i: number, p: { ref: number; ang: number; s: number }) {
  const k = (((i - p.ref) % N) + N) % N
  return p.ang - p.s * STEP * k
}
// #endregion

// ---------- case art: one stroke alphabet on a 4 x 6 grid ----------
const G: Record<string, string> = {
  "0": "M1.2 0H2.8Q4 0 4 1.2V4.8Q4 6 2.8 6H1.2Q0 6 0 4.8V1.2Q0 0 1.2 0Z",
  "1": "M1 1L2 0V6M1 6H3",
  "2": "M0 0H4V3H0V6H4",
  "3": "M0 0H4V6H0M1 3H4",
  "4": "M0 0V3H4M4 0V6",
  "6": "M4 0H0V6H4V3H0",
  "7": "M0 0H4V6",
  K: "M0 0V6M0 3H1.6L4 0M1.6 3L4 6",
  E: "M4 0H0V6H4M0 3H3",
  D: "M0 0H2.8L4 1.2V4.8L2.8 6H0Z",
  H: "M0 0V6M4 0V6M0 3H4",
  A: "M0 6V0H4V6M0 3H4",
  R: "M0 6V0H4V3H0M2 3L4 6",
}

/** A word as one path, each glyph scaled to `u` per grid unit, `gap` units apart. */
function word(text: string, x: number, y: number, u: number, gap = 1.6) {
  let out = ""
  let cx = x
  for (const ch of text) {
    const g = G[ch]
    if (g) out += g.replace(/([MLHVQZ])([^MLHVQZ]*)/g, (_m, c: string, a: string) => {
      const n = a.trim() ? a.trim().split(/[ ,]+/).map(Number) : []
      if (c === "H") return "H" + (cx + n[0] * u).toFixed(2)
      if (c === "V") return "V" + (y + n[0] * u).toFixed(2)
      if (c === "Z") return "Z"
      let o = c
      for (let j = 0; j < n.length; j += 2) o += (j ? " " : "") + (cx + n[j] * u).toFixed(2) + " " + (y + n[j + 1] * u).toFixed(2)
      return o
    })
    cx += (4 + gap) * u
  }
  return out
}

function dotGrid(x0: number, y0: number, x1: number, y1: number, pitch: number, r: number) {
  let d = ""
  for (let y = y0; y <= y1; y += pitch) for (let x = x0; x <= x1; x += pitch) d += "M" + (x - r).toFixed(2) + " " + y.toFixed(2) + "a" + r + " " + r + " 0 1 0 " + 2 * r + " 0a" + r + " " + r + " 0 1 0 " + -2 * r + " 0"
  return d
}

// Face colours, fixed: ink, red, bone (the phone's edge is a shade of its case).
const FACES = [
  { body: "#121213", edge: "#2a2a2c", tone: "dark" },
  { body: "#e3372b", edge: "#b8261c", tone: "red" },
  { body: "#efeeea", edge: "#c9c8c3", tone: "light" },
  { body: "#101011", edge: "#28282a", tone: "dark" },
  { body: "#dc3227", edge: "#ae2219", tone: "red" },
  { body: "#e9e8e3", edge: "#c4c3be", tone: "light" },
]

/** Matte grain: a fixed scatter of specks (seeded, so every render is identical). */
function grain(n: number, seed: number) {
  let x = seed
  const rnd = () => ((x = (x * 16807) % 2147483647) - 1) / 2147483646
  let d = ""
  for (let i = 0; i < n; i++) {
    const px = rnd() * 100
    const py = rnd() * 205
    const r = 0.18 + rnd() * 0.22
    d += "M" + (px - r).toFixed(2) + " " + py.toFixed(2) + "a" + r.toFixed(2) + " " + r.toFixed(2) + " 0 1 0 " + (2 * r).toFixed(2) + " 0a" + r.toFixed(2) + " " + r.toFixed(2) + " 0 1 0 " + (-2 * r).toFixed(2) + " 0"
  }
  return d
}
const GRAIN_LIGHT = grain(520, 7)
const GRAIN_DARK = grain(520, 191)
const DOTS_BIG = dotGrid(4.5, 4.5, 96, 201, 7.2, 2.55)
const DOTS_RED = dotGrid(3.6, 3.6, 97, 202, 3.2, 0.58)
const SANS = "'Helvetica Neue',Helvetica,Arial,'Nimbus Sans',sans-serif"

function Face({ i }: { i: number }) {
  // viewBox 100 x 205; the camera module sits in the top-left corner (to about 52, 52)
  const tone = FACES[i].tone
  const ink = tone === "light" ? "#111" : "#f4f2ec"
  const art = (() => {
    switch (i) {
      case 0:
        return (
          <>
            <text x="10" y="104" fill={ink} fontFamily={SANS} fontWeight="700" fontSize="17" letterSpacing="-.7">Kedhar</text>
            <text x="10" y="122" fill={ink} fontFamily={SANS} fontWeight="700" fontSize="17" letterSpacing="-.7">
              Studio<tspan fontSize="8" dy="-7.5" dx=".6">®</tspan>
            </text>
            <text x="10" y="166" fill={ink} fontFamily={SANS} fontWeight="500" fontSize="3.3" opacity=".85">
              <tspan x="10">Interfaces, sites and</tspan>
              <tspan x="10" dy="4">small systems. Project 01.</tspan>
            </text>
            <path d="M10.5 182h1.1M12.6 182h.5M14.1 182h1.9M17 182h.5M18.5 182h1.1M20.6 182h2.3M23.9 182h.5M25.4 182h1.1M27.5 182h.5M29 182h1.9M31.9 182h.6M33.5 182h1.3" stroke={ink} strokeWidth="7" />
          </>
        )
      case 1:
        return (
          <g transform="translate(0 205) rotate(-90)">
            <path d={word("01", 30, 17, 11, 1.3)} fill="none" stroke={ink} strokeWidth="8.4" strokeLinejoin="round" strokeLinecap="round" />
            <path d={"M" + (30 + 3.4 * 11) + " " + (17 + 0.6 * 11) + "L" + (30 + 0.6 * 11) + " " + (17 + 5.4 * 11)} stroke={ink} strokeWidth="5" strokeLinecap="round" />
            <text x="34" y="97" fill={ink} fontFamily={SANS} fontWeight="700" fontSize="6.4" letterSpacing="-.2">
              Kedhar<tspan fontSize="3.6" dy="-2.6">®</tspan>
            </text>
          </g>
        )
      case 2:
        return <path d={DOTS_BIG} fill="#121212" />
      case 3:
        return (
          <>
            <g transform="translate(0 205) rotate(-90)">
              <path d={word("07", 8, 4, 15.2, 1.25)} fill="none" stroke={ink} strokeWidth="15" strokeLinejoin="miter" strokeLinecap="square" />
              <path d="M37 -4V104M97 -4V104M125 -4V104" stroke={FACES[3].body} strokeWidth="3.2" />
            </g>
            <text transform="translate(91 196) rotate(-90)" fill={ink} fontFamily={SANS} fontWeight="700" fontSize="5.4" letterSpacing="-.1">Studio</text>
          </>
        )
      case 4:
        return (
          <>
            <path d={DOTS_RED} fill="#ffd9d2" opacity=".62" />
            <g transform="translate(0 205) rotate(-90)">
              <path d={word("26", 46, 22, 9.4, 1.45)} fill="none" stroke="#fff7f3" strokeWidth="5.6" strokeLinecap="round" strokeDasharray="0 5.8" />
              <path d={word("03", 10, 10, 2.8, 1.4)} fill="none" stroke="#fff7f3" strokeWidth="1.8" strokeLinejoin="round" />
              <text x="10" y="93" fill="#fff7f3" fontFamily={SANS} fontWeight="700" fontSize="6" letterSpacing="-.2">Kedhar</text>
            </g>
          </>
        )
      default:
        return (
          <>
            <g transform="translate(100 0) rotate(90)">
              <text x="58" y="42" fill={ink} fontFamily={SANS} fontWeight="800" fontSize="36" letterSpacing="-1.8">
                Kedhar<tspan fontSize="11" dy="-20" dx="1">®</tspan>
              </text>
            </g>
            <text transform="translate(52 196) rotate(-90)" fill={ink} fontFamily={SANS} fontWeight="700" fontSize="5.4" letterSpacing="-.1">Studio</text>
          </>
        )
    }
  })()
  return (
    <svg className="pcb-art" viewBox="0 0 100 205" preserveAspectRatio="none" aria-hidden="true">
      {art}
      <path d={GRAIN_LIGHT} fill="#fff" opacity={tone === "light" ? 0.35 : 0.07} />
      <path d={GRAIN_DARK} fill="#000" opacity={tone === "light" ? 0.06 : 0.12} />
    </svg>
  )
}

const CSS =
  ".pcb-root{position:relative;box-sizing:border-box;overflow:hidden;container-type:size;isolation:isolate;font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased}" +
  ".pcb-root *,.pcb-root *::before,.pcb-root *::after{box-sizing:border-box}" +
  ".pcb-view,.pcb-glow{--cx:62%;--cy:50%;--s:1}" +
  ".pcb-glow{position:absolute;inset:0;pointer-events:none;background:radial-gradient(60cqmin 48cqmin at var(--cx) var(--cy),rgba(255,255,255,.055),transparent 70%)}" +
  ".pcb-view{position:absolute;inset:0;perspective:210cqmin;perspective-origin:var(--cx) var(--cy);z-index:1}" +
  ".pcb-ring{position:absolute;left:var(--cx);top:var(--cy);width:0;height:0;transform-style:flat;perspective:150cqmin}" +
  ".pcb-phone{all:unset;font-size:calc(1cqmin * var(--s));position:absolute;left:-8.85em;top:-18.2em;width:17.7em;height:36.4em;transform-style:preserve-3d;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
  ".pcb-phone:focus-visible .pcb-body{outline:2px solid #f2efe8;outline-offset:.8em}" +
  ".pcb-side{position:absolute;inset:0;border-radius:2.9em;background:var(--edge);clip-path:var(--hole,none)}" +
  ".pcb-body{position:absolute;inset:0;border-radius:2.9em;overflow:hidden;clip-path:var(--hole,none);background:var(--body);box-shadow:0 1.4em 3.2em rgba(0,0,0,.5),0 .3em .6em rgba(0,0,0,.45),inset 0 0 0 .18em rgba(255,255,255,.08)}" +
  ".pcb-art{position:absolute;inset:0;width:100%;height:100%;display:block;max-width:none}" +
  ".pcb-sheen{position:absolute;inset:0;pointer-events:none;background:linear-gradient(calc(var(--la,140) * 1deg),rgba(255,255,255,.16) 0%,rgba(255,255,255,.05) 26%,rgba(255,255,255,0) 46%,rgba(0,0,0,.2) 100%)}" +
  ".pcb-rim{position:absolute;inset:0;border-radius:2.9em;pointer-events:none;box-shadow:inset 0 0 0 .25em rgba(255,255,255,.1),inset .4em .4em .8em rgba(255,255,255,.08),inset -.5em -.5em 1em rgba(0,0,0,.25)}" +
  ".pcb-cam{position:absolute;left:1.15em;top:1.15em;width:7.6em;height:7.6em;border-radius:2.1em;background:linear-gradient(145deg,#2c2c2e,#0b0b0c 70%);box-shadow:0 .35em .8em rgba(0,0,0,.55),inset 0 0 0 .14em rgba(255,255,255,.14),inset .25em .3em .4em rgba(255,255,255,.12)}" +
  ".pcb-light .pcb-cam{background:linear-gradient(145deg,#2a2a2c,#0c0c0d 72%);box-shadow:0 .35em .8em rgba(0,0,0,.4),inset 0 0 0 .14em rgba(255,255,255,.2)}" +
  ".pcb-red .pcb-cam{background:linear-gradient(145deg,#ee4a3d,#a7231a 75%);box-shadow:0 .35em .8em rgba(0,0,0,.4),inset 0 0 0 .14em rgba(255,255,255,.22)}" +
  ".pcb-lens{position:absolute;width:3.1em;height:3.1em;border-radius:50%;background:radial-gradient(circle at 36% 34%,rgba(170,190,255,.55) 0 7%,transparent 9%),radial-gradient(circle at 50% 50%,#05060a 0 30%,#1c2030 38%,#06070b 47%,#2b2b2e 52%,#0d0d0f 62%,#3b3b3e 78%,#151516 100%);box-shadow:0 .2em .35em rgba(0,0,0,.6),inset 0 0 0 .1em rgba(255,255,255,.18)}" +
  ".pcb-l1{left:.55em;top:.55em}.pcb-l2{left:.55em;top:3.95em}.pcb-l3{left:3.95em;top:2.25em}" +
  ".pcb-flash{position:absolute;left:4.75em;top:.75em;width:1.15em;height:1.15em;border-radius:50%;background:radial-gradient(circle at 40% 40%,#fff9e8,#d8c9a2 60%,#8d826a)}" +
  ".pcb-mic{position:absolute;left:5.05em;top:5.85em;width:.55em;height:.55em;border-radius:50%;background:#050505}" +
  ".pcb-copy{position:absolute;left:clamp(18px,4.2cqw,56px);bottom:clamp(18px,7cqh,64px);z-index:2;max-width:min(34cqw,400px);color:#f2efe8}" +
  ".pcb-name{margin:0 0 12px;font:500 12px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.06em;text-transform:uppercase;color:#a29f98}" +
  ".pcb-h{margin:0;font-weight:800;font-size:clamp(24px,5.4cqmin,46px);line-height:1.02;letter-spacing:-.035em}" +
  ".pcb-h span{display:block;white-space:nowrap}" +
  ".pcb-cta{display:inline-flex;align-items:center;gap:10px;margin-top:22px;padding:12px 18px;border-radius:999px;background:#e2392d;color:#fff;font:600 14px/1 ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;text-decoration:none;transition:background-color .25s ease,transform .35s cubic-bezier(.2,.8,.2,1)}" +
  ".pcb-cta:hover{background:#f04a3d;transform:translateY(-2px)}" +
  ".pcb-cta:focus-visible{outline:2px solid #f2efe8;outline-offset:3px}" +
  ".pcb-cta svg{width:14px;height:14px;transition:transform .35s cubic-bezier(.2,.8,.2,1)}" +
  ".pcb-cta:hover svg{transform:translateX(3px)}" +
  ".pcb-tag{position:absolute;right:clamp(18px,4.2cqw,56px);top:clamp(18px,6cqh,52px);z-index:2;display:flex;align-items:flex-start;gap:14px;color:#f2efe8;text-align:right}" +
  ".pcb-count{font:500 12px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.06em;color:#a29f98}" +
  ".pcb-count b{color:#f2efe8;font-weight:500}" +
  ".pcb-title{display:block;margin-top:4px;font:700 14px/1.25 ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#f2efe8;letter-spacing:-.01em;white-space:nowrap}" +
  ".pcb-sub{display:block;font:500 12px/1.3 ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#a29f98;white-space:nowrap}" +
  ".pcb-swap{display:block;transition:opacity .32s ease,transform .45s cubic-bezier(.2,.8,.2,1)}" +
  ".pcb-swap.is-out{opacity:0;transform:translateY(6px)}" +
  ".pcb-next{display:block;min-height:16px;margin-top:6px;font:500 12px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.04em;color:#ff7366;white-space:nowrap;opacity:0;transform:translateY(-4px);transition:opacity .3s ease,transform .45s cubic-bezier(.2,.8,.2,1)}" +
  ".pcb-next.is-on{opacity:1;transform:none}" +
  ".pcb-pause{all:unset;box-sizing:border-box;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;border:1px solid rgba(242,239,232,.28);color:#f2efe8;cursor:pointer;transition:border-color .25s ease,background-color .25s ease}" +
  ".pcb-pause:hover{border-color:rgba(242,239,232,.7);background:rgba(242,239,232,.08)}" +
  ".pcb-pause:focus-visible{outline:2px solid #f2efe8;outline-offset:2px}" +
  ".pcb-pause svg{width:12px;height:12px}" +
  "@container (max-height:540px) and (min-aspect-ratio:6/5){.pcb-view,.pcb-glow{--s:.8;--cx:58%}}" +
  "@container (max-aspect-ratio:1/1){.pcb-view,.pcb-glow{--cx:50%;--cy:38%}.pcb-copy{max-width:calc(100cqw - 36px)}.pcb-h{font-size:clamp(26px,8.4cqw,40px)}}" +
  "@media (prefers-reduced-motion:reduce){.pcb-next,.pcb-swap,.pcb-cta,.pcb-cta svg,.pcb-pause{transition:none}}"

export default function PhoneCaseBloom({
  cases = DEFAULT_CASES,
  name = "Kedhareswer · interfaces",
  headline = ["Six projects,", "one pocket."],
  cta = { label: "Start a project", href: "mailto:" + EMAIL },
  height = "100svh",
  className,
  style,
}: PhoneCaseBloomProps) {
  const rootRef = useRef(null as HTMLDivElement | null)
  const ringRef = useRef(null as HTMLDivElement | null)
  const phoneRefs = useRef([] as (HTMLButtonElement | null)[])
  const pickRef = useRef(-1)
  const hoverRef = useRef(-1)
  const pausedRef = useRef(false)
  const [paused, setPaused] = useState(false)
  const [top, setTop] = useState(0)
  const [shown, setShown] = useState(0)
  const [swapOut, setSwapOut] = useState(false)
  const [queued, setQueued] = useState(-1)
  const list = cases.length === N ? cases : DEFAULT_CASES

  // caption: fade the old one out, then the new one in
  useEffect(() => {
    if (top === shown) return
    setSwapOut(true)
    const t = window.setTimeout(() => {
      setShown(top)
      setSwapOut(false)
    }, 320)
    return () => window.clearTimeout(t)
  }, [top, shown])

  useEffect(() => {
    if (queued === top) setQueued(-1)
  }, [queued, top])

  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    const root = rootRef.current
    const ring = ringRef.current
    if (!root || !ring) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    // landing phones: each fold lands the next phone round the ring unless one was picked
    let from = 0
    let to = 1
    let clock = 0
    let last = performance.now()
    let raf = 0
    let visible = true
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 }
    const lift = new Array(N).fill(0)
    let shownTop = -1

    const write = (u: number) => {
      const p = reduce ? { ref: from, ang: -18 - STEP * from, s: 1, swell: 0 } : pose(u, from, to)
      // hold: the stack rocks on its long axis so its edge catches the light
      const rock = !reduce && u < HOLD + 0.25 ? Math.sin((u / (HOLD + 0.25)) * Math.PI) * 13 : 0
      ring.style.transform = "rotateX(" + (17 + tilt.y * 7).toFixed(2) + "deg) rotateY(" + (tilt.x * 9).toFixed(2) + "deg)"
      const r = 23.6 + p.swell * 1.6
      const ang: number[] = []
      const bank: number[] = []
      for (let i = 0; i < N; i++) {
        const k = (((i - p.ref) % N) + N) % N
        ang[i] = phoneAngle(i, p)
        bank[i] = p.s * Math.sin(((ang[i] + 30) * Math.PI) / 180) * 6 + (k === 0 ? rock : rock * 0.6)
      }
      // open flower: the overlap is cyclic (each phone over the next one round), so the phone on
      // top of the order is cut where the last phone lies over it
      const hole = p.s > 0.5 ? seamHole(ang[p.ref], ang[(p.ref + N - 1) % N], bank[p.ref], bank[(p.ref + N - 1) % N], r) : "none"
      for (let i = 0; i < N; i++) {
        const el = phoneRefs.current[i]
        if (!el) continue
        const k = (((i - p.ref) % N) + N) % N
        el.style.transform =
          "rotateZ(" + ang[i].toFixed(2) + "deg) translate3d(0,calc(" + (-r).toFixed(3) + "cqmin * var(--s)),calc(" + (lift[i] * 2.4).toFixed(3) + "cqmin * var(--s))) rotateY(" + bank[i].toFixed(2) + "deg) rotateX(" + (lift[i] * -6).toFixed(2) + "deg)"
        el.style.setProperty("--la", (150 - ang[i] - bank[i] * 2).toFixed(1))
        el.style.zIndex = String(N - k)
        el.style.setProperty("--hole", k === 0 ? hole : "none")
      }
      // the caption names the case on top: the next one as soon as the fold starts closing on it
      const named = u > HALF - 0.45 ? to : from
      if (named !== shownTop) {
        shownTop = named
        setTop(named)
      }
    }

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!pausedRef.current && !reduce) clock += dt
      const pick = pickRef.current
      if (pick >= 0) {
        // a picked case lands at this fold if the whip has not started yet, else at the next one
        if (reduce) {
          from = to = pick
          pickRef.current = -1
        } else if (pick === to && clock < HALF - 0.45) pickRef.current = -1
        else if (pick !== from && clock < WHIP_AT - 0.02) {
          to = pick
          pickRef.current = -1
        }
      }
      if (clock >= HALF) {
        clock -= HALF
        from = to
        const next = pickRef.current
        to = next >= 0 && next !== from ? next : (from + 1) % N
        pickRef.current = -1
      }
      // pointer tilt and hover lift, damped (time based)
      const kt = 1 - Math.exp(-dt / 0.6)
      tilt.x += (tilt.tx - tilt.x) * kt
      tilt.y += (tilt.ty - tilt.y) * kt
      const u = clock
      const kl = reduce ? 1 : 1 - Math.exp(-dt / 0.35)
      for (let i = 0; i < N; i++) {
        lift[i] += ((hoverRef.current === i ? 1 : 0) - lift[i]) * kl
      }
      write(u)
      raf = visible ? requestAnimationFrame(frame) : 0
    }

    write(0)
    raf = requestAnimationFrame(frame)

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !document.hidden
      if (visible && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    })
    io.observe(root)
    const onVis = () => {
      if (!document.hidden && !raf) {
        visible = true
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }
    document.addEventListener("visibilitychange", onVis)

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const r = root.getClientRects()[0]
      if (!r) return
      tilt.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
      tilt.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
    }
    const onLeave = () => {
      tilt.tx = 0
      tilt.ty = 0
      hoverRef.current = -1
    }
    root.addEventListener("pointermove", onMove)
    root.addEventListener("pointerleave", onLeave)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      document.removeEventListener("visibilitychange", onVis)
      root.removeEventListener("pointermove", onMove)
      root.removeEventListener("pointerleave", onLeave)
    }
  }, [])

  const choose = (i: number) => {
    pickRef.current = i
    setQueued(i === top ? -1 : i)
  }

  const rootStyle = {
    height,
    background: "#060606",
    color: "#f2efe8",
    ...style,
  } as CSSProperties

  const c = list[shown]
  return (
    <div ref={rootRef} className={"pcb-root" + (className ? " " + className : "")} style={rootStyle}>
      <style>{CSS}</style>
      <div className="pcb-glow" aria-hidden="true" />
      <div className="pcb-view">
        <div ref={ringRef} className="pcb-ring" role="group" aria-label="Phone cases. Choose one to land it on top at the next fold.">
          {FACES.map((f, i) => (
            <button
              key={i}
              ref={(el) => {
                phoneRefs.current[i] = el
              }}
              type="button"
              className={"pcb-phone pcb-" + f.tone}
              style={{ "--body": f.body, "--edge": f.edge } as CSSProperties}
              aria-label={list[i].title + ", " + list[i].client + ". Land it on top next."}
              onClick={() => choose(i)}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") hoverRef.current = i
              }}
              onPointerLeave={() => {
                if (hoverRef.current === i) hoverRef.current = -1
              }}
              onFocus={() => {
                hoverRef.current = i
              }}
              onBlur={() => {
                if (hoverRef.current === i) hoverRef.current = -1
              }}
            >
              <span className="pcb-side" style={{ transform: "translateZ(-.7em)" }} />
              <span className="pcb-side" style={{ transform: "translateZ(-.35em)" }} />
              <span className="pcb-body">
                <Face i={i} />
                <span className="pcb-cam">
                  <span className="pcb-lens pcb-l1" />
                  <span className="pcb-lens pcb-l2" />
                  <span className="pcb-lens pcb-l3" />
                  <span className="pcb-flash" />
                  <span className="pcb-mic" />
                </span>
                <span className="pcb-sheen" />
                <span className="pcb-rim" />
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="pcb-tag">
        <div>
          <span className="pcb-count">
            <b>{String(shown + 1).padStart(2, "0")}</b> / {String(N).padStart(2, "0")}
          </span>
          <span className={"pcb-swap" + (swapOut ? " is-out" : "")}>
            <span className="pcb-title">{c.title}</span>
            <span className="pcb-sub">{c.client}</span>
          </span>
          <span className={"pcb-next" + (queued >= 0 ? " is-on" : "")} aria-live="polite">
            {queued >= 0 ? "Next on top: " + list[queued].title : ""}
          </span>
        </div>
        <button type="button" className="pcb-pause" aria-pressed={paused} aria-label={paused ? "Play the animation" : "Pause the animation"} onClick={() => setPaused((p) => !p)}>
          {paused ? (
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M3 1.5v9l7.5-4.5z" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2.5 1.5h2.5v9H2.5zM7 1.5h2.5v9H7z" fill="currentColor" />
            </svg>
          )}
        </button>
      </div>

      <div className="pcb-copy">
        <p className="pcb-name">{name}</p>
        <h2 className="pcb-h">
          <span>{headline[0]}</span>
          <span>{headline[1]}</span>
        </h2>
        <a className="pcb-cta" href={cta.href}>
          {cta.label}
          <svg viewBox="0 0 14 14" aria-hidden="true">
            <path d="M2 7h10M8 3l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </a>
      </div>
    </div>
  )
}
