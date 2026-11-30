"use client"

import { useEffect, useRef } from "react"

/**
 * Orbit Portrait Hero
 * A centred serif headline with portraits floating around it on a slow orbit. A faint ring
 * of monospace micro-labels circles the copy. On load the copy writes in, then the
 * portraits pop in one by one, clockwise. They keep drifting along the ellipse, each at its
 * own depth, so the pointer parallaxes near and far ones differently. Hover a portrait to
 * bring it to full colour with its name. The ring always steps around the copy: a portrait
 * that would touch the headline block is pushed outward along its ray.
 */

export type OrbitPerson = { src: string; name: string; role?: string; w: number; h: number; inset?: string }

export type OrbitPortraitHeroProps = {
  brand?: string
  links?: { label: string; href: string }[]
  title?: string[]
  body?: string
  ctaLabel?: string
  ctaHref?: string
  people?: OrbitPerson[]
  /** Tiny labels on the faint inner ring. */
  labels?: string[]
  background?: string
  ink?: string
  accent?: string
  /** Degrees per second the orbit drifts. */
  speed?: number
  height?: string | number
  className?: string
}

const IMG = "https://kedhar-components.pages.dev/orbit-portrait-hero/"

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,500&family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500&display=swap"

const CSS =
  ".oph-root{position:relative;width:100%;overflow:hidden;container-type:size;background:var(--oph-bg);color:var(--oph-ink);font-family:Inter,ui-sans-serif,system-ui,sans-serif;isolation:isolate}" +
  ".oph-root *{box-sizing:border-box}" +
  ".oph-root img{max-width:none;display:block}" +
  ".oph-nav{position:absolute;top:clamp(12px,2.2cqh,22px);left:0;right:0;margin:0 auto;width:fit-content;display:flex;align-items:center;gap:clamp(12px,2cqw,26px);height:40px;padding:0 6px 0 18px;border-radius:999px;background:#17171a;color:#ecebef;font-size:13px;z-index:8;white-space:nowrap}" +
  ".oph-brand{font-family:Newsreader,Georgia,serif;font-size:17px;color:inherit;text-decoration:none;margin-right:6px}" +
  ".oph-nav a{color:inherit;text-decoration:none;opacity:.78;transition:opacity .2s}" +
  ".oph-nav a:hover{opacity:1}" +
  ".oph-nav .oph-brand{opacity:1}" +
  ".oph-hello{height:30px;display:inline-flex;align-items:center;padding:0 14px;border-radius:999px;background:var(--oph-accent);color:#fff;opacity:1!important}" +
  ".oph-ring{position:absolute;inset:0;pointer-events:none;z-index:1}" +
  ".oph-label{position:absolute;left:50%;top:50%;font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:9px;line-height:1.35;white-space:pre;color:var(--oph-ink);opacity:0;animation:oph-label 1.6s ease both;animation-delay:var(--d,0s)}" +
  ".oph-copy{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(900px,88cqw);text-align:center;z-index:4;display:flex;flex-direction:column;align-items:center;gap:clamp(12px,2.2cqh,20px)}" +
  ".oph-h{margin:0;font-family:Newsreader,Georgia,serif;font-weight:400;font-size:clamp(30px,min(4.9cqw,7cqh),78px);line-height:1.02;letter-spacing:-.03em;text-wrap:balance}" +
  ".oph-h span{display:block}" +
  ".oph-p{margin:0;max-width:440px;font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:clamp(11px,1.55cqh,13px);line-height:1.6;color:var(--oph-muted)}" +
  ".oph-cta{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 18px;border-radius:999px;background:var(--oph-accent);color:#fff;font-size:13px;font-weight:500;text-decoration:none;transition:transform .25s cubic-bezier(.2,.7,.2,1),box-shadow .25s}" +
  ".oph-cta:hover{transform:translateY(-2px);box-shadow:0 12px 24px -12px var(--oph-accent)}" +
  ".oph-orbit{position:absolute;inset:0;z-index:3;pointer-events:none}" +
  ".oph-p-wrap{position:absolute;left:0;top:0;pointer-events:auto;will-change:transform}" +
  ".oph-pop{position:relative;animation:oph-pop .7s cubic-bezier(.2,.8,.3,1.25) both;animation-delay:var(--d,0s)}" +
  ".oph-card{position:relative;display:block;border-radius:6px;overflow:visible;transition:transform .45s cubic-bezier(.2,.7,.2,1)}" +
  ".oph-card img.oph-main{width:100%;height:100%;object-fit:cover;border-radius:6px;filter:grayscale(var(--oph-gray)) contrast(1.02);transition:filter .5s ease;box-shadow:0 14px 28px -16px rgba(20,18,30,.5)}" +
  ".oph-inset{position:absolute;right:-28%;bottom:-22%;width:52%;aspect-ratio:1;border-radius:5px;overflow:hidden;border:3px solid var(--oph-bg);box-shadow:0 10px 20px -12px rgba(20,18,30,.5);transition:transform .45s cubic-bezier(.2,.7,.2,1)}" +
  ".oph-inset img{width:100%;height:100%;object-fit:cover}" +
  ".oph-name{position:absolute;left:0;top:calc(100% + 8px);font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:10px;line-height:1.3;white-space:nowrap;opacity:0;transform:translateY(-4px);transition:opacity .3s,transform .3s;color:var(--oph-ink)}" +
  ".oph-p-wrap:hover{z-index:5}" +
  ".oph-p-wrap:hover .oph-card,.oph-p-wrap:focus-within .oph-card{transform:translateY(-6px) rotate(-1.5deg)}" +
  ".oph-p-wrap:hover img.oph-main,.oph-p-wrap:focus-within img.oph-main{filter:none}" +
  ".oph-p-wrap:hover .oph-inset{transform:translate(6px,4px) rotate(4deg)}" +
  ".oph-p-wrap:hover .oph-name,.oph-p-wrap:focus-within .oph-name{opacity:1;transform:none}" +
  ".oph-in{animation:oph-rise .9s cubic-bezier(.2,.7,.2,1) both;animation-delay:var(--d,0s)}" +
  "@keyframes oph-rise{from{opacity:0;transform:translateY(12px);filter:blur(5px)}to{opacity:1;transform:none;filter:none}}" +
  "@keyframes oph-pop{0%{opacity:0;transform:scale(.6) translateY(10px)}100%{opacity:1;transform:none}}" +
  "@keyframes oph-label{from{opacity:0}to{opacity:.34}}" +
  "@container (max-width:640px){.oph-nav a:not(.oph-brand):not(.oph-hello){display:none}.oph-label{display:none}}" +
  "@media (prefers-reduced-motion:reduce){.oph-in,.oph-pop,.oph-label{animation:none}.oph-label{opacity:.34}.oph-card,.oph-inset,.oph-name{transition:none}}"

const P = (n: number) => IMG + "portrait-" + String(n).padStart(2, "0") + ".webp"
const S = (n: number) => IMG + "face-" + String(n).padStart(2, "0") + ".webp"

const PEOPLE: OrbitPerson[] = [
  { src: P(1), name: "Client 1", role: "Product lead", w: 312, h: 423 },
  { src: P(2), name: "Client 2", role: "Founder", w: 306, h: 423, inset: S(1) },
  { src: P(3), name: "Client 3", role: "Design director", w: 309, h: 423 },
  { src: P(4), name: "Client 4", role: "Engineer", w: 312, h: 420 },
  { src: P(5), name: "Client 5", role: "Brand lead", w: 306, h: 420, inset: S(2) },
  { src: P(6), name: "Client 6", role: "Researcher", w: 309, h: 420 },
  { src: P(7), name: "Client 7", role: "Marketing", w: 312, h: 425 },
  { src: P(8), name: "Client 8", role: "Creative lead", w: 306, h: 425, inset: S(3) },
  { src: P(9), name: "Client 9", role: "Operations", w: 309, h: 425 },
]

const LABELS = [
  "spring(.4)", "ease-out", "aria-live", "focus ring", "hover: lift", "60 fps", "reduced motion", "layout: grid",
  "drag", "scroll lerp", "tokens", "dark mode", "a11y", "type scale", "stagger 80ms", "clip-path",
  "will-change", "pointer", "keyboard", "contrast 4.5", "motion path", "<Hero/>", "container", "cqw",
]

// #region orbit
/** Base slots on the ellipse: angle (deg, 0 = right, clockwise), size (fraction of the base width), depth. */
export const SLOTS = [
  { a: -112, s: 0.9, z: 0.55 },
  { a: -70, s: 1.0, z: 0.85 },
  { a: -28, s: 0.82, z: 0.45 },
  { a: 14, s: 0.94, z: 0.7 },
  { a: 56, s: 1.06, z: 1 },
  { a: 98, s: 0.84, z: 0.5 },
  { a: 140, s: 0.98, z: 0.8 },
  { a: 182, s: 0.86, z: 0.6 },
  { a: 224, s: 1.0, z: 0.9 },
]

type Box = { x: number; y: number; w: number; h: number }

/**
 * Place one portrait: start on the ellipse at angle `deg`, then walk outward along the
 * same ray until its box (plus `pad`) clears the `avoid` rectangle. Coordinates are
 * relative to the stage centre.
 */
export function place(deg: number, rx: number, ry: number, w: number, h: number, avoid: Box, pad: number, vertical = false) {
  const t = (deg * Math.PI) / 180
  const dx = Math.cos(t), dy = Math.sin(t)
  let k = 1, x = 0, y = 0
  for (let i = 0; i < 120; i++) {
    // wide frames walk out along the ray; tall frames step straight up or down instead
    const cx = vertical ? dx * rx : dx * rx * k
    const cy = vertical ? dy * ry + Math.sign(dy || 1) * ry * (k - 1) : dy * ry * k
    x = cx - w / 2; y = cy - h / 2
    const hit = x < avoid.x + avoid.w + pad && x + w > avoid.x - pad && y < avoid.y + avoid.h + pad && y + h > avoid.y - pad
    if (!hit) return { x, y }
    k += 0.03
  }
  return { x, y }
}
// #endregion

export default function OrbitPortraitHero({
  brand = "Kedhareswer",
  links = [
    { label: "Work", href: "#work" },
    { label: "Components", href: "#components" },
    { label: "Notes", href: "#notes" },
  ],
  title = ["Interfaces for the people", "who use them every day."],
  body = "Kedhareswer designs and builds motion-first components for teams who care how a product feels in the hand, not just how it looks in a deck.",
  ctaLabel = "Start a project",
  ctaHref = "#contact",
  people = PEOPLE,
  labels = LABELS,
  background = "#d8d7dd",
  ink = "#141418",
  accent = "#6d5ef0",
  speed = 1.4,
  height = "100svh",
  className = "",
}: OrbitPortraitHeroProps) {
  const rootRef = useRef(null as HTMLElement | null)
  const copyRef = useRef(null as HTMLDivElement | null)
  const itemRefs = useRef([] as (HTMLDivElement | null)[])

  useEffect(() => {
    const root = rootRef.current, copy = copyRef.current
    if (!root || !copy) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let W = 0, H = 0, navB = 60, avoid: Box = { x: 0, y: 0, w: 0, h: 0 }
    const measure = () => {
      const r = root.getBoundingClientRect()
      const c = copy.getBoundingClientRect()
      W = r.width; H = r.height
      const nav = root.querySelector(".oph-nav")
      if (nav) navB = nav.getBoundingClientRect().bottom - r.top
      avoid = { x: c.left - r.left - W / 2, y: c.top - r.top - H / 2, w: c.width, h: c.height }
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(root)
    ro.observe(copy)

    let tx = 0, ty = 0, px = 0, py = 0, spin = 0, raf = 0, last = 0, visible = true
    const frame = (now: number) => {
      raf = 0
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      if (!reduced) spin += speed * dt
      px += (tx - px) * 0.06
      py += (ty - py) * 0.06
      const portrait = W < H
      const base = Math.max(58, Math.min(W * (portrait ? 0.2 : 0.072), H * 0.135, 130))
      const rx = W * (portrait ? 0.36 : 0.4)
      const ry = H * (portrait ? 0.4 : 0.37)
      const pad = Math.max(12, W * 0.012)
      people.forEach((p, i) => {
        const el = itemRefs.current[i]
        if (!el) return
        // tall frames keep six portraits so the two arcs stay airy
        const hide = portrait && i % 3 === 2
        el.style.display = hide ? "none" : ""
        if (hide) return
        const slot = SLOTS[i % SLOTS.length]
        const w = base * slot.s, h = (w * p.h) / p.w
        const deg = slot.a + spin
        const pos = place(deg, rx, ry, w, h, avoid, pad, portrait)
        if (portrait) pos.x = Math.max(-W / 2 + pad, Math.min(W / 2 - w - pad, pos.x))
        // keep clear of the nav pill and the frame's top and bottom edges
        pos.y = Math.max(-H / 2 + navB + pad, Math.min(H / 2 - h - pad - 14, pos.y))
        const ox = -px * 18 * slot.z, oy = -py * 12 * slot.z
        el.style.width = w + "px"
        el.style.height = h + "px"
        el.style.transform = "translate3d(" + (W / 2 + pos.x + ox).toFixed(1) + "px," + (H / 2 + pos.y + oy).toFixed(1) + "px,0)"
      })
      if (visible && (!reduced || Math.abs(tx - px) + Math.abs(ty - py) > 0.001)) raf = requestAnimationFrame(frame)
    }
    const kick = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame) } }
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
    const onResize = () => kick()
    ro.observe(document.documentElement)
    window.addEventListener("resize", onResize)
    kick()
    return () => {
      ro.disconnect()
      io.disconnect()
      window.removeEventListener("resize", onResize)
      root.removeEventListener("pointermove", move)
      root.removeEventListener("pointerleave", leave)
      cancelAnimationFrame(raf)
    }
  }, [people, speed])

  const vars = {
    height: typeof height === "number" ? height + "px" : height,
    "--oph-bg": background,
    "--oph-ink": ink,
    "--oph-accent": accent,
    "--oph-muted": "color-mix(in oklab, " + ink + " 66%, " + background + ")",
    "--oph-gray": "0.85",
  } as React.CSSProperties

  // the micro-label ring: two loose bands of labels on an ellipse just outside the copy
  const ring = labels.map((t, i) => {
    const a = (i / labels.length) * Math.PI * 2 + (i % 2) * 0.09
    const band = i % 3 === 0 ? 1.12 : 1
    const x = Math.cos(a) * 31 * band, y = Math.sin(a) * 33 * band
    const rot = (a * 180) / Math.PI + 90
    return { t, x, y, rot, d: 0.5 + (i % 8) * 0.06 }
  })

  return (
    <section ref={rootRef} className={"oph-root " + className} style={vars} aria-label={title.join(" ")}>
      <link rel="stylesheet" href={FONT_HREF} />
      <style>{CSS}</style>

      <nav className="oph-nav oph-in" style={{ ["--d" as string]: "0.05s" }}>
        <a className="oph-brand" href="#top">{brand}</a>
        {links.map((l) => (
          <a key={l.label} href={l.href}>{l.label}</a>
        ))}
        <a className="oph-hello" href={ctaHref}>Say hello</a>
      </nav>

      <div className="oph-ring" aria-hidden>
        {ring.map((r, i) => (
          <span
            key={i}
            className="oph-label"
            style={{ transform: "translate(-50%,-50%) translate(" + r.x.toFixed(2) + "cqw," + r.y.toFixed(2) + "cqh) rotate(" + r.rot.toFixed(1) + "deg)", ["--d" as string]: r.d + "s" }}
          >
            {r.t}
          </span>
        ))}
      </div>

      <div ref={copyRef} className="oph-copy">
        <h1 className="oph-h">
          {title.map((line, i) => (
            <span key={i} className="oph-in" style={{ ["--d" as string]: 0.2 + i * 0.25 + "s" }}>{line}</span>
          ))}
        </h1>
        <p className="oph-p oph-in" style={{ ["--d" as string]: "0.75s" }}>{body}</p>
        <a className="oph-cta oph-in" style={{ ["--d" as string]: "0.95s" }} href={ctaHref}>{ctaLabel} <span aria-hidden>→</span></a>
      </div>

      <div className="oph-orbit">
        {people.map((p, i) => (
          <div key={p.src} ref={(el) => { itemRefs.current[i] = el }} className="oph-p-wrap" style={{ width: 0, height: 0 }}>
            <div className="oph-pop" style={{ ["--d" as string]: 1.25 + i * 0.28 + "s", width: "100%", height: "100%" }}>
              <a className="oph-card" href={ctaHref} aria-label={p.name + (p.role ? ", " + p.role : "")} style={{ width: "100%", height: "100%" }}>
                <img className="oph-main" src={p.src} alt="" width={p.w} height={p.h} draggable={false} />
                {p.inset && (
                  <span className="oph-inset" aria-hidden>
                    <img src={p.inset} alt="" width={300} height={300} draggable={false} />
                  </span>
                )}
                <span className="oph-name">{p.name}{p.role ? " · " + p.role : ""}</span>
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
