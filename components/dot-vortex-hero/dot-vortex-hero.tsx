"use client"

import * as React from "react"

/**
 * Dot Vortex Hero.
 *
 * A near-black stage whose headline is a lattice of tiny dots. A crosshair
 * pointer carries a lens: where it passes, the dots under it swirl, the middle
 * empties to a dark pupil, the rim bunches into bright rainbow rings, and the
 * lens stretches along the direction of travel. Four props sit in the corners.
 *
 * - With no pointer on it the lens plays a recorded route over the headline, so
 *   the page is alive on load. A real pointer takes the lens over at once and
 *   the route resumes when the pointer leaves.
 * - Prefers-reduced-motion: no route, no swirl animation; the lens parks on the
 *   headline and follows the pointer only.
 * - Props are served from the component's folder on the site (SITE), because
 *   21st caps a component file at 200 kB. Pass `props` to use your own.
 */

export const SITE = "https://kedhar-components.pages.dev/dot-vortex-hero/"

export type VortexProp = {
  src: string
  alt: string
  /** Box of the prop, as a share of the stage: left/top of its centre, width of its box. */
  x: number
  y: number
  w: number
  /** Aspect of the image, width / height. */
  aspect: number
  /** Tilt in degrees. */
  rotate?: number
}

export type DotVortexHeroProps = {
  /** Headline, one string per line. */
  lines?: string[]
  /** Pill on the left of the header. */
  workLabel?: string
  menuLabel?: string
  /** Text on the tab at the top centre. */
  tabLabel?: string
  /** Corner props. Defaults to four original renders served from the site. */
  props?: VortexProp[]
  /** Stage height. Keep it a definite length; percentages collapse once installed. */
  height?: string
  onWork?: () => void
  onMenu?: () => void
  onTab?: () => void
  className?: string
}

const DEFAULT_PROPS: VortexProp[] = [
  { src: SITE + "computer.webp", alt: "A cream retro desktop computer with a pixel smiley on its screen", x: 0.135, y: 0.276, w: 0.165, aspect: 1.066, rotate: -4 },
  { src: SITE + "handheld.webp", alt: "A beige handheld game console", x: 0.862, y: 0.284, w: 0.128, aspect: 0.748, rotate: 6 },
  { src: SITE + "box.webp", alt: "A red box with cream waves, lid open", x: 0.106, y: 0.78, w: 0.122, aspect: 0.976, rotate: -9 },
  { src: SITE + "cartridge.webp", alt: "A translucent red game cartridge", x: 0.887, y: 0.764, w: 0.118, aspect: 0.997, rotate: 14 },
]

const DEFAULT_LINES = ["People don't", "remember pages.", "They remember", "experiences."]

// #region helpers
export type RoutePoint = [number, number, number]

/** The route the lens plays on its own: [seconds, x, y] with x and y as shares of the stage. */
export const ROUTE: RoutePoint[] = [
  [0, 0.283, 0.075], [0.14, 0.286, 0.08], [0.21, 0.286, 0.11], [0.28, 0.283, 0.155], [0.35, 0.29, 0.268],
  [0.42, 0.292, 0.31], [0.49, 0.296, 0.328], [0.56, 0.31, 0.345], [0.63, 0.33, 0.357], [0.7, 0.371, 0.413],
  [0.77, 0.458, 0.457], [0.84, 0.494, 0.462], [1.05, 0.487, 0.457], [1.33, 0.485, 0.459], [1.4, 0.539, 0.448],
  [1.47, 0.583, 0.454], [1.54, 0.668, 0.478], [1.61, 0.718, 0.544], [1.68, 0.717, 0.615], [1.75, 0.669, 0.681],
  [1.82, 0.634, 0.729], [1.89, 0.602, 0.773], [1.96, 0.559, 0.766], [2.03, 0.471, 0.749], [2.1, 0.374, 0.737],
  [2.17, 0.305, 0.711], [2.24, 0.266, 0.672], [2.31, 0.253, 0.595], [2.38, 0.251, 0.485], [2.45, 0.276, 0.405],
  [2.52, 0.289, 0.356], [2.59, 0.348, 0.307], [2.66, 0.429, 0.295], [2.73, 0.512, 0.31], [2.8, 0.627, 0.327],
  [2.87, 0.715, 0.388], [2.94, 0.775, 0.428], [3.01, 0.776, 0.473], [3.08, 0.718, 0.498], [3.15, 0.652, 0.546],
  [3.22, 0.603, 0.595], [3.29, 0.556, 0.616], [3.36, 0.506, 0.629], [3.43, 0.476, 0.665], [3.5, 0.469, 0.784],
  [3.57, 0.481, 0.814], [3.64, 0.532, 0.779], [3.71, 0.594, 0.76], [3.78, 0.642, 0.736], [3.85, 0.698, 0.668],
  [3.92, 0.752, 0.617], [3.99, 0.794, 0.594], [4.2, 0.78, 0.61], [4.55, 0.8, 0.6], [4.9, 0.88, 0.62],
  [5.2, 0.95, 0.66], [5.5, 0.96, 0.67],
]
export const ROUTE_LENGTH = ROUTE[ROUTE.length - 1][0]

/** Where the route is at `t` seconds, by smooth interpolation between its recorded points. */
export function routeAt(t: number): { x: number; y: number } {
  const last = ROUTE.length - 1
  if (t <= 0) return { x: ROUTE[0][1], y: ROUTE[0][2] }
  if (t >= ROUTE[last][0]) return { x: ROUTE[last][1], y: ROUTE[last][2] }
  let i = 0
  while (i < last - 1 && ROUTE[i + 1][0] <= t) i++
  const p0 = ROUTE[Math.max(i - 1, 0)]
  const p1 = ROUTE[i]
  const p2 = ROUTE[i + 1]
  const p3 = ROUTE[Math.min(i + 2, last)]
  const u = (t - p1[0]) / (p2[0] - p1[0])
  const u2 = u * u
  const u3 = u2 * u
  const cr = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3)
  return { x: cr(p0[1], p1[1], p2[1], p3[1]), y: cr(p0[2], p1[2], p2[2], p3[2]) }
}

/** Lens geometry for a pointer speed (px/s) and a base radius: long axis a along travel, short axis b across it. */
export function lensAxes(speed: number, radius: number) {
  const s = Math.min(speed / (radius * 9), 1)
  return { a: radius * (1 + 0.4 * s), b: radius / (1 + 0.15 * s), s }
}

/** What a dot at normalised lens distance q (0 centre, 1 rim) does: how strongly it is touched, and where it lands. */
export function lensWeight(q: number): number {
  if (q >= 1) return 0
  const t = 1 - q
  return t * t * (3 - 2 * t)
}

/** Radial remap that opens a pupil of radius `hole` and magnifies what was under it into the band around it:
 * q -> hole + (1 - hole) * q^0.85, blended by w so the rim (w = 0) stays put. Monotonic in q. */
export function pushOut(q: number, hole: number, w: number): number {
  const target = hole + (1 - hole) * Math.pow(q, 0.85)
  return q + (target - q) * w
}

/** How much colour a dot at q carries: full across the band, fading out over the outer quarter. */
export function lensTone(q: number): number {
  if (q >= 1) return 0
  if (q <= 0.72) return 1
  const t = (1 - q) / 0.28
  return t * t * (3 - 2 * t)
}

/** Whole-device-pixel pitch so the lattice never shimmers. */
export function snapPitch(cssPitch: number, dpr: number): number {
  return Math.max(Math.round(cssPitch * dpr), 3) / dpr
}

/** Size of the headline's font: widest line fills `share` of the width, and the block fits `maxBlockH`. */
export function fitFont(widest100: number, width: number, share: number, maxBlockH: number, lineCount: number, lineH: number): number {
  const byWidth = (width * share * 100) / Math.max(widest100, 1)
  const byHeight = maxBlockH / (lineCount * lineH)
  return Math.min(byWidth, byHeight)
}
// #endregion helpers

/** Share of the lens radius left empty in the middle. */
const HOLE = 0.4
/** Twist given to the dots at the centre of the lens, in radians. */
const SWIRL = 0.22
/** Streak length at the pupil, in lattice pitches. */
const STREAK = 1.25
/** Degrees of hue the lens moves through while it crosses the whole stage. */
const HUE_PER_WIDTH = 440
/** Seconds of travel the pupil lags behind the pointer. */
const WAKE = 0.045
/** How much longer the lens reaches behind itself at full speed. */
const TAIL = 0.55

const FONT = "Anton, Impact, Haettenschweiler, 'Arial Narrow Bold', 'Franklin Gothic Condensed', sans-serif"

const CSS = [
  ".dvh-root{--dvh-k:1;container-type:size;position:relative;overflow:hidden;background:#0a0a0a;color:#fff;isolation:isolate;cursor:none;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased}",
  ".dvh-root *{box-sizing:border-box}",
  ".dvh-canvas{position:absolute;inset:0;width:100%;height:100%;display:block}",
  ".dvh-vh{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
  ".dvh-prop{position:absolute;display:block;max-width:none;pointer-events:none;user-select:none;filter:drop-shadow(0 14px 18px rgba(0,0,0,.55))}",
  ".dvh-bar{position:absolute;left:0;right:0;top:0;height:0;z-index:5}",
  ".dvh-pill{position:absolute;display:flex;align-items:center;height:40px;border:0;border-radius:999px;background:#fff;color:#0a0a0a;font:600 15px/1 'Helvetica Neue',Helvetica,Arial,sans-serif;letter-spacing:-.01em;cursor:pointer;transition:transform .35s cubic-bezier(.2,.8,.2,1),background-color .25s}",
  ".dvh-pill:hover{transform:translateY(-1px);background:#ece9e4}",
  ".dvh-pill:focus-visible{outline:2px solid #fff;outline-offset:3px}",
  ".dvh-work{left:16px;top:20px;padding:0 20px;cursor:pointer}",
  ".dvh-dot{position:absolute;top:20px;width:40px;height:40px;border-radius:50%;background:#fff;display:grid;place-items:center}",
  ".dvh-dot svg{display:block;animation:dvh-turn 1.6s linear infinite}",
  ".dvh-menu{right:16px;top:20px;padding:0 4px 0 20px;gap:18px}",
  ".dvh-eyes{position:relative;width:32px;height:32px;border-radius:50%;background:#1b1b1b;flex:none}",
  ".dvh-eye{position:absolute;top:50%;width:4px;height:4px;margin:-2px 0 0;border-radius:50%;background:#fff;transition:transform .12s linear}",
  ".dvh-tab{position:absolute;left:50%;top:0;transform:translateX(-50%);height:15px;padding:0 16px;border:1px solid rgba(255,255,255,.28);border-top:0;border-radius:0 0 8px 8px;background:#0a0a0a;color:#fff;font:600 8.5px/13px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.12em;text-transform:uppercase;white-space:nowrap;cursor:pointer;z-index:2}",
  ".dvh-tab:focus-visible{outline:2px solid #fff;outline-offset:2px}",
  ".dvh-mark{position:absolute;left:50%;top:9px;width:30px;height:38px;margin-left:-15px;border-radius:3px 3px 3px 3px;background:#fff;pointer-events:none;z-index:1;clip-path:polygon(0 0,100% 0,100% 62%,62% 100%,0 100%)}",
  ".dvh-mark::after{content:'';position:absolute;right:0;bottom:0;width:38%;height:38%;background:#0a0a0a;clip-path:polygon(0 0,100% 100%,0 100%);opacity:.18}",
  ".dvh-cross{position:absolute;left:0;top:0;width:15px;height:15px;margin:-7.5px 0 0 -7.5px;pointer-events:none;z-index:6;opacity:.82;will-change:transform}",
  ".dvh-cross::before,.dvh-cross::after{content:'';position:absolute;background:#bdbdbd;border-radius:1px}",
  ".dvh-cross::before{left:6.5px;top:0;width:2px;height:15px}",
  ".dvh-cross::after{top:6.5px;left:0;height:2px;width:15px}",
  "@keyframes dvh-turn{to{transform:rotate(360deg)}}",
  "@media (max-width:640px){.dvh-root{--dvh-k:1.55}.dvh-pill{height:34px;font-size:13px}.dvh-work{left:12px;top:14px;padding:0 15px}.dvh-menu{right:12px;top:14px;padding:0 3px 0 15px;gap:12px}.dvh-eyes{width:28px;height:28px}.dvh-dot{display:none}.dvh-tab{padding:0 12px}}",
  "@media (prefers-reduced-motion: reduce){.dvh-dot svg{animation:none}.dvh-pill{transition:none}}",
].join("\n")

export default function DotVortexHero({
  lines = DEFAULT_LINES,
  workLabel = "Let's work",
  menuLabel = "Menu",
  tabLabel = "See all works >",
  props = DEFAULT_PROPS,
  height = "100svh",
  onWork,
  onMenu,
  onTab,
  className,
}: DotVortexHeroProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const canvasRef = React.useRef(null as HTMLCanvasElement | null)
  const crossRef = React.useRef(null as HTMLDivElement | null)
  const eyesRef = React.useRef(null as HTMLSpanElement | null)
  const workRef = React.useRef(null as HTMLButtonElement | null)
  const dotRef = React.useRef(null as HTMLSpanElement | null)
  const [dotLeft, setDotLeft] = React.useState(0)
  // narrow stages stack the headline taller, so the props move out toward the corners
  const [narrowStage, setNarrowStage] = React.useState(false)
  const text = lines.join("\n")

  // The spinner circle sits straight after the work pill, whatever width the label gives it.
  React.useLayoutEffect(() => {
    const btn = workRef.current
    if (!btn) return
    const place = () => setDotLeft(btn.offsetLeft + btn.offsetWidth + 6)
    place()
    const ro = new ResizeObserver(place)
    ro.observe(btn)
    return () => ro.disconnect()
  }, [workLabel])

  React.useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    const cross = crossRef.current
    if (!root || !canvas || !cross) return
    const crossEl: HTMLDivElement = cross
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    let W = 0
    let H = 0
    let dpr = 1
    let pitch = 8
    let radius = 90
    let cellX = new Float32Array(0)
    let cellY = new Float32Array(0)
    let cellC = new Float32Array(0)
    let count = 0

    function build() {
      const rect = root!.getBoundingClientRect()
      W = Math.max(Math.round(rect.width), 1)
      H = Math.max(Math.round(rect.height), 1)
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas!.width = Math.round(W * dpr)
      canvas!.height = Math.round(H * dpr)
      pitch = snapPitch(Math.min(Math.max(W / 180, 3), 9), dpr)
      radius = Math.min(Math.max(W * 0.11, 84), 200)

      // narrow stages break every line at its spaces, so the words can be set larger
      const narrow = W < 640
      setNarrowStage(narrow)
      const rows = (narrow ? lines.flatMap((l) => l.split(" ")) : lines).map((l) => l.toUpperCase())
      const m = document.createElement("canvas")
      m.width = W
      m.height = H
      const mc = m.getContext("2d")
      if (!mc) return
      mc.font = "400 100px " + FONT
      let widest = 1
      for (const r of rows) widest = Math.max(widest, mc.measureText(r).width)
      const lineH = 0.92
      // size against the reference's 16:10 frame: on wider stages the words stay the same height and the
      // props spread out to the corners instead of crowding the headline
      const fs = fitFont(widest, narrow ? W : Math.min(W, H * 1.6), narrow ? 0.86 : 0.7, H * (narrow ? 0.52 : 0.62), rows.length, lineH)
      mc.font = "400 " + fs + "px " + FONT
      mc.textAlign = "center"
      mc.textBaseline = "alphabetic"
      mc.fillStyle = "#fff"
      const blockH = rows.length * fs * lineH
      const top = H * (narrow ? 0.5 : 0.53) - blockH / 2
      rows.forEach((r, i) => {
        mc.fillText(r, W / 2, top + (i + 1) * fs * lineH - fs * 0.1)
      })
      const data = mc.getImageData(0, 0, W, H).data
      const cols = Math.floor(W / pitch)
      const rws = Math.floor(H / pitch)
      const xs: number[] = []
      const ys: number[] = []
      const cs: number[] = []
      for (let j = 0; j < rws; j++) {
        for (let i = 0; i < cols; i++) {
          const cx = (i + 0.5) * pitch
          const cy = (j + 0.5) * pitch
          const a = data[(Math.floor(cy) * W + Math.floor(cx)) * 4 + 3] / 255
          if (a > 0.5) {
            xs.push(cx)
            ys.push(cy)
            cs.push(a)
          }
        }
      }
      count = xs.length
      cellX = Float32Array.from(xs)
      cellY = Float32Array.from(ys)
      cellC = Float32Array.from(cs)
    }

    // pointer + lens state
    let px = 0.283
    let py = 0.075
    let usingPointer = false
    let inside = false
    let lx = px
    let ly = py
    let vx = 0
    let vy = 0
    let angle = 0
    let strength = 0
    let t0 = -1
    let last = performance.now()
    let raf = 0
    let fadeIn = 0
    let hueBase = 250

    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect()
      px = (e.clientX - r.left) / r.width
      py = (e.clientY - r.top) / r.height
      usingPointer = true
      inside = true
      // eyes in the menu button follow the pointer
      const eyes = eyesRef.current
      if (eyes) {
        const b = eyes.getBoundingClientRect()
        const dx = e.clientX - (b.left + b.width / 2)
        const dy = e.clientY - (b.top + b.height / 2)
        const d = Math.hypot(dx, dy) || 1
        const k = Math.min(d / 80, 1) * 3
        eyes.style.setProperty("--ex", (dx / d) * k + "px")
        eyes.style.setProperty("--ey", (dy / d) * k + "px")
      }
    }
    const onLeave = () => {
      inside = false
      usingPointer = false
      t0 = -1
    }

    function frame() {
      const now = performance.now()
      const dt = Math.min((now - last) / 1000, 0.05) || 0.016
      last = now
      if (t0 < 0) t0 = now
      fadeIn = Math.min(fadeIn + dt / 0.6, 1)

      let tx = px
      let ty = py
      let want = 1
      if (!usingPointer) {
        if (reduce) {
          tx = 0.49
          ty = 0.46
        } else {
          const cycle = ROUTE_LENGTH + 1.4
          const t = ((now - t0) / 1000) % cycle
          const rp = routeAt(Math.min(t, ROUTE_LENGTH))
          tx = rp.x
          ty = rp.y
          if (t > ROUTE_LENGTH) {
            // glide back to the start with the lens closed
            const u = (t - ROUTE_LENGTH) / 1.4
            const e = u * u * (3 - 2 * u)
            tx = rp.x + (ROUTE[0][1] - rp.x) * e
            ty = rp.y + (ROUTE[0][2] - rp.y) * e
            want = 0
          } else if (t < 0.28) {
            want = 0
          }
        }
      }
      // pointer: lerp the lens toward the target
      const k = 1 - Math.exp(-dt * (usingPointer ? 16 : 30))
      const nx = lx + (tx - lx) * k
      const ny = ly + (ty - ly) * k
      const ivx = ((nx - lx) * W) / dt
      const ivy = ((ny - ly) * H) / dt
      const sk = 1 - Math.exp(-dt * 10)
      vx += (ivx - vx) * sk
      vy += (ivy - vy) * sk
      hueBase += Math.hypot((nx - lx) * W, (ny - ly) * H) * (HUE_PER_WIDTH / W)
      lx = nx
      ly = ny
      const speed = Math.hypot(vx, vy)
      if (speed > 25) {
        const target = Math.atan2(vy, vx)
        let d = target - angle
        while (d > Math.PI) d -= Math.PI * 2
        while (d < -Math.PI) d += Math.PI * 2
        angle += d * (1 - Math.exp(-dt * 12))
      }
      strength += (want - strength) * (1 - Math.exp(-dt * (want > strength ? 9 : 6)))

      // crosshair follows the pointer
      const cxp = (usingPointer ? px : lx) * W
      const cyp = (usingPointer ? py : ly) * H
      crossEl.style.transform = "translate(" + cxp.toFixed(1) + "px," + cyp.toFixed(1) + "px)"
      crossEl.style.opacity = inside || !usingPointer ? "0.82" : "0"

      draw(now / 1000, speed)
      raf = visible ? requestAnimationFrame(frame) : 0
    }

    function draw(time: number, speed: number) {
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx!.clearRect(0, 0, W, H)
      // the lens trails the pointer: its pupil sits a little behind the direction of travel, so colour leads
      // and a dark wake follows
      let wx = -vx * WAKE
      let wy = -vy * WAKE
      const wl = Math.hypot(wx, wy)
      if (wl > radius * 0.6) {
        wx *= (radius * 0.6) / wl
        wy *= (radius * 0.6) / wl
      }
      const gx = lx * W + wx
      const gy = ly * H + wy
      const { a, b, s: rush } = lensAxes(speed, radius)
      // the pupil opens wider while the lens is moving
      const hole = HOLE * (1 + 0.3 * rush)
      // behind the lens the field stretches further back, leaving a pointed wake along the path
      const aBack = a * (1 + TAIL * rush)
      const ca = Math.cos(angle)
      const sa = Math.sin(angle)
      const reach = Math.max(aBack, b) * 1.02
      const baseA = 0.34 * fadeIn
      const half = pitch * 0.24
      ctx!.fillStyle = "rgba(255,255,255," + baseA.toFixed(3) + ")"
      const live = strength > 0.01

      // grey lattice
      ctx!.beginPath()
      for (let n = 0; n < count; n++) {
        const x = cellX[n]
        const y = cellY[n]
        if (live) {
          const dx = x - gx
          const dy = y - gy
          if (dx > -reach && dx < reach && dy > -reach && dy < reach) {
            const u = dx * ca + dy * sa
            const v = -dx * sa + dy * ca
            const au = u < 0 ? aBack : a
            const qq = (u / au) * (u / au) + (v / b) * (v / b)
            if (qq < 1) continue
          }
        }
        const s = half * (0.8 + cellC[n] * 0.4)
        ctx!.rect(x - s, y - s, s * 2, s * 2)
      }
      ctx!.fill()
      if (!live) return

      // lens dots: pushed out of a dark pupil, drawn as short radial streaks, coloured by a hue that
      // advances with the distance the lens has travelled (it holds still while the lens rests)
      const buckets = new Map<string, Path2D>()
      const lw = half * 1.6
      for (let n = 0; n < count; n++) {
        const x = cellX[n]
        const y = cellY[n]
        const dx = x - gx
        const dy = y - gy
        if (dx <= -reach || dx >= reach || dy <= -reach || dy >= reach) continue
        const u = dx * ca + dy * sa
        const v = -dx * sa + dy * ca
        const aa = u < 0 ? aBack : a
        const uu = u / aa
        const vv = v / b
        const qq = uu * uu + vv * vv
        if (qq >= 1) continue
        const q = Math.sqrt(qq)
        const w = lensWeight(q) * strength
        const rot = SWIRL * w
        const cr = Math.cos(rot)
        const sr = Math.sin(rot)
        let du = q > 1e-4 ? uu / q : Math.cos(n)
        let dv = q > 1e-4 ? vv / q : Math.sin(n)
        const tu = du * cr - dv * sr
        dv = du * sr + dv * cr
        du = tu
        const r1 = pushOut(q, hole, w)
        const ou = du * r1 * aa
        const ov = dv * r1 * b
        const ox = gx + ou * ca - ov * sa
        const oy = gy + ou * sa + ov * ca
        // radial direction on screen
        let sx = du * aa * ca - dv * b * sa
        let sy = du * aa * sa + dv * b * ca
        const sl = Math.hypot(sx, sy) || 1
        sx /= sl
        sy /= sl
        const len = pitch * (0.45 + STREAK * w * (1 + 0.6 * rush))
        const hue = (((hueBase + ((ox - gx) + (oy - gy)) / radius * 30) % 360) + 360) % 360
        const tone = lensTone(q) * strength
        const key = Math.round(hue / 8) * 8 + "," + Math.round(tone * 10)
        let path = buckets.get(key)
        if (!path) {
          path = new Path2D()
          buckets.set(key, path)
        }
        path.moveTo(ox - sx * len * 0.35, oy - sy * len * 0.35)
        path.lineTo(ox + sx * len * 0.65, oy + sy * len * 0.65)
      }
      ctx!.lineWidth = lw
      ctx!.lineCap = "butt"
      buckets.forEach((path, key) => {
        const parts = key.split(",")
        const hue = Number(parts[0])
        const tone = Number(parts[1]) / 10
        const alpha = baseA + (1 - baseA) * tone
        const sat = 96 * Math.min(tone * 1.6, 1)
        const light = 60 + (1 - tone) * 18
        ctx!.strokeStyle = "hsla(" + hue + "," + sat.toFixed(0) + "%," + light.toFixed(0) + "%," + alpha.toFixed(2) + ")"
        ctx!.stroke(path)
      })
      void time
    }

    // pause the loop while the stage is off screen or the tab is hidden
    let visible = true
    const wake = () => {
      const on = onScreen && document.visibilityState === "visible"
      if (on && !visible) {
        visible = true
        last = performance.now()
        raf = requestAnimationFrame(frame)
      } else if (!on) visible = false
    }
    let onScreen = true
    const io = new IntersectionObserver((entries) => {
      onScreen = entries[0] ? entries[0].isIntersecting : true
      wake()
    })
    io.observe(root)
    document.addEventListener("visibilitychange", wake)

    build()
    const ro = new ResizeObserver(() => build())
    ro.observe(root)
    root.addEventListener("pointermove", onMove)
    root.addEventListener("pointerleave", onLeave)
    root.addEventListener("pointerdown", onMove)
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => build())
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener("visibilitychange", wake)
      root.removeEventListener("pointermove", onMove)
      root.removeEventListener("pointerleave", onLeave)
      root.removeEventListener("pointerdown", onMove)
    }
  }, [text]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={rootRef} className={"dvh-root" + (className ? " " + className : "")} style={{ height, minHeight: 320 }}>
      <style>{CSS}</style>
      <h1 className="dvh-vh">{lines.join(" ")}</h1>
      <canvas ref={canvasRef} className="dvh-canvas" aria-hidden="true" />

      {props.map((p) => (
        <img
          key={p.src}
          className="dvh-prop"
          src={p.src}
          alt={p.alt}
          draggable={false}
          width={400}
          height={Math.round(400 / p.aspect)}
          style={{
            left: (narrowStage ? (p.x < 0.5 ? p.x + 0.03 : p.x - 0.03) : p.x) * 100 + "%",
            top: (narrowStage ? (p.y < 0.5 ? p.y * 0.62 : 1 - (1 - p.y) * 0.6) : p.y) * 100 + "%",
            // a share of the width, but never more than the 16:10 frame would give it
            width: "calc(var(--dvh-k) * min(" + (p.w * 100).toFixed(2) + "cqw, " + (p.w * 160).toFixed(2) + "cqh))",
            height: "auto",
            maxWidth: "none",
            transform: "translate(-50%,-50%) rotate(" + (p.rotate || 0) + "deg)",
          }}
        />
      ))}

      <div className="dvh-bar">
        <button ref={workRef} type="button" className="dvh-pill dvh-work" onClick={onWork}>
          {workLabel}
        </button>
        <span ref={dotRef} className="dvh-dot" style={{ left: dotLeft }} aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 1.5a5.5 5.5 0 1 0 5.5 5.5" stroke="#0a0a0a" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 3.2" />
          </svg>
        </span>
        <button type="button" className="dvh-tab" onClick={onTab}>
          {tabLabel}
        </button>
        <span className="dvh-mark" aria-hidden="true" />
        <button type="button" className="dvh-pill dvh-menu" onClick={onMenu}>
          {menuLabel}
          <span ref={eyesRef} className="dvh-eyes" aria-hidden="true">
            <i className="dvh-eye" style={{ left: "calc(50% - 6px)", transform: "translate(var(--ex,0px),var(--ey,0px))" }} />
            <i className="dvh-eye" style={{ left: "calc(50% + 2px)", transform: "translate(var(--ex,0px),var(--ey,0px))" }} />
          </span>
        </button>
      </div>
      <div ref={crossRef} className="dvh-cross" aria-hidden="true" />
    </div>
  )
}
