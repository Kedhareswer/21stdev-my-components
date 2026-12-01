"use client"

import * as React from "react"

/* Bracket lock logo preloader.
 *
 * An app window sits on a deep green field. Four corner brackets spin in from
 * outside the frame and circle it; the window is masked down to a disc, the disc
 * shrinks and turns green, and the brackets close round it into a scan-frame
 * mark. The field lifts to pale grey, the mark eases left and the wordmark
 * fades in letter by letter from a blur. Then it lets go and plays again.
 *
 * Everything is CSS keyframes on one clock, written in seconds below and turned
 * into percentages once, so every layer shares the same timeline. Sizes are in
 * --kbl-u, one hundredth of a 16:10 screen fitted into the stage.
 */

// #region timeline
/** One loop, in seconds. The lockup is complete at KBL_SETTLED. */
export const KBL_CYCLE = 4.4
export const KBL_SETTLED = 1.95
export const KBL_LETTER_GAP = 0.07

export const KBL_OUT = "cubic-bezier(0.22, 1, 0.36, 1)"
export const KBL_INOUT = "cubic-bezier(0.65, 0, 0.35, 1)"
export const KBL_IN = "cubic-bezier(0.55, 0, 0.75, 0.2)"
/** The disc and the brackets close in quickly, then settle slowly. */
export const KBL_CLOSE = "cubic-bezier(0.42, 0, 0.3, 1)"

/** [seconds, declarations, easing of the segment that starts here] */
export type KblStep = [number, string, string?]

export function kblKeyframes(name: string, steps: KblStep[], cycle: number): string {
  let out = "@keyframes " + name + "{"
  for (const s of steps) {
    const pct = Math.round((Math.min(Math.max(s[0], 0), cycle) / cycle) * 100000) / 1000
    out += pct + "%{" + s[1] + (s[2] ? "animation-timing-function:" + s[2] + ";" : "") + "}"
  }
  return out + "}"
}

/** Bracket i sits at the corner 225 + 90 i degrees; it orbits in while closing. */
export function kblBracket(i: number, angle: number, r: number, size: number): string {
  return "transform:rotate(" + (225 + 90 * i + angle) + "deg) translateX(calc(var(--kbl-u) * " + r + ")) rotate(135deg) scale(" + size + ") translate(-16%,-16%);"
}
// #endregion

const T = KBL_CYCLE

function buildKeyframes(letters: number): string {
  const O = KBL_OUT
  const IO = KBL_INOUT
  let k = ""
  // Field: deep green to pale grey while the disc shrinks, back to green after the exit.
  k += kblKeyframes("kbl-field", [[0, "opacity:1;"], [0.36, "opacity:1;", IO], [0.98, "opacity:0;"], [3.75, "opacity:0;", IO], [4.25, "opacity:1;"], [T, "opacity:1;"]], T)
  // The window is cropped (not squashed) to a disc, then the disc shrinks into the dot.
  k += kblKeyframes(
    "kbl-mask",
    [
      [0, "width:calc(var(--kbl-u) * 58);height:calc(var(--kbl-u) * 35);border-radius:calc(var(--kbl-u) * 1.4);opacity:1;box-shadow:0 calc(var(--kbl-u) * 1.2) calc(var(--kbl-u) * 4) rgba(0,0,0,.35);"],
      [0.1, "width:calc(var(--kbl-u) * 58);height:calc(var(--kbl-u) * 35);border-radius:calc(var(--kbl-u) * 1.4);opacity:1;box-shadow:0 calc(var(--kbl-u) * 1.2) calc(var(--kbl-u) * 4) rgba(0,0,0,.35);", IO],
      [0.36, "width:calc(var(--kbl-u) * 25);height:calc(var(--kbl-u) * 25);border-radius:calc(var(--kbl-u) * 12.5);opacity:1;box-shadow:0 calc(var(--kbl-u) * 1.2) calc(var(--kbl-u) * 4) rgba(0,0,0,.35);", KBL_CLOSE],
      [1.12, "width:calc(var(--kbl-u) * 4.8);height:calc(var(--kbl-u) * 4.8);border-radius:calc(var(--kbl-u) * 2.4);opacity:1;box-shadow:0 0 0 rgba(0,0,0,0);"],
      [3.3, "width:calc(var(--kbl-u) * 4.8);height:calc(var(--kbl-u) * 4.8);border-radius:calc(var(--kbl-u) * 2.4);opacity:1;box-shadow:0 0 0 rgba(0,0,0,0);", IO],
      [3.72, "width:calc(var(--kbl-u) * 4.8);height:calc(var(--kbl-u) * 4.8);border-radius:calc(var(--kbl-u) * 2.4);opacity:0;box-shadow:0 0 0 rgba(0,0,0,0);"],
      [3.74, "width:calc(var(--kbl-u) * 58);height:calc(var(--kbl-u) * 35);border-radius:calc(var(--kbl-u) * 1.4);opacity:0;box-shadow:0 calc(var(--kbl-u) * 1.2) calc(var(--kbl-u) * 4) rgba(0,0,0,.35);", O],
      [4.3, "width:calc(var(--kbl-u) * 58);height:calc(var(--kbl-u) * 35);border-radius:calc(var(--kbl-u) * 1.4);opacity:1;box-shadow:0 calc(var(--kbl-u) * 1.2) calc(var(--kbl-u) * 4) rgba(0,0,0,.35);"],
      [T, "width:calc(var(--kbl-u) * 58);height:calc(var(--kbl-u) * 35);border-radius:calc(var(--kbl-u) * 1.4);opacity:1;box-shadow:0 calc(var(--kbl-u) * 1.2) calc(var(--kbl-u) * 4) rgba(0,0,0,.35);"],
    ],
    T,
  )
  // The window's contents shrink with the disc only once it is round.
  k += kblKeyframes("kbl-ui", [[0, "transform:translate(-50%,-50%) scale(1);"], [0.36, "transform:translate(-50%,-50%) scale(1);", KBL_CLOSE], [1.12, "transform:translate(-50%,-50%) scale(0.25);"], [3.72, "transform:translate(-50%,-50%) scale(0.25);"], [3.74, "transform:translate(-50%,-50%) scale(0.96);", O], [4.3, "transform:translate(-50%,-50%) scale(1);"], [T, "transform:translate(-50%,-50%) scale(1);"]], T)
  k += kblKeyframes("kbl-tint", [[0, "opacity:0;"], [0.62, "opacity:0;", IO], [1.06, "opacity:1;"], [3.72, "opacity:1;"], [3.74, "opacity:0;"], [T, "opacity:0;"]], T)
  // Brackets: in from outside the frame, round to the diagonals, then a quarter turn as they close.
  for (let i = 0; i < 4; i++) {
    const lag = i * 0.035
    k += kblKeyframes(
      "kbl-b" + i,
      [
        [0, kblBracket(i, -140, 70, 1) + "opacity:0;"],
        [0.02 + lag, kblBracket(i, -140, 70, 1) + "opacity:0;", O],
        [0.14 + lag, kblBracket(i, -96, 44, 1) + "opacity:1;", O],
        [0.3 + lag, kblBracket(i, 0, 21, 1) + "opacity:1;", KBL_CLOSE],
        [1.14, kblBracket(i, 90, 7.6, 0.5) + "opacity:1;"],
        [3.3, kblBracket(i, 90, 7.6, 0.5) + "opacity:1;", IO],
        [3.72, kblBracket(i, 90, 7.6, 0.5) + "opacity:0;"],
        [T, kblBracket(i, -140, 70, 1) + "opacity:0;"],
      ],
      T,
    )
  }
  // The mark eases left as the word opens beside it.
  k += kblKeyframes("kbl-open", [[0, "grid-template-columns:0fr;"], [1.1, "grid-template-columns:0fr;", IO], [1.7, "grid-template-columns:1fr;"], [3.72, "grid-template-columns:1fr;"], [3.74, "grid-template-columns:0fr;"], [T, "grid-template-columns:0fr;"]], T)
  for (let i = 0; i < letters; i++) {
    const a = 1.12 + i * KBL_LETTER_GAP
    // Wide tracking that closes up: later letters start further out.
    const far = "calc(var(--kbl-u) * " + (1.5 + i * 1.3) + ")"
    k += kblKeyframes(
      "kbl-l" + i,
      [
        [0, "opacity:0;filter:blur(calc(var(--kbl-u) * 0.8));transform:translateX(" + far + ");"],
        [a, "opacity:0;filter:blur(calc(var(--kbl-u) * 0.8));transform:translateX(" + far + ");", O],
        [a + 0.5, "opacity:1;filter:blur(0);transform:translateX(0);"],
        [3.3 + i * 0.02, "opacity:1;filter:blur(0);transform:translateX(0);", IO],
        [3.7, "opacity:0;filter:blur(calc(var(--kbl-u) * 0.4));transform:translateX(calc(var(--kbl-u) * -0.6));"],
        [T, "opacity:0;filter:blur(calc(var(--kbl-u) * 0.8));transform:translateX(" + far + ");"],
      ],
      T,
    )
  }
  const s = 1.12 + letters * KBL_LETTER_GAP + 0.1
  k += kblKeyframes("kbl-sub", [[0, "opacity:0;transform:translateY(calc(var(--kbl-u) * 0.8));"], [s, "opacity:0;transform:translateY(calc(var(--kbl-u) * 0.8));", O], [s + 0.45, "opacity:1;transform:translateY(0);"], [3.3, "opacity:1;transform:translateY(0);", IO], [3.66, "opacity:0;transform:translateY(0);"], [T, "opacity:0;transform:translateY(calc(var(--kbl-u) * 0.8));"]], T)
  return k
}

const CSS =
  ".kbl-root{position:relative;width:100%;overflow:hidden;container-type:size;background:var(--kbl-paper);color:var(--kbl-ink);isolation:isolate}" +
  ".kbl-root *{box-sizing:border-box}" +
  ".kbl-root .kbl-anim{animation-duration:var(--kbl-t);animation-iteration-count:var(--kbl-n);animation-fill-mode:both;animation-timing-function:linear}" +
  ".kbl-stage{position:absolute;inset:0;--kbl-u:min(1cqw,1.6cqh)}" +
  ".kbl-field{position:absolute;inset:0;background:radial-gradient(120% 90% at 70% 75%,var(--kbl-glow) 0%,var(--kbl-deep) 55%,var(--kbl-night) 100%);animation-name:kbl-field}" +
  ".kbl-center{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}" +
  ".kbl-lockup{display:flex;align-items:center}" +
  ".kbl-mark{position:relative;flex:none;width:calc(var(--kbl-u) * 12);height:calc(var(--kbl-u) * 12)}" +
  ".kbl-mask{position:absolute;left:50%;top:50%;translate:-50% -50%;overflow:hidden;background:var(--kbl-card);animation-name:kbl-mask}" +
  ".kbl-ui{position:absolute;left:50%;top:50%;width:calc(var(--kbl-u) * 58);height:calc(var(--kbl-u) * 35);transform-origin:50% 50%;animation-name:kbl-ui}" +
  ".kbl-bar{position:absolute;border-radius:calc(var(--kbl-u) * 0.3);background:var(--kbl-line)}" +
  ".kbl-tint{position:absolute;inset:0;background:var(--kbl-green);animation-name:kbl-tint}" +
  ".kbl-b{position:absolute;left:50%;top:50%;width:calc(var(--kbl-u) * 10);height:calc(var(--kbl-u) * 10);transform-origin:0 0;overflow:visible}" +
  ".kbl-b path{fill:none;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}" +
  ".kbl-word{display:grid;animation-name:kbl-open}" +
  ".kbl-clip{min-width:0;overflow:visible}" +
  ".kbl-type{position:relative;display:flex;align-items:baseline;white-space:nowrap;padding-left:calc(var(--kbl-u) * 3.6);font-family:var(--kbl-font);font-weight:700;font-size:calc(var(--kbl-u) * 9.6);line-height:1;letter-spacing:.02em;color:var(--kbl-ink)}" +
  ".kbl-l{display:inline-block}" +
  ".kbl-sub{position:absolute;right:0;top:100%;margin-top:calc(var(--kbl-u) * 0.5);font-size:calc(var(--kbl-u) * 2);font-weight:600;letter-spacing:.04em;color:var(--kbl-muted);animation-name:kbl-sub}" +
  ".kbl-sub b{color:var(--kbl-green);font-weight:700}" +
  "@media (prefers-reduced-motion:reduce){.kbl-root .kbl-anim{animation-iteration-count:1;animation-delay:calc(var(--kbl-t) * -0.5);animation-play-state:paused}}"

export interface BracketLockLogoPreloaderProps {
  /** Wordmark that opens beside the mark. */
  word?: string
  /** Small line under the wordmark's right edge. */
  byline?: string
  /** Stage height. Use a definite length; it is not a percentage chain. */
  height?: number | string
  /** Seconds for one loop. Everything scales with it. */
  duration?: number
  /** Play forever (default) or once, stopping on the finished lockup. */
  loop?: boolean
  /** Called once, when the first play-through reaches the finished lockup. */
  onComplete?: () => void
  /** Brand colours. */
  green?: string
  deep?: string
  paper?: string
  ink?: string
  fontFamily?: string
  className?: string
}

export default function BracketLockLogoPreloader({
  word = "kedhar",
  byline = "kedhareswer",
  height = "100svh",
  duration = KBL_CYCLE,
  loop = true,
  onComplete,
  green = "#2fb27a",
  deep = "#0c2219",
  paper = "#e7e7e3",
  ink = "#1c2420",
  fontFamily = "'Avenir Next', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
  className,
}: BracketLockLogoPreloaderProps) {
  const letters = Array.from(word)
  const keyframes = React.useMemo(() => buildKeyframes(letters.length), [letters.length])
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
    const at = still ? 0 : (KBL_SETTLED / KBL_CYCLE) * duration * 1000
    const id = window.setTimeout(() => onCompleteRef.current && onCompleteRef.current(), at)
    return () => window.clearTimeout(id)
  }, [duration, still])

  // Played once, the clock stops at the settled lockup.
  const iterations = loop ? "infinite" : String((KBL_SETTLED + 0.25) / KBL_CYCLE)
  const vars = {
    height: height,
    "--kbl-t": duration + "s",
    "--kbl-n": iterations,
    "--kbl-green": green,
    "--kbl-deep": deep,
    "--kbl-glow": "color-mix(in srgb, " + green + " 38%, " + deep + ")",
    "--kbl-night": "color-mix(in srgb, " + deep + " 60%, #000)",
    "--kbl-paper": paper,
    "--kbl-card": "color-mix(in srgb, " + paper + " 80%, #fff)",
    "--kbl-line": "color-mix(in srgb, " + ink + " 16%, transparent)",
    "--kbl-ink": ink,
    "--kbl-muted": "color-mix(in srgb, " + ink + " 55%, " + paper + ")",
    "--kbl-font": fontFamily,
  } as React.CSSProperties

  const bars: [number, number, number, number][] = [
    [3, 3, 52, 2.6],
    [3, 8, 11, 24],
    [17, 8, 38, 3.4],
    [17, 13.5, 38, 1.4],
    [17, 17, 30, 1.4],
    [17, 20.5, 34, 1.4],
    [17, 24, 26, 1.4],
    [17, 27.5, 32, 1.4],
    [17, 31, 22, 1.4],
  ]
  const tone = [green, ink, green, ink]

  return (
    <div className={"kbl-root" + (className ? " " + className : "")} style={vars} role="img" aria-label={word} aria-busy={true}>
      <style>{CSS + keyframes}</style>
      <div className="kbl-stage">
        <div className="kbl-field kbl-anim" />
        <div className="kbl-center">
          <div className="kbl-lockup">
            <div className="kbl-mark">
              <div className="kbl-mask kbl-anim">
                <div className="kbl-ui kbl-anim">
                  {bars.map((b, i) => (
                    <span
                      key={i}
                      className="kbl-bar"
                      style={{
                        left: "calc(var(--kbl-u) * " + b[0] + ")",
                        top: "calc(var(--kbl-u) * " + b[1] + ")",
                        width: "calc(var(--kbl-u) * " + b[2] + ")",
                        height: "calc(var(--kbl-u) * " + b[3] + ")",
                        opacity: i === 3 ? 1 : i === 0 ? 0.7 : 0.55,
                        background: i === 2 ? green : undefined,
                      }}
                    />
                  ))}
                </div>
                <div className="kbl-tint kbl-anim" />
              </div>
              {tone.map((c, i) => (
                <svg key={i} className="kbl-b kbl-anim" viewBox="0 0 10 10" style={{ animationName: "kbl-b" + i }} aria-hidden="true">
                  <path d="M 9.2 1.6 H 4.6 Q 1.6 1.6 1.6 4.6 V 9.2" style={{ stroke: c }} />
                </svg>
              ))}
            </div>
            <div className="kbl-word kbl-anim">
              <div className="kbl-clip">
                <div className="kbl-type" aria-hidden="true">
                  {letters.map((ch, i) => (
                    <span key={i} className="kbl-l kbl-anim" style={{ animationName: "kbl-l" + i }}>
                      {ch}
                    </span>
                  ))}
                  {byline ? (
                    <span className="kbl-sub kbl-anim">
                      by <b>{byline}</b>
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
