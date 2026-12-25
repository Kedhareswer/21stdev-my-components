"use client"

import * as React from "react"

export type RedThreadCover = {
  /** A portrait photo, about 4:5. */
  image: string
  alt: string
  /** The two lines of the cover sentence. */
  line1: string
  line2: string
  /** A short caption for the bottom bar. */
  caption: string
}

export type RedThreadCoverHeroProps = {
  covers?: RedThreadCover[]
  name?: string
  role?: string
  /** Words in the menu. */
  menu?: { label: string; href: string }[]
  /** Scroll length of each change of cover, in screens. */
  chapter?: number
  /** The one colour. */
  thread?: string
  /** Show the loading line before the first cover opens. */
  preload?: boolean
  /** Height of the pinned screen: a definite CSS length, never a percentage.
   *  The piece itself is taller: one screen, plus `chapter` screens per extra cover. */
  height?: number | string
  className?: string
  style?: React.CSSProperties
}

const SITE = "https://kedhar-components.pages.dev/"
const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500&display=swap"
const COVERS: RedThreadCover[] = [
  {
    image: SITE + "red-thread-cover-hero/plate-01.webp",
    alt: "A snow ridge above dark rock",
    line1: "Interfaces worth",
    line2: "a second look.",
    caption: "Project 01, placeholder study",
  },
  {
    image: SITE + "red-thread-cover-hero/plate-02.webp",
    alt: "A summit above an icefall",
    line1: "Motion that knows",
    line2: "when to stop.",
    caption: "Project 02, placeholder study",
  },
  {
    image: SITE + "red-thread-cover-hero/plate-03.webp",
    alt: "A walker resting on a ridge above the clouds",
    line1: "Measured twice,",
    line2: "shipped once.",
    caption: "Project 03, placeholder study",
  },
  {
    image: SITE + "red-thread-cover-hero/plate-04.webp",
    alt: "Wooden boats on a lake under prayer flags",
    line1: "Open for new work,",
    line2: "wherever it is.",
    caption: "Project 04, placeholder study",
  },
]
const MENU = [
  { label: "Work", href: "#work" },
  { label: "About", href: "#about" },
  { label: "Notes", href: "#notes" },
  { label: "Contact", href: "#contact" },
]

const CSS = [
  ".rth-root{position:relative;width:100%;box-sizing:border-box;background:var(--rth-paper);color:var(--rth-ink);font-family:Geist,ui-sans-serif,system-ui,sans-serif;-webkit-font-smoothing:antialiased}",
  ".rth-root *{box-sizing:border-box}",
  ".rth-stage{position:sticky;top:0;width:100%;height:var(--rth-h);overflow:hidden;container-type:size;isolation:isolate}",
  ".rth-in{position:absolute;inset:0;--g:4cqw;--ph:64cqh;--pw:calc(var(--ph)*.8);--px:calc(57cqw - var(--pw)/2);--py:15cqh;--fs:min(11.2cqw,23cqh);--hy:calc(var(--py) + var(--ph)/2 - var(--fs)*.98);--foot:9.5cqh;--e:cubic-bezier(.7,0,.2,1);--o:cubic-bezier(.16,1,.3,1)}",
  ".rth-bar{position:absolute;left:var(--g);right:var(--g);display:flex;align-items:baseline;justify-content:space-between;gap:16px;font-size:clamp(12px,1.02cqw,15px);line-height:1.2;letter-spacing:.01em;z-index:4}",
  ".rth-top{top:calc(var(--g)*.72)}",
  ".rth-bot{bottom:calc(var(--foot)/2 - .6em)}",
  ".rth-bar>*{flex:1 1 0;min-width:0;white-space:nowrap}",
  ".rth-bar>:nth-child(2){text-align:center;color:var(--rth-mute)}",
  ".rth-bar>:last-child{text-align:right}",
  ".rth-word{appearance:none;border:0;background:none;padding:.5em 0;margin:-.5em 0;font:inherit;letter-spacing:inherit;color:inherit;cursor:pointer;text-decoration:underline transparent 1px;text-underline-offset:.3em;transition:text-decoration-color .25s}",
  ".rth-word:hover,.rth-word:focus-visible{text-decoration-color:var(--rth-red);outline:none}",
  ".rth-num{color:var(--rth-red);font-variant-numeric:tabular-nums}",
  ".rth-fade{opacity:var(--op,0)}",
  ".rth-chrome{opacity:var(--ch,0);transition:opacity .7s var(--e)}",
  /* the sentence, twice: ink on paper, and paper on the photo */
  ".rth-say{position:absolute;left:var(--g);top:var(--hy);margin:0;font-family:\"Instrument Serif\",\"Iowan Old Style\",Georgia,serif;font-weight:400;font-size:var(--fs);line-height:.98;letter-spacing:-.022em;white-space:nowrap;pointer-events:none}",
  ".rth-ln{display:block;overflow:hidden;padding:.06em .04em .16em 0;margin:-.06em 0 -.16em}",
  ".rth-ln+.rth-ln{margin-left:calc(var(--px) - var(--g) - var(--fs)*.62);font-style:italic}",
  ".rth-ln>span{display:block;transform:translateY(calc(var(--a1,118)*1%))}",
  ".rth-ln+.rth-ln>span{transform:translateY(calc(var(--a2,118)*1%))}",
  ".rth-plate{position:absolute;left:var(--px);top:var(--py);width:var(--pw);height:var(--ph);overflow:hidden;clip-path:inset(calc(var(--c,50)*1%) 0);z-index:2;background:#1b1a18}",
  ".rth-plate img{position:absolute;left:-3%;top:-3%;width:106%;height:106%;max-width:none;object-fit:cover;display:block;opacity:0}",
  ".rth-plate img[data-on]{opacity:1}",
  ".rth-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,11,10,.08),rgba(12,11,10,.34) 55%,rgba(12,11,10,.2))}",
  ".rth-over{position:absolute;left:calc(var(--px)*-1);top:calc(var(--py)*-1);width:100cqw;height:100cqh;color:var(--rth-paper)}",
  /* the thread: behind the photo at the centre, a progress rule at the foot */
  ".rth-line{position:absolute;left:var(--g);right:var(--g);top:calc(var(--py) + var(--ph)/2);height:1.5px;z-index:1;background:var(--rth-rule);transform:translateY(calc((100cqh - var(--foot) - var(--py) - var(--ph)/2)*var(--ly,0)))}",
  ".rth-line i{position:absolute;left:0;top:0;bottom:0;width:100%;background:var(--rth-red);transform-origin:0 50%;transform:scaleX(var(--f,0))}",
  ".rth-load{position:absolute;right:var(--g);top:calc(var(--py) + var(--ph)/2 + 12px);font-size:clamp(12px,1.02cqw,15px);font-variant-numeric:tabular-nums;z-index:3;opacity:var(--lo,1);transition:opacity .35s}",
  ".rth-load b{font-weight:400;color:var(--rth-red)}",
  /* the menu: the one colour, used once */
  ".rth-menu{position:absolute;top:0;right:0;bottom:0;width:max(34cqw,300px);max-width:100cqw;background:var(--rth-red);color:var(--rth-paper);z-index:6;transform:translateX(101%);visibility:hidden;transition:transform .7s var(--e),visibility 0s .7s;display:flex;flex-direction:column;justify-content:flex-end;padding:var(--g)}",
  ".rth-in[data-menu] .rth-menu{transform:translateX(0);visibility:visible;transition:transform .8s var(--o),visibility 0s}",
  ".rth-menu a{display:block;width:fit-content;font-family:\"Instrument Serif\",Georgia,serif;font-size:min(6.2cqw,11cqh);line-height:1.06;letter-spacing:-.02em;color:inherit;text-decoration:none;opacity:.62;transition:opacity .25s,transform .5s var(--o)}",
  ".rth-menu a:hover,.rth-menu a:focus-visible{opacity:1;transform:translateX(.18em);outline:none}",
  ".rth-close{position:absolute;right:var(--g);top:calc(var(--g)*.72);font-size:clamp(12px,1.02cqw,15px);line-height:1.2;letter-spacing:.01em}",
  ".rth-close:hover,.rth-close:focus-visible{text-decoration-color:currentColor}",
  "@container (max-aspect-ratio:4/5){.rth-in{--g:5.5cqw;--pw:min(74cqw,calc(50cqh*.8));--ph:calc(var(--pw)*1.25);--px:calc(100cqw - var(--g) - var(--pw));--py:13cqh;--fs:min(13.6cqw,11cqh);--hy:calc(var(--py) + var(--ph) - var(--fs)*.9);--foot:11cqh}.rth-ln+.rth-ln{margin-left:calc(var(--fs)*.9)}.rth-bar>:nth-child(2){display:none}.rth-menu{width:100cqw}.rth-menu a{font-size:min(15cqw,10cqh)}}",
  "@media (prefers-reduced-motion: reduce){.rth-root *{transition-duration:0s!important;transition-delay:0s!important}}",
].join("\n")

function useFont(href: string) {
  React.useEffect(() => {
    if (document.querySelector('link[href="' + href + '"]')) return
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = href
    document.head.append(l)
  }, [href])
}

const pad = (n: number) => String(n).padStart(2, "0")
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const out = (t: number) => 1 - Math.pow(1 - t, 4)

// #region story
/** Where everything is at scroll position `pos`, counted in covers (0 = the
 *  first cover at rest, 1 = the second). Within one change of cover: the
 *  sentence leaves upward, the thread rises to the middle, the photo shuts
 *  onto it, the photo is swapped while shut, it opens again, the thread drops
 *  and the next sentence rises. */
export function story(pos: number, count: number) {
  const last = Math.max(0, count - 1)
  const p = clamp(pos, 0, last)
  const i = Math.min(Math.floor(p), Math.max(0, last - 1))
  const u = last ? p - i : 0
  const seg = (a: number, b: number) => ease(clamp((u - a) / (b - a)))
  const first = u < 0.56
  const ly = first ? 1 - seg(0.28, 0.42) : seg(0.72, 0.86)
  const prog = (p + 1) / (last + 1)
  return {
    at: first ? i : i + 1,
    a1: first ? -118 * seg(0.1, 0.26) : 118 * (1 - seg(0.8, 0.96)),
    a2: first ? -118 * seg(0.12, 0.28) : 118 * (1 - seg(0.84, 1)),
    ly,
    c: first ? 50 * seg(0.42, 0.56) : 50 * (1 - seg(0.56, 0.72)),
    f: prog + (1 - prog) * (1 - ly),
    op: first ? 1 - seg(0.06, 0.2) : seg(0.86, 1),
  }
}
// #endregion story

export default function RedThreadCoverHero({
  covers = COVERS,
  name = "Kedhareswer",
  role = "Design engineer, selected work",
  menu = MENU,
  chapter = 1.1,
  thread = "#e3261c",
  preload = true,
  height = "100svh",
  className,
  style,
}: RedThreadCoverHeroProps) {
  useFont(FONT_HREF)
  const root = React.useRef(null as HTMLDivElement | null)
  const stage = React.useRef(null as HTMLDivElement | null)
  const inner = React.useRef(null as HTMLDivElement | null)
  const [at, setAt] = React.useState(0)
  const [open, setOpen] = React.useState(false)
  const count = Math.max(1, covers.length)
  const cover = covers[at % count]
  const h = typeof height === "number" ? height + "px" : height

  React.useEffect(() => {
    const el = inner.current
    const box = root.current
    const pin = stage.current
    if (!el || !box || !pin) return
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const put = (k: string, v: number) => el.style.setProperty(k, v.toFixed(3))
    let shown = -1
    const draw = (pos: number) => {
      const s = story(pos, count)
      put("--a1", s.a1)
      put("--a2", s.a2)
      put("--ly", s.ly)
      put("--c", s.c)
      put("--f", s.f)
      put("--op", s.op)
      if (s.at !== shown) setAt((shown = s.at))
    }
    // scroll position, in covers
    const read = () => {
      const r = box.getBoundingClientRect()
      // the story ends when the piece's foot reaches the foot of the window,
      // so the last cover is reachable when the screen is shorter than the window
      const track = r.height - Math.max(pin.offsetHeight, window.innerHeight)
      return track > 1 ? clamp(-r.top / track) * (count - 1) : 0
    }
    let x = read()
    let raf = 0
    let live = false
    const run = () => {
      const goal = calm ? Math.round(read()) : read()
      x = calm || Math.abs(goal - x) < 0.0006 ? goal : x + (goal - x) * 0.14
      draw(x)
      raf = x === goal ? 0 : requestAnimationFrame(run)
    }
    const wake = () => {
      if (live && !raf) raf = requestAnimationFrame(run)
    }
    const go = () => {
      live = true
      el.style.setProperty("--ch", "1")
      el.style.setProperty("--lo", "0")
      draw((x = calm ? Math.round(read()) : read()))
    }
    window.addEventListener("scroll", wake, { passive: true, capture: true })
    window.addEventListener("resize", wake)

    // The opening runs on time: the line draws while the photos and the
    // lettering load, the photo opens from it, the line drops, the sentence rises.
    let intro = 0
    let cap = 0
    let imgs: HTMLImageElement[] = []
    if (calm || !preload || read() > 0.02) go()
    else {
      let done = 0
      let ready = false
      const need = covers.length + 1
      const tick = () => (done += 1)
      imgs = covers.map((c) => {
        const i = new Image()
        i.onload = i.onerror = tick
        i.src = c.image
        return i
      })
      document.fonts.load('1em "Instrument Serif"').then(tick, tick)
      cap = window.setTimeout(() => (ready = true), 6000)
      const num = el.querySelector(".rth-load b")
      const rest = story(0, count)
      let k = 0
      let t = 0
      let last = performance.now()
      const step = (now: number) => {
        const dt = clamp((now - last) / 1000, 0, 0.05)
        last = now
        if (read() > 0.02) return go()
        if (k < 1) {
          const goal = ready ? 1 : Math.min(1, done / need)
          k = Math.min(goal, k + dt * (0.55 + goal * 0.6))
          put("--f", k)
          if (num) num.textContent = String(Math.round(k * 100)).padStart(3, "0")
        } else {
          t += dt
          el.style.setProperty("--lo", "0")
          el.style.setProperty("--ch", "1")
          const drop = ease(clamp((t - 0.7) / 0.62))
          put("--c", 50 * (1 - out(clamp(t / 0.9))))
          put("--ly", drop)
          put("--f", 1 + (rest.f - 1) * drop)
          put("--a1", 118 * (1 - out(clamp((t - 1.12) / 0.9))))
          put("--a2", 118 * (1 - out(clamp((t - 1.24) / 0.9))))
          put("--op", clamp((t - 1.3) / 0.5))
          if (t > 2.2) return go()
        }
        intro = requestAnimationFrame(step)
      }
      intro = requestAnimationFrame(step)
    }

    // The photo drifts a little against the pointer.
    let tx = 0
    let ty = 0
    let mx = 0
    let my = 0
    let mraf = 0
    const plate = el.querySelector(".rth-plate") as HTMLElement | null
    const drift = () => {
      mx += (tx - mx) * 0.07
      my += (ty - my) * 0.07
      plate?.style.setProperty("--mx", (mx * 2.2).toFixed(3) + "%")
      plate?.style.setProperty("--my", (my * 2.2).toFixed(3) + "%")
      mraf = Math.abs(tx - mx) + Math.abs(ty - my) > 0.002 ? requestAnimationFrame(drift) : 0
    }
    const move = (e: PointerEvent) => {
      if (calm) return
      const r = el.getBoundingClientRect()
      tx = ((e.clientX - r.left) / r.width - 0.5) * -2
      ty = ((e.clientY - r.top) / r.height - 0.5) * -2
      if (!mraf) mraf = requestAnimationFrame(drift)
    }
    el.addEventListener("pointermove", move)
    return () => {
      window.removeEventListener("scroll", wake, { capture: true })
      window.removeEventListener("resize", wake)
      el.removeEventListener("pointermove", move)
      cancelAnimationFrame(raf)
      cancelAnimationFrame(intro)
      cancelAnimationFrame(mraf)
      window.clearTimeout(cap)
      imgs.forEach((i) => (i.onload = i.onerror = null))
    }
  }, [count, covers, preload])

  // "Next" scrolls one chapter on; on the last cover it goes back to the first.
  const next = () => {
    const box = root.current
    const pin = stage.current
    if (!box || !pin || count < 2) return
    const r = box.getBoundingClientRect()
    const unit = (r.height - Math.max(pin.offsetHeight, window.innerHeight)) / (count - 1)
    const to = at >= count - 1 ? 0 : (at + 1) * unit
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.scrollBy({ top: r.top + to, behavior: calm ? "auto" : "smooth" })
  }

  const say = (hidden?: boolean) => (
    <p className="rth-say" aria-hidden={hidden || undefined}>
      <span className="rth-ln">
        <span>{cover.line1}</span>
      </span>
      <span className="rth-ln">
        <span>{cover.line2}</span>
      </span>
    </p>
  )

  return (
    <div
      ref={root}
      className={"rth-root" + (className ? " " + className : "")}
      style={
        {
          "--rth-h": h,
          height: "calc(var(--rth-h) * " + (1 + (count - 1) * chapter) + ")",
          "--rth-paper": "#eceae4",
          "--rth-ink": "#151412",
          "--rth-mute": "#77736b",
          "--rth-rule": "rgba(21,20,18,.16)",
          "--rth-red": thread,
          ...style,
        } as React.CSSProperties
      }
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false)
      }}
    >
      <style>{CSS}</style>
      <div ref={stage} className="rth-stage">
        <div ref={inner} className="rth-in" data-menu={open ? "" : undefined}>
          <div className="rth-bar rth-top rth-chrome">
            <span>{name}</span>
            <span>{role}</span>
            <span>
              <button type="button" className="rth-word" aria-expanded={open} onClick={() => setOpen(true)}>
                Menu
              </button>
            </span>
          </div>

          <h1 style={{ margin: 0, font: "inherit" }}>{say()}</h1>

          <div className="rth-plate">
            {covers.map((c, i) => (
              <img
                key={c.image}
                src={c.image}
                alt={i === at ? c.alt : ""}
                width={720}
                height={900}
                data-on={i === at ? "" : undefined}
                draggable={false}
                style={{ maxWidth: "none", transform: "translate(var(--mx,0%),var(--my,0%))" }}
              />
            ))}
            <div className="rth-shade" />
            <div className="rth-over">{say(true)}</div>
          </div>

          <div className="rth-line" aria-hidden="true">
            <i />
          </div>
          <div className="rth-load" aria-hidden="true">
            Loading <b>000</b>
          </div>

          <div className="rth-bar rth-bot rth-chrome">
            <span>
              <span className="rth-fade">
                <span className="rth-num">{pad(at + 1)}</span> / {pad(count)}
              </span>
            </span>
            <span>
              <span className="rth-fade">{cover.caption}</span>
            </span>
            <span>
              <button type="button" className="rth-word" onClick={next}>
                {at >= count - 1 && count > 1 ? "Back to start" : "Next"}
              </button>
            </span>
          </div>

          <nav className="rth-menu" aria-label="Menu" aria-hidden={!open}>
            <button type="button" className="rth-word rth-close" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>
              Close
            </button>
            {menu.map((m) => (
              <a key={m.label} href={m.href} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}>
                {m.label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </div>
  )
}
