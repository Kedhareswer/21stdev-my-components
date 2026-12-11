"use client"

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from "react"

/**
 * TrickTicketFlip
 *
 * A holographic Halloween ticket on a dark drafting grid that flips through seven
 * illustrated scenes like a stop-motion reel: each ticket holds for a beat, its scene
 * plays a two-frame gag (a ghost peeks in, a pumpkin hops, a spider drops), then it cuts
 * to the next. The whole ticket sways on a slow 3D wobble and the foil sheen slides across
 * the paper with the tilt, the way real foil catches the light.
 *
 * - Scene cuts are hard cuts on a fixed beat (0.2 s by default); the sway is smooth and
 *   locked to the reel, so the loop closes on itself every 7 tickets.
 * - Point at the ticket to stop the reel and tilt the foil under your pointer; leave and
 *   it carries on. The ticket is one link (RSVP by email).
 * - Pauses off screen and in hidden tabs. Reduced motion holds one still ticket.
 *
 * Install-safe: one file, React only, a fixed palette on its own root, an explicit
 * height prop, every scene is inline SVG (no image files).
 */

export type TicketScene = "night" | "pumpkin" | "web" | "graves" | "cat" | "window" | "glow"

export interface TrickTicketFlipProps {
  /** The scenes, in reel order. Each ticket is numbered by its position. */
  scenes?: TicketScene[]
  /** The ticket lockup: big top word, small middle line, big bottom word. */
  lockup?: [string, string, string]
  /** The name set in the serif, on the body and the stub. */
  name?: string
  /** Small date line. */
  date?: string
  /** Guests printed on the stub, cycled ticket by ticket. */
  guests?: string[]
  /** Where the ticket links to. */
  href?: string
  /** Seconds each ticket holds before the cut (two sub-frames per ticket). */
  interval?: number
  /** Component height, a definite length. */
  height?: string
  className?: string
  style?: CSSProperties
}

const EMAIL = "kedhareswer.12110626@gmail.com"
const ALL: TicketScene[] = ["night", "pumpkin", "web", "graves", "cat", "window", "glow"]

// #region clock
/** Which ticket and which of its two sub-frames is showing at reel time t (seconds). */
export function frameAt(t: number, interval: number, n: number) {
  const k = Math.floor(t / interval + 1e-9)
  const sub = Math.floor(t / (interval / 2) + 1e-9) % 2
  return { index: ((k % n) + n) % n, sub }
}

/**
 * The sway, one full swing per reel (interval * n). p runs 0 -> 1 -> 0; the ticket
 * drifts right and down, turns its right side toward you and rolls a little, and the
 * foil band slides right with the turn. Fitted to the reference's frames with the same
 * edge scan: the centre travels 5.7% of the ticket width across (translate plus the turn)
 * and 11% of its height down, rotateY -6.5 -> -14 deg, rotateZ -1.25 -> -1.95 deg.
 */
export function poseAt(t: number, period: number) {
  const p = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / period)
  return {
    p,
    x: -1.6 + (p - 0.5) * 4.75,
    y: -1 + (p - 0.5) * 11.7,
    ry: -(6.5 + 7.5 * p),
    rz: -(1.25 + 0.7 * p),
    sheen: 22 + 34 * p,
  }
}
// #endregion

const pad2 = (n: number) => (n < 10 ? "0" + n : "" + n)

// a fixed barcode, bars as [x, width] in a 100-wide box
const BARS: [number, number][] = (() => {
  const out: [number, number][] = []
  let x = 0
  let s = 7
  while (x < 98) {
    s = (s * 73 + 41) % 101
    const w = 0.5 + (s % 4) * 0.55
    out.push([x, w])
    x += w + 0.7 + ((s >> 2) % 3) * 0.6
  }
  return out
})()

const INK = "#262c3b"
const SLATE = "#4d5a74"
const ORANGE = "#f07a2b"
const CREAM = "#ece5d2"
const GHOST = "#e9e4d6"

/** The stamp window's outline: a 320 x 200 rectangle with a semicircle bitten out every step along each edge. */
export function stampPath(w = 320, h = 200, nx = 26, ny = 16, r = 3.6) {
  const sx = w / nx
  const sy = h / ny
  const a = (x: number, y: number) => "A" + r + " " + r + " 0 0 0 " + x.toFixed(2) + " " + y.toFixed(2)
  let d = "M" + r + " 0"
  for (let i = 1; i < nx; i++) d += "L" + (i * sx - r).toFixed(2) + " 0" + a(i * sx + r, 0)
  d += "L" + (w - r) + " 0" + a(w, r)
  for (let j = 1; j < ny; j++) d += "L" + w + " " + (j * sy - r).toFixed(2) + a(w, j * sy + r)
  d += "L" + w + " " + (h - r) + a(w - r, h)
  for (let i = nx - 1; i > 0; i--) d += "L" + (i * sx + r).toFixed(2) + " " + h + a(i * sx - r, h)
  d += "L" + r + " " + h + a(0, h - r)
  for (let j = ny - 1; j > 0; j--) d += "L0 " + (j * sy + r).toFixed(2) + a(0, j * sy - r)
  d += "L0 " + r + a(r, 0) + "Z"
  return d
}
const STAMP = stampPath(320, 210, 26, 17)

function Sparkle({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) {
  return <path transform={"translate(" + x + " " + y + ")"} d={"M0 " + -s + "Q0 0 " + s + " 0Q0 0 0 " + s + "Q0 0 " + -s + " 0Q0 0 0 " + -s + "Z"} fill={fill} />
}

/** A tall tombstone-shaped ghost, shaded down its right side, two dot eyes and a dash of a mouth. */
function Ghost({ x, y, s = 1, o = 1, fill = GHOST }: { x: number; y: number; s?: number; o?: number; fill?: string }) {
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + s + ")"} opacity={o}>
      <path d="M0 60V18C0 7 7 0 17 0s17 7 17 18v42z" fill={fill} />
      <path d="M25 3c6 3 9 9 9 15v42h-7V20c0-7-1-12-2-17z" fill="#000" opacity="0.1" />
      <circle cx="11" cy="20" r="1.5" fill={INK} />
      <circle cx="21" cy="20" r="1.5" fill={INK} />
      <path d="M14 25.5h4" stroke={INK} strokeWidth="1" strokeLinecap="round" opacity="0.6" />
    </g>
  )
}

function Bat({ x, y, s = 1, fill = INK }: { x: number; y: number; s?: number; fill?: string }) {
  return <path transform={"translate(" + x + " " + y + ") scale(" + s + ")"} d="M0 0C-4-6-10-6-15-2c3 0 5 2 6 5 2-2 5-2 9 1 4-3 7-3 9-1 1-3 3-5 6-5C10-6 4-6 0 0z" fill={fill} />
}

/** A puffy cloud: pale lit tops behind slate-blue puffs, flat underside. */
function Cloud({ x, y, s }: { x: number; y: number; s: number }) {
  const top: [number, number, number][] = [[10, 30, 18], [34, 16, 24], [64, 14, 22], [90, 26, 18]]
  const low: [number, number, number][] = [[0, 44, 14], [24, 48, 16], [52, 48, 17], [80, 46, 15], [102, 42, 12]]
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + s + ")"}>
      {top.map(([cx, cy, r], i) => <circle key={"h" + i} cx={cx - 3} cy={cy - 4} r={r} fill="#d8d0b6" />)}
      {[...top, ...low].map(([cx, cy, r], i) => <circle key={"b" + i} cx={cx + 1} cy={cy + 1} r={r - 1} fill="#5b6f90" />)}
      <ellipse cx="52" cy="36" rx="50" ry="18" fill="#5b6f90" />
    </g>
  )
}

function Scene({ kind, f }: { kind: TicketScene; f: number }) {
  switch (kind) {
    case "night":
      return (
        <g>
          <rect x="-10" y="-10" width="340" height="220" fill="#121621" />
          <Cloud x={-10 + f * 4} y={24} s={1.3} />
          <Cloud x={232 - f * 3} y={60} s={0.86} />
          <circle cx="92" cy="150" r="1.4" fill={CREAM} />
          <circle cx="272" cy="26" r="1.1" fill={CREAM} />
          <circle cx="196" cy="176" r="1" fill={CREAM} />
          <Sparkle x={160 + f * 6} y={112 - f * 4} s={7} fill={ORANGE} />
          {f ? <Ghost x={2} y={146} s={0.95} fill="#d9d3c3" /> : null}
        </g>
      )
    case "pumpkin":
      return (
        <g>
          <rect x="-10" y="-10" width="340" height="220" fill={CREAM} />
          <g opacity="0.5">
            <Ghost x={4} y={150} s={0.8} fill="#cdc4ad" />
            <Ghost x={32} y={158} s={0.7} fill="#d6cdb6" />
          </g>
          <circle cx="64" cy="130" r="2.4" fill={INK} />
          <circle cx="74" cy="131" r="2" fill={INK} />
          <g transform={"translate(196 " + (124 - f * 12) + ") rotate(" + (f ? 5 : -4) + ")"}>
            <path d="M-4-72C-2-84 0-90 4-96" stroke={SLATE} strokeWidth="11" strokeLinecap="round" fill="none" />
            <path d="M-96 10C-102-34-80-70-40-72-20-74-6-66 0-64 10-70 30-76 56-70 94-62 108-24 100 18 94 62 60 92 6 94-44 96-92 62-96 10z" fill={ORANGE} />
            <path d="M-50-60C-66-20-62 40-42 84M42-64C62-24 60 40 40 86M-4-62C-10-10-8 50 0 92" stroke="#f7a25a" strokeWidth="1.6" fill="none" opacity="0.7" />
            <path d="M-46-6L-26-30-20 0z M20-32L44-12 18-2z" fill={SLATE} />
            <path d="M-42 50C-26 24 24 22 44 46L36 52 28 42 18 52 6 42-6 52-18 42-28 52z" fill={SLATE} />
          </g>
          <Sparkle x={272 + f * 6} y={74 + f * 10} s={9} fill={INK} />
          {f ? <path d="M120-8C134 22 170 28 190 14 200 6 202-4 200-10z" fill="#e36a24" /> : null}
        </g>
      )
    case "web": {
      const sy = 116 + f * 26
      return (
        <g>
          <rect x="-10" y="-10" width="340" height="220" fill="#14161e" />
          <g stroke="#e0702c" strokeWidth="1.6" fill="none" strokeLinecap="round">
            <path d="M10 10L120 118M10 10L62 196M10 10L224 34M10 10L320 96M10 10L180 196" />
            <path d="M44 44Q60 30 78 16M44 44Q50 60 34 72M44 44Q62 52 86 42" />
            <path d="M80 82Q104 58 134 22M80 82Q78 108 50 136M80 82Q118 84 166 64M80 82Q96 120 112 146" />
            <path d="M118 120Q150 84 200 32M118 120Q104 150 74 182M118 120Q170 116 252 82M118 120Q140 156 150 180" />
            <path d="M118 120Q190 118 320 70" opacity="0.8" />
          </g>
          <path d={"M226 40V" + (sy - 6)} stroke="#e0702c" strokeWidth="1.2" />
          <ellipse cx="226" cy={sy} rx="5" ry="7" fill="#f08a33" />
          <Ghost x={36} y={128 - f * 4} s={1.35} />
          <Ghost x={96} y={132 + f * 3} s={1.35} />
          <circle cx="282" cy="150" r="1.2" fill={CREAM} />
        </g>
      )
    }
    case "graves":
      return (
        <g>
          <rect x="-10" y="-10" width="340" height="220" fill="#f07b2b" />
          <Bat x={252 + f * 8} y={34 - f * 4} s={1.1} />
          <Bat x={286 - f * 6} y={58 + f * 4} s={0.8} />
          <Bat x={222} y={64 + f * 6} s={0.6} />
          <Sparkle x={296} y={84 - f * 6} s={4} fill={INK} />
          <path d="M-10 176Q70 150 150 172T330 166V210H-10z" fill="#283044" />
          <g fill="#283044">
            <g transform="translate(34 102) rotate(-14) scale(1.5)"><rect x="-4" y="0" width="8" height="58" rx="1" /><rect x="-14" y="12" width="28" height="7" rx="1" /></g>
            <g transform="translate(110 70) rotate(6) scale(1.6)"><rect x="-4.5" y="0" width="9" height="66" rx="1" /><rect x="-16" y="14" width="32" height="8" rx="1" /></g>
          </g>
          <Ghost x={152} y={118 - f * 6} s={1.35} />
          <Ghost x={214} y={122 + f * 2} s={1.3} />
          <g transform="translate(176 86) rotate(38) scale(1.5)" fill="#283044"><rect x="-4" y="0" width="8" height="46" rx="1" /><rect x="-14" y="10" width="28" height="7" rx="1" /></g>
        </g>
      )
    case "cat": {
      const hx = f * 5
      const hy = -f * 4
      return (
        <g>
          <rect x="-10" y="-10" width="340" height="220" fill="#ebe4d0" />
          <path d={f ? "M318 150C334 110 324 70 300 52" : "M318 150C340 120 340 80 326 56"} stroke="#15161b" strokeWidth="18" strokeLinecap="round" fill="none" />
          <path d="M120 92C170 70 260 80 300 104 330 124 330 210 330 210H60z" fill="#15161b" />
          <g transform={"translate(" + hx + " " + hy + ")"}>
            <path d="M28 64L40 6 84 44z M108 40L146 4 152 70z" fill="#15161b" />
            <path d="M14 112C8 60 48 32 92 34 140 36 168 70 160 118 152 166 110 182 76 178 40 174 18 150 14 112z" fill="#15161b" />
            <ellipse cx="62" cy="100" rx="15" ry="9" fill="none" stroke="#f2b02c" strokeWidth="3" transform="rotate(-6 62 100)" />
            <ellipse cx="118" cy="96" rx="15" ry="9" fill="none" stroke="#f2b02c" strokeWidth="3" transform="rotate(4 118 96)" />
            <circle cx={f ? 68 : 56} cy="100" r="2.2" fill="#f2b02c" />
            <circle cx={f ? 124 : 112} cy="96" r="2.2" fill="#f2b02c" />
            <path d="M140 132q10-2 16 4" stroke="#e9e4d6" strokeWidth="1.2" fill="none" opacity="0.6" />
          </g>
          <Ghost x={84} y={132} s={1.25} fill="#9b978d" />
          <path d={"M" + (118 + hx) + " " + (150 + hy) + "l12-6v12zM" + (142 + hx) + " " + (150 + hy) + "l-12-6v12z"} fill="#f07a2b" />
          <Ghost x={198} y={126} s={1.3} />
          <Ghost x={262} y={130 - f * 4} s={1.25} />
        </g>
      )
    }
    case "window":
      return (
        <g>
          <rect x="-10" y="-10" width="340" height="220" fill="#0f1116" />
          <g stroke="#4a4f5a" strokeWidth="2" fill="none" opacity="0.9">
            <path d="M118 150V70a44 44 0 0 1 88 0v80z" />
            <path d="M123 146V71a39 39 0 0 1 78 0v75z" opacity="0.6" />
            <path d="M162 28v122M118 92h88" />
          </g>
          <Ghost x={228 - f * 16} y={142 - f * 8} s={1.3} fill="#a7a49c" />
          <Sparkle x={f ? 252 : 244} y={f ? 30 : 26} s={f ? 4 : 7} fill="#f4efe2" />
          {f ? <Sparkle x={60} y={48} s={6} fill="#f4efe2" /> : null}
          <circle cx="66" cy="120" r="1.1" fill="#f4efe2" />
        </g>
      )
    case "glow":
    default:
      return (
        <g>
          <rect x="-10" y="-10" width="340" height="220" fill="#f7b52d" />
          <g transform={"rotate(" + (f ? 18 : 0) + " 56 54)"} stroke="#ec8b2f" strokeWidth="8" fill="none" strokeLinecap="round">
            <path d="M56 40a14 14 0 1 1-14 14M56 26a28 28 0 1 1-28 28M56 12a42 42 0 1 1-42 42" />
          </g>
          <path d="M108 140C110 80 160 52 214 56 274 60 316 102 314 160 312 214 270 240 210 240 150 240 106 200 108 140z" fill={ORANGE} />
          <path d="M60 150Q108 104 164 126Q142 152 152 186Q106 160 60 150z" fill="#df621f" />
          <Sparkle x={f ? 104 : 214} y={f ? 154 : 118} s={7} fill={INK} />
        </g>
      )
  }
}

const CSS =
  ".ttf-root{position:relative;box-sizing:border-box;width:100%;overflow:hidden;container:ttf/size;isolation:isolate;font-family:'Archivo Black',ui-sans-serif,system-ui,sans-serif}" +
  ".ttf-root *,.ttf-root *::before,.ttf-root *::after{box-sizing:border-box}" +
  ".ttf-grid{position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(rgba(214,224,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(214,224,255,.07) 1px,transparent 1px);background-size:calc(var(--fw) * .056) calc(var(--fw) * .056);background-position:center}" +
  ".ttf-noise{position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none}" +
  ".ttf-frame{--fw:min(100cqw,177.8cqh);position:absolute;left:50%;top:50%;width:var(--fw);aspect-ratio:736/414;transform:translate(-50%,-50%);perspective:calc(var(--fw) * 2.2)}" +
  ".ttf-grid{--fw:min(100cqw,177.8cqh)}" +
  ".ttf-bar{position:absolute;left:94%;top:43%;width:max(3px,.42%);height:22%;border-radius:2px;background:linear-gradient(#6b7ca6 0%,#e9e6dc 10%,#f4ecd0 15%,#f0782a 19%,#f39a2e 45%,#f0782a 59%,#f6d36a 70%,#efe9d8 84%,#8291b8 100%);opacity:.92}" +
  "@container ttf (max-width: 640px){.ttf-frame,.ttf-grid{--fw:118cqw}.ttf-bar{left:39%;top:84%;width:22%;height:max(3px,.42%);background:linear-gradient(90deg,#6b7ca6 0%,#e9e6dc 10%,#f4ecd0 15%,#f0782a 19%,#f39a2e 45%,#f0782a 59%,#f6d36a 70%,#efe9d8 84%,#8291b8 100%)}}" +
  ".ttf-tilt{position:absolute;left:50%;top:50%;width:75%;transform-style:preserve-3d;transform:translate(-50%,-50%);will-change:transform}" +
  ".ttf-link{display:block;color:inherit;text-decoration:none;outline:none;border-radius:.6cqw}" +
  ".ttf-link:focus-visible .ttf-ticket{outline:2px solid #f6c445;outline-offset:6px}" +
  ".ttf-ticket{position:relative;display:flex;gap:1.1cqw;width:100%;aspect-ratio:100/39;container-type:inline-size;filter:drop-shadow(0 1.2cqw 1.6cqw rgba(0,0,0,.5));color:#262c3b}" +
  ".ttf-part{position:relative;height:100%;overflow:hidden;background:#f6f3ea;" +
  "-webkit-mask:radial-gradient(circle at 0 50%,#0000 .42cqw,#000 .47cqw) left/1cqw 1.45cqw repeat-y,radial-gradient(circle at 100% 50%,#0000 .42cqw,#000 .47cqw) right/1cqw 1.45cqw repeat-y,linear-gradient(#000 0 0) center/calc(100% - 1.4cqw) 100% no-repeat;" +
  "mask:radial-gradient(circle at 0 50%,#0000 .42cqw,#000 .47cqw) left/1cqw 1.45cqw repeat-y,radial-gradient(circle at 100% 50%,#0000 .42cqw,#000 .47cqw) right/1cqw 1.45cqw repeat-y,linear-gradient(#000 0 0) center/calc(100% - 1.4cqw) 100% no-repeat}" +
  ".ttf-foil{position:absolute;top:0;bottom:0;width:100cqw;pointer-events:none;mix-blend-mode:multiply;background:linear-gradient(104deg,#fff0 0%,#a9b7df 6%,#fff0 13%,#f5dc6c 20%,#fff0 27%,#9ea6d4 35%,#fff0 43%,#f6e07a 51%,#fff0 58%,#b2c0e4 66%,#fff0 74%,#f3d866 82%,#fff0 89%,#a9b7df 95%,#fff0 100%);background-size:200% 100%;background-position:var(--sh,30%) 0;filter:blur(.5cqw);opacity:.95}" +
  ".ttf-body .ttf-foil{left:0}.ttf-stub .ttf-foil{left:-72.1cqw}" +
  ".ttf-body{flex:0 0 71cqw;display:grid;grid-template-columns:50cqw 1fr;grid-template-rows:2.6cqw 1fr;column-gap:1.4cqw;padding:.9cqw 1.9cqw 2.6cqw 2.4cqw}" +
  ".ttf-stub{flex:1 1 auto;display:grid;grid-template-columns:1fr auto;column-gap:.8cqw;padding:2.3cqw 1.9cqw 2cqw 2.1cqw}" +
  ".ttf-date,.ttf-micro,.ttf-k,.ttf-v,.ttf-code,.ttf-admit{position:relative;font-family:'Space Mono',ui-monospace,monospace;font-weight:400;letter-spacing:.04em;line-height:1.5;white-space:nowrap}" +
  ".ttf-date{grid-column:1;grid-row:1;align-self:center;font-size:1cqw}" +
  ".ttf-win{position:relative;grid-column:1;grid-row:2;display:block;width:100%;height:100%;max-width:none}" +
  ".ttf-col{position:relative;grid-column:2;grid-row:1/3;writing-mode:vertical-rl;transform:rotate(180deg);display:flex;flex-direction:column;justify-content:space-between;align-items:stretch;padding:1.4cqw 0 .4cqw}" +
  ".ttf-row{display:flex;justify-content:space-between;align-items:center}" +
  ".ttf-micro{font-size:1cqw;opacity:.8}" +
  ".ttf-lock{display:flex;flex-direction:column;padding-block:.24em;line-height:.84;text-transform:uppercase;letter-spacing:-.01em}" +
  ".ttf-body .ttf-lock{font-size:3.2cqw}.ttf-stub .ttf-lock{font-size:3cqw;align-items:flex-start}" +
  ".ttf-or{font-family:Fraunces,Georgia,serif;font-style:italic;font-weight:600;text-transform:none;letter-spacing:0;color:#e0a514;font-size:.4em;line-height:1.75}" +
  ".ttf-body .ttf-or{padding:0 .2em}" +
  ".ttf-num{font-size:3cqw;line-height:1.25;color:var(--ttf-num,#f07a2b)}" +
  ".ttf-name{font-family:Fraunces,Georgia,serif;font-weight:700;font-size:2.2cqw;line-height:1.35;letter-spacing:-.01em}" +
  ".ttf-marks{display:flex;justify-content:space-between;align-items:center}" +
  ".ttf-mk{display:block;width:1.3cqw;height:1.3cqw;flex:none}" +
  ".ttf-main{display:flex;flex-direction:column;min-width:0}" +
  ".ttf-head{display:flex;justify-content:space-between;align-items:flex-start}" +
  ".ttf-head .ttf-marks{flex-direction:column;gap:1cqw;padding-top:.3cqw}" +
  ".ttf-big{font-size:4.6cqw;line-height:1.2;margin-top:1cqw;color:var(--ttf-num,#f07a2b)}" +
  ".ttf-fill{flex:1 1 auto}" +
  ".ttf-sdate{font-family:'Space Mono',ui-monospace,monospace;font-size:1cqw;line-height:1.5;white-space:nowrap}" +
  ".ttf-table{display:grid;grid-template-columns:repeat(3,auto);justify-content:space-between;row-gap:.1cqw;margin:.8cqw 0 .9cqw}" +
  ".ttf-k{font-size:.85cqw;opacity:.7}.ttf-v{font-size:1cqw}" +
  ".ttf-bars{display:block;width:100%;height:2.8cqw;max-width:none}" +
  ".ttf-code{font-size:.85cqw;margin-top:.1cqw;letter-spacing:.12em}" +
  ".ttf-admit{font-size:.9cqw;margin-top:.5cqw;display:flex;justify-content:space-between}" +
  ".ttf-side{writing-mode:vertical-rl;font-family:Fraunces,Georgia,serif;font-weight:700;font-size:1.5cqw;line-height:1.35;align-self:center;white-space:nowrap}" +
  ".ttf-sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
  "@media (prefers-reduced-motion: reduce){.ttf-tilt{will-change:auto}}"

function Mark({ kind }: { kind: "plus" | "crop" }) {
  return (
    <svg className="ttf-mk" viewBox="0 0 10 10" aria-hidden="true">
      {kind === "plus" ? (
        <path d="M5 0.5v9M0.5 5h9" stroke="currentColor" strokeWidth="1.3" />
      ) : (
        <path d="M0.7 3.5V0.7h2.8M6.5 0.7h2.8v2.8M9.3 6.5v2.8H6.5M3.5 9.3H0.7V6.5" stroke="currentColor" strokeWidth="1.3" fill="none" />
      )}
    </svg>
  )
}

export default function TrickTicketFlip({
  scenes = ALL,
  lockup = ["After", "open studio", "Dark"],
  name = "Kedhareswer",
  date = "Oct 31 · 9 pm",
  guests = ["Client 1", "Client 2", "Client 3"],
  href = "mailto:" + EMAIL,
  interval = 0.2,
  height = "100svh",
  className,
  style,
}: TrickTicketFlipProps) {
  const list = scenes.length ? scenes : ALL
  const n = list.length
  const root = useRef(null as HTMLDivElement | null)
  const tilt = useRef(null as HTMLDivElement | null)
  const hover = useRef(false)
  const aim = useRef({ x: 0, y: 0, tx: 0, ty: 0 })
  const [frame, setFrame] = useState({ index: 0, sub: 0 })
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "")

  useEffect(() => {
    const el = root.current
    const tl = tilt.current
    if (!el || !tl) return
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    let visible = true
    let raf = 0
    let last = performance.now()
    let t = 0
    let shown = -1
    const period = interval * n
    const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting) })
    io?.observe(el)
    const apply = (pose: ReturnType<typeof poseAt>) => {
      const a = aim.current
      tl.style.transform =
        "translate(-50%,-50%) translate(" + pose.x.toFixed(3) + "%," + pose.y.toFixed(3) + "%) rotateZ(" + pose.rz.toFixed(3) + "deg) rotateY(" + (pose.ry + a.x * 9).toFixed(3) + "deg) rotateX(" + (-a.y * 7).toFixed(3) + "deg)"
      tl.style.setProperty("--sh", (pose.sheen + a.x * 26).toFixed(2) + "%")
    }
    const loop = () => {
      raf = requestAnimationFrame(loop)
      const now = performance.now()
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      if (mq.matches) {
        if (shown !== 0) { shown = 0; setFrame({ index: 0, sub: 0 }) }
        aim.current = { x: 0, y: 0, tx: 0, ty: 0 }
        apply(poseAt(period / 2, period * 2))
        return
      }
      if (!visible || document.hidden) return
      const a = aim.current
      const k = 1 - Math.pow(0.0015, dt)
      a.x += (a.tx - a.x) * k
      a.y += (a.ty - a.y) * k
      if (!hover.current) t = (t + dt) % (period * 1000)
      const fr = frameAt(t, interval, n)
      const key = fr.index * 2 + fr.sub
      if (key !== shown) { shown = key; setFrame(fr) }
      apply(poseAt(t, period))
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); io?.disconnect() }
  }, [interval, n])

  const onMove = (e: RPointerEvent) => {
    if (e.pointerType !== "mouse") return
    const r = e.currentTarget.getBoundingClientRect()
    hover.current = true
    aim.current.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
    aim.current.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
  }
  const onLeave = () => { hover.current = false; aim.current.tx = 0; aim.current.ty = 0 }

  const scene = list[frame.index]
  const num = pad2(frame.index + 1)
  const guest = guests.length ? guests[frame.index % guests.length] : ""
  const numColor = scene === "web" ? "#262c3b" : "#f07a2b"
  const clipId = "ttf-stamp-" + uid
  const grainId = "ttf-grain-" + uid
  const mottleId = "ttf-mottle-" + uid
  const roughId = "ttf-rough-" + uid
  const grain = (o: number, blend: "overlay" | "multiply" | "soft-light") => (
    <svg className="ttf-noise" aria-hidden="true" width="100%" height="100%" style={{ maxWidth: "none", mixBlendMode: blend, opacity: o }}>
      <rect width="100%" height="100%" filter={"url(#" + grainId + ")"} />
    </svg>
  )

  return (
    <div
      ref={root}
      className={["ttf-root", className || ""].filter(Boolean).join(" ")}
      style={{
        "--color-background": "#12151c",
        "--color-foreground": "#f4f0e6",
        "--color-primary": "#f07a2b",
        "--color-muted-foreground": "#8b93a8",
        "--color-border": "#2a3040",
        height,
        background: "var(--color-background)",
        color: "var(--color-foreground)",
        ...style,
      } as CSSProperties}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Fraunces:ital,opsz,wght@0,9..144,700;1,9..144,600&family=Space+Mono&display=swap" />
      <style>{CSS}</style>
      <div className="ttf-grid" aria-hidden="true" />
      <div className="ttf-frame">
        <span className="ttf-bar" aria-hidden="true" />
        <div ref={tilt} className="ttf-tilt" onPointerMove={onMove} onPointerLeave={onLeave}>
          <a className="ttf-link" href={href} aria-label={"RSVP to " + name + "'s " + lockup.join(" ").toLowerCase() + " by email"}>
            <div className="ttf-ticket" style={{ "--ttf-num": numColor } as CSSProperties}>
              <div className="ttf-part ttf-body">
                <span className="ttf-foil" aria-hidden="true" />
                {grain(0.35, "overlay")}
                <span className="ttf-date">{date}</span>
                <svg className="ttf-win" viewBox="0 0 320 210" preserveAspectRatio="none" width={320} height={210} style={{ maxWidth: "none" }} aria-hidden="true">
                  <defs>
                    <clipPath id={clipId}>
                      <path d={STAMP} />
                    </clipPath>
                    <filter id={grainId} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" stitchTiles="stitch" />
                      <feColorMatrix values="2.2 0 0 0 -0.6  2.2 0 0 0 -0.6  2.2 0 0 0 -0.6  0 0 0 0 1" />
                    </filter>
                    <filter id={mottleId} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
                      <feTurbulence type="fractalNoise" baseFrequency="0.03 0.05" numOctaves="3" seed="9" />
                      <feColorMatrix values="1.4 0 0 0 -0.2  1.4 0 0 0 -0.2  1.4 0 0 0 -0.2  0 0 0 0 1" />
                    </filter>
                    <filter id={roughId} x="-4%" y="-4%" width="108%" height="108%">
                      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="2" result="w" />
                      <feDisplacementMap in="SourceGraphic" in2="w" scale="5" xChannelSelector="R" yChannelSelector="G" result="d" />
                      <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="1" seed="5" result="c" />
                      <feDisplacementMap in="d" in2="c" scale="2.4" xChannelSelector="R" yChannelSelector="G" />
                    </filter>
                  </defs>
                  <g clipPath={"url(#" + clipId + ")"}>
                    <g filter={"url(#" + roughId + ")"}>
                      <Scene kind={scene} f={frame.sub} />
                    </g>
                    <rect width="320" height="210" filter={"url(#" + mottleId + ")"} opacity="0.22" style={{ mixBlendMode: "overlay" }} />
                    <rect width="320" height="210" filter={"url(#" + grainId + ")"} opacity="0.3" style={{ mixBlendMode: "overlay" }} />
                  </g>
                  <path d={STAMP} fill="none" stroke="#3a3833" strokeWidth="0.9" opacity="0.75" />
                </svg>
                <div className="ttf-col">
                  <span className="ttf-micro">{name} · {lockup[1]}</span>
                  <div className="ttf-row">
                    <span className="ttf-lock">
                      <span>{lockup[0]}</span>
                      <span className="ttf-or">{lockup[1]}</span>
                      <span>{lockup[2]}</span>
                    </span>
                    <span className="ttf-num">{num}</span>
                  </div>
                  <span className="ttf-name">{name}</span>
                  <span className="ttf-marks">
                    <Mark kind="plus" />
                    <Mark kind="crop" />
                    <Mark kind="crop" />
                    <Mark kind="plus" />
                  </span>
                </div>
              </div>
              <div className="ttf-part ttf-stub">
                <span className="ttf-foil" aria-hidden="true" />
                {grain(0.35, "overlay")}
                <div className="ttf-main">
                  <div className="ttf-head">
                    <span className="ttf-lock">
                      <span>{lockup[0]}</span>
                      <span className="ttf-or">{lockup[1]}</span>
                      <span>{lockup[2]}</span>
                    </span>
                    <span className="ttf-marks">
                      <Mark kind="crop" />
                      <Mark kind="plus" />
                    </span>
                  </div>
                  <span className="ttf-big">{num}</span>
                  <span className="ttf-fill" />
                  <span className="ttf-sdate">{date}</span>
                  <div className="ttf-table">
                    <span className="ttf-k">Guest</span>
                    <span className="ttf-k">Row</span>
                    <span className="ttf-k">Seat</span>
                    <span className="ttf-v">{guest}</span>
                    <span className="ttf-v">{num}</span>
                    <span className="ttf-v">13</span>
                  </div>
                  <svg className="ttf-bars" viewBox="0 0 100 10" preserveAspectRatio="none" width={100} height={10} style={{ maxWidth: "none" }} aria-hidden="true">
                    {BARS.map(([x, w], i) => <rect key={i} x={x} y="0" width={w} height="10" fill="#262c3b" />)}
                  </svg>
                  <span className="ttf-code">2610 31{num} 0013</span>
                  <span className="ttf-admit"><span>Admit</span><span>one</span><span>only</span></span>
                </div>
                <span className="ttf-side">{name}</span>
              </div>
            </div>
            <span className="ttf-sr">Project {num}</span>
          </a>
        </div>
      </div>
      {grain(0.16, "overlay")}
    </div>
  )
}
