"use client"

import * as React from "react"

/* ------------------------------------------------------------------ types */

export type GiltRunePreloaderProps = {
  /** Play again after the lettering has burned away. */
  loop?: boolean
  /** Seconds for one full cycle, from bare ink back to bare ink. */
  duration?: number
  /** Drive the clock yourself: seconds into the cycle (0 to 8 before scaling). Leave unset to run on its own. */
  time?: number
  /** Root height. A definite length, never a percentage. */
  height?: string
  /** Fired once when a cycle finishes without looping. */
  onComplete?: () => void
  className?: string
}

/* --------------------------------------------------------------- timeline */

// #region timeline
const BEATS = { inkIn: 0.9, rulesStart: 0.5, rulesEnd: 1.9, writeStart: 1.9, writeEnd: 5.5, holdEnd: 6.6, eraseEnd: 7.6, inkOutStart: 7.3, total: 8 }
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (v: number) => {
  const x = clamp01(v)
  return x * x * (3 - 2 * x)
}
const inkAt = (t: number) => smooth(t / BEATS.inkIn) * (1 - smooth((t - BEATS.inkOutStart) / (BEATS.total - BEATS.inkOutStart)))
const rulesAt = (t: number) => Math.min(smooth((t - BEATS.rulesStart) / (BEATS.rulesEnd - BEATS.rulesStart)), 1 - smooth((t - BEATS.holdEnd - 0.2) / 0.7))
const writeAt = (t: number) => smooth((t - BEATS.writeStart) / (BEATS.writeEnd - BEATS.writeStart))
const countAt = (t: number) => Math.round(100 * writeAt(t))
const eraseAt = (t: number) => clamp01((t - BEATS.holdEnd) / (BEATS.eraseEnd - BEATS.holdEnd))
const weatherAt = (t: number) => smooth((t - 1.2) / 4.6)
const counterAt = (t: number) => smooth((t - 0.7) / 0.4) * (1 - smooth((t - 6.7) / 0.6))
const buildSchedule = (lengths: number[]) => {
  const weights = lengths.map((l) => 0.4 + l)
  const sum = weights.reduce((a, b) => a + b, 0)
  let acc = 0
  return weights.map((w) => {
    const s = acc / sum
    acc += w
    return [s, acc / sum]
  })
}
const strokeAt = (p: number, s: number, e: number) => clamp01((p - s) / (e - s))
const eraseFrac = (q: number, i: number, n: number) => smooth((q - ((n - 1 - i) / n) * 0.6) / 0.4)
// #endregion

/* ----------------------------------------------------------------- glyphs */

type Pt = [number, number]

// Angular lettering on a unit grid: x across (a letter is .56 wide), y down (0 cap line, 1 baseline).
// Stems overshoot the line the way carved runes do; arms lean instead of sitting square.
const GLYPHS: Pt[][][] = [
  // K
  [[[0.02, -0.1], [0.02, 1.1]], [[0.54, -0.02], [0.08, 0.58], [0.54, 1.02]]],
  // E
  [[[0.06, -0.12], [0.06, 1.12]], [[0.06, 0.04], [0.54, -0.1]], [[0.06, 0.5], [0.44, 0.5]], [[0.06, 0.98], [0.54, 1.1]]],
  // D
  [[[0.06, -0.1], [0.06, 1.1]], [[0.06, 0], [0.54, 0.5], [0.06, 1]]],
  // H
  [[[0.06, -0.1], [0.06, 1.2]], [[0.52, -0.1], [0.52, 1.1]], [[0.06, 0.62], [0.52, 0.38]]],
  // A
  [[[0.02, 1.08], [0.28, -0.12], [0.54, 1.08]], [[0.1, 0.72], [0.46, 0.72]]],
  // R
  [[[0.06, -0.1], [0.06, 1.1]], [[0.06, 0], [0.5, 0.1], [0.5, 0.38], [0.06, 0.5]], [[0.12, 0.5], [0.56, 1.1]]],
]
const LETTER_W = 0.56
const LETTER_GAP = 0.3
const WORD_W = GLYPHS.length * LETTER_W + (GLYPHS.length - 1) * LETTER_GAP

type Stroke = { pts: Pt[]; cum: number[]; len: number }

const GOLD_DEEP = "#9a7842"
const GOLD_LIGHT = "#f0d9a4"
const GOLD_MID = "#cfa96b"
const COUNT_COLOR = "#cdb58a"

/* --------------------------------------------------------------- the ink */

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"
const FRAG = `precision highp float;
uniform vec2 uRes;uniform float uT,uVis,uProg;uniform vec3 uSpark;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(17.1,9.7);a*=.5;}return s;}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;
  vec2 p=vec2(uv.x*asp,uv.y)*1.5;float t=uT;
  vec2 q=vec2(fbm(p+vec2(0.,t*.025)),fbm(p+vec2(5.2,1.3)-t*.02));
  vec2 w=vec2(fbm(p+2.6*q+vec2(1.7,9.2)+t*.015),fbm(p+2.6*q+vec2(8.3,2.8)-t*.012));
  float f=fbm(p+2.6*w);
  float bl=smoothstep(.7,.0,length((uv-vec2(0.,.36))*vec2(asp*.8,1.2)));
  float br=smoothstep(.6,.0,length((uv-vec2(1.,1.))*vec2(asp*.8,1.)));
  float bias=max(bl,br*.9);
  float dens=f*1.25+bias*.6-.34;
  float bone=smoothstep(.5,.86,dens)*(.12+.88*uProg);
  float blood=smoothstep(.4,.72,fbm(p*1.1+w*2.+9.)+bias*.3)*(.3+.7*uProg)*(1.-bone*.7);
  vec3 black=vec3(.028,.024,.027),boneC=vec3(.86,.8,.79),bloodC=vec3(.37,.07,.09),ash=vec3(.13,.13,.14);
  vec3 c=mix(black,ash*(.5+f),smoothstep(.3,.7,f)*.6);
  c=mix(c,bloodC,blood*.85);
  c=mix(c,boneC,bone);
  vec2 pr=asp<1.?vec2(.66,.2):vec2(.44,.26);
  float pool=smoothstep(.5,1.15,length((uv-.5)/pr));
  c*=mix(.06,1.,pool);
  float sd=distance(vec2(uv.x*asp,uv.y),vec2(uSpark.x*asp,uSpark.y));
  c+=vec3(1.,.72,.38)*uSpark.z*exp(-sd*sd*900.)*(.12+.5*dot(c,vec3(.33)));
  c+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*.05;
  c*=1.-.7*dot(uv-.5,uv-.5);
  gl_FragColor=vec4(c*uVis,1.);
}`

const hash = (x: number, y: number) => {
  let v = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  v = Math.imul(v ^ (v >>> 13), 1274126177)
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296
}
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const a = hash(xi, yi)
  const b = hash(xi + 1, yi)
  const c = hash(xi, yi + 1)
  const d = hash(xi + 1, yi + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

/** Chalky wear: the opaque pixels are what gets knocked out of the gold. */
function bakeWear(w: number, h: number) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const x = c.getContext("2d")
  if (!x) return c
  const img = x.createImageData(w, h)
  const d = img.data
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const blotch = vnoise(i * 0.045, j * 0.045)
      const speck = hash(i, j) > 0.98 - blotch * 0.3
      const scar = vnoise(i * 0.02 + 9, j * 0.11) > 0.8 && hash(i + 7, j + 3) > 0.35
      if (speck || scar) d[(j * w + i) * 4 + 3] = 255
    }
  }
  x.putImageData(img, 0, 0)
  return c
}

/* -------------------------------------------------------------- component */

const GRP_CSS = `
.grp-root { position: relative; width: 100%; overflow: hidden; box-sizing: border-box; isolation: isolate; }
.grp-root, .grp-root *, .grp-root *::before, .grp-root *::after { box-sizing: border-box; }
.grp-root canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100%; display: block; max-width: none; }
.grp-root .grp-count { position: absolute; margin: 0; font: 500 12px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; letter-spacing: 0.32em; font-variant-numeric: tabular-nums; white-space: nowrap; opacity: 0; }
`

export default function GiltRunePreloader({ loop = true, duration = 8, time, height = "100svh", onComplete, className }: GiltRunePreloaderProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const bgRef = React.useRef(null as HTMLCanvasElement | null)
  const fgRef = React.useRef(null as HTMLCanvasElement | null)
  const countRef = React.useRef(null as HTMLSpanElement | null)
  const onCompleteRef = React.useRef(onComplete)
  const timeRef = React.useRef(time)
  const loopRef = React.useRef(loop)
  const durationRef = React.useRef(duration)
  const redrawRef = React.useRef(null as (() => void) | null)
  onCompleteRef.current = onComplete
  timeRef.current = time
  loopRef.current = loop
  durationRef.current = duration

  React.useEffect(() => {
    redrawRef.current?.()
  }, [time])

  React.useEffect(() => {
    const root = rootRef.current
    const bg = bgRef.current
    const fg = fgRef.current
    const count = countRef.current
    if (!root || !bg || !fg || !count) return
    const ctx = fg.getContext("2d")
    if (!ctx) return

    const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const STILL = (BEATS.writeEnd + BEATS.holdEnd) / 2

    // WebGL ink; a flat 2D wash when it is missing.
    let gl = null as WebGLRenderingContext | null
    let loc = {} as Record<string, WebGLUniformLocation | null>
    try {
      gl = bg.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" })
    } catch {
      gl = null
    }
    if (gl) {
      const mk = (type: number, s: string) => {
        const sh = gl!.createShader(type)!
        gl!.shaderSource(sh, s)
        gl!.compileShader(sh)
        return sh
      }
      const prog = gl.createProgram()!
      gl.attachShader(prog, mk(gl.VERTEX_SHADER, VERT))
      gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FRAG))
      gl.linkProgram(prog)
      if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.useProgram(prog)
        const buf = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, buf)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
        const a = gl.getAttribLocation(prog, "p")
        gl.enableVertexAttribArray(a)
        gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
        for (const k of ["uRes", "uT", "uVis", "uProg", "uSpark"]) loc[k] = gl.getUniformLocation(prog, k)
      } else {
        gl = null
      }
    }
    const flat = gl ? null : bg.getContext("2d")

    let W = 0
    let H = 0
    let dpr = 1
    let u = 1
    let cx = 0
    let cy = 0
    let strokes = [] as Stroke[]
    let marks = [] as number[][]
    let wear = null as HTMLCanvasElement | null
    let lastCount = -1
    let lastOpacity = -1

    const layout = () => {
      W = root.clientWidth
      H = root.clientHeight
      if (!W || !H) return
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      fg.width = Math.round(W * dpr)
      fg.height = Math.round(H * dpr)
      const k = Math.min(0.6, 1400 / Math.max(W, H))
      bg.width = Math.max(2, Math.round(W * k))
      bg.height = Math.max(2, Math.round(H * k))
      const target = W < 640 ? W * 0.84 : W * 0.56
      u = Math.min(target / WORD_W, H * 0.26)
      cx = W / 2
      cy = H / 2
      const left = cx - (WORD_W * u) / 2
      strokes = []
      GLYPHS.forEach((g, li) => {
        const ox = left + li * (LETTER_W + LETTER_GAP) * u
        for (const poly of g) {
          const pts = poly.map(([x, y]) => [ox + x * u, cy + (y - 0.5) * u] as Pt)
          const cum = [0]
          for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
          strokes.push({ pts, cum, len: cum[cum.length - 1] })
        }
      })
      marks = buildSchedule(strokes.map((s) => s.len / u))
      const wm = Math.min(1, Math.sqrt(2200000 / (W * dpr * H * dpr)))
      wear = bakeWear(Math.max(2, Math.round(W * dpr * wm)), Math.max(2, Math.round(H * dpr * wm)))
      count.style.left = `${Math.round(cx + 14)}px`
      count.style.top = `${Math.round(cy + u * 1.02)}px`
      count.style.color = COUNT_COLOR
      if (gl) gl.viewport(0, 0, bg.width, bg.height)
    }

    const pointAt = (s: Stroke, f: number): Pt => {
      const d = f * s.len
      for (let i = 1; i < s.pts.length; i++) {
        if (d <= s.cum[i] + 1e-6) {
          const r = (d - s.cum[i - 1]) / Math.max(1e-6, s.cum[i] - s.cum[i - 1])
          return [s.pts[i - 1][0] + (s.pts[i][0] - s.pts[i - 1][0]) * r, s.pts[i - 1][1] + (s.pts[i][1] - s.pts[i - 1][1]) * r]
        }
      }
      return s.pts[s.pts.length - 1]
    }
    const tracePart = (s: Stroke, a: number, b: number) => {
      const da = a * s.len
      const db = b * s.len
      const first = pointAt(s, a)
      ctx.moveTo(first[0], first[1])
      for (let i = 1; i < s.pts.length; i++) {
        if (s.cum[i] <= da) continue
        if (s.cum[i - 1] >= db) break
        if (s.cum[i] < db) ctx.lineTo(s.pts[i][0], s.pts[i][1])
      }
      const last = pointAt(s, b)
      ctx.lineTo(last[0], last[1])
    }

    const draw = (t: number) => {
      if (!W || !H) return
      const vis = inkAt(t)
      const write = writeAt(t)
      const erase = eraseAt(t)

      // ---- the foreground: rules, lettering, spark
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      ctx.globalCompositeOperation = "source-over"
      ctx.lineCap = "butt"
      ctx.lineJoin = "miter"
      const rp = rulesAt(t)
      if (rp > 0.001) {
        const spanX = W * 0.46
        const spanY = Math.min(H * 0.43, H / 2 - 8)
        const hg = ctx.createLinearGradient(cx - spanX, 0, cx + spanX, 0)
        hg.addColorStop(0, "rgba(191,154,92,0)")
        hg.addColorStop(0.16, "rgba(205,170,108,0.85)")
        hg.addColorStop(0.84, "rgba(205,170,108,0.85)")
        hg.addColorStop(1, "rgba(191,154,92,0)")
        const vg = ctx.createLinearGradient(0, cy - spanY, 0, cy + spanY)
        vg.addColorStop(0, "rgba(191,154,92,0)")
        vg.addColorStop(0.16, "rgba(205,170,108,0.85)")
        vg.addColorStop(0.84, "rgba(205,170,108,0.85)")
        vg.addColorStop(1, "rgba(191,154,92,0)")
        ctx.lineWidth = Math.max(1.5, u * 0.03)
        ctx.setLineDash([u * 0.18, u * 0.05, u * 0.03, u * 0.05, u * 0.42, u * 0.07, u * 0.02, u * 0.06])
        ctx.strokeStyle = hg
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx - spanX * rp, cy)
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx + spanX * rp, cy)
        ctx.stroke()
        ctx.setLineDash([u * 0.04, u * 0.03, u * 0.24, u * 0.05, u * 0.02, u * 0.1, u * 0.09, u * 0.06])
        ctx.strokeStyle = vg
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx, cy - spanY * rp)
        ctx.moveTo(cx, cy)
        ctx.lineTo(cx, cy + spanY * rp)
        ctx.stroke()
        ctx.setLineDash([])
      }

      const left = cx - (WORD_W * u) / 2
      const sheen = ((t * 0.16) % 1.5) - 0.25
      const gg = ctx.createLinearGradient(left, 0, left + WORD_W * u, 0)
      gg.addColorStop(0, GOLD_DEEP)
      gg.addColorStop(Math.max(0, Math.min(1, sheen - 0.22)), GOLD_MID)
      gg.addColorStop(Math.max(0, Math.min(1, sheen)), GOLD_LIGHT)
      gg.addColorStop(Math.max(0, Math.min(1, sheen + 0.22)), GOLD_MID)
      gg.addColorStop(1, GOLD_DEEP)
      ctx.strokeStyle = gg
      ctx.lineWidth = Math.max(2.2, u * 0.07)
      let spark = null as null | { x: number; y: number; a: number }
      strokes.forEach((s, i) => {
        const f = strokeAt(write, marks[i][0], marks[i][1])
        const gone = erase > 0 ? eraseFrac(erase, i, strokes.length) : 0
        if (f <= 0.0005 || gone >= 0.999) return
        ctx.beginPath()
        tracePart(s, gone, Math.max(gone + 0.0005, f))
        ctx.stroke()
        if (f < 1 && f > 0 && write < 1) {
          const p = pointAt(s, f)
          spark = { x: p[0], y: p[1], a: Math.pow(Math.sin(Math.PI * f), 0.5) }
        }
      })
      if (wear) {
        ctx.globalCompositeOperation = "destination-out"
        ctx.imageSmoothingEnabled = true
        ctx.drawImage(wear, 0, 0, W, H)
        ctx.globalCompositeOperation = "source-over"
      }
      if (spark) {
        const sp = spark as { x: number; y: number; a: number }
        const r = u * 0.2
        const g = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, r)
        g.addColorStop(0, `rgba(255,244,214,${0.95 * sp.a})`)
        g.addColorStop(0.25, `rgba(240,200,120,${0.55 * sp.a})`)
        g.addColorStop(1, "rgba(240,200,120,0)")
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2)
        ctx.fill()
      }

      // ---- the counter
      const c = countAt(t)
      if (c !== lastCount) {
        lastCount = c
        count.textContent = String(c).padStart(3, "0")
        root.setAttribute("aria-valuenow", String(c))
      }
      const op = Math.round(counterAt(t) * 20) / 20
      if (op !== lastOpacity) {
        lastOpacity = op
        count.style.opacity = String(op)
      }

      // ---- the ink
      if (gl) {
        gl.uniform2f(loc.uRes, bg.width, bg.height)
        gl.uniform1f(loc.uT, t)
        gl.uniform1f(loc.uVis, vis)
        gl.uniform1f(loc.uProg, weatherAt(t))
        const sp = spark as null | { x: number; y: number; a: number }
        gl.uniform3f(loc.uSpark, sp ? sp.x / W : 0.5, sp ? 1 - sp.y / H : 0.5, sp ? sp.a : 0)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      } else if (flat) {
        flat.fillStyle = "#070607"
        flat.fillRect(0, 0, bg.width, bg.height)
        const blob = (x: number, y: number, r: number, col: string) => {
          const g = flat.createRadialGradient(x * bg.width, y * bg.height, 0, x * bg.width, y * bg.height, r * bg.width)
          g.addColorStop(0, col)
          g.addColorStop(1, "rgba(0,0,0,0)")
          flat.fillStyle = g
          flat.fillRect(0, 0, bg.width, bg.height)
        }
        const k = weatherAt(t)
        blob(0.05, 0.7, 0.45, `rgba(216,205,204,${0.15 + 0.5 * k})`)
        blob(0.95, 0.08, 0.35, `rgba(216,205,204,${0.1 + 0.4 * k})`)
        blob(0.3, 0.95, 0.4, `rgba(95,18,23,${0.3 + 0.4 * k})`)
        blob(0.78, 0.18, 0.3, `rgba(95,18,23,${0.3 + 0.4 * k})`)
        flat.fillStyle = `rgba(0,0,0,${1 - vis})`
        flat.fillRect(0, 0, bg.width, bg.height)
      }
    }

    let clock = 0
    let finished = false
    let raf = 0
    let last = performance.now()
    const stillOrDriven = () => (timeRef.current !== undefined ? timeRef.current : STILL)
    redrawRef.current = () => {
      if (reduce || timeRef.current !== undefined) draw(stillOrDriven())
    }

    const frame = () => {
      const now = performance.now()
      const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
      last = now
      let t: number
      if (timeRef.current !== undefined) {
        t = timeRef.current
      } else {
        clock += dt * (BEATS.total / Math.max(0.5, durationRef.current))
        if (loopRef.current) {
          clock %= BEATS.total
        } else if (clock >= BEATS.holdEnd) {
          clock = BEATS.holdEnd
          if (!finished) {
            finished = true
            onCompleteRef.current?.()
          }
        }
        t = clock
      }
      draw(t)
      raf = requestAnimationFrame(frame)
    }

    layout()
    const ro = new ResizeObserver(() => {
      layout()
      if (reduce || timeRef.current !== undefined) draw(stillOrDriven())
    })
    ro.observe(root)
    if (reduce) {
      draw(STILL)
    } else {
      raf = requestAnimationFrame(frame)
    }
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      redrawRef.current = null
    }
  }, [])

  return (
    <div
      ref={rootRef}
      className={`grp-root${className ? ` ${className}` : ""}`}
      style={{ height, background: "#070607", color: COUNT_COLOR }}
      role="progressbar"
      aria-label="Loading"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
    >
      <style>{GRP_CSS}</style>
      <canvas ref={bgRef} aria-hidden="true" />
      <canvas ref={fgRef} aria-hidden="true" />
      <span ref={countRef} className="grp-count" aria-hidden="true">
        000
      </span>
    </div>
  )
}
