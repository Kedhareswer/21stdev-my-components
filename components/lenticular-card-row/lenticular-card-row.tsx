"use client"

import * as React from "react"

/**
 * Lenticular Card Row: a sliding row of flat, ribbed cards. Each card holds two
 * pictures and turns from one to the other, rib by rib, as it passes the middle.
 */

export type LenticularCard = {
  /** The picture you see at the sides. Portrait, 3:4. */
  image: string
  /** The picture it turns into in the middle. */
  altImage: string
  title: string
  note?: string
  /** Makes the caption a link. */
  href?: string
}

export type LenticularCardRowProps = {
  /** Up to eight cards. The row loops. */
  cards?: LenticularCard[]
  /** Headline above the row. */
  heading?: string
  /** Seconds between slides; 0 turns autoplay off. */
  interval?: number
  /** Page colour and text colour (hex). */
  background?: string
  ink?: string
  /** Any CSS length. */
  height?: number | string
  className?: string
  style?: React.CSSProperties
}

const SITE = "https://kedhar-components.pages.dev/"
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Archivo:wght@600;700&display=swap"
const MAX = 8
const CARDS: LenticularCard[] = [
  { image: SITE + "lenticular-card-row/lamp-off.webp", altImage: SITE + "lenticular-card-row/lamp-on.webp", title: "Project 01", note: "Client 1" },
  { image: SITE + "lenticular-card-row/peak-day.webp", altImage: SITE + "lenticular-card-row/peak-dusk.webp", title: "Project 02", note: "Client 2" },
  { image: SITE + "lenticular-card-row/mask-1.webp", altImage: SITE + "lenticular-card-row/mask-2.webp", title: "Project 03", note: "Client 3" },
  { image: SITE + "lenticular-card-row/room-off.webp", altImage: SITE + "lenticular-card-row/room-on.webp", title: "Project 04", note: "Client 4" },
  { image: SITE + "lenticular-card-row/wind.webp", altImage: SITE + "lenticular-card-row/amber.webp", title: "Project 05", note: "Client 5" },
]

const CSS =
  ".lcr-root{position:relative;width:100%;overflow:hidden;container-type:size;font-family:Archivo,ui-sans-serif,system-ui,sans-serif;touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:grab}" +
  ".lcr-root[data-drag]{cursor:grabbing}" +
  ".lcr-root *{box-sizing:border-box}" +
  ".lcr-root:focus-visible{outline:3px solid currentColor;outline-offset:-6px}" +
  ".lcr-stage{position:absolute;inset:0}" +
  ".lcr-stage canvas{position:absolute;inset:0;width:100%;height:100%;max-width:none;display:block}" +
  ".lcr-flat{position:absolute;left:50%;top:19%;height:65%;display:flex;gap:30px;transform:translateX(-50%)}" +
  ".lcr-flat img{height:100%;width:auto;max-width:none;aspect-ratio:3/4;object-fit:cover;border-radius:14px;display:block}" +
  ".lcr-head{position:absolute;left:20px;right:20px;top:0;height:19%;margin:0;display:grid;place-items:center;text-align:center;font-weight:700;font-size:clamp(24px,2.8cqw,42px);line-height:1.1;letter-spacing:-.02em;pointer-events:none}" +
  ".lcr-cap{position:absolute;left:20px;right:20px;bottom:0;height:16%;margin:0;display:grid;place-items:center;font-weight:600;font-size:20px;line-height:1.3;pointer-events:none}" +
  ".lcr-cap a{color:inherit;pointer-events:auto;text-underline-offset:4px;text-decoration-thickness:2px;border-radius:4px}" +
  ".lcr-cap a:focus-visible{outline:3px solid currentColor;outline-offset:4px}"

/* ------------------------------------------------------------ WebGL2 stage */

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Frame-rate independent easing factor. */
const ease = (dt: number, k: number) => 1 - Math.exp(-dt * k)
const rgb = (hex: string) => {
  const h = hex.replace("#", "")
  const f = h.length === 3 ? h.replace(/./g, "$&$&") : h
  return [0, 2, 4].map((i) => (parseInt(f.slice(i, i + 2), 16) || 0) / 255)
}

const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;
out vec4 o;uniform vec2 R;uniform float D,T;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
#define PX vec2(gl_FragCoord.x/D,R.y-gl_FragCoord.y/D)
`

function program(gl: WebGL2RenderingContext, frag: string) {
  const p = gl.createProgram()!
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, HEAD + frag]] as [number, string][]) {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s))
    gl.attachShader(p, s)
  }
  gl.linkProgram(p)
  gl.useProgram(p)
  const at: Record<string, WebGLUniformLocation | null> = {}
  return (name: string) => (name in at ? at[name] : (at[name] = gl.getUniformLocation(p, name)))
}

type Pointer = { x: number; y: number; dx: number; dy: number; in: boolean; down: boolean; idle: number }
type Scene = {
  resize(w: number, h: number): void
  frame(dt: number, t: number, p: Pointer): void
  down?(p: Pointer): void
  up?(p: Pointer): void
}

/** Owns the canvas, sizing, pointer and loop. Runs only while on screen. Returns a cleanup. */
function mount(root: HTMLElement, host: HTMLElement, make: (gl: WebGL2RenderingContext) => Scene) {
  const cv = document.createElement("canvas")
  cv.setAttribute("aria-hidden", "true")
  host.prepend(cv)
  const gl = cv.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" })
  if (!gl) {
    cv.remove()
    return () => {}
  }
  const off = new AbortController()
  const on = { signal: off.signal }
  const P: Pointer = { x: 0, y: 0, dx: 0, dy: 0, in: false, down: false, idle: 99 }
  const U = { R: null as WebGLUniformLocation | null }
  let scene = make(gl)
  let W = 0, H = 0, raf = 0, last = 0, t = 0, slow = 0, q = 1, seen = false

  const size = () => {
    W = host.clientWidth
    H = host.clientHeight
    if (!W || !H) return
    const d = Math.min((window.devicePixelRatio || 1) * 1.25, 1.6) * q
    cv.width = Math.round(W * d)
    cv.height = Math.round(H * d)
    gl.viewport(0, 0, cv.width, cv.height)
    scene.resize(W, H)
    const p = gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram
    if (!p) return
    U.R = gl.getUniformLocation(p, "R")
    gl.uniform2f(U.R, W, H)
    gl.uniform1f(gl.getUniformLocation(p, "D"), cv.width / W)
  }
  const place = (e: PointerEvent) => {
    const r = cv.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * W
    const y = ((e.clientY - r.top) / r.height) * H
    if (P.in) {
      P.dx += x - P.x
      P.dy += y - P.y
    }
    P.x = x
    P.y = y
    P.in = true
    P.idle = 0
  }
  const loop = (now: number) => {
    raf = seen ? requestAnimationFrame(loop) : 0
    const raw = now - last
    last = now
    const dt = clamp(raw / 1000, 0.001, 0.04)
    t += dt
    P.idle += dt
    // Slower machines get a slightly softer picture instead of dropped frames.
    slow = raw > 21 && raw < 120 ? slow + 1 : Math.max(0, slow - 0.5)
    if (slow > 50 && q > 0.65) {
      q *= 0.85
      slow = 0
      size()
    }
    if (W && H && !gl.isContextLost()) scene.frame(dt, t, P)
    P.dx = P.dy = 0
  }
  const release = (e: PointerEvent) => {
    if (P.down) scene.up?.(P)
    P.down = false
    if (e.pointerType !== "mouse") P.in = false
  }
  root.addEventListener("pointermove", place, on)
  root.addEventListener("pointerdown", (e) => {
    P.in = false
    place(e)
    if ((e.target as HTMLElement).closest("button,a") || e.button) return
    P.down = true
    scene.down?.(P)
  }, on)
  window.addEventListener("pointerup", release, on)
  window.addEventListener("pointercancel", release, on)
  root.addEventListener("pointerleave", () => void (P.in = false), on)
  cv.addEventListener("webglcontextlost", (e) => e.preventDefault(), on)
  cv.addEventListener("webglcontextrestored", () => {
    scene = make(gl)
    size()
  }, on)

  size()
  const ro = new ResizeObserver(() => (host.clientWidth !== W || host.clientHeight !== H) && size())
  ro.observe(host)
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting
    if (seen && !raf) {
      last = performance.now()
      raf = requestAnimationFrame(loop)
    }
  })
  io.observe(root)
  return () => {
    seen = false
    cancelAnimationFrame(raf)
    off.abort()
    ro.disconnect()
    io.disconnect()
    gl.getExtension("WEBGL_lose_context")?.loseContext()
    cv.remove()
  }
}

/** Loads the piece's Google font once per page. */
function useFont(href: string) {
  React.useEffect(() => {
    if (document.querySelector('link[href="' + href + '"]')) return
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = href
    document.head.append(l)
  }, [href])
}

const load = (src: string) =>
  new Promise<HTMLImageElement | null>((done) => {
    const im = new Image()
    im.crossOrigin = "anonymous"
    im.onload = () => done(im)
    im.onerror = () => done(null)
    im.src = src
  })

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void

/** Uploads drawings as the layers of one texture array. */
function layers(gl: WebGL2RenderingContext, unit: number, w: number, h: number, art: Draw[]) {
  const t = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + unit)
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, t)
  gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, w, h, art.length, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  art.forEach((draw, i) => {
    const c = document.createElement("canvas")
    c.width = w
    c.height = h
    draw(c.getContext("2d")!, w, h)
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, c)
  })
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return t
}

/** Draws an image so it covers the layer; a missing image leaves plain grey. */
const cover = (im: HTMLImageElement | null): Draw => (g, w, h) => {
  g.fillStyle = "#8a8f98"
  g.fillRect(0, 0, w, h)
  if (!im) return
  const k = Math.max(w / im.width, h / im.height)
  g.drawImage(im, (w - im.width * k) / 2, (h - im.height * k) * 0.4, im.width * k, im.height * k)
}

/* ------------------------------------------------------------ the row */

const ROW = `uniform sampler2DArray A;uniform float X,CW,CH,GAP,CNT,M;uniform vec3 BG;
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
  vec2 p=PX;float st=CW+GAP,w=(p.x-R.x*.5+X)/st+.5,i=floor(w);
  vec2 c=vec2((fract(w)-.5)*st,p.y-R.y*.515),b=vec2(CW,CH)*.5;float d=box(c,b,14.);
  vec3 bg=BG*mix(1.,.895,p.y/R.y);bg*=1.-.34*smoothstep(34.,-26.,box(c-vec2(0,22),b-6.,20.));
  // Under each rib lie strips of both pictures. How far the rib is from the middle picks which one you see.
  vec2 q=c/vec2(CW,CH)+.5;float N=floor(CW/7.),x=q.x*N,j=floor(x),u=fract(x)-.5;
  float sx=p.x-c.x+((j+.5)/N-.5)*CW-R.x*.5,z=(st*.5-abs(sx))/CW+u*mix(.05,.40,M);
  vec3 col=texture(A,vec3(q,mod(i,CNT)*2.+step(0.,z))).rgb;
  float l=u*2.,s=clamp(sx/R.x*2.2,-1.,1.)*.8;col*=.86+.16*sqrt(max(1.-l*l*.9,0.));
  col+=(col*.5+.05)*pow(max(1.-abs(l-s),0.),8.)*(.22+.9*exp(-z*z*26.));
  o=vec4(mix(bg,col,smoothstep(.7,-.7,d))+(hash(gl_FragCoord.xy)-.5)*.012,1);}`

type Control = { step: (d: number) => void; drag: (on: boolean) => void; show: (i: number) => void; hold: () => boolean }

function row(gl: WebGL2RenderingContext, art: (HTMLImageElement | null)[], ctl: Control, background: string, interval: number, still: boolean): Scene {
  const u = program(gl, ROW)
  const n = art.length / 2
  layers(gl, 0, 768, 1024, art.map(cover))
  gl.uniform1i(u("A"), 0)
  gl.uniform1f(u("CNT"), n)
  gl.uniform3fv(u("BG"), rgb(background))
  let W = 1, H = 1, pitch = 0, X = 0, v = 0, blur = 0, target = 0, wait = 0, moved = 0, shown = 0
  ctl.step = (d) => {
    target += d
    wait = 0
  }
  return {
    resize(w, h) {
      const small = w < 760
      const ch = h * (small ? 0.58 : 0.65)
      const cw = Math.min(ch * 0.75, w * 0.72)
      const gap = small ? 18 : 30
      const next = cw + gap
      X = pitch ? (X / pitch) * next : 0
      pitch = next
      W = w
      H = h
      gl.uniform1f(u("CW"), cw)
      gl.uniform1f(u("CH"), Math.min(ch, cw / 0.75))
      gl.uniform1f(u("GAP"), gap)
    },
    down() {
      moved = v = 0
      ctl.drag(true)
    },
    up(p) {
      ctl.drag(false)
      wait = 0
      if (moved > 6) target = Math.round(X / pitch + clamp((v * 0.22) / pitch, -1.5, 1.5))
      else if (Math.abs(p.y - H * 0.515) < H * 0.33) target = Math.round((X + p.x - W / 2) / pitch)
    },
    frame(dt, t, p) {
      const from = X
      if (p.down) {
        X -= p.dx
        moved += Math.abs(p.dx)
        v = lerp(v, -p.dx / dt, ease(dt, 18))
      } else {
        // Autoplay waits while someone is moving over the row or has it focused.
        wait = still || interval <= 0 || p.idle < 1.2 || ctl.hold() ? 0 : wait + dt
        if (wait > interval) {
          wait = 0
          target++
        }
        X = lerp(X, target * pitch, still ? 1 : ease(dt, 2.6))
      }
      blur = lerp(blur, clamp((Math.abs(X - from) / dt / pitch) * 1.4, 0, 1), ease(dt, 8))
      const at = ((Math.round(X / pitch) % n) + n) % n
      if (at !== shown) ctl.show((shown = at))
      gl.uniform1f(u("T"), t)
      gl.uniform1f(u("X"), X - Math.floor(X / pitch / n) * n * pitch)
      gl.uniform1f(u("M"), still ? 0 : blur)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}

export default function LenticularCardRow({
  cards = CARDS,
  heading = "Kedhareswer, selected work",
  interval = 2.6,
  background = "#edf0f2",
  ink = "#16171b",
  height = "100svh",
  className,
  style,
}: LenticularCardRowProps) {
  const set = cards.slice(0, MAX)
  const key = JSON.stringify(set.map((c) => [c.image, c.altImage]))
  const root = React.useRef(null as HTMLElement | null)
  const host = React.useRef(null as HTMLDivElement | null)
  const ctl = React.useRef(null as Control | null)
  const [at, setAt] = React.useState(0)
  const [flat, setFlat] = React.useState(false)
  useFont(FONT_HREF)

  React.useEffect(() => {
    const el = root.current
    const box = host.current
    const list: string[] = JSON.parse(key).flat()
    if (!el || !box || !list.length) return
    let stop = () => {}
    let dead = false
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const c: Control = {
      step: () => {},
      drag: (on) => void el.toggleAttribute("data-drag", on),
      show: setAt,
      hold: () => el.matches(":focus-visible") || !!el.querySelector(":focus-visible"),
    }
    ctl.current = c
    setAt(0)
    Promise.all(list.map(load)).then((art) => {
      if (dead) return
      stop = mount(el, box, (gl) => row(gl, art, c, background, interval, still))
      setFlat(!box.querySelector("canvas"))
    })
    return () => {
      dead = true
      stop()
    }
  }, [key, background, interval])

  const now = set[Math.min(at, set.length - 1)]
  if (!now) return null
  const caption = now.title + (now.note ? ", " + now.note : "")

  return (
    <section
      ref={root}
      className={"lcr-root" + (className ? " " + className : "")}
      style={{ height, backgroundColor: background, color: ink, ...style }}
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label={heading || "Selected work"}
      onKeyDown={(e) => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
        if (!d) return
        e.preventDefault()
        ctl.current?.step(d)
      }}
    >
      <style>{CSS}</style>
      <div ref={host} className="lcr-stage">
        {flat ? (
          <div className="lcr-flat">
            {[-2, -1, 0, 1, 2].map((d) => {
              // The first card sits in the middle, above its caption.
              const c = set[(((d % set.length) + set.length) % set.length)]
              return <img key={d} src={c.altImage} alt={c.title} width={768} height={1024} />
            })}
          </div>
        ) : null}
      </div>
      {heading ? <h2 className="lcr-head">{heading}</h2> : null}
      <p className="lcr-cap">{now.href ? <a href={now.href}>{caption}</a> : <span>{caption}</span>}</p>
    </section>
  )
}
