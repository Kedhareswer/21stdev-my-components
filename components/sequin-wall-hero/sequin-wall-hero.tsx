"use client"

import * as React from "react"

/**
 * Sequin Wall Hero: a curtain of flip sequins that writes your name on itself.
 * Brush down to turn sequins to the back colour, up to turn them forward again.
 * Leave it alone for a moment and it smooths itself out and mends the name.
 */

export type SequinWallHeroProps = {
  /** Written on the curtain: letters A to Z, digits, space, "." "!" and "-". Change it and the curtain rewrites itself. */
  name?: string
  /** One supporting line under the curtain. */
  line?: React.ReactNode
  /** The one call to action. An empty label hides it. */
  ctaLabel?: string
  ctaHref?: string
  /** Sequin colours (hex): the resting side and the side the name is written in. */
  front?: string
  back?: string
  /** Wall behind the curtain, text and button (hex). */
  wall?: string
  ink?: string
  button?: string
  height?: number | string
  className?: string
  style?: React.CSSProperties
}

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Archivo:wght@500;600&display=swap"

const CSS =
  ".swh-root{position:relative;width:100%;overflow:hidden;container-type:size;background:var(--swh-wall);color:var(--swh-ink);font-family:Archivo,ui-sans-serif,system-ui,sans-serif;touch-action:pan-y}" +
  ".swh-root *{box-sizing:border-box}" +
  ".swh-stage{position:absolute;inset:0;user-select:none;-webkit-user-select:none}" +
  ".swh-stage canvas{position:absolute;inset:0;width:100%;height:100%;max-width:none;display:block}" +
  // The plain curtain: there before the canvas is, and in its place without WebGL2.
  ".swh-flat{position:absolute;inset:0 0 22.5%;display:grid;place-items:center;background:repeating-linear-gradient(90deg,rgba(0,0,0,.42) 0,rgba(255,255,255,.12) 9cqw,rgba(0,0,0,.42) 18cqw),var(--swh-front);box-shadow:0 18px 30px -12px var(--swh-ink)}" +
  ".swh-flat::after{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at 50% 30%,rgba(255,255,255,.12) 20%,transparent 52%,rgba(0,0,0,.34) 74%) 0 0/12px 9px}" +
  ".swh-flat svg{width:84%;height:62%;max-width:none;overflow:visible;fill:none;stroke:var(--swh-back);stroke-width:.27;stroke-linecap:round;stroke-linejoin:round}" +
  ".swh-flat svg+svg{display:none}" +
  ".swh-name{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}" +
  ".swh-foot{position:absolute;left:40px;right:40px;bottom:0;min-height:20%;padding:18px 0;display:flex;align-items:center;justify-content:space-between;gap:32px;pointer-events:none}" +
  ".swh-foot>*{pointer-events:auto}" +
  ".swh-line{margin:0;max-width:21em;font-weight:600;font-size:clamp(19px,1.75cqw,26px);line-height:1.25;letter-spacing:-.01em;text-wrap:balance}" +
  ".swh-cta{flex:none;padding:19px 30px;border-radius:999px;background:var(--swh-btn);color:var(--swh-btn-ink);font-weight:600;font-size:17px;line-height:1;text-decoration:none;transition:transform .35s cubic-bezier(.3,.8,.3,1)}" +
  ".swh-cta:hover{transform:scale(1.04)}" +
  ".swh-cta:active{transform:scale(.98)}" +
  ".swh-cta:focus-visible{outline:3px solid var(--swh-ink);outline-offset:4px}" +
  "@container (max-width:760px){.swh-foot{left:20px;right:20px}}" +
  "@container (max-width:600px) and (orientation:portrait){.swh-foot{min-height:26%;flex-direction:column;align-items:flex-start;justify-content:center;gap:18px}.swh-flat{bottom:30%}.swh-flat svg{display:none}.swh-flat svg+svg{display:block}}" +
  "@container (max-height:560px) and (orientation:landscape){.swh-foot{justify-content:flex-start;min-height:25%}.swh-line{font-size:18px;max-width:17em}.swh-cta{padding:15px 24px;font-size:16px}}" +
  "@media (prefers-reduced-motion:reduce){.swh-cta{transition:none}.swh-cta:hover,.swh-cta:active{transform:none}}"

/* ------------------------------------------------------------ WebGL2 stage */

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** A repeatable random number for a sequin. */
const chance = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}
/** Frame-rate independent easing factor. */
const ease = (dt: number, k: number) => 1 - Math.exp(-dt * k)
const linear = (hex: string) => {
  const h = hex.replace("#", "")
  const f = h.length === 3 ? h.replace(/./g, "$&$&") : h
  return [0, 2, 4].map((i) => Math.pow((parseInt(f.slice(i, i + 2), 16) || 0) / 255, 2.2))
}
/** White on dark buttons, the ink colour on light ones. */
const onButton = (button: string, ink: string) => {
  const [r, g, b] = linear(button)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.28 ? ink : "#fff"
}

type Look = { name: string; front: string; back: string; wall: string }
type Pointer = { x: number; y: number; dx: number; dy: number; in: boolean; idle: number }
type Scene = {
  look(l: Look): void
  /** Lays the cloth out for a size, with its hem at `hem`. */
  layout(w: number, h: number, hem: number, narrow: boolean): void
  pixels(density: number): void
  step(dt: number, t: number, p: Pointer): void
  press(x: number, y: number): void
  draw(): void
}
type Stage = { look(l: Look): void; stop(): void }

/** Owns the canvas, sizing, pointer and loop. Runs only while on screen. */
function mount(root: HTMLElement, host: HTMLElement, foot: HTMLElement, still: boolean, onFlat: (flat: boolean) => void): Stage {
  const cv = document.createElement("canvas")
  cv.setAttribute("aria-hidden", "true")
  const gl = cv.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" })
  let scene = gl && curtain(gl, still)
  onFlat(!scene)
  if (!gl || !scene) return { look() {}, stop() {} }
  host.append(cv)

  const off = new AbortController()
  const on = { signal: off.signal }
  const P: Pointer = { x: 0, y: 0, dx: 0, dy: 0, in: false, idle: 99 }
  let W = 0, H = 0, HM = 0, raf = 0, last = 0, t = 0, slow = 0, q = 1, seen = false
  let shown: Look | null = null
  let thumb: { x: number; y: number; brushing: boolean } | null = null

  const pixels = () => {
    // Sharp on phones, bounded on large screens.
    const d = Math.min((window.devicePixelRatio || 1) * 1.25, 2.4, Math.sqrt(3e6 / (W * H))) * q
    cv.width = Math.round(W * d)
    cv.height = Math.round(H * d)
    gl.viewport(0, 0, cv.width, cv.height)
    scene?.pixels(cv.width / W)
  }
  const size = (force = false) => {
    const w = host.clientWidth, h = host.clientHeight
    const narrow = w <= 600 && h >= w
    const hem = foot.offsetTop - h * (narrow ? 0.04 : 0.025)
    if (!w || !h || !shown || (!force && w === W && h === H && Math.abs(hem - HM) < 1)) return
    W = w
    H = h
    HM = hem
    scene?.layout(W, H, HM, narrow)
    pixels()
    // Resizing clears a canvas, so fill it before the browser paints.
    scene?.draw()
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
      pixels()
    }
    if (W && H && scene && !gl.isContextLost()) {
      scene.step(dt, t, P)
      scene.draw()
    }
    P.dx = P.dy = 0
  }
  root.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") {
      if (!thumb) return
      // A vertical swipe is the page's to scroll. Once a thumb moves sideways it can brush any way it likes.
      const dx = Math.abs(e.clientX - thumb.x)
      if (!thumb.brushing && (dx < 8 || dx < Math.abs(e.clientY - thumb.y))) return
      thumb.brushing = true
    }
    place(e)
  }, on)
  root.addEventListener("pointerdown", (e) => {
    if ((e.target as HTMLElement).closest("button,a,input,textarea,select,label") || e.button || !e.isPrimary) return
    if (e.pointerType === "touch") thumb = { x: e.clientX, y: e.clientY, brushing: false }
    else place(e)
    const r = cv.getBoundingClientRect()
    scene?.press(e.clientX - r.left, e.clientY - r.top)
  }, on)
  const release = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return
    thumb = null
    P.in = false
  }
  window.addEventListener("pointerup", release, on)
  window.addEventListener("pointercancel", release, on)
  root.addEventListener("pointerleave", () => void (P.in = false), on)
  cv.addEventListener("webglcontextlost", (e) => {
    e.preventDefault()
    cv.style.display = "none"
    onFlat(true)
  }, on)
  cv.addEventListener("webglcontextrestored", () => {
    scene = curtain(gl, still)
    if (!scene) return
    if (shown) scene.look(shown)
    size(true)
    cv.style.display = ""
    onFlat(false)
  }, on)

  const ro = new ResizeObserver(() => size())
  ro.observe(host)
  ro.observe(foot)
  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting
    if (seen && !raf) {
      last = performance.now()
      raf = requestAnimationFrame(loop)
    }
  })
  io.observe(root)
  return {
    look(l) {
      const first = !shown
      shown = l
      scene?.look(l)
      size(first)
    },
    stop() {
      seen = false
      cancelAnimationFrame(raf)
      off.abort()
      ro.disconnect()
      io.disconnect()
      gl.getExtension("WEBGL_lose_context")?.loseContext()
      cv.remove()
    },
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

/* ------------------------------------------------------------ handwriting */

// #region glyphs
type Pt = [number, number]
type Glyph = [width: number, ...strokes: Pt[][]]

const HP = Math.PI / 2
const PI = Math.PI
const arc = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, n = 20): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = a + ((b - a) * i) / n
    return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]
  })

/** One finger's strokes per letter, in a box 1 tall. */
const GLYPHS: Record<string, Glyph> = {
  A: [0.74, [[0, 1.01], [0.37, 0], [0.74, 1]], [[0.17, 0.67], [0.58, 0.66]]],
  B: [0.66, [[0.02, 0], [0, 1]], [[0.02, 0], ...arc(0.26, 0.24, 0.32, 0.24, -HP, HP), [0.04, 0.48]], [[0.04, 0.48], ...arc(0.26, 0.74, 0.38, 0.26, -HP, HP), [0, 1]]],
  C: [0.72, arc(0.4, 0.5, 0.4, 0.5, -0.8, 0.8 - 2 * PI, 30)],
  D: [0.72, [[0.02, 0], [0, 1]], [[0.02, 0], ...arc(0.14, 0.5, 0.54, 0.5, -HP, HP), [0, 1]]],
  E: [0.62, [[0.58, 0], [0.02, 0.02], [0, 0.98], [0.6, 1]], [[0.02, 0.5], [0.48, 0.49]]],
  F: [0.6, [[0.58, 0], [0.02, 0.02], [0, 1.01]], [[0.02, 0.5], [0.46, 0.49]]],
  G: [0.76, [...arc(0.4, 0.5, 0.4, 0.5, -0.8, 0.75 - 2 * PI, 30), [0.72, 0.54], [0.44, 0.55]]],
  H: [0.7, [[0, 0], [0.02, 1]], [[0.04, 0.52], [0.62, 0.49]], [[0.66, -0.01], [0.64, 1.01]]],
  I: [0.06, [[0.04, 0], [0.02, 1]]],
  J: [0.5, [[0.48, 0], [0.47, 0.72], ...arc(0.24, 0.74, 0.23, 0.26, 0, PI - 0.3)]],
  K: [0.7, [[0.02, 0], [0, 1]], [[0.64, -0.02], [0.06, 0.56]], [[0.2, 0.44], [0.68, 1.02]]],
  L: [0.56, [[0.02, 0], [0, 0.98], [0.56, 1]]],
  M: [0.88, [[0, 1.01], [0.05, 0], [0.44, 0.72], [0.83, 0], [0.88, 1]]],
  N: [0.7, [[0, 1.01], [0.02, 0], [0.68, 1], [0.7, -0.01]]],
  O: [0.78, arc(0.39, 0.5, 0.39, 0.5, -HP, -HP - 2 * PI, 36)],
  P: [0.64, [[0.02, 0], [0, 1.01]], [[0.02, 0], ...arc(0.24, 0.28, 0.38, 0.28, -HP, HP), [0.03, 0.56]]],
  Q: [0.8, arc(0.39, 0.5, 0.39, 0.5, -HP, -HP - 2 * PI, 36), [[0.48, 0.72], [0.8, 1.05]]],
  R: [0.68, [[0.02, 1.01], [0, 0], ...arc(0.24, 0.28, 0.38, 0.28, -HP, HP), [0.06, 0.56]], [[0.3, 0.56], [0.68, 1.02]]],
  S: [0.62, [...arc(0.31, 0.25, 0.29, 0.25, -0.45, -PI - HP), ...arc(0.31, 0.75, 0.31, 0.25, -HP, PI - 0.4)]],
  T: [0.7, [[0, 0.01], [0.7, 0]], [[0.35, 0], [0.34, 1.01]]],
  U: [0.7, [[0, 0], ...arc(0.35, 0.66, 0.35, 0.34, PI, 0), [0.7, 0]]],
  V: [0.72, [[0, 0], [0.36, 1.01], [0.72, 0]]],
  W: [1.2, [[0, 0], [0.28, 1], [0.6, 0.2], [0.92, 1], [1.2, 0]]],
  X: [0.7, [[0.02, 0], [0.7, 1.01]], [[0.68, 0], [0, 1]]],
  Y: [0.7, [[0, 0], [0.35, 0.52]], [[0.7, 0], [0.35, 0.52], [0.34, 1.01]]],
  Z: [0.64, [[0.02, 0.01], [0.62, 0], [0, 0.99], [0.64, 1]]],
  "0": [0.66, arc(0.33, 0.5, 0.33, 0.5, -HP, -HP - 2 * PI, 36)],
  "1": [0.3, [[0, 0.2], [0.28, 0], [0.27, 1.01]]],
  "2": [0.62, [...arc(0.31, 0.29, 0.29, 0.29, -PI + 0.2, 0.5), [0, 0.99], [0.62, 1]]],
  "3": [0.62, [...arc(0.29, 0.25, 0.28, 0.25, -PI + 0.5, HP), ...arc(0.29, 0.75, 0.32, 0.25, -HP, PI - 0.5)]],
  "4": [0.68, [[0.5, 1.01], [0.5, 0], [0, 0.68], [0.68, 0.67]]],
  "5": [0.6, [[0.56, 0], [0.08, 0.01], [0.04, 0.45], ...arc(0.28, 0.68, 0.32, 0.32, -HP - 0.5, PI - 0.5)]],
  "6": [0.64, [[0.5, 0], [0.06, 0.52], ...arc(0.32, 0.7, 0.31, 0.3, -PI, -3 * PI, 30)]],
  "7": [0.62, [[0, 0.01], [0.62, 0], [0.2, 1.01]]],
  "8": [0.62, arc(0.31, 0.25, 0.27, 0.25, HP, HP + 2 * PI, 28), arc(0.31, 0.75, 0.31, 0.25, -HP, -HP + 2 * PI, 28)],
  "9": [0.64, [...arc(0.32, 0.3, 0.31, 0.3, 0, -2 * PI, 30), [0.58, 0.48], [0.2, 1.01]]],
  ".": [0.05, [[0.02, 1], [0.03, 0.99]]],
  "!": [0.05, [[0.03, 0], [0.02, 0.64]], [[0.02, 1], [0.03, 0.99]]],
  "-": [0.4, [[0, 0.52], [0.4, 0.51]]],
}
const GAP = 0.33

/** Splits a name into rows: by word, and in half on narrow screens. */
function rowsOf(name: string, narrow: boolean) {
  const words = name
    .normalize("NFD")
    .toUpperCase()
    .split(/\s+/)
    .map((w) => [...w].filter((c) => GLYPHS[c]).join(""))
    .filter(Boolean)
  return words.flatMap((w) => {
    if (!narrow || w.length < 6) return [w]
    const h = Math.ceil(w.length / 2)
    return [w.slice(0, h), w.slice(h)]
  })
}
const widthOf = (row: string) => [...row].reduce((a, c) => a + GLYPHS[c][0], 0) + GAP * (row.length - 1)
/** Row pitch, in letter heights. */
const LEADING = 1.36
/** The biggest letters that fit the curtain: long names get narrower, taller ones. */
function fitOf(name: string, w: number, hem: number, narrow: boolean) {
  const rows = rowsOf(name, narrow)
  const wide = Math.max(0.7, ...rows.map(widthOf))
  const fit = (w * (narrow ? 0.82 : 0.875)) / (wide + 0.26)
  const room = (hem * 0.8) / (1.21 + Math.max(0, rows.length - 1) * LEADING)
  const sy = Math.min(room, Math.max(fit * (narrow ? 1.25 : 1.32), Math.min(fit * 2.1, hem * (rows.length > 1 ? 0.3 : 0.4))))
  return { rows, sx: Math.min(fit, sy / 0.95), sy }
}
// #endregion

/* ------------------------------------------------------------ the curtain */

const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`

/**
 * A: one texel per sequin, r = how far it has turned (0 front, 1 back), g = the ripple passing under it, ba = the angle it was sewn on at.
 * S: sequin spacing, K and F: fold frequency and depth, HM: hem, P and PW: where the cloth is being pressed.
 */
const FRAG = `#version 300 es
precision highp float;precision highp int;
out vec4 o;uniform vec2 R;uniform float D,T;
uniform sampler2D A;uniform float S,K,HM,PW,F;uniform vec2 P;uniform vec3 CF,CB,CW;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ph(vec2 p){return p.x*K+sin(p.y*.0032+T*.5)*.42+sin(p.x*.0041+T*.31)*.9;}
float am(float y){return .35+.65*smoothstep(0.,HM,y);}
vec3 fold(vec2 p){float f=ph(p),a=am(p.y);vec2 d=p-P;float g=exp(-dot(d,d)/30000.)*PW;float s=sin(f)*a,c=cos(f)*a;return vec3(p.x+s*15.*F-d.x*g*.12,p.y-c*13.*F*smoothstep(0.,HM,p.y)-g*8.*smoothstep(HM+40.,HM-60.,p.y),c-d.x*g*.007);}
float env(vec3 r){float a=r.y*1.5+r.x*.7;return .14+.85*smoothstep(.12,.5,a)*smoothstep(1.35,.75,a)+.55*smoothstep(-.42,-.62,r.x-r.y*.3)+.35*smoothstep(.55,.8,r.x);}
void main(){
  vec2 sp=vec2(gl_FragCoord.x/D,R.y-gl_FragCoord.y/D);
  vec3 fd=fold(sp);vec2 p=fd.xy;
  float ry=S*.74,r=S*.66,j0=floor(p.y/ry),jm=floor(HM/ry),sh=1.,acc=0.;
  float crease=(1.-.5*am(sp.y)*smoothstep(.1,-1.,sin(ph(sp))))*(.80+.30*smoothstep(-.6,.9,-fd.z))*mix(.78,1.,smoothstep(-6.,34.,sp.y));
  vec3 col=vec3(0.);
  for(float dj=-1.;dj<=1.&&acc<.98;dj++){float j=j0+dj;if(j>jm)continue;float off=mod(j,2.)*.5,i0=floor(p.x/S-off),sd=fract(p.x/S-off)<.5?-1.:1.;
    for(float di=0.;di<=1.;di++){vec2 id=vec2(i0+di*sd+4.,j+2.);vec2 d=p-vec2((id.x-3.5+off)*S,(j+.5)*ry);vec4 st=texelFetch(A,ivec2(id),0);float th=st.x*3.14159,k=cos(th),ka=max(abs(k),.07);
      vec2 l=vec2(d.x,d.y/ka);float L=length(l);
      if(L<r){vec2 jt=st.zw;float w=sin(T*1.1+(jt.x+jt.y)*40.)*.035,b=smoothstep(.12,-.12,k),turn=sin(th);
        vec3 n=normalize(vec3(l.x/r*.42+jt.x*.34+w-fd.z*.62,l.y/r*.42+jt.y*.34+turn*.9*sign(k)+w+st.y,1.));
        vec3 rf=reflect(vec3(0,0,-1),n);float e=env(vec3(rf.x+(P.x/R.x-.5)*.45,-rf.y,rf.z));
        vec3 fc=CF*(.10+1.15*e)+mix(CF,vec3(1.),.34)*e*e*e*e*.36;
        // Mirror side: a faint rose-to-ice pearl, and the front colour bouncing into its shadows.
        vec3 pearl=mix(vec3(1.05,.95,1.01),vec3(.93,.98,1.08),smoothstep(-.5,.5,rf.x+rf.y*.7+jt.x*.8));
        vec3 bc=CB*pearl*(.30+1.25*e)+mix(CB,vec3(1.),.6)*e*e*e*.62;
        float lit=mix(1.,crease,.72);bc=bc*lit+mix(CF,CB,.35)*(1.-lit*min(1.,.35+e))*.17;
        vec3 c=mix(fc*crease,bc,b);
        // Every sequin sits at its own angle, so the sway makes a different few catch the lamp.
        float gl=exp(1800.*(dot(normalize(vec3(jt.x*1.5+w*2.5-fd.z*.45,jt.y*1.5+w+st.y*1.4,1.)),vec3(-.33,.36,.873))-1.))*step(.45,fract(jt.x*97.));
        c+=mix(mix(CF,vec3(1.),.55),vec3(1.),b)*(gl*1.7+turn*turn*e*.5)*smoothstep(r,r*.45,L);
        c*=mix(.55,1.,smoothstep(r,r-1.3,L));c+=mix(CF,vec3(1.),.4+.6*b)*smoothstep(r-.9,r-2.,L)*smoothstep(r-3.4,r-2.2,L)*max(-l.y/r,0.)*.2*(.3+e);
        float px=(abs(l.x)+abs(l.y)/ka)/max(L,.01)/D,cov=smoothstep(r,r-min(px*1.3,r*.5),L);
        col+=c*mix(.3,1.,sh)*cov*(1.-acc);acc+=cov*(1.-acc);if(acc>.98)break;}
      sh=min(sh,smoothstep(0.,S*.34,L-r));}}
  if(p.y<(jm+.5)*ry){col+=CF*.11*(1.-acc);acc=1.;}
  vec3 pic=pow(clamp(col/max(acc,.001),0.,1.),vec3(.545));
  if(acc<1.){
    vec3 wall=CW*mix(1.06,.88,smoothstep(HM,R.y,sp.y))*(1.+.07*smoothstep(.9,.1,length((sp-vec2(R.x*.3,HM))/R.x)));
    // The curtain's shadow takes on the wall's own colour, softer and further off than the line where it touches.
    vec3 f2=fold(sp-vec2(14.,34.)),deep=CW*CW*.40+CF*.03+.02;
    float s1=smoothstep(HM+44.,HM-26.,f2.y),s2=smoothstep(HM+15.,HM-3.,p.y);
    wall=mix(wall,deep,clamp(s1*.66+s2*.36,0.,.95));
    pic=mix(pow(clamp(wall,0.,1.),vec3(.4545)),pic,acc);
  }
  o=vec4(pic+(hash(gl_FragCoord.xy)-.5)/170.,1);}`

function program(gl: WebGL2RenderingContext) {
  const p = gl.createProgram()
  if (!p) return null
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as [number, string][]) {
    const s = gl.createShader(type)
    if (!s) return null
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null
    gl.attachShader(p, s)
  }
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null
  gl.useProgram(p)
  return p
}

const NEVER = 1e9
/** Seconds of quiet before the curtain tidies itself, and how long the smoothing hand takes. */
const REST = 2.8
const SWEEP = 1.1

function curtain(gl: WebGL2RenderingContext, still: boolean): Scene | null {
  const prog = program(gl)
  if (!prog) return null
  const at: Record<string, WebGLUniformLocation | null> = {}
  const u = (n: string) => (n in at ? at[n] : (at[n] = gl.getUniformLocation(prog, n)))
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST)
  gl.uniform1i(u("A"), 0)

  let W = 0, H = 0, HM = 1, S = 12, F = 1, K = 0.0245, nx = 0, ny = 0, narrow = false, name = ""
  // Per sequin: turn, its speed, where it is headed, seconds until it goes, when the pen reaches it, a fixed random.
  let cur = new Float32Array(0), vel = cur, goal = cur, late = cur, due = cur, luck = cur
  // The ripple running through the cloth, its speed, and what goes to the GPU.
  let wave = cur, push = cur, tex = cur
  let path: [x: number, y: number, at: number][] = []
  let letters: { a: number; b: number }[] = []
  let plan: { a: number; b: number; at: number }[] = []
  let clock = 0, rest = -1, fresh = true, rippling = false, moving = true, time = 0, glow = 0, way = 0
  let light: Pt | null = null

  const cx = (i: number, j: number) => (i - 3.5 + (j & 1 ? 0.5 : 0)) * S
  const cy = (j: number) => (j - 1.5) * S * 0.74
  const step01 = (a: number, b: number, x: number) => {
    const t = clamp((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
  }
  // The shader's fold(), so the brush lands on the sequins you see.
  const unfold = (x: number, y: number): Pt => {
    const f = x * K + Math.sin(y * 0.0032 + time * 0.5) * 0.42 + Math.sin(x * 0.0041 + time * 0.31) * 0.9
    const s = step01(0, HM, y), a = 0.35 + 0.65 * s
    const dx = light ? x - light[0] : 0, dy = light ? y - light[1] : 0
    const g = Math.exp(-(dx * dx + dy * dy) / 30000) * glow
    return [x + Math.sin(f) * a * 15 * F - dx * g * 0.12, y - Math.cos(f) * a * 13 * F * s - g * 8 * (1 - step01(HM - 60, HM + 40, y))]
  }
  /** Queues letters for the pen, one after another. */
  const write = (list: { a: number; b: number }[], wait: number) => {
    clock = 0
    plan = list.map(({ a, b }) => {
      const l = { a, b, at: wait }
      wait += b - a
      return l
    })
  }
  const turnTo = (k: number, side: number, wait: number) => {
    if (goal[k] === side) return false
    goal[k] = side
    late[k] = wait
    return true
  }
  /** One upward sweep turns strays forward again, then the pen mends the letters that were hurt. */
  const tidy = () => {
    const hurt = letters.map(() => 0), whole = letters.map(() => 0)
    const letterOf = (k: number) => letters.findIndex((l) => due[k] >= l.a && due[k] < l.b)
    for (let k = 0; k < goal.length; k++) {
      if (due[k] === NEVER) continue
      const l = letterOf(k)
      whole[l]++
      if (!goal[k]) hurt[l]++
    }
    const mend = letters.filter((_, i) => hurt[i] > whole[i] * 0.04)
    for (let k = 0; k < goal.length; k++) {
      const wait = still ? 0 : (1 - clamp(cy(Math.floor(k / nx)) / HM, 0, 1)) * (SWEEP - 0.2) + luck[k] * 0.2
      if (due[k] === NEVER) turnTo(k, 0, wait)
      else if (still || !mend.includes(letters[letterOf(k)])) turnTo(k, 1, wait)
    }
    if (!still && mend.length) write(mend, SWEEP)
  }
  /** Places the name's strokes and works out when the pen reaches each sequin. */
  const letter = () => {
    path = []
    letters = []
    due.fill(NEVER)
    const { rows, sx, sy } = fitOf(name, W, HM, narrow)
    const rad = Math.max(Math.min(sx * 0.128, sy * 0.105), S * 1.25)
    let t = 0
    rows.forEach((row, ri) => {
      let x = (W - widthOf(row) * sx) / 2
      const y0 = HM * 0.5 + (ri - (rows.length - 1) / 2) * sy * LEADING - sy / 2 + 5
      ;[...row].forEach((c, ci) => {
        const [adv, ...strokes] = GLYPHS[c]
        const lift = Math.sin(ci * 2.4 + ri) * sy * 0.02
        const a = t
        for (const st of strokes) {
          for (let i = 1; i < st.length; i++) {
            const ax = x + st[i - 1][0] * sx, ay = y0 + lift + st[i - 1][1] * sy
            const bx = x + st[i][0] * sx, by = y0 + lift + st[i][1] * sy
            const len = Math.hypot(bx - ax, by - ay)
            const n = Math.max(1, Math.ceil(len / 5))
            for (let k = 0; k <= n; k++) {
              path.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, t])
              t += len / n
            }
          }
          t += sy * 0.5
        }
        letters.push({ a, b: t })
        x += (adv + GAP) * sx
      })
    })
    if (!t) return
    // Any name takes the same few seconds to write.
    const speed = clamp(0.62 * letters.length, 1.6, 4.2) / t
    for (const p of path) p[2] *= speed
    for (const l of letters) {
      l.a *= speed
      l.b *= speed
    }
    const ry = S * 0.74
    for (const [x, y, when] of path) {
      const j0 = Math.max(0, Math.floor((y - rad) / ry) + 1), j1 = Math.min(ny - 1, Math.ceil((y + rad) / ry) + 2)
      const i0 = Math.max(0, Math.floor((x - rad) / S) + 3), i1 = Math.min(nx - 1, Math.ceil((x + rad) / S) + 4)
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const k = j * nx + i
          if ((cx(i, j) - x) ** 2 + (cy(j) - y) ** 2 < rad * rad && when < due[k]) due[k] = when
        }
    }
  }
  /** Name written, nothing moving. */
  const settle = () => {
    for (let k = 0; k < cur.length; k++) cur[k] = goal[k] = due[k] < NEVER ? 1 : 0
    plan = []
    fresh = false
    rest = -1
  }
  const brush = (p: Pointer) => {
    const len = Math.hypot(p.dx, p.dy)
    const [x1, y1] = unfold(p.x, p.y)
    // Which way the hand is going, steadied so a shaky line doesn't flicker between sides.
    way = lerp(way, (p.dy + p.dx * 0.3) / len, 1 - Math.exp(-len / 14))
    const side = way > 0 ? 1 : 0
    const r = clamp(W * 0.032, 25, 56), l2 = len * len
    const x0 = x1 - p.dx, y0 = y1 - p.dy
    const top = Math.min(y0, y1) - r, low = Math.max(y0, y1) + r
    let hit = false
    for (let j = 0; j < ny; j++) {
      const y = cy(j)
      if (y < top || y > low) continue
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i, x = cx(i, j)
        const s = clamp(((x - x0) * p.dx + (y - y0) * p.dy) / l2, 0, 1)
        const d = Math.hypot(x - x0 - p.dx * s, y - y0 - p.dy * s) / r
        // Turns from the middle of the brush outwards, with a slightly ragged edge.
        if (d < 1 - luck[k] * 0.14 && turnTo(k, side, d * 0.07 + luck[k] * 0.035)) hit = true
      }
    }
    if (hit) {
      rest = REST
      if (!fresh) plan = []
    }
  }
  /** Turns sequins on their threads and lets the ripple they start run through the cloth. */
  const sim = (dt: number) => {
    let alive = false
    for (let k = 0; k < cur.length; k++) {
      if (late[k] > 0) {
        late[k] -= dt
        alive = true
        continue
      }
      const d = goal[k] - cur[k]
      if (!d && !vel[k]) continue
      const w = 12.5 + luck[k] * 4
      vel[k] += (d * w * w - vel[k] * w * 1.25) * dt
      cur[k] += vel[k] * dt
      if (Math.abs(d) < 0.002 && Math.abs(vel[k]) < 0.02) {
        cur[k] = goal[k]
        vel[k] = 0
      } else if (!still) push[k] += vel[k] * vel[k] * dt * 0.3
      alive = true
    }
    if (alive && !still) rippling = true
    if (rippling) {
      const c = clamp(330 / S, 12, 44) ** 2, drag = Math.exp(-2.6 * dt)
      let most = 0
      for (let j = 1; j < ny - 1; j++) {
        const o = j & 1 ? 0 : -1
        for (let i = 1; i < nx - 1; i++) {
          const k = j * nx + i, a = k - nx + o, b = k + nx + o
          const lap = (wave[k - 1] + wave[k + 1] + wave[a] + wave[a + 1] + wave[b] + wave[b + 1]) / 1.5 - 4 * wave[k]
          push[k] = (push[k] + (lap * c - wave[k] * 24) * dt) * drag
        }
      }
      for (let k = 0; k < wave.length; k++) {
        const i = k % nx
        // The cloth is held at its edges, so nothing builds up there.
        if (!i || i === nx - 1 || k < nx || k >= wave.length - nx) push[k] = 0
        wave[k] += push[k] * dt
        const m = Math.abs(wave[k])
        if (m > most) most = m
      }
      if (most < 0.002 && !alive) {
        wave.fill(0)
        push.fill(0)
        rippling = false
      }
    }
    return alive || rippling
  }

  return {
    look(l) {
      gl.uniform3fv(u("CF"), linear(l.front))
      gl.uniform3fv(u("CB"), linear(l.back))
      gl.uniform3fv(u("CW"), linear(l.wall))
      moving = true
      if (l.name === name) return
      name = l.name
      if (!nx) return
      // A new name: smooth the old one away, then write.
      this.layout(W, H, HM, narrow)
    },
    layout(w, h, hem, slim) {
      const same = w === W && h === H && hem === HM && nx > 0
      W = w
      H = h
      HM = hem
      narrow = slim
      const base = narrow ? 8.5 : clamp(w / 126, 8, 14)
      const was = { cur, nx, S }
      // Long names mean small letters, and small letters need small sequins.
      S = clamp(fitOf(name, w, HM, narrow).sx * 0.077, narrow ? 4.6 : 6, base)
      F = narrow ? 0.6 : 1
      K = narrow ? 0.045 : 0.0245
      nx = Math.ceil(w / S) + 10
      ny = Math.ceil(HM / (S * 0.74)) + 6
      const n = nx * ny
      ;[cur, vel, goal, late, due, luck, wave, push] = Array.from({ length: 8 }, () => new Float32Array(n))
      tex = new Float32Array(n * 4)
      for (let k = 0; k < n; k++) {
        luck[k] = chance(k)
        tex[k * 4 + 2] = chance(k + 0.31) - 0.5
        tex[k * 4 + 3] = chance(k + 0.77) - 0.5
      }
      letter()
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, nx, ny, 0, gl.RGBA, gl.FLOAT, tex)
      for (const [key, v] of [["S", S], ["K", K], ["HM", HM], ["F", F]] as [string, number][]) gl.uniform1f(u(key), v)
      gl.uniform2f(u("R"), W, H)
      moving = true
      if (still) return settle()
      if (same) {
        // Same cloth, new name: carry the old letters over so the sweep has something to smooth away.
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++) {
            const k = j * nx + i, oj = Math.round(cy(j) / (was.S * 0.74) + 1.5)
            const oi = Math.round(cx(i, j) / was.S + 3.5 - (oj & 1 ? 0.5 : 0))
            cur[k] = goal[k] = (was.cur[oj * was.nx + oi] ?? 0) > 0.5 ? 1 : 0
            turnTo(k, 0, (1 - clamp(cy(j) / HM, 0, 1)) * (SWEEP - 0.2) + luck[k] * 0.2)
          }
        fresh = true
        rest = -1
        return write(letters, SWEEP)
      }
      if (!fresh) return settle()
      // Still writing: carry on from the same moment at the new size.
      const c = clock
      write(letters, 0.5)
      clock = c
      for (let k = 0; k < n; k++) if (due[k] <= c - 0.5) cur[k] = goal[k] = 1
    },
    pixels(density) {
      gl.uniform1f(u("D"), density)
      moving = true
    },
    press(x, y) {
      if (still) return
      const [px, py] = unfold(x, y)
      for (let k = 0; k < push.length; k++) {
        const j = Math.floor(k / nx)
        push[k] += 30 * Math.exp(-((cx(k % nx, j) - px) ** 2 + (cy(j) - py) ** 2) / 700)
      }
      rippling = true
    },
    step(dt, t, p) {
      time = still ? 0 : t
      if (p.in && (p.dx || p.dy)) brush(p)
      let pen: [number, number, number] | null = null
      if (plan.length) {
        const was = clock
        clock += dt
        for (const l of plan) {
          const from = was - l.at + l.a, to = Math.min(clock - l.at + l.a, l.b)
          if (to < l.a || from >= l.b) continue
          for (let k = 0; k < goal.length; k++) if (due[k] >= l.a && due[k] < l.b && due[k] <= to && (due[k] > from || from <= l.a)) turnTo(k, 1, luck[k] * 0.05)
          let lo = 0, hi = path.length - 1
          while (lo < hi) {
            const m = (lo + hi) >> 1
            if (path[m][2] < to) lo = m + 1
            else hi = m
          }
          pen = path[lo]
        }
        const end = plan[plan.length - 1]
        if (clock > end.at + end.b - end.a) {
          plan = []
          fresh = false
        }
      } else if (rest > 0) {
        rest -= dt
        if (rest <= 0) tidy()
      }
      const n = Math.max(1, Math.ceil(dt * 120))
      for (let i = 0; i < n; i++) if (sim(dt / n)) moving = true
      // The cloth dents under the hand, or under the unseen finger that writes.
      const live = p.in && p.idle < 2.4 && p.y < HM + 20
      const to: Pt = still ? [W * 0.4, HM * 0.4] : live ? [p.x, p.y] : pen ? [pen[0], pen[1]] : [W * (0.5 + 0.44 * Math.sin(time * 0.5)), HM * (0.45 + 0.3 * Math.cos(time * 0.63))]
      light ??= pen || still ? to : [W * 0.1, H * 0.3]
      const k = ease(dt, pen && !live ? 14 : 5)
      light[0] = lerp(light[0], to[0], k)
      light[1] = lerp(light[1], to[1], k)
      glow = lerp(glow, !still && (live || pen) ? 1 : 0, ease(dt, 3))
    },
    draw() {
      // With reduced motion the cloth hangs still, so only redraw what changed.
      if (still && !moving) return
      moving = false
      for (let k = 0; k < cur.length; k++) {
        tex[k * 4] = cur[k]
        tex[k * 4 + 1] = clamp(wave[k], -0.9, 0.9)
      }
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, nx, ny, gl.RGBA, gl.FLOAT, tex)
      gl.uniform1f(u("T"), time)
      gl.uniform1f(u("PW"), glow)
      gl.uniform2f(u("P"), light ? light[0] : W * 0.4, light ? light[1] : HM * 0.4)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}

/** The name as plain strokes, for browsers without WebGL2. */
function PlainName({ name, narrow }: { name: string; narrow: boolean }) {
  const rows = rowsOf(name, narrow)
  const wide = Math.max(0.7, ...rows.map(widthOf))
  return (
    <svg viewBox={`-0.15 -0.15 ${wide + 0.3} ${rows.length * 1.6 - 0.05}`} aria-hidden="true">
      {rows.flatMap((row, ri) => {
        let x = (wide - widthOf(row)) / 2
        return [...row].flatMap((c, ci) => {
          const [adv, ...strokes] = GLYPHS[c]
          const left = x
          x += adv + GAP
          return strokes.map((st, si) => <polyline key={ri + "-" + ci + "-" + si} points={st.map(([a, b]) => `${left + a},${ri * 1.6 + b * 1.25}`).join(" ")} />)
        })
      })}
    </svg>
  )
}

export default function SequinWallHero({
  name = "Kedhar",
  line = "I'm Kedhareswer. I design interfaces you want to run your hand across.",
  ctaLabel = "See my work",
  ctaHref = "#work",
  front = "#e41637",
  back = "#f7f7fb",
  wall = "#f2c3bb",
  ink = "#3b040b",
  button = "#8d0a1a",
  height = "100svh",
  className,
  style,
}: SequinWallHeroProps) {
  const root = React.useRef(null as HTMLElement | null)
  const host = React.useRef(null as HTMLDivElement | null)
  const foot = React.useRef(null as HTMLDivElement | null)
  const stage = React.useRef(null as Stage | null)
  const [still, setStill] = React.useState(false)
  const [flat, setFlat] = React.useState(false)
  useFont(FONT_HREF)

  React.useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)")
    const read = () => setStill(m.matches)
    read()
    m.addEventListener("change", read)
    return () => m.removeEventListener("change", read)
  }, [])

  React.useEffect(() => {
    if (!root.current || !host.current || !foot.current) return
    const s = mount(root.current, host.current, foot.current, still, setFlat)
    stage.current = s
    return () => {
      stage.current = null
      s.stop()
    }
  }, [still])

  React.useEffect(() => {
    stage.current?.look({ name, front, back, wall })
  }, [name, front, back, wall, still])

  const vars = { "--swh-front": front, "--swh-back": back, "--swh-wall": wall, "--swh-ink": ink, "--swh-btn": button, "--swh-btn-ink": onButton(button, ink) }
  return (
    <section ref={root} className={"swh-root" + (className ? " " + className : "")} style={{ height, ...vars, ...style } as React.CSSProperties}>
      <style>{CSS}</style>
      <h1 className="swh-name">{name}</h1>
      <div ref={host} className="swh-stage">
        <div className="swh-flat">
          {flat ? (
            <>
              <PlainName name={name} narrow={false} />
              <PlainName name={name} narrow />
            </>
          ) : null}
        </div>
      </div>
      <div ref={foot} className="swh-foot">
        <div className="swh-line">{line}</div>
        {ctaLabel ? (
          <a className="swh-cta" href={ctaHref}>
            {ctaLabel}
          </a>
        ) : null}
      </div>
    </section>
  )
}
