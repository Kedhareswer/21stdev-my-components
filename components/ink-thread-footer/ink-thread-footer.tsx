"use client"

import { useEffect, useRef, useState } from "react"
import type { CSSProperties, FormEvent } from "react"

// #region thread
export function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v))
}

export function smooth(a: number, b: number, v: number) {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

export function isEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
}

// Stage height for a given width: tall enough for the threads to rise, never under 230px.
export function stageHeight(w: number) {
  return Math.round(clamp(w * 0.36, 230, 520))
}

// Share of the stage width the word covers: wide on desktop, wider still on phones.
export function wordShare(w: number) {
  return w < 600 ? 0.8 : 0.7
}

// Smooth flow direction (radians) at a point and time: three drifting sines.
export function flowAngle(x: number, y: number, t: number) {
  return (Math.sin(x * 0.006 + t * 0.3) + Math.sin(y * 0.008 - t * 0.21) + Math.sin((x + y) * 0.004 + t * 0.17)) * 1.6
}

// How tightly the threads are pulled onto the letters: 0 = loose noise, 1 = the word.
export function gather(t: number) {
  return smooth(0.3, 3.2, t)
}
// #endregion

export type FooterLink = { label: string; href?: string }
export type FooterColumn = { title: string; links: FooterLink[] }

export type InkThreadFooterProps = {
  height?: number | string
  word?: string
  heading?: string
  email?: string
  columns?: FooterColumn[]
  onSubscribe?: (email: string) => void
  className?: string
}

const DEFAULT_COLUMNS: FooterColumn[] = [
  { title: "Work", links: [{ label: "Project 01" }, { label: "Project 02" }, { label: "Archive" }] },
  { title: "Clients", links: [{ label: "Client 1" }, { label: "Client 2" }, { label: "Client 3" }] },
  { title: "Elsewhere", links: [{ label: "GitHub" }, { label: "LinkedIn" }, { label: "21st.dev" }] },
]

const FONT = '900 100px Inter, "Helvetica Neue", Arial, sans-serif'
const HIST = 20 // trail points per letter thread
const LONG = 60 // trail points per rising streamer

export default function InkThreadFooter({
  height = 820,
  word = "hello",
  heading = "Open for projects from January.",
  email = "kedhareswer.12110626@gmail.com",
  columns = DEFAULT_COLUMNS,
  onSubscribe,
  className,
}: InkThreadFooterProps) {
  const stageRef = useRef(null as HTMLDivElement | null)
  const canvasRef = useRef(null as HTMLCanvasElement | null)
  const [value, setValue] = useState("")
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)

  useEffect(() => {
    const stageEl = stageRef.current
    const canvasEl = canvasRef.current
    if (!stageEl || !canvasEl) return
    const stage: HTMLDivElement = stageEl
    const canvas: HTMLCanvasElement = canvasEl
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const BG = "#f2f3f0"
    const INK = "12,13,15"

    let W = 0
    let H = 0
    let dpr = 1
    let raf = 0
    let visible = false
    let last = 0
    let time = 0
    let px = -999
    let py = -999
    let pvx = 0
    let pvy = 0
    let pseen = 0

    // letter threads
    let N = 0
    let hx = new Float32Array(0)
    let hy = new Float32Array(0)
    let ph = new Float32Array(0)
    let rad = new Float32Array(0)
    let spd = new Float32Array(0)
    let X = new Float32Array(0)
    let Y = new Float32Array(0)
    let VX = new Float32Array(0)
    let VY = new Float32Array(0)
    let trail = new Float32Array(0)
    let head = 0
    // rising streamers
    const S = 340
    const sx = new Float32Array(S * LONG)
    const sy = new Float32Array(S * LONG)
    const sage = new Float32Array(S)
    const slife = new Float32Array(S)
    const sspd = new Float32Array(S)
    const shead = new Int32Array(S)
    let sacc = 0

    function spawn(i: number, scatter: boolean) {
      const k = (Math.random() * N) | 0
      const x = hx[k] + (Math.random() - 0.5) * 8
      const y = hy[k] + (Math.random() - 0.5) * 8
      for (let j = 0; j < LONG; j++) {
        sx[i * LONG + j] = x
        sy[i * LONG + j] = y
      }
      shead[i] = 0
      slife[i] = 3 + Math.random() * 4.5
      sage[i] = scatter ? Math.random() * slife[i] : 0
      sspd[i] = 40 + Math.random() * 80
    }

    function build() {
      const r = stage.getBoundingClientRect()
      W = Math.max(1, Math.round(r.width))
      H = stageHeight(W)
      stage.style.height = H + "px"
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      canvas.style.width = W + "px"
      canvas.style.height = H + "px"

      // measure the word and bake its mask
      const mc = document.createElement("canvas")
      mc.width = W
      mc.height = H
      const m = mc.getContext("2d")
      if (!m) return
      m.font = FONT
      const w100 = Math.max(1, m.measureText(word).width)
      const fs = (W * wordShare(W) * 100) / w100
      m.font = FONT.replace("100px", fs.toFixed(1) + "px")
      m.textAlign = "center"
      m.textBaseline = "alphabetic"
      m.fillStyle = "#000"
      m.fillText(word, W / 2, H * 0.86)
      const data = m.getImageData(0, 0, W, H).data
      const pts: number[] = []
      for (let y = 0; y < H; y += 2) {
        for (let x = 0; x < W; x += 2) {
          if (data[(y * W + x) * 4 + 3] > 140) pts.push(x, y)
        }
      }
      const total = pts.length / 2
      const want = Math.min(4200, total, Math.round(W * 3.2))
      N = Math.max(1, want)
      hx = new Float32Array(N)
      hy = new Float32Array(N)
      ph = new Float32Array(N)
      rad = new Float32Array(N)
      spd = new Float32Array(N)
      X = new Float32Array(N)
      Y = new Float32Array(N)
      VX = new Float32Array(N)
      VY = new Float32Array(N)
      trail = new Float32Array(N * HIST * 2)
      for (let i = 0; i < N; i++) {
        const k = total ? ((Math.random() * total) | 0) : 0
        hx[i] = pts[k * 2] || W / 2
        hy[i] = pts[k * 2 + 1] || H / 2
        ph[i] = Math.random() * 6.283
        rad[i] = (2.5 + Math.random() * 9) * clamp(W / 1200, 0.42, 1)
        spd[i] = 2.2 + Math.random() * 4.4
        X[i] = Math.random() * W
        Y[i] = H * (0.3 + Math.random() * 0.6)
        for (let j = 0; j < HIST; j++) {
          trail[(i * HIST + j) * 2] = X[i]
          trail[(i * HIST + j) * 2 + 1] = Y[i]
        }
      }
      head = 0
      for (let i = 0; i < S; i++) spawn(i, true)
    }

    function step(dt: number) {
      time += dt
      const g = gather(time)
      const K = 3 + g * g * 70
      const damp = Math.exp(-dt * (2.4 + g * 4.6))
      const loose = 1 - g
      const R = Math.min(190, W * 0.16)
      head = (head + 1) % HIST
      for (let i = 0; i < N; i++) {
        const a = ph[i] + time * spd[i]
        const tx = hx[i] + Math.cos(a) * rad[i]
        const ty = hy[i] + Math.sin(a) * rad[i]
        let ax = (tx - X[i]) * K
        let ay = (ty - Y[i]) * K
        if (loose > 0.01) {
          const f = flowAngle(X[i], Y[i], time)
          ax += Math.cos(f) * 150 * loose
          ay += Math.sin(f) * 150 * loose
        }
        const dx = X[i] - px
        const dy = Y[i] - py
        const d2 = dx * dx + dy * dy
        if (d2 < R * R) {
          const d = Math.sqrt(d2) + 1
          const fall = 1 - d / R
          const push = fall * fall * 1800
          ax += (dx / d) * push + (-dy / d) * push * 0.7 + pvx * fall * 1.2
          ay += (dy / d) * push + (dx / d) * push * 0.7 + pvy * fall * 1.2
        }
        VX[i] = (VX[i] + ax * dt) * damp
        VY[i] = (VY[i] + ay * dt) * damp
        const sp = Math.hypot(VX[i], VY[i])
        if (sp > 420) {
          VX[i] *= 420 / sp
          VY[i] *= 420 / sp
        }
        X[i] += VX[i] * dt
        Y[i] += VY[i] * dt
        const o = (i * HIST + head) * 2
        trail[o] = X[i]
        trail[o + 1] = Y[i]
      }
      // streamers: lift off the letters on the flow field, fade in and out
      sacc += dt
      let ticks = 0
      while (sacc >= 0.05 && ticks < 3) {
        sacc -= 0.05
        ticks++
        streamTick(0.05)
      }
      if (sacc > 0.2) sacc = 0
      pvx *= 0.9
      pvy *= 0.9
    }

    function streamTick(dt: number) {
      const R = Math.min(190, W * 0.16)
      for (let i = 0; i < S; i++) {
        sage[i] += dt
        if (sage[i] > slife[i]) spawn(i, false)
        const h = shead[i]
        const nh = (h + 1) % LONG
        const cx = sx[i * LONG + h]
        const cy = sy[i * LONG + h]
        const f = flowAngle(cx * 1.3, cy * 1.3 + 40, time * 0.8)
        let nx = cx + Math.cos(f) * 70 * dt
        let ny = cy - sspd[i] * dt + Math.sin(f) * 30 * dt
        const dx = nx - px
        const dy = ny - py
        const d2 = dx * dx + dy * dy
        if (d2 < R * R) {
          const d = Math.sqrt(d2) + 1
          const fall = 1 - d / R
          nx += (dx / d) * fall * 140 * dt
          ny += (dy / d) * fall * 140 * dt
        }
        sx[i * LONG + nh] = nx
        sy[i * LONG + nh] = ny
        shead[i] = nh
      }
    }

    function draw() {
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx!.fillStyle = BG
      ctx!.fillRect(0, 0, W, H)
      ctx!.lineCap = "round"
      ctx!.lineJoin = "round"
      const settle = smooth(0, 1.2, time)

      // rising streamers, three tonal bands per thread
      ctx!.lineWidth = 0.7
      for (let band = 0; band < 3; band++) {
        ctx!.strokeStyle = "rgba(" + INK + "," + (0.1 + band * 0.14).toFixed(2) + ")"
        ctx!.beginPath()
        const from = (band * LONG) / 3
        const to = ((band + 1) * LONG) / 3 + 1
        for (let i = 0; i < S; i++) {
          const life = sage[i] / slife[i]
          if (life > 0.82 || sage[i] < 0.4) continue
          const h = shead[i]
          let started = false
          for (let j = from; j < Math.min(to, LONG); j++) {
            const idx = i * LONG + ((h + 1 + j) % LONG)
            const x = sx[idx]
            const y = sy[idx]
            if (!started) {
              ctx!.moveTo(x, y)
              started = true
            } else ctx!.lineTo(x, y)
          }
        }
        ctx!.stroke()
      }

      // the letter threads: older tail faint, newest segments dark
      ctx!.lineWidth = 0.8
      for (let band = 0; band < 2; band++) {
        ctx!.strokeStyle = "rgba(" + INK + "," + ((band ? 0.55 : 0.2) * (0.4 + 0.6 * settle)).toFixed(2) + ")"
        ctx!.beginPath()
        const from = band ? HIST * 0.5 - 1 : 0
        const to = band ? HIST : HIST * 0.5
        for (let i = 0; i < N; i++) {
          let started = false
          for (let j = from; j < to; j++) {
            const o = (i * HIST + ((head + 1 + j) % HIST)) * 2
            if (!started) {
              ctx!.moveTo(trail[o], trail[o + 1])
              started = true
            } else ctx!.lineTo(trail[o], trail[o + 1])
          }
        }
        ctx!.stroke()
      }
    }

    function frame(now: number) {
      raf = 0
      if (!visible) return
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      if (dt > 0) step(dt)
      pseen = Math.max(0, pseen - dt)
      draw()
      raf = requestAnimationFrame(frame)
    }
    function start() {
      if (still || raf || !visible) return
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }

    function settleStill() {
      for (let k = 0; k < 360; k++) step(1 / 60)
      draw()
    }

    function move(e: PointerEvent) {
      const r = canvas!.getBoundingClientRect()
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      if (px > -900) {
        pvx = clamp((x - px) * 40, -900, 900)
        pvy = clamp((y - py) * 40, -900, 900)
      }
      px = x
      py = y
      pseen = 1
    }
    function leave() {
      px = -999
      py = -999
    }

    build()
    if (still) settleStill()
    const ro = new ResizeObserver(() => {
      const w = Math.round(stage.getBoundingClientRect().width)
      if (w === W) return
      time = 0
      build()
      if (still) settleStill()
      else draw()
    })
    ro.observe(stage)
    const io = new IntersectionObserver(
      (es) => {
        visible = es[0].isIntersecting
        if (visible) start()
      },
      { threshold: 0.05 },
    )
    io.observe(stage)
    canvas.addEventListener("pointermove", move)
    canvas.addEventListener("pointerleave", leave)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      canvas.removeEventListener("pointermove", move)
      canvas.removeEventListener("pointerleave", leave)
    }
  }, [word])

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!isEmail(value)) {
      setError(value.trim() ? "That doesn't look like an email address." : "Enter your email address.")
      setDone(false)
      return
    }
    setError("")
    setDone(true)
    onSubscribe?.(value.trim())
  }

  const root: CSSProperties = {
    minHeight: height,
    ["--it-bg" as string]: "#f2f3f0",
    ["--it-ink" as string]: "#0c0d0f",
    ["--it-mute" as string]: "#5b5f66",
    ["--it-line" as string]: "#d2d4cf",
    ["--it-err" as string]: "#b3261e",
  }

  return (
    <footer className={"it-root" + (className ? " " + className : "")} style={root} aria-label="Site footer">
      <style>{CSS}</style>

      <div className="it-stage" ref={stageRef} role="img" aria-label={"The word " + word + ", drawn in ink threads"}>
        <canvas ref={canvasRef} className="it-cv" style={{ maxWidth: "none" }} />
      </div>

      <div className="it-body">
        <div className="it-cta">
          <h2 className="it-h" data-audit-gutter>{heading}</h2>
          <a className="it-btn" href={"mailto:" + email}>
            Start a project
          </a>
        </div>

        <div className="it-side">
          <form className="it-sub" onSubmit={submit} noValidate>
            <label htmlFor="it-email" className="it-lab">
              Notes when new work ships
            </label>
            <div className="it-row">
              <input
                id="it-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={value}
                onChange={(e) => {
                  setValue(e.target.value)
                  if (error) setError("")
                  if (done) setDone(false)
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby="it-msg"
                className="it-in"
              />
              <button type="submit" className="it-go">
                Subscribe
              </button>
            </div>
            <p id="it-msg" className={"it-msg" + (error ? " is-err" : "")} role={error ? "alert" : "status"}>
              {error || (done ? "You're on the list. The next note is on its way." : "One short email per project. Leave any time.")}
            </p>
          </form>

          {columns.length > 0 && (
            <nav className="it-cols" aria-label="Footer">
              {columns.map((c) => (
                <div key={c.title} className="it-col">
                  <h3 className="it-ct">{c.title}</h3>
                  <ul className="it-ul">
                    {c.links.map((l) => (
                      <li key={l.label}>
                        <a className="it-a" href={l.href || "#"}>
                          {l.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          )}
        </div>
      </div>

      <div className="it-legal">
        <span data-audit-gutter>© 2026 Kedhareswer</span>
        <a className="it-a" href="#top">
          Back to top
        </a>
      </div>
    </footer>
  )
}

const CSS =
  ".it-root{box-sizing:border-box;position:relative;width:100%;display:flex;flex-direction:column;justify-content:space-between;gap:clamp(24px,3vw,44px);padding:0 clamp(20px,4.5vw,64px);background:var(--it-bg);color:var(--it-ink);font-family:Inter,'Helvetica Neue',Arial,sans-serif;overflow:hidden;container-type:inline-size}" +
  ".it-root *,.it-root *::before,.it-root *::after{box-sizing:border-box}" +
  ".it-stage{position:relative;margin:0 calc(-1 * clamp(20px,4.5vw,64px));width:calc(100% + 2 * clamp(20px,4.5vw,64px));flex:none;height:230px}" +
  ".it-cv{display:block;max-width:none;touch-action:pan-y}" +
  ".it-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(28px,5vw,80px);align-items:start}" +
  ".it-side{display:flex;flex-direction:column;gap:clamp(28px,3vw,44px);justify-self:end;width:100%;max-width:560px}" +
  ".it-cta{display:flex;flex-direction:column;align-items:flex-start;gap:28px}" +
  ".it-h{margin:0;max-width:13ch;font-size:clamp(32px,4.4vw,64px);line-height:1.04;font-weight:700;letter-spacing:-.03em}" +
  ".it-btn{display:inline-flex;align-items:center;height:52px;padding:0 28px;border-radius:999px;background:var(--it-ink);color:var(--it-bg);font-size:16px;font-weight:600;text-decoration:none;transition:background-color .35s ease,transform .35s ease}" +
  ".it-btn:hover{background:#2b2d31;transform:translateY(-2px)}" +
  ".it-btn:focus-visible,.it-in:focus-visible,.it-go:focus-visible,.it-a:focus-visible{outline:2px solid var(--it-ink);outline-offset:3px}" +
  ".it-sub{display:flex;flex-direction:column;gap:12px;width:100%}" +
  ".it-lab{font-size:14px;color:var(--it-mute)}" +
  ".it-row{display:flex;align-items:center;gap:8px;border-bottom:1px solid var(--it-line);padding-bottom:6px;transition:border-color .35s ease}" +
  ".it-row:focus-within{border-color:var(--it-ink)}" +
  ".it-in{flex:1;min-width:0;height:44px;border:0;background:transparent;color:var(--it-ink);font:inherit;font-size:18px;outline:none}" +
  ".it-in::placeholder{color:#8a8e95}" +
  ".it-in[aria-invalid=true]{color:var(--it-err)}" +
  ".it-go{height:44px;padding:0 4px;border:0;background:transparent;color:var(--it-ink);font:inherit;font-size:16px;font-weight:600;cursor:pointer;transition:opacity .3s ease}" +
  ".it-go:hover{opacity:.6}" +
  ".it-msg{margin:0;min-height:20px;font-size:14px;color:var(--it-mute)}" +
  ".it-msg.is-err{color:var(--it-err)}" +
  ".it-cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px clamp(16px,3vw,40px)}" +
  ".it-ct{margin:0 0 14px;font-size:14px;font-weight:500;color:var(--it-mute)}" +
  ".it-ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}" +
  ".it-a{color:var(--it-ink);text-decoration:none;font-size:17px;transition:opacity .3s ease}" +
  ".it-a:hover{opacity:.55}" +
  ".it-legal{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:20px 0 28px;border-top:1px solid var(--it-line);font-size:14px;color:var(--it-mute)}" +
  ".it-legal .it-a{font-size:14px;color:var(--it-mute)}" +
  "@container (max-width:720px){.it-body{grid-template-columns:minmax(0,1fr)}.it-side{justify-self:stretch;max-width:none}.it-cols{gap:20px}.it-a{font-size:15px}}" +
  "@media (prefers-reduced-motion:reduce){.it-btn,.it-row,.it-a,.it-go{transition:none}.it-btn:hover{transform:none}}"
