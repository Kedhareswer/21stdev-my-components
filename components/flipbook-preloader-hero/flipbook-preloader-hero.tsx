"use client"

import * as React from "react"

/**
 * Flipbook Preloader Hero: while the hero's pictures load, a flipbook of every
 * project counts up to 100. It lands on the first one, grows into the hero and
 * the name writes itself on behind it. After that the book flicks on to the next
 * project by itself every few seconds, and the name takes its colour.
 */

export type FlipbookItem = {
  /** A cut-out on a transparent background. All pictures share one size, with the object standing on the bottom edge. */
  image: string
  /** Read out by screen readers while this picture is shown. */
  name: string
  /** Colour of the name while this picture is shown (hex). */
  ink?: string
  /** Width of the object's foot as a share of the picture width; sizes the shadow under it. */
  base?: number
}

export type FlipbookPreloaderHeroProps = {
  /** Two to eight projects. The first one is where the preloader lands. */
  items?: FlipbookItem[]
  /** The big written word behind the picture. Keep it short. */
  wordmark?: string
  /** One or two lines; a line break starts the second. */
  headline?: string
  /** Shown beside the percentage while loading. */
  loadingLabel?: string
  /** Shortest time the preloader runs, in seconds. It also waits for the pictures. */
  duration?: number
  /** False skips the preloader and shows the hero at once. */
  intro?: boolean
  /** Milliseconds each project is shown before the book flicks on by itself; 0 turns it off. */
  autoplay?: number
  /** Runs when another project lands. */
  onChange?: (item: FlipbookItem, index: number) => void
  /** Backdrop colour behind the hero (hex). */
  background?: string
  /** Any CSS length. */
  height?: number | string
  className?: string
  style?: React.CSSProperties
}

const SITE = "https://kedhar-components.pages.dev/"
const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Yesteryear&display=swap"
const WORD_FONT = "Yesteryear"
const MAX = 8
/** Seconds each picture is held while loading. */
const STEP = 0.14
/** Size of the picture while loading, as a share of its size in the hero. */
const S0 = 0.34
const S1 = 0.46
const ITEMS: FlipbookItem[] = [
  { image: SITE + "flipbook-preloader-hero/jug.webp", name: "Project 01", ink: "#1b3fa8", base: 0.54 },
  { image: SITE + "flipbook-preloader-hero/mug.webp", name: "Project 02", ink: "#d9501a", base: 0.47 },
  { image: SITE + "flipbook-preloader-hero/pot.webp", name: "Project 03", ink: "#8f4426", base: 0.45 },
  { image: SITE + "flipbook-preloader-hero/tote.webp", name: "Project 04", ink: "#a87400", base: 0.77 },
  { image: SITE + "flipbook-preloader-hero/basket.webp", name: "Project 05", ink: "#1c6a73", base: 0.61 },
  { image: SITE + "flipbook-preloader-hero/crate.webp", name: "Project 06", ink: "#1d1d1b", base: 0.8 },
]

const CSS =
  ".fph-root{position:relative;width:100%;overflow:hidden;container-type:size;box-sizing:border-box;background:#fff;color:#141414}" +
  ".fph-root *,.fph-root *:before,.fph-root *:after{box-sizing:border-box}" +
  ".fph-in{position:absolute;inset:0;--fph-g:max(20px,4cqw);--fph-k:min(57cqh,44cqw);--fph-w:min(27cqw,48cqh);--fph-band:22cqh;--fph-low:calc(var(--fph-band)*.27);--fph-up:.82;font-family:'Bricolage Grotesque',ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none}" +
  ".fph-wash{position:absolute;inset:0;background:radial-gradient(120% 95% at 50% 42%,color-mix(in srgb,var(--fph-bg),#fff 62%) 0%,var(--fph-bg) 58%,color-mix(in srgb,var(--fph-bg),#000 10%) 100%);opacity:0;transition:opacity 1.1s ease}" +
  ".fph-h1{position:absolute;left:0;width:100%;top:calc(100cqh - var(--fph-band) - var(--fph-k)*var(--fph-up) - .75em);height:1.5em;margin:0;font-size:var(--fph-w);font-weight:400;line-height:1;pointer-events:none}" +
  ".fph-word{position:absolute;inset:0;width:100%;height:100%;overflow:visible;display:block}" +
  ".fph-word text{font-family:'Yesteryear','Brush Script MT',cursive;font-size:var(--fph-w);fill:var(--fph-ink);stroke:var(--fph-ink);stroke-width:max(1px,.006em);stroke-linejoin:round;fill-opacity:0;stroke-opacity:0;translate:calc(var(--fph-dx,0)*1em) 0;transition:fill .7s ease,stroke .7s ease}" +
  ".fph-word tspan{stroke-dasharray:9em;stroke-dashoffset:9em}" +
  ".fph-kit{position:absolute;left:50%;bottom:var(--fph-band);height:var(--fph-k);width:calc(var(--fph-k)*.6);margin-left:calc(var(--fph-k)*-.3);scale:var(--fph-s,.34);translate:0 0;transform-origin:50% 50%;z-index:2}" +
  ".fph-kit img{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;object-fit:contain;object-position:50% 100%;display:block;visibility:hidden;pointer-events:none}" +
  ".fph-shadow{position:absolute;left:50%;bottom:calc(var(--fph-band) - var(--fph-k)*.03);width:calc(var(--fph-k)*.6*var(--fph-base,.6)*1.2);height:calc(var(--fph-k)*.06);translate:-47% 0;background:radial-gradient(closest-side,rgba(20,20,22,.55),rgba(20,20,22,.24) 42%,rgba(20,20,22,0));opacity:0;transition:opacity .9s ease,width .45s ease;z-index:1;pointer-events:none}" +
  ".fph-line{position:absolute;left:var(--fph-g);right:var(--fph-g);bottom:var(--fph-low);margin:0;text-align:center;font-weight:700;font-size:clamp(19px,2.3cqw,38px);line-height:1.08;letter-spacing:-.025em}" +
  ".fph-line span{display:block;overflow:hidden;padding-bottom:.16em;margin-bottom:-.16em}" +
  ".fph-line i{display:block;font-style:normal;translate:0 135%;transition:translate .85s cubic-bezier(.2,.7,.1,1)}" +
  ".fph-load{position:absolute;inset:0;pointer-events:none;font-size:12px;font-weight:600;line-height:1;letter-spacing:.09em;text-transform:uppercase;transition:opacity .35s ease}" +
  ".fph-label{position:absolute;left:var(--fph-g);bottom:max(20px,4.6cqh)}" +
  ".fph-pct{position:absolute;right:var(--fph-g);bottom:max(20px,4.6cqh);font-variant-numeric:tabular-nums}" +
  ".fph-bar{position:absolute;left:0;bottom:0;width:100%;height:3px;background:#141414;transform-origin:0 50%;scale:var(--fph-p,0) 1}" +
  ".fph-in[data-phase=open] .fph-wash,.fph-in[data-phase=rest] .fph-wash{opacity:1}" +
  ".fph-in[data-phase=open] .fph-load,.fph-in[data-phase=rest] .fph-load{opacity:0}" +
  ".fph-in[data-phase=open] .fph-shadow{opacity:1;transition-delay:.35s,0s}" +
  ".fph-in[data-phase=rest] .fph-shadow{opacity:1}" +
  ".fph-in[data-phase=open] .fph-word text{fill-opacity:1;stroke-opacity:1;transition:fill-opacity .6s ease 1.5s,stroke-opacity .2s ease .4s}" +
  ".fph-in[data-phase=open] .fph-word tspan{animation:fph-draw 1.3s cubic-bezier(.5,0,.3,1) both;animation-delay:calc(.42s + var(--fph-i)*.07s)}" +
  ".fph-in[data-phase=rest] .fph-word text{fill-opacity:1;stroke-opacity:1}" +
  ".fph-in[data-phase=rest] .fph-word tspan{stroke-dashoffset:0}" +
  ".fph-in[data-phase=open] .fph-line i{translate:0 0;transition-delay:calc(1.3s + var(--fph-i)*.12s)}" +
  ".fph-in[data-phase=rest] .fph-line i{translate:0 0}" +
  "@keyframes fph-draw{to{stroke-dashoffset:0}}" +
  "@container (max-height:520px){.fph-in{--fph-band:25cqh}.fph-label,.fph-pct{bottom:46px}}" +
  "@container (max-aspect-ratio:4/5){.fph-in{--fph-k:min(50cqh,104cqw);--fph-w:min(31cqw,24cqh);--fph-band:24cqh;--fph-low:max(26px,5cqh);--fph-up:1.02}.fph-line{font-size:clamp(20px,6cqw,34px)}}" +
  "@media (prefers-reduced-motion: reduce){.fph-wash,.fph-shadow,.fph-line i,.fph-load,.fph-word text{transition:none}}"

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))

function useFont(href: string) {
  React.useEffect(() => {
    if (document.querySelector('link[href="' + href + '"]')) return
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = href
    document.head.append(l)
  }, [href])
}

// #region flip
/** The picture shown at flip k of the preloader. It starts on the second one so the first is the last to arrive. */
export function frameAt(n: number, k: number) {
  return (1 + k) % n
}
/** Seconds until the preloader lands: the first flip at or after `min` seconds that shows picture 0. */
export function landTime(n: number, min: number, step = STEP) {
  let k = Math.max(1, Math.ceil(min / step - 1e-9))
  while (frameAt(n, k) !== 0) k++
  return k * step
}
/** The pictures flicked through on the way from one to another: forwards, at least three flips, ending on `to`. */
export function flipOrder(n: number, from: number, to: number, max = 8) {
  const out: number[] = []
  if (n < 2 || from === to) return out
  let i = from
  do {
    i = (i + 1) % n
    out.push(i)
  } while (i !== to || out.length < Math.min(3, n))
  return out.slice(-max)
}
/** When each flip happens, in seconds: quick at first, then slower, so the book settles. */
export function flipTimes(m: number, first = 0.075, grow = 1.24) {
  const out: number[] = []
  let t = 0
  let d = first
  for (let i = 0; i < m; i++) {
    out.push(+t.toFixed(4))
    t += d
    d *= grow
  }
  return out
}
// #endregion

export default function FlipbookPreloaderHero({
  items = ITEMS,
  wordmark = "Kedhar",
  headline = "A design engineer's work,\npacked one kit at a time.",
  loadingLabel = "Packing the kits",
  duration = 3.2,
  intro = true,
  autoplay = 7000,
  onChange,
  background = "#e4e4e2",
  height = "100svh",
  className,
  style,
}: FlipbookPreloaderHeroProps) {
  const list = items.slice(0, MAX)
  const n = list.length
  const root = React.useRef(null as HTMLElement | null)
  const [cur, setCur] = React.useState(0)
  const changed = React.useRef(onChange)
  changed.current = onChange
  const items0 = React.useRef(list)
  items0.current = list
  useFont(FONT_HREF)

  React.useEffect(() => {
    const el = root.current
    if (!el || !n) return
    const inner = el.querySelector(".fph-in") as HTMLElement
    const kit = el.querySelector(".fph-kit") as HTMLElement
    const bar = el.querySelector(".fph-bar") as HTMLElement
    const pct = el.querySelector(".fph-pct") as HTMLElement
    const imgs = [...el.querySelectorAll(".fph-kit img")] as HTMLImageElement[]
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let phase = "load"
    let mode = "idle"
    let shown = -1
    let raf = 0
    let last = 0
    let on = false
    let seen = false
    let ready = false
    let dead = false
    let tl = 0
    let land = landTime(n, duration)
    let p = 0
    let tz = 0
    let tf = 0
    let idx = 0
    let order: number[] = []
    let times: number[] = []
    let target = 0
    let since = performance.now()

    const show = (k: number) => {
      if (k === shown) return
      for (let i = 0; i < n; i++) imgs[i].style.visibility = i === k ? "visible" : "hidden"
      shown = k
    }
    const setPhase = (v: string) => {
      phase = v
      inner.setAttribute("data-phase", v)
    }
    const size = (v: number) => kit.style.setProperty("--fph-s", v.toFixed(4))
    const arrive = (k: number) => {
      setCur(k)
      if (changed.current && items0.current[k]) changed.current(items0.current[k], k)
    }

    // the preloader's real job: every picture and the lettering face are in before the hero opens
    const waits: Promise<unknown>[] = imgs.map((im) =>
      im.complete && im.naturalWidth
        ? Promise.resolve()
        : new Promise((r) => {
            im.addEventListener("load", r, { once: true })
            im.addEventListener("error", r, { once: true })
          }),
    )
    waits.push(
      new Promise((r) => {
        const face = () => (document.fonts && document.fonts.load ? document.fonts.load("1em '" + WORD_FONT + "'").then(r, r) : r(0))
        const link = document.querySelector('link[href="' + FONT_HREF + '"]') as HTMLLinkElement | null
        if (!link || link.sheet) face()
        else {
          link.addEventListener("load", face, { once: true })
          link.addEventListener("error", r, { once: true })
        }
      }),
    )
    const cap = window.setTimeout(() => (ready = true), 6000)
    Promise.all(waits).then(() => {
      // a script face's ink is not centred on its advance, so centre the ink itself
      const c = document.createElement("canvas").getContext("2d")
      const word = el.querySelector(".fph-word") as HTMLElement
      if (c && word) {
        c.font = "100px '" + WORD_FONT + "','Brush Script MT',cursive"
        c.textAlign = "center"
        const m = c.measureText(word.textContent || "")
        word.style.setProperty("--fph-dx", ((m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 200).toFixed(4))
      }
      ready = true
    })

    const frame = (now: number) => {
      raf = 0
      // a first frame, or one after a hidden tab, must not jump
      const dt = clamp((now - last) / 1000, 0, 0.05)
      last = now
      if (mode === "load") {
        tl += dt
        if (tl >= land) {
          if (ready) {
            show(0)
            size(S1)
            bar.style.setProperty("--fph-p", "1")
            pct.textContent = "100%"
            mode = "open"
            tz = 0
            setPhase("open")
          } else land += n * STEP
        }
        if (mode === "load") {
          show(frameAt(n, Math.floor(tl / STEP)))
          p = Math.max(p, Math.min(tl / land, 0.99))
          size(S0 + (S1 - S0) * p)
          bar.style.setProperty("--fph-p", p.toFixed(4))
          pct.textContent = ("00" + Math.floor(p * 100)).slice(-3) + "%"
        }
      } else if (mode === "open") {
        tz += dt
        const q = clamp((tz - 0.12) / 1.2, 0, 1)
        size(S1 + (1 - S1) * (1 - Math.pow(1 - q, 4)))
        if (tz >= 2.7) {
          size(1)
          mode = "idle"
          setPhase("rest")
        }
      } else if (mode === "flip") {
        tf += dt
        while (idx < order.length && tf >= times[idx]) show(order[idx++])
        const total = times[times.length - 1] + 0.16
        size(1 - 0.05 * Math.sin(Math.PI * clamp(tf / total, 0, 1)))
        if (tf >= total) {
          size(1)
          mode = "idle"
          arrive(target)
        }
      }
      if (mode !== "idle" && on && !dead) raf = requestAnimationFrame(frame)
    }
    const kick = () => {
      if (!raf && on && mode !== "idle") {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }
    const go = (to: number) => {
      to = ((to % n) + n) % n
      if (mode !== "idle" || phase !== "rest" || to === shown) return
      target = to
      order = flipOrder(n, shown, to)
      times = flipTimes(order.length)
      tf = 0
      idx = 0
      mode = "flip"
      kick()
    }

    const io = new IntersectionObserver(
      (e) => {
        on = e[e.length - 1].isIntersecting
        if (!on) return
        if (!seen) {
          seen = true
          if (!intro || still || n < 2) {
            show(0)
            size(1)
            setPhase("rest")
          } else {
            mode = "load"
            setPhase("load")
          }
        }
        kick()
      },
      { threshold: 0.3 },
    )
    io.observe(el)
    const auto =
      autoplay > 0 && !still && n > 1
        ? window.setInterval(() => {
            // the wait starts once a picture has settled, not while the preloader runs
            if (mode !== "idle" || phase !== "rest" || !on || document.hidden) since = performance.now()
            else if (performance.now() - since >= autoplay) go(shown + 1)
          }, 250)
        : 0

    return () => {
      dead = true
      io.disconnect()
      cancelAnimationFrame(raf)
      window.clearTimeout(cap)
      if (auto) window.clearInterval(auto)
    }
  }, [n, intro, duration, autoplay])

  const item = list[cur] || list[0]
  const lines = headline.split("\n")
  if (!item) return null

  return (
    <section
      ref={root}
      className={"fph-root" + (className ? " " + className : "")}
      style={{ height, ["--fph-bg" as string]: background, ...style }}
      aria-label={wordmark}
    >
      <style>{CSS}</style>
      <div
        className="fph-in"
        data-phase="load"
        style={{ ["--fph-ink" as string]: item.ink || "#141414", ["--fph-base" as string]: String(item.base || 0.6) }}
      >
        <div className="fph-wash" />
        <h1 className="fph-h1" aria-label={wordmark}>
          <svg className="fph-word" aria-hidden="true" focusable="false">
            <text x="50%" y="1.02em" textAnchor="middle">
              {wordmark.split("").map((ch, i) => (
                <tspan key={i} style={{ ["--fph-i" as string]: String(i) }}>
                  {ch}
                </tspan>
              ))}
            </text>
          </svg>
        </h1>
        <div className="fph-kit" role="img" aria-label={item.name}>
          {list.map((o, i) => (
            <img key={i} src={o.image} alt="" width={600} height={1000} draggable={false} decoding="async" style={{ maxWidth: "none" }} />
          ))}
        </div>
        <div className="fph-shadow" />
        <p className="fph-line">
          {lines.map((l, i) => (
            <span key={i}>
              <i style={{ ["--fph-i" as string]: String(i) }}>{l}</i>
            </span>
          ))}
        </p>
        <div className="fph-load" aria-hidden="true">
          <span className="fph-label">{loadingLabel}</span>
          <span className="fph-pct">000%</span>
          <span className="fph-bar" />
        </div>
      </div>
    </section>
  )
}
