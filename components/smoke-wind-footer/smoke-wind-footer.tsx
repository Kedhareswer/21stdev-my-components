"use client"

import { useEffect, useRef, useState } from "react"
import type { CSSProperties, FormEvent } from "react"

// #region smoke
export const WORD = "KEDHAR"

export function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v))
}

// Time based exponential damping: the same feel at 30 and 144 fps.
export function damp(cur: number, target: number, dt: number, tau: number) {
  const d = Math.min(dt, 0.1)
  return target + (cur - target) * Math.exp(-d / tau)
}

export function isEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
}

// Stage height for a given width: roomy on desktop, never shorter than 220px.
export function stageHeight(w: number) {
  return Math.round(Math.max(220, w * 0.28))
}

// Wordmark fit: width of the word is 84% of the stage, baseline sits 3.2% of
// the width above the bottom edge, leaving the rest as head room for smoke.
export function wordLayout(w: number, h: number, measured100: number) {
  const fs = (w * 0.84 * 100) / measured100
  return { fs, x: w / 2, base: h - w * 0.032 }
}
// Velocity lives in 8-bit textures: VMAX stage-heights per second maps to the
// byte range, with a half-step dead zone so a still field stays exactly still.
export const VMAX = 2
export function encVel(w: number) {
  const k = Math.min(Math.abs(w) / VMAX, 1)
  return Math.round(127.5 + Math.sign(w) * (k * 127 + 0.5))
}
export function decVel(byte: number) {
  const r = byte - 127.5
  return (Math.sign(r) * Math.max(Math.abs(r) - 0.5, 0)) / 127 * VMAX
}

// Simulation grid: at most 960 cells wide, same aspect as the stage.
export function simSize(w: number, h: number) {
  const s = Math.min(1, 960 / w)
  return { w: Math.max(2, Math.round(w * s)), h: Math.max(2, Math.round(h * s)) }
}
// #endregion

export type FooterLink = { label: string; href?: string }
export type FooterColumn = { title: string; links: FooterLink[] }

export type SmokeWindFooterProps = {
  height?: number | string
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

const VERT = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}"

const NOISE = [
  "precision highp float;",
  "varying vec2 v;",
  "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
  "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}",
  "float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}",
  // velocity is stored in bytes around 127.5, with a dead zone so zero stays zero
  "vec2 dec(vec4 c){vec2 r=c.xy*255.-127.5;return sign(r)*max(abs(r)-.5,0.)/127.*2.;}",
  "vec4 enc(vec2 w){w=clamp(w/2.,-1.,1.);return vec4((127.5+sign(w)*(abs(w)*127.+.5))/255.,0.,1.);}",
].join("\n")

// Pass 1, wind: the velocity field carries itself, fades, and takes a splat
// along the segment the pointer moved through since the last frame.
const VEL = [
  NOISE,
  "uniform sampler2D vel;uniform float dt,decay,asp,rad;uniform vec2 a,b,force;",
  "void main(){",
  " vec2 u=dec(texture2D(vel,v));",
  " vec2 w=dec(texture2D(vel,v-u*vec2(1./asp,1.)*dt))*decay;",
  " vec2 pa=(v-a)*vec2(asp,1.),ba=(b-a)*vec2(asp,1.);",
  " float k=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.);float d=length(pa-ba*k);",
  " w+=force*exp(-d*d/(rad*rad))*.8;",
  " gl_FragColor=enc(w);}",
].join("\n")

// Pass 2, smoke: density is carried by the wind plus a slow curling updraft,
// thins out, and is fed back into the letter shapes so the word re-forms.
const DENS = [
  NOISE,
  "uniform sampler2D dens,vel,tex;uniform float dt,t,fade,feed,inn,asp;",
  "vec2 curl(vec2 p){float e=.04;return vec2(fbm(p+vec2(0.,e))-fbm(p-vec2(0.,e)),fbm(p-vec2(e,0.))-fbm(p+vec2(e,0.)))/(2.*e);}",
  "void main(){",
  " vec2 q=vec2(v.x*asp,v.y);",
  " vec2 u=dec(texture2D(vel,v));",
  " float sp=length(u);",
  " vec2 c1=curl(q*2.4+vec2(t*.03,-t*.14));",
  " vec2 c2=curl(q*6.+vec2(-t*.05,-t*.3));",
  // a slow updraft that curls; a gust adds its own finer turbulence so it tears instead of smearing
  " vec2 tot=u+c1*(.055+sp*.35)+c2*(.012+sp*.25)+vec2(.012,.06);",
  " float d=texture2D(dens,v-tot*vec2(1./asp,1.)*dt).r;",
  " d=max(d*fade*exp(-sp*dt*.9)-.0025,0.);",
  " float m=texture2D(tex,v).r;",
  " float b0=fbm(q*5.+vec2(t*.05,-t*.25));float billow=.18+1.25*b0*b0+.25*fbm(q*14.-vec2(0.,t*.5));",
  " float target=m*billow*inn;",
  " d=mix(d,max(d,target),feed);",
  " gl_FragColor=vec4(d,0.,0.,1.);}",
].join("\n")

// Pass 3, picture: density to light, with fine moving grain inside the smoke.
const SHOW = [
  NOISE,
  "uniform sampler2D dens;uniform float t,asp;uniform vec3 bg;",
  "void main(){",
  " vec2 q=vec2(v.x*asp,v.y);",
  " float d=texture2D(dens,v).r;",
  " vec2 wq=q*9.+vec2(fbm(q*3.+t*.05),fbm(q*3.-t*.05))*2.;",
  " float detail=.55+.8*fbm(wq+vec2(0.,-t*.4));",
  " float a=1.-exp(-d*detail*2.3);",
  " gl_FragColor=vec4(bg+vec3(.93,.94,.96)*a,1.);}",
].join("\n")

export default function SmokeWindFooter({
  height = 760,
  heading = "Got a project? Let's make it.",
  email = "kedhareswer.12110626@gmail.com",
  columns = DEFAULT_COLUMNS,
  onSubscribe,
  className,
}: SmokeWindFooterProps) {
  const stageRef = useRef(null as HTMLDivElement | null)
  const canvasRef = useRef(null as HTMLCanvasElement | null)
  const [value, setValue] = useState("")
  const [error, setError] = useState("")
  const [done, setDone] = useState(false)

  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    if (!stage || !canvas) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false }) as WebGLRenderingContext | null
    const tex2d = document.createElement("canvas")
    const tctx = tex2d.getContext("2d")
    if (!tctx) return
    let W = 0
    let H = 0
    let dpr = 1
    let raf = 0
    let visible = false
    let last = 0
    let time = 0
    let inn = 0
    let seen = false
    // pointer wind, gathered between frames
    let hasPrev = false
    let prevX = 0
    let prevY = 0
    let prevT = 0
    let pending = false
    let sa = [0, 0]
    let sb = [0, 0]
    let sf = [0, 0]

    const FONT = '900 100px "Arial Black", "Helvetica Neue", Impact, Arial, sans-serif'
    function bake(tw: number, th: number) {
      tex2d.width = tw
      tex2d.height = th
      const c = tctx as CanvasRenderingContext2D
      const s = tw / W
      c.setTransform(s, 0, 0, s, 0, 0)
      c.fillStyle = "#000"
      c.fillRect(0, 0, W, H)
      c.font = FONT
      const L = wordLayout(W, H, c.measureText(WORD).width)
      c.font = FONT.replace("100px", L.fs.toFixed(1) + "px")
      c.textAlign = "center"
      c.textBaseline = "alphabetic"
      c.fillStyle = "#fff"
      c.shadowColor = "#fff"
      c.shadowBlur = L.fs * 0.06 * s
      c.fillText(WORD, L.x, L.base)
    }

    type Target = { t: WebGLTexture; f: WebGLFramebuffer }
    type Prog = { p: WebGLProgram; u: (k: string) => WebGLUniformLocation | null; a: number }
    let ok = false
    let pVel: Prog | null = null
    let pDen: Prog | null = null
    let pShow: Prog | null = null
    let glTex: WebGLTexture | null = null
    let vel: Target[] = []
    let den: Target[] = []
    let sw = 2
    let sh = 2
    if (gl) {
      const g = gl
      const build = (fs: string): Prog | null => {
        const mk = (type: number, src: string) => {
          const s = g.createShader(type) as WebGLShader
          g.shaderSource(s, src)
          g.compileShader(s)
          return s
        }
        const p = g.createProgram() as WebGLProgram
        g.attachShader(p, mk(g.VERTEX_SHADER, VERT))
        g.attachShader(p, mk(g.FRAGMENT_SHADER, fs))
        g.linkProgram(p)
        if (!g.getProgramParameter(p, g.LINK_STATUS)) return null
        const cache: Record<string, WebGLUniformLocation | null> = {}
        return { p, a: g.getAttribLocation(p, "p"), u: (k) => (k in cache ? cache[k] : (cache[k] = g.getUniformLocation(p, k))) }
      }
      pVel = build(VEL)
      pDen = build(DENS)
      pShow = build(SHOW)
      ok = !!(pVel && pDen && pShow)
      if (ok) {
        const buf = g.createBuffer()
        g.bindBuffer(g.ARRAY_BUFFER, buf)
        g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW)
        glTex = g.createTexture()
      }
    }

    function texture(t: WebGLTexture) {
      const g = gl as WebGLRenderingContext
      g.bindTexture(g.TEXTURE_2D, t)
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR)
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
    }
    function target(w: number, h: number, clear: number[]): Target {
      const g = gl as WebGLRenderingContext
      const t = g.createTexture() as WebGLTexture
      texture(t)
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null)
      const f = g.createFramebuffer() as WebGLFramebuffer
      g.bindFramebuffer(g.FRAMEBUFFER, f)
      g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0)
      g.clearColor(clear[0], clear[1], clear[2], 1)
      g.clear(g.COLOR_BUFFER_BIT)
      return { t, f }
    }
    function drop() {
      const g = gl as WebGLRenderingContext
      for (const x of [...vel, ...den]) {
        g.deleteTexture(x.t)
        g.deleteFramebuffer(x.f)
      }
      vel = []
      den = []
    }

    function resize() {
      const rect = (stage as HTMLDivElement).getBoundingClientRect()
      W = Math.max(1, Math.round(rect.width))
      H = stageHeight(W)
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const cv = canvas as HTMLCanvasElement
      cv.width = Math.round(W * dpr)
      cv.height = Math.round(H * dpr)
      cv.style.width = W + "px"
      cv.style.height = H + "px"
      const s = simSize(W, H)
      sw = s.w
      sh = s.h
      if (gl && ok && glTex) {
        bake(sw * 2, sh * 2)
        gl.bindTexture(gl.TEXTURE_2D, glTex)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tex2d)
        texture(glTex)
        drop()
        vel = [target(sw, sh, [0.5, 0.5, 0]), target(sw, sh, [0.5, 0.5, 0])]
        den = [target(sw, sh, [0, 0, 0]), target(sw, sh, [0, 0, 0])]
        if (still) settle()
      } else bake(cv.width, cv.height)
      draw()
    }

    function pass(pr: Prog, out: WebGLFramebuffer | null, w: number, h: number, bind: (pr: Prog) => void) {
      const g = gl as WebGLRenderingContext
      g.bindFramebuffer(g.FRAMEBUFFER, out)
      g.viewport(0, 0, w, h)
      g.useProgram(pr.p)
      g.enableVertexAttribArray(pr.a)
      g.vertexAttribPointer(pr.a, 2, g.FLOAT, false, 0, 0)
      bind(pr)
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4)
    }
    function unit(i: number, t: WebGLTexture, loc: WebGLUniformLocation | null) {
      const g = gl as WebGLRenderingContext
      g.activeTexture(g.TEXTURE0 + i)
      g.bindTexture(g.TEXTURE_2D, t)
      g.uniform1i(loc, i)
    }

    function step(dt: number) {
      if (!gl || !ok || !vel.length) return
      const g = gl
      const asp = sw / sh
      const f = pending ? sf : [0, 0]
      pending = false
      pass(pVel as Prog, vel[1].f, sw, sh, (pr) => {
        unit(0, vel[0].t, pr.u("vel"))
        g.uniform1f(pr.u("dt"), dt)
        g.uniform1f(pr.u("decay"), Math.exp(-dt / 0.55))
        g.uniform1f(pr.u("asp"), asp)
        g.uniform1f(pr.u("rad"), 0.11)
        g.uniform2f(pr.u("a"), sa[0], sa[1])
        g.uniform2f(pr.u("b"), sb[0], sb[1])
        g.uniform2f(pr.u("force"), f[0], f[1])
      })
      vel.reverse()
      pass(pDen as Prog, den[1].f, sw, sh, (pr) => {
        unit(0, den[0].t, pr.u("dens"))
        unit(1, vel[0].t, pr.u("vel"))
        unit(2, glTex as WebGLTexture, pr.u("tex"))
        g.uniform1f(pr.u("dt"), dt)
        g.uniform1f(pr.u("t"), time)
        g.uniform1f(pr.u("fade"), Math.exp(-dt / 1.6))
        g.uniform1f(pr.u("feed"), 1 - Math.exp(-dt / 0.3))
        g.uniform1f(pr.u("inn"), inn)
        g.uniform1f(pr.u("asp"), asp)
      })
      den.reverse()
    }

    // reduced motion: run the smoke for two seconds off screen, then hold that frame
    function settle() {
      inn = 1
      for (let i = 0; i < 150; i++) {
        time += 1 / 60
        step(1 / 60)
      }
    }

    function draw() {
      const cv = canvas as HTMLCanvasElement
      if (gl && ok && den.length) {
        const g = gl
        pass(pShow as Prog, null, cv.width, cv.height, (pr) => {
          unit(0, den[0].t, pr.u("dens"))
          g.uniform1f(pr.u("t"), time)
          g.uniform1f(pr.u("asp"), cv.width / cv.height)
          g.uniform3f(pr.u("bg"), 10 / 255, 10 / 255, 11 / 255)
        })
      } else {
        // no WebGL: the lettering alone, still and soft
        const c = cv.getContext("2d")
        if (c) {
          c.fillStyle = "#0a0a0b"
          c.fillRect(0, 0, cv.width, cv.height)
          c.globalAlpha = 0.85
          c.drawImage(tex2d, 0, 0, cv.width, cv.height)
          c.globalAlpha = 1
        }
      }
    }

    function frame(now: number) {
      raf = 0
      if (!visible) return
      const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60
      last = now
      time += dt
      inn = damp(inn, seen ? 1 : 0, dt, 0.9)
      step(dt)
      draw()
      raf = requestAnimationFrame(frame)
    }

    function start() {
      if (raf || still) return
      last = 0
      raf = requestAnimationFrame(frame)
    }

    function move(e: PointerEvent) {
      const r = (canvas as HTMLCanvasElement).getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width
      const y = 1 - (e.clientY - r.top) / r.height
      const now = performance.now()
      if (hasPrev) {
        const dtm = Math.max((now - prevT) / 1000, 1 / 120)
        // pointer speed in stage heights per second, x corrected for aspect
        let fx = ((x - prevX) * (r.width / r.height)) / dtm
        let fy = (y - prevY) / dtm
        const m = Math.hypot(fx, fy)
        const cap = VMAX * 0.95
        if (m > cap) {
          fx *= cap / m
          fy *= cap / m
        }
        if (!pending) sa = [prevX, prevY]
        sb = [x, y]
        sf = [fx, fy]
        pending = true
      }
      prevX = x
      prevY = y
      prevT = now
      hasPrev = true
    }
    function leave() {
      hasPrev = false
    }

    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          visible = e.isIntersecting
          if (visible) {
            seen = true
            if (still) draw()
            else start()
          }
        }
      },
      { threshold: 0.15 },
    )
    io.observe(stage)
    const ro = new ResizeObserver(resize)
    ro.observe(stage)
    resize()
    canvas.addEventListener("pointermove", move)
    canvas.addEventListener("pointerleave", leave)
    canvas.addEventListener("pointercancel", leave)
    return () => {
      io.disconnect()
      ro.disconnect()
      if (raf) cancelAnimationFrame(raf)
      canvas.removeEventListener("pointermove", move)
      canvas.removeEventListener("pointerleave", leave)
      canvas.removeEventListener("pointercancel", leave)
      if (gl && ok) drop()
    }
  }, [])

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
    ["--sm-bg" as string]: "#0a0a0b",
    ["--sm-ink" as string]: "#eceef1",
    ["--sm-mute" as string]: "#9a9fa8",
    ["--sm-line" as string]: "#2a2c31",
    ["--sm-err" as string]: "#ff8f85",
  }

  return (
    <footer className={"sm-root" + (className ? " " + className : "")} style={root} aria-label="Site footer">
      <style>{CSS}</style>

      <div className="sm-top">
        <div className="sm-cta">
          <h2 className="sm-h">{heading}</h2>
          <a className="sm-btn" href={"mailto:" + email}>
            Write to Kedhareswer
          </a>
        </div>

        <form className="sm-sub" onSubmit={submit} noValidate>
          <label htmlFor="sm-email" className="sm-sr">
            Email address, for a note when new work ships
          </label>
          <div className="sm-row">
            <input
              id="sm-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="Your email, for new work"
              value={value}
              onChange={(e) => {
                setValue(e.target.value)
                if (error) setError("")
                if (done) setDone(false)
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby="sm-msg"
              className="sm-in"
            />
            <button type="submit" className="sm-go">
              Subscribe
            </button>
          </div>
          <p id="sm-msg" className={"sm-msg" + (error ? " is-err" : "")} role={error ? "alert" : "status"}>
            {error || (done ? "You're on the list." : "")}
          </p>
        </form>
      </div>

      <div className="sm-stage" ref={stageRef} role="img" aria-label="Kedhareswer, written in smoke">
        <canvas ref={canvasRef} className="sm-cv" style={{ maxWidth: "none" }} />
      </div>

      <div className="sm-base">
        <div className="sm-legal">
          <span>© 2026 Kedhareswer</span>
          <a className="sm-a" href="#top">
            Back to top
          </a>
        </div>
        {columns.length > 0 && (
          <nav className="sm-cols" aria-label="Footer">
            {columns.map((c) => (
              <div key={c.title} className="sm-col">
                <h3 className="sm-ct">{c.title}</h3>
                <ul className="sm-ul">
                  {c.links.map((l) => (
                    <li key={l.label}>
                      <a className="sm-a" href={l.href || "#"}>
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
    </footer>
  )
}

const CSS =
  ".sm-root{box-sizing:border-box;position:relative;width:100%;display:flex;flex-direction:column;justify-content:space-between;padding:clamp(28px,3.4vw,48px) clamp(20px,4.5vw,64px) 0;background:var(--sm-bg);color:var(--sm-ink);font-family:Inter,'Helvetica Neue',Arial,sans-serif;overflow:hidden;container-type:inline-size}" +
  ".sm-root *,.sm-root *::before,.sm-root *::after{box-sizing:border-box}" +
  ".sm-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
  ".sm-top{display:flex;justify-content:space-between;align-items:flex-start;gap:24px 40px;flex-wrap:wrap}" +
  ".sm-cta{display:flex;align-items:center;gap:24px;flex-wrap:wrap;min-height:48px}" +
  ".sm-h{margin:0;font-size:24px;line-height:1.2;font-weight:600;letter-spacing:-.015em}" +
  ".sm-btn{display:inline-flex;align-items:center;height:48px;padding:0 24px;border-radius:999px;background:var(--sm-ink);color:var(--sm-bg);font-size:15px;font-weight:600;text-decoration:none;white-space:nowrap;transition:background-color .35s ease,transform .35s ease}" +
  ".sm-btn:hover{background:#ffffff;transform:translateY(-2px)}" +
  ".sm-btn:focus-visible,.sm-in:focus-visible,.sm-go:focus-visible,.sm-a:focus-visible{outline:2px solid var(--sm-ink);outline-offset:3px}" +
  ".sm-sub{display:flex;flex-direction:column;gap:6px;width:min(380px,100%)}" +
  ".sm-row{display:flex;align-items:center;gap:8px;height:48px;border-bottom:1px solid var(--sm-line);transition:border-color .35s ease}" +
  ".sm-row:focus-within{border-color:var(--sm-ink)}" +
  ".sm-in{flex:1;min-width:0;height:44px;border:0;background:transparent;color:var(--sm-ink);font:inherit;font-size:15px;outline:none}" +
  ".sm-in::placeholder{color:#7d828b}" +
  ".sm-in[aria-invalid=true]{color:var(--sm-err)}" +
  ".sm-go{height:44px;padding:0 2px;border:0;background:transparent;color:var(--sm-ink);font:inherit;font-size:15px;font-weight:600;cursor:pointer;transition:opacity .3s ease}" +
  ".sm-go:hover{opacity:.7}" +
  ".sm-msg{margin:0;min-height:18px;font-size:13px;line-height:18px;color:var(--sm-mute)}" +
  ".sm-msg.is-err{color:var(--sm-err)}" +
  ".sm-stage{position:relative;margin:0 calc(-1 * clamp(20px,4.5vw,64px));width:calc(100% + 2 * clamp(20px,4.5vw,64px));flex:none}" +
  ".sm-cv{display:block;max-width:none}" +
  ".sm-base{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,2fr);gap:24px clamp(20px,4vw,56px);padding:24px 0 32px;border-top:1px solid var(--sm-line)}" +
  ".sm-legal{display:flex;flex-direction:column;justify-content:flex-start;align-items:flex-start;gap:12px;font-size:14px;color:var(--sm-mute)}" +
  ".sm-legal .sm-a{font-size:14px;color:var(--sm-mute)}" +
  ".sm-cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px clamp(16px,3vw,40px)}" +
  ".sm-ct{margin:0 0 12px;font-size:14px;font-weight:500;color:var(--sm-mute)}" +
  ".sm-ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}" +
  ".sm-a{color:var(--sm-ink);text-decoration:none;font-size:15px;transition:opacity .3s ease}" +
  ".sm-a:hover{opacity:.6}" +
  "@container (max-width:720px){.sm-sub{width:100%}.sm-base{grid-template-columns:minmax(0,1fr)}.sm-legal{order:2;flex-direction:row;align-items:center}}" +
  "@media (prefers-reduced-motion:reduce){.sm-btn,.sm-row,.sm-a,.sm-go{transition:none}.sm-btn:hover{transform:none}}"
