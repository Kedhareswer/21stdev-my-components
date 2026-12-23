"use client"

import * as React from "react"

/**
 * Day and Night Sheet Hero: your name stands in a daytime sky with a clear ribbed
 * sheet lying on top. Through the sheet it is night. Drag the sheet anywhere.
 */

export type DayNightSheetHeroProps = {
  /** The big word. Four to eight letters look best. */
  name?: string
  /** Two landscape pictures: the scene, and what the sheet shows. */
  day?: string
  night?: string
  /** Colour of the word outside and under the sheet (hex). */
  dayInk?: string
  nightInk?: string
  /** How far bright clouds in the picture drift in front of the word, 0 to 1. */
  veil?: number
  /** Twinkling stars in the upper part of the night. */
  stars?: boolean
  /** Optional supporting line and button along the bottom. */
  line?: string
  ctaLabel?: string
  ctaHref?: string
  /** Any CSS length. */
  height?: number | string
  className?: string
  style?: React.CSSProperties
}

const SITE = "https://kedhar-components.pages.dev/"
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Archivo:wght@600;700;800&display=swap"

const CSS =
  ".dns-root{position:relative;width:100%;overflow:hidden;container-type:size;background-size:cover;background-position:50% 40%;font-family:Archivo,ui-sans-serif,system-ui,sans-serif;touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:grab}" +
  ".dns-root[data-drag]{cursor:grabbing}" +
  ".dns-root *{box-sizing:border-box}" +
  ".dns-stage{position:absolute;inset:0}" +
  ".dns-stage canvas{position:absolute;inset:0;width:100%;height:100%;max-width:none;display:block}" +
  ".dns-name{position:absolute;left:0;right:0;top:46%;margin:0;transform:translateY(-50%);text-align:center;font-weight:800;font-size:min(20cqw,50cqh);line-height:1;letter-spacing:-.03em;pointer-events:none}" +
  ".dns-root[data-live] .dns-name{opacity:0}" +
  ".dns-foot{position:absolute;left:40px;right:40px;bottom:36px;display:flex;align-items:center;justify-content:space-between;gap:20px;pointer-events:none}" +
  ".dns-line{margin:0;max-width:26em;font-weight:600;font-size:clamp(18px,1.7cqw,24px);line-height:1.3;text-wrap:balance}" +
  ".dns-cta{pointer-events:auto;flex:none;margin-left:auto;padding:16px 28px;border-radius:999px;color:#fff;font-weight:700;font-size:17px;line-height:1.3;text-decoration:none;transition:transform .3s}" +
  ".dns-cta:hover{transform:scale(1.04)}" +
  ".dns-cta:focus-visible{outline:3px solid #fff;outline-offset:3px}" +
  "@container (max-width:760px){.dns-foot{left:20px;right:20px;bottom:28px;flex-direction:column;align-items:flex-start}.dns-cta{margin-left:0}}" +
  "@media (prefers-reduced-motion:reduce){.dns-cta{transition:none}}"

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

/* ------------------------------------------------------------ the sky and the sheet */

const SHEET = `uniform sampler2DArray A,B;uniform vec4 Q;uniform vec3 I0,I1;uniform float VEIL,STARS,LIFE,RIB;
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float word(vec2 q,float lod){return textureLod(B,vec3(q,0.),lod).r;}
vec3 sky(vec2 q,float k){float as=R.x/R.y;vec2 s=as>1.5?vec2(1,1.5/as):vec2(as/1.5,1);
  return texture(A,vec3((q-.5)*s*.92+.5+vec2(sin(T*.05)*.02*LIFE,0),k)).rgb;}
vec3 day(vec2 q){vec3 c=sky(q,0.);float cl=smoothstep(.62,.93,c.r)*smoothstep(.42,.72,q.y)*VEIL;return mix(c,I0,word(q,0.)*(1.-cl*.94));}
vec3 night(vec2 q,vec2 px){
  vec3 c=sky(q,1.)*1.12;float cl=smoothstep(.26,.62,c.b)*smoothstep(.42,.72,q.y)*VEIL;
  vec2 g=floor(px/4.);float h=hash(g),tw=.55+.45*sin(T*(1.2+h*3.)*LIFE+h*6283.);
  c+=STARS*step(.9945,h)*smoothstep(.42,.12,length(fract(px/4.)-.5))*tw*1.5*smoothstep(.62,.1,q.y);
  c+=I1*I1*I1*(word(q,6.)*.42+word(q,4.)*.2);return mix(c,I1,word(q,0.)*(1.-cl*.8));}
void main(){
  vec2 p=PX,l=p-Q.xy;float d=box(l,Q.zw,22.);vec3 c=day(p/R);
  c*=1.-.40*smoothstep(46.,-20.,box(l-vec2(0,26),Q.zw-8.,26.))*step(0.,d);
  if(d<1.){
    // Each rib magnifies the strip beneath it. The last few at either edge still catch the day.
    float x=(l.x+Q.z)/RIB,i=floor(x),u=fract(x)-.5,cx=(i+.5)*RIB-Q.z;vec2 s=vec2(Q.x+cx+u*RIB*1.9,p.y);
    vec3 n=(Q.z-abs(cx))/Q.z*7.+u*1.3>.55?night(s/R,p):day(s/R);
    float v=u*2.;n*=.84+.18*sqrt(max(1.-v*v*.9,0.));
    float sweep=exp(-pow((l.x/Q.z*.8+l.y/Q.w*.35-sin(T*.35*LIFE)*1.1)*1.7,2.));
    n+=vec3(.75,.85,1.)*(.045+.20*sweep)*pow(max(1.-abs(v+.45)*1.7,0.),3.);
    n+=smoothstep(3.2,.4,abs(d+1.6))*.34*(.6+.4*step(l.y,0.));c=mix(c,n,smoothstep(.7,-.7,d));}
  o=vec4(c+(hash(gl_FragCoord.xy)-.5)*.014,1);}`

type Look = { name: string; dayInk: string; nightInk: string; veil: number; stars: boolean }

function sheet(gl: WebGL2RenderingContext, art: (HTMLImageElement | null)[], look: Look, foot: () => number, drag: (on: boolean) => void, still: boolean): Scene {
  const u = program(gl, SHEET)
  layers(gl, 0, 1536, 1024, art.map(cover))
  gl.uniform1i(u("A"), 0)
  gl.uniform1i(u("B"), 1)
  gl.uniform3fv(u("I0"), rgb(look.dayInk))
  gl.uniform3fv(u("I1"), rgb(look.nightInk))
  gl.uniform1f(u("VEIL"), look.veil)
  gl.uniform1f(u("STARS"), look.stars ? 1 : 0)
  gl.uniform1f(u("LIFE"), still ? 0 : 1)
  let W = 1, H = 1, bw = 0, bh = 0, x = 0, y = 0, tx = 0, ty = 0, ox = 0, oy = 0
  let floor = 0, turn = 0, rest = 9, reach = 0.27, word: WebGLTexture | null = null
  const homeX = () => W * (0.5 - reach * Math.cos(turn))
  const homeY = () => Math.min(H * (0.47 + 0.03 * Math.sin(turn * 1.7)), floor)
  return {
    resize(w, h) {
      const small = w < 760
      const kx = w / W
      const ky = h / H
      bw = w * (small ? 0.33 : 0.19)
      bh = h * (small ? 0.3 : 0.37)
      reach = small ? 0.13 : 0.27
      W = w
      H = h
      // With a line or button along the bottom, the sheet stays clear of it.
      const room = foot()
      floor = room ? h - room - bh - 28 : h - bh * 0.6
      gl.uniform1f(u("RIB"), clamp(w / 96, 8, 15))
      if (word) {
        x *= kx
        tx *= kx
        y *= ky
        ty *= ky
        gl.deleteTexture(word)
      } else {
        x = tx = homeX()
        y = ty = homeY()
      }
      const cw = w > h ? 2048 : 1024
      word = layers(gl, 1, cw, Math.min(2560, Math.round((cw * h) / w)), [(g, a, b) => {
        g.fillStyle = "#000"
        g.fillRect(0, 0, a, b)
        g.fillStyle = "#fff"
        g.textAlign = "center"
        const face = (px: number) => {
          g.font = "800 " + px + "px Archivo,Arial,sans-serif"
          if ("letterSpacing" in g) g.letterSpacing = -px * 0.025 + "px"
        }
        face(200)
        const px = Math.min((200 * a * (small ? 0.88 : 0.86)) / g.measureText(look.name).width, b * 0.62)
        face(px)
        g.fillText(look.name, a / 2 - px * 0.0125, b * (small ? 0.42 : 0.46) + px * 0.345)
      }])
    },
    down(p) {
      ox = p.x - tx
      oy = p.y - ty
      // Pressing beside the sheet calls it over.
      if (Math.abs(ox) > bw || Math.abs(oy) > bh) ox = oy = 0
      drag(true)
    },
    up() {
      drag(false)
      // Pick the drift up from where the sheet was left.
      turn = Math.acos(clamp((0.5 - tx / W) / reach, -1, 1))
      rest = 0
    },
    frame(dt, t, p) {
      if (p.down) {
        tx = p.x - ox
        ty = p.y - oy
      } else if (!still) {
        rest += dt
        const go = clamp((rest - 1.6) / 1.5, 0, 1)
        turn += dt * 0.42 * go
        tx = lerp(tx, homeX(), ease(dt, 1.2) * go)
        ty = lerp(ty, homeY(), ease(dt, 1.2) * go)
      }
      tx = clamp(tx, bw * 0.5, W - bw * 0.5)
      ty = Math.min(Math.max(ty, bh * 0.6), floor)
      const k = still ? 1 : ease(dt, p.down ? 13 : 5)
      x = lerp(x, tx, k)
      y = lerp(y, ty, k)
      gl.uniform1f(u("T"), t)
      gl.uniform4f(u("Q"), x, y, bw, bh)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}

export default function DayNightSheetHero({
  name = "Kedhar",
  day = SITE + "day-night-sheet-hero/day.webp",
  night = SITE + "day-night-sheet-hero/night.webp",
  dayInk = "#09216b",
  nightInk = "#ffde8c",
  veil = 1,
  stars = true,
  line,
  ctaLabel,
  ctaHref = "#work",
  height = "100svh",
  className,
  style,
}: DayNightSheetHeroProps) {
  const root = React.useRef(null as HTMLElement | null)
  const host = React.useRef(null as HTMLDivElement | null)
  useFont(FONT_HREF)

  React.useEffect(() => {
    const el = root.current
    const box = host.current
    if (!el || !box) return
    let stop = () => {}
    let dead = false
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    // The word is drawn into a texture, so the stylesheet and the face must both be in first.
    const link = document.querySelector('link[href="' + FONT_HREF + '"]') as HTMLLinkElement | null
    const css = new Promise((r) => (!link || link.sheet ? r(0) : link.addEventListener("load", r, { once: true })))
    const face = css.then(() => document.fonts.load("800 80px Archivo", name))
    const font = Promise.race([face, new Promise((r) => setTimeout(r, 3000))]).catch(() => null)
    Promise.all([Promise.all([load(day), load(night)]), font]).then(([art]) => {
      if (dead) return
      const foot = () => {
        const bar = el.querySelector(".dns-foot") as HTMLElement | null
        return bar ? el.clientHeight - bar.offsetTop : 0
      }
      const look = { name, dayInk, nightInk, veil: clamp(veil, 0, 1), stars }
      stop = mount(el, box, (gl) => sheet(gl, art, look, foot, (on) => void el.toggleAttribute("data-drag", on), still))
      el.toggleAttribute("data-live", !!box.querySelector("canvas"))
    })
    return () => {
      dead = true
      stop()
      el.removeAttribute("data-live")
    }
  }, [name, day, night, dayInk, nightInk, veil, stars, line, ctaLabel])

  return (
    <section
      ref={root}
      className={"dns-root" + (className ? " " + className : "")}
      style={{ height, backgroundColor: "#8cc6f5", backgroundImage: 'url("' + day + '")', color: dayInk, ...style }}
    >
      <style>{CSS}</style>
      <div ref={host} className="dns-stage" />
      <h1 className="dns-name">{name}</h1>
      {line || ctaLabel ? (
        <div className="dns-foot">
          {line ? <p className="dns-line">{line}</p> : null}
          {ctaLabel ? <a className="dns-cta" href={ctaHref} style={{ backgroundColor: dayInk }}>{ctaLabel}</a> : null}
        </div>
      ) : null}
    </section>
  )
}
