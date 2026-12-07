"use client"

import * as React from "react"

/**
 * Lamplit Scroll Story
 *
 * A product story told sideways. The stage pins, and scrolling down carries a
 * strip of three chapters from right to left: the lamp alone in a dark room,
 * a close look at its linen and brass, then the lamp in a lived-in corner.
 * A pull cord hangs from the top of the stage. Pull it and the lamp comes on:
 * warm light grows out of the shade across the photograph, the wall around it
 * warms, and the whole page shifts from deep night to evening. The light stays
 * on as you keep scrolling, so every chapter is seen in the mood you chose.
 *
 * The job of the interaction: a flat product photo can't tell you what a lamp
 * does to a room. Here you switch it on yourself, in the room, and see it.
 *
 * Each photograph exists twice, lamp off and lamp on, generated as one 2-up so
 * the two share geometry and crop exactly. The light is a radial CSS mask on
 * the lit copy, driven by one variable; nothing animates a filter. Scroll and
 * light both ease with time-based damping or tweens, never per-frame lerps.
 * The frame scrolls inside itself, never its host. No dependencies beyond react.
 */

export type LamplitPlate = {
  /** File names inside `assets`. */
  off: string
  on: string
  /** Natural size of each file, in px. */
  size: [number, number]
  /** Part of the picture to show: x, y, width, height in px. */
  crop: [number, number, number, number]
  /** Where the light comes from (the shade), in px of the picture. */
  light: [number, number]
  alt: string
  /** Optional off/on bleed files: the plate edge-extended 30% on every side, blurred, alpha falling to 0 at the outer edge. They carry the light past the picture onto the wall. */
  bleed?: [string, string]
  /** "feather" dissolves the picture into the wall; "card" shows it as a crisp close-up print. */
  frame?: "feather" | "card"
}

export type LamplitChapter = {
  kicker: string
  title: string
  line: string
  meta: string
  plate: LamplitPlate
}

export type LamplitScrollStoryProps = {
  /** Height of the frame. Give it a definite length; the default fills the viewport. */
  height?: number | string
  /** Small line centred at the top. */
  eyebrow?: string
  /** Two to five chapters. Each needs its own off/on pair. */
  chapters?: LamplitChapter[]
  /** The one filled call to action, top right. */
  cta?: { label: string; href: string }
  /** Start with the lamp on. */
  defaultOn?: boolean
  /** Called when the lamp is switched. */
  onLightChange?: (on: boolean) => void
  /** Base URL of the image set. */
  assets?: string
  className?: string
}

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap"
const IMG = "https://kedhar-components.pages.dev/lamplit-scroll-story/"

/** Night and evening, mixed by how much the lamp is on. */
const NIGHT = { bg: [6, 10, 17], ink: [220, 226, 238], muted: [160, 172, 196], acc: [150, 172, 214] }
const EVENING = { bg: [13, 9, 6], ink: [246, 233, 213], muted: [205, 180, 150], acc: [240, 170, 92] }

const DEFAULT_CHAPTERS: LamplitChapter[] = [
  {
    kicker: "The dark",
    title: "Every room starts in the dark.",
    line: "I'm Kedhareswer, a design engineer. I build interfaces the way a good lamp works: one switch, and the room makes sense.",
    meta: "Project 01 · Client 1",
    plate: { off: "solo-off.webp", on: "solo-on.webp", bleed: ["solo-off-bleed.webp", "solo-on-bleed.webp"], size: [766, 1024], crop: [0, 0, 766, 1024], light: [383, 268], alt: "A floor lamp with a pleated linen shade alone against a plaster wall" },
  },
  {
    kicker: "Material",
    title: "Linen, brass, nothing more.",
    line: "The detail carries the work: type set to the pixel, motion that eases, code that stays light on a phone.",
    meta: "Project 02 · Client 2",
    plate: { off: "detail-off.webp", on: "detail-on.webp", bleed: ["detail-off-bleed.webp", "detail-on-bleed.webp"], size: [766, 1022], crop: [0, 0, 766, 1022], light: [383, 470], frame: "card", alt: "Close-up of the pleated linen shade and the knurled brass collar on the stem" },
  },
  {
    kicker: "Lived in",
    title: "Made to be lived with.",
    line: "Products for Client 1, Client 2 and Client 3, shipped and still switched on every day.",
    meta: "Client 1 · Client 2 · Client 3",
    plate: { off: "room-off.webp", on: "room-on.webp", bleed: ["room-off-bleed.webp", "room-on-bleed.webp"], size: [766, 1024], crop: [0, 0, 766, 1024], light: [234, 318], alt: "The lamp beside a boucle lounge chair, a side table with books and a cup, and an olive tree" },
  },
]

// #region choreography
/** Frame-rate independent damping: two 60 Hz steps equal one 30 Hz step. */
export function lssDamp(cur: number, target: number, dt: number, tau = 0.42) {
  return cur + (target - cur) * (1 - Math.exp(-dt / tau))
}
/** Seconds the light takes for a full change: on is slower than off. */
export const LSS_ON_S = 1.1
export const LSS_OFF_S = 0.72
/** Duration of a light change from `from` to `to`, shortened when it starts part-way. */
export function lssLightDuration(from: number, to: number) {
  const full = to > from ? LSS_ON_S : LSS_OFF_S
  return Math.max(0.12, full * Math.abs(to - from))
}
/** Smootherstep: zero velocity at both ends, so the light never snaps on or off. */
export function lssEase(t: number) {
  const x = Math.min(1, Math.max(0, t))
  return x * x * x * (x * (x * 6 - 15) + 10)
}
/** Radius of the light pool, as a percent of the gradient ray, for light level l. */
export const LSS_FEATHER = 24
export function lssRadius(l: number) {
  return l * (100 + LSS_FEATHER + 12)
}
/** Mix night (0) and evening (1). */
export function lssMix(a: number[], b: number[], l: number) {
  return "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * l)).join(", ") + ")"
}
/** Strip offset in chapter widths for eased progress p (0..1) over n chapters. */
export function lssStrip(p: number, n: number) {
  return p * (n - 1)
}
/** Which chapter is current, and how far the strip sits from chapter i (-1..1 while it is in view). */
export function lssActive(p: number, n: number) {
  return Math.min(n - 1, Math.max(0, Math.round(p * (n - 1))))
}
/** Parallax: the plate trails the strip (further away), the copy leads it (nearer). */
export const LSS_DEPTH = { plate: 0.14, copy: -0.07 }
/** Scroll track length, in frame heights. */
export function lssTrack(n: number) {
  return 1 + (n - 1) * 1.1
}
// #endregion

const LSS_CSS = `
.lss-root { position: relative; width: 100%; overflow: hidden; container-type: size; box-sizing: border-box; font-family: "Geist", "Helvetica Neue", Arial, sans-serif; -webkit-font-smoothing: antialiased; --lss-g: clamp(16px, 4cqw, 56px); --lss-top: clamp(96px, 15cqh, 140px); --lss-bot: clamp(60px, 11cqh, 100px); }
.lss-root *, .lss-root *::before, .lss-root *::after { box-sizing: border-box; }
.lss-scroll { position: absolute; inset: 0; overflow-y: auto; overflow-x: hidden; scrollbar-width: none; outline: none; }
.lss-scroll::-webkit-scrollbar { display: none; }
.lss-scroll:focus-visible { box-shadow: inset 0 0 0 2px var(--lss-acc); }
.lss-stage { position: sticky; top: 0; height: 100cqh; overflow: hidden; }
.lss-strip { position: absolute; left: 0; top: 0; height: 100%; display: flex; will-change: transform; }
.lss-ch { position: relative; width: 100cqw; height: 100%; flex: 0 0 auto; display: flex; align-items: center; justify-content: center; gap: clamp(28px, 6cqw, 112px); padding: var(--lss-top) var(--lss-g) var(--lss-bot); }
.lss-ch.is-flip { flex-direction: row-reverse; }
.lss-depth { position: relative; flex: 0 0 auto; }
.lss-depth-copy { z-index: 2; }
.lss-depth-plate { z-index: 1; }
.lss-plate { position: relative; height: calc(100cqh - var(--lss-top) - var(--lss-bot)); aspect-ratio: var(--ar); animation: lss-rise 1.1s cubic-bezier(0.2, 0.7, 0.2, 1) both; animation-delay: 120ms; }
.lss-glow { position: absolute; width: 340%; aspect-ratio: 1; translate: -50% -50%; border-radius: 50%; background: radial-gradient(closest-side, rgba(255, 170, 92, 0.2), rgba(255, 150, 70, 0.1) 38%, rgba(255, 140, 60, 0.035) 66%, rgba(255, 140, 60, 0) 100%); opacity: var(--l); pointer-events: none; }
.lss-bleed { position: absolute; left: -30.2%; top: -30.1%; width: 160.4%; height: 160.2%; pointer-events: none; }
.lss-bleed img { position: absolute; inset: 0; width: 100%; height: 100%; max-width: none; }
.lss-bleed .lss-bleed-on { -webkit-mask-image: radial-gradient(circle at var(--bx) var(--by), #000 calc(var(--rad) / 1.603 - 15%), transparent calc(var(--rad) / 1.603)); mask-image: radial-gradient(circle at var(--bx) var(--by), #000 calc(var(--rad) / 1.603 - 15%), transparent calc(var(--rad) / 1.603)); }
.lss-frame { position: absolute; inset: 0; overflow: hidden; -webkit-mask-image: linear-gradient(to right, transparent, #000 14%, #000 86%, transparent), linear-gradient(to bottom, transparent, #000 8%, #000 80%, transparent); -webkit-mask-composite: source-in; mask-image: linear-gradient(to right, transparent, #000 14%, #000 86%, transparent), linear-gradient(to bottom, transparent, #000 8%, #000 80%, transparent); mask-composite: intersect; }
.lss-frame.is-card { -webkit-mask-image: none; mask-image: none; border-radius: 6px; box-shadow: 0 0 0 1px rgba(255, 244, 228, 0.08), 0 40px 90px -30px rgba(0, 0, 0, 0.7); }
.lss-img { position: absolute; display: block; max-width: none; user-select: none; -webkit-user-drag: none; }
.lss-on { -webkit-mask-image: radial-gradient(circle at var(--sx) var(--sy), #000 calc(var(--rad) - 24%), transparent var(--rad)); mask-image: radial-gradient(circle at var(--sx) var(--sy), #000 calc(var(--rad) - 24%), transparent var(--rad)); }
.lss-copy { width: clamp(240px, 30cqw, 430px); display: flex; flex-direction: column; gap: clamp(10px, 2cqh, 18px); }
.lss-copy > * { animation: lss-rise 0.95s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
.lss-kicker { margin: 0; font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--lss-acc); animation-delay: 360ms; display: flex; gap: 10px; font-variant-numeric: tabular-nums; }
.lss-title { margin: 0; font-family: "Instrument Serif", "Iowan Old Style", "Times New Roman", serif; font-weight: 400; font-size: clamp(28px, min(4.6cqw, 7.4cqh), 68px); line-height: 1.02; letter-spacing: -0.01em; text-wrap: balance; animation-delay: 480ms; }
.lss-line { margin: 0; font-size: clamp(14px, min(1.3cqw, 2.3cqh), 17px); line-height: 1.5; color: var(--lss-muted); max-width: 36ch; animation-delay: 600ms; }
.lss-meta { margin: 0; font-size: 12px; letter-spacing: 0.04em; color: var(--lss-muted); padding-top: 12px; border-top: 1px solid var(--lss-hair); animation-delay: 720ms; }
.lss-top { position: absolute; z-index: 3; left: 0; right: 0; top: 0; height: clamp(56px, 9cqh, 76px); padding: 0 var(--lss-g); display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; pointer-events: none; }
.lss-eyebrow { grid-column: 2; font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--lss-muted); white-space: nowrap; animation: lss-fade 0.9s ease both; animation-delay: 820ms; }
.lss-cta { grid-column: 3; justify-self: end; pointer-events: auto; display: inline-flex; align-items: center; height: 38px; padding: 0 18px; border-radius: 999px; background: var(--lss-ink); color: var(--lss-bg); font-size: 13px; font-weight: 500; text-decoration: none; white-space: nowrap; transition: translate 0.45s cubic-bezier(0.2, 0.7, 0.2, 1); animation: lss-fade 0.9s ease both; animation-delay: 900ms; }
.lss-cta:hover { translate: 0 -2px; }
.lss-cta:focus-visible { outline: 2px solid var(--lss-acc); outline-offset: 3px; }
.lss-cord { position: absolute; z-index: 4; left: calc(var(--lss-g) + 18cqw); top: 0; width: 0; height: 0; animation: lss-drop 1.2s cubic-bezier(0.2, 0.8, 0.2, 1) both; animation-delay: 1000ms; }
.lss-cord-line { position: absolute; left: -0.5px; top: 0; width: 1px; height: var(--len); background: var(--lss-muted); transition: height 0.55s cubic-bezier(0.3, 1.5, 0.5, 1); }
.lss-pull { all: unset; box-sizing: border-box; position: absolute; left: -22px; top: calc(var(--len) - 22px); height: 44px; display: flex; align-items: center; gap: 12px; padding: 0 10px 0 11px; cursor: pointer; border-radius: 22px; transition: top 0.55s cubic-bezier(0.3, 1.5, 0.5, 1); -webkit-tap-highlight-color: transparent; }
.lss-cord.is-pull .lss-cord-line { height: calc(var(--len) + 14px); transition-duration: 0.16s; transition-timing-function: cubic-bezier(0.4, 0, 0.6, 1); }
.lss-cord.is-pull .lss-pull { top: calc(var(--len) - 8px); transition-duration: 0.16s; transition-timing-function: cubic-bezier(0.4, 0, 0.6, 1); }
.lss-pull:focus-visible { outline: 2px solid var(--lss-acc); outline-offset: 0; }
.lss-bead { width: 22px; height: 22px; flex: 0 0 auto; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff6e6, #d8b27a 45%, #8a6532 100%); box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45), 0 0 calc(var(--l) * 22px) calc(var(--l) * 4px) rgba(255, 176, 96, 0.55); }
.lss-hint { position: relative; display: grid; font-size: 12px; letter-spacing: 0.04em; white-space: nowrap; color: var(--lss-ink); }
.lss-hint > span { grid-area: 1 / 1; }
.lss-hint-off { opacity: clamp(0, calc(1 - var(--l) * 2.2), 1); translate: calc(var(--l) * -6px) 0; }
.lss-hint-on { opacity: clamp(0, calc(var(--l) * 2.2 - 1.2), 1); translate: calc((1 - var(--l)) * 6px) 0; }
.lss-foot { position: absolute; z-index: 3; left: var(--lss-g); bottom: 0; height: var(--lss-bot); display: flex; align-items: center; gap: 14px; pointer-events: none; font-size: 12px; color: var(--lss-muted); font-variant-numeric: tabular-nums; animation: lss-fade 0.9s ease both; animation-delay: 900ms; }
.lss-count { color: var(--lss-ink); font-weight: 500; letter-spacing: 0.04em; }
.lss-rail { width: clamp(56px, 10cqw, 120px); height: 1px; background: var(--lss-hair); position: relative; overflow: hidden; }
.lss-rail-fill { position: absolute; inset: 0; background: var(--lss-acc); transform-origin: left; transform: scaleX(0.12); }
.lss-name { white-space: nowrap; }
@keyframes lss-rise { from { opacity: 0; translate: 0 24px; } to { opacity: 1; translate: 0 0; } }
@keyframes lss-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes lss-drop { from { translate: 0 -110px; } to { translate: 0 0; } }
@container (max-width: 760px) {
  .lss-eyebrow { display: none; }
}
@container (max-width: 640px) {
  .lss-root { --lss-top: clamp(96px, 14cqh, 128px); --lss-bot: clamp(60px, 10cqh, 84px); }
  .lss-ch, .lss-ch.is-flip { flex-direction: column; justify-content: center; gap: clamp(16px, 3cqh, 28px); }
  .lss-plate { height: calc((100cqh - var(--lss-top) - var(--lss-bot)) * 0.54); }
  .lss-copy { width: 100%; max-width: 420px; gap: 10px; }
  .lss-title { font-size: clamp(26px, 8cqw, 40px); }
  .lss-line { font-size: 14px; }
  .lss-meta { padding-top: 10px; }
}
@media (prefers-reduced-motion: reduce) {
  .lss-plate, .lss-copy > *, .lss-eyebrow, .lss-cta, .lss-cord, .lss-foot { animation: none; }
  .lss-cord-line, .lss-pull, .lss-cta { transition: none; }
}
`

function pct(v: number) {
  return (v * 100).toFixed(4) + "%"
}

function imgBox(p: LamplitPlate): React.CSSProperties {
  const [W, H] = p.size
  const [cx, cy, cw, ch] = p.crop
  return { width: pct(W / cw), height: pct(H / ch), left: pct(-cx / cw), top: pct(-cy / ch), maxWidth: "none" }
}

export default function LamplitScrollStory({
  height = "min(100svh, 900px)",
  eyebrow = "Kedhareswer · Design engineer",
  chapters = DEFAULT_CHAPTERS,
  cta = { label: "Start a project", href: "#contact" },
  defaultOn = false,
  onLightChange,
  assets = IMG,
  className,
}: LamplitScrollStoryProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const scrollRef = React.useRef(null as HTMLDivElement | null)
  const cordRef = React.useRef(null as HTMLDivElement | null)
  const kickRef = React.useRef(null as ((on: boolean) => void) | null)
  const [on, setOn] = React.useState(defaultOn)
  const n = chapters.length
  // light level and tween live outside the effect, so a host re-render never resets the lamp
  const lightRef = React.useRef({ light: defaultOn ? 1 : 0, tween: null as null | { from: number; to: number; t0: number; dur: number } })
  const namesRef = React.useRef(chapters.map((c) => c.kicker))
  namesRef.current = chapters.map((c) => c.kicker)

  React.useEffect(() => {
    if (document.querySelector("link[data-lss-font]")) return
    const link = document.createElement("link")
    link.rel = "stylesheet"
    link.href = FONT_HREF
    link.setAttribute("data-lss-font", "")
    document.head.appendChild(link)
  }, [])

  React.useEffect(() => {
    const root = rootRef.current
    const sc = scrollRef.current
    if (!root || !sc) return
    const strip = root.querySelector(".lss-strip") as HTMLElement | null
    const plates = Array.from(root.querySelectorAll(".lss-depth-plate")) as HTMLElement[]
    const copies = Array.from(root.querySelectorAll(".lss-depth-copy")) as HTMLElement[]
    const count = root.querySelector(".lss-count") as HTMLElement | null
    const name = root.querySelector(".lss-name") as HTMLElement | null
    const fill = root.querySelector(".lss-rail-fill") as HTMLElement | null
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let target = 0
    let cur = 0
    const ls = lightRef.current
    let raf = 0
    let last = 0
    let width = root.clientWidth
    let shown = -1

    const read = () => {
      const max = Math.max(1, sc.scrollHeight - sc.clientHeight)
      target = Math.min(1, Math.max(0, sc.scrollTop / max))
    }
    const paintLight = () => {
      const light = ls.light
      root.style.setProperty("--l", light.toFixed(4))
      root.style.setProperty("--rad", lssRadius(light).toFixed(3) + "%")
      const bg = lssMix(NIGHT.bg, EVENING.bg, light)
      const ink = lssMix(NIGHT.ink, EVENING.ink, light)
      root.style.background = bg
      root.style.color = ink
      root.style.setProperty("--lss-bg", bg)
      root.style.setProperty("--lss-ink", ink)
      root.style.setProperty("--lss-muted", lssMix(NIGHT.muted, EVENING.muted, light))
      root.style.setProperty("--lss-acc", lssMix(NIGHT.acc, EVENING.acc, light))
    }
    const paintScroll = () => {
      const s = lssStrip(cur, n)
      if (strip) strip.style.transform = "translate3d(" + (-s * width).toFixed(2) + "px, 0, 0)"
      for (let i = 0; i < n; i++) {
        const x = Math.max(-1.5, Math.min(1.5, s - i))
        if (plates[i]) plates[i].style.transform = "translate3d(" + (x * LSS_DEPTH.plate * width).toFixed(2) + "px, 0, 0)"
        if (copies[i]) copies[i].style.transform = "translate3d(" + (x * LSS_DEPTH.copy * width).toFixed(2) + "px, 0, 0)"
      }
      const a = lssActive(cur, n)
      if (a !== shown) {
        shown = a
        if (count) count.textContent = String(a + 1).padStart(2, "0") + " / " + String(n).padStart(2, "0")
        if (name) name.textContent = namesRef.current[a] || ""
      }
      if (fill) fill.style.transform = "scaleX(" + ((1 + cur * (n - 1)) / n).toFixed(4) + ")"
    }
    const tick = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60
      last = t
      cur = reduce ? target : lssDamp(cur, target, dt)
      if (Math.abs(target - cur) < 0.0002) cur = target
      const tw = ls.tween
      if (tw) {
        const k = tw.dur > 0 ? (t - tw.t0) / 1000 / tw.dur : 1
        ls.light = tw.from + (tw.to - tw.from) * lssEase(k)
        if (k >= 1) { ls.light = tw.to; ls.tween = null }
        paintLight()
      }
      paintScroll()
      if (cur !== target || ls.tween) raf = requestAnimationFrame(tick)
      else { raf = 0; last = 0 }
    }
    const start = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }
    const kick = () => {
      read()
      start()
    }
    kickRef.current = (next: boolean) => {
      const to = next ? 1 : 0
      ls.tween = { from: ls.light, to, t0: performance.now(), dur: reduce ? 0 : lssLightDuration(ls.light, to) }
      start()
    }
    const resize = () => {
      width = root.clientWidth
      kick()
    }
    read()
    cur = target
    paintLight()
    paintScroll()
    if (ls.tween) start()
    sc.addEventListener("scroll", kick, { passive: true })
    const ro = new ResizeObserver(resize)
    ro.observe(root)
    return () => {
      sc.removeEventListener("scroll", kick)
      ro.disconnect()
      cancelAnimationFrame(raf)
      kickRef.current = null
    }
  }, [n])

  const toggle = () => {
    const next = !on
    setOn(next)
    if (kickRef.current) kickRef.current(next)
    if (onLightChange) onLightChange(next)
    const cord = cordRef.current
    if (cord) {
      cord.classList.add("is-pull")
      window.setTimeout(() => cord.classList.remove("is-pull"), 170)
    }
  }

  const goTo = (i: number) => {
    const sc = scrollRef.current
    if (!sc) return
    const max = Math.max(1, sc.scrollHeight - sc.clientHeight)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    sc.scrollTo({ top: (Math.max(0, Math.min(n - 1, i)) / Math.max(1, n - 1)) * max, behavior: reduce ? "auto" : "smooth" })
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return
    const sc = scrollRef.current
    if (!sc) return
    const max = Math.max(1, sc.scrollHeight - sc.clientHeight)
    const a = Math.round((sc.scrollTop / max) * (n - 1))
    e.preventDefault()
    goTo(a + (e.key === "ArrowRight" ? 1 : -1))
  }

  const l0 = defaultOn ? 1 : 0
  const mix = (k: "bg" | "ink" | "muted" | "acc") => lssMix(NIGHT[k], EVENING[k], l0)

  return (
    <div
      ref={rootRef}
      className={"lss-root" + (className ? " " + className : "")}
      data-audit-noscroll=""
      data-light={on ? "on" : "off"}
      style={{
        height,
        background: mix("bg"),
        color: mix("ink"),
        ["--l" as string]: l0,
        ["--rad" as string]: lssRadius(l0) + "%",
        ["--lss-bg" as string]: mix("bg"),
        ["--lss-ink" as string]: mix("ink"),
        ["--lss-muted" as string]: mix("muted"),
        ["--lss-acc" as string]: mix("acc"),
        ["--lss-hair" as string]: "rgba(205, 196, 184, 0.22)",
      }}
    >
      <style>{LSS_CSS}</style>
      <div ref={scrollRef} className="lss-scroll" tabIndex={0} aria-label="Story, scroll to move through the chapters" onKeyDown={onKey}>
        <div style={{ height: lssTrack(n) * 100 + "cqh" }}>
          <div className="lss-stage">
            <div className="lss-strip" style={{ width: n * 100 + "cqw" }}>
              {chapters.map((c, i) => {
                const p = c.plate
                const box = imgBox(p)
                const sx = pct(p.light[0] / p.size[0])
                const sy = pct(p.light[1] / p.size[1])
                const gxv = (p.light[0] - p.crop[0]) / p.crop[2]
                const gyv = (p.light[1] - p.crop[1]) / p.crop[3]
                const gx = pct(gxv)
                const gy = pct(gyv)
                return (
                  <section key={c.title} className={"lss-ch" + (i % 2 === 1 ? " is-flip" : "")} aria-label={String(i + 1).padStart(2, "0") + " " + c.kicker}>
                    <div className="lss-depth lss-depth-copy">
                      <div className="lss-copy">
                        <p className="lss-kicker"><span>{String(i + 1).padStart(2, "0")}</span><span>{c.kicker}</span></p>
                        <h2 className="lss-title">{c.title}</h2>
                        <p className="lss-line">{c.line}</p>
                        <p className="lss-meta">{c.meta}</p>
                      </div>
                    </div>
                    <div className="lss-depth lss-depth-plate">
                      <div className="lss-plate" style={{ ["--ar" as string]: p.crop[2] + " / " + p.crop[3] }}>
                        {p.bleed && (<span className="lss-bleed" aria-hidden="true" style={{ ["--bx" as string]: pct((gxv + 0.302) / 1.604), ["--by" as string]: pct((gyv + 0.301) / 1.602) }}>
                          <img className="lss-bleed-off" src={assets + p.bleed[0]} alt="" draggable={false} decoding="async" style={{ maxWidth: "none" }} />
                          <img className="lss-bleed-on" src={assets + p.bleed[1]} alt="" draggable={false} decoding="async" style={{ maxWidth: "none" }} />
                        </span>)}
                        <span className="lss-glow" aria-hidden="true" style={{ left: gx, top: gy }} />
                        <div className={"lss-frame" + (p.frame === "card" ? " is-card" : "")}>
                          <img className="lss-img lss-off" src={assets + p.off} alt={p.alt} draggable={false} decoding="async" style={box} />
                          <img className="lss-img lss-on" src={assets + p.on} alt="" aria-hidden="true" draggable={false} decoding="async" style={{ ...box, ["--sx" as string]: sx, ["--sy" as string]: sy }} />
                        </div>
                      </div>
                    </div>
                  </section>
                )
              })}
            </div>
          </div>
        </div>
      </div>
      <div className="lss-top">
        <span className="lss-eyebrow">{eyebrow}</span>
        <a className="lss-cta" href={cta.href}>{cta.label}</a>
      </div>
      <div ref={cordRef} className="lss-cord" style={{ ["--len" as string]: "clamp(52px, 8.5cqh, 86px)" }}>
        <span className="lss-cord-line" aria-hidden="true" />
        <button type="button" className="lss-pull" aria-pressed={on} aria-label="Lamp light" onClick={toggle}>
          <span className="lss-bead" aria-hidden="true" />
          <span className="lss-hint" aria-hidden="true">
            <span className="lss-hint-off">Pull for light</span>
            <span className="lss-hint-on">Pull for dark</span>
          </span>
        </button>
      </div>
      <div className="lss-foot">
        <span className="lss-count">{"01 / " + String(n).padStart(2, "0")}</span>
        <span className="lss-rail"><span className="lss-rail-fill" /></span>
        <span className="lss-name">{chapters[0].kicker}</span>
      </div>
    </div>
  )
}
