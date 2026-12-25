"use client"

import * as React from "react"

// #region curve
// Pure layout maths for the curved word, run by tests/curved-wordmark-footer.test.mjs.
// Lengths are px in the footer's own box; `y` is height above the bottom edge.

/** Ink edges of one capital, per row from the baseline (0) to the cap line (1), in cap heights. */
export type Profile = { l: number[]; r: number[]; stem: number }
/** The same letter at the lightest and the heaviest weight of the face. */
export type Letter = { ch: string; light: Profile; bold: Profile }
export type Placed = { x: number; height: number; tan: number; weight: number; left: number; right: number }
export type Word = { letters: Placed[]; stretch: number }

export const WEIGHTS: [number, number] = [400, 700]
export const LEAN = 0.477 // tangent of the lean, about 25.5 degrees
export const STEP = 0.09 // seconds between neighbours, outside in

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Narrow boxes get taller letters, or the word turns into a thin strip. */
export const tall = (w: number) => clamp(1 + (620 - w) / 460, 1, 1.5)
/** How far the baseline sits below the bottom edge. */
export const sink = (w: number) => w * 0.0417 * tall(w)
/** Cap height of a letter whose middle is `d` px away from the low point. */
export const capAt = (d: number, w: number) => {
  const u = d / w
  return w * tall(w) * (0.0917 + 0.36 * (Math.sqrt(u * u + 0.00174) - 0.0417))
}
export const capMax = (w: number) => capAt(w * 0.43, w)
/** Letters lean towards the low point and stand upright on it. */
export const leanAt = (d: number, w: number) => -LEAN * Math.tanh(d / (w * 0.043))

/** Delay of letter i of n: the outer pair first, the middle last. */
export const delayOf = (i: number, n: number) => {
  const deep = Math.floor((n - 1) / 2)
  const from = Math.min(i, n - 1 - i)
  return from * Math.min(STEP, 0.27 / Math.max(1, deep))
}
const ROWS = 40
const edge = (p: Letter, heavy: number, side: "l" | "r", v: number) => {
  const a = p.light[side]
  const b = p.bold[side]
  const f = clamp(v, 0, 1) * (a.length - 1)
  const i = Math.min(a.length - 2, Math.floor(f))
  return mix(mix(a[i], a[i + 1], f - i), mix(b[i], b[i + 1], f - i), heavy)
}

/** Sets the whole word in a box w px wide. The low point is the middle. */
export function setWord(letters: Letter[], w: number): Word {
  const n = letters.length
  if (!n) return { letters: [], stretch: 1 }
  const base = sink(w)
  const reach = w * 0.012
  const top = capMax(w) * 1.6
  let mids = letters.map((_, i) => ((i + 0.5) / n) * w)
  let stretch = 1
  let shrink = 1
  let out: Placed[] = []

  const run = (sx: number) => {
    const placed: Placed[] = []
    let prev: number[] | null = null
    for (let i = 0; i < n; i++) {
      const g = letters[i]
      const height = clamp(capAt(mids[i] - w / 2, w) * shrink, base * 1.25, capMax(w) * 0.95)
      const tan = leanAt(mids[i] - w / 2, w)
      // small letters are set heavier, so every stem reads about the same
      const stem = w * tall(w) * mix(0.0255, 0.0326, clamp(height / capMax(w), 0, 1))
      const heavy = clamp((stem / (height * sx) - g.light.stem) / Math.max(0.001, g.bold.stem - g.light.stem), 0, 1)
      // a lean to the left of the low point is "/", so the ink moves right with height
      const at = (y: number, side: "l" | "r") => edge(g, heavy, side, y / height) * height * sx + tan * y
      // letters that lean towards each other already leave a wedge of air: set them closer
      const gap = w * 0.046 * (i ? 1 - 0.5 * Math.min(1, Math.abs(tan - placed[i - 1].tan) / (2 * LEAN)) : 1)
      let x = 0
      if (prev) {
        x = -Infinity
        for (let k = 0; k <= ROWS; k++) {
          const y = base + ((top - base) * k) / ROWS
          if (y > height + reach) break
          const mine = Math.min(at(Math.min(y, height), "l"), at(clamp(y - reach, 0, height), "l"), at(clamp(y + reach, 0, height), "l"))
          if (prev[k] > -Infinity) x = Math.max(x, prev[k] + gap - mine)
        }
      }
      const row: number[] = []
      let left = Infinity
      let right = -Infinity
      for (let k = 0; k <= ROWS; k++) {
        const y = base + ((top - base) * k) / ROWS
        const on = y <= height
        row.push(on ? x + at(y, "r") : -Infinity)
        if (on) {
          left = Math.min(left, x + at(y, "l"))
          right = Math.max(right, x + at(y, "r"))
        }
      }
      prev = row
      placed.push({ x, height, tan, weight: mix(WEIGHTS[0], WEIGHTS[1], heavy), left, right })
    }
    // the cap lines of the two outer letters end on the margins; their feet run off the sides
    const ink = (p: Placed, i: number, side: "l" | "r") => {
      const heavy = (p.weight - WEIGHTS[0]) / (WEIGHTS[1] - WEIGHTS[0])
      let v = side === "l" ? Infinity : -Infinity
      for (let k = 0; k <= 6; k++) {
        const y = p.height * (1 - k * 0.05)
        const e = p.x + edge(letters[i], heavy, side, y / p.height) * p.height * sx + p.tan * y
        if (side === "r") v = Math.max(v, e)
        else if (!k) v = e
      }
      return v
    }
    const from = ink(placed[0], 0, "l")
    const to = ink(placed[n - 1], n - 1, "r")
    return { placed, from, span: to - from }
  }

  const want = w * 0.945
  for (let pass = 0; pass < 24; pass++) {
    let r = run(stretch)
    for (let k = 0; k < 3; k++) {
      const slope = (run(stretch + 0.02).span - r.span) / 0.02
      stretch = clamp(stretch + (want - r.span) / Math.max(1, slope), 0.25, 1.7)
      r = run(stretch)
    }
    const shift = (w - want) / 2 - r.from + (want - r.span) / 2
    out = r.placed.map((p) => ({ ...p, x: p.x + shift, left: p.left + shift, right: p.right + shift }))
    mids = out.map((p) => (p.left + p.right) / 2)
    // a long word gets lower letters instead of squeezed ones
    if (w > 760 && stretch < 0.72 && shrink > 0.5) shrink = Math.max(0.5, shrink * Math.max(0.8, stretch / 0.74))
  }
  return { letters: out, stretch }
}
// #endregion

export interface CurvedWordmarkFooterProps {
  /** The giant word along the bottom edge. Set in capitals; 4 to 9 letters look best. */
  word?: string
  /** Two short lines. The whole headline is the mail link. */
  headline?: [string, string]
  /** Address the headline writes to. */
  email?: string
  copyright?: string
  /** Height of the footer (number = px, or any CSS length). It grows if the content needs more. */
  height?: number | string
  className?: string
}

const FONTS =
  "https://fonts.googleapis.com/css2?family=Barlow:wght@500&family=League+Gothic&family=Libre+Bodoni:wght@400..700&display=block"
const WORD_FACE = '"Libre Bodoni"'
const WORD_STACK = WORD_FACE + ',"Bodoni 72","Didot","Playfair Display",Georgia,serif'
const FACES = ["400 40px " + WORD_FACE, "700 40px " + WORD_FACE, '400 40px "League Gothic"', "500 16px Barlow"]

// Nothing here can change size late: every line has a fixed height and never wraps by surprise,
// the word has its own box, and the letters only ever move by transform.
const CSS =
  ".cwf-root{position:relative;box-sizing:border-box;width:100%;container-type:inline-size;overflow:hidden;background:#fdfdfd;color:#050505;" +
  "text-align:left;text-transform:uppercase;-webkit-font-smoothing:antialiased}" +
  ".cwf-root *{box-sizing:border-box}" +
  ".cwf-page{display:flex;flex-direction:column;justify-content:space-between;gap:48px;min-height:inherit}" +
  ".cwf-top{display:flex;justify-content:space-between;align-items:last baseline;gap:24px;padding:clamp(16px,1.6cqw,34px) clamp(16px,1.6cqw,34px) 0;transition:opacity .6s linear}" +
  ".cwf-root .cwf-head{margin:0;padding:0;font:400 clamp(48px,8.6cqw,176px)/.92 'League Gothic','Oswald','Arial Narrow',Impact,sans-serif;letter-spacing:-.004em}" +
  ".cwf-root .cwf-head a{display:block;color:inherit;text-decoration:none;transition:color .3s ease}" +
  ".cwf-root .cwf-head a:hover{color:#6a6a6a}" +
  ".cwf-root .cwf-head a:focus-visible{outline:2px solid #050505;outline-offset:6px}" +
  ".cwf-head span{display:block;white-space:nowrap}" +
  ".cwf-root .cwf-copy{margin:0;padding:0;white-space:nowrap;font:500 clamp(13px,1.05cqw,20px)/1.4 Barlow,'Helvetica Neue',Arial,sans-serif}" +
  // the web faces were too slow: stay with the fallback instead of swapping in front of the reader
  ".cwf-root[data-face='plain'] .cwf-head{font-family:'Oswald','Arial Narrow',Impact,sans-serif}" +
  ".cwf-root[data-face='plain'] .cwf-copy{font-family:'Helvetica Neue',Arial,sans-serif}" +
  ".cwf-root[data-face='wait'] .cwf-top{opacity:0}" +
  ".cwf-root[data-face='wait'] .cwf-word canvas{display:none}" + // empty until the letters are drawn
  ".cwf-word{position:relative;flex:none;overflow:hidden;height:max(118px,18.4cqw)}" +
  ".cwf-word canvas{position:absolute;top:0;display:block;max-width:none;pointer-events:none;transition:transform 1.25s cubic-bezier(.5,0,.12,1) var(--cwf-d,0s)}" +
  ".cwf-root[data-state='wait'] .cwf-word canvas{transform:translateY(var(--cwf-h,100%));transition:none}" +
  "@container (max-width:620px){.cwf-top{flex-direction:column;align-items:flex-start;gap:14px}.cwf-root .cwf-head{font-size:16.2cqw}}" +
  "@media (prefers-reduced-motion:reduce){.cwf-root .cwf-word canvas,.cwf-root .cwf-top,.cwf-root .cwf-head a{transition:none}}"

const useIso = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const SAMPLE = 200

/** Reads the ink edges of one capital from a canvas, at one weight. */
function readProfile(ctx: CanvasRenderingContext2D, ch: string, weight: number, cap: number): Profile {
  const w = ctx.canvas.width
  const h = ctx.canvas.height
  const ox = 90
  const oy = 230
  ctx.clearRect(0, 0, w, h)
  ctx.font = weight + " " + SAMPLE + "px " + WORD_STACK
  ctx.fillText(ch, ox, oy)
  const d = ctx.getImageData(0, 0, w, h).data
  const l: number[] = []
  const r: number[] = []
  const N = 48
  for (let k = 0; k <= N; k++) {
    const y = clamp(Math.round(oy - 1 - (cap - 2) * (k / N)), 0, h - 1)
    let a = -1
    let b = -1
    for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3] > 100) {
        if (a < 0) a = x
        b = x + 1
      }
    l.push(a < 0 ? NaN : (a - ox) / cap)
    r.push(b < 0 ? NaN : (b - ox) / cap)
  }
  const wide = ctx.measureText(ch).width / cap
  for (let k = 0; k <= N; k++) {
    if (Number.isNaN(l[k])) l[k] = k ? l[k - 1] : 0.05
    if (Number.isNaN(r[k])) r[k] = k ? r[k - 1] : wide
  }
  return { l, r, stem: 0 }
}

function readFace(word: string): { letters: Letter[]; cap: number } | null {
  const c = document.createElement("canvas")
  c.width = 460
  c.height = 300
  const ctx = c.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  ctx.font = WEIGHTS[0] + " " + SAMPLE + "px " + WORD_STACK
  const cap = ctx.measureText("H").actualBoundingBoxAscent || SAMPLE * 0.7
  const stems = WEIGHTS.map((wt) => {
    const p = readProfile(ctx, "I", wt, cap)
    return p.r[20] - p.l[20]
  })
  const letters = Array.from(word).map((ch) => ({
    ch,
    light: { ...readProfile(ctx, ch, WEIGHTS[0], cap), stem: stems[0] },
    bold: { ...readProfile(ctx, ch, WEIGHTS[1], cap), stem: stems[1] },
  }))
  return { letters, cap: cap / SAMPLE }
}

/** Draws one letter into its own canvas, cut to the part that shows. */
function drawLetter(canvas: HTMLCanvasElement, sheet: HTMLCanvasElement, ch: string, p: Placed, stretch: number, cap: number, w: number, floor: number) {
  const pen = sheet.getContext("2d")
  const ink = canvas.getContext("2d")
  if (!pen || !ink) return
  // Browsers bend the curves of glyphs below about 256px to the pixel grid. Drawn on
  // a larger sheet and then reduced, every letter keeps its true outline.
  const dpr = clamp(window.devicePixelRatio || 1, 1, 3)
  const small = w * tall(w) * 0.1 * dpr // about the smallest letter, in device px
  const times = small > 256 ? 1 : small > 128 ? 2 : 4
  const k = dpr * times
  const air = 6 + w * 0.012 // the ink edges are read in rows, so a serif can reach a little further
  const x0 = Math.floor(Math.max(0, p.left - air) * dpr)
  const x1 = Math.ceil(Math.min(w, p.right + air) * dpr)
  const cw = Math.max(1, x1 - x0)
  const ch2 = Math.max(1, Math.round(floor * dpr))
  canvas.width = cw
  canvas.height = ch2
  canvas.style.left = x0 / dpr + "px"
  canvas.style.width = cw / dpr + "px"
  canvas.style.height = ch2 / dpr + "px"
  canvas.style.setProperty("--cwf-h", Math.ceil(p.height - sink(w) + 6) + "px")
  sheet.width = cw * times
  sheet.height = ch2 * times
  const z = (p.height / cap / SAMPLE) * k
  pen.setTransform(stretch * z, 0, -p.tan * z, z, p.x * k - x0 * times, (floor + sink(w)) * k)
  pen.font = Math.round(p.weight) + " " + SAMPLE + "px " + WORD_STACK
  pen.fillStyle = "#050505"
  pen.fillText(ch, 0, 0)
  ink.imageSmoothingQuality = "high"
  ink.drawImage(sheet, 0, 0, cw, ch2)
}

export default function CurvedWordmarkFooter({
  word = "Kedhar",
  headline = ["Make the next one", "with me"],
  email = "kedhareswer.12110626@gmail.com",
  copyright = "© 2027 Kedhareswer Naidu",
  height = "min(100svh, 760px)",
  className,
}: CurvedWordmarkFooterProps) {
  const rootRef = React.useRef(null as HTMLElement | null)
  const wordRef = React.useRef(null as HTMLDivElement | null)
  const caps = word.toUpperCase().replace(/\s+/g, "")
  const chars = Array.from(caps)

  useIso(() => {
    const root = rootRef.current
    const box = wordRef.current
    if (!root || !box) return
    if (root.dataset.state !== "in") root.dataset.state = root.dataset.face = "wait"

    let face: { letters: Letter[]; cap: number } | null = null
    let width = 0
    let seen = false
    let gone = false
    let timer = 0
    let limit = 0

    const draw = () => {
      const w = box.clientWidth
      if (!face || !w || w === width) return
      width = w
      const set = setWord(face.letters, w)
      const sheet = document.createElement("canvas")
      const list = box.querySelectorAll("canvas")
      set.letters.forEach((p, i) => {
        if (face && list[i]) drawLetter(list[i], sheet, face.letters[i].ch, p, set.stretch, face.cap, w, box.clientHeight)
      })
    }

    // it rises once, and only when the word is really in view
    const play = () => {
      if (!face || !seen || root.dataset.state === "in") return
      box.getBoundingClientRect() // settle the start position first
      root.dataset.state = "in"
    }

    // The face is chosen once. A web face that arrives after that is not swapped in.
    const begin = (kind: "web" | "plain") => {
      if (gone || face) return
      window.clearTimeout(timer)
      window.clearTimeout(limit)
      root.dataset.face = kind
      face = readFace(caps)
      draw()
      play()
    }
    const poll = () => {
      Promise.all(FACES.map((f) => document.fonts.load(f, caps + "abc")))
        .then((sets) => {
          if (gone || face) return
          if (sets.every((s) => s.length > 0)) begin("web")
          else timer = window.setTimeout(poll, 60) // the stylesheet is not here yet
        })
        .catch(() => begin("plain"))
    }
    poll()

    const size = new ResizeObserver(draw)
    size.observe(box)
    const view = new IntersectionObserver(
      (entries) => {
        if (seen || !entries.some((e) => e.isIntersecting)) return
        seen = true
        view.disconnect()
        if (!face) limit = window.setTimeout(() => begin("plain"), 4500)
        play()
      },
      { threshold: 0.4 }
    )
    view.observe(box)

    return () => {
      gone = true
      window.clearTimeout(timer)
      window.clearTimeout(limit)
      size.disconnect()
      view.disconnect()
    }
  }, [caps])

  return (
    <footer
      ref={rootRef}
      className={"cwf-root" + (className ? " " + className : "")}
      style={{ minHeight: typeof height === "number" ? height + "px" : height }}
    >
      <link rel="stylesheet" href={FONTS} />
      <style>{CSS}</style>
      <div className="cwf-page">
        <div className="cwf-top">
          <h2 className="cwf-head">
            <a href={"mailto:" + email + "?subject=The%20next%20one"}>
              <span>{headline[0]}</span>
              <span>{headline[1]}</span>
            </a>
          </h2>
          <p className="cwf-copy">{copyright}</p>
        </div>
        <div ref={wordRef} className="cwf-word" role="img" aria-label={word}>
          {chars.map((c, i) => (
            <canvas key={i} width={1} height={1} aria-hidden="true" style={{ "--cwf-d": delayOf(i, chars.length) + "s" } as React.CSSProperties} />
          ))}
        </div>
      </div>
    </footer>
  )
}
