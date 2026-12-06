"use client"

import * as React from "react"

/**
 * Stuffed Head Collage
 *
 * A paper-collage intro told in one scroll. A giant name sits on a navy field;
 * in front of it, a photo cut-out of a head with its top torn off, stuffed with
 * the things the person makes (a mic, a brain, a camera, headphones...). Scroll,
 * and the name lifts away, the stuff gets pushed back down into the head, the
 * face does a double take, and then the whole cut-out peels off the page like a
 * sticker, white paper back and all. Underneath: the next section, a retro TV
 * playing the work with cut-out photos dropping in around it.
 *
 * Canvas 2D for the peel, DOM for everything else. No dependencies beyond react.
 */

export type CollageLink = { label: string; href: string }

export type StuffedHeadCollageProps = {
  /** Height of the frame. Give it a definite length; the default fills the viewport. */
  height?: number | string
  /** The giant name. Short reads best. */
  name?: string
  /** One supporting line, bottom left. */
  line?: string
  /** The one filled call to action, top right. */
  cta?: CollageLink
  /** Second section: small first line and the big second line of the headline. */
  sectionTitle?: [string, string]
  /** What the TV plays, one card at a time. */
  reel?: { title: string; client: string }[]
  /** Base URL of the image set. */
  assets?: string
  className?: string
}

const NAVY = "#141a3a"
const PINK = "#ff8cc6"
const PAPER = "#fbf7f0"
const INK_SOFT = "rgba(251,247,240,0.72)"

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,800&display=swap"
const FONT = '"Bricolage Grotesque", "Arial Rounded MT Bold", "Helvetica Neue", Arial, sans-serif'
const IMG = "https://kedhar-components.pages.dev/stuffed-head-collage/"

const DEFAULT_REEL = [
  { title: "Project 01", client: "Client 1" },
  { title: "Project 02", client: "Client 2" },
  { title: "Project 03", client: "Client 3" },
]

/* Things stuffed in the head. x, y: offset from the head's centre / top edge, in
 * head widths (y < 0 is above the torn edge). w: width in head widths. d: parallax depth. */
const STUFF = [
  { k: "notebook", label: "Notes", x: 0.42, y: -0.19, w: 0.261, r: 16, d: 0.4 },
  { k: "pencil", label: "Sketches", x: 0.21, y: -0.34, w: 0.179, r: 24, d: 0.5 },
  { k: "brain", label: "Research", x: -0.173, y: -0.18, w: 0.475, r: -8, d: 0.6 },
  { k: "mic", label: "Talks", x: -0.432, y: -0.24, w: 0.226, r: -20, d: 0.8 },
  { k: "headphones", label: "Podcasts", x: -0.469, y: -0.028, w: 0.309, r: -14, d: 1 },
  { k: "camera", label: "Photos", x: 0.074, y: -0.015, w: 0.392, r: -5, d: 1.1 },
  { k: "heart", label: "Side projects", x: 0.482, y: 0.035, w: 0.214, r: 14, d: 1.2 },
]

/* Second section: cut-outs that drop in around the TV. x, y: centre in stage
 * fractions; w: width in TV widths. Portrait stages use px/py. */
const DROPS = [
  { k: "photo-stage", x: 0.19, y: 0.42, px: 0.25, py: 0.36, w: 0.6, r: -7 },
  { k: "photo-desk", x: 0.2, y: 0.77, px: 0.27, py: 0.86, w: 0.66, r: 5 },
  { k: "photo-sketch", x: 0.81, y: 0.42, px: 0.76, py: 0.35, w: 0.62, r: 8 },
  { k: "photo-laugh", x: 0.8, y: 0.77, px: 0.74, py: 0.87, w: 0.6, r: -6 },
]

// #region timeline
export const shcClamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
/** 0 before a, 1 after b, linear between. */
export const shcSpan = (p: number, a: number, b: number) => shcClamp((p - a) / (b - a))
export const shcEaseOut = (t: number) => 1 - Math.pow(1 - shcClamp(t), 3)
export const shcEaseInOut = (t: number) => {
  const x = shcClamp(t)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}
/** A little overshoot for things that drop or pop. */
export const shcBack = (t: number) => {
  const x = shcClamp(t), c = 1.5
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2)
}

/** Scroll beats, as fractions of the scroll track. Each starts after the last one's exit. */
export const SHC_BEATS = {
  nameOut: [0.02, 0.2],
  stuffDown: [0.18, 0.32],
  doubleTake: 0.26,
  peel: [0.33, 0.62],
  titleIn: [0.62, 0.72],
  tvIn: [0.64, 0.78],
  dropsIn: [0.7, 0.92],
} as const

/** Frame-rate independent smoothing: fraction to move this frame for time constant tau (s). */
export const shcDamp = (dt: number, tau: number) => 1 - Math.exp(-dt / tau)

/**
 * Sticker peel. The fold line sits at distance s/2 from the peeling corner along
 * direction (dx, dy); everything nearer the corner than that is lifted and drawn
 * reflected across the fold. Returns the fold line point and the reflection matrix.
 */
export function shcFold(cx: number, cy: number, dx: number, dy: number, s: number) {
  const len = Math.hypot(dx, dy) || 1
  const nx = dx / len, ny = dy / len
  const fx = cx + nx * s * 0.5, fy = cy + ny * s * 0.5
  // reflection across the line through (fx, fy) with normal (nx, ny): p' = p - 2((p-f).n)n
  const a = 1 - 2 * nx * nx, b = -2 * nx * ny, d = 1 - 2 * ny * ny
  const e = 2 * nx * (fx * nx + fy * ny), f = 2 * ny * (fx * nx + fy * ny)
  return { nx, ny, fx, fy, m: [a, b, b, d, e, f] as [number, number, number, number, number, number] }
}
// #endregion

const SHC_CSS = `
.shc-root { position: relative; width: 100%; overflow: hidden; isolation: isolate; font-family: var(--shc-font); }
.shc-scroll { position: absolute; inset: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; scrollbar-width: none; }
.shc-scroll::-webkit-scrollbar { display: none; }
.shc-track { position: relative; width: 100%; }
.shc-stage { position: sticky; top: 0; width: 100%; overflow: hidden; }
.shc-abs { position: absolute; left: 0; top: 0; }
.shc-img { display: block; max-width: none; user-select: none; -webkit-user-drag: none; pointer-events: none; }
.shc-nav { position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: center; justify-content: space-between; padding: 0 var(--shc-g); height: 64px; z-index: 40; }
.shc-brand { font-weight: 800; font-size: 15px; letter-spacing: -0.01em; color: var(--shc-pink); text-decoration: none; }
.shc-cta { display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 16px 0 6px; border-radius: 999px; background: var(--shc-paper); color: var(--shc-navy); font-weight: 800; font-size: 13px; text-decoration: none; transition: transform 0.35s cubic-bezier(.2,.8,.2,1), background 0.35s; }
.shc-cta:hover, .shc-cta:focus-visible { transform: translateY(-1px); background: #fff; }
.shc-cta:focus-visible { outline: 2px solid var(--shc-pink); outline-offset: 3px; }
.shc-cta-dot { width: 24px; height: 24px; border-radius: 999px; background: var(--shc-pink); display: grid; place-items: center; }
.shc-name { position: absolute; left: 0; right: 0; margin: 0; display: flex; justify-content: center; font-weight: 800; line-height: 0.86; letter-spacing: -0.045em; color: var(--shc-pink); white-space: nowrap; z-index: 5; }
.shc-ch { display: inline-block; will-change: transform; }
.shc-line { position: absolute; left: var(--shc-g); bottom: 22px; margin: 0; max-width: min(340px, 58%); font-size: 14px; line-height: 1.45; color: var(--shc-soft); z-index: 40; }
.shc-line b { color: var(--shc-paper); font-weight: 800; }
.shc-stuff { position: absolute; left: 0; top: 0; pointer-events: auto; transform-origin: 50% 80%; }
.shc-stuff-tag { position: absolute; left: 50%; top: -6px; transform: translate(-50%, -100%) scale(0.9); opacity: 0; background: var(--shc-paper); color: var(--shc-navy); font-size: 12px; font-weight: 800; padding: 4px 10px; border-radius: 999px; white-space: nowrap; transition: opacity 0.3s, transform 0.4s cubic-bezier(.2,.8,.2,1); pointer-events: none; }
.shc-stuff:hover .shc-stuff-tag, .shc-stuff:focus-visible .shc-stuff-tag { opacity: 1; transform: translate(-50%, -100%) scale(1); }
.shc-stuff:focus-visible { outline: 2px dashed var(--shc-pink); outline-offset: 4px; border-radius: 12px; }
.shc-clip { position: absolute; inset: 0; z-index: 10; pointer-events: none; }
.shc-face { position: absolute; left: 0; top: 0; z-index: 20; pointer-events: none; }
.shc-sec { position: absolute; inset: 0; z-index: 2; }
.shc-title { position: absolute; left: 0; right: 0; margin: 0; text-align: center; font-weight: 800; line-height: 0.95; letter-spacing: -0.03em; }
.shc-title span { display: block; }
.shc-title .shc-t2 { color: var(--shc-pink); }
.shc-tv { position: absolute; left: 0; top: 0; z-index: 6; }
.shc-screen { position: absolute; overflow: hidden; border-radius: 9% / 12%; background: #0b0d18; color: var(--shc-paper); display: grid; place-items: center; }
.shc-screen-card { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 4%; transition: clip-path 0.7s cubic-bezier(.65,0,.35,1), visibility 0s linear; }
.shc-screen-t { font-weight: 800; letter-spacing: -0.02em; line-height: 1; }
.shc-screen-c { opacity: 0.7; font-weight: 500; }
.shc-play { width: 22%; aspect-ratio: 1; border-radius: 999px; background: var(--shc-pink); display: grid; place-items: center; }
.shc-scan { position: absolute; inset: 0; background: repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0 1px, transparent 1px 3px); pointer-events: none; }
.shc-bar { position: absolute; left: 8%; right: 8%; bottom: 9%; height: 3%; min-height: 2px; border-radius: 99px; background: rgba(255,255,255,0.18); overflow: hidden; }
.shc-bar i { position: absolute; left: 0; top: 0; bottom: 0; width: 100%; transform-origin: 0 50%; background: var(--shc-pink); }
.shc-drop { position: absolute; left: 0; top: 0; z-index: 7; pointer-events: auto; transition: filter 0.4s; }
.shc-drop:hover { filter: drop-shadow(0 18px 18px rgba(0,0,0,0.35)); }
.shc-in { opacity: 0; translate: 0 14px; transition: opacity 0.7s ease, translate 0.9s cubic-bezier(.2,.8,.2,1); transition-delay: var(--shc-d, 0s); }
.shc-on .shc-in { opacity: 1; translate: 0 0; }
.shc-hint { position: absolute; right: var(--shc-g); bottom: 22px; display: none; }
@media (prefers-reduced-motion: reduce) { .shc-in { transition: none; } .shc-screen-card { transition: none; } }
`

export default function StuffedHeadCollage({
  height = "min(100svh, 900px)",
  name = "Kedhar",
  line = "Designer and engineer. I make talks, tools and interfaces for Client 1, Client 2 and Client 3.",
  cta = { label: "Say hello", href: "#contact" },
  sectionTitle = ["Talks & videos", "made in public"],
  reel = DEFAULT_REEL,
  assets = IMG,
  className,
}: StuffedHeadCollageProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const scrollRef = React.useRef(null as HTMLDivElement | null)
  const trackRef = React.useRef(null as HTMLDivElement | null)
  const stageRef = React.useRef(null as HTMLDivElement | null)
  const nameRef = React.useRef(null as HTMLHeadingElement | null)
  const canvasRef = React.useRef(null as HTMLCanvasElement | null)
  const stuffRefs = React.useRef([] as (HTMLButtonElement | null)[])
  const clipRef = React.useRef(null as HTMLDivElement | null)
  const titleRef = React.useRef(null as HTMLHeadingElement | null)
  const tvRef = React.useRef(null as HTMLDivElement | null)
  const screenRef = React.useRef(null as HTMLDivElement | null)
  const barRef = React.useRef(null as HTMLElement | null)
  const lineRef = React.useRef(null as HTMLParagraphElement | null)
  const dropRefs = React.useRef([] as (HTMLDivElement | null)[])
  const [on, setOn] = React.useState(false)
  const [card, setCard] = React.useState(0)
  const reelLen = reel.length

  React.useEffect(() => {
    if (typeof document === "undefined" || document.querySelector("link[data-shc-font]")) return
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = FONT_HREF
    l.setAttribute("data-shc-font", "")
    document.head.appendChild(l)
  }, [])

  // The TV cycles its cards on a clock, wiping one over the next.
  React.useEffect(() => {
    if (reelLen < 2) return
    const id = window.setInterval(() => setCard((c) => (c + 1) % reelLen), 3200)
    return () => window.clearInterval(id)
  }, [reelLen])

  React.useEffect(() => {
    const root = rootRef.current, scroller = scrollRef.current, track = trackRef.current, stage = stageRef.current
    const nameEl = nameRef.current, cv = canvasRef.current, title = titleRef.current, tv = tvRef.current
    const screen = screenRef.current, bar = barRef.current, clip = clipRef.current
    if (!root || !scroller || !track || !stage || !nameEl || !cv || !title || !tv || !screen || !bar || !clip) return
    const g = cv.getContext("2d")
    if (!g) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const flap = document.createElement("canvas")
    const fg = flap.getContext("2d")
    if (!fg) return

    const load = (src: string) => {
      const im = new Image()
      im.decoding = "async"
      im.src = src
      return im
    }
    const calm = load(assets + "face-calm.webp")
    const wow = load(assets + "face-wow.webp")
    const ready = (im: HTMLImageElement) => im.complete && im.naturalWidth > 0

    let W = 0, H = 0, dpr = 1, G = 24
    let head = { x: 0, y: 0, w: 0, h: 0 }
    let tvBox = { x: 0, y: 0, w: 0, h: 0 }
    const layout = () => {
      W = stage.clientWidth
      H = stage.clientHeight
      dpr = Math.min(2, window.devicePixelRatio || 1)
      cv.width = Math.round(W * dpr)
      cv.height = Math.round(H * dpr)
      cv.style.width = W + "px"
      cv.style.height = H + "px"
      flap.width = cv.width
      flap.height = cv.height
      G = W < 640 ? 18 : 32
      root.style.setProperty("--shc-g", G + "px")
      track.style.height = H * 4.2 + "px"
      const portrait = W < H * 0.9
      // the head: bottom centre, chin a touch below the frame
      const ratio = ready(calm) ? calm.naturalHeight / calm.naturalWidth : 0.936
      // the name: as wide as the frame allows
      nameEl.style.fontSize = "100px"
      const first = nameEl.firstElementChild, lastCh = nameEl.lastElementChild
      const nw = first && lastCh ? lastCh.getBoundingClientRect().right - first.getBoundingClientRect().left : 300
      const fs = Math.min((100 * (W - G * 2) * 0.94) / Math.max(1, nw), H * (portrait ? 0.2 : 0.4))
      nameEl.style.fontSize = fs + "px"
      // landscape: the head is capped so the pile of stuff (its top ~0.38 head widths above the
      // torn edge) only reaches into the lower ~40% of the letters, and the name stays readable
      const nameTopL = Math.max(60, H * 0.08)
      const hwFit = (H - nameTopL - fs * 0.5) / (0.93 * ratio + 0.38)
      const hw = Math.min(W * (portrait ? 0.8 : 0.46), (H * (portrait ? 0.42 : 0.64)) / ratio, portrait ? Infinity : hwFit)
      const hh = hw * ratio
      head = { w: hw, h: hh, x: (W - hw) / 2, y: H - hh * 0.93 }
      // landscape: the line takes the column left of the head; on narrow frames the head steps right to make room
      const lineW = Math.min(320, Math.max(190, (W - hw) / 2 - G - 24))
      if (!portrait && head.x < G + lineW + 24) head.x = Math.min(W - hw - G, G + lineW + 24)
      const nameTop = portrait ? Math.max(60, Math.min(head.y - fs * 0.78, H * 0.14)) : nameTopL
      nameEl.style.top = nameTop + "px"
      // portrait: the line sits under the name, clear of the face
      const lineEl = lineRef.current
      if (lineEl) {
        if (portrait) {
          lineEl.style.top = nameTop + fs * 0.95 + 8 + "px"
          lineEl.style.bottom = "auto"
          lineEl.style.right = G + "px"
          lineEl.style.maxWidth = "none"
          lineEl.style.textAlign = "center"
        } else {
          lineEl.style.top = ""
          lineEl.style.bottom = ""
          lineEl.style.right = ""
          lineEl.style.maxWidth = lineW + "px"
          lineEl.style.textAlign = ""
        }
      }
      // second section
      const ts = Math.min(W * (portrait ? 0.1 : 0.062), H * 0.085)
      title.style.fontSize = ts + "px"
      title.style.top = 64 + H * 0.03 + "px"
      const titleBottom = 64 + H * 0.03 + ts * 1.95
      const tw = Math.min(W * (portrait ? 0.6 : 0.34), (H - titleBottom - 24) * 1.05)
      const tvIm = tv.querySelector("img")
      const tr = tvIm && tvIm.naturalWidth ? tvIm.naturalHeight / tvIm.naturalWidth : 0.951
      tvBox = { w: tw, h: tw * tr, x: (W - tw) / 2, y: titleBottom + (H - titleBottom - tw * tr) * 0.55 }
      tv.style.width = tw + "px"
      // the screen sits in the TV's dark glass (measured on the sprite)
      screen.style.left = tw * 0.122 + "px"
      screen.style.top = tw * tr * 0.272 + "px"
      screen.style.width = tw * 0.59 + "px"
      screen.style.height = tw * tr * 0.525 + "px"
      screen.style.fontSize = tw * 0.055 + "px"
      dropRefs.current.forEach((el, i) => {
        if (!el) return
        el.style.width = tw * DROPS[i].w * (portrait ? 0.82 : 1) + "px"
      })
      stuffRefs.current.forEach((el, i) => {
        if (el) el.style.width = hw * STUFF[i].w + "px"
      })
    }

    // scroll, eased; pointer parallax, eased
    let target = 0, p = still ? 0 : 0, px = 0, py = 0, tx = 0, ty = 0
    let jolt = 0, wasWow = false, intro = still ? 1 : 0
    const onScroll = () => {
      const max = scroller.scrollHeight - scroller.clientHeight
      target = max > 0 ? scroller.scrollTop / max : 0
    }
    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect()
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2
    }
    const onLeave = () => { tx = 0; ty = 0 }

    const drawPeel = (face: HTMLImageElement, q: number, punch: number) => {
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, cv.width, cv.height)
      if (!ready(face)) return
      const s = dpr
      const fw = head.w * (1 + punch), fh = (head.w * face.naturalHeight / face.naturalWidth) * (1 + punch)
      const fx = head.x - (fw - head.w) / 2, fy = head.y - (fh - head.h) * 0.7
      if (q <= 0) {
        g.setTransform(s, 0, 0, s, 0, 0)
        g.shadowColor = "rgba(0,0,0,0.28)"
        g.shadowBlur = 24 * s
        g.shadowOffsetY = 10 * s
        g.drawImage(face, fx, fy, fw, fh)
        g.shadowColor = "transparent"
        return
      }
      // peel from the bottom-right corner up toward the top-left
      const cx = fx + fw, cy = fy + fh
      const L = Math.hypot(fw, fh) * 1.08
      const span = q * L * 2.05
      const fold = shcFold(cx, cy, -fw, -fh * 0.82, span)
      const { nx, ny, fx: lx, fy: ly, m } = fold
      const big = 4 * (W + H)
      // the part still stuck down: the far side of the fold line
      g.save()
      g.setTransform(s, 0, 0, s, 0, 0)
      g.beginPath()
      const tx1 = -ny, ty1 = nx
      g.moveTo(lx + tx1 * big, ly + ty1 * big)
      g.lineTo(lx - tx1 * big, ly - ty1 * big)
      g.lineTo(lx - tx1 * big + nx * big, ly - ty1 * big + ny * big)
      g.lineTo(lx + tx1 * big + nx * big, ly + ty1 * big + ny * big)
      g.closePath()
      g.clip()
      g.shadowColor = "rgba(0,0,0,0.28)"
      g.shadowBlur = 24 * s
      g.shadowOffsetY = 10 * s
      g.drawImage(face, fx, fy, fw, fh)
      g.restore()
      // the lifted flap: the near side, mirrored across the fold, painted as paper back
      fg.setTransform(1, 0, 0, 1, 0, 0)
      fg.clearRect(0, 0, flap.width, flap.height)
      fg.save()
      fg.setTransform(s * m[0], s * m[1], s * m[2], s * m[3], s * m[4], s * m[5])
      fg.beginPath()
      fg.moveTo(lx + tx1 * big, ly + ty1 * big)
      fg.lineTo(lx - tx1 * big, ly - ty1 * big)
      fg.lineTo(lx - tx1 * big - nx * big, ly - ty1 * big - ny * big)
      fg.lineTo(lx + tx1 * big - nx * big, ly + ty1 * big - ny * big)
      fg.closePath()
      fg.clip()
      fg.drawImage(face, fx, fy, fw, fh)
      fg.restore()
      fg.setTransform(s, 0, 0, s, 0, 0)
      fg.globalCompositeOperation = "source-atop"
      // paper back: brightest at the crest, a little shade at the fold
      const gr = fg.createLinearGradient(lx, ly, lx + nx * span * 0.5, ly + ny * span * 0.5)
      gr.addColorStop(0, "#d9d2c6")
      gr.addColorStop(0.18, "#f3eee6")
      gr.addColorStop(0.6, "#fffdf9")
      gr.addColorStop(1, "#ece6dc")
      fg.fillStyle = gr
      fg.fillRect(0, 0, W, H)
      fg.globalCompositeOperation = "source-over"
      // once the whole sticker is lifted, flick it off up and away
      // (the fold clears the sticker's far corner at q ~0.9; its cut-out corners are clear a little sooner)
      const off = shcEaseInOut(shcSpan(q, 0.84, 1))
      g.save()
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.translate(-off * W * 0.35, -off * H * 1.1)
      g.shadowColor = "rgba(0,0,0,0.32)"
      g.shadowBlur = 30 * s
      g.shadowOffsetX = -8 * s
      g.shadowOffsetY = 14 * s
      g.drawImage(flap, 0, 0)
      g.restore()
    }

    let raf = 0, last = performance.now(), t0 = last
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!still) {
        p += (target - p) * shcDamp(dt, 0.16)
        px += (tx - px) * shcDamp(dt, 0.5)
        py += (ty - py) * shcDamp(dt, 0.5)
        intro = shcClamp((now - t0) / 1000 / 2.4)
      } else {
        p = target
      }
      const B = SHC_BEATS
      // 1. the name lifts away, letter by letter
      const chars = nameEl.children
      const ni = shcEaseInOut(shcSpan(p, B.nameOut[0], B.nameOut[1]))
      for (let i = 0; i < chars.length; i++) {
        const el = chars[i] as HTMLElement
        const n = chars.length
        const inT = shcBack(shcSpan(intro * 2.4, 0.15 + i * 0.07, 0.75 + i * 0.07))
        const outT = shcClamp(ni * 1.6 - (i / n) * 0.6)
        const y = (1 - inT) * 0.9 - outT * 1.5
        el.style.transform = "translate3d(" + (-px * (6 + i)).toFixed(2) + "px," + (y * 100).toFixed(2) + "%,0) rotate(" + ((1 - inT) * (i % 2 ? 6 : -6) - outT * (i % 2 ? 9 : -9)).toFixed(2) + "deg)"
        el.style.opacity = String(shcClamp(inT * 1.4) * (1 - outT))
      }
      // 2. the stuff pops out on arrival, bobs, then gets pushed back down into the head
      const down = shcEaseInOut(shcSpan(p, B.stuffDown[0], B.stuffDown[1]))
      stuffRefs.current.forEach((el, i) => {
        if (!el) return
        const it = STUFF[i]
        const pop = shcBack(shcSpan(intro * 2.4, 0.55 + i * 0.1, 1.05 + i * 0.1))
        const bob = still ? 0 : Math.sin(now / 1000 * (1.1 + i * 0.17) + i * 1.7) * 0.012
        const w = head.w * it.w
        const h = el.offsetHeight || w
        const rot = it.r * (0.6 + 0.4 * pop) + down * (i % 2 ? 14 : -14)
        // keep the rotated box (not just the upright one) inside the frame
        const ra = Math.abs(rot) * Math.PI / 180
        // (it pivots at 80% height, which swings the box sideways by 0.3h sin)
        const ext = (w * Math.cos(ra) + h * Math.sin(ra)) / 2 + 0.3 * h * Math.sin(ra)
        const cx = shcClamp(head.x + head.w / 2 + it.x * head.w + px * it.d * 10, ext + 8, W - ext - 8)
        const sink = (1 - pop) * 0.55 + down * (0.62 + it.d * 0.12)
        const cy = head.y + (it.y + bob + sink) * head.w + py * it.d * 6
        el.style.transform = "translate3d(" + (cx - w / 2).toFixed(1) + "px," + (cy - h / 2).toFixed(1) + "px,0) rotate(" + rot.toFixed(2) + "deg)"
        // sinking into the head: it slides down behind the face and fades as it goes in
        const gone = shcSpan(down, 0.35, 0.85)
        el.style.opacity = String(1 - gone)
        const vis = pop > 0.01 && gone < 0.99
        el.style.visibility = vis ? "visible" : "hidden"
        el.tabIndex = vis && down < 0.5 ? 0 : -1
      })
      // 3. double take: the expression swaps under a little jolt, so two faces never mix
      const isWow = p >= B.doubleTake
      if (isWow !== wasWow) { jolt = 1; wasWow = isWow }
      jolt = Math.max(0, jolt - dt * 2.6)
      const punch = still ? 0 : Math.sin((1 - jolt) * Math.PI) * 0.045 * (jolt > 0 ? 1 : 0)
      // the head rises in on arrival
      const rise = still ? 1 : shcEaseOut(shcSpan(intro * 2.4, 0.3, 1.2))
      const savedY = head.y
      head.y = savedY + (1 - rise) * head.h * 0.6 + py * 4
      const savedX = head.x
      head.x = savedX + px * 5
      drawPeel(isWow ? wow : calm, shcSpan(p, B.peel[0], B.peel[1]), punch)
      head.y = savedY
      head.x = savedX
      // the hero's line leaves with the head
      const lineEl = lineRef.current
      if (lineEl) {
        const lo = 1 - shcSpan(p, B.stuffDown[1], B.peel[0] + 0.06)
        lineEl.style.opacity = lo < 1 ? String(lo) : ""
        lineEl.style.visibility = lo > 0.01 ? "visible" : "hidden"
      }
      // 4. the second section: title, then the TV, then the cut-outs drop in
      const ti = shcEaseOut(shcSpan(p, B.titleIn[0], B.titleIn[1]))
      title.style.opacity = String(ti)
      title.style.transform = "translate3d(0," + ((1 - ti) * 40).toFixed(1) + "px,0)"
      const tvT = shcBack(shcSpan(p, B.tvIn[0], B.tvIn[1]))
      // it rises from below the frame, fully opaque: nothing fades, and it never crosses the title
      tv.style.opacity = p > B.tvIn[0] ? "1" : "0"
      tv.style.transform = "translate3d(" + (tvBox.x - px * 8).toFixed(1) + "px," + (tvBox.y + (1 - tvT) * (H - tvBox.y + 40) - py * 5).toFixed(1) + "px,0) rotate(" + ((1 - tvT) * 14 + 2.5).toFixed(2) + "deg)"
      const portrait = W < H * 0.9
      dropRefs.current.forEach((el, i) => {
        if (!el) return
        const d = DROPS[i]
        const span = (B.dropsIn[1] - B.dropsIn[0]) / (DROPS.length + 2)
        const a = B.dropsIn[0] + i * span
        const k = shcBack(shcSpan(p, a, a + span * 3))
        const w = el.offsetWidth, h = el.offsetHeight
        const cx = (portrait ? d.px : d.x) * W - px * (12 + i * 3)
        const cy = (portrait ? d.py : d.y) * H - py * (8 + i * 2)
        // opaque from the start, entering from the nearest edge (top row from above, bottom row
        // from below), so a cut-out never slides translucent across another one
        const fromTop = cy < H * 0.6
        const travel = fromTop ? cy + h * 0.8 : H - cy + h * 0.8
        el.style.opacity = p > a ? "1" : "0"
        el.style.transform = "translate3d(" + (cx - w / 2).toFixed(1) + "px," + (cy - h / 2 + (fromTop ? -1 : 1) * (1 - k) * travel).toFixed(1) + "px,0) rotate(" + (d.r + (1 - k) * (i % 2 ? 24 : -24)).toFixed(2) + "deg)"
      })
      raf = requestAnimationFrame(frame)
    }

    const ro = new ResizeObserver(() => { layout(); onScroll() })
    ro.observe(stage)
    calm.onload = () => layout()
    layout()
    scroller.addEventListener("scroll", onScroll, { passive: true })
    root.addEventListener("pointermove", onMove)
    root.addEventListener("pointerleave", onLeave)
    raf = requestAnimationFrame(frame)
    const onT = window.setTimeout(() => setOn(true), still ? 0 : 900)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.clearTimeout(onT)
      scroller.removeEventListener("scroll", onScroll)
      root.removeEventListener("pointermove", onMove)
      root.removeEventListener("pointerleave", onLeave)
    }
  }, [assets])

  // the TV's progress bar runs once per card
  React.useEffect(() => {
    const bar = barRef.current
    if (!bar) return
    const a = bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 3200, easing: "linear", fill: "forwards" })
    return () => a.cancel()
  }, [card])

  return (
    <div
      ref={rootRef}
      className={"shc-root" + (on ? " shc-on" : "") + (className ? " " + className : "")}
      style={{ height, background: NAVY, color: PAPER, ["--shc-navy" as string]: NAVY, ["--shc-pink" as string]: PINK, ["--shc-paper" as string]: PAPER, ["--shc-soft" as string]: INK_SOFT, ["--shc-font" as string]: FONT }}
      data-audit-noscroll=""
    >
      <style>{SHC_CSS}</style>
      <div ref={scrollRef} className="shc-scroll" data-shc-scroller="">
        <div ref={trackRef} className="shc-track" style={{ height: "420%" }}>
          <div ref={stageRef} className="shc-stage" style={{ height }}>
            <section className="shc-sec" aria-label={sectionTitle.join(" ")}>
              <h2 ref={titleRef} className="shc-title" style={{ opacity: 0 }}>
                <span>{sectionTitle[0]}</span>
                <span className="shc-t2">{sectionTitle[1]}</span>
              </h2>
              <div ref={tvRef} className="shc-tv" style={{ opacity: 0 }}>
                <img className="shc-img" src={assets + "tv.webp"} alt="A retro TV" style={{ width: "100%", height: "auto", maxWidth: "none" }} />
                {/* cards wipe across each other with clip-path, so they sit side by side, never on top */}
                <div ref={screenRef} className="shc-screen" data-audit-overlap-ok="">
                  {reel.map((r, i) => (
                    <div
                      key={r.title + i}
                      className="shc-screen-card"
                      aria-hidden={i !== card}
                      style={{
                        clipPath: i === card ? "inset(0 0 0 0)" : i === (card + reelLen - 1) % reelLen ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)",
                        // hidden only once its wipe has finished, so nothing swaps mid-motion
                        visibility: i === card ? "visible" : "hidden",
                        transitionDelay: i === card ? "0s, 0s" : "0s, 0.7s",
                      }}
                    >
                      <div className="shc-play">
                        <svg viewBox="0 0 24 24" width="40%" height="40%" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill={NAVY} /></svg>
                      </div>
                      <div className="shc-screen-t">{r.title}</div>
                      <div className="shc-screen-c">{r.client}</div>
                    </div>
                  ))}
                  <div className="shc-scan" />
                  <div className="shc-bar"><i ref={barRef} /></div>
                </div>
              </div>
              {DROPS.map((d, i) => (
                <div key={d.k} ref={(el) => { dropRefs.current[i] = el }} className="shc-drop" style={{ opacity: 0 }}>
                  <img className="shc-img" src={assets + d.k + ".webp"} alt="" style={{ width: "100%", height: "auto", maxWidth: "none" }} />
                </div>
              ))}
            </section>

            <h1 ref={nameRef} className="shc-name" aria-label={name}>
              {Array.from(name).map((c, i) => (
                <span key={i} className="shc-ch" aria-hidden="true" style={{ opacity: 0 }}>{c}</span>
              ))}
            </h1>
            {/* the pile is a collage: cut-outs overlap each other and the foot of the name on purpose */}
            <div ref={clipRef} className="shc-clip" data-audit-overlap-ok="">
            {STUFF.map((s, i) => (
              <button
                key={s.k}
                type="button"
                ref={(el) => { stuffRefs.current[i] = el }}
                className="shc-stuff"
                aria-label={s.label}
                style={{ visibility: "hidden", background: "none", border: 0, padding: 0, cursor: "pointer" }}
              >
                <img className="shc-img" src={assets + s.k + ".webp"} alt="" style={{ width: "100%", height: "auto", maxWidth: "none" }} />
                <span className="shc-stuff-tag">{s.label}</span>
              </button>
            ))}
            </div>
            <canvas ref={canvasRef} className="shc-face" style={{ maxWidth: "none" }} role="img" aria-label="A paper cut-out of my face, stuffed with the things I make" />

            <nav className="shc-nav" aria-label="Main">
              <span aria-hidden="true" />
              <a className="shc-cta shc-in" href={cta.href} style={{ ["--shc-d" as string]: "0.35s" }}>
                <span className="shc-cta-dot" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="12" height="12"><path d="M5 12h12M13 7l5 5-5 5" stroke={NAVY} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
                {cta.label}
              </a>
            </nav>
            <p ref={lineRef} className="shc-line shc-in" style={{ ["--shc-d" as string]: "0.7s" }}>
              <b>{name}.</b> {line}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
