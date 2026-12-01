"use client"

import * as React from "react"

/* Rolling trail logo preloader.
 *
 * A line of copy sits on a pale lilac field with a shaded ball resting in the
 * gap between its two halves. The words blur away and the ball lifts off,
 * rolling up and round in a loop; the lilac trail it leaves behind is the mark.
 * The trail firms up and settles to size, the field sinks to violet, the
 * wordmark rises under the mark, and then mark and word swing into a single
 * line. Then it lets go and plays again.
 *
 * The loop is one path built from cubic segments below. The trail is that path
 * drawn by its dash offset, and the ball's keyframes are sampled from the same
 * path at the same progress, so ball and trail can never drift apart. One
 * clock of CSS keyframes; sizes in --krt-u, a hundredth of a 16:10 screen.
 */

// #region timeline
export const KRT_CYCLE = 5.1
/** Ball lifts off, trail starts. */
export const KRT_LIFT = 0.95
/** Trail closes. */
export const KRT_DRAWN = 1.75
/** The lockup is complete. */
export const KRT_SETTLED = 3.3
/** The drawn loop is this many times its resting size. */
export const KRT_BIG = 1.5
/** The trail stops this far along; the ball rolls on alone and comes to rest as the dot. */
export const KRT_TRAIL = 0.94

export const KRT_OUT = "cubic-bezier(0.22, 1, 0.36, 1)"
export const KRT_INOUT = "cubic-bezier(0.65, 0, 0.35, 1)"

type Pt = [number, number]
type Cubic = [Pt, Pt, Pt, Pt]

/** The lasso, in u at drawn size, starting at the ball's rest (0, 0): a tail rising into a ring that curls in on itself. */
export function krtPath(): Cubic[] {
  const r = 7 * KRT_BIG
  const c = krtRing()
  const at = (deg: number, rr: number): Pt => [c[0] + rr * Math.cos((deg * Math.PI) / 180), c[1] + rr * Math.sin((deg * Math.PI) / 180)]
  const tan = (deg: number): Pt => [-Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)]
  const a0 = 200
  const p0 = at(a0, r)
  const t0 = tan(a0)
  const out: Cubic[] = [[[0, 0], [0, -2.4 * KRT_BIG], [p0[0] - 2.2 * KRT_BIG * t0[0], p0[1] - 2.2 * KRT_BIG * t0[1]], p0]]
  // A full turn at the ring's radius, then a quarter turn spiralling in to where the ball comes to rest.
  const radii = [r, r, r, r, r, 0.6 * r]
  let a = a0
  for (let i = 0; i < radii.length - 1; i++) {
    const b = a + 90
    const kk = (4 / 3) * Math.tan(Math.PI / 8)
    const r1 = radii[i]
    const r2 = radii[i + 1]
    const pa = at(a, r1)
    const pb = at(b, r2)
    const ta = tan(a)
    const tb = tan(b)
    out.push([pa, [pa[0] + kk * r1 * ta[0], pa[1] + kk * r1 * ta[1]], [pb[0] - kk * r2 * tb[0], pb[1] - kk * r2 * tb[1]], pb])
    a = b
  }
  return out
}

/** Centre of the ring. */
export function krtRing(): Pt {
  return [7.4 * KRT_BIG, -6.2 * KRT_BIG]
}

function bez(q: Cubic, t: number): Pt {
  const u = 1 - t
  return [
    u * u * u * q[0][0] + 3 * u * u * t * q[1][0] + 3 * u * t * t * q[2][0] + t * t * t * q[3][0],
    u * u * u * q[0][1] + 3 * u * u * t * q[1][1] + 3 * u * t * t * q[2][1] + t * t * t * q[3][1],
  ]
}

/** Points along the path, evenly spaced by length: index i is at fraction i / (n - 1). */
export function krtSamples(n: number): Pt[] {
  const fine: Pt[] = []
  for (const q of krtPath()) for (let i = 0; i < 400; i++) fine.push(bez(q, i / 400))
  const segs = krtPath()
  fine.push(segs[segs.length - 1][3])
  const len: number[] = [0]
  for (let i = 1; i < fine.length; i++) len.push(len[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]))
  const total = len[len.length - 1]
  const out: Pt[] = []
  let j = 0
  for (let i = 0; i < n; i++) {
    const want = (total * i) / (n - 1)
    while (j < len.length - 2 && len[j + 1] < want) j++
    const f = len[j + 1] > len[j] ? (want - len[j]) / (len[j + 1] - len[j]) : 0
    out.push([fine[j][0] + (fine[j + 1][0] - fine[j][0]) * f, fine[j][1] + (fine[j + 1][1] - fine[j][1]) * f])
  }
  return out
}

/** cubic-bezier(0.45, 0, 0.3, 1): the ball eases off, rolls, and eases in to the close. */
export function krtDraw(x: number): number {
  if (x <= 0) return 0
  if (x >= 1) return 1
  const u = x
  let lo = 0
  let hi = 1
  for (let i = 0; i < 28; i++) {
    const m = (lo + hi) / 2
    const bx = 3 * (1 - m) * (1 - m) * m * 0.45 + 3 * (1 - m) * m * m * 0.3 + m * m * m
    if (bx < u) lo = m
    else hi = m
  }
  const m = (lo + hi) / 2
  return 3 * (1 - m) * m * m + m * m * m
}

/** Centre of the finished mark's ink, in the same frame as the path. */
export function krtCentre(): Pt {
  return [7.2 * KRT_BIG, -5.6 * KRT_BIG]
}

/** [seconds, declarations, easing of the segment that starts here] */
export type KrtStep = [number, string, string?]

export function krtKeyframes(name: string, steps: KrtStep[], cycle: number): string {
  let out = "@keyframes " + name + "{"
  for (const s of steps) {
    const pct = Math.round((Math.min(Math.max(s[0], 0), cycle) / cycle) * 100000) / 1000
    out += pct + "%{" + s[1] + (s[2] ? "animation-timing-function:" + s[2] + ";" : "") + "}"
  }
  return out + "}"
}
// #endregion

const T = KRT_CYCLE
const U = (n: number) => "calc(var(--krt-u) * " + Math.round(n * 1000) / 1000 + ")"

function pathData(): string {
  const segs = krtPath()
  const f = (p: Pt) => Math.round(p[0] * 1000) / 1000 + " " + Math.round(p[1] * 1000) / 1000
  let d = "M " + f(segs[0][0])
  for (const q of segs) d += " C " + f(q[1]) + " " + f(q[2]) + " " + f(q[3])
  return d
}

function buildKeyframes(letters: number): string {
  const O = KRT_OUT
  const IO = KRT_INOUT
  const c = krtCentre()
  let k = ""
  // Field.
  k += krtKeyframes("krt-night", [[0, "opacity:0;"], [1.95, "opacity:0;", IO], [2.45, "opacity:1;"], [4.55, "opacity:1;", IO], [5.08, "opacity:0;"], [T, "opacity:0;"]], T)
  // The sentence rises in, then blurs away as the ball leaves it.
  const line = (name: string, dir: number) =>
    krtKeyframes(
      name,
      [
        [0, "opacity:0;filter:blur(" + U(0.6) + ");transform:translateY(" + U(1.6) + ");"],
        [0.05, "opacity:0;filter:blur(" + U(0.6) + ");transform:translateY(" + U(1.6) + ");", O],
        [0.55, "opacity:1;filter:blur(0);transform:translateY(0);"],
        [KRT_LIFT - 0.02, "opacity:1;filter:blur(0);transform:translate(0,0);", "cubic-bezier(0.4, 0, 0.7, 0.4)"],
        [KRT_LIFT + 0.26, "opacity:0;filter:blur(" + U(0.9) + ");transform:translate(" + U(dir * 1.4) + "," + U(2.2) + ");"],
        [T, "opacity:0;filter:blur(" + U(0.6) + ");transform:translateY(" + U(1.6) + ");"],
      ],
      T,
    )
  k += line("krt-left", -1) + line("krt-right", 1)
  // The ball drops into the gap, then rides the path.
  const n = 26
  const pts = krtSamples(401)
  const ball: KrtStep[] = [
    [0, "opacity:0;transform:translate(0," + U(-7) + ") scale(1);"],
    [0.3, "opacity:0;transform:translate(0," + U(-7) + ") scale(1);", "cubic-bezier(0.5, 0, 0.75, 0)"],
    [0.62, "opacity:1;transform:translate(0,0) scale(1,0.94);", O],
    [0.76, "opacity:1;transform:translate(0," + U(-0.5) + ") scale(1);", "cubic-bezier(0.5, 0, 0.75, 0)"],
    [0.86, "opacity:1;transform:translate(0,0) scale(1);"],
  ]
  // Hidden is an offset a hair past 1, so no round cap is left standing at either end of the path.
  const dash: KrtStep[] = [[0, "stroke-dashoffset:1.02;"], [KRT_LIFT, "stroke-dashoffset:1.02;"]]
  for (let i = 0; i <= n; i++) {
    const f = i / n
    const t = KRT_LIFT + f * (KRT_DRAWN - KRT_LIFT)
    const p = krtDraw(f)
    const q = pts[Math.round(p * 400)]
    const s = 1 - 0.45 * p
    ball.push([t, "opacity:1;transform:translate(" + U(q[0]) + "," + U(q[1]) + ") scale(" + s.toFixed(3) + ");"])
    dash.push([t, "stroke-dashoffset:" + (p === 0 ? 1.02 : 1 - Math.min(p, KRT_TRAIL)).toFixed(4) + ";"])
  }
  const end = pts[400]
  ball.push([KRT_DRAWN + 0.05, "opacity:1;transform:translate(" + U(end[0]) + "," + U(end[1]) + ") scale(0.55);"])
  ball.push([KRT_DRAWN + 0.12, "opacity:0;transform:translate(" + U(end[0]) + "," + U(end[1]) + ") scale(0.55);"], [T, "opacity:0;transform:translate(0," + U(-7) + ") scale(1);"])
  dash.push([T, "stroke-dashoffset:" + (1 - KRT_TRAIL).toFixed(4) + ";"])
  k += krtKeyframes("krt-ball", ball, T)
  // On its last stretch the ball takes the trail's colour, then hands over to the mark's dot: same place, size and tint.
  k += krtKeyframes("krt-tint", [[0, "opacity:0;"], [KRT_DRAWN - 0.28, "opacity:0;", IO], [KRT_DRAWN, "opacity:1;"], [T, "opacity:1;"]], T)
  k += krtKeyframes("krt-dot", [[0, "opacity:0;"], [KRT_DRAWN + 0.02, "opacity:0;"], [KRT_DRAWN + 0.08, "opacity:1;"], [4.5, "opacity:1;", IO], [4.86, "opacity:0;"], [T, "opacity:0;"]], T)
  k += krtKeyframes("krt-dash", dash, T)
  // The trail firms up: from a soft translucent tube to the solid mark.
  k += krtKeyframes(
    "krt-ink",
    [
      [0, "opacity:.55;stroke-width:5px;"],
      [KRT_DRAWN - 0.1, "opacity:.55;stroke-width:5px;", IO],
      [KRT_DRAWN + 0.34, "opacity:1;stroke-width:3.6px;"],
      [4.5, "opacity:1;stroke-width:3.6px;", IO],
      [4.86, "opacity:0;stroke-width:3.6px;"],
      [T, "opacity:0;stroke-width:5px;"],
    ],
    T,
  )
  // Drawn large around the ball's rest, it settles to size on the mark's own centre.
  const drawn = "transform:translate(0,0) scale(1);"
  const rest = "transform:translate(" + U(-c[0] / KRT_BIG) + "," + U(-c[1] / KRT_BIG) + ") scale(" + (1 / KRT_BIG).toFixed(4) + ");"
  k += krtKeyframes("krt-loop", [[0, drawn], [KRT_DRAWN - 0.04, drawn, "cubic-bezier(0.55, 0, 0.2, 1)"], [KRT_DRAWN + 0.5, rest], [4.86, rest], [4.9, drawn], [T, drawn]], T)
  // Stacked: the word centred under the mark. Then they swing into one line.
  const g = (x: string) => "grid-template-columns:" + x + ";"
  k += krtKeyframes("krt-open", [[0, g("0fr")], [2.9, g("0fr"), IO], [3.32, g("1fr")], [4.86, g("1fr")], [4.9, g("0fr")], [T, g("0fr")]], T)
  // Across first, then up, so the word never passes over the mark.
  const under = "transform:translateX(calc(" + U(-8.4 - 1.2) + " - 50%));"
  k += krtKeyframes("krt-word", [[0, under], [2.9, under, IO], [3.32, "transform:translateX(0);"], [4.86, "transform:translateX(0);"], [4.9, under], [T, under]], T)
  const low = "transform:translateY(" + U(12.5) + ");"
  k += krtKeyframes("krt-drop", [[0, low], [3.12, low, "cubic-bezier(0.45, 0, 0.25, 1)"], [3.52, "transform:translateY(0);"], [4.86, "transform:translateY(0);"], [4.9, low], [T, low]], T)
  for (let i = 0; i < letters; i++) {
    const a = 2.08 + i * 0.045
    k += krtKeyframes(
      "krt-l" + i,
      [
        [0, "opacity:0;filter:blur(" + U(0.8) + ");transform:translateY(" + U(1.2) + ");"],
        [a, "opacity:0;filter:blur(" + U(0.8) + ");transform:translateY(" + U(1.2) + ");", O],
        [a + 0.5, "opacity:1;filter:blur(0);transform:translateY(0);"],
        [4.5 + i * 0.02, "opacity:1;filter:blur(0);transform:translateY(0);", IO],
        [4.86, "opacity:0;filter:blur(" + U(0.4) + ");transform:translateY(0);"],
        [T, "opacity:0;filter:blur(" + U(0.8) + ");transform:translateY(" + U(1.2) + ");"],
      ],
      T,
    )
  }
  return k
}

const CSS =
  ".krt-root{position:relative;width:100%;overflow:hidden;container-type:size;background:var(--krt-pale);isolation:isolate}" +
  ".krt-root *{box-sizing:border-box}" +
  ".krt-root .krt-anim{animation-duration:var(--krt-t);animation-iteration-count:var(--krt-n);animation-fill-mode:both;animation-timing-function:linear}" +
  ".krt-stage{position:absolute;inset:0;--krt-u:min(1cqw,1.6cqh)}" +
  ".krt-day{position:absolute;inset:0;background:radial-gradient(55% 60% at 100% 0%,var(--krt-haze) 0%,transparent 100%),radial-gradient(60% 65% at 0% 100%,var(--krt-haze) 0%,transparent 100%),var(--krt-pale)}" +
  ".krt-night{position:absolute;inset:0;background:radial-gradient(75% 70% at 50% 45%,var(--krt-dusk) 0%,var(--krt-violet) 55%,var(--krt-deep) 100%);animation-name:krt-night}" +
  ".krt-line{position:absolute;inset:0;display:grid;grid-template-columns:1fr calc(var(--krt-u) * 9) 1fr;align-items:center;font-family:var(--krt-font);font-weight:600;font-size:calc(var(--krt-u) * 6);letter-spacing:.005em;color:var(--krt-text);white-space:nowrap}" +
  ".krt-left{justify-self:end;animation-name:krt-left}" +
  ".krt-right{justify-self:start;animation-name:krt-right}" +
  ".krt-ball{position:absolute;left:50%;top:50%;width:calc(var(--krt-u) * 6.4);height:calc(var(--krt-u) * 6.4);margin:calc(var(--krt-u) * -3.2) 0 0 calc(var(--krt-u) * -3.2);border-radius:50%;background:radial-gradient(circle at 34% 30%,#fff 0%,#d9d8de 22%,#8d8b96 58%,#3d3b46 86%,#2a2832 100%);animation-name:krt-ball}" +
  ".krt-tint{position:absolute;inset:0;border-radius:50%;background:var(--krt-lilac);animation-name:krt-tint}" +
  ".krt-dot{fill:var(--krt-lilac);animation-name:krt-dot}" +
  ".krt-center{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}" +
  ".krt-row{flex:none;display:flex;align-items:center}" +
  ".krt-mark{position:relative;flex:none;width:calc(var(--krt-u) * 16.8);height:calc(var(--krt-u) * 16)}" +
  ".krt-loop{position:absolute;left:calc(50% - var(--krt-u) * 8);top:calc(50% - var(--krt-u) * 32);width:calc(var(--krt-u) * 50);height:calc(var(--krt-u) * 44);overflow:visible;transform-origin:calc(var(--krt-u) * 8) calc(var(--krt-u) * 32);animation-name:krt-loop}" +
  ".krt-loop path{fill:none;stroke:var(--krt-lilac);stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 2;animation-name:krt-dash,krt-ink}" +
  ".krt-open{display:grid;animation-name:krt-open}" +
  ".krt-clip{min-width:0;overflow:visible;animation-name:krt-drop}" +
  ".krt-word{display:flex;width:max-content;padding-left:calc(var(--krt-u) * 2.4);font-family:var(--krt-font);font-weight:700;font-size:calc(var(--krt-u) * 5.6);line-height:1;letter-spacing:.01em;color:var(--krt-ink);animation-name:krt-word}" +
  ".krt-l{display:inline-block}" +
  "@media (prefers-reduced-motion:reduce){.krt-root .krt-anim{animation-iteration-count:1;animation-delay:calc(var(--krt-t) * -0.72);animation-play-state:paused}}"

export interface RollingTrailLogoPreloaderProps {
  /** Wordmark that rises under the mark. */
  word?: string
  /** The line the ball sits in, before and after the ball. */
  lead?: string
  tail?: string
  /** Stage height. Use a definite length; it is not a percentage chain. */
  height?: number | string
  /** Seconds for one loop. Everything scales with it. */
  duration?: number
  /** Play forever (default) or once, stopping on the finished lockup. */
  loop?: boolean
  /** Called once, when the first play-through reaches the finished lockup. */
  onComplete?: () => void
  lilac?: string
  violet?: string
  pale?: string
  fontFamily?: string
  className?: string
}

export default function RollingTrailLogoPreloader({
  word = "Kedhar",
  lead = "It all starts",
  tail = "with one move",
  height = "100svh",
  duration = KRT_CYCLE,
  loop = true,
  onComplete,
  lilac = "#b8b1f0",
  violet = "#2b2870",
  pale = "#dcd9e1",
  fontFamily = "'Avenir Next', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
  className,
}: RollingTrailLogoPreloaderProps) {
  const letters = Array.from(word)
  const keyframes = React.useMemo(() => buildKeyframes(letters.length), [letters.length])
  const d = React.useMemo(() => pathData(), [])
  const dot = React.useMemo(() => krtSamples(2)[1], [])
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
    const at = still ? 0 : (KRT_SETTLED / KRT_CYCLE) * duration * 1000
    const id = window.setTimeout(() => onCompleteRef.current && onCompleteRef.current(), at)
    return () => window.clearTimeout(id)
  }, [duration, still])

  const vars = {
    height: height,
    "--krt-t": duration + "s",
    "--krt-n": loop ? "infinite" : String((KRT_SETTLED + 0.2) / KRT_CYCLE),
    "--krt-lilac": lilac,
    "--krt-violet": violet,
    "--krt-deep": "color-mix(in srgb, " + violet + " 45%, #05040f)",
    "--krt-dusk": "color-mix(in srgb, " + violet + " 80%, " + lilac + ")",
    "--krt-pale": pale,
    "--krt-haze": "color-mix(in srgb, " + violet + " 55%, " + pale + ")",
    "--krt-text": "#2a2832",
    "--krt-ink": "color-mix(in srgb, " + lilac + " 45%, #fff)",
    "--krt-font": fontFamily,
  } as React.CSSProperties

  return (
    <div className={"krt-root" + (className ? " " + className : "")} style={vars} role="img" aria-label={word} aria-busy={true}>
      <style>{CSS + keyframes}</style>
      <div className="krt-stage">
        <div className="krt-day" />
        <div className="krt-night krt-anim" />
        <div className="krt-line" aria-hidden="true">
          <span className="krt-left krt-anim">{lead}</span>
          <span />
          <span className="krt-right krt-anim">{tail}</span>
        </div>
        <div className="krt-center">
          <div className="krt-row">
            <div className="krt-mark">
              <svg className="krt-loop krt-anim" viewBox="-8 -32 50 44" aria-hidden="true">
                <path className="krt-anim" d={d} pathLength={1} />
                <circle className="krt-dot krt-anim" cx={dot[0]} cy={dot[1]} r={3.2 * 0.55} />
              </svg>
            </div>
            <div className="krt-open krt-anim">
              <div className="krt-clip krt-anim">
                <div className="krt-word krt-anim" aria-hidden="true">
                  {letters.map((ch, i) => (
                    <span key={i} className="krt-l krt-anim" style={{ animationName: "krt-l" + i }}>
                      {ch}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="krt-ball krt-anim" aria-hidden="true">
          <span className="krt-tint krt-anim" />
        </div>
      </div>
    </div>
  )
}
