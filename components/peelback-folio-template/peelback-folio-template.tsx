"use client"

import * as React from "react"
import SunlitCuttingMat from "@/components/ui/sunlit-cutting-mat"
import InkPillNavbar from "@/components/ui/ink-pill-navbar"
import PushpinTearFooter from "@/components/ui/pushpin-tear-footer"

/* Peelback Folio: a one-page landing template for Kedhareswer, design engineer.
   The whole page is a green cutting mat, and every piece of work arrives as a paper prototype taped to it.
   One device runs through the page: the paper peels back. The preloader is a sheet that peels off the hero; each
   project is an ink wireframe that peels away as you scroll (or as you pull its corner) to show the working
   component under it, laid out on the same lines as the sketch; the contact note peels open to the address.
   The fold is real geometry: the sheet is cut by the fold line, the folded part is mirrored over it and shows the
   paper's pale back, with a crease shade and a cast shadow. The name in the hero is cut paper: drag a letter and
   it stays where you put it. Scroll motion is damped (frame-rate independent), never tied raw to the wheel.
   Images (the desk tools and the two sketches) load from assetBase; the fonts from Google Fonts. */

export type PeelbackFolioTemplateProps = {
  /** Height of the hero and of each pinned project stage. A definite length, never a percentage. */
  height?: string
  /** The name cut out in paper letters. */
  name?: string
  /** Contact address for every mailto link. */
  email?: string
  /** Folder the images load from, ending in "/". */
  assetBase?: string
  /** Stylesheet for the web fonts. Pass "" to use the system fallbacks. */
  fontHref?: string
  /** Show the paper sheet that peels off the page on arrival. */
  preloader?: boolean
  className?: string
  style?: React.CSSProperties
}

const ASSETS = "https://kedhar-components.pages.dev/peelback-folio-template/"
const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=Caveat:wght@600&display=swap"

const useIso = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

// #region peel
/* Pure helpers, lifted out and run by tests/peelback-folio-template.test.mjs. */

export type Pt = [number, number]

export function clamp01(x: number): number {
  return x <= 0 ? 0 : x > 1 ? 1 : x
}

/** Frame-rate independent approach of cur to target, with time constant tau seconds. */
export function damp(cur: number, target: number, dt: number, tau: number): number {
  return cur + (target - cur) * (1 - Math.exp(-dt / tau))
}

export function easeInOut(t: number): number {
  const x = clamp01(t)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

/** Keeps the part of a convex polygon on one side of the line through m with normal n. */
export function clipHalf(poly: Pt[], m: Pt, n: Pt, positive: boolean): Pt[] {
  const side = (p: Pt) => ((p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1]) * (positive ? 1 : -1)
  const out: Pt[] = []
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const sa = side(a)
    const sb = side(b)
    if (sa >= 0) out.push(a)
    if (sa >= 0 !== sb >= 0) {
      const t = sa / (sa - sb)
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  }
  return out
}

/** Mirror of p over the line through m with unit normal n. */
export function reflect(p: Pt, m: Pt, n: Pt): Pt {
  const d = (p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1]
  return [p[0] - 2 * d * n[0], p[1] - 2 * d * n[1]]
}

export type PeelShape = {
  /** The part of the sheet still lying flat. */
  rest: Pt[]
  /** The folded part, mirrored over the fold: it shows the paper's back. */
  flap: Pt[]
  /** A point on the fold, and the fold's normal pointing away from the lifted corner. */
  m: Pt
  n: Pt
  /** Distance from the fold to the lifted corner's new position. */
  reach: number
}

/** A W x H sheet whose corner C has been pulled to P. The fold is the perpendicular bisector of C and P. */
export function peelShape(W: number, H: number, C: Pt, P: Pt): PeelShape {
  const rect: Pt[] = [[0, 0], [W, 0], [W, H], [0, H]]
  const dx = P[0] - C[0]
  const dy = P[1] - C[1]
  const L = Math.hypot(dx, dy)
  if (L < 0.5) return { rest: rect, flap: [], m: C, n: [0, 0], reach: 0 }
  const n: Pt = [dx / L, dy / L]
  const m: Pt = [(C[0] + P[0]) / 2, (C[1] + P[1]) / 2]
  return {
    rest: clipHalf(rect, m, n, true),
    flap: clipHalf(rect, m, n, false).map((p) => reflect(p, m, n)),
    m,
    n,
    reach: L / 2,
  }
}

export type Corner = "tl" | "tr" | "br" | "bl"

export function cornerPt(W: number, H: number, c: Corner): Pt {
  return [c === "tr" || c === "br" ? W : 0, c === "bl" || c === "br" ? H : 0]
}

/** Unit direction the corner travels when the sheet is peeled by scroll: towards the opposite corner, turned a
    little so the fold runs on a slant rather than a perfect diagonal. */
export function peelDir(W: number, H: number, c: Corner): Pt {
  const C = cornerPt(W, H, c)
  const O: Pt = [W - C[0], H - C[1]]
  const dx = O[0] - C[0]
  const dy = O[1] - C[1]
  const a = ((c === "br" || c === "tl" ? 1 : -1) * 9 * Math.PI) / 180
  const L = Math.hypot(dx, dy)
  return [(dx * Math.cos(a) - dy * Math.sin(a)) / L, (dx * Math.sin(a) + dy * Math.cos(a)) / L]
}

/** How far (in px) the corner must travel along peelDir before the whole sheet has lifted off. */
export function fullTravel(W: number, H: number, c: Corner): number {
  const C = cornerPt(W, H, c)
  const u = peelDir(W, H, c)
  const corners: Pt[] = [[0, 0], [W, 0], [W, H], [0, H]]
  return 2 * Math.max(...corners.map((X) => (X[0] - C[0]) * u[0] + (X[1] - C[1]) * u[1])) + 2
}

/** Where the corner sits at peel progress t (0 = a dog-ear, 1 = lifted clean off). */
export function peelPoint(W: number, H: number, c: Corner, t: number): Pt {
  const C = cornerPt(W, H, c)
  const u = peelDir(W, H, c)
  const ear = Math.min(W, H) * 0.09
  const d = ear + (fullTravel(W, H, c) * 1.04 - ear) * easeInOut(t)
  return [C[0] + u[0] * d, C[1] + u[1] * d]
}

/** Inverse of the scroll path: the peel progress a free point P is closest to (used when a drag is let go). */
export function progressOf(W: number, H: number, c: Corner, P: Pt): number {
  const C = cornerPt(W, H, c)
  const u = peelDir(W, H, c)
  const d = (P[0] - C[0]) * u[0] + (P[1] - C[1]) * u[1]
  const ear = Math.min(W, H) * 0.09
  const y = clamp01((d - ear) / (fullTravel(W, H, c) * 1.04 - ear))
  // invert easeInOut, so letting go of a drag continues from exactly where the paper is
  return y < 0.5 ? Math.cbrt(y / 4) : 1 - Math.cbrt(2 * (1 - y)) / 2
}

/** Area of a polygon (shoelace), for tests and for knowing when a sheet is gone. */
export function area(poly: Pt[]): number {
  let s = 0
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    s += a[0] * b[1] - b[0] * a[1]
  }
  return Math.abs(s) / 2
}

/** Scroll progress through a pinned section: 0 when its top meets the viewport top, 1 when its end does. */
export function pinProgress(top: number, sectionH: number, stageH: number): number {
  return clamp01(-top / Math.max(1, sectionH - stageH))
}

/** Progress of a block entering: 0 while its top is below 88% of the screen, 1 once it reaches 45%. */
export function enterProgress(top: number, vh: number): number {
  return clamp01((vh * 0.88 - top) / (vh * 0.43))
}

/** Peel progress of a pinned project from its section progress: a held start, the peel, a held end. */
export function peelFromPin(p: number): number {
  return clamp01((p - 0.12) / 0.62)
}

/** The booking demo's state machine: idle -> busy -> done; a press on done books again from the start. */
export function bookNext(s: "idle" | "busy" | "done"): "idle" | "busy" | "done" {
  return s === "idle" ? "busy" : s === "done" ? "idle" : "busy"
}
// #endregion

/* ---------------------------------------------------------------------------------------------------- */

const reduced = () =>
  typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** React 18 has no typed `inert`; an empty string attribute is how the browser reads true. */
const inertIf = (on: boolean) => (on ? ({ inert: "" } as Record<string, string>) : {})

const ptsAttr = (poly: Pt[], ox = 0, oy = 0) => poly.map((p) => (p[0] + ox).toFixed(1) + "," + (p[1] + oy).toFixed(1)).join(" ")

type Ticker = (dt: number, vh: number) => void
type Loop = { add: (t: Ticker) => () => void }
const LoopCtx = React.createContext(null as Loop | null)

function useTick(fn: Ticker) {
  const loop = React.useContext(LoopCtx)
  const ref = React.useRef(fn)
  ref.current = fn
  React.useEffect(() => {
    if (!loop) return
    return loop.add((dt, vh) => ref.current(dt, vh))
  }, [loop])
}

/* ---------- the peeling sheet ---------- */

type SheetProps = {
  corner: Corner
  /** Scroll-driven peel target, read every frame. */
  target: React.MutableRefObject<number>
  /** What is printed on the sheet: an image, or a note. */
  art: { image?: string; note?: string }
  label: string
  /** Called with the peel progress whenever it changes, so the content under it can wake up. */
  onPeel?: (t: number) => void
  uid: string
}

function PeelSheet({ corner, target, art, label, onPeel, uid }: SheetProps) {
  const boxRef = React.useRef(null as HTMLDivElement | null)
  const restRef = React.useRef(null as SVGPolygonElement | null)
  const flapRef = React.useRef(null as SVGPolygonElement | null)
  const shadeRef = React.useRef(null as SVGPolygonElement | null)
  const gFlapRef = React.useRef(null as SVGLinearGradientElement | null)
  const gShadeRef = React.useRef(null as SVGLinearGradientElement | null)
  const flapGroupRef = React.useRef(null as SVGGElement | null)
  const handleRef = React.useRef(null as HTMLButtonElement | null)
  const st = React.useRef({ t: 0, W: 0, H: 0, drag: null as Pt | null, pinned: -1, lastKey: "" })
  const [open, setOpen] = React.useState(false)
  const [size, setSize] = React.useState({ W: 0, H: 0 })

  useIso(() => {
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      st.current.W = el.offsetWidth
      st.current.H = el.offsetHeight
      st.current.lastKey = ""
      setSize({ W: el.offsetWidth, H: el.offsetHeight })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useTick((dt) => {
    const s = st.current
    if (!s.W || !s.H) return
    const still = reduced()
    let P: Pt
    let t: number
    if (s.drag) {
      P = s.drag
      t = progressOf(s.W, s.H, corner, P)
      s.t = t
    } else {
      const goal = s.pinned >= 0 ? s.pinned : target.current
      let next = still ? goal : damp(s.t, goal, dt, 0.5)
      if (Math.abs(next - goal) < 0.002) next = goal
      s.t = next
      t = next
      P = peelPoint(s.W, s.H, corner, t)
    }
    const key = P[0].toFixed(1) + "," + P[1].toFixed(1)
    if (key === s.lastKey) return
    s.lastKey = key
    const g = peelShape(s.W, s.H, cornerPt(s.W, s.H, corner), P)
    restRef.current?.setAttribute("points", ptsAttr(g.rest))
    flapRef.current?.setAttribute("points", ptsAttr(g.flap))
    // the shadow is the flap pushed a little further along the fold's normal, darkest at the crease
    const push = Math.min(16, g.reach * 0.14)
    shadeRef.current?.setAttribute("points", ptsAttr(g.flap, g.n[0] * push + 2, g.n[1] * push + 5))
    const x2 = g.m[0] + g.n[0] * Math.max(1, g.reach)
    const y2 = g.m[1] + g.n[1] * Math.max(1, g.reach)
    for (const gr of [gFlapRef.current, gShadeRef.current]) {
      if (!gr) continue
      gr.setAttribute("x1", g.m[0].toFixed(1))
      gr.setAttribute("y1", g.m[1].toFixed(1))
      gr.setAttribute("x2", x2.toFixed(1))
      gr.setAttribute("y2", y2.toFixed(1))
    }
    // once the sheet has lifted clean off, the flap drifts away and fades rather than hanging over the page
    const gone = clamp01((t - 0.72) / 0.22)
    if (flapGroupRef.current) {
      flapGroupRef.current.style.opacity = String(1 - gone)
      flapGroupRef.current.style.transform =
        "translate(" + (g.n[0] * gone * 40).toFixed(1) + "px," + (g.n[1] * gone * 40 + gone * 24).toFixed(1) + "px)"
    }
    if (handleRef.current) {
      const C = cornerPt(s.W, s.H, corner)
      // the grab handle follows the lifted corner, so a drag picks the paper up where it is
      handleRef.current.style.transform = "translate(" + (P[0] - C[0]).toFixed(1) + "px," + (P[1] - C[1]).toFixed(1) + "px)"
      handleRef.current.style.visibility = t > 0.97 ? "hidden" : "visible"
    }
    onPeel?.(t)
  })

  const onDown = (e: React.PointerEvent) => {
    const box = boxRef.current
    if (!box) return
    e.preventDefault()
    try {
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    } catch {}
    const r = box.getBoundingClientRect()
    const sx = r.width / Math.max(1, st.current.W)
    const move = (ev: PointerEvent) => {
      st.current.drag = [(ev.clientX - r.left) / sx, (ev.clientY - r.top) / sx]
    }
    move(e.nativeEvent)
    const up = () => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", up)
      const s = st.current
      // let go past the middle and the sheet comes off for good; short of it, it settles back onto the scroll
      if (s.t > 0.45) {
        s.pinned = 1
        setOpen(true)
      } else if (s.pinned === 1 && s.t < 0.45) {
        s.pinned = -1
        setOpen(false)
      }
      s.drag = null
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", up)
  }

  const toggle = () => {
    const s = st.current
    const next = !(s.pinned === 1 || s.t > 0.5)
    s.pinned = next ? 1 : 0
    setOpen(next)
  }

  const { W, H } = size
  const C = cornerPt(W, H, corner)
  const hx = corner === "tr" || corner === "br" ? -46 : 2
  const hy = corner === "bl" || corner === "br" ? -46 : 2
  return (
    <div ref={boxRef} className="pb-sheet" aria-hidden={false}>
      {W > 0 && (
        <svg className="pb-sheet-svg" width={W} height={H} viewBox={"0 0 " + W + " " + H} aria-hidden="true" focusable="false">
          <defs>
            <clipPath id={uid + "-c"}>
              <polygon ref={restRef} points={ptsAttr([[0, 0], [W, 0], [W, H], [0, H]])} />
            </clipPath>
            <linearGradient ref={gFlapRef} id={uid + "-f"} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#cfc3a8" />
              <stop offset="0.18" stopColor="#e9dfc9" />
              <stop offset="1" stopColor="#fbf6ea" />
            </linearGradient>
            <linearGradient ref={gShadeRef} id={uid + "-s"} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#0b1f19" stopOpacity="0.42" />
              <stop offset="1" stopColor="#0b1f19" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g clipPath={"url(#" + uid + "-c)"}>
            {art.image ? (
              <image href={art.image} x="0" y="0" width={W} height={H} preserveAspectRatio="none" />
            ) : (
              <>
                <rect x="0" y="0" width={W} height={H} fill="#f3ead6" />
                <text className="pb-note-svg" x={W * 0.12} y={H * 0.36}>
                  {art.note}
                </text>
                <path
                  className="pb-note-arrow"
                  d={"M" + W * 0.14 + " " + H * 0.5 + " C " + W * 0.3 + " " + H * 0.72 + ", " + W * 0.55 + " " + H * 0.74 + ", " + W * 0.74 + " " + H * 0.6}
                />
                <path className="pb-note-arrow" d={"M" + (W * 0.74 - 14) + " " + (H * 0.6 - 4) + " L" + W * 0.74 + " " + H * 0.6 + " L" + (W * 0.74 - 6) + " " + (H * 0.6 + 13)} />
              </>
            )}
          </g>
          <g ref={flapGroupRef} className="pb-flap-g">
            <polygon ref={shadeRef} points="" fill={"url(#" + uid + "-s)"} />
            <polygon ref={flapRef} points="" fill={"url(#" + uid + "-f)"} stroke="#d6cbb2" strokeWidth="0.75" />
          </g>
        </svg>
      )}
      {W > 0 && (
        <button
          ref={handleRef}
          type="button"
          className="pb-grab"
          style={{ left: C[0] + hx, top: C[1] + hy }}
          aria-pressed={open}
          aria-label={(open ? "Lay the sketch back over " : "Peel the sketch off ") + label}
          onPointerDown={onDown}
          onClick={(e) => {
            // a click from the keyboard (no drag in between) toggles; a drag already decided on release
            if (e.detail === 0) toggle()
          }}
        />
      )}
    </div>
  )
}

/* ---------- Project 01: a booking card ---------- */

const DAYS = [
  ["Mon", 8], ["Tue", 9], ["Wed", 10], ["Thu", 11], ["Fri", 12], ["Sat", 13], ["Sun", 14],
] as const
const SLOTS = ["09:00", "10:30", "12:00", "14:00", "15:30", "17:00"]

function BookingCard({ live }: { live: boolean }) {
  const [day, setDay] = React.useState(3)
  const [slot, setSlot] = React.useState(3)
  const [state, setState] = React.useState("idle" as "idle" | "busy" | "done")
  React.useEffect(() => {
    if (state !== "busy") return
    const id = window.setTimeout(() => setState("done"), reduced() ? 0 : 1100)
    return () => window.clearTimeout(id)
  }, [state])
  const pick = (f: () => void) => () => {
    f()
    if (state === "done") setState("idle")
  }
  return (
    <div className="pb-ui pb-book" {...inertIf(!live)}>
      <div className="pb-ui-head">
        <span className="pb-avatar" aria-hidden="true">K</span>
        <span className="pb-ui-title">
          <b>Intro call</b>
          <span>30 min, video</span>
        </span>
      </div>
      <div className="pb-days" role="radiogroup" aria-label="Day">
        {DAYS.map(([d, n], i) => (
          <button key={d} type="button" role="radio" aria-checked={day === i} className="pb-day" onClick={pick(() => setDay(i))}>
            <span>{d.slice(0, 1)}</span>
            <b>{n}</b>
          </button>
        ))}
      </div>
      <div className="pb-slots" role="radiogroup" aria-label="Time">
        {SLOTS.map((s, i) => (
          <button key={s} type="button" role="radio" aria-checked={slot === i} className="pb-slot" onClick={pick(() => setSlot(i))}>
            {s}
          </button>
        ))}
      </div>
      <button
        type="button"
        className={"pb-book-go is-" + state}
        aria-live="polite"
        onClick={() => setState(bookNext(state))}
      >
        <span className="pb-go-l pb-go-idle">Confirm {DAYS[day][0]} {SLOTS[slot]}</span>
        <span className="pb-go-l pb-go-busy" aria-hidden={state !== "busy"}>
          <span className="pb-spin" />
        </span>
        <span className="pb-go-l pb-go-done">Booked, {DAYS[day][0]} {DAYS[day][1]} at {SLOTS[slot]}</span>
      </button>
    </div>
  )
}

/* ---------- Project 02: a stats card ---------- */

const SERIES = {
  week: { total: "4,812", bars: [34, 52, 66, 48, 74, 96, 70], ticks: ["M", "T", "W", "T", "F", "S", "S"], ret: 62 },
  month: { total: "19,240", bars: [58, 72, 64, 88, 80, 94, 100], ticks: ["W1", "W2", "W3", "W4", "W5", "W6", "W7"], ret: 71 },
}

function StatsCard({ live }: { live: boolean }) {
  const [range, setRange] = React.useState("week" as "week" | "month")
  const s = SERIES[range]
  const top = s.bars.indexOf(Math.max(...s.bars))
  return (
    <div className="pb-ui pb-stats" {...inertIf(!live)}>
      <div className="pb-ui-head pb-stats-head">
        <span className="pb-ui-title">
          <b>Visits</b>
          <span>All pages</span>
        </span>
        <div className="pb-toggle" role="radiogroup" aria-label="Range">
          {(["week", "month"] as const).map((r) => (
            <button key={r} type="button" role="radio" aria-checked={range === r} onClick={() => setRange(r)}>
              {r === "week" ? "Week" : "Month"}
            </button>
          ))}
          <span className="pb-toggle-thumb" data-pb-at={range} aria-hidden="true" />
        </div>
      </div>
      <p className="pb-big" aria-live="polite">{s.total}</p>
      <div className="pb-chart" aria-hidden="true">
        {s.bars.map((v, i) => (
          <span key={i} className={"pb-bar" + (i === top ? " is-top" : "")}>
            <i style={{ height: v + "%", transitionDelay: i * 45 + "ms" }} />
            <em>{s.ticks[i]}</em>
          </span>
        ))}
      </div>
      <ul className="pb-legend">
        <li>
          <span className="pb-dot" /> Returning <b>{s.ret}%</b>
        </li>
        <li>
          <span className="pb-dot is-new" /> New <b>{100 - s.ret}%</b>
        </li>
      </ul>
    </div>
  )
}

/* ---------- a pinned project: copy on one side, a sketch peeling off a working card on the other ---------- */

function Project({
  id, index, title, body, credit, corner, image, children, flip, uid,
}: {
  id?: string
  index: string
  title: string
  body: string
  credit: string
  corner: Corner
  image: string
  children: (live: boolean) => React.ReactNode
  flip?: boolean
  uid: string
}) {
  const secRef = React.useRef(null as HTMLElement | null)
  const stageRef = React.useRef(null as HTMLDivElement | null)
  const target = React.useRef(0)
  const [live, setLive] = React.useState(false)
  const liveRef = React.useRef(false)
  useTick(() => {
    const sec = secRef.current
    const stage = stageRef.current
    if (!sec || !stage) return
    const p = pinProgress(sec.getBoundingClientRect().top, sec.offsetHeight, stage.offsetHeight)
    target.current = reduced() ? (p > 0.3 ? 1 : 0) : peelFromPin(p)
  })
  const onPeel = (t: number) => {
    const on = t > 0.55
    if (on !== liveRef.current) {
      liveRef.current = on
      setLive(on)
    }
  }
  return (
    <section ref={secRef} id={id} className={"pb-work" + (flip ? " is-flip" : "")} aria-labelledby={uid + "-h"}>
      <div ref={stageRef} className="pb-stage">
        <div className="pb-work-copy">
          <h2 id={uid + "-h"} className="pb-h2">
            <span className="pb-num">{index}</span> {title}
          </h2>
          <p className="pb-body">{body}</p>
          <p className="pb-meta">{credit}</p>
          <p className="pb-hand" aria-hidden="true">
            {flip ? "← scroll, or pull the corner" : "scroll, or pull the corner →"}
          </p>
        </div>
        <div className={"pb-card is-" + corner}>
          <div className="pb-card-under">{children(live)}</div>
          <PeelSheet corner={corner} target={target} art={{ image }} label={index} onPeel={onPeel} uid={uid} />
        </div>
      </div>
    </section>
  )
}

/* ---------- the preloader: a sheet over the whole screen that counts, then peels off ---------- */

function Preloader({ ready, onLift, onDone }: { ready: boolean; onLift: () => void; onDone: () => void }) {
  const boxRef = React.useRef(null as HTMLDivElement | null)
  const restRef = React.useRef(null as SVGPolygonElement | null)
  const flapRef = React.useRef(null as SVGPolygonElement | null)
  const shadeRef = React.useRef(null as SVGPolygonElement | null)
  const gF = React.useRef(null as SVGLinearGradientElement | null)
  const gS = React.useRef(null as SVGLinearGradientElement | null)
  const numRef = React.useRef(null as SVGTextElement | null)
  const readyRef = React.useRef(ready)
  readyRef.current = ready
  const [vw, setVw] = React.useState({ W: 0, H: 0 })
  // kept across effect restarts (a resize, a dev double-mount), so the count never runs backwards
  const run = React.useRef({ shown: 0, clock: 0, peelT: -1, lifted: false, skip: false, fade: 0 })

  useIso(() => {
    const set = () => setVw({ W: window.innerWidth, H: window.innerHeight })
    set()
    window.addEventListener("resize", set)
    return () => window.removeEventListener("resize", set)
  }, [])

  // skippable: a click on the sheet or any key jumps the count to 100 and peels at once
  // the sheet's type fades in once its own faces are in, so nothing swaps font mid-count (1.2 s cap)
  const [typeIn, setTypeIn] = React.useState(false)
  const typeRef = React.useRef(false)
  typeRef.current = typeIn
  React.useEffect(() => {
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts
    const faces = ["800 96px \"Bricolage Grotesque\"", "600 32px Caveat"]
    const t0 = performance.now()
    let id = 0
    // poll: fonts.load() can resolve before the font stylesheet has even been parsed
    const poll = () => {
      let ok = !fonts
      try {
        ok = ok || faces.every((f) => fonts!.check(f) && [...fonts!].some((ff) => ff.status === "loaded" && f.includes(ff.family.replace(/"/g, ""))))
      } catch {
        ok = true
      }
      if (ok || performance.now() - t0 > 2500) setTypeIn(true)
      else id = window.setTimeout(poll, 50)
    }
    poll()
    return () => window.clearTimeout(id)
  }, [])
  const skip = React.useCallback(() => {
    run.current.skip = true
  }, [])
  React.useEffect(() => {
    window.addEventListener("keydown", skip)
    return () => window.removeEventListener("keydown", skip)
  }, [skip])

  React.useEffect(() => {
    if (!vw.W) return
    let raf = 0
    const still = reduced()
    let last = performance.now()
    const r = run.current
    const frame = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
      last = now
      // the counter runs on its own clock, advanced by capped frame steps, so a long frame (the mat
      // compiling its shader) pauses the count instead of making it jump; it never reaches 100
      // before the fonts and images are in
      // the count holds at 00 until its type is visible, so the first number anyone sees is 00
      if (typeRef.current || r.skip) r.clock += dt
      const goal = Math.min(readyRef.current ? 100 : 86, (r.clock / 1.5) * 100)
      r.shown = r.skip ? 100 : still ? goal : r.shown + (goal - r.shown) * (1 - Math.exp(-dt / 0.22))
      const label = Math.min(100, Math.round(r.shown + 0.4))
      if (numRef.current) numRef.current.textContent = String(label).padStart(2, "0")
      // reduced motion: no peel; once the count is done the type fades, then the sheet (0.4 s in all)
      if (still) {
        if (label >= 100) {
          // type out first, then the blank sheet, so the count never sits over the hero
          r.fade = Math.min(1, r.fade + dt / 0.4)
          const svg = boxRef.current?.querySelector("g")
          if (svg) for (const t of svg.querySelectorAll("text")) t.style.opacity = String(1 - clamp01(r.fade / 0.4))
          if (boxRef.current) boxRef.current.style.opacity = String(1 - clamp01((r.fade - 0.45) / 0.55))
          if (!r.lifted) {
            r.lifted = true
            onLift()
          }
          if (r.fade >= 1) {
            onDone()
            return
          }
        }
        raf = requestAnimationFrame(frame)
        return
      }
      // start lifting the frame the counter first reads 100, not after it has crawled the last fraction
      if (label >= 100 && r.peelT < 0) r.peelT = 0
      if (r.peelT >= 0) {
        r.peelT = Math.min(1, r.peelT + dt / (r.skip ? 0.7 : 1.25))
        const W = vw.W
        const H = vw.H
        const P = peelPoint(W, H, "br", r.peelT)
        const g = peelShape(W, H, [W, H], P)
        restRef.current?.setAttribute("points", ptsAttr(g.rest))
        flapRef.current?.setAttribute("points", ptsAttr(g.flap))
        const push = Math.min(22, g.reach * 0.1)
        shadeRef.current?.setAttribute("points", ptsAttr(g.flap, g.n[0] * push + 3, g.n[1] * push + 8))
        for (const gr of [gF.current, gS.current]) {
          if (!gr) continue
          gr.setAttribute("x1", g.m[0].toFixed(1))
          gr.setAttribute("y1", g.m[1].toFixed(1))
          gr.setAttribute("x2", (g.m[0] + g.n[0] * Math.max(1, g.reach)).toFixed(1))
          gr.setAttribute("y2", (g.m[1] + g.n[1] * Math.max(1, g.reach)).toFixed(1))
        }
        if (boxRef.current) boxRef.current.style.opacity = String(1 - clamp01((r.peelT - 0.84) / 0.16))
        if (!r.lifted && r.peelT > 0.3) {
          r.lifted = true
          onLift()
        }
        if (r.peelT >= 1) {
          onDone()
          return
        }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [vw.W, vw.H, onLift, onDone])

  const { W, H } = vw
  return (
    <div ref={boxRef} className={"pb-pre" + (typeIn ? " is-type" : "")} role="status" aria-label="Loading" onPointerDown={skip}>
      {W > 0 && (
        <svg width={W} height={H} viewBox={"0 0 " + W + " " + H} aria-hidden="true">
          <defs>
            <clipPath id="pb-pre-c">
              <polygon ref={restRef} points={ptsAttr([[0, 0], [W, 0], [W, H], [0, H]])} />
            </clipPath>
            <linearGradient ref={gF} id="pb-pre-f" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#cfc3a8" />
              <stop offset="0.16" stopColor="#e9dfc9" />
              <stop offset="1" stopColor="#fbf6ea" />
            </linearGradient>
            <linearGradient ref={gS} id="pb-pre-s" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#0b1f19" stopOpacity="0.45" />
              <stop offset="1" stopColor="#0b1f19" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g clipPath="url(#pb-pre-c)">
            <rect width={W} height={H} fill="#f3ead6" />
            <text ref={numRef} className="pb-pre-num" x={W / 2} y={H / 2} textAnchor="middle" dominantBaseline="central">
              00
            </text>
            <text className="pb-pre-hand" x={W / 2} y={H / 2 + Math.min(260, Math.max(96, W * 0.22)) * 0.75 + 30} textAnchor="middle">
              unfolding the sketches
            </text>
            <text className="pb-pre-skip" x={W / 2} y={H - 28} textAnchor="middle">
              click or press any key to skip
            </text>
          </g>
          <polygon ref={shadeRef} points="" fill="url(#pb-pre-s)" />
          <polygon ref={flapRef} points="" fill="url(#pb-pre-f)" />
        </svg>
      )}
    </div>
  )
}

/* ---------- the page ---------- */

const PROPS = {
  scissors: { w: 356, h: 533 },
  roll: { w: 291, h: 302 },
  pencil: { w: 380, h: 517 },
  knife: { w: 60, h: 540 },
  clip: { w: 245, h: 302 },
  tapeA: { w: 314, h: 113 },
  tapeB: { w: 319, h: 113 },
}

const STEPS = [
  ["Sketch", "On paper, fast, until the idea holds up without decoration."],
  ["Build", "In code, with real data, at the sizes people will actually use."],
  ["Tune", "Motion, focus states and the edge cases, until it feels right in the hand."],
] as const

export default function PeelbackFolioTemplate({
  height = "100svh",
  name = "Kedhareswer",
  email = "kedhareswer.12110626@gmail.com",
  assetBase = ASSETS,
  fontHref = FONT_HREF,
  preloader = true,
  className,
  style,
}: PeelbackFolioTemplateProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const heroRef = React.useRef(null as HTMLElement | null)
  const nameRef = React.useRef(null as HTMLHeadingElement | null)
  const aboutRef = React.useRef(null as HTMLDivElement | null)
  const stepRefs = React.useRef([] as (HTMLLIElement | null)[])
  const contactRef = React.useRef(null as HTMLElement | null)
  const contactTarget = React.useRef(0)
  const tickers = React.useRef(new Set<Ticker>())
  const loop = React.useMemo(() => ({ add: (t: Ticker) => (tickers.current.add(t), () => void tickers.current.delete(t)) }), [])
  const [phase, setPhase] = React.useState((preloader ? "loading" : "done") as "loading" | "lifting" | "done")
  const [ready, setReady] = React.useState(false)
  const [current, setCurrent] = React.useState(-1)
  const [contactLive, setContactLive] = React.useState(false)
  const contactLiveRef = React.useRef(false)
  const img = (f: string) => assetBase + f + ".webp"
  const letters = Array.from(name.toUpperCase())
  const split = Math.ceil(letters.length * 0.55)

  // fonts and the hero's images are what the counter waits for
  useIso(() => {
    // once per visit: a reload in the same tab goes straight to the page
    try {
      if (window.sessionStorage.getItem("pb-folio-seen")) setPhase("done")
    } catch {
      /* storage blocked: play it */
    }
  }, [])
  // nothing underneath scrolls or moves while the sheet is up
  React.useEffect(() => {
    if (phase === "done") return
    const html = document.documentElement
    const was = html.style.overflow
    html.style.overflow = "hidden"
    window.scrollTo(0, 0)
    return () => {
      html.style.overflow = was
    }
  }, [phase === "done"]) // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    let off = false
    const waits: Promise<unknown>[] = []
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts
    if (fonts && fontHref) {
      waits.push(
        Promise.all(["800 96px \"Bricolage Grotesque\"", "400 17px \"Bricolage Grotesque\"", "600 32px Caveat"].map((f) => fonts.load(f).catch(() => null))),
      )
    }
    for (const f of ["scissors", "roll", "pencil", "sketch-01"]) {
      waits.push(
        new Promise((res) => {
          const i = new Image()
          i.onload = i.onerror = res
          i.src = img(f)
        }),
      )
    }
    const cap = new Promise((res) => window.setTimeout(res, 3200))
    Promise.race([Promise.all(waits), cap]).then(() => {
      if (!off) setReady(true)
    })
    return () => {
      off = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetBase, fontHref])

  const onLift = React.useCallback(() => setPhase("lifting"), [])
  const onDone = React.useCallback(() => {
    try {
      window.sessionStorage.setItem("pb-folio-seen", "1")
    } catch {
      /* storage blocked */
    }
    setPhase("done")
  }, [])

  // fit the paper name to the hero's width, measured on real glyphs, laid out (never scaled)
  useIso(() => {
    const h = nameRef.current
    const hero = heroRef.current
    if (!h || !hero) return
    const fit = () => {
      const W = hero.clientWidth
      const phone = W < 640
      h.dataset.pbLines = phone ? "two" : "one"
      // measure the glyphs themselves at 100 px (canvas), so a half-laid-out or transformed row can't skew it
      const cs = getComputedStyle(h)
      const ctx = document.createElement("canvas").getContext("2d")
      const rows = [...h.querySelectorAll(".pb-name-row")] as HTMLElement[]
      let ws = rows.map((r) => r.offsetWidth)
      if (ctx) {
        ctx.font = cs.fontWeight + " 100px " + cs.fontFamily
        ws = rows.map((r) => {
          const t = r.textContent || ""
          return ctx.measureText(t).width - t.length // the name's -.01em tracking, at 100 px
        })
      }
      // one line on wide screens (the rows sit side by side), two stacked rows on phones
      const widest = phone ? Math.max(...ws) : ws.reduce((x, y) => x + y, 0)
      const want = W * (phone ? 0.84 : 0.9)
      h.style.fontSize = Math.max(40, Math.min(phone ? 150 : 260, (100 * want) / Math.max(1, widest))).toFixed(2) + "px"
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(hero)
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts
    fonts?.ready.then(fit)
    // a face that arrives later (the font stylesheet is injected at mount) changes the glyph widths: refit
    fonts?.addEventListener?.("loadingdone", fit)
    return () => {
      ro.disconnect()
      fonts?.removeEventListener?.("loadingdone", fit)
    }
  }, [name])

  // one frame loop for the page: damped scroll progress, the nav marker, pointer parallax
  React.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    let raf = 0
    let last = performance.now()
    const still = reduced()
    const ptr = { x: 0, y: 0, tx: 0, ty: 0 }
    const about = { v: 0 }
    const steps = [0, 0, 0]
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      ptr.tx = (e.clientX / window.innerWidth) * 2 - 1
      ptr.ty = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    const sections = ["pb-about", "pb-work", "pb-process", "pb-contact"]
    let lastCur = -2
    const frame = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
      last = now
      const vh = window.innerHeight
      if (!still) {
        ptr.x = damp(ptr.x, ptr.tx, dt, 0.6)
        ptr.y = damp(ptr.y, ptr.ty, dt, 0.6)
      }
      root.style.setProperty("--pb-px", ptr.x.toFixed(4))
      root.style.setProperty("--pb-py", ptr.y.toFixed(4))
      const a = aboutRef.current
      if (a) {
        const goal = enterProgress(a.getBoundingClientRect().top, vh)
        let v = still ? 1 : damp(about.v, goal, dt, 0.55)
        if (Math.abs(v - goal) < 0.002) v = goal
        about.v = v
        a.style.setProperty("--pb-in", v.toFixed(4))
      }
      stepRefs.current.forEach((el, i) => {
        if (!el) return
        const goal = enterProgress(el.getBoundingClientRect().top - i * vh * 0.06, vh)
        let v = still ? 1 : damp(steps[i], goal, dt, 0.5)
        if (Math.abs(v - goal) < 0.002) v = goal
        steps[i] = v
        el.style.setProperty("--pb-in", v.toFixed(4))
      })
      const c = contactRef.current
      if (c) {
        const p = enterProgress(c.getBoundingClientRect().top + c.offsetHeight * 0.2, vh)
        contactTarget.current = still ? (p > 0.5 ? 1 : 0) : clamp01((p - 0.2) / 0.8)
      }
      // current section for the nav: the last one whose top has passed 40% of the screen
      let cur = -1
      sections.forEach((id, i) => {
        const el = root.querySelector("#" + id) as HTMLElement | null
        if (el && el.getBoundingClientRect().top < vh * 0.4) cur = i
      })
      if (cur !== lastCur) {
        lastCur = cur
        setCurrent(cur)
      }
      tickers.current.forEach((t) => t(dt, vh))
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("pointermove", onMove)
    }
  }, [])

  // cut-paper letters: drag one and it stays where it is put
  const dragLetter = (e: React.PointerEvent<HTMLSpanElement>) => {
    if (e.button !== 0) return
    const el = e.currentTarget
    e.preventDefault()
    try {
      el.setPointerCapture(e.pointerId)
    } catch {}
    const sx = e.clientX
    const sy = e.clientY
    const bx = parseFloat(el.dataset.pbX || "0")
    const by = parseFloat(el.dataset.pbY || "0")
    const fs = parseFloat(getComputedStyle(nameRef.current as Element).fontSize) || 100
    el.classList.add("is-held")
    const move = (ev: PointerEvent) => {
      // keep a letter on the mat: never further than about a letter's height from where it was cut
      const x = Math.max(-fs * 1.4, Math.min(fs * 1.4, bx + ev.clientX - sx))
      const y = Math.max(-fs * 0.55, Math.min(fs * 0.55, by + ev.clientY - sy))
      el.dataset.pbX = String(x)
      el.dataset.pbY = String(y)
      el.style.setProperty("--pb-dx", x.toFixed(1) + "px")
      el.style.setProperty("--pb-dy", y.toFixed(1) + "px")
    }
    const up = () => {
      el.classList.remove("is-held")
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", up)
      el.removeEventListener("pointercancel", up)
    }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)
  }

  const onContactPeel = (t: number) => {
    const on = t > 0.55
    if (on !== contactLiveRef.current) {
      contactLiveRef.current = on
      setContactLive(on)
    }
  }

  const links = [
    ["About", "#pb-about"],
    ["Work", "#pb-work"],
    ["Process", "#pb-process"],
    ["Contact", "#pb-contact"],
  ] as const
  const tilt = [-4, 3, -2, 5, -3, 2, -5, 3, -2, 4, -3, 2, -4]
  const lift = [0, -0.04, 0.03, -0.02, 0.05, -0.03, 0.02, -0.05, 0.03, -0.02, 0.04]
  const rows = [letters.slice(0, split), letters.slice(split)]

  return (
    <LoopCtx.Provider value={loop}>
      <div
        ref={rootRef}
        className={"pb-root" + (phase === "loading" ? " is-loading" : "") + (className ? " " + className : "")}
        style={{ ...style, ["--pb-h" as string]: height }}
      >
        {fontHref ? <link rel="stylesheet" href={fontHref} /> : null}
        <style>{CSS}</style>

        <div className="pb-bg" aria-hidden="true">
          <SunlitCuttingMat color="#155e46" unit={32} intensity={0.85} speed={0.6} height="100lvh" />
        </div>

        <div className="pb-page">
        <header className="pb-nav">
          <InkPillNavbar
            brand={<span className="pb-logo">{name.slice(0, 1)}</span>}
            items={links.map(([label, href]) => ({ label, href }))}
            current={current}
            accent="#f26b1d"
          />
        </header>

        {/* ---------- hero ---------- */}
        <section ref={heroRef} id="pb-top" className="pb-hero" style={{ minHeight: height }}>
          <div className="pb-light" aria-hidden="true" />
          <img className="pb-prop pb-roll" src={img("roll")} alt="" width={PROPS.roll.w} height={PROPS.roll.h} draggable={false} />
          <img className="pb-prop pb-pencil" src={img("pencil")} alt="" width={PROPS.pencil.w} height={PROPS.pencil.h} draggable={false} />
          <h1 ref={nameRef} className="pb-name" aria-label={name + ", design engineer"}>
            {rows.map((row, r) => (
              <span key={r} className="pb-name-row" aria-hidden="true">
                {row.map((ch, i) => {
                  const k = r * split + i
                  return (
                    <span
                      key={k}
                      className="pb-letter"
                      style={{ ["--pb-r" as string]: tilt[k % tilt.length] + "deg", ["--pb-l" as string]: lift[k % lift.length] + "em", ["--pb-d" as string]: 0.35 + k * 0.06 + "s" }}
                      onPointerDown={dragLetter}
                    >
                      <span className="pb-letter-in">{ch}</span>
                    </span>
                  )
                })}
              </span>
            ))}
          </h1>
          <img className="pb-prop pb-scissors" src={img("scissors")} alt="" width={PROPS.scissors.w} height={PROPS.scissors.h} draggable={false} />
          <p className="pb-hand pb-hand-hero" aria-hidden="true">
            drag a letter
          </p>
          <div className="pb-hero-foot">
            <p className="pb-lede">Design engineer. I sketch interfaces on paper, then build them until they work in your hand.</p>
            <a className="pb-cta" href={"mailto:" + email}>
              Write to me
            </a>
          </div>
        </section>

        {/* ---------- about ---------- */}
        <section id="pb-about" className="pb-about" aria-labelledby="pb-about-h">
          <div ref={aboutRef} className="pb-index">
            <img className="pb-clip" src={img("clip")} alt="" width={PROPS.clip.w} height={PROPS.clip.h} draggable={false} />
            <h2 id="pb-about-h" className="pb-h2">
              Paper first, then code.
            </h2>
            <p className="pb-body">
              I'm {name}. I design interfaces and I build them myself: components, templates and the motion in between. Every
              piece starts as a sketch like the ones below and ends as something you can use.
            </p>
            <p className="pb-meta">Worked with Client 1, Client 2 and Client 3.</p>
          </div>
        </section>

        {/* ---------- work ---------- */}
        <div id="pb-work">
          <Project
            index="Project 01"
            title="A booking card"
            body="Pick a day, pick a time, confirm. The sketch became a flow that books in three taps, and tells you it worked."
            credit="Client 1, booking flow"
            corner="br"
            image={img("sketch-01")}
            uid="pb-p1"
          >
            {(live) => <BookingCard live={live} />}
          </Project>
          <Project
            index="Project 02"
            title="A stats card"
            body="One toggle swaps the week for the month, and the bars grow into their new heights instead of jumping."
            credit="Client 2, analytics"
            corner="bl"
            image={img("sketch-02")}
            flip
            uid="pb-p2"
          >
            {(live) => <StatsCard live={live} />}
          </Project>
        </div>

        {/* ---------- process ---------- */}
        <section id="pb-process" className="pb-process" aria-labelledby="pb-process-h">
          <h2 id="pb-process-h" className="pb-h2">
            How a sketch becomes a product
          </h2>
          <ol className="pb-steps">
            {STEPS.map(([t, d], i) => (
              <li key={t} ref={(el) => void (stepRefs.current[i] = el)} className="pb-step" style={{ ["--pb-r" as string]: [-2.5, 1.5, -1][i] + "deg" }}>
                <img className={"pb-tape pb-tape-" + (i % 2 ? "b" : "a")} src={img(i % 2 ? "tape-b" : "tape-a")} alt="" width={i % 2 ? PROPS.tapeB.w : PROPS.tapeA.w} height={PROPS.tapeA.h} draggable={false} />
                <span className="pb-step-n">0{i + 1}</span>
                <h3 className="pb-step-t">{t}</h3>
                <p className="pb-body">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ---------- contact ---------- */}
        <section ref={contactRef} id="pb-contact" className="pb-contact" aria-labelledby="pb-contact-h">
          <img className="pb-prop pb-knife" src={img("knife")} alt="" width={PROPS.knife.w} height={PROPS.knife.h} draggable={false} />
          <div className="pb-note">
            <div className="pb-note-under" {...inertIf(!contactLive)}>
              <h2 id="pb-contact-h" className="pb-h2">
                Got a sketch? I'll build it.
              </h2>
              <p className="pb-body">Tell me what it should do. I reply within two days.</p>
              <a className="pb-mail" href={"mailto:" + email}>
                {email}
              </a>
              <a className="pb-cta" href={"mailto:" + email}>
                Write to me
              </a>
            </div>
            <PeelSheet corner="tr" target={contactTarget} art={{ note: "a note for you" }} label="the contact note" onPeel={onContactPeel} uid="pb-c" />
          </div>
        </section>

        </div>

        <div className="pb-foot">
          <PushpinTearFooter
            brand={name.toLowerCase() + "."}
            name={name.toLowerCase()}
            logo={<span className="pb-foot-logo">{name.slice(0, 1)}</span>}
            logoHref="#pb-top"
            email={email}
            newsletter={{ label: "one sketch a month, by email", placeholder: "your@email" }}
            status={{ label: "taking new work for 2026", href: "mailto:" + email }}
            mark={name.slice(0, 2).toUpperCase() + " / 2026"}
            columns={[
              { title: "on this page", links: links.map(([label, href]) => ({ label, href })), cta: { label: "work.", href: "#pb-work" } },
              { title: "clients", links: [{ label: "Client 1" }, { label: "Client 2" }, { label: "Client 3" }], cta: { label: "talk.", href: "mailto:" + email } },
            ]}
            copyright={"\u00a9 2026 " + name}
            credit="sketched on paper, built by hand"
            sheet="#155e46"
            paper="#f3ead6"
            sheetInk="#f3ead6"
            paperInk="#1c1b18"
            sideLinks={[]}
            height="max(640px, 100svh)"
          />
        </div>

        {phase !== "done" && preloader && <Preloader ready={ready} onLift={onLift} onDone={onDone} />}
      </div>
    </LoopCtx.Provider>
  )
}

/* Four type sizes on the whole page: --pb-f1 meta and small UI, --pb-f2 body, --pb-f3 headings and hand notes,
   --pb-f4 the counter (the paper name is fitted to the width by measuring it). */
const CSS = `
.pb-root{--pb-mat:#155e46;--pb-mat-2:#104a37;--pb-grid:rgba(226,240,230,.09);--pb-grid-2:rgba(226,240,230,.17);--pb-paper:#f3ead6;--pb-white:#fbf8f1;--pb-ink:#1c1b18;--pb-soft:#5d5a52;--pb-cream:#efe6d1;--pb-fog:rgba(239,230,209,.72);--pb-orange:#f26b1d;--pb-mint:#9fd8c3;--pb-f1:13px;--pb-f2:17px;--pb-f3:clamp(30px,3.4vw,52px);--pb-f4:clamp(96px,22vw,260px);--pb-g:clamp(20px,4vw,64px);--pb-shadow:drop-shadow(1px 2px 1px rgba(6,26,20,.45)) drop-shadow(8px 14px 10px rgba(6,26,20,.32));position:relative;box-sizing:border-box;width:100%;overflow-x:clip;color:var(--pb-cream);background-color:var(--pb-mat);font-family:"Bricolage Grotesque","Segoe UI",system-ui,sans-serif;font-size:var(--pb-f2);line-height:1.5;-webkit-font-smoothing:antialiased}
.pb-root *,.pb-root *::before,.pb-root *::after{box-sizing:border-box}
.pb-root :where(h1,h2,h3,p,ol,ul,li){margin:0;padding:0;list-style:none}
.pb-root :where(a,button){font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-decoration:none}
.pb-root img{max-width:none;display:block;user-select:none;-webkit-user-drag:none}
.pb-root :where(a,button):focus-visible{outline:2px solid var(--pb-orange);outline-offset:3px;border-radius:6px}
.pb-h2{font-size:var(--pb-f3);font-weight:800;line-height:1.02;letter-spacing:-.02em;text-wrap:balance}
.pb-body{font-size:var(--pb-f2);line-height:1.5;max-width:40ch}
.pb-meta{font-size:var(--pb-f1);letter-spacing:.02em;opacity:.78}
.pb-hand{text-shadow:0 1px 2px rgba(4,30,22,.6);font-family:Caveat,"Segoe Print","Comic Sans MS",cursive;font-weight:600;font-size:var(--pb-f3);line-height:1;color:var(--pb-mint);transform:rotate(-3deg)}
.pb-num{color:var(--pb-mint)}
.pb-cta{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:0 26px;border-radius:999px;background:var(--pb-orange);color:var(--pb-ink);font-size:var(--pb-f2);font-weight:600;white-space:nowrap;box-shadow:0 2px 0 rgba(0,0,0,.25),0 10px 22px rgba(6,26,20,.3);transition:translate .35s cubic-bezier(.2,.7,.2,1),box-shadow .35s cubic-bezier(.2,.7,.2,1)}

/* nav */
.pb-nav{position:sticky;top:0;z-index:30;display:flex;justify-content:center;height:76px;padding:12px var(--pb-g) 0;pointer-events:none;--color-background:#f3ead6;--color-foreground:#1c1b18}
.pb-nav > *{pointer-events:auto}
.pb-logo{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--pb-mat);color:var(--pb-paper);font-size:var(--pb-f1);font-weight:800}
.pb-bg{position:sticky;top:0;z-index:0;height:100lvh;margin-bottom:-100lvh;overflow:hidden;pointer-events:none}
.pb-bg::after{content:"";position:absolute;inset:0;background:radial-gradient(120% 90% at 30% 20%,rgba(16,74,55,.18),rgba(12,58,43,.42))}
.pb-hero,.pb-about,.pb-work,.pb-process,.pb-contact{position:relative;z-index:1}

/* hero */
.pb-hero{position:relative;display:grid;grid-template-rows:1fr auto;align-items:center;margin-top:-76px;padding:96px var(--pb-g) 56px}
.pb-light{position:absolute;inset:0;pointer-events:none;background:radial-gradient(60% 70% at calc(22% + var(--pb-px,0) * 6%) calc(10% + var(--pb-py,0) * 5%),rgba(255,233,184,.14),transparent 65%)}
.pb-name{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;font-weight:800;line-height:.86;letter-spacing:-.01em;color:var(--pb-paper);font-variation-settings:"opsz" 96;user-select:none;padding:.12em 0}
.pb-name-row{display:flex;white-space:nowrap}
.pb-name[data-pb-lines=two] .pb-name-row:first-child{align-self:flex-start}
.pb-name[data-pb-lines=two] .pb-name-row:last-child{align-self:flex-end}
.pb-name[data-pb-lines=one]{flex-direction:row;justify-content:center}
.pb-letter{position:relative;display:inline-block;cursor:grab;touch-action:none;translate:var(--pb-dx,0) var(--pb-dy,0);transition:translate .2s cubic-bezier(.2,.7,.2,1)}
.pb-letter.is-held{cursor:grabbing;transition:none;z-index:3}
.pb-letter-in{display:inline-block;transform:translateY(var(--pb-l)) rotate(var(--pb-r));text-shadow:0 1px 0 #d8ccb0,1px 2px 0 #c8bb9c,2px 4px 2px rgba(6,26,20,.35),6px 14px 16px rgba(6,26,20,.32);transition:text-shadow .35s cubic-bezier(.2,.7,.2,1),scale .35s cubic-bezier(.2,.7,.2,1);animation:pb-lay .7s cubic-bezier(.2,.7,.2,1) var(--pb-d) both}
.pb-letter.is-held .pb-letter-in{scale:1.06;text-shadow:0 1px 0 #d8ccb0,1px 2px 0 #c8bb9c,6px 12px 6px rgba(6,26,20,.28),16px 30px 26px rgba(6,26,20,.3)}
.pb-prop{position:absolute;z-index:1;height:auto;pointer-events:none;filter:var(--pb-shadow)}
.pb-roll{right:calc(var(--pb-g) + 2%);top:13%;width:clamp(72px,8.4vw,150px);translate:calc(var(--pb-px,0) * -10px) calc(var(--pb-py,0) * -8px);animation:pb-drop .8s cubic-bezier(.2,.7,.2,1) .2s both}
.pb-pencil{left:calc(var(--pb-g) - 1%);top:9%;width:clamp(80px,9vw,170px);rotate:12deg;translate:calc(var(--pb-px,0) * -6px) calc(var(--pb-py,0) * -5px);animation:pb-drop .8s cubic-bezier(.2,.7,.2,1) .1s both}
.pb-scissors{z-index:3;right:calc(var(--pb-g) + 9%);top:calc(50% - 2vw);width:clamp(88px,10.5vw,200px);rotate:-62deg;translate:calc(var(--pb-px,0) * -14px) calc(var(--pb-py,0) * -10px);animation:pb-drop .9s cubic-bezier(.2,.7,.2,1) 1.15s both}
.pb-hand-hero{position:absolute;z-index:2;left:calc(var(--pb-g) + 3%);top:calc(50% + 8.5vw);animation:pb-fade .6s ease 1.5s both}
.pb-hero-foot{position:relative;z-index:2;display:flex;align-items:flex-end;justify-content:space-between;gap:32px}
.pb-lede{max-width:36ch;text-shadow:0 1px 2px rgba(4,30,22,.55);font-size:var(--pb-f2);animation:pb-rise .6s cubic-bezier(.2,.7,.2,1) 1.35s both}
.pb-hero-foot .pb-cta{animation:pb-rise .6s cubic-bezier(.2,.7,.2,1) 1.7s both}
.pb-root.is-loading .pb-hero *{animation-play-state:paused!important}

/* about */
.pb-about{display:flex;justify-content:center;padding:clamp(72px,12vw,160px) var(--pb-g)}
.pb-index{position:relative;width:min(640px,100%);display:flex;flex-direction:column;gap:18px;padding:clamp(44px,5vw,64px) clamp(28px,4vw,52px) clamp(28px,4vw,52px);border-radius:4px;color:var(--pb-ink);background:var(--pb-white) repeating-linear-gradient(transparent 0 31px,rgba(70,120,170,.16) 31px 32px);background-position:0 64px;box-shadow:0 1px 1px rgba(6,26,20,.3),0 18px 34px rgba(6,26,20,.3);transform:translateY(calc((1 - var(--pb-in,0)) * 70px)) rotate(calc(-1.5deg - (1 - var(--pb-in,0)) * 5deg));opacity:calc(.2 + var(--pb-in,0) * .8)}
.pb-index .pb-meta{opacity:1;color:var(--pb-soft)}
.pb-clip{position:absolute;top:-44px;right:clamp(22px,6%,48px);width:clamp(56px,6vw,84px);rotate:4deg;filter:var(--pb-shadow)}

/* work */
.pb-work{position:relative;height:calc(var(--pb-h) * 2.4)}
.pb-stage{position:sticky;top:0;height:var(--pb-h);display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:clamp(28px,6vw,110px);padding:76px var(--pb-g) 32px;--pb-cw:min(400px,32vw,calc((var(--pb-h) - 130px) * .748))}
.pb-work.is-flip .pb-stage{grid-template-columns:auto minmax(0,1fr)}
.pb-work.is-flip .pb-work-copy{order:2}
.pb-work-copy{text-shadow:0 1px 2px rgba(4,30,22,.5);display:flex;flex-direction:column;gap:16px;min-width:0}
.pb-work-copy .pb-hand{margin-top:clamp(10px,1.6vw,30px)}
.pb-card{position:relative;width:var(--pb-cw);height:calc(var(--pb-cw) / .748);flex:none}
.pb-card-under,.pb-sheet{position:absolute;inset:0}
.pb-sheet{pointer-events:none}
.pb-sheet-svg{position:absolute;inset:0;overflow:visible;filter:drop-shadow(1px 2px 1px rgba(6,26,20,.35))}
.pb-flap-g{transition:none}
.pb-grab{position:absolute;width:44px;height:44px;border-radius:50%;pointer-events:auto;cursor:grab;touch-action:none}
.pb-grab::after{content:"";position:absolute;inset:14px;border-radius:50%;border:2px dashed rgba(28,27,24,.35);opacity:0;transition:opacity .3s}
.pb-grab:hover::after,.pb-grab:focus-visible::after{opacity:1}
.pb-note-svg{font-family:Caveat,"Segoe Print",cursive;font-weight:600;font-size:var(--pb-f3);fill:#3b4f46}
.pb-note-arrow{fill:none;stroke:#3b4f46;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}

/* the working cards share the sketch's geometry: an inset rounded panel, rows on the same lines */
.pb-ui{position:absolute;inset:4.2% 4.6%;display:flex;flex-direction:column;justify-content:space-between;gap:10px;padding:6% 6.5%;border-radius:16px;color:var(--pb-ink);background:var(--pb-white);border:1.5px solid #d9d0bc;box-shadow:0 1px 1px rgba(6,26,20,.25),0 14px 30px rgba(6,26,20,.28);font-size:var(--pb-f1);line-height:1.25}
.pb-card-under::before{content:"";position:absolute;inset:0;border-radius:3px;background:var(--pb-paper);box-shadow:0 1px 1px rgba(6,26,20,.3),0 18px 34px rgba(6,26,20,.28)}
.pb-ui-head{display:flex;align-items:center;gap:12px}
.pb-avatar{display:grid;place-items:center;width:40px;height:40px;flex:none;border-radius:50%;background:var(--pb-mat);color:var(--pb-paper);font-size:var(--pb-f2);font-weight:800}
.pb-ui-title{display:flex;flex-direction:column;min-width:0}
.pb-ui-title b{font-size:var(--pb-f2);font-weight:600}
.pb-ui-title span{color:var(--pb-soft)}
.pb-days{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;padding:10px 0;border-block:1px solid #e3dccb}
.pb-day{display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 0;border-radius:8px;font-size:var(--pb-f1);line-height:1.15;transition:background .3s,color .3s}
.pb-day span{color:var(--pb-soft)}
.pb-day[aria-checked=true]{background:var(--pb-ink);color:var(--pb-paper)}
.pb-day[aria-checked=true] span{color:inherit;opacity:.75}
.pb-slots{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pb-slot{min-height:32px;border-radius:999px;border:1.5px solid #cfc6b2;font-size:var(--pb-f1);font-variant-numeric:tabular-nums;transition:background .3s,border-color .3s}
.pb-slot[aria-checked=true]{border-color:var(--pb-ink);background:repeating-linear-gradient(-45deg,rgba(242,107,29,.16) 0 4px,transparent 4px 8px)}
.pb-book-go{position:relative;min-height:40px;border-radius:999px;background:var(--pb-ink);color:var(--pb-paper);font-size:var(--pb-f1);font-weight:600;overflow:hidden;transition:background .4s}
.pb-book-go.is-done{background:var(--pb-mat)}
.pb-go-l{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:0 10px;white-space:nowrap;transition:opacity .3s,translate .4s cubic-bezier(.2,.7,.2,1)}
.pb-go-busy,.pb-go-done{opacity:0;translate:0 8px}
.pb-book-go.is-busy .pb-go-idle,.pb-book-go.is-done .pb-go-idle{opacity:0;translate:0 -8px}
.pb-book-go.is-busy .pb-go-busy,.pb-book-go.is-done .pb-go-done{opacity:1;translate:0 0}
.pb-spin{width:18px;height:18px;border-radius:50%;border:2px solid rgba(243,234,214,.35);border-top-color:var(--pb-paper);animation:pb-spin .8s linear infinite}
.pb-stats-head{justify-content:space-between}
.pb-toggle{position:relative;display:grid;grid-template-columns:1fr 1fr;border-radius:999px;border:1.5px solid #cfc6b2;padding:2px}
.pb-toggle button{position:relative;z-index:1;padding:4px 10px;font-size:var(--pb-f1);border-radius:999px;transition:color .35s}
.pb-toggle button[aria-checked=true]{color:var(--pb-paper)}
.pb-toggle-thumb{position:absolute;top:2px;bottom:2px;left:2px;width:calc(50% - 2px);border-radius:999px;background:var(--pb-ink);transition:translate .45s cubic-bezier(.2,.7,.2,1)}
.pb-toggle-thumb[data-pb-at=month]{translate:100% 0}
.pb-big{font-size:var(--pb-f3);font-weight:800;letter-spacing:-.02em;line-height:1;font-variant-numeric:tabular-nums}
.pb-chart{flex:1;min-height:70px;display:grid;grid-template-columns:repeat(7,1fr);gap:7%;align-items:end;padding-bottom:2px;border-bottom:1.5px solid var(--pb-ink)}
.pb-bar{position:relative;display:flex;flex-direction:column;justify-content:flex-end;height:100%}
.pb-bar i{display:block;border:1.5px solid var(--pb-ink);border-bottom:0;border-radius:3px 3px 0 0;background:#efe9dc;transition:height .6s cubic-bezier(.2,.7,.2,1)}
.pb-bar.is-top i{background:repeating-linear-gradient(-45deg,var(--pb-orange) 0 3px,#efe9dc 3px 7px)}
.pb-bar em{position:absolute;top:100%;left:0;right:0;margin-top:5px;text-align:center;font-style:normal;font-size:var(--pb-f1);color:var(--pb-soft)}
.pb-stats .pb-legend{display:flex;flex-direction:column;gap:4px;margin-top:18px}
.pb-legend li{display:flex;align-items:center;gap:8px}
.pb-legend b{margin-left:auto;font-weight:600}
.pb-dot{width:10px;height:10px;border-radius:50%;background:var(--pb-orange)}
.pb-dot.is-new{background:var(--pb-mat)}

/* process */
.pb-process{display:flex;flex-direction:column;gap:clamp(36px,5vw,64px);padding:clamp(72px,10vw,140px) var(--pb-g)}
.pb-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(18px,3vw,40px)}
.pb-step{position:relative;display:flex;flex-direction:column;gap:12px;padding:40px clamp(20px,2.4vw,32px) 30px;border-radius:3px;color:var(--pb-ink);background:var(--pb-paper);box-shadow:0 1px 1px rgba(6,26,20,.3),0 calc(6px + (1 - var(--pb-in,0)) * 26px) calc(14px + (1 - var(--pb-in,0)) * 22px) rgba(6,26,20,calc(.22 + (1 - var(--pb-in,0)) * .1));transform:translateY(calc((1 - var(--pb-in,0)) * 46px)) rotate(calc(var(--pb-r) + (1 - var(--pb-in,0)) * 7deg)) scale(calc(1 + (1 - var(--pb-in,0)) * .04));opacity:calc(.15 + var(--pb-in,0) * .85)}
.pb-step .pb-body{color:var(--pb-soft)}
.pb-step-n{font-family:Caveat,"Segoe Print",cursive;font-weight:600;font-size:var(--pb-f3);line-height:1;color:var(--pb-orange)}
.pb-step-t{font-size:var(--pb-f3);font-weight:800;line-height:1;letter-spacing:-.02em}
.pb-tape{position:absolute;top:-16px;left:50%;width:clamp(96px,9vw,130px);height:auto;margin-left:calc(clamp(96px,9vw,130px) / -2);rotate:-4deg;opacity:calc(var(--pb-in,0) * 1.4 - .3);filter:drop-shadow(0 1px 1px rgba(6,26,20,.25))}
.pb-tape-b{rotate:5deg}

/* contact */
.pb-contact{position:relative;display:flex;justify-content:center;padding:clamp(72px,10vw,140px) var(--pb-g) clamp(90px,12vw,170px)}
.pb-note{position:relative;width:min(720px,100%);min-height:clamp(340px,34vw,420px)}
.pb-note-under{position:absolute;inset:0;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:16px;padding:clamp(26px,4vw,56px);border-radius:3px;color:var(--pb-ink);background:var(--pb-white);box-shadow:0 1px 1px rgba(6,26,20,.3),0 18px 34px rgba(6,26,20,.3)}
.pb-mail{font-size:var(--pb-f2);font-weight:600;text-decoration:underline;text-decoration-color:var(--pb-orange);text-decoration-thickness:2px;text-underline-offset:5px;overflow-wrap:anywhere}
.pb-note-under .pb-cta{margin-top:6px}
.pb-knife{left:calc(var(--pb-g) + 2%);bottom:clamp(40px,6vw,90px);width:clamp(30px,3vw,52px);rotate:-24deg}

/* footer: the mat torn away from a pin, the paper under it */
.pb-foot{position:relative;z-index:2;background:#f3ead6;--color-background:#f3ead6;--color-foreground:#1c1b18;--color-muted-foreground:#5d5a50;--color-border:rgba(28,27,24,.14);--color-primary:#f26b1d}
.pb-foot-logo{font-size:var(--pb-f3);font-weight:800;letter-spacing:-.03em;line-height:1}

/* preloader */
.pb-pre{position:fixed;inset:0;z-index:80;cursor:pointer;touch-action:none}
.pb-pre-skip{font-size:var(--pb-f1);fill:#6d6a5f;letter-spacing:.02em}
.pb-pre svg{position:absolute;inset:0;overflow:visible}
.pb-pre text{opacity:0;transition:opacity .35s ease}
.pb-pre.is-type text{opacity:1}
.pb-pre-num{font-family:"Bricolage Grotesque","Segoe UI",system-ui,sans-serif;font-weight:800;font-size:var(--pb-f4);fill:var(--pb-ink);font-variant-numeric:tabular-nums}
.pb-pre-hand{font-family:Caveat,"Segoe Print",cursive;font-weight:600;font-size:var(--pb-f3);fill:#3b4f46}

@keyframes pb-lay{from{opacity:0;scale:1.14;text-shadow:0 1px 0 #d8ccb0,1px 2px 0 #c8bb9c,10px 20px 10px rgba(6,26,20,.2),24px 44px 34px rgba(6,26,20,.22)}to{opacity:1;scale:1}}
@keyframes pb-drop{from{opacity:0;translate:0 -26px}to{opacity:1}}
@keyframes pb-rise{from{opacity:0;translate:0 18px}to{opacity:1;translate:0 0}}
@keyframes pb-fade{from{opacity:0}to{opacity:1}}
@keyframes pb-spin{to{transform:rotate(360deg)}}

@media (hover:hover) and (pointer:fine){
.pb-letter:hover .pb-letter-in{scale:1.04;text-shadow:0 1px 0 #d8ccb0,1px 2px 0 #c8bb9c,4px 8px 4px rgba(6,26,20,.3),12px 24px 22px rgba(6,26,20,.3)}
.pb-cta:hover{translate:0 -2px;box-shadow:0 2px 0 rgba(0,0,0,.25),0 16px 28px rgba(6,26,20,.36)}
}

@media (max-width:900px){
.pb-stage{grid-template-columns:1fr;grid-template-rows:auto 1fr;justify-items:center;align-items:start;gap:22px;padding:88px var(--pb-g) 24px;--pb-cw:min(460px,80vw,calc((var(--pb-h) - 360px) * .748))}
.pb-work.is-flip .pb-stage{grid-template-columns:1fr}
.pb-work.is-flip .pb-work-copy{order:0}
.pb-work-copy{justify-self:stretch;gap:10px}
.pb-work-copy .pb-hand{display:none}
.pb-root .pb-knife{display:none}
.pb-steps{grid-template-columns:1fr;max-width:520px}
}
@media (max-width:640px){
.pb-hero{grid-template-rows:1fr auto;padding-bottom:40px}
.pb-hero-foot{flex-direction:column;align-items:flex-start;gap:20px}
.pb-hero-foot .pb-cta{align-self:stretch}
.pb-roll{top:12%;width:76px}
.pb-pencil{top:auto;bottom:calc(var(--pb-g) + 210px);left:auto;right:calc(var(--pb-g) + 4px);width:76px;rotate:-14deg}
.pb-scissors{right:auto;left:calc(var(--pb-g) + 2px);top:calc(50% - 3vw);width:96px;rotate:-24deg}
.pb-hand-hero{left:auto;right:var(--pb-g);top:calc(50% - 46vw)}
.pb-root .pb-knife{display:none}
}
@media (max-height:520px) and (min-width:560px){
.pb-nav{height:60px;padding-top:8px}
.pb-hero{margin-top:-60px;padding:64px var(--pb-g) 56px}
.pb-stage{grid-template-columns:minmax(0,1fr) auto;grid-template-rows:none;justify-items:stretch;align-items:center;gap:28px;padding:64px var(--pb-g) 20px;--pb-cw:min(400px,32vw,calc((var(--pb-h) - 88px) * .748))}
.pb-root .pb-roll,.pb-root .pb-pencil,.pb-root .pb-knife{display:none}
.pb-scissors{top:calc(50% - 64px)}
.pb-work.is-flip .pb-stage{grid-template-columns:auto minmax(0,1fr)}
.pb-work.is-flip .pb-work-copy{order:2}
.pb-book .pb-ui-head{display:none}
.pb-ui{gap:8px;padding:6%}
.pb-foot{padding-bottom:56px}
.pb-hand-hero{display:none}
}
@media (prefers-reduced-motion:reduce){
.pb-root *{animation:none!important;transition-duration:.01s!important}
}
`
