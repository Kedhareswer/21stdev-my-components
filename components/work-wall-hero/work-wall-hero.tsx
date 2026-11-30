"use client"

import { useEffect, useRef, useState } from "react"

/**
 * Work Wall Hero
 * A centred serif headline framed by a curved wall of work. The cards stand on the inside
 * of a cylinder seen from near its front, so the far middle is small and the edges sweep
 * up close and tall. On load the wall unfolds from a thin strip at the centre out to both
 * edges. It then drifts slowly; drag (or swipe) to spin it, hover a card to pull it
 * forward. The CTA is a prompt pill that types example briefs.
 */

export type WallWork = { src: string; w: number; h: number; title?: string }

export type WorkWallHeroProps = {
  brand?: string
  title?: string[]
  body?: string
  prompts?: string[]
  ctaHref?: string
  works?: WallWork[]
  background?: string
  ink?: string
  accent?: string
  /** Degrees per second the wall drifts on its own. */
  drift?: number
  height?: string | number
  className?: string
}

const IMG = "https://kedhar-components.pages.dev/work-wall-hero/"

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400&family=Inter:wght@400;500&display=swap"

const CSS =
  ".wwh-root{position:relative;width:100%;overflow:hidden;container-type:size;background:var(--wwh-bg);color:var(--wwh-ink);font-family:Inter,ui-sans-serif,system-ui,sans-serif;isolation:isolate;touch-action:pan-y;user-select:none}" +
  ".wwh-root *{box-sizing:border-box}" +
  ".wwh-root img{max-width:none;display:block}" +
  ".wwh-top{position:absolute;top:clamp(12px,2.2cqh,22px);left:clamp(14px,2cqw,28px);right:clamp(14px,2cqw,28px);display:flex;justify-content:space-between;align-items:center;z-index:6}" +
  ".wwh-logo{display:flex;align-items:center;gap:10px;height:38px;padding:0 14px;border-radius:10px;background:#1a1a1c;color:#efeff1;font-size:14px;font-weight:500;text-decoration:none;box-shadow:0 8px 20px -12px rgba(0,0,0,.5)}" +
  ".wwh-logo i{display:block;width:16px;height:2px;background:currentColor;box-shadow:0 -5px 0 currentColor,0 5px 0 currentColor;opacity:.7;margin-left:18px}" +
  ".wwh-start{display:inline-flex;align-items:center;height:34px;padding:0 14px;border-radius:8px;background:var(--wwh-accent);color:#fff;font-size:13px;font-weight:500;text-decoration:none;transition:transform .2s}" +
  ".wwh-start:hover{transform:translateY(-1px)}" +
  ".wwh-h{position:absolute;left:50%;top:calc(11cqh + 24px);transform:translateX(-50%);margin:0;width:92cqw;text-align:center;font-family:Newsreader,Georgia,serif;font-weight:400;font-size:clamp(28px,min(4.6cqw,7cqh),74px);line-height:1.02;letter-spacing:-.025em;z-index:4}" +
  ".wwh-h span{display:block}" +
  ".wwh-stage{position:absolute;left:0;right:0;top:var(--wwh-wt);height:var(--wwh-wh);perspective:var(--wwh-per);perspective-origin:50% 50%;z-index:2;cursor:grab}" +
  ".wwh-stage:active{cursor:grabbing}" +
  ".wwh-world{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d}" +
  ".wwh-card{position:absolute;left:0;top:0;transform-style:preserve-3d;backface-visibility:hidden}" +
  ".wwh-face{position:absolute;inset:0;border-radius:var(--wwh-r);overflow:hidden;background:#bbb;box-shadow:0 18px 40px -26px rgba(0,0,0,.6);transition:transform .45s cubic-bezier(.2,.7,.2,1)}" +
  ".wwh-face img{width:100%;height:100%;object-fit:cover;pointer-events:none}" +
  ".wwh-card:hover .wwh-face{transform:translateZ(60px)}" +
  ".wwh-copy{position:absolute;left:50%;transform:translateX(-50%);top:calc(var(--wwh-wt) + var(--wwh-wh) + 3cqh);width:min(440px,88cqw);text-align:center;z-index:4;display:flex;flex-direction:column;align-items:center;gap:clamp(12px,2.4cqh,22px)}" +
  ".wwh-copy p{margin:0;font-size:clamp(12px,1.75cqh,14.5px);line-height:1.5;color:var(--wwh-muted)}" +
  ".wwh-prompt{display:flex;align-items:center;gap:12px;width:min(340px,86cqw);height:52px;padding:0 8px 0 16px;border-radius:14px;background:#1b1b1d;color:#f2f2f4;text-decoration:none;box-shadow:0 18px 30px -18px rgba(0,0,0,.6);transition:transform .25s cubic-bezier(.2,.7,.2,1)}" +
  ".wwh-prompt:hover{transform:translateY(-2px)}" +
  ".wwh-loop{flex:none;width:22px;height:12px;border:2px solid currentColor;border-radius:999px;opacity:.75;position:relative}" +
  ".wwh-type{flex:1;min-width:0;font-size:12.5px;line-height:1.35;text-align:left;color:#d8d8dc;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}" +
  ".wwh-caret{display:inline-block;width:1px;height:1em;background:currentColor;margin-left:1px;vertical-align:-2px;animation:wwh-blink 1s steps(1) infinite}" +
  ".wwh-send{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:#3a3a3e}" +
  ".wwh-in{animation:wwh-rise .9s cubic-bezier(.2,.7,.2,1) both;animation-delay:var(--d,0s)}" +
  "@keyframes wwh-rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}" +
  "@keyframes wwh-blink{50%{opacity:0}}" +
  "@container (max-width:640px){.wwh-start{display:none}}" +
  "@media (prefers-reduced-motion:reduce){.wwh-in{animation:none}.wwh-caret{animation:none}.wwh-face{transition:none}}"

const A = (n: number) => IMG + "art-" + String(n).padStart(2, "0") + ".webp"
const C = (n: number) => IMG + "shot-" + String(n).padStart(2, "0") + ".webp"

const WORKS: WallWork[] = [
  { src: C(1), w: 432, h: 768 }, { src: A(1), w: 640, h: 635 }, { src: C(2), w: 432, h: 768 }, { src: A(2), w: 640, h: 635 },
  { src: C(3), w: 432, h: 768 }, { src: A(3), w: 640, h: 635 }, { src: C(4), w: 432, h: 768 }, { src: A(4), w: 640, h: 635 },
  { src: C(5), w: 432, h: 768 }, { src: A(5), w: 640, h: 635 }, { src: C(6), w: 432, h: 768 }, { src: A(6), w: 640, h: 635 },
  { src: C(7), w: 432, h: 768 }, { src: A(7), w: 640, h: 635 }, { src: C(8), w: 432, h: 768 }, { src: C(9), w: 432, h: 768 },
  { src: C(10), w: 432, h: 768 }, { src: C(11), w: 432, h: 768 },
]

// #region wall
/**
 * Lay the cards on the inside of a cylinder (radius R, its axis `back` behind the camera's
 * focus plane). `offset` is the wall's spin in radians. Each card gets an angle from the
 * running arc length, wrapped into [-PI, PI) so the strip loops forever.
 */
export function layout(widths: number[], R: number, gap: number, offset: number) {
  const arcs: number[] = []
  let s = 0
  for (const w of widths) { arcs.push(s + w / 2); s += w + gap }
  const total = s
  return arcs.map((a) => {
    let t = ((a + offset * R) % total + total) % total
    t -= total / 2
    return t / R
  })
}
// #endregion

export default function WorkWallHero({
  brand = "Kedhareswer",
  title = ["One studio.", "Every interface, in motion."],
  body = "Kedhareswer designs and builds the screens people remember: heroes, galleries and checkouts that move. Send a one-line brief to get started.",
  prompts = [
    "Design a hero that moves like a film title…",
    "Build a checkout that feels like a toy…",
    "Make our pricing page impossible to forget…",
  ],
  ctaHref = "#contact",
  works = WORKS,
  background = "#cdcdd0",
  ink = "#141416",
  accent = "#f26b1d",
  drift = 2.2,
  height = "100svh",
  className = "",
}: WorkWallHeroProps) {
  const rootRef = useRef(null as HTMLElement | null)
  const stageRef = useRef(null as HTMLDivElement | null)
  const cardRefs = useRef([] as (HTMLDivElement | null)[])
  const [typed, setTyped] = useState("")

  // the prompt pill types its briefs one after another
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setTyped(prompts[0] || ""); return }
    let i = 0, n = 0, dir = 1, t = 0
    const step = () => {
      const p = prompts[i % prompts.length] || ""
      n += dir
      setTyped(p.slice(0, n))
      let wait = dir > 0 ? 38 : 16
      if (dir > 0 && n >= p.length) { dir = -1; wait = 2200 }
      else if (dir < 0 && n <= 0) { dir = 1; i++; wait = 400 }
      t = window.setTimeout(step, wait)
    }
    t = window.setTimeout(step, 2600)
    return () => window.clearTimeout(t)
  }, [prompts])

  useEffect(() => {
    const root = rootRef.current, stage = stageRef.current
    if (!root || !stage) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let W = 0, H = 0
    const measure = () => { const r = stage.getBoundingClientRect(); W = r.width; H = r.height }
    measure()
    const ro = new ResizeObserver(() => { measure(); kick() })
    ro.observe(stage)

    const born = performance.now()
    let spin = 0, vel = 0, drag = false, lastX = 0, raf = 0, last = 0, visible = true
    const frame = (now: number) => {
      raf = 0
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      if (!drag) {
        if (!reduced) spin += (drift * Math.PI / 180) * dt
        spin += vel * dt
        vel *= Math.pow(0.04, dt)
      }
      const cardH = H
      const R = Math.max(W * 0.5, 420)
      const gap = cardH * 0.05
      const hOf = (wk: WallWork) => cardH * (wk.h > wk.w ? 0.92 : 0.74)
      const widths = works.map((wk) => (hOf(wk) * wk.w) / wk.h)
      const angles = layout(widths, R, gap, spin)
      const back = R * 0.35
      const LIM = 2.05
      const unfold = reduced ? 1 : Math.min(1, Math.max(0, (now - born - 1300) / 1500))
      works.forEach((wk, i) => {
        const el = cardRefs.current[i]
        if (!el) return
        const a = angles[i]
        const w = widths[i], h = hOf(wk)
        const reach = Math.abs(a) / LIM
        const fadeEdge = Math.max(0, Math.min(1, (LIM - Math.abs(a)) / 0.22))
        const appear = Math.max(0, Math.min(1, (unfold * 1.1 - reach) / 0.12))
        const o = fadeEdge * appear
        el.style.width = w + "px"
        el.style.height = h + "px"
        el.style.opacity = o.toFixed(3)
        el.style.visibility = o < 0.01 ? "hidden" : "visible"
        el.style.transform =
          "translate3d(" + (-w / 2).toFixed(1) + "px," + (-h / 2).toFixed(1) + "px,0) translateZ(" + (-back).toFixed(1) + "px) rotateY(" + a.toFixed(4) + "rad) translateZ(" + (-R * (1 + 0.25 * (1 - appear))).toFixed(1) + "px)"
      })
      const settling = Math.abs(vel) > 0.0005 || unfold < 1
      if (visible && (!reduced || settling || drag)) raf = requestAnimationFrame(frame)
    }
    const kick = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame) } }
    const down = (e: PointerEvent) => { drag = true; lastX = e.clientX; vel = 0; stage.setPointerCapture(e.pointerId); kick() }
    const move = (e: PointerEvent) => {
      if (!drag) return
      const dx = e.clientX - lastX
      lastX = e.clientX
      const R = Math.max(W * 0.5, 420)
      spin += dx / R
      vel = (dx / R) * 60
    }
    const up = () => { drag = false; kick() }
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick() })
    io.observe(root)
    const onVis = () => { if (!document.hidden) { visible = true; kick() } }
    document.addEventListener("visibilitychange", onVis)
    stage.addEventListener("pointerdown", down)
    stage.addEventListener("pointermove", move)
    stage.addEventListener("pointerup", up)
    stage.addEventListener("pointercancel", up)
    kick()
    return () => {
      ro.disconnect()
      io.disconnect()
      document.removeEventListener("visibilitychange", onVis)
      stage.removeEventListener("pointerdown", down)
      stage.removeEventListener("pointermove", move)
      stage.removeEventListener("pointerup", up)
      stage.removeEventListener("pointercancel", up)
      cancelAnimationFrame(raf)
    }
  }, [works, drift])

  const vars = {
    height: typeof height === "number" ? height + "px" : height,
    "--wwh-bg": background,
    "--wwh-ink": ink,
    "--wwh-accent": accent,
    "--wwh-muted": "color-mix(in oklab, " + ink + " 70%, " + background + ")",
    "--wwh-wt": "calc(11cqh + 24px + clamp(28px, min(4.6cqw, 7cqh), 74px) * 2.3)",
    "--wwh-wh": "min(40cqh, 46cqw)",
    "--wwh-per": "max(520px, 62cqw)",
    "--wwh-r": "10px",
  } as React.CSSProperties

  return (
    <section ref={rootRef} className={"wwh-root " + className} style={vars} aria-label={title.join(" ")}>
      <link rel="stylesheet" href={FONT_HREF} />
      <style>{CSS}</style>

      <div className="wwh-top wwh-in" style={{ ["--d" as string]: "0.05s" }}>
        <a className="wwh-logo" href="#top">{brand}<i aria-hidden /></a>
        <a className="wwh-start" href={ctaHref}>Start a brief</a>
      </div>

      <h1 className="wwh-h">
        {title.map((t, i) => (
          <span key={i} className="wwh-in" style={{ ["--d" as string]: 0.35 + i * 0.4 + "s" }}>{t}</span>
        ))}
      </h1>

      <div ref={stageRef} className="wwh-stage" aria-label="A wall of selected work. Drag to spin it." role="region">
        <div className="wwh-world">
          {works.map((w, i) => (
            <div key={w.src + i} ref={(el) => { cardRefs.current[i] = el }} className="wwh-card" style={{ opacity: 0 }}>
              <div className="wwh-face">
                <img src={w.src} alt={w.title || ""} width={w.w} height={w.h} draggable={false} loading="eager" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="wwh-copy">
        <p className="wwh-in" style={{ ["--d" as string]: "2.4s" }}>{body}</p>
        <a className="wwh-prompt wwh-in" style={{ ["--d" as string]: "2.65s" }} href={ctaHref} aria-label={"Start a brief: " + (prompts[0] || "")}>
          <span className="wwh-loop" aria-hidden />
          <span className="wwh-type" aria-hidden>{typed}<span className="wwh-caret" /></span>
          <span className="wwh-send" aria-hidden>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </span>
        </a>
      </div>
    </section>
  )
}
