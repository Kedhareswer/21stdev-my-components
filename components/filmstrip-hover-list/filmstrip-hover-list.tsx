"use client"

import * as React from "react"

/*
 * Filmstrip Hover List: a list of names set large. The active name stands
 * inside a strip of its own pictures, which parts to make room for it. Move to
 * another name and the strip travels there, bending like film, while every
 * frame rolls on to that name's pictures. Click and the strip closes up and
 * grows into a gallery you can drag.
 */

export type FilmPicture = {
  src: string
  /** Horizontal focus of the crop, 0 (left) to 1 (right). Default 0.5. */
  at?: number
}

export type FilmItem = {
  name: string
  /** One short sentence, shown at the foot. */
  line?: string
  /** Six pictures fill the strip without a repeat. */
  pictures: FilmPicture[]
  /** Page colour while this name is active. */
  field: string
  /** Text colour on that field. */
  ink: string
}

export type FilmstripHoverListProps = {
  items?: FilmItem[]
  /** Any CSS length. Default 100svh. */
  height?: number | string
  /** Name that is active first. */
  start?: number
  /** ms per name while nobody is using it; 0 turns it off. */
  autoplay?: number
  /** Accessible name of the list. */
  label?: string
  onOpen?: (index: number) => void
  className?: string
}

const SITE = "https://kedhar-components.pages.dev/"
const FONT = "https://fonts.googleapis.com/css2?family=Unbounded:wght@800&family=Figtree:wght@500;600&display=swap"

function set(name: string, at: number[] = []): FilmPicture[] {
  return [1, 2, 3, 4, 5, 6].map((n, i) => ({ src: SITE + "filmstrip-hover-list/" + name + "-" + n + ".webp", at: at[i] ?? 0.5 }))
}

const SAMPLE: FilmItem[] = [
  { name: "Collage", line: "Posters cut from paper, paint and photographs.", pictures: set("collage"), field: "#f5b800", ink: "#1c1200" },
  { name: "Labels", line: "Names and packets for things on a shelf.", pictures: set("label"), field: "#0b5a35", ink: "#fff3dc" },
  { name: "Parties", line: "One flash, one roll of film, one long night.", pictures: set("party"), field: "#4a1608", ink: "#ffe6c7" },
  { name: "Blooms", line: "Flowers tied, wrapped and ready to hand over.", pictures: set("bloom"), field: "#e79db4", ink: "#3a0718" },
  { name: "Trails", line: "Six stops on the walk up to the snow.", pictures: set("trail"), field: "#1f4f86", ink: "#f1f7ff" },
  { name: "Lights", line: "Rooms where the light is the only furniture.", pictures: set("light", [0.62, 0.55, 0.62, 0.5, 0.3, 0.62]), field: "#a5130a", ink: "#fff0e6" },
  { name: "Things", line: "Everyday objects, all in one red.", pictures: set("thing"), field: "#f2bfae", ink: "#240b07" },
]

// Frame widths as a share of the strip's height. The same for every name, so
// nothing reflows when the pictures change.
const SLOTS = [1, 0.8, 0.94, 0.8, 1, 0.88]
const DIM = 0.62
// Closer than this to a row counts as being there.
const SETTLED = 0.03

// #region logic
export function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v
}
export function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t
}
export function ease(t: number): number {
  const x = clamp(t, 0, 1)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}
/** How active row i is when the list sits at p. The weights always add to 1. */
export function weight(i: number, p: number): number {
  return Math.max(0, 1 - Math.abs(i - p))
}
/** Centre of row i: one row is `tall`, the others `small`, shared by weight. */
export function rowY(i: number, p: number, top: number, small: number, tall: number): number {
  let y = top
  for (let k = 0; k < i; k++) y += mix(small, tall, weight(k, p))
  return y + mix(small, tall, weight(i, p)) / 2
}
/** Centre of the strip at p. */
export function stripY(p: number, n: number, top: number, small: number, tall: number): number {
  let y = 0
  for (let i = 0; i < n; i++) {
    const w = weight(i, p)
    if (w) y += w * rowY(i, p, top, small, tall)
  }
  return y
}
/**
 * The row under y once the list has settled on `active`. Whatever it returns
 * opens under the same y, so a resting pointer never flips between rows.
 */
export function rowAt(y: number, active: number, n: number, top: number, small: number, tall: number): number {
  const v = y - top
  if (v < active * small) return clamp(Math.floor(v / small), 0, n - 1)
  if (v < active * small + tall) return active
  return clamp(active + 1 + Math.floor((v - active * small - tall) / small), 0, n - 1)
}
/** One step of a critically damped spring, exact for any dt. */
export function glide(x: number, v: number, to: number, w: number, dt: number): [number, number] {
  const d = x - to
  const c = v + w * d
  const e = Math.exp(-w * dt)
  return [to + (d + c * dt) * e, (v - w * c * dt) * e]
}
/** Step the opening towards 0 or 1, and stay there once it arrives. */
export function unfold(o: number, to: number, dt: number): number {
  return to > o ? Math.min(to, o + dt / 1.05) : Math.max(to, o - dt / 0.95)
}
type Lab = [number, number, number]
/** #rrggbb to OKLab, where a mix keeps an even lightness. */
export function toLab(hex: string): Lab {
  const v = parseInt(hex.slice(1), 16)
  const [r, g, b] = [16, 8, 0].map((s) => {
    const c = ((v >> s) & 255) / 255
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}
export function mixLab(a: Lab, b: Lab, t: number): Lab {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
}
export function css([L, x, y]: Lab): string {
  const l = Math.pow(L + 0.3963377774 * x + 0.2158037573 * y, 3)
  const m = Math.pow(L - 0.1055613458 * x - 0.0638541728 * y, 3)
  const s = Math.pow(L - 0.0894841775 * x - 1.291485548 * y, 3)
  const ch = (v: number) => Math.round(255 * clamp(v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055, 0, 1))
  return (
    "rgb(" +
    ch(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s) + "," +
    ch(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s) + "," +
    ch(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s) + ")"
  )
}
/** Text turns over quickly in the middle of a change, where both inks still read. */
export function inkTurn(t: number): number {
  const x = clamp((t - 0.44) / 0.12, 0, 1)
  return x * x * (3 - 2 * x)
}
// #endregion logic

const CSS = `
.fhl-root{position:relative;width:100%;overflow:hidden;box-sizing:border-box;font-family:Figtree,ui-sans-serif,system-ui,sans-serif;touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:pointer;isolation:isolate}
.fhl-root canvas{position:absolute;inset:0;width:100%;height:100%;max-width:none;display:block}
.fhl-list{position:absolute;inset:0;margin:0;padding:0;list-style:none}
.fhl-row{position:absolute;left:50%;top:0;margin:0;padding:0;list-style:none}
.fhl-name{display:block;margin:0;padding:0 .08em;border:0;background:none;color:inherit;font-family:Unbounded,ui-sans-serif,system-ui,sans-serif;font-weight:800;line-height:1;letter-spacing:-.045em;white-space:nowrap;cursor:pointer;transform-origin:0 0}
.fhl-name:focus{outline:none}
.fhl-name:focus-visible{outline:3px solid currentColor;outline-offset:.06em;border-radius:.08em}
.fhl-foot{position:absolute;display:flex;align-items:baseline;gap:18px;font-size:16px;line-height:24px;font-weight:500}
.fhl-lines{position:relative;height:24px;overflow:hidden;flex:0 1 auto;min-width:0}
.fhl-line{display:block;white-space:nowrap;height:24px}
.fhl-line+.fhl-line{position:absolute;left:0;top:0}
.fhl-root[data-slim="1"] .fhl-foot{flex-direction:column;gap:4px;align-items:flex-start}
.fhl-root[data-slim="1"] .fhl-lines{align-self:stretch;flex:none;font-size:15px}
.fhl-act{flex:none;position:relative;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;font-weight:600;line-height:24px;cursor:pointer;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:5px}
.fhl-act:hover{text-decoration-thickness:4px}
.fhl-act:focus-visible{outline:3px solid currentColor;outline-offset:5px;border-radius:2px}
@media (pointer:coarse){.fhl-act::after{content:"";position:absolute;inset:-12px 0}}
.fhl-root[data-drag="1"],.fhl-root[data-drag="1"] *{cursor:grabbing}
`

type Pic = { img: HTMLImageElement; ok: boolean; at: number; small: HTMLCanvasElement | null; key: string }

export default function FilmstripHoverList({
  items = SAMPLE,
  height = "100svh",
  start = 0,
  autoplay = 3400,
  label = "Collections by Kedhareswer",
  onOpen,
  className = "",
}: FilmstripHoverListProps) {
  const root = React.useRef(null as HTMLElement | null)
  const canvas = React.useRef(null as HTMLCanvasElement | null)
  const names = React.useRef([] as (HTMLButtonElement | null)[])
  const lines = React.useRef([] as (HTMLSpanElement | null)[])
  const foot = React.useRef(null as HTMLDivElement | null)
  const act = React.useRef(null as HTMLButtonElement | null)
  const api = React.useRef(null as null | { pick: (i: number) => boolean; toggle: (on?: boolean) => void; nudge: (d: number) => void })
  const [active, setActive] = React.useState(clamp(start, 0, items.length - 1))
  const [open, setOpen] = React.useState(false)
  const opened = React.useRef(onOpen)
  opened.current = onOpen
  const n = items.length
  // An inline items array is a new object on every render: compare what is in it.
  const same = JSON.stringify(items)

  React.useEffect(() => {
    const el = root.current
    const cv = canvas.current
    const g = cv && cv.getContext("2d")
    if (!el || !cv || !g || !n) return
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)")

    const pics: Pic[][] = items.map((it) =>
      SLOTS.map((_, s) => {
        const src = it.pictures[s % Math.max(1, it.pictures.length)]
        const pic: Pic = { img: new Image(), ok: false, at: src?.at ?? 0.5, small: null, key: "" }
        pic.img.decoding = "async"
        pic.img.onload = () => {
          pic.ok = true
          dirty = true
        }
        if (src) pic.img.src = src.src
        return pic
      }),
    )

    let W = 0, H = 0, dpr = 1
    let top = 0, small = 0, tall = 0, film = 0, filmOpen = 0, big = 0, little = 0, pad = 0
    let half: number[] = []
    let sel = clamp(start, 0, n - 1)
    setActive(sel)
    let p = calm.matches ? sel : sel + (sel + 2 < n ? 2 : -Math.min(2, sel))
    let v = 0
    let trail: { t: number; p: number }[] = []
    let isOpen = false, o = 0
    // Between list and gallery the row is fixed: a new one would tear the names.
    const busy = () => (isOpen ? o < 1 : o > 0)
    let giveBack = false // keyboard focus returns to the name after closing
    let intro = calm.matches ? 1 : 0
    let ready = calm.matches
    let lettered = false // the display face has arrived
    let belt = 0, speed = 0
    // The page turns straight from the colour it has to the one it needs, so a
    // quick sweep down the list never flashes every colour in between.
    const fields = items.map((it) => toLab(it.field)), inks = items.map((it) => toLab(it.ink))
    let field = fields[sel], ink = inks[sel], field0 = field, ink0 = ink, turn = 1
    let dirty = true
    let raf = 0, last = 0, seen = true, born = 0
    let inside = false, focused = false, touched = 0, stepAt = 0, way = 1
    let drag = null as null | { x: number; y: number; t: number; on: boolean; id: number }
    let dragged = false

    function measure() {
      const r = el!.getBoundingClientRect()
      W = r.width
      H = r.height
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      cv!.width = Math.round(W * dpr)
      cv!.height = Math.round(H * dpr)
      const gutter = clamp(W * 0.028, 18, 48)
      const footH = (W < 600 ? 52 : 24) + gutter * 0.8
      top = Math.max(12, H * 0.035)
      const room = H - top - footH - Math.max(8, H * 0.02)
      film = clamp(Math.min(room * 0.42, W * 0.36), 84, 400)
      const air = Math.max(7, H * 0.014)
      tall = film + air * 2
      small = n > 1 ? (room - tall) / (n - 1) : 0
      if (small > film * 0.42) {
        // A tall narrow box: keep the rows together, centred.
        const s = film * 0.42
        top += ((small - s) * (n - 1)) / 2
        small = s
      }
      filmOpen = Math.min(H * 0.6, W * 0.92, 540)
      // Names are laid out at their largest size and only ever scaled down.
      let widest = 0
      names.current.forEach((b) => {
        if (!b) return
        b.style.transform = "none"
        b.style.fontSize = "100px"
        widest = Math.max(widest, b.offsetWidth)
      })
      big = Math.min(film * 0.66, ((W * (W < 600 ? 0.48 : 0.39)) / Math.max(1, widest)) * 100)
      little = Math.min(small * 0.74, big * 0.6)
      half = names.current.map((b) => {
        if (!b) return 0
        b.style.fontSize = big + "px"
        return b.offsetWidth / 2
      })
      pad = Math.max(8, film * 0.05)
      el!.dataset.slim = W < 600 ? "1" : "0"
      if (foot.current) {
        foot.current.style.left = foot.current.style.right = gutter + "px"
        foot.current.style.bottom = gutter * 0.8 + "px"
      }
      // Measuring moved the names, and this can run after the frame was drawn.
      draw((last || performance.now()) / 1000)
    }

    /** Where the list was `d` seconds ago: the far ends of the strip arrive last. */
    function past(now: number, d: number) {
      const t = now - d
      for (let i = trail.length - 1; i > 0; i--) {
        const a = trail[i - 1]
        if (a.t <= t) {
          const b = trail[i]
          return b.t === a.t ? b.p : mix(a.p, b.p, clamp((t - a.t) / (b.t - a.t), 0, 1))
        }
      }
      return trail.length ? trail[0].p : p
    }

    /** The picture cropped to its frame, scaled once so the strip stays sharp. */
    function scaled(pic: Pic, w: number, h: number) {
      const key = w + "x" + h
      if (pic.key !== key) {
        const c = document.createElement("canvas")
        c.width = w
        c.height = h
        const q = c.getContext("2d")
        if (!q) return null
        const s = cover(pic, w / h)
        q.imageSmoothingQuality = "high"
        q.drawImage(pic.img, s[0], s[1], s[2], s[3], 0, 0, w, h)
        pic.small = c
        pic.key = key
      }
      return pic.small
    }
    function cover(pic: Pic, ratio: number): [number, number, number, number] {
      const iw = pic.img.naturalWidth, ih = pic.img.naturalHeight
      const w = Math.min(iw, ih * ratio), h = Math.min(ih, iw / ratio)
      return [(iw - w) * pic.at, (ih - h) / 2, w, h]
    }

    /** Part of one frame, fw wide: columns a to b, with the reel at pp. */
    function piece(slot: number, fw: number, fh: number, a: number, b: number, x: number, y: number, pp: number, rest: boolean, gap: number) {
      const i = clamp(Math.floor(pp + 1e-6), 0, n - 1)
      const f = clamp(pp - i, 0, 1)
      const shift = f * (fh + gap)
      for (let k = 0; k < 2; k++) {
        const row = i + k
        if (row > n - 1 || (k === 1 && f < 1e-4)) break
        const off = k === 0 ? -shift : fh + gap - shift
        const from = Math.max(0, -off), to = Math.min(fh, fh - off)
        if (to - from < 0.5) continue
        const pic = pics[row][slot]
        if (!pic.ok) {
          g!.fillStyle = items[row].ink + "22"
          g!.fillRect(x, y + off + from, b - a, to - from)
          continue
        }
        const c = rest ? scaled(pic, fw, fh) : null
        if (c) g!.drawImage(c, a, from, b - a, to - from, x, y + off + from, b - a, to - from)
        else {
          const s = cover(pic, fw / fh)
          const kx = s[2] / fw, ky = s[3] / fh
          g!.drawImage(pic.img, s[0] + a * kx, s[1] + from * ky, (b - a) * kx, (to - from) * ky, x, y + off + from, b - a, to - from)
        }
      }
    }

    function draw(now: number) {
      const e1 = ease(o / 0.6), e2 = ease((o - 0.4) / 0.6)
      el!.style.backgroundColor = css(field)
      el!.style.color = css(ink)

      // names
      const openY = H * 0.45 + filmOpen / 2 + Math.max(18, H * 0.055)
      // In the gallery, names change places sideways and never touch.
      const slide = Math.max(W * 0.3, (Math.max(0, ...half) * 2 * Math.min(little * 1.15, big)) / big + 24)
      let gapHalf = 0
      for (let i = 0; i < n; i++) {
        const b = names.current[i]
        if (!b) continue
        const w = weight(i, p)
        const idle = w < SETTLED // the last crumbs of a move don't count
        const size = mix(mix(little, big, w), Math.min(little * 1.15, big), e1)
        const s = size / big
        const away = idle ? Math.sign(i - p) * e1 * H * 0.12 : 0
        const y = mix(rowY(i, p, top, small, tall) + away, openY, idle ? 0 : e1)
        const x = idle ? 0 : (i - p) * slide * ease((e1 - 0.5) * 2)
        const show = mix(mix(DIM, 1, w), idle ? -1.2 : w * w, e1) * clamp(intro * 3 - 0.12 * Math.abs(i - sel), 0, 1)
        b.style.transform = "translate(" + (x - half[i] * s).toFixed(2) + "px," + (y - size / 2).toFixed(2) + "px) scale(" + s.toFixed(4) + ")"
        b.style.opacity = clamp(show, 0, 1).toFixed(3)
        b.style.visibility = show <= 0 ? "hidden" : "visible"
        if (w > 0.02) gapHalf = Math.max(gapHalf, half[i] * mix(little / big, 1, w))
      }
      // foot
      lines.current.forEach((l, i) => {
        if (l) {
          l.style.transform = "translateY(" + ((i - p) * 24).toFixed(2) + "px)"
          l.style.visibility = Math.abs(i - p) < 0.999 ? "visible" : "hidden"
        }
      })
      if (foot.current) foot.current.style.opacity = clamp(intro * 3 - 1.4, 0, 1).toFixed(3)

      // strip
      g!.setTransform(1, 0, 0, 1, 0, 0)
      g!.clearRect(0, 0, cv!.width, cv!.height)
      g!.imageSmoothingEnabled = true
      g!.imageSmoothingQuality = "high"
      const cx = Math.round((W / 2) * dpr)
      const fh = Math.round(mix(film, filmOpen, e2) * dpr)
      const seam = Math.max(2, Math.round(mix(film, filmOpen, e2) * 0.03 * dpr))
      const gap = Math.round(mix(gapHalf + pad, 0, e2) * dpr)
      const lane = Math.max(cx, cv!.width - cx) - gap
      const reach = Math.round(lane * ease(intro))
      const rest = o === 0 || o === 1
      const widths = SLOTS.map((s) => Math.round(s * fh))
      const period = widths.reduce((a, b) => a + b + seam, 0)
      const spread = trail.length ? Math.max(...trail.map((q) => q.p)) - Math.min(...trail.map((q) => q.p)) : 0
      const flat = spread < 0.0006
      const y = (pp: number) => (mix(stripY(pp, n, top, small, tall), H * 0.45, e1) * dpr) - fh / 2
      // The belt is measured in frame heights, so opening keeps the same frames in place.
      const shift = (((belt * fh) % period) + period) % period
      const at = flat ? p : 0
      const step = Math.max(2, Math.round(dpr * 2))
      for (let lap = -2; lap <= 2; lap++) {
        let u = lap * period + shift
        for (let s = 0; s < widths.length; s++) {
          const fw = widths[s]
          const u0 = Math.round(u), u1 = u0 + fw
          u += fw + seam
          for (const side of [-1, 1]) {
            // Each side sees the belt through its own window; a frame that
            // crosses the middle goes in behind the name and out again.
            const a = side < 0 ? Math.max(u0, -reach) : Math.max(u0, 0)
            const b = side < 0 ? Math.min(u1, 0) : Math.min(u1, reach)
            if (b <= a) continue
            const ox = cx + side * gap
            if (flat) piece(s, fw, fh, a - u0, b - u0, ox + a, Math.round(y(at)), at, rest, seam)
            else
              for (let c = a; c < b; c += step) {
                const d = Math.min(b, c + step)
                const pp = past(now, (Math.abs(c) / (cv!.width / 2)) * 0.3)
                piece(s, fw, fh, c - u0, d - u0, ox + c, y(pp), pp, rest, seam)
              }
          }
        }
      }
    }

    function choose(i: number) {
      if (i === sel) return
      sel = i
      field0 = field
      ink0 = ink
      turn = 0
      setActive(i)
      dirty = true
    }
    function toggle(on = !isOpen) {
      if (on === isOpen) return
      isOpen = on
      setOpen(on)
      touched = performance.now()
      if (on) {
        // The other names are about to hide, so keyboard focus moves to Close.
        if (focused) act.current?.focus()
        opened.current?.(sel)
      } else giveBack = focused
      dirty = true
    }

    function frame(ms: number) {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (ms - (last || ms)) / 1000)
      last = ms
      if (!seen || !W) return
      const now = ms / 1000
      const still = calm.matches
      if (!born) born = ms
      if (!ready && ((lettered && pics[sel].every((q) => q.ok)) || ms - born > 2500)) {
        ready = true
        stepAt = ms + 1600
      }
      if (ready && intro < 1) {
        intro = still ? 1 : Math.min(1, intro + dt / 1.5)
        dirty = true
      }
      if (still) {
        p = sel
        v = 0
        trail = []
        o = isOpen ? 1 : 0
        speed = 0
      } else {
        if (ready) [p, v] = glide(p, v, sel, 7.5, dt)
        p = clamp(p, 0, n - 1)
        if (Math.abs(p - sel) < 0.0004 && Math.abs(v) < 0.002) {
          p = sel
          v = 0
        }
        trail.push({ t: now, p })
        while (trail.length > 2 && trail[1].t < now - 0.42) trail.shift()
        const to = isOpen ? 1 : 0
        // The row settles first, then the strip opens or closes.
        if (Math.abs(p - sel) < SETTLED) o = unfold(o, to, dt)
        if (!drag?.on) {
          speed = mix(-0.045, speed, Math.exp(-dt * 2.2))
          belt += speed * dt
        }
        if (autoplay > 0 && !inside && !focused && !isOpen && ready && ms - touched > 5000 && ms > stepAt) {
          if (sel + way < 0 || sel + way > n - 1) way = -way
          if (n > 1) choose(sel + way)
          stepAt = ms + autoplay
        }
        dirty = true
      }
      if (turn < 1) {
        turn = still ? 1 : Math.min(1, turn + dt / 0.6)
        const t = turn * turn * (3 - 2 * turn)
        field = mixLab(field0, fields[sel], t)
        ink = mixLab(ink0, inks[sel], inkTurn(t))
        dirty = true
      }
      if (dirty) {
        dirty = false
        draw(now)
        if (giveBack && !isOpen && o === 0) {
          giveBack = false
          names.current[sel]?.focus()
        }
      }
    }

    const spot = (e: { clientX: number; clientY: number }) => {
      const r = el.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const under = (y: number) => rowAt(y, sel, n, top, small, tall)
    function move(e: PointerEvent) {
      const q = spot(e)
      if (drag && drag.id === e.pointerId) {
        const dx = q.x - drag.x
        if (!drag.on && Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(q.y - drag.y)) {
          drag.on = dragged = true
          el!.dataset.drag = "1"
          try {
            el!.setPointerCapture(e.pointerId)
          } catch {}
        }
        if (drag.on) {
          const span = isOpen ? filmOpen : film
          const dt = Math.max(0.008, (e.timeStamp - drag.t) / 1000)
          belt += dx / span
          speed = mix(speed, clamp(dx / span / dt, -9, 9), 0.4)
          drag.x = q.x
          drag.y = q.y
          drag.t = e.timeStamp
          touched = performance.now()
          dirty = true
          return
        }
      }
      if (e.pointerType === "mouse" && !drag && !isOpen && o === 0 && !(foot.current && foot.current.contains(e.target as Node))) {
        inside = true
        choose(under(q.y))
      }
    }
    function down(e: PointerEvent) {
      dragged = false
      if (e.button) return
      const q = spot(e)
      drag = { x: q.x, y: q.y, t: e.timeStamp, on: false, id: e.pointerId }
      touched = performance.now()
    }
    function up() {
      if (drag?.on && performance.now() - touched > 90) speed = 0
      drag = null
      delete el!.dataset.drag
    }
    function leave() {
      inside = false
      stepAt = performance.now() + 1800
    }
    function click(e: MouseEvent) {
      if (dragged) {
        dragged = false
        return
      }
      if (foot.current && foot.current.contains(e.target as Node)) return
      touched = performance.now()
      if (isOpen || o > 0) return toggle(!isOpen)
      // Keyboard clicks carry no position: use the focused name.
      const r = e.detail === 0 ? names.current.indexOf(document.activeElement as HTMLButtonElement) : under(spot(e).y)
      if (r < 0) return
      if (r !== sel) choose(r)
      else toggle(true)
    }
    const focusIn = () => {
      focused = !!el.querySelector(":focus-visible")
    }
    const focusOut = () => {
      focused = false
      stepAt = performance.now() + 1800
    }

    api.current = {
      pick: (i) => {
        touched = performance.now()
        if (busy()) return false
        choose(clamp(i, 0, n - 1))
        return true
      },
      toggle,
      nudge: (d) => {
        touched = performance.now()
        if (calm.matches) belt += d * 0.5
        else speed = d * 2.4
        dirty = true
      },
    }

    el.addEventListener("pointermove", move)
    el.addEventListener("pointerdown", down)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)
    el.addEventListener("pointerleave", leave)
    el.addEventListener("click", click)
    el.addEventListener("focusin", focusIn)
    el.addEventListener("focusout", focusOut)
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    const io = new IntersectionObserver((q) => {
      seen = q[q.length - 1].isIntersecting
      last = 0
    })
    io.observe(el)
    const loaded = () => {
      document.fonts?.forEach((f) => {
        if (f.family.includes("Unbounded") && f.status === "loaded") lettered = true
      })
      measure()
    }
    document.fonts?.addEventListener?.("loadingdone", loaded)
    loaded()
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      document.fonts?.removeEventListener?.("loadingdone", loaded)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerdown", down)
      el.removeEventListener("pointerup", up)
      el.removeEventListener("pointercancel", up)
      el.removeEventListener("pointerleave", leave)
      el.removeEventListener("click", click)
      el.removeEventListener("focusin", focusIn)
      el.removeEventListener("focusout", focusOut)
      api.current = null
      setOpen(false)
    }
  }, [same, n, start, autoplay])

  function key(e: React.KeyboardEvent) {
    const a = api.current
    if (!a) return
    if (e.key === "Escape" && open) a.toggle(false)
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") a.nudge(e.key === "ArrowRight" ? -1 : 1)
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const to = clamp(active + (e.key === "ArrowDown" ? 1 : -1), 0, n - 1)
      if (a.pick(to) && !open) names.current[to]?.focus()
    } else return
    e.preventDefault()
  }

  const first = items[clamp(start, 0, n - 1)]
  return (
    <section
      ref={root}
      className={"fhl-root " + className}
      style={{ height, backgroundColor: first?.field, color: first?.ink }}
      aria-label={label}
      onKeyDown={key}
    >
      <link rel="stylesheet" href={FONT} />
      <style>{CSS}</style>
      <canvas ref={canvas} aria-hidden="true" />
      <ul className="fhl-list">
        {items.map((it, i) => (
          <li className="fhl-row" key={it.name + i}>
            <button
              type="button"
              className="fhl-name"
              ref={(b) => {
                names.current[i] = b
              }}
              style={{ opacity: 0 }}
              aria-expanded={open && i === active}
              aria-label={it.name + (it.line ? ". " + it.line : "")}
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible")) api.current?.pick(i)
              }}
            >
              {it.name}
            </button>
          </li>
        ))}
      </ul>
      <div className="fhl-foot" ref={foot} style={{ opacity: 0 }}>
        <div className="fhl-lines" aria-hidden="true">
          {items.map((it, i) => (
            <span
              className="fhl-line"
              key={it.name + i}
              ref={(l) => {
                lines.current[i] = l
              }}
            >
              {it.line}
            </span>
          ))}
        </div>
        <button type="button" className="fhl-act" ref={act} onClick={() => api.current?.toggle()}>
          {open ? "Close" : "Open"}
        </button>
      </div>
    </section>
  )
}
