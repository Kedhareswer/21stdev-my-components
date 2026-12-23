"use client"

import * as React from "react"

// Three pieces in one file: ReededGradient (the shader), LiquidNav (the bar)
// and ReededGradientHero (the page opening that puts them together).

type Palette = { light: string; left: string; middle: string; right: string }
type NavLink = { label: string; href: string }

const FONTS =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400&family=Manrope:wght@500;600&family=Newsreader:ital,opsz,wght@1,6..72,400&display=swap"

const PALETTE: Palette = { light: "#ffffff", left: "#06313c", middle: "#072733", right: "#0c1f2b" }

const LINKS: NavLink[] = [
  { label: "Home", href: "#home" },
  { label: "Our Idea", href: "#idea" },
  { label: "FAQ", href: "#faq" },
  { label: "Pricing", href: "#pricing" },
]

// #region maths
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
// How much of the dark tone shows at depth v (0 top, 1 bottom). Same curve as the shader.
const depth = (v: number) => {
  const s = smooth(-0.2262, 1.2137, v)
  return Math.pow(1 - Math.pow(1 - s, 2.0415), 2.8312)
}
// The tone the copy needs behind it starts 61.7% down the design. When the copy
// starts higher than that, bend the vertical axis so the same tone meets it.
const COPY_AT = 0.617
const bendFor = (copyTop: number) => clamp(Math.log(COPY_AT) / Math.log(clamp(copyTop, 0.1, 0.95)), 0.3, 1.1)
const unitFor = (w: number, h: number) => clamp(Math.min(w / 1440, h / 880), 0.72, 1.5)
// A whole number of ribs across the width, each near 11.5px at 1440.
const ribsFor = (w: number, h: number, rib?: number) =>
  clamp(Math.round(w / Math.max(3, rib || 11.52 * unitFor(w, h))), 1, 1024)

// Half-height of the liquid bar at x. `joins` are the borders between links.
const pillAt = (x: number, joins: number[], half: number, neck: number, slope: number) => {
  const last = joins.length - 1
  if (last < 1 || x < joins[0] || x > joins[last]) return 0
  let near = Infinity
  for (const j of joins) near = Math.min(near, Math.abs(x - j))
  return neck + (half - neck) * smooth(0, slope, near)
}
// Smooth maximum, so a swelling pill pulls its neighbour's edge along with it.
const blend = (a: number, b: number, k: number) => {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1)
  return a + (b - a) * h + k * h * (1 - h)
}

// Everything one frame of the gradient needs. Colours are 0 to 1, `lifts` is one value per rib.
type Rgb = [number, number, number]
type Look = {
  ribs: number
  bend: number
  copy: number
  time: number
  intro: number
  live: number
  pull: number
  lifts: Float32Array
  light: Rgb
  left: Rgb
  middle: Rgb
  right: Rgb
}
const hairline = (w: number, ribs: number) => Math.max(1, Math.round((w / ribs) * 0.174))

// The shader below in plain arithmetic, for browsers without WebGL2. Every line here
// mirrors one there: change both. A rib has one position across the box, so its colours
// are a single ramp: worked out once per rib, then copied to its pixels.
const STEPS = 2048
const LOW = -0.2262
const SPAN = 1.2137 - LOW
const FINE = 512
const tones = { ready: false, deep: new Float32Array(STEPS + 1), edge: new Float32Array(STEPS + 1) }
const paintRibs = (out: Uint32Array, w: number, h: number, a: Look) => {
  const { ribs, time, live, lifts } = a
  const { deep, edge } = tones
  if (!tones.ready)
    for (let i = 0; i <= STEPS; i++) {
      const v = LOW + (i / STEPS) * SPAN
      deep[i] = depth(v)
      edge[i] = 0.094 * (1 - smooth(0.47, 1.02, v)) + 0.05 * (1 - smooth(0.2, 0.56, v)) + 0.009
    }
  tones.ready = true
  const fall = new Float32Array(h)
  const free = new Float32Array(h)
  for (let r = 0; r < h; r++) {
    fall[r] = Math.pow((r + 0.5) / h, a.bend)
    free[r] = smooth(0.02, 0.3, (r + 0.5) / h)
  }
  const [lr, lg, lb] = a.light.map((n) => n * 255)
  const stops = new Float64Array([...a.left, ...a.middle, ...a.right].map((n) => n * 255))
  const glass = new Uint32Array(Math.max(h, FINE + 1))
  const shine = new Uint32Array(glass.length)
  const line = hairline(w, ribs)
  const sway = live * 0.16 * Math.sin(time * 0.19)
  for (let i = 0; i < ribs; i++) {
    const x0 = Math.floor((i * w) / ribs + 0.5)
    const x1 = Math.floor(((i + 1) * w) / ribs + 0.5)
    const x2 = x1 - line
    const x = (i + 0.5) / ribs
    const c = x - 0.5
    const side = smooth(a.copy, a.copy + 0.3, Math.abs(c))
    const wave = Math.sin(x * 5.2 + time * 0.31) * 0.6 + Math.sin(x * 9.1 - time * 0.23 + 1.7) * 0.4
    const drift = live * ((0.045 + 0.055 * side) * wave + 0.045 * (1 - side) + 0.005 * Math.sin(i * 0.7 - time * 0.6))
    const noise = Math.sin(i * 127.1) * 43758.5453
    const p = clamp((a.intro - Math.abs(c) * 1.3 - (noise - Math.floor(noise)) * 0.16) / 2.3, 0, 1)
    const base = ((-0.05 * c - 0.0146) * c - 0.2297) * c * c - 0.0179 * c
    const rise = 1.3 * Math.pow(1 - p, 3)
    const gain = 1 + live * 1.2 * Math.pow(0.5 + 0.5 * Math.sin(x * 6 - time * 0.37), 6)
    const slope = lifts[Math.min(ribs - 1, i + 1)] - lifts[Math.max(0, i - 1)]
    const slant = a.pull * (lifts[i] * 0.075 + slope * 0.2 * Math.min(1, ribs / 125))
    // at rest the ramp follows the rows; a bent rib needs every tone within reach
    const bent = Math.abs(slant) > 0.0015
    const n = bent ? FINE + 1 : h
    for (let s = 0; s < n; s++) {
      const v = bent ? LOW + (s / FINE) * SPAN : fall[s] + base + free[s] * drift - rise
      const t = (v - LOW) / SPAN
      const at = t <= 0 ? 0 : t >= 1 ? STEPS : (t * STEPS + 0.5) | 0
      const k = deep[at]
      const e = edge[at] * gain
      const q = clamp(x + 0.1729 * (v - 1) + sway, 0, 1) * 2
      const from = q < 1 ? 0 : 3
      const f = q < 1 ? q : q - 1
      const cr = lr + (stops[from] + (stops[from + 3] - stops[from]) * f - lr) * k
      const cg = lg + (stops[from + 1] + (stops[from + 4] - stops[from + 1]) * f - lg) * k
      const cb = lb + (stops[from + 2] + (stops[from + 5] - stops[from + 2]) * f - lb) * k
      glass[s] = (255 << 24) | ((cb + 0.5) << 16) | ((cg + 0.5) << 8) | (cr + 0.5)
      shine[s] = (255 << 24) | ((cb + (lb - cb) * e + 0.5) << 16) | ((cg + (lg - cg) * e + 0.5) << 8) | (cr + (lr - cr) * e + 0.5)
    }
    for (let r = 0; r < h; r++) {
      const end = r * w + x1
      const hair = r * w + x2
      let o = r * w + x0
      if (bent) {
        const v = fall[r] + base + free[r] * drift
        const reach = (free[r] * (1 - 0.6 * (1 - side) * smooth(0.5, 0.6, v)) * slant * FINE) / SPAN
        const step = (reach * 2) / (x1 - x0)
        let s = ((v - rise - LOW) / SPAN) * FINE - reach + step / 2 + 0.5
        for (; o < end; o++, s += step) out[o] = (o < hair ? glass : shine)[s <= 0 ? 0 : s >= FINE ? FINE : s | 0]
      } else {
        const g = glass[r]
        const e = shine[r]
        for (; o < hair; o++) out[o] = g
        for (; o < end; o++) out[o] = e
      }
    }
  }
}
// #endregion

const rgb = (hex: string): Rgb => {
  let h = hex.replace("#", "")
  if (h.length === 3) h = h.replace(/./g, "$&$&")
  const n = parseInt(h.slice(0, 6), 16)
  return Number.isNaN(n) ? [0, 0, 0] : [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
const rgba = (hex: string, a: number) => {
  const [r, g, b] = rgb(hex).map((v) => Math.round(v * 255))
  return "rgba(" + r + "," + g + "," + b + "," + a.toFixed(3) + ")"
}
const useIsoLayout = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect
const isStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/* ------------------------------------------------------------------ shader */

const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uSize;      // device pixels
uniform float uRibs,uLine,uBend,uCopy,uTime,uIntro,uLive,uPull;
uniform vec3 uLight,uLeft,uMid,uRight;
uniform sampler2D uLift; // one value per rib
out vec4 o;
float lift(int i){return texelFetch(uLift,ivec2(clamp(i,0,int(uRibs)-1),0),0).r;}
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
  vec2 px=vec2(gl_FragCoord.x,uSize.y-gl_FragCoord.y);
  // Rib edges land on whole device pixels, so every hairline is equally crisp.
  float P=uSize.x/uRibs, i=floor(px.x/P);
  if(px.x<floor(i*P+.5)) i-=1.;
  if(px.x>=floor((i+1.)*P+.5)) i+=1.;
  float a=floor(i*P+.5), b=floor((i+1.)*P+.5);
  float x=clamp((i+.5)/uRibs,0.,1.), l=(px.x-(a+b)*.5)/(b-a)*2., c=x-.5;

  float y=px.y/uSize.y, v=pow(y,uBend);
  float free=smoothstep(.02,.3,y); // the header strip stays calm, so its links stay readable
  v+=((-.05*c-.0146)*c-.2297)*c*c-.0179*c;

  // The level drifts on its own: freely at the sides, calmly behind the copy.
  float side=smoothstep(uCopy,uCopy+.3,abs(c));
  float wave=sin(x*5.2+uTime*.31)*.6+sin(x*9.1-uTime*.23+1.7)*.4;
  v+=free*uLive*(mix(.045,.1,side)*wave+mix(.045,0.,side)+.005*sin(i*.7-uTime*.6));

  // Ribs near the pointer refract harder: each one shows the gradient at a slant.
  // The slant evens out across a rib, so the tone never follows the pointer.
  int n=int(i);
  float L=lift(n), S=lift(n+1)-lift(n-1);
  float calm=1.-.6*(1.-side)*smoothstep(.5,.6,v);
  v+=free*calm*uPull*l*(L*.075+S*.2*min(1.,uRibs/125.));

  // Opening: the level climbs rib by rib, from the middle outwards.
  float p=clamp((uIntro-abs(c)*1.3-hash(i)*.16)/2.3,0.,1.);
  v-=1.3*pow(1.-p,3.);

  float s=smoothstep(-.2262,1.2137,v);
  float k=pow(1.-pow(1.-s,2.0415),2.8312);
  float q=clamp(x+.1729*(v-1.)+uLive*.16*sin(uTime*.19),0.,1.);
  vec3 deep=q<.5?mix(uLeft,uMid,q*2.):mix(uMid,uRight,q*2.-1.);
  vec3 col=mix(uLight,deep,k);

  float edge=.094*(1.-smoothstep(.47,1.02,v))+.05*(1.-smoothstep(.2,.56,v))+.009;
  edge*=1.+uLive*1.2*pow(.5+.5*sin(x*6.-uTime*.37),6.);
  if(px.x>b-uLine) col=mix(col,uLight,edge);
  o=vec4(col+(grain(gl_FragCoord.xy)-.5)/255.,1.);
}`

type Scene = { size: (w: number, h: number, dpr: number) => void; draw: (a: Look) => void; free: () => void }

function makeScene(canvas: HTMLCanvasElement): Scene | null {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" })
  if (!gl || gl.isContextLost()) return null
  const prog = gl.createProgram()!
  for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as [number, string][]) {
    const sh = gl.createShader(type)
    if (!sh) return null
    gl.shaderSource(sh, text)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null
    gl.attachShader(prog, sh)
    gl.deleteShader(sh)
  }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  const at: Record<string, WebGLUniformLocation | null> = {}
  const loc = (n: string) => (n in at ? at[n] : (at[n] = gl.getUniformLocation(prog, n)))
  const set = (n: string, v: number) => gl.uniform1f(loc(n), v)
  return {
    size: (w, h, dpr) => {
      canvas.width = Math.max(1, Math.round(w * dpr))
      canvas.height = Math.max(1, Math.round(h * dpr))
    },
    draw: (a) => {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, a.lifts.length, 1, 0, gl.RED, gl.FLOAT, a.lifts)
      set("uRibs", a.ribs)
      set("uLine", hairline(canvas.width, a.ribs))
      set("uBend", a.bend)
      set("uCopy", a.copy)
      set("uTime", a.time)
      set("uIntro", a.intro)
      set("uLive", a.live)
      set("uPull", a.pull)
      gl.uniform3fv(loc("uLight"), a.light)
      gl.uniform3fv(loc("uLeft"), a.left)
      gl.uniform3fv(loc("uMid"), a.middle)
      gl.uniform3fv(loc("uRight"), a.right)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(loc("uSize"), canvas.width, canvas.height)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    free: () => {
      gl.deleteTexture(tex)
      gl.deleteVertexArray(vao)
      gl.deleteProgram(prog)
    },
  }
}

// The same picture without WebGL2. Full width, so ribs and hairlines stay crisp, but a
// fifth of the height: down a rib the tones are smooth, and the browser stretches them.
function makeFlatScene(canvas: HTMLCanvasElement): Scene | null {
  const ctx = canvas.getContext("2d", { alpha: false })
  if (!ctx) return null
  let image = null as ImageData | null
  let out = new Uint32Array(0)
  return {
    size: (w, h, dpr) => {
      canvas.width = Math.max(1, Math.round(w * dpr))
      canvas.height = Math.round(clamp(h / 5, 100, 240))
      image = ctx.createImageData(canvas.width, canvas.height)
      out = new Uint32Array(image.data.buffer)
    },
    draw: (a) => {
      if (!image) return
      paintRibs(out, canvas.width, canvas.height, a)
      ctx.putImageData(image, 0, 0)
    },
    free: () => {},
  }
}

export interface ReededGradientProps {
  /** `light` fills the top; `left`, `middle` and `right` are the deep tones at the bottom (hex). */
  palette?: Partial<Palette>
  /** Speed of the drift. 0 holds the gradient still. */
  speed?: number
  /** How strongly ribs near the pointer bend the gradient. 0 turns it off. */
  pull?: number
  /** Rib width in px. Left out, it scales with the box (about 11.5px at 1440 wide). */
  rib?: number
  /** Where light copy starts (0 top to 1 bottom). The dark always reaches this line. */
  copyTop?: number
  /** Width of that copy as a share of the box; the drift stays calmer behind it. */
  copyWidth?: number
  /** Play the opening, where the dark climbs up the ribs. */
  intro?: boolean
  /** Hold the opening at its first frame. */
  paused?: boolean
  height?: number | string
  className?: string
  style?: React.CSSProperties
}

export function ReededGradient({
  palette,
  speed = 1,
  pull = 1,
  rib,
  copyTop = COPY_AT,
  copyWidth = 0.42,
  intro = true,
  paused = false,
  height = "100svh",
  className = "",
  style,
}: ReededGradientProps) {
  const { light, left, middle, right } = { ...PALETTE, ...palette }
  const box = React.useRef(null as HTMLDivElement | null)
  const glass = React.useRef(null as HTMLCanvasElement | null)
  const plain = React.useRef(null as HTMLCanvasElement | null)
  // "css" is only for before the first frame, or a browser with no canvas at all
  const [mode, setMode] = React.useState("css" as "css" | "webgl" | "canvas")
  const opts = React.useRef({ light, left, middle, right, speed, pull, rib, copyTop, copyWidth, paused })
  opts.current = { light, left, middle, right, speed, pull, rib, copyTop, copyWidth, paused }
  const redraw = React.useRef(() => {})

  // Start on the light tone, so the dark never flashes up before the opening.
  useIsoLayout(() => {
    if (!isStill()) setMode("canvas")
  }, [])

  React.useEffect(() => {
    const el = box.current!
    const cv = glass.current!
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    let scene = null as Scene | null
    let onCpu = false
    let raf = 0
    let last = 0
    let seen = true
    let time = 0
    let opening = intro ? 0 : 9
    let live = 0
    let stirred = false
    let w = 0
    let h = 0
    let lifts = new Float32Array(1)
    let mouse = null as { x: number; y: number } | null

    const resize = () => {
      w = el.clientWidth
      h = el.clientHeight
      if (w && h) scene?.size(w, h, Math.min(2, window.devicePixelRatio || 1))
    }
    // Two canvases, because one that has held WebGL can never be drawn on in 2D.
    const pick = (gl: boolean) => {
      scene = gl ? makeScene(cv) : null
      onCpu = !scene
      scene = scene || makeFlatScene(plain.current!)
      setMode(!scene ? "css" : onCpu ? "canvas" : "webgl")
      resize()
    }

    const paint = () => {
      if (!scene || !w || !h) return
      const o = opts.current
      const still = media.matches
      const ribs = ribsFor(w, h, o.rib)
      if (lifts.length !== ribs) lifts = new Float32Array(ribs)
      scene.draw({
        ribs,
        lifts,
        time,
        bend: bendFor(o.copyTop),
        copy: o.copyWidth / 2,
        intro: still ? 9 : opening,
        live: still ? 0 : smooth(0, 1, live),
        pull: still ? 0 : o.pull,
        light: rgb(o.light),
        left: rgb(o.left),
        middle: rgb(o.middle),
        right: rgb(o.right),
      })
    }
    const frame = (now: number) => {
      raf = 0
      // On the processor the slow drift only needs half the frames; motion you cause gets them all.
      if (onCpu && opening > 3.2 && !stirred && now - last < 30) return wake()
      const real = last ? clamp((now - last) / 1000, 0, 0.6) : 0
      const dt = Math.min(real, 0.05)
      last = now
      const o = opts.current
      // The opening keeps real time, so the dark is always there before the copy is.
      if (!o.paused) opening = Math.min(9, opening + real)
      if (opening > 2.4 && o.speed > 0) live = Math.min(1, live + dt / 5)
      time += dt * o.speed
      const n = lifts.length
      const spread = Math.max(5, n * 0.075)
      const amount = mouse ? smooth(0.05, 0.35, mouse.y) : 0
      stirred = amount > 0
      for (let i = 0; i < n; i++) {
        const d = mouse ? (i + 0.5 - mouse.x * n) / spread : 0
        const want = amount * Math.exp(-d * d)
        // quick enough to follow a hand, slow to let go, so a sweep leaves a wake
        lifts[i] += (want - lifts[i]) * (1 - Math.exp(-dt / (want > lifts[i] ? 0.32 : 1.15)))
        if (lifts[i] > 0.004) stirred = true
      }
      paint()
      wake()
    }
    const wake = () => {
      if (!raf && seen && scene && !media.matches) raf = requestAnimationFrame(frame)
    }
    const restart = () => {
      last = 0
      if (media.matches) paint()
      else wake()
    }
    redraw.current = () => {
      if (!raf) paint()
    }

    const size = new ResizeObserver(() => {
      resize()
      paint()
    })
    pick(true)
    size.observe(el)
    const view = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (seen) restart()
      else {
        cancelAnimationFrame(raf)
        raf = 0
      }
    })
    view.observe(el)

    // On the window, so copy and links lying over the gradient don't block it.
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width
      const y = (e.clientY - r.top) / r.height
      mouse = x >= 0 && x <= 1 && y >= 0 && y <= 1 ? { x, y } : null
    }
    const leave = () => (mouse = null)
    const lift = (e: PointerEvent) => e.pointerType !== "mouse" && leave()
    const lost = (e: Event) => {
      // carry on in 2D from the same moment, and go back if the browser gives WebGL back
      e.preventDefault()
      pick(false)
      paint()
      restart()
    }
    const back = () => {
      pick(true)
      paint()
      restart()
    }
    window.addEventListener("pointermove", move, { passive: true })
    window.addEventListener("pointerup", lift)
    window.addEventListener("pointercancel", leave)
    document.documentElement.addEventListener("pointerleave", leave)
    cv.addEventListener("webglcontextlost", lost)
    cv.addEventListener("webglcontextrestored", back)
    media.addEventListener("change", restart)
    return () => {
      cancelAnimationFrame(raf)
      size.disconnect()
      view.disconnect()
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", lift)
      window.removeEventListener("pointercancel", leave)
      document.documentElement.removeEventListener("pointerleave", leave)
      cv.removeEventListener("webglcontextlost", lost)
      cv.removeEventListener("webglcontextrestored", back)
      media.removeEventListener("change", restart)
      scene?.free()
    }
  }, [intro])

  React.useEffect(() => redraw.current(), [light, left, middle, right, pull, rib, copyTop, copyWidth])

  // The same tone curve as CSS, for before the first frame and without scripts.
  const fallback = React.useMemo(() => {
    const g = bendFor(copyTop)
    const stops = Array.from({ length: 13 }, (_, i) => rgba(light, 1 - depth(Math.pow(i / 12, g) - 0.02)) + " " + ((i / 12) * 100).toFixed(1) + "%")
    return "linear-gradient(180deg," + stops.join(",") + "),linear-gradient(90deg," + [left, middle, right].join(",") + ")"
  }, [light, left, middle, right, copyTop])

  return (
    <div
      ref={box}
      aria-hidden="true"
      className={"rgh-glass " + className}
      style={{ position: "relative", overflow: "hidden", height, background: intro && mode !== "css" ? light : fallback, ...style }}
    >
      <style>{CSS}</style>
      {mode === "css" && <span className="rgh-flat" style={{ "--rib": (rib || 11.52) + "px", "--l": light } as React.CSSProperties} />}
      <canvas ref={plain} style={{ visibility: mode === "canvas" ? "visible" : "hidden" }} />
      <canvas ref={glass} style={{ visibility: mode === "webgl" ? "visible" : "hidden" }} />
    </div>
  )
}

/* --------------------------------------------------------------------- nav */

export interface LiquidNavProps {
  links?: NavLink[]
  /** Your mark. Defaults to a four-point star. */
  logo?: React.ReactNode
  logoLabel?: string
  logoHref?: string
  actionIcon?: React.ReactNode
  actionLabel?: string
  actionHref?: string
  /** Text and icon colour. The pills are a tint of it. */
  ink?: string
  /** Hold the build-in at its first frame. */
  paused?: boolean
  className?: string
  style?: React.CSSProperties
}

const STAR = "M22 0C22.7 6.5 23.3 11 23.7 13.6 28 14.1 35 14.6 44 15 35 15.4 28 15.9 23.7 16.4 23.3 19 22.7 23.5 22 30 21.3 23.5 20.7 19 20.3 16.4 16 15.9 9 15.4 0 15 9 14.6 16 14.1 20.3 13.6 20.7 11 21.3 6.5 22 0Z"
const PHONE =
  "M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24 11.4 11.4 0 0 0 3.57.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02z"

export function LiquidNav({
  links = LINKS,
  logo,
  logoLabel = "Home",
  logoHref = "#home",
  actionIcon,
  actionLabel = "Call us",
  actionHref = "#call",
  ink = "#0b1d26",
  paused = false,
  className = "",
  style,
}: LiquidNavProps) {
  const list = React.useRef(null as HTMLUListElement | null)
  const skin = React.useRef(null as SVGSVGElement | null)
  const id = "rgh" + React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const held = React.useRef(paused)
  held.current = paused
  const go = React.useRef(() => {})
  const names = links.map((l) => l.label).join("|")

  useIsoLayout(() => {
    const ul = list.current!
    const svg = skin.current!
    const [bar, blob] = Array.from(svg.querySelectorAll("path"))
    const [barFill, blobFill] = Array.from(svg.querySelectorAll("linearGradient"))
    const items = Array.from(ul.querySelectorAll("a"))
    if (!items.length) return
    let joins = [] as number[]
    let half = 20
    let pad = 6
    let raf = 0
    let last = 0
    let open = isStill() ? 9 : 0
    let on = -1
    let down = false
    let ready = false
    // the swelling: its two edges travel at different speeds, which stretches it
    const b = { l: 0, r: 0, s: 0 }

    const measure = () => {
      const w = ul.offsetWidth
      const h = ul.offsetHeight
      half = h / 2
      pad = Math.ceil(half * 0.3)
      joins = items.map((a) => (a.parentElement as HTMLElement).offsetLeft).concat(w)
      svg.setAttribute("viewBox", [-pad, -half - pad, w + pad * 2, h + pad * 2].join(" "))
      svg.style.inset = -pad + "px"
      svg.style.width = w + pad * 2 + "px"
      svg.style.height = h + pad * 2 + "px"
      const first = joins[1] - joins[0]
      const end = w - joins[joins.length - 2]
      // pills are palest at the joins, and the two outer ends dissolve
      const stops = [[0, 0], [first * 0.3, 0.35], [first * 0.5, 0.62], [first * 0.8, 1]]
      joins.slice(1, -1).forEach((j, i) => {
        const r = Math.min(half, (joins[i + 2] - j) * 0.45, (j - joins[i]) * 0.45)
        stops.push([j - r, 1], [j, 0.55], [j + r, 1])
      })
      stops.push([w - end * 0.8, 1], [w - end * 0.5, 0.62], [w - end * 0.3, 0.35], [w, 0])
      if (items.length === 1) stops.splice(4, 1)
      barFill.setAttribute("x2", String(w))
      barFill.innerHTML = stops
        .sort((p, q) => p[0] - q[0])
        .map(([x, a]) => '<stop offset="' + x / w + '" stop-color="' + "currentColor" + '" stop-opacity="' + (a * 0.052).toFixed(4) + '"/>')
        .join("")
      paint()
    }
    const outline = (from: number, to: number, f: (x: number) => number) => {
      const n = Math.max(24, Math.round((to - from) / 2.5))
      let top = ""
      let low = ""
      for (let i = 0; i <= n; i++) {
        const x = from + ((to - from) * i) / n
        const y = Math.max(0, f(x))
        top += (i ? "L" : "M") + x.toFixed(2) + " " + (-y).toFixed(2)
        low = "L" + x.toFixed(2) + " " + y.toFixed(2) + low
      }
      return top + low + "Z"
    }
    const paint = () => {
      const w = joins[joins.length - 1]
      const slope = half * 1.13
      const neck = half * 0.42
      const mid = w / 2
      // a drop: round ends, and it thins while it is stretched between two links
      const rest = on >= 0 ? joins[on + 1] - joins[on] : b.r - b.l
      const thin = Math.pow(clamp(rest / Math.max(1, b.r - b.l), 0.3, 1), 0.7)
      const cap = (d: number) => {
        const t = 1 - clamp(d / (slope * 1.05), 0, 1)
        return Math.sqrt(1 - t * t)
      }
      const swell = (x: number) => (b.s > 0.001 ? (half + pad * 0.62) * cap(x - b.l + slope * 0.3) * cap(b.r + slope * 0.3 - x) * thin * b.s : 0)
      const base = (x: number) => pillAt(x, joins, half, neck, slope) * smooth(0, 1, (open - (Math.abs(x - mid) / mid) * 0.45) / 0.9)
      bar.setAttribute("d", outline(0, w, (x) => (b.s > 0.001 ? blend(base(x), swell(x), half * 0.22 * b.s) : base(x))))
      const from = Math.max(-pad, b.l - slope * 0.3)
      const to = Math.min(w + pad, b.r + slope * 0.3)
      if (b.s > 0.001 && to > from) {
        blob.setAttribute("d", outline(from, to, swell))
        blobFill.setAttribute("x1", String(from))
        blobFill.setAttribute("x2", String(to))
      }
      blob.style.opacity = String(b.s)
    }
    const frame = (now: number) => {
      raf = 0
      const real = last ? clamp((now - last) / 1000, 0, 0.6) : 0
      const dt = Math.min(real, 0.05)
      last = now
      // real time, so a slow machine isn't left with thin, half-grown pills
      if (!held.current) open = Math.min(9, open + real)
      const to = on >= 0 ? { l: joins[on], r: joins[on + 1] } : null
      const ease = (tau: number) => 1 - Math.exp(-dt / tau)
      let busy = open < 1.4
      if (to) {
        const right = to.l + to.r > b.l + b.r
        b.l += (to.l - b.l) * ease(right ? 0.21 : 0.12)
        b.r += (to.r - b.r) * ease(right ? 0.12 : 0.21)
        busy = busy || Math.abs(to.l - b.l) + Math.abs(to.r - b.r) > 0.1
      }
      const s = to ? (down ? 0.72 : 1) : 0
      b.s += (s - b.s) * ease(to ? 0.18 : 0.26)
      if (Math.abs(s - b.s) > 0.002) busy = true
      else b.s = s
      paint()
      if (busy) wake()
      else last = 0
    }
    const wake = () => {
      if (raf) return
      raf = requestAnimationFrame(frame)
    }
    go.current = () => {
      last = 0
      wake()
    }
    const aim = (i: number) => {
      if (i === on) return
      if (i >= 0 && b.s < 0.03) {
        // swell out of the middle of the pill instead of sliding in from the last one
        const c = (joins[i] + joins[i + 1]) / 2
        const r = (joins[i + 1] - joins[i]) * 0.28
        b.l = c - r
        b.r = c + r
      }
      on = i
      if (isStill()) {
        if (i >= 0) {
          b.l = joins[i]
          b.r = joins[i + 1]
        }
        b.s = i >= 0 ? 1 : 0
        paint()
      } else wake()
    }
    const of = (t: EventTarget | null) => items.findIndex((a) => a.contains(t as Node))
    const focused = () => {
      const i = of(document.activeElement)
      return i >= 0 && items[i].matches(":focus-visible") ? i : -1
    }
    const over = (e: PointerEvent) => e.pointerType === "mouse" && of(e.target) >= 0 && aim(of(e.target))
    const out = () => {
      down = false
      aim(focused())
    }
    const press = (e: PointerEvent) => {
      if (of(e.target) < 0) return
      down = true
      aim(of(e.target))
      wake()
    }
    const release = (e: PointerEvent) => {
      if (!down) return
      down = false
      if (e.pointerType !== "mouse") aim(focused())
      wake()
    }
    const focus = () => focused() >= 0 && aim(focused())
    const blur = (e: FocusEvent) => of(e.relatedTarget) < 0 && aim(-1)
    ul.addEventListener("pointerover", over)
    ul.addEventListener("pointerleave", out)
    ul.addEventListener("pointerdown", press)
    window.addEventListener("pointerup", release)
    window.addEventListener("pointercancel", release)
    ul.addEventListener("focusin", focus)
    ul.addEventListener("focusout", blur)
    const size = new ResizeObserver(() => {
      if (ready) {
        measure()
        if (on >= 0) {
          b.l = joins[on]
          b.r = joins[on + 1]
          paint()
        }
      }
      ready = true
    })
    measure()
    items.forEach((a) => size.observe(a))
    wake()
    return () => {
      cancelAnimationFrame(raf)
      size.disconnect()
      ul.removeEventListener("pointerover", over)
      ul.removeEventListener("pointerleave", out)
      ul.removeEventListener("pointerdown", press)
      window.removeEventListener("pointerup", release)
      window.removeEventListener("pointercancel", release)
      ul.removeEventListener("focusin", focus)
      ul.removeEventListener("focusout", blur)
    }
  }, [names])

  React.useEffect(() => {
    if (!paused) go.current()
  }, [paused])

  return (
    <div className="rgh-bar">
      <header className={"rgh-nav " + className} data-wait={paused || undefined} style={{ "--ink": ink, ...style } as React.CSSProperties}>
        <link rel="stylesheet" href={FONTS} />
        <style>{CSS}</style>
        <a className="rgh-logo" href={logoHref} aria-label={logoLabel}>
          {logo || (
            <svg viewBox="0 0 44 30" aria-hidden="true">
              <path d={STAR} fill="currentColor" />
            </svg>
          )}
        </a>
        <nav aria-label="Main">
          <ul ref={list}>
            <svg ref={skin} className="rgh-skin" aria-hidden="true">
              <defs>
                <linearGradient id={id + "a"} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="0" />
                <linearGradient id={id + "b"} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="currentColor" stopOpacity="0" />
                  <stop offset=".28" stopColor="currentColor" stopOpacity=".07" />
                  <stop offset=".72" stopColor="currentColor" stopOpacity=".07" />
                  <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path fill={"url(#" + id + "a)"} />
              <path fill={"url(#" + id + "b)"} />
            </svg>
            {links.map((l, i) => (
              <li key={l.label + i} style={{ "--i": Math.abs(i - (links.length - 1) / 2) } as React.CSSProperties}>
                <a href={l.href}>
                  <span>{l.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a className="rgh-call" href={actionHref} aria-label={actionLabel}>
          {actionIcon || (
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={PHONE} fill="currentColor" />
            </svg>
          )}
        </a>
      </header>
    </div>
  )
}

/* -------------------------------------------------------------------- hero */

export interface ReededGradientHeroProps {
  /** Wrap words in asterisks to set them in the italic serif. */
  title?: string
  /** Small pill above the title. The default count is a placeholder; use your own or pass "". */
  badge?: string
  /** `\n` starts a new line. */
  description?: string
  ctaLabel?: string
  ctaHref?: string
  nav?: LiquidNavProps
  gradient?: Omit<ReededGradientProps, "height" | "copyTop" | "copyWidth" | "paused" | "className" | "style">
  height?: number | string
  className?: string
}

export function ReededGradientHero({
  title = "Notes into *Knowledge*",
  badge = "1,234 people on the waitlist",
  description = "Drop in the messy pages. Get one clear answer back.\nIt reads every note you keep and links the ones that belong together.",
  ctaLabel = "Save a spot",
  ctaHref = "#join",
  nav,
  gradient,
  height = "100svh",
  className = "",
}: ReededGradientHeroProps) {
  const root = React.useRef(null as HTMLElement | null)
  const copy = React.useRef(null as HTMLDivElement | null)
  const [at, setAt] = React.useState({ top: COPY_AT, width: 0.42 })
  const [wait, setWait] = React.useState(true)

  useIsoLayout(() => {
    const measure = () => {
      const h = root.current!.clientHeight
      const w = root.current!.clientWidth
      const top = copy.current!.offsetTop / h
      const width = Math.min(1, copy.current!.offsetWidth / w)
      setAt((p) => (Math.abs(p.top - top) + Math.abs(p.width - width) < 0.002 ? p : { top, width }))
    }
    measure()
    const size = new ResizeObserver(measure)
    size.observe(root.current!)
    size.observe(copy.current!)
    return () => size.disconnect()
  }, [])

  // Hold the opening until the type is ready, but never for long.
  React.useEffect(() => {
    let done = false
    const start = () => {
      if (!done) setWait(false)
      done = true
    }
    const cap = setTimeout(start, 1600)
    const faces = ["500 40px Manrope", "italic 400 40px Newsreader", "400 14px Inter"]
    const load = () => Promise.all(faces.map((f) => document.fonts.load(f))).then((r) => r.every((x) => x.length) && start(), () => {})
    const link = document.querySelector('link[href="' + FONTS + '"]')
    link?.addEventListener("load", load)
    load()
    return () => {
      done = true
      clearTimeout(cap)
      link?.removeEventListener("load", load)
    }
  }, [])

  let beat = 0
  const step = () => ({ "--d": (1.15 + beat++ * 0.16).toFixed(2) + "s" }) as React.CSSProperties
  return (
    <section ref={root} className={"rgh-hero " + className} data-wait={wait || undefined} style={{ height }}>
      <style>{CSS}</style>
      <ReededGradient {...gradient} copyTop={at.top} copyWidth={at.width} paused={wait} height="auto" style={{ position: "absolute", inset: 0 }} />
      <LiquidNav {...nav} paused={wait} />
      <div className="rgh-copy" ref={copy}>
        <i className="rgh-dot" style={step()} />
        {badge && (
          <p className="rgh-badge" style={step()}>
            <span>{badge}</span>
          </p>
        )}
        <h1>
          {title.split(/(\*[^*]+\*)/).filter((t) => t.trim()).map((t, i) => {
            const em = t.startsWith("*")
            const Tag = em ? "em" : "b"
            return (
              <React.Fragment key={i}>
                {i > 0 && " "}
                <Tag style={step()}>
                  <span>{t.replace(/\*/g, "").trim()}</span>
                </Tag>
              </React.Fragment>
            )
          })}
        </h1>
        <p className="rgh-line">
          {description.split("\n").map((t, i) => (
            <span key={i} style={step()}>
              {t + " "}
            </span>
          ))}
        </p>
        {ctaLabel && (
          <span className="rgh-rise" style={step()}>
            <a className="rgh-cta" href={ctaHref}>
              <span>{ctaLabel}</span>
            </a>
          </span>
        )}
      </div>
    </section>
  )
}

/* One design px (--u) is 1px in a 1440 x 880 box and scales with the box. */
const CSS = `
.rgh-glass canvas{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;display:block}
.rgh-flat{position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(var(--rib) - 2px),var(--l) calc(var(--rib) - 2px) var(--rib));opacity:.11;-webkit-mask:linear-gradient(#000 60%,transparent);mask:linear-gradient(#000 60%,transparent)}
.rgh-nav,.rgh-copy{--u:clamp(.72px,min(100cqw / 1440,100cqh / 880),1.5px);--out:cubic-bezier(.22,.8,.2,1);box-sizing:border-box;-webkit-font-smoothing:antialiased}
.rgh-bar{position:relative;z-index:2;container-type:inline-size}
.rgh-nav{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;width:100%;padding:calc(71 * var(--u) - 22px) calc(48 * var(--u)) 0;color:var(--ink);font:400 max(14px,calc(14 * var(--u)))/1 Inter,ui-sans-serif,system-ui,sans-serif}
.rgh-nav a{color:inherit;text-decoration:none;outline:none;-webkit-tap-highlight-color:transparent}
.rgh-logo{justify-self:start;display:grid;place-items:center start;min-width:44px;height:44px;border-radius:10px}
.rgh-logo svg{display:block;width:calc(43 * max(.85px,var(--u)));height:auto;max-width:none;transition:transform 1.1s var(--out)}
.rgh-call{justify-self:end;position:relative;display:grid;place-items:center;width:max(44px,calc(43 * var(--u)));height:max(44px,calc(43 * var(--u)));border-radius:50%}
.rgh-call::before{content:"";position:absolute;inset:0;border-radius:50%;background:currentColor;opacity:.048;transition:opacity .5s var(--out),transform .7s var(--out)}
.rgh-call svg{position:relative;display:block;width:max(20px,calc(19.6 * var(--u)));height:auto;max-width:none;transition:transform .7s var(--out)}
.rgh-nav nav{min-width:0}
.rgh-nav ul{position:relative;display:flex;margin:0;padding:0;list-style:none;height:max(41px,calc(41 * var(--u)))}
.rgh-skin{position:absolute;overflow:visible;max-width:none;pointer-events:none}
.rgh-nav li{position:relative;display:flex;margin:0;padding:0}
.rgh-nav li a{display:flex;align-items:center;padding:0 calc(27.5 * var(--u));white-space:nowrap}
.rgh-nav li span{display:block;transition:transform .45s var(--out)}
.rgh-nav li a:active span{transform:scale(.95)}
@media (hover:hover){
.rgh-logo:hover svg{transform:rotate(180deg)}
.rgh-call:hover::before{opacity:.1;transform:scale(1.12)}
.rgh-call:hover svg{transform:rotate(-14deg)}
}
.rgh-logo:active svg{transform:scale(.9)}
.rgh-call:active::before{opacity:.14;transform:scale(.96)}
.rgh-call:active svg{transform:scale(.92)}
.rgh-nav li a:focus-visible{border-radius:999px;box-shadow:inset 0 0 0 2px var(--ink)}
.rgh-logo:focus-visible,.rgh-call:focus-visible{box-shadow:0 0 0 2px #fff,0 0 0 4px var(--ink)}

.rgh-hero{position:relative;overflow:hidden;width:100%;min-height:400px;container-type:size;background:#fff;text-align:center}
.rgh-copy{position:absolute;z-index:1;left:0;right:0;bottom:calc(53 * var(--u));margin:0 auto;display:flex;flex-direction:column;align-items:center;width:max-content;max-width:calc(100% - 40px);color:#fff}
.rgh-dot{display:block;width:6px;width:round(calc(6.6 * var(--u)),2px);aspect-ratio:1;border-radius:50%;background:#fff}
.rgh-badge{margin:calc(22 * var(--u)) 0 0;padding:0 calc(13.6 * var(--u));height:max(28px,calc(32 * var(--u)));display:flex;align-items:center;border-radius:99px;background:rgba(255,255,255,.055);-webkit-backdrop-filter:blur(7px);backdrop-filter:blur(7px);font:400 max(12.2px,calc(12.2 * var(--u)))/1 Inter,ui-sans-serif,system-ui,sans-serif}
.rgh-copy h1{margin:calc(15 * var(--u)) 0 0;font-size:min(9.8cqw,max(38px,calc(69 * var(--u))));line-height:1.12;font-weight:500;letter-spacing:-.041em;text-wrap:balance}
.rgh-copy h1 b,.rgh-copy h1 em{display:inline-block;font-family:Manrope,ui-sans-serif,system-ui,sans-serif;font-weight:500;font-style:normal;clip-path:inset(-.06em -.12em -.2em)}
.rgh-copy h1 em{font-family:Newsreader,Georgia,serif;font-style:italic;font-weight:400;font-variation-settings:"opsz" 38;letter-spacing:-.011em}
.rgh-copy h1 span{display:block}
.rgh-line{margin:calc(11 * var(--u)) 0 0;font:400 max(14px,calc(13.7 * var(--u)))/1.35 Inter,ui-sans-serif,system-ui,sans-serif;color:rgba(255,255,255,.72);text-wrap:balance}
.rgh-line span{display:block}
.rgh-rise{display:block;margin-top:calc(22 * var(--u))}
.rgh-cta{position:relative;isolation:isolate;overflow:hidden;display:flex;align-items:center;height:max(44px,calc(49 * var(--u)));padding:0 max(22px,calc(25.5 * var(--u)));border-radius:99px;background:#fff;color:#07141b;font:600 max(15px,calc(15.3 * var(--u)))/1 Manrope,ui-sans-serif,system-ui,sans-serif;text-decoration:none;outline:none;transition:transform .7s var(--out),box-shadow .7s var(--out);-webkit-tap-highlight-color:transparent}
.rgh-cta::before{content:"";position:absolute;inset:0;z-index:-1;background:repeating-linear-gradient(90deg,transparent 0 6px,rgba(255,255,255,.55) 6px 7px),linear-gradient(#fff 12%,#a9c0c6);transform:translateY(101%);transition:transform .8s var(--out)}
@media (hover:hover){.rgh-cta:hover{transform:scale(1.035);box-shadow:0 14px 34px -12px rgba(0,12,18,.7)}.rgh-cta:hover::before{transform:none}}
.rgh-cta:focus-visible{box-shadow:0 0 0 3px #0b2733,0 0 0 5px #fff}
.rgh-cta:focus-visible::before{transform:none}
.rgh-cta:active{transform:scale(.975);transition-duration:.25s}

@keyframes rgh-in{from{opacity:0}}
@keyframes rgh-up{from{opacity:0;transform:translateY(14px)}}
@keyframes rgh-mask{from{transform:translateY(130%)}}
@keyframes rgh-open{from{clip-path:inset(0 50% round 99px)}to{clip-path:inset(0 0% round 99px)}}
.rgh-logo,.rgh-call{animation:rgh-in .9s .1s both}
.rgh-nav li{animation:rgh-in .8s calc(.35s + var(--i) * .16s) both}
.rgh-dot{animation:rgh-up .9s var(--d) var(--out,ease) both}
.rgh-badge{animation:rgh-open 1s var(--d) var(--out) both}
.rgh-badge span{animation:rgh-in .7s calc(var(--d) + .3s) both}
.rgh-copy h1 span{animation:rgh-mask 1.15s var(--d) var(--out) both}
.rgh-line span,.rgh-rise{animation:rgh-up 1s var(--d) var(--out) both}
.rgh-hero[data-wait] :is(a,li,i,p,span),.rgh-nav[data-wait] :is(a,li){animation-play-state:paused}

@container (max-width:640px){
.rgh-nav{grid-template-columns:1fr 1fr;padding:18px 20px 0;row-gap:12px}
.rgh-nav nav{grid-column:1/-1;grid-row:2;justify-self:center}
.rgh-nav ul{height:44px}
.rgh-nav li a{padding:0 17px}
.rgh-copy{bottom:max(28px,4.5cqh);width:calc(100% - 40px)}
.rgh-line{font-size:15px;line-height:1.45;max-width:34ch}
.rgh-line span{display:inline}
.rgh-line{animation:rgh-up 1s 1.8s cubic-bezier(.22,.8,.2,1) both}
.rgh-line span{animation:none}
.rgh-badge{margin-top:18px}
.rgh-copy h1{margin-top:14px}
.rgh-line{margin-top:12px}
.rgh-rise{margin-top:22px}
.rgh-cta{height:48px}
}
@container (min-width:560px) and (max-height:520px){
.rgh-nav{grid-template-columns:1fr auto}
.rgh-nav nav{grid-column:1/-1;grid-row:1;justify-self:center}
.rgh-logo{grid-column:1;grid-row:1;justify-self:end;margin-right:10px}
.rgh-call{grid-column:2;grid-row:1}
}
@media (scripting:none){.rgh-hero *{animation:none!important}}
@media (prefers-reduced-motion:reduce){.rgh-nav *,.rgh-copy *,.rgh-copy *::before,.rgh-call::before{animation:none!important;transition:none!important}}
`

export default ReededGradientHero
