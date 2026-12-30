"use client"

import * as React from "react"

/*
 * Nature AI Chat: a chat whose prompt box carries a living scene. The switch at
 * the top changes it: snow, garden, ocean or autumn. Writing taps the box, so
 * snow jumps, a flower is planted per word, drops ripple the water, leaves hop.
 * Sending sets off one gust (or one wave) that travels across and takes with it
 * whatever is loose, while the message moves up into the conversation.
 *
 * Everything moves through the same air and falls under the same gravity; the
 * pointer only moves the air (or the water), never the pieces themselves.
 */

export type NatureScene = "snow" | "garden" | "ocean" | "autumn"
export interface NatureChatMessage { role: "user" | "assistant"; text: string; files?: string[]; scene: NatureScene }

export interface NatureAiChatProps {
  /** The scene it opens with. */
  defaultScene?: NatureScene
  onSceneChange?: (scene: NatureScene) => void
  /** Connect your model here. Return the answer as text. Without it, the chat answers with samples. */
  onSend?: (prompt: string, files: File[], history: NatureChatMessage[]) => string | Promise<string>
  /** Shown in the empty field. */
  placeholder?: string
  /** Any CSS length. */
  height?: string
  className?: string
}

type Idea = { label: string; prompt: string; reply: string }
type Look = { id: NatureScene; name: string; greeting: string; accent: string; ground: string; panel: string; ideas: Idea[] }
const LOOKS: Look[] = [
  { id: "snow", name: "Snow", greeting: "What shall we plan this winter?", accent: "#cfe2ff", ground: "#0f1115", panel: "#181818", ideas: [
    { label: "Cabin weekend", prompt: "Plan a cabin weekend for six friends", reply: "Friday: arrive before dark, light the stove, one big pot of soup.\n\nSaturday: a short walk in the morning, board games after lunch, and two people cook dinner.\n\nSunday: a slow breakfast, tidy up together, and leave by two while the roads are clear.\n\nWant a shopping list for six?" },
    { label: "Winter sale email", prompt: "Write a winter sale email for Client 1", reply: "Subject: Warm things, for less\n\nThe cold is here to stay, so our winter pieces are 30% off until Sunday. Coats, knits and boots are all included, and the most popular sizes go first.\n\nShall I write a shorter version for a text message?" },
  ] },
  { id: "garden", name: "Garden", greeting: "What shall we grow today?", accent: "#a9d67c", ground: "#0f120f", panel: "#181918", ideas: [
    { label: "Balcony herbs", prompt: "Plan a balcony herb garden for spring", reply: "Start with four pots: basil and thyme in the sunniest spot, mint and parsley where it is half shaded.\n\nKeep the mint alone, because it takes over. Water in the morning, and pick from the top so the plants stay bushy.\n\nHow many hours of sun does the balcony get?" },
    { label: "Planting diary", prompt: "Write a planting diary for Project 01", reply: "Week 1: seeds in, soil kept damp, tray by the window.\n\nWeek 2: first shoots. Thin them to one every five centimetres.\n\nWeek 4: move the strongest outside for an hour a day before planting them out.\n\nI can turn this into a table with dates." },
  ] },
  { id: "ocean", name: "Ocean", greeting: "What shall we dive into?", accent: "#8fd6e0", ground: "#0c1114", panel: "#14181c", ideas: [
    { label: "Week by the sea", prompt: "Map a slow week by the sea", reply: "Give each day one thing: a long walk, a boat trip, the market, a swim before breakfast.\n\nLeave two days empty for the weather to decide, and book only the boat ahead.\n\nTell me the coast and the month, and I can fill in the places." },
    { label: "Dive log", prompt: "Write a dive log template for Client 2", reply: "Date, site and buddy. Entry and exit time. Maximum depth and bottom time. Air in and out.\n\nThen three lines: what you saw, what went well, what to change next time.\n\nShould it fit on one phone screen, or on paper?" },
  ] },
  { id: "autumn", name: "Autumn", greeting: "What shall we gather this autumn?", accent: "#f5a65b", ground: "#13100e", panel: "#181818", ideas: [
    { label: "Reading weekend", prompt: "Plan a quiet reading weekend", reply: "Pick two books: one you are halfway through, and one short enough to finish.\n\nRead for an hour before you look at your phone, then walk. Keep dinner simple, and leave the last evening for the short one.\n\nWant a few short novels to choose from?" },
    { label: "Autumn menu", prompt: "Write an autumn menu for Client 3", reply: "To start: roasted pumpkin soup with brown butter.\n\nMain: mushroom and chestnut pie, or slow-cooked beans with sage.\n\nTo finish: baked apples with oats and cream.\n\nI can add prices and notes on allergies next." },
  ] },
]
const SAMPLE = "This is a sample answer. Pass an onSend function to connect your own model, and its answer will show up here."

// #region logic
const TAU = Math.PI * 2
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
/** Frame-rate independent approach: the share of the gap closed in `dt` seconds. */
const damp = (dt: number, tau: number) => 1 - Math.exp(-dt / tau)
/** Seeded random numbers, so the scene is the same on every load. */
function seeded(seed: number) {
  let a = seed
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
/** Smooth 1D noise, -1 to 1. */
function wave(x: number, seed = 0) {
  const i = Math.floor(x), f = x - i
  const h = (n: number) => { const s = Math.sin((n + seed * 57.3) * 127.1) * 43758.5453; return (s - Math.floor(s)) * 2 - 1 }
  return mix(h(i), h(i + 1), f * f * (3 - 2 * f))
}
/** Height of the box's rounded top edge below its top line, at x. */
function rim(x: number, w: number, r: number) {
  const d = Math.min(x, w - x)
  if (d >= r) return 0
  const k = r - Math.max(0, d)
  return r - Math.sqrt(Math.max(0, r * r - k * k))
}
/** One gravity for everything, in px per second squared at scale 1. */
const GRAVITY = 900
/** Strength of the gust at one place, `s` seconds after its front arrives there. */
const gustAt = (s: number) => (s <= 0 ? 0 : smooth(0, 0.22, s) * Math.exp(-Math.max(0, s - 0.45) / 0.4))
type Sheet = { vx: number; vy: number; a: number; va: number }
/**
 * A thin sheet (leaf, petal) in moving air. It slips easily along its own plane and
 * is held back across it, and the flow keeps turning it flat. Tilt makes it glide,
 * gliding tips it back: that is the whole side-to-side fall. `a` is its tilt.
 */
function flutter(o: Sheet, ux: number, uy: number, grav: number, hold: number, dt: number) {
  const c = Math.cos(o.a), s = Math.sin(o.a), rx = o.vx - ux, ry = o.vy - uy
  const along = rx * c + ry * s, across = ry * c - rx * s, a2 = along * Math.exp(-hold * 0.14 * dt), n2 = across * Math.exp(-hold * dt)
  o.vx = ux + a2 * c - n2 * s
  o.vy = uy + a2 * s + n2 * c + grav * dt
  const v0 = grav / hold
  o.va += clamp((-16 * along * across) / (v0 * v0), -160, 160) * dt
  o.va *= Math.exp(-1.1 * dt)
  o.a += o.va * dt
}
/** One step of waves on water. `y` height in px, `v` its speed, `c` wave speed in columns per second. Ends reflect. */
function ripple(y: Float32Array, v: Float32Array, c: number, thick: number, loss: number, dt: number) {
  const n = y.length, keep = Math.exp(-loss * dt)
  let vl = v[0]
  for (let i = 0; i < n; i++) {
    const l = Math.max(0, i - 1), r = Math.min(n - 1, i + 1), was = v[i]
    v[i] = (v[i] + ((y[l] + y[r] - 2 * y[i]) * c * c + (vl + v[r] - 2 * v[i]) * thick) * dt) * keep
    vl = was
  }
  for (let i = 0; i < n; i++) y[i] += v[i] * dt
}
/** A dent with raised shoulders, i columns from its middle. It moves water aside without adding any. */
const dent = (i: number, reach: number) => { const q = (i / reach) ** 2; return (1 - 2 * q) * Math.exp(-q) }
/** Snow steeper than `steep` px per column slides down to its neighbour. Nothing is lost. */
function slump(d: Float32Array, steep: number) {
  for (let i = 0; i < d.length - 1; i++) {
    const gap = d[i] - d[i + 1], over = Math.abs(gap) - steep
    if (over > 0) { const m = Math.sign(gap) * over * 0.25; d[i] -= m; d[i + 1] += m }
  }
}
/** Depth of the settled snow at x, before anyone disturbs it. Thins to nothing at both ends. */
function drift(x: number, w: number) {
  const u = x / w, end = smooth(0.012, 0.085, Math.min(u, 1 - u))
  return w * end * (0.0235 + 0.0065 * wave(u * 9, 3) + 0.0035 * wave(u * 21, 8))
}
/** How much of the frost is left once `amount` of a prompt is written. */
const frostLeft = (amount: number) => 1 - 0.82 * smooth(0, 1, amount)
// #endregion logic

type Ctx = CanvasRenderingContext2D
type Scene = {
  /** Room the scene needs around the box, as shares of the box width: above, beside, below. */
  room: number[]
  size: (w: number, h: number, dpr: number) => void
  grow: (h: number) => void
  frame: (g: Ctx, dt: number, still: boolean) => void
  /** A character landed at x. */
  key: (x: number) => void
  /** How much is written, 0 to 1, and how many words. */
  text: (amount: number, words: number) => void
  /** Where the pointer is, or nothing when it has left. */
  hand: (x?: number, y?: number) => void
  send: () => void
}
const RADIUS = 30

function sprite(w: number, h: number, dpr: number, draw: (g: Ctx) => void) {
  const c = document.createElement("canvas")
  c.width = Math.max(1, Math.ceil(w * dpr))
  c.height = Math.max(1, Math.ceil(h * dpr))
  const g = c.getContext("2d")
  if (g) { g.scale(dpr, dpr); draw(g) }
  return c
}

/** The air every scene shares: a light breeze, the wake of the pointer, and the gust that sending sets off. */
function weather() {
  let w = 1, t = 0, blow = -1, on = false, tx = 0, ty = 0
  const air = {
    /** Air speed found by the last `at`, px per second. */
    x: 0, y: 0,
    /** Pointer: where it was and is this frame, and its smoothed speed. */
    x0: 0, y0: 0, x1: 0, y1: 0, vx: 0, vy: 0,
    size(nw: number) { w = nw },
    blow() { blow = 0 },
    get blowing() { return blow >= 0 },
    hand(x?: number, y?: number) {
      if (x === undefined || y === undefined) { on = false; return }
      if (!on) { air.x0 = air.x1 = x; air.y0 = air.y1 = y }
      on = true; tx = x; ty = y
    },
    step(dt: number) {
      if (!dt) return
      t += dt
      if (blow >= 0) { blow += dt; if (blow > 2.2) blow = -1 }
      air.x0 = air.x1; air.y0 = air.y1
      if (on) { air.x1 = tx; air.y1 = ty }
      const s = 1.6 * w, q = damp(dt, 0.05)
      air.vx += (clamp((air.x1 - air.x0) / dt, -s, s) - air.vx) * q
      air.vy += (clamp((air.y1 - air.y0) / dt, -s, s) - air.vy) * q
    },
    /** The gust alone at x, 0 to 1. Its front runs left to right. */
    gust: (x: number) => (blow < 0 ? 0 : gustAt(blow - (x / w + 0.15) / 1.7)),
    at(x: number, y: number) {
      const u = x / w, v = y / w, g = air.gust(x)
      air.x = w * (0.07 * wave(u * 2.1 - t * 0.35, 2) + 0.03 * wave(v * 4 + t * 0.5, 4))
      air.y = w * 0.014 * wave(u * 3.4 + t * 0.4, 7)
      if (g > 0.002) {
        // slower along the surface, with eddies that lift and drop what they carry
        const eddy = wave(u * 6 - t * 4.2 + v * 3, 12)
        air.x += g * w * (1.05 + 0.3 * eddy) * mix(0.55, 1, smooth(0, 0.12, -v))
        air.y += g * w * (0.5 * wave(u * 5 - t * 5 + v * 4, 15) - 0.3 * (1 - smooth(0.12, 0.34, -v)))
      }
      const dx = (x - air.x1) / (0.062 * w), dy = (y - air.y1) / (0.062 * w), d = dx * dx + dy * dy
      if (d < 6) { const p = Math.exp(-d); air.x += air.vx * p * 0.85; air.y += air.vy * p * 0.85 }
    },
  }
  return air
}

const snowScene = (() => {
  const COLS = 160
  /** Where icicles hang, as a share of the width, and how long they are. */
  const ICICLES = [[0.076, 1], [0.094, 0.45], [0.108, 0.3], [0.7, 0.28], [0.835, 0.75], [0.848, 1], [0.861, 0.5], [0.905, 1.55], [0.931, 0.4]]

  function createScene(): Scene {
    let w = 0, h = 0, k = 1, dpr = 1, age = 0, owed = 0
    let amount = 0, melt = 0, meltDrawn = -1
    const air = weather()
    let depth = new Float32Array(COLS + 1)
    const rnd = seeded(11)
    type Flake = { x: number; y: number; vx: number; vy: number; z: number; s: number; life: number }
    const flakes: Flake[] = []
    const loose: Flake[] = []
    let dot: HTMLCanvasElement | null = null, ice: HTMLCanvasElement | null = null, frost: HTMLCanvasElement | null = null
    const specks = Array.from({ length: 170 }, () => [rnd(), rnd(), rnd()])

    const top = () => -w * 0.5
    const fall = (f: Flake, fresh: boolean) => {
      f.x = mix(-0.12, 1.12, rnd()) * w
      f.y = fresh ? top() - rnd() * 20 : mix(top(), h * 0.4, rnd())
      f.z = rnd() ** 1.8
      f.s = mix(0.75, 2.3, f.z) * k
      f.vx = 0
      f.vy = mix(16, 34, f.z) * k
      f.life = 1
    }
    const at = (x: number) => { const c = clamp(x / w) * COLS, i = Math.min(COLS - 1, Math.floor(c)); return mix(depth[i], depth[i + 1], c - i) }
    /** Takes snow away at x and pushes most of it up on both sides, or ahead of a moving hand. Returns the share taken. */
    const dig = (x: number, by: number, reach: number, push: number) => {
      const col = w / COLS
      let took = 0
      for (let i = 1; i < COLS; i++) {
        const d = (i * col - x) / reach
        if (Math.abs(d) > 2.5) continue
        const m = Math.max(0, Math.min(depth[i] - drift(i * col, w) * 0.14, by * Math.exp(-d * d)))
        depth[i] -= m; took += m
      }
      const n = Math.max(1, Math.round((reach * 2.1) / col)), c = Math.round(x / col)
      for (const side of [-1, 1]) for (let j = 0; j < 3; j++) { const i = c + side * (n + j); if (i > 0 && i < COLS) depth[i] += (took * 0.8 * (1 + side * push)) / 6 }
      return clamp(took / (4 * k))
    }
    const puff = (x: number, vx: number, vy: number, spread: number) => {
      if (loose.length > 700) loose.shift()
      const s = mix(0.7, 1.9, rnd() ** 2) * k
      loose.push({ x: x + (rnd() - 0.5) * spread, y: rim(x, w, RADIUS) - at(x) * mix(0.5, 1.05, rnd()), vx, vy, z: rnd(), s, life: 1 })
    }

    // One ice needle with side branches at 60 degrees, the way frost grows on glass.
    const needle = (g: Ctx, x: number, y: number, a: number, len: number, order: number) => {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len
      const fade = g.createLinearGradient(x, y, x2, y2)
      fade.addColorStop(0, "rgba(214,232,250," + (order ? 0.3 : 0.5) + ")")
      fade.addColorStop(1, "rgba(200,222,245,0)")
      g.strokeStyle = fade
      g.lineWidth = (order ? 0.45 : 0.8) * Math.sqrt(k)
      g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke()
      if (order > 1) return
      const n = Math.floor(len / ((order ? 4.6 : 5.4) * k))
      for (let i = 1; i < n; i++) {
        const t = i / n, side = i % 2 ? 1 : -1
        if (rnd() < 0.24) continue
        needle(g, mix(x, x2, t), mix(y, y2, t), a + side * (Math.PI / 3 + (rnd() - 0.5) * 0.22), len * (1 - t) * mix(0.2, 0.5, rnd()), order + 1)
      }
    }
    const freeze = () => {
      ice = sprite(w, h, dpr, (g) => {
        g.beginPath(); g.roundRect(0.5, 0.5, w - 1, h - 1, RADIUS); g.clip()
        for (const [cx, cy, r, a] of [[w, 0, w * 0.34, 0.17], [0, h, w * 0.24, 0.15], [w, h, w * 0.3, 0.07], [0, 0, w * 0.12, 0.05]]) {
          const m = g.createRadialGradient(cx, cy, 0, cx, cy, r)
          m.addColorStop(0, "rgba(160,190,222," + a + ")")
          m.addColorStop(1, "rgba(160,190,222,0)")
          g.fillStyle = m; g.fillRect(0, 0, w, h)
        }
        const grow = (n: number, x0: () => number, y0: () => number, dir: number, len: number) => {
          for (let i = 0; i < n; i++) needle(g, x0(), y0(), dir + (rnd() - 0.5) * 1.5, len * k * mix(0.35, 1, rnd()), 0)
        }
        grow(24, () => w - rnd() ** 1.6 * w * 0.13, () => rnd() * 12 * k, Math.PI * 0.72, 34)
        grow(17, () => w, () => rnd() ** 1.2 * h * 0.9, Math.PI, 27)
        grow(17, () => rnd() ** 1.4 * w * 0.12, () => h, -Math.PI * 0.36, 30)
        grow(12, () => 0, () => h - rnd() * h * 0.5, 0, 22)
        grow(9, () => w * mix(0.62, 0.9, rnd()), () => 0, Math.PI / 2, 17)
        grow(6, () => w * mix(0.8, 0.97, rnd()), () => h, -Math.PI / 2, 14)
        for (let i = 0; i < 330; i++) {
          const right = rnd() < 0.72, x = right ? w - rnd() ** 1.7 * w * 0.42 : rnd() ** 1.8 * w * 0.2, y = right ? rnd() * h : h - rnd() ** 1.5 * h * 0.8
          g.fillStyle = "rgba(205,224,245," + mix(0.05, 0.34, rnd() ** 2) + ")"
          g.beginPath(); g.arc(x, y, mix(0.3, 0.95, rnd()) * k, 0, TAU); g.fill()
        }
      })
      frost = sprite(w, h, dpr, () => {})
      meltDrawn = -1
    }
    // Frost pulls back toward the corners it grew from as `melt` rises.
    const thaw = () => {
      const g = frost?.getContext("2d")
      if (!g || !ice || Math.abs(melt - meltDrawn) < 0.004) return
      meltDrawn = melt
      g.globalCompositeOperation = "copy"
      g.globalAlpha = mix(1, 0.5, melt)
      g.drawImage(ice, 0, 0, w, h)
      g.globalAlpha = 1
      g.globalCompositeOperation = "destination-out"
      g.save()
      g.translate(w * 0.42, h * 0.42)
      g.scale(w, h * 1.25)
      const r = mix(0.3, 0.62, melt), hole = g.createRadialGradient(0, 0, r * 0.55, 0, 0, r)
      hole.addColorStop(0, "rgba(0,0,0,1)"); hole.addColorStop(1, "rgba(0,0,0,0)")
      g.fillStyle = hole
      g.fillRect(-1, -1, 2, 2)
      g.restore()
      g.globalCompositeOperation = "source-over"
    }

    const cap = (g: Ctx, arrive: number) => {
      const line = (lift: number) => {
        for (let i = 0; i <= COLS; i++) {
          const x = 1 + (i / COLS) * (w - 2), y = rim(x, w, RADIUS) - depth[i] * arrive * lift
          if (i) g.lineTo(x, y); else g.moveTo(x, y)
        }
      }
      // the shade the snow throws on the panel below it
      const shade = g.createLinearGradient(0, 0, 0, 13 * k)
      shade.addColorStop(0, "rgba(0,0,0,.5)"); shade.addColorStop(1, "rgba(0,0,0,0)")
      g.fillStyle = shade
      g.beginPath(); g.roundRect(1, 1, w - 2, 14 * k, [RADIUS - 1, RADIUS - 1, 0, 0]); g.fill()

      const tall = w * 0.034, body = g.createLinearGradient(0, -tall, 0, 7 * k)
      body.addColorStop(0, "#ffffff"); body.addColorStop(0.42, "#f1f6fe"); body.addColorStop(0.75, "#d3e0f4"); body.addColorStop(1, "#a9bfdf")
      g.beginPath()
      line(1)
      for (let i = COLS; i >= 0; i--) {
        const x = 1 + (i / COLS) * (w - 2), d = drift(x, w)
        g.lineTo(x, rim(x, w, RADIUS) + Math.min(2.4 * k, d * 0.2) * (1 + 0.45 * wave(i * 0.33, 5)))
      }
      g.closePath()
      g.fillStyle = body
      g.fill()
      g.save()
      g.clip()
      // soft hollows, then grains
      g.strokeStyle = "rgba(150,176,214,.28)"; g.lineWidth = 2.2 * k
      g.beginPath(); line(0.42); g.stroke()
      for (const [a, b, c] of specks) {
        const x = a * w
        g.fillStyle = c > 0.4 ? "rgba(122,150,192," + (0.16 + c * 0.24) + ")" : "rgba(255,255,255,.95)"
        g.beginPath(); g.arc(x, rim(x, w, RADIUS) - b * depth[Math.round(a * COLS)] * 0.92, mix(0.28, 0.62, c) * k, 0, TAU); g.fill()
      }
      g.restore()
      const crest = g.createLinearGradient(0, 0, w, 0)
      for (const [at, a] of [[0, 0], [0.03, 0.95], [0.97, 0.95], [1, 0]]) crest.addColorStop(at, "rgba(255,255,255," + a + ")")
      g.strokeStyle = crest; g.lineWidth = 0.9 * k; g.lineJoin = "round"
      g.beginPath(); line(1); g.stroke()
    }

    const icicles = (g: Ctx, left: number) => {
      for (const [u, long] of ICICLES) {
        const x = u * w, y = rim(x, w, RADIUS), len = 13.5 * k * long * left, half = (0.95 + long * 0.75) * k
        if (len < 1) continue
        const m = g.createLinearGradient(0, y, 0, y + len)
        m.addColorStop(0, "rgba(214,230,248,.95)"); m.addColorStop(0.5, "rgba(150,184,220,.6)"); m.addColorStop(1, "rgba(222,238,255,.5)")
        g.fillStyle = m
        g.beginPath(); g.moveTo(x - half, y); g.quadraticCurveTo(x - half * 0.3, y + len * 0.5, x + 0.1 * k, y + len); g.quadraticCurveTo(x + half * 0.42, y + len * 0.45, x + half, y); g.fill()
        g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 0.45 * k
        g.beginPath(); g.moveTo(x - half * 0.35, y + 1); g.lineTo(x - half * 0.02, y + len * 0.8); g.stroke()
      }
    }

    const flake = (g: Ctx, f: Flake, a: number) => {
      if (!dot || a <= 0.01) return
      g.globalAlpha = a
      const s = f.s * 4.4
      g.drawImage(dot, f.x - s / 2, f.y - s / 2, s, s)
    }

    return {
      room: [0.52, 0.16, 0.05],
      size(nw, nh, nd) {
        const first = !w
        w = nw; h = nh; dpr = nd; k = clamp(w / 389, 0.85, 1.6)
        air.size(w)
        for (let i = 0; i <= COLS; i++) depth[i] = drift((i / COLS) * w, w)
        dot = sprite(32, 32, 1, (g) => {
          const m = g.createRadialGradient(16, 16, 0, 16, 16, 16)
          m.addColorStop(0, "rgba(255,255,255,1)"); m.addColorStop(0.3, "rgba(246,250,255,.92)"); m.addColorStop(0.5, "rgba(225,236,250,.2)"); m.addColorStop(1, "rgba(215,230,250,0)")
          g.fillStyle = m; g.fillRect(0, 0, 32, 32)
        })
        flakes.length = 0; loose.length = 0
        for (let i = 0; i < 84; i++) { const f = {} as Flake; fall(f, false); flakes.push(f) }
        if (first) age = 0
        freeze()
      },
      grow(nh) { h = nh; freeze() },
      frame(g, dt, still) {
        age += dt
        air.step(dt)
        const arrive = still ? 1 : smooth(0, 1.5, age), grown = still ? 1 : smooth(0.5, 2.2, age)
        melt += ((1 - frostLeft(amount)) - melt) * (still ? 1 : damp(dt, amount > 0 ? 0.55 : 1.5))
        const col = w / COLS
        // the gust skins the snow off from the top; what it takes is in the air right away
        if (air.blowing) for (let i = 1; i < COLS; i++) {
          const x = i * col, blow = air.gust(x) - 0.3, least = drift(x, w) * 0.14
          if (blow <= 0 || depth[i] <= least) continue
          const take = Math.min(depth[i] - least, depth[i] * blow * 5.5 * dt)
          depth[i] -= take
          owed += take / k * 0.62
          while (owed > 1) { owed--; air.at(x, -8 * k); puff(x, air.x * mix(0.2, 0.6, rnd()), -mix(10, 90, rnd()) * k, col) }
        }
        // the pointer ploughs through the snow lying between where it was and where it is
        const far = Math.hypot(air.x1 - air.x0, air.y1 - air.y0)
        if (far > 0.5 && !still) for (let s = 0, n = Math.ceil(far / (4 * k)); s < n; s++) {
          const q = (s + 0.5) / n, x = mix(air.x0, air.x1, q), y = mix(air.y0, air.y1, q), top = rim(x, w, RADIUS)
          if (x < 0 || x > w || y < top - at(x) - 5 * k || y > top + 8 * k) continue
          const took = dig(x, Math.min(at(x) * 0.5, 0.85 * (far / n)), 6 * k, clamp(air.vx / w))
          if (rnd() < 0.25 + took) puff(x, air.vx * mix(0.15, 0.6, rnd()), -mix(30, 110, rnd()) * k - Math.abs(air.vx) * 0.12, 7 * k)
        }
        for (let i = 0; i <= COLS; i++) depth[i] += (drift(i * col, w) - depth[i]) * damp(dt, 7)
        if (dt) {
          for (let n = 0; n < 3; n++) slump(depth, col * 0.75)
          for (let i = 1; i < COLS; i++) depth[i] += ((depth[i - 1] + depth[i + 1]) / 2 - depth[i]) * damp(dt, 0.9)
        }
        thaw()
        g.globalAlpha = grown
        if (frost) g.drawImage(frost, 0, 0, w, h)
        icicles(g, grown * (1 - melt * 0.86))
        g.globalAlpha = 1
        cap(g, arrive)

        for (const f of flakes) {
          air.at(f.x, f.y)
          const q = damp(dt, 0.2)
          f.vx += (air.x + 9 * k * wave(age * 0.8 + f.z * 40, 4) - f.vx) * q
          f.vy += (air.y + mix(20, 44, f.z) * k - f.vy) * q
          f.x += f.vx * dt; f.y += f.vy * dt
          const over = f.x > 0 && f.x < w
          if (over ? f.y > rim(f.x, w, RADIUS) - at(f.x) : f.y > h * 0.55) {
            if (over) depth[Math.round((f.x / w) * COLS)] += 0.5 * k
            fall(f, true)
          }
          if (f.x < -0.15 * w) f.x += 1.3 * w
          // what the wind takes away is replaced by new snow from higher up
          if (f.x > 1.15 * w) { fall(f, true); f.y -= rnd() * 0.2 * w }
          if (f.y < top() * 2) f.y = top() * 2
          const edge = smooth(-0.15, -0.04, f.x / w) * (1 - smooth(1.04, 1.15, f.x / w)) * smooth(top(), top() * 0.72, f.y) * (over ? 1 : 1 - smooth(-0.1 * h, 0.5 * h, f.y))
          flake(g, f, edge * mix(0.4, 1, f.z) * grown)
        }
        // powder: thrown hard, stopped by the air within a few px, then it sinks and lies down again
        for (let i = loose.length - 1; i >= 0; i--) {
          const f = loose[i], tau = mix(0.07, 0.17, f.z), q = damp(dt, tau)
          air.at(f.x, f.y)
          f.vx += (air.x - f.vx) * q
          f.vy += (air.y + GRAVITY * k * tau * 0.3 - f.vy) * q
          f.x += f.vx * dt; f.y += f.vy * dt
          f.life -= dt * 0.3
          const over = f.x > 2 && f.x < w - 2
          if (over && f.vy > 0 && f.y > rim(f.x, w, RADIUS) - at(f.x)) { depth[Math.round((f.x / w) * COLS)] += 0.55 * k; loose.splice(i, 1); continue }
          if (f.life <= 0 || f.y > h) { loose.splice(i, 1); continue }
          flake(g, f, smooth(0, 0.35, f.life) * mix(0.55, 1, f.z) * (over ? 1 : 1 - smooth(0, h * 0.7, f.y)) * (1 - smooth(w * 1.06, w * 1.145, f.x)) * smooth(-0.145 * w, -0.06 * w, f.x) * smooth(top(), top() * 0.8, f.y))
        }
        g.globalAlpha = 1
      },
      // a keystroke taps the box: a little snow jumps and slides into the dent
      key(x) {
        dig(x, w * 0.0045, 7 * k, 0)
        for (let i = 0; i < 6; i++) { const a = (rnd() - 0.5) * 1.5, v = mix(130, 300, rnd()) * k; puff(x, Math.sin(a) * v, -Math.cos(a) * v, 7 * k) }
      },
      text(a) { amount = a },
      hand: air.hand,
      send() { air.blow() },
    }
  }
  return createScene
})()

const gardenScene = (() => {
  /** How deep the beds are at u, 0 to 1 along the box: two mounds with a low gap between them. */
  function bed(u: number) {
    const ends = smooth(0.045, 0.075, Math.min(u, 1 - u))
    const left = smooth(0.09, 0.22, u) * (1 - smooth(0.3, 0.44, u)), right = smooth(0.6, 0.76, u) * (1 - smooth(0.88, 0.97, u))
    return ends * (0.32 + 0.68 * Math.max(left, right)) * (1 + 0.16 * wave(u * 24, 6))
  }
  /** Where each written word is planted, in planting order. They fill the gap from its middle outward. */
  const PLOTS = [0.508, 0.452, 0.561, 0.481, 0.535, 0.424, 0.588, 0.467, 0.521, 0.575, 0.438, 0.549]
  /** How far plant n has grown when `words` words are written. */
  const planted = (n: number, words: number) => (n < words ? 1 : 0)
  type Kind = "daisy" | "coral" | "amber" | "violet"
  /** Head radius as a share of the box width. */
  const HEAD = { daisy: 0.0178, coral: 0.0112, amber: 0.0102, violet: 0.0072 }
  const PETAL = { daisy: "#fbf1dc", coral: "#ef7d6c", amber: "#f2a63c", violet: "#a58be0" }
  /** The standing plants: where they root, how tall, how they lean, what they are. Tallest first, so they stand at the back. */
  const BEDS: [number, number, number, Kind][] = [
    [0.79, 0.163, -0.03, "daisy"], [0.236, 0.15, 0.06, "daisy"], [0.846, 0.142, 0.05, "daisy"], [0.196, 0.132, -0.08, "daisy"], [0.702, 0.121, 0.03, "coral"],
    [0.274, 0.114, 0.12, "daisy"], [0.888, 0.112, 0.1, "daisy"], [0.737, 0.099, 0.05, "coral"], [0.668, 0.092, -0.2, "coral"], [0.166, 0.086, -0.14, "coral"],
    [0.757, 0.074, -0.1, "coral"], [0.313, 0.079, 0.14, "amber"], [0.867, 0.072, -0.12, "amber"], [0.347, 0.058, 0.2, "amber"], [0.922, 0.063, 0.16, "amber"],
    [0.133, 0.061, -0.05, "violet"], [0.112, 0.047, -0.16, "violet"], [0.252, 0.052, -0.18, "violet"], [0.645, 0.05, 0.1, "violet"], [0.078, 0.036, -0.2, "violet"], [0.945, 0.04, 0.2, "amber"],
  ]
  const SOWN: [number, Kind][] = [[0.094, "daisy"], [0.07, "coral"], [0.076, "amber"], [0.052, "violet"], [0.066, "coral"], [0.05, "amber"], [0.084, "daisy"], [0.088, "coral"], [0.046, "violet"], [0.056, "amber"], [0.044, "violet"], [0.062, "coral"]]

  function createScene(): Scene {
    let w = 0, h = 0, k = 1, dpr = 1, age = 0, words = 0, kept = 0, keep = 0
    const wind = weather()
    const rnd = seeded(17)
    type Plant = { u: number; tall: number; lean: number; kind: Kind; sown: number; bend: number; swing: number; nod: number; nodv: number; grow: number; speed: number; delay: number; leaves: number[][]; x: number; y: number; a: number; face: number }
    type Bit = { x: number; y: number; vx: number; vy: number; a: number; va: number; s: number; life: number; color: string; sway: number; dust?: boolean }
    type Guest = { x: number; y: number; vx: number; vy: number; flap: number; seat: number; until: number; home: number[]; face: number; on?: boolean }
    const plants: Plant[] = []
    const blades = Array.from({ length: 150 }, () => ({ u: 0, tall: 0, lean: 0, tone: 0, bend: 0, swing: 0, back: false }))
    const lights = Array.from({ length: 14 }, () => [rnd(), rnd(), rnd()])
    let bits: Bit[] = []
    const guests: Guest[] = []
    const heads: { [name: string]: HTMLCanvasElement } = {}
    let leaf: HTMLCanvasElement[] = [], bush: HTMLCanvasElement | null = null, wing: HTMLCanvasElement[] = []
    const vines = [[0.128, 0.029, 0.3], [0.142, 0.02, -0.3], [0.322, 0.026, 0.3], [0.748, 0.018, -0.5], [0.772, 0.03, 0.12], [0.901, 0.032, -0.1], [0.934, 0.024, 0.45]]

    const plant = (u: number, tall: number, lean: number, kind: Kind, sown: number) => {
      const n = kind === "violet" ? 2 : tall > 0.11 ? 5 : 4
      plants.push({
        u, tall, lean, kind, sown, bend: 0, swing: 0, nod: 0, nodv: 0, grow: 0, speed: 0, delay: sown < 0 ? 0.1 + rnd() * 0.45 + u * 0.25 : 0, x: 0, y: 0, a: 0, face: (rnd() - 0.5) * 0.7,
        // place along the stem, side, size, tone
        leaves: Array.from({ length: n }, (_, i) => [0.2 + (i / n) * 0.62 + rnd() * 0.05, i % 2 ? 1 : -1, mix(1.1, 0.62, i / n) * mix(0.85, 1.15, rnd()), Math.floor(rnd() * 3), mix(0.75, 1.15, rnd())]),
      })
    }
    for (const [u, tall, lean, kind] of BEDS) plant(u, tall, lean, kind, -1)
    SOWN.forEach(([tall, kind], i) => plant(PLOTS[i], tall, (rnd() - 0.5) * 0.24, kind, i))
    for (const b of blades) {
      b.u = rnd() < 0.8 ? (rnd() < 0.45 ? mix(0.08, 0.42, rnd()) : mix(0.62, 0.95, rnd())) : mix(0.08, 0.94, rnd())
      b.tall = mix(0.018, 0.066, rnd() ** 1.7) * mix(0.45, 1, bed(b.u)); b.lean = (rnd() - 0.5) * 0.8; b.tone = Math.floor(rnd() * 4); b.back = rnd() < 0.62
    }

    const drawLeaf = (g: Ctx, len: number, wide: number, lit: string, dark: string, rib: string) => {
      for (const s of [-1, 1]) {
        g.fillStyle = s < 0 ? lit : dark
        g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.22, s * wide, len * 0.68, s * wide * 0.92, len, 0); g.closePath(); g.fill()
      }
      g.strokeStyle = rib; g.lineWidth = len * 0.028; g.lineCap = "round"
      g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.9, 0); g.stroke()
      g.lineWidth = len * 0.014
      for (let i = 1; i < 5; i++) for (const s of [-1, 1]) { const x = len * (0.1 + i * 0.15); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + len * 0.13, s * wide * 0.44); g.stroke() }
    }
    const paint = () => {
      // heads are painted on a 64 unit square, radius 28
      const head = (size: number, draw: (g: Ctx) => void) => sprite(64, 64, Math.max(0.6, (size * w * 2.3 * dpr) / 64), (g) => { g.translate(32, 32); draw(g) })
      const petals = (g: Ctx, n: number, len: number, wide: number, fill: string, shade: string, off: number, notch = 0) => {
        for (let i = 0; i < n; i++) {
          g.save(); g.rotate((i / n) * TAU + off + (i % 3) * 0.04)
          const m = g.createLinearGradient(0, 0, len, 0)
          m.addColorStop(0, shade); m.addColorStop(0.55, fill); m.addColorStop(1, fill)
          g.fillStyle = m; g.strokeStyle = shade; g.lineWidth = 0.7
          g.beginPath(); g.moveTo(3, 0); g.bezierCurveTo(len * 0.35, -wide, len * 0.9, -wide * 1.1, len, -wide * 0.18)
          g.lineTo(len - notch, 0); g.lineTo(len, wide * 0.18); g.bezierCurveTo(len * 0.9, wide * 1.1, len * 0.35, wide, 3, 0); g.fill(); g.stroke()
          g.restore()
        }
      }
      const eye = (g: Ctx, r: number, lit: string, mid: string, dark: string) => {
        const m = g.createRadialGradient(-r * 0.35, -r * 0.4, 0, 0, 0, r)
        m.addColorStop(0, lit); m.addColorStop(0.55, mid); m.addColorStop(1, dark)
        g.fillStyle = m; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill()
        g.fillStyle = dark
        for (let i = 0; i < 16; i++) { const a = i * 2.4, q = r * 0.84 * Math.sqrt(i / 16); g.beginPath(); g.arc(Math.cos(a) * q, Math.sin(a) * q, r * 0.065, 0, TAU); g.fill() }
      }
      heads.daisy = head(HEAD.daisy, (g) => { petals(g, 12, 28, 5.2, "#efe2c8", "#c9b591", 0.26, 1.5); petals(g, 12, 27, 5, "#fffaf0", "#e2cfa9", 0, 1.5); eye(g, 9.4, "#ffd67a", "#f0a030", "#b9651a") })
      heads.coral = head(HEAD.coral, (g) => { petals(g, 5, 28, 13.5, "#f58d7a", "#b94540", -0.3, 3); g.globalAlpha = 0.5; petals(g, 5, 17, 5, "#ffc2ae", "#d9604f", -0.3); g.globalAlpha = 1; eye(g, 6.5, "#ffe9a8", "#f3bf4d", "#b7752a") })
      heads.amber = head(HEAD.amber, (g) => { petals(g, 7, 28, 10, "#f6b044", "#c06c1d", 0.1, 2); petals(g, 7, 19, 6.5, "#ffcb6b", "#dd8b2c", 0.5); eye(g, 7, "#d98534", "#a5541c", "#6d3212") })
      heads.violet = head(HEAD.violet, (g) => { petals(g, 5, 28, 13, "#ad94ea", "#6a4fae", 0.2, 2); eye(g, 7, "#fff0b0", "#f1c552", "#b98a2c") })
      const lp = Math.max(1, (w * 0.05 * dpr) / 64)
      leaf = [["#86b04c", "#5f8f3b", "#c6dd8e"], ["#6fa04a", "#497a38", "#b2d088"], ["#4f8547", "#336236", "#93bf80"]].map(([a, b, c]) => sprite(64, 32, lp, (g) => { g.translate(1, 16); drawLeaf(g, 62, 14, a, b, c) }))

      // butterfly wings (right side only; the left is mirrored) and the bee
      const flutter = (base: string, rimTone: string, spot: string, vein: string) => sprite(40, 64, (w * 0.036 * dpr) / 64 * 1.6, (g) => {
        g.translate(1, 30)
        const upper = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(6, -20, 24, -31, 34, -25); g.bezierCurveTo(39, -17, 30, -2, 0, 3); g.closePath() }
        const lower = () => { g.beginPath(); g.moveTo(0, 2); g.bezierCurveTo(14, -1, 28, 5, 27, 15); g.bezierCurveTo(26, 26, 12, 29, 0, 6); g.closePath() }
        for (const p of [lower, upper]) { p(); g.fillStyle = base; g.fill(); g.strokeStyle = rimTone; g.lineWidth = 3; g.stroke() }
        g.strokeStyle = vein; g.lineWidth = 1.1
        for (const [x, y] of [[29, -22], [31, -14], [22, -5], [22, 12], [14, 20]]) { g.beginPath(); g.moveTo(2, 1); g.quadraticCurveTo(x * 0.5, y * 0.35, x, y); g.stroke() }
        g.fillStyle = spot
        for (const [x, y, r] of [[29, -20, 2.1], [31, -13, 1.6], [23, 13, 2], [18, 20, 1.5]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
      })
      wing = [flutter("#f09a34", "#4a2614", "#ffe2a4", "#8a4a1c"), flutter("#f4f1e6", "#a9a596", "#5d5a55", "#cdc8b8")]

      // the bushes: small leaves laid from dark at the back to light in front
      const room = w * 0.06
      bush = sprite(w, room * 2, dpr, (g) => {
        const r2 = seeded(23)
        g.translate(0, room)
        const layers: [number, string[], number, number][] = [[360, ["#1b3220", "#203b25", "#264529"], 1, 0.0125], [420, ["#2f5530", "#3a6433", "#446f35"], 0.74, 0.0115], [430, ["#527d39", "#63903f", "#7da24a"], 0.46, 0.0098], [70, ["#93b558", "#a6c265"], 0.62, 0.0066]]
        for (const [n, tones, up, size] of layers) for (let i = 0; i < n; i++) {
          const u = mix(0.05, 0.95, r2()), d = bed(u)
          if (r2() > 0.35 + d * 0.65) continue
          const s = size * w * mix(0.65, 1.2, r2()), y = rim(u * w, w, RADIUS) - (r2() ** 0.8 * up * 0.034 * d - 0.0045) * w
          g.save(); g.translate(u * w, y); g.rotate(-Math.PI / 2 + (r2() - 0.5) * 2.5)
          g.fillStyle = tones[Math.floor(r2() * tones.length)]
          g.beginPath(); g.moveTo(-s * 0.4, 0); g.quadraticCurveTo(0, -s * 0.52, s * 0.62, 0); g.quadraticCurveTo(0, s * 0.52, -s * 0.4, 0); g.fill()
          g.restore()
        }
        // dew, on the leaves and on the glass below them
        for (let i = 0; i < 34; i++) {
          const u = mix(0.08, 0.93, r2()), low = r2() < 0.45, y = low ? mix(0.006, 0.034, r2() ** 1.6) * w : -r2() * 0.02 * bed(u) * w
          g.fillStyle = low ? "rgba(140,190,216,.62)" : "rgba(214,238,214,.8)"
          g.beginPath(); g.arc(u * w, rim(u * w, w, RADIUS) + y, mix(0.45, 0.95, r2()) * k, 0, TAU); g.fill()
        }
      })
    }

    const breeze = (u: number) => 0.05 * wave(u * 3.2 - age * 0.55, 3) + 0.025 * wave(u * 9 - age * 1.1, 9)
    const pose = (p: Plant) => {
      const len = p.tall * w * p.grow, x0 = p.u * w, y0 = rim(x0, w, RADIUS) - 0.004 * w, a = p.lean + p.bend + (1 - Math.min(1, p.grow)) * p.lean * 2
      p.x = x0 + Math.sin(a) * len; p.y = y0 - Math.cos(a) * len; p.a = a
      return [x0, y0, x0 + Math.sin(a * 0.25) * len * 0.55, y0 - Math.cos(a * 0.25) * len * 0.55]
    }
    const stand = (g: Ctx, p: Plant) => {
      if (p.grow < 0.02) return
      const [x0, y0, x1, y1] = pose(p), thick = (p.kind === "daisy" ? 1.15 : 0.85) * k
      const at = (t: number) => { const s = 1 - t; return [s * s * x0 + 2 * s * t * x1 + t * t * p.x, s * s * y0 + 2 * s * t * y1 + t * t * p.y] }
      g.lineCap = "round"
      for (const [c, l, off] of [["#3f6a30", thick, 0], ["#86ad50", thick * 0.42, -thick * 0.22]] as [string, number, number][]) {
        g.strokeStyle = c; g.lineWidth = l
        g.beginPath(); g.moveTo(x0 + off, y0); g.quadraticCurveTo(x1 + off, y1, p.x + off, p.y); g.stroke()
      }
      for (const [t, side, size, tone, open] of p.leaves) {
        const s = smooth(t * 0.7, t * 0.7 + 0.34, p.grow) * size * w * (p.kind === "daisy" ? 0.036 : p.kind === "violet" ? 0.017 : 0.0255)
        if (s < 1) continue
        const [x, y] = at(t), dir = -Math.PI / 2 + side * open + p.a * 1.1 + p.nod * 0.7
        g.save(); g.translate(x, y); g.rotate(dir); g.scale(1, side); g.drawImage(leaf[tone], 0, -s / 4, s, s / 2); g.restore()
      }
      const r = HEAD[p.kind] * w * 1.143 * smooth(0.5, 1, p.grow) * (1 + Math.max(0, p.grow - 1) * 1.5)
      if (r < 0.5) return
      g.save(); g.translate(p.x, p.y); g.rotate(p.a * 0.8 + p.nod + p.face); g.scale(1, 0.86); g.drawImage(heads[p.kind], -r, -r, r * 2, r * 2); g.restore()
    }
    const blade = (g: Ctx, b: (typeof blades)[number], up: number) => {
      const len = b.tall * w * up, x = b.u * w, y = rim(x, w, RADIUS) - 0.002 * w, a = b.lean + b.bend, t = (0.55 + b.tall * 9) * k * 0.62
      const x2 = x + Math.sin(a) * len, y2 = y - Math.cos(a) * len, mx = x + Math.sin(a * 0.3) * len * 0.6, my = y - Math.cos(a * 0.3) * len * 0.6
      g.fillStyle = ["#3b6a35", "#4f7f3a", "#6d9843", "#2d5230"][b.tone]
      g.beginPath(); g.moveTo(x - t, y); g.quadraticCurveTo(mx - t * 0.7, my, x2, y2); g.quadraticCurveTo(mx + t * 0.7, my, x + t, y); g.fill()
    }
    const vine = (g: Ctx, v: number[], up: number, i: number) => {
      const x = v[0] * w, y = rim(x, w, RADIUS), len = v[1] * w * up, a = v[2] + breeze(v[0]) * 1.4 - 0.5 * wind.gust(v[0] * w), n = Math.max(2, Math.round(v[1] * 105))
      const px = (t: number) => x + Math.sin(a) * len * t + Math.sin(t * 5 + i) * 1.6 * k * t, py = (t: number) => y + Math.cos(a) * len * t
      g.strokeStyle = "#4b7836"; g.lineWidth = 0.7 * k; g.lineCap = "round"
      g.beginPath(); g.moveTo(px(0), py(0)); for (let j = 1; j <= 8; j++) g.lineTo(px(j / 8), py(j / 8)); g.stroke()
      for (let j = 1; j <= n * 2; j++) {
        const s = j % 2 ? -1 : 1, t = j / (n * 2), z = w * 0.0165 * mix(1, 0.62, t) * up
        g.save(); g.translate(px(t), py(t)); g.rotate(Math.PI / 2 - a + (j === n * 2 ? 0 : s * 0.9)); g.scale(1, s); g.drawImage(leaf[(i + j) % 3], 0, -z / 4, z, z / 2); g.restore()
      }
    }

    const call = (n: number, seat: number, stay: number) => { const c = guests[n]; if (c && plants[seat]) { c.seat = seat; c.until = age + stay } }
    const visit = (dt: number) => {
      guests.forEach((c, i) => {
        if (c.seat >= 0 && (age > c.until || (plants[c.seat].sown >= words && plants[c.seat].sown >= 0))) { c.seat = -1; c.until = age + mix(3, 7, rnd()) }
        if (c.seat < 0 && age > c.until && i > 0) {
          const free = [0, 1, 2, 3, 5, 6].filter((n) => guests.every((o) => o.seat !== n))
          call(i, free[Math.floor(rnd() * free.length)], mix(3, 6, rnd()))
        }
        const p = c.seat >= 0 ? plants[c.seat] : null, pace = i ? 0.42 : 0.6
        const tx = p ? p.x : (c.home[0] + 0.13 * Math.sin(age * pace + i * 2) + 0.05 * Math.sin(age * pace * 2.7)) * w
        const ty = p ? p.y - (i ? 0.012 : 0.0145) * w : (c.home[1] + 0.045 * Math.cos(age * pace * 1.4 + i)) * w + Math.sin(age * 5 + i) * 1.6 * k
        const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), top = (i ? 120 : 170) * k, go = Math.min(top, d * 3.2) / Math.max(1, d)
        c.vx += (dx * go - c.vx) * damp(dt, 0.28); c.vy += (dy * go + (p && d < 6 * k ? 0 : Math.sin(age * 9 + i * 3) * 9 * k) - c.vy) * damp(dt, 0.22)
        c.x += c.vx * dt; c.y += c.vy * dt
        const sat = !!p && d < 5 * k
        // once down, it rides the flower
        if (sat && p && wind.gust(c.x) < 0.2) { if (!c.on) { c.on = true; p.swing += c.face * 0.5 } c.x = tx; c.y = ty; c.vx = c.vy = 0 }
        else {
          c.on = false
          wind.at(c.x, c.y)
          if (Math.hypot(wind.x, wind.y) > 0.3 * w) { c.seat = -1; c.until = Math.max(c.until, age + 2.5); c.vx += (wind.x - c.vx) * damp(dt, 0.35); c.vy += (wind.y - 0.2 * w - c.vy) * damp(dt, 0.35) }
          c.x = clamp(c.x, 0.04 * w, 0.96 * w); c.y = clamp(c.y, -0.36 * w, -0.03 * w)
        }
        c.flap += dt * (sat ? 2.2 : i ? 15 : 42)
        if (Math.abs(c.vx) > 5 * k) c.face += (Math.sign(c.vx) - c.face) * damp(dt, 0.12)
      })
    }
    const bee = (g: Ctx, c: Guest) => {
      const s = (w * 0.0265) / 40, f = Math.abs(c.face) < 0.25 ? 0.25 * (c.face < 0 ? -1 : 1) : c.face
      g.save(); g.translate(c.x, c.y); g.scale(s * f, s); g.rotate(clamp(c.vy / (300 * k), -0.4, 0.4))
      for (const [a, o] of [[-0.5, 0.55], [-1.05, 0.8]]) {
        g.save(); g.translate(2, -8); g.rotate(a + Math.sin(c.flap) * 0.34); g.fillStyle = "rgba(196,220,236," + o + ")"; g.strokeStyle = "rgba(236,246,252,.8)"; g.lineWidth = 0.8
        g.beginPath(); g.ellipse(-2, -9, 5.4, 11.5, 0, 0, TAU); g.fill(); g.stroke(); g.restore()
      }
      g.save(); g.beginPath(); g.ellipse(-2, 0, 14, 9.5, 0.06, 0, TAU); g.clip()
      const m = g.createLinearGradient(0, -10, 0, 10); m.addColorStop(0, "#ffce55"); m.addColorStop(0.6, "#f0a52e"); m.addColorStop(1, "#b96e1a")
      g.fillStyle = m; g.fillRect(-20, -12, 40, 24)
      g.fillStyle = "#2b1c12"; for (const x of [-14.5, -7, 0.5]) g.fillRect(x, -12, 4, 24)
      g.restore()
      g.fillStyle = "#33241a"; g.beginPath(); g.arc(12, -1, 6.6, 0, TAU); g.fill()
      g.fillStyle = "#fff"; g.beginPath(); g.arc(14.2, -2.6, 1.5, 0, TAU); g.fill()
      g.strokeStyle = "#5d4a3b"; g.lineWidth = 1.2; g.lineCap = "round"
      g.beginPath(); g.moveTo(14, -6.5); g.quadraticCurveTo(17, -13, 21, -12); g.moveTo(11, -7); g.quadraticCurveTo(12, -14, 16, -15); g.stroke()
      g.restore()
    }
    const butterfly = (g: Ctx, c: Guest, which: number) => {
      const s = (w * (which ? 0.026 : 0.031)) / 60, open = mix(0.24, 1, 0.5 + 0.5 * Math.sin(c.flap))
      g.save(); g.translate(c.x, c.y); g.rotate(clamp(c.vx / (260 * k), -0.5, 0.5) + 0.2 * c.face); g.scale(s, s)
      for (const side of [-1, 1]) { g.save(); g.scale(side * open, 1); g.drawImage(wing[which], -1, -30, 40, 64); g.restore() }
      g.fillStyle = which ? "#57524a" : "#3a2114"; g.beginPath(); g.ellipse(0, 2, 2.1, 12, 0, 0, TAU); g.fill()
      g.strokeStyle = g.fillStyle; g.lineWidth = 1.1; g.lineCap = "round"
      g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(-3, -18, -8, -21); g.moveTo(0, -9); g.quadraticCurveTo(3, -18, 8, -21); g.stroke()
      g.restore()
    }
    const shed = (p: Plant, n: number) => {
      for (let i = 0; i < n; i++) bits.push({ x: p.x, y: p.y, vx: 0, vy: 0, a: rnd() * TAU, va: (rnd() - 0.5) * 8, s: HEAD[p.kind] * w * mix(0.42, 0.62, rnd()), life: mix(2, 3.4, rnd()), color: PETAL[p.kind], sway: rnd() * 9 })
    }

    return {
      room: [0.42, 0.14, 0.05],
      size(nw, nh, nd) {
        w = nw; h = nh; dpr = nd; k = clamp(w / 389, 0.85, 1.6)
        bits = []
        wind.size(w)
        paint()
        guests.length = 0
        for (const home of [[0.5, -0.2], [0.63, -0.185], [0.56, -0.225]]) guests.push({ x: home[0] * w, y: home[1] * w, vx: 0, vy: 0, flap: 1.4, seat: -1, until: 5 + rnd() * 4, home, face: 1 })
      },
      grow(nh) { h = nh },
      frame(g, dt, still) {
        age += dt
        wind.step(dt)
        const up = still ? 1 : smooth(0, 1.1, age)
        keep -= dt
        for (const [a, b, c] of lights) {
          const glow = (0.25 + 0.75 * Math.max(0, Math.sin(age * (0.5 + c) + c * 40))) * up * 0.5, x = (a + 0.02 * wave(age * 0.15 + c * 20, 2)) * w, y = -(0.05 + b * 0.31 + 0.012 * wave(age * 0.2 + a * 9, 3)) * w
          g.globalAlpha = glow * 0.35; g.fillStyle = "#e8c97c"; g.beginPath(); g.arc(x, y, (1.3 + c) * k, 0, TAU); g.fill()
          g.globalAlpha = glow; g.beginPath(); g.arc(x, y, 0.55 * k, 0, TAU); g.fill()
        }
        g.globalAlpha = 1

        for (const p of plants) {
          const to = p.sown < 0 ? 1 : planted(p.sown, keep > 0 ? Math.max(kept, words) : words)
          if (still) { p.grow = to; p.bend = 0; continue }
          if (age > p.delay) {
            const stiff = to ? 30 : 9
            p.speed += ((to - p.grow) * stiff - p.speed * 1.75 * Math.sqrt(stiff)) * dt
            p.grow = Math.max(0, p.grow + p.speed * dt)
          }
          // a stem is a spring rooted in the bed. Tall ones are softer and slower, and the wind pushes on the head
          wind.at(p.x || p.u * w, p.y || -p.tall * w)
          const pull = 3.4 / Math.max(0.03, p.tall)
          let flow = wind.x / w - p.swing * p.tall
          // brushed below the flower, the stem is pushed there, with less leverage nearer the root
          const reach = -wind.y1 / Math.max(1, -p.y)
          if (reach > 0 && reach < 1) flow += (wind.vx / w) * 3.4 * reach * (1 - Math.exp(-(((wind.y1 - p.y) / (0.062 * w)) ** 2))) * Math.exp(-(((mix(p.u * w, p.x, reach) - wind.x1) / (0.055 * w)) ** 2))
          const acc = -pull * p.bend * (1 + 1.6 * p.bend * p.bend) - 0.22 * Math.sqrt(pull) * p.swing + 13 * flow * Math.min(1, p.grow)
          p.swing += acc * dt
          p.bend += p.swing * dt
          // the head hangs on behind the stem
          p.nodv += (-90 * p.nod - 6 * p.nodv - 0.55 * acc) * dt
          p.nod = clamp(p.nod + p.nodv * dt, -0.6, 0.6)
          if (p.grow > 0.6 && bits.length < 220 && rnd() < smooth(0.4, 1, wind.gust(p.x)) * (p.kind === "daisy" ? 9 : 6) * dt) shed(p, 1)
        }
        for (const b of blades) {
          if (still) break
          wind.at(b.u * w, -b.tall * w)
          const flow = wind.x / w - b.swing * b.tall
          b.swing += (-95 * b.bend * (1 + b.bend * b.bend) - 3.4 * b.swing + 60 * flow) * dt
          b.bend += b.swing * dt
        }

        for (const b of blades) if (b.back) blade(g, b, up)
        for (const p of plants) stand(g, p)
        for (const b of blades) if (!b.back) blade(g, b, up * 0.8)
        vines.forEach((v, i) => vine(g, v, still ? 1 : smooth(0.4, 1.5, age), i))
        if (bush) { const room = w * 0.06; g.globalAlpha = still ? 1 : smooth(0, 0.6, age); g.drawImage(bush, 0, -room, w, room * 2); g.globalAlpha = 1 }

        if (!still && dt) visit(dt)
        g.globalAlpha = still ? 1 : smooth(0.8, 1.6, age)
        if (guests.length) { butterfly(g, guests[1], 0); butterfly(g, guests[2], 1); bee(g, guests[0]) }

        const parts = Math.max(1, Math.ceil(dt * 120))
        for (let i = bits.length - 1; i >= 0; i--) {
          const b = bits[i]
          b.life -= dt
          if (b.dust) {
            wind.at(b.x, b.y)
            const q = damp(dt, 0.14)
            b.vx += (wind.x - b.vx) * q; b.vy += (wind.y + 5 * k - b.vy) * q
            b.x += b.vx * dt; b.y += b.vy * dt
          } else for (let n = 0; n < parts; n++) {
            const d = dt / parts
            wind.at(b.x, b.y)
            b.va += wave(age * 2 + b.sway, 9) * 16 * d
            flutter(b, wind.x, wind.y, GRAVITY * k, 17, d)
            b.x += b.vx * d; b.y += b.vy * d
          }
          const gone = b.x > 0 && b.x < w ? 1 - smooth(-0.02 * w, 0.004 * w, b.y) : 1 - smooth(-0.02 * w, 0.04 * w, b.y)
          if (b.life <= 0 || gone <= 0 || b.x > w * 1.14 || b.x < -w * 0.14) { bits.splice(i, 1); continue }
          g.globalAlpha = smooth(0, 0.6, b.life) * gone * (1 - smooth(w * 1.04, w * 1.13, b.x)) * smooth(-0.14 * w, -0.04 * w, b.x) * smooth(-0.42 * w, -0.35 * w, b.y) * (b.dust ? 0.85 : 1)
          g.fillStyle = b.color
          g.save(); g.translate(b.x, b.y); g.rotate(b.a)
          g.beginPath(); g.ellipse(0, 0, b.s, b.dust ? b.s : b.s * mix(0.3, 0.62, Math.abs(Math.sin(b.a + b.sway))), 0, 0, TAU); g.fill(); g.restore()
        }
        g.globalAlpha = 1
      },
      // a keystroke taps the ground: what grows there shivers and lets go of some pollen
      key(x) {
        for (const b of blades) { const d = (b.u * w - x) / (15 * k); if (Math.abs(d) < 2) b.swing += (d < 0 ? -1 : 1) * 2 * Math.exp(-d * d) }
        for (const p of plants) { const d = (p.u * w - x) / (18 * k); if (Math.abs(d) < 2) p.swing += (d < 0 ? -1 : 1) * 0.6 * Math.exp(-d * d) }
        for (let i = 0; i < 3 && bits.length < 220; i++) bits.push({ dust: true, x: x + (rnd() - 0.5) * 16 * k, y: rim(x, w, RADIUS) - mix(0.012, 0.03, rnd()) * w, vx: (rnd() - 0.5) * 110 * k, vy: -mix(70, 190, rnd()) * k, a: 0, va: 0, s: mix(0.45, 0.95, rnd()) * k, life: mix(0.9, 1.9, rnd()), color: rnd() < 0.7 ? "#f3cf74" : "#fbeec2", sway: rnd() * 9 })
      },
      text(_, n) {
        // the newest flower gets the first visit
        if (n > words && n <= PLOTS.length) { const seat = BEDS.length + n - 1; call(0, seat, 6); if (n % 3 === 1) call(1, 1, 7); if (n % 3 === 2) call(2, 2, 7) }
        words = n
      },
      hand: wind.hand,
      // the written flowers stay up until the wind has been through them
      send() { wind.blow(); kept = words; keep = 1.7 },
    }
  }
  return createScene
})()

const oceanScene = (() => {
  /** Light web: 1 on the lines between scattered points, 0 inside the cells. Points repeat every `n` cells. */
  function web(x: number, y: number, px: Float32Array, py: Float32Array, n: number) {
    const cx = Math.floor(x), cy = Math.floor(y)
    let a = 9, b = 9
    for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
      const k = (((j % n) + n) % n) * n + (((i % n) + n) % n), dx = i + px[k] - x, dy = j + py[k] - y, d = dx * dx + dy * dy
      if (d < a) { b = a; a = d } else if (d < b) b = d
    }
    const e = Math.sqrt(b) - Math.sqrt(a)
    return e > 0.2 ? 0 : (1 - e / 0.2) ** 2
  }
  /** Ripples cross this many columns a second. */
  const RUN = 60, STEP = 1 / 240
  const SPAN = 144, GRID = 12, WEB = 196, STEPS = 130
  /** Where sunbeams meet the surface: place, width and strength. */
  const BEAMS = [[0.44, 0.05, 0.42], [0.5, 0.075, 0.95], [0.585, 0.035, 0.35], [0.665, 0.07, 0.75], [0.745, 0.085, 1], [0.83, 0.05, 0.4]]

  function createScene(): Scene {
    let w = 0, h = 0, k = 1, dpr = 1, age = 3, born = 0, left = 0, pour = -1, owed = 0, odd = false
    const air = weather()
    const rnd = seeded(41)
    const sea = new Float32Array(SPAN), rush = new Float32Array(SPAN), tide = new Float32Array(SPAN), tow = new Float32Array(SPAN)
    const px = new Float32Array(GRID * GRID), py = new Float32Array(GRID * GRID)
    const seeds = Array.from({ length: GRID * GRID }, () => [rnd(), rnd(), rnd() * TAU, mix(0.35, 0.8, rnd())])
    type Drop = { x: number; y: number; vx: number; vy: number; s: number; big?: boolean }
    type Fish = { x: number; y: number; a: number; v: number; s: number; beat: number; id: number; scare: number }
    let rings: number[][] = [], flashes: number[][] = [], drops: Drop[] = [], fish: Fish[] = []
    let deep: HTMLCanvasElement | null = null, beam: HTMLCanvasElement | null = null, shaft: HTMLCanvasElement | null = null
    let light: HTMLCanvasElement | null = null, pixels: ImageData | null = null, rows = 48

    const colOf = (x: number) => Math.round(clamp(x / w) * (SPAN - 1))
    const read = (y: Float32Array, x: number) => { const c = clamp(x / w) * (SPAN - 1), i = Math.min(SPAN - 2, Math.floor(c)); return mix(y[i], y[i + 1], c - i) }
    const lift = (x: number) => read(sea, x)
    /** The long wave alone. */
    const high = (x: number) => read(tide, x)
    const push = (x: number, by: number, reach: number) => {
      const c = colOf(x)
      for (let i = -12; i <= 12; i++) { const n = c + i; if (n >= 0 && n < SPAN) rush[n] += by * dent(i, reach) }
    }
    /** Height of the surface at x: `near` is 1 at the front edge of the band and 0 at its back edge. */
    const level = (x: number, near: number) => {
      const u = x / w, end = smooth(0.0, 0.1, Math.min(u, 1 - u)), band = w * 0.0235 * mix(0.12, 1, end) * smooth(0, 1.1, born)
      const own = (0.0034 * wave(u * 5.2 - age * 0.32 + near * 2.1, 1) + 0.0016 * wave(u * 14 + age * 0.55 + near * 5, 2)) * w
      const hill = Math.max(-0.008 * w, high(x)) * mix(0.75, 1, near)
      return rim(x, w, RADIUS) - band * (1 - near) - (own * mix(0.7, 1, near) + lift(x) * mix(0.35, 1, near) + hill) * end
    }
    /** Points along the box, closer together on the rounded corners. */
    const step = (i: number) => { const t = i / STEPS, s = t - 0.13 * Math.sin(TAU * t); return 1 + s * (w - 2) }
    const trace = (g: Ctx, near: number) => {
      for (let i = 0; i <= STEPS; i++) { const x = step(i); g.lineTo(x, level(x, near)) }
    }
    const spray = (x: number, n: number, vx: number, up: number) => {
      for (let i = 0; i < n && drops.length < 160; i++) drops.push({ x: x + (rnd() - 0.5) * 6 * k, y: level(x, 0.6), vx: vx + (rnd() - 0.5) * 44 * k, vy: -up * mix(0.4, 1, rnd()), s: mix(0.45, 1.15, rnd() ** 2) * k })
    }
    // A falling drop opens a hole in the water, and the hole closes as rings and a small crown.
    const land = (x: number) => {
      push(x, -105 * k, 3.2)
      if (!rings.length || rings[rings.length - 1][1] > 14 * k) rings.push([x, 1, 1])
      flashes.push([x / w, 0, 1])
      if (flashes.length > 5) flashes.shift()
      spray(x, 3, 0, 150 * k)
    }

    const bake = () => {
      deep = sprite(w, h, dpr, (g) => {
        g.beginPath(); g.roundRect(1, 1, w - 2, h - 2, RADIUS - 1); g.clip()
        const m = g.createLinearGradient(0, 0, 0, h)
        m.addColorStop(0, "#2b3f47"); m.addColorStop(0.22, "#223138"); m.addColorStop(0.6, "#181f25"); m.addColorStop(1, "#131519")
        g.fillStyle = m; g.fillRect(0, 0, w, h)
      })
      const ray = (rw: number, rh: number, rgb: string, stops: number[][]) => sprite(rw, rh, 1, (g) => {
        const m = g.createLinearGradient(0, 0, rw, 0)
        for (let i = 0; i <= 10; i++) { const t = i / 10; m.addColorStop(t, "rgba(" + rgb + "," + Math.sin(t * Math.PI) ** 2 + ")") }
        g.fillStyle = m; g.fillRect(0, 0, rw, rh)
        g.globalCompositeOperation = "destination-in"
        const f = g.createLinearGradient(0, 0, 0, rh)
        for (const [t, a] of stops) f.addColorStop(t, "rgba(0,0,0," + a + ")")
        g.fillStyle = f; g.fillRect(0, 0, rw, rh)
      })
      beam = ray(64, 256, "205,160,100", [[0, 0], [0.3, 0.12], [0.62, 0.4], [0.9, 0.85], [1, 1]])
      shaft = ray(64, 256, "120,176,186", [[0, 1], [0.3, 0.55], [0.7, 0.15], [1, 0]])
      rows = Math.max(24, Math.min(110, Math.round((WEB * h) / w)))
      light = sprite(WEB, rows, 1, () => {})
      pixels = light.getContext("2d")?.createImageData(WEB, rows) || null
    }
    // The moving net of light under the surface, worked out on a small grid and enlarged.
    const shimmer = () => {
      const g = light?.getContext("2d")
      if (!g || !pixels) return
      for (let i = 0; i < seeds.length; i++) { const s = seeds[i]; px[i] = 0.5 + 0.42 * Math.sin(age * s[3] + s[2]); py[i] = 0.5 + 0.42 * Math.cos(age * s[3] * 0.83 + s[2] * 1.7 + s[0] * 3) }
      const cell = 11.5 * WEB / 100, d = pixels.data
      for (let x = 0; x < WEB; x++) {
        const u = x / (WEB - 1), bend = lift(u * w) / k
        let sun = 0.16 + 0.1 * wave(u * 5 + age * 0.13, 7)
        for (const b of BEAMS) sun += 0.2 * b[2] * Math.exp(-(((u - b[0] + 0.01) / 0.085) ** 2))
        const hump = clamp(high(u * w) / (0.022 * w))
        sun += 1.4 * hump
        for (let y = 0; y < rows; y++) {
          let s = sun, near = 0
          for (const f of flashes) { const q = Math.hypot((u - f[0]) * 13, ((y / rows) * h) / (0.2 * w)) - f[1] * 1.6; near = Math.max(near, f[2] * Math.exp(-q * q * 1.5)) }
          s += near * 0.75
          if (hump > 0.02) s *= mix(1, smooth(0, 0.3, y / rows), hump)
          const depth = Math.exp((-y / rows) * h / (w * 0.13)), i = (y * WEB + x) * 4, a = x / cell, b = y / (cell * 0.8)
          // patches of the net come and go, and its lines bow
          s *= 0.35 + 1.1 * smooth(-0.35, 0.6, wave(a * 0.8 + b * 0.5 - age * 0.09, 21) + 0.7 * wave(b * 1.1 - a * 0.4 + age * 0.07, 22))
          const l = web(a + bend * 0.025 + 0.3 * Math.sin(b * 2.6 + age * 0.31) + 0.1 * Math.sin(b * 6.1 + a), b - age * 0.05 + bend * 0.02 + 0.26 * Math.sin(a * 2.3 - age * 0.27), px, py, GRID)
          const v = l * s * depth
          d[i] = 142; d[i + 1] = 200; d[i + 2] = 208; d[i + 3] = (150 * v) / (0.62 + v)
        }
      }
      g.putImageData(pixels, 0, 0)
    }

    const swim = (g: Ctx, f: Fish) => {
      const len = 12.4 * k * f.s, face = Math.cos(f.a), turn = (face < 0 ? -1 : 1) * clamp(Math.abs(face) * 2.4, 0.34, 1), n = 9
      g.save()
      g.translate(f.x, f.y - (high(f.x) * 0.5 + lift(f.x) * 0.25)); g.scale(turn, 1); g.rotate(Math.sin(f.a) * 0.42)
      const spine = (t: number) => Math.sin(f.beat - t * 3.1) * t * t * len * 0.09
      const wide = (t: number) => len * 0.125 * Math.sin(Math.PI * Math.min(1, t * 1.04) ** 0.62) ** 0.9 + len * 0.012
      const edge = (from: number, to: number) => {
        g.beginPath()
        for (let i = 0; i <= n; i++) { const t = i / n; g.lineTo(len * (0.5 - t * 0.8), spine(t) + wide(t) * from) }
        for (let i = n; i >= 0; i--) { const t = i / n; g.lineTo(len * (0.5 - t * 0.8), spine(t) + wide(t) * to) }
        g.closePath()
      }
      const tx = -len * 0.29, ty = spine(1), flick = Math.sin(f.beat - 3.6) * len * 0.07
      g.fillStyle = "#4f7f8a"
      g.beginPath(); g.moveTo(tx, ty); g.lineTo(-len * 0.52, ty - len * 0.15 + flick); g.lineTo(-len * 0.43, ty + flick * 0.6); g.lineTo(-len * 0.52, ty + len * 0.14 + flick); g.closePath(); g.fill()
      g.beginPath(); g.moveTo(len * 0.08, -len * 0.1); g.lineTo(-len * 0.1, -len * 0.19); g.lineTo(-len * 0.13, -len * 0.07); g.closePath(); g.fill()
      g.fillStyle = "#41707c"; edge(-1, 1); g.fill()
      g.fillStyle = "#86b6bb"; edge(0.05, 0.96); g.fill()
      g.fillStyle = "#e4f7f5"; edge(-0.34, 0.12); g.fill()
      g.fillStyle = "#0c1216"; g.beginPath(); g.arc(len * 0.385, -len * 0.012, len * 0.024, 0, TAU); g.fill()
      g.restore()
    }
    const school = (dt: number) => {
      // they keep to the open water between the buttons, below the text
      const x0 = Math.max(w * 0.16, 78), x1 = Math.min(w * 0.76, w - 136), y0 = h - 50, y1 = h - 14
      for (const f of fish) {
        f.scare *= Math.exp(-dt / 0.7)
        let ax = Math.cos(f.a) * 0.9 + 0.8 * wave(age * 0.23 + f.id * 11, 3), ay = 0.45 * wave(age * 0.4 + f.id * 7, 5)
        for (const o of fish) {
          if (o === f) continue
          const dx = f.x - o.x, dy = f.y - o.y, d = Math.hypot(dx, dy) / (24 * k)
          if (d < 1 && d > 0) { ax += (dx / d / (24 * k)) * (1 - d) * 1.6; ay += (dy / d / (24 * k)) * (1 - d) * 2.4 }
          else if (d < 6) { ax -= (dx / w) * 0.9; ay -= (dy / h) * 0.3 }
        }
        ax += 3.2 * smooth(x0 + 0.05 * w, x0 - 0.03 * w, f.x) - 3.2 * smooth(x1 - 0.05 * w, x1 + 0.03 * w, f.x)
        ay += 2 * smooth(y0 + 9, y0 - 3, f.y) - 2 * smooth(y1 - 9, y1 + 3, f.y)
        const want = Math.atan2(ay * 0.55, ax), turn = Math.atan2(Math.sin(want - f.a), Math.cos(want - f.a))
        f.a += turn * damp(dt, 0.42 / (1 + f.scare * 2))
        f.v += ((15 + 8 * wave(age * 0.5 + f.id * 5, 8)) * k * (1 + f.scare * 5.5) - f.v) * damp(dt, 0.25)
        f.x += Math.cos(f.a) * f.v * dt; f.y += Math.sin(f.a) * f.v * dt * 0.5
        f.y = clamp(f.y, h - 58, h - 9)
        f.x = clamp(f.x, w * 0.05, w * 0.95)
        f.beat += dt * (5 + f.v * 0.11 / k * 1.8)
      }
    }

    return {
      room: [0.52, 0.16, 0.05],
      size(nw, nh, nd) {
        w = nw; h = nh; dpr = nd; k = clamp(w / 389, 0.85, 1.6)
        sea.fill(0); rush.fill(0); tide.fill(0); tow.fill(0); pour = -1
        air.size(w)
        rings = []; flashes = []; drops = []
        fish = [[0.4, 24, 1], [0.462, 36, 0.92], [0.6, 26, 1.08], [0.655, 40, 0.98]].map(([u, up, s], i) => ({ x: u * w, y: h - up, a: i === 0 ? -0.15 : 0.05, v: 14 * k, s, beat: i * 1.9, id: i, scare: 0 }))
        bake()
      },
      grow(nh) { for (const f of fish) f.y += nh - h; h = nh; bake() },
      frame(g, dt, still) {
        age += dt; born = still ? 9 : born + dt
        const come = smooth(0.1, 1.3, born), warm = smooth(0.5, 1.9, born)
        air.step(dt)
        left += dt
        while (left > STEP) {
          left -= STEP
          // sending lifts the water at the left wall once; the rest is the wave finding its own way across and back
          if (pour >= 0) { pour += STEP; tide[0] = w * 0.034 * Math.sin((Math.PI * Math.min(pour, 0.42)) / 0.42) ** 2; if (pour >= 0.42) pour = -1 }
          ripple(tide, tow, 150, 6, 0.9, STEP)
          for (let i = SPAN - 16; i < SPAN; i++) tow[i] *= 1 - 7 * STEP
          ripple(sea, rush, RUN, 14, 1, STEP)
        }
        let peak = 0
        for (let i = 1; i < SPAN; i++) if (tide[i] > tide[peak]) peak = i
        if (tide[peak] > w * 0.02 && peak > 8 && peak < SPAN - 10 && !still) {
          owed += dt * 70
          for (; owed > 1; owed--) spray(((peak + 3) / SPAN) * w, 1, 0.45 * w, 190 * k)
        }
        for (const f of fish) if (Math.abs(high(f.x)) > w * 0.012) f.scare = Math.max(f.scare, 0.7)
        // the pointer drags the surface along: water piles up ahead of it and dips behind
        const quick = Math.abs(air.vx) + Math.abs(air.vy)
        if (dt && !still && air.x1 > 0 && air.x1 < w && quick > 0.04 * w) {
          const s = rim(air.x1, w, RADIUS), y0 = Math.min(air.y0, air.y1), y1 = Math.max(air.y0, air.y1)
          if (y0 < s + 9 * k && y1 > s - 20 * k) {
            const dir = clamp(air.vx / (0.4 * w), -1, 1), c = colOf(air.x1), by = 3600 * k * Math.min(1, quick / w) * dt
            for (let i = -9; i <= 9; i++) if (c + i >= 0 && c + i < SPAN) rush[c + i] += by * ((i / 3) * dir * 1.4 - 0.6 * dent(i, 3.2)) * Math.exp(-((i / 3.4) ** 2))
            owed += dt * 26 * smooth(0.6 * w, 1.5 * w, quick)
            for (; owed > 1; owed--) spray(air.x1 + dir * 6 * k, 1, air.vx * 0.3, 210 * k)
          }
        }

        // sunbeams in the air
        g.globalCompositeOperation = "lighter"
        if (beam) for (let i = 0; i < BEAMS.length; i++) {
          const [u, wide, a] = BEAMS[i], up = w * 0.5, bw = wide * w * 2.1
          g.save()
          g.globalAlpha = a * 0.54 * warm * (0.82 + 0.18 * wave(age * 0.35 + i * 9, 4))
          g.transform(1, 0, -0.42, 1, u * w, 0)
          g.drawImage(beam, -bw / 2, -up, bw, up + 2)
          g.restore()
        }
        g.globalCompositeOperation = "source-over"

        // water in the box
        g.globalAlpha = come
        if (deep) g.drawImage(deep, 0, 0, w, h)
        g.save()
        g.beginPath(); g.roundRect(1, 1, w - 2, h - 2, RADIUS - 1); g.clip()
        g.globalCompositeOperation = "lighter"
        if (shaft) for (let i = 0; i < BEAMS.length; i++) {
          const [u, wide, a] = BEAMS[i], bw = wide * w * 1.5
          g.save()
          g.globalAlpha = a * 0.2 * warm * (0.75 + 0.25 * wave(age * 0.42 + i * 5, 6))
          g.transform(1, 0, -0.3, 1, u * w, 0)
          g.drawImage(shaft, -bw / 2, 0, bw, Math.min(h, w * 0.23))
          g.restore()
        }
        odd = !odd
        if (odd || still || dt === 0) shimmer()
        g.globalAlpha = come * 0.62
        if (light) g.drawImage(light, 0, 0, w, h)
        g.globalCompositeOperation = "source-over"
        g.globalAlpha = warm
        if (!still) school(dt)
        for (const f of fish) swim(g, f)
        g.restore()

        // the surface: a band seen at a low angle, from its far edge to the bright near edge
        g.globalAlpha = come
        const fill = g.createLinearGradient(0, -w * 0.026, 0, 3 * k)
        fill.addColorStop(0, "#2f4f5a"); fill.addColorStop(0.55, "#3b6370"); fill.addColorStop(1, "#2d444d")
        g.beginPath(); trace(g, 1)
        for (let i = STEPS; i >= 0; i--) g.lineTo(step(i), rim(step(i), w, RADIUS) + 2)
        g.closePath()
        g.fillStyle = "#2b3f47"; g.fill()
        g.beginPath(); trace(g, 0)
        for (let i = STEPS; i >= 0; i--) { const x = step(i); g.lineTo(x, level(x, 1)) }
        g.closePath()
        g.fillStyle = fill; g.fill()
        g.save(); g.clip()
        const gold = g.createLinearGradient(0, 0, w, 0), pale = g.createLinearGradient(0, 0, w, 0)
        for (let i = 0; i <= 40; i++) {
          const u = i / 40
          let a = 0
          for (const b of BEAMS) a += b[2] * Math.exp(-(((u - b[0]) / (b[1] * 0.75)) ** 2))
          a = clamp(a * (0.86 + 0.14 * wave(u * 9 + age * 0.6, 11))) * warm
          gold.addColorStop(u, "rgba(226,190,128," + a * 0.62 + ")")
          pale.addColorStop(u, "rgba(255,240,205," + a * 0.9 + ")")
        }
        g.fillStyle = gold; g.fillRect(0, -w * 0.1, w, w * 0.14)
        g.lineJoin = "round"
        for (let i = 1; i < 9; i++) {
          const near = (i / 9) ** 1.35
          g.beginPath(); trace(g, clamp(near + 0.05 * wave(age * 0.3 + i * 3, 5)))
          g.lineWidth = mix(0.45, 0.8, near) * k
          g.strokeStyle = i % 3 === 1 ? "rgba(20,42,50,.5)" : "rgba(150,204,214," + mix(0.22, 0.5, near) + ")"; g.stroke()
          if (i % 3 !== 1) { g.strokeStyle = pale; g.lineWidth *= 0.8; g.stroke() }
        }
        // rings where characters land
        for (const r of rings) {
          r[1] += dt * (RUN / SPAN) * w; r[2] -= dt / 0.9
          const y = level(r[0], 0.5)
          for (let j = 0; j < 3; j++) {
            const q = r[1] - j * 6.5 * k
            if (q <= 1 || r[2] <= 0) continue
            g.strokeStyle = "rgba(214,243,248," + clamp(r[2]) ** 1.4 * mix(0.6, 0.2, j / 2) + ")"; g.lineWidth = 0.8 * k
            g.beginPath(); g.ellipse(r[0], y, q, Math.min(w * 0.011, q * 0.24), 0, 0, TAU); g.stroke()
          }
        }
        rings = rings.filter((r) => r[2] > 0)
        g.restore()
        g.beginPath(); trace(g, 0)
        g.strokeStyle = "rgba(148,198,208,.55)"; g.lineWidth = 0.55 * k; g.stroke()
        g.beginPath(); trace(g, 1)
        g.strokeStyle = "rgba(20,36,42,.55)"; g.lineWidth = 2.4 * k; g.stroke()
        g.strokeStyle = "#a9dbe4"; g.lineWidth = 1.05 * k; g.stroke()
        g.strokeStyle = pale; g.stroke()

        for (const f of flashes) { f[1] += dt; f[2] -= dt / 1.1 }
        flashes = flashes.filter((f) => f[2] > 0)
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i]
          d.vy += GRAVITY * k * dt; d.x += d.vx * dt; d.y += d.vy * dt
          if ((d.vy > 0 && d.x > 0 && d.x < w && d.y > level(d.x, 0.6)) || d.y > h * 0.4) { if (d.x > 0 && d.x < w) { if (d.big) land(d.x); else push(d.x, -26 * d.s, 1.4) } drops.splice(i, 1); continue }
          g.globalAlpha = (d.x < 0 || d.x > w ? 1 - smooth(0, h * 0.4, d.y) : 1) * 0.95
          g.fillStyle = "#cdeef3"
          g.beginPath(); g.ellipse(d.x, d.y, d.s * 0.85, d.s * (1 + Math.min(1, Math.abs(d.vy) / (160 * k))), Math.atan2(-d.vx, d.vy), 0, TAU); g.fill()
        }
        g.globalAlpha = 1
      },
      // each character is a drop that falls the last few px and lands
      key(x) { drops.push({ x: x + (rnd() - 0.5) * 3 * k, y: level(x, 0.6) - 30 * k, vx: 0, vy: 140 * k, s: 1.5 * k, big: true }) },
      text() {},
      hand: air.hand,
      send() { pour = 0 },
    }
  }
  return createScene
})()

const autumnScene = (() => {
  /** One heap between a and b, highest at `top`, in layers of leaves. */
  const heap = (u: number, a: number, top: number, b: number, layers: number) =>
    u <= a || u >= b ? 0 : layers * Math.pow(Math.sin((u < top ? (u - a) / (top - a) : (b - u) / (b - top)) * Math.PI / 2), 0.8)
  /** How many leaves lie at u, 0 to 1 along the box, before anyone disturbs them. */
  function pile(u: number) {
    const strays = (u > 0.036 && u < 0.066) || (u > 0.31 && u < 0.33) || (u > 0.345 && u < 0.36) || (u > 0.38 && u < 0.4) ? 1.4 : 0
    const layers = Math.max(heap(u, 0.115, 0.2, 0.275, 4.6), heap(u, 0.42, 0.69, 0.965, 9.4), strays)
    return Math.max(0, Math.round(layers * (1 + 0.2 * wave(u * 26, 4))))
  }
  /** A leaf that lands on a peak slides to the lower neighbour, so heaps keep a slope. */
  function settle(counts: number[], i: number) {
    for (let n = 0; n < 12; n++) {
      const l = i > 0 ? counts[i - 1] : 99, r = i < counts.length - 1 ? counts[i + 1] : 99
      if (counts[i] - Math.min(l, r) < 2) return i
      i += l < r ? -1 : 1
    }
    return i
  }
  const COLS = 84
  /** Lit half, shaded half and vein of each leaf colour. The first ones are the most common. */
  const TINTS = [
    ["#f0713a", "#c8432a", "#ffc08a"], ["#e5532f", "#ab3024", "#ff9f78"], ["#f28a45", "#cf5a2b", "#ffd2a0"], ["#e9b04a", "#bb7a2a", "#ffe6a6"],
    ["#d9442f", "#952a24", "#f79a7c"], ["#9a4540", "#662c30", "#cf8a78"], ["#f3c765", "#c98f35", "#fff0bd"], ["#7d3838", "#53262b", "#b77468"],
  ]
  const PICK = [0, 0, 0, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 7]

  function createScene(): Scene {
    let w = 0, h = 0, k = 1, dpr = 1, age = 0, big = 16, step = 3, full = 0
    let amount = 0, blew = false, refill = 0, owed = 0, wait = 0, tidy = 0
    const wind = weather()
    const rnd = seeded(29)
    type Leaf = { x: number; y: number; tx: number; vx: number; vy: number; a: number; va: number; spin: number; bed: number; fore: number; lie: number; s: number; tint: number; col: number; nudge: number; lag: number; sway: number; show: number; hold: number; gone: boolean }
    /** Lying leaves, lowest first, then the ones in the air. */
    let down: Leaf[] = [], air: Leaf[] = []
    let counts = Array.from({ length: COLS }, () => 0)
    let sprites: HTMLCanvasElement[] = []
    let haze: HTMLCanvasElement | null = null
    const dust = Array.from({ length: 16 }, () => [rnd(), rnd(), rnd()])

    const top = () => -w * 0.5
    const colOf = (x: number) => Math.round(clamp(x / w) * (COLS - 1))
    const want = (i: number) => pile((i + 0.5) / COLS)
    const floor = (x: number) => rim(clamp(x, 0, w), w, RADIUS)
    const make = (x: number, y: number): Leaf => ({
      x, y, tx: x, vx: 0, vy: 0, a: (rnd() - 0.5) * 1.6, va: (rnd() - 0.5) * 4, spin: rnd() * TAU, bed: 0, fore: 0.6,
      lie: mix(0.7, 1, rnd()), s: mix(0.8, 1.14, rnd()), tint: PICK[Math.floor(rnd() * PICK.length)], col: 0, nudge: rnd(), lag: 0, sway: rnd() * 40, show: 0, hold: mix(10, 15, rnd()), gone: false,
    })
    const rest = (l: Leaf, level: number) => floor(l.x) + (level ? mix(-1.4, 1.4, l.nudge) : mix(-3.4, 2.6, l.nudge)) * k - level * step - big * 0.1
    /** How the heap slopes at column c, as an angle. */
    const slope = (c: number) => Math.atan2((counts[Math.max(0, c - 2)] - counts[Math.min(COLS - 1, c + 2)]) * step, (4 * w) / COLS)
    const lay = (l: Leaf) => {
      const from = colOf(l.x), c = settle(counts, from)
      l.tx = c === from ? l.x : ((c + rnd()) / COLS) * w
      l.col = c
      // flat side down, whichever way up it landed
      l.bed = Math.round(l.a / Math.PI) * Math.PI + slope(c) * 0.7 + (l.nudge - 0.5) * 0.7
      l.va = 0; l.vy = Math.max(0, l.vy)
      counts[c]++
      down.push(l)
    }
    const lift = (i: number, vx: number, vy: number) => {
      const l = down[i]
      down.splice(i, 1)
      counts[l.col]--
      l.vx = vx; l.vy = vy; l.va = (rnd() - 0.5) * 12; l.lag = 0; l.show = 1; l.gone = false
      air.push(l)
      return l
    }
    // Fresh leaves head for wherever the heaps are thinnest.
    const thin = () => {
      const due = Array.from({ length: COLS }, () => 0)
      for (const l of air) due[colOf(l.x)]++
      let best = 0, gap = -99
      for (let n = refill ? 6 : 0; n < 9; n++) { const i = Math.floor(rnd() * COLS), d = want(i) - counts[i] - due[i] + rnd() * 0.5; if (d > gap) { gap = d; best = i } }
      return ((best + rnd()) / COLS) * w
    }
    const drop = (x: number, y: number) => { const l = make(x, y); l.vy = 40 * k; air.push(l); return l }
    // The heap swallows its lowest leaf where it is deepest, so it never grows without end.
    const swallow = () => {
      let best = -1, gap = 0.5
      for (let i = 0; i < COLS; i++) { const d = counts[i] - want(i); if (counts[i] > 2 && d > gap) { gap = d; best = i } }
      const l = down.find((o) => o.col === best && !o.gone)
      if (best >= 0 && l) l.gone = true
    }

    const maple = (tint: string[]) => sprite(40, 40, big / 30 * dpr * 1.2, (g) => {
      g.translate(20, 21)
      const at = (a: number, r: number) => [Math.sin(a) * r * 17, -Math.cos(a) * r * 17]
      const lobes = [[-1.95, 0.66], [1.95, 0.66], [-0.98, 0.94], [0.98, 0.94], [0, 1.06]]
      const half = (a: number, r: number, side: number) => {
        const pts = [at(a, r), at(a + side * 0.15, r * 0.66), at(a + side * 0.31, r * 0.67), at(a + side * 0.36, r * 0.42), at(a + side * 0.5, r * 0.34)]
        g.beginPath(); g.moveTo(0, 2)
        for (const p of pts) g.lineTo(p[0], p[1])
        g.closePath()
      }
      g.lineCap = "round"; g.lineJoin = "round"
      g.strokeStyle = tint[1]; g.lineWidth = 1.7
      g.beginPath(); g.moveTo(0, 1); g.quadraticCurveTo(1, 10, 4, 16); g.stroke()
      // a dark seat under the leaf keeps the heap readable
      g.shadowColor = "rgba(20,6,2,.75)"; g.shadowBlur = 3 * dpr
      g.fillStyle = tint[1]
      for (const [a, r] of lobes) for (const s of [-1, 1]) { half(a, r, s); g.fill() }
      g.shadowColor = "transparent"
      for (const [a, r] of lobes) for (const s of [-1, 1]) {
        half(a, r, s)
        g.fillStyle = s < 0 ? tint[0] : tint[1]; g.fill()
        g.strokeStyle = s < 0 ? tint[0] : tint[1]; g.lineWidth = 0.7; g.stroke()
      }
      g.strokeStyle = tint[2]
      for (const [a, r] of lobes) { const p = at(a, r * 0.8); g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, 2); g.lineTo(p[0], p[1]); g.stroke() }
    })
    // Amber smoke in the corners, summed on a small grid and enlarged, so it stays free of banding.
    const smoke = () => {
      const r2 = seeded(5), cols = 72, rows = Math.max(12, Math.round((cols * h) / w))
      const spots = [[0.02, 0.4, 0.2, 0.09], [0.98, 0.3, 0.22, 0.12], [0.84, 0.05, 0.24, 0.08], [0.1, 1, 0.24, 0.05], [0.9, 1, 0.2, 0.06]]
      for (let i = 0; i < 26; i++) spots.push([r2() < 0.35 ? r2() * 0.2 : 1 - r2() * 0.3, r2(), mix(0.03, 0.1, r2()), mix(0.012, 0.04, r2())])
      const small = sprite(cols, rows, 1, (g) => {
        const im = g.createImageData(cols, rows)
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
          let a = 0
          for (const [u, v, r, k2] of spots) a += k2 * (1 - smooth(0, 1, Math.hypot((x + 0.5) / cols - u, (((y + 0.5) / rows - v) * h) / w) / r))
          const i = (y * cols + x) * 4
          im.data[i] = mix(24, 190, a); im.data[i + 1] = mix(24, 100, a); im.data[i + 2] = mix(24, 52, a); im.data[i + 3] = 255
        }
        g.putImageData(im, 0, 0)
      })
      haze = sprite(w, h, dpr, (g) => {
        g.beginPath(); g.roundRect(1, 1, w - 2, h - 2, RADIUS - 1); g.clip()
        g.imageSmoothingQuality = "high"
        g.drawImage(small, 0, 0, w, h)
      })
    }
    const show = (g: Ctx, l: Leaf, a: number) => {
      if (a < 0.01) return
      g.globalAlpha = Math.min(1, a)
      const s = big * l.s * 1.2
      g.save()
      g.translate(l.x, l.y); g.rotate(l.a); g.scale(1, l.fore); g.rotate(l.spin)
      g.drawImage(sprites[l.tint], -s / 2, -s / 2, s, s)
      g.restore()
    }

    return {
      room: [0.52, 0.16, 0.06],
      size(nw, nh, nd) {
        w = nw; h = nh; dpr = nd; k = clamp(w / 389, 0.85, 1.6)
        big = Math.max(15, w * 0.0335); step = w * 0.0053
        sprites = TINTS.map(maple)
        smoke()
        down = []; air = []; blew = false; refill = 0; age = 0
        wind.size(w)
        counts = Array.from({ length: COLS }, () => 0)
        for (let level = 0; level < 14; level++) {
          for (let i = 0; i < COLS; i++) {
            if (want(i) <= level) continue
            const l = make(((i + rnd()) / COLS) * w, 0)
            l.col = i; l.a = l.bed = (rnd() - 0.5) * 0.8; l.fore = l.lie; l.y = rest(l, level) - mix(26, 90, rnd()) * k; l.lag = rnd() * 0.45 + level * 0.05
            counts[i]++
            down.push(l)
          }
        }
        full = down.length
        for (let i = 0; i < 5; i++) { const l = drop((0.12 + i * 0.19 + rnd() * 0.08) * w, mix(-0.42, -0.1, rnd()) * w); l.show = 1 }
      },
      grow(nh) { h = nh; smoke() },
      frame(g, dt, still) {
        age += dt
        wind.step(dt)
        if (haze) { g.globalAlpha = 1; g.drawImage(haze, 0, 0, w, h) }
        for (const [a, b, c] of dust) {
          g.globalAlpha = (0.1 + 0.25 * c) * (0.6 + 0.4 * Math.sin(age * 0.7 + c * 30)) * (still ? 1 : smooth(0.4, 1.6, age))
          g.fillStyle = c > 0.7 ? "#e0a566" : "#8d8378"
          g.beginPath(); g.arc((a + 0.015 * wave(age * 0.12 + c * 9, 3)) * w, -(0.05 + b * 0.38) * w, mix(0.5, 1.1, c) * k * 0.7, 0, TAU); g.fill()
        }

        if (wind.blowing && blew) {
          // each heap comes apart from the top: a leaf goes once the wind beats its grip
          const tops = Array.from({ length: COLS }, () => 0)
          for (let i = down.length - 1; i >= 0; i--) {
            const l = down[i], pull = wind.gust(l.x), buried = tops[l.col]++
            if (buried > 2 || pull < 0.25 + l.nudge * 0.3 || rnd() > pull * 19 * dt) continue
            wind.at(l.x, l.y)
            lift(i, wind.x * mix(0.05, 0.25, rnd()), -mix(90, 420, rnd()) * k)
          }
        } else if (blew) { blew = false; refill = 0.01; owed = 0 }
        wait -= dt
        const total = down.length + air.length
        if (refill > 0) {
          refill += dt
          owed += dt * 150 * smooth(0, 0.8, refill)
          for (; owed >= 1 && down.length + air.length < full; owed--) drop(clamp(thin() + (rnd() - 0.5) * 0.05 * w, 0.03 * w, 0.97 * w), top() * mix(0.9, 1.1, rnd()))
          owed = Math.min(owed, 1)
          if (total >= full - 4) refill = 0
        } else if (wait < 0 && !wind.blowing && !still) {
          wait = mix(0.7, 1.7, rnd())
          drop(thin(), top())
        }
        tidy -= dt
        if (tidy < 0 && !refill && !wind.blowing) { tidy = amount > 0 ? 0.5 : 0.12; if (total > full + (amount > 0 ? 90 : 6)) swallow() }

        // the pointer's wake picks up the leaves it passes over
        const quick = Math.hypot(wind.vx, wind.vy)
        if (quick > 0.12 * w && !still) for (let i = down.length - 1; i >= 0; i--) {
          const l = down[i], run = wind.x1 - wind.x0, q = run ? clamp((l.x - wind.x0) / run) : 0
          const d = Math.hypot(l.x - mix(wind.x0, wind.x1, q), l.y - mix(wind.y0, wind.y1, q)) / (15 * k)
          if (d < 1 && rnd() < (1 - d * d) * (quick / w) * 22 * dt) lift(i, wind.vx * mix(0.15, 0.5, rnd()), Math.min(0, wind.vy * 0.3) - mix(170, 400, rnd()) * k)
        }

        const seen = Array.from({ length: COLS }, () => 0)
        for (let i = down.length - 1; i >= 0; i--) if (down[i].gone && down[i].show < 0.02) { counts[down[i].col]--; down.splice(i, 1) }
        for (const l of down) {
          const y = rest(l, seen[l.col]++)
          l.lag -= dt
          if (still) { l.y = y; l.show = 1; l.a = l.bed; l.fore = l.lie }
          else if (l.lag <= 0) {
            // it drops onto whatever is under it, slides a little and turns flat
            l.x += (l.tx - l.x) * damp(dt, 0.13)
            if (l.y < y) { l.vy = Math.min(l.vy + GRAVITY * k * dt, 150 * k); l.y = Math.min(y, l.y + l.vy * dt) } else { l.vy = 0; l.y += (y - l.y) * damp(dt, 0.08) }
            l.show += ((l.gone ? 0 : 1) - l.show) * damp(dt, l.gone ? 0.3 : 0.12)
            l.a += (l.bed - l.a) * damp(dt, 0.09)
            l.fore += (l.lie - l.fore) * damp(dt, 0.13)
          }
          show(g, l, l.show)
        }
        const parts = Math.max(1, Math.ceil(dt * 120))
        for (let i = air.length - 1; i >= 0; i--) {
          const l = air[i]
          for (let n = 0; n < parts; n++) {
            const d = dt / parts
            wind.at(l.x, l.y)
            l.va += wave(age * 1.7 + l.sway + n * 0.01, 9) * 16 * d
            flutter(l, wind.x, wind.y, GRAVITY * k, l.hold, d)
            l.x += l.vx * d; l.y += l.vy * d
          }
          l.spin += l.va * 0.22 * dt
          l.fore += (mix(0.42, 0.9, Math.abs(Math.sin(l.a * 0.9 + l.sway))) - l.fore) * damp(dt, 0.18)
          l.show += (1 - l.show) * damp(dt, 0.25)
          const over = l.x > w * 0.022 && l.x < w * 0.978, c = colOf(l.x)
          if (!still && over && wind.gust(l.x) < 0.3 && l.vy > 0 && l.y > floor(l.x) - counts[c] * step - big * 0.25 && l.y < floor(l.x) + big) {
            air.splice(i, 1); lay(l); show(g, l, l.show)
            continue
          }
          if (over && l.y > floor(l.x) - big * 0.2) { l.y = floor(l.x) - big * 0.2; l.vy = -Math.abs(l.vy) * 0.3 }
          const edge = smooth(-0.15 * w, -0.07 * w, l.x) * (1 - smooth(w * 1.06, w * 1.145, l.x)) * smooth(top(), top() * 0.86, l.y) * (over ? 1 : 1 - smooth(0, w * 0.045, l.y))
          if (l.x < -0.15 * w || l.x > 1.15 * w || l.y > w * 0.05) { air.splice(i, 1); continue }
          show(g, l, l.show * edge)
        }
        g.globalAlpha = 1
      },
      // a keystroke taps the box: the nearest leaves hop, and one more comes down from the tree
      key(x) {
        let n = 2
        for (let i = down.length - 1; i >= 0 && n; i--) if (Math.abs(down[i].x - x) < 12 * k) { lift(i, (rnd() - 0.5) * 150 * k, -mix(230, 380, rnd()) * k); n-- }
        drop(x + (rnd() - 0.5) * 0.16 * w, top() * mix(0.7, 0.95, rnd()))
      },
      text(a) { amount = a },
      hand: wind.hand,
      send() { wind.blow(); blew = true; refill = 0 },
    }
  }
  return createScene
})()

const SCENES: { [k in NatureScene]: () => Scene } = { snow: snowScene, garden: gardenScene, ocean: oceanScene, autumn: autumnScene }

const CSS = `
.nac-root{position:relative;box-sizing:border-box;width:100%;overflow:hidden;isolation:isolate;container-type:size;background:var(--nac-ground);color:#f5f5f5;color-scheme:dark;font-family:"Google Sans","Geist","Inter",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;line-height:1.5;-webkit-font-smoothing:antialiased;transition:background-color .6s ease}
.nac-root *{box-sizing:border-box}
.nac-page{--nac-col:min(100cqi - 32px,640px);display:flex;flex-direction:column;align-items:center;height:100%;padding:0 16px 24px}
.nac-top{position:relative;z-index:3;flex:none;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;width:100%;padding:16px 0 8px}
.nac-modes{grid-column:2;position:relative;display:flex;gap:4px;padding:4px;border-radius:30px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}
.nac-thumb{position:absolute;top:4px;left:4px;width:52px;height:44px;border-radius:22px;background:var(--nac-accent);transition:translate .5s cubic-bezier(.3,.75,.2,1),background-color .5s ease}
.nac-mode{position:relative;display:grid;place-items:center;width:52px;height:44px;margin:0;padding:0;border:0;border-radius:22px;background:none;color:#a9a9a9;cursor:pointer;transition:color .3s ease}
.nac-mode[aria-checked=true]{color:#14161a}
.nac-mode svg{width:23px;height:23px}
.nac-new{justify-self:start;display:inline-flex;align-items:center;gap:8px;height:44px;margin:0;padding:0 14px 0 10px;border:0;border-radius:22px;background:none;color:#c4c4c4;font:inherit;font-size:15px;cursor:pointer;transition:opacity .3s ease,color .2s ease,background-color .2s ease}
.nac-new svg{width:22px;height:22px}
.nac-new[disabled]{opacity:0;cursor:default}
.nac-talk{position:relative;z-index:2;flex:1 1 0;min-height:0;display:flex;flex-direction:column;width:var(--nac-col);margin-bottom:calc(var(--nac-col) * .205)}
.nac-hello{margin:auto 0 0;font-size:clamp(25px,5.4cqi,40px);font-weight:500;line-height:1.15;letter-spacing:-.02em;text-align:center;text-wrap:balance;transition:opacity .22s ease,translate .5s cubic-bezier(.25,.8,.3,1)}
.nac-hello.nac-off{opacity:0;translate:0 8px}
.nac-list{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:22px;margin:0;padding:20px 2px 16px;list-style:none;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;mask-image:linear-gradient(transparent,#000 24px,#000 calc(100% - 18px),transparent)}
.nac-list::-webkit-scrollbar{display:none}
.nac-list:focus-visible{outline:2px solid #fff;outline-offset:4px;border-radius:8px}
.nac-list>:first-child{margin-top:auto}
.nac-msg{flex:none;max-width:100%;font-size:16px;line-height:25px;overflow-wrap:anywhere;animation:nac-in .5s cubic-bezier(.22,.8,.3,1) both}
.nac-msg p{margin:0;white-space:pre-wrap}
.nac-me{align-self:flex-end;max-width:82%;padding:11px 18px;border-radius:22px 22px 6px 22px;background:color-mix(in srgb,var(--nac-tint) 20%,#17181a)}
.nac-me small{display:block;margin-top:4px;color:#c9c9c9;font-size:13px}
.nac-copy{display:inline-flex;align-items:center;gap:6px;height:32px;margin:6px 0 0 -8px;padding:0 8px;border:0;border-radius:8px;background:none;color:#a3a3a3;font:inherit;font-size:13px;cursor:pointer;transition:color .2s ease}
.nac-copy svg{width:16px;height:16px}
.nac-wait{display:flex;gap:6px;height:25px;align-items:center}
.nac-wait i{width:7px;height:7px;border-radius:50%;background:var(--nac-accent);animation:nac-wait 1.2s ease-in-out infinite}
.nac-wait i:nth-child(2){animation-delay:.15s}
.nac-wait i:nth-child(3){animation-delay:.3s}
.nac-box{position:relative;z-index:1;flex:none;width:var(--nac-col);border-radius:30px;background:var(--nac-panel);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);transition:box-shadow .35s ease,background-color .5s ease}
.nac-box:focus-within{box-shadow:inset 0 0 0 1px rgba(255,255,255,.36)}
.nac-scene{position:absolute;max-width:none;pointer-events:none;opacity:1;transition:opacity .24s ease,mask-position .9s ease;mask-image:linear-gradient(transparent 11%,#000 23%);mask-size:100% 200%;mask-position:0 100%}
.nac-scene[data-scene=garden]{mask-image:linear-gradient(transparent 5%,#000 15%)}
.nac-chatting .nac-scene{mask-position:0 0}
.nac-scene.nac-off{opacity:0}
.nac-text{position:relative;display:grid;max-height:min(196px,30cqb);margin:0 26px;padding:24px 0 8px;overflow-y:auto;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.25) transparent}
.nac-mirror,.nac-field{grid-area:1/1;width:100%;min-width:0;margin:0;padding:0;border:0;font:inherit;font-size:18px;line-height:28px;letter-spacing:0;text-align:left;white-space:pre-wrap;overflow-wrap:anywhere}
.nac-mirror{min-height:28px;color:transparent;pointer-events:none}
.nac-ghost{color:#c0c4c6}
.nac-caret{display:inline-block;width:0;height:22px;vertical-align:-4px}
.nac-ghost .nac-caret{box-shadow:0 0 0 .75px #c0c4c6;margin-left:2px;animation:nac-blink 1.1s steps(1) infinite}
.nac-field{display:block;resize:none;overflow:hidden;background:transparent;color:#f5f5f5;caret-color:var(--nac-accent);outline:0;box-shadow:none;appearance:none}
.nac-field::placeholder{color:#c0c4c6;opacity:1}
.nac-files{position:relative;display:flex;flex-wrap:wrap;gap:8px;list-style:none;margin:6px 26px 2px;padding:0}
.nac-files li{display:flex;align-items:center;max-width:100%;height:32px;padding:0 2px 0 12px;border-radius:16px;background:#303030;color:#eee;font-size:14px;line-height:20px}
.nac-files span{overflow:hidden;max-width:180px;text-overflow:ellipsis;white-space:nowrap}
.nac-files button{display:grid;place-items:center;width:28px;height:28px;margin:0 0 0 2px;padding:0;border:0;border-radius:50%;background:none;color:#bdbdbd;cursor:pointer}
.nac-files svg{width:16px;height:16px}
.nac-bar{position:relative;display:flex;align-items:center;gap:6px;padding:6px 16px 16px}
.nac-gap{flex:1}
.nac-root svg{display:block;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.nac-tool{display:grid;place-items:center;flex:none;width:44px;height:44px;margin:0;padding:0;border:0;border-radius:50%;background:transparent;color:#c0c4c6;cursor:pointer;transition:color .2s ease,background-color .2s ease,scale .2s ease}
.nac-tool svg{width:24px;height:24px}
.nac-tool[aria-pressed=true]{background:#f5f5f5;color:#111}
.nac-send{display:grid;place-items:center;flex:none;width:44px;height:44px;margin:0 0 0 2px;padding:0;border:0;border-radius:50%;background:#5a5a5a;color:#161616;cursor:default;transition:background-color .35s ease,scale .2s ease}
.nac-send svg{width:22px;height:22px;stroke-width:2}
.nac-ready{background:#fff;cursor:pointer}
.nac-tool:active,.nac-ready:active{scale:.94}
.nac-rest{position:relative;z-index:2;flex:.62 1 0;min-height:0;display:flex;flex-wrap:wrap;align-content:flex-start;justify-content:center;gap:10px;width:var(--nac-col);padding-top:20px;overflow:hidden;transition:flex-grow .9s cubic-bezier(.3,.7,.2,1),opacity .2s ease,padding-top .9s cubic-bezier(.3,.7,.2,1)}
.nac-chatting .nac-rest{flex-grow:0;padding-top:0;opacity:0;visibility:hidden}
.nac-idea{height:44px;margin:0;padding:0 18px;border:0;border-radius:22px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);color:#dadada;font:inherit;font-size:15px;white-space:nowrap;cursor:pointer;transition:background-color .2s ease,color .2s ease,opacity .22s ease}
.nac-idea.nac-off{opacity:0}
.nac-root button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.nac-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media (hover:hover){.nac-tool:hover,.nac-copy:hover,.nac-mode:hover,.nac-files button:hover{color:#fff}.nac-tool[aria-pressed=true]:hover,.nac-mode[aria-checked=true]:hover{color:#14161a}.nac-idea:hover,.nac-new:hover{background:rgba(255,255,255,.12);color:#fff}}
@container (max-width:560px){.nac-new span{display:none}.nac-new{padding:0 11px}.nac-mode,.nac-thumb{width:48px}.nac-modes{--nac-step:2px;gap:2px}}
@container (max-height:520px){.nac-rest{flex-grow:0;padding-top:0}.nac-idea{display:none}.nac-hello{font-size:24px}.nac-page{padding-bottom:12px}.nac-top{padding:8px 0 4px}.nac-text{max-height:88px;padding-top:18px}}
@keyframes nac-in{from{opacity:0;translate:0 14px}}
@keyframes nac-blink{50%{opacity:0}}
@keyframes nac-wait{0%,60%,100%{opacity:.35;translate:0 0}30%{opacity:1;translate:0 -3px}}
@media (prefers-reduced-motion:reduce){.nac-root,.nac-root *{animation:none;transition:none}}
`

const ICONS: { [k in NatureScene]: React.ReactNode } = {
  snow: <path d="M12 2.8v18.4M4 7.4l16 9.2M20 7.4L4 16.6M9.4 4.4L12 6.6l2.6-2.2M9.4 19.6L12 17.4l2.6 2.2M3.8 11l3.2-1.1-.6-3.4M20.2 13L17 14.1l.6 3.4M20.2 11L17 9.9l.6-3.4M3.8 13L7 14.1l-.6 3.4" />,
  garden: <><circle cx="12" cy="12" r="2.6" /><path d="M10.3 9.1C3.6 2.6 20.4 2.6 13.7 9.1M14.3 9.5C18.3 1.1 23.5 17.1 15.3 12.7M15.1 13.4C24.3 14.6 10.7 24.5 12.4 15.4M11.6 15.4C13.3 24.5 -0.3 14.6 8.9 13.4M8.7 12.7C0.5 17.1 5.7 1.1 9.7 9.5" /></>,
  ocean: <path d="M2.5 7.5c2.4 0 2.4 2 4.750 2s2.4-2 4.750-2 2.4 2 4.750 2 2.4-2 4.750-2M2.5 12.5c2.4 0 2.4 2 4.750 2s2.4-2 4.750-2 2.4 2 4.750 2 2.4-2 4.750-2M2.5 17.5c2.4 0 2.4 2 4.750 2s2.4-2 4.750-2 2.4 2 4.750 2 2.4-2 4.750-2" />,
  autumn: <path d="M12 21.5v-6M12 15.5l-5 1 .7-2.3L3 11l2-1-1.2-3.6 3.3.6.9-1.5 1.9 3L9.3 4 11 4.8l1-2.6 1 2.6L14.7 4l-.6 4.5 1.9-3 .9 1.5 3.3-.6L19 10l2 1-4.7 3.2.7 2.3-5-1" />,
}

const useIsoLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function NatureAiChat({
  defaultScene = "snow",
  onSceneChange,
  onSend,
  placeholder = "Ask anything",
  height = "100svh",
  className,
}: NatureAiChatProps) {
  const root = React.useRef(null as HTMLElement | null)
  const box = React.useRef(null as HTMLFormElement | null)
  const canvas = React.useRef(null as HTMLCanvasElement | null)
  const field = React.useRef(null as HTMLTextAreaElement | null)
  const picker = React.useRef(null as HTMLInputElement | null)
  const marker = React.useRef(null as HTMLElement | null)
  const list = React.useRef(null as HTMLOListElement | null)
  const modes = React.useRef(null as HTMLDivElement | null)
  const scene = React.useRef(null as Scene | null)
  const talk = React.useRef(null as { stop: () => void } | null)
  const before = React.useRef("")
  const paint = React.useRef(null as (() => void) | null)
  const stick = React.useRef(true)
  /** The answer being waited for or written. A new number makes the old one stop. */
  const turn = React.useRef(0)

  const [mode, setMode] = React.useState(defaultScene)
  // the scene on the canvas: it follows `mode` once the old one has faded out
  const [shown, setShown] = React.useState(defaultScene)
  const [messages, setMessages] = React.useState([] as NatureChatMessage[])
  const [phase, setPhase] = React.useState("idle" as "idle" | "waiting" | "writing")
  const [value, setValue] = React.useState("")
  const [caret, setCaret] = React.useState(0)
  const [ghost, setGhost] = React.useState("")
  const [files, setFiles] = React.useState([] as File[])
  const [focused, setFocused] = React.useState(false)
  const [copied, setCopied] = React.useState(-1)
  const [said, setSaid] = React.useState("")
  const [voice, setVoice] = React.useState("off" as "off" | "ready" | "on")
  const [still, setStill] = React.useState(false)

  const look = LOOKS.find((l) => l.id === mode) || LOOKS[0]
  const old = LOOKS.find((l) => l.id === shown) || LOOKS[0]
  const chatting = messages.length > 0
  const busy = phase !== "idle"
  const idle = !value && !focused && !files.length && !chatting
  const written = value || (idle ? ghost : "")
  const ready = value.trim().length > 0 && !busy
  const latest = React.useRef(written)
  latest.current = written

  useIsoLayoutEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)")
    const on = () => setStill(mq.matches)
    on()
    mq.addEventListener("change", on)
    const w = window as unknown as { [k: string]: unknown }
    if (w.SpeechRecognition || w.webkitSpeechRecognition) setVoice("ready")
    return () => { mq.removeEventListener("change", on); talk.current?.stop(); turn.current++ }
  }, [])

  React.useEffect(() => {
    if (mode === shown) return
    const id = window.setTimeout(() => { setGhost(""); setShown(mode) }, still ? 0 : 260)
    return () => clearTimeout(id)
  }, [mode, shown, still])

  // The scene: one canvas around the box, asleep while it is off screen.
  React.useEffect(() => {
    const el = root.current, b = box.current, c = canvas.current
    const g = c?.getContext("2d")
    if (!el || !b || !c || !g) return
    const sc = SCENES[shown]()
    scene.current = sc
    const tell = (s: string) => sc.text(clamp(s.length / 36), s.split(/\s+/).filter(Boolean).length)
    tell(latest.current)
    const [up, side, low] = sc.room
    let raf = 0, last = 0, w = 0, h = 0, dpr = 0, awake = true
    const draw = (dt: number) => {
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, c.width, c.height)
      g.setTransform(dpr, 0, 0, dpr, Math.round(w * side) * dpr, Math.round(w * up) * dpr)
      sc.frame(g, dt, still)
    }
    const fit = () => {
      const nw = b.offsetWidth, nh = b.offsetHeight, nd = Math.min(2, window.devicePixelRatio || 1)
      if (!nw || (nw === w && nh === h && nd === dpr)) return
      const same = nw === w && nd === dpr
      w = nw; h = nh; dpr = nd
      const cw = w + Math.round(w * side) * 2, ch = h + Math.round(w * up) + Math.round(w * low)
      c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr)
      c.style.width = cw + "px"; c.style.height = ch + "px"
      c.style.left = -Math.round(w * side) + "px"; c.style.top = -Math.round(w * up) + "px"
      if (same) sc.grow(h)
      else sc.size(w, h, dpr)
      draw(0)
    }
    const tick = (now: number) => {
      const dt = clamp((now - last) / 1000, 0, 0.05)
      last = now
      draw(dt)
      raf = requestAnimationFrame(tick)
    }
    paint.current = () => draw(0)
    const wake = () => {
      cancelAnimationFrame(raf)
      if (still || !awake || document.hidden) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    const move = (e: PointerEvent) => {
      if (still) return
      const r = b.getBoundingClientRect()
      sc.hand(e.clientX - r.left, e.clientY - r.top)
    }
    const leave = () => sc.hand()
    const lift = (e: PointerEvent) => { if (e.pointerType !== "mouse") sc.hand() }
    const ro = new ResizeObserver(fit)
    const io = new IntersectionObserver((es) => { awake = es[es.length - 1].isIntersecting; wake() })
    ro.observe(b)
    io.observe(el)
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerleave", leave)
    el.addEventListener("pointercancel", leave)
    el.addEventListener("pointerup", lift)
    document.addEventListener("visibilitychange", wake)
    fit()
    wake()
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerleave", leave)
      el.removeEventListener("pointercancel", leave)
      el.removeEventListener("pointerup", lift)
      document.removeEventListener("visibilitychange", wake)
      scene.current = null
      paint.current = null
    }
  }, [still, shown])

  // Example prompts write themselves while nobody is using the field.
  React.useEffect(() => {
    const lines = old.ideas.map((i) => i.prompt)
    if (!idle) { setGhost(""); return }
    if (still) { setGhost(lines[0]); return }
    let n = 0, i = 0, id = 0
    const step = () => {
      const line = lines[n % lines.length]
      i++
      if (i <= line.length) { setGhost(line.slice(0, i)); id = window.setTimeout(step, i === line.length ? 3200 : 62 + (i * 37) % 56) }
      else { setGhost(""); i = 0; n++; id = window.setTimeout(step, 2400) }
    }
    id = window.setTimeout(step, 1900)
    return () => clearTimeout(id)
  }, [idle, still, old])

  // Every new character is played into the scene, right above the caret.
  useIsoLayoutEffect(() => {
    const sc = scene.current, b = box.current, m = marker.current
    const was = before.current
    before.current = written
    if (!sc || !b || !m) return
    sc.text(clamp(written.length / 36), written.split(/\s+/).filter(Boolean).length)
    if (written.length > was.length && !still) sc.key(m.getBoundingClientRect().left - b.getBoundingClientRect().left)
    if (still) paint.current?.()
  }, [written, still])

  // Follow the conversation, unless the reader has scrolled up.
  useIsoLayoutEffect(() => {
    const el = list.current
    if (!el) return
    const follow = () => { if (stick.current) el.scrollTop = el.scrollHeight }
    follow()
    const ro = new ResizeObserver(follow)
    ro.observe(el)
    return () => ro.disconnect()
  }, [messages, phase])

  React.useEffect(() => {
    if (copied < 0) return
    const id = window.setTimeout(() => setCopied(-1), 1600)
    return () => clearTimeout(id)
  }, [copied])

  const send = async (prompt: string) => {
    const text = prompt.trim()
    if (!text || busy) return
    talk.current?.stop()
    const id = ++turn.current, sentFiles = files, at = mode
    const history: NatureChatMessage[] = messages.concat({ role: "user", text, files: files.map((f) => f.name), scene: at })
    stick.current = true
    setMessages(history)
    setValue("")
    setCaret(0)
    setFiles([])
    setSaid("")
    setPhase("waiting")
    if (!still) scene.current?.send()
    const nap = (ms: number) => new Promise((done) => window.setTimeout(done, ms))
    let reply = ""
    try {
      if (onSend) reply = await onSend(text, sentFiles, history)
      else {
        await nap(still ? 0 : 1100)
        reply = LOOKS.flatMap((l) => l.ideas).find((i) => i.prompt === text)?.reply || SAMPLE
      }
    } catch { reply = "The answer didn't arrive. Check your connection and send it again." }
    if (turn.current !== id) return
    setPhase("writing")
    const words = still ? [reply] : reply.split(/(?<=\s)/)
    let done = ""
    for (const word of words) {
      done += word
      const now = done
      setMessages(history.concat({ role: "assistant", text: now, scene: at }))
      if (!still) await nap(26 + word.length * 5)
      if (turn.current !== id) return
    }
    setSaid(reply)
    setPhase("idle")
  }
  const stop = () => { turn.current++; setPhase("idle") }
  const reset = () => { stop(); setMessages([]); setSaid(""); stick.current = true; field.current?.focus({ preventScroll: true }) }

  const pick = (next: NatureScene) => { if (next !== mode) { setMode(next); onSceneChange?.(next) } }
  const arrow = (e: React.KeyboardEvent) => {
    const by = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0
    if (!by) return
    e.preventDefault()
    const n = (LOOKS.indexOf(look) + by + LOOKS.length) % LOOKS.length
    pick(LOOKS[n].id)
    modes.current?.querySelectorAll("button")[n]?.focus()
  }

  const listen = () => {
    if (talk.current) { talk.current.stop(); return }
    const w = window as unknown as { [k: string]: new () => any }
    const Speech = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!Speech) return
    const rec = new Speech(), start = value ? value.trimEnd() + " " : ""
    rec.interimResults = true
    rec.continuous = true
    rec.lang = document.documentElement.lang || navigator.language
    rec.onresult = (e: any) => {
      let heard = ""
      for (let i = 0; i < e.results.length; i++) heard += e.results[i][0].transcript
      setValue(start + heard)
      setCaret((start + heard).length)
    }
    rec.onend = () => { talk.current = null; setVoice("ready") }
    talk.current = rec
    setVoice("on")
    try { rec.start() } catch { rec.onend() }
  }

  const at = value ? Math.min(caret, value.length) : written.length
  const swapping = mode !== shown

  return (
    <section
      ref={root}
      className={"nac-root" + (chatting ? " nac-chatting" : "") + (className ? " " + className : "")}
      style={{ height, "--nac-ground": look.ground, "--nac-panel": look.panel, "--nac-accent": look.accent } as React.CSSProperties}
      aria-label="Chat"
    >
      <style>{CSS}</style>
      <div className="nac-page">
        <header className="nac-top">
          <button type="button" className="nac-new" disabled={!chatting} aria-label="New chat" onClick={reset}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5H7A2.5 2.5 0 0 0 4.5 7v10A2.5 2.5 0 0 0 7 19.5h10a2.5 2.5 0 0 0 2.5-2.5v-5M10 14l.6-2.8L18 3.8l2.2 2.2-7.4 7.4z" /></svg>
            <span>New chat</span>
          </button>
          <div ref={modes} className="nac-modes" role="radiogroup" aria-label="Scene" onKeyDown={arrow}>
            <i className="nac-thumb" aria-hidden="true" style={{ translate: "calc(" + LOOKS.indexOf(look) * 100 + "% + " + LOOKS.indexOf(look) + " * var(--nac-step, 4px)) 0" }} />
            {LOOKS.map((l) => (
              <button key={l.id} type="button" role="radio" className="nac-mode" aria-checked={l.id === mode} aria-label={l.name} title={l.name} tabIndex={l.id === mode ? 0 : -1} onClick={() => pick(l.id)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[l.id]}</svg>
              </button>
            ))}
          </div>
        </header>

        <div className="nac-talk">
          {chatting ? (
            <ol ref={list} className="nac-list" tabIndex={0} aria-label="Conversation" onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40 }}>
              {messages.map((m, i) => (
                <li key={i} className={"nac-msg" + (m.role === "user" ? " nac-me" : "")} style={{ "--nac-tint": LOOKS.find((l) => l.id === m.scene)?.accent } as React.CSSProperties}>
                  <p>{m.text}</p>
                  {!!m.files?.length && <small>{m.files.join(", ")}</small>}
                  {m.role === "assistant" && !(busy && i === messages.length - 1) && (
                    <button type="button" className="nac-copy" onClick={() => { navigator.clipboard?.writeText(m.text).then(() => setCopied(i), () => {}) }}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">{copied === i ? <path d="M5.5 12.5l4.3 4.3 8.7-9.3" /> : <path d="M9 9h10v11H9zM15 9V4H5v11h4" />}</svg>
                      {copied === i ? "Copied" : "Copy"}
                    </button>
                  )}
                </li>
              ))}
              {phase === "waiting" && <li className="nac-msg nac-wait" aria-label="Writing an answer"><i /><i /><i /></li>}
            </ol>
          ) : (
            <h2 className={"nac-hello" + (swapping ? " nac-off" : "")}>{old.greeting}</h2>
          )}
        </div>

        <form ref={box} className="nac-box" onSubmit={(e) => { e.preventDefault(); if (busy) stop(); else send(value) }}>
          <canvas ref={canvas} className={"nac-scene" + (swapping ? " nac-off" : "")} data-scene={shown} aria-hidden="true" />
          <div className="nac-text">
            <div className={"nac-mirror" + (idle && ghost ? " nac-ghost" : "")} aria-hidden="true">
              {written.slice(0, at)}
              <i ref={marker} className="nac-caret" />
              {written.slice(at) + "\u200b"}
            </div>
            <textarea
              ref={field}
              className="nac-field"
              rows={1}
              value={value}
              aria-label="Message"
              placeholder={idle && ghost ? "" : chatting ? "Reply" : placeholder}
              onChange={(e) => { setCaret(e.target.selectionEnd); setValue(e.target.value) }}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return
                e.preventDefault()
                send(value)
              }}
            />
          </div>
          {files.length > 0 && (
            <ul className="nac-files">
              {files.map((f, i) => (
                <li key={f.name + i}>
                  <span>{f.name}</span>
                  <button type="button" aria-label={"Remove " + f.name} onClick={() => setFiles(files.filter((_, n) => n !== i))}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="nac-bar">
            <input ref={picker} type="file" multiple hidden onChange={(e) => { setFiles(files.concat(Array.from(e.target.files || []))); e.target.value = "" }} />
            <button type="button" className="nac-tool" aria-label="Attach files" onClick={() => picker.current?.click()}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            </button>
            <span className="nac-gap" />
            {voice !== "off" && (
              <button type="button" className="nac-tool" aria-label="Dictate" aria-pressed={voice === "on"} onClick={listen}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></svg>
              </button>
            )}
            <button type="submit" className={"nac-send" + (ready || busy ? " nac-ready" : "")} aria-label={busy ? "Stop" : "Send"} aria-disabled={!ready && !busy}>
              <svg viewBox="0 0 24 24" aria-hidden="true">{busy ? <rect x="7.5" y="7.5" width="9" height="9" rx="1.5" fill="currentColor" /> : <path d="M12 19V5.5M6 11l6-6 6 6" />}</svg>
            </button>
          </div>
        </form>

        <div className="nac-rest">
          {old.ideas.map((i) => (
            <button key={i.label} type="button" className={"nac-idea" + (swapping ? " nac-off" : "")} tabIndex={chatting ? -1 : 0} onClick={() => send(i.prompt)}>{i.label}</button>
          ))}
        </div>
      </div>
      <span className="nac-live" role="status">{said}</span>
    </section>
  )
}

export default NatureAiChat
