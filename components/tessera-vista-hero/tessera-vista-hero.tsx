"use client"

import { useEffect, useRef, useState } from "react"

/**
 * Tessera Vista Hero
 * A clean landing hero around one full-width band: a classical Mediterranean painting set
 * live in mosaic tiles by a WebGL2 shader. On load the tiles resolve from coarse to fine,
 * splitting in a staggered sweep. Under the pointer a soft loupe turns the tiles finer and,
 * at its centre, shows the true painting. The sea shimmers slowly, tile by tile. Below the
 * band a two-line display-serif headline breaks the grid around the copy and one CTA, with
 * a row of client wordmarks at the foot.
 */

export type TesseraVistaHeroProps = {
  brand?: string
  links?: { label: string; href: string }[]
  /** Two headline lines. The first sits flush left, the second is pushed to the right edge. */
  title?: [string, string]
  body?: string
  primary?: { label: string; href: string }
  secondary?: { label: string; href: string }
  navCta?: { label: string; href: string }
  clients?: string[]
  /** The painting. Off-origin images need CORS (the default host sends it). */
  painting?: string
  /** Greyscale mask of the water, white = sea. Drives the shimmer. */
  seaMask?: string
  paintingAlt?: string
  /** Horizontal / vertical focus of the painting when the band crops it, 0..1. */
  focus?: [number, number]
  /** Finest tile size in CSS px. Snapped to whole, even device pixels. */
  tile?: number
  height?: string | number
  className?: string
}

const IMG = "https://kedhar-components.pages.dev/tessera-vista-hero/"

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&display=swap"

const CSS =
  ".tv-root{--tv-page:#fbfaf7;--tv-ink:#151311;--tv-muted:#6d6860;--tv-soft:#efece6;--tv-line:rgba(21,19,17,.09);--tv-logo:#9b968e;position:relative;width:100%;overflow:hidden;container-type:size;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;background:var(--tv-page);color:var(--tv-ink);font-family:Inter,ui-sans-serif,system-ui,sans-serif;isolation:isolate;--tv-g:clamp(18px,3.6cqw,56px)}" +
  ":where(.dark) .tv-root{--tv-page:#100f0d;--tv-ink:#f3efe7;--tv-muted:#a29c92;--tv-soft:#1f1d1a;--tv-line:rgba(243,239,231,.1);--tv-logo:#77726a}" +
  ".tv-root *{box-sizing:border-box}" +
  ".tv-root img{max-width:none;display:block}" +
  ".tv-root :where(a,button){color:inherit;font:inherit;text-decoration:none;background:none;border:0;margin:0;padding:0;cursor:pointer}" +
  ".tv-nav{position:relative;z-index:6;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;height:clamp(50px,8cqh,68px);padding:0 var(--tv-g)}" +
  ".tv-brand{display:inline-flex;align-items:center;gap:9px;font-weight:600;font-size:17px;letter-spacing:-.02em;justify-self:start}" +
  ".tv-brand svg{width:18px;height:18px;flex:none}" +
  ".tv-brand b{font-weight:600}.tv-brand i{font-style:normal;font-weight:400;color:var(--tv-muted)}" +
  ".tv-links{display:flex;gap:clamp(18px,2.4cqw,34px);font-size:14px}" +
  ".tv-links a{opacity:.82;transition:opacity .25s}" +
  ".tv-links a:hover,.tv-links a:focus-visible{opacity:1}" +
  ".tv-ghost{justify-self:end;display:inline-flex;align-items:center;height:36px;padding:0 16px;border-radius:999px;background:var(--tv-soft);font-size:14px;font-weight:500;transition:background .3s,transform .35s cubic-bezier(.2,.7,.2,1)}" +
  ".tv-ghost:hover{transform:translateY(-1px)}" +
  ".tv-menu-btn{display:none;justify-self:end;width:38px;height:38px;border-radius:999px;background:var(--tv-soft);align-items:center;justify-content:center}" +
  ".tv-menu-btn span{position:relative;display:block;width:15px;height:1.5px;background:var(--tv-ink);transition:background .3s}" +
  ".tv-menu-btn span::before,.tv-menu-btn span::after{content:'';position:absolute;left:0;width:15px;height:1.5px;background:var(--tv-ink);transition:transform .35s cubic-bezier(.2,.7,.2,1)}" +
  ".tv-menu-btn span::before{top:-5px}.tv-menu-btn span::after{top:5px}" +
  ".tv-menu-btn[aria-expanded=true] span{background:transparent}" +
  ".tv-menu-btn[aria-expanded=true] span::before{transform:translateY(5px) rotate(45deg)}" +
  ".tv-menu-btn[aria-expanded=true] span::after{transform:translateY(-5px) rotate(-45deg)}" +
  ".tv-sheet{position:absolute;z-index:7;left:var(--tv-g);right:var(--tv-g);top:calc(clamp(50px,8cqh,68px) - 4px);padding:10px;border-radius:18px;background:var(--tv-page);box-shadow:0 1px 0 var(--tv-line) inset,0 0 0 1px var(--tv-line),0 24px 48px -20px rgba(0,0,0,.35);opacity:0;transform:translateY(-8px);pointer-events:none;transition:opacity .35s ease,transform .45s cubic-bezier(.2,.7,.2,1)}" +
  ".tv-sheet[data-open=true]{opacity:1;transform:translateY(0);pointer-events:auto}" +
  ".tv-sheet ul{list-style:none;margin:0;padding:0;display:grid}" +
  ".tv-sheet li a{display:flex;align-items:center;justify-content:space-between;padding:11px 12px;border-radius:11px;font-size:16px;transition:background .25s}" +
  ".tv-sheet li a:hover,.tv-sheet li a:focus-visible{background:var(--tv-soft)}" +
  ".tv-band{position:relative;min-height:0;overflow:hidden;background:var(--tv-page);touch-action:pan-y}" +
  ".tv-band canvas,.tv-band img{position:absolute;inset:0;width:100%;height:100%}" +
  ".tv-band img{object-fit:cover;opacity:0;transition:opacity 1s ease}" +
  ".tv-band[data-fallback=true] img{opacity:1}" +
  ".tv-hero{display:grid;grid-template-columns:minmax(0,1fr) clamp(290px,27cqw,360px);column-gap:clamp(24px,4cqw,64px);align-items:center;padding:clamp(16px,5.6cqh,56px) var(--tv-g);--tv-fs:min(4.9cqw,8.4cqh,92px)}" +
  ".tv-h1{margin:0;font-family:'Instrument Serif',ui-serif,Georgia,serif;font-weight:400;font-size:var(--tv-fs);line-height:1;letter-spacing:-.022em}" +
  ".tv-l{display:block;white-space:nowrap}" +
  ".tv-aside{display:grid;gap:clamp(14px,2.6cqh,22px);justify-items:start}" +
  ".tv-aside p{margin:0;max-width:34ch;font-size:clamp(13px,1.9cqh,15px);line-height:1.5;color:var(--tv-muted)}" +
  ".tv-ctas{display:flex;flex-wrap:wrap;gap:10px}" +
  ".tv-cta{display:inline-flex;align-items:center;gap:8px;height:clamp(36px,5.2cqh,42px);padding:0 clamp(14px,1.5cqw,18px);border-radius:999px;font-size:14.5px;font-weight:500;white-space:nowrap;transition:transform .35s cubic-bezier(.2,.7,.2,1),box-shadow .35s,background .3s}" +
  ".tv-cta svg{width:15px;height:15px;flex:none;transition:transform .6s cubic-bezier(.2,.7,.2,1)}" +
  ".tv-fill{background:var(--tv-ink);color:var(--tv-page)}" +
  ".tv-soft{background:var(--tv-soft)}" +
  ".tv-cta:hover{transform:translateY(-2px)}" +
  ".tv-fill:hover{box-shadow:0 12px 26px -14px rgba(0,0,0,.55)}" +
  ".tv-fill:hover svg{transform:rotate(90deg)}" +
  ".tv-strip{position:relative;border-top:1px solid var(--tv-line);border-bottom:1px solid var(--tv-line);height:clamp(52px,8.6cqh,74px);overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)}" +
  ".tv-track{display:flex;width:max-content;height:100%;animation:tv-marquee 48s linear infinite}" +
  ".tv-strip:hover .tv-track{animation-play-state:paused}" +
  ".tv-set{display:flex;align-items:center;height:100%}" +
  ".tv-logo{display:inline-flex;align-items:center;gap:7px;padding:0 clamp(26px,3.4cqw,52px);color:var(--tv-logo);font-size:clamp(15px,1.45cqw,20px);white-space:nowrap;transition:color .3s}" +
  ".tv-logo:hover{color:var(--tv-muted)}" +
  ".tv-logo svg{width:1em;height:1em;flex:none}" +
  ".tv-s0{font-family:'Instrument Serif',Georgia,serif;font-size:1.2em}" +
  ".tv-s1{font-weight:600;letter-spacing:-.04em}" +
  ".tv-s2{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.8em;letter-spacing:.14em;text-transform:uppercase}" +
  ".tv-s3{font-family:'Instrument Serif',Georgia,serif;font-style:italic;font-size:1.2em}" +
  ".tv-s4{font-weight:500;letter-spacing:.2em;text-transform:uppercase;font-size:.75em}" +
  ".tv-s5{font-weight:400;letter-spacing:-.02em}" +
  ".tv-in{animation:tv-rise .95s cubic-bezier(.2,.7,.2,1) both;animation-delay:var(--d,0s)}" +
  "@keyframes tv-rise{from{opacity:0;transform:translateY(16px);filter:blur(6px)}to{opacity:1;transform:translateY(0);filter:blur(0)}}" +
  "@keyframes tv-marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}" +
  "@container (max-width:767px){" +
  ".tv-links,.tv-ghost{display:none}" +
  ".tv-menu-btn{display:inline-flex;grid-column:3}" +
  ".tv-brand{grid-column:2;justify-self:center}" +
  ".tv-hero{grid-template-columns:minmax(0,1fr);row-gap:clamp(12px,2.4cqh,22px);--tv-fs:min(10.4cqw,7.4cqh,64px)}" +
  "}" +
  "@container (max-height:600px){.tv-aside p{display:none}}" +
  "@container (max-height:500px){.tv-strip{display:none}}" +
  "@media (prefers-reduced-motion:reduce){.tv-in{animation:none}.tv-track{animation:none!important}.tv-cta,.tv-cta svg,.tv-sheet{transition:none}}"

const MARKS = [
  "M3 3h6v6H3zM11 3h6v6h-6zM3 11h6v6H3z",
  "M10 2l8 8-8 8-8-8z",
  "M2 10a8 8 0 0 1 16 0z M2 12h16v6H2z",
  "M3 3h14v4H3zM3 9h9v4H3zM3 15h14v3H3z",
  "M10 2a8 8 0 1 0 0 16a8 8 0 1 0 0-16zm0 4a4 4 0 1 1 0 8a4 4 0 1 1 0-8z",
  "M2 17L10 3l8 14z",
]

// The shader keeps every tile edge on whole device pixels, so the mosaic stays crisp at any DPR.
const VERT = "#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"
const FRAG =
  "#version 300 es\nprecision highp float;" +
  "uniform sampler2D uTex;uniform sampler2D uSea;uniform vec2 uRes;uniform vec4 uRect;uniform float uCell;uniform float uTime;uniform float uIntro;uniform vec3 uLens;uniform float uTexel;out vec4 o;" +
  "float h(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}" +
  "vec2 uvOf(vec2 p){return uRect.xy+p/uRes*uRect.zw;}" +
  "vec3 cellCol(vec2 p,float s){vec2 c=(floor(p/s)+.5)*s;return textureLod(uTex,uvOf(c),max(0.,log2(s*uTexel))).rgb;}" +
  // a stitch fills its cell but a thin, half-clear gap on the right and bottom; edges land on whole device pixels
  "float stitchA(vec2 p,float s){vec2 q=mod(p,s);float g=max(1.,floor(s*.12));float ga=s<2.5?.84:s<3.5?.7:.58;return mix(ga,1.,step(q.x,s-g)*step(q.y,s-g));}" +
  // a faint cross-stitch weave: two diagonal threads catch a little light
  "float weave(vec2 p,float s){float g=max(1.,floor(s*.12));vec2 q=mod(p,s)/(s-g);float x=min(abs(q.x-q.y),abs(q.x+q.y-1.));return (.5-smoothstep(0.,.42,x))*smoothstep(3.,6.,s);}" +
  "void main(){vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);" +
  "float c8=uCell*16.;vec2 id8=floor(p/c8);" +
  "float delay=.25+(id8.x*c8/uRes.x)*1.15+(id8.y*c8/uRes.y)*.25+h(id8)*.4;" +
  "float lvl=4.-clamp((uIntro-delay)*2.4,0.,4.);" +
  "float d=length(p-uLens.xy);float R=uLens.z;float on=step(.5,R);" +
  // the loupe: a ring of coarser stitches around a window onto the true painting
  "lvl+=on*smoothstep(R*.5,R*.74,d)*(1.-smoothstep(R*.74,R,d));" +
  "float tw=on*(1.-smoothstep(R*.44,R*.6,d));" +
  "float L0=floor(lvl);float f=smoothstep(0.,1.,lvl-L0);" +
  "float s0=uCell*exp2(L0);float s1=s0*2.;" +
  "vec3 col=mix(cellCol(p,s0),cellCol(p,s1),f);" +
  "float a=mix(stitchA(p,s0),stitchA(p,s1),f);" +
  "float wv=mix(weave(p,s0),weave(p,s1),f);" +
  "vec2 id0=floor(p/s0);float j=(h(id0)-.5)*.07*(1.-f);" +
  "vec2 uv=uvOf((id0+.5)*s0);float m=texture(uSea,uv).r;float ph=h(id0+7.31)*6.2831;" +
  "float w=sin(uTime*.42+uv.x*16.-uv.y*46.+ph*.6);float sp=pow(max(0.,sin(uTime*.37+ph*11.)),90.);" +
  "col*=1.+wv*.09+j;col+=m*(w*.04+sp*.14)*vec3(.72,.88,1.);" +
  "vec3 tc=textureLod(uTex,uvOf(p),max(0.,log2(uTexel))).rgb;" +
  "col=mix(col,tc,tw);a=mix(a,1.,tw);" +
  "a*=smoothstep(0.,.55,uIntro-h(id8)*.25);" +
  "o=vec4(clamp(col,0.,1.)*a,a);}"

type Gl = WebGL2RenderingContext

export default function TesseraVistaHero({
  brand = "kedhar",
  links = [
    { label: "Work", href: "#work" },
    { label: "Components", href: "#components" },
    { label: "Process", href: "#process" },
    { label: "About", href: "#about" },
    { label: "Contact", href: "#contact" },
  ],
  title = ["I build the web,", "one tile at a time"],
  body = "Kedhareswer designs and builds interfaces, components and motion, with every detail set in place by hand.",
  primary = { label: "Start a project", href: "#contact" },
  secondary = { label: "See the work", href: "#work" },
  navCta = { label: "Let's talk", href: "#contact" },
  clients = ["Client 1", "Client 2", "Client 3", "Client 4", "Client 5", "Client 6", "Client 7", "Client 8"],
  painting = IMG + "painting.webp",
  seaMask = IMG + "sea.webp",
  paintingAlt = "A classical panorama of a marble statue with a lyre on a pine-shaded terrace, looking over a deep blue bay to rose mountains, with ruined columns on the right",
  focus = [0.4, 0.5],
  tile = 1.5,
  height = "100svh",
  className = "",
}: TesseraVistaHeroProps) {
  const bandRef = useRef(null as HTMLDivElement | null)
  const menuBtnRef = useRef(null as HTMLButtonElement | null)
  const [fallback, setFallback] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false)
        menuBtnRef.current?.focus()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  useEffect(() => {
    const band = bandRef.current
    if (!band) return
    // A fresh canvas per mount: a remount (StrictMode, HMR) must never inherit a context we lost on cleanup.
    const canvas = document.createElement("canvas")
    canvas.setAttribute("aria-hidden", "true")
    band.appendChild(canvas)
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false, alpha: true }) as Gl | null
    if (!gl) {
      canvas.remove()
      setFallback(true)
      return
    }
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return s
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      canvas.remove()
      setFallback(true)
      return
    }
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, "a")
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const U = (n: string) => gl.getUniformLocation(prog, n)
    const u = { res: U("uRes"), rect: U("uRect"), cell: U("uCell"), time: U("uTime"), intro: U("uIntro"), lens: U("uLens"), texel: U("uTexel") }
    gl.uniform1i(U("uTex"), 0)
    gl.uniform1i(U("uSea"), 1)

    const TW = 2048
    const TH = 1024
    let imgAspect = 1.5
    let ready = 0
    let t0 = 0
    let raf = 0
    let alive = true
    let visible = true
    let W = 1
    let H = 1
    let dpr = 1
    let cell = 6
    const lens = { x: 0, y: 0, r: 0, tx: 0, ty: 0, tr: 0, user: false }

    const load = (src: string, unit: number, mip: boolean) =>
      new Promise((resolve, reject) => {
        const img = new Image()
        img.crossOrigin = "anonymous"
        img.decoding = "async"
        img.onload = () => {
          if (!alive) return
          const tex = gl.createTexture()
          gl.activeTexture(gl.TEXTURE0 + unit)
          gl.bindTexture(gl.TEXTURE_2D, tex)
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
          if (mip) {
            // Resample onto a power-of-two canvas so every tile can read a prefiltered average (its mip level).
            imgAspect = img.naturalWidth / img.naturalHeight
            const c = document.createElement("canvas")
            c.width = TW
            c.height = TH
            const cx = c.getContext("2d")!
            cx.imageSmoothingQuality = "high"
            cx.drawImage(img, 0, 0, TW, TH)
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
            gl.generateMipmap(gl.TEXTURE_2D)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
          } else {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
          }
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
          resolve(true)
        }
        img.onerror = reject
        img.src = src
      })

    const size = () => {
      const r = band.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = Math.max(1, Math.round(r.width * dpr))
      H = Math.max(1, Math.round(r.height * dpr))
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W
        canvas.height = H
      }
      // Whole device pixels: every tile edge lands on a pixel, and the coarser resolve grids (x2 .. x16) nest exactly.
      cell = Math.max(2, Math.round(tile * dpr))
      draw()
    }

    const draw = () => {
      if (ready < 2) return
      const A = W / H
      let sx = 1
      let sy = 1
      if (A > imgAspect) sy = imgAspect / A
      else sx = A / imgAspect
      const x0 = Math.min(Math.max(focus[0] - sx / 2, 0), 1 - sx)
      const y0 = Math.min(Math.max(focus[1] - sy / 2, 0), 1 - sy)
      gl.viewport(0, 0, W, H)
      gl.uniform2f(u.res, W, H)
      gl.uniform4f(u.rect, x0, y0, sx, sy)
      gl.uniform1f(u.cell, cell)
      gl.uniform1f(u.texel, Math.max((TW * sx) / W, (TH * sy) / H))
      const now = performance.now()
      gl.uniform1f(u.time, reduced ? 0 : now / 1000)
      gl.uniform1f(u.intro, reduced ? 99 : (now - t0) / 1000)
      gl.uniform3f(u.lens, lens.x * dpr, lens.y * dpr, lens.r * dpr)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    let last = performance.now()
    const loop = () => {
      raf = 0
      if (!alive) return
      const now = performance.now()
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const t = (now - t0) / 1000
      // A one-off loupe drifts across once the tiles have settled, unless a pointer got there first.
      if (!lens.user && !reduced) {
        const k = (t - 2.9) / 3.2
        if (k > 0 && k < 1) {
          const r = band.getBoundingClientRect()
          lens.tx = r.width * (0.16 + 0.36 * k)
          lens.ty = r.height * (0.52 - 0.08 * Math.sin(k * Math.PI))
          lens.tr = k < 0.8 ? lensR() : 0
          if (lens.r < 1) {
            lens.x = lens.tx
            lens.y = lens.ty
          }
        } else lens.tr = 0
      }
      const e = reduced ? 1 : 1 - Math.exp(-dt * 7)
      lens.x += (lens.tx - lens.x) * e
      lens.y += (lens.ty - lens.y) * e
      lens.r += (lens.tr - lens.r) * (reduced ? 1 : 1 - Math.exp(-dt * 5))
      draw()
      if (visible && !reduced) raf = requestAnimationFrame(loop)
    }
    const kick = () => {
      if (!raf && alive) raf = requestAnimationFrame(loop)
    }
    const lensR = () => {
      const r = band.getBoundingClientRect()
      return Math.min(170, Math.max(80, r.height * 0.34))
    }

    const onMove = (e: PointerEvent) => {
      const r = band.getBoundingClientRect()
      lens.user = true
      lens.tx = e.clientX - r.left
      lens.ty = e.clientY - r.top
      if (lens.r < 1) {
        lens.x = lens.tx
        lens.y = lens.ty
      }
      lens.tr = lensR()
      kick()
    }
    const onLeave = () => {
      lens.tr = 0
      kick()
    }
    band.addEventListener("pointermove", onMove)
    band.addEventListener("pointerdown", onMove)
    band.addEventListener("pointerleave", onLeave)
    band.addEventListener("pointerup", (e) => {
      if (e.pointerType !== "mouse") onLeave()
    })
    band.addEventListener("pointercancel", onLeave)

    const ro = new ResizeObserver(size)
    ro.observe(band)
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting
      if (visible) kick()
    })
    io.observe(band)
    size()

    Promise.all([load(painting, 0, true), load(seaMask, 1, false)])
      .then(() => {
        if (!alive) return
        ready = 2
        t0 = performance.now()
        last = t0
        size()
        kick()
      })
      .catch(() => {
        if (!alive) return
        canvas.remove()
        setFallback(true)
      })

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      band.removeEventListener("pointermove", onMove)
      band.removeEventListener("pointerdown", onMove)
      band.removeEventListener("pointerleave", onLeave)
      band.removeEventListener("pointercancel", onLeave)
      gl.getExtension("WEBGL_lose_context")?.loseContext()
      canvas.remove()
    }
  }, [painting, seaMask, tile, focus[0], focus[1]])

  const d = (s: number) => ({ ["--d" as string]: s + "s" }) as React.CSSProperties
  const logos = clients.map((c, i) => (
    <span key={i} className={"tv-logo tv-s" + (i % 6)}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d={MARKS[i % MARKS.length]} fill="currentColor" fillRule="evenodd" />
      </svg>
      {c}
    </span>
  ))

  return (
    <div className={"tv-root " + className} style={{ height }}>
      <link rel="stylesheet" href={FONT_HREF} />
      <style>{CSS}</style>

      <nav className="tv-nav tv-in" style={d(0.15)} aria-label="Main">
        <a className="tv-brand" href="#top" aria-label={brand + ", home"}>
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <rect x="0" y="0" width="8" height="8" rx="1.6" fill="currentColor" />
            <rect x="10" y="0" width="8" height="8" rx="1.6" fill="currentColor" opacity=".55" />
            <rect x="0" y="10" width="8" height="8" rx="1.6" fill="currentColor" opacity=".3" />
            <rect x="10" y="10" width="8" height="8" rx="1.6" fill="currentColor" />
          </svg>
          <span>
            <b>{brand.slice(0, 3)}</b>
            <i>{brand.slice(3)}</i>
          </span>
        </a>
        <div className="tv-links">
          {links.map((l) => (
            <a key={l.label} href={l.href}>
              {l.label}
            </a>
          ))}
        </div>
        <a className="tv-ghost" href={navCta.href}>
          {navCta.label}
        </a>
        <button
          ref={menuBtnRef}
          type="button"
          className="tv-menu-btn"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="tv-sheet"
          onClick={() => setOpen((o) => !o)}
        >
          <span />
        </button>
      </nav>
      <div className="tv-sheet" id="tv-sheet" data-open={open} aria-hidden={!open}>
        <ul>
          {[...links, navCta].map((l) => (
            <li key={l.label}>
              <a href={l.href} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>
                {l.label}
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M3 7h8M7.5 3.5L11 7l-3.5 3.5" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" />
                </svg>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <div className="tv-band" ref={bandRef} data-fallback={fallback} role="img" aria-label={paintingAlt}>
        <img src={painting} alt="" aria-hidden="true" crossOrigin="anonymous" draggable={false} />
      </div>

      <section className="tv-hero">
        <h1 className="tv-h1">
          <span className="tv-l tv-in" style={d(0.55)}>
            {title[0]}
          </span>{" "}
          <span className="tv-l tv-in" style={d(0.8)}>
            {title[1]}
          </span>
        </h1>
        <div className="tv-aside">
          <p className="tv-in" style={d(1.05)}>
            {body}
          </p>
          <div className="tv-ctas tv-in" style={d(1.3)}>
            <a className="tv-cta tv-fill" href={primary.href}>
              <svg viewBox="0 0 14 14" aria-hidden="true">
                <rect x="1" y="1" width="5" height="5" rx="1" fill="currentColor" />
                <rect x="8" y="1" width="5" height="5" rx="1" fill="currentColor" opacity=".6" />
                <rect x="1" y="8" width="5" height="5" rx="1" fill="currentColor" opacity=".6" />
                <rect x="8" y="8" width="5" height="5" rx="1" fill="currentColor" />
              </svg>
              {primary.label}
            </a>
            <a className="tv-cta tv-soft" href={secondary.href}>
              {secondary.label}
            </a>
          </div>
        </div>
      </section>

      <div className="tv-strip tv-in" style={d(1.6)} aria-label="Selected clients">
        <div className="tv-track">
          <div className="tv-set">{logos}</div>
          <div className="tv-set" aria-hidden="true">
            {logos}
          </div>
        </div>
      </div>
    </div>
  )
}
