"use client"

import * as React from "react"

/* ------------------------------------------------------------------ types */

export type NeonSmearPreloaderProps = {
  /** One line under the counter. */
  label?: string
  /** Play again after the light fades back into the fog. */
  loop?: boolean
  /** Seconds for one full cycle, from empty fog back to empty fog. */
  duration?: number
  /** Drive the clock yourself: seconds into the cycle. Leave unset to run on its own. */
  time?: number
  /** Pass null to skip the Google Fonts link. */
  fontHref?: string | null
  /** Definite length. A percentage collapses when the host gives no height chain. */
  height?: string | number
  /** Called once, when the first cycle reaches 100%. */
  onComplete?: () => void
  className?: string
}

/* --------------------------------------------------------------- timeline */

// #region timeline
const CYCLE = 7.2
const BEATS = { numIn: 0.6, numInEnd: 1.4, countStart: 0.8, countEnd: 5.2, focusStart: 3.3, focusEnd: 5.0, hold: 6.2, total: CYCLE }

function sm(a: number, b: number, x: number) {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return k * k * (3 - 2 * k)
}

/** The tube strikes: two short dips in brightness just as the focus lands. */
function strike(s: number) {
  const dip = (c: number, w: number) => Math.max(0, 1 - Math.abs(s - c) / w)
  return Math.min(1, dip(5.02, 0.05) * 0.7 + dip(5.17, 0.04) * 0.5)
}

/** Everything the scene needs at second s of one cycle (s is already scaled to CYCLE). */
function frameAt(s: number) {
  const out = 1 - sm(BEATS.hold, BEATS.total - 0.2, s)
  return {
    num: sm(BEATS.numIn, BEATS.numInEnd, s) * out,
    focus: sm(BEATS.focusStart, BEATS.focusEnd, s),
    flick: strike(s),
    pct: Math.round(100 * sm(BEATS.countStart, BEATS.countEnd, s)),
  }
}
// #endregion

/* ------------------------------------------------------------------ scene */

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Archivo:wght@700&family=IBM+Plex+Mono:wght@500&display=swap"

const NSP_CSS = `
.nsp-root{position:relative;width:100%;overflow:hidden;isolation:isolate;box-sizing:border-box;
  background:linear-gradient(180deg,#bcd8e8 0%,#9cb8d2 46%,#6f7d9e 100%);color:#0b1020}
.nsp-root *{box-sizing:border-box}
.nsp-stage{position:absolute;left:0;right:0;top:0;bottom:64px}
.nsp-stage svg{position:absolute;inset:0;width:100%;height:100%;max-width:none;display:block}
.nsp-grain{position:absolute;left:-10%;top:-10%;width:120%;height:120%;pointer-events:none;mix-blend-mode:overlay;opacity:.9;max-width:none}
.nsp-grain svg{width:100%;height:100%;display:block;max-width:none}
.nsp-count{position:absolute;left:0;right:0;bottom:0;height:64px;display:flex;align-items:center;justify-content:center;
  font-family:"IBM Plex Mono",ui-monospace,Menlo,monospace;font-size:13px;letter-spacing:.14em;text-transform:uppercase;font-weight:500}
@media (prefers-reduced-motion:no-preference){
  .nsp-grain{animation:nsp-jit .5s steps(1,end) infinite}
}
@keyframes nsp-jit{0%{transform:translate(0,0)}25%{transform:translate(-2.5%,1.5%)}50%{transform:translate(1.5%,-2%)}75%{transform:translate(-1%,2.5%)}100%{transform:translate(0,0)}}
`

const HOT = "#ffdcbc"
const ORANGE = "#ff6a2e"
const SMEAR = "#ff4d1a"

export default function NeonSmearPreloader({
  label = "Kedhareswer, loading",
  loop = true,
  duration = CYCLE,
  time,
  fontHref = FONT_HREF,
  height = "100svh",
  onComplete,
  className,
}: NeonSmearPreloaderProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const rootRef = React.useRef<HTMLDivElement>(null)
  const barRef = React.useRef<HTMLDivElement>(null)
  const onCompleteRef = React.useRef(onComplete)
  onCompleteRef.current = onComplete
  const [pct, setPct] = React.useState(0)

  React.useEffect(() => {
    if (!fontHref || typeof document === "undefined") return
    if (document.querySelector(`link[data-nsp-font="${fontHref}"]`)) return
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = fontHref
    l.setAttribute("data-nsp-font", fontHref)
    document.head.appendChild(l)
  }, [fontHref])

  React.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const numText = root.querySelector<SVGElement>("[data-num]")
    const smearBlur = root.querySelector<SVGElement>("[data-smearblur]")
    const smearG = root.querySelector<SVGElement>("[data-smear]")
    const bloomG = root.querySelector<SVGElement>("[data-bloom]")
    const coreG = root.querySelector<SVGElement>("[data-core]")

    const paint = (sec: number) => {
      const f = frameAt(sec)
      // the bold idea: the light is dragged sideways while the number moves, then the focus pulls
      const sx = 3 + (1 - f.focus) * 34
      if (smearBlur) smearBlur.setAttribute("stdDeviation", `${sx.toFixed(2)} ${(1.5 + (1 - f.focus) * 2).toFixed(2)}`)
      if (smearG) {
        smearG.style.opacity = String((0.95 - f.focus * 0.5) * f.num)
        smearG.setAttribute("transform", `translate(${((1 - f.focus) * 30).toFixed(2)} 0)`)
      }
      const lit = 1 - f.flick
      if (bloomG) bloomG.style.opacity = String((0.45 + f.focus * 0.5) * f.num * lit)
      if (coreG) coreG.style.opacity = String(f.focus * f.focus * f.num * lit)
      if (numText) numText.textContent = String(f.pct).padStart(3, "0") + "%"
      if (barRef.current) {
        barRef.current.setAttribute("aria-valuenow", String(f.pct))
        barRef.current.setAttribute("aria-valuetext", f.pct + "%")
      }
      return f.pct
    }

    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (typeof time === "number") {
      setPct(paint(((time * CYCLE) / duration) % CYCLE))
      return
    }
    if (reduce) {
      setPct(paint(5.6))
      return
    }
    let raf = 0
    let start = 0
    let done = false
    const tick = (now: number) => {
      if (!start) start = now
      const cyc = Math.max(0, (now - start) / 1000) / duration
      const s = !loop && cyc >= 1 ? BEATS.hold - 0.01 : (cyc % 1) * CYCLE
      const p = paint(s)
      if (p === 100 && !done) {
        done = true
        onCompleteRef.current?.()
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [duration, loop, time])

  const id = (n: string) => `nsp-${uid}-${n}`
  const fe = (n: string) => `url(#${id(n)})`

  return (
    <div ref={rootRef} className={`nsp-root${className ? " " + className : ""}`} style={{ height }}>
      <style>{NSP_CSS}</style>
      <div className="nsp-stage" aria-hidden="true">
        <svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid meet">
          <defs>
            <filter id={id("smear")} x="-30%" y="-60%" width="160%" height="220%">
              <feGaussianBlur data-smearblur="" stdDeviation="37 3.5" />
            </filter>
            <filter id={id("bloom")} x="-20%" y="-40%" width="140%" height="180%">
              <feGaussianBlur stdDeviation="14" />
            </filter>
            <filter id={id("core")} x="-10%" y="-20%" width="120%" height="140%">
              <feGaussianBlur stdDeviation="0.8" />
            </filter>
            <text
              id={id("num")}
              data-num=""
              x="500"
              y="316"
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="330"
              fill="none"
              stroke="currentColor"
              strokeWidth="9"
              strokeLinejoin="round"
              style={{ fontFamily: 'Archivo,"Helvetica Neue",Arial,sans-serif', fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
            >
              000%
            </text>
          </defs>

          <g data-smear="" style={{ color: SMEAR, opacity: 0 }} filter={fe("smear")}>
            <use href={`#${id("num")}`} />
          </g>
          <g data-bloom="" style={{ color: ORANGE, opacity: 0 }} filter={fe("bloom")}>
            <use href={`#${id("num")}`} />
          </g>
          <g data-core="" style={{ color: HOT, opacity: 0 }} filter={fe("core")}>
            <use href={`#${id("num")}`} />
          </g>
        </svg>
      </div>

      <div className="nsp-grain" aria-hidden="true">
        <svg width="100%" height="100%">
          <filter id={id("grain")} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter={fe("grain")} />
        </svg>
      </div>

      <div ref={barRef} className="nsp-count" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <span>{label}</span>
      </div>
    </div>
  )
}
