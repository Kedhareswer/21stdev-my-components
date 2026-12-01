"use client"

import * as React from "react"

/* Arc fold logo preloader.
 *
 * The camera starts so close to the mark that one cream stroke fills the frame
 * as a sweeping band. It whips to the arch of the loop, whips again to the
 * stem, and a dot rolls in from the right while the camera pulls back; the
 * last stretch of the stroke folds in as the whole mark comes into view and
 * settles. Then it lets go and plays again.
 *
 * The camera is a transform on an SVG group, so even at eleven times its resting size the
 * stroke is drawn as vector, never a scaled-up bitmap. One clock of CSS
 * keyframes, written in seconds below and turned into percentages.
 */

// #region timeline
export const KAF_CYCLE = 3.9
/** The mark is whole and still. */
export const KAF_SETTLED = 2.4

export const KAF_OUT = "cubic-bezier(0.22, 1, 0.36, 1)"
export const KAF_INOUT = "cubic-bezier(0.65, 0, 0.35, 1)"
/** A whip pan: almost all of the travel in the middle third. */
export const KAF_WHIP = "cubic-bezier(0.7, 0, 0.3, 1)"

/** Camera on the mark: [seconds, focus x, focus y, rotate deg, scale, easing into the next shot]. */
export type KafShot = [number, number, number, number, number, string?]

export const KAF_SHOTS: KafShot[] = [
  // Close on the stem; the dot rolls in while the camera pulls back and the stroke folds in.
  [1.24, 2, 8, -40, 3.9, "cubic-bezier(0.2, 0.7, 0.4, 1)"],
  [1.4, 3, 6.5, -26, 3.5, "linear"],
  [1.98, 3.5, 6, -18, 2.7, "cubic-bezier(0.45, 0, 0.15, 1)"],
  [2.4, 4.45, -0.8, 0, 0.3, undefined],
]

/** A thick ring segment: centre, inner and outer radius, from and to angle (degrees, y down). */
export function kafBand(cx: number, cy: number, r1: number, r2: number, a1: number, a2: number): string {
  const p = (r: number, a: number) => (cx + r * Math.cos((a * Math.PI) / 180)).toFixed(3) + " " + (cy + r * Math.sin((a * Math.PI) / 180)).toFixed(3)
  const big = Math.abs(a2 - a1) > 180 ? 1 : 0
  return "M " + p(r2, a1) + " A " + r2 + " " + r2 + " 0 " + big + " 1 " + p(r2, a2) + " L " + p(r1, a2) + " A " + r1 + " " + r1 + " 0 " + big + " 0 " + p(r1, a1) + " Z"
}

export function kafCamera(x: number, y: number, r: number, s: number): string {
  return "transform:rotate(" + r + "deg) scale(" + s + ") translate(" + -x + "px," + -y + "px);"
}

/** [seconds, declarations, easing of the segment that starts here] */
export type KafStep = [number, string, string?]

export function kafKeyframes(name: string, steps: KafStep[], cycle: number): string {
  let out = "@keyframes " + name + "{"
  for (const s of steps) {
    const pct = Math.round((Math.min(Math.max(s[0], 0), cycle) / cycle) * 100000) / 1000
    out += pct + "%{" + s[1] + (s[2] ? "animation-timing-function:" + s[2] + ";" : "") + "}"
  }
  return out + "}"
}
// #endregion

const T = KAF_CYCLE

// The mark: a looped stroke that rises, turns over and kicks out, and a dot. Mark units, centred on 0.
const STROKE = "M -9 14 C -5 12 -2.5 4 -1.5 -4 C -0.5 -12 6 -16.5 8.5 -10.5 C 10.5 -5 3 1.5 -3.5 1.5 C 3.5 2 7.5 8.5 11.5 14"
const DOT: [number, number, number] = [17.4, 12.6, 2.7]
// The arch of the second shot: half a thick ring standing on two legs that run out of frame.
const ARCH = "M -29 40 V 8 A 29 29 0 0 1 29 8 V 40 H 13 V 8 A 13 13 0 0 0 -13 8 V 40 Z"

function buildKeyframes(): string {
  const IO = KAF_INOUT
  let k = ""
  const g = (x: number, y: number, r: number, sc: number) => "transform:translate(" + x + "px," + y + "px) rotate(" + r + "deg) scale(" + sc + ");"
  // Shot 1: a band of the stroke sweeps across, drifts, and is flung out.
  k += kafKeyframes(
    "kaf-band",
    [
      [0, g(-34, 16, -6, 1) + "opacity:1;", "cubic-bezier(0.15, 0.7, 0.3, 1)"],
      [0.16, g(-6, 8, 10, 1) + "opacity:1;", "linear"],
      [0.44, g(2, 5, 22, 1.04) + "opacity:1;", "cubic-bezier(0.6, 0, 0.9, 0.5)"],
      [0.56, g(-34, 34, 12, 1.1) + "opacity:1;"],
      [0.57, g(-34, 34, 12, 1.1) + "opacity:0;"],
      [T, g(-34, 16, -6, 1) + "opacity:0;"],
    ],
    T,
  )
  // Shot 2: an arch swings in, holds while the camera creeps in, then whips away.
  k += kafKeyframes(
    "kaf-arch",
    [
      [0, g(-46, 14, -60, 0.9) + "opacity:0;"],
      [0.59, g(-46, 14, -60, 0.9) + "opacity:0;"],
      [0.6, g(-46, 14, -60, 0.9) + "opacity:1;", "cubic-bezier(0.15, 0.7, 0.3, 1)"],
      [0.74, g(0, 3, 0, 1) + "opacity:1;", "linear"],
      [1.1, g(0, 2, 2, 1.14) + "opacity:1;", "cubic-bezier(0.6, 0, 0.9, 0.5)"],
      [1.23, g(10, -8, 48, 2.3) + "opacity:1;"],
      [1.24, g(10, -8, 48, 2.3) + "opacity:0;"],
      [T, g(-46, 14, -60, 0.9) + "opacity:0;"],
    ],
    T,
  )
  // Shot 3: the mark itself.
  const cam: KafStep[] = KAF_SHOTS.map((s) => [s[0], kafCamera(s[1], s[2], s[3], s[4]), s[5]] as KafStep)
  const a = KAF_SHOTS[0]
  const z = KAF_SHOTS[KAF_SHOTS.length - 1]
  cam.unshift([0, kafCamera(a[1], a[2], a[3], a[4])])
  cam.push([3.3, kafCamera(z[1], z[2], z[3], z[4]), "cubic-bezier(0.5, 0, 0.75, 0)"], [3.62, kafCamera(z[1], z[2], z[3], 0.27)], [T, kafCamera(z[1], z[2], z[3], 0.27)])
  k += kafKeyframes("kaf-cam", cam, T)
  k += kafKeyframes("kaf-mark", [[0, "opacity:0;"], [1.23, "opacity:0;"], [1.24, "opacity:1;"], [3.3, "opacity:1;", IO], [3.62, "opacity:0;"], [T, "opacity:0;"]], T)
  // Motion blur only while something whips.
  const b = (x: number) => "filter:blur(calc(var(--kaf-u) * " + x + "));"
  k += kafKeyframes("kaf-blur", [[0, b(1.4)], [0.14, b(0)], [0.44, b(0)], [0.55, b(1.8)], [0.62, b(1.6)], [0.74, b(0)], [1.1, b(0)], [1.22, b(1.8)], [1.3, b(0.8)], [1.42, b(0)], [2.02, b(0)], [2.16, b(0.9)], [2.36, b(0)], [T, b(0)]], T)
  // Up close only the stem is there; the rest of the stroke folds in as the camera pulls back.
  k += kafKeyframes("kaf-fold", [[0, "stroke-dashoffset:0.68;"], [1.98, "stroke-dashoffset:0.68;", "cubic-bezier(0.45, 0, 0.15, 1)"], [2.38, "stroke-dashoffset:0;"], [3.62, "stroke-dashoffset:0;"], [3.64, "stroke-dashoffset:0.68;"], [T, "stroke-dashoffset:0.68;"]], T)
  k += kafKeyframes(
    "kaf-dot",
    [
      [0, "transform:translate(16px,-2px) rotate(-220deg);"],
      [1.3, "transform:translate(16px,-2px) rotate(-220deg);", "cubic-bezier(0.2, 0.65, 0.3, 1)"],
      [1.62, "transform:translate(-6px,-6px) rotate(-40deg);", "linear"],
      [1.98, "transform:translate(-6.5px,-6.2px) rotate(-30deg);", "cubic-bezier(0.45, 0, 0.15, 1)"],
      [2.4, "transform:translate(0,0) rotate(0deg);"],
      [3.62, "transform:translate(0,0) rotate(0deg);"],
      [3.64, "transform:translate(16px,-2px) rotate(-220deg);"],
      [T, "transform:translate(16px,-2px) rotate(-220deg);"],
    ],
    T,
  )
  k += kafKeyframes("kaf-glow", [[0, "opacity:0;"], [1.95, "opacity:0;", IO], [2.6, "opacity:1;"], [3.3, "opacity:1;", IO], [3.62, "opacity:0;"], [T, "opacity:0;"]], T)
  return k
}

const CSS =
  ".kaf-root{position:relative;width:100%;overflow:hidden;container-type:size;background:var(--kaf-night);isolation:isolate}" +
  ".kaf-root .kaf-anim{animation-duration:var(--kaf-t);animation-iteration-count:var(--kaf-n);animation-fill-mode:both;animation-timing-function:linear}" +
  ".kaf-stage{position:absolute;inset:0;--kaf-u:min(1cqw,1.6cqh)}" +
  ".kaf-glow{position:absolute;inset:0;background:radial-gradient(70% 80% at 50% 52%,var(--kaf-dusk) 0%,var(--kaf-night) 100%);animation-name:kaf-glow}" +
  ".kaf-svg{position:absolute;inset:0;width:100%;height:100%;overflow:hidden;animation-name:kaf-blur}" +
  ".kaf-shape{fill:var(--kaf-cream)}" +
  ".kaf-shot{transform-box:view-box;transform-origin:0 0}" +
  ".kaf-band{animation-name:kaf-band}" +
  ".kaf-arch{animation-name:kaf-arch}" +
  ".kaf-mark{animation-name:kaf-mark}" +
  ".kaf-cam{transform-box:view-box;transform-origin:0 0;animation-name:kaf-cam}" +
  ".kaf-stroke{fill:none;stroke:var(--kaf-cream);stroke-width:4.4px;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 1;animation-name:kaf-fold}" +
  ".kaf-dot{fill:var(--kaf-cream);transform-box:fill-box;transform-origin:50% 50%;animation-name:kaf-dot}" +
  "@media (prefers-reduced-motion:reduce){.kaf-root .kaf-anim{animation-iteration-count:1;animation-delay:calc(var(--kaf-t) * -0.7);animation-play-state:paused}}"

export interface ArcFoldLogoPreloaderProps {
  /** Accessible name of the mark. */
  label?: string
  /** Stage height. Use a definite length; it is not a percentage chain. */
  height?: number | string
  /** Seconds for one loop. Everything scales with it. */
  duration?: number
  /** Play forever (default) or once, stopping on the finished mark. */
  loop?: boolean
  /** Called once, when the first play-through reaches the finished mark. */
  onComplete?: () => void
  cream?: string
  night?: string
  className?: string
}

export default function ArcFoldLogoPreloader({
  label = "Kedhareswer",
  height = "100svh",
  duration = KAF_CYCLE,
  loop = true,
  onComplete,
  cream = "#ece3bd",
  night = "#0c0f1f",
  className,
}: ArcFoldLogoPreloaderProps) {
  const keyframes = React.useMemo(() => buildKeyframes(), [])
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
    const at = still ? 0 : (KAF_SETTLED / KAF_CYCLE) * duration * 1000
    const id = window.setTimeout(() => onCompleteRef.current && onCompleteRef.current(), at)
    return () => window.clearTimeout(id)
  }, [duration, still])

  const vars = {
    height: height,
    "--kaf-t": duration + "s",
    "--kaf-n": loop ? "infinite" : String((KAF_SETTLED + 0.2) / KAF_CYCLE),
    "--kaf-cream": cream,
    "--kaf-night": night,
    "--kaf-dusk": "color-mix(in srgb, " + night + " 84%, #4a4f8c)",
  } as React.CSSProperties

  return (
    <div className={"kaf-root" + (className ? " " + className : "")} style={vars} role="img" aria-label={label} aria-busy={true}>
      <style>{CSS + keyframes}</style>
      <div className="kaf-stage">
        <div className="kaf-glow kaf-anim" />
        <svg className="kaf-svg kaf-anim" viewBox="-40 -25 80 50" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g className="kaf-shot kaf-band kaf-anim">
            <path className="kaf-shape" d={kafBand(-38, -40, 46, 62, 12, 88)} />
          </g>
          <g className="kaf-shot kaf-arch kaf-anim">
            <path className="kaf-shape" d={ARCH} />
          </g>
          <g className="kaf-mark kaf-anim">
            <g className="kaf-cam kaf-anim">
              <path className="kaf-stroke kaf-anim" d={STROKE} pathLength={1} />
              <circle className="kaf-dot kaf-anim" cx={DOT[0]} cy={DOT[1]} r={DOT[2]} />
            </g>
          </g>
        </svg>
      </div>
    </div>
  )
}
