"use client"

import * as React from "react"

/**
 * Sunstone Temple Reveal
 *
 * An intro hero that is one long camera pull-back. It opens so close to a glowing
 * golden sphere that the sphere fills the frame on a maroon field. The camera pulls
 * back by itself: the field warms to dusk pink, the desert rises at the horizon, and
 * sunlight spreads out from the sphere to reveal the pavilion it sits in. A huge
 * italic wordmark fades up and widens, sandwiched behind the sphere and in front of
 * the temple. It lands on a still, sunlit composition.
 *
 * The sphere is drawn in CSS (gradients, so it is sharp at any size). The plate is
 * split into two depth layers (landscape, architecture) with its own sphere painted
 * out, so the vector sphere is always the only sphere. The plate layers are never
 * shown above 1:1: only the vector sphere does the big zoom.
 *
 * DOM + CSS only. No dependencies beyond react.
 */

export type TempleLink = { label: string; href: string }

export type SunstoneTempleRevealProps = {
  /** Height of the frame. Give it a definite length. */
  height?: number | string
  /** The giant wordmark (and the small one in the nav). */
  name?: string
  /** One line under the wordmark. */
  subline?: string
  /** The one filled call to action, top right. */
  cta?: TempleLink
  /** Base URL of the image set. */
  assets?: string
  className?: string
}

const CREAM = "#fbf1e2"
const INK = "#2a140e"

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;1,6..96,400&family=Figtree:wght@400;500&display=swap"
const SERIF = '"Bodoni Moda", "Didot", "Bodoni 72", Georgia, serif'
const SANS = '"Figtree", "Helvetica Neue", Arial, sans-serif'
const IMG = "https://kedhar-components.pages.dev/sunstone-temple-reveal/"

// #region timeline
/** The field: maroon at the macro start, dusk pink once the camera has pulled back. */
export const MAROON = "#4a1b19"
export const DUSK = "#d39c8a"
export const sstClamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
/** 0 before a, 1 after b, linear between. */
export const sstSpan = (p: number, a: number, b: number) => sstClamp((p - a) / (b - a))
export const sstEaseOut = (t: number) => 1 - Math.pow(1 - t, 3)
export const sstEaseInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
export const sstLerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Frame-rate independent smoothing factor for a time constant tau (s). */
export const sstDamp = (dt: number, tau: number) => 1 - Math.exp(-dt / tau)
/** Mix two #rrggbb colours. */
export function sstMix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16))
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16))
  return "rgb(" + pa.map((v, i) => Math.round(sstLerp(v, pb[i], t))).join(",") + ")"
}

/**
 * The plate, in its own pixels: 1536 x 1024, padded by 300 px of defocused mirror on
 * each side (only ever seen on frames wider than the plate). Its sphere, measured by a
 * least-squares circle fit to the rim, centre (767.1, 585.13), radius 91.75.
 */
export const SST_PLATE = { w: 1536, h: 1024, pad: 300, sx: 767.1, sy: 585.13, sr: 91.75 }

/**
 * The clock, in seconds, then beats as fractions of the pull-back (u = 0..1). Beats past
 * 1 land after the camera has stopped. Each reveal starts after the one before it.
 */
export const SST_BEATS = {
  hold: 0.3,
  move: 5.0,
  nav: [0.02, 0.2],
  warm: [0.08, 0.68],
  rise: [0.38, 0.78],
  wipe: [0.64, 0.97],
  word: [0.62, 1.04],
  focus: [0.9, 1.02],
  sub: [1.0, 1.16],
} as const

/**
 * The final framing: the plate covers the frame at scale s, never above 1:1 (wider
 * frames see the padded margins). The sphere sits at 56% of the height when it can.
 */
export function sstFrame(W: number, H: number) {
  const P = SST_PLATE
  const s = Math.min(1, Math.max(W / P.w, H / P.h))
  const w = P.w * s, h = P.h * s
  const x = W >= w ? (W - w) / 2 : sstClamp(W / 2 - P.sx * s, W - w, 0)
  const y = sstClamp(H * 0.56 - P.sy * s, H - h, 0)
  return { s, x, y, w, h, cx: x + P.sx * s, cy: y + P.sy * s, r: P.sr * s }
}

/**
 * The camera at pull-back progress u. One dolly about a fixed point O: the sphere's
 * zoom k falls from K0 to 1 evenly in log space (so it reads as a constant speed), and
 * the plate group gets the same move at a zoom z that never takes it past 1:1.
 */
export function sstState(u: number, W: number, H: number) {
  const B = SST_BEATS, P = SST_PLATE
  const f = sstFrame(W, H)
  const e = sstEaseInOut(sstClamp(u))
  const R0 = Math.max(0.82 * W, 0.62 * H)
  const K0 = Math.max(1.001, R0 / f.r)
  const k = Math.exp(Math.log(K0) * (1 - e))
  // the sphere opens centred, its top at 40% of the height
  const p0x = W / 2, p0y = 0.4 * H + R0
  const ox = (K0 * f.cx - p0x) / (K0 - 1), oy = (K0 * f.cy - p0y) / (K0 - 1)
  const sphere = { x: ox + k * (f.cx - ox), y: oy + k * (f.cy - oy), r: k * f.r }
  const zMax = Math.min(1.08, 1 / f.s)
  const z = 1 + (zMax - 1) * (1 - e)
  const rise = (1 - sstEaseOut(sstSpan(u, B.rise[0], B.rise[1]))) * 0.32 * H
  const gs = f.s * z
  const gx = ox + z * (f.cx - ox), gy = oy + z * (f.cy - oy) + rise
  const group = { s: gs, x: gx - (P.sx + P.pad) * gs, y: gy - P.sy * gs, w: (P.w + 2 * P.pad) * gs, h: P.h * gs }
  const wipe = sstEaseInOut(sstSpan(u, B.wipe[0], B.wipe[1]))
  return {
    f, k, z, sphere, group,
    field: sstMix(MAROON, DUSK, sstEaseInOut(sstSpan(u, B.warm[0], B.warm[1]))),
    far: sstEaseOut(sstSpan(u, B.rise[0], B.rise[0] + 0.16)),
    focus: sstEaseInOut(sstSpan(u, B.focus[0], B.focus[1])),
    wipe,
    glow: sstLerp(0.9, 0.14, e),
    nav: sstEaseOut(sstSpan(u, B.nav[0], B.nav[1])),
    sub: sstEaseOut(sstSpan(u, B.sub[0], B.sub[1])),
  }
}

/** Letter i of n fades up from the middle outwards; returns its 0..1 progress. */
export function sstLetter(u: number, i: number, n: number) {
  const B = SST_BEATS
  const rank = Math.abs(i - (n - 1) / 2)
  const a = B.word[0] + rank * 0.05
  return sstEaseOut(sstSpan(u, a, Math.min(B.word[1], a + 0.26)))
}
// #endregion

const SST_CSS = `
.sst-root { position: relative; width: 100%; overflow: hidden; isolation: isolate; font-family: var(--sst-sans); color: var(--sst-cream); }
.sst-root *, .sst-root *::before, .sst-root *::after { box-sizing: border-box; }
.sst-stage { position: absolute; inset: 0; overflow: hidden; }
.sst-group { position: absolute; left: 0; top: 0; }
.sst-img { position: absolute; left: 0; top: 0; display: block; max-width: none; user-select: none; -webkit-user-drag: none; pointer-events: none; }
.sst-ring { position: absolute; left: 0; top: 0; border-radius: 50%; pointer-events: none; }
.sst-glow { position: absolute; left: 0; top: 0; border-radius: 50%; pointer-events: none; transform-origin: 50% 50%; will-change: transform; background: radial-gradient(closest-side, rgba(255,214,128,0.62), rgba(255,190,104,0.26) 42%, rgba(255,170,96,0.08) 70%, rgba(255,170,96,0) 100%); }
.sst-sphere { position: absolute; left: 0; top: 0; border-radius: 50%; overflow: hidden; pointer-events: none; transform-origin: 50% 50%; will-change: transform;
  background:
    radial-gradient(ellipse 9% 12% at 9% 43%, rgba(255,252,226,0.85) 0%, rgba(255,246,208,0) 100%),
    radial-gradient(ellipse 34% 48% at 10% 46%, rgba(255,230,184,0.5) 0%, rgba(255,230,184,0) 100%),
    radial-gradient(ellipse 42% 24% at 50% 90%, rgba(255,226,112,0.6) 0%, rgba(255,226,112,0) 100%),
    radial-gradient(closest-side, rgba(190,110,60,0) 89%, rgba(190,110,60,0.2) 96.5%, rgba(246,206,165,0.32) 100%),
    radial-gradient(ellipse 60% 60% at 50% 60%, rgb(253,240,140) 0%, rgb(254,228,92) 17%, rgb(254,214,70) 33%, rgb(254,192,50) 50%, rgb(252,166,42) 67%, rgb(245,150,48) 80%, rgb(222,128,52) 92%, rgb(205,116,54) 100%); }
.sst-sheen { position: absolute; inset: -25%; pointer-events: none; mix-blend-mode: soft-light; opacity: 0.4;
  background: radial-gradient(ellipse 30% 22% at 38% 36%, rgba(255,255,240,0.9), rgba(255,255,240,0) 100%), radial-gradient(ellipse 26% 30% at 66% 62%, rgba(255,250,225,0.7), rgba(255,250,225,0) 100%);
  animation: sst-drift 9s ease-in-out infinite alternate; }
.sst-sheen + .sst-sheen { opacity: 0.3; animation-duration: 13s; animation-direction: alternate-reverse; }
@keyframes sst-drift { from { transform: translate3d(-5%, -3%, 0) rotate(-6deg); } to { transform: translate3d(5%, 4%, 0) rotate(8deg); } }
.sst-word { position: absolute; left: 0; top: 0; margin: 0; font-family: var(--sst-serif); font-style: italic; font-weight: 400; line-height: 1; letter-spacing: -0.015em; color: var(--sst-cream); white-space: nowrap; text-shadow: 0 0.015em 0.22em rgba(96,42,20,0.28); pointer-events: none; }
.sst-ch { display: inline-block; }
.sst-nav { position: absolute; left: 0; right: 0; top: 0; height: var(--sst-nav); display: flex; align-items: center; justify-content: flex-end; padding: 0 var(--sst-g); z-index: 10; }
.sst-brand { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); font-family: var(--sst-serif); font-size: 17px; letter-spacing: 0.22em; text-transform: uppercase; color: var(--sst-cream); text-decoration: none; white-space: nowrap; }
.sst-brand:focus-visible, .sst-cta:focus-visible { outline: 2px solid var(--sst-cream); outline-offset: 4px; border-radius: 999px; }
.sst-cta { position: relative; display: inline-flex; align-items: center; height: 40px; padding: 0 20px; border-radius: 999px; background: var(--sst-cream); color: var(--sst-ink); font-family: var(--sst-sans); font-size: 14px; font-weight: 500; text-decoration: none; white-space: nowrap; box-shadow: 0 10px 24px -12px rgba(40,14,8,0.6); transition: transform 0.45s cubic-bezier(.2,.8,.2,1), box-shadow 0.45s cubic-bezier(.2,.8,.2,1); }
.sst-cta:hover { transform: translate3d(0,-2px,0); box-shadow: 0 16px 30px -14px rgba(40,14,8,0.7); }
.sst-subwrap { position: absolute; left: 0; right: 0; bottom: var(--sst-b); display: flex; justify-content: center; padding: 0 var(--sst-g); z-index: 10; pointer-events: none; }
.sst-sub { margin: 0; max-width: var(--sst-subw); text-align: center; font-family: var(--sst-sans); font-size: var(--sst-subfs); line-height: 1.45; font-weight: 500; color: var(--sst-cream); text-shadow: 0 1px 14px rgba(48,18,10,0.6), 0 0 2px rgba(48,18,10,0.35); }
.sst-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
@media (prefers-reduced-motion: reduce) { .sst-sheen { animation: none; } .sst-cta { transition: none; } }
`

export function SunstoneTempleReveal({
  height = "min(100svh, 900px)",
  name = "Kedhar",
  subline = "Kedhar designs and builds calm, sunlit interfaces for Client 1, Client 2 and Client 3.",
  cta = { label: "Say hello", href: "#contact" },
  assets = IMG,
  className,
}: SunstoneTempleRevealProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const stageRef = React.useRef(null as HTMLDivElement | null)
  const groupRef = React.useRef(null as HTMLDivElement | null)
  const softRef = React.useRef(null as HTMLImageElement | null)
  const farRef = React.useRef(null as HTMLImageElement | null)
  const templeRef = React.useRef(null as HTMLImageElement | null)
  const glowRef = React.useRef(null as HTMLDivElement | null)
  const ringRef = React.useRef(null as HTMLDivElement | null)
  const sphereRef = React.useRef(null as HTMLDivElement | null)
  const wordRef = React.useRef(null as HTMLHeadingElement | null)
  const navRef = React.useRef(null as HTMLElement | null)
  const subRef = React.useRef(null as HTMLParagraphElement | null)

  React.useEffect(() => {
    if (typeof document === "undefined" || document.querySelector("link[data-sst-font]")) return
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = FONT_HREF
    l.setAttribute("data-sst-font", "")
    document.head.appendChild(l)
  }, [])

  React.useEffect(() => {
    const root = rootRef.current, stage = stageRef.current, group = groupRef.current
    const soft = softRef.current, far = farRef.current, temple = templeRef.current
    const glow = glowRef.current, ring = ringRef.current, sphere = sphereRef.current, word = wordRef.current
    const nav = navRef.current, sub = subRef.current
    if (!root || !stage || !group || !soft || !far || !temple || !glow || !ring || !sphere || !word || !nav || !sub) return
    const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const chars = Array.from(word.querySelectorAll(".sst-ch")) as HTMLElement[]
    const B = SST_BEATS

    let W = 0, H = 0, wordFs = 100, last = -1
    const layout = () => {
      const r = stage.getBoundingClientRect()
      W = r.width
      H = r.height
      const G = W < 640 ? 18 : 32
      const navH = W < 640 ? 60 : 72
      root.style.setProperty("--sst-g", G + "px")
      root.style.setProperty("--sst-nav", navH + "px")
      root.style.setProperty("--sst-b", (W < 640 ? 56 : H < 500 ? 18 : 30) + "px")
      root.style.setProperty("--sst-subfs", (W < 640 ? 13 : H < 500 ? 13 : 15) + "px")
      // keep the line out of the host's bottom-right overlay on short preview frames
      root.style.setProperty("--sst-subw", (W < 640 ? W - 2 * G : W < 900 ? W - 2 * 140 : 640) + "px")
      const f = sstFrame(W, H)
      // the wordmark: most of the width, its baseline just below the sphere's centre
      word.style.fontSize = "100px"
      const w100 = word.getBoundingClientRect().width || 300
      const ctx = document.createElement("canvas").getContext("2d")
      let asc = 78, fa = 92, fd = 30, xh = 40
      if (ctx) {
        ctx.font = "italic 400 100px " + SERIF
        const m = ctx.measureText(name)
        asc = m.actualBoundingBoxAscent || asc
        fa = m.fontBoundingBoxAscent || fa
        fd = m.fontBoundingBoxDescent || fd
        xh = ctx.measureText("x").actualBoundingBoxAscent || xh
      }
      // Baseline just below the sphere's centre, so the sphere sits over the foot of the
      // middle letters. Where the sphere is wide next to the letters (phones), lift the
      // word until the sphere covers only the bottom third of the x-height.
      const baseAt = (fs: number) => {
        const letter = (w100 * fs) / 100 / Math.max(1, name.length)
        const low = f.cy + 0.08 * f.r
        return 2 * f.r > 1.5 * letter ? Math.min(low, f.cy - f.r + 0.34 * (xh * fs) / 100) : low
      }
      const byWidth = (100 * W * (W < 640 ? 0.9 : 0.76)) / w100
      wordFs = byWidth
      for (let i = 0; i < 3; i++) wordFs = Math.max(24, Math.min(byWidth, (100 * (baseAt(wordFs) - navH - 10)) / asc))
      const base = baseAt(wordFs)
      word.style.fontSize = wordFs.toFixed(2) + "px"
      const k = wordFs / 100
      const top = base - ((wordFs - (fa + fd) * k) / 2 + fa * k)
      const ww = word.getBoundingClientRect().width
      word.style.left = (f.cx - ww / 2).toFixed(1) + "px"
      word.style.top = top.toFixed(1) + "px"
      for (const im of [soft, far, temple]) im.style.maxWidth = "none"
      last = -1
    }

    const ro = new ResizeObserver(layout)
    ro.observe(stage)
    layout()
    // re-measure once the display face has really arrived (the stylesheet may still be loading)
    const fonts = document.fonts
    const onFonts = () => layout()
    if (fonts) {
      fonts.ready.then(onFonts)
      fonts.addEventListener("loadingdone", onFonts)
    }

    // the pull-back starts once the plate is decoded (or after 2 s, whichever first)
    let t0 = -1, alive = true
    const go = () => { if (alive && t0 < 0) { t0 = performance.now(); root.setAttribute("data-sst-playing", "") } }
    const decode = (im: HTMLImageElement) => (im.decode ? im.decode().catch(() => {}) : Promise.resolve())
    Promise.all([soft, far, temple].map(decode)).then(go)
    const timer = window.setTimeout(go, 2000)

    let px = 0, py = 0, tx = 0, ty = 0, prev = performance.now(), raf = 0
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const r = root.getBoundingClientRect()
      tx = ((e.clientX - r.left) / r.width) * 2 - 1
      ty = ((e.clientY - r.top) / r.height) * 2 - 1
    }
    const onLeave = () => { tx = 0; ty = 0 }
    root.addEventListener("pointermove", onMove)
    root.addEventListener("pointerleave", onLeave)

    const box = (el: HTMLElement, x: number, y: number, w: number, h: number) => {
      el.style.width = w.toFixed(2) + "px"
      el.style.height = h.toFixed(2) + "px"
      el.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0)"
    }
    // A shrinking disc. Re-laying out a 2000 px gradient every frame costs 60-100 ms, so the
    // disc is laid out at a radius lr and composited down to r (never up: 0.5 < r/lr <= 1).
    // It is laid out again only when it halves, and at exactly r once the camera stops, so
    // the resting sphere is rasterised at its on-screen size.
    const lay = new Map()
    const disc = (el: HTMLElement, cx: number, cy: number, r: number, exact: boolean) => {
      let lr = lay.get(el) || 0
      if (r > lr || r < lr * 0.5 || (exact && lr !== r)) {
        lr = r
        lay.set(el, lr)
        el.style.width = (lr * 2).toFixed(2) + "px"
        el.style.height = (lr * 2).toFixed(2) + "px"
      }
      const q = Math.min(1, r / lr)
      el.style.transform = "translate3d(" + (cx - lr).toFixed(2) + "px," + (cy - lr).toFixed(2) + "px,0) scale(" + q.toFixed(5) + ")"
    }

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000)
      prev = now
      const elapsed = t0 < 0 ? 0 : (now - t0) / 1000
      const u = still ? 2 : Math.max(0, (elapsed - B.hold) / B.move)
      px += (tx - px) * sstDamp(dt, 0.6)
      py += (ty - py) * sstDamp(dt, 0.6)
      const settled = u >= 1.2

      if (!settled || last < 1.2) {
        const S = sstState(u, W, H)
        root.style.background = S.field
        // the plate group: one box, laid out at size (never above 1:1)
        box(group, S.group.x, S.group.y, S.group.w, S.group.h)
        for (const im of [soft, far, temple]) { im.style.width = S.group.w.toFixed(2) + "px"; im.style.height = S.group.h.toFixed(2) + "px" }
        soft.style.opacity = String(S.far)
        soft.style.visibility = S.far > 0 && S.focus < 1 ? "visible" : "hidden"
        far.style.opacity = String(S.focus)
        far.style.visibility = S.focus > 0 ? "visible" : "hidden"
        // sunlight spreads out from the sphere and reveals the architecture
        // A narrow edge (a light front, not a dissolve) with a warm ring of light riding it.
        if (S.wipe <= 0) temple.style.visibility = "hidden"
        else temple.style.visibility = "visible"
        if (S.wipe <= 0 || S.wipe >= 1) {
          temple.style.maskImage = ""
          temple.style.setProperty("-webkit-mask-image", "")
          ring.style.visibility = "hidden"
        } else {
          const cx = S.sphere.x - S.group.x, cy = S.sphere.y - S.group.y
          const reach = Math.hypot(Math.max(S.sphere.x, W - S.sphere.x), Math.max(S.sphere.y, H - S.sphere.y))
          const edge = Math.max(16, 0.025 * Math.max(W, H))
          const rad = sstLerp(S.sphere.r * 0.6, reach + edge, S.wipe)
          const m = "radial-gradient(circle at " + cx.toFixed(1) + "px " + cy.toFixed(1) + "px, #000 " + Math.max(0, rad - edge).toFixed(1) + "px, transparent " + rad.toFixed(1) + "px)"
          temple.style.maskImage = m
          temple.style.setProperty("-webkit-mask-image", m)
          const band = edge * 2.2, outer = rad + band
          box(ring, S.sphere.x - outer, S.sphere.y - outer, outer * 2, outer * 2)
          const a = (0.5 * (1 - S.wipe)).toFixed(3)
          ring.style.background = "radial-gradient(circle closest-side, rgba(255,222,160,0) " + Math.max(0, rad - band * 1.6).toFixed(1) + "px, rgba(255,222,160," + a + ") " + (rad - edge * 0.5).toFixed(1) + "px, rgba(255,222,160,0) " + outer.toFixed(1) + "px)"
          ring.style.visibility = "visible"
        }
        // the vector sphere and its bloom; drawn half a plate pixel proud of the measured rim
        const r = S.sphere.r + 0.5 * S.f.s * Math.min(S.k, 3)
        disc(sphere, S.sphere.x, S.sphere.y, r, u >= 1)
        disc(glow, S.sphere.x, S.sphere.y, r * 2.3, u >= 1)
        glow.style.opacity = S.glow.toFixed(3)
        nav.style.opacity = String(S.nav)
        sub.style.opacity = String(S.sub)
        sub.style.transform = "translate3d(0," + ((1 - S.sub) * 12).toFixed(1) + "px,0)"
        sub.style.visibility = S.sub > 0 ? "visible" : "hidden"
        word.style.visibility = u > B.word[0] ? "visible" : "hidden"
        last = u
      }
      // the wordmark fades up and widens from its middle letters out; afterwards it
      // drifts a little with the pointer, so it reads as floating between sphere and temple
      const lift = still ? 0 : sstEaseOut(sstSpan(u, 1.0, 1.2))
      const n = chars.length
      chars.forEach((ch, i) => {
        const kk = still ? 1 : sstLetter(u, i, n)
        const spread = (i - (n - 1) / 2) * -0.1 * (1 - kk)
        ch.style.opacity = kk.toFixed(3)
        ch.style.transform = "translate3d(" + (spread + px * 0.012 * lift).toFixed(4) + "em," + ((1 - kk) * 0.06 + py * 0.008 * lift).toFixed(4) + "em,0)"
      })
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
      ro.disconnect()
      if (fonts) fonts.removeEventListener("loadingdone", onFonts)
      root.removeEventListener("pointermove", onMove)
      root.removeEventListener("pointerleave", onLeave)
    }
  }, [name, assets])

  return (
    <div
      ref={rootRef}
      className={"sst-root" + (className ? " " + className : "")}
      style={{
        height,
        background: MAROON,
        color: CREAM,
        ["--sst-cream" as string]: CREAM,
        ["--sst-ink" as string]: INK,
        ["--sst-serif" as string]: SERIF,
        ["--sst-sans" as string]: SANS,
      }}
      data-audit-noscroll=""
    >
      <style>{SST_CSS}</style>
      <div ref={stageRef} className="sst-stage">
        <div ref={groupRef} className="sst-group" role="img" aria-label="A glowing golden sphere resting by a reflecting pool inside a round, sunlit stone pavilion in the desert">
          <img ref={softRef} className="sst-img" src={assets + "far-soft.webp"} alt="" style={{ maxWidth: "none", visibility: "hidden" }} />
          <img ref={farRef} className="sst-img" src={assets + "far.webp"} alt="" style={{ maxWidth: "none", visibility: "hidden" }} />
          <img ref={templeRef} className="sst-img" src={assets + "temple.webp"} alt="" style={{ maxWidth: "none", visibility: "hidden" }} />
        </div>
        <div ref={ringRef} className="sst-ring" style={{ visibility: "hidden" }} />
        <div ref={glowRef} className="sst-glow" />
        {/* The depth sandwich: the wordmark sits over the temple and under the sphere. The
            sphere is not text, so the overlap is deliberate and needs no audit exemption. */}
        <h1 ref={wordRef} className="sst-word" aria-label={name} style={{ visibility: "hidden" }}>
          {Array.from(name).map((c, i) => (
            <span key={i} className="sst-ch" aria-hidden="true" style={{ opacity: 0 }}>{c}</span>
          ))}
        </h1>
        <div ref={sphereRef} className="sst-sphere">
          <i className="sst-sheen" />
          <i className="sst-sheen" />
        </div>
      </div>

      <nav ref={navRef} className="sst-nav" aria-label="Main" style={{ opacity: 0 }}>
        <a className="sst-brand" href="#top">{name}</a>
        <a className="sst-cta" href={cta.href}>{cta.label}</a>
      </nav>
      <div className="sst-subwrap">
        <p ref={subRef} className="sst-sub" style={{ visibility: "hidden" }}>{subline}</p>
      </div>
    </div>
  )
}

export default SunstoneTempleReveal
