"use client"

import * as React from "react"

// #region reveal
// The wordmark is drawn, not typeset: every letter is one stroked path in a
// 100-unit cap box with a 15-unit stem, so it needs no font and scales cleanly.
export const WORD = "KEDHAR"
export const STEM = 15
export const GAP = 15

export type Glyph = { ch: string; w: number; d: string }

export const GLYPHS: Glyph[] = [
  { ch: "K", w: 81, d: "M7.5 -10V110M80 -10L26 50L80 110" },
  { ch: "E", w: 84, d: "M7.5 50H76.5A34.5 42.5 0 0 0 7.5 50A34.5 42.5 0 0 0 66.4 80.05" },
  { ch: "D", w: 80, d: "M7.5 7.5H38A34.5 42.5 0 0 1 38 92.5H7.5Z" },
  { ch: "H", w: 78, d: "M7.5 -10V110M70.5 -10V110M7.5 50H70.5" },
  { ch: "A", w: 82, d: "M7.5 110V41A33.5 33.5 0 0 1 74.5 41V110M7.5 66H74.5" },
  { ch: "R", w: 80, d: "M7.5 110V7.5H46A25 25 0 0 1 46 57.5H7.5M38 55L71.5 110" },
]
// the mark that carries the name out: K's two arms, mirrored
export const CHEVRON = { w: 65.2, d: "M1.1 -10L55.1 50L1.1 110" }

export function layout() {
  const xs: number[] = []
  let x = 0
  for (const g of GLYPHS) {
    xs.push(x)
    x += g.w + GAP
  }
  return { xs, closed: xs[1], open: x, total: x + CHEVRON.w }
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
export const smooth = (t: number) => t * t * (3 - 2 * t)

// reveal: 0 = the panel is still fully covered, 1 = fully uncovered.
// The name stays a monogram for the first third, then opens with the scroll.
export const OPEN_FROM = 0.3
export const OPEN_TO = 0.92
export const openAmount = (reveal: number) => smooth(clamp((reveal - OPEN_FROM) / (OPEN_TO - OPEN_FROM), 0, 1))

// frame-rate independent easing of the scroll value
export const damp = (cur: number, target: number, dt: number, lambda: number) =>
  target + (cur - target) * Math.exp(-lambda * Math.min(dt, 0.1))

export const chevronX = (open: number) => {
  const L = layout()
  return L.closed + (L.open - L.closed) * open
}
// letters are uncovered up to just behind the chevron
export const wipeWidth = (open: number) => chevronX(open) - GAP / 2

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
// #endregion

export type FooterLink = { label: string; href: string; note?: string }
export type FooterColumn = { title: string; links: FooterLink[] }

const DEFAULT_COLUMNS: FooterColumn[] = [
  {
    title: "Work",
    links: [
      { label: "Project 01", href: "#" },
      { label: "Project 02", href: "#" },
      { label: "Project 03", href: "#" },
    ],
  },
  {
    title: "Clients",
    links: [
      { label: "Client 1", href: "#" },
      { label: "Client 2", href: "#" },
      { label: "Client 3", href: "#" },
    ],
  },
  {
    title: "Follow",
    links: [
      { label: "21st.dev", href: "#" },
      { label: "GitHub", href: "#" },
      { label: "LinkedIn", href: "#" },
    ],
  },
]

export interface StickyRevealFooterProps {
  /** Two short lines at the top of the reveal panel. */
  tagline?: [string, string]
  /** Link columns on the upper panel. */
  columns?: FooterColumn[]
  /** Address shown under "Get in touch" and used for its mailto link. */
  email?: string
  /** Line above the newsletter field. */
  newsletterNote?: string
  /** Called with the address once the field validates. */
  onSubscribe?: (email: string) => void
  /** Left side of the last row. */
  copyright?: string
  /** Minimum height of the reveal panel (number = px, or any CSS length). */
  revealHeight?: number | string
  className?: string
}

const CSS =
  ".wr-root{--wr-bone:#efefe8;--wr-ink:#121113;--wr-soft:#5d5c58;--wr-lav:#bea5ff;--wr-violet:#5a34d4;--wr-rule:#cfcec4;" +
  "position:relative;container-type:inline-size;color:var(--wr-ink);background:var(--wr-lav);" +
  "font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;line-height:1.35;text-align:left}" +
  ".wr-root *,.wr-root *::before,.wr-root *::after{box-sizing:border-box}" +
  ".wr-top{position:relative;z-index:2;background:var(--wr-bone);padding:clamp(28px,2.7cqw,52px) var(--wr-g) clamp(14px,1.3cqw,24px)}" +
  ".wr-root{--wr-g:clamp(16px,1.9cqw,40px)}" +
  ".wr-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--wr-g);row-gap:32px}" +
  ".wr-col{grid-column:span 2;min-width:0}" +
  ".wr-touch{grid-column:span 3}" +
  ".wr-news{grid-column:span 3}" +
  ".wr-h{margin:0 0 clamp(10px,0.9cqw,16px);font-size:clamp(10px,0.8cqw,13px);font-weight:700;letter-spacing:.06em;text-transform:uppercase}" +
  ".wr-list{list-style:none;margin:0;padding:0;display:grid;gap:clamp(7px,0.6cqw,11px)}" +
  ".wr-root a,.wr-top-btn{color:inherit;text-decoration:none;font:inherit;background:none;border:0;padding:0;cursor:pointer;" +
  "text-underline-offset:.2em;transition:color .15s ease}" +
  ".wr-top{font-size:clamp(13px,1cqw,17px)}" +
  ".wr-root a:hover,.wr-top-btn:hover{color:var(--wr-violet);text-decoration:underline}" +
  ".wr-root a:focus-visible,.wr-top-btn:focus-visible,.wr-submit:focus-visible{outline:2px solid var(--wr-violet);outline-offset:3px;border-radius:2px}" +
  ".wr-note{display:block;font-size:.8em;color:var(--wr-soft)}" +
  ".wr-p{margin:0;max-width:34ch;color:var(--wr-ink)}" +
  ".wr-mail{overflow-wrap:anywhere}" +
  ".wr-form{margin-top:clamp(18px,1.8cqw,30px)}" +
  ".wr-field{display:flex;align-items:baseline;gap:14px;border-bottom:1px solid var(--wr-ink);padding-bottom:8px}" +
  ".wr-field label{flex:none;font-weight:500}" +
  ".wr-input{flex:1;min-width:0;border:0;background:transparent;color:var(--wr-ink);font:inherit;padding:0;outline:none;border-radius:0}" +
  ".wr-input::placeholder{color:#8f8e88;opacity:1}" +
  ".wr-field:focus-within{border-bottom-color:var(--wr-violet);box-shadow:0 1px 0 var(--wr-violet)}" +
  ".wr-field[data-bad='true']{border-bottom-color:#b3261e}" +
  ".wr-row2{display:flex;align-items:center;gap:14px;margin-top:clamp(14px,1.3cqw,22px);min-height:36px}" +
  ".wr-submit{flex:none;border:0;border-radius:2px;background:var(--wr-lav);color:var(--wr-ink);font:inherit;font-size:.9em;font-weight:500;" +
  "padding:9px 16px;cursor:pointer;transition:background-color .15s ease,color .15s ease,transform .12s ease}" +
  ".wr-submit:hover{background:var(--wr-violet);color:#fff}" +
  ".wr-submit:active{transform:scale(.97)}" +
  ".wr-msg{margin:0;font-size:.85em;color:var(--wr-soft)}" +
  ".wr-msg[data-bad='true']{color:#b3261e}" +
  ".wr-legal{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:10px 28px;" +
  "margin-top:clamp(44px,8.6cqw,170px);font-size:clamp(11px,0.85cqw,14px)}" +
  ".wr-legal ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px 28px}" +
  ".wr-base{position:sticky;bottom:0;z-index:1;display:flex;flex-direction:column;justify-content:space-between;gap:clamp(20px,3cqw,60px);" +
  "background:var(--wr-lav);color:var(--wr-violet);padding:clamp(12px,1.5cqw,30px) var(--wr-g) var(--wr-g);overflow:hidden}" +
  ".wr-tag{margin:0;font-size:clamp(24px,4.55cqw,92px);font-weight:350;line-height:1.02;letter-spacing:-.02em}" +
  ".wr-tag span{display:block}" +
  ".wr-word{display:block;width:100%;height:auto;max-width:none;overflow:hidden}" +
  ".wr-word path{fill:none;stroke:var(--wr-violet);stroke-width:15;stroke-linejoin:miter;stroke-linecap:butt}" +
  "@container (max-width:900px){.wr-col{grid-column:span 4}.wr-touch,.wr-news{grid-column:span 6}}" +
  "@container (max-width:560px){.wr-col{grid-column:span 6}.wr-touch,.wr-news{grid-column:span 12}.wr-p{max-width:none}}" +
  "@media (prefers-reduced-motion:reduce){.wr-root a,.wr-top-btn,.wr-submit{transition:none}.wr-submit:active{transform:none}}"

const LAMBDA = 11

function scrollParent(el: HTMLElement | null): HTMLElement | null {
  let p = el ? el.parentElement : null
  while (p) {
    const oy = getComputedStyle(p).overflowY
    if ((oy === "auto" || oy === "scroll") && p.scrollHeight > p.clientHeight) return p
    p = p.parentElement
  }
  return null
}

export default function StickyRevealFooter({
  tagline = ["Design engineer for", "interfaces that move"],
  columns = DEFAULT_COLUMNS,
  email = "kedhareswer.12110626@gmail.com",
  newsletterNote = "A short note when a new component or template ships. Nothing else.",
  onSubscribe,
  copyright = "© 2026 Kedhareswer Naidu",
  revealHeight = "clamp(260px, 40.7cqw, 66svh)",
  className,
}: StickyRevealFooterProps) {
  const rootRef = React.useRef(null as HTMLElement | null)
  const topRef = React.useRef(null as HTMLDivElement | null)
  const baseRef = React.useRef(null as HTMLDivElement | null)
  const chevRef = React.useRef(null as SVGGElement | null)
  const wipeRef = React.useRef(null as SVGRectElement | null)
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const L = layout()

  const [value, setValue] = React.useState("")
  const [state, setState] = React.useState("idle" as "idle" | "bad" | "done")

  React.useEffect(() => {
    const root = rootRef.current
    const top = topRef.current
    const base = baseRef.current
    const chev = chevRef.current
    const wipe = wipeRef.current
    if (!root || !top || !base || !chev || !wipe) return
    const apply = (open: number) => {
      chev.setAttribute("transform", "translate(" + chevronX(open).toFixed(2) + " 0)")
      wipe.setAttribute("width", wipeWidth(open).toFixed(2))
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply(1)
      return
    }
    let cur = 0
    let raf = 0
    let last = 0
    let first = true
    let visible = false
    const tick = (now: number) => {
      raf = 0
      const b = base.getBoundingClientRect()
      const t = top.getBoundingClientRect()
      const reveal = clamp((b.bottom - t.bottom) / Math.max(1, b.height), 0, 1)
      const target = openAmount(reveal)
      const dt = last ? (now - last) / 1000 : 0.016
      last = now
      cur = first ? target : damp(cur, target, dt, LAMBDA)
      if (Math.abs(cur - target) < 0.0008) cur = target
      first = false
      apply(cur)
      if (visible) raf = requestAnimationFrame(tick)
    }
    const io = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting
      if (visible && !raf) {
        last = 0
        raf = requestAnimationFrame(tick)
      }
    })
    io.observe(root)
    return () => {
      io.disconnect()
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!isEmail(value)) {
      setState("bad")
      return
    }
    setState("done")
    if (onSubscribe) onSubscribe(value.trim())
  }

  const toTop = () => {
    const sp = scrollParent(rootRef.current)
    const smoothly = !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const opts: ScrollToOptions = { top: 0, behavior: smoothly ? "smooth" : "auto" }
    if (sp) sp.scrollTo(opts)
    else window.scrollTo(opts)
  }

  const msgId = "wr-msg-" + uid
  const fieldId = "wr-email-" + uid
  const clipId = "wr-wipe-" + uid

  return (
    <footer ref={rootRef} className={"wr-root" + (className ? " " + className : "")}>
      <style>{CSS}</style>

      <div ref={topRef} className="wr-top">
        <div className="wr-grid">
          {columns.map((col) => (
            <nav key={col.title} className="wr-col" aria-label={col.title}>
              <h2 className="wr-h">{col.title}</h2>
              <ul className="wr-list">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a href={l.href}>{l.label}</a>
                    {l.note ? <span className="wr-note">{l.note}</span> : null}
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="wr-col wr-touch">
            <h2 className="wr-h">Get in touch</h2>
            <ul className="wr-list">
              <li>
                <a className="wr-mail" href={"mailto:" + email}>
                  {email}
                </a>
              </li>
              <li>
                <a href={"mailto:" + email + "?subject=New%20project"}>Project enquiries</a>
              </li>
              <li>
                <a href={"mailto:" + email + "?subject=Hello"}>Everything else</a>
              </li>
            </ul>
          </div>

          <div className="wr-col wr-news">
            <h2 className="wr-h">Stay informed</h2>
            <p className="wr-p">{newsletterNote}</p>
            <form className="wr-form" onSubmit={submit} noValidate>
              <div className="wr-field" data-bad={state === "bad"}>
                <label htmlFor={fieldId}>Email</label>
                <input
                  id={fieldId}
                  className="wr-input"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@address.com"
                  value={value}
                  aria-invalid={state === "bad"}
                  aria-describedby={msgId}
                  onChange={(e) => {
                    setValue(e.target.value)
                    if (state !== "idle") setState("idle")
                  }}
                />
              </div>
              <div className="wr-row2">
                <button type="submit" className="wr-submit">
                  {state === "done" ? "Subscribed" : "Submit"}
                </button>
                <p id={msgId} className="wr-msg" role="status" data-bad={state === "bad"}>
                  {state === "bad" ? "That address looks incomplete." : state === "done" ? "Thank you. You are on the list." : ""}
                </p>
              </div>
            </form>
          </div>
        </div>

        <div className="wr-legal">
          <span>{copyright}</span>
          <ul>
            <li>
              <a href="#">Privacy</a>
            </li>
            <li>
              <a href="#">Cookies</a>
            </li>
            <li>
              <button type="button" className="wr-top-btn" onClick={toTop}>
                Back to top
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div
        ref={baseRef}
        className="wr-base"
        style={{ minHeight: typeof revealHeight === "number" ? revealHeight + "px" : revealHeight }}
      >
        <p className="wr-tag">
          <span>{tagline[0]}</span>
          <span>{tagline[1]}</span>
        </p>
        <svg
          className="wr-word"
          viewBox={"0 0 " + L.total.toFixed(1) + " 100"}
          role="img"
          aria-label="Kedhar"
          style={{ maxWidth: "none" }}
        >
          <defs>
            <clipPath id={clipId}>
              <rect ref={wipeRef} x="0" y="-20" width={wipeWidth(1)} height="140" />
            </clipPath>
          </defs>
          <path data-ch="K" d={GLYPHS[0].d} />
          <g clipPath={"url(#" + clipId + ")"}>
            {GLYPHS.slice(1).map((g, i) => (
              <path key={g.ch} data-ch={g.ch} d={g.d} transform={"translate(" + L.xs[i + 1] + " 0)"} />
            ))}
          </g>
          <g ref={chevRef} transform={"translate(" + chevronX(1) + " 0)"}>
            <path data-ch="chevron" d={CHEVRON.d} />
          </g>
        </svg>
      </div>
    </footer>
  )
}
