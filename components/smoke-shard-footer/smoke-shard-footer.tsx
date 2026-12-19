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

// Stage height for a given width: roomy on desktop, never shorter than 240px.
export function stageHeight(w: number) {
  return Math.round(Math.max(240, w * 0.36))
}

// Wordmark fit: width of the word is 84% of the stage, baseline sits 3.2% of
// the width above the bottom edge, leaving the rest as head room for smoke.
export function wordLayout(w: number, h: number, measured100: number) {
  const fs = (w * 0.84 * 100) / measured100
  return { fs, x: w / 2, base: h - w * 0.032 }
}
// #endregion

export type FooterLink = { label: string; href?: string }
export type FooterColumn = { title: string; links: FooterLink[] }

export type SmokeShardFooterProps = {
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

const FRAG = [
  "precision highp float;",
  "varying vec2 v;",
  "uniform sampler2D tex;uniform vec2 res;uniform float t,inn,pv;uniform vec2 ptr;uniform vec3 bg;",
  "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
  "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}",
  "float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}",
  "void main(){",
  " float asp=res.x/res.y;vec2 uv=v;vec2 q=vec2(uv.x*asp,uv.y);",
  // pointer wind: stirs the flow field around the pointer, scaled by its speed
  " vec2 dp=q-vec2(ptr.x*asp,ptr.y);float wind=exp(-dot(dp,dp)*7.)*pv;",
  // a domain-warped flow field that drifts upward
  " vec2 fq=q*vec2(1.3,2.)+vec2(wind*.9,-t*.06);",
  " vec2 w1=vec2(fbm(fq+vec2(0.,t*.02)),fbm(fq+vec2(5.2,1.3)));",
  " vec2 w2=vec2(fbm(fq+2.6*w1+vec2(1.7,9.2)+t*.04),fbm(fq+2.6*w1+vec2(8.3,2.8)-t*.03));",
  " float f=fbm(fq+3.2*w2);",
  // where smoke may live: the soft copy of the word, carried up and sideways by the flow
  " float src=0.;",
  " for(int i=0;i<12;i++){float d=float(i)/11.;src+=texture2D(tex,uv+vec2((w2.x-.5)*.5*d+(w1.y-.5)*.12,-d*.4+(w2.y-.5)*.06)).g*(1.-d*.75);}",
  " src=clamp(src/5.,0.,1.);",
  // thin curling ribbons (iso-lines of the warped field) inside a faint veil
  " float fil=pow(1.-abs(2.*fract(f*1.9+t*.02)-1.),5.);",
  " float veil=smoothstep(.3,.9,f);",
  " float smoke=src*(.15+veil*.55+fil*.5)*min(1.,inn*2.)*smoothstep(0.,.12,uv.y);",
  // sideways streaks off the letter edges
  " float st=0.;for(int i=1;i<7;i++){float d=float(i)*.012;st+=texture2D(tex,uv+vec2(d,0.)).r+texture2D(tex,uv-vec2(d,0.)).r;}",
  " st=st/12.*smoothstep(.45,.8,n(vec2(q.y*36.,t*.25+q.x*.8)))*smoothstep(.3,.7,fbm(q*3.+t*.05));",
  // the letters: solid inside, eaten by noise at the edges, resolving in on first view
  " float L=texture2D(tex,uv+(w2-.5)*.01).r;",
  " float nz=fbm(q*16.-vec2(0.,t*.25));",
  " float core=smoothstep(.42,.6,L+(nz-.5)*.22*(1.-L)-(1.-inn)*.9);",
  // shards: two skewed triangle meshes overlaid, each triangle with its own slow tone
  " vec2 r1=vec2(q.x*.42-q.y*.9,q.x*.9+q.y*.42)*6.;vec2 i1=floor(r1),f1=fract(r1);float b1=step(1.,f1.x+f1.y);",
  " float t1=.5+.5*sin(h(i1+b1*.5)*6.2832+t*.25);",
  " vec2 r2=vec2(q.x*.97+q.y*.26,-q.x*.26+q.y*.97)*4.3+3.1;vec2 i2=floor(r2),f2=fract(r2);float b2=step(1.,f2.x+f2.y);",
  " float t2=.5+.5*sin(h(i2+b2*.5+7.)*6.2832-t*.2);",
  " float crease=(1.-smoothstep(0.,.03,abs(f1.x+f1.y-1.)))*.12;",
  " float facet=.55+.3*t1+.25*t2+crease;",
  // embers drifting up around the word
  " vec2 eg=q*70.+vec2(0.,-t*1.5);vec2 ei=floor(eg);float eh=h(ei);",
  " float e=step(.988,eh)*smoothstep(.35,0.,length(fract(eg)-.5))*max(0.,.4+.6*sin(t*2.+eh*40.));",
  " e*=smoothstep(.02,.3,src+texture2D(tex,uv+vec2(0.,-.05)).g*.5)*inn;",
  " float glow=texture2D(tex,uv).g;",
  " float a=core*facet*(1.-veil*src*.12)+(smoke*.85+glow*.22)*(1.-core*.85)+st*.25*(1.-core)+e*.8*(1.-core);",
  " a=min(a,1.2);",
  " gl_FragColor=vec4(bg+vec3(.9,.91,.93)*a,1.);}",
].join("\n")

export default function SmokeShardFooter({
  height = 760,
  heading = "Got a project? Let's make it.",
  email = "kedhareswer.12110626@gmail.com",
  columns = DEFAULT_COLUMNS,
  onSubscribe,
  className,
}: SmokeShardFooterProps) {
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
    const BG = [10 / 255, 10 / 255, 11 / 255]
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
    let pv = 0
    let pvTarget = 0
    let ptrX = 0.5
    let ptrY = 0.4
    let px = -1
    let py = -1

    const FONT = '900 100px "Arial Black", "Helvetica Neue", Impact, Arial, sans-serif'
    function bake() {
      tex2d.width = Math.round(W * dpr)
      tex2d.height = Math.round(H * dpr)
      const c = tctx as CanvasRenderingContext2D
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
      c.fillStyle = "#000"
      c.fillRect(0, 0, W, H)
      c.font = FONT
      const m = c.measureText(WORD).width
      const L = wordLayout(W, H, m)
      c.font = FONT.replace("100px", L.fs.toFixed(1) + "px")
      c.textAlign = "center"
      c.textBaseline = "alphabetic"
      // red channel: the letters; green channel: a wide, soft copy that feeds the smoke
      c.globalCompositeOperation = "lighter"
      c.fillStyle = "#f00"
      c.shadowColor = "#f00"
      c.shadowBlur = L.fs * 0.05
      c.fillText(WORD, L.x, L.base)
      c.fillStyle = "rgba(0,255,0,.55)"
      c.shadowColor = "#0f0"
      c.shadowBlur = L.fs * 0.45
      c.fillText(WORD, L.x, L.base)
      c.fillText(WORD, L.x, L.base)
      c.shadowBlur = L.fs * 0.2
      c.fillText(WORD, L.x, L.base)
      c.shadowBlur = 0
      c.fillStyle = "#0f0"
      c.fillText(WORD, L.x, L.base)
      c.globalCompositeOperation = "source-over"
    }

    let prog: WebGLProgram | null = null
    let loc: Record<string, WebGLUniformLocation | null> = {}
    let glTex: WebGLTexture | null = null
    if (gl) {
      const mk = (type: number, src: string) => {
        const s = gl.createShader(type) as WebGLShader
        gl.shaderSource(s, src)
        gl.compileShader(s)
        return s
      }
      prog = gl.createProgram() as WebGLProgram
      gl.attachShader(prog, mk(gl.VERTEX_SHADER, VERT))
      gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FRAG))
      gl.linkProgram(prog)
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) prog = null
      if (prog) {
        gl.useProgram(prog)
        const buf = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, buf)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
        const a = gl.getAttribLocation(prog, "p")
        gl.enableVertexAttribArray(a)
        gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
        for (const k of ["tex", "res", "t", "inn", "pv", "ptr", "bg"]) loc[k] = gl.getUniformLocation(prog, k)
        glTex = gl.createTexture()
      }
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
      bake()
      if (gl && prog && glTex) {
        gl.viewport(0, 0, cv.width, cv.height)
        gl.bindTexture(gl.TEXTURE_2D, glTex)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tex2d)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      }
      draw()
    }

    function draw() {
      const cv = canvas as HTMLCanvasElement
      if (gl && prog) {
        gl.uniform1i(loc.tex, 0)
        gl.uniform2f(loc.res, cv.width, cv.height)
        gl.uniform1f(loc.t, time)
        gl.uniform1f(loc.inn, inn)
        gl.uniform1f(loc.pv, pv)
        gl.uniform2f(loc.ptr, ptrX, ptrY)
        gl.uniform3f(loc.bg, BG[0], BG[1], BG[2])
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      } else {
        // no WebGL: the lettering alone, still
        const c = cv.getContext("2d")
        if (c) {
          c.fillStyle = "#0a0a0b"
          c.fillRect(0, 0, cv.width, cv.height)
          c.globalAlpha = 0.9
          c.drawImage(tex2d, 0, 0)
          c.globalAlpha = 1
        }
      }
    }

    function frame(now: number) {
      raf = 0
      if (!visible) return
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0.016
      last = now
      time += dt
      inn = damp(inn, seen ? 1.02 : 0, dt, 0.75)
      pvTarget *= Math.exp(-dt / 0.35)
      pv = damp(pv, pvTarget, dt, 0.25)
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
      if (px >= 0) pvTarget = clamp(pvTarget + Math.hypot(x - px, y - py) * 14, 0, 1.4)
      px = x
      py = y
      ptrX = x
      ptrY = y
    }
    function leave() {
      px = -1
    }

    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          visible = e.isIntersecting
          if (visible) {
            seen = true
            if (still) {
              time = 7
              inn = 1.02
              draw()
            } else start()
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
    return () => {
      io.disconnect()
      ro.disconnect()
      if (raf) cancelAnimationFrame(raf)
      canvas.removeEventListener("pointermove", move)
      canvas.removeEventListener("pointerleave", leave)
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

      <div className="sm-stage" ref={stageRef} role="img" aria-label="Kedhareswer, lettered in smoke">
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
