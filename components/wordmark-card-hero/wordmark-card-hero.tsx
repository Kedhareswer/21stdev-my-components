"use client"

import { useEffect, useRef } from "react"

/**
 * Wordmark Card Hero
 * The name, huge and edge to edge, on one saturated field, with the product layered on top:
 * three black profile cards that curl like paper and cast long shadows across the letters.
 * Build-in: the colour holds a beat, the wordmark slams up line by line, the cards fly in as
 * a faint ghost and resolve, then the corner copy and CTA. The cards keep breathing; the
 * pointer tilts the fan and slides the shadows the other way.
 */

export type WordmarkCard = { name: string; role: string; place: string; photo: string }

export type WordmarkCardHeroProps = {
  /** The wordmark. On narrow screens it breaks into `lines` if given. */
  word?: string
  lines?: [string, string]
  note?: string
  ctaLabel?: string
  ctaHref?: string
  cards?: WordmarkCard[]
  field?: string
  type?: string
  height?: string | number
  className?: string
}

const IMG = "https://kedhar-components.pages.dev/wordmark-card-hero/"

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600&display=swap"

const STRIPS = 7

const CSS =
  ".wch-root{position:relative;width:100%;overflow:hidden;container-type:size;background:var(--wch-field);color:#151210;font-family:Inter,ui-sans-serif,system-ui,sans-serif;isolation:isolate}" +
  ".wch-root *{box-sizing:border-box}" +
  ".wch-root img{max-width:none;display:block}" +
  ".wch-top{position:absolute;top:clamp(10px,1.8cqh,18px);left:var(--wch-g);right:var(--wch-g);display:flex;justify-content:space-between;font-size:12px;z-index:6;color:#1b120c}" +
  ".wch-top a{color:inherit;text-decoration:none;opacity:.8;margin-left:clamp(10px,1.6cqw,22px)}" +
  ".wch-top a:hover{opacity:1}" +
  ".wch-mark{position:absolute;left:0;right:0;top:calc(clamp(10px,1.8cqh,18px) + 26px);z-index:1;display:flex;flex-direction:column;gap:0}" +
  ".wch-line{display:block;width:100%;height:auto;overflow:visible;clip-path:inset(0 0 0 0)}" +
  ".wch-line text{font-family:Anton,'Bebas Neue',Impact,sans-serif;fill:var(--wch-type)}" +
  ".wch-slam{animation:wch-slam 1s cubic-bezier(.16,.84,.3,1) both;animation-delay:var(--d,0s)}" +
  ".wch-narrow{display:none}" +
  ".wch-stage{position:absolute;left:0;right:0;top:var(--wch-ct);height:var(--wch-ch);z-index:3;perspective:1200px;perspective-origin:50% 30%}" +
  ".wch-shadows{position:absolute;inset:0;z-index:2;filter:blur(var(--wch-blur));opacity:.42;mix-blend-mode:multiply;pointer-events:none;transform:translate(calc(var(--wch-px) * -22px + 3cqw),calc(var(--wch-py) * -10px + 4.6cqh)) skewX(-14deg)}" +
  ".wch-fan{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(calc(18deg + var(--wch-py) * -5deg)) rotateY(calc(var(--wch-px) * 9deg))}" +
  ".wch-shadows .wch-fan{transform:rotateX(18deg)}" +
  ".wch-slot{position:absolute;left:50%;top:50%;width:var(--wch-cw);height:calc(var(--wch-cw) * 1.32);transform-style:preserve-3d}" +
  ".wch-ghost{position:absolute;inset:0;transform-style:preserve-3d;animation:wch-fly 1.5s cubic-bezier(.2,.75,.25,1) both;animation-delay:var(--d,0s)}" +
  ".wch-shadows .wch-ghost{animation-name:wch-fly-s}" +
  ".wch-bob{position:absolute;inset:0;transform-style:preserve-3d;animation:wch-bob 7s ease-in-out infinite;animation-delay:var(--b,0s)}" +
  ".wch-strip{position:absolute;top:0;height:100%;width:calc(var(--wch-cw) / " + STRIPS + " + .6px);transform-style:preserve-3d;transform-origin:0 50%}" +
  ".wch-face{position:absolute;top:0;height:100%;width:var(--wch-cw);background:#0d0d0e;color:#f3f1ee;overflow:hidden;backface-visibility:hidden}" +
  ".wch-clip{position:absolute;inset:0;overflow:hidden}" +
  ".wch-shadows .wch-face{background:#2a0e00}" +
  ".wch-shadows .wch-face>*{display:none}" +
  ".wch-name{position:absolute;left:9%;top:7%;right:9%;font-family:Inter,sans-serif;font-weight:600;font-size:calc(var(--wch-cw) * .105);line-height:1.02;letter-spacing:-.02em}" +
  ".wch-rule{position:absolute;left:9%;right:9%;top:47%;height:1px;background:rgba(255,255,255,.18)}" +
  ".wch-role{position:absolute;left:9%;top:36%;font-size:calc(var(--wch-cw) * .05);line-height:1.3;color:rgba(243,241,238,.7)}" +
  ".wch-role b{display:block;font-weight:500;color:#f3f1ee}" +
  ".wch-photo{position:absolute;right:9%;top:52%;width:52%;aspect-ratio:1;overflow:hidden;background:#222}" +
  ".wch-photo img{width:100%;height:100%;object-fit:cover}" +
  ".wch-idx{position:absolute;left:9%;bottom:6%;font-size:calc(var(--wch-cw) * .045);color:rgba(243,241,238,.55);font-variant-numeric:tabular-nums}" +
  ".wch-foot{position:absolute;left:var(--wch-g);right:var(--wch-g);bottom:clamp(12px,2.4cqh,24px);display:flex;justify-content:space-between;align-items:flex-end;gap:20px;z-index:6}" +
  ".wch-note{margin:0;max-width:300px;font-size:clamp(11px,1.55cqh,13px);line-height:1.45;color:#1b120c}" +
  ".wch-cta{display:inline-flex;align-items:center;gap:14px;height:46px;padding:0 10px 0 18px;background:#141110;color:#f6efe8;font-size:13px;font-weight:500;text-decoration:none;transition:transform .25s cubic-bezier(.2,.7,.2,1)}" +
  ".wch-cta i{display:grid;place-items:center;width:28px;height:28px;border:1px solid rgba(255,255,255,.3);border-radius:50%;font-style:normal;transition:transform .25s}" +
  ".wch-cta:hover{transform:translateY(-2px)}" +
  ".wch-cta:hover i{transform:rotate(-45deg)}" +
  ".wch-in{animation:wch-rise .9s cubic-bezier(.2,.7,.2,1) both;animation-delay:var(--d,0s)}" +
  "@keyframes wch-slam{0%{opacity:0;transform:translateY(34%) scaleY(1.18);clip-path:inset(100% 0 0 0)}60%{opacity:1}100%{opacity:1;transform:none;clip-path:inset(0 0 0 0)}}" +
  "@keyframes wch-fly{0%{opacity:0;transform:translate3d(0,60%,-500px) rotateZ(-30deg);filter:blur(10px)}45%{opacity:.35;filter:blur(6px)}100%{opacity:1;transform:none;filter:none}}" +
  "@keyframes wch-fly-s{0%{opacity:0;transform:translate3d(0,60%,-500px) rotateZ(-30deg)}100%{opacity:1;transform:none}}" +
  "@keyframes wch-bob{0%,100%{transform:translate3d(0,0,0) rotateZ(0)}50%{transform:translate3d(0,-2.2%,18px) rotateZ(.8deg)}}" +
  "@keyframes wch-rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}" +
  "@container (max-aspect-ratio:1/1){.wch-wide{display:none}.wch-narrow{display:block}.wch-stage{--wch-cw:min(28cqw,24cqh);top:27cqh!important;height:50cqh}}" +
  "@container (max-width:640px){.wch-top a{display:none}.wch-note{display:none}}" +
  "@media (prefers-reduced-motion:reduce){.wch-slam,.wch-ghost,.wch-bob,.wch-in{animation:none}}"

const CARDS: WordmarkCard[] = [
  { name: "Client 1", role: "Brand system", place: "Project 01", photo: IMG + "client-1.webp" },
  { name: "Client 2", role: "Product launch", place: "Project 02", photo: IMG + "client-2.webp" },
  { name: "Client 3", role: "Motion identity", place: "Project 03", photo: IMG + "client-3.webp" },
]

// how each card sits in the fan: x/y offset (in card widths), turn, tilt, curl per strip (deg)
const POSE = [
  { x: -1.08, y: 0.1, z: -60, rz: -16, ry: 22, curl: 7 },
  { x: 0, y: -0.02, z: 0, rz: -4, ry: 4, curl: -6 },
  { x: 1.02, y: -0.16, z: 60, rz: 12, ry: -20, curl: 8 },
]

function Card({ c, i }: { c: WordmarkCard; i: number }) {
  const sw = "calc(var(--wch-cw) / " + STRIPS + ")"
  const pose = POSE[i % POSE.length]
  // a chain of strips: each one is the next slice of the same card, hinged on the last
  let inner: React.ReactNode = null
  for (let s = STRIPS - 1; s >= 0; s--) {
    inner = (
      <div className="wch-strip" style={{ left: s === 0 ? 0 : sw, transform: s === 0 ? "rotateY(" + -pose.curl * 1.5 + "deg)" : "rotateY(" + pose.curl + "deg)" }}>
        <div className="wch-clip">
          <div className="wch-face" style={{ left: "calc(" + sw + " * " + -s + ")" }}>
            <div className="wch-name">{c.name}</div>
            <div className="wch-role"><b>{c.role}</b>{c.place}</div>
            <div className="wch-rule" />
            <div className="wch-photo"><img src={c.photo} alt="" width={420} height={420} draggable={false} /></div>
            <div className="wch-idx">{String(i + 1).padStart(2, "0")} / {String(CARDS.length).padStart(2, "0")}</div>
          </div>
        </div>
        {inner}
      </div>
    )
  }
  return inner as React.ReactElement
}

function Fan({ cards, delay }: { cards: WordmarkCard[]; delay: number }) {
  return (
    <div className="wch-fan">
      {cards.map((c, i) => {
        const p = POSE[i % POSE.length]
        return (
          <div
            key={i}
            className="wch-slot"
            style={{ transform: "translate(-50%,-50%) translate3d(calc(var(--wch-cw) * " + p.x + "),calc(var(--wch-cw) * " + p.y + ")," + p.z + "px) rotateZ(" + p.rz + "deg) rotateY(" + p.ry + "deg)" }}
          >
            <div className="wch-ghost" style={{ ["--d" as string]: delay + i * 0.16 + "s" }}>
              <div className="wch-bob" style={{ ["--b" as string]: -i * 2.1 + "s" }}>
                <Card c={c} i={i} />
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Line({ text, d }: { text: string; d: number }) {
  // Anton's advance is about 0.43 em per capital; textLength pins the ink to the full width.
  const fs = 200
  const w = Math.round(text.length * fs * 0.43)
  return (
    <svg className="wch-line wch-slam" style={{ ["--d" as string]: d + "s" }} viewBox={"0 0 " + w + " " + Math.round(fs * 0.86)} preserveAspectRatio="xMidYMin meet" aria-hidden>
      <text x="0" y={Math.round(fs * 0.86)} fontSize={fs} textLength={w} lengthAdjust="spacingAndGlyphs">{text}</text>
    </svg>
  )
}

export default function WordmarkCardHero({
  word = "KEDHARESWER",
  lines = ["KEDHAR", "ESWER"],
  note = "Kedhareswer designs and builds motion-first interfaces for brands, events and creators who want to be remembered.",
  ctaLabel = "See the work",
  ctaHref = "#work",
  cards = CARDS,
  field = "#ff6a13",
  type = "#e4e1dc",
  height = "100svh",
  className = "",
}: WordmarkCardHeroProps) {
  const rootRef = useRef(null as HTMLElement | null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, visible = true
    const tick = () => {
      raf = 0
      x += (tx - x) * 0.06
      y += (ty - y) * 0.06
      root.style.setProperty("--wch-px", x.toFixed(4))
      root.style.setProperty("--wch-py", y.toFixed(4))
      if (visible && (Math.abs(tx - x) > 0.0005 || Math.abs(ty - y) > 0.0005)) raf = requestAnimationFrame(tick)
    }
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(tick) }
    const move = (e: PointerEvent) => {
      const r = root.getBoundingClientRect()
      tx = ((e.clientX - r.left) / r.width) * 2 - 1
      ty = ((e.clientY - r.top) / r.height) * 2 - 1
      kick()
    }
    const leave = () => { tx = 0; ty = 0; kick() }
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick() })
    io.observe(root)
    root.addEventListener("pointermove", move)
    root.addEventListener("pointerleave", leave)
    return () => {
      io.disconnect()
      root.removeEventListener("pointermove", move)
      root.removeEventListener("pointerleave", leave)
      cancelAnimationFrame(raf)
    }
  }, [])

  const vars = {
    height: typeof height === "number" ? height + "px" : height,
    "--wch-field": field,
    "--wch-type": type,
    "--wch-g": "clamp(14px, 2.4cqw, 36px)",
    "--wch-cw": "clamp(120px, min(17cqw, 30cqh), 300px)",
    "--wch-ct": "14cqh",
    "--wch-ch": "68cqh",
    "--wch-blur": "clamp(6px, 1.2cqw, 16px)",
    "--wch-px": "0",
    "--wch-py": "0",
  } as React.CSSProperties

  return (
    <section ref={rootRef} className={"wch-root " + className} style={vars} aria-label={word}>
      <link rel="stylesheet" href={FONT_HREF} />
      <style>{CSS}</style>

      <div className="wch-top wch-in" style={{ ["--d" as string]: "0.1s" }}>
        <span>Portfolio · 2026</span>
        <nav>
          <a href="#work">Work</a>
          <a href="#components">Components</a>
          <a href="#contact">Contact</a>
        </nav>
      </div>

      <h1 className="wch-mark" style={{ margin: 0 }}>
        <span className="wch-wide"><Line text={word} d={1.25} /></span>
        <span className="wch-narrow">
          <Line text={lines[0]} d={1.25} />
          <Line text={lines[1]} d={1.5} />
        </span>
        <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{word}</span>
      </h1>

      <div className="wch-shadows" aria-hidden>
        <div className="wch-stage" style={{ top: "var(--wch-ct)" }}>
          <Fan cards={cards} delay={2.05} />
        </div>
      </div>
      <div className="wch-stage">
        <Fan cards={cards} delay={2.05} />
      </div>

      <div className="wch-foot">
        <p className="wch-note wch-in" style={{ ["--d" as string]: "2.9s" }}>{note}</p>
        <a className="wch-cta wch-in" style={{ ["--d" as string]: "3.1s" }} href={ctaHref}>{ctaLabel}<i aria-hidden>→</i></a>
      </div>
    </section>
  )
}
