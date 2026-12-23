"use client"

import * as React from "react"

/* Open Sentence: a one-page personal site written as a letter. The names of the projects sit inside the
   sentences, each with a tiny picture beside it. Point at a project's sentence and the lines of the paragraph
   part: the tiny picture drops out of the line and opens into the work, playing, in the gap. The page takes the
   colour of whatever is open. It opens the first one by itself and walks on until someone takes over.
   Exactly one project is open at a time and the gap has one fixed height, so nothing below ever jumps. */

export type OpenSentenceProject = {
  /** The name inside the sentence. */
  label: string
  /** The rest of its sentence, starting with a space or punctuation. */
  text: string
  /** Wide still, shown in the line and before the loop starts. About 1760 x 560. */
  image: string
  /** Optional muted loop, same framing as the still. */
  video?: string
  /** Where the name and the open picture link to. */
  href?: string
  /** Page colour while this one is open. Keep it light: the text stays dark. */
  tint?: string
  /** What stays in view when the picture is cropped, as a CSS object-position. */
  focus?: string
}

export type OpenSentenceLink = { label: string; href: string; icon?: React.ReactNode }

export type OpenSentenceTemplateProps = {
  name?: string
  /** Square portrait. Leave it out for the drawn mascot, whose eyes follow the pointer. */
  portrait?: string
  intro?: string
  projects?: OpenSentenceProject[]
  /** The paragraph after the work. */
  clients?: string
  newsletter?: string
  /** Called with the address. Reject to show the error. Without it, the form opens the visitor's mail app. */
  onSubscribe?: (email: string) => void | Promise<void>
  /** The sentence that ends in the mail link. */
  invite?: string
  inviteLabel?: string
  email?: string
  links?: OpenSentenceLink[]
  /** Open the projects one after another until someone takes over. */
  autoplay?: boolean
  /** Seconds each project stays open while autoplaying. */
  dwell?: number
  /** Stylesheet for the web font. Pass "" to use the system fallback. */
  fontHref?: string
  /** Height of the opening screen, any definite CSS length. The type scales with it. */
  height?: number | string
  className?: string
  style?: React.CSSProperties
}

const SITE = "https://kedhar-components.pages.dev/"
const MEDIA = SITE + "open-sentence-template/"
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@500&display=swap"

const GITHUB = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="currentColor"
      d="M12 1.5A10.5 10.5 0 0 0 8.68 22c.53.1.72-.23.72-.5v-1.95c-2.92.63-3.54-1.24-3.54-1.24-.48-1.21-1.17-1.54-1.17-1.54-.95-.65.08-.64.08-.64 1.05.08 1.61 1.09 1.61 1.09.94 1.6 2.46 1.14 3.06.87.1-.68.37-1.14.67-1.4-2.33-.27-4.78-1.17-4.78-5.19 0-1.15.41-2.08 1.08-2.82-.1-.26-.47-1.33.1-2.78 0 0 .88-.28 2.89 1.08a10 10 0 0 1 5.26 0c2-1.36 2.88-1.08 2.88-1.08.58 1.45.22 2.52.11 2.78.67.74 1.08 1.67 1.08 2.82 0 4.03-2.46 4.92-4.8 5.18.38.33.72.96.72 1.95v2.88c0 .28.19.61.73.5A10.5 10.5 0 0 0 12 1.5Z"
    />
  </svg>
)

const PROJECTS: OpenSentenceProject[] = [
  { label: "Project 01", text: " is a pool where every ripple moves the swimmers.", image: MEDIA + "project-01.webp", video: MEDIA + "project-01.mp4", href: SITE + "#lazy-float-pool", tint: "#b9ecef", focus: "50% 50%" },
  { label: "Project 02", text: " is a toy town where the car drives straight through my name.", image: MEDIA + "project-02.webp", video: MEDIA + "project-02.mp4", href: SITE + "#toybox-drive-world", tint: "#ffc6b8", focus: "38% 50%" },
  { label: "Project 03", text: " is a night shift above the clouds.", image: MEDIA + "project-03.webp", video: MEDIA + "project-03.mp4", href: SITE + "#cloud-ledge-hero", tint: "#c2cefa", focus: "28% 82%" },
  { label: "Project 04", text: " is a moon that keeps its rubble close.", image: MEDIA + "project-04.webp", video: MEDIA + "project-04.mp4", href: SITE + "#asteroid-belt-planet", tint: "#dbdad5", focus: "72% 50%" },
]

const LINKS: OpenSentenceLink[] = [
  { label: "GitHub", href: "https://github.com/Kedhareswer", icon: GITHUB },
  { label: "21st.dev", href: "https://21st.dev/@kedhareswer", icon: <b>21</b> },
]

const CSS =
  ".ost-root{position:relative;width:100%;container-type:inline-size;overflow-x:clip;background:#fff;color:#111214;transition:background-color 1.2s cubic-bezier(.4,0,.2,1);font-family:\"Host Grotesk\",ui-sans-serif,system-ui,-apple-system,\"Segoe UI\",sans-serif;font-weight:500;-webkit-font-smoothing:antialiased}" +
  ".ost-root *{box-sizing:border-box}" +
  ".ost-page{--ost-f:clamp(24px,min(2.9cqw,calc(var(--ost-h)*.0435)),56px);--ost-pic:clamp(190px,min(28cqw,calc(var(--ost-h)*.41)),540px);--ost-over:.42em;--ost-under:.27em;min-height:var(--ost-h);padding:clamp(36px,calc(var(--ost-h)*.062),80px) clamp(24px,5.6cqw,108px) clamp(28px,calc(var(--ost-h)*.05),56px);font-size:var(--ost-f);line-height:1.34;letter-spacing:-.022em}" +
  ".ost-page p,.ost-page h1{margin:0;font:inherit;letter-spacing:inherit}" +
  ".ost-face{display:block;width:2.1em;height:2.1em;margin:0 0 .62em;max-width:none}" +
  "img.ost-face{border-radius:50%;object-fit:cover}" +
  ".ost-w{display:inline-block;white-space:nowrap}" +
  ".ost-work{position:relative;margin-top:.8em!important;padding-bottom:calc(var(--ost-pic) + var(--ost-over) + var(--ost-under))}" +
  ".ost-work .ost-w{position:relative;z-index:1}" +
  ".ost-work [data-p]{cursor:default}" +
  ".ost-link{color:inherit;text-decoration:none;border-radius:.16em}" +
  ".ost-name{background:linear-gradient(currentColor,currentColor) 0 94%/100% .055em no-repeat;transition:background-size .45s cubic-bezier(.4,0,.2,1)}" +
  ".ost-link:focus-visible,.ost-mail:focus-visible,.ost-send:focus-visible,.ost-foot a:focus-visible{outline:.07em solid currentColor;outline-offset:.06em}" +
  ".ost-slot{position:relative;display:inline-block;overflow:hidden;width:1.42em;height:.8em;margin-right:.24em;border-radius:.2em;vertical-align:-.075em;background:rgba(17,18,20,.16)}" +
  ".ost-slot img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;will-change:transform}" +
  ".ost-slot i{position:absolute;inset:0;background:#111214;transform:scaleX(0);transform-origin:0 50%}" +
  ".ost-slot[data-count] i{animation:ost-count var(--ost-dwell) linear both}" +
  "@keyframes ost-count{to{transform:scaleX(1)}}" +
  ".ost-pic{position:absolute;left:0;top:0;width:100%;height:var(--ost-pic);display:block;visibility:hidden;will-change:transform,clip-path;background:#111214}" +
  ".ost-pic img,.ost-pic video{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover}" +
  ".ost-p{margin-top:.8em!important}" +
  ".ost-news{margin-top:2.2em}" +
  ".ost-field{display:flex;align-items:baseline;gap:.12em .5em;flex-wrap:wrap}" +
  ".ost-in{display:inline-grid;max-width:100%;border-bottom:.055em solid rgba(17,18,20,.4);transition:border-color .3s}" +
  ".ost-in:focus-within{border-color:#111214}" +
  ".ost-in span,.ost-in input{grid-area:1/1;font:inherit;letter-spacing:inherit;line-height:1.34;padding:0;min-width:0}" +
  ".ost-in span{visibility:hidden;white-space:pre;overflow:hidden;min-width:7.6em}" +
  ".ost-in input{width:100%;border:0;border-radius:0;background:none;color:inherit;outline:0;appearance:none}" +
  ".ost-in input::placeholder{color:#111214;opacity:.6}" +
  ".ost-send{font:inherit;letter-spacing:inherit;padding:0;border:0;background:linear-gradient(currentColor,currentColor) 0 94%/100% .055em no-repeat;color:inherit;cursor:pointer;transition:opacity .3s}" +
  ".ost-send:disabled{opacity:.6;cursor:wait}" +
  ".ost-say{min-height:1.34em}" +
  ".ost-say[data-bad]{color:#a3180c}" +
  ".ost-last{margin-top:.86em!important}" +
  ".ost-mail{display:inline-block;color:#fff;background:#111214;text-decoration:none;border-radius:.3em;padding:.02em .36em .08em;transition:background-color .3s}" +
  ".ost-icon{position:relative;display:inline-block;overflow:hidden;width:.8em;height:.8em;margin-right:.22em;vertical-align:-.075em;border-radius:.2em;background:#111214;color:#fff}" +
  ".ost-icon>*{position:absolute;inset:0;margin:auto}" +
  ".ost-icon svg{width:.58em;height:.58em;display:block;max-width:none}" +
  ".ost-icon b{display:grid;place-items:center;font-size:.44em;line-height:1;font-weight:500;letter-spacing:-.03em}" +
  ".ost-foot{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.4em 1.6em;margin-top:clamp(56px,calc(var(--ost-h)*.14),150px);font-size:16px;line-height:1.5;letter-spacing:-.005em}" +
  ".ost-foot a{color:inherit;text-decoration:none;border-radius:2px;background:linear-gradient(currentColor,currentColor) 0 100%/0 1px no-repeat;transition:background-size .4s cubic-bezier(.4,0,.2,1)}" +
  "@media (hover:hover){.ost-link:hover .ost-name{background-size:100% .11em}.ost-send:not(:disabled):hover{opacity:.62}.ost-mail:hover{background:#3a3c42}.ost-foot a:hover{background-size:100% 1px}}" +
  ".ost-root[data-pre] .ost-rise{opacity:0}" +
  ".ost-root[data-go] .ost-rise{animation:ost-rise .9s cubic-bezier(.22,.7,.2,1) both;animation-delay:var(--ost-d,0s)}" +
  "@keyframes ost-rise{from{opacity:0;translate:0 .35em}to{opacity:1;translate:0 0}}" +
  ".ost-lid{animation:ost-blink 5.4s linear infinite;transform-box:fill-box;transform-origin:50% 50%}" +
  "@keyframes ost-blink{0%,95.5%,100%{transform:scaleY(1)}97.5%{transform:scaleY(.08)}}" +
  "@media (prefers-reduced-motion:reduce){.ost-root,.ost-root *{animation:none!important;transition:none!important}}"

const useIso = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

// #region motion
/* Pure helpers, lifted out and run by tests/open-sentence-template.test.mjs. */
type Spring = { x: number; v: number; to: number }

/** One exact step of a critically damped spring: eases in and out, never overshoots, can be retargeted. */
export function step(s: Spring, dt: number, w: number): void {
  const d = s.x - s.to
  const k = s.v + w * d
  const e = Math.exp(-w * dt)
  s.x = s.to + (d + k * dt) * e
  s.v = (s.v - w * k * dt) * e
}

/** Groups word tops into lines. Returns the line index of every word. */
export function linesOf(tops: number[], tolerance: number): number[] {
  let line = -1
  let at = -Infinity
  return tops.map((t) => {
    if (t - at > tolerance) {
      line++
      at = t
    }
    return line
  })
}

/** Horizontal extent of every picture sharing one gap: each opens from its slot towards the full width, and
    neighbours split the width by how open they are, a fixed space apart, so two never overlap. */
export function shareGap(slots: [number, number][], open: number[], W: number, space: number): [number, number][] {
  const total = open.reduce((a, b) => a + b, 0) || 1
  let from = 0
  return slots.map(([a, b], i) => {
    const o = open[i]
    const to = from + ((W + space) * o) / total
    const l = Math.max(from, a * (1 - o))
    const r = Math.min(to - space, b + (W - b) * o)
    from = to
    return [l, Math.max(l, r)]
  })
}
// #endregion

const words = (text: string, extra?: Record<string, unknown>) =>
  text
    .trim()
    .split(/\s+/)
    .map((w, i) => (
      <React.Fragment key={i}>
        {i > 0 && " "}
        <span className="ost-w ost-rise" {...extra}>
          {w}
        </span>
      </React.Fragment>
    ))

function Mascot({ eyes }: { eyes: React.Ref<SVGGElement> }) {
  const ink = "#111f1c"
  const mint = "#7fc4ad"
  const eye = (x: number, fill: string) => (
    <g className="ost-lid">
      <circle cx={x} cy={32} r={14} fill={fill} stroke={ink} strokeWidth={5.4} />
    </g>
  )
  return (
    <svg className="ost-face ost-rise" viewBox="-107 -114 214 218" role="img" aria-label="Kedhareswer's mascot, a face in a cat-eared helmet">
      <g strokeLinejoin="round" strokeLinecap="round">
        <circle r={100} fill={ink} />
        <ellipse cx={12} cy={22} rx={62} ry={56} fill="#fff" />
        <path fill={ink} d="M-56 -46 L-56 24 L-54 28 L-35 10 L-16 38 L3 4 L22 32 L40 4 L59 32 L78 4 L82 -48Z" />
        <ellipse cx={12} cy={22} rx={62} ry={56} fill="none" stroke={ink} strokeWidth={6} />
        {eye(-8, "#fff")}
        {eye(39, mint)}
        <g ref={eyes}>
          <g className="ost-lid">
            <circle cx={-8} cy={32} r={7} fill={ink} />
            <circle cx={-5.6} cy={29.6} r={2.4} fill="#fff" />
          </g>
          <g className="ost-lid">
            <circle cx={39} cy={32} r={7} fill={ink} />
            <circle cx={41.4} cy={29.6} r={2.4} fill="#fff" />
          </g>
        </g>
        <ellipse cx={16} cy={58} rx={5} ry={7} fill="none" stroke={ink} strokeWidth={5.4} />
        <path
          fill={mint}
          stroke={ink}
          strokeWidth={6}
          d="M-84 -4Q-92 -50 -62 -70L-56 -110L-28 -88Q4 -97 34 -86L70 -104L72 -62Q95 -36 88 -8Q20 -34 -84 -4Z"
        />
        <path fill="none" stroke={ink} strokeWidth={6} d="M-50 -95L-42 -80M62 -90L58 -74" />
        <ellipse cx={-86} cy={16} rx={17} ry={25} fill={mint} stroke={ink} strokeWidth={6} />
        <ellipse cx={-84} cy={16} rx={8} ry={13} fill="none" stroke={ink} strokeWidth={6} />
      </g>
    </svg>
  )
}

function Newsletter({ text, email, onSubscribe }: { text: string; email: string; onSubscribe?: OpenSentenceTemplateProps["onSubscribe"] }) {
  const id = React.useId()
  const input = React.useRef(null as HTMLInputElement | null)
  const [value, setValue] = React.useState("")
  const [state, setState] = React.useState("idle" as "idle" | "busy" | "done" | "bad")
  const [say, setSay] = React.useState("")

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const to = value.trim()
    if (!to || !input.current?.checkValidity()) {
      setState("bad")
      setSay("Please check the address.")
      input.current?.focus()
      return
    }
    if (!onSubscribe) {
      window.location.href = `mailto:${email}?subject=${encodeURIComponent("Tell me when a new piece is out")}&body=${encodeURIComponent("Please write to " + to + ".")}`
      setState("idle")
      setSay("Your mail app has the note ready to send.")
      return
    }
    setState("busy")
    setSay("")
    try {
      await onSubscribe(to)
      setState("done")
      setSay("Thank you. The next one comes to you.")
    } catch {
      setState("bad")
      setSay("That didn’t go through. Please try again.")
    }
  }

  return (
    <form className="ost-news ost-rise" noValidate onSubmit={submit}>
      <p>
        <label htmlFor={id}>{text}</label>
      </p>
      {state !== "done" && (
        <div className="ost-field">
          <span className="ost-in">
            <span aria-hidden="true">{value || " "}</span>
            <input
              ref={input}
              id={id}
              type="email"
              name="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              size={1}
              placeholder="your@email.com"
              value={value}
              aria-invalid={state === "bad"}
              aria-describedby={id + "-say"}
              onChange={(e) => {
                setValue(e.target.value)
                if (state === "bad") setState("idle")
                setSay("")
              }}
            />
          </span>
          <button className="ost-send" type="submit" disabled={state === "busy"}>
            {state === "busy" ? "Sending" : "Send"}
          </button>
        </div>
      )}
      <p className="ost-say" id={id + "-say"} role="status" data-bad={state === "bad" ? "" : undefined}>
        {say}
      </p>
    </form>
  )
}

export default function OpenSentenceTemplate({
  name = "Kedhareswer Naidu",
  portrait,
  intro = "I’m Kedhareswer, a design engineer. I draw interfaces, then write the code that makes them move.",
  projects = PROJECTS,
  clients = "Some of my work is for Client 1, Client 2 and Client 3. The rest I give away, code and all.",
  newsletter = "Leave your email and I’ll write to you when the next piece is out.",
  onSubscribe,
  invite = "If you have a screen that should feel better under someone’s hand,",
  inviteLabel = "write to me",
  email = "kedhareswer.12110626@gmail.com",
  links = LINKS,
  autoplay = true,
  dwell = 5.5,
  fontHref = FONT_HREF,
  height = "100svh",
  className,
  style,
}: OpenSentenceTemplateProps) {
  const root = React.useRef(null as HTMLDivElement | null)
  const work = React.useRef(null as HTMLParagraphElement | null)
  const eyes = React.useRef(null as SVGGElement | null)
  const [active, setActive] = React.useState(-1)
  const [auto, setAuto] = React.useState(autoplay)
  const go = React.useRef((_: number, _user?: boolean) => {})
  const count = projects.length
  // an inline array is new on every render: only new content may start the page over
  const content = JSON.stringify(projects.map((x) => [x.label, x.text, x.image, x.video]))

  /* ---- the parting lines ---- */
  useIso(() => {
    const el = root.current
    const p = work.current
    if (!el || !p) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)")
    const ws = Array.from(p.querySelectorAll(".ost-w")) as HTMLElement[]
    const chips = Array.from(p.querySelectorAll(".ost-chip")) as HTMLElement[]
    const slots = Array.from(p.querySelectorAll(".ost-slot")) as HTMLElement[]
    const pics = Array.from(p.querySelectorAll(".ost-pic")) as HTMLElement[]
    const vids = pics.map((x) => x.querySelector("video"))

    let W = 0
    let gap = 0
    let over = 0
    let under = 0
    let radius = 0
    let lineOf: number[] = []
    let bottoms: number[] = []
    let chipLine: number[] = []
    let slotX: [number, number][] = []
    let off: Spring[] = []
    const open: Spring[] = pics.map(() => ({ x: 0, v: 0, to: 0 }))
    let cur = -1
    let seen = true
    let raf = 0
    let last = 0
    let dead = false

    const aim = () => {
      off.forEach((s, l) => (s.to = cur >= 0 && l > chipLine[cur] ? gap : 0))
      open.forEach((s, i) => (s.to = i === cur ? 1 : 0))
    }
    const snap = () => {
      for (const s of [...off, ...open]) {
        s.x = s.to
        s.v = 0
      }
    }

    const draw = () => {
      ws.forEach((w, i) => {
        const y = off[lineOf[i]].x
        w.style.transform = y > 0.01 ? `translateY(${y.toFixed(2)}px)` : ""
      })
      const by: Record<number, number[]> = {}
      chipLine.forEach((l, i) => (by[l] = by[l] || []).push(i))
      for (const key in by) {
        const l = +key
        const ids = by[l]
        const h = Math.max(0, off[l + 1].x - off[l].x - over - under)
        const xs = shareGap(ids.map((i) => slotX[i]), ids.map((i) => open[i].x), W, under)
        ids.forEach((i, n) => {
          const [a, b] = xs[n]
          const on = h > 0.5 && b - a > 0.5 && open[i].x > 0.002
          const pic = pics[i]
          pic.style.visibility = on ? "visible" : "hidden"
          if (on) {
            pic.style.transform = `translateY(${(bottoms[l] + off[l].x + over).toFixed(2)}px)`
            const r = Math.min(radius, h / 2, (b - a) / 2)
            const full = h >= gap - over - under - 0.3 && a < 0.3 && b > W - 0.3
            pic.style.clipPath = full
              ? `inset(0 round ${radius}px)`
              : `inset(0 ${(W - b).toFixed(2)}px ${Math.max(0, gap - over - under - h).toFixed(2)}px ${a.toFixed(2)}px round ${r.toFixed(2)}px)`
          }
        })
      }
      // the still leaves its slot downwards as the picture arrives below it
      slots.forEach((s, i) => {
        const img = s.firstElementChild as HTMLElement
        img.style.transform = `translateY(${(Math.min(1, open[i].x * 2.4) * 104).toFixed(1)}%)`
      })
      vids.forEach((v, i) => {
        if (!v) return
        if (seen && !still.matches && open[i].to === 1) {
          if (v.paused) v.play().catch(() => {})
        } else if (!v.paused && (!seen || open[i].x < 0.02)) {
          v.pause()
        }
      })
    }

    const tick = (t: number) => {
      raf = 0
      if (dead) return
      const dt = Math.min(0.034, last ? (t - last) / 1000 : 0.016)
      last = t
      let moving = false
      off.forEach((s) => {
        step(s, dt, 6.2)
        if (Math.abs(s.x - s.to) > 0.05 || Math.abs(s.v) > 0.5) moving = true
        else [s.x, s.v] = [s.to, 0]
      })
      open.forEach((s) => {
        step(s, dt, 6.2)
        if (Math.abs(s.x - s.to) > 0.0005 || Math.abs(s.v) > 0.005) moving = true
        else [s.x, s.v] = [s.to, 0]
      })
      draw()
      if (moving) raf = requestAnimationFrame(tick)
      else last = 0
    }
    const run = () => {
      if (still.matches) {
        snap()
        draw()
      } else if (!raf) raf = requestAnimationFrame(tick)
    }

    const measure = () => {
      const f = parseFloat(getComputedStyle(p).fontSize)
      W = p.clientWidth
      over = f * 0.42
      under = f * 0.27
      radius = Math.min(22, f * 0.42)
      gap = (pics[0]?.offsetHeight || 0) + over + under
      // offsetTop ignores the transforms, so this is the paragraph at rest however far apart it is now
      const next = linesOf(ws.map((w) => w.offsetTop), f * 0.6)
      const n = (next[next.length - 1] ?? 0) + 1
      lineOf = next
      bottoms = Array.from({ length: n }, () => 0)
      ws.forEach((w, i) => (bottoms[next[i]] = Math.max(bottoms[next[i]], w.offsetTop + w.offsetHeight)))
      chipLine = chips.map((c) => next[ws.indexOf(c)])
      const x0 = p.getBoundingClientRect().left
      slotX = slots.map((s) => {
        const r = s.getBoundingClientRect()
        return [r.left - x0, r.right - x0]
      })
      // one more than the lines: the space reserved under the last one, which always ends the gap
      off = Array.from({ length: n + 1 }, () => ({ x: 0, v: 0, to: 0 }))
      aim()
      snap()
      draw()
    }

    let ready = false
    let queued = 0
    go.current = (i, user) => {
      if (user) setAuto(false)
      // while the copy is still arriving, remember the request instead of opening into nothing
      if (!ready) {
        if (i >= 0 && i < count) queued = i
        return
      }
      if (i === cur || i < 0 || i >= count) return
      cur = i
      const v = vids[i]
      if (v && !still.matches) {
        if (open[i].x < 0.02 && v.readyState > 0) v.currentTime = 0
        const after = vids[(i + 1) % count]
        if (after && after.preload !== "auto") after.preload = "auto"
      }
      aim()
      setActive(i)
      run()
    }

    // rise the opening copy line by line, once
    const rise = Array.from(el.querySelectorAll(".ost-rise")) as HTMLElement[]
    let begun = false
    const begin = () => {
      if (begun || dead) return
      begun = true
      measure()
      const base = rise.length ? rise[0].getBoundingClientRect().top : 0
      const f = parseFloat(getComputedStyle(p).fontSize)
      rise.forEach((r) => {
        const y = r.getBoundingClientRect().top - base
        r.style.setProperty("--ost-d", Math.min(1.1, (y / f) * 0.075).toFixed(2) + "s")
      })
      el.removeAttribute("data-pre")
      if (!still.matches) el.setAttribute("data-go", "")
      const start = () => {
        ready = true
        go.current(queued)
      }
      if (still.matches) start()
      else first = window.setTimeout(start, 1700)
    }
    let first = 0
    if (!still.matches) el.setAttribute("data-pre", "")
    const late = window.setTimeout(begin, 1400)
    const face = () => (document.fonts ? document.fonts.load("500 40px \"Host Grotesk\"").then(() => document.fonts.ready) : Promise.resolve())
    const link = el.querySelector("link")
    if (link && !link.sheet) {
      link.onload = () => face().then(begin, begin)
      link.onerror = begin
    } else face().then(begin, begin)

    measure()
    const ro = new ResizeObserver(() => begun && measure())
    ro.observe(p)
    // a font that lands late moves words between lines without changing the height of the paragraph
    ws.forEach((w) => ro.observe(w))
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (off.length) draw()
    })
    io.observe(p)

    return () => {
      dead = true
      cancelAnimationFrame(raf)
      clearTimeout(late)
      clearTimeout(first)
      ro.disconnect()
      io.disconnect()
    }
  }, [count, content])

  /* ---- autoplay: a clock per project, held while the paragraph is off screen or the tab is hidden ---- */
  React.useEffect(() => {
    const p = work.current
    if (!auto || active < 0 || count < 2 || !p || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let left = dwell * 1000
    let at = performance.now()
    let on = false
    let shown = false
    const slot = p.querySelectorAll(".ost-slot")[active] as HTMLElement
    const id = window.setInterval(() => {
      const now = performance.now()
      if (on) left -= now - at
      at = now
      if (left <= 0) go.current((active + 1) % count)
    }, 100)
    const sync = () => {
      on = shown && !document.hidden
      at = performance.now()
      const bar = slot.querySelector("i")
      if (bar) bar.style.animationPlayState = on ? "running" : "paused"
    }
    const io = new IntersectionObserver(([e]) => {
      shown = e.isIntersecting
      sync()
    })
    io.observe(p)
    document.addEventListener("visibilitychange", sync)
    return () => {
      clearInterval(id)
      io.disconnect()
      document.removeEventListener("visibilitychange", sync)
    }
  }, [auto, active, count, dwell])

  /* ---- a mouse opens the sentence it reads. Only real movement counts: a line sliding under a resting
          pointer must not open anything. ---- */
  React.useEffect(() => {
    const el = root.current
    const p = work.current
    if (!el || !p) return
    let x = -1
    let y = -1
    let want = -1
    let timer = 0
    let raf = 0
    const look = () => {
      raf = 0
      const g = eyes.current
      const box = g?.ownerSVGElement?.getBoundingClientRect()
      if (!g || !box) return
      const dx = x - (box.left + box.width * 0.56)
      const dy = y - (box.top + box.height * 0.64)
      const d = Math.hypot(dx, dy) || 1
      const m = Math.min(1, d / 160) * 5.5
      g.style.transform = `translate(${((dx / d) * m).toFixed(2)}px,${((dy / d) * m).toFixed(2)}px)`
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || (e.clientX === x && e.clientY === y)) return
      x = e.clientX
      y = e.clientY
      if (!raf) raf = requestAnimationFrame(look)
      const hit = (e.target as Element).closest?.("[data-p]")
      const i = hit && p.contains(hit) ? +(hit.getAttribute("data-p") || -1) : -1
      if (i === want) return
      want = i
      clearTimeout(timer)
      if (i >= 0) timer = window.setTimeout(() => go.current(i, true), 110)
    }
    const key = (e: KeyboardEvent) => e.key === "Escape" && setAuto(false)
    el.addEventListener("pointermove", move)
    el.addEventListener("keydown", key)
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(raf)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("keydown", key)
    }
  }, [])

  const tap = (i: number) => (e: React.MouseEvent) => {
    // the first tap opens the project, the next one follows its link
    if (i !== active) {
      e.preventDefault()
      go.current(i, true)
    }
  }

  const h = typeof height === "number" ? height + "px" : height
  return (
    <div
      ref={root}
      className={"ost-root" + (className ? " " + className : "")}
      style={{ ["--ost-h" as string]: h, ["--ost-dwell" as string]: dwell + "s", ...style, backgroundColor: projects[active]?.tint ?? "#fff" }}
    >
      <style>{CSS}</style>
      {fontHref && <link rel="stylesheet" href={fontHref} />}
      <main className="ost-page">
        {portrait ? <img className="ost-face ost-rise" src={portrait} alt={"Portrait of " + name} width={96} height={96} /> : <Mascot eyes={eyes} />}
        <h1>{words(intro)}</h1>

        <p className="ost-work" ref={work}>
          {projects.map((pr, i) => {
            const rest = pr.text.split(/(\s+)/).filter(Boolean)
            const glued = /^\s/.test(pr.text) ? "" : rest.shift()
            const label = (
              <>
                <span className="ost-slot" data-count={auto && count > 1 && active === i ? "" : undefined}>
                  <img src={pr.image} alt="" width={62} height={35} draggable={false} style={{ objectPosition: pr.focus }} />
                  <i />
                </span>
                <span className="ost-name">{pr.label}</span>
              </>
            )
            return (
              <React.Fragment key={i}>
                <span className="ost-w ost-chip ost-rise" data-p={i}>
                  <a
                    className="ost-link"
                    href={pr.href || "#"}
                    target={pr.href ? "_blank" : undefined}
                    rel="noopener"
                    onClick={pr.href ? tap(i) : (e) => (e.preventDefault(), go.current(i, true))}
                    onFocus={(e) => e.currentTarget.matches(":focus-visible") && go.current(i, true)}
                  >
                    {label}
                  </a>
                  {glued}
                </span>{" "}
                {words(rest.join(""), { "data-p": i })}{" "}
              </React.Fragment>
            )
          })}
          {projects.map((pr, i) => (
            <a key={"pic" + i} className="ost-pic" href={pr.href} target="_blank" rel="noopener" tabIndex={-1} aria-hidden="true">
              <img src={pr.image} alt="" width={1760} height={560} draggable={false} style={{ objectPosition: pr.focus }} />
              {pr.video && (
                <video src={pr.video} muted loop playsInline preload={i === 0 ? "auto" : "none"} width={1760} height={560} style={{ objectPosition: pr.focus }} />
              )}
            </a>
          ))}
        </p>

        <p className="ost-p ost-rise">{clients}</p>

        <Newsletter text={newsletter} email={email} onSubscribe={onSubscribe} />

        <p className="ost-last ost-rise">
          {invite}{" "}
          <span className="ost-w">
            <a className="ost-mail" href={"mailto:" + email}>
              {inviteLabel}
            </a>
            .
          </span>
        </p>
        <p className="ost-p ost-rise">
          You can also find me on{" "}
          {links.map((l, i) => (
            <React.Fragment key={l.label}>
              <span className="ost-w">
                <a className="ost-link" href={l.href} target="_blank" rel="noopener me">
                  {l.icon && (
                    <span className="ost-icon" aria-hidden="true">
                      {l.icon}
                    </span>
                  )}
                  <span className="ost-name">{l.label}</span>
                </a>
                {i === links.length - 1 ? "." : i < links.length - 2 ? "," : ""}
              </span>
              {i === links.length - 2 ? " and " : " "}
            </React.Fragment>
          ))}
        </p>

        <footer className="ost-foot ost-rise">
          <span>© {new Date().getFullYear()} {name}</span>
          <a href={"mailto:" + email}>{email}</a>
        </footer>
      </main>
    </div>
  )
}
