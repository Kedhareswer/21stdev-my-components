"use client"

import * as React from "react"

/**
 * Colour Split Picker: one product photo cut into strips, one per colour, so a
 * shopper sees every colour at once. Drag a line to see more of one, or click a
 * colour to fill the frame with it. The button always names the widest colour.
 */

export type ColourOption = {
  /** Shown on the photo and in the button. */
  name: string
  /** The same photo in this colour. All photos need the same size and framing. */
  image: string
}

export type ColourSplitPickerProps = {
  /** Two to six colours of one photo. */
  options?: ColourOption[]
  title?: string
  price?: string
  /** Opens one colour and closes it again the first time it is seen. */
  intro?: boolean
  /** Runs when the shopper presses the button with a colour chosen. */
  onAdd?: (option: ColourOption) => void
  /** Runs when the widest colour changes; null while the strips are even. */
  onChange?: (option: ColourOption | null) => void
  /** Colours of the bar under the photo (hex). */
  background?: string
  ink?: string
  /** Any CSS length. */
  height?: number | string
  className?: string
  style?: React.CSSProperties
}

const SITE = "https://kedhar-components.pages.dev/"
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,600..800&display=swap"
const MAX = 6
/** The narrowest a strip may get, as a share of the width. */
const SLIVER = 0.045
const OPTIONS: ColourOption[] = [
  { name: "Amber", image: SITE + "colour-split-picker/amber.webp" },
  { name: "Cobalt", image: SITE + "colour-split-picker/cobalt.webp" },
  { name: "Moss", image: SITE + "colour-split-picker/moss.webp" },
  { name: "Rose", image: SITE + "colour-split-picker/rose.webp" },
]

const CSS =
  ".csp-root{position:relative;width:100%;overflow:hidden;container-type:size;touch-action:pan-y}" +
  ".csp-in{position:absolute;inset:0;--csp-bar:112px;--csp-pad:40px;background:var(--csp-bg);color:var(--csp-ink);font-family:Archivo,ui-sans-serif,system-ui,sans-serif;user-select:none;-webkit-user-select:none}" +
  ".csp-root *{box-sizing:border-box}" +
  ".csp-root button{font:inherit;color:inherit;border:0;background:none;padding:0;margin:0;cursor:pointer}" +
  ".csp-root button:focus-visible{outline:3px solid currentColor;outline-offset:4px}" +
  ".csp-strip{position:absolute;left:0;right:0;top:0;bottom:var(--csp-bar);overflow:hidden;cursor:pointer;background:#d9d9d9}" +
  ".csp-strip img{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;object-fit:cover;object-position:50% 0;display:block;pointer-events:none}" +
  ".csp-root .csp-name{position:absolute;bottom:28px;margin-left:22px;padding:11px 16px;border-radius:22px;background:#fff;color:#131313;font-weight:700;font-size:18px;line-height:1;white-space:nowrap;transition:opacity .25s}" +
  ".csp-root .csp-name.csp-first{margin-left:var(--csp-pad)}" +
  ".csp-name[data-hide]{opacity:0;pointer-events:none}" +
  ".csp-root .csp-line{position:absolute;top:0;bottom:var(--csp-bar);width:44px;margin-left:-22px;cursor:ew-resize;touch-action:none}" +
  ".csp-root .csp-line:focus-visible{outline-offset:-6px;outline-color:#fff}" +
  ".csp-line:before{content:'';position:absolute;left:20px;width:4px;top:0;bottom:0;background:#fff}" +
  ".csp-line:after{content:'';position:absolute;left:13px;top:50%;width:18px;height:56px;margin-top:-28px;border-radius:9px;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.25);transition:height .25s,margin-top .25s}" +
  ".csp-line:hover:after,.csp-line[data-drag]:after{height:84px;margin-top:-42px}" +
  ".csp-bar{position:absolute;left:var(--csp-pad);right:var(--csp-pad);bottom:0;height:var(--csp-bar);display:flex;align-items:center;justify-content:space-between;gap:20px}" +
  ".csp-title{margin:0;font-weight:800;font-stretch:112%;font-size:clamp(26px,2.6cqw,38px);line-height:1.1;letter-spacing:-.03em}" +
  ".csp-price{margin:8px 0 0;font-size:20px;line-height:1.2;font-weight:600}" +
  ".csp-root .csp-cta{flex:none;height:60px;padding:0 28px;border-radius:30px;background:var(--csp-ink);color:var(--csp-bg);font-weight:700;font-size:17px;white-space:nowrap;transition:transform .3s}" +
  ".csp-cta:hover{transform:scale(1.04)}" +
  "@container (max-width:900px){.csp-in{--csp-bar:96px;--csp-pad:20px}.csp-root .csp-name,.csp-root .csp-name.csp-first{margin-left:10px;font-size:14px;padding:9px 11px;bottom:16px}.csp-bar{gap:12px}.csp-title{font-size:21px}.csp-price{font-size:17px;margin-top:5px}.csp-root .csp-cta{height:50px;padding:0 18px;font-size:15px}}" +
  "@media (prefers-reduced-motion: reduce){.csp-name,.csp-line:after,.csp-root .csp-cta{transition:none}}"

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

// #region split
/** Line positions (0..1) when option k fills the frame; k = -1 gives even strips. */
export function layout(n: number, k: number, sliver = SLIVER) {
  const t: number[] = []
  for (let i = 0; i <= n; i++) t.push(k < 0 ? i / n : i <= k ? i * sliver : 1 - (n - i) * sliver)
  t[0] = 0
  t[n] = 1
  return t
}
/** Moves line k to v and pushes its neighbours so no strip gets thinner than a sliver. */
export function moveLine(t: number[], k: number, v: number, sliver = SLIVER) {
  const n = t.length - 1
  const out = t.slice()
  out[k] = clamp(v, k * sliver, 1 - (n - k) * sliver)
  for (let j = k - 1; j > 0; j--) out[j] = Math.min(out[j], out[j + 1] - sliver)
  for (let j = k + 1; j < n; j++) out[j] = Math.max(out[j], out[j - 1] + sliver)
  return out
}
/** The widest strip, or -1 while they are all about even. */
export function widest(t: number[]) {
  const n = t.length - 1
  if (t.every((v, i) => Math.abs(v - i / n) < 0.02)) return -1
  let k = 0
  for (let i = 1; i < n; i++) if (t[i + 1] - t[i] > t[k + 1] - t[k] + 0.02) k = i
  return k
}
// #endregion

export default function ColourSplitPicker({
  options = OPTIONS,
  title = "Silk slip dress",
  price = "$180",
  intro = true,
  onAdd,
  onChange,
  background = "#ffffff",
  ink = "#131313",
  height = "100svh",
  className,
  style,
}: ColourSplitPickerProps) {
  const list = options.slice(0, MAX)
  const n = list.length
  const root = React.useRef(null as HTMLDivElement | null)
  const live = React.useRef({
    t: layout(n, -1),
    full: -1,
    drag: 0,
    touched: false,
    sliver: SLIVER,
    kick: () => {},
  })
  const [pick, setPick] = React.useState(-1)
  const [bag, setBag] = React.useState(-1)
  const changed = React.useRef(onChange)
  changed.current = onChange
  useFont(FONT_HREF)

  const apply = (t: number[], full: number) => {
    const s = live.current
    s.t = t
    s.full = full
    s.kick()
    const k = widest(t)
    setBag(-1)
    setPick((was) => {
      if (was !== k && changed.current) changed.current(k < 0 ? null : list[k])
      return k
    })
  }
  const choose = (k: number) => {
    live.current.touched = true
    apply(layout(n, live.current.full === k ? -1 : k, live.current.sliver), live.current.full === k ? -1 : k)
  }
  const drag = (k: number, clientX: number) => {
    const r = root.current ? root.current.getBoundingClientRect() : null
    if (r && r.width) apply(moveLine(live.current.t, k, (clientX - r.left) / r.width, live.current.sliver), -1)
  }

  React.useEffect(() => {
    const el = root.current
    if (!el || n < 2) return
    const s = live.current
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const strips = [...el.querySelectorAll(".csp-strip")] as HTMLElement[]
    const names = [...el.querySelectorAll(".csp-name")] as HTMLElement[]
    const lines = [...el.querySelectorAll(".csp-line")] as HTMLElement[]
    s.t = layout(n, -1)
    s.full = -1
    // strips open from the left the first time; with reduced motion they start in place
    const x = still ? s.t.slice() : s.t.map((_, i) => (i ? 1 : 0))
    let w = 0
    let nw: number[] = []
    let raf = 0
    let last = 0
    let on = false
    const timers: number[] = []

    const paint = () => {
      const small = w <= 900
      for (let i = 0; i < n; i++) {
        strips[i].style.clipPath = "inset(0 " + ((1 - x[i + 1]) * 100).toFixed(3) + "% 0 " + (x[i] * 100).toFixed(3) + "%)"
        names[i].style.left = (x[i] * w).toFixed(1) + "px"
        const room = (x[i + 1] - x[i]) * w > nw[i] + (small ? 18 : 44)
        if (room) names[i].removeAttribute("data-hide")
        else names[i].setAttribute("data-hide", "")
        if (i) {
          lines[i - 1].style.left = (x[i] * w).toFixed(1) + "px"
          lines[i - 1].setAttribute("aria-valuenow", String(Math.round(s.t[i] * 100)))
        }
      }
    }
    const frame = (now: number) => {
      raf = 0
      // a first frame, or one after a hidden tab, must not jump
      const dt = clamp((now - last) / 1000, 0, 0.05)
      last = now
      let moving = false
      for (let i = 1; i < n; i++) {
        const k = still ? 1 : 1 - Math.exp(-(s.drag === i ? 30 : 5.5) * dt)
        x[i] += (s.t[i] - x[i]) * k
        if (Math.abs(s.t[i] - x[i]) > 0.0002) moving = true
        else x[i] = s.t[i]
      }
      paint()
      if (moving && on) raf = requestAnimationFrame(frame)
    }
    s.kick = () => {
      if (!raf && on) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }
    const measure = () => {
      w = el.clientWidth
      // on a phone a sliver still has to keep two grips apart
      s.sliver = Math.max(SLIVER, Math.min(30 / Math.max(w, 1), 0.6 / n))
      if (s.full >= 0) s.t = layout(n, s.full, s.sliver)
      nw = names.map((b) => b.offsetWidth)
      paint()
    }
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    measure()

    let seen = false
    const io = new IntersectionObserver(
      (e) => {
        on = e[e.length - 1].isIntersecting
        if (!on) return
        s.kick()
        if (seen) return
        seen = true
        if (!intro || still) return
        const k = Math.min(1, n - 1)
        timers.push(window.setTimeout(() => !s.touched && apply(layout(n, k, s.sliver), k), 3600))
        timers.push(window.setTimeout(() => !s.touched && apply(layout(n, -1), -1), 6200))
      },
      { threshold: 0.35 },
    )
    io.observe(el)

    return () => {
      io.disconnect()
      ro.disconnect()
      cancelAnimationFrame(raf)
      timers.forEach((t) => window.clearTimeout(t))
      s.kick = () => {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, intro])

  const press = () => {
    live.current.touched = true
    if (pick < 0) {
      const k = Math.min(1, n - 1)
      apply(layout(n, k, live.current.sliver), k)
    } else {
      setBag(pick)
      if (onAdd) onAdd(list[pick])
    }
  }
  const label =
    bag >= 0 && list[bag]
      ? list[bag].name + " is in your bag"
      : pick < 0 || !list[pick]
        ? "Pick a colour"
        : "Add " + list[pick].name.toLowerCase() + " to bag"

  return (
    <div
      ref={root}
      className={"csp-root" + (className ? " " + className : "")}
      style={{
        height,
        ["--csp-bg" as string]: background,
        ["--csp-ink" as string]: ink,
        ...style,
      }}
    >
      <style>{CSS}</style>
      <div className="csp-in">
        {list.map((o, i) => (
          <div
            key={"s" + i}
            className="csp-strip"
            style={{
              clipPath: "inset(0 " + (1 - (i + 1) / n) * 100 + "% 0 " + (i / n) * 100 + "%)",
            }}
            onClick={() => choose(i)}
          >
            <img
              src={o.image}
              alt={title + " in " + o.name.toLowerCase()}
              width={1568}
              height={1024}
              draggable={false}
              style={{ maxWidth: "none" }}
            />
            <button
              type="button"
              className={"csp-name" + (i ? "" : " csp-first")}
              style={{ left: (i / n) * 100 + "%" }}
              aria-label={"Show " + o.name + " full size"}
              onClick={(e) => {
                e.stopPropagation()
                choose(i)
              }}
            >
              {o.name}
            </button>
          </div>
        ))}
        {list.slice(1).map((o, i) => {
          const k = i + 1
          return (
            <button
              key={"l" + k}
              type="button"
              role="slider"
              className="csp-line"
              style={{ left: (k / n) * 100 + "%" }}
              aria-label={"Line between " + list[i].name + " and " + o.name}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round((k / n) * 100)}
              onPointerDown={(e) => {
                live.current.touched = true
                live.current.drag = k
                e.currentTarget.setPointerCapture(e.pointerId)
                e.currentTarget.setAttribute("data-drag", "")
              }}
              onPointerMove={(e) => {
                if (live.current.drag === k) drag(k, e.clientX)
              }}
              onPointerUp={(e) => {
                live.current.drag = 0
                e.currentTarget.removeAttribute("data-drag")
              }}
              onPointerCancel={(e) => {
                live.current.drag = 0
                e.currentTarget.removeAttribute("data-drag")
              }}
              onKeyDown={(e) => {
                if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
                e.preventDefault()
                live.current.touched = true
                apply(moveLine(live.current.t, k, live.current.t[k] + (e.key === "ArrowRight" ? 0.03 : -0.03), live.current.sliver), -1)
              }}
            />
          )
        })}
        <div className="csp-bar">
          <div>
            <h3 className="csp-title">{title}</h3>
            {price ? <p className="csp-price">{price}</p> : null}
          </div>
          <button type="button" className="csp-cta" onClick={press}>
            {label}
          </button>
        </div>
      </div>
    </div>
  )
}
