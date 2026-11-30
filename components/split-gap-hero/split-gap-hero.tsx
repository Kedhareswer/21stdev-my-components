"use client"

import { useEffect, useRef } from "react"

/**
 * Split Gap Hero
 * A centred hero whose headline breaks in two around a product cut-out. The product stands
 * on a curved horizon between a drifting sky and a pale field, so it reads as part of the
 * sentence. Build-in: sky, product drop, left half, right half, copy, CTA. The pointer tilts
 * the product and leans the two halves; a glint sweeps the product every few seconds.
 */

export type SplitGapHeroProps = {
  brand?: string
  links?: { label: string; href: string }[]
  eyebrow?: string
  left?: string
  right?: string
  body?: string
  ctaLabel?: string
  ctaHref?: string
  /** Transparent PNG/WebP cut-out of the product, tall rather than wide works best. */
  product?: string
  productAlt?: string
  /** Sky colours, top to horizon. */
  sky?: [string, string, string]
  field?: string
  ink?: string
  height?: string | number
  className?: string
}

const IMG = "https://kedhar-components.pages.dev/split-gap-hero/"

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600&family=Inter:wght@400;500&display=swap"

const CSS =
  ".sgh-root{position:relative;width:100%;overflow:hidden;container-type:size;background:var(--sgh-field);color:var(--sgh-ink);font-family:Inter,ui-sans-serif,system-ui,sans-serif;isolation:isolate}" +
  ".sgh-root *{box-sizing:border-box}" +
  ".sgh-root img{max-width:none;display:block}" +
  ".sgh-sky{position:absolute;inset:0 0 auto 0;height:100cqh;background:linear-gradient(180deg,var(--sgh-s1) 0%,var(--sgh-s2) 34%,var(--sgh-s3) 58%,var(--sgh-s3) 100%);overflow:hidden}" +
  ".sgh-cloud{position:absolute;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.75),rgba(255,255,255,0));filter:blur(6px);animation:sgh-drift linear infinite}" +
  ".sgh-field{position:absolute;left:50%;width:max(160cqw,240cqh);margin-left:calc(max(160cqw,240cqh) / -2);top:calc(50cqh - var(--sgh-ph) * .12);height:220cqh;border-radius:50%;background:var(--sgh-field);box-shadow:0 -1px 0 rgba(255,255,255,.65),0 -30px 60px -30px rgba(255,255,255,.55)}" +
  ".sgh-nav{position:absolute;top:0;left:0;right:0;display:flex;align-items:center;justify-content:space-between;padding:clamp(14px,2.4cqh,26px) clamp(18px,5cqw,72px);font-size:13px;z-index:5}" +
  ".sgh-brand{font-family:'Inter Tight',Inter,sans-serif;font-weight:600;font-size:15px;letter-spacing:-.01em;color:var(--sgh-ink);text-decoration:none}" +
  ".sgh-links{display:flex;gap:clamp(14px,2.4cqw,30px)}" +
  ".sgh-links a{color:var(--sgh-ink);opacity:.78;text-decoration:none;transition:opacity .2s}" +
  ".sgh-links a:hover{opacity:1}" +
  ".sgh-eyebrow{position:absolute;left:0;right:0;text-align:center;top:calc(50cqh - var(--sgh-ph) * .5 - 7cqh);font-size:clamp(11px,1.5cqh,14px);letter-spacing:.02em;z-index:3}" +
  ".sgh-row{position:absolute;left:0;right:0;top:50cqh;height:0;display:flex;align-items:center;justify-content:center;gap:var(--sgh-gap);z-index:3;perspective:900px}" +
  ".sgh-half{font-family:'Inter Tight',Inter,sans-serif;font-weight:500;font-size:var(--sgh-fs);line-height:1;letter-spacing:-.035em;white-space:nowrap;margin:0}" +
  ".sgh-half span{display:inline-block;transition:transform .9s cubic-bezier(.2,.7,.2,1)}" +
  ".sgh-l span{transform-origin:100% 50%;transform:rotateY(calc(16deg + var(--sgh-px) * 6deg)) rotateZ(-1.6deg)}" +
  ".sgh-r span{transform-origin:0% 50%;transform:rotateY(calc(-16deg + var(--sgh-px) * 6deg)) rotateZ(1.6deg)}" +
  ".sgh-prod{position:relative;flex:none;height:var(--sgh-ph);width:calc(var(--sgh-ph) * var(--sgh-ar));transform:translateY(calc(var(--sgh-ph) * -.06))}" +
  ".sgh-float{position:absolute;inset:0;animation:sgh-bob 6s ease-in-out infinite}" +
  ".sgh-tilt{position:absolute;inset:0;transform:perspective(900px) rotateY(calc(var(--sgh-px) * 10deg)) rotateX(calc(var(--sgh-py) * -7deg))}" +
  ".sgh-prod img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 18px 22px rgba(20,30,40,.18))}" +
  ".sgh-glint{position:absolute;inset:0;-webkit-mask-size:contain;mask-size:contain;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:center;mask-position:center;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.55) 48%,transparent 60%);background-size:300% 100%;background-position:120% 0;animation:sgh-glint 7s 3.4s ease-in-out infinite;mix-blend-mode:screen;pointer-events:none}" +
  ".sgh-shadow{position:absolute;left:12%;right:12%;bottom:calc(var(--sgh-ph) * -.035);height:calc(var(--sgh-ph) * .09);border-radius:50%;background:radial-gradient(closest-side,rgba(28,36,44,.42),rgba(28,36,44,.16) 55%,rgba(28,36,44,0));animation:sgh-shade 6s ease-in-out infinite;z-index:-1}" +
  ".sgh-copy{position:absolute;left:50%;top:calc(50cqh + var(--sgh-ph) * .56 + 4cqh);width:min(440px,86cqw);transform:translateX(-50%);text-align:center;z-index:3;display:flex;flex-direction:column;align-items:center;gap:clamp(14px,2.6cqh,24px)}" +
  ".sgh-copy p{margin:0;font-size:clamp(13px,1.85cqh,15.5px);line-height:1.5;color:var(--sgh-muted)}" +
  ".sgh-cta{display:inline-flex;align-items:center;gap:10px;height:42px;padding:0 20px;border-radius:999px;background:var(--sgh-ink);color:var(--sgh-field);font-size:14px;font-weight:500;text-decoration:none;transition:transform .25s cubic-bezier(.2,.7,.2,1),box-shadow .25s}" +
  ".sgh-cta:hover{transform:translateY(-2px);box-shadow:0 10px 24px -10px rgba(0,0,0,.45)}" +
  ".sgh-cta svg{transition:transform .25s}" +
  ".sgh-cta:hover svg{transform:translateX(3px)}" +
  ".sgh-in{animation:sgh-rise .9s cubic-bezier(.2,.7,.2,1) both;animation-delay:var(--d,0s)}" +
  ".sgh-drop{animation:sgh-drop 1.15s cubic-bezier(.2,.75,.25,1.08) both;animation-delay:var(--d,0s)}" +
  ".sgh-fade{animation:sgh-fade 1.2s ease both;animation-delay:var(--d,0s)}" +
  "@keyframes sgh-rise{from{opacity:0;transform:translateY(14px);filter:blur(6px)}to{opacity:1;transform:none;filter:none}}" +
  "@keyframes sgh-drop{0%{opacity:0;transform:translateY(-38px) scale(.94)}60%{opacity:1}100%{opacity:1;transform:none}}" +
  "@keyframes sgh-fade{from{opacity:0}to{opacity:1}}" +
  "@keyframes sgh-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(calc(var(--sgh-ph) * -.025))}}" +
  "@keyframes sgh-shade{0%,100%{transform:scaleX(1);opacity:1}50%{transform:scaleX(.9);opacity:.75}}" +
  "@keyframes sgh-glint{0%,62%{background-position:120% 0}100%{background-position:-20% 0}}" +
  "@keyframes sgh-drift{from{transform:translateX(-12cqw)}to{transform:translateX(112cqw)}}" +
  "@container (max-width:640px){" +
  ".sgh-links{display:none}" +
  ".sgh-row{flex-direction:column;top:calc(50cqh - var(--sgh-ph) * .1);gap:clamp(10px,1.8cqh,16px)}" +
  ".sgh-l span,.sgh-r span{transform:none}" +
  ".sgh-eyebrow{top:calc(50cqh - var(--sgh-ph) * .5 - var(--sgh-fs) * 1.6 - 8cqh)}" +
  ".sgh-copy{top:calc(50cqh + var(--sgh-ph) * .45 + var(--sgh-fs) * 1.4 + 4cqh)}" +
  "}" +
  "@media (prefers-reduced-motion:reduce){.sgh-in,.sgh-drop,.sgh-fade,.sgh-float,.sgh-shadow,.sgh-glint,.sgh-cloud{animation:none}.sgh-half span{transition:none}}"

const CLOUDS = [
  { top: 8, w: 34, h: 12, dur: 140, delay: -30 },
  { top: 22, w: 46, h: 15, dur: 190, delay: -120 },
  { top: 4, w: 26, h: 9, dur: 120, delay: -80 },
  { top: 30, w: 38, h: 11, dur: 220, delay: -10 },
  { top: 14, w: 22, h: 8, dur: 160, delay: -150 },
]

export default function SplitGapHero({
  brand = "Kedhareswer",
  links = [
    { label: "Components", href: "#components" },
    { label: "Templates", href: "#templates" },
    { label: "Notes", href: "#notes" },
    { label: "Contact", href: "#contact" },
  ],
  eyebrow = "Interface components, built to move",
  left = "Ship interfaces.",
  right = "That feel alive.",
  body = "Kedhareswer designs and builds motion-first React components and templates, so the first screen people see is the one they remember.",
  ctaLabel = "Browse the components",
  ctaHref = "#components",
  product = IMG + "console.webp",
  productAlt = "A clear handheld console",
  sky = ["#3f9fd3", "#7cc5e8", "#d6eef7"],
  field = "#ebebe7",
  ink = "#111214",
  height = "100svh",
  className = "",
}: SplitGapHeroProps) {
  const rootRef = useRef(null as HTMLDivElement | null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduced) return
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, visible = true
    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect()
      tx = ((e.clientX - r.left) / r.width) * 2 - 1
      ty = ((e.clientY - r.top) / r.height) * 2 - 1
    }
    const onLeave = () => { tx = 0; ty = 0 }
    const tick = () => {
      raf = 0
      x += (tx - x) * 0.07
      y += (ty - y) * 0.07
      root.style.setProperty("--sgh-px", x.toFixed(4))
      root.style.setProperty("--sgh-py", y.toFixed(4))
      if (visible && (Math.abs(tx - x) > 0.0005 || Math.abs(ty - y) > 0.0005)) raf = requestAnimationFrame(tick)
    }
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(tick) }
    const move = (e: PointerEvent) => { onMove(e); kick() }
    const leave = () => { onLeave(); kick() }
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
    "--sgh-s1": sky[0],
    "--sgh-s2": sky[1],
    "--sgh-s3": sky[2],
    "--sgh-field": field,
    "--sgh-ink": ink,
    "--sgh-muted": "color-mix(in oklab, " + ink + " 72%, " + field + ")",
    "--sgh-ph": "min(42cqh, 34cqw)",
    "--sgh-ar": "0.634",
    // the two halves together run about 0.35 em per character in Inter Tight; size the type
    // so halves + product + gaps fill ~88% of the width and never more
    "--sgh-fs": "clamp(24px, min(6.8cqw, 12cqh, (88cqw - min(42cqh, 34cqw) * 0.634 - 2 * clamp(14px, 2.4cqw, 40px)) / " + ((left.length + right.length) * 0.352).toFixed(2) + "), 150px)",
    "--sgh-gap": "clamp(14px, 2.4cqw, 40px)",
    "--sgh-px": "0",
    "--sgh-py": "0",
  } as React.CSSProperties

  const arrow = (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )

  return (
    <section ref={rootRef} className={"sgh-root " + className} style={vars} aria-label={left + " " + right}>
      <link rel="stylesheet" href={FONT_HREF} />
      <style>{CSS}</style>

      <div className="sgh-sky sgh-fade" style={{ ["--d" as string]: "0s" }} aria-hidden>
        {CLOUDS.map((c, i) => (
          <span key={i} className="sgh-cloud" style={{ top: c.top + "cqh", width: c.w + "cqw", height: c.h + "cqh", animationDuration: c.dur + "s", animationDelay: c.delay + "s" }} />
        ))}
      </div>
      <div className="sgh-field" aria-hidden />

      <nav className="sgh-nav sgh-in" style={{ ["--d" as string]: "0.15s" }}>
        <a className="sgh-brand" href="#top">{brand}</a>
        <div className="sgh-links">
          {links.map((l) => (
            <a key={l.label} href={l.href}>{l.label}</a>
          ))}
        </div>
      </nav>

      <div className="sgh-eyebrow sgh-in" style={{ ["--d" as string]: "0.3s" }}>{eyebrow}</div>

      <h1 className="sgh-row" style={{ margin: 0 }}>
        <span className="sgh-half sgh-l sgh-in" style={{ ["--d" as string]: "0.8s" }}><span>{left}</span></span>
        <span className="sgh-prod sgh-drop" style={{ ["--d" as string]: "0.4s" }}>
          <span className="sgh-shadow" aria-hidden />
          <span className="sgh-float">
            <span className="sgh-tilt">
              <img src={product} alt={productAlt} width={558} height={880} draggable={false} />
              <span className="sgh-glint" style={{ WebkitMaskImage: "url(" + product + ")", maskImage: "url(" + product + ")" }} aria-hidden />
            </span>
          </span>
        </span>
        <span className="sgh-half sgh-r sgh-in" style={{ ["--d" as string]: "1.15s" }}><span>{right}</span></span>
      </h1>

      <div className="sgh-copy">
        <p className="sgh-in" style={{ ["--d" as string]: "1.5s" }}>{body}</p>
        <a className="sgh-cta sgh-in" style={{ ["--d" as string]: "1.8s" }} href={ctaHref}>{ctaLabel}{arrow}</a>
      </div>
    </section>
  )
}
