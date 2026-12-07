"use client"

import * as React from "react"

/**
 * Unfold Services Ledger
 *
 * A services section that is a list on purpose and a scene by scroll. Three
 * hairline rows wait collapsed, each with a small numeral and a title. Scroll,
 * and the active row unfolds: its numeral grows into an oversized terracotta
 * figure, the row takes the room the others give up, a photo is drawn open from
 * the right edge with a slow parallax inside it, and the line and tags arrive
 * after it. Then the next row takes over.
 *
 * The job of the interaction: a flat list of services makes you read all of it
 * at once; here you spend your attention on one thing at a time and always see
 * how much is left (a counter and a rail). Clicking or focusing a row moves the
 * scroll to it, so it works without a wheel.
 *
 * The frame scrolls inside itself, never its host. Row sizes are driven through
 * flex-grow and font-size (real layout, no scaled pixels), and the eased value
 * uses time-based damping, so it feels the same at 60 and 144 Hz.
 * No dependencies beyond react.
 */

export type UnfoldService = {
  title: string
  line: string
  tags: string[]
  client: string
  /** File name inside `assets`. */
  image: string
  alt: string
}

export type UnfoldServicesLedgerProps = {
  /** Height of the frame. Give it a definite length; the default fills the viewport. */
  height?: number | string
  /** Small line centred at the top. */
  eyebrow?: string
  /** Two to five rows. Each needs its own picture. */
  services?: UnfoldService[]
  /** The one filled call to action, top right. */
  cta?: { label: string; href: string }
  /** Base URL of the image set. */
  assets?: string
  className?: string
}

const BONE = "#ece5d8"
const INK = "#1c1712"
const TERRA = "#c4502f"
const MUTED = "rgba(28,23,18,0.62)"
const HAIR = "rgba(28,23,18,0.2)"

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap"
const SERIF = '"Instrument Serif", "Iowan Old Style", "Times New Roman", serif'
const SANS = '"Geist", "Helvetica Neue", Arial, sans-serif'
const IMG = "https://kedhar-components.pages.dev/concrete-hall-showroom/"

const DEFAULT_SERVICES: UnfoldService[] = [
  {
    title: "Interface design",
    line: "Product screens and sites drawn as one system, so the tenth page looks like the first.",
    tags: ["Systems", "Prototypes", "Type"],
    client: "Client 1, 2026",
    image: "work-01.webp",
    alt: "A figure in white linen walks past a terracotta wall in hard sun",
  },
  {
    title: "Front-end build",
    line: "Production React and CSS that ships exactly as drawn and stays quick on a phone.",
    tags: ["React", "Accessibility", "Speed"],
    client: "Client 2, 2025",
    image: "work-03.webp",
    alt: "A spiral concrete staircase lit warm from below",
  },
  {
    title: "Motion and scroll",
    line: "Scroll stories and small interactions that each have one job and never get in the way.",
    tags: ["Scroll", "WebGL", "Micro-interactions"],
    client: "Client 3, 2025",
    image: "work-02.webp",
    alt: "A two-tone stone vase on a rough plinth, leaf shadows on the wall",
  },
]

// #region choreography
/** How open row i is when the scroll progress is p (0..1): 1 at its own stop, 0 one stop away. */
export function ulgActivation(p: number, i: number, n: number) {
  const x = p * (n - 1)
  const t = Math.min(1, Math.max(0, 1 - Math.abs(x - i)))
  return t * t * (3 - 2 * t)
}
/** Frame-rate independent damping: two 60 Hz steps equal one 30 Hz step. */
export function ulgDamp(cur: number, target: number, dt: number, tau = 0.45) {
  return cur + (target - cur) * (1 - Math.exp(-dt / tau))
}
/** flex-grow of a row: 1 collapsed, ULG_OPEN open. */
export const ULG_OPEN = 4.6
export function ulgGrow(a: number) {
  return 1 + a * (ULG_OPEN - 1)
}
/** Where the photo and the text arrive inside a row's opening, as ranges of its activation. */
export const ULG_BEATS = { photo: [0.18, 0.78], line: [0.5, 0.86], tags: [0.62, 0.96] }
export function ulgRange(a: number, r: number[]) {
  const t = Math.min(1, Math.max(0, (a - r[0]) / (r[1] - r[0])))
  return t * t * (3 - 2 * t)
}
/** Scroll track length, in frame heights. */
export function ulgTrack(n: number) {
  return 1 + (n - 1) * 0.9
}
// #endregion

const ULG_CSS = `
.ulg-root { position: relative; width: 100%; overflow: hidden; container-type: size; box-sizing: border-box; font-family: "Geist", "Helvetica Neue", Arial, sans-serif; -webkit-font-smoothing: antialiased; }
.ulg-root *, .ulg-root *::before, .ulg-root *::after { box-sizing: border-box; }
.ulg-scroll { position: absolute; inset: 0; overflow-y: auto; overflow-x: hidden; scrollbar-width: none; overscroll-behavior: auto; }
.ulg-scroll::-webkit-scrollbar { display: none; }
.ulg-stage { position: sticky; top: 0; height: 100cqh; padding: clamp(54px, 9cqh, 84px) clamp(16px, 4cqw, 56px) clamp(46px, 8cqh, 68px); display: flex; flex-direction: column; }
.ulg-list { --ulg-min: clamp(24px, 4.4cqh, 38px); --ulg-max: calc(clamp(24px, 4.4cqh, 38px) + clamp(34px, 12cqh, 118px)); list-style: none; margin: 0; padding: 0; flex: 1 1 0; min-height: 0; display: flex; flex-direction: column; border-bottom: 1px solid rgba(28,23,18,0.2); }
.ulg-row { flex: 1 1 0; min-height: 0; overflow: hidden; border-top: 1px solid rgba(28,23,18,0.2); display: flex; flex-direction: column; position: relative; animation: ulg-rise 0.95s cubic-bezier(0.2, 0.7, 0.2, 1) both; animation-delay: calc(var(--i) * 110ms + 120ms); }
.ulg-row::before { content: ""; position: absolute; left: 0; top: -1px; height: 1px; width: 100%; background: #c4502f; transform-origin: left; transform: scaleX(var(--a)); }
.ulg-head { all: unset; box-sizing: border-box; display: grid; grid-template-columns: auto 1fr auto auto; align-items: center; column-gap: clamp(12px, 2.6cqw, 36px); width: 100%; min-height: 44px; padding: clamp(4px, 1cqh, 10px) 0; cursor: pointer; color: #1c1712; flex: 0 0 auto; }
.ulg-head:focus-visible { outline: 2px solid #c4502f; outline-offset: -2px; }
.ulg-num { font-family: "Instrument Serif", "Iowan Old Style", "Times New Roman", serif; font-size: calc(var(--ulg-min) + var(--a) * (var(--ulg-max) - var(--ulg-min))); line-height: 0.9; color: #c4502f; font-variant-numeric: lining-nums; width: calc(var(--ulg-max) * 0.86); white-space: nowrap; }
.ulg-title { font-family: "Instrument Serif", "Iowan Old Style", "Times New Roman", serif; font-size: calc(clamp(19px, 3.2cqh, 28px) + var(--a) * clamp(6px, 2.4cqh, 26px)); line-height: 1.05; letter-spacing: -0.01em; transition: translate 0.55s cubic-bezier(0.2, 0.7, 0.2, 1); }
.ulg-client { font-size: 12px; letter-spacing: 0.04em; color: rgba(28,23,18,0.62); opacity: calc(1 - var(--a) * 0.6); white-space: nowrap; }
.ulg-arrow { width: 18px; height: 18px; color: #1c1712; opacity: calc(0.4 + var(--a) * 0.6); rotate: calc(var(--a) * 90deg); transition: translate 0.55s cubic-bezier(0.2, 0.7, 0.2, 1); }
.ulg-head:hover .ulg-title, .ulg-head:focus-visible .ulg-title { translate: 6px 0; }
.ulg-head:hover .ulg-arrow, .ulg-head:focus-visible .ulg-arrow { translate: 4px 0; }
.ulg-body { flex: 1 1 0; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); column-gap: clamp(16px, 3cqw, 48px); padding: 0 0 clamp(10px, 2cqh, 24px) calc(calc(var(--ulg-max) * 0.86) + clamp(12px, 2.6cqw, 36px)); }
.ulg-copy { align-self: end; display: flex; flex-direction: column; gap: clamp(10px, 2cqh, 20px); min-width: 0; }
.ulg-line { margin: 0; max-width: 34ch; font-size: clamp(14px, 2.2cqh, 18px); line-height: 1.45; color: #1c1712; opacity: var(--t1); translate: 0 calc((1 - var(--t1)) * 14px); }
.ulg-tags { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; opacity: var(--t2); translate: 0 calc((1 - var(--t2)) * 14px); }
.ulg-tags li { font-size: 12px; line-height: 1; padding: 6px 10px; border: 1px solid rgba(28,23,18,0.2); border-radius: 999px; color: #1c1712; background: transparent; }
.ulg-photo { position: relative; min-height: 0; overflow: hidden; clip-path: inset(0 0 0 calc((1 - var(--r)) * 100%)); opacity: min(1, calc(var(--r) * 6)); background: rgba(28,23,18,0.2); }
.ulg-img { position: absolute; left: 0; width: 100%; height: 124%; top: -12%; object-fit: cover; max-width: none; translate: 0 calc(var(--py) * 7%); }
.ulg-top { position: absolute; z-index: 2; left: 0; right: 0; top: 0; height: clamp(54px, 9cqh, 84px); padding: 0 clamp(16px, 4cqw, 56px); display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; pointer-events: none; }
.ulg-eyebrow { grid-column: 2; font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(28,23,18,0.62); }
.ulg-cta { grid-column: 3; justify-self: end; pointer-events: auto; display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 16px; border-radius: 999px; background: #1c1712; color: #ece5d8; font-size: 13px; font-weight: 500; text-decoration: none; transition: background 0.4s cubic-bezier(0.2, 0.7, 0.2, 1); animation: ulg-rise 0.95s cubic-bezier(0.2, 0.7, 0.2, 1) both; animation-delay: 560ms; }
.ulg-cta:hover { background: #c4502f; }
.ulg-cta:focus-visible { outline: 2px solid #c4502f; outline-offset: 3px; }
.ulg-foot { position: absolute; z-index: 2; left: clamp(16px, 4cqw, 56px); bottom: 0; height: clamp(46px, 8cqh, 68px); display: flex; align-items: center; gap: 14px; pointer-events: none; font-size: 12px; color: rgba(28,23,18,0.62); font-variant-numeric: tabular-nums; }
.ulg-count { color: #1c1712; font-weight: 500; letter-spacing: 0.04em; }
.ulg-rail { width: clamp(48px, 10cqw, 96px); height: 1px; background: rgba(28,23,18,0.2); position: relative; }
.ulg-rail-fill { position: absolute; inset: 0; background: #c4502f; transform-origin: left; transform: scaleX(0.33); }
@keyframes ulg-rise { from { opacity: 0; translate: 0 22px; } to { opacity: 1; translate: 0 0; } }
@container (max-width: 620px) {
  .ulg-list { --ulg-max: 78px; }
  .ulg-body { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); row-gap: 12px; padding-left: 0; }
  .ulg-copy { align-self: start; }
  .ulg-line { font-size: 14px; }
  .ulg-client { display: none; }
  .ulg-head { grid-template-columns: auto 1fr auto; }
}
@media (prefers-reduced-motion: reduce) {
  .ulg-row, .ulg-cta { animation: none; }
  .ulg-title, .ulg-arrow { transition: none; }
}
`

function Arrow() {
  return (
    <svg className="ulg-arrow" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M4 9h10M10 5l4 4-4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function UnfoldServicesLedger({
  height = "min(100svh, 900px)",
  eyebrow = "What I make",
  services = DEFAULT_SERVICES,
  cta = { label: "Say hello", href: "#contact" },
  assets = IMG,
  className,
}: UnfoldServicesLedgerProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const scrollRef = React.useRef(null as HTMLDivElement | null)
  const n = services.length

  React.useEffect(() => {
    if (document.querySelector('link[data-ulg-font]')) return
    const link = document.createElement("link")
    link.rel = "stylesheet"
    link.href = FONT_HREF
    link.setAttribute("data-ulg-font", "")
    document.head.appendChild(link)
  }, [])

  React.useEffect(() => {
    const root = rootRef.current
    const sc = scrollRef.current
    if (!root || !sc) return
    const rows = Array.from(root.querySelectorAll(".ulg-row")) as HTMLElement[]
    const heads = Array.from(root.querySelectorAll(".ulg-head")) as HTMLElement[]
    const count = root.querySelector(".ulg-count") as HTMLElement | null
    const fill = root.querySelector(".ulg-rail-fill") as HTMLElement | null
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let target = 0
    let cur = 0
    let raf = 0
    let last = 0

    const read = () => {
      const max = Math.max(1, sc.scrollHeight - sc.clientHeight)
      target = Math.min(1, Math.max(0, sc.scrollTop / max))
    }
    const paint = () => {
      let active = 0
      let best = -1
      rows.forEach((row, i) => {
        const a = ulgActivation(cur, i, n)
        if (a > best) { best = a; active = i }
        const x = cur * (n - 1) - i
        row.style.flexGrow = String(ulgGrow(a))
        row.style.setProperty("--a", a.toFixed(4))
        row.style.setProperty("--r", ulgRange(a, ULG_BEATS.photo).toFixed(4))
        row.style.setProperty("--t1", ulgRange(a, ULG_BEATS.line).toFixed(4))
        row.style.setProperty("--t2", ulgRange(a, ULG_BEATS.tags).toFixed(4))
        row.style.setProperty("--py", Math.max(-1, Math.min(1, x)).toFixed(4))
      })
      heads.forEach((h, i) => h.setAttribute("aria-expanded", i === active ? "true" : "false"))
      if (count) count.textContent = String(active + 1).padStart(2, "0") + " / " + String(n).padStart(2, "0")
      if (fill) fill.style.transform = "scaleX(" + (0.12 + cur * 0.88).toFixed(4) + ")"
    }
    const tick = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60
      last = t
      cur = reduce ? target : ulgDamp(cur, target, dt)
      if (Math.abs(target - cur) < 0.0004) cur = target
      paint()
      if (cur !== target) raf = requestAnimationFrame(tick)
      else { raf = 0; last = 0 }
    }
    const kick = () => {
      read()
      if (!raf) raf = requestAnimationFrame(tick)
    }
    read()
    cur = target
    paint()
    sc.addEventListener("scroll", kick, { passive: true })
    const ro = new ResizeObserver(kick)
    ro.observe(root)
    return () => {
      sc.removeEventListener("scroll", kick)
      ro.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [n])

  const goTo = (i: number) => {
    const sc = scrollRef.current
    if (!sc) return
    const max = Math.max(1, sc.scrollHeight - sc.clientHeight)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    sc.scrollTo({ top: (i / Math.max(1, n - 1)) * max, behavior: reduce ? "auto" : "smooth" })
  }

  return (
    <div
      ref={rootRef}
      className={"ulg-root" + (className ? " " + className : "")}
      data-audit-noscroll=""
      style={{ height, background: BONE, color: INK }}
    >
      <style>{ULG_CSS}</style>
      <div className="ulg-top">
        <span className="ulg-eyebrow">{eyebrow}</span>
        <a className="ulg-cta" href={cta.href}>{cta.label}</a>
      </div>
      <div ref={scrollRef} className="ulg-scroll">
        <div style={{ height: ulgTrack(n) * 100 + "cqh" }}>
          <div className="ulg-stage">
            <ol className="ulg-list">
              {services.map((s, i) => {
                const a = ulgActivation(0, i, n)
                return (
                  <li
                    key={s.title}
                    className="ulg-row"
                    style={{
                      flexGrow: ulgGrow(a),
                      ["--i" as string]: i,
                      ["--a" as string]: a,
                      ["--r" as string]: ulgRange(a, ULG_BEATS.photo),
                      ["--t1" as string]: ulgRange(a, ULG_BEATS.line),
                      ["--t2" as string]: ulgRange(a, ULG_BEATS.tags),
                      ["--py" as string]: 0,
                    }}
                  >
                    <button type="button" className="ulg-head" aria-expanded={i === 0} aria-controls={"ulg-body-" + i} onClick={() => goTo(i)} onFocus={() => goTo(i)}>
                      <span className="ulg-num">{String(i + 1).padStart(2, "0")}</span>
                      <span className="ulg-title">{s.title}</span>
                      <span className="ulg-client">{s.client}</span>
                      <Arrow />
                    </button>
                    <div className="ulg-body" id={"ulg-body-" + i}>
                      <div className="ulg-copy">
                        <p className="ulg-line">{s.line}</p>
                        <ul className="ulg-tags">
                          {s.tags.map((t) => (
                            <li key={t}>{t}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="ulg-photo">
                        <img className="ulg-img" src={assets + s.image} alt={s.alt} style={{ maxWidth: "none" }} />
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      </div>
      <div className="ulg-foot">
        <span className="ulg-count">{"01 / " + String(n).padStart(2, "0")}</span>
        <span className="ulg-rail"><span className="ulg-rail-fill" /></span>
        <span>Scroll to unfold</span>
      </div>
    </div>
  )
}
