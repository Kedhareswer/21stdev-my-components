"use client"

import * as React from "react"

/* Stroke interlock logo preloader.
 *
 * On a pale field two outlined strokes swing in from opposite corners, tilted
 * in depth and faint, and lock together into a monogram. The field sinks to
 * navy while the mark eases left; the first half of the wordmark fades in
 * letter by letter in white, the second half follows in the brand blue, and the
 * whole lockup eases back to its resting size. Then it lets go and plays again.
 *
 * One clock of CSS keyframes, written in seconds and turned into percentages,
 * so every layer shares a timeline. Sizes are in --ksi-u, one hundredth of a
 * 16:10 screen fitted into the stage.
 */

// #region timeline
/** One loop, in seconds. The lockup is complete at KSI_SETTLED. */
export const KSI_CYCLE = 3.95
export const KSI_SETTLED = 2.0
export const KSI_LETTER_GAP = 0.065

export const KSI_OUT = "cubic-bezier(0.22, 1, 0.36, 1)"
export const KSI_INOUT = "cubic-bezier(0.65, 0, 0.35, 1)"
/** The strokes overshoot a hair as they lock. */
export const KSI_LOCK = "cubic-bezier(0.3, 1.25, 0.5, 1)"

/** The camera pulls back the whole time: lockup scale at t seconds (laid out at 1, only ever smaller). */
export function ksiZoom(t: number): number {
  return t <= 0 ? 1 : 0.3 + 0.7 * Math.exp(-t / 0.66)
}

/** [seconds, declarations, easing of the segment that starts here] */
export type KsiStep = [number, string, string?]

export function ksiKeyframes(name: string, steps: KsiStep[], cycle: number): string {
  let out = "@keyframes " + name + "{"
  for (const s of steps) {
    const pct = Math.round((Math.min(Math.max(s[0], 0), cycle) / cycle) * 100000) / 1000
    out += pct + "%{" + s[1] + (s[2] ? "animation-timing-function:" + s[2] + ";" : "") + "}"
  }
  return out + "}"
}

/** Where each stroke starts: [dx u, dy u, rotate deg, tilt-x deg, tilt-y deg, scale]. */
export const KSI_FROM: [number, number, number, number, number, number][] = [
  [-5, -6, -12, 30, -38, 1],
  [17, 15, 14, -24, 32, 0.96],
]

export function ksiPose(dx: number, dy: number, rot: number, tx: number, ty: number, sc: number): string {
  return (
    "transform:perspective(calc(var(--ksi-u) * 60)) translate(calc(var(--ksi-u) * " + dx + "),calc(var(--ksi-u) * " + dy + ")) rotate(" + rot + "deg) rotateX(" + tx + "deg) rotateY(" + ty + "deg) scale(" + sc + ");"
  )
}
// #endregion

const T = KSI_CYCLE

function buildKeyframes(first: number, second: number): string {
  const O = KSI_OUT
  const IO = KSI_INOUT
  let k = ""
  k += ksiKeyframes("ksi-night", [[0, "opacity:0;"], [0.62, "opacity:0;", IO], [1.05, "opacity:1;"], [3.35, "opacity:1;", IO], [3.95, "opacity:0;"], [T, "opacity:0;"]], T)
  for (let i = 0; i < 2; i++) {
    const f = KSI_FROM[i]
    const a = i * 0.06
    const home = ksiPose(0, 0, 0, 0, 0, 1)
    const away = ksiPose(f[0], f[1], f[2], f[3], f[4], f[5])
    k += ksiKeyframes(
      "ksi-s" + i,
      [
        [0, away + "opacity:0;"],
        [0.04 + a, away + "opacity:0;", KSI_LOCK],
        [0.56 + a, home + "opacity:1;"],
        [3.3, home + "opacity:1;", IO],
        [3.66, home + "opacity:0;"],
        [3.7, away + "opacity:0;"],
        [T, away + "opacity:0;"],
      ],
      T,
    )
  }
  // Faint at first, the strokes come up to full ink as they lock.
  k += ksiKeyframes("ksi-ink", [[0, "opacity:.32;"], [0.12, "opacity:.32;", IO], [0.62, "opacity:1;"], [T, "opacity:1;"]], T)
  // Two nested one-track grids: the white half opens first and the mark eases left to make room, then the blue half.
  const g = (x: string) => "grid-template-columns:" + x + ";"
  k += ksiKeyframes("ksi-open", [[0, g("0fr")], [0.56, g("0fr"), O], [1.0, g("1fr")], [3.66, g("1fr")], [3.7, g("0fr")], [T, g("0fr")]], T)
  k += ksiKeyframes("ksi-open2", [[0, g("0fr")], [1.0, g("0fr"), O], [1.5, g("1fr")], [3.66, g("1fr")], [3.7, g("0fr")], [T, g("0fr")]], T)
  const letter = (name: string, a: number, i: number) =>
    ksiKeyframes(
      name,
      [
        [0, "opacity:0;filter:blur(calc(var(--ksi-u) * 1.2));transform:translateX(calc(var(--ksi-u) * " + (1.2 + i * 0.25) + "));"],
        [a, "opacity:0;filter:blur(calc(var(--ksi-u) * 1.2));transform:translateX(calc(var(--ksi-u) * " + (1.2 + i * 0.25) + "));", O],
        [a + 0.42, "opacity:1;filter:blur(0);transform:translateX(0);"],
        [3.3, "opacity:1;filter:blur(0);transform:translateX(0);", IO],
        [3.62, "opacity:0;filter:blur(calc(var(--ksi-u) * 0.7));transform:translateX(0);"],
        [T, "opacity:0;filter:blur(calc(var(--ksi-u) * 1.2));transform:translateX(calc(var(--ksi-u) * 3));"],
      ],
      T,
    )
  for (let i = 0; i < first; i++) k += letter("ksi-a" + i, 0.6 + i * KSI_LETTER_GAP, i)
  for (let i = 0; i < second; i++) k += letter("ksi-b" + i, 1.04 + i * KSI_LETTER_GAP, i)
  // Laid out large, it eases back to rest (only ever scaled down).
  const zoom: KsiStep[] = []
  for (let t = 0; t <= 2.4 + 1e-9; t += 0.1) zoom.push([t, "transform:scale(" + ksiZoom(t).toFixed(4) + ");"])
  const rest = "transform:scale(" + ksiZoom(2.4).toFixed(4) + ");"
  zoom.push([3.66, rest], [3.7, "transform:scale(1);"], [T, "transform:scale(1);"])
  k += ksiKeyframes("ksi-zoom", zoom, T)
  return k
}

const CSS =
  ".ksi-root{position:relative;width:100%;overflow:hidden;container-type:size;background:var(--ksi-pale);isolation:isolate}" +
  ".ksi-root *{box-sizing:border-box}" +
  ".ksi-root .ksi-anim{animation-duration:var(--ksi-t);animation-iteration-count:var(--ksi-n);animation-fill-mode:both;animation-timing-function:linear}" +
  ".ksi-stage{position:absolute;inset:0;--ksi-u:min(1cqw,1.6cqh)}" +
  ".ksi-day{position:absolute;inset:0;background:radial-gradient(90% 80% at 30% 20%,var(--ksi-warm) 0%,transparent 70%),linear-gradient(160deg,var(--ksi-pale),var(--ksi-cool))}" +
  ".ksi-night{position:absolute;inset:0;background:radial-gradient(80% 70% at 45% 40%,var(--ksi-dusk) 0%,var(--ksi-navy) 60%,var(--ksi-deep) 100%);animation-name:ksi-night}" +
  ".ksi-center{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}" +
  ".ksi-zoom{flex:none;display:flex;align-items:center;transform-origin:50% 50%;animation-name:ksi-zoom}" +
  ".ksi-mark{position:relative;flex:none;width:calc(var(--ksi-u) * 32.3);height:calc(var(--ksi-u) * 38)}" +
  ".ksi-s{position:absolute;top:0;left:calc(var(--ksi-u) * -2.85);width:calc(var(--ksi-u) * 38);height:calc(var(--ksi-u) * 38);transform-origin:50% 50%;overflow:visible}" +
  ".ksi-s path{fill:none;stroke-linecap:round;stroke-linejoin:round}.ksi-s rect{fill:var(--ksi-blue)}" +
  ".ksi-ink{position:absolute;inset:0;animation-name:ksi-ink}" +
  ".ksi-word{display:grid;animation-name:ksi-open}" +
  ".ksi-word2{display:grid;animation-name:ksi-open2}" +
  ".ksi-clip{min-width:0;overflow:visible;display:flex;align-items:baseline}" +
  ".ksi-word{font-family:var(--ksi-font);font-weight:700;font-size:calc(var(--ksi-u) * 25);line-height:1;letter-spacing:-.01em;white-space:nowrap}" +
  ".ksi-type{display:flex;align-items:baseline;white-space:nowrap;padding-left:calc(var(--ksi-u) * 8.85);font-family:var(--ksi-font);font-weight:700;font-size:calc(var(--ksi-u) * 25);line-height:1;letter-spacing:-.01em}" +
  ".ksi-l{display:inline-block;color:var(--ksi-white)}" +
  ".ksi-l.ksi-two{color:var(--ksi-blue)}" +
  ".ksi-gap{display:inline-block;width:.08em}" +
  "@media (prefers-reduced-motion:reduce){.ksi-root .ksi-anim{animation-iteration-count:1;animation-delay:calc(var(--ksi-t) * -0.55);animation-play-state:paused}}"

export interface StrokeInterlockLogoPreloaderProps {
  /** First half of the wordmark, set in white. */
  word?: string
  /** Second half, set in the brand blue. */
  accent?: string
  /** Stage height. Use a definite length; it is not a percentage chain. */
  height?: number | string
  /** Seconds for one loop. Everything scales with it. */
  duration?: number
  /** Play forever (default) or once, stopping on the finished lockup. */
  loop?: boolean
  /** Called once, when the first play-through reaches the finished lockup. */
  onComplete?: () => void
  blue?: string
  navy?: string
  pale?: string
  fontFamily?: string
  className?: string
}

export default function StrokeInterlockLogoPreloader({
  word = "Kedhar",
  accent = "eswer",
  height = "100svh",
  duration = KSI_CYCLE,
  loop = true,
  onComplete,
  blue = "#2b5cff",
  navy = "#0a1024",
  pale = "#dfe0e5",
  fontFamily = "'Avenir Next', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
  className,
}: StrokeInterlockLogoPreloaderProps) {
  const a = Array.from(word)
  const b = Array.from(accent)
  const keyframes = React.useMemo(() => buildKeyframes(a.length, b.length), [a.length, b.length])
  const uid = "ksi" + React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const onCompleteRef = React.useRef(onComplete)
  onCompleteRef.current = onComplete
  const [still, setStill] = React.useState(false)

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const read = () => setStill(mq.matches)
    read()
    mq.addEventListener("change", read)
    return () => mq.removeEventListener("change", read)
  }, [])

  React.useEffect(() => {
    const at = still ? 0 : (KSI_SETTLED / KSI_CYCLE) * duration * 1000
    const id = window.setTimeout(() => onCompleteRef.current && onCompleteRef.current(), at)
    return () => window.clearTimeout(id)
  }, [duration, still])

  const vars = {
    height: height,
    "--ksi-t": duration + "s",
    "--ksi-n": loop ? "infinite" : String((KSI_SETTLED + 0.2) / KSI_CYCLE),
    "--ksi-blue": blue,
    "--ksi-navy": navy,
    "--ksi-deep": "color-mix(in srgb, " + navy + " 55%, #000)",
    "--ksi-dusk": "color-mix(in srgb, " + navy + " 78%, " + blue + ")",
    "--ksi-pale": pale,
    "--ksi-warm": "color-mix(in srgb, " + pale + " 70%, #f3e6d2)",
    "--ksi-cool": "color-mix(in srgb, " + pale + " 82%, #8f9ab8)",
    "--ksi-white": "#f4f5f8",
    "--ksi-font": fontFamily,
  } as React.CSSProperties

  const strokes = [
    // A rounded frame open at the bottom right, curling into a swash.
    "M 66 14 H 28 Q 14 14 14 28 V 72 Q 14 86 28 86 H 30 C 42 86 44 66 54 56 C 62 48 74 46 74 34 C 74 24 64 22 58 30",
    // The corner that closes it.
    "M 86 44 V 72 Q 86 86 72 86 H 50",
  ]

  return (
    <div className={"ksi-root" + (className ? " " + className : "")} style={vars} role="img" aria-label={word + accent} aria-busy={true}>
      <style>{CSS + keyframes}</style>
      <div className="ksi-stage">
        <div className="ksi-day" />
        <div className="ksi-night ksi-anim" />
        <div className="ksi-center">
          <div className="ksi-zoom ksi-anim">
            <div className="ksi-mark">
              <div className="ksi-ink ksi-anim">
                {strokes.map((d, i) => (
                  <svg key={i} className="ksi-s ksi-anim" viewBox="0 0 100 100" style={{ animationName: "ksi-s" + i }} aria-hidden="true">
                    <mask id={uid + "m" + i} maskUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="120">
                      <path d={d} stroke="#fff" strokeWidth={15} />
                      <path d={d} stroke="#000" strokeWidth={6} />
                    </mask>
                    <rect x="-10" y="-10" width="120" height="120" mask={"url(#" + uid + "m" + i + ")"} />
                  </svg>
                ))}
              </div>
            </div>
            <div className="ksi-word ksi-anim">
              <div className="ksi-clip" aria-hidden="true">
                <div className="ksi-type">
                  {a.map((ch, i) => (
                    <span key={"a" + i} className="ksi-l ksi-anim" style={{ animationName: "ksi-a" + i }}>
                      {ch}
                    </span>
                  ))}
                </div>
                <div className="ksi-word2 ksi-anim">
                  <div className="ksi-clip">
                    <span className="ksi-gap" />
                    {b.map((ch, i) => (
                      <span key={"b" + i} className="ksi-l ksi-two ksi-anim" style={{ animationName: "ksi-b" + i }}>
                        {ch}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
