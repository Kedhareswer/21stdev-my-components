"use client"

/**
 * Spring Dock: a two-state personal portfolio for Kedhareswer where everything lives in the dock.
 * The page's one idea is the dock as a physical object:
 *  - Intro: a monogram disc counts to 100 inside a ring, lifts into place, and the tiles are dealt out from the middle.
 *  - Dock: every tile is a spring. The row magnifies around the pointer and stays anchored under it, tiles can be
 *    pulled out and let go, and keyboard focus magnifies the same way.
 *  - Windows: a tile does not open a window, it becomes one. Its face grows into the cover and the text slides out of it.
 *  - Headline: the glyph set between the words flips to whichever tile is under the pointer.
 *  - About: the disc and the name travel to the head of a bio column while the dock sinks and shrinks; nothing cuts.
 *  - Play: a tour drives the pointer along the dock and opens each project in turn.
 *  - Theme: the new ground spreads from the switch as a circle while ink and glass cross over.
 * No images and no dependencies beyond React; pass `portrait` to put a photo in the disc.
 */
import * as React from "react"

const useIso = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

function prefersReduced(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

const OUT = "cubic-bezier(.22,1,.36,1)"
const INOUT = "cubic-bezier(.65,0,.35,1)"

// #region sd-logic
/* Pure helpers: no React, no DOM. Lifted out and run by tests. */
export function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

/** Smoothstep of v between a and b. */
export function smooth(a: number, b: number, v: number): number {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/** Scale of a tile whose rest centre is `dist` px from the pointer: `max` under it, 1 far away. */
export function magnify(dist: number, sigma: number, max: number): number {
  return 1 + (max - 1) * Math.exp(-(dist * dist) / (sigma * sigma))
}

/** One semi-implicit Euler step of a damped spring. Returns [position, velocity]. */
export function springStep(x: number, v: number, target: number, k: number, c: number, dt: number): [number, number] {
  const nv = v + (-k * (x - target) - c * v) * dt
  return [x + nv * dt, nv]
}

/** Tile edge in px for a stage of w x h holding n tiles; the compact dock is smaller. */
export function tileSize(w: number, h: number, n: number, compact: boolean): number {
  const fit = (w - 56) / (n * 1.14 + 1.1)
  const b = clamp(Math.min(h * 0.09, fit), 20, 56)
  return Math.round(compact ? Math.max(20, b * 0.76) : b)
}

/** Rest centre of tile i, measured from the dock's centre. A divider of gapW sits before tile `split`. */
export function restX(i: number, n: number, pitch: number, split: number, gapW: number): number {
  const total = n * pitch + gapW
  return i * pitch + pitch / 2 + (i >= split ? gapW : 0) - total / 2
}

/** How far to shift the dock so the rest point `u` stays under the pointer while tiles of the given widths grow. */
export function anchorShift(u: number, widths: number[], pitch: number, split: number, gapW: number): number {
  const n = widths.length
  const total = n * pitch + gapW
  let live = gapW
  for (let i = 0; i < n; i++) live += widths[i]
  const a = clamp(u + total / 2, 0, total)
  u = a - total / 2
  let rest = 0
  let x = 0
  for (let i = 0; i < n; i++) {
    if (i === split) {
      if (a <= rest + gapW) return u - (x + (a - rest) - live / 2)
      rest += gapW
      x += gapW
    }
    if (a <= rest + pitch || i === n - 1) return u - (x + ((a - rest) / pitch) * widths[i] - live / 2)
    rest += pitch
    x += widths[i]
  }
  return 0
}

/** Index of the tile whose rest slot holds u, or -1 outside the row. */
export function tileAt(u: number, n: number, pitch: number, split: number, gapW: number): number {
  let best = -1
  let bd = pitch * 0.62
  for (let i = 0; i < n; i++) {
    const d = Math.abs(u - restX(i, n, pitch, split, gapW))
    if (d < bd) {
      bd = d
      best = i
    }
  }
  return best
}

export function pad(n: number, len: number): string {
  let s = String(Math.max(0, Math.round(n)))
  while (s.length < len) s = "0" + s
  return s
}

/** Where a window sits on a stage: its box, the cover pane and the text pane. */
export function windowBox(w: number, h: number, dockZone: number): { x: number; y: number; w: number; h: number; narrow: boolean; cw: number; ch: number; bw: number; bh: number } {
  const narrow = w < 560
  const avail = Math.max(160, h - dockZone - 12)
  const H = Math.round(Math.min(narrow ? 520 : 400, avail))
  const W = Math.round(narrow ? w - 24 : Math.min(680, w - 48, H * 1.75))
  const cw = narrow ? W : Math.round(W * 0.42)
  const ch = narrow ? Math.round(H * 0.34) : H
  return { x: Math.round((w - W) / 2), y: Math.round(12 + (avail - H) / 2), w: W, h: H, narrow, cw, ch, bw: narrow ? W : W - cw, bh: narrow ? H - ch : H }
}
// #endregion

type Tile = {
  id: string
  label: string
  kind: "work" | "contact"
  a: string
  b: string
  ink: string
  eyebrow: string
  title: string
  blurb: string
  meta: [string, string][]
  cta: string
}

const TILES: Tile[] = [
  { id: "stack", label: "Project 01", kind: "work", a: "#ffc24a", b: "#ff7a1a", ink: "#3a1400", eyebrow: "Client 1 · 2026", title: "Project 01", blurb: "A checkout rebuilt around one spring curve. Every step hands off to the next without a cut.", meta: [["Role", "Design and build"], ["Stack", "React, springs"]], cta: "Read the case" },
  { id: "orbit", label: "Project 02", kind: "work", a: "#5fe0a8", b: "#0f9d6b", ink: "#02261a", eyebrow: "Client 2 · 2026", title: "Project 02", blurb: "A booking flow for a travel brand, with maps that settle under the finger instead of snapping.", meta: [["Role", "Interaction lead"], ["Stack", "React, canvas"]], cta: "Read the case" },
  { id: "spark", label: "Project 03", kind: "work", a: "#3a3a40", b: "#0c0c0e", ink: "#ffffff", eyebrow: "Client 3 · 2025", title: "Project 03", blurb: "A design system of forty components, each documented with the motion it ships with.", meta: [["Role", "System design"], ["Stack", "Tokens, React"]], cta: "Read the case" },
  { id: "grid", label: "Components", kind: "work", a: "#ff8a7a", b: "#f0352b", ink: "#ffffff", eyebrow: "Open source · Ongoing", title: "Components", blurb: "Free React components with one bold idea each. Copy the file, keep the physics.", meta: [["Format", "One file each"], ["Licence", "Free to use"]], cta: "Browse the library" },
  { id: "layout", label: "Templates", kind: "work", a: "#8fd0ff", b: "#2f7df6", ink: "#ffffff", eyebrow: "Catalogue · Ongoing", title: "Templates", blurb: "Full pages with an intro that hands off into the hero. Built to be rewritten, not reskinned.", meta: [["Format", "Single page"], ["Themes", "Light and dark"]], cta: "See the templates" },
  { id: "coil", label: "Motion lab", kind: "work", a: "#c7a6ff", b: "#6a3df0", ink: "#ffffff", eyebrow: "Experiments · Weekly", title: "Motion lab", blurb: "Springs, morphs and pointer studies that are too odd for client work. For now.", meta: [["Format", "Small studies"], ["Rule", "No hard cuts"]], cta: "Open the lab" },
  { id: "lines", label: "Notes", kind: "work", a: "#fbf6ea", b: "#e6dcc6", ink: "#1b1a17", eyebrow: "Writing · Monthly", title: "Notes", blurb: "Short notes on easing, layout audits and why a cut is almost never the right transition.", meta: [["Length", "Five minutes"], ["Latest", "On springs"]], cta: "Read the notes" },
  { id: "mail", label: "Email", kind: "contact", a: "#7fe3ff", b: "#1c9be8", ink: "#ffffff", eyebrow: "Replies within a day", title: "Say hello", blurb: "Tell me what you are building and when you need it. A two-line brief is enough to start.", meta: [], cta: "Write an email" },
  { id: "cal", label: "Book a call", kind: "contact", a: "#ffffff", b: "#e9e7e1", ink: "#e5372b", eyebrow: "Thirty minutes", title: "Book a call", blurb: "Bring the rough idea. I will bring questions and a first sketch of how it could move.", meta: [["Days", "Tuesday to Thursday"], ["Where", "Video, any timezone"]], cta: "Ask for a slot" },
  { id: "link", label: "Elsewhere", kind: "contact", a: "#6b6f7b", b: "#2a2c33", ink: "#ffffff", eyebrow: "Around the web", title: "Elsewhere", blurb: "The components and templates are published in the open, with the source one click away.", meta: [["Library", "21st.dev/@kedhareswer"], ["Status", "Booking for 2027"]], cta: "Open the library" },
]
const N = TILES.length
const SPLIT = 7

function Glyph(props: { id: string }) {
  const s = { fill: "none", stroke: "currentColor", strokeWidth: 3.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }
  let body: React.ReactNode = null
  if (props.id === "stack")
    body = (
      <>
        <rect x="13" y="21" width="29" height="29" rx="7" opacity=".5" transform="rotate(-9 27.5 35.5)" />
        <rect x="23" y="13" width="29" height="29" rx="7" />
      </>
    )
  else if (props.id === "orbit")
    body = (
      <>
        <circle cx="32" cy="32" r="9" />
        <ellipse cx="32" cy="32" rx="23" ry="9" transform="rotate(-24 32 32)" {...s} strokeWidth={3.2} />
      </>
    )
  else if (props.id === "spark") body = <path d="M32 9C34 24 40 30 55 32C40 34 34 40 32 55C30 40 24 34 9 32C24 30 30 24 32 9Z" />
  else if (props.id === "grid")
    body = (
      <>
        <rect x="14" y="14" width="16" height="16" rx="5" />
        <circle cx="42" cy="22" r="8" opacity=".6" />
        <rect x="14" y="34" width="16" height="16" rx="5" opacity=".6" />
        <rect x="34" y="34" width="16" height="16" rx="5" />
      </>
    )
  else if (props.id === "layout")
    body = (
      <>
        <rect x="12" y="14" width="40" height="36" rx="8" {...s} />
        <rect x="19" y="21" width="26" height="6" rx="3" />
        <rect x="19" y="32" width="10" height="11" rx="3" />
        <rect x="33" y="32" width="12" height="11" rx="3" opacity=".55" />
      </>
    )
  else if (props.id === "coil") body = <path d="M11 41C11 21 22 21 22 34C22 47 32 47 32 32C32 17 42 17 42 30C42 43 53 43 53 23" {...s} strokeWidth={4.2} />
  else if (props.id === "lines")
    body = (
      <>
        <rect x="15" y="18" width="34" height="5" rx="2.5" />
        <rect x="15" y="29.5" width="24" height="5" rx="2.5" opacity=".55" />
        <rect x="15" y="41" width="29" height="5" rx="2.5" />
      </>
    )
  else if (props.id === "mail")
    body = (
      <>
        <rect x="11" y="17" width="42" height="30" rx="8" {...s} />
        <path d="M17 25L32 35L47 25" {...s} />
      </>
    )
  else if (props.id === "cal")
    body = (
      <>
        <rect x="13" y="15" width="38" height="36" rx="9" {...s} />
        <path d="M14 27H50" {...s} />
        <circle cx="32" cy="39" r="4.6" />
      </>
    )
  else
    body = (
      <>
        <rect x="9" y="24" width="27" height="16" rx="8" {...s} strokeWidth={4} />
        <rect x="28" y="24" width="27" height="16" rx="8" {...s} strokeWidth={4} />
      </>
    )
  return (
    <svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true" focusable="false">
      {body}
    </svg>
  )
}

function skin(t: Tile): React.CSSProperties {
  return { background: "linear-gradient(158deg, " + t.a + " 0%, " + t.b + " 100%)", color: t.ink }
}

const GROUND = { light: "#edece8", dark: "#0d0d10" }

const CSS = [
  ".sd-root{position:relative;overflow:hidden;container-type:size;isolation:isolate;font-family:'Inter Tight',ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;color:var(--sd-fg);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;line-height:1.2;touch-action:pan-y}",
  ".sd-root[data-theme=light]{--sd-fg:#171613;--sd-mute:#6c6962;--sd-line:rgba(23,22,19,.14);--sd-card:#ffffff;--sd-tray:rgba(255,255,255,.62);--sd-trayline:rgba(255,255,255,.95);--sd-glow:rgba(255,255,255,.95);--sd-shadow:rgba(40,34,20,.22);--sd-chip:#171613;--sd-chipink:#f4f2ec;--sd-acc:#f0452b;--sd-pool:.5}",
  ".sd-root[data-theme=dark]{--sd-fg:#f2f0ea;--sd-mute:#9a978f;--sd-line:rgba(255,255,255,.16);--sd-card:#1a1a1f;--sd-tray:rgba(255,255,255,.08);--sd-trayline:rgba(255,255,255,.16);--sd-glow:rgba(118,126,255,.16);--sd-shadow:rgba(0,0,0,.6);--sd-chip:#f2f0ea;--sd-chipink:#15151a;--sd-acc:#ff6a4d;--sd-pool:.42}",
  ".sd-root *,.sd-root *::before,.sd-root *::after{box-sizing:border-box}",
  ".sd-root :where(button){font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;-webkit-tap-highlight-color:transparent}",
  ".sd-root :where(a){color:inherit}",
  ".sd-root :focus-visible{outline:2px solid var(--sd-acc);outline-offset:3px}",
  ".sd-root :where(svg){display:block;max-width:none}",
  ".sd-wash{position:absolute;border-radius:50%;z-index:0;pointer-events:none;transform:scale(.01);opacity:0}",
  ".sd-glowlayer{position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(70% 55% at 50% 0%,var(--sd-glow),transparent 70%);transition:opacity .8s " + OUT + "}",
  /* pill */
  ".sd-pill{position:absolute;z-index:7;top:14px;left:50%;height:32px;padding:0 5px;display:flex;align-items:center;border:1px solid var(--sd-line);border-radius:999px;background:var(--sd-tray);transform:translate3d(-50%,0,0);opacity:1;transition:transform .9s " + OUT + ",opacity .6s " + OUT + ",border-color .6s,background-color .6s;overflow:hidden}",
  ".sd-root[data-phase=load] .sd-pill{transform:translate3d(-50%,-10px,0);opacity:0}",
  ".sd-root[data-phase=home] .sd-pill,.sd-root[data-phase=about] .sd-pill{transition-delay:.6s,.6s,0s,0s}",
  ".sd-root[data-settled] .sd-pill{transition-delay:0s}",
  ".sd-pb{width:28px;height:24px;display:grid;place-items:center;border-radius:999px;color:var(--sd-mute);transition:color .3s,background-color .3s}",
  ".sd-pb:hover,.sd-pt:hover{color:var(--sd-fg)}",
  ".sd-pb svg{width:14px;height:14px;grid-area:1/1}",
  ".sd-sep{width:1px;height:12px;background:var(--sd-line);margin:0 2px;flex:none}",
  ".sd-pt{height:24px;padding:0 10px 0 8px;font-size:12.5px;letter-spacing:.01em;color:var(--sd-mute);border-radius:999px;transition:color .3s}",
  ".sd-roll{display:grid;overflow:hidden;height:16px;line-height:16px}",
  ".sd-roll span{grid-area:1/1;transition:transform .55s " + OUT + ",opacity .4s " + OUT + "}",
  ".sd-roll span:nth-child(2){transform:translate3d(0,16px,0);opacity:0}",
  ".sd-root[data-phase=about] .sd-roll span:nth-child(1){transform:translate3d(0,-16px,0);opacity:0}",
  ".sd-root[data-phase=about] .sd-roll span:nth-child(2){transform:translate3d(0,0,0);opacity:1}",
  ".sd-bar{position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--sd-acc);transform:scaleX(0);transform-origin:0 50%;opacity:0;transition:opacity .4s}",
  ".sd-root[data-tour] .sd-bar{opacity:1}",
  ".sd-sun g{transform-origin:12px 12px;transition:transform .7s " + OUT + ",opacity .4s}",
  ".sd-sun .sd-core{transform-origin:12px 12px;transition:transform .7s " + OUT + "}",
  ".sd-sun .sd-cut{transition:transform .7s " + OUT + "}",
  ".sd-root[data-theme=dark] .sd-sun g{transform:rotate(60deg) scale(.4);opacity:0}",
  ".sd-root[data-theme=dark] .sd-sun .sd-core{transform:scale(1.7)}",
  ".sd-root[data-theme=dark] .sd-sun .sd-cut{transform:translate3d(-9px,7px,0)}",
  ".sd-play path{transform-origin:12px 12px;transition:transform .45s " + OUT + ",opacity .3s " + OUT + "}",
  ".sd-play .sd-pa{transform:scale(.6);opacity:0}",
  ".sd-root[data-tour] .sd-play .sd-pl{transform:scale(.6);opacity:0}",
  ".sd-root[data-tour] .sd-play .sd-pa{transform:scale(1);opacity:1;transition-delay:.12s}",
  ".sd-root:not([data-tour]) .sd-play .sd-pl{transition-delay:.12s}",
  /* travellers */
  ".sd-disc{position:absolute;z-index:4;left:0;top:0;border-radius:50%;container-type:size;pointer-events:none;transform-origin:0 0;transition:transform .95s " + OUT + "}",
  ".sd-disc.sd-noanim,.sd-name.sd-noanim{transition:none}",
  ".sd-ball{position:absolute;inset:0;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:radial-gradient(120% 120% at 30% 20%,color-mix(in srgb,var(--sd-fg) 74%,#fff) 0%,var(--sd-fg) 52%,color-mix(in srgb,var(--sd-fg) 78%,#000) 100%);color:" + "var(--sd-chipink);box-shadow:0 18cqh 30cqh -16cqh var(--sd-shadow),inset 0 1px 0 rgba(255,255,255,.35);transition:background-color .6s,color .6s}",
  ".sd-ball b{font-family:'Instrument Serif','Iowan Old Style',Georgia,serif;font-style:italic;font-weight:400;font-size:62cqh;line-height:1;transform:translate3d(-2cqh,-3cqh,0)}",
  ".sd-ball img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover}",
  ".sd-ball::after{content:'';position:absolute;inset:0;border-radius:50%;background:radial-gradient(60% 40% at 34% 16%,rgba(255,255,255,.5),transparent 70%);mix-blend-mode:soft-light}",
  ".sd-ring{position:absolute;inset:-9%;width:118%;height:118%;transform:rotate(-90deg);transition:opacity .5s " + OUT + "}",
  ".sd-ring circle{fill:none;stroke-width:1.6;stroke-linecap:round}",
  ".sd-ring .sd-rt{stroke:var(--sd-line)}",
  ".sd-ring .sd-rp{stroke:var(--sd-acc);stroke-dasharray:100;stroke-dashoffset:100}",
  ".sd-root:not([data-phase=load]) .sd-ring{opacity:0}",
  ".sd-name{position:absolute;z-index:4;left:0;top:0;white-space:nowrap;font-size:var(--sd-namefs);font-weight:500;letter-spacing:-.005em;transition:transform 0s,opacity .5s " + OUT + " .32s,color .4s .16s}",
  ".sd-name.sd-out{opacity:0;transition:opacity .18s " + OUT + "}",
  ".sd-root[data-phase=load] .sd-name{opacity:0}",
  ".sd-root[data-phase=home]:not([data-settled]) .sd-name{transition-delay:0s,.5s,0s}",
  ".sd-ghost{visibility:hidden;white-space:nowrap;width:max-content;font-size:var(--sd-namefs);font-weight:500;letter-spacing:-.005em}",
  /* loader */
  ".sd-load{position:absolute;inset:0;z-index:3;display:grid;place-items:center;pointer-events:none}",
  ".sd-loadbox{display:grid;justify-items:center;gap:clamp(14px,3.4cqh,30px)}",
  ".sd-slot-load{width:clamp(84px,22cqh,170px);aspect-ratio:1}",
  ".sd-count{font-size:12.5px;letter-spacing:.18em;font-variant-numeric:tabular-nums;color:var(--sd-mute);transition:opacity .45s " + OUT + ",transform .6s " + OUT + "}",
  ".sd-root:not([data-phase=load]) .sd-count{opacity:0;transform:translate3d(0,10px,0)}",
  ".sd-skip{position:absolute;z-index:8;left:50%;bottom:18px;transform:translate3d(-50%,0,0);font-size:12px;color:var(--sd-mute);padding:6px 12px;border-radius:999px;border:1px solid var(--sd-line);transition:opacity .4s,color .3s}",
  ".sd-skip:hover{color:var(--sd-fg)}",
  ".sd-root:not([data-phase=load]) .sd-skip{opacity:0;pointer-events:none}",
  /* home */
  ".sd-home{position:absolute;z-index:2;left:0;right:0;top:54px;bottom:calc(clamp(14px,7cqh,84px) + var(--sd-b,48px)*1.9 + 44px);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 20px;text-align:center}",
  ".sd-slot-home{width:clamp(46px,12cqh,104px);aspect-ratio:1;flex:none}",
  ".sd-slotname{margin-top:clamp(6px,1.4cqh,12px)}",
  ".sd-h{margin:clamp(10px,3.2cqh,34px) 0 0;font-size:min(5.5cqw,10cqh);font-weight:500;letter-spacing:-.035em;line-height:1.02;color:var(--sd-fg);text-wrap:balance;transition:color .4s .16s}",
  ".sd-line{display:block}",
  ".sd-line:nth-child(2){transform:translate3d(.42em,0,0)}",
  ".sd-w{display:inline-block;opacity:0;transform:translate3d(0,.5em,0);transition:opacity .7s " + OUT + ",transform .95s " + OUT + ";transition-delay:calc(var(--i)*30ms)}",
  ".sd-root[data-phase=home] .sd-w{opacity:1;transform:translate3d(0,0,0);transition-delay:calc(var(--d,330ms) + var(--i)*55ms)}",
  ".sd-root[data-phase=home]:not([data-settled]) .sd-w{--d:600ms}",
  ".sd-root[data-phase=about] .sd-w{transform:translate3d(0,-.38em,0);transition-duration:.28s,.4s;transition-delay:calc(var(--i)*16ms)}",
  ".sd-it{font-family:'Instrument Serif','Iowan Old Style',Georgia,serif;font-style:italic;font-weight:400;font-size:1.16em;letter-spacing:-.02em;line-height:.8;padding-right:.06em}",
  ".sd-inline{display:inline-block;width:.86em;height:.86em;vertical-align:-.06em;perspective:400px}",
  ".sd-flip{display:block;position:relative;width:100%;height:100%;border-radius:23%;box-shadow:inset 0 1px 0 rgba(255,255,255,.5),inset 0 -.08em .16em rgba(0,0,0,.14),0 .12em .22em -.08em var(--sd-shadow);animation:sd-flip .62s " + OUT + " both;transform-origin:50% 60%}",
  "@keyframes sd-flip{0%{transform:rotateX(-88deg) translate3d(0,.12em,0)}60%{transform:rotateX(14deg)}100%{transform:rotateX(0)}}",
  /* about */
  ".sd-about{position:absolute;z-index:2;left:50%;top:60px;bottom:calc(var(--sd-b,48px)*1.36 + 66px);width:min(460px,100cqw - 44px);transform:translate3d(-50%,0,0);display:flex;flex-direction:column;justify-content:center;pointer-events:none}",
  ".sd-root[data-phase=about] .sd-about{pointer-events:auto}",
  ".sd-ahead{display:flex;align-items:center;gap:12px;flex:none;padding-bottom:clamp(8px,2.2cqh,20px)}",
  ".sd-slot-about{width:44px;height:44px;flex:none}",
  ".sd-role{display:block;margin-top:3px;font-size:13px;color:var(--sd-mute)}",
  ".sd-bio{flex:0 1 auto;min-height:0;overflow-y:auto;scrollbar-width:none;font-size:15.5px;line-height:1.5;letter-spacing:-.003em;-webkit-mask-image:linear-gradient(#000 calc(100% - 22px),transparent);mask-image:linear-gradient(#000 calc(100% - 22px),transparent);padding-bottom:22px}",
  ".sd-bio::-webkit-scrollbar{display:none}",
  ".sd-bio p{margin:0 0 .95em}",
  ".sd-l{opacity:0;transform:translate3d(0,.7em,0);transition:opacity .3s " + OUT + ",transform .4s " + OUT + ",color .4s .16s}",
  ".sd-root[data-phase=about] .sd-l{opacity:1;transform:translate3d(0,0,0);transition-duration:.7s,.9s,.4s;transition-delay:calc(430ms + var(--i)*70ms),calc(430ms + var(--i)*70ms),.16s}",
  ".sd-u{text-decoration:underline;text-decoration-color:var(--sd-line);text-decoration-thickness:1.5px;text-underline-offset:3px;transition:text-decoration-color .3s}",
  ".sd-u:hover{text-decoration-color:var(--sd-acc)}",
  ".sd-hint{display:inline-flex;align-items:center;gap:6px;color:var(--sd-mute);font-size:14px}",
  ".sd-hint svg{width:12px;height:12px;animation:sd-nod 1.8s " + INOUT + " infinite}",
  "@keyframes sd-nod{0%,100%{transform:translate3d(0,-2px,0)}50%{transform:translate3d(0,3px,0)}}",
  /* dock */
  ".sd-dock{position:absolute;z-index:7;left:50%;bottom:clamp(14px,7cqh,84px);transform:translate3d(-50%,0,0);transition:bottom .95s " + OUT + ";touch-action:none;-webkit-user-select:none;user-select:none}",
  ".sd-root[data-phase=about] .sd-dock{bottom:14px}",
  ".sd-pool{position:absolute;left:50%;bottom:calc(var(--sd-bb,48px)*-1.5);width:calc(var(--sd-bb,48px)*9);height:calc(var(--sd-bb,48px)*5);margin-left:calc(var(--sd-bb,48px)*-4.5);border-radius:50%;pointer-events:none;opacity:0;-webkit-mask-image:radial-gradient(closest-side,#000,transparent);mask-image:radial-gradient(closest-side,#000,transparent);transition:opacity .7s " + OUT + ",background-color .5s " + OUT + "}",
  ".sd-root[data-lit] .sd-pool{opacity:var(--sd-pool)}",
  ".sd-tray{position:absolute;left:0;right:0;bottom:0;height:calc(var(--sd-bb,48px) + 16px);border-radius:calc(var(--sd-bb,48px)*.3 + 8px);background:var(--sd-tray);border:1px solid var(--sd-trayline);box-shadow:0 22px 40px -22px var(--sd-shadow),0 2px 6px -2px var(--sd-shadow);opacity:0;transition:opacity .7s " + OUT + ",background-color .6s,border-color .6s}",
  ".sd-root[data-ready] .sd-tray{opacity:1}",
  ".sd-tiles{position:relative;display:flex;align-items:flex-end;height:calc(var(--sd-bb,48px) + 16px);padding:8px calc(8px - var(--sd-bb,48px)*.07)}",
  ".sd-tile{position:relative;flex:none;display:block;width:0;height:0;outline-offset:0}",
  ".sd-root .sd-tile:focus-visible{outline:none}",
  ".sd-tile:focus-visible .sd-face{outline:2px solid var(--sd-acc);outline-offset:3px}",
  ".sd-face{position:absolute;left:50%;bottom:0;border-radius:23%;opacity:0;will-change:transform;box-shadow:inset 0 1px 0 rgba(255,255,255,.5),inset 0 -5px 10px rgba(0,0,0,.12),0 8px 14px -8px var(--sd-shadow)}",
  ".sd-face svg,.sd-art svg,.sd-flip svg{position:relative;width:100%;height:100%}",
  ".sd-face::before,.sd-win::before,.sd-flip::before{content:'';position:absolute;inset:0;border-radius:inherit;background:radial-gradient(90% 70% at 22% 8%,rgba(255,255,255,.34),transparent 62%);pointer-events:none}",
  ".sd-tip{position:absolute;left:50%;bottom:calc(100% + 9px);padding:4px 9px;border-radius:8px;background:var(--sd-chip);color:var(--sd-chipink);font-size:12px;font-weight:500;white-space:nowrap;pointer-events:none;opacity:0;transform:translate3d(-50%,5px,0);transition:opacity .12s " + OUT + ",transform .3s " + OUT + ",background-color .6s,color .6s}",
  ".sd-tile[data-edge=l] .sd-tip{left:0;transform:translate3d(0,5px,0)}",
  ".sd-tile[data-edge=r] .sd-tip{left:auto;right:0;transform:translate3d(0,5px,0)}",
  ".sd-tile[data-hot] .sd-tip{opacity:1;transform:translate3d(-50%,0,0);transition-duration:.22s,.3s,.6s,.6s;transition-delay:.1s,.1s,0s,0s}",
  ".sd-tile[data-hot][data-edge] .sd-tip{transform:translate3d(0,0,0)}",
  ".sd-run{position:absolute;left:50%;bottom:-6px;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:var(--sd-fg);opacity:0;transition:opacity .3s}",
  ".sd-tile[data-run] .sd-run{opacity:.7}",
  ".sd-div{flex:none;align-self:center;width:0;height:60%;position:relative;opacity:0;transition:opacity .6s " + OUT + "}",
  ".sd-div::after{content:'';position:absolute;left:50%;top:0;bottom:0;width:1px;background:var(--sd-line)}",
  ".sd-root[data-ready] .sd-div{opacity:1}",
  /* window */
  ".sd-scrim{position:absolute;inset:0;z-index:6;opacity:0;pointer-events:none}",
  ".sd-root[data-win] .sd-scrim{pointer-events:auto}",
  ".sd-win{position:absolute;z-index:9;left:0;top:0;overflow:hidden;box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 40px 70px -30px var(--sd-shadow),0 6px 18px -8px var(--sd-shadow)}",
  ".sd-art{position:absolute;left:0;top:0}",
  ".sd-num{position:absolute;left:20px;bottom:12px;font-family:'Instrument Serif',Georgia,serif;font-style:italic;font-size:44px;line-height:1;opacity:0;pointer-events:none}",
  ".sd-body{position:absolute;right:0;bottom:0;background:var(--sd-card);color:var(--sd-fg);padding:22px 24px;display:flex;flex-direction:column;justify-content:center;transition:background-color .6s,color .6s}",
  ".sd-b{opacity:0;transform:translate3d(0,10px,0);transition:opacity .2s " + OUT + ",transform .25s " + OUT + "}",
  ".sd-win[data-open] .sd-b{opacity:1;transform:translate3d(0,0,0);transition-duration:.6s,.75s;transition-delay:calc(240ms + var(--i)*55ms)}",
  ".sd-eye{font-size:12px;letter-spacing:.04em;color:var(--sd-mute)}",
  ".sd-title{margin:7px 0 0;font-size:28px;font-weight:500;letter-spacing:-.03em;line-height:1.05}",
  ".sd-blurb{margin:9px 0 0;font-size:14px;line-height:1.45;color:var(--sd-mute)}",
  ".sd-meta{margin:14px 0 0;padding:0;list-style:none;font-size:12.5px;border-top:1px solid var(--sd-line)}",
  ".sd-meta li{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-bottom:1px solid var(--sd-line)}",
  ".sd-meta span:first-child{color:var(--sd-mute)}",
  ".sd-acts{margin-top:16px;display:flex;align-items:center;gap:14px}",
  ".sd-cta{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 14px 0 16px;border-radius:999px;background:var(--sd-chip);color:var(--sd-chipink);font-size:13.5px;font-weight:500;text-decoration:none;transition:background-color .6s,color .6s}",
  ".sd-cta svg{width:12px;height:12px;transition:transform .4s " + OUT + "}",
  ".sd-cta:hover svg{transform:translate3d(3px,0,0)}",
  ".sd-copy{font-size:13px;color:var(--sd-mute)}",
  ".sd-root .sd-x{position:absolute;top:10px;right:10px;width:28px;height:28px;display:grid;place-items:center;border-radius:50%;color:var(--sd-mute);transition:color .3s,background-color .3s}",
  ".sd-root .sd-x:hover{color:var(--sd-fg);background:var(--sd-line)}",
  ".sd-x svg{width:11px;height:11px}",
  /* small stages */
  "@container (max-width:560px){.sd-h{font-size:min(9.6cqw,7.2cqh);line-height:1.04}.sd-line{display:inline}.sd-line:nth-child(2){transform:translate3d(0,0,0)}.sd-body{padding:18px 20px}.sd-title{font-size:25px}}",
  "@container (max-height:520px){.sd-title{font-size:22px}.sd-blurb{font-size:13px;margin-top:6px}.sd-meta{margin-top:10px}.sd-meta li{padding:4px 0}.sd-acts{margin-top:11px}.sd-cta{height:32px}.sd-body{padding:16px 20px}.sd-bio{font-size:14.5px}.sd-num{font-size:34px}}",
  "@media (prefers-reduced-motion:reduce){.sd-root *,.sd-root *::before,.sd-root *::after{transition-duration:.01ms!important;transition-delay:0ms!important;animation-duration:.01ms!important;animation-iteration-count:1!important}}",
].join("\n")

export type SpringDockFolioTemplateProps = {
  /** Definite height of the stage. */
  height?: string
  name?: string
  role?: string
  email?: string
  /** Image URL for the disc. Without one it shows the name's initial. */
  portrait?: string
  defaultTheme?: "light" | "dark"
  /** Play the counting intro on mount. */
  intro?: boolean
  /** Inject the Google Fonts link (Inter Tight, Instrument Serif). */
  loadFonts?: boolean
  className?: string
}

type Sim = {
  w: number
  h: number
  bt: number
  b: number
  bv: number
  tiles: { s: number; vs: number; p: number; vp: number; pt: number; x: number; y: number; vx: number; vy: number; cw: string; cf: string; ct: string; co: string }[]
  px: number | null
  anchor: number
  focus: number
  tour: { from: number; to: number; t0: number; dur: number; on: boolean; x: number }
  wp: number
  wv: number
  wt: number
  win: number
  pending: number
  cand: { i: number; x: number; y: number; id: number } | null
  drag: number
  dragged: boolean
  lx: number
  ly: number
  lt: number
  running: boolean
  last: number
  hot: number
  shift: string
  pool: string
  bb: string
}

export function SpringDockFolioTemplate(props: SpringDockFolioTemplateProps) {
  const height = props.height ?? "100svh"
  const name = props.name ?? "Kedhareswer"
  const role = props.role ?? "Design engineer"
  const email = props.email ?? "hello@kedhareswer.com"
  const intro = props.intro !== false

  const rootRef = React.useRef(null as HTMLDivElement | null)
  const dockRef = React.useRef(null as HTMLDivElement | null)
  const discRef = React.useRef(null as HTMLDivElement | null)
  const nameRef = React.useRef(null as HTMLDivElement | null)
  const ringRef = React.useRef(null as SVGCircleElement | null)
  const countRef = React.useRef(null as HTMLDivElement | null)
  const washRef = React.useRef(null as HTMLDivElement | null)
  const barRef = React.useRef(null as HTMLElement | null)
  const winRef = React.useRef(null as HTMLDivElement | null)
  const artRef = React.useRef(null as HTMLDivElement | null)
  const bodyRef = React.useRef(null as HTMLDivElement | null)
  const numRef = React.useRef(null as HTMLDivElement | null)
  const scrimRef = React.useRef(null as HTMLDivElement | null)
  const closeRef = React.useRef(null as HTMLButtonElement | null)
  const homeRef = React.useRef(null as HTMLDivElement | null)
  const aboutRef = React.useRef(null as HTMLDivElement | null)
  const tileEls = React.useRef([] as (HTMLButtonElement | null)[])
  const faceEls = React.useRef([] as (HTMLSpanElement | null)[])
  const divRef = React.useRef(null as HTMLElement | null)
  const poolRef = React.useRef(null as HTMLDivElement | null)
  const timers = React.useRef([] as number[])
  const tourToken = React.useRef(0)
  const lastPhase = React.useRef("load")
  const hop = React.useRef(0)

  const [phase, setPhase] = React.useState("load" as "load" | "home" | "about")
  const [theme, setTheme] = React.useState((props.defaultTheme ?? "light") as "light" | "dark")
  const [ground, setGround] = React.useState((props.defaultTheme ?? "light") as "light" | "dark")
  const [ready, setReady] = React.useState(false)
  const [settled, setSettled] = React.useState(false)
  const [winIdx, setWinIdx] = React.useState(-1)
  const [winOpen, setWinOpen] = React.useState(false)
  const [hot, setHot] = React.useState(-1)
  const [lead, setLead] = React.useState(0)
  const [touring, setTouring] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  const phaseRef = React.useRef(phase)
  phaseRef.current = phase
  const themeRef = React.useRef(theme)
  themeRef.current = theme
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "")

  const sim = React.useRef(null as Sim | null)
  if (sim.current === null) {
    const tiles = []
    for (let i = 0; i < N; i++) tiles.push({ s: 1, vs: 0, p: 0, vp: 0, pt: 0, x: 0, y: 0, vx: 0, vy: 0, cw: "", cf: "", ct: "", co: "" })
    sim.current = { w: 1200, h: 720, bt: 48, b: 48, bv: 0, tiles, px: null, anchor: 0, focus: -1, tour: { from: 0, to: 0, t0: 0, dur: 0, on: false, x: 0 }, wp: 0, wv: 0, wt: 0, win: -1, pending: -1, cand: null, drag: -1, dragged: false, lx: 0, ly: 0, lt: 0, running: false, last: 0, hot: -1, shift: "", pool: "", bb: "" }
  }

  const later = React.useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms)
    timers.current.push(id)
    return id
  }, [])

  /* Geometry of the window for the current stage. */
  const winGeo = React.useCallback(() => {
    const S = sim.current as Sim
    const db = phaseRef.current === "about" ? 14 : clamp(S.h * 0.07, 14, 84)
    return windowBox(S.w, S.h, db + S.bt * 1.5 + 16 + 12)
  }, [])

  const writeWin = React.useCallback(() => {
    const S = sim.current as Sim
    const win = winRef.current
    const root = rootRef.current
    const face = S.win >= 0 ? faceEls.current[S.win] : null
    if (!win || !root || !face) return
    const rr = root.getBoundingClientRect()
    const fr = face.getBoundingClientRect()
    const g = winGeo()
    const p = S.wp
    const e = clamp(p, -0.02, 1.06)
    const fx = fr.left - rr.left
    const fy = fr.top - rr.top
    const x = lerp(fx, g.x, e)
    const y = lerp(fy, g.y, e)
    const w = Math.max(4, lerp(fr.width, g.w, e))
    const h = Math.max(4, lerp(fr.height, g.h, e))
    const st = win.style
    st.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0)"
    st.width = w.toFixed(2) + "px"
    st.height = h.toFixed(2) + "px"
    st.borderRadius = lerp(fr.width * 0.23, g.narrow ? 22 : 24, clamp(p, 0, 1)).toFixed(2) + "px"
    const q = smooth(0.25, 1, p)
    const art = artRef.current
    if (art) {
      /* The glyph fills the tile at rest and settles in the middle of the cover pane. */
      const cw = g.narrow ? w : lerp(w, g.cw, q)
      const ch = g.narrow ? lerp(h, g.ch, q) : h
      const a = lerp(Math.min(w, h), Math.min(g.cw, g.ch) * 0.56, q)
      art.style.width = a.toFixed(2) + "px"
      art.style.height = a.toFixed(2) + "px"
      art.style.transform = "translate3d(" + ((cw - a) / 2).toFixed(2) + "px," + ((ch - a) / 2).toFixed(2) + "px,0)"
    }
    const body = bodyRef.current
    if (body) {
      body.style.width = g.bw + "px"
      body.style.height = g.bh + "px"
      body.style.transform = g.narrow ? "translate3d(0," + ((1 - q) * (g.bh + 2)).toFixed(2) + "px,0)" : "translate3d(" + ((1 - q) * (g.bw + 2)).toFixed(2) + "px,0,0)"
    }
    if (numRef.current) numRef.current.style.opacity = smooth(0.7, 1, p).toFixed(3)
    if (scrimRef.current) scrimRef.current.style.opacity = (clamp(p, 0, 1) * 0.8).toFixed(3)
  }, [winGeo])

  const frame = React.useCallback(
    (now: number) => {
      const S = sim.current as Sim
      const reduced = prefersReduced()
      const dt = clamp((now - S.last) / 1000, 0.001, 0.034)
      S.last = now
      let busy = false

      // the tile edge follows the stage (and the compact dock) on a spring
      if (reduced) {
        S.b = S.bt
        S.bv = 0
      } else {
        const r = springStep(S.b, S.bv, S.bt, 170, 24, dt)
        S.b = r[0]
        S.bv = r[1]
        if (Math.abs(S.b - S.bt) > 0.02 || Math.abs(S.bv) > 0.05) busy = true
        else S.b = S.bt
      }
      const B = S.b
      const G = B * 0.14
      const pitch = B + G
      const gapW = pitch * 0.42
      const bb = B.toFixed(2) + "px"
      if (bb !== S.bb && dockRef.current) {
        S.bb = bb
        dockRef.current.style.setProperty("--sd-bb", bb)
        if (divRef.current) divRef.current.style.width = gapW.toFixed(2) + "px"
      }

      // the tour moves a pointer of its own along the row
      let px: number | null = S.px
      if (S.tour.on) {
        const t = S.tour.dur > 0 ? clamp((now - S.tour.t0) / S.tour.dur, 0, 1) : 1
        const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
        S.tour.x = lerp(S.tour.from, S.tour.to, e)
        px = S.tour.x
        if (t < 1) busy = true
      } else if (px === null && S.focus >= 0) px = restX(S.focus, N, pitch, SPLIT, gapW)
      if (px !== null) S.anchor = px
      const max = S.w < 560 ? 1.42 : 1.8
      const sigma = pitch * 1.3
      const h2 = px === null || S.drag >= 0 ? -1 : tileAt(px, N, pitch, SPLIT, gapW)
      if (h2 !== S.hot) {
        S.hot = h2
        setHot(h2)
        if (h2 >= 0) setLead(h2)
      }

      const widths: number[] = []
      for (let i = 0; i < N; i++) {
        const t = S.tiles[i]
        const target = S.drag === i ? 1.22 : px === null || S.drag >= 0 ? 1 : magnify(px - restX(i, N, pitch, SPLIT, gapW), sigma, max)
        if (reduced) {
          t.s = target
          t.p = t.pt
          t.vs = t.vp = t.vx = t.vy = 0
          if (S.drag !== i) t.x = t.y = 0
        } else {
          for (let k = 0; k < 2; k++) {
            let r = springStep(t.s, t.vs, target, 420, 30, dt / 2)
            t.s = r[0]
            t.vs = r[1]
            r = springStep(t.p, t.vp, t.pt, 300, 21, dt / 2)
            t.p = r[0]
            t.vp = r[1]
            if (S.drag !== i) {
              r = springStep(t.x, t.vx, 0, 260, 15, dt / 2)
              t.x = r[0]
              t.vx = r[1]
              r = springStep(t.y, t.vy, 0, 260, 15, dt / 2)
              t.y = r[0]
              t.vy = r[1]
            }
          }
          if (Math.abs(t.s - target) > 0.0015 || Math.abs(t.vs) > 0.01 || Math.abs(t.p - t.pt) > 0.0015 || Math.abs(t.vp) > 0.01) busy = true
          else {
            t.s = target
            t.p = t.pt
          }
          if (S.drag === i || Math.abs(t.x) > 0.05 || Math.abs(t.y) > 0.05 || Math.abs(t.vx) > 0.5 || Math.abs(t.vy) > 0.5) busy = true
          else t.x = t.y = t.vx = t.vy = 0
        }
        const pres = clamp(t.p, 0, 1.15)
        const w = pitch * t.s * pres
        widths.push(w)
        const el = tileEls.current[i]
        const face = faceEls.current[i]
        if (!el || !face) continue
        const cw = w.toFixed(2) + "px|" + (B * t.s).toFixed(2) + "px"
        if (cw !== t.cw) {
          t.cw = cw
          el.style.width = w.toFixed(2) + "px"
          el.style.height = (B * t.s).toFixed(2) + "px"
        }
        const fs = (B * t.s * (0.55 + 0.45 * Math.min(pres, 1.08))).toFixed(2)
        if (fs !== t.cf) {
          t.cf = fs
          face.style.width = fs + "px"
          face.style.height = fs + "px"
          face.style.marginLeft = (-Number(fs) / 2).toFixed(2) + "px"
        }
        const tr = "translate3d(" + t.x.toFixed(2) + "px," + t.y.toFixed(2) + "px,0) rotate(" + clamp(t.vx * 0.012 + t.x * 0.04, -14, 14).toFixed(2) + "deg)"
        if (tr !== t.ct) {
          t.ct = tr
          face.style.transform = tr
          face.style.zIndex = S.drag === i || Math.abs(t.x) + Math.abs(t.y) > 1 ? "3" : ""
        }
        const op = S.win === i && (S.wp > 0.0005 || S.wt === 1) ? "0" : clamp(t.p * 1.7, 0, 1).toFixed(3)
        if (op !== t.co) {
          t.co = op
          face.style.opacity = op
        }
      }
      // keep the point under the pointer still while the row swells around it
      let live = gapW + 16 - G
      for (let i = 0; i < N; i++) live += widths[i]
      const room = Math.max(0, (S.w - live) / 2 - 10)
      const shift = clamp(anchorShift(S.anchor, widths, pitch, SPLIT, gapW), -room, room)
      const sh = shift.toFixed(2)
      if (sh !== S.shift && dockRef.current) {
        S.shift = sh
        dockRef.current.style.transform = "translate3d(calc(-50% + " + sh + "px),0,0)"
      }
      const pl = (S.anchor - shift).toFixed(1)
      if (pl !== S.pool && poolRef.current) {
        S.pool = pl
        poolRef.current.style.transform = "translate3d(" + pl + "px,0,0)"
      }

      // the window
      if (S.win >= 0) {
        if (reduced) {
          S.wp = S.wt
          S.wv = 0
        } else {
          for (let k = 0; k < 2; k++) {
            const r = springStep(S.wp, S.wv, S.wt, S.wt === 1 ? 150 : 210, S.wt === 1 ? 19.5 : 27, dt / 2)
            S.wp = r[0]
            S.wv = r[1]
          }
        }
        if (Math.abs(S.wp - S.wt) > 0.0008 || Math.abs(S.wv) > 0.004) busy = true
        else S.wp = S.wt
        writeWin()
        if (S.wt === 0 && S.wp === 0) {
          const was = S.win
          const face = faceEls.current[was]
          const t = S.tiles[was]
          if (face) {
            t.co = clamp(t.p * 1.7, 0, 1).toFixed(3)
            face.style.opacity = t.co
          }
          S.win = -1
          setWinIdx(-1)
          if (S.pending >= 0) {
            const nx = S.pending
            S.pending = -1
            S.win = nx
            setWinIdx(nx)
          }
        } else if (busy === false && S.wt === 1) {
          /* a hopping tile under an open window is still moving the origin; nothing to do once all is still */
        }
      }

      if (busy) requestAnimationFrame(frame)
      else S.running = false
    },
    [writeWin],
  )

  const kick = React.useCallback(() => {
    const S = sim.current as Sim
    if (S.running) return
    S.running = true
    S.last = performance.now() - 16
    requestAnimationFrame(frame)
  }, [frame])

  /* Move the disc and the name onto the slots of the current phase. */
  const place = React.useCallback((animate: boolean) => {
    const root = rootRef.current
    const disc = discRef.current
    const nm = nameRef.current
    if (!root || !disc || !nm) return
    /* the class goes first: measuring below would otherwise commit the new phase's styles with transitions off */
    disc.classList.toggle("sd-noanim", !animate)
    nm.classList.toggle("sd-noanim", !animate)
    const rr = root.getBoundingClientRect()
    const ph = phaseRef.current
    const ds = root.querySelector('[data-slot="disc-' + ph + '"]')
    const ns = root.querySelector('[data-slot="name-' + (ph === "about" ? "about" : "home") + '"]')
    const big = root.querySelector('[data-slot="disc-load"]')
    if (!ds || !ns || !big) return
    /* laid out once at its largest size and only ever scaled down, so it stays sharp */
    const base = big.getBoundingClientRect().width
    const d = ds.getBoundingClientRect()
    disc.style.width = disc.style.height = base.toFixed(2) + "px"
    disc.style.transform = "translate3d(" + (d.left - rr.left).toFixed(2) + "px," + (d.top - rr.top).toFixed(2) + "px,0) scale(" + (d.width / base).toFixed(5) + ")"
    const n = ns.getBoundingClientRect()
    const to = "translate3d(" + (n.left - rr.left).toFixed(2) + "px," + (n.top - rr.top).toFixed(2) + "px,0)"
    if (!animate || ph === lastPhase.current || lastPhase.current === "load" || prefersReduced()) nm.style.transform = to
    else {
      nm.classList.add("sd-out")
      window.clearTimeout(hop.current)
      hop.current = window.setTimeout(() => {
        nm.style.transform = to
        void nm.offsetWidth
        nm.classList.remove("sd-out")
      }, 210)
    }
    lastPhase.current = ph
  }, [])

  const measure = React.useCallback(() => {
    const root = rootRef.current
    const S = sim.current as Sim
    if (!root) return
    S.w = root.clientWidth || 1200
    S.h = root.clientHeight || 720
    root.style.setProperty("--sd-b", tileSize(S.w, S.h, N, false) + "px")
    root.style.setProperty("--sd-namefs", clamp(S.h * 0.022, 13.5, 17).toFixed(2) + "px")
    S.bt = tileSize(S.w, S.h, N, phaseRef.current === "about")
  }, [])

  const deal = React.useCallback(
    (fast: boolean) => {
      const S = sim.current as Sim
      const mid = (N - 1) / 2
      for (let i = 0; i < N; i++) {
        const go = () => {
          S.tiles[i].pt = 1
          kick()
        }
        if (fast) go()
        else later(go, 520 + Math.abs(i - mid) * 62)
      }
      if (fast) {
        setReady(true)
        setSettled(true)
      } else {
        later(() => setReady(true), 500)
        later(() => setSettled(true), 2300)
      }
    },
    [kick, later],
  )

  const enter = React.useCallback(
    (fast: boolean) => {
      if (phaseRef.current !== "load") return
      for (const id of timers.current) window.clearTimeout(id)
      timers.current = []
      if (ringRef.current) ringRef.current.style.strokeDashoffset = "0"
      if (countRef.current) countRef.current.textContent = "100"
      setPhase("home")
      deal(fast)
    },
    [deal],
  )

  // mount: fonts, measuring, the counting intro
  React.useEffect(() => {
    if (props.loadFonts === false || typeof document === "undefined") return
    const id = "sd-fonts"
    if (document.getElementById(id)) return
    const l = document.createElement("link")
    l.id = id
    l.rel = "stylesheet"
    l.href = "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@1&family=Inter+Tight:wght@400;500;600&display=swap"
    document.head.appendChild(l)
  }, [props.loadFonts])

  useIso(() => {
    const root = rootRef.current
    if (!root) return
    measure()
    const S = sim.current as Sim
    S.b = S.bt
    place(false)
    kick()
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        measure()
        place(false)
        kick()
      })
      ro.observe(root)
    }
    let live = true
    const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts
    if (fonts)
      fonts.ready.then(() => {
        if (live) place(false)
      })
    let raf = 0
    if (!intro || prefersReduced()) enter(true)
    else {
      /* the count starts on the third frame, after the first paint has settled */
      let t0 = 0
      let warm = 0
      const D = 1750
      const step = (now: number) => {
        if (warm < 2) {
          warm++
          t0 = now
          raf = requestAnimationFrame(step)
          return
        }
        const t = clamp((now - t0) / D, 0, 1)
        /* a count that hesitates near the end, like a real load */
        const e = t < 0.62 ? 0.78 * smooth(0, 0.62, t) : 0.78 + 0.22 * smooth(0.7, 1, t)
        if (ringRef.current) ringRef.current.style.strokeDashoffset = (100 - 100 * e).toFixed(2)
        if (countRef.current) countRef.current.textContent = pad(e * 100, 3)
        if (t < 1) raf = requestAnimationFrame(step)
        else later(() => enter(false), 240)
      }
      raf = requestAnimationFrame(step)
    }
    return () => {
      live = false
      cancelAnimationFrame(raf)
      if (ro) ro.disconnect()
      for (const id of timers.current) window.clearTimeout(id)
      timers.current = []
      tourToken.current++
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // a phase change moves the travellers and resizes the dock
  useIso(() => {
    measure()
    place(phase !== "load" || true)
    kick()
    const h = homeRef.current as (HTMLDivElement & { inert?: boolean }) | null
    const a = aboutRef.current as (HTMLDivElement & { inert?: boolean }) | null
    if (h) h.inert = phase !== "home"
    if (a) a.inert = phase !== "about"
  }, [phase, measure, place, kick])

  // a new window starts as an exact copy of its tile, then grows
  useIso(() => {
    const S = sim.current as Sim
    if (winIdx < 0) return
    S.wp = 0
    S.wv = 0
    S.wt = 1
    writeWin()
    setWinOpen(true)
    setLead(winIdx)
    kick()
    const id = window.setTimeout(() => {
      if (tourToken.current % 2 === 0 && closeRef.current) closeRef.current.focus({ preventScroll: true })
    }, 420)
    return () => window.clearTimeout(id)
  }, [winIdx, writeWin, kick])

  const closeWin = React.useCallback(() => {
    const S = sim.current as Sim
    if (S.win < 0) return
    const was = S.win
    S.wt = 0
    S.pending = -1
    setWinOpen(false)
    kick()
    const w = winRef.current
    if (w && w.contains(document.activeElement)) {
      const el = tileEls.current[was]
      if (el) el.focus({ preventScroll: true })
    }
  }, [kick])

  const openTile = React.useCallback(
    (i: number) => {
      const S = sim.current as Sim
      S.tiles[i].vs -= 3.2
      if (S.win === i) {
        if (S.wt === 1) closeWin()
        else {
          S.wt = 1
          setWinOpen(true)
        }
        kick()
        return
      }
      if (S.win >= 0) {
        S.pending = i
        S.wt = 0
        setWinOpen(false)
        kick()
        return
      }
      S.win = i
      setWinIdx(i)
    },
    [closeWin, kick],
  )

  const stopTour = React.useCallback(() => {
    if (tourToken.current % 2 === 0) return
    tourToken.current++
    const S = sim.current as Sim
    S.tour.on = false
    setTouring(false)
    if (barRef.current) {
      barRef.current.style.transition = "transform .5s " + OUT + ",opacity .4s"
      barRef.current.style.transform = "scaleX(0)"
    }
    kick()
  }, [kick])

  const startTour = React.useCallback(async () => {
    if (tourToken.current % 2 === 1) return stopTour()
    const token = ++tourToken.current
    const S = sim.current as Sim
    setTouring(true)
    const wait = (ms: number) =>
      new Promise((res, rej) => {
        window.setTimeout(() => (tourToken.current === token ? res(null) : rej(new Error("stopped"))), prefersReduced() ? Math.min(ms, 1400) : ms)
      })
    try {
      if (S.win >= 0) {
        closeWin()
        await wait(600)
      }
      if (phaseRef.current === "about") {
        setPhase("home")
        await wait(1000)
      }
      const pitch = () => S.bt * 1.14
      S.tour = { from: -(N * pitch()) / 2 - pitch(), to: 0, t0: 0, dur: 0, on: true, x: 0 }
      for (let i = 0; i < SPLIT; i++) {
        const to = restX(i, N, pitch(), SPLIT, pitch() * 0.42)
        S.tour.from = i === 0 ? S.tour.from : S.tour.x
        S.tour.to = to
        S.tour.t0 = performance.now()
        S.tour.dur = i === 0 ? 900 : 620
        if (barRef.current) {
          barRef.current.style.transition = "transform 4.1s linear,opacity .4s"
          barRef.current.style.transform = "scaleX(" + ((i + 1) / SPLIT).toFixed(4) + ")"
        }
        kick()
        await wait(S.tour.dur + 160)
        openTile(i)
        await wait(2500)
        closeWin()
        await wait(720)
      }
      S.tour.on = false
      kick()
      stopTour()
    } catch {
      /* stopped by the visitor */
    }
  }, [closeWin, kick, openTile, stopTour])

  const toggleTheme = React.useCallback(
    (ev: React.MouseEvent<HTMLButtonElement>) => {
      const next = themeRef.current === "light" ? "dark" : "light"
      const root = rootRef.current
      const wash = washRef.current
      setTheme(next)
      if (!root || !wash || prefersReduced()) {
        setGround(next)
        return
      }
      const rr = root.getBoundingClientRect()
      const br = ev.currentTarget.getBoundingClientRect()
      const cx = br.left + br.width / 2 - rr.left
      const cy = br.top + br.height / 2 - rr.top
      const R = Math.hypot(Math.max(cx, rr.width - cx), Math.max(cy, rr.height - cy)) + 8
      const st = wash.style
      st.transition = "none"
      st.left = (cx - R).toFixed(1) + "px"
      st.top = (cy - R).toFixed(1) + "px"
      st.width = st.height = (R * 2).toFixed(1) + "px"
      st.background = GROUND[next]
      st.opacity = "1"
      st.transform = "scale(.01)"
      void wash.offsetWidth
      st.transition = "transform .8s " + INOUT
      st.transform = "scale(1)"
      later(() => {
        if (themeRef.current !== next) return
        setGround(next)
        later(() => {
          if (themeRef.current === next) st.opacity = "0"
        }, 60)
      }, 830)
    },
    [later],
  )

  // pointer: magnify inside the dock's band, pull a tile out, let it go
  const onMove = (ev: React.PointerEvent<HTMLDivElement>) => {
    const S = sim.current as Sim
    const root = rootRef.current
    const dock = dockRef.current
    if (!root || !dock || phaseRef.current === "load") return
    const rr = root.getBoundingClientRect()
    if (S.cand && S.drag < 0) {
      const dx = ev.clientX - S.cand.x
      const dy = ev.clientY - S.cand.y
      if (Math.hypot(dx, dy) > 9 && Math.abs(dy) > Math.abs(dx)) {
        S.drag = S.cand.i
        S.dragged = true
        const el = tileEls.current[S.drag]
        if (el && el.setPointerCapture) {
          try {
            el.setPointerCapture(S.cand.id)
          } catch {
            /* the pointer is already gone */
          }
        }
      }
    }
    if (S.drag >= 0 && S.cand) {
      const t = S.tiles[S.drag]
      const nx = ev.clientX - S.cand.x
      const ny = ev.clientY - S.cand.y
      const now = performance.now()
      const d = Math.max(1, now - S.lt) / 1000
      t.vx = lerp(t.vx, (nx - t.x) / d, 0.5)
      t.vy = lerp(t.vy, (ny - t.y) / d, 0.5)
      t.x = nx
      t.y = ny
      S.lt = now
      kick()
      return
    }
    const dr = dock.getBoundingClientRect()
    const B = S.b
    const half = (N * B * 1.14 + B * 0.5) / 2 + B * 0.9
    const u = ev.clientX - rr.left - S.w / 2
    const inBand = ev.clientY > dr.bottom - B * (ev.pointerType === "mouse" ? 2.1 : 2.6) - 16 && ev.clientY < dr.bottom + 12 && Math.abs(u) < half
    if (ev.pointerType !== "mouse" && ev.buttons === 0) return
    const next = inBand ? u : null
    if (next !== S.px) {
      S.px = next
      kick()
    }
  }
  const onLeave = () => {
    const S = sim.current as Sim
    if (S.drag >= 0) return
    if (S.px !== null) {
      S.px = null
      kick()
    }
  }
  const onUp = (ev: React.PointerEvent<HTMLDivElement>) => {
    const S = sim.current as Sim
    S.cand = null
    if (S.drag >= 0) {
      S.drag = -1
      window.setTimeout(() => {
        S.dragged = false
      }, 60)
    }
    if (ev.pointerType !== "mouse") S.px = null
    kick()
  }
  const onDownCapture = (ev: React.PointerEvent<HTMLDivElement>) => {
    const target = ev.target as HTMLElement
    if (tourToken.current % 2 === 1 && !(target.closest && target.closest("[data-play]"))) stopTour()
  }
  const onKey = (ev: React.KeyboardEvent<HTMLDivElement>) => {
    if (ev.key === "Escape" && (sim.current as Sim).win >= 0) {
      ev.stopPropagation()
      closeWin()
    }
  }

  const copy = () => {
    const done = () => {
      setCopied(true)
      later(() => setCopied(false), 1800)
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) navigator.clipboard.writeText(email).then(done, done)
    else done()
  }

  const wt = winIdx >= 0 ? TILES[winIdx] : null
  const lt = TILES[lead]
  const shown = winOpen ? winIdx : hot
  /* A plain call, not a component: a component declared in render would remount every word on each render. */
  let wi = 0
  const word = (children: React.ReactNode, className?: string) => (
    <span className={"sd-w" + (className ? " " + className : "")} style={{ ["--i" as string]: wi++ } as React.CSSProperties}>
      {children}
    </span>
  )
  let li = 0
  const lineStyle = () => ({ ["--i" as string]: li++ }) as React.CSSProperties
  const mailto = "mailto:" + email

  return (
    <div
      ref={rootRef}
      className={"sd-root" + (props.className ? " " + props.className : "")}
      data-theme={theme}
      data-phase={phase}
      data-ready={ready ? "" : undefined}
      data-settled={settled ? "" : undefined}
      data-tour={touring ? "" : undefined}
      data-win={winOpen ? "" : undefined}
      data-lit={shown >= 0 ? "" : undefined}
      style={{ height, background: GROUND[ground] }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerDownCapture={onDownCapture}
      onKeyDown={onKey}
    >
      <style>{CSS}</style>
      <div ref={washRef} className="sd-wash" aria-hidden="true" />
      <div className="sd-glowlayer" aria-hidden="true" />

      <div className="sd-pill">
        <button type="button" className="sd-pb" onClick={toggleTheme} aria-label={theme === "light" ? "Switch to the dark theme" : "Switch to the light theme"}>
          <svg className="sd-sun" viewBox="0 0 24 24" aria-hidden="true">
            <mask id={"m" + uid}>
              <rect width="24" height="24" fill="#fff" />
              <circle className="sd-cut" cx="27" cy="3" r="7.5" fill="#000" />
            </mask>
            <circle className="sd-core" cx="12" cy="12" r="4.6" fill="currentColor" mask={"url(#m" + uid + ")"} />
            <g stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.35 5.35l1.56 1.56M17.09 17.09l1.56 1.56M5.35 18.65l1.56-1.56M17.09 6.91l1.56-1.56" />
            </g>
          </svg>
        </button>
        <i className="sd-sep" />
        <button type="button" className="sd-pb" data-play="" onClick={startTour} aria-label={touring ? "Pause the tour" : "Play a tour of the dock"} aria-pressed={touring}>
          <svg className="sd-play" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
            <path className="sd-pl" d="M8.2 5.4v13.2a.8.8 0 0 0 1.22.68l10.4-6.6a.8.8 0 0 0 0-1.36L9.42 4.72A.8.8 0 0 0 8.2 5.4Z" />
            <path className="sd-pa" d="M7 5.2h3.2v13.6H7zM13.8 5.2H17v13.6h-3.2z" />
          </svg>
        </button>
        <i className="sd-sep" />
        <button type="button" className="sd-pt" onClick={() => setPhase(phase === "about" ? "home" : "about")} disabled={phase === "load"} aria-label={phase === "about" ? "Back to the home view" : "About " + name}>
          <span className="sd-roll" aria-hidden="true">
            <span>about</span>
            <span>back</span>
          </span>
        </button>
        <i className="sd-bar" ref={barRef} />
      </div>

      <div className="sd-load" aria-hidden="true">
        <div className="sd-loadbox">
          <div className="sd-slot-load" data-slot="disc-load" />
          <div className="sd-count" ref={countRef}>
            000
          </div>
        </div>
      </div>
      <button type="button" className="sd-skip" onClick={() => enter(true)} tabIndex={phase === "load" ? 0 : -1}>
        Skip intro
      </button>

      <div className="sd-home" ref={homeRef}>
        <div className="sd-slot-home" data-slot="disc-home" />
        <div className="sd-ghost sd-slotname" data-slot="name-home" aria-hidden="true">
          {name}
        </div>
        <h1 className="sd-h" aria-label={role + " building interfaces that move"}>
          <span className="sd-line" aria-hidden="true">
            {word("Design")} {word("engineer")}{" "}
            {word(
              <span className="sd-inline">
                <span key={lt.id} className="sd-flip" style={skin(lt)}>
                  <Glyph id={lt.id} />
                </span>
              </span>,
            )}{" "}
            {word("building")}{" "}
          </span>
          <span className="sd-line" aria-hidden="true">
            {word("interfaces")} {word("that")} {word("move", "sd-it")}
          </span>
        </h1>
      </div>

      <div className="sd-about" ref={aboutRef}>
        <div className="sd-ahead">
          <div className="sd-slot-about" data-slot="disc-about" />
          <div>
            <div className="sd-ghost" data-slot="name-about" aria-hidden="true">
              {name}
            </div>
            <span className="sd-role sd-l" style={lineStyle()}>
              {role}
            </span>
          </div>
        </div>
        <div className="sd-bio" tabIndex={phase === "about" ? 0 : -1} aria-label={"About " + name}>
          <p className="sd-l" style={lineStyle()}>
            Hello. I am {name}, a design engineer who builds interfaces that feel alive: components, templates and the small interactions between them.
          </p>
          <p className="sd-l" style={lineStyle()}>
            Recent work includes{" "}
            <button type="button" className="sd-u" onClick={() => openTile(0)}>
              Project 01
            </button>{" "}
            for Client 1,{" "}
            <button type="button" className="sd-u" onClick={() => openTile(1)}>
              Project 02
            </button>{" "}
            for Client 2 and a{" "}
            <button type="button" className="sd-u" onClick={() => openTile(2)}>
              design system
            </button>{" "}
            for Client 3.
          </p>
          <p className="sd-l" style={lineStyle()}>
            I design in the browser, measure every layout before I call it done, and treat a hard cut as a bug. What I learn goes out as{" "}
            <button type="button" className="sd-u" onClick={() => openTile(3)}>
              open components
            </button>
            .
          </p>
          <p className="sd-l" style={lineStyle()}>
            I am taking on a few projects for 2027, as a build partner for product teams and on call for studios.
          </p>
          <p className="sd-l sd-hint" style={lineStyle()}>
            Everything else lives in the dock
            <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 1.5v9M2.5 7L6 10.5 9.5 7" />
            </svg>
          </p>
        </div>
      </div>

      <div className="sd-disc" ref={discRef} aria-hidden="true">
        <div className="sd-ball">{props.portrait ? <img src={props.portrait} alt="" style={{ maxWidth: "none" }} /> : <b>{name.slice(0, 1).toUpperCase()}</b>}</div>
        <svg className="sd-ring" viewBox="0 0 100 100">
          <circle className="sd-rt" cx="50" cy="50" r="48" />
          <circle className="sd-rp" ref={ringRef} cx="50" cy="50" r="48" pathLength={100} />
        </svg>
      </div>
      <div className="sd-name" ref={nameRef} aria-hidden={phase === "load"}>
        {name}
      </div>

      <div className="sd-scrim" ref={scrimRef} onClick={closeWin} style={{ background: GROUND[ground] }} aria-hidden="true" />

      <div className="sd-dock" ref={dockRef} role="toolbar" aria-label="Work and contact">
        <div className="sd-pool" ref={poolRef} style={{ backgroundColor: lt.id === "spark" ? "#aab4ff" : lt.id === "link" ? "#9fb0d8" : lt.id === "cal" ? "#ff6a5c" : lt.id === "lines" ? "#e9cf8f" : lt.a }} aria-hidden="true" />
        <div className="sd-tray" />
        <div className="sd-tiles">
          {TILES.map((t, i) => (
            <React.Fragment key={t.id}>
              {i === SPLIT ? <i className="sd-div" ref={divRef} /> : null}
              <button
                type="button"
                className="sd-tile"
                ref={(el) => {
                  tileEls.current[i] = el
                }}
                aria-label={t.label}
                aria-expanded={winIdx === i && winOpen}
                tabIndex={phase === "load" ? -1 : 0}
                data-hot={hot === i && !winOpen ? "" : undefined}
                data-run={winIdx === i ? "" : undefined}
                data-edge={i < 2 ? "l" : i > N - 3 ? "r" : undefined}
                onPointerDown={(ev) => {
                  const S = sim.current as Sim
                  S.cand = { i, x: ev.clientX, y: ev.clientY, id: ev.pointerId }
                  S.lt = performance.now()
                  if (ev.pointerType !== "mouse") {
                    const root = rootRef.current
                    if (root) S.px = ev.clientX - root.getBoundingClientRect().left - S.w / 2
                    kick()
                  }
                }}
                onClick={() => {
                  if ((sim.current as Sim).dragged) return
                  openTile(i)
                }}
                onFocus={(ev) => {
                  if (!ev.currentTarget.matches(":focus-visible")) return
                  ;(sim.current as Sim).focus = i
                  kick()
                }}
                onBlur={() => {
                  const S = sim.current as Sim
                  if (S.focus === i) S.focus = -1
                  kick()
                }}
              >
                <span
                  className="sd-face"
                  style={skin(t)}
                  ref={(el) => {
                    faceEls.current[i] = el
                  }}
                >
                  <Glyph id={t.id} />
                </span>
                <span className="sd-tip" aria-hidden="true">
                  {t.label}
                </span>
                <span className="sd-run" aria-hidden="true" />
              </button>
            </React.Fragment>
          ))}
        </div>
      </div>

      <div ref={winRef} className="sd-win" role="dialog" aria-label={wt ? wt.title : undefined} data-open={winOpen ? "" : undefined} style={{ display: wt ? "block" : "none", ...(wt ? skin(wt) : null) }}>
        {wt ? (
          <>
            <div className="sd-art" ref={artRef} aria-hidden="true">
              <Glyph id={wt.id} />
            </div>
            <div className="sd-num" ref={numRef} aria-hidden="true">
              {wt.kind === "work" ? pad(winIdx + 1, 2) : ""}
            </div>
            <div className="sd-body" ref={bodyRef}>
              <div className="sd-eye sd-b" style={{ ["--i" as string]: 0 } as React.CSSProperties}>
                {wt.eyebrow}
              </div>
              <h2 className="sd-title sd-b" style={{ ["--i" as string]: 1 } as React.CSSProperties}>
                {wt.title}
              </h2>
              <p className="sd-blurb sd-b" style={{ ["--i" as string]: 2 } as React.CSSProperties}>
                {wt.blurb}
              </p>
              {wt.meta.length ? (
                <ul className="sd-meta sd-b" style={{ ["--i" as string]: 3 } as React.CSSProperties}>
                  {wt.meta.map((m) => (
                    <li key={m[0]}>
                      <span>{m[0]}</span>
                      <span>{m[1]}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="sd-meta sd-b" style={{ ["--i" as string]: 3 } as React.CSSProperties}>
                  <li>
                    <span>Email</span>
                    <span>{email}</span>
                  </li>
                </ul>
              )}
              <div className="sd-acts sd-b" style={{ ["--i" as string]: 4 } as React.CSSProperties}>
                <a className="sd-cta" href={wt.kind === "contact" ? (wt.id === "link" ? "https://21st.dev/@kedhareswer" : mailto) : "#"} onClick={wt.kind === "work" ? (ev) => ev.preventDefault() : undefined}>
                  {wt.cta}
                  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M1.5 6h9M7 2.5L10.5 6 7 9.5" />
                  </svg>
                </a>
                {wt.id === "mail" ? (
                  <button type="button" className="sd-copy sd-u" onClick={copy} aria-live="polite">
                    {copied ? "Copied" : "Copy address"}
                  </button>
                ) : null}
              </div>
              <button type="button" className="sd-x" ref={closeRef} onClick={closeWin} aria-label="Close">
                <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                  <path d="M2 2l8 8M10 2l-8 8" />
                </svg>
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}

export default SpringDockFolioTemplate
