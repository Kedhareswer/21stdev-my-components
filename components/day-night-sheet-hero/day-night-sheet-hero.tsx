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
  ".dns-root{position:relative;width:100%;overflow:hidden;container-type:size;font-family:Archivo,ui-sans-serif,system-ui,sans-serif;touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:grab}" +
  ".dns-root[data-drag]{cursor:grabbing}" +
  ".dns-root *{box-sizing:border-box}" +
  ".dns-stage{position:absolute;inset:0;opacity:0;transition:opacity .7s ease}" +
  ".dns-root[data-live] .dns-stage{opacity:1}" +
  ".dns-stage canvas{position:absolute;inset:0;width:100%;height:100%;max-width:none;display:block}" +
  ".dns-name{position:absolute;left:0;right:0;top:46%;margin:0;transform:translateY(-50%);text-align:center;font-weight:800;font-size:min(20cqw,50cqh);line-height:1;letter-spacing:-.025em;pointer-events:none;animation:dns-late .6s ease 5s both}" +
  ".dns-root[data-live] .dns-name{animation:none;opacity:0}" +
  "@keyframes dns-late{from{opacity:0}to{opacity:1}}" +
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
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null
    gl.attachShader(p, s)
  }
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null
  gl.useProgram(p)
  const at: Record<string, WebGLUniformLocation | null> = {}
  return (name: string) => (name in at ? at[name] : (at[name] = gl.getUniformLocation(p, name)))
}

type Pointer = { x: number; y: number; dx: number; dy: number; in: boolean; down: boolean; idle: number }
type Scene = {
  resize(w: number, h: number, d: number): void
  frame(dt: number, t: number, p: Pointer): void
  down?(p: Pointer): void
  up?(p: Pointer): void
  end?(): void
}

/** Owns the canvas, sizing, pointer and loop. Runs only while on screen. Returns a cleanup. */
function mount(root: HTMLElement, host: HTMLElement, make: (gl: WebGL2RenderingContext) => Scene | null, make2d: (g: CanvasRenderingContext2D, host: HTMLElement) => Scene) {
  const canvas = () => {
    const c = document.createElement("canvas")
    c.setAttribute("aria-hidden", "true")
    return c
  }
  let cv = canvas()
  let gl = cv.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" })
  let made = gl && make(gl)
  // No WebGL2, or a driver that refuses the shader: draw the same scene on a 2D canvas.
  const plain = () => {
    cv.remove()
    cv = canvas()
    gl = null
    host.prepend(cv)
    return make2d(cv.getContext("2d", { alpha: false })!, host)
  }
  if (made) host.prepend(cv)
  else made = plain()
  const off = new AbortController()
  const on = { signal: off.signal }
  const P: Pointer = { x: 0, y: 0, dx: 0, dy: 0, in: false, down: false, idle: 99 }
  const U = { R: null as WebGLUniformLocation | null }
  let scene = made
  let W = 0, H = 0, raf = 0, last = 0, t = 0, slow = 0, q = 1, seen = false, lost = 0

  const size = () => {
    W = host.clientWidth
    H = host.clientHeight
    if (!W || !H) return
    const d = Math.min((window.devicePixelRatio || 1) * (gl ? 1.25 : 1), 1.6) * q
    cv.width = Math.round(W * d)
    cv.height = Math.round(H * d)
    gl?.viewport(0, 0, cv.width, cv.height)
    scene.resize(W, H, d)
    if (!gl) return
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
    if (W && H && !gl?.isContextLost()) scene.frame(dt, t, P)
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
  cv.addEventListener("webglcontextlost", (e) => {
    e.preventDefault()
    // Browsers that have had too many graphics crashes never give it back.
    lost = window.setTimeout(() => {
      scene = plain()
      size()
    }, 1500)
  }, on)
  cv.addEventListener("webglcontextrestored", () => {
    clearTimeout(lost)
    if (!gl) return
    scene = make(gl) || plain()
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
    clearTimeout(lost)
    cancelAnimationFrame(raf)
    off.abort()
    ro.disconnect()
    io.disconnect()
    scene.end?.()
    gl?.getExtension("WEBGL_lose_context")?.loseContext()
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

/** Where the sheet is: rolls in, drifts across the name, follows a drag. Shared by both painters. */
function mover(foot: () => number, drag: (on: boolean) => void, still: boolean) {
  let W = 0, H = 0, tx = 0, ty = 0, ox = 0, oy = 0
  let floor = 0, turn = 0, rest = 9, reach = 0.27, intro = still ? 1 : 0
  const m = { x: 0, y: 0, bw: 0, bh: 0, rib: 12 }
  const homeX = () => W * (0.5 - reach * Math.cos(turn))
  const homeY = () => Math.min(H * (0.47 + 0.03 * Math.sin(turn * 1.7)), floor)
  return {
    m,
    resize(w: number, h: number) {
      const small = w < 760
      const kx = W ? w / W : 0
      const ky = H ? h / H : 0
      m.bw = w * (small ? 0.33 : 0.19)
      m.bh = h * (small ? 0.3 : 0.37)
      m.rib = clamp(w / 96, 8, 15)
      reach = small ? 0.13 : 0.27
      W = w
      H = h
      // With a line or button along the bottom, the sheet stays clear of it.
      const room = foot()
      floor = room ? h - room - m.bh - 28 : h - m.bh * 0.6
      if (kx) {
        m.x *= kx
        tx *= kx
        m.y *= ky
        ty *= ky
      } else {
        m.x = tx = homeX()
        m.y = ty = homeY()
      }
    },
    down(p: Pointer) {
      intro = 1
      ox = p.x - tx
      oy = p.y - ty
      // Pressing beside the sheet calls it over.
      if (Math.abs(ox) > m.bw || Math.abs(oy) > m.bh) ox = oy = 0
      drag(true)
    },
    up() {
      drag(false)
      // Pick the drift up from where the sheet was left.
      turn = Math.acos(clamp((0.5 - tx / W) / reach, -1, 1))
      rest = 0
    },
    step(dt: number, p: Pointer) {
      if (intro < 1) {
        // It slides in from the left and settles over the first letters.
        intro = Math.min(1, intro + dt / 1.9)
        const e = 1 - Math.pow(1 - intro, 3) * (1 + 3 * intro)
        tx = homeX()
        ty = homeY()
        m.x = lerp(-m.bw - 60, tx, e)
        m.y = ty
        return
      }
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
      tx = clamp(tx, m.bw * 0.5, W - m.bw * 0.5)
      ty = Math.min(Math.max(ty, m.bh * 0.6), floor)
      const k = still ? 1 : ease(dt, p.down ? 13 : 5)
      m.x = lerp(m.x, tx, k)
      m.y = lerp(m.y, ty, k)
    },
  }
}

/** The name in white on black, sized to the stage. */
const wordArt = (name: string, small: boolean): Draw => (g, a, b) => {
  g.fillStyle = "#000"
  g.fillRect(0, 0, a, b)
  g.fillStyle = "#fff"
  g.textAlign = "center"
  const face = (px: number) => {
    g.font = "800 " + px + "px Archivo,Arial,sans-serif"
    if ("letterSpacing" in g) g.letterSpacing = -px * 0.025 + "px"
  }
  face(200)
  const px = Math.min((200 * a * (small ? 0.88 : 0.86)) / g.measureText(name).width, b * 0.62)
  face(px)
  g.fillText(name, a / 2 - px * 0.0125, b * (small ? 0.42 : 0.46) + px * 0.345)
}

type Art = (HTMLImageElement | null)[]
type Move = ReturnType<typeof mover>

function sheet(gl: WebGL2RenderingContext, art: Art, look: Look, move: Move, still: boolean): Scene | null {
  const u = program(gl, SHEET)
  if (!u) return null
  layers(gl, 0, 1536, 1024, art.map(cover))
  gl.uniform1i(u("A"), 0)
  gl.uniform1i(u("B"), 1)
  gl.uniform3fv(u("I0"), rgb(look.dayInk))
  gl.uniform3fv(u("I1"), rgb(look.nightInk))
  gl.uniform1f(u("VEIL"), look.veil)
  gl.uniform1f(u("STARS"), look.stars ? 1 : 0)
  gl.uniform1f(u("LIFE"), still ? 0 : 1)
  let word: WebGLTexture | null = null
  return {
    resize(w, h) {
      move.resize(w, h)
      gl.uniform1f(u("RIB"), move.m.rib)
      if (word) gl.deleteTexture(word)
      const cw = w > h ? 2048 : 1024
      word = layers(gl, 1, cw, Math.min(2560, Math.round((cw * h) / w)), [wordArt(look.name, w < 760)])
    },
    down: move.down,
    up: move.up,
    frame(dt, t, p) {
      move.step(dt, p)
      const { x, y, bw, bh } = move.m
      gl.uniform1f(u("T"), t)
      gl.uniform4f(u("Q"), x, y, bw, bh)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}

const surface = (w: number, h: number) => {
  const c = document.createElement("canvas")
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return [c, c.getContext("2d", { willReadFrequently: false })!] as const
}
const smooth = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a), 0, 1)
  return k * k * (3 - 2 * k)
}
const slab = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}

/**
 * The same scene without WebGL. Day and night are painted once; the sheet is a small canvas
 * of its own, so each frame only redraws the ribs and never the whole sky.
 */
function sheet2d(g: CanvasRenderingContext2D, host: HTMLElement, art: Art, look: Look, move: Move, still: boolean): Scene {
  let D = 1, W = 1, H = 1, sw = 1, sh = 1
  let scenes: HTMLCanvasElement[] = []
  let shade: HTMLCanvasElement, mask: HTMLCanvasElement
  let twinkle: HTMLCanvasElement[] = []
  const [shadow, dg] = surface(1, 1)
  const [pane, pg] = surface(1, 1)
  for (const c of [shadow, pane]) {
    c.setAttribute("aria-hidden", "true")
    c.style.inset = "0 auto auto 0"
    host.append(c)
  }

  const paint = () => {
    const w = Math.round(W * D)
    const h = Math.round(H * D)
    const pixels = (draw: Draw) => {
      const [, c] = surface(w, h)
      draw(c, w, h)
      return c.getImageData(0, 0, w, h)
    }
    const as = W / H
    const kx = (as > 1.5 ? 1 : as / 1.5) * 0.92
    const ky = (as > 1.5 ? 1.5 / as : 1) * 0.92
    const sky = (im: HTMLImageElement | null) => pixels((c) => {
      const [full, fg] = surface(1536, 1024)
      cover(im)(fg, 1536, 1024)
      c.imageSmoothingQuality = "high"
      c.drawImage(full, 768 * (1 - kx), 512 * (1 - ky), 1536 * kx, 1024 * ky, 0, 0, w, h)
    })
    const [wordC, wg] = surface(w, h)
    wordArt(look.name, W < 760)(wg, w, h)
    const word = wg.getImageData(0, 0, w, h).data
    // Halving again and again is a wide, cheap blur: that is the glow.
    const glow = (across: number) => pixels((c) => {
      let from: HTMLCanvasElement = wordC
      while (from.width / 2 > across) {
        const [to, tg] = surface(from.width / 2, from.height / 2)
        tg.drawImage(from, 0, 0, to.width, to.height)
        from = to
      }
      c.imageSmoothingQuality = "high"
      c.drawImage(from, 0, 0, w, h)
    }).data
    const wide = glow(32)
    const near = glow(128)
    const day = sky(art[0])
    const night = sky(art[1])
    const I0 = rgb(look.dayInk).map((v) => v * 255)
    const I1 = rgb(look.nightInk).map((v) => v * 255)
    const halo = rgb(look.nightInk).map((v) => v * v * v * 255)
    for (let y = 0, i = 0; y < h; y++) {
      const low = smooth(0.42, 0.72, y / h) * look.veil
      for (let x = 0; x < w; x++, i += 4) {
        const ink = word[i] / 255
        const a = ink * (1 - smooth(0.62, 0.93, day.data[i] / 255) * low * 0.94)
        const b = ink * (1 - smooth(0.26, 0.62, (night.data[i + 2] * 1.12) / 255) * low * 0.8)
        const lit = (wide[i] * 0.42 + near[i] * 0.2) / 255
        for (let k = 0; k < 3; k++) {
          day.data[i + k] += (I0[k] - day.data[i + k]) * a
          const n = Math.min(255, night.data[i + k] * 1.12 + halo[k] * lit)
          night.data[i + k] = n + (I1[k] - n) * b
        }
      }
    }
    scenes = [day, night].map((data) => {
      const [c, cg] = surface(w, h)
      cg.putImageData(data, 0, 0)
      return c
    })
    // Stars sit on the glass rather than behind it, or the ribs would show each one twice.
    twinkle = look.stars ? [0, 1, 2].map((k) => {
      const [c, sg] = surface(w, h)
      let seed = 7 + k * 991
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      sg.fillStyle = "#fff"
      const dot = Math.max(1, Math.round(1.6 * D))
      for (let i = (W * H * 0.6 * 0.0055) / 48; i > 0; i--) {
        const x = Math.round(rnd() * W * D)
        const y = Math.round(rnd() * H * 0.6 * D)
        sg.globalAlpha = (0.5 + 0.5 * rnd()) * smooth(0.62, 0.1, y / h)
        if (word[(y * w + x) * 4] < 20) sg.fillRect(x, y, dot, dot)
      }
      return c
    }) : []
  }

  return {
    resize(w, h, d) {
      W = w
      H = h
      D = d
      move.resize(w, h)
      const { bw, bh, rib } = move.m
      paint()
      g.drawImage(scenes[0], 0, 0)
      sw = Math.round(bw * 2 * D)
      sh = Math.round(bh * 2 * D)
      pane.width = sw
      pane.height = sh
      pane.style.width = sw / D + "px"
      pane.style.height = sh / D + "px"
      let c: CanvasRenderingContext2D
      ;[shade, c] = surface(sw, sh)
      for (let x = 0; x < sw; x++) {
        const v = ((((x + 0.5) / D / rib) % 1) - 0.5) * 2
        const dark = 1 - Math.min(1, 0.84 + 0.18 * Math.sqrt(Math.max(1 - v * v * 0.9, 0)))
        c.fillStyle = "rgba(0,0,0," + dark.toFixed(3) + ")"
        c.fillRect(x, 0, 1, sh)
        const line = 0.045 * Math.pow(Math.max(1 - Math.abs(v + 0.45) * 1.7, 0), 3)
        c.fillStyle = "rgba(205,225,255," + line.toFixed(3) + ")"
        c.fillRect(x, 0, 1, sh)
      }
      // The lit rim, brighter along the top.
      const rim = c.createLinearGradient(0, 0, 0, sh)
      rim.addColorStop(0, "rgba(255,255,255,.5)")
      rim.addColorStop(0.5, "rgba(255,255,255,.46)")
      rim.addColorStop(1, "rgba(255,255,255,.3)")
      c.strokeStyle = rim
      for (const wide of [5, 2.6]) {
        c.lineWidth = wide * D
        slab(c, 1.2 * D, 1.2 * D, sw - 2.4 * D, sh - 2.4 * D, 21 * D)
        c.stroke()
      }
      ;[mask, c] = surface(sw, sh)
      slab(c, 0, 0, sw, sh, 22 * D)
      c.fill()
      const pad = 90 * D
      shadow.width = sw + pad * 2
      shadow.height = sh + pad * 2
      shadow.style.width = shadow.width / D + "px"
      shadow.style.height = shadow.height / D + "px"
      dg.shadowColor = "rgba(0,0,0,.42)"
      dg.shadowBlur = 46 * D
      dg.shadowOffsetY = 26 * D + 9999
      slab(dg, pad + 6 * D, pad + 6 * D - 9999, sw - 12 * D, sh - 12 * D, 26 * D)
      dg.fill()
    },
    down: move.down,
    up: move.up,
    frame(dt, t, p) {
      move.step(dt, p)
      const { x, y, bw, bh, rib } = move.m
      const w = scenes[0].width
      const h = scenes[0].height
      const top = (y - bh) * D
      const strip = (from: HTMLCanvasElement, cx: number, u0: number, u1: number) => {
        // Each rib magnifies the strip beneath it.
        const a = Math.round((cx + u0 * rib + bw) * D)
        const b = Math.min(sw, Math.round((cx + u1 * rib + bw) * D))
        const wide = (u1 - u0) * rib * 1.9 * D
        if (b <= a) return
        const sx = clamp((x + cx + u0 * rib * 1.9) * D, 0, w - wide)
        const y0 = Math.max(0, top)
        const y1 = Math.min(h, top + sh)
        pg.drawImage(from, sx, y0, wide, y1 - y0, a, y0 - top, b - a, y1 - y0)
      }
      pg.globalCompositeOperation = "source-over"
      pg.clearRect(0, 0, sw, sh)
      for (let i = 0; i * rib < bw * 2; i++) {
        const cx = (i + 0.5) * rib - bw
        // The last few ribs at either edge still catch the day.
        const cut = clamp((0.55 - ((bw - Math.abs(cx)) / bw) * 7) / 1.3, -0.5, 0.5)
        if (cut > -0.5) strip(scenes[0], cx, -0.5, cut)
        if (cut < 0.5) strip(scenes[1], cx, cut, 0.5)
      }
      const edge = bw * 0.16 * D
      const y0 = Math.max(0, Math.round(top))
      const x0 = Math.max(0, Math.round((x - bw) * D + edge))
      const over = Math.min(w - x0, Math.round(sw - edge * 2))
      twinkle.forEach((c, k) => {
        pg.globalAlpha = still ? 0.8 : 0.6 + 0.4 * Math.sin(t * (1.3 + k * 0.6) + k * 2)
        pg.drawImage(c, x0, y0, over, sh, x0 - (x - bw) * D, y0 - top, over, sh)
      })
      pg.globalAlpha = 1
      pg.drawImage(shade, 0, 0)
      // A soft glint travels across the ribs.
      const at = still ? 0 : Math.sin(t * 0.35) * 1.1
      for (let i = 0; i * rib < bw * 2; i++) {
        const cx = (i + 0.5) * rib - bw
        const mid = (at - (cx / bw) * 0.8) / 0.35
        if (Math.abs(mid) > 5) continue
        const gleam = pg.createLinearGradient(0, 0, 0, sh)
        for (let k = 0; k <= 4; k++) {
          const e = Math.exp(-Math.pow((k / 2 - 1 - mid) * 0.35 * 1.7, 2))
          gleam.addColorStop(k / 4, "rgba(215,232,255," + (0.17 * e).toFixed(3) + ")")
        }
        pg.fillStyle = gleam
        pg.fillRect((cx - rib * 0.31 + bw) * D, 0, rib * 0.17 * D, sh)
      }
      pg.globalCompositeOperation = "destination-in"
      pg.drawImage(mask, 0, 0)
      pane.style.transform = "translate(" + (x - bw) + "px," + (y - bh) + "px)"
      shadow.style.transform = "translate(" + (x - bw - 90) + "px," + (y - bh - 90) + "px)"
    },
    end() {
      pane.remove()
      shadow.remove()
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
      const move = mover(foot, (on) => void el.toggleAttribute("data-drag", on), still)
      stop = mount(el, box, (gl) => sheet(gl, art, look, move, still), (g, box) => sheet2d(g, box, art, look, move, still))
      el.toggleAttribute("data-live", true)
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
      style={{ height, backgroundColor: "#8cc6f5", color: dayInk, ...style }}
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
