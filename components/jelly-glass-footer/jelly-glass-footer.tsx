"use client"

import * as React from "react"

/**
 * Jelly Glass Footer: a black, film-grain closing section whose giant
 * wordmark is lettered like cast jelly glass: chunky wonky capitals with a
 * lumpy translucent body, cream rim light on the lit edge, an orange bounce on
 * the far edge, a deep teal core and a four-point star caught between the
 * letters.
 *
 * Every texture is drawn in this file. The letters are stroked paths pushed
 * through one SVG lighting filter (displacement for the cracked edge, a blurred
 * height map with low-frequency lumps, diffuse and specular lighting, rim
 * lights and fine grain). The page is black with a tiled grain and a vignette.
 * The filter runs once; motion is transform-only, so nothing re-filters.
 *
 * Interaction: the wordmark leans in 3D toward the pointer with a damped,
 * time-based ease; the star twinkles; the letters rise in on first view.
 * No dependencies, no images, no fonts: React is the only import.
 */

// #region jelly
// Pure: letter geometry, arch layout and the pointer ease. Run by the test.

export type Stroke = ReadonlyArray<readonly [number, number]>

/** Hand-set capitals in a 140 × 200 box; y runs down. */
export const GLYPHS: Record<string, ReadonlyArray<Stroke>> = {
  K: [
    [[34, 16], [38, 186]],
    [[116, 22], [54, 104], [122, 190]],
  ],
  E: [
    [[112, 26], [36, 20], [42, 184], [116, 178]],
    [[42, 100], [98, 97]],
  ],
  D: [
    [[32, 20], [40, 186]],
    [[32, 22], [102, 44], [120, 108], [96, 170], [40, 186]],
  ],
  H: [
    [[32, 18], [38, 186]],
    [[112, 22], [108, 184]],
    [[36, 106], [110, 98]],
  ],
  A: [
    [[20, 188], [72, 18], [124, 186]],
    [[42, 130], [104, 124]],
  ],
  R: [
    [[34, 186], [32, 18], [102, 28], [114, 76], [42, 108]],
    [[64, 108], [118, 188]],
  ],
}

export const ADVANCE = 124

/** SVG path data for one letter, or "" for a character we have no shape for. */
export const glyphPath = (ch: string): string => {
  const g = GLYPHS[(ch || "").toUpperCase()]
  if (!g) return ""
  return g.map((s) => s.map((p, i) => (i ? "L" : "M") + p[0] + " " + p[1]).join(" ")).join(" ")
}

/** A smile arch: the middle letters sit lower, the ends tilt up and out. */
export const archPlace = (i: number, n: number, drop = 3.2, tilt = 3.4) => {
  const c = (n - 1) / 2
  const d = i - c
  return { x: i * ADVANCE, y: drop * (c * c - d * d), r: d * tilt }
}

/** One step of exponential damping, frame-rate independent. */
export const damp = (cur: number, target: number, dt: number, tau: number): number => {
  if (!(tau > 0)) return target
  const k = 1 - Math.exp(-Math.max(0, Math.min(dt, 0.1)) / tau)
  return cur + (target - cur) * k
}

export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v)

export const isEmail = (s: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((s || "").trim())
// #endregion

const WORD = "KEDHAR"

const CSS = [
  ".jg-root{position:relative;width:100%;box-sizing:border-box;overflow:hidden;isolation:isolate;display:flex;flex-direction:column;background:#060807;color:#e9efe9;font-family:ui-sans-serif,'Helvetica Neue',Arial,sans-serif}",
  ".jg-root *,.jg-root *::before,.jg-root *::after{box-sizing:border-box}",
  ".jg-root :where(a,button,input,p,h2,ul,li){margin:0;padding:0;font:inherit;color:inherit}",
  ".jg-root :where(ul){list-style:none}",
  ".jg-root :where(a){text-decoration:none}",
  /* grain: a tiled turbulence, heavy enough to read at 100% */
  ".jg-grain{position:absolute;inset:0;z-index:0;pointer-events:none;opacity:.2;mix-blend-mode:screen;background-size:240px 240px;background-image:url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n' x='0' y='0' width='100%25' height='100%25'><feTurbulence type='fractalNoise' baseFrequency='.95' numOctaves='3' seed='4' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .8  0 0 0 0 .95  0 0 0 0 .85  1.6 0 0 0 -.62'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>\")}",
  ".jg-grain2{position:absolute;inset:0;z-index:0;pointer-events:none;opacity:.55;mix-blend-mode:overlay;background-size:360px 360px;background-image:url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='360' height='360'><filter id='m' x='0' y='0' width='100%25' height='100%25'><feTurbulence type='fractalNoise' baseFrequency='.012 .02' numOctaves='3' seed='11' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .5  0 0 0 0 .6  0 0 0 0 .55  0 0 0 1.2 -.2'/></filter><rect width='100%25' height='100%25' filter='url(%23m)'/></svg>\")}",
  ".jg-vig{position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(120% 90% at 50% 100%,transparent 40%,rgba(0,0,0,.65) 100%)}",
  ".jg-top{position:relative;z-index:2;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:clamp(28px,5vw,88px);padding:clamp(36px,5.5vw,72px) clamp(24px,5vw,72px) 0}",
  ".jg-line{font-size:clamp(26px,3.3vw,46px);line-height:1.08;letter-spacing:-.025em;font-weight:700;max-width:15em;color:#f1f6ef}",
  ".jg-sub{margin-top:14px;font-size:15px;line-height:1.55;color:#9fb0a5;max-width:30em}",
  ".jg-cta{display:inline-flex;align-items:center;margin-top:26px;height:50px;padding:0 28px;border-radius:999px;font-size:15px;font-weight:700;letter-spacing:.01em;color:#06241b;background:linear-gradient(180deg,#f4fff4 0%,#b9e9cf 38%,#6fbf9c 72%,#e9a073 100%);box-shadow:inset 0 2px 1px rgba(255,255,255,.95),inset 0 -3px 5px rgba(255,120,60,.55),0 10px 28px rgba(111,191,156,.25);transition:transform .5s cubic-bezier(.2,.8,.2,1),box-shadow .5s}",
  ".jg-cta:hover,.jg-cta:focus-visible{transform:translateY(-2px);box-shadow:inset 0 2px 1px rgba(255,255,255,.95),inset 0 -3px 5px rgba(255,120,60,.55),0 14px 34px rgba(111,191,156,.4)}",
  ".jg-root :where(a,button,input):focus-visible{outline:2px solid #f0d84a;outline-offset:3px}",
  ".jg-cols{display:grid;grid-template-columns:1fr 1fr;gap:28px;justify-self:end;width:min(100%,480px)}",
  ".jg-h{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#7fb79d;margin-bottom:14px;font-weight:700}",
  ".jg-li a{display:inline-block;padding:5px 0;font-size:15px;color:#dbe6dd;transition:color .3s,transform .4s cubic-bezier(.2,.8,.2,1)}",
  ".jg-li a:hover,.jg-li a:focus-visible{color:#fff4b0;transform:translateX(4px)}",
  ".jg-form{grid-column:1/-1;display:flex;flex-direction:column;gap:8px}",
  ".jg-field{display:flex;align-items:center;border-bottom:1px solid rgba(190,230,208,.45)}",
  ".jg-field input{flex:1;min-width:0;height:44px;background:transparent;border:0;outline:0;font-size:15px;color:#f1f6ef}",
  ".jg-field input::placeholder{color:#7d8f84}",
  ".jg-field:focus-within{border-bottom-color:#f0d84a}",
  ".jg-field button{height:44px;padding:0 2px 0 14px;background:transparent;border:0;cursor:pointer;font-size:14px;font-weight:700;color:#bfe9d1}",
  ".jg-field button:hover{color:#fff4b0}",
  ".jg-msg{min-height:18px;font-size:13px;color:#9fb0a5}",
  ".jg-msg[data-bad=true]{color:#ff9d7a}",
  ".jg-stage{position:relative;z-index:2;flex:1 1 auto;display:flex;align-items:flex-end;justify-content:center;padding:clamp(24px,4vw,56px) clamp(14px,3vw,48px) 0;perspective:1400px;min-height:0}",
  ".jg-tilt{width:min(100%,1260px);will-change:transform;transform-style:preserve-3d}",
  ".jg-word{display:block;width:100%;height:auto;overflow:visible;max-width:none}",
  ".jg-letter{opacity:0;transform:translateY(28px)}",
  ".jg-in .jg-letter{animation:jg-rise .9s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i) * .09s)}",
  "@keyframes jg-rise{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:translateY(0)}}",
  ".jg-star{transform-box:fill-box;transform-origin:center;animation:jg-twinkle 4.8s ease-in-out infinite}",
  "@keyframes jg-twinkle{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(1.16) rotate(8deg)}}",
  ".jg-bar{position:relative;z-index:2;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:18px clamp(24px,5vw,72px) 22px;font-size:13px;color:#8a9b90;border-top:1px solid rgba(190,230,208,.14)}",
  "@media (max-width:760px){.jg-top{grid-template-columns:1fr}.jg-cols{justify-self:stretch;width:auto;grid-template-columns:1fr 1fr}}",
  "@media (prefers-reduced-motion:reduce){.jg-letter{opacity:1;transform:none;animation:none!important}.jg-star{animation:none}.jg-tilt{will-change:auto}}",
].join("\n")

export interface JellyGlassFooterProps {
  /** Minimum height of the footer. Content that needs more simply grows. */
  height?: number | string
  email?: string
  onSubscribe?: (email: string) => void
  className?: string
}

const WORK = ["Project 01", "Project 02", "Client 1", "Client 2", "Client 3"]
const ELSEWHERE = ["GitHub", "LinkedIn", "X", "Instagram"]

export default function JellyGlassFooter({
  height = 760,
  email = "kedhareswer.12110626@gmail.com",
  onSubscribe,
  className,
}: JellyGlassFooterProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const tiltRef = React.useRef(null as HTMLDivElement | null)
  const [seen, setSeen] = React.useState(false)
  const [val, setVal] = React.useState("")
  const [msg, setMsg] = React.useState({ t: "", bad: false })

  // Rise in the first time the footer is on screen.
  React.useEffect(() => {
    const el = rootRef.current
    if (!el) return
    if (typeof IntersectionObserver === "undefined") {
      setSeen(true)
      return
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setSeen(true)
          io.disconnect()
        }
      },
      { threshold: 0.12 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Lean toward the pointer: transform only, damped on time, never re-filters.
  React.useEffect(() => {
    const root = rootRef.current
    const tilt = tiltRef.current
    if (!root || !tilt) return
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let tx = 0
    let ty = 0
    let cx = 0
    let cy = 0
    let raf = 0
    let last = 0
    const frame = (now: number) => {
      const dt = last ? (now - last) / 1000 : 0.016
      last = now
      cx = damp(cx, tx, dt, 0.55)
      cy = damp(cy, ty, dt, 0.55)
      tilt.style.transform = "rotateX(" + cy.toFixed(3) + "deg) rotateY(" + cx.toFixed(3) + "deg)"
      if (Math.abs(cx - tx) > 0.003 || Math.abs(cy - ty) > 0.003) raf = requestAnimationFrame(frame)
      else {
        raf = 0
        last = 0
      }
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const move = (e: PointerEvent) => {
      const r = root.getBoundingClientRect()
      if (!r.width || !r.height) return
      const nx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1)
      const ny = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1)
      tx = nx * 7
      ty = -ny * 5
      kick()
    }
    const leave = () => {
      tx = 0
      ty = 0
      kick()
    }
    root.addEventListener("pointermove", move)
    root.addEventListener("pointerleave", leave)
    return () => {
      root.removeEventListener("pointermove", move)
      root.removeEventListener("pointerleave", leave)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isEmail(val)) {
      setMsg({ t: "That address doesn't look right.", bad: true })
      return
    }
    onSubscribe?.(val.trim())
    setMsg({ t: "Thanks. The next note lands in your inbox.", bad: false })
    setVal("")
  }

  const J = "jg" + uid + "J"
  const C = "jg" + uid + "C"
  const S = "jg" + uid + "S"
  const letters = WORD.split("")
  const n = letters.length

  return (
    <footer
      ref={rootRef}
      className={"jg-root" + (seen ? " jg-in" : "") + (className ? " " + className : "")}
      style={{ minHeight: height }}
    >
      <style>{CSS}</style>
      <div className="jg-grain" aria-hidden="true" />
      <div className="jg-grain2" aria-hidden="true" />
      <div className="jg-vig" aria-hidden="true" data-slop-ok="glow" />

      <div className="jg-top">
        <div>
          <h2 className="jg-line">Got something worth making? Let&apos;s give it a surface people want to touch.</h2>
          <p className="jg-sub">
            Kedhareswer designs and builds interfaces with a point of view, from the first sketch to the shipped page.
          </p>
          <a className="jg-cta" href={"mailto:" + email}>
            Start a project
          </a>
        </div>
        <nav className="jg-cols" aria-label="Footer">
          <div>
            <p className="jg-h">Work</p>
            <ul className="jg-li">
              {WORK.map((w) => (
                <li key={w}>
                  <a href="#">{w}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="jg-h">Elsewhere</p>
            <ul className="jg-li">
              {ELSEWHERE.map((w) => (
                <li key={w}>
                  <a href="#">{w}</a>
                </li>
              ))}
            </ul>
          </div>
          <form className="jg-form" onSubmit={submit} noValidate>
            <p className="jg-h" style={{ marginBottom: 0 }}>
              Field notes
            </p>
            <div className="jg-field">
              <input
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@studio.com"
                aria-label="Email address"
                aria-invalid={msg.bad}
                aria-describedby={"jg" + uid + "m"}
                value={val}
                onChange={(e) => setVal(e.target.value)}
              />
              <button type="submit">Subscribe</button>
            </div>
            <p id={"jg" + uid + "m"} className="jg-msg" data-bad={msg.bad} aria-live="polite">
              {msg.t}
            </p>
          </form>
        </nav>
      </div>

      <div className="jg-stage">
        <div ref={tiltRef} className="jg-tilt">
          <svg
            className="jg-word"
            viewBox="-40 -60 884 330"
            role="img"
            aria-label="Kedhar"
            style={{ maxWidth: "none" }}
          >
            <defs>
              {/* shell: the lit, translucent outer body */}
              <filter id={J} filterUnits="userSpaceOnUse" x="-40" y="-50" width="220" height="300" colorInterpolationFilters="sRGB">
                <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="3" result="warp" />
                <feDisplacementMap in="SourceGraphic" in2="warp" scale="12" xChannelSelector="R" yChannelSelector="G" result="src" />
                <feGaussianBlur in="src" stdDeviation="8.5" result="blur" />
                <feTurbulence type="fractalNoise" baseFrequency=".018 .03" numOctaves="2" seed="9" result="lump" />
                <feColorMatrix in="lump" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .9 0 0 0 0" result="lumpA" />
                <feComposite in="blur" in2="lumpA" operator="arithmetic" k1="0" k2="1" k3=".4" k4="0" result="height" />
                <feDiffuseLighting in="height" surfaceScale="22" diffuseConstant="1.1" lightingColor="#f0fbf2" result="diff">
                  <feDistantLight azimuth="235" elevation="46" />
                </feDiffuseLighting>
                <feSpecularLighting in="height" surfaceScale="22" specularConstant="1.6" specularExponent="22" lightingColor="#ffffff" result="spec">
                  <feDistantLight azimuth="235" elevation="40" />
                </feSpecularLighting>
                <feFlood floodColor="#9fdcbd" result="tint" />
                <feComposite in="diff" in2="tint" operator="arithmetic" k1="1.18" k2="0" k3="0" k4="0" result="tinted" />
                <feComposite in="tinted" in2="src" operator="in" result="body" />
                <feComposite in="spec" in2="src" operator="in" result="gloss" />
                {/* cream rim on the lit (upper left) edge */}
                <feOffset in="src" dx="6" dy="7" result="offA" />
                <feComposite in="src" in2="offA" operator="out" result="rimLitA" />
                <feGaussianBlur in="rimLitA" stdDeviation="1.6" result="rimLitB" />
                <feFlood floodColor="#fff7dc" result="creamF" />
                <feComposite in="creamF" in2="rimLitB" operator="in" result="rimLit" />
                {/* orange bounce on the far (lower right) edge */}
                <feOffset in="src" dx="-4" dy="-5" result="offB" />
                <feComposite in="src" in2="offB" operator="out" result="rimFarA" />
                <feGaussianBlur in="rimFarA" stdDeviation="2" result="rimFarB" />
                <feFlood floodColor="#ff7b46" result="orangeF" />
                <feComposite in="orangeF" in2="rimFarB" operator="in" result="rimFar" />
                <feMerge result="lit">
                  <feMergeNode in="body" />
                  <feMergeNode in="rimFar" />
                  <feMergeNode in="rimLit" />
                  <feMergeNode in="gloss" />
                </feMerge>
                {/* fine grain printed into the glass */}
                <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="5" result="grainN" />
                <feColorMatrix in="grainN" type="matrix" values=".14 0 0 0 .88  .14 0 0 0 .88  .14 0 0 0 .88  0 0 0 0 1" result="grainG" />
                <feBlend in="lit" in2="grainG" mode="multiply" result="grained" />
                <feComposite in="grained" in2="src" operator="in" />
              </filter>
              {/* core: the deep teal inner face */}
              <filter id={C} filterUnits="userSpaceOnUse" x="-40" y="-50" width="220" height="300" colorInterpolationFilters="sRGB">
                <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="3" result="warp" />
                <feDisplacementMap in="SourceGraphic" in2="warp" scale="12" xChannelSelector="R" yChannelSelector="G" result="src" />
                <feGaussianBlur in="src" stdDeviation="3.2" result="blur" />
                <feDiffuseLighting in="blur" surfaceScale="7" diffuseConstant="1" lightingColor="#58b9a2" result="diff">
                  <feDistantLight azimuth="235" elevation="55" />
                </feDiffuseLighting>
                <feFlood floodColor="#2f9a8a" result="tint" />
                <feComposite in="diff" in2="tint" operator="arithmetic" k1="1.1" k2="0" k3="0" k4="0" result="tinted" />
                <feSpecularLighting in="blur" surfaceScale="7" specularConstant="1" specularExponent="30" lightingColor="#c9fff2" result="spec">
                  <feDistantLight azimuth="235" elevation="45" />
                </feSpecularLighting>
                <feComposite in="spec" in2="src" operator="in" result="gloss" />
                <feComposite in="tinted" in2="src" operator="in" result="body" />
                <feMerge>
                  <feMergeNode in="body" />
                  <feMergeNode in="gloss" />
                </feMerge>
              </filter>
              <filter id={S} x="-40%" y="-40%" width="180%" height="180%" colorInterpolationFilters="sRGB">
                <feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="b" />
                <feSpecularLighting in="b" surfaceScale="4" specularConstant="1.3" specularExponent="18" lightingColor="#ffffff" result="sp">
                  <feDistantLight azimuth="235" elevation="50" />
                </feSpecularLighting>
                <feComposite in="sp" in2="SourceAlpha" operator="in" result="sp2" />
                <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="glow" />
                <feMerge>
                  <feMergeNode in="glow" />
                  <feMergeNode in="SourceGraphic" />
                  <feMergeNode in="sp2" />
                </feMerge>
              </filter>
            </defs>

            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              {letters.map((ch, i) => {
                const a = archPlace(i, n)
                const path = glyphPath(ch)
                return (
                  <g key={i} className="jg-letter" style={{ ["--i" as string]: i } as React.CSSProperties}>
                    <g transform={"translate(" + a.x + " " + (a.y + 20) + ") rotate(" + a.r + " 70 100)"}>
                      <path d={path} stroke="#ffffff" strokeWidth="46" filter={"url(#" + J + ")"} />
                      <path d={path} stroke="#ffffff" strokeWidth="9" filter={"url(#" + C + ")"} />
                    </g>
                  </g>
                )
              })}
            </g>
            <g className="jg-letter" style={{ ["--i" as string]: 6 } as React.CSSProperties}>
              <path
                className="jg-star"
                d="M360 -34 Q366 38 408 52 Q366 66 360 138 Q354 66 312 52 Q354 38 360 -34Z"
                fill="#f4cf24"
                filter={"url(#" + S + ")"}
              />
            </g>
          </svg>
        </div>
      </div>

      <div className="jg-bar">
        <span>&copy; 2026 Kedhareswer. All rights reserved.</span>
        <span>Black, grain and glass.</span>
      </div>
    </footer>
  )
}
