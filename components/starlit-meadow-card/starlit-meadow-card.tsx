"use client"

import * as React from "react"

/**
 * StarlitMeadowCard
 *
 * A tall dark contact card topped by a painted dusk meadow. The painting
 * dissolves into the card's ink body, where a serif headline, one line of
 * copy, an amber pill and a footer row sit.
 *
 * The scene is alive in three depths, all moved by the pointer through one
 * eased (lerped) value:
 *   far   - twinkling stars and a slow chain of sky lanterns, drawn in code
 *           and only over open sky (the painting's own pixels decide where),
 *           so they rise out from behind the clouds;
 *   mid   - the painting itself;
 *   near  - fireflies drifting over the meadow.
 * The pill's amber glow follows the pointer and warms as it comes close. On
 * mount the painting surfaces, the sky lights up and the copy arrives in
 * staggered beats. Reduced motion gets one still frame and no movement.
 *
 * Pass the painting as `image`. A data: or same-origin URL lets the card read
 * its pixels to find the sky; a cross-origin one without CORS still works,
 * with stars kept to the top of the frame.
 */

export type StarlitMeadowCardProps = {
  /** The painted scene. Square-ish works best; it is cropped to cover. */
  image: string
  imageAlt?: string
  /** Any CSS length. Keep it definite; the width follows at 3:4. */
  height?: number | string
  tagline?: string
  headline?: string
  description?: string
  ctaLabel?: string
  ctaHref?: string
  wordmark?: string
  services?: string[]
  /** Where the lantern chain rises, as a fraction of the painting's width. */
  lanternX?: number
  className?: string
}

// Fixed palette, set on the root so the host's colours never leak in.
const BODY = "#10151a"
const INK = "#efe9de"
const MUTED = "#a39e95"
const SOFT = "#cfc8bb"
const AMBER = "#ffb46b"

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,300;6..72,400&family=Figtree:wght@400;500&display=swap"

// #region engine
/** Small deterministic PRNG so the sky is the same on every visit. */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const GRID = 64

/**
 * Sky mask from an RGBA sample of the painting (GRID x GRID). A cell is open
 * sky when it is dark and blue AND it belongs to the unbroken run from the top
 * of its column, so blue hills under the clouds never count. The run is then
 * eroded by one cell, so nothing drawn there touches a cloud or the tree.
 */
export function skyMask(px: ArrayLike<number>, n = GRID) {
  const raw = new Uint8Array(n * n)
  for (let x = 0; x < n; x++) {
    for (let y = 0; y < n; y++) {
      const i = (y * n + x) * 4
      const r = px[i], g = px[i + 1], b = px[i + 2]
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
      if (b > r + 14 && b >= g && lum < 120) raw[y * n + x] = 1
      else break
    }
  }
  const out = new Uint8Array(n * n)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let ok = raw[y * n + x] === 1
      for (let dy = -1; dy <= 1 && ok; dy++)
        for (let dx = -1; dx <= 1 && ok; dx++) {
          const xx = x + dx, yy = y + dy
          if (xx < 0 || xx >= n || yy < 0) continue
          if (yy >= n || raw[yy * n + xx] !== 1) ok = false
        }
      out[y * n + x] = ok ? 1 : 0
    }
  return out
}

/** Fallback when pixels can't be read: open sky in the top third. */
export function topMask(n = GRID) {
  const m = new Uint8Array(n * n)
  for (let y = 0; y < Math.floor(n * 0.33); y++) for (let x = 0; x < n; x++) m[y * n + x] = 1
  return m
}

/** Ground cells for fireflies: dark, green-leaning, lower half. */
export function groundMask(px: ArrayLike<number>, n = GRID) {
  const m = new Uint8Array(n * n)
  for (let y = Math.floor(n * 0.55); y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4
      const r = px[i], g = px[i + 1], b = px[i + 2]
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
      if (g >= b && lum < 110 && lum > 14) m[y * n + x] = 1
    }
  return m
}

/** Bilinear read of a 0/1 mask at painting fractions (u, v), 0..1 out. */
export function maskAt(m: Uint8Array, u: number, v: number, n = GRID) {
  const x = Math.min(n - 1.001, Math.max(0, u * n - 0.5))
  const y = Math.min(n - 1.001, Math.max(0, v * n - 0.5))
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0
  const a = m[y0 * n + x0], b = m[y0 * n + x0 + 1], c = m[(y0 + 1) * n + x0], d = m[(y0 + 1) * n + x0 + 1]
  return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy
}

export type Star = { u: number; v: number; r: number; a: number; f: number; p: number; warm: boolean }

/** Stars only where the mask is fully open, a fixed density over the sky. */
export function makeStars(m: Uint8Array, count: number, seed = 7, n = GRID): Star[] {
  const rand = rng(seed)
  const out: Star[] = []
  let guard = 0
  while (out.length < count && guard++ < count * 60) {
    const u = rand(), v = rand()
    if (maskAt(m, u, v, n) < 0.999) continue
    const big = rand() < 0.12
    out.push({ u, v, r: big ? 1.1 + rand() * 0.7 : 0.45 + rand() * 0.55, a: big ? 0.85 : 0.35 + rand() * 0.45, f: 0.35 + rand() * 1.1, p: rand() * Math.PI * 2, warm: rand() < 0.18 })
  }
  return out
}

export const LANTERNS = 9
export const LANTERN_PERIOD = 46 // seconds for one lantern to cross the chain

/** Lantern i at time t (s): painting-fraction position, size and alpha 0..1. */
export function lantern(i: number, t: number, x: number, top = 0.2, bottom = 0.5) {
  const p = (((i / LANTERNS + t / LANTERN_PERIOD) % 1) + 1) % 1
  const v = bottom - p * (bottom - top)
  const u = x + Math.sin(t * 0.21 + i * 1.7) * 0.0025
  const fade = Math.min(1, p / 0.14) * Math.min(1, (1 - p) / 0.3)
  return { u, v, p, size: 1.55 - p * 0.75, alpha: Math.max(0, fade) }
}

/** Frame-rate independent ease toward a target. */
export function follow(cur: number, target: number, dt: number, ms = 260) {
  return cur + (target - cur) * (1 - Math.exp(-dt / ms))
}

/** Cover-fit an iw x ih image into a w x h box (object-position 50% pos). */
export function cover(iw: number, ih: number, w: number, h: number, posY = 0.5) {
  const s = Math.max(w / iw, h / ih)
  return { s, ox: (w - iw * s) / 2, oy: (h - ih * s) * posY }
}

/** Parallax depth per plane, as a fraction of the card's width. */
export const DEPTH = { far: 0.01, mid: 0.025, near: 0.052 }
export const OVERSCAN = 0.04 // each plane is laid out this much larger on every side
// #endregion

const CSS = [
  ".smc-root{position:relative;display:grid;box-sizing:border-box;overflow:hidden;isolation:isolate;container-type:inline-size;border-radius:22px;background:var(--smc-body);color:var(--smc-ink);box-shadow:0 1px 0 rgba(255,255,255,.06) inset,0 0 0 1px rgba(0,0,0,.55),0 30px 60px -24px rgba(32,26,18,.45),0 14px 24px -14px rgba(32,26,18,.35);font-family:Figtree,ui-sans-serif,system-ui,-apple-system,Segoe UI,sans-serif;-webkit-font-smoothing:antialiased}",
  ".smc-root *{box-sizing:border-box}",
  ".smc-art{position:absolute;left:0;right:0;top:0;height:61%;overflow:hidden;z-index:0;-webkit-mask-image:linear-gradient(to bottom,#000 0%,#000 60%,rgba(0,0,0,.5) 80%,transparent 100%);mask-image:linear-gradient(to bottom,#000 0%,#000 60%,rgba(0,0,0,.5) 80%,transparent 100%);animation:smc-surface 1.8s cubic-bezier(.22,.7,.18,1) both}",
  ".smc-plane{position:absolute;inset:-4cqw;will-change:transform}",
  ".smc-plane img{display:block;width:100%;height:100%;max-width:none;object-fit:cover;object-position:50% 30%;user-select:none;-webkit-user-drag:none}",
  ".smc-plane canvas{display:block;width:100%;height:100%}",
  ".smc-content{position:relative;z-index:2;display:grid;grid-template-rows:auto 1fr auto auto;min-height:0;padding:6.6cqw 7cqw 6cqw}",
  ".smc-tag{margin:0;font-family:Newsreader,Iowan Old Style,Palatino Linotype,Georgia,serif;font-weight:400;font-size:max(12px,4.5cqw);line-height:1.2;letter-spacing:-.005em;color:var(--smc-ink);text-shadow:0 1px 10px rgba(6,10,24,.55)}",
  ".smc-main{display:grid;justify-items:start;gap:0}",
  ".smc-h{margin:0;font-family:Newsreader,Iowan Old Style,Palatino Linotype,Georgia,serif;font-weight:300;font-size:max(20px,8.7cqw);line-height:1.02;letter-spacing:-.018em;color:var(--smc-ink);text-wrap:balance}",
  ".smc-p{margin:max(6px,2.2cqw) 0 0;font-size:max(11px,3.55cqw);line-height:1.4;color:var(--smc-muted);max-width:34ch;text-wrap:pretty}",
  ".smc-cta{--gx:50%;--gi:.35;position:relative;display:inline-flex;align-items:center;gap:.5em;margin-top:max(10px,4.4cqw);padding:.62em 1.15em .66em;border-radius:999px;font-size:max(11px,3.35cqw);font-weight:500;line-height:1;letter-spacing:.005em;color:#f6e7d4;text-decoration:none;border:1px solid rgba(255,178,110,calc(.18 + var(--gi) * .22));background:radial-gradient(120% 160% at var(--gx) 130%,rgba(255,150,70,calc(.18 + var(--gi) * .5)),transparent 62%),linear-gradient(180deg,#3a2719,#22170f);box-shadow:0 0 0 1px rgba(0,0,0,.35),0 0 calc(10px + var(--gi) * 22px) calc(var(--gi) * 2px) rgba(255,140,60,calc(.1 + var(--gi) * .28)),inset 0 1px 0 rgba(255,214,170,.18);transition:color .4s ease}",
  ".smc-cta:hover{color:#fff4e6}",
  ".smc-cta:focus-visible{outline:2px solid var(--smc-amber);outline-offset:3px}",
  ".smc-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:max(14px,6.6cqw);font-size:max(11px,3.45cqw);line-height:1.2;color:var(--smc-soft)}",
  ".smc-mark{letter-spacing:.01em;white-space:nowrap}",
  ".smc-svc{display:flex;align-items:center;gap:max(6px,2.2cqw);margin:0;padding:0;list-style:none;white-space:nowrap}",
  ".smc-svc li{display:flex;align-items:center;gap:max(6px,2.2cqw)}",
  ".smc-svc svg{width:max(7px,2.1cqw);height:max(7px,2.1cqw);color:var(--smc-soft);opacity:.85}",
  ".smc-rise{animation:smc-rise 1s cubic-bezier(.2,.7,.2,1) both}",
  "@keyframes smc-surface{from{opacity:0;transform:translateY(2.4cqw)}to{opacity:1;transform:none}}",
  "@keyframes smc-rise{from{opacity:0;transform:translateY(.7em)}to{opacity:1;transform:none}}",
  "@media (prefers-reduced-motion:reduce){.smc-art,.smc-rise{animation:none}}",
].join("\n")

const DELAYS = [0.45, 0.8, 1.15, 1.45, 1.75]

function Sparkle() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M8 0C8.5 4.7 11.3 7.5 16 8C11.3 8.5 8.5 11.3 8 16C7.5 11.3 4.7 8.5 0 8C4.7 7.5 7.5 4.7 8 0Z" />
    </svg>
  )
}

export default function StarlitMeadowCard({
  image,
  imageAlt = "",
  height = 560,
  tagline = "Made after dark, with care.",
  headline = "Let’s make something that lingers.",
  description = "Interfaces and motion by Kedhareswer, calm to use and warm to look at.",
  ctaLabel = "Start a project",
  ctaHref = "#contact",
  wordmark = "Kedhareswer",
  services = ["design", "motion", "code"],
  lanternX = 0.36,
  className,
}: StarlitMeadowCardProps) {
  const rootRef = React.useRef(null as HTMLElement | null)
  const imgRef = React.useRef(null as HTMLImageElement | null)
  const farRef = React.useRef(null as HTMLDivElement | null)
  const midRef = React.useRef(null as HTMLDivElement | null)
  const nearRef = React.useRef(null as HTMLDivElement | null)
  const farCv = React.useRef(null as HTMLCanvasElement | null)
  const nearCv = React.useRef(null as HTMLCanvasElement | null)
  const ctaRef = React.useRef(null as HTMLAnchorElement | null)

  React.useEffect(() => {
    if (typeof document === "undefined" || document.querySelector('link[data-smc-fonts]')) return
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = FONT_HREF
    l.setAttribute("data-smc-fonts", "")
    document.head.appendChild(l)
  }, [])

  React.useEffect(() => {
    const root = rootRef.current, img = imgRef.current, fc = farCv.current, nc = nearCv.current
    if (!root || !img || !fc || !nc) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const fx = fc.getContext("2d"), nx = nc.getContext("2d")
    if (!fx || !nx) return

    let sky = topMask(), ground = new Uint8Array(GRID * GRID)
    let stars: Star[] = []
    type Fly = { u: number; v: number; s: number; f: number; p: number; blink: number }
    let flies: Fly[] = []
    let iw = 1, ih = 1, W = 0, H = 0, dpr = 1
    let ready = false

    // A soft round glow, pre-drawn once, stamped for lanterns and fireflies.
    const glow = document.createElement("canvas")
    glow.width = glow.height = 64
    const gx = glow.getContext("2d")!
    const grad = gx.createRadialGradient(32, 32, 0, 32, 32, 32)
    grad.addColorStop(0, "rgba(255,236,200,1)")
    grad.addColorStop(0.18, "rgba(255,190,110,.75)")
    grad.addColorStop(0.5, "rgba(255,140,60,.16)")
    grad.addColorStop(1, "rgba(255,120,40,0)")
    gx.fillStyle = grad
    gx.fillRect(0, 0, 64, 64)

    const analyse = () => {
      iw = img.naturalWidth || 1
      ih = img.naturalHeight || 1
      try {
        const c = document.createElement("canvas")
        c.width = c.height = GRID
        const cx = c.getContext("2d", { willReadFrequently: true })!
        cx.drawImage(img, 0, 0, GRID, GRID)
        const px = cx.getImageData(0, 0, GRID, GRID).data
        sky = skyMask(px)
        ground = groundMask(px)
      } catch {
        // Cross-origin without CORS: keep stars high, fireflies low.
        sky = topMask()
        ground = new Uint8Array(GRID * GRID)
        for (let i = Math.floor(GRID * 0.6) * GRID; i < GRID * GRID; i++) ground[i] = 1
      }
      let open = 0
      for (let i = 0; i < sky.length; i++) open += sky[i]
      stars = makeStars(sky, Math.round(open * 0.42), 11)
      const rand = rng(23)
      flies = []
      let guard = 0
      while (flies.length < 22 && guard++ < 4000) {
        const u = rand(), v = 0.55 + rand() * 0.45
        if (maskAt(ground, u, v) < 0.999) continue
        flies.push({ u, v, s: 0.7 + rand() * 0.9, f: 0.12 + rand() * 0.22, p: rand() * 100, blink: 3 + rand() * 4 })
      }
      ready = true
    }

    const size = () => {
      const r = fc.getBoundingClientRect()
      W = r.width
      H = r.height
      dpr = Math.min(2, window.devicePixelRatio || 1)
      for (const c of [fc, nc]) {
        c.width = Math.max(1, Math.round(W * dpr))
        c.height = Math.max(1, Math.round(H * dpr))
      }
    }

    // Painting fraction -> plane pixels, matching the <img> cover fit.
    const place = (u: number, v: number) => {
      const c = cover(iw, ih, W, H, 0.3)
      return [c.ox + u * iw * c.s, c.oy + v * ih * c.s, c.s * iw] as const
    }

    let t0 = performance.now()
    const draw = (now: number) => {
      if (!ready || !W) return
      const t = reduce ? 20 : (now - t0) / 1000
      const intro = reduce ? 1 : Math.min(1, Math.max(0, (t - 0.7) / 2.2))
      const lit = intro * intro * (3 - 2 * intro)
      fx.setTransform(dpr, 0, 0, dpr, 0, 0)
      fx.clearRect(0, 0, W, H)
      const [, , pw] = place(0, 0)
      const k = pw / 1254 // star sizes follow the painting's scale
      for (const s of stars) {
        const [x, y] = place(s.u, s.v)
        const tw = reduce ? 0.8 : 0.62 + 0.38 * Math.sin(t * s.f + s.p)
        fx.globalAlpha = s.a * tw * lit
        fx.fillStyle = s.warm ? "#ffe3c4" : "#e9f0ff"
        fx.beginPath()
        fx.arc(x, y, Math.max(0.45, s.r * k * 1.5), 0, Math.PI * 2)
        fx.fill()
      }
      fx.globalCompositeOperation = "lighter"
      for (let i = 0; i < LANTERNS; i++) {
        const L = lantern(i, t, lanternX)
        const open = maskAt(sky, L.u, L.v)
        const a = L.alpha * open * lit
        if (a < 0.01) continue
        const [x, y] = place(L.u, L.v)
        const g = Math.max(5, 15 * k * L.size * 1.6)
        fx.globalAlpha = a
        fx.drawImage(glow, x - g / 2, y - g / 2, g, g)
        fx.globalAlpha = a * 0.95
        fx.fillStyle = "#ffd9a6"
        fx.beginPath()
        fx.arc(x, y, Math.max(0.7, 1.35 * k * L.size * 1.5), 0, Math.PI * 2)
        fx.fill()
      }
      fx.globalCompositeOperation = "source-over"
      fx.globalAlpha = 1

      nx.setTransform(dpr, 0, 0, dpr, 0, 0)
      nx.clearRect(0, 0, W, H)
      nx.globalCompositeOperation = "lighter"
      for (const f of flies) {
        const u = f.u + Math.sin(t * f.f + f.p) * 0.018 + Math.sin(t * f.f * 0.37 + f.p * 2) * 0.012
        const v = f.v + Math.cos(t * f.f * 0.8 + f.p) * 0.012
        const ph = ((t + f.p) % f.blink) / f.blink
        const pulse = reduce ? 0.7 : Math.pow(Math.sin(Math.PI * Math.min(1, ph / 0.55)), 2)
        const [x, y] = place(u, v)
        // Fade out before the dark band, so no glow ever sits behind the copy.
        const ov = (W - root.clientWidth) / 2
        const floor = ov + (H - 2 * ov) * 0.66
        const a = pulse * lit * 0.9 * Math.max(0, Math.min(1, (floor - y) / (H * 0.07)))
        if (a < 0.01) continue
        const g = Math.max(9, 30 * k * f.s * 1.5)
        nx.globalAlpha = a
        nx.drawImage(glow, x - g / 2, y - g / 2, g, g)
      }
      nx.globalCompositeOperation = "source-over"
      nx.globalAlpha = 1
    }

    // Pointer: one eased value drives every plane and the pill's glow.
    let tx = 0, ty = 0, cx = 0, cy = 0
    let gxT = 50, gxC = 50, giT = 0.35, giC = 0.35
    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect()
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
      const b = ctaRef.current?.getBoundingClientRect()
      if (b) {
        gxT = Math.max(0, Math.min(100, ((e.clientX - b.left) / b.width) * 100))
        const d = Math.hypot(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2))
        giT = 0.35 + 0.65 * Math.max(0, 1 - d / (r.width * 0.55))
      }
    }
    const onLeave = () => {
      tx = ty = 0
      gxT = 50
      giT = 0.35
    }

    const apply = () => {
      const w = root.getBoundingClientRect().width
      const set = (el: HTMLDivElement | null, d: number) => {
        if (el) el.style.transform = "translate3d(" + (-cx * d * w).toFixed(2) + "px," + (-cy * d * w * 0.6).toFixed(2) + "px,0)"
      }
      set(farRef.current, DEPTH.far)
      set(midRef.current, DEPTH.mid)
      set(nearRef.current, DEPTH.near)
      const c = ctaRef.current
      if (c) {
        c.style.setProperty("--gx", gxC.toFixed(1) + "%")
        c.style.setProperty("--gi", giC.toFixed(3))
      }
    }

    let raf = 0, last = performance.now(), visible = true
    const loop = (now: number) => {
      const dt = Math.min(64, now - last)
      last = now
      cx = follow(cx, tx, dt, 320)
      cy = follow(cy, ty, dt, 320)
      gxC = follow(gxC, gxT, dt, 220)
      giC = follow(giC, giT, dt, 300)
      apply()
      draw(now)
      raf = visible ? requestAnimationFrame(loop) : 0
    }
    const start = () => {
      if (reduce || raf) return
      last = performance.now()
      raf = requestAnimationFrame(loop)
    }

    const onReady = () => {
      analyse()
      size()
      if (reduce) draw(0)
      else start()
    }
    if (img.complete && img.naturalWidth) onReady()
    else img.addEventListener("load", onReady)

    const ro = new ResizeObserver(() => {
      size()
      if (reduce) draw(0)
    })
    ro.observe(fc)
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting
      if (visible) start()
    })
    io.observe(root)
    if (!reduce) {
      root.addEventListener("pointermove", onMove)
      root.addEventListener("pointerleave", onLeave)
    }
    t0 = performance.now()
    return () => {
      cancelAnimationFrame(raf)
      img.removeEventListener("load", onReady)
      ro.disconnect()
      io.disconnect()
      root.removeEventListener("pointermove", onMove)
      root.removeEventListener("pointerleave", onLeave)
    }
  }, [image, lanternX])

  const style = {
    height,
    width: "auto",
    aspectRatio: "3 / 4",
    maxWidth: "100%",
    "--smc-body": BODY,
    "--smc-ink": INK,
    "--smc-muted": MUTED,
    "--smc-soft": SOFT,
    "--smc-amber": AMBER,
    "--color-foreground": INK,
    "--color-background": BODY,
  } as React.CSSProperties

  return (
    <article ref={rootRef} className={"smc-root" + (className ? " " + className : "")} style={style}>
      <style>{CSS}</style>
      <div className="smc-art">
        <div ref={midRef} className="smc-plane">
          <img ref={imgRef} src={image} alt={imageAlt} draggable={false} decoding="async" />
        </div>
        <div ref={farRef} className="smc-plane" aria-hidden="true">
          <canvas ref={farCv} />
        </div>
        <div ref={nearRef} className="smc-plane" aria-hidden="true">
          <canvas ref={nearCv} />
        </div>
      </div>
      <div className="smc-content">
        <p className="smc-tag smc-rise" style={{ animationDelay: DELAYS[0] + "s" }}>
          {tagline}
        </p>
        <div />
        <div className="smc-main">
          <h2 className="smc-h smc-rise" style={{ animationDelay: DELAYS[1] + "s" }}>
            {headline}
          </h2>
          <p className="smc-p smc-rise" style={{ animationDelay: DELAYS[2] + "s" }}>
            {description}
          </p>
          <a ref={ctaRef} className="smc-cta smc-rise" href={ctaHref} style={{ animationDelay: DELAYS[3] + "s" }}>
            {ctaLabel}
          </a>
        </div>
        <footer className="smc-foot smc-rise" style={{ animationDelay: DELAYS[4] + "s" }}>
          <span className="smc-mark">{wordmark}</span>
          <ul className="smc-svc">
            {services.map((s, i) => (
              <li key={s}>
                {i > 0 && <Sparkle />}
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </footer>
      </div>
    </article>
  )
}
