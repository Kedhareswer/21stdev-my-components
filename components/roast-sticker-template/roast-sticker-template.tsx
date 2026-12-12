"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"

/**
 * Roast Sticker Template: a one-page dark landing for Kedhareswer, design engineer, told through a grumpy owl critic.
 * The hero is a live phone: tick a task on its "Today" list and the owl changes face, the speech bubble answers,
 * the streak climbs and a fresh roast drops into the review notes beside it. What you tick stays ticked.
 */

const IMG = "https://kedhar-components.pages.dev/roast-sticker-template/"
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700;800&family=Gochi+Hand&display=swap"

// Natural sizes of the cut-outs (width, height), so every image reserves its box before it loads.
const A = {
  grumpy: [560, 560], skeptic: [560, 560], proud: [560, 560], furious: [560, 560],
  coffee: [302, 340], loupe: [340, 319], clipboard: [294, 340], sleep: [281, 340], lift: [340, 336], point: [297, 340],
  flameTall: [211, 300], flameWide: [300, 227], eyes: [300, 212], plane: [300, 234], camera: [300, 259],
  sketch: [300, 285], note: [296, 300], board: [250, 300], pencil: [259, 300], sky: [640, 960],
} as const
const FILE = {
  grumpy: "owl-grumpy", skeptic: "owl-skeptic", proud: "owl-proud", furious: "owl-furious",
  coffee: "pose-coffee", loupe: "pose-loupe", clipboard: "pose-clipboard", sleep: "pose-sleep", lift: "pose-lift", point: "pose-point",
  flameTall: "flame-tall", flameWide: "flame-wide", eyes: "eyes", plane: "plane", camera: "camera",
  sketch: "sketch", note: "note", board: "board", pencil: "pencil", sky: "sky",
} as const
type Asset = keyof typeof A
const src = (k: Asset) => IMG + FILE[k] + ".webp"

type Mood = "grumpy" | "skeptic" | "proud" | "furious"
const MOODS: Mood[] = ["grumpy", "skeptic", "proud", "furious"]

const TASKS = [
  "Delete the second hero button",
  "Fix the 3 px gutter on mobile",
  "Send Client 2 the checkout build",
  "Ship Project 01 before Friday",
]
const PRAISE = ["Look at you. Shipping.", "One button. I could cry.", "Fine. That one is good.", "Equal gutters? Who are you?"]
const ROASTS = [
  "Shipped before lunch. Suspicious, but fine.",
  "Equal gutters on mobile. I checked twice.",
  "Client 2's build passed the audit. I have nothing.",
  "Project 01 is live. I'll find something by Monday.",
]
/** Faces the preloader's owl runs through while the page loads; it ends on the logo's face. */
const PRE_FACES: Asset[] = ["skeptic", "furious", "proud", "grumpy"]
const SEEN_KEY = "rs-preloader-seen"
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

const START_NOTES = [
  { id: 1, time: "7:42 AM", text: "Your hero has three buttons. Pick one, champ." },
  { id: 2, time: "7:10 AM", text: "That easing is linear. Nothing in nature is linear." },
  { id: 3, time: "6:55 AM", text: "Client 3's page jumps on load. I felt that." },
]

// #region motion helpers (lifted by the test)
/** Frame-rate independent damping: the share of the remaining distance to cover in dt seconds. */
export function damp(dt: number, tau: number) {
  return 1 - Math.exp(-Math.max(0, dt) / tau)
}
export function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v
}
/** Progress of a staggered item: item i of n starts later and each takes `span` of the run. */
export function stagger(p: number, i: number, n: number, span: number) {
  const start = n <= 1 ? 0 : (i / (n - 1)) * (1 - span)
  return clamp01((p - start) / span)
}
/** Which face the owl wears after the visitor's last action. */
export function moodFor(done: number, total: number, last: "tick" | "untick" | "none"): Mood {
  if (last === "untick") return "furious"
  if (last === "tick") return "proud"
  if (done >= total) return "proud"
  return done === 0 ? "grumpy" : "skeptic"
}
// #endregion

export interface RoastStickerTemplateProps {
  /** Minimum height of the hero. A definite length, never a percentage. */
  height?: number | string
  name?: string
  email?: string
  /** Google Fonts stylesheet; pass "" to use the system fallbacks. */
  fontHref?: string
  /** Play the short preloader that hands off into the nav logo. */
  intro?: boolean
  className?: string
  style?: React.CSSProperties
}

function Img({ k, className, alt = "", eager }: { k: Asset; className?: string; alt?: string; eager?: boolean }) {
  return (
    <img
      src={src(k)}
      width={A[k][0]}
      height={A[k][1]}
      alt={alt}
      className={className}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
    />
  )
}

const Check = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4l3 3 6-6.6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
)
const Arrow = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 11L11 5M6 5h5v5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
)
const Mail = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="4.5" width="15" height="11" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M3.5 6l6.5 5 6.5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
)
const Bell = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.2a3.8 3.8 0 0 0-3.8 3.8v2.6L3 10.6h10l-1.2-2V6A3.8 3.8 0 0 0 8 2.2zM6.5 12.2a1.6 1.6 0 0 0 3 0" fill="currentColor" /></svg>
)
const Flame = ({ off }: { off?: boolean }) => (
  <svg viewBox="0 0 12 14" aria-hidden="true" className={off ? "rs-fl is-off" : "rs-fl"}><path d="M6 .8C6.6 3.4 10.6 5 10.6 8.9A4.6 4.6 0 0 1 1.4 9c0-2.2 1.4-3.4 2.3-4.2.1 1.4.8 2.3 1.6 2.6C4.9 5.3 5.4 2.8 6 .8z" fill="currentColor" /></svg>
)
const Wave = ({ n = 22, className = "rs-wave" }: { n?: number; className?: string }) => (
  <span className={className} aria-hidden="true">
    {Array.from({ length: n }, (_, i) => (
      <i key={i} style={{ "--h": (0.28 + 0.72 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6))).toFixed(2), "--i": i } as React.CSSProperties} />
    ))}
  </span>
)
const Pause = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4.5" y="3.5" width="2.4" height="9" rx="1" fill="currentColor" /><rect x="9.1" y="3.5" width="2.4" height="9" rx="1" fill="currentColor" /></svg>
)
const Close = () => (
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
)

function StatusBar({ dark }: { dark?: boolean }) {
  return (
    <div className={dark ? "rs-sb is-dark" : "rs-sb"} aria-hidden="true">
      <span>9:41</span>
      <span className="rs-sb-i">
        <svg viewBox="0 0 18 12"><rect x="0" y="7" width="3" height="5" rx="1" /><rect x="5" y="5" width="3" height="7" rx="1" /><rect x="10" y="2.5" width="3" height="9.5" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3" fill="none" stroke="currentColor" /><rect x="2.5" y="2.5" width="16" height="7" rx="1.6" /><rect x="23.5" y="4" width="2" height="4" rx="1" /></svg>
      </span>
    </div>
  )
}

export default function RoastStickerTemplate({
  height = "100svh",
  name = "Kedhareswer",
  email = "kedhareswer.12110626@gmail.com",
  fontHref = FONT_HREF,
  intro = true,
  className,
  style,
}: RoastStickerTemplateProps) {
  const rootRef = useRef(null as HTMLDivElement | null)
  const preRef = useRef(null as HTMLDivElement | null)
  const preOwlRef = useRef(null as HTMLDivElement | null)
  const countRef = useRef(null as HTMLSpanElement | null)
  const preFaceRef = useRef(null as HTMLDivElement | null)
  const preNameRef = useRef(null as HTMLSpanElement | null)
  const brandTRef = useRef(null as HTMLSpanElement | null)
  const logoRef = useRef(null as HTMLSpanElement | null)
  const owlRef = useRef(null as HTMLDivElement | null)
  const bubbleRef = useRef(null as HTMLParagraphElement | null)
  const touched = useRef(false)
  const nextNote = useRef(10)
  const settleRef = useRef(0)
  const faceRef = useRef(0)
  const squashRef = useRef(null as Animation | null | undefined)
  const bubbleAnimRef = useRef(null as Animation | null | undefined)

  const [ready, setReady] = useState(!intro)
  const [preGone, setPreGone] = useState(!intro)
  const [done, setDone] = useState([false, false, false, false])
  const [mood, setMood] = useState("grumpy" as Mood)
  const [bubble, setBubble] = useState("Four tasks. Zero shipped. Bold.")
  const [notes, setNotes] = useState(START_NOTES)
  const [flare, setFlare] = useState(0)
  const [pick, setPick] = useState(1)
  const [active, setActive] = useState("")
  const [scrolled, setScrolled] = useState(false)

  const mail = "mailto:" + email + "?subject=" + encodeURIComponent("Roast my interface")
  const doneCount = done.filter(Boolean).length

  /** Squash the owl and change its face at the squash's peak, so two faces never blend. */
  function faceTo(m: Mood, big: boolean) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.clearTimeout(faceRef.current)
    if (reduce) { setMood(m); return }
    // a fresh change replaces the running squash instead of stacking on it
    squashRef.current?.cancel()
    const k = big ? 1 : 0.5
    squashRef.current = owlRef.current?.animate(
      [
        { transform: "none" },
        { transform: "translateY(" + 5 * k + "px) scale(" + (1 + 0.04 * k) + "," + (1 - 0.05 * k) + ")", offset: 0.28 },
        { transform: "translateY(" + -3 * k + "px) scale(" + (1 - 0.02 * k) + "," + (1 + 0.03 * k) + ")", offset: 0.62 },
        { transform: "none" },
      ],
      { duration: 520, easing: "cubic-bezier(.33,1,.68,1)" },
    )
    faceRef.current = window.setTimeout(() => setMood(m), 140)
  }

  function toggle(i: number, auto?: boolean) {
    if (!auto) touched.current = true
    const was = done[i]
    const next = done.slice()
    next[i] = !was
    setDone(next)
    const count = next.filter(Boolean).length
    faceTo(moodFor(count, next.length, was ? "untick" : "tick"), true)
    if (was) {
      setBubble("You un-shipped it? Brave.")
    } else {
      setBubble(count === next.length ? "All four done. I'm out of material." : PRAISE[i])
      setFlare((f) => f + 1)
      const id = nextNote.current++
      setNotes((n) => [{ id, time: "now", text: ROASTS[i] }, ...n].slice(0, 4))
    }
    // the face settles back once the moment has passed, unless everything is done; one timer, so a quick second tick never gets undone
    window.clearTimeout(settleRef.current)
    const settled = moodFor(count, next.length, "none")
    const now = moodFor(count, next.length, was ? "untick" : "tick")
    if (settled !== now) settleRef.current = window.setTimeout(() => faceTo(settled, false), 1900)
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      bubbleAnimRef.current?.cancel()
      bubbleAnimRef.current = bubbleRef.current?.animate(
        [{ opacity: 0.4, filter: "blur(2px)", transform: "scale(.96)" }, { opacity: 1, filter: "blur(0)", transform: "none" }],
        { duration: 240, easing: "cubic-bezier(.23,1,.32,1)" },
      )
    }
  }


  // a returning visitor never sees the preloader, not even for one frame
  useIsoLayoutEffect(() => {
    try {
      if (intro && window.sessionStorage.getItem(SEEN_KEY) === "1") { setReady(true); setPreGone(true) }
    } catch { /* storage blocked */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ---- preloader, scroll scenes, pointer parallax -----------------------------------------------------------------
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches
    let raf = 0
    let alive = true
    const timers: number[] = []

    // preloader: once per visit. The owl tile runs through its faces while the hero's images load (never under
    // 1.8 s), then the tile and the name fly into the nav logo and name; the hero build-in starts as it leaves.
    const heroImgs = [...root.querySelectorAll(".rs-hero img, .rs-nav img")] as HTMLImageElement[]
    // progress is images *decoded*, not just loaded: decoding them all on the hero's first frame stalls the hand-off
    let decoded = 0
    for (const im of heroImgs) im.decode().catch(() => undefined).then(() => { decoded++ })
    let seen = false
    try { seen = window.sessionStorage.getItem(SEEN_KEY) === "1" } catch { /* storage blocked: play it */ }
    let shown = 0
    let face = 0
    let handedOff = !intro || seen
    const t0 = performance.now()
    const html = document.documentElement
    const prevOverflow = html.style.overflow
    const unlock = () => { html.style.overflow = prevOverflow }
    if (handedOff) {
      setReady(true)
      setPreGone(true)
    } else {
      html.style.overflow = "hidden" // nothing scrolls under the preloader
    }
    const onSkip = () => { if (!handedOff) handOff() }
    if (!handedOff) {
      window.addEventListener("pointerdown", onSkip)
      window.addEventListener("keydown", onSkip)
    }
    function setFace(i: number) {
      const wrap = preFaceRef.current
      if (!wrap || i === face) return
      face = i
      const cut = () => wrap.querySelectorAll("img").forEach((im, k) => im.classList.toggle("is-on", k === i))
      if (reduce) { cut(); return }
      timers.push(window.setTimeout(cut, 120)) // the face changes at the squash's peak, so two faces never blend
      {
        wrap.animate(
          [{ transform: "none" }, { transform: "scale(1.06,.93)", offset: 0.3 }, { transform: "scale(.98,1.03)", offset: 0.65 }, { transform: "none" }],
          { duration: 420, easing: "cubic-bezier(.33,1,.68,1)" },
        )
      }
    }
    function handOff() {
      handedOff = true
      window.removeEventListener("pointerdown", onSkip)
      window.removeEventListener("keydown", onSkip)
      try { window.sessionStorage.setItem(SEEN_KEY, "1") } catch { /* fine */ }
      const pre = preRef.current, tile = preOwlRef.current, logo = logoRef.current
      const finish = (ms: number) => timers.push(window.setTimeout(() => { if (alive) { unlock(); setPreGone(true) } }, ms))
      if (!pre || !tile || !logo || reduce) {
        setReady(true)
        pre?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: "ease", fill: "forwards" })
        finish(320)
        return
      }
      pre.style.pointerEvents = "none"
      setFace(PRE_FACES.length - 1) // land on the logo's face
      // a skip mid-intro jumps the morph to its resting frame, so the flight starts from the real geometry
      pre.getAnimations({ subtree: true }).forEach((an) => { if (an instanceof CSSAnimation) an.finish() })
      const DUR = 860
      const ease = "cubic-bezier(.65,0,.35,1)"
      const a = tile.getBoundingClientRect(), b = logo.getBoundingClientRect()
      tile.animate(
        [{ transform: "none" }, { transform: "translate(" + (b.left - a.left) + "px," + (b.top - a.top) + "px) scale(" + b.width / a.width + ")" }],
        { duration: DUR, easing: ease, fill: "forwards" },
      )
      const nm = preNameRef.current, bt = brandTRef.current
      if (nm && bt && bt.getBoundingClientRect().width > 0) {
        const n = nm.getBoundingClientRect(), t = bt.getBoundingClientRect()
        const k = parseFloat(getComputedStyle(bt).fontSize) / parseFloat(getComputedStyle(nm).fontSize)
        nm.animate(
          [{ transform: "none" }, { transform: "translate(" + (t.left - n.left) + "px," + (t.top - n.top) + "px) scale(" + k + ")" }],
          { duration: DUR, easing: ease, delay: 40, fill: "forwards" },
        )
      } else if (nm) {
        nm.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-8px)" }], { duration: 260, easing: "ease", fill: "forwards" })
      }
      for (const el of pre.querySelectorAll(".rs-pre-n,.rs-pre-skip")) {
        el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: "ease", fill: "forwards" })
      }
      // the page shows through once the flight is well under way, and is fully there as the mark lands
      pre.querySelector(".rs-pre-bg")?.animate([{ opacity: 0.996 }, { opacity: 0 }], { duration: 420, delay: 400, easing: "ease", fill: "forwards" })
      // the hero builds in as the cover lifts, once the flying name has passed above the headline (enter after exit)
      timers.push(window.setTimeout(() => { if (alive) setReady(true) }, 460))
      finish(DUR + 50)
    }

    // scroll scenes are measured once per resize, then driven from a damped scroll value
    type Scene = { el: HTMLElement; top: number; h: number }
    let scenes: Record<string, Scene> = {}
    const measure = () => {
      scenes = {}
      for (const el of root.querySelectorAll("[data-rs-scene]") as NodeListOf<HTMLElement>) {
        const r = el.getBoundingClientRect()
        scenes[el.dataset.rsScene as string] = { el, top: r.top + window.scrollY, h: r.height }
      }
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(root)

    const depthEls = [...root.querySelectorAll("[data-rs-depth]")] as HTMLElement[]
    const tiles = [...root.querySelectorAll("[data-rs-tile]")] as HTMLElement[]
    const phone = root.querySelector(".rs-hero .rs-tilt") as HTMLElement | null
    const duoBack = root.querySelector(".rs-duo-back") as HTMLElement | null
    const duoFront = root.querySelector(".rs-duo-front") as HTMLElement | null
    const brief = root.querySelector(".rs-brief") as HTMLElement | null
    const frame = root.querySelector(".rs-frame") as HTMLElement | null
    const rows = [...root.querySelectorAll(".rs-found")] as HTMLElement[]
    const typed = root.querySelector(".rs-typed") as HTMLElement | null
    const typedText = typed?.dataset.text || ""
    const head = root.querySelector(".rs-foot-owl") as HTMLElement | null
    const bub = root.querySelector(".rs-foot-bubble") as HTMLElement | null
    const word = [...root.querySelectorAll(".rs-word span")] as HTMLElement[]

    let sy = window.scrollY
    let px = 0, py = 0, tx = 0, ty = 0
    let last = performance.now()
    const tilePrev = tiles.map(() => -1)
    let typedPrev = -1
    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth) * 2 - 1
      ty = (e.clientY / window.innerHeight) * 2 - 1
    }
    const onLeave = () => { tx = 0; ty = 0 }
    if (fine && !reduce) {
      window.addEventListener("pointermove", onMove, { passive: true })
      document.addEventListener("pointerleave", onLeave)
    }

    const prog = (k: string, vh: number, enter = 1, span = 1) => {
      const s = scenes[k]
      if (!s) return 1
      return clamp01((sy + vh * enter - s.top) / (s.h * span + vh * 0.0001))
    }

    const frameFn = (now: number) => {
      if (!alive) return
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const vh = window.innerHeight

      if (!handedOff) {
        const real = Math.min(decoded / Math.max(1, heroImgs.length), (now - t0) / (reduce ? 600 : 1800))
        shown += (real - shown) * damp(dt, 0.18)
        if (real >= 1 && shown > 0.97) shown = 1 // no long crawl to 100
        if (countRef.current) countRef.current.textContent = String(Math.round(shown * 100)).padStart(3, "0")
        setFace(Math.min(PRE_FACES.length - 1, Math.floor(shown * PRE_FACES.length * 0.999)))
        if (shown >= 1 || now - t0 > 6000) handOff()
      }

      const target = window.scrollY
      sy = reduce ? target : sy + (target - sy) * damp(dt, 0.32)
      if (Math.abs(target - sy) < 0.3) sy = target
      px += (tx - px) * damp(dt, 0.55)
      py += (ty - py) * damp(dt, 0.55)

      // hero: stickers drift by depth with the pointer and outwards with scroll; the phone leans to the pointer
      const hs = reduce ? 0 : Math.min(sy, vh) / vh
      for (const el of depthEls) {
        const d = +(el.dataset.rsDepth || 0)
        const side = el.dataset.rsSide === "l" ? -1 : 1
        el.style.transform = "translate3d(" + (px * d * 18 + side * hs * d * 60).toFixed(2) + "px," + (py * d * 12 - hs * d * 90).toFixed(2) + "px,0)"
      }
      if (phone) phone.style.transform = "rotateY(" + (px * 5).toFixed(2) + "deg) rotateX(" + (-py * 3).toFixed(2) + "deg) translateY(" + (-hs * 40).toFixed(1) + "px)"

      // story: the snapped sketch fans out, the viewfinder closes on its word, rows are found, the brief types itself
      const p2 = reduce ? 1 : prog("story", vh, 0.85, 0.75)
      if (duoBack) duoBack.style.transform = "translate3d(" + (-34 * p2).toFixed(1) + "px," + (40 * (1 - p2)).toFixed(1) + "px,0) rotate(" + (-7 * p2).toFixed(2) + "deg)"
      if (duoFront) duoFront.style.transform = "translate3d(0," + (70 * (1 - p2)).toFixed(1) + "px,0)"
      if (brief) brief.style.transform = "translate3d(0," + (90 * (1 - p2)).toFixed(1) + "px,0)"
      if (frame) frame.style.setProperty("--rs-in", (1 - p2).toFixed(3))
      rows.forEach((r, i) => {
        const v = stagger(p2, i, rows.length, 0.4)
        r.style.opacity = v.toFixed(3)
        r.style.transform = "translate3d(0," + (10 * (1 - v)).toFixed(1) + "px,0)"
      })
      if (typed) {
        const n = Math.round(clamp01((p2 - 0.25) / 0.6) * typedText.length)
        if (n !== typedPrev) { typed.textContent = typedText.slice(0, n); typedPrev = n }
      }

      // work: the bento tiles rise in a damped, staggered wave
      const p3 = reduce ? 1 : prog("work", vh, 0.9, 0.55)
      tiles.forEach((t, i) => {
        const v = stagger(p3, i, tiles.length, 0.42)
        if (!(Math.abs(tilePrev[i] - v) <= 0.0005)) {
          tilePrev[i] = v
          t.style.opacity = v.toFixed(3)
          t.style.transform = "translate3d(0," + (36 * (1 - v)).toFixed(1) + "px,0) scale(" + (0.965 + 0.035 * v).toFixed(4) + ")"
        }
      })

      // footer: the critic climbs up through his own wordmark and turns to the pointer
      const p4 = reduce ? 1 : prog("foot", vh, 1, 0.7)
      const e4 = 1 - Math.pow(1 - p4, 3)
      word.forEach((w, i) => { w.style.transform = "translate3d(0," + ((1 - stagger(e4, i, word.length, 0.7)) * 40).toFixed(1) + "%,0)" })
      if (head) head.style.transform = "translate3d(" + (px * 10).toFixed(1) + "px," + ((1 - e4) * 70).toFixed(1) + "%,0) rotate(" + (px * 5 - (1 - e4) * 6).toFixed(2) + "deg)"
      if (bub) {
        const b = clamp01((p4 - 0.75) / 0.25)
        bub.style.opacity = b.toFixed(3)
        bub.style.transform = "rotate(-8deg) scale(" + (0.9 + 0.1 * b).toFixed(3) + ")"
      }
      raf = requestAnimationFrame(frameFn)
    }
    raf = requestAnimationFrame(frameFn)

    // nav: background once scrolled, one marker under the section in view
    const onScroll = () => {
      setScrolled(window.scrollY > 8)
      const mid = window.innerHeight * 0.4
      let cur = ""
      for (const id of ["story", "work"]) {
        const el = root.querySelector("#rs-" + id)
        if (el && el.getBoundingClientRect().top < mid && el.getBoundingClientRect().bottom > mid) cur = id
      }
      setActive(cur)
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    onScroll()

    // one self-run beat after the intro, so the loop shows itself; a visitor's own tap cancels it
    if (!reduce) {
      timers.push(window.setTimeout(() => { if (alive && !touched.current) toggleRef.current(0, true) }, intro ? 3600 : 2200))
    }

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      timers.forEach((t) => window.clearTimeout(t))
      window.clearTimeout(settleRef.current)
      window.clearTimeout(faceRef.current)
      window.removeEventListener("pointerdown", onSkip)
      window.removeEventListener("keydown", onSkip)
      unlock()
      window.removeEventListener("pointermove", onMove)
      document.removeEventListener("pointerleave", onLeave)
      window.removeEventListener("scroll", onScroll)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intro])

  const toggleRef = useRef(toggle)
  toggleRef.current = toggle

  // the nav marker slides under the current link
  const navRef = useRef(null as HTMLElement | null)
  const markRef = useRef(null as HTMLSpanElement | null)
  useEffect(() => {
    const nav = navRef.current, mark = markRef.current
    if (!nav || !mark) return
    const a = nav.querySelector('[aria-current="location"]') as HTMLElement | null
    if (!a) { mark.style.opacity = "0"; return }
    mark.style.opacity = "1"
    mark.style.width = a.offsetWidth + "px"
    mark.style.transform = "translateX(" + a.offsetLeft + "px)"
  }, [active])

  const rootClass = ["rs-root", ready ? "is-ready" : "is-loading", scrolled ? "is-scrolled" : "", className || ""].join(" ").trim()

  return (
    <div ref={rootRef} className={rootClass} style={style}>
      <style>{CSS}</style>
      {fontHref ? <link rel="stylesheet" href={fontHref} /> : null}

      {!preGone ? (
        <div ref={preRef} className="rs-pre" aria-hidden="true">
          <div className="rs-pre-bg" />
          <div className="rs-pre-c">
            <div ref={preOwlRef} className="rs-pre-tile">
              <div className="rs-pre-morph">
                <div ref={preFaceRef} className="rs-pre-face">
                  {PRE_FACES.map((k, i) => <Img key={k} k={k} eager className={i === 0 ? "is-on" : undefined} />)}
                </div>
              </div>
            </div>
            <span ref={preNameRef} className="rs-pre-name">
              {Array.from(name).map((c, i) => <span key={i} style={{ "--i": i } as React.CSSProperties}>{c}</span>)}
            </span>
          </div>
          <span className="rs-pre-n">
            <span ref={countRef}>000</span>
          </span>
          <span className="rs-pre-skip">Click or press any key to skip</span>
        </div>
      ) : null}

      <header className="rs-nav">
        <a className="rs-brand" href="#rs-top" aria-label={name + ", back to top"}>
          <span ref={logoRef} className="rs-logo" style={{ opacity: preGone ? 1 : 0 }}>
            <Img k="grumpy" eager />
          </span>
          <span ref={brandTRef} className="rs-brand-t" style={{ opacity: preGone ? 1 : 0 }}>{name}</span>
        </a>
        <nav ref={navRef} className="rs-links" aria-label="Sections">
          <a href="#rs-story" aria-current={active === "story" ? "location" : undefined}>Story</a>
          <a href="#rs-work" aria-current={active === "work" ? "location" : undefined}>Work</a>
          <a className="rs-ic" href={mail} aria-label={"Email " + name}><Mail /></a>
          <span ref={markRef} className="rs-mark" aria-hidden="true" />
        </nav>
      </header>

      <main>
        {/* ---------------------------------------------------------------- hero */}
        <section id="rs-top" className="rs-hero" style={{ minHeight: height }}>
          <div className="rs-hero-copy">
            <p className="rs-eye rs-in" style={{ "--d": "0s" } as React.CSSProperties}>Design engineer, taking two projects for 2027</p>
            <h1 className="rs-h1">
              <span className="rs-line"><span className="rs-in" style={{ "--d": ".1s" } as React.CSSProperties}>The design engineer who roasts</span></span>{" "}
              <span className="rs-line"><span className="rs-in" style={{ "--d": ".22s" } as React.CSSProperties}>your interface into shape</span></span>
            </h1>
            <a className="rs-cta rs-in" href={mail} style={{ "--d": ".38s" } as React.CSSProperties}>
              Book a roast <Arrow />
            </a>
          </div>

          <div className="rs-stage" data-rs-scene="hero">
            {/* stickers: outer node takes the parallax transform, inner node the build-in */}
            <div className="rs-st rs-st-eyes" data-rs-depth="1.4" data-rs-side="l"><div className="rs-pop" style={{ "--d": "1.05s" } as React.CSSProperties}><Img k="eyes" eager /></div></div>
            <div className="rs-st rs-st-cam" data-rs-depth="0.8" data-rs-side="l"><div className="rs-pop" style={{ "--d": "1.15s" } as React.CSSProperties}><Img k="camera" eager /></div></div>
            <div className={"rs-st rs-st-fl1" + (flare % 2 ? " is-flare-a" : flare ? " is-flare-b" : "")} data-rs-depth="1.1" data-rs-side="l"><div className="rs-pop" style={{ "--d": ".95s" } as React.CSSProperties}><Img k="flameTall" eager /></div></div>
            <div className={"rs-st rs-st-fl2" + (flare % 2 ? " is-flare-a" : flare ? " is-flare-b" : "")} data-rs-depth="1.3" data-rs-side="r"><div className="rs-pop" style={{ "--d": "1s" } as React.CSSProperties}><Img k="flameWide" eager /></div></div>
            <div className="rs-st rs-st-plane" data-rs-depth="1.6" data-rs-side="r"><div className="rs-pop" style={{ "--d": "1.2s" } as React.CSSProperties}><Img k="plane" eager /></div></div>
            <div className="rs-st rs-st-b1" data-rs-depth="0.9" data-rs-side="r"><div className="rs-pop rs-badge rs-badge-a" style={{ "--d": "1.25s" } as React.CSSProperties}><b>1</b><span>CTA<br />not 5</span></div></div>
            <div className="rs-st rs-st-b2" data-rs-depth="0.7" data-rs-side="l"><div className="rs-pop rs-badge rs-badge-b" style={{ "--d": "1.3s" } as React.CSSProperties}>Measured,<br />not eyeballed</div></div>
            <div className="rs-st rs-st-disc" data-rs-depth="1.8" data-rs-side="r"><div className="rs-pop rs-disc" style={{ "--d": "1.35s" } as React.CSSProperties}><Wave n={5} className="rs-wave rs-wave-s" /></div></div>
            <div className="rs-st rs-st-ring" data-rs-depth="1" data-rs-side="l"><div className="rs-pop rs-ring" style={{ "--d": "1.4s", "--p": doneCount / 4 } as React.CSSProperties}><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="17" /><circle cx="22" cy="22" r="17" pathLength={1} /></svg></div></div>
            <div className="rs-st rs-st-tri" data-rs-depth="2" data-rs-side="r"><div className="rs-pop rs-tri" style={{ "--d": "1.45s" } as React.CSSProperties} /></div>
            <div className="rs-st rs-st-mic" data-rs-depth="1.2" data-rs-side="r"><div className="rs-pop rs-mic" style={{ "--d": "1.5s" } as React.CSSProperties}><Wave n={5} className="rs-wave rs-wave-s" /></div></div>

            <div className="rs-notes rs-in" style={{ "--d": ".72s" } as React.CSSProperties}>
              <p className="rs-notes-h"><Bell /> Review notes</p>
              <ul className="rs-notes-l" aria-live="polite">
                {notes.map((n, i) => (
                  <li key={n.id} className={"rs-note" + (i > 2 ? " is-out" : "")} style={{ "--k": i } as React.CSSProperties}>
                    <span className="rs-av"><Img k="grumpy" eager /></span>
                    <span className="rs-note-b">
                      <span className="rs-note-t"><b>{name}</b><span>{n.time}</span></span>
                      <span className="rs-note-x">{n.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rs-phone-wrap rs-in rs-in-phone" style={{ "--d": ".5s" } as React.CSSProperties}>
              <div className="rs-tilt">
                <div className="rs-phone">
                  <div className="rs-scr">
                    <div className="rs-sky">
                      <Img k="sky" className="rs-sky-img" eager />
                      <StatusBar />
                      <div className="rs-chips" aria-hidden="true">
                        <span className="rs-chip-r"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M8 1.8v2M8 12.2v2M1.8 8h2M12.2 8h2M3.6 3.6l1.4 1.4M11 11l1.4 1.4M3.6 12.4L5 11M11 5l1.4-1.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg></span>
                        <span className="rs-chip-s"><Flame /> {doneCount}</span>
                      </div>
                      <p ref={bubbleRef} className="rs-bubble" aria-live="polite">{bubble}</p>
                      <div ref={owlRef} className="rs-owl">
                        {MOODS.map((m) => (
                          <Img key={m} k={m} eager className={m === mood ? "is-on" : ""} alt={m === mood ? "The owl critic looks " + (m === "grumpy" ? "unimpressed" : m === "skeptic" ? "skeptical" : m === "proud" ? "proud" : "furious") : ""} />
                        ))}
                      </div>
                    </div>
                    <div className="rs-today">
                      <p className="rs-today-h">Today</p>
                      <p className="rs-today-l">The four</p>
                      <ul className="rs-tasks">
                        {TASKS.map((t, i) => (
                          <li key={t}>
                            <button type="button" role="checkbox" aria-checked={done[i]} className={"rs-task" + (done[i] ? " is-done" : "")} onClick={() => toggle(i)}>
                              <span className="rs-box"><Check /></span>
                              <span className="rs-task-t"><span>{t}</span></span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="rs-widget-wrap rs-in" style={{ "--d": ".84s" } as React.CSSProperties}>
              <div className="rs-widget">
                <span className="rs-dots" aria-label={doneCount + " of 4 done"}>
                  {done.map((d, i) => <i key={i} className={d ? "is-on" : ""} />)}
                  <i />
                </span>
                <p className="rs-widget-x">Every unshipped draft adds one pixel to your gutter.</p>
                <Img k="point" className="rs-widget-owl" eager />
              </div>
              <p className="rs-cap"><span className="rs-cap-i" aria-hidden="true" />Daily roast widget</p>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------- story */}
        <section id="rs-story" className="rs-sec" data-rs-scene="story">
          <div className="rs-head">
            <h2 className="rs-h2">Sketch it. Say it. Shipped.</h2>
            <p className="rs-sub">Two ways to hand {name} a brief. Both end in a working build, not a slide deck.</p>
          </div>
          <div className="rs-two">
            <figure className="rs-col">
              <div className="rs-duo">
                <div className="rs-duo-back">
                  <div className="rs-phone rs-phone-s">
                    <div className="rs-scr rs-scr-dark">
                      <StatusBar dark />
                      <div className="rs-view" aria-hidden="true">
                        <svg viewBox="0 0 200 150" className="rs-board">
                          <rect x="8" y="10" width="184" height="130" rx="6" />
                          <path d="M26 34h70M26 46h48M26 84h40v32H26zM80 84h40v32H80zM134 84h40v32h-40zM120 34h54v28h-54z" />
                          <path d="M140 46l8 6 14-14" />
                        </svg>
                        <span className="rs-shutter" />
                      </div>
                    </div>
                  </div>
                </div>
                <div className="rs-duo-front">
                  <div className="rs-phone rs-phone-s">
                    <div className="rs-scr rs-scr-dark">
                      <StatusBar dark />
                      <div className="rs-app-top"><span className="rs-x"><Close /></span><b>Sketch</b><span className="rs-ok"><Check /></span></div>
                      <p className="rs-found-h">4 screens found</p>
                      <ul className="rs-found-l">
                        {([["Pricing table", "sketch"], ["Onboarding flow", "note"], ["Empty state, Client 1", "board"], ["Launch page, Project 02", "pencil"]] as [string, Asset][]).map(([t, k]) => (
                          <li key={t} className="rs-found">
                            <span className="rs-o" />
                            <span className="rs-found-t">{t}<em>This week</em></span>
                            <Img k={k} className="rs-found-i" />
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <span className="rs-appic" aria-hidden="true"><Img k="grumpy" /></span>
                </div>
              </div>
              <figcaption>
                <h3 className="rs-h3"><span className="rs-frame">Sketch</span> your screens.</h3>
                <p className="rs-p">Point a camera at a whiteboard, a napkin or a screenshot. Each scribble comes back as a component, named and sized for your app.</p>
              </figcaption>
            </figure>

            <figure className="rs-col">
              <div className="rs-solo">
                <div className="rs-brief">
                  <div className="rs-phone rs-phone-s">
                    <div className="rs-scr rs-scr-dark rs-scr-glow">
                      <StatusBar dark />
                      <div className="rs-app-top"><span className="rs-x"><Close /></span><b>Brief</b><span /></div>
                      <div className="rs-card">
                        <span className="rs-o" />
                        <span className="rs-card-t">Build the launch page for Project 02<em><svg viewBox="0 0 12 12" aria-hidden="true"><rect x="1.5" y="2.5" width="9" height="8" rx="1.5" fill="none" stroke="currentColor" /><path d="M1.5 5h9M4 1.5v2M8 1.5v2" stroke="currentColor" /></svg>Jan 12</em></span>
                      </div>
                      <p className="rs-typed" data-text="I'd like the hero to feel alive. One button only." />
                      <div className="rs-rec"><Wave n={26} /><span className="rs-rb"><Pause /></span><span className="rs-rb rs-rb-ok"><Check /></span></div>
                    </div>
                  </div>
                  <span className="rs-appic" aria-hidden="true"><Img k="grumpy" /></span>
                </div>
              </div>
              <figcaption>
                <h3 className="rs-h3">Sa<Wave n={9} className="rs-wave rs-wave-h" />ay the brief.</h3>
                <p className="rs-p">Leave a voice note the way you'd explain it to a friend. It turns into tasks with dates, and nothing waits on a meeting.</p>
              </figcaption>
            </figure>
          </div>
          <a className="rs-cta" href={mail}>Book a roast <Arrow /></a>
        </section>

        {/* ---------------------------------------------------------------- work */}
        <section id="rs-work" className="rs-sec" data-rs-scene="work">
          <div className="rs-head">
            <h2 className="rs-h2">One person behind every pixel, measured before it ever ships</h2>
            <p className="rs-sub">Interfaces, motion and the boring checks in between. Six screen sizes, light and dark, every time.</p>
          </div>
          <div className="rs-bento">
            <article className="rs-tile rs-t-v" data-rs-tile>
              <div className="rs-tv">
                <div className="rs-mini">
                  <p>Need a pricing page by Friday, same feel as Project 01.</p>
                  <div className="rs-rec"><Wave n={20} /><span className="rs-rb"><Pause /></span><span className="rs-rb rs-rb-ok"><Check /></span></div>
                </div>
              </div>
              <h3 className="rs-tc">Voice notes in, tidy tickets out</h3>
            </article>

            <article className="rs-tile rs-t-s" data-rs-tile>
              <div className="rs-ts">
                <span className="rs-pill rs-pill-a">A hero that breathes <span className="rs-caret" /></span>
                <span className="rs-pill rs-pill-b"><span className="rs-av"><Img k="skeptic" /></span>Found 3 in Project 01</span>
              </div>
              <h3 className="rs-tc">Find any component by how it feels</h3>
            </article>

            <article className="rs-tile rs-t-m" data-rs-tile>
              <div className="rs-tm" role="radiogroup" aria-label="Review mood">
                {([["Gentle", "proud", 1], ["Honest", "skeptic", 2], ["Full roast", "furious", 3]] as [string, Mood, number][]).map(([l, m, f], i) => (
                  <button key={l} type="button" role="radio" aria-checked={pick === i} className={"rs-mood" + (pick === i ? " is-on" : "")} onClick={() => setPick(i)}>
                    <span className="rs-mood-i"><Img k={m} /></span>
                    <span className="rs-mood-l">{l}</span>
                    <span className="rs-mood-f">{[0, 1, 2].map((j) => <Flame key={j} off={j >= f} />)}</span>
                    <span className="rs-mood-ok"><Check /></span>
                  </button>
                ))}
              </div>
              <h3 className="rs-tc">Three review moods</h3>
            </article>

            <article className="rs-tile rs-t-l" data-rs-tile>
              <div className="rs-tl">
                <div className="rs-live">
                  <span className="rs-rb"><Pause /></span>
                  <span className="rs-live-t"><b>Project 01</b> in review</span>
                  <span className="rs-rb rs-rb-go"><Check /></span>
                </div>
              </div>
              <h3 className="rs-tc">Live build status on your lock screen</h3>
            </article>

            <article className="rs-tile rs-t-p" data-rs-tile>
              <div className="rs-tp">
                {(["coffee", "loupe", "clipboard", "lift", "sleep", "point"] as Asset[]).map((k, i) => (
                  <span key={k} className={"rs-pose rs-pose-" + i}><Img k={k} /></span>
                ))}
              </div>
              <h3 className="rs-tc">A reaction for every review, drawn by hand</h3>
            </article>

            <article className="rs-tile rs-t-t" data-rs-tile>
              <div className="rs-tt" aria-hidden="true">
                <span className="rs-tool rs-tool-1"><svg viewBox="0 0 24 24"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5" /></svg></span>
                <span className="rs-tool rs-tool-2"><svg viewBox="0 0 24 24"><path d="M3 18C8 18 9 6 14 6s5 6 7 6" /></svg></span>
                <span className="rs-tool rs-tool-3"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" /></svg></span>
                <span className="rs-tool rs-tool-4"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></svg></span>
                <span className="rs-tool rs-tool-5"><svg viewBox="0 0 24 24"><path d="M5 19V5M5 19h14M8 15l4-5 3 3 4-6" /></svg></span>
              </div>
              <h3 className="rs-tc">Built on open tools you already use</h3>
            </article>

            <article className="rs-tile rs-t-n" data-rs-tile>
              <div className="rs-tn">
                <div className="rs-stack">
                  <span className="rs-stack-3" />
                  <span className="rs-stack-2" />
                  <div className="rs-stack-1">
                    <span className="rs-av"><Img k="furious" /></span>
                    <span className="rs-note-b">
                      <span className="rs-note-t"><b>{name}</b><span>Fri 8:26 AM</span></span>
                      <span className="rs-note-x">I've seen spinners finish faster than this deck.</span>
                    </span>
                  </div>
                </div>
              </div>
              <h3 className="rs-tc">A review system that learns your taste</h3>
            </article>

            <article className="rs-tile rs-t-k" data-rs-tile>
              <div className="rs-tk">
                <svg viewBox="0 0 160 120" className="rs-paper" aria-hidden="true">
                  <rect x="6" y="8" width="148" height="104" rx="4" />
                  <path d="M20 30h60M20 42h40M20 66h30v30H20zM60 66h30v30H60zM100 30h40v20h-40z" />
                </svg>
                <div className="rs-pocket">
                  <p className="rs-pocket-h">Processing</p>
                  {["Pricing table", "Onboarding flow", "Empty state"].map((t) => <p key={t} className="rs-pocket-r"><span className="rs-o" />{t}</p>)}
                </div>
              </div>
              <h3 className="rs-tc">Sketch to screen in one photo</h3>
            </article>

            <article className="rs-tile rs-t-i" data-rs-tile>
              <div className="rs-ti">
                <div className="rs-add">
                  <div className="rs-add-top"><span className="rs-x"><Close /></span><b>Add task</b><span className="rs-ok"><Check /></span></div>
                  <p className="rs-add-in">Ship the pricing page<span className="rs-caret" /></p>
                  <p className="rs-add-chips"><span className="is-on">Today</span><span>Tomorrow</span><span>Someday</span></p>
                </div>
                <div className="rs-add-side" aria-hidden="true">
                  <span className="rs-sq"><Flame /> 2</span>
                  <span className="rs-sq"><svg viewBox="0 0 16 16"><rect x="5.5" y="1.5" width="5" height="8" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M3 7.5a5 5 0 0 0 10 0M8 12.5v2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg></span>
                  <span className="rs-sq rs-sq-go">Say it</span>
                </div>
              </div>
              <h3 className="rs-tc">The interface, measured at six sizes</h3>
            </article>

            <article className="rs-tile rs-t-o rs-tile-row" data-rs-tile>
              <span className="rs-glyph rs-glyph-o" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M21 15.5l-8-5V5a1.5 1.5 0 0 0-3 0v5.5l-8 5v2l8-2.5V19l-2.4 1.6V22L11.5 21l3.9 1v-1.4L13 19v-4l8 2.5z" fill="currentColor" /></svg></span>
              <h3 className="rs-tc">Replies within a day, any time zone</h3>
            </article>

            <article className="rs-tile rs-t-x rs-tile-row" data-rs-tile>
              <span className="rs-glyph rs-glyph-x" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2.5l8 4.6v9.8l-8 4.6-8-4.6V7.1z" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M8.5 12l2.4 2.4 4.6-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
              <h3 className="rs-tc">Shipped with tests, every time</h3>
            </article>

            <article className="rs-tile rs-t-g" data-rs-tile>
              <div className="rs-tg">
                <div className="rs-lock">
                  <p className="rs-lock-h">From {name}: Project 02 is merged.</p>
                  <p className="rs-lock-n"><span className="rs-av"><Img k="proud" /></span>Preview link is in your inbox</p>
                </div>
              </div>
              <h3 className="rs-tc">Hands off straight into your repo</h3>
            </article>
          </div>
          <a className="rs-cta" href={mail}>Book a roast <Arrow /></a>
        </section>
      </main>

      {/* ---------------------------------------------------------------- footer */}
      <footer className="rs-foot" data-rs-scene="foot">
        <div className="rs-foot-art">
          <p className="rs-word" aria-hidden="true"><span>Kedhar</span><span>Naidu</span></p>
          <div className="rs-foot-owl">
            <Img k="skeptic" />
          </div>
          <p className="rs-foot-bubble" aria-hidden="true">Still not shipped?</p>
        </div>
        <div className="rs-foot-row">
          <p className="rs-foot-c"><span className="rs-bars" aria-hidden="true"><i /><i /><i /><i /><i /></span>Designed and built by {name}, 2026.</p>
          <div className="rs-foot-r">
            <a className="rs-cta" href={mail}>Book a roast <Arrow /></a>
            <a className="rs-ic" href={mail} aria-label={"Email " + name}><Mail /></a>
            <a className="rs-ic" href="#rs-top" aria-label="Back to top"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 15V5M5.5 9.5L10 5l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg></a>
          </div>
        </div>
      </footer>
    </div>
  )
}

const CSS = [
  ".rs-root{--rs-bg:#000;--rs-ink:#f6f6f7;--rs-soft:#8d8d93;--rs-dim:#5c5c62;--rs-card:#141416;--rs-card2:#1d1d20;--rs-line:rgba(255,255,255,.08);--rs-blue:#1677ff;--rs-purple:#b14bff;--rs-orange:#ff7a1a;--rs-green:#34c759;--rs-word:#151517;--rs-ease:cubic-bezier(.23,1,.32,1);--rs-inout:cubic-bezier(.77,0,.175,1);--rs-g:clamp(20px,4.4vw,72px);",
  "position:relative;box-sizing:border-box;width:100%;background:var(--rs-bg);color:var(--rs-ink);font-family:'Inter Tight',ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;-webkit-font-smoothing:antialiased;container-type:inline-size;overflow-x:clip;color-scheme:dark}",
  ".rs-root *,.rs-root *::before,.rs-root *::after{box-sizing:border-box}",
  ".rs-root :where(h1,h2,h3,p,ul,li,figure,figcaption){margin:0;padding:0;list-style:none;font:inherit}",
  ".rs-root :where(a,button){color:inherit;font:inherit;text-decoration:none;background:none;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}",
  ".rs-root img{display:block;max-width:none;height:auto;user-select:none;-webkit-user-drag:none}",
  ".rs-root svg{display:block}",
  ".rs-root :where(a,button):focus-visible{outline:2px solid var(--rs-blue);outline-offset:3px;border-radius:10px}",

  /* preloader */
  ".rs-pre{position:fixed;inset:0;z-index:60;display:grid;place-items:center;cursor:pointer}",
  /* .996, not 1: an opaque cover lets Chrome skip rastering the hero, which then all lands in the flight's first frame */
  ".rs-pre-bg{position:absolute;inset:0;background:var(--rs-bg);opacity:.996}",
  ".rs-pre-c{position:relative;display:flex;flex-direction:column;align-items:center;gap:22px}",
  /* the tile is the nav logo laid out large: same crop, same radius ratio, so its last frame is the logo */
  ".rs-pre-tile{position:relative;width:144px;height:144px;transform-origin:0 0}",
  ".rs-pre-morph{width:100%;height:100%;border-radius:28%;background:#ff8a2a;overflow:hidden;animation:rs-pre-morph 1s var(--rs-ease) both}",
  "@keyframes rs-pre-morph{from{opacity:0;scale:.7;rotate:-14deg;border-radius:50%}45%{border-radius:50%}to{opacity:1;scale:1;rotate:0deg;border-radius:28%}}",
  ".rs-pre-face{position:relative;width:150%;aspect-ratio:1;margin:-2.78% 0 0 -25%;transform-origin:50% 75%}",
  ".rs-pre-face img{position:absolute;inset:0;width:100%;opacity:0}",
  ".rs-pre-face img.is-on{opacity:1}",
  ".rs-pre-name{display:flex;font-size:32px;font-weight:600;letter-spacing:-.01em;line-height:1.25;font-kerning:none;white-space:pre;overflow:hidden;transform-origin:0 0}",
  ".rs-pre-name>span{display:inline-block;animation:rs-pre-ch .7s var(--rs-ease) calc(.5s + var(--i) * 36ms) backwards}",
  "@keyframes rs-pre-ch{from{opacity:0;translate:0 100%}}",
  ".rs-pre-skip{position:absolute;left:0;right:0;bottom:24px;text-align:center;font-size:12px;color:var(--rs-dim);animation:rs-pre-ch .6s var(--rs-ease) 1.1s backwards}",
  ".rs-pre-n{position:absolute;right:var(--rs-g);top:28px;font-size:13px;letter-spacing:.08em;color:var(--rs-soft);font-variant-numeric:tabular-nums}",

  /* nav */
  ".rs-nav{position:sticky;top:0;z-index:40;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px var(--rs-g);transition:background-color .3s ease,backdrop-filter .3s ease}",
  ".rs-root.is-scrolled .rs-nav{background:rgba(0,0,0,.72);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}",
  ".rs-brand{display:flex;align-items:center;gap:12px;font-weight:600;font-size:16px;letter-spacing:-.01em}",
  ".rs-brand-t{line-height:1.25;font-kerning:none}",
  ".rs-logo{width:36px;height:36px;border-radius:28%;background:#ff8a2a;overflow:hidden;flex:none;transition:opacity .2s ease}",
  ".rs-logo img{width:150%;max-width:none;margin:-2.78% 0 0 -25%}",
  ".rs-links{position:relative;display:flex;align-items:center;gap:26px;font-size:15px}",
  ".rs-links>a:not(.rs-ic){text-decoration:underline;text-underline-offset:4px;text-decoration-color:rgba(255,255,255,.45);padding:6px 0;transition:text-decoration-color .2s ease}",
  ".rs-links>a[aria-current]{text-decoration-color:transparent}",
  ".rs-mark{position:absolute;left:0;bottom:2px;height:2px;border-radius:2px;background:var(--rs-ink);opacity:0;transition:transform .45s var(--rs-ease),width .45s var(--rs-ease),opacity .25s ease;pointer-events:none}",
  ".rs-ic{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--rs-card2);transition:transform .16s var(--rs-ease),background-color .2s ease}",
  ".rs-ic svg{width:18px;height:18px}",
  ".rs-ic:active{transform:scale(.94)}",

  /* buttons */
  ".rs-cta{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 22px;border-radius:999px;background:var(--rs-blue);color:#fff;font-size:15px;font-weight:600;letter-spacing:-.005em;box-shadow:0 1px 0 rgba(255,255,255,.25) inset,0 8px 24px -10px rgba(22,119,255,.7);transition:transform .16s var(--rs-ease),background-color .2s ease,box-shadow .2s ease}",
  ".rs-cta svg{width:15px;height:15px;transition:transform .25s var(--rs-ease)}",
  ".rs-cta:active{transform:scale(.97)}",

  /* type */
  ".rs-h1{font-size:clamp(34px,4.7vw,68px);font-weight:600;line-height:1.05;letter-spacing:-.035em;text-wrap:balance}",
  ".rs-line{display:block;overflow:hidden;padding-bottom:.08em;margin-bottom:-.08em}",
  ".rs-line>span{display:inline-block}",
  ".rs-eye{font-size:15px;color:var(--rs-soft)}",
  ".rs-h2{font-size:clamp(28px,3.3vw,46px);font-weight:600;line-height:1.1;letter-spacing:-.03em;text-wrap:balance;max-width:22ch;margin-inline:auto}",
  ".rs-sub{font-size:16px;line-height:1.5;color:var(--rs-soft);max-width:52ch;margin:14px auto 0;text-wrap:pretty}",
  ".rs-h3{font-size:clamp(26px,2.6vw,38px);font-weight:600;letter-spacing:-.03em;line-height:1.15;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:0 .25em}",
  ".rs-p{font-size:16px;line-height:1.5;color:var(--rs-soft);max-width:44ch;margin:14px auto 0;text-wrap:pretty}",

  /* build-in (paused under the preloader) */
  ".rs-in{animation:rs-rise .8s var(--rs-ease) var(--d,0s) both}",
  ".rs-line>.rs-in{animation-name:rs-line}",
  ".rs-in-phone{animation-name:rs-phone;animation-duration:1.1s}",
  ".rs-pop{animation:rs-pop .7s var(--rs-ease) var(--d,0s) both}",
  /* paused at .01, not 0, under the preloader: a layer at 0 is never rastered, so all of it would land on one frame */
  ".rs-root.is-loading :is(.rs-in,.rs-pop){animation-play-state:paused}",
  "@keyframes rs-rise{from{opacity:.01;translate:0 18px}to{opacity:1;translate:0 0}}",
  "@keyframes rs-line{from{opacity:.01;translate:0 105%}to{opacity:1;translate:0 0}}",
  "@keyframes rs-phone{from{opacity:.01;translate:0 90px}to{opacity:1;translate:0 0}}",
  "@keyframes rs-pop{from{opacity:.01;scale:.86;rotate:-8deg}to{opacity:1;scale:1;rotate:0deg}}",

  /* hero */
  ".rs-hero{position:relative;display:flex;flex-direction:column;align-items:center;padding:clamp(28px,6vh,72px) var(--rs-g) 0;overflow:clip}",
  ".rs-hero-copy{display:flex;flex-direction:column;align-items:center;text-align:center;gap:18px;position:relative;z-index:3}",
  ".rs-hero-copy .rs-cta{margin-top:8px}",
  ".rs-stage{position:relative;width:min(1240px,100%);height:700px;margin-top:clamp(36px,6vh,64px);flex:none}",
  ".rs-st{position:absolute;z-index:1;will-change:transform}",
  ".rs-st img{width:100%}",
  ".rs-st-eyes{left:-2%;top:-6%;width:104px}",
  ".rs-st-cam{left:1%;top:36%;width:84px}",
  ".rs-st-fl1{left:17%;top:67%;width:140px;z-index:4}",
  ".rs-st-fl2{left:calc(50% + 150px);top:9%;width:190px}",
  ".rs-st-plane{right:-1%;top:40%;width:84px}",
  ".rs-st-b1{right:3%;top:10%;width:128px}",
  ".rs-st-b2{left:1%;top:86%;width:170px}",
  ".rs-st-disc{right:-2%;top:-8%;width:76px}",
  ".rs-st-ring{left:3%;top:57%;width:56px;z-index:4}",
  ".rs-st-tri{right:16%;top:-4%;width:26px}",
  ".rs-st-mic{right:-1%;top:63%;width:64px}",
  ".rs-st-fl1>.rs-pop,.rs-st-fl2>.rs-pop{transform-origin:50% 100%}",
  ".rs-st.is-flare-a>.rs-pop,.rs-st.is-flare-b>.rs-pop{animation:rs-flare .7s var(--rs-ease) both}",
  ".rs-st.is-flare-b>.rs-pop{animation-name:rs-flare2}",
  "@keyframes rs-flare{0%{transform:none}30%{transform:scale(1.08,1.14) rotate(-3deg)}100%{transform:none}}",
  "@keyframes rs-flare2{0%{transform:none}30%{transform:scale(1.08,1.14) rotate(3deg)}100%{transform:none}}",
  ".rs-badge{background:#fff;color:#0b0b0c;border-radius:14px;padding:9px 13px;font-weight:800;text-transform:uppercase;line-height:.95;letter-spacing:-.02em;box-shadow:0 0 0 4px #0b0b0c,0 14px 30px -12px rgba(0,0,0,.8)}",
  ".rs-badge-a{display:flex;align-items:center;gap:8px;rotate:12deg;font-size:15px}",
  ".rs-badge-a b{font-size:38px;color:var(--rs-purple);line-height:.8}",
  ".rs-badge-b{rotate:-9deg;font-size:15px;color:var(--rs-blue);text-align:center}",
  ".rs-st-b1 .rs-pop,.rs-st-b2 .rs-pop{animation-name:rs-pop-flat}",
  "@keyframes rs-pop-flat{from{opacity:.01;scale:.86}to{opacity:1;scale:1}}",
  ".rs-disc{aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,#d27bff,var(--rs-purple) 60%,#7a1fd1);display:grid;place-items:center;box-shadow:0 0 0 4px #fff}",
  ".rs-mic{aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,#69b0ff,var(--rs-blue) 60%,#0a4fc4);display:grid;place-items:center;box-shadow:0 0 0 4px #fff}",
  ".rs-tri{aspect-ratio:1;background:#ffcf2e;clip-path:polygon(50% 6%,96% 92%,4% 92%);rotate:14deg}",
  ".rs-ring svg{width:100%;rotate:-90deg}",
  ".rs-ring circle{fill:none;stroke-width:6}",
  ".rs-ring circle:first-child{stroke:rgba(52,199,89,.22)}",
  ".rs-ring circle:last-child{stroke:var(--rs-green);stroke-linecap:round;stroke-dasharray:1 1;stroke-dashoffset:calc(1 - var(--p) * .999 - .001);transition:stroke-dashoffset .7s var(--rs-ease)}",

  ".rs-wave{display:inline-flex;align-items:center;gap:2px;height:22px}",
  ".rs-wave i{display:block;width:2.5px;height:calc(var(--h) * 100%);border-radius:2px;background:currentColor;animation:rs-wv 1.1s ease-in-out calc(var(--i) * -.09s) infinite alternate;transform-origin:50% 50%}",
  ".rs-wave-s{height:24px;color:#fff;gap:3px}",
  ".rs-wave-s i{width:3px}",
  ".rs-wave-h{height:.78em;gap:.06em;margin:0 .04em;color:var(--rs-ink)}",
  ".rs-wave-h i{width:.07em}",
  "@keyframes rs-wv{from{transform:scaleY(.45)}to{transform:scaleY(1)}}",

  /* notifications */
  ".rs-notes{position:absolute;right:calc(50% + 178px);top:64px;width:min(330px,calc(50% - 190px));z-index:2}",
  ".rs-notes-h{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--rs-soft);margin:0 0 10px 4px}",
  ".rs-notes-h svg{width:14px;height:14px;color:#ff9f2e}",
  ".rs-notes-l{position:relative;height:286px}",
  ".rs-note{position:absolute;left:0;right:0;top:0;display:flex;gap:11px;padding:12px 14px;border-radius:20px;background:rgba(40,40,44,.72);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid var(--rs-line);translate:0 calc(var(--k) * 94px);opacity:calc(1 - var(--k) * .22);transition:translate .6s var(--rs-ease),opacity .45s ease;animation:rs-note-in .55s var(--rs-ease) .12s backwards}",
  ".rs-note.is-out{opacity:0;pointer-events:none}",
  "@keyframes rs-note-in{from{opacity:0;transform:translateY(-26px) scale(.96)}to{opacity:1;transform:none}}",
  ".rs-av{width:36px;height:36px;border-radius:10px;background:#ff8a2a;overflow:hidden;flex:none}",
  ".rs-av img{width:54px;margin:-1px 0 0 -9px}",
  ".rs-note-b{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}",
  ".rs-note-t{display:flex;justify-content:space-between;gap:8px;font-size:13px}",
  ".rs-note-t b{font-weight:600}",
  ".rs-note-t span{color:var(--rs-soft)}",
  ".rs-note-x{font-size:13px;line-height:1.35;color:#d6d6da}",

  /* phones */
  ".rs-phone-wrap{position:absolute;left:50%;top:0;width:var(--pw,312px);margin-left:calc(var(--pw,312px) / -2);z-index:3;perspective:1200px}",
  ".rs-tilt{transform-style:preserve-3d;will-change:transform}",
  ".rs-phone{width:100%;aspect-ratio:312/650;border-radius:50px;padding:9px;background:linear-gradient(150deg,#ffc08a 0%,#e0712c 28%,#8a3510 62%,#d9692a 100%);box-shadow:0 0 0 1px rgba(255,255,255,.18) inset,0 40px 80px -30px rgba(255,110,30,.35),0 30px 60px -20px rgba(0,0,0,.9)}",
  ".rs-scr{position:relative;width:100%;height:100%;border-radius:41px;overflow:hidden;background:#0c0c0e;display:flex;flex-direction:column}",
  ".rs-scr::before{content:'';position:absolute;left:50%;top:10px;width:96px;height:28px;margin-left:-48px;border-radius:20px;background:#000;z-index:5}",
  ".rs-sb{position:relative;z-index:4;display:flex;justify-content:space-between;align-items:center;padding:16px 26px 0 30px;font-size:14px;font-weight:600;color:#fff}",
  ".rs-sb-i{display:flex;gap:6px;align-items:center}",
  ".rs-sb-i svg{height:11px;width:auto;fill:currentColor}",
  ".rs-sky{position:relative;height:49%;flex:none;overflow:hidden}",
  ".rs-sky-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 30%}",
  ".rs-sky .rs-sb{text-shadow:0 1px 2px rgba(120,40,0,.4)}",
  ".rs-chips{position:relative;z-index:3;display:flex;justify-content:space-between;padding:14px 16px 0}",
  ".rs-chips>span{display:flex;align-items:center;gap:4px;height:34px;min-width:34px;padding:0 10px;border-radius:999px;background:rgba(255,255,255,.28);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:#fff;font-size:14px;font-weight:700;justify-content:center}",
  ".rs-chips svg{width:16px;height:16px}",
  ".rs-fl{width:12px;height:14px;color:#ffcf2e}",
  ".rs-fl.is-off{color:rgba(255,255,255,.22)}",
  ".rs-bubble{position:absolute;z-index:3;left:14px;top:96px;max-width:150px;padding:9px 12px;border-radius:16px;background:#fff;color:#111;font-family:'Gochi Hand','Comic Sans MS',cursive;font-size:16px;line-height:1.1;box-shadow:0 0 0 2.5px #111;rotate:-5deg;transform-origin:85% 100%}",
  ".rs-bubble::after{content:'';position:absolute;right:18px;bottom:-9px;width:16px;height:16px;background:#fff;box-shadow:2.5px 2.5px 0 #111;rotate:45deg;clip-path:polygon(100% 0,100% 100%,0 100%)}",
  ".rs-owl{position:absolute;z-index:2;right:2px;bottom:-26px;width:58%;aspect-ratio:1}",
  /* faces cut at the squash's peak (faceTo), never crossfade: two different faces would blend */
  ".rs-owl img{position:absolute;inset:0;width:100%;opacity:0}",
  ".rs-owl img.is-on{opacity:1}",
  ".rs-today{position:relative;z-index:3;flex:1;margin-top:-14px;border-radius:22px 22px 0 0;background:#0c0c0e;padding:16px 18px 0}",
  ".rs-today-h{font-size:24px;font-weight:600;letter-spacing:-.02em}",
  ".rs-today-l{font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--rs-soft);margin-top:10px}",
  ".rs-tasks{margin-top:4px}",
  ".rs-task{display:flex;align-items:center;gap:11px;width:100%;min-height:38px;text-align:left;font-size:14px;line-height:1.25;border-radius:10px;transition:transform .16s var(--rs-ease)}",
  ".rs-task:active{transform:scale(.98)}",
  ".rs-box{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;flex:none;box-shadow:0 0 0 1.5px #6b6b71 inset;color:#fff;transition:background-color .25s var(--rs-ease),box-shadow .25s ease}",
  ".rs-box svg{width:13px;height:13px;opacity:0;scale:.6;transition:opacity .2s ease,scale .3s var(--rs-ease)}",
  ".rs-task.is-done .rs-box{background:var(--rs-green);box-shadow:0 0 0 1.5px var(--rs-green) inset}",
  ".rs-task.is-done .rs-box svg{opacity:1;scale:1}",
  ".rs-task-t{transition:color .3s ease}",
  /* the strike is a gradient on the inline text, so it runs through a wrapped task line by line */
  ".rs-task-t>span{background:linear-gradient(currentColor,currentColor) 0 58%/0% 1.5px no-repeat;transition:background-size .4s var(--rs-ease)}",
  ".rs-task.is-done .rs-task-t{color:var(--rs-dim)}",
  ".rs-task.is-done .rs-task-t>span{background-size:100% 1.5px}",

  /* widget */
  ".rs-widget-wrap{position:absolute;left:calc(50% + 184px);top:420px;width:min(360px,calc(50% - 250px));z-index:4}",
  ".rs-widget{position:relative;display:flex;flex-direction:column;gap:12px;padding:18px 150px 20px 20px;min-height:150px;border-radius:28px;background:rgba(32,32,36,.94);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid var(--rs-line);box-shadow:0 30px 60px -24px rgba(0,0,0,.9)}",
  ".rs-dots{display:flex;gap:6px}",
  ".rs-dots i{width:14px;height:14px;border-radius:50%;background:#3a3a3f;transition:background-color .4s var(--rs-ease),transform .4s var(--rs-ease)}",
  ".rs-dots i.is-on{background:var(--rs-green);transform:scale(1.08)}",
  ".rs-widget-x{font-size:16px;line-height:1.3;font-weight:500}",
  ".rs-widget-owl{position:absolute;right:10px;bottom:0;width:132px}",
  ".rs-cap{display:flex;align-items:center;gap:8px;margin:12px 0 0 6px;font-size:13px;color:var(--rs-soft)}",
  ".rs-cap-i{width:12px;height:12px;border-radius:3px;background:#e25a2a}",

  /* sections */
  ".rs-sec{position:relative;display:flex;flex-direction:column;align-items:center;padding:clamp(80px,12vh,140px) var(--rs-g) 0;scroll-margin-top:72px}",
  ".rs-head{text-align:center;width:100%}",
  ".rs-sec>.rs-cta{margin-top:56px}",
  ".rs-two{display:grid;grid-template-columns:1fr 1fr;gap:clamp(24px,5vw,80px);width:min(1180px,100%);margin-top:64px}",
  ".rs-col{display:flex;flex-direction:column;align-items:center;text-align:center;min-width:0}",
  ".rs-col figcaption{margin-top:34px;width:100%}",
  ".rs-duo,.rs-solo{position:relative;height:500px;width:100%;display:flex;justify-content:center}",
  ".rs-phone-s{width:230px;border-radius:40px;padding:7px}",
  ".rs-phone-s .rs-scr{border-radius:33px}",
  ".rs-phone-s .rs-scr::before{width:74px;height:22px;margin-left:-37px;top:9px}",
  ".rs-phone-s .rs-sb{font-size:12px;padding:13px 20px 0 24px}",
  ".rs-duo-back{position:absolute;left:calc(50% - 175px);top:28px;opacity:.95;will-change:transform}",
  ".rs-duo-front{position:absolute;left:calc(50% - 75px);top:0;z-index:2;will-change:transform}",
  ".rs-brief{position:relative;will-change:transform}",
  ".rs-scr-dark{background:linear-gradient(180deg,#2a0a0a 0,#120707 18%,#0c0c0e 34%)}",
  ".rs-scr-glow{background:radial-gradient(120% 60% at 50% 105%,#3a1a6e 0,transparent 60%),linear-gradient(180deg,#2a0a0a 0,#120707 18%,#0c0c0e 34%)}",
  ".rs-view{position:relative;flex:1;margin:16px 10px 12px;border-radius:18px;background:#e9e4da;display:grid;place-items:center}",
  ".rs-board{width:88%}",
  ".rs-board rect{fill:#fffdf7;stroke:#c9c1b2;stroke-width:2}",
  ".rs-board path{fill:none;stroke:#2c2c2c;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}",
  ".rs-board path:last-child{stroke:#c2410c}",
  ".rs-shutter{position:absolute;bottom:14px;left:50%;width:44px;height:44px;margin-left:-22px;border-radius:50%;background:#fff;box-shadow:0 0 0 4px rgba(255,255,255,.4)}",
  ".rs-app-top{display:grid;grid-template-columns:30px 1fr 30px;align-items:center;padding:14px 14px 0;font-size:13px;text-align:center}",
  ".rs-x,.rs-ok{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#2a2a2e;color:#d0d0d4}",
  ".rs-ok{background:var(--rs-purple);color:#fff}",
  ".rs-x svg,.rs-ok svg{width:14px;height:14px}",
  ".rs-found-h{font-size:11px;color:var(--rs-soft);text-align:left;padding:14px 16px 4px}",
  ".rs-found-l{padding:0 12px}",
  ".rs-found{display:flex;align-items:center;gap:9px;padding:8px 4px;border-bottom:1px solid var(--rs-line);text-align:left}",
  ".rs-o{width:14px;height:14px;border-radius:50%;box-shadow:0 0 0 1.4px #6b6b71 inset;flex:none}",
  ".rs-found-t{display:flex;flex-direction:column;gap:3px;font-size:12px;font-weight:500;flex:1;min-width:0}",
  ".rs-found-t em{font-style:normal;font-size:10px;color:#5aa2ff;background:rgba(22,119,255,.16);border-radius:6px;padding:2px 6px;align-self:flex-start}",
  ".rs-found-i{width:34px;flex:none}",
  ".rs-appic{position:absolute;left:50%;bottom:-24px;width:56px;height:56px;margin-left:-28px;border-radius:16px;background:#ff8a2a;overflow:hidden;box-shadow:0 0 0 4px #000;z-index:3}",
  ".rs-appic img{width:84px;margin:-2px 0 0 -14px}",
  ".rs-frame{position:relative;padding:.02em .22em}",
  ".rs-frame::before,.rs-frame::after{content:'';position:absolute;inset:calc(var(--rs-in,0) * -.32em);border:.07em solid var(--rs-ink);border-radius:.18em;clip-path:polygon(0 0,28% 0,28% 100%,0 100%);transition:none}",
  ".rs-frame::after{clip-path:polygon(72% 0,100% 0,100% 100%,72% 100%)}",
  ".rs-card{display:flex;gap:10px;margin:16px 12px 0;padding:12px;border-radius:16px;background:#1d1d20;text-align:left}",
  ".rs-card-t{display:flex;flex-direction:column;gap:6px;font-size:12px;font-weight:500;line-height:1.3}",
  ".rs-card-t em{display:inline-flex;align-items:center;gap:4px;font-style:normal;font-size:10px;color:#ffd166;background:rgba(255,209,102,.14);border-radius:6px;padding:2px 6px;align-self:flex-start}",
  ".rs-card-t em svg{width:10px;height:10px}",
  ".rs-typed{margin:auto 16px 10px;min-height:2.6em;font-size:12px;line-height:1.3;color:#e8e8ea;text-align:left}",
  ".rs-typed::after{content:'';display:inline-block;width:1.5px;height:1em;margin-left:2px;vertical-align:-2px;background:var(--rs-purple);animation:rs-blink 1s steps(1) infinite}",
  "@keyframes rs-blink{50%{opacity:0}}",
  ".rs-rec{display:flex;align-items:center;gap:8px;margin:0 10px 12px;padding:8px 8px 8px 12px;border-radius:999px;background:rgba(122,60,220,.32);color:#e9dcff}",
  ".rs-rec .rs-wave{flex:1;min-width:0;overflow:hidden;height:18px}",
  ".rs-rb{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;flex:none}",
  ".rs-rb svg{width:14px;height:14px}",
  ".rs-rb-ok{background:var(--rs-purple)}",
  ".rs-rb-go{background:var(--rs-green)}",

  /* bento */
  ".rs-bento{display:grid;width:min(1180px,100%);margin-top:56px;gap:14px;grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:236px 236px 108px 108px;grid-template-areas:'v v v s s s m m m l l l' 'p p p t t t n n n k k k' 'p p p i i i i o o g g g' 'p p p i i i i x x g g g'}",
  ".rs-tile{position:relative;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:12px;padding:16px 16px 18px;border-radius:24px;background:var(--rs-card);border:1px solid var(--rs-line);overflow:hidden;min-width:0;will-change:transform,opacity}",
  ".rs-tile>div:first-child{flex:1;width:100%;display:flex;align-items:center;justify-content:center;min-height:0}",
  ".rs-tc{font-size:13px;line-height:1.35;color:#cfcfd4;text-align:center;font-weight:500;text-wrap:balance}",
  ".rs-tile-row{flex-direction:row;justify-content:flex-start;gap:14px;padding:14px 18px}",
  ".rs-tile-row .rs-tc{text-align:left}",
  ".rs-t-v{grid-area:v}.rs-t-s{grid-area:s}.rs-t-m{grid-area:m}.rs-t-l{grid-area:l}.rs-t-p{grid-area:p}.rs-t-t{grid-area:t}.rs-t-n{grid-area:n}.rs-t-k{grid-area:k}.rs-t-i{grid-area:i}.rs-t-o{grid-area:o}.rs-t-x{grid-area:x}.rs-t-g{grid-area:g}",
  ".rs-mini{width:92%;padding:14px 10px 10px;border-radius:26px;border:3px solid #d36b2b;border-top:0;border-radius:0 0 28px 28px;background:#0c0c0e;text-align:left}",
  ".rs-mini p{font-size:12px;line-height:1.35;color:#e8e8ea;margin:0 6px 10px}",
  ".rs-mini .rs-rec{margin:0}",
  ".rs-ts{flex-direction:column;gap:10px}",
  ".rs-pill{display:flex;align-items:center;gap:8px;padding:10px 14px;border-radius:999px;font-size:13px;background:#24242a;box-shadow:0 0 0 1px rgba(255,255,255,.1) inset;max-width:100%}",
  ".rs-pill-a{background:linear-gradient(90deg,#1a3a5e,#26304a);box-shadow:0 0 0 1px rgba(110,170,255,.35) inset,0 0 24px -6px rgba(80,150,255,.5)}",
  ".rs-pill-b{padding:6px 14px 6px 6px}",
  ".rs-pill .rs-av{width:28px;height:28px;border-radius:8px}",
  ".rs-pill .rs-av img{width:42px;margin:-1px 0 0 -7px}",
  ".rs-caret{display:inline-block;width:1.5px;height:1em;background:#9cc6ff;animation:rs-blink 1s steps(1) infinite}",
  ".rs-tm{gap:8px}",
  ".rs-mood{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 6px 8px;border-radius:16px;width:31%;max-width:104px;position:relative;transition:background-color .3s ease,transform .16s var(--rs-ease),box-shadow .3s ease}",
  ".rs-mood:active{transform:scale(.96)}",
  ".rs-mood.is-on{background:rgba(177,75,255,.18);box-shadow:0 0 0 1.5px rgba(177,75,255,.6) inset}",
  ".rs-mood-i{width:100%;aspect-ratio:1;transition:transform .45s var(--rs-ease)}",
  ".rs-mood-i img{width:100%}",
  ".rs-mood.is-on .rs-mood-i{transform:translateY(-3px) scale(1.06)}",
  ".rs-mood-l{font-size:12px;font-weight:600}",
  ".rs-mood-f{display:flex;gap:2px}",
  ".rs-mood-f .rs-fl{width:10px;height:12px;color:#ff8a2a}",
  ".rs-mood-f .rs-fl.is-off{color:#3a3a3f}",
  ".rs-mood-ok{position:absolute;right:6px;top:6px;width:18px;height:18px;border-radius:50%;background:var(--rs-purple);color:#fff;display:grid;place-items:center;opacity:0;scale:.6;transition:opacity .2s ease,scale .3s var(--rs-ease)}",
  ".rs-mood-ok svg{width:11px;height:11px}",
  ".rs-mood.is-on .rs-mood-ok{opacity:1;scale:1}",
  ".rs-live{display:flex;align-items:center;gap:10px;width:94%;padding:10px;border-radius:999px;background:#000;box-shadow:0 0 0 3px #d36b2b,0 0 0 4px rgba(255,255,255,.08)}",
  ".rs-live-t{flex:1;font-size:13px;color:#e8e8ea;min-width:0}",
  ".rs-live-t b{font-weight:600}",
  ".rs-tp{position:relative;container-type:size}",
  ".rs-pose{position:absolute;width:min(40cqw,36cqh);transition:transform .5s var(--rs-ease)}",
  ".rs-pose img{width:100%}",
  ".rs-pose-0{left:2%;top:2%;rotate:-6deg}",
  ".rs-pose-1{right:2%;top:6%;rotate:7deg}",
  ".rs-pose-2{left:28%;top:28%;rotate:-2deg;z-index:2}",
  ".rs-pose-3{left:0;top:56%;rotate:5deg}",
  ".rs-pose-4{right:0;top:54%;rotate:-7deg}",
  ".rs-pose-5{left:30%;bottom:0;rotate:4deg;z-index:2;width:min(34cqw,30cqh)}",
  ".rs-tt{display:grid !important;grid-template-columns:repeat(3,56px);gap:10px;align-content:center;justify-content:center}",
  ".rs-tool{display:grid;place-items:center;width:56px;height:56px;border-radius:16px;background:linear-gradient(145deg,#2c2c33,#1a1a1f);box-shadow:0 0 0 1px rgba(255,255,255,.1) inset;color:#fff}",
  ".rs-tool svg{width:28px;height:28px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}",
  ".rs-tool-1{color:#7cc4ff}.rs-tool-2{color:#ff9b5e}.rs-tool-3{color:#c8a2ff}.rs-tool-4{color:#7ee0a6;grid-column:1/2;margin-left:33px}.rs-tool-5{color:#ffd166;margin-left:33px}",
  ".rs-stack{position:relative;width:92%;padding-bottom:16px}",
  ".rs-stack-1{position:relative;display:flex;gap:10px;padding:12px;border-radius:18px;background:rgba(58,58,64,.9);text-align:left;z-index:3}",
  ".rs-stack-2,.rs-stack-3{position:absolute;left:6%;right:6%;bottom:8px;height:30px;border-radius:16px;background:#2d2d32;z-index:2}",
  ".rs-stack-3{left:12%;right:12%;bottom:0;background:#232327;z-index:1}",
  ".rs-tk{position:relative;container-type:size}",
  ".rs-paper{width:min(66cqw,96cqh);rotate:-6deg;translate:-22% 4%}",
  ".rs-paper rect{fill:#f3eee2}",
  ".rs-paper path{fill:none;stroke:#2c2c2c;stroke-width:2;stroke-linecap:round}",
  ".rs-pocket{position:absolute;right:6%;top:6%;width:46%;padding:10px;border-radius:16px;background:#0c0c0e;box-shadow:0 0 0 3px #d36b2b;text-align:left}",
  ".rs-pocket-h{font-size:10px;color:var(--rs-soft);margin-bottom:4px}",
  ".rs-pocket-r{display:flex;align-items:center;gap:6px;font-size:10px;padding:4px 0;border-bottom:1px solid var(--rs-line)}",
  ".rs-pocket-r .rs-o{width:10px;height:10px}",
  ".rs-ti{gap:10px}",
  ".rs-add{flex:1;max-width:260px;padding:10px;border-radius:18px;background:#1d1d20;text-align:left}",
  ".rs-add-top{display:grid;grid-template-columns:26px 1fr 26px;align-items:center;font-size:12px;text-align:center}",
  ".rs-add-top .rs-x,.rs-add-top .rs-ok{width:26px;height:26px}",
  ".rs-add-in{margin:10px 0 8px;padding:9px 10px;border-radius:10px;background:#0c0c0e;font-size:12px;display:flex;align-items:center;gap:2px}",
  ".rs-add-chips{display:flex;gap:6px;font-size:10px}",
  ".rs-add-chips span{padding:3px 7px;border-radius:6px;background:#2a2a2e;color:var(--rs-soft)}",
  ".rs-add-chips .is-on{background:rgba(22,119,255,.2);color:#6fb0ff}",
  ".rs-add-side{display:grid;grid-template-columns:44px 44px;gap:8px}",
  ".rs-sq{display:flex;align-items:center;justify-content:center;gap:3px;height:44px;border-radius:14px;background:#1d1d20;font-size:13px;font-weight:700}",
  ".rs-sq svg{width:16px;height:16px}",
  ".rs-sq-go{grid-column:1/3;background:linear-gradient(135deg,#8a3ff0,#b14bff);font-size:12px}",
  ".rs-glyph{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;flex:none}",
  ".rs-glyph svg{width:26px;height:26px}",
  ".rs-glyph-o{background:#2a2216;color:#ffb21c;box-shadow:0 0 22px -4px rgba(255,178,28,.45)}",
  ".rs-glyph-x{background:#13262a;color:#5fe0d2;box-shadow:0 0 22px -4px rgba(95,224,210,.45)}",
  ".rs-tg{position:relative;background:radial-gradient(90% 70% at 50% 100%,#4a2a10 0,transparent 70%);border-radius:16px}",
  ".rs-lock{width:92%;padding:12px;border-radius:20px;background:#0c0c0e;box-shadow:0 0 0 3px #d36b2b,0 0 0 6px #3b6fd8;text-align:left}",
  ".rs-lock-h{font-size:12px;line-height:1.35;color:#e8e8ea}",
  ".rs-lock-n{display:flex;align-items:center;gap:8px;margin-top:10px;padding:8px;border-radius:12px;background:#1d1d20;font-size:11px;color:#cfcfd4}",
  ".rs-lock-n .rs-av{width:26px;height:26px;border-radius:8px}",
  ".rs-lock-n .rs-av img{width:39px;margin:-1px 0 0 -6px}",

  /* footer */
  ".rs-foot{position:relative;margin-top:clamp(80px,12vh,140px);padding:0 var(--rs-g) 36px;overflow:clip}",
  ".rs-foot-art{position:relative}",
  ".rs-word{display:flex;flex-direction:column;align-items:center;font-weight:800;color:var(--rs-word);font-size:min(27cqw,440px);line-height:.8;letter-spacing:-.055em;user-select:none}",
  ".rs-word span{display:block;will-change:transform}",
  ".rs-foot-owl{position:absolute;left:50%;bottom:-4%;width:clamp(190px,24cqw,380px);margin-left:calc(clamp(190px,24cqw,380px) / -2);transform-origin:50% 100%;will-change:transform}",
  ".rs-foot-owl img{width:100%}",
  ".rs-foot-bubble{position:absolute;left:calc(50% - clamp(150px,17cqw,280px));top:24%;padding:12px 16px;border-radius:22px;background:#fff;color:#111;font-family:'Gochi Hand','Comic Sans MS',cursive;font-size:clamp(18px,1.8cqw,26px);line-height:1;box-shadow:0 0 0 3px #111;z-index:2;white-space:nowrap}",
  ".rs-foot-bubble::after{content:'';position:absolute;right:22px;bottom:-10px;width:18px;height:18px;background:#fff;box-shadow:3px 3px 0 #111;rotate:45deg;clip-path:polygon(100% 0,100% 100%,0 100%)}",
  ".rs-foot-row{position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:16px 24px;flex-wrap:wrap;padding-top:28px;border-top:1px solid var(--rs-line)}",
  ".rs-foot-c{display:flex;align-items:center;gap:12px;font-size:13px;color:var(--rs-soft)}",
  ".rs-bars{display:flex;gap:2px;height:18px}",
  ".rs-bars i{width:3px;background:#ff8a2a;border-radius:1px}",
  ".rs-bars i:nth-child(2){background:#ffcf2e}.rs-bars i:nth-child(3){background:var(--rs-green)}.rs-bars i:nth-child(4){background:var(--rs-blue)}.rs-bars i:nth-child(5){background:var(--rs-purple)}",
  ".rs-foot-r{display:flex;align-items:center;gap:10px}",

  /* hover, only where a mouse can hover */
  "@media (hover:hover) and (pointer:fine){",
  ".rs-cta:hover{background:#2f86ff;box-shadow:0 1px 0 rgba(255,255,255,.25) inset,0 12px 30px -10px rgba(22,119,255,.9)}",
  ".rs-cta:hover svg{transform:translate(2px,-2px)}",
  ".rs-ic:hover{background:#2c2c31}",
  ".rs-links>a:not(.rs-ic):hover{text-decoration-color:var(--rs-ink)}",
  ".rs-task:hover .rs-box{box-shadow:0 0 0 1.5px #b8b8bf inset}",
  ".rs-task.is-done:hover .rs-box{box-shadow:0 0 0 1.5px var(--rs-green) inset}",
  ".rs-mood:hover:not(.is-on){background:rgba(255,255,255,.05)}",
  ".rs-tile{transition:border-color .3s ease}",
  ".rs-tile:hover{border-color:rgba(255,255,255,.16)}",
  ".rs-t-p:hover .rs-pose-0{transform:translate(-4px,-6px) rotate(-6deg)}",
  ".rs-t-p:hover .rs-pose-1{transform:translate(5px,-5px) rotate(6deg)}",
  ".rs-t-p:hover .rs-pose-2{transform:translateY(-8px) scale(1.04)}",
  ".rs-t-p:hover .rs-pose-3{transform:translate(-5px,3px) rotate(4deg)}",
  ".rs-t-p:hover .rs-pose-4{transform:translate(5px,4px) rotate(-5deg)}",
  ".rs-t-p:hover .rs-pose-5{transform:translateY(5px) rotate(-4deg)}",
  ".rs-t-n:hover .rs-stack-2{transform:translateY(8px)}",
  ".rs-t-n:hover .rs-stack-3{transform:translateY(16px)}",
  ".rs-stack-2,.rs-stack-3{transition:transform .45s var(--rs-ease)}",
  ".rs-t-o:hover .rs-glyph-o svg{transform:translate(3px,-3px) rotate(8deg)}",
  ".rs-glyph svg{transition:transform .45s var(--rs-ease)}",
  "}",

  /* short frames such as 21st's preview: keep the top-left corner clear */
  "@media (max-height:520px) and (min-width:560px){.rs-nav{justify-content:flex-end}.rs-brand-t{display:none}}",

  /* tablet */
  "@media (max-width:1100px){",
  ".rs-bento{grid-template-columns:repeat(6,minmax(0,1fr));grid-template-rows:repeat(5,236px) 108px 236px;grid-template-areas:'v v v s s s' 'm m m l l l' 'p p p t t t' 'p p p n n n' 'k k k i i i' 'o o o x x x' 'g g g g g g'}",
  ".rs-st-fl2{left:calc(50% + 120px)}",
  ".rs-notes{right:calc(50% + 172px);width:calc(50% - 180px)}",
  ".rs-widget-wrap{left:calc(50% + 172px);width:calc(50% - 180px)}",
  ".rs-st-cam{display:none}",
  "}",
  "@media (max-width:900px){",
  ".rs-stage{height:auto;display:flex;flex-direction:column;align-items:center}",
  ".rs-phone-wrap{position:relative;left:auto;margin-left:0;order:1}",
  ".rs-widget-wrap{order:2}",
  ".rs-notes{order:3}",
  ".rs-widget-wrap{position:relative;left:auto;top:auto;width:min(380px,100%);margin-top:-110px}",
  ".rs-notes{position:relative;right:auto;top:auto;width:min(380px,100%);margin-top:40px}",
  ".rs-st-b1,.rs-st-b2,.rs-st-mic,.rs-st-ring,.rs-st-cam{display:none}",
  ".rs-st-fl1{left:auto;right:calc(50% + 150px);top:300px;width:120px}",
  ".rs-st-fl2{left:calc(50% + 110px);top:110px;width:140px}",
  ".rs-st-eyes{left:2%;top:10px;width:80px}",
  ".rs-st-plane{right:2%;top:420px;width:70px}",
  ".rs-two{grid-template-columns:1fr;gap:72px}",
  "}",
  "@media (max-width:640px){",
  ".rs-root{--pw:260px}",
  ".rs-nav{padding-block:14px}",
  ".rs-links{gap:16px}",
  ".rs-bento{grid-template-columns:minmax(0,1fr);grid-template-rows:none;grid-auto-rows:minmax(200px,auto);grid-template-areas:'v' 's' 'm' 'l' 'p' 't' 'n' 'k' 'i' 'o' 'x' 'g'}",
  ".rs-t-p{min-height:340px}",
  ".rs-t-o,.rs-t-x{min-height:0}",
  ".rs-st-fl1{right:calc(50% + 124px);width:62px;top:420px}",
  ".rs-widget-wrap{margin-top:-28px}",
  ".rs-st-fl2{left:calc(50% + 96px);width:96px;top:120px}",
  ".rs-st-eyes{left:0;width:64px}",
  ".rs-st-plane{right:0;width:56px;top:470px}",
  ".rs-st-tri,.rs-st-disc{display:none}",
  ".rs-duo,.rs-solo{height:470px}",
  ".rs-duo-back{left:calc(50% - 150px)}",
  ".rs-duo-front{left:calc(50% - 90px)}",
  ".rs-phone-s{width:210px}",
  ".rs-foot-row{justify-content:center;text-align:center}",
  ".rs-foot-bubble{left:4%;top:8%}",
  "}",

  "@media (prefers-reduced-motion:reduce){",
  ".rs-in,.rs-pop,.rs-note,.rs-pre-morph,.rs-pre-name>span,.rs-pre-skip{animation:none !important}",
  ".rs-note{transition:opacity .2s ease}",
  ".rs-wave i,.rs-caret,.rs-typed::after{animation:none !important}",
  ".rs-st.is-flare-a>.rs-pop,.rs-st.is-flare-b>.rs-pop{animation:none}",
  "}",
].join("")
