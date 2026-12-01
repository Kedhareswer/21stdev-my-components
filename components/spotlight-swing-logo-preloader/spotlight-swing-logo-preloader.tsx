"use client"

import * as React from "react"

/* Spotlight swing logo preloader.
 *
 * A lamp shade hangs in the dark and throws a warm cone onto a two-word line:
 * the letters in its pool burn gold, the rest stay dim. The line streaks away
 * to the left, the logo slides in from the right in its place, and the lamp
 * swings across to light it from the other side. Then the lamp drifts off, the
 * light goes, and the logo is left standing in plain white. Then it lets go
 * and plays again.
 *
 * The lamp's travel is one list of poses below. Its transform and the gold pool
 * on the type are both sampled from that list at the same instants, so the pool
 * always sits exactly where the beam lands. One clock of CSS keyframes; sizes
 * in --kss-u, a hundredth of a 16:10 screen fitted into the stage.
 */

// #region timeline
export const KSS_CYCLE = 4.3
/** The logo stands alone in white. */
export const KSS_SETTLED = 3.15
/** Height of the shade above the line of type, in u. */
export const KSS_DROP = 18

/** Lamp poses: [seconds, x u from centre, tilt deg (positive points the beam left), easing into the next pose]. */
export type KssPose = [number, number, number, string?]

export const KSS_LAMP: KssPose[] = [
  [0, 66, 58, "cubic-bezier(0.2, 0.6, 0.3, 1)"],
  [0.62, 27, 40, "cubic-bezier(0.45, 0, 0.55, 1)"],
  [0.82, 25, 37, "cubic-bezier(0.55, 0, 0.3, 1)"],
  [1.32, -13, -31, "cubic-bezier(0.3, 0, 0.5, 1)"],
  [1.86, -11, -27, "cubic-bezier(0.45, 0, 0.55, 1)"],
  [2.3, -15, -33, "cubic-bezier(0.5, 0, 0.6, 1)"],
  [2.82, -32, -10, "cubic-bezier(0.5, 0, 0.75, 0.3)"],
  [3.1, -66, 4, undefined],
  [3.96, -66, 4, undefined],
  [3.98, 66, 58, undefined],
  [KSS_CYCLE, 66, 58, undefined],
]

/** Value of cubic-bezier(x1, y1, x2, y2) at progress x. */
export function kssBezier(e: string | undefined, x: number): number {
  if (!e) return x
  const m = e.match(/cubic-bezier\(([^)]+)\)/)
  if (!m) return x
  const [x1, y1, x2, y2] = m[1].split(",").map(Number)
  let lo = 0
  let hi = 1
  for (let i = 0; i < 30; i++) {
    const t = (lo + hi) / 2
    const bx = 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t
    if (bx < x) lo = t
    else hi = t
  }
  const t = (lo + hi) / 2
  return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t
}

/** The lamp at time t: its x, its tilt and where its beam meets the line of type. */
export function kssLampAt(t: number): { x: number; tilt: number; hit: number } {
  let i = 0
  while (i < KSS_LAMP.length - 2 && KSS_LAMP[i + 1][0] <= t) i++
  const a = KSS_LAMP[i]
  const b = KSS_LAMP[i + 1]
  const f = b[0] > a[0] ? Math.min(Math.max((t - a[0]) / (b[0] - a[0]), 0), 1) : 1
  const e = kssBezier(a[3], f)
  const x = a[1] + (b[1] - a[1]) * e
  const tilt = a[2] + (b[2] - a[2]) * e
  return { x: x, tilt: tilt, hit: x - KSS_DROP * Math.tan((tilt * Math.PI) / 180) }
}

/** [seconds, declarations, easing of the segment that starts here] */
export type KssStep = [number, string, string?]

export function kssKeyframes(name: string, steps: KssStep[], cycle: number): string {
  let out = "@keyframes " + name + "{"
  for (const s of steps) {
    const pct = Math.round((Math.min(Math.max(s[0], 0), cycle) / cycle) * 100000) / 1000
    out += pct + "%{" + s[1] + (s[2] ? "animation-timing-function:" + s[2] + ";" : "") + "}"
  }
  return out + "}"
}
// #endregion

const T = KSS_CYCLE
const U = (n: number) => "calc(var(--kss-u) * " + Math.round(n * 1000) / 1000 + ")"

function buildKeyframes(): string {
  const IO = "cubic-bezier(0.65, 0, 0.35, 1)"
  const OUT = "cubic-bezier(0.22, 1, 0.36, 1)"
  let k = ""
  // Lamp and pool, sampled together.
  const lamp: KssStep[] = []
  const pool: KssStep[] = []
  const n = Math.round(T / 0.04)
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * T
    const p = kssLampAt(t)
    // Parked out of frame, the lamp is hidden too, so its jump back to the right is never seen.
    const away = t > 3.15 && t < 4.1 ? 0 : 1
    lamp.push([t, "transform:translateX(" + U(p.x) + ") rotate(" + p.tilt.toFixed(2) + "deg);opacity:" + away + ";"])
    pool.push([t, "background-position:calc(50% + " + U(p.hit) + ") 50%;"])
  }
  k += kssKeyframes("kss-lamp", lamp, T)
  k += kssKeyframes("kss-pool", pool, T)
  // The light itself: up while the lamp is in frame, gone as it leaves.
  k += kssKeyframes("kss-light", [[0, "opacity:0;"], [0.2, "opacity:0;", IO], [0.6, "opacity:1;"], [2.6, "opacity:1;", IO], [3.05, "opacity:0;"], [T, "opacity:0;"]], T)
  // A streak: the copy and two fading ghosts trailing it.
  const streak = (name: string, steps: [number, number, number, string?][]) =>
    kssKeyframes(
      name,
      steps.map((s) => [s[0], "transform:translateX(" + U(s[1]) + ");opacity:" + s[2] + ";", s[3]] as KssStep),
      T,
    )
  k += streak("kss-tag", [[0, 0, 0], [0.12, 0, 0, IO], [0.5, 0, 1], [0.82, 0, 1, "cubic-bezier(0.6, 0, 0.85, 0.4)"], [1.08, -46, 0], [T, 0, 0]])
  k += streak("kss-tag-g1", [[0, 0, 0], [0.86, 0, 0, "cubic-bezier(0.6, 0, 0.85, 0.4)"], [0.96, -10, 0.32], [1.1, -42, 0], [T, 0, 0]])
  k += streak("kss-tag-g2", [[0, 0, 0], [0.9, 0, 0, "cubic-bezier(0.6, 0, 0.85, 0.4)"], [1.0, -18, 0.18], [1.12, -38, 0], [T, 0, 0]])
  k += streak("kss-logo", [[0, 30, 0], [0.98, 30, 0, OUT], [1.3, 0, 1], [3.6, 0, 1, IO], [3.93, 0, 0], [T, 30, 0]])
  k += streak("kss-logo-g1", [[0, 30, 0], [1.0, 30, 0, OUT], [1.1, 9, 0.34], [1.3, 0, 0], [T, 30, 0]])
  k += streak("kss-logo-g2", [[0, 30, 0], [1.02, 30, 0, OUT], [1.14, 14, 0.2], [1.3, 0, 0], [T, 30, 0]])
  // Once the light has gone the logo stands in plain white.
  k += kssKeyframes("kss-white", [[0, "opacity:0;"], [2.4, "opacity:0;", IO], [2.85, "opacity:1;"], [T, "opacity:1;"]], T)
  const tagBlur = (x: number) => "filter:blur(" + U(x) + ");"
  k += kssKeyframes("kss-smear", [[0, tagBlur(0.6)], [0.4, tagBlur(0)], [0.86, tagBlur(0), "cubic-bezier(0.6, 0, 0.85, 0.4)"], [1.08, tagBlur(0.9)], [T, tagBlur(0.6)]], T)
  k += kssKeyframes("kss-focus", [[0, tagBlur(0.9)], [0.98, tagBlur(0.9), OUT], [1.32, tagBlur(0)], [T, tagBlur(0)]], T)
  return k
}

const CSS =
  ".kss-root{position:relative;width:100%;overflow:hidden;container-type:size;background:var(--kss-night);isolation:isolate}" +
  ".kss-root *{box-sizing:border-box}" +
  ".kss-root .kss-anim{animation-duration:var(--kss-t);animation-iteration-count:var(--kss-n);animation-fill-mode:both;animation-timing-function:linear}" +
  ".kss-stage{position:absolute;inset:0;--kss-u:min(1cqw,1.6cqh)}" +
  ".kss-wall{position:absolute;inset:0;background:radial-gradient(90% 70% at 50% 40%,var(--kss-wall) 0%,var(--kss-night) 100%)}" +
  ".kss-lamp{position:absolute;left:50%;top:calc(50% + var(--kss-u) * " + (4 - KSS_DROP) + ");width:0;height:0;animation-name:kss-lamp}" +
  ".kss-beam{position:absolute;left:calc(var(--kss-u) * -22);top:0;width:calc(var(--kss-u) * 44);height:calc(var(--kss-u) * 34);clip-path:polygon(43% 0,57% 0,100% 100%,0 100%);background:linear-gradient(to bottom,var(--kss-beam) 0%,transparent 92%)}" +
  ".kss-soft{position:absolute;left:0;top:0;filter:blur(calc(var(--kss-u) * 1.2));mix-blend-mode:screen;animation-name:kss-light}" +
  ".kss-shade{position:absolute;left:calc(var(--kss-u) * -10);top:calc(var(--kss-u) * -7.5);width:calc(var(--kss-u) * 20);height:calc(var(--kss-u) * 9.33);overflow:visible}" +
  ".kss-cord{position:absolute;left:-1px;bottom:calc(var(--kss-u) * 6.9);width:2px;height:100cqh;background:linear-gradient(to top,var(--kss-cord),transparent)}" +
  ".kss-glowing{animation-name:kss-light}" +
  ".kss-hot{position:absolute;left:calc(var(--kss-u) * -9);top:calc(var(--kss-u) * -1.5);width:calc(var(--kss-u) * 18);height:calc(var(--kss-u) * 8);border-radius:50%;background:radial-gradient(closest-side,var(--kss-beam),transparent);filter:blur(calc(var(--kss-u) * 0.8));mix-blend-mode:screen}" +
  ".kss-line{position:absolute;left:0;right:0;top:calc(50% + var(--kss-u) * 4);transform:translateY(-50%)}" +
  ".kss-row{display:flex;align-items:baseline;justify-content:center;white-space:nowrap;font-family:var(--kss-font);line-height:1}" +
  ".kss-layer{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}" +
  ".kss-tagline{font-size:calc(var(--kss-u) * 5);letter-spacing:.06em;gap:.5em}" +
  ".kss-tagline .kss-thin{font-weight:300}" +
  ".kss-tagline .kss-bold{font-weight:800}" +
  ".kss-logo{font-size:calc(var(--kss-u) * 9.5);font-weight:800;letter-spacing:.01em}" +
  ".kss-tag{display:inline-flex;flex-direction:column;align-self:center;margin-left:.3em;font-size:calc(var(--kss-u) * 2.1);font-weight:600;letter-spacing:.06em;line-height:1.2}" +
  ".kss-tag i{font-style:normal;display:block;width:1.6em;height:.14em;margin-bottom:.3em;background:currentColor}" +
  ".kss-dim{color:var(--kss-dim)}" +
  ".kss-white{color:var(--kss-white);animation-name:kss-white}" +
  ".kss-lit{color:transparent;-webkit-background-clip:text;background-clip:text;background-image:radial-gradient(calc(var(--kss-u) * 16) calc(var(--kss-u) * 14) at 50% 50%,var(--kss-gold) 0%,var(--kss-gold) 35%,transparent 100%);background-size:200% 200%;background-repeat:no-repeat;text-shadow:none;animation-name:kss-pool,kss-light}" +
  ".kss-bloom{filter:blur(calc(var(--kss-u) * 0.7));opacity:.85}" +
  ".kss-move{will-change:transform,opacity}" +
  "@media (prefers-reduced-motion:reduce){.kss-root .kss-anim{animation-iteration-count:1;animation-delay:calc(var(--kss-t) * -0.76);animation-play-state:paused}}"

export interface SpotlightSwingLogoPreloaderProps {
  /** The line the lamp lights first: a light word and a heavy one. */
  lead?: string
  strong?: string
  /** The logo that slides in, and the small tag beside it. */
  logo?: string
  tag?: string
  /** Stage height. Use a definite length; it is not a percentage chain. */
  height?: number | string
  /** Seconds for one loop. Everything scales with it. */
  duration?: number
  /** Play forever (default) or once, stopping on the white logo. */
  loop?: boolean
  /** Called once, when the first play-through leaves the logo in white. */
  onComplete?: () => void
  gold?: string
  night?: string
  fontFamily?: string
  className?: string
}

export default function SpotlightSwingLogoPreloader({
  lead = "Quietly",
  strong = "Unmissable",
  logo = "KDR",
  tag = "studio",
  height = "100svh",
  duration = KSS_CYCLE,
  loop = true,
  onComplete,
  gold = "#f3c25b",
  night = "#0f0e0b",
  fontFamily = "'Avenir Next', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
  className,
}: SpotlightSwingLogoPreloaderProps) {
  const keyframes = React.useMemo(() => buildKeyframes(), [])
  const rim = "kss" + React.useId().replace(/[^a-zA-Z0-9]/g, "")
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
    const at = still ? 0 : (KSS_SETTLED / KSS_CYCLE) * duration * 1000
    const id = window.setTimeout(() => onCompleteRef.current && onCompleteRef.current(), at)
    return () => window.clearTimeout(id)
  }, [duration, still])

  const vars = {
    height: height,
    "--kss-t": duration + "s",
    "--kss-n": loop ? "infinite" : String((KSS_SETTLED + 0.2) / KSS_CYCLE),
    "--kss-gold": gold,
    "--kss-beam": "color-mix(in srgb, " + gold + " 34%, transparent)",
    "--kss-night": night,
    "--kss-wall": "color-mix(in srgb, " + night + " 88%, " + gold + ")",
    "--kss-dim": "color-mix(in srgb, " + night + " 62%, #d8d2c4)",
    "--kss-white": "#f1ede4",
    "--kss-cord": "color-mix(in srgb, " + night + " 70%, #d8d2c4)",
    "--kss-font": fontFamily,
  } as React.CSSProperties

  const tagline = (
    <>
      <span className="kss-thin">{lead}</span>
      <span className="kss-bold">{strong}</span>
    </>
  )
  const mark = (
    <>
      <span>{logo}</span>
      <span className="kss-tag">
        <i />
        {tag}
      </span>
    </>
  )
  const tagLayers = [
    ["kss-tag-g2", 0],
    ["kss-tag-g1", 0],
    ["kss-tag", 1],
  ] as const
  const logoLayers = [
    ["kss-logo-g2", 0],
    ["kss-logo-g1", 0],
    ["kss-logo", 1],
  ] as const

  return (
    <div className={"kss-root" + (className ? " " + className : "")} style={vars} role="img" aria-label={logo + " " + tag} aria-busy={true}>
      <style>{CSS + keyframes}</style>
      <div className="kss-stage">
        <div className="kss-wall" />
        <div className="kss-line" aria-hidden="true">
          <div className="kss-smear kss-anim" style={{ position: "relative", height: "calc(var(--kss-u) * 6)", animationName: "kss-smear" }}>
            {tagLayers.map(([name, full]) => (
              <div key={name} className="kss-layer kss-move kss-anim" style={{ animationName: name }}>
                <div className="kss-row kss-tagline kss-dim">{tagline}</div>
                {full ? (
                  <>
                    <div className="kss-layer kss-bloom">
                      <div className="kss-row kss-tagline kss-lit kss-anim" style={{ width: "100%" }}>
                        {tagline}
                      </div>
                    </div>
                    <div className="kss-layer">
                      <div className="kss-row kss-tagline kss-lit kss-anim" style={{ width: "100%" }}>
                        {tagline}
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
            ))}
          </div>
        </div>
        <div className="kss-line" aria-hidden="true">
          <div className="kss-anim" style={{ position: "relative", height: "calc(var(--kss-u) * 11)", animationName: "kss-focus" }}>
            {logoLayers.map(([name, full]) => (
              <div key={name} className="kss-layer kss-move kss-anim" style={{ animationName: name }}>
                <div className="kss-row kss-logo kss-dim">{mark}</div>
                {full ? (
                  <>
                    <div className="kss-layer">
                      <div className="kss-row kss-logo kss-white kss-anim">{mark}</div>
                    </div>
                    <div className="kss-layer kss-bloom">
                      <div className="kss-row kss-logo kss-lit kss-anim" style={{ width: "100%" }}>
                        {mark}
                      </div>
                    </div>
                    <div className="kss-layer">
                      <div className="kss-row kss-logo kss-lit kss-anim" style={{ width: "100%" }}>
                        {mark}
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
            ))}
          </div>
        </div>
        <div className="kss-lamp kss-anim" aria-hidden="true">
          <div className="kss-soft kss-anim">
            <div className="kss-beam" />
          </div>
          <div className="kss-hot kss-glowing kss-anim" />
          <div className="kss-cord" />
          <svg className="kss-shade" viewBox="0 0 150 70" aria-hidden="true">
            <defs>
              <linearGradient id={rim} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={gold} stopOpacity="0.95" />
                <stop offset="0.5" stopColor={gold} stopOpacity="0.35" />
                <stop offset="1" stopColor={gold} stopOpacity="0.85" />
              </linearGradient>
            </defs>
            <path d="M 66 6 L 84 6 Q 92 8 98 18 L 140 52 Q 75 66 10 52 L 52 18 Q 58 8 66 6 Z" fill={night} stroke={"url(#" + rim + ")"} strokeWidth="2.4" strokeLinejoin="round" />
            <ellipse className="kss-glowing kss-anim" cx="75" cy="55" rx="62" ry="6" fill={gold} opacity="0.9" />
          </svg>
        </div>
      </div>
    </div>
  )
}
