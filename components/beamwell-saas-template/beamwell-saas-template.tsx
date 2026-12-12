"use client"

import * as React from "react"

/* Beamwell — a one-page SaaS landing template, illustrated in one painted, sepia-lit caricature style.
   Beamwell is a made-up product: it reads the mood of every customer message and helps a support team
   turn the sighs into thank-yous. The page opens on a preloader built from the brand mark: a ring whose
   mouth morphs from flat to frown to grin while a counter runs, then the ring flies into the nav logo and
   the grin shrinks into the hero badge's smile, so the loader's last frame is the hero's first.
   Below: a client marquee, a pinned product tour with three painted scenes, a features bento with live
   widgets, a scroll-drawn "how it works" path a stone rolls along, pricing with rolling digits,
   testimonials, an FAQ and a closing call to action with the footer.
   Pictures are served from kedhar-components.pages.dev; only they and the web fonts are fetched. */

export type BeamwellSaasTemplateProps = {
  /** Minimum height of the hero. A definite length, never a percentage. */
  height?: string | number
  /** Product name used in the logo, copy and footer. */
  brand?: string
  /** Address for the contact links. */
  email?: string
  /** The intro: "once" per visit (sessionStorage), "always", or "off". */
  intro?: "once" | "always" | "off"
  /** Stylesheet for the three web fonts. Pass "" to use the system fallbacks. */
  fontHref?: string
  /** Folder the pictures load from. */
  imageBase?: string
  className?: string
  style?: React.CSSProperties
}

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Hanken+Grotesk:wght@400;500;600&family=Noto+Serif+Display:wdth,wght@62.5..100,300..700&display=swap"
const IMG_BASE = "https://kedhar-components.pages.dev/beamwell-saas-template/"
const DISPLAY = "\"Noto Serif Display\",\"Bodoni 72\",Didot,\"Playfair Display\",Georgia,serif"
const SANS = "\"Hanken Grotesk\",\"Segoe UI\",system-ui,sans-serif"
const MONO = "\"DM Mono\",ui-monospace,\"SF Mono\",Menlo,Consolas,monospace"

/* intrinsic sizes of the served pictures, so every image reserves its box before it loads */
const IMG: Record<string, [number, number]> = {
  caricature: [900, 1353],
  "agent-calm": [832, 1523],
  "sphere-blur": [491, 491],
  ring: [298, 308],
  "sphere-sm": [217, 217],
  bell: [361, 325],
  envelope: [443, 311],
  stopwatch: [324, 439],
  "scene-listen": [1536, 1024],
  "scene-read": [1536, 1024],
  "scene-reply": [1536, 1024],
  "face-1": [490, 621],
  "face-2": [495, 710],
  "face-3": [458, 625],
}

const useIso = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

// #region motion
/* Pure helpers, lifted out and run by tests/beamwell-saas-template.test.mjs. */

export function clamp01(x: number): number {
  return x <= 0 ? 0 : x > 1 ? 1 : x
}

/** Frame-rate independent damping: tau is the time constant in seconds. */
export function damp(cur: number, target: number, dt: number, tau: number): number {
  return cur + (target - cur) * (1 - Math.exp(-dt / tau))
}

export function easeInOut(t: number): number {
  const x = clamp01(t)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

export function easeOut(t: number): number {
  const x = clamp01(t)
  return 1 - Math.pow(1 - x, 3)
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

/** One cubic, eight numbers: x0 y0 c1x c1y c2x c2y x1 y1. Every mouth and the horizon share the shape. */
export type Curve = [number, number, number, number, number, number, number, number]

export function mixCurve(a: Curve, b: Curve, t: number): Curve {
  return a.map((v, i) => lerp(v, b[i], t)) as Curve
}

export function curveD(c: Curve): string {
  const f = (n: number) => Math.round(n * 100) / 100
  return "M" + f(c[0]) + " " + f(c[1]) + "C" + f(c[2]) + " " + f(c[3]) + " " + f(c[4]) + " " + f(c[5]) + " " + f(c[6]) + " " + f(c[7])
}

/* The mark's mouth in a 200 × 200 frame around a ring of radius 64 at (100, 100). */
export const MOUTH_FLAT: Curve = [64, 118, 88, 118, 112, 118, 136, 118]
export const MOUTH_FROWN: Curve = [66, 130, 84, 102, 116, 102, 134, 130]
export const MOUTH_GRIN: Curve = [60, 104, 78, 152, 122, 152, 140, 104]
/** The loader's mood as its counter runs: flat → frown (a bad ticket) → flat → grin. */
const MOUTH_KEYS: [number, Curve][] = [
  [0, MOUTH_FLAT],
  [0.32, MOUTH_FROWN],
  [0.62, MOUTH_FLAT],
  [0.9, MOUTH_GRIN],
  [1, MOUTH_GRIN],
]

export function mouthAt(p: number): Curve {
  const x = clamp01(p)
  for (let i = 1; i < MOUTH_KEYS.length; i++) {
    const [t1, c1] = MOUTH_KEYS[i]
    const [t0, c0] = MOUTH_KEYS[i - 1]
    if (x <= t1) return mixCurve(c0, c1, easeInOut((x - t0) / (t1 - t0)))
  }
  return MOUTH_GRIN
}

/** Place a mouth curve around a ring centred at (cx, cy) with radius r, in page pixels. */
export function placeMouth(c: Curve, cx: number, cy: number, r: number): Curve {
  const s = r / 64
  return c.map((v, i) => (i % 2 === 0 ? cx + (v - 100) * s : cy + (v - 100) * s)) as Curve
}

/** The hero badge's smile, in its own 100 × 100 frame: the loader's grin lands here. */
export const BADGE_MOUTH: Curve = placeMouth(MOUTH_GRIN, 50, 46, 22)

/** Loader counter: eased so it starts briskly and settles, and reads 100 at the end. */
export function counterAt(t: number, total: number): number {
  return Math.round(easeInOut(t / total) * 100)
}

/** A pinned section's progress from its box: 0 when it pins, 1 when it lets go. */
export function pinProgress(top: number, height: number, stage: number): number {
  const run = height - stage
  return run <= 0 ? 0 : clamp01(-top / run)
}

/** How far the tour's plate i (1, 2) has wiped in, for a progress p over n scenes. */
export function wipeAt(p: number, i: number, n: number): number {
  const seg = 1 / n
  return easeInOut(clamp01((p - i * seg + seg * 0.32) / (seg * 0.42)))
}

/** Which scene is current: the nearest one, switching halfway through each wipe. */
export function sceneAt(p: number, n: number): number {
  let k = 0
  for (let i = 1; i < n; i++) if (wipeAt(p, i, n) >= 0.5) k = i
  return k
}

/** Digits of a price, padded to the widest so the rolling columns keep their places. */
export function digitsOf(n: number, width: number): number[] {
  const s = String(Math.max(0, Math.round(n))).padStart(width, "0")
  return s.split("").map((d) => +d)
}
// #endregion

const reduced = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches

/* ---------------------------------------------------------------------------------------------------- */

const NAV = [
  ["tour", "Product"],
  ["pricing", "Pricing"],
  ["stories", "Stories"],
  ["faq", "FAQ"],
] as const

const SCENES = [
  {
    key: "scene-listen",
    alt: "A cream megaphone pours a stream of envelopes into a walnut inbox tray.",
    n: "01",
    title: "Listen everywhere",
    body: "Email, chat and reviews land in one inbox, each message already tagged with how the customer feels.",
    mood: "Frustrated",
    score: 23,
    quote: "Second late order this month. Honestly done.",
    face: "face-1",
  },
  {
    key: "scene-read",
    alt: "A brass loupe magnifies the smile at the end of a wavy line drawn on a strip of receipt paper.",
    n: "02",
    title: "Read the room",
    body: "Beamwell scores mood, intent and urgency on every message, so the right ticket rises before it boils over.",
    mood: "Curious",
    score: 61,
    quote: "Okay, a refund and a tracking link. That helps.",
    face: "face-2",
  },
  {
    key: "scene-reply",
    alt: "A brass service bell rings beside a gift box bursting with confetti and envelopes.",
    n: "03",
    title: "Reply with warmth",
    body: "Suggested replies in your team's own voice, with the small gesture that turns a sigh into a thank-you.",
    mood: "Delighted",
    score: 94,
    quote: "You fixed it before I asked. Ordering again!",
    face: "face-3",
  },
]

const QUOTES = [
  {
    face: "face-1",
    quote: "We stopped guessing which tickets mattered. The angry ones now get answered first, and they leave as fans.",
    who: "Head of Support",
    org: "Client 1",
  },
  {
    face: "face-2",
    quote: "Our replies finally sound like us on a good day. CSAT went from 81 to 94 in one quarter.",
    who: "Customer Experience Lead",
    org: "Client 2",
  },
  {
    face: "face-3",
    quote: "The mood dial on every ticket changed how the whole team talks about customers. It is calmer in here.",
    who: "VP Operations",
    org: "Client 3",
  },
]

const PLANS = [
  { name: "Spark", m: 19, y: 15, note: "per agent / month", items: ["Mood on every ticket", "Email and chat", "7-day history"], cta: "Start free" },
  { name: "Glow", m: 39, y: 31, note: "per agent / month", items: ["Everything in Spark", "Suggested replies in your voice", "Churn alerts and weekly digest"], cta: "Start free", pick: true },
  { name: "Radiant", m: 0, y: 0, note: "for teams of 50+", items: ["Everything in Glow", "Custom mood models", "SSO, audit log and a named partner"], cta: "Talk to us" },
]

const FAQS = [
  ["How does Beamwell read mood?", "A language model trained on support conversations scores each message for mood, intent and urgency. You can see why it scored the way it did, and correct it in one click."],
  ["Does it work with our help desk?", "Yes. It connects to the common help desks, shared inboxes and chat tools in a few minutes, and writes its tags back where your team already works."],
  ["Will replies sound like a robot?", "Suggestions are drafted from your own best replies, so they keep your team's voice. Nothing is sent without a person pressing send."],
  ["What happens to our customers' data?", "Messages are encrypted in transit and at rest, never used to train shared models, and deleted on the schedule you choose."],
  ["Can we try it first?", "Every plan starts with a 14-day trial on your real inbox. No card needed, and you keep the reports if you leave."],
]

const CLIENTS = ["Client 1", "Client 2", "Client 3", "Client 4", "Client 5", "Client 6", "Client 7", "Client 8"]

function Pic({ base, name, alt, className, style, eager }: { base: string; name: string; alt: string; className?: string; style?: React.CSSProperties; eager?: boolean }) {
  const [w, h] = IMG[name]
  return (
    <img
      className={className}
      src={base + name + ".webp"}
      alt={alt}
      width={w}
      height={h}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      style={{ maxWidth: "none", ...style }}
    />
  )
}

function Mark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <circle className="bw-mark-ring" cx="16" cy="16" r="13.5" />
      <path className="bw-mark-mouth" pathLength={1} d="M9.4 14.5C11.2 22.2 20.8 22.2 22.6 14.5" />
    </svg>
  )
}

function Arrow() {
  return (
    <svg className="bw-arrow" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
      <path d="M4 10h11M11 5.5 15.5 10 11 14.5" />
    </svg>
  )
}

/* ---------------------------------------------------------------------------------------------------- */
/* Preloader: the brand mark's mood runs flat → frown → grin with the counter, then the ring flies into
   the nav logo and the grin shrinks into the smile at the centre of the hero's badge. The field under it is the hero's field,
   sized to the hero, so its last frame is the hero's first. */

type Targets = { ring: [number, number, number]; mouth: Curve; mouthW: number; hero: [number, number] }

function Preloader({
  brand,
  measure,
  onDone,
}: {
  brand: string
  measure: () => Targets | null
  onDone: () => void
}) {
  const svgRef = React.useRef(null as SVGSVGElement | null)
  const ringRef = React.useRef(null as SVGCircleElement | null)
  const mouthRef = React.useRef(null as SVGPathElement | null)
  const countRef = React.useRef(null as HTMLSpanElement | null)
  const wrapRef = React.useRef(null as HTMLDivElement | null)
  const fieldRef = React.useRef(null as HTMLDivElement | null)
  const skirtRef = React.useRef(null as HTMLDivElement | null)
  const textRef = React.useRef(null as HTMLDivElement | null)
  const doneRef = React.useRef(false)

  const finish = React.useCallback(() => {
    if (doneRef.current) return
    doneRef.current = true
    onDone()
  }, [onDone])

  useIso(() => {
    const svg = svgRef.current
    const ring = ringRef.current
    const mouth = mouthRef.current
    const count = countRef.current
    const wrap = wrapRef.current
    const field = fieldRef.current
    const skirt = skirtRef.current
    const text = textRef.current
    if (!svg || !ring || !mouth || !count || !wrap || !field || !skirt || !text) return
    const still = reduced()
    const LOAD = 2.3
    const EXIT = 1.15
    let raf = 0
    let t0 = -1
    let exitAt = -1
    let tg: Targets | null = null

    const layout = () => {
      const vw = window.innerWidth
      const vh = window.innerHeight
      svg.setAttribute("viewBox", "0 0 " + vw + " " + vh)
      tg = measure()
      const top = tg ? tg.hero[0] : 0
      const hh = tg ? tg.hero[1] : vh
      field.style.top = top + "px"
      field.style.height = hh + "px"
      skirt.style.top = Math.min(vh, top + hh) + "px"
      return { vw, vh }
    }
    let box = layout()
    const onResize = () => {
      box = layout()
    }
    window.addEventListener("resize", onResize)

    const draw = (load: number, exit: number) => {
      const { vw, vh } = box
      const r0 = Math.max(46, Math.min(vw, vh) * 0.085)
      const cx0 = vw / 2
      const cy0 = vh / 2 - r0 * 0.35
      // the ring draws itself in over the first 30% of the load
      const drawIn = easeOut(load / 0.3)
      const e = easeInOut(exit)
      let cx = cx0
      let cy = cy0
      let r = r0
      let mouthC = placeMouth(mouthAt(load), cx0, cy0, r0)
      let mouthW = 2.6
      if (tg && exit > 0) {
        cx = lerp(cx0, tg.ring[0], e)
        cy = lerp(cy0, tg.ring[1], e)
        r = lerp(r0, tg.ring[2], e)
        // the grin leaves the ring and drops into the badge, a little behind the ring so they part
        const em = easeInOut(clamp01((exit - 0.06) / 0.94))
        mouthC = mixCurve(placeMouth(MOUTH_GRIN, cx0, cy0, r0), tg.mouth, em)
        mouthW = lerp(2.6, tg.mouthW, em)
      }
      ring.setAttribute("cx", cx.toFixed(2))
      ring.setAttribute("cy", cy.toFixed(2))
      ring.setAttribute("r", r.toFixed(2))
      ring.style.strokeDasharray = 2 * Math.PI * r + ""
      ring.style.strokeDashoffset = (2 * Math.PI * r * (1 - drawIn)).toFixed(2)
      mouth.setAttribute("d", curveD(mouthC))
      mouth.style.strokeWidth = mouthW.toFixed(2)
      mouth.style.opacity = clamp01((load - 0.08) / 0.12).toFixed(3)
      text.style.opacity = (clamp01(load / 0.2) * (1 - clamp01(exit / 0.28))).toFixed(3)
      text.style.transform = "translateY(" + (exit > 0 ? -12 * easeOut(exit / 0.28) : 0).toFixed(2) + "px)"
      skirt.style.transform = "translateY(" + (100 * e).toFixed(2) + "%)"
    }

    if (still) {
      // reduced motion: the finished mark, then an opacity fade straight to the page
      draw(1, 0)
      count.textContent = "100"
      wrap.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, delay: 500, easing: "ease", fill: "forwards" }).onfinish = finish
      return () => window.removeEventListener("resize", onResize)
    }

    const tick = (now: number) => {
      if (t0 < 0) t0 = now
      const t = (now - t0) / 1000
      const load = clamp01(t / LOAD)
      const n = counterAt(Math.min(t, LOAD), LOAD)
      count.textContent = String(n).padStart(3, "0")
      // leave on the frame the counter first reads 100, not after a dead hold
      if (exitAt < 0 && n >= 100) {
        exitAt = t
        box = layout()
      }
      const exit = exitAt < 0 ? 0 : clamp01((t - exitAt) / EXIT)
      draw(load, exit)
      if (exit >= 1) {
        finish()
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", onResize)
    }
  }, [measure, finish])

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [finish])

  return (
    <div ref={wrapRef} className="bw-pre" role="status" aria-label={"Loading " + brand}>
      <div ref={fieldRef} className="bw-field bw-pre-field" />
      <div ref={skirtRef} className="bw-pre-skirt" />
      <svg ref={svgRef} className="bw-pre-svg" aria-hidden="true">
        <circle ref={ringRef} className="bw-pre-ring" cx="0" cy="0" r="1" />
        <path ref={mouthRef} className="bw-pre-mouth" d="M0 0" />
      </svg>
      <div ref={textRef} className="bw-pre-text">
        <span className="bw-pre-word">{brand}</span>
        <span className="bw-pre-count bw-meta">
          <span ref={countRef}>000</span>
          <span aria-hidden="true"> / 100</span>
        </span>
      </div>
      <button type="button" className="bw-skip bw-meta" onClick={finish}>
        Skip intro
      </button>
    </div>
  )
}

/* ---------------------------------------------------------------------------------------------------- */

function Price({ value, live }: { value: number; live: boolean }) {
  const digits = digitsOf(value, 2)
  return (
    <span className="bw-price-n" aria-hidden="true">
      {digits.map((d, i) => (
        <span key={i} className="bw-roll" style={{ "--d": i * 0.07 + "s", visibility: i === 0 && d === 0 && live ? "hidden" : undefined } as React.CSSProperties}>
          <span className="bw-roll-col" style={{ transform: "translateY(" + -d * 10 + "%)" }}>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => (
              <span key={k}>{k}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  )
}

/* ---------------------------------------------------------------------------------------------------- */

export default function BeamwellSaasTemplate({
  height = "100svh",
  brand = "Beamwell",
  email = "hello@example.com",
  intro = "once",
  fontHref = FONT_HREF,
  imageBase = IMG_BASE,
  className,
  style,
}: BeamwellSaasTemplateProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const navRef = React.useRef(null as HTMLElement | null)
  const heroRef = React.useRef(null as HTMLElement | null)
  const logoRef = React.useRef(null as HTMLAnchorElement | null)
  const tourRef = React.useRef(null as HTMLElement | null)
  const howRef = React.useRef(null as HTMLElement | null)
  const ctaRef = React.useRef(null as HTMLElement | null)
  const marqueeRef = React.useRef(null as HTMLDivElement | null)
  const markerRef = React.useRef(null as HTMLSpanElement | null)
  const menuBtnRef = React.useRef(null as HTMLButtonElement | null)
  const menuRef = React.useRef(null as HTMLDivElement | null)

  const [phase, setPhase] = React.useState("wait" as "wait" | "pre" | "go")
  const [scene, setScene] = React.useState(0)
  const [yearly, setYearly] = React.useState(false)
  const [quote, setQuote] = React.useState(0)
  const [faq, setFaq] = React.useState(0 as number | -1)
  const [menu, setMenu] = React.useState(false)
  const [active, setActive] = React.useState("")
  const [scrolled, setScrolled] = React.useState(false)
  const [fontsOk, setFontsOk] = React.useState(!fontHref)
  const quoteHover = React.useRef(false)

  // fonts first (1.6 s at most), so the loader measures the real nav and hero
  React.useEffect(() => {
    if (fontsOk) return
    const t = window.setTimeout(() => setFontsOk(true), 1600)
    return () => window.clearTimeout(t)
  }, [fontsOk])
  const onFonts = React.useCallback(() => {
    const f = (document as Document & { fonts?: { load: (s: string) => Promise<unknown> } }).fonts
    if (!f) return setFontsOk(true)
    Promise.all(["400 100px \"Noto Serif Display\"", "400 17px \"Hanken Grotesk\"", "400 12px \"DM Mono\""].map((x) => f.load(x))).then(
      () => setFontsOk(true),
      () => setFontsOk(true),
    )
  }, [])

  // decide the intro once the fonts are in
  useIso(() => {
    if (!fontsOk || phase !== "wait") return
    let seen = false
    try {
      seen = intro === "once" && window.sessionStorage.getItem("bw-intro") === "1"
    } catch {}
    const skip = intro === "off" || seen || window.scrollY > 40
    setPhase(skip ? "go" : "pre")
  }, [fontsOk, phase, intro])

  const measure = React.useCallback((): Targets | null => {
    const hero = heroRef.current
    const logo = logoRef.current
    if (!hero || !logo) return null
    const hb = hero.getBoundingClientRect()
    const ring = logo.querySelector(".bw-mark-ring")
    const rb = ring ? ring.getBoundingClientRect() : logo.getBoundingClientRect()
    const badge = hero.querySelector(".bw-badge-face")
    const bb = badge ? badge.getBoundingClientRect() : new DOMRect(hb.left + 40, hb.bottom - 140, 100, 100)
    const k = bb.width / 100
    return {
      ring: [rb.left + rb.width / 2, rb.top + rb.height / 2, (rb.width - 1.5) / 2],
      mouth: BADGE_MOUTH.map((v, i) => (i % 2 === 0 ? bb.left + v * k : bb.top + v * k)) as Curve,
      mouthW: 3.2 * k,
      hero: [hb.top, hero.offsetHeight],
    }
  }, [])

  const onIntroDone = React.useCallback(() => {
    try {
      window.sessionStorage.setItem("bw-intro", "1")
    } catch {}
    setPhase("go")
  }, [])

  // scroll scenes, pointer parallax, the marquee and the nav marker, all in one damped loop
  React.useEffect(() => {
    const root = rootRef.current
    const hero = heroRef.current
    const tour = tourRef.current
    const how = howRef.current
    const cta = ctaRef.current
    const marquee = marqueeRef.current
    if (!root || !hero || !tour || !how || !cta || !marquee) return
    const still = reduced()
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches
    const plates = Array.from(tour.querySelectorAll(".bw-plate")) as HTMLElement[]
    const steps = Array.from(tour.querySelectorAll(".bw-step")) as HTMLElement[]
    const scoreEl = tour.querySelector(".bw-ticket-score") as HTMLElement | null
    const barEl = tour.querySelector(".bw-ticket-bar i") as HTMLElement | null
    const pathEl = how.querySelector(".bw-how-path") as SVGPathElement | null
    const stone = how.querySelector(".bw-stone") as HTMLElement | null
    const howSteps = Array.from(how.querySelectorAll(".bw-how-step")) as HTMLElement[]
    const sections = NAV.map(([id]) => root.querySelector("#bw-" + id) as HTMLElement | null)
    const n = SCENES.length
    let raf = 0
    let last = performance.now()
    const cur = { tour: 0, how: 0, cta: 0, mx: 0, my: 0, mq: 0, speed: 1 }
    const tgt = { mx: 0, my: 0, speed: 1 }
    let sceneShown = -1
    let activeShown = "-"
    let scrolledShown = false
    let pathLen = 0
    const onMove = (e: PointerEvent) => {
      const b = hero.getBoundingClientRect()
      if (e.clientY > b.bottom) return
      tgt.mx = clamp01((e.clientX - b.left) / b.width) * 2 - 1
      tgt.my = clamp01((e.clientY - b.top) / b.height) * 2 - 1
    }
    const onLeave = () => {
      tgt.mx = 0
      tgt.my = 0
    }
    const mqIn = () => (tgt.speed = 0.18)
    const mqOut = () => (tgt.speed = 1)
    if (fine && !still) {
      hero.addEventListener("pointermove", onMove)
      hero.addEventListener("pointerleave", onLeave)
    }
    marquee.addEventListener("pointerenter", mqIn)
    marquee.addEventListener("pointerleave", mqOut)
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const vh = window.innerHeight
      const d = (c: number, t: number, tau: number) => {
        if (still) return t
        const v = damp(c, t, dt, tau)
        return Math.abs(v - t) < 0.0015 ? t : v
      }

      // hero parallax
      cur.mx = d(cur.mx, tgt.mx, 0.6)
      cur.my = d(cur.my, tgt.my, 0.6)
      hero.style.setProperty("--mx", cur.mx.toFixed(4))
      hero.style.setProperty("--my", cur.my.toFixed(4))

      // tour: pinned, three plates wipe up in turn and the ticket's mood follows
      const tb = tour.getBoundingClientRect()
      const stage = (tour.querySelector(".bw-tour-stage") as HTMLElement).offsetHeight
      // pinned: progress through the pin; short frames scroll it through instead
      const pinned = tb.height - stage > 40
      cur.tour = d(cur.tour, pinned ? pinProgress(tb.top, tb.height, stage) : clamp01((vh * 0.5 - tb.top) / (tb.height * 0.7)), 0.5)
      plates.forEach((pl, i) => {
        if (i === 0) return
        const w = wipeAt(cur.tour, i, n)
        pl.style.clipPath = "inset(" + ((1 - w) * 100).toFixed(2) + "% 0 0 0 round 28px)"
        pl.style.setProperty("--w", w.toFixed(4))
      })
      const sc = sceneAt(cur.tour, n)
      if (sc !== sceneShown) {
        sceneShown = sc
        setScene(sc)
      }
      // the score runs continuously between the three scenes' scores
      let score = SCENES[0].score
      for (let i = 1; i < n; i++) score += (SCENES[i].score - SCENES[i - 1].score) * wipeAt(cur.tour, i, n)
      if (scoreEl) scoreEl.textContent = String(Math.round(score))
      if (barEl) barEl.style.transform = "scaleX(" + (score / 100).toFixed(4) + ")"
      steps.forEach((s, i) => s.style.setProperty("--on", i === sc ? "1" : "0"))
      tour.style.setProperty("--p", cur.tour.toFixed(4))

      // how it works: the path draws and a stone rolls along it
      const hb = (how.querySelector(".bw-how-track") as HTMLElement).getBoundingClientRect()
      cur.how = d(cur.how, clamp01((vh * 0.85 - hb.top) / (vh * 0.6)), 0.55)
      if (pathEl && stone) {
        if (!pathLen) {
          pathLen = pathEl.getTotalLength()
          pathEl.style.strokeDasharray = pathLen + " " + pathLen
        }
        const L = pathLen * cur.how
        pathEl.style.strokeDashoffset = (pathLen - L).toFixed(2)
        const pt = pathEl.getPointAtLength(Math.max(0.01, L))
        const svg = pathEl.ownerSVGElement
        if (svg) {
          const vb = svg.viewBox.baseVal
          const sb = svg.getBoundingClientRect()
          const sx = sb.width / vb.width
          const sy = sb.height / vb.height
          const x = pt.x * sx
          const y = pt.y * sy
          const r = stone.offsetWidth / 2
          stone.style.transform = "translate(" + (x - r).toFixed(2) + "px," + (y - r).toFixed(2) + "px) rotate(" + ((L * sx) / r * 57.3).toFixed(1) + "deg)"
        }
        howSteps.forEach((s, i) => s.style.setProperty("--on", cur.how >= (i + 0.35) / howSteps.length - 0.08 ? "1" : "0"))
      }

      // closing call: the stage rises in as it arrives
      const cb = cta.getBoundingClientRect()
      cur.cta = d(cur.cta, clamp01((vh - cb.top) / (vh * 0.85)), 0.55)
      cta.style.setProperty("--p", cur.cta.toFixed(4))

      // marquee, slowed (not stopped) under a pointer
      if (!still) {
        cur.speed = damp(cur.speed, tgt.speed, dt, 0.45)
        const half = marquee.scrollWidth / 2
        cur.mq = (cur.mq + dt * 46 * cur.speed) % (half || 1)
        ;(marquee.firstElementChild as HTMLElement).style.transform = "translateX(" + (-cur.mq).toFixed(2) + "px)"
      }

      // nav: a pill once the hero scrolls under it, and a marker under the section in view
      const sy = window.scrollY > 24 || root.getBoundingClientRect().top < -24
      if (sy !== scrolledShown) {
        scrolledShown = sy
        setScrolled(sy)
      }
      let act = ""
      sections.forEach((s, i) => {
        if (!s) return
        const b = s.getBoundingClientRect()
        if (b.top < vh * 0.4 && b.bottom > vh * 0.4) act = NAV[i][0]
      })
      if (act !== activeShown) {
        activeShown = act
        setActive(act)
      }
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      hero.removeEventListener("pointermove", onMove)
      hero.removeEventListener("pointerleave", onLeave)
      marquee.removeEventListener("pointerenter", mqIn)
      marquee.removeEventListener("pointerleave", mqOut)
    }
  }, [])

  // the marker slides under the current link
  useIso(() => {
    const nav = navRef.current
    const mk = markerRef.current
    if (!nav || !mk) return
    const a = nav.querySelector('.bw-links a[data-id="' + active + '"]') as HTMLElement | null
    if (!a) {
      mk.style.opacity = "0"
      return
    }
    const ls = parseFloat(getComputedStyle(a).letterSpacing) || 0
    mk.style.opacity = "1"
    mk.style.width = a.offsetWidth - ls + "px"
    mk.style.transform = "translateX(" + a.offsetLeft + "px)"
  }, [active, fontsOk])

  // reveal blocks as they arrive
  useIso(() => {
    const root = rootRef.current
    if (!root) return
    const els = Array.from(root.querySelectorAll("[data-bw-reveal]"))
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es)
          if (e.isIntersecting) {
            e.target.classList.add("is-in")
            io.unobserve(e.target)
          }
      },
      { rootMargin: "0px 0px -10% 0px" },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  // testimonials advance on their own while in view, never under a pointer or focus
  React.useEffect(() => {
    const root = rootRef.current
    if (!root || reduced()) return
    const sec = root.querySelector("#bw-stories")
    let inView = false
    const io = new IntersectionObserver((es) => (inView = es[0].isIntersecting), { threshold: 0.4 })
    if (sec) io.observe(sec)
    const id = window.setInterval(() => {
      if (inView && !quoteHover.current && !document.hidden) setQuote((q) => (q + 1) % QUOTES.length)
    }, 7000)
    return () => {
      window.clearInterval(id)
      io.disconnect()
    }
  }, [])

  // phone menu: Escape closes, focus moves in and comes back
  React.useEffect(() => {
    if (!menu) return
    const first = menuRef.current?.querySelector("a") as HTMLElement | null
    first?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false)
        menuBtnRef.current?.focus({ preventScroll: true })
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [menu])

  // bento cards: a spotlight and the prop lean towards the pointer
  const onCardMove = React.useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return
    const el = e.currentTarget
    const b = el.getBoundingClientRect()
    el.style.setProperty("--cx", ((e.clientX - b.left) / b.width).toFixed(3))
    el.style.setProperty("--cy", ((e.clientY - b.top) / b.height).toFixed(3))
  }, [])

  // the gauge follows the pointer across its card (and the arrow keys as a slider)
  const [gauge, setGauge] = React.useState(72)
  const onGaugeMove = React.useCallback((e: React.PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    setGauge(Math.round(clamp01((e.clientX - b.left) / b.width) * 100))
  }, [])

  const [queueHot, setQueueHot] = React.useState(false)
  const [sent, setSent] = React.useState(false)

  const go = phase === "go"
  const mail = "mailto:" + email
  const vars = { "--bw-display": DISPLAY, "--bw-sans": SANS, "--bw-mono": MONO, ...style } as React.CSSProperties
  const d = (s: number) => ({ "--d": s + "s" }) as React.CSSProperties

  return (
    <div
      ref={rootRef}
      className={"bw-root" + (className ? " " + className : "")}
      data-phase={phase}
      style={vars}
    >
      <style>{CSS}</style>
      {fontHref && <link rel="stylesheet" href={fontHref} onLoad={onFonts} onError={() => setFontsOk(true)} />}
      {phase === "pre" && <Preloader brand={brand} measure={measure} onDone={onIntroDone} />}

      <header ref={navRef} className={"bw-nav" + (scrolled ? " is-scrolled" : "")}>
        <div className="bw-nav-in">
          <a ref={logoRef} className="bw-logo bw-logo-top" href="#bw-top" aria-label={brand + ", back to top"}>
            <Mark className="bw-mark" />
            <span className="bw-logo-word bw-in" style={d(0.05)}>
              {brand}
            </span>
          </a>
          <nav className="bw-links bw-in" aria-label="Sections" style={d(0.12)}>
            {NAV.map(([id, label]) => (
              <a key={id} href={"#bw-" + id} data-id={id} aria-current={active === id ? "location" : undefined}>
                {label}
              </a>
            ))}
            <span ref={markerRef} className="bw-marker" aria-hidden="true" />
          </nav>
          <a className="bw-btn-line bw-in" href={mail} style={d(0.2)}>
            Book a demo
            <Arrow />
          </a>
          <button
            ref={menuBtnRef}
            type="button"
            className="bw-menu-btn bw-in"
            style={d(0.2)}
            aria-expanded={menu}
            aria-controls="bw-menu"
            onClick={() => setMenu((m) => !m)}
          >
            <span className="bw-vh">Menu</span>
            <span className="bw-burger" aria-hidden="true" />
          </button>
        </div>
        <div
          ref={menuRef}
          id="bw-menu"
          className={"bw-menu" + (menu ? " is-open" : "")}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          {...({ inert: menu ? undefined : "" } as Record<string, string | undefined>)}
        >
          {NAV.map(([id, label]) => (
            <a key={id} href={"#bw-" + id} onClick={() => setMenu(false)}>
              {label}
            </a>
          ))}
          <a href={mail} onClick={() => setMenu(false)}>
            Book a demo
          </a>
        </div>
      </header>

      {/* ---------------------------------------------------------------- hero */}
      <section ref={heroRef} id="bw-top" className="bw-hero bw-field" style={{ minHeight: height, "--bw-hh": typeof height === "number" ? height + "px" : height } as React.CSSProperties} aria-labelledby="bw-h1">
        <div className="bw-hero-char">
          <div className="bw-agent-par">
            <div className="bw-agent-in bw-in" style={d(0.15)}>
              <Pic base={imageBase} name="caricature" eager alt="A support agent in a headset, laughing with her eyes squeezed shut." className="bw-agent" />
            </div>
          </div>
        </div>

        <div className="bw-props bw-props-back" aria-hidden="true">
          <div className="bw-prop bw-prop-c">
            <div className="bw-in bw-drift" style={d(1.7)}>
              <Pic base={imageBase} name="sphere-sm" alt="" className="bw-prop-img" />
            </div>
          </div>
        </div>

        <div className="bw-hero-grid">
          <h1 id="bw-h1" className="bw-h1">
            <span className="bw-line"><span className="bw-in bw-rise" style={d(0.5)}>Every ticket</span></span>
            <span className="bw-line"><span className="bw-in bw-rise" style={d(0.62)}>ends in a</span></span>
            <span className="bw-line"><span className="bw-in bw-rise" style={d(0.74)}>big grin.</span></span>
          </h1>
          <p className="bw-meta bw-hero-idx bw-in" style={d(1.1)}>
            <span>01</span>
            <i aria-hidden="true" />
            <span>Support</span>
            <span>desk</span>
          </p>
          <p className="bw-meta bw-hero-p bw-in" style={d(1.2)}>
            {brand} hears the mood in every message.
            <br />
            The loudest customer gets answered first.
          </p>
          <div className="bw-hero-cta bw-in" style={d(1.4)}>
            <a className="bw-btn-stone bw-hero-btn" href="#bw-pricing">
              Start free trial
              <Arrow />
            </a>
          </div>
          <div className="bw-badge" aria-hidden="true">
            <svg className="bw-badge-ring bw-in" style={d(1.6)} viewBox="0 0 100 100">
              <defs>
                <path id="bw-badge-path" d="M50 50m-38 0a38 38 0 1 1 76 0a38 38 0 1 1 -76 0" />
              </defs>
              <text fontSize="10">
                <textPath href="#bw-badge-path" textLength="232" lengthAdjust="spacing">{brand + " · support desk · "}</textPath>
              </text>
            </svg>
            <svg className="bw-badge-face" viewBox="0 0 100 100">
              <path d={curveD(BADGE_MOUTH)} />
            </svg>
          </div>
        </div>

        <div className="bw-pager bw-meta bw-in" style={d(1.3)} aria-hidden="true">
          <span>01</span>
          <i />
          <span>09</span>
        </div>

        <div className="bw-props" aria-hidden="true">
          <div className="bw-prop bw-prop-a">
            <div className="bw-in bw-drift" style={d(1.8)}>
              <Pic base={imageBase} name="sphere-blur" alt="" className="bw-prop-img" />
            </div>
          </div>
          <div className="bw-prop bw-prop-b">
            <div className="bw-in bw-drift" style={d(1.95)}>
              <Pic base={imageBase} name="ring" alt="" className="bw-prop-img" />
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- clients */}
      <section className="bw-clients bw-paper" aria-label="Teams using it">
        <p className="bw-meta bw-clients-t">Support teams at</p>
        <div ref={marqueeRef} className="bw-marquee">
          <div className="bw-marquee-in">
            {[0, 1].map((k) => (
              <ul key={k} className="bw-marquee-list" aria-hidden={k === 1 ? true : undefined}>
                {CLIENTS.map((c, i) => (
                  <li key={c} className={"bw-client bw-client-" + (i % 3)}>
                    {c}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- tour */}
      <section ref={tourRef} id="bw-tour" className="bw-tour bw-field-d" aria-labelledby="bw-tour-h">
        <div className="bw-tour-stage">
          <div className="bw-tour-copy">
            <h2 id="bw-tour-h" className="bw-h2">
              Hear every mood
            </h2>
            <ol className="bw-steps">
              {SCENES.map((s, i) => (
                <li key={s.key} className={"bw-step" + (scene === i ? " is-on" : "")}>
                  <span className="bw-meta bw-step-n">{s.n}</span>
                  <div>
                    <h3 className="bw-h3">{s.title}</h3>
                    <div className="bw-step-b">
                      <p className="bw-step-p">{s.body}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
            <div className="bw-tour-rail" aria-hidden="true">
              <i />
            </div>
          </div>
          <div className="bw-tour-view">
            <div className="bw-plates">
              {SCENES.map((s, i) => (
                <div key={s.key} className="bw-plate" style={{ zIndex: i + 1 }}>
                  <Pic base={imageBase} name={s.key} alt={s.alt} className="bw-plate-img" />
                </div>
              ))}
            </div>
            <div className="bw-ticket">
              <div className="bw-ticket-head">
                <span className="bw-ticket-face">
                  {SCENES.map((s, i) => (
                    <Pic key={s.face} base={imageBase} name={s.face} alt="" className={"bw-ticket-img" + (scene === i ? " is-on" : "")} />
                  ))}
                </span>
                <span className="bw-meta bw-ticket-who">Client {scene + 4}</span>
                <span className={"bw-chip bw-chip-" + scene}>
                  {SCENES.map((s, i) => (
                    <span key={s.mood} className={scene === i ? "is-on" : undefined}>
                      {s.mood}
                    </span>
                  ))}
                </span>
              </div>
              <p className="bw-ticket-q">
                {SCENES.map((s, i) => (
                  <span key={s.quote} className={scene === i ? "is-on" : undefined}>
                    {s.quote}
                  </span>
                ))}
              </p>
              <div className="bw-ticket-foot">
                <span className="bw-meta">Mood</span>
                <span className="bw-ticket-bar" aria-hidden="true">
                  <i />
                </span>
                <span className="bw-meta bw-ticket-score">23</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- features */}
      <section id="bw-features" className="bw-features bw-paper" aria-labelledby="bw-feat-h">
        <div className="bw-wrap">
          <h2 id="bw-feat-h" className="bw-h2 bw-reveal" data-bw-reveal>
            Everything a kind reply needs
          </h2>
          <div className="bw-bento">
            <article className="bw-card bw-card-gauge bw-reveal" data-bw-reveal style={d(0)} onPointerMove={(e) => (onCardMove(e), e.pointerType === "mouse" && onGaugeMove(e))}>
              <div className="bw-card-copy">
                <h3 className="bw-h3">Mood on every ticket</h3>
                <p>A live dial from fuming to delighted, on every message, in every channel.</p>
              </div>
              <div
                className="bw-gauge"
                role="slider"
                tabIndex={0}
                aria-label="Mood"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={gauge}
                aria-valuetext={gauge + " of 100, " + (gauge < 35 ? "frustrated" : gauge < 70 ? "neutral" : "delighted")}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight" || e.key === "ArrowUp") (e.preventDefault(), setGauge((g) => Math.min(100, g + 5)))
                  if (e.key === "ArrowLeft" || e.key === "ArrowDown") (e.preventDefault(), setGauge((g) => Math.max(0, g - 5)))
                }}
                style={{ "--g": gauge / 100 } as React.CSSProperties}
              >
                <svg viewBox="0 0 240 132" aria-hidden="true">
                  <path className="bw-gauge-track" d="M20 120A100 100 0 0 1 220 120" pathLength={1} />
                  <path className="bw-gauge-fill" d="M20 120A100 100 0 0 1 220 120" pathLength={1} />
                  <g className="bw-gauge-needle">
                    <line x1="120" y1="120" x2="44" y2="120" />
                    <circle cx="120" cy="120" r="7" />
                  </g>
                </svg>
                <span className="bw-gauge-n">{gauge}</span>
              </div>
            </article>

            <article className="bw-card bw-card-queue bw-reveal" data-bw-reveal style={d(0.08)} onPointerMove={onCardMove} onPointerEnter={() => setQueueHot(true)} onPointerLeave={() => setQueueHot(false)} onFocus={() => setQueueHot(true)} onBlur={() => setQueueHot(false)}>
              <div className="bw-card-copy">
                <h3 className="bw-h3">Who to delight next</h3>
                <p>The queue sorts itself by how close each customer is to leaving.</p>
              </div>
              <ul className={"bw-queue" + (queueHot ? " is-hot" : "")} aria-label="Queue, most urgent first">
                <li style={{ "--a": 0, "--b": 2 } as React.CSSProperties}>
                  <i className="bw-dot bw-dot-2" /> Refund still pending <span className="bw-meta">61</span>
                </li>
                <li style={{ "--a": 1, "--b": 0 } as React.CSSProperties}>
                  <i className="bw-dot bw-dot-0" /> Charged twice, again <span className="bw-meta">18</span>
                </li>
                <li style={{ "--a": 2, "--b": 1 } as React.CSSProperties}>
                  <i className="bw-dot bw-dot-1" /> Where is my parcel? <span className="bw-meta">34</span>
                </li>
              </ul>
              <button type="button" className="bw-vh" onClick={() => setQueueHot((q) => !q)}>
                Sort the queue by urgency
              </button>
            </article>

            <article className="bw-card bw-card-prop bw-reveal" data-bw-reveal style={d(0.16)} onPointerMove={onCardMove}>
              <div className="bw-card-art" aria-hidden="true">
                <Pic base={imageBase} name="envelope" alt="" className="bw-card-img" />
              </div>
              <div className="bw-card-copy">
                <h3 className="bw-h3">Replies in your voice</h3>
                <p>Drafts learned from your team's best answers, never sent without a person.</p>
              </div>
            </article>

            <article className="bw-card bw-card-prop bw-reveal" data-bw-reveal style={d(0.24)} onPointerMove={onCardMove}>
              <div className="bw-card-art" aria-hidden="true">
                <Pic base={imageBase} name="stopwatch" alt="" className="bw-card-img" />
              </div>
              <div className="bw-card-copy">
                <h3 className="bw-h3">Churn, nine days sooner</h3>
                <p>A quiet alert when a happy account starts to cool, long before the cancel button.</p>
              </div>
            </article>

            <article className="bw-card bw-card-prop bw-card-bell bw-reveal" data-bw-reveal style={d(0.32)} onPointerMove={onCardMove}>
              <div className="bw-card-art" aria-hidden="true">
                <Pic base={imageBase} name="bell" alt="" className={"bw-card-img" + (sent ? " is-rung" : "")} />
              </div>
              <div className="bw-card-copy">
                <h3 className="bw-h3">Share every win</h3>
                <p>Ring the bell and the team sees the thank-you that came in.</p>
                <button type="button" className={"bw-ring-btn" + (sent ? " is-done" : "")} onClick={() => setSent(true)} aria-pressed={sent}>
                  <span className="bw-meta">{sent ? "Rung · 1 thank-you shared" : "Ring the bell"}</span>
                </button>
              </div>
            </article>

          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- how it works */}
      <section ref={howRef} id="bw-how" className="bw-how bw-field-d" aria-labelledby="bw-how-h">
        <div className="bw-wrap">
          <h2 id="bw-how-h" className="bw-h2 bw-reveal" data-bw-reveal>
            Live in an afternoon
          </h2>
          <div className="bw-how-track">
            <svg className="bw-how-svg" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden="true">
              <path className="bw-how-ghost" d="M20 150C220 150 260 50 420 50S640 160 800 160 1020 60 1180 60" />
              <path className="bw-how-path" d="M20 150C220 150 260 50 420 50S640 160 800 160 1020 60 1180 60" />
            </svg>
            <div className="bw-stone" aria-hidden="true">
              <Pic base={imageBase} name="sphere-sm" alt="" className="bw-stone-img" />
            </div>
          </div>
          <ol className="bw-how-steps">
            {[
              ["Connect", "Link your help desk and inboxes. Beamwell reads the last 90 days to learn your customers."],
              ["Tune", "Mark a few replies you love. It learns your tone, your promises and your sign-off."],
              ["Delight", "Mood, urgency and a warm draft on every new ticket, from the first morning."],
            ].map(([t, b], i) => (
              <li key={t} className="bw-how-step">
                <span className="bw-meta bw-step-n">0{i + 1}</span>
                <h3 className="bw-h3">{t}</h3>
                <p>{b}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------------------------------------------------------------- pricing */}
      <section id="bw-pricing" className="bw-pricing bw-paper" aria-labelledby="bw-price-h">
        <div className="bw-wrap">
          <div className="bw-price-head">
            <h2 id="bw-price-h" className="bw-h2 bw-reveal" data-bw-reveal>
              Simple plans, happier queues
            </h2>
            <div className="bw-toggle" role="group" aria-label="Billing">
              <span className="bw-toggle-thumb" style={{ transform: "translateX(" + (yearly ? 100 : 0) + "%)" }} aria-hidden="true" />
              <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>
                Monthly
              </button>
              <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}>
                Yearly · save 20%
              </button>
            </div>
          </div>
          <div className="bw-plans">
            {PLANS.map((p, i) => (
              <article key={p.name} className={"bw-plan bw-reveal" + (p.pick ? " is-pick" : "")} data-bw-reveal style={d(i * 0.09)}>
                <h3 className="bw-h3">{p.name}</h3>
                {p.m ? (
                  <p className="bw-price">
                    <span className="bw-price-cur">$</span>
                    <Price value={yearly ? p.y : p.m} live={false} />
                    <span className="bw-vh">{"$" + (yearly ? p.y : p.m)}</span>
                    <span className="bw-meta bw-price-note">{p.note}</span>
                  </p>
                ) : (
                  <p className="bw-price">
                    <span className="bw-price-word">Custom</span>
                    <span className="bw-meta bw-price-note">{p.note}</span>
                  </p>
                )}
                <ul className="bw-plan-list">
                  {p.items.map((it) => (
                    <li key={it}>{it}</li>
                  ))}
                </ul>
                <a className={p.pick ? "bw-btn-stone" : "bw-btn-line bw-btn-ink"} href={p.m ? "#bw-top" : mail}>
                  {p.cta}
                  <Arrow />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- stories */}
      <section
        id="bw-stories"
        className="bw-stories bw-field-d"
        aria-labelledby="bw-stories-h"
        onPointerEnter={() => (quoteHover.current = true)}
        onPointerLeave={() => (quoteHover.current = false)}
        onFocus={() => (quoteHover.current = true)}
        onBlur={() => (quoteHover.current = false)}
      >
        <div className="bw-wrap bw-stories-in">
          <h2 id="bw-stories-h" className="bw-vh">
            What teams say
          </h2>
          <div className="bw-arch" aria-hidden="true">
            {QUOTES.map((q, i) => (
              <Pic key={q.face} base={imageBase} name={q.face} alt="" className={"bw-arch-img" + (quote === i ? " is-on" : "")} />
            ))}
          </div>
          <div className="bw-quote-box">
            {QUOTES.map((q, i) => (
              <figure key={q.org} className={"bw-quote" + (quote === i ? " is-on" : "")} aria-hidden={quote === i ? undefined : true}>
                <blockquote className="bw-quote-t">
                  {q.quote.split(" ").map((w, k) => (
                    <React.Fragment key={k}>
                      <span style={{ "--k": k } as React.CSSProperties}>{w}</span>{" "}
                    </React.Fragment>
                  ))}
                </blockquote>
                <figcaption className="bw-meta">
                  {q.who} · {q.org}
                </figcaption>
              </figure>
            ))}
            <div className="bw-quote-nav">
              {QUOTES.map((q, i) => (
                <button key={q.org} type="button" className="bw-qdot" aria-label={"Story " + (i + 1) + ", " + q.org} aria-pressed={quote === i} onClick={() => setQuote(i)}>
                  <i />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- faq */}
      <section id="bw-faq" className="bw-faq bw-paper" aria-labelledby="bw-faq-h">
        <div className="bw-wrap bw-faq-in">
          <div className="bw-faq-side">
            <h2 id="bw-faq-h" className="bw-h2 bw-reveal" data-bw-reveal>
              Questions, answered
            </h2>
            <div className="bw-faq-art bw-reveal" data-bw-reveal aria-hidden="true">
              <Pic base={imageBase} name="agent-calm" alt="" className="bw-faq-img" />
            </div>
            <p className="bw-faq-more">
              Still wondering? <a href={mail}>Write to us</a> and a person answers within the day.
            </p>
          </div>
          <div className="bw-acc">
            {FAQS.map(([q, a], i) => (
              <div key={q} className={"bw-acc-item" + (faq === i ? " is-open" : "")}>
                <h3 className="bw-acc-h">
                  <button type="button" id={"bw-q" + i} aria-expanded={faq === i} aria-controls={"bw-a" + i} onClick={() => setFaq((f) => (f === i ? -1 : i))}>
                    <span>{q}</span>
                    <span className="bw-plus" aria-hidden="true" />
                  </button>
                </h3>
                <div id={"bw-a" + i} role="region" aria-labelledby={"bw-q" + i} className="bw-acc-a" {...({ inert: faq === i ? undefined : "" } as Record<string, string | undefined>)}>
                  <div>
                    <p>{a}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- closing */}
      <section ref={ctaRef} className="bw-cta bw-field" aria-labelledby="bw-cta-h">
        <div className="bw-cta-in">
          <h2 id="bw-cta-h" className="bw-cta-h">
            <span className="bw-cta-l1">Make every</span>
            <span className="bw-cta-l2">reply land.</span>
          </h2>
          <p className="bw-cta-p">Fourteen days on your real inbox. Bring your grumpiest ticket.</p>
          <a className="bw-btn-stone" href="#bw-pricing">
            Start free trial
            <Arrow />
          </a>
        </div>
        <svg className="bw-cta-arc" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
          <path d="M-40 40C300 300 900 300 1240 40" />
        </svg>
      </section>

      <footer className="bw-foot">
        <div className="bw-wrap bw-foot-in">
          <div className="bw-foot-brand">
            <a className="bw-logo" href="#bw-top">
              <Mark className="bw-mark is-static" />
              <span className="bw-logo-word">{brand}</span>
            </a>
            <p>Customer mood, read kindly.</p>
          </div>
          <nav className="bw-foot-cols" aria-label="Footer">
            <div>
              <p className="bw-meta">Product</p>
              <a href="#bw-tour">Tour</a>
              <a href="#bw-features">Features</a>
              <a href="#bw-pricing">Pricing</a>
            </div>
            <div>
              <p className="bw-meta">Company</p>
              <a href="#bw-stories">Stories</a>
              <a href="#bw-faq">FAQ</a>
              <a href={mail}>Contact</a>
            </div>
            <div>
              <p className="bw-meta">Legal</p>
              <a href="#bw-faq">Privacy</a>
              <a href="#bw-faq">Terms</a>
            </div>
          </nav>
        </div>
        <div className="bw-wrap bw-foot-bar bw-meta">
          <span>© 2026 {brand}</span>
          <span>Template by Kedhareswer</span>
          <a href="#bw-top">Back to top ↑</a>
        </div>
      </footer>
    </div>
  )
}

/* ---------------------------------------------------------------------------------------------------- */

const CSS =
  /* palette: light is the warm studio; dark deepens it to espresso */
  ".bw-root{--bw-f-a:#7f6d59;--bw-f-b:#8b7764;--bw-f-c:#675748;--bw-glow:rgba(234,218,202,.92);--bw-d-a:#5d4d3f;--bw-d-b:#4a3d32;" +
  "--bw-floor-a:#a08a75;--bw-floor-b:#8b7764;--bw-shade:#2f231f;--bw-ivory:#fdf0e0;--bw-cream:#f5e9db;--bw-paper:#f1e7da;--bw-card:#faf3ea;" +
  "--bw-ink:#2f231f;--bw-soft:#6b5a4b;--bw-line:rgba(47,35,31,.14);--bw-ivory-soft:rgba(253,240,224,.74);--bw-ivory-line:rgba(253,240,224,.22);" +
  "--bw-stone-a:#ecd4b7;--bw-stone-b:#c6a27c;--bw-stone-c:#83674a;--bw-stone-ink:#3a2a1f;--bw-brass:#c9a06a;--bw-red:#a8553f;--bw-amber:#c08b45;--bw-sage:#8e9a6a;" +
  "--bw-ease:cubic-bezier(.23,1,.32,1);--bw-io:cubic-bezier(.77,0,.175,1);" +
  "--bw-f1:12px;--bw-f2:17px;--bw-f3:clamp(22px,1.9vw,30px);--bw-f4:clamp(44px,6vw,92px);--bw-f5:clamp(52px,7.6vw,110px);" +
  "--bw-gut:clamp(26px,6.2vw,120px);--bw-px:max(var(--bw-gut),calc((100% - 1440px) / 2 + var(--bw-gut)));" +
  "position:relative;box-sizing:border-box;width:100%;background:var(--bw-paper);color:var(--bw-ink);font-family:var(--bw-sans);font-size:var(--bw-f2);line-height:1.55;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}" +
  ".bw-root *,.bw-root *::before,.bw-root *::after{box-sizing:border-box}" +
  ".bw-root :where(h1,h2,h3,p,ul,ol,li,figure,blockquote){margin:0;padding:0}" +
  ".bw-root :where(ul,ol){list-style:none}" +
  ".bw-root :where(a,button){font:inherit;color:inherit;text-decoration:none;background:none;border:0;padding:0;cursor:pointer}" +
  ".bw-root :where(a,button,[tabindex]):focus-visible{outline:2px solid var(--bw-brass);outline-offset:3px;border-radius:6px}" +
  ".bw-root img{display:block;max-width:none}" +
  ".bw-vh{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
  ".bw-meta{font-family:var(--bw-mono);font-size:var(--bw-f1);letter-spacing:.16em;text-transform:uppercase;line-height:1.5}" +
  ".bw-wrap{width:100%;padding:0 var(--bw-px)}" +
  ".bw-h2{font-family:var(--bw-display);font-stretch:62.5%;font-weight:400;font-size:var(--bw-f4);line-height:.9;letter-spacing:-.005em;text-transform:uppercase;text-wrap:balance;max-width:16ch}" +
  ".bw-h3{font-family:var(--bw-display);font-stretch:75%;font-weight:500;font-size:var(--bw-f3);line-height:1.05}" +
  /* the field: the hero's studio light; the loader draws the same class, sized to the hero */
  ".bw-field{background:radial-gradient(52% 62% at 66% 36%,var(--bw-glow),rgba(234,218,202,0) 100%),linear-gradient(180deg,var(--bw-f-a) 0%,var(--bw-f-b) 40%,var(--bw-f-c) 100%);color:var(--bw-ivory)}" +
  ".bw-field-d{background:radial-gradient(70% 60% at 70% 20%,rgba(234,218,202,.16),rgba(234,218,202,0) 100%),linear-gradient(180deg,var(--bw-d-a),var(--bw-d-b));color:var(--bw-ivory)}" +
  ".bw-paper{background:var(--bw-paper);color:var(--bw-ink)}" +
  /* buttons */
  ".bw-btn-stone{position:relative;display:inline-flex;align-items:center;gap:14px;height:60px;padding:0 26px 0 30px;border-radius:999px;color:var(--bw-stone-ink);font-family:var(--bw-display);font-stretch:75%;font-weight:500;font-size:var(--bw-f3);line-height:1;white-space:nowrap;" +
  "background:radial-gradient(120% 140% at 18% 10%,rgba(255,255,255,.45),rgba(255,255,255,0) 46%),linear-gradient(100deg,var(--bw-stone-a) 0%,var(--bw-stone-b) 58%,var(--bw-stone-c) 100%);" +
  "box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 -2px 6px rgba(58,42,31,.28),0 14px 30px -14px rgba(47,35,31,.65);transition:transform 160ms var(--bw-ease),box-shadow 300ms var(--bw-ease)}" +
  ".bw-btn-stone::after{content:\"\";position:absolute;inset:0;border-radius:inherit;opacity:.35;mix-blend-mode:multiply;pointer-events:none;" +
  "background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .45 0 0 0 0 .33 0 0 0 0 .22 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")}" +
  ".bw-btn-stone:active{transform:scale(.97)}" +
  ".bw-arrow{flex:none;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;transition:transform 240ms var(--bw-ease)}" +
  ".bw-btn-line{display:inline-flex;align-items:center;gap:10px;height:42px;padding:0 16px 0 20px;border-radius:999px;border:1px solid var(--bw-ivory-line);color:var(--bw-ivory);font-family:var(--bw-mono);font-size:var(--bw-f1);letter-spacing:.16em;text-transform:uppercase;white-space:nowrap;transition:background-color 240ms ease,border-color 240ms ease,transform 160ms var(--bw-ease)}" +
  ".bw-btn-line .bw-arrow{width:16px;height:16px}" +
  ".bw-btn-line:active{transform:scale(.97)}" +
  ".bw-btn-ink{color:var(--bw-ink);border-color:var(--bw-line);height:52px;justify-content:center}" +
  /* nav */
  ".bw-nav{position:sticky;top:0;z-index:30;height:84px;margin-bottom:-84px;padding:14px calc(var(--bw-px) - 18px) 0;pointer-events:none}" +
  ".bw-nav-in{position:relative;display:flex;align-items:center;gap:28px;height:58px;padding:0 18px;border-radius:999px;pointer-events:auto;transition:background-color 420ms var(--bw-ease),box-shadow 420ms var(--bw-ease),backdrop-filter 420ms var(--bw-ease)}" +
  ".bw-nav.is-scrolled .bw-nav-in{background:rgba(47,35,31,.62);-webkit-backdrop-filter:blur(14px) saturate(1.2);backdrop-filter:blur(14px) saturate(1.2);box-shadow:0 10px 30px -18px rgba(0,0,0,.6)}" +
  ".bw-logo{display:inline-flex;align-items:center;gap:10px;color:var(--bw-ivory)}" +
  ".bw-mark{width:32px;height:32px;flex:none;overflow:visible}" +
  ".bw-mark-ring{fill:none;stroke:var(--bw-ivory);stroke-width:1.5}" +
  ".bw-mark-mouth{fill:none;stroke:var(--bw-ivory);stroke-width:1.5;stroke-linecap:round;stroke-dasharray:1 2;stroke-dashoffset:1.05;transition:stroke-dashoffset 700ms var(--bw-ease) .1s}" +
  ".bw-root[data-phase=go] .bw-mark-mouth,.bw-mark.is-static .bw-mark-mouth{stroke-dashoffset:0}" +
  ".bw-logo-word{font-family:var(--bw-display);font-stretch:75%;font-weight:500;font-size:var(--bw-f3);line-height:1;letter-spacing:.01em}" +
  ".bw-links{position:relative;display:flex;gap:26px;margin-left:auto;color:var(--bw-ivory)}" +
  ".bw-links a{font-family:var(--bw-mono);font-size:var(--bw-f1);letter-spacing:.18em;text-transform:uppercase;padding:8px 0;opacity:.82;transition:opacity 200ms ease}" +
  ".bw-links a[aria-current]{opacity:1}" +
  ".bw-marker{position:absolute;left:0;bottom:2px;height:1px;background:var(--bw-brass);opacity:0;transition:transform 500ms var(--bw-io),width 500ms var(--bw-io),opacity 300ms ease}" +
  ".bw-menu-btn{display:none;position:relative;width:46px;height:46px;border-radius:999px;border:1px solid var(--bw-ivory-line);margin-left:auto;color:var(--bw-ivory)}" +
  ".bw-burger,.bw-burger::before{position:absolute;left:14px;right:14px;height:1.5px;background:currentColor;transition:transform 300ms var(--bw-ease)}" +
  ".bw-burger{top:19px}.bw-burger::before{content:\"\";left:0;right:0;top:7px}" +
  ".bw-menu-btn[aria-expanded=true] .bw-burger{transform:translateY(3.5px) rotate(45deg)}" +
  ".bw-menu-btn[aria-expanded=true] .bw-burger::before{transform:translateY(-7px) rotate(-90deg)}" +
  ".bw-menu{position:absolute;left:12px;right:12px;top:80px;display:grid;gap:4px;padding:14px;border-radius:26px;background:rgba(47,35,31,.94);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);pointer-events:auto;opacity:0;transform:translateY(-8px) scale(.98);transform-origin:top right;visibility:hidden;transition:opacity 220ms var(--bw-ease),transform 260ms var(--bw-ease),visibility 0s linear 260ms}" +
  ".bw-menu.is-open{opacity:1;transform:none;visibility:visible;transition:opacity 220ms var(--bw-ease),transform 260ms var(--bw-ease),visibility 0s}" +
  ".bw-menu a{display:block;padding:14px 16px;border-radius:16px;color:var(--bw-ivory);font-family:var(--bw-display);font-stretch:75%;font-size:var(--bw-f3);line-height:1.1}" +
  /* build-in: everything that isn't the hero's first frame waits for the loader */
  ".bw-in{opacity:0;translate:0 18px;transition:opacity 700ms var(--bw-ease) var(--d,0s),translate 900ms var(--bw-ease) var(--d,0s)}" +
  ".bw-root[data-phase=go] .bw-in{opacity:1;translate:0 0}" +
  ".bw-line{display:block;overflow:hidden;white-space:nowrap;padding:.26em .04em .2em;margin:-.26em -.04em -.2em}" +
  ".bw-rise{display:inline-block;translate:0 130%;opacity:1}" +
  ".bw-root[data-phase=go] .bw-rise{translate:0 0}" +
  ".bw-reveal{opacity:0;translate:0 22px;transition:opacity 800ms var(--bw-ease) var(--d,0s),translate 900ms var(--bw-ease) var(--d,0s)}" +
  ".bw-reveal.is-in{opacity:1;translate:0 0}" +
  /* hero */
  ".bw-hero{position:relative;display:grid;overflow:hidden;isolation:isolate;--mx:0;--my:0;--bw-hh:100svh}" +
  ".bw-hero-char{position:absolute;left:calc(var(--bw-px) + (100% - 2 * var(--bw-px)) * .575);bottom:0;z-index:2;width:min(calc((100% - 2 * var(--bw-px)) * .39),calc((var(--bw-hh) - 128px) / 1.503));pointer-events:none}" +
  ".bw-agent-par{transform:translate(calc(var(--mx) * 10px),calc(var(--my) * 6px)) rotate(calc(var(--mx) * 1.2deg));transform-origin:50% 100%}" +
  ".bw-agent-in.bw-in{translate:0 60px;transition:opacity 900ms var(--bw-ease) var(--d,0s),translate 1200ms var(--bw-ease) var(--d,0s)}" +
  ".bw-root[data-phase=go] .bw-agent-in.bw-in{translate:0 0}" +
  ".bw-agent{display:block;width:100%;height:auto;aspect-ratio:900/1353;filter:drop-shadow(-18px 24px 30px rgba(47,35,31,.32))}" +
  ".bw-hero-grid{position:relative;z-index:3;display:grid;grid-template-columns:clamp(64px,7vw,100px) minmax(0,1fr);grid-template-rows:1fr auto auto auto 1fr;column-gap:0;padding:112px var(--bw-px) 56px;min-height:inherit;pointer-events:none}" +
  ".bw-hero-grid>*{pointer-events:auto}" +
  ".bw-h1{grid-column:2;grid-row:2;justify-self:start;font-family:var(--bw-display);font-stretch:62.5%;font-weight:400;font-size:var(--bw-f5);line-height:.86;letter-spacing:-.005em;text-transform:uppercase;color:var(--bw-ivory);text-shadow:0 2px 30px rgba(47,35,31,.16)}" +
  ".bw-hero-idx{grid-column:1;grid-row:2;align-self:start;display:flex;flex-direction:column;gap:4px;padding-top:.6em;color:var(--bw-ivory-soft);font-size:var(--bw-f1)}" +
  ".bw-hero-idx i{display:block;width:22px;height:1px;margin:4px 0 6px;background:var(--bw-ivory-line)}" +
  ".bw-hero-p{grid-column:2;grid-row:3;margin-top:clamp(18px,2.4vw,32px);color:var(--bw-ivory-soft);line-height:1.7}" +
  ".bw-hero-cta{grid-column:2;grid-row:4;margin-top:clamp(20px,2.4vw,34px)}" +
  ".bw-hero-btn{min-width:clamp(250px,21vw,330px);justify-content:space-between}" +
  ".bw-badge{grid-column:1;grid-row:4;align-self:center;position:relative;width:clamp(58px,5.6vw,88px);aspect-ratio:1}" +
  ".bw-badge svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}" +
  ".bw-badge-ring text{font-family:var(--bw-mono);letter-spacing:0;text-transform:uppercase;fill:var(--bw-ivory-soft)}" +
  ".bw-root[data-phase=go] .bw-badge-ring{animation:bw-spin 26s linear infinite}" +
  "@keyframes bw-spin{to{rotate:360deg}}" +
  ".bw-badge-face path{fill:none;stroke:var(--bw-ivory);stroke-width:3.2;stroke-linecap:round}" +
  ".bw-pager{position:absolute;z-index:3;right:calc(var(--bw-px) / 2);top:50%;transform:translate(50%,-50%);display:flex;flex-direction:column;align-items:center;gap:8px;color:var(--bw-ivory-soft)}" +
  ".bw-pager i{display:block;width:1px;height:46px;background:var(--bw-ivory-line)}" +
  ".bw-props{position:absolute;inset:0;z-index:4;pointer-events:none}" +
  ".bw-props-back{z-index:1}" +
  ".bw-prop{position:absolute}" +
  ".bw-prop-a{left:calc(var(--bw-px) + (100% - 2 * var(--bw-px)) * .35);bottom:-13%;width:clamp(150px,17vw,300px);transform:translate(calc(var(--mx) * -26px),calc(var(--my) * -14px))}" +
  ".bw-prop-b{right:-2%;bottom:-6%;width:clamp(110px,13vw,230px);transform:translate(calc(var(--mx) * -16px),calc(var(--my) * -8px)) rotate(-14deg)}" +
  ".bw-prop-c{left:-3.4%;top:46%;width:clamp(56px,7vw,124px);filter:blur(1.5px);transform:translate(calc(var(--mx) * 12px),calc(var(--my) * 8px))}" +
  ".bw-prop-img{display:block;width:100%;height:auto}" +
  ".bw-drift.bw-in{translate:0 40px}" +
  /* clients */
  ".bw-clients{padding:40px 0 44px;display:grid;gap:18px;justify-items:center;border-bottom:1px solid var(--bw-line)}" +
  ".bw-clients-t{color:var(--bw-soft)}" +
  ".bw-marquee{width:100%;overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)}" +
  ".bw-marquee-in{display:flex;width:max-content;will-change:transform}" +
  ".bw-marquee-list{display:flex;align-items:center;gap:72px;padding-right:72px}" +
  ".bw-client{white-space:nowrap;color:var(--bw-soft);font-size:var(--bw-f3);line-height:1.2;transition:color 300ms ease}" +
  ".bw-client-0{font-family:var(--bw-display);font-stretch:62.5%;text-transform:uppercase;letter-spacing:.04em}" +
  ".bw-client-1{font-family:var(--bw-display);font-style:italic;font-stretch:87.5%}" +
  ".bw-client-2{font-family:var(--bw-sans);font-weight:600;letter-spacing:-.02em}" +
  /* tour */
  ".bw-tour{position:relative;height:calc(min(100svh,900px) * 3.2)}" +
  ".bw-tour-stage{position:sticky;top:0;height:min(100svh,900px);display:grid;grid-template-columns:minmax(0,.86fr) minmax(0,1.14fr);gap:clamp(28px,5vw,88px);align-items:center;padding:96px var(--bw-px) 48px}" +
  ".bw-tour-copy{position:relative;display:grid;gap:34px}" +
  ".bw-steps{display:grid;gap:18px}" +
  ".bw-step{display:grid;grid-template-columns:40px 1fr;gap:12px;opacity:calc(.4 + var(--on,0) * .6);transition:opacity 500ms ease}" +
  ".bw-step-n{color:var(--bw-brass);padding-top:6px}" +
  ".bw-step-b{display:grid;grid-template-rows:0fr;transition:grid-template-rows 600ms var(--bw-io)}" +
  ".bw-step.is-on .bw-step-b{grid-template-rows:1fr}" +
  ".bw-step-b>p{overflow:hidden;min-height:0}" +
  ".bw-step-p{padding-top:8px;color:var(--bw-ivory-soft);max-width:40ch;opacity:0;transition:opacity 300ms ease}" +
  ".bw-step.is-on .bw-step-p{opacity:1;transition:opacity 500ms ease 200ms}" +
  ".bw-tour-rail{position:absolute;left:calc(var(--bw-px) * -.5);top:calc(var(--bw-f4) * 2);bottom:0;width:1px;background:var(--bw-ivory-line)}" +
  ".bw-tour-rail i{position:absolute;inset:0;background:var(--bw-brass);transform-origin:top;transform:scaleY(var(--p,0))}" +
  ".bw-tour-view{position:relative;align-self:center}" +
  ".bw-plates{position:relative;aspect-ratio:3/2;border-radius:28px;overflow:hidden;box-shadow:0 40px 80px -40px rgba(0,0,0,.6)}" +
  ".bw-plate{position:absolute;inset:0}" +
  ".bw-plate:not(:first-child){clip-path:inset(100% 0 0 0 round 28px)}" +
  ".bw-plate-img{width:100%;height:100%;object-fit:cover;transform:scale(calc(1.08 - var(--w,1) * .08));transform-origin:50% 100%}" +
  ".bw-ticket{position:absolute;z-index:5;left:clamp(-40px,-3vw,-12px);bottom:clamp(-36px,-3vw,-14px);width:min(360px,74%);padding:16px 18px 14px;border-radius:20px;background:var(--bw-card);color:var(--bw-ink);box-shadow:0 30px 60px -28px rgba(0,0,0,.55),0 0 0 1px rgba(47,35,31,.06)}" +
  ".bw-ticket-head{display:grid;grid-template-columns:36px 1fr auto;align-items:center;gap:10px}" +
  ".bw-ticket-face{position:relative;width:36px;height:36px;border-radius:50%;overflow:hidden;background:var(--bw-f-b)}" +
  ".bw-ticket-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 20%;opacity:0;transition:opacity 400ms ease}" +
  ".bw-ticket-img.is-on{opacity:1}" +
  ".bw-ticket-who{color:var(--bw-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
  ".bw-chip{display:grid;padding:4px 10px;border-radius:999px;font-family:var(--bw-mono);font-size:var(--bw-f1);letter-spacing:.08em;color:#fff;transition:background-color 500ms ease}" +
  ".bw-chip>span{grid-area:1/1;opacity:0;translate:0 6px;transition:opacity 260ms ease,translate 360ms var(--bw-ease)}" +
  ".bw-chip>span.is-on{opacity:1;translate:0 0;transition-delay:180ms}" +
  ".bw-chip-0{background:var(--bw-red)}.bw-chip-1{background:var(--bw-amber)}.bw-chip-2{background:var(--bw-sage)}" +
  ".bw-ticket-q{display:grid;margin:12px 0 12px;min-height:3.1em}" +
  ".bw-ticket-q>span{grid-area:1/1;opacity:0;translate:0 8px;transition:opacity 240ms ease,translate 360ms var(--bw-ease)}" +
  ".bw-ticket-q>span.is-on{opacity:1;translate:0 0;transition-delay:200ms}" +
  ".bw-ticket-foot{display:grid;grid-template-columns:auto 1fr 3ch;align-items:center;gap:12px;color:var(--bw-soft)}" +
  ".bw-ticket-bar{height:6px;border-radius:9px;background:var(--bw-line);overflow:hidden}" +
  ".bw-ticket-bar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,var(--bw-red),var(--bw-amber),var(--bw-sage));transform-origin:left;transform:scaleX(.23)}" +
  ".bw-ticket-score{text-align:right;color:var(--bw-ink)}" +
  /* features */
  ".bw-features{padding:clamp(88px,11vw,160px) 0}" +
  ".bw-bento{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:18px;margin-top:clamp(40px,5vw,72px)}" +
  ".bw-card{--cx:.5;--cy:.3;position:relative;display:flex;flex-direction:column;gap:18px;min-height:300px;padding:28px;border-radius:28px;background:var(--bw-card);border:1px solid var(--bw-line);overflow:hidden;isolation:isolate}" +
  ".bw-card::before{content:\"\";position:absolute;inset:0;z-index:-1;opacity:0;background:radial-gradient(420px circle at calc(var(--cx) * 100%) calc(var(--cy) * 100%),rgba(201,160,106,.22),transparent 60%);transition:opacity 400ms ease}" +
  ".bw-card p{color:var(--bw-soft);max-width:34ch;margin-top:8px}" +
  ".bw-card-gauge{grid-column:span 4;flex-direction:row;align-items:center;justify-content:space-between}" +
  ".bw-card-queue{grid-column:span 2}" +
  ".bw-card-prop{grid-column:span 2}" +
  ".bw-card-copy{position:relative;z-index:1}" +
  ".bw-gauge{position:relative;flex:none;width:min(46%,340px);border-radius:16px}" +
  ".bw-gauge svg{display:block;width:100%;height:auto;overflow:visible}" +
  ".bw-gauge-track,.bw-gauge-fill{fill:none;stroke-width:14;stroke-linecap:round}" +
  ".bw-gauge-track{stroke:var(--bw-line)}" +
  ".bw-gauge-fill{stroke:var(--bw-brass);stroke-dasharray:1 1;stroke-dashoffset:calc(1 - var(--g));transition:stroke-dashoffset 600ms var(--bw-ease)}" +
  ".bw-gauge-needle{transform-origin:120px 120px;transform:rotate(calc(var(--g) * 180deg));transition:transform 700ms var(--bw-ease)}" +
  ".bw-gauge-needle line{stroke:var(--bw-ink);stroke-width:3;stroke-linecap:round}" +
  ".bw-gauge-needle circle{fill:var(--bw-ink)}" +
  ".bw-gauge-n{display:block;margin-top:6px;text-align:center;font-family:var(--bw-display);font-stretch:62.5%;font-size:var(--bw-f4);line-height:1;color:var(--bw-ink)}" +
  ".bw-queue{position:relative;display:grid;margin-top:auto;height:156px}" +
  ".bw-queue li{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;height:46px;padding:0 14px;border-radius:14px;background:var(--bw-paper);border:1px solid var(--bw-line);transform:translateY(calc(var(--a) * 54px));transition:transform 650ms var(--bw-io)}" +
  ".bw-queue li:nth-child(2){transition-delay:40ms}.bw-queue li:nth-child(3){transition-delay:80ms}" +
  ".bw-queue.is-hot li{transform:translateY(calc(var(--b) * 54px))}" +
  ".bw-queue .bw-meta{margin-left:auto;color:var(--bw-soft)}" +
  ".bw-dot{width:8px;height:8px;border-radius:50%;flex:none}" +
  ".bw-dot-0{background:var(--bw-red)}.bw-dot-1{background:var(--bw-amber)}.bw-dot-2{background:var(--bw-sage)}" +
  ".bw-card-art{position:relative;height:150px;display:grid;place-items:center}" +
  ".bw-card-img{width:auto;height:100%;max-height:150px;object-fit:contain;filter:drop-shadow(0 16px 14px rgba(47,35,31,.28));transform:translate(calc((var(--cx) - .5) * 14px),calc((var(--cy) - .5) * 10px)) rotate(calc((var(--cx) - .5) * 6deg));transition:transform 600ms var(--bw-ease)}" +
  ".bw-card-img.is-rung{animation:bw-ring 700ms var(--bw-ease) 1}" +
  "@keyframes bw-ring{0%{rotate:0deg}20%{rotate:-9deg}45%{rotate:7deg}70%{rotate:-3deg}100%{rotate:0deg}}" +
  ".bw-ring-btn{margin-top:14px;display:inline-flex;height:38px;align-items:center;padding:0 14px;border-radius:999px;border:1px solid var(--bw-line);color:var(--bw-ink);transition:background-color 300ms ease,transform 160ms var(--bw-ease)}" +
  ".bw-ring-btn:active{transform:scale(.97)}" +
  ".bw-ring-btn.is-done{background:var(--bw-ink);color:var(--bw-paper)}" +
  /* how it works */
  ".bw-how{padding:clamp(88px,11vw,160px) 0}" +
  ".bw-how-track{position:relative;margin-top:clamp(36px,5vw,64px);height:clamp(120px,14vw,200px)}" +
  ".bw-how-svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}" +
  ".bw-how-ghost,.bw-how-path{fill:none;stroke-linecap:round}" +
  ".bw-how-ghost{stroke:var(--bw-ivory-line);stroke-width:1.5;stroke-dasharray:2 7}" +
  ".bw-how-path{stroke:var(--bw-brass);stroke-width:2;stroke-dasharray:1 99999;stroke-dashoffset:1}" +
  ".bw-stone{position:absolute;left:0;top:0;width:clamp(44px,4.4vw,64px);height:clamp(44px,4.4vw,64px);will-change:transform}" +
  ".bw-stone-img{width:100%;height:100%;filter:drop-shadow(0 10px 8px rgba(0,0,0,.35))}" +
  ".bw-how-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(24px,4vw,64px);margin-top:28px}" +
  ".bw-how-step{opacity:calc(.42 + var(--on,0) * .58);translate:0 calc((1 - var(--on,0)) * 10px);transition:opacity 600ms ease,translate 700ms var(--bw-ease)}" +
  ".bw-how-step .bw-h3{margin-top:10px}" +
  ".bw-how-step p{margin-top:8px;color:var(--bw-ivory-soft);max-width:34ch}" +
  /* pricing */
  ".bw-pricing{padding:clamp(88px,11vw,160px) 0}" +
  ".bw-price-head{display:flex;align-items:flex-end;justify-content:space-between;gap:28px;flex-wrap:wrap}" +
  ".bw-toggle{position:relative;display:grid;grid-template-columns:1fr 1fr;padding:4px;border-radius:999px;border:1px solid var(--bw-line);background:var(--bw-card)}" +
  ".bw-toggle button{position:relative;z-index:1;height:40px;padding:0 18px;font-family:var(--bw-mono);font-size:var(--bw-f1);letter-spacing:.1em;text-transform:uppercase;white-space:nowrap;color:var(--bw-soft);transition:color 300ms ease}" +
  ".bw-toggle button[aria-pressed=true]{color:var(--bw-paper)}" +
  ".bw-toggle-thumb{position:absolute;top:4px;bottom:4px;left:4px;width:calc(50% - 4px);border-radius:999px;background:var(--bw-ink);transition:transform 520ms var(--bw-io)}" +
  ".bw-plans{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin-top:clamp(40px,5vw,64px);align-items:stretch}" +
  ".bw-plan{display:flex;flex-direction:column;gap:22px;padding:30px;border-radius:28px;background:var(--bw-card);border:1px solid var(--bw-line)}" +
  ".bw-plan.is-pick{background:var(--bw-ink);color:var(--bw-cream);border-color:transparent;box-shadow:0 40px 70px -40px rgba(47,35,31,.8)}" +
  ".bw-plan.is-pick .bw-plan-list li,.bw-plan.is-pick .bw-price-note{color:rgba(245,233,219,.7)}" +
  ".bw-price{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 6px;font-family:var(--bw-display);font-stretch:62.5%;font-size:var(--bw-f4);line-height:1}" +
  ".bw-price-cur{font-size:var(--bw-f3);align-self:flex-start;margin-top:.2em}" +
  ".bw-price-note{flex-basis:100%;color:var(--bw-soft);margin-top:8px}" +
  ".bw-price-word{text-transform:uppercase}" +
  ".bw-price-n{display:inline-flex;height:1em;overflow:hidden}" +
  ".bw-roll{display:inline-block;height:1em;overflow:hidden}" +
  ".bw-roll-col{display:flex;flex-direction:column;transition:transform 700ms var(--bw-io) var(--d,0s)}" +
  ".bw-roll-col span{display:block;height:1em;line-height:1}" +
  ".bw-plan-list{display:grid;gap:10px;color:var(--bw-soft);flex:1}" +
  ".bw-plan-list li{position:relative;padding-left:22px}" +
  ".bw-plan-list li::before{content:\"\";position:absolute;left:0;top:.62em;width:10px;height:6px;border-left:1.5px solid var(--bw-brass);border-bottom:1.5px solid var(--bw-brass);transform:translateY(-60%) rotate(-45deg)}" +
  ".bw-plan .bw-btn-stone{justify-content:center;height:52px}" +
  /* stories */
  ".bw-stories{padding:clamp(88px,11vw,150px) 0}" +
  ".bw-stories-in{display:grid;grid-template-columns:minmax(0,.7fr) minmax(0,1.3fr);gap:clamp(32px,6vw,110px);align-items:center}" +
  ".bw-arch{position:relative;aspect-ratio:4/5;border-radius:999px 999px 28px 28px;overflow:hidden;background:radial-gradient(70% 60% at 50% 30%,rgba(234,218,202,.5),rgba(234,218,202,0)),var(--bw-f-b)}" +
  ".bw-arch-img{position:absolute;left:-8%;bottom:-12%;width:116%;height:auto;opacity:0;translate:0 8%;transition:opacity 450ms ease,translate 700ms var(--bw-ease)}" +
  ".bw-arch-img.is-on{opacity:1;translate:0 0;transition-delay:280ms}" +
  ".bw-quote-box{display:grid}" +
  ".bw-quote{grid-area:1/1;display:grid;gap:22px;align-content:center;visibility:hidden;transition:visibility 0s linear 500ms}" +
  ".bw-quote.is-on{visibility:visible;transition:visibility 0s}" +
  ".bw-quote-t{font-family:var(--bw-display);font-stretch:75%;font-weight:400;font-size:var(--bw-f3);line-height:1.3;text-wrap:pretty}" +
  ".bw-quote-t span{display:inline-block;opacity:0;translate:0 .3em;transition:opacity 300ms ease,translate 300ms var(--bw-ease)}" +
  ".bw-quote.is-on .bw-quote-t span{opacity:1;translate:0 0;transition:opacity 500ms ease calc(320ms + var(--k) * 22ms),translate 700ms var(--bw-ease) calc(320ms + var(--k) * 22ms)}" +
  ".bw-quote figcaption{color:var(--bw-ivory-soft);opacity:0;transition:opacity 400ms ease}" +
  ".bw-quote.is-on figcaption{opacity:1;transition-delay:600ms}" +
  ".bw-quote-nav{grid-area:2/1;display:flex;gap:6px;margin-top:30px}" +
  ".bw-qdot{display:grid;place-items:center;width:40px;height:40px;border-radius:50%}" +
  ".bw-qdot i{width:28px;height:2px;border-radius:2px;background:var(--bw-ivory-line);transition:background-color 300ms ease}" +
  ".bw-qdot[aria-pressed=true] i{background:var(--bw-brass)}" +
  /* faq */
  ".bw-faq{padding:clamp(88px,11vw,160px) 0}" +
  ".bw-faq-in{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);gap:clamp(32px,6vw,100px);align-items:start}" +
  ".bw-faq-side{display:grid;gap:26px;position:sticky;top:110px}" +
  ".bw-faq-art{width:min(260px,62%);aspect-ratio:1;border-radius:50%;overflow:hidden;background:radial-gradient(70% 60% at 50% 30%,rgba(234,218,202,.6),rgba(234,218,202,0)),var(--bw-f-b)}" +
  ".bw-faq-img{width:100%;height:auto;margin-top:12%}" +
  ".bw-faq-more{color:var(--bw-soft)}" +
  ".bw-faq-more a{color:var(--bw-ink);border-bottom:1px solid var(--bw-brass)}" +
  ".bw-acc{border-top:1px solid var(--bw-line)}" +
  ".bw-acc-item{border-bottom:1px solid var(--bw-line)}" +
  ".bw-acc-h button{display:flex;align-items:center;justify-content:space-between;gap:20px;width:100%;padding:24px 0;text-align:left;font-family:var(--bw-display);font-stretch:75%;font-weight:500;font-size:var(--bw-f3);line-height:1.15}" +
  ".bw-plus{position:relative;flex:none;width:34px;height:34px;border-radius:50%;border:1px solid var(--bw-line);transition:background-color 300ms ease,transform 500ms var(--bw-io)}" +
  ".bw-plus::before,.bw-plus::after{content:\"\";position:absolute;left:50%;top:50%;width:12px;height:1.5px;margin:-.75px 0 0 -6px;background:currentColor;transition:transform 500ms var(--bw-io)}" +
  ".bw-plus::after{transform:rotate(90deg)}" +
  ".bw-acc-item.is-open .bw-plus{background:var(--bw-ink);color:var(--bw-paper);transform:rotate(180deg)}" +
  ".bw-acc-item.is-open .bw-plus::after{transform:rotate(0deg)}" +
  ".bw-acc-a{display:grid;grid-template-rows:0fr;transition:grid-template-rows 520ms var(--bw-io)}" +
  ".bw-acc-a>div{overflow:hidden}" +
  ".bw-acc-a p{padding:0 56px 26px 0;color:var(--bw-soft);opacity:0;translate:0 -6px;transition:opacity 300ms ease,translate 400ms var(--bw-ease)}" +
  ".bw-acc-item.is-open .bw-acc-a{grid-template-rows:1fr}" +
  ".bw-acc-item.is-open .bw-acc-a p{opacity:1;translate:0 0;transition-delay:160ms}" +
  /* closing */
  ".bw-cta{position:relative;overflow:hidden;padding:clamp(110px,14vw,200px) var(--bw-px) clamp(140px,16vw,240px);text-align:center;--p:0}" +
  ".bw-cta-in{position:relative;z-index:1;display:grid;justify-items:center;gap:26px}" +
  ".bw-cta-h{display:grid;font-family:var(--bw-display);font-stretch:62.5%;font-weight:400;font-size:var(--bw-f5);line-height:.84;text-transform:uppercase}" +
  ".bw-cta-l1{translate:calc((1 - var(--p)) * -6vw) 0;opacity:calc(.2 + var(--p) * .8)}" +
  ".bw-cta-l2{padding-left:.9em;translate:calc((1 - var(--p)) * 6vw) 0;opacity:calc(.2 + var(--p) * .8)}" +
  ".bw-cta-p{max-width:36ch;color:var(--bw-ivory-soft)}" +
  ".bw-cta-arc{position:absolute;left:0;right:0;bottom:0;width:100%;height:clamp(110px,14vw,220px);overflow:visible}" +
  ".bw-cta-arc{clip-path:inset(0 calc((1 - var(--p)) * 50%) 0 calc((1 - var(--p)) * 50%))}" +
  ".bw-cta-arc path{fill:none;stroke:var(--bw-ivory);stroke-width:1.5;vector-effect:non-scaling-stroke}" +
  /* footer */
  ".bw-foot{background:var(--bw-shade);color:var(--bw-cream);padding:72px 0 28px}" +
  ".bw-foot-in{display:flex;justify-content:space-between;gap:48px;flex-wrap:wrap;padding-bottom:56px;border-bottom:1px solid rgba(245,233,219,.14)}" +
  ".bw-foot-brand p{margin-top:14px;color:rgba(245,233,219,.66)}" +
  ".bw-foot-cols{display:flex;gap:clamp(40px,7vw,110px);flex-wrap:wrap}" +
  ".bw-foot-cols div{display:grid;gap:10px;align-content:start}" +
  ".bw-foot-cols .bw-meta{color:rgba(245,233,219,.5);margin-bottom:4px}" +
  ".bw-foot-cols a{color:var(--bw-cream);opacity:.86;transition:opacity 200ms ease}" +
  ".bw-foot-bar{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;padding-top:24px;color:rgba(245,233,219,.56)}" +
  /* the loader: fixed over the page; its field is the hero's field, its skirt covers what lies below the hero */
  ".bw-pre{position:fixed;inset:0;z-index:60;overflow:hidden;color:var(--bw-ivory)}" +
  ".bw-pre-field{position:absolute;left:0;right:0}" +
  ".bw-pre-skirt{position:absolute;left:0;right:0;height:100vh;background:var(--bw-f-c)}" +
  ".bw-pre-svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}" +
  ".bw-pre-ring{fill:none;stroke:var(--bw-ivory);stroke-width:1.5}" +
  ".bw-pre-mouth{fill:none;stroke:var(--bw-ivory);stroke-linecap:round}" +
  ".bw-pre-text{position:absolute;left:0;right:0;top:calc(50% + max(46px,8.5vmin) * .9);display:grid;justify-items:center;gap:10px}" +
  ".bw-pre-word{font-family:var(--bw-display);font-stretch:62.5%;font-weight:400;font-size:var(--bw-f4);line-height:1;text-transform:uppercase;letter-spacing:.02em}" +
  ".bw-pre-count{color:var(--bw-ivory-soft);font-variant-numeric:tabular-nums}" +
  ".bw-skip{position:absolute;right:var(--bw-px);top:24px;height:40px;padding:0 16px;border-radius:999px;border:1px solid var(--bw-ivory-line);color:var(--bw-ivory)}" +
  /* hover only where a mouse can hover */
  "@media (hover:hover) and (pointer:fine){" +
  ".bw-btn-stone:hover{box-shadow:inset 0 1px 0 rgba(255,255,255,.6),inset 0 -2px 6px rgba(58,42,31,.28),0 20px 40px -16px rgba(47,35,31,.75)}" +
  ".bw-btn-stone:hover .bw-arrow,.bw-btn-line:hover .bw-arrow{transform:translateX(4px)}" +
  ".bw-btn-line:hover{background:rgba(253,240,224,.1);border-color:rgba(253,240,224,.5)}" +
  ".bw-btn-ink:hover{background:rgba(47,35,31,.05);border-color:rgba(47,35,31,.4)}" +
  ".bw-links a:hover{opacity:1}" +
  ".bw-card:hover::before{opacity:1}" +
  ".bw-client:hover{color:var(--bw-ink)}" +
  ".bw-foot-cols a:hover{opacity:1}" +
  ".bw-ring-btn:hover{border-color:var(--bw-ink)}" +
  ".bw-qdot:hover i{background:var(--bw-ivory-soft)}" +
  ".bw-acc-h button:hover .bw-plus{border-color:var(--bw-ink)}}" +
  /* layout steps */
  "@media (max-width:1100px){" +
  ".bw-bento{grid-template-columns:repeat(2,minmax(0,1fr))}" +
  ".bw-card-gauge{grid-column:span 2}.bw-card-queue,.bw-card-prop{grid-column:span 1}" +
  ".bw-plans{grid-template-columns:1fr;max-width:560px}}" +
  "@media (max-width:900px){" +
  ".bw-links,.bw-nav .bw-btn-line{display:none}" +
  ".bw-menu-btn{display:block}" +
  ".bw-tour-stage{grid-template-columns:1fr;align-content:center;gap:28px;padding:84px var(--bw-px) 40px}" +
  ".bw-tour-copy{gap:20px}" +
  ".bw-tour-view{width:min(100%,560px);margin-bottom:28px}" +
  ".bw-ticket{left:12px;bottom:-22px;width:min(320px,82%)}" +
  ".bw-ticket-q{display:none}" +
  ".bw-stories-in,.bw-faq-in{grid-template-columns:1fr}" +
  ".bw-arch{width:min(320px,70%)}" +
  ".bw-faq-side{position:relative;top:0}" +
  ".bw-how-steps{grid-template-columns:1fr}}" +
  "@media (max-width:900px){" +
  ".bw-hero-grid{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto 1fr;padding:104px var(--bw-px) calc(min(66vw,360px) * 1.503 - 40px)}" +
  ".bw-h1{grid-column:1;grid-row:1}" +
  ".bw-hero-p{grid-column:1;grid-row:2}" +
  ".bw-hero-cta{grid-column:1;grid-row:3}" +
  ".bw-hero-idx,.bw-pager{display:none}" +
  ".bw-badge{grid-column:1;grid-row:4;align-self:end;justify-self:start;margin-bottom:-12px}" +
  ".bw-hero-char{left:auto;right:-6%;width:min(66vw,360px)}" +
  ".bw-prop-a{left:-10%;bottom:-6%;width:30vw}" +
  ".bw-prop-b,.bw-prop-c{display:none}" +
  ".bw-hero-p br{display:none}" +
  ".bw-hero-p{max-width:34ch}" +
  ".bw-badge{margin-top:22px}" +
  "}" +
  "@media (max-width:720px){" +
  
  ".bw-bento{grid-template-columns:1fr}" +
  ".bw-card-gauge,.bw-card-queue,.bw-card-prop{grid-column:auto}" +
  ".bw-card-gauge{flex-direction:column;align-items:flex-start}" +
  ".bw-gauge{width:100%;max-width:320px}" +
  ".bw-cta-l2{padding-left:0}" +
  ".bw-foot-bar{flex-direction:column}}" +
  /* 21st's short preview frame: nothing under its corner controls */
  "@media (max-height:520px) and (min-width:560px){.bw-nav-in{justify-content:flex-end;gap:20px}.bw-links,.bw-menu-btn{margin-left:0}.bw-tour{height:auto}.bw-tour-stage{position:relative;height:auto;padding-top:88px;padding-bottom:72px}}" +
  "@media (prefers-reduced-motion:reduce){" +
  ".bw-in,.bw-rise,.bw-reveal,.bw-agent-in.bw-in,.bw-drift.bw-in{translate:0 0!important;transition:opacity 400ms ease!important}" +
  ".bw-agent-par,.bw-prop-a,.bw-prop-b,.bw-prop-c{transform:none!important}" +
  ".bw-badge-ring{animation:none!important}" +
  ".bw-plate-img{transform:none!important}" +
  ".bw-queue li,.bw-roll-col,.bw-toggle-thumb,.bw-marker,.bw-gauge-needle,.bw-gauge-fill,.bw-acc-a,.bw-card-img{transition:none!important}" +
  ".bw-quote-t span,.bw-arch-img,.bw-how-step{translate:0 0!important}" +
  ".bw-card-img.is-rung{animation:none}}" +
  /* dark: the studio after hours */
  ":where(.dark) .bw-root{--bw-f-a:#4b3d32;--bw-f-b:#5a493b;--bw-f-c:#3a2e26;--bw-glow:rgba(201,160,106,.42);--bw-d-a:#2b211c;--bw-d-b:#1f1814;" +
  "--bw-floor-a:#6a5646;--bw-floor-b:#4f3f33;--bw-paper:#1a1410;--bw-card:#251d18;--bw-ink:#f5e9db;--bw-soft:#b8a693;--bw-line:rgba(245,233,219,.14);--bw-shade:#0f0b09}" +
  ":where(.dark) .bw-root .bw-plan.is-pick{background:var(--bw-cream);color:var(--bw-shade)}" +
  ":where(.dark) .bw-root .bw-plan.is-pick .bw-plan-list li,:where(.dark) .bw-root .bw-plan.is-pick .bw-price-note{color:rgba(15,11,9,.66)}" +
  ":where(.dark) .bw-root .bw-toggle button[aria-pressed=true]{color:var(--bw-paper)}" +
  ":where(.dark) .bw-root .bw-acc-item.is-open .bw-plus{color:var(--bw-paper)}" +
  ":where(.dark) .bw-root .bw-ring-btn.is-done{color:var(--bw-paper)}"
