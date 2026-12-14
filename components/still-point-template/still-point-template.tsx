"use client"

/**
 * Still Point: a one-page template for Kedhareswer. An ultramarine sky over a cream ground stippled into a slow
 * vortex, with one figure standing at its centre. The preloader is the same field seen from above, unwinding out of
 * the figure's footprint before the camera tilts down to the horizon. Below it: an agent switchboard you can ask about
 * him, a projector whose dots swirl from one project into the next, and a footer you wind up by dragging the spiral.
 */
import * as React from "react"

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&display=swap"
const useIso = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const EMAIL = "kedhareswer.12110626@gmail.com"

function prefersReduced(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

// #region sp-logic
/* Pure helpers: no React, no DOM. Lifted out and run by tests/still-point-template.test.mjs. */
export function clamp(x: number, lo: number, hi: number): number {
  return x < lo ? lo : x > hi ? hi : x
}

export function smooth(a: number, b: number, x: number): number {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

export function easeOut(t: number): number {
  const c = clamp(t, 0, 1)
  return 1 - Math.pow(1 - c, 3)
}

export function easeInOut(t: number): number {
  const c = clamp(t, 0, 1)
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2
}

/** Frame-rate independent approach to a target; tau is the time constant in seconds. dt is clamped. */
export function damp(cur: number, target: number, dt: number, tau: number): number {
  const d = clamp(dt, 0, 0.05)
  return cur + (target - cur) * (1 - Math.exp(-d / tau))
}

/** Seeded generator, so the field is the same on every load. */
export function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Ink of the stippled rings at radius r (0 centre, 1 rim) and angle th: wavy concentric bands with a spiral lean. */
export function ringInk(r: number, th: number, rings: number): number {
  if (r < 0.05) return 0
  const phase = r * rings + (0.9 * th) / (Math.PI * 2) + 0.16 * Math.sin(th * 3 + r * 7) + 0.07 * Math.sin(th * 7 - r * 13)
  const band = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * 2 * phase), 1.3)
  const rim = 1 - 0.75 * smooth(0.8, 1, r)
  return band * rim * (0.5 + 0.5 * (1 - r * 0.5))
}

export const INTRO_END = 3.7

/** Where the intro is at t seconds: the dots unwind top-down, the camera tilts to the horizon, the figure stands up. */
export function introState(t: number) {
  return {
    count: clamp((t - 0.3) / 2.3, 0, 1),
    unwind: easeOut((t - 0.25) / 1.6),
    tilt: easeInOut((t - 1.75) / 1.25),
    rise: easeOut((t - 2.55) / 0.6),
    overlay: 1 - clamp((t - 2.5) / 0.35, 0, 1),
    copy: t >= 2.85,
    done: t >= INTRO_END,
  }
}

/** A perspective disc camera. A ring point at radius r and angle a (sin a > 0 is nearer the viewer) lands at
 *  cx + S*r*cos(a)/w, cy + S*k*r*sin(a)/w with w = 1 - p*r*sin(a). p = 0 is a flat ellipse, k = 1 is top-down.
 *  The rings fill radius 1; the cream disc runs out to rim. */
export type Cam = { cx: number; cy: number; S: number; k: number; p: number; rim: number }

export const PERSP = 0.4
export const RIM = 1.36

/** Fit the perspective disc so its far rim sits at apex and the near edge of the rings at ground. */
export function fitCam(W: number, apex: number, ground: number, S: number): Cam {
  const far = RIM / (1 + PERSP * RIM)
  const near = 1 / (1 - PERSP)
  const k = clamp((ground - apex) / (S * (far + near)), 0.1, 0.8)
  return { cx: W / 2, cy: apex + S * k * far, S, k, p: PERSP, rim: RIM }
}

/** The hero camera: the horizon arc just under the CTAs, the rings ending above the client row. */
export function heroCam(W: number, H: number, apex: number, ground: number): Cam {
  const far = RIM / (1 + PERSP * RIM) + 1 / (1 - PERSP)
  const S = Math.min(Math.max(W * 0.66, H * 0.3, 240), (ground - apex) / (0.13 * far))
  return fitCam(W, apex, ground, Math.max(S, 160))
}

/** The top-down camera the intro starts from. */
export function introCam(W: number, H: number): Cam {
  return { cx: W / 2, cy: H * 0.5, S: Math.min(W, H) * 0.44, k: 1, p: 0, rim: 1.02 }
}

export function lerpCam(a: Cam, b: Cam, t: number): Cam {
  if (t >= 1) return { ...b }
  const l = (x: number, y: number) => x + (y - x) * t
  return { cx: l(a.cx, b.cx), cy: l(a.cy, b.cy), S: l(a.S, b.S), k: l(a.k, b.k), p: l(a.p, b.p), rim: l(a.rim, b.rim) }
}

export function project(c: Cam, r: number, a: number): number[] {
  const n = Math.sin(a)
  const w = 1 - c.p * r * n
  return [c.cx + (c.S * r * Math.cos(a)) / w, c.cy + (c.S * c.k * r * n) / w]
}

/** The disc radius under a screen point, or Infinity above the true horizon. */
export function discAt(c: Cam, sx: number, sy: number): number {
  const u = (sx - c.cx) / c.S
  const v = (sy - c.cy) / (c.S * c.k)
  const d = 1 + c.p * v
  if (d <= 1e-4) return Infinity
  const N = v / d
  return Math.hypot(u * (1 - c.p * N), N)
}

/** Height of the far rim at x, or cy where x is past the disc's far half. */
export function horizonY(c: Cam, x: number): number {
  let prev = project(c, c.rim, -Math.PI)
  for (let i = 1; i <= 256; i++) {
    const q = project(c, c.rim, -Math.PI + (Math.PI * i) / 256)
    if ((prev[0] - x) * (q[0] - x) <= 0 && q[0] !== prev[0]) return prev[1] + ((q[1] - prev[1]) * (x - prev[0])) / (q[0] - prev[0])
    prev = q
  }
  return c.cy
}

/** Which answer a typed question gets. -1 means the agent hands over to email. */
export function answerFor(text: string): number {
  const s = " " + text.toLowerCase() + " "
  if (/\b(where|based|time ?zone|india|located|live)\b/.test(s)) return 4
  if (/\b(free|available|availability|hire|book|slot|start|month|rate)\b/.test(s)) return 2
  if (/\b(client|clients|worked with|who|teams?|companies)\b/.test(s)) return 1
  if (/\b(how|process|work style|week|steps?|method)\b/.test(s)) return 3
  if (/\b(build|builds|make|do|does|projects?|work|portfolio|design)\b/.test(s)) return 0
  if (/\b(email|mail|contact|reach|talk|call)\b/.test(s)) return 5
  return -1
}

/** Wind (0..1) to how far the footer wordmark has risen out of the disc. */
export function windRise(wind: number): number {
  return easeOut(clamp(wind, 0, 1))
}

/** India time from a UTC timestamp: "14:05". */
export function fmtIST(ms: number): string {
  const m = Math.floor(ms / 60000) + 330
  const h = Math.floor(m / 60) % 24
  const mm = ((m % 60) + 60) % 60
  return (h < 10 ? "0" : "") + h + ":" + (mm < 10 ? "0" : "") + mm
}
// #endregion

// ---------------------------------------------------------------- copy
const QA = [
  { q: "What does he build?", title: "AI interfaces, from sketch to shipped code.", chip: "3 projects in focus", lines: ["Project 01 : Agent console", "Project 02 : Research tool", "Project 03 : Design system"] },
  { q: "Who has he worked with?", title: "Product teams that ship every week.", chip: "5 clients", lines: ["Client 1 : Product design", "Client 2 : AI prototypes", "Client 3 : Design system"] },
  { q: "Is he free next month?", title: "Yes. Booking from January 2027.", chip: "2 slots open", lines: ["Discovery : 1 week", "Prototype : 3 weeks", "Build : 6 weeks"] },
  { q: "How does he work?", title: "Listen, sketch in code, ship, measure.", chip: "Weekly demos", lines: ["Week 1 : Listen and map", "Week 2 : Sketch in code", "Week 3 : Ship and measure"] },
  { q: "Where is he based?", title: "India, working with teams anywhere.", chip: "UTC +5:30", lines: ["Overlap : US mornings", "Overlap : EU afternoons", "Calls : Tuesday to Thursday"] },
  { q: "How do I reach him?", title: "Write to him directly.", chip: "Replies within a day", lines: [EMAIL, "Or ask : Is he free next month?", "Or ask : What does he build?"] },
]
const LEFT = [
  { a: 3, faded: true },
  { a: 0, faded: false },
  { a: 1, faded: false },
  { a: 2, faded: true },
]
const RIGHT = [
  { a: 3, text: "Demos every Friday", faded: true },
  { a: 0, text: "Found 3 projects", faded: false },
  { a: 1, text: "5 clients, 3 retained", faded: false },
  { a: 2, text: "2 slots in January", faded: true },
]
const PROJECTS = [
  { n: "01", title: "Project 01", meta: "Client 1 · Agent console · 2026", blurb: "A chat surface where the agent shows its work before it answers." },
  { n: "02", title: "Project 02", meta: "Client 2 · Research tool · 2025", blurb: "Dashboards that read like a page, with charts you can question." },
  { n: "03", title: "Project 03", meta: "Client 3 · Design system · 2025", blurb: "Type, colour and components shared by four product teams." },
]

// ---------------------------------------------------------------- styles
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .04 0 0 0 0 .1 0 0 0 0 .3 2.3 0 0 0 -.98'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"
const MOTTLE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='600'%3E%3Cfilter id='m'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.012' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 1.6 0 0 0 -.7'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23m)'/%3E%3C/svg%3E\")"

const CSS = [
  ".sp{--sp-out:cubic-bezier(.23,1,.32,1);--sp-io:cubic-bezier(.77,0,.175,1);--sp-font:'Instrument Sans',ui-sans-serif,system-ui,sans-serif;--sp-g:clamp(16px,3.4vw,48px);position:relative;overflow:hidden;background:#efdfc5;color:#0139a0;font-family:var(--sp-font);font-size:16px;line-height:1.4;-webkit-font-smoothing:antialiased;box-sizing:border-box;isolation:isolate}",
  ".sp *,.sp *::before,.sp *::after{box-sizing:border-box}",
  ".sp button{font-family:inherit}",
  ".sp .sp-scroll{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;overscroll-behavior:contain}",
  ".sp .sp-scroll::-webkit-scrollbar{display:none}",
  ".sp[data-lock] .sp-scroll{overflow:hidden}",
  ".sp .sp-grain{position:absolute;inset:0;pointer-events:none;background-image:" + GRAIN + ";opacity:.3;mix-blend-mode:multiply}",
  ".sp .sp-mottle{position:absolute;inset:0;pointer-events:none;background-image:" + MOTTLE + ";opacity:.1;mix-blend-mode:soft-light}",
  // hero
  ".sp .sp-hero{position:relative;height:100%;min-height:400px;display:flex;flex-direction:column;align-items:center;overflow:hidden;background:#efdfc5}",
  ".sp .sp-cv{position:absolute;inset:0;width:100%;height:100%;display:block}",
  ".sp .sp-nav{position:relative;z-index:3;width:100%;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:18px var(--sp-g);color:#efdfc5}",
  ".sp .sp-brand{justify-self:start;display:inline-flex;align-items:center;gap:9px;font-size:19px;font-weight:500;line-height:1;letter-spacing:-.02em;color:#efdfc5;text-decoration:none}",
  ".sp .sp-brand svg{width:22px;height:22px;flex:none}",
  ".sp .sp-links{display:flex;gap:30px}",
  ".sp .sp-links a{color:#efdfc5;text-decoration:none;font-size:14px;opacity:.82;transition:opacity .2s ease}",
  "@media (hover:hover){.sp .sp-links a:hover{opacity:1}.sp .sp-hello:hover,.sp .sp-ghost:hover{background:rgba(239,223,197,.12)}.sp .sp-primary:hover{background:#062473}.sp .sp-pill:hover{filter:brightness(1.12)}.sp .sp-prow:hover .sp-ptitle{color:#0139a0}}",
  ".sp .sp-hello{justify-self:end;height:36px;padding:0 16px;border:1px solid rgba(239,223,197,.55);border-radius:6px;background:none;color:#efdfc5;font-size:14px;font-weight:500;display:inline-flex;align-items:center;cursor:pointer;text-decoration:none;transition:background-color .2s ease,transform .16s var(--sp-out)}",
  ".sp .sp-hello:active,.sp .sp-btn:active,.sp .sp-pill:active,.sp .sp-send:active,.sp .sp-copybtn:active{transform:scale(.97)}",
  ".sp .sp-copy{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;text-align:center;padding:clamp(14px,5.5vh,64px) var(--sp-g) 0;color:#efdfc5;width:100%}",
  ".sp .sp-h1{margin:0;font-weight:400;font-size:clamp(36px,6.9vw,112px);line-height:.98;letter-spacing:-.045em}",
  ".sp .sp-l{display:block;overflow:hidden;padding:0 .04em .07em}",
  ".sp .sp-l>span{display:block;transition:transform 1s var(--sp-out);transition-delay:var(--d,0s)}",
  ".sp .sp-sub{margin:18px 0 0;max-width:32em;font-size:clamp(15px,1.2vw,18px);line-height:1.45;color:rgba(239,223,197,.88)}",
  ".sp .sp-ctas{margin-top:26px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center}",
  ".sp .sp-btn{height:46px;padding:0 22px;border-radius:4px;font-size:15px;font-weight:500;line-height:1;display:inline-flex;align-items:center;gap:10px;cursor:pointer;text-decoration:none;border:0;transition:transform .16s var(--sp-out),background-color .2s ease}",
  ".sp .sp-primary{background:#082c86;color:#efdfc5;box-shadow:0 16px 28px -18px rgba(2,12,48,.95)}",
  ".sp .sp-ghost{background:none;color:#efdfc5;border:1px solid rgba(239,223,197,.6)}",
  ".sp .sp-rv{transition:opacity .7s var(--sp-out),transform .8s var(--sp-out);transition-delay:var(--d,0s)}",
  ".sp[data-hero=pre] .sp-rv{opacity:0;transform:translateY(14px)}",
  ".sp[data-hero=pre] .sp-l>span{transform:translateY(108%)}",
  ".sp .sp-clients{position:relative;z-index:2;margin-top:auto;display:flex;flex-wrap:wrap;justify-content:center;column-gap:clamp(22px,4.6vw,66px);row-gap:12px;padding:0 var(--sp-g) clamp(18px,4vh,34px);color:#0139a0}",
  ".sp .sp-client{display:inline-flex;align-items:center;gap:8px;font-size:17px;font-weight:600;line-height:1;letter-spacing:-.02em}",
  ".sp .sp-client svg{width:18px;height:18px;flex:none}",
  ".sp .sp-fig{position:absolute;z-index:1;left:0;top:0;width:var(--fw,22px);height:var(--fh,60px);transform-origin:50% 100%;pointer-events:none;display:block}",
  ".sp[data-compact] .sp-sub,.sp[data-compact] .sp-clients{display:none}",
  ".sp[data-compact] .sp-h1{font-size:clamp(30px,5.4vw,44px)}.sp[data-compact] .sp-ctas{margin-top:14px}.sp[data-compact] .sp-btn{height:38px;padding:0 16px;font-size:14px}.sp[data-compact] .sp-nav{padding-top:12px;padding-bottom:12px}.sp[data-compact] .sp-copy{padding-top:6px}",
  // preloader
  ".sp .sp-pre{position:absolute;inset:0;z-index:20;pointer-events:none;display:flex;align-items:flex-end;justify-content:center;padding:0 var(--sp-g) 24px}",
  ".sp .sp-pre-row{display:flex;align-items:baseline;gap:14px;color:#0139a0;font-size:14px;font-weight:500;line-height:1}",
  ".sp .sp-count{font-variant-numeric:tabular-nums;display:inline-block;min-width:3ch;text-align:right}",
  ".sp .sp-skip{position:absolute;left:var(--sp-g);bottom:16px;pointer-events:auto;height:32px;padding:0 12px;border:1px solid rgba(1,57,160,.4);border-radius:4px;background:rgba(239,223,197,.7);color:#0139a0;font-size:13px;font-weight:500;cursor:pointer}",
  ".sp .sp-sheet{position:absolute;inset:0;z-index:21;background:#efdfc5;display:grid;place-items:center;color:#0139a0;transition:opacity .7s ease}",
  ".sp .sp-sheet svg{width:40px;height:40px}",
  // agent
  ".sp .sp-agent{position:relative;padding:clamp(64px,11vh,128px) 0 clamp(48px,8vh,88px)}",
  ".sp .sp-graph{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,390px) minmax(0,1fr);align-items:center;column-gap:clamp(12px,3.5vw,52px);padding:0 var(--sp-g)}",
  ".sp .sp-wires{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible;z-index:0}",
  ".sp .sp-col{position:relative;z-index:1;display:flex;flex-direction:column;gap:clamp(40px,9vh,92px)}",
  ".sp .sp-col[data-side=l]{align-items:flex-end}.sp .sp-col[data-side=r]{align-items:flex-start}",
  ".sp .sp-col .sp-pill[data-faded]:first-child{margin-bottom:clamp(8px,6vh,64px)}.sp .sp-col .sp-pill[data-faded]:last-child{margin-top:clamp(8px,6vh,64px)}.sp .sp-col[data-side=l] .sp-pill[data-faded]{align-self:flex-start}.sp .sp-col[data-side=r] .sp-pill[data-faded]{align-self:flex-end}",
  ".sp .sp-pill{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 14px 0 7px;border-radius:999px;border:0;background:#0b3a9e;color:#efdfc5;font-size:13px;font-weight:500;line-height:1;white-space:nowrap;cursor:pointer;transition:background-color .45s ease,color .45s ease,transform .16s var(--sp-out),box-shadow .45s ease,filter .2s ease}",
  ".sp .sp-pill[data-faded]{background:#a7b4cd;color:#f6ecdc}",
  ".sp .sp-pill[data-lit]{background:#0b3a9e;color:#efdfc5;box-shadow:0 0 0 5px rgba(11,58,158,.13)}",
  ".sp .sp-ic{width:18px;height:18px;border-radius:50%;background:#efdfc5;color:#0b3a9e;display:grid;place-items:center;flex:none;transition:color .45s ease}",
  ".sp .sp-pill[data-faded]:not([data-lit]) .sp-ic{color:#a7b4cd}",
  ".sp .sp-ic svg{width:10px;height:10px}",
  ".sp .sp-card{position:relative;z-index:2;border-radius:14px;background:#0139a0;color:#efdfc5;padding:0 12px 12px;box-shadow:0 34px 60px -34px rgba(1,30,90,.6)}",
  ".sp .sp-card-top{margin:0 -12px;padding:12px 14px;background:#efdfc5;color:#0139a0;border:2px solid #0139a0;border-radius:14px 14px 10px 10px;display:flex;align-items:center;gap:12px}",
  ".sp .sp-av{width:40px;height:40px;border-radius:50%;background:#0139a0;color:#efdfc5;display:grid;place-items:center;flex:none}",
  ".sp .sp-av svg{width:22px;height:22px}",
  ".sp .sp-name{font-size:15px;font-weight:500;line-height:1.2}.sp .sp-role{font-size:12.5px;opacity:.7;line-height:1.3}",
  ".sp .sp-more{margin-left:auto;display:flex;gap:3px}.sp .sp-more i{width:4px;height:4px;border-radius:50%;background:#0139a0}",
  ".sp .sp-thread{display:grid;padding-top:16px}",
  ".sp .sp-ans{grid-area:1/1;display:flex;flex-direction:column;gap:14px;opacity:0;pointer-events:none;transition:opacity .18s ease,filter .18s ease;filter:blur(3px)}",
  ".sp .sp-ans[data-on]{opacity:1;pointer-events:auto;filter:none;transition:opacity .35s var(--sp-out) .2s,filter .35s var(--sp-out) .2s}",
  ".sp .sp-q{align-self:flex-end;max-width:84%;background:#efdfc5;color:#0139a0;border-radius:4px;padding:8px 11px;font-size:12.5px;line-height:1.3}",
  ".sp .sp-a{display:grid;grid-template-columns:36px 1fr;column-gap:10px}",
  ".sp .sp-asq{width:36px;height:36px;border-radius:6px;background:#efdfc5;color:#0139a0;display:grid;place-items:center}",
  ".sp .sp-asq svg{width:20px;height:20px}",
  ".sp .sp-an{font-size:14px;font-weight:500;line-height:1.2}.sp .sp-at{font-size:12.5px;line-height:1.35;opacity:.9;margin-top:3px}",
  ".sp .sp-list{grid-column:2;margin-top:12px;padding-left:12px;border-left:2px solid rgba(239,223,197,.85);display:flex;flex-direction:column;gap:7px;align-items:flex-start}",
  ".sp .sp-chip{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 11px 0 5px;border-radius:999px;background:#efdfc5;color:#0139a0;font-size:12px;font-weight:500}",
  ".sp .sp-chip i{width:16px;height:16px;border-radius:50%;background:#0139a0;color:#efdfc5;display:grid;place-items:center}",
  ".sp .sp-chip svg{width:9px;height:9px}",
  ".sp .sp-li{font-size:12.5px;line-height:1.25;opacity:.92;overflow-wrap:anywhere}",
  ".sp .sp-reply{transition:opacity .35s var(--sp-out),transform .45s var(--sp-out)}",
  ".sp .sp-ans[data-typing] .sp-reply{opacity:0;transform:translateY(6px)}",
  ".sp .sp-typing{position:absolute;left:46px;top:12px;display:flex;gap:4px;opacity:0;transition:opacity .2s ease}",
  ".sp .sp-ans[data-typing] .sp-typing{opacity:1}",
  ".sp .sp-typing i{width:6px;height:6px;border-radius:50%;background:#efdfc5;animation:sp-blink 1s ease-in-out infinite}",
  ".sp .sp-typing i:nth-child(2){animation-delay:.15s}.sp .sp-typing i:nth-child(3){animation-delay:.3s}",
  "@keyframes sp-blink{0%,100%{opacity:.25}50%{opacity:1}}",
  ".sp .sp-aw{position:relative}",
  ".sp .sp-card-foot{margin-top:16px;background:#efdfc5;border-radius:8px;padding:8px}",
  ".sp .sp-trial{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:500;color:#0139a0;padding:2px 2px 8px}",
  ".sp .sp-trial svg{width:12px;height:12px}",
  ".sp .sp-in{display:flex;align-items:center;gap:8px;background:#0139a0;border-radius:6px;padding:4px 4px 4px 12px}",
  ".sp .sp-in input{flex:1;min-width:0;height:30px;border:0;outline:0;background:none;color:#efdfc5;font:400 12.5px var(--sp-font)}",
  ".sp .sp-in input::placeholder{color:rgba(239,223,197,.7)}",
  ".sp .sp-in:focus-within{box-shadow:0 0 0 2px #efdfc5 inset}",
  ".sp .sp-send{width:28px;height:28px;border-radius:50%;border:0;background:#efdfc5;color:#0139a0;display:grid;place-items:center;cursor:pointer;flex:none;transition:transform .16s var(--sp-out)}",
  ".sp .sp-send svg{width:13px;height:13px}",
  ".sp .sp-hint{text-align:center;margin:30px var(--sp-g) 0;font-size:13.5px;color:rgba(1,57,160,.7)}",
  // work
  ".sp .sp-work{position:relative;padding:clamp(48px,8vh,96px) var(--sp-g) clamp(64px,10vh,120px)}",
  ".sp .sp-head{display:flex;flex-direction:column;align-items:center;text-align:center}",
  ".sp .sp-spark{width:26px;height:26px;color:#0139a0;margin-bottom:20px}",
  ".sp .sp-h2{margin:0;font-weight:400;font-size:clamp(34px,4.7vw,66px);line-height:1.04;letter-spacing:-.04em;color:#0139a0}",
  ".sp .sp-h2 em,.sp .sp-fh em{font-style:normal;color:#7ea3dd}",
  ".sp .sp-lede{margin:18px 0 0;max-width:30em;font-size:15.5px;line-height:1.5;color:rgba(1,57,160,.78)}",
  ".sp .sp-proj{margin:clamp(36px,6vh,64px) auto 0;max-width:1180px;display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:clamp(20px,3.4vw,48px);align-items:stretch}",
  ".sp .sp-stage{position:relative;border-radius:16px;background:#0139a0;overflow:hidden;display:grid;grid-template-rows:minmax(0,1fr) auto;min-height:300px;aspect-ratio:4/3}",
  ".sp .sp-stage .sp-grain{opacity:.5}",
  ".sp .sp-scv{position:relative;width:100%;height:100%;display:block;touch-action:pan-y;cursor:crosshair}",
  ".sp .sp-sbar{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px 14px;color:#efdfc5;font-size:13px}",
  ".sp .sp-sbar b{font-weight:500}",
  ".sp .sp-plist{display:flex;flex-direction:column;border-top:1px solid rgba(1,57,160,.25)}",
  ".sp .sp-prow{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto;column-gap:16px;row-gap:8px;align-items:baseline;padding:20px 4px;border:0;border-bottom:1px solid rgba(1,57,160,.25);background:none;text-align:left;color:#0139a0;cursor:pointer;font-family:inherit}",
  ".sp .sp-pnum{font-size:13px;opacity:.6;font-variant-numeric:tabular-nums}",
  ".sp .sp-ptitle{font-size:clamp(24px,2.6vw,36px);letter-spacing:-.03em;line-height:1;color:#8eaee0;transition:color .35s ease}",
  ".sp .sp-prow[aria-pressed=true] .sp-ptitle{color:#0139a0}",
  ".sp .sp-pyear{font-size:13px;opacity:.6}",
  ".sp .sp-pmeta{grid-column:2/4;font-size:13.5px;opacity:.72}",
  ".sp .sp-pbar{position:absolute;left:0;right:0;bottom:-1px;height:2px;background:#0139a0;transform-origin:0 50%;transform:scaleX(var(--p,0))}",
  ".sp .sp-blurb{margin:22px 4px 0;font-size:15px;line-height:1.5;color:rgba(1,57,160,.85);max-width:28em}",
  ".sp .sp-askit{margin:16px 4px 0;align-self:flex-start;background:none;border:0;padding:0;color:#0139a0;font-size:14px;font-weight:500;cursor:pointer;text-decoration:underline;text-underline-offset:4px}",
  ".sp .sp-pside{display:flex;flex-direction:column}",
  // footer
  ".sp .sp-foot{position:relative;background:linear-gradient(#0139a3,#0147b5);color:#efdfc5;overflow:hidden;padding-top:clamp(56px,9vh,100px)}",
  ".sp .sp-ftop{position:relative;z-index:2;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:28px;align-items:end;padding:0 var(--sp-g)}",
  ".sp .sp-fh{margin:0;padding-bottom:.1em;font-weight:400;font-size:clamp(34px,4.5vw,64px);line-height:1.02;letter-spacing:-.04em}",
  ".sp .sp-fh em{color:#8fb0e6}",
  ".sp .sp-mail{justify-self:end;display:flex;flex-direction:column;align-items:flex-end;gap:12px;text-align:right;min-width:0;max-width:100%}",
  ".sp .sp-mail-l{font-size:13px;opacity:.75}",
  ".sp .sp-mail-a{font-size:clamp(16px,1.6vw,22px);color:#efdfc5;text-decoration:none;border-bottom:1px solid rgba(239,223,197,.45);overflow-wrap:anywhere;padding-bottom:2px}",
  ".sp .sp-copybtn{height:42px;padding:0 18px;border-radius:4px;border:0;background:#efdfc5;color:#0139a0;font-size:14px;font-weight:500;cursor:pointer;transition:transform .16s var(--sp-out)}",
  ".sp .sp-wind{position:relative;z-index:1;height:clamp(230px,42vh,420px);margin-top:clamp(18px,4vh,40px);cursor:grab;touch-action:pan-y;outline:none}",
  ".sp .sp-wind[data-drag]{cursor:grabbing}",
  ".sp .sp-wind:focus-visible{box-shadow:0 0 0 2px #efdfc5 inset}",
  ".sp .sp-wcv{position:absolute;inset:0;width:100%;height:100%;display:block}",
  ".sp .sp-fbar{position:relative;z-index:2;background:#efdfc5;color:#0139a0;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:16px;align-items:center;padding:12px var(--sp-g) 20px;font-size:13px}",
  ".sp .sp-fbar nav{display:flex;gap:18px;justify-content:flex-end}",
  ".sp .sp-fbar a,.sp .sp-top{color:#0139a0;text-decoration:none;background:none;border:0;padding:0;font-size:13px;cursor:pointer}",
  ".sp .sp-whint{font-weight:500;text-align:center}",
  ".sp .sp-fl{display:flex;gap:14px;align-items:center}",
  ".sp .sp-clock{font-variant-numeric:tabular-nums;opacity:.75}",
  "@media (max-width:760px){.sp .sp-links{display:none}.sp .sp-nav{grid-template-columns:1fr auto}.sp .sp-graph{grid-template-columns:minmax(0,1fr);row-gap:22px}.sp .sp-wires{display:none}.sp .sp-col{flex-direction:row;flex-wrap:wrap;justify-content:center;gap:8px}.sp .sp-col[data-side] .sp-pill[data-faded]{align-self:auto;margin:0}.sp .sp-col[data-side=l]{order:0}.sp .sp-card{order:1}.sp .sp-col[data-side=r]{order:2}.sp .sp-proj{grid-template-columns:minmax(0,1fr)}.sp .sp-stage{min-height:0}.sp .sp-ftop{grid-template-columns:minmax(0,1fr)}.sp .sp-mail{justify-self:start;align-items:flex-start;text-align:left}.sp .sp-fbar{grid-template-columns:minmax(0,1fr);justify-items:center;text-align:center}.sp .sp-fbar nav{justify-content:center}}",
  "@media (prefers-reduced-motion:reduce){.sp .sp-l>span,.sp .sp-rv,.sp .sp-ans,.sp .sp-reply,.sp .sp-pill{transition:opacity .3s ease}.sp .sp-typing i{animation:none}}",
].join("\n")

// ---------------------------------------------------------------- glyphs
function Mark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10.4" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="6.4" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="2.4" fill="currentColor" />
    </svg>
  )
}
function Check() {
  return (
    <svg viewBox="0 0 10 10" fill="none" aria-hidden="true">
      <path d="M2 5.2 4.1 7.2 8 2.9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
function Quest() {
  return (
    <svg viewBox="0 0 10 10" fill="none" aria-hidden="true">
      <path d="M3.3 3.6c0-1 .8-1.7 1.8-1.7s1.7.7 1.7 1.6c0 1.3-1.7 1.4-1.7 2.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="5.1" cy="8.2" r=".85" fill="currentColor" />
    </svg>
  )
}
function Spark() {
  return (
    <svg viewBox="0 0 26 26" fill="currentColor" aria-hidden="true">
      <path d="M13 2c.8 5.6 3.4 8.2 9 9-5.6.8-8.2 3.4-9 9-.8-5.6-3.4-8.2-9-9 5.6-.8 8.2-3.4 9-9Z" />
      <path d="M21 17.5c.35 2.2 1.3 3.15 3.5 3.5-2.2.35-3.15 1.3-3.5 3.5-.35-2.2-1.3-3.15-3.5-3.5 2.2-.35 3.15-1.3 3.5-3.5Z" />
    </svg>
  )
}
const CLIENT_GLYPHS = [
  <circle key="a" cx="9" cy="9" r="7" fill="none" stroke="currentColor" strokeWidth="2.2" />,
  <rect key="b" x="3.5" y="3.5" width="11" height="11" transform="rotate(45 9 9)" fill="currentColor" />,
  <path key="c" d="M9 2.5 16 15H2Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />,
  <path key="d" d="M2 12a7 7 0 0 1 14 0Z M2 14h14v2H2Z" fill="currentColor" />,
  <path key="e" d="M7.5 2h3v5.5H16v3h-5.5V16h-3v-5.5H2v-3h5.5Z" fill="currentColor" />,
]

// ---------------------------------------------------------------- the stipple, drawn by the GPU
const FIELD_BLUES = ["#9dbde9", "#5a8ddb", "#2560c7", "#0c3ca3"]

type Field = { n: number; r: Float32Array; th: Float32Array; s: Float32Array; shade: Uint8Array; v: Float32Array }

function makeField(n: number, seed: number, rings: number): Field {
  const rnd = rng(seed)
  const f: Field = { n: 0, r: new Float32Array(n), th: new Float32Array(n), s: new Float32Array(n), shade: new Uint8Array(n), v: new Float32Array(n) }
  let guard = 0
  while (f.n < n && guard < n * 40) {
    guard++
    const r = Math.sqrt(rnd())
    const th = rnd() * Math.PI * 2
    if (rnd() > ringInk(r, th, rings)) continue
    const i = f.n++
    f.r[i] = r
    f.th[i] = th
    f.s[i] = 0.65 + rnd() * 0.7
    f.shade[i] = clamp(Math.round(Math.pow(1 - r, 1.4) * 2.6 + rnd() * 1.3 - 0.2), 0, 3)
    f.v[i] = rnd()
  }
  return f
}

function hexRgb(h: string): number[] {
  const n = parseInt(h.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

const FS_DAB = [
  "precision mediump float;",
  "varying vec3 vCol; varying vec2 vDir; varying float vAsp; varying float vSeed;",
  "uniform float uAlpha;",
  "void main(){",
  " vec2 q=gl_PointCoord-0.5;",
  " float u=dot(q,vDir); float v=dot(q,vec2(-vDir.y,vDir.x));",
  " float an=atan(v,u);",
  " float wob=1.0+0.16*sin(an*3.0+vSeed*6.2832)+0.09*sin(an*5.0-vSeed*12.566);",
  " float e=pow(u/(0.43*wob),2.0)+pow(v/(0.43*vAsp*wob),2.0);",
  " float a=(1.0-smoothstep(0.62,1.0,e))*uAlpha;",
  " if(a<0.01) discard;",
  " gl_FragColor=vec4(vCol*a,a);",
  "}",
].join("\n")

const VS_FIELD = [
  "precision highp float;",
  "attribute vec4 aA; attribute float aSeed;",
  "uniform vec2 uRes; uniform vec4 uCam; uniform float uP; uniform float uSpin; uniform float uUnwind; uniform float uTilt; uniform float uExtra;",
  "uniform vec3 uEddy; uniform float uSig2; uniform vec4 uRip; uniform float uNow; uniform float uDpr; uniform float uScale; uniform vec3 uPal[4];",
  "varying vec3 vCol; varying vec2 vDir; varying float vAsp; varying float vSeed;",
  "float eo(float t){ t=clamp(t,0.0,1.0); return 1.0-pow(1.0-t,3.0); }",
  "void main(){",
  " float r0=aA.x; float rr=r0;",
  " if(uUnwind<0.999){ float e=eo(uUnwind*1.5-r0*0.5); if(e<=0.002){ gl_Position=vec4(3.0,3.0,0.0,1.0); gl_PointSize=0.0; return; } rr=r0*e; }",
  " for(int i=0;i<4;i++){ float t=uRip[i]; if(t>=0.0){ float w=(uNow-t)*0.55; float d=(r0-w)/0.045; rr+=0.024*exp(-d*d)*(1.0-clamp(w/1.2,0.0,1.0)); } }",
  " float a=aA.y+uSpin*(0.25+0.75/(0.35+r0))+uExtra*(1.2-r0);",
  " float ca=cos(a); float sa=sin(a); float k=uCam.w; float w=1.0-uP*rr*sa;",
  " vec2 p=vec2(uCam.x+rr*uCam.z*ca/w, uCam.y+rr*uCam.z*k*sa/w);",
  " vec2 t=vec2(-sa*w+uP*rr*ca*ca,k*ca);",
  " if(uEddy.z>0.01){ vec2 d=p-uEddy.xy; float ff=uEddy.z*exp(-dot(d,d)/uSig2); if(ff>0.003){ float g=ff*1.15; float c2=cos(g); float s2=sin(g); p=uEddy.xy+vec2(d.x*c2-d.y*s2,d.x*s2+d.y*c2); t=vec2(t.x*c2-t.y*s2,t.x*s2+t.y*c2); } }",
  " float L=aA.z*uScale/w;",
  " gl_PointSize=max(1.0,L*uDpr*1.15);",
  " vDir=normalize(t+vec2(1e-5,0.0)); vAsp=0.24+0.16*k; vSeed=aSeed;",
  " int si=int(aA.w+0.5); vec3 c=uPal[0]; if(si==1){c=uPal[1];} else if(si==2){c=uPal[2];} else if(si==3){c=uPal[3];} vCol=c;",
  " gl_Position=vec4(p.x/uRes.x*2.0-1.0,1.0-p.y/uRes.y*2.0,0.0,1.0);",
  "}",
].join("\n")

const VS_FREE = [
  "precision highp float;",
  "attribute vec2 aP; attribute vec2 aS;",
  "uniform vec2 uRes; uniform float uDpr; uniform float uSize; uniform vec3 uPal[4];",
  "varying vec3 vCol; varying vec2 vDir; varying float vAsp; varying float vSeed;",
  "void main(){",
  " gl_PointSize=uSize*uDpr*1.15; vDir=vec2(cos(aS.y*6.2832*0.25-0.4),sin(aS.y*6.2832*0.25-0.4)); vAsp=0.62; vSeed=aS.y;",
  " int si=int(aS.x+0.5); vec3 c=uPal[0]; if(si==1){c=uPal[1];} else if(si==2){c=uPal[2];} else if(si==3){c=uPal[3];} vCol=c;",
  " gl_Position=vec4(aP.x/uRes.x*2.0-1.0,1.0-aP.y/uRes.y*2.0,0.0,1.0);",
  "}",
].join("\n")

type GlKit = { gl: WebGLRenderingContext; prog: WebGLProgram; u: (name: string) => WebGLUniformLocation | null }

function glKit(cv: HTMLCanvasElement, vs: string, fs: string, palette: string[]): GlKit | null {
  const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false })
  if (!gl) return null
  const sh = (type: number, src: string) => {
    const s2 = gl.createShader(type)
    if (!s2) return null
    gl.shaderSource(s2, src)
    gl.compileShader(s2)
    return gl.getShaderParameter(s2, gl.COMPILE_STATUS) ? s2 : null
  }
  const v = sh(gl.VERTEX_SHADER, vs)
  const f = sh(gl.FRAGMENT_SHADER, fs)
  const prog = gl.createProgram()
  if (!v || !f || !prog) return null
  gl.attachShader(prog, v)
  gl.attachShader(prog, f)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  const cache: Record<string, WebGLUniformLocation | null> = {}
  const u = (name: string) => (name in cache ? cache[name] : (cache[name] = gl.getUniformLocation(prog, name)))
  const pal: number[] = []
  for (let i = 0; i < 4; i++) pal.push(...hexRgb(palette[Math.min(i, palette.length - 1)]))
  gl.uniform3fv(u("uPal"), new Float32Array(pal))
  gl.uniform1f(u("uAlpha"), 1)
  return { gl, prog, u }
}

function attr(k: GlKit, name: string, data: Float32Array, size: number, dynamic: boolean): WebGLBuffer | null {
  const { gl, prog } = k
  const b = gl.createBuffer()
  const loc = gl.getAttribLocation(prog, name)
  if (!b || loc < 0) return b
  gl.bindBuffer(gl.ARRAY_BUFFER, b)
  gl.bufferData(gl.ARRAY_BUFFER, data, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW)
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0)
  return b
}

type FieldOpts = { spin: number; unwind: number; tiltAmt: number; ex: number; ey: number; es: number; ripples: number[]; now: number }

/** A field of stipple dabs whose positions are worked out on the GPU from (r, angle) and the camera. */
function fieldRenderer(cv: HTMLCanvasElement, f: Field, scale: number) {
  const k = glKit(cv, VS_FIELD, FS_DAB, FIELD_BLUES)
  if (!k) return null
  const a = new Float32Array(f.n * 4)
  for (let i = 0; i < f.n; i++) {
    a[i * 4] = f.r[i]
    a[i * 4 + 1] = f.th[i]
    a[i * 4 + 2] = f.s[i]
    a[i * 4 + 3] = f.shade[i]
  }
  const bufs = [attr(k, "aA", a, 4, false), attr(k, "aSeed", f.v.slice(0, f.n), 1, false)]
  const { gl, u } = k
  return {
    draw(W: number, H: number, dpr: number, cam: Cam, o: FieldOpts) {
      gl.viewport(0, 0, cv.width, cv.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform2f(u("uRes"), W, H)
      gl.uniform4f(u("uCam"), cam.cx, cam.cy, cam.S, cam.k)
      gl.uniform1f(u("uP"), cam.p)
      gl.uniform1f(u("uSpin"), o.spin)
      gl.uniform1f(u("uUnwind"), o.unwind)
      gl.uniform1f(u("uTilt"), o.tiltAmt)
      gl.uniform1f(u("uExtra"), o.unwind < 0.999 ? Math.pow(1 - o.unwind, 2) * 5 : 0)
      gl.uniform3f(u("uEddy"), o.ex, o.ey, o.es)
      gl.uniform1f(u("uSig2"), Math.pow(cam.S * 0.13, 2))
      const rp = [-1, -1, -1, -1]
      o.ripples.slice(-4).forEach((t, i) => (rp[i] = t))
      gl.uniform4f(u("uRip"), rp[0], rp[1], rp[2], rp[3])
      gl.uniform1f(u("uNow"), o.now)
      gl.uniform1f(u("uDpr"), dpr)
      gl.uniform1f(u("uScale"), clamp(cam.S * scale, 3.6, 9))
      gl.drawArrays(gl.POINTS, 0, f.n)
    },
    dispose() {
      bufs.forEach((b) => gl.deleteBuffer(b))
      gl.deleteProgram(k.prog)
    },
  }
}

/** Free dabs at positions the page works out (the projector's particles). */
function freeRenderer(cv: HTMLCanvasElement, shade: Uint8Array, palette: string[]) {
  const k = glKit(cv, VS_FREE, FS_DAB, palette)
  if (!k) return null
  const n = shade.length
  const s2 = new Float32Array(n * 2)
  const rnd = rng(41)
  for (let i = 0; i < n; i++) {
    s2[i * 2] = shade[i]
    s2[i * 2 + 1] = rnd()
  }
  const pos = new Float32Array(n * 2)
  const bufs = [attr(k, "aS", s2, 2, false)]
  const pb = attr(k, "aP", pos, 2, true)
  bufs.push(pb)
  const { gl, u } = k
  return {
    draw(W: number, H: number, dpr: number, px: Float32Array, py: Float32Array, size: number) {
      for (let i = 0; i < n; i++) {
        pos[i * 2] = px[i]
        pos[i * 2 + 1] = py[i]
      }
      gl.viewport(0, 0, cv.width, cv.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.bindBuffer(gl.ARRAY_BUFFER, pb)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos)
      gl.uniform2f(u("uRes"), W, H)
      gl.uniform1f(u("uDpr"), dpr)
      gl.uniform1f(u("uSize"), size)
      gl.drawArrays(gl.POINTS, 0, n)
    },
    dispose() {
      bufs.forEach((b) => gl.deleteBuffer(b))
      gl.deleteProgram(k.prog)
    },
  }
}

function rimPath(g: CanvasRenderingContext2D, c: Cam) {
  for (let i = 0; i <= 180; i++) {
    const q = project(c, c.rim, (Math.PI * 2 * i) / 180)
    if (i === 0) g.moveTo(q[0], q[1])
    else g.lineTo(q[0], q[1])
  }
  g.closePath()
}

/** The 2D layer under the dabs: cream disc, and the sky everywhere outside it. */
function drawGround(g: CanvasRenderingContext2D, dpr: number, W: number, H: number, cam: Cam, skyA: number) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.globalAlpha = 1
  g.fillStyle = "#efdfc5"
  g.fillRect(0, 0, W, H)
  if (skyA <= 0.001) return
  const sky = g.createLinearGradient(0, 0, 0, Math.max(1, cam.cy))
  sky.addColorStop(0, "#0138a2")
  sky.addColorStop(1, "#0149b8")
  g.globalAlpha = skyA
  g.fillStyle = sky
  g.beginPath()
  g.rect(0, 0, W, H)
  rimPath(g, cam)
  g.fill("evenodd")
  g.globalAlpha = 1
}

// ---------------------------------------------------------------- hero
type HeroApi = { skip: () => void }

function Hero(props: { rootRef: { current: HTMLDivElement | null }; apiRef: { current: HeroApi | null }; onGo: (id: string, ask?: number) => void }) {
  const heroRef = React.useRef(null as HTMLElement | null)
  const cvRef = React.useRef(null as HTMLCanvasElement | null)
  const glRef = React.useRef(null as HTMLCanvasElement | null)
  const figRef = React.useRef(null as SVGSVGElement | null)
  const copyRef = React.useRef(null as HTMLDivElement | null)
  const ctaRef = React.useRef(null as HTMLDivElement | null)
  const clientsRef = React.useRef(null as HTMLDivElement | null)
  const preRef = React.useRef(null as HTMLDivElement | null)
  const countRef = React.useRef(null as HTMLSpanElement | null)
  const [pre, setPre] = React.useState(true as boolean)
  const [sheet, setSheet] = React.useState(0 as number)

  useIso(() => {
    const root = props.rootRef.current
    const hero = heroRef.current
    const cv = cvRef.current
    const glc = glRef.current
    const fig = figRef.current
    if (!root || !hero || !cv || !glc || !fig) return
    const g = cv.getContext("2d")
    if (!g) return
    const reduced = prefersReduced()
    let fr = null as ReturnType<typeof fieldRenderer>
    let W = 0
    let H = 0
    let dpr = 1
    let field = makeField(1, 1, 7)
    let fieldN = 0
    let cam: Cam = introCam(1, 1)
    let start: Cam = cam
    let figH = 50
    let t = reduced ? INTRO_END : 0
    let copyShown = false
    let done = false
    let waitFont = 0
    let spin = 0
    let es = 0
    let esT = 0
    let ex = 0
    let ey = 0
    const ripples: number[] = []
    let clock = 0
    let raf = 0
    let last = 0
    let inView = true

    if (reduced) {
      root.setAttribute("data-hero", "in")
      setPre(false)
      setSheet(1)
    } else {
      root.setAttribute("data-hero", "pre")
      root.setAttribute("data-lock", "1")
    }

    const measure = () => {
      const hr = hero.getBoundingClientRect()
      W = Math.max(1, hr.width)
      H = Math.max(1, hr.height)
      root.toggleAttribute("data-compact", root.getBoundingClientRect().height < 520)
      dpr = Math.min(1.5, window.devicePixelRatio || 1)
      cv.width = Math.round(W * dpr)
      cv.height = Math.round(H * dpr)
      glc.width = cv.width
      glc.height = cv.height
      const n = W < 700 ? 24000 : W < 1200 ? 60000 : 90000
      if (n !== fieldN) {
        field = makeField(n, 11, 8)
        fieldN = n
        if (fr) fr.dispose()
        fr = fieldRenderer(glc, field, 0.0085)
      }
      // layout offsets, not rects: the copy is still translated by its build-in while this runs
      const cta = ctaRef.current
      const copy = copyRef.current
      const cl = clientsRef.current
      const ctaBottom = cta && copy ? copy.offsetTop + cta.offsetTop + cta.offsetHeight : H * 0.4
      const apex = ctaBottom + (root.hasAttribute("data-compact") ? 12 : 22)
      const ground = cl && cl.offsetHeight > 0 ? cl.offsetTop - 8 : H - 10
      figH = clamp(H * 0.058, 34, 62)
      cam = heroCam(W, H, apex, Math.max(ground, apex + figH * 2.6))
      start = introCam(W, H)
      fig.style.setProperty("--fh", figH.toFixed(1) + "px")
      fig.style.setProperty("--fw", (figH * 0.36).toFixed(1) + "px")
    }

    const frame = (now: number) => {
      raf = 0
      const raw = last ? clamp((now - last) / 1000, 0, 0.25) : 0
      const dt = Math.min(raw, 0.05)
      last = now
      clock += dt
      if (!done) {
        const fontOk = typeof document === "undefined" || !document.fonts || document.fonts.check("500 14px 'Instrument Sans'")
        if (fontOk || waitFont > 0.6) t += raw
        else waitFont += dt
      }
      const st = introState(t)
      if (st.copy && !copyShown) {
        copyShown = true
        root.setAttribute("data-hero", "in")
      }
      if (st.done && !done) {
        done = true
        root.removeAttribute("data-lock")
        setPre(false)
      }
      if (!reduced) spin += dt * (0.05 + 0.05 * (1 - st.tilt))
      es = damp(es, reduced ? 0 : esT, dt, 0.35)
      for (let i = ripples.length - 1; i >= 0; i--) if (clock - ripples[i] > 2.6) ripples.splice(i, 1)
      const c = st.tilt >= 1 ? cam : lerpCam(start, cam, st.tilt)
      drawGround(g, dpr, W, H, c, smooth(0.08, 0.7, st.tilt))
      if (fr) fr.draw(W, H, dpr, c, { spin, unwind: st.unwind, tiltAmt: st.tilt, ex, ey, es, ripples, now: clock })
      // the figure: a dark dot from above, standing up out of its own shadow
      const rise = st.rise
      if (rise < 1 && st.unwind > 0) {
        g.globalAlpha = (1 - rise) * clamp(t * 3, 0, 1)
        g.fillStyle = "#0b1226"
        g.beginPath()
        g.ellipse(c.cx, c.cy, 5, 5 * (0.6 + 0.4 * c.k), 0, 0, Math.PI * 2)
        g.fill()
        g.globalAlpha = 1
      }
      if (rise > 0) {
        const sh = g.createRadialGradient(c.cx + figH * 0.22, c.cy, 0, c.cx + figH * 0.22, c.cy, figH * 0.55)
        sh.addColorStop(0, "rgba(6,22,70,.62)")
        sh.addColorStop(1, "rgba(6,22,70,0)")
        g.globalAlpha = rise
        g.fillStyle = sh
        g.save()
        g.translate(c.cx + figH * 0.22, c.cy)
        g.scale(1, 0.16)
        g.translate(-(c.cx + figH * 0.22), -c.cy)
        g.beginPath()
        g.arc(c.cx + figH * 0.22, c.cy, figH * 0.55, 0, Math.PI * 2)
        g.fill()
        g.restore()
        g.fillStyle = "rgba(6,18,58,.75)"
        g.beginPath()
        g.ellipse(c.cx, c.cy + 0.5, figH * 0.15, figH * 0.035, 0, 0, Math.PI * 2)
        g.fill()
        g.globalAlpha = 1
      }
      fig.style.transform = "translate(" + (c.cx - figH * 0.18).toFixed(2) + "px," + (c.cy - figH).toFixed(2) + "px) scaleY(" + Math.max(0.001, rise).toFixed(4) + ")"
      fig.style.opacity = rise > 0 ? "1" : "0"
      if (preRef.current) preRef.current.style.opacity = String(st.overlay)
      if (countRef.current) {
        const n = Math.round(st.count * 100)
        countRef.current.textContent = (n < 10 ? "0" : "") + n
      }
      const moving = !done || es > 0.004 || ripples.length > 0 || !reduced
      if (inView && moving) raf = requestAnimationFrame(frame)
    }
    const kick = () => {
      if (!raf) {
        last = 0
        raf = requestAnimationFrame(frame)
      }
    }

    measure()
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        measure()
        kick()
      })
      ro.observe(hero)
    }
    let io: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((es2) => {
        inView = es2[0] ? es2[0].isIntersecting : true
        if (inView) kick()
      })
      io.observe(hero)
    }
    const onMove = (e: PointerEvent) => {
      const r = hero.getBoundingClientRect()
      ex = e.clientX - r.left
      ey = e.clientY - r.top
      esT = discAt(cam, ex, ey) < cam.rim * 1.04 ? 1 : 0
      kick()
    }
    const onLeave = () => {
      esT = 0
    }
    const onDown = (e: PointerEvent) => {
      if (!done || reduced) return
      const el = e.target as HTMLElement
      if (el.closest("a,button")) return
      const r = hero.getBoundingClientRect()
      if (discAt(cam, e.clientX - r.left, e.clientY - r.top) > cam.rim) return
      ripples.push(clock)
      if (ripples.length > 4) ripples.shift()
      kick()
    }
    hero.addEventListener("pointermove", onMove)
    hero.addEventListener("pointerleave", onLeave)
    hero.addEventListener("pointerdown", onDown)
    const skip = () => {
      if (done) return
      t = INTRO_END
      kick()
    }
    props.apiRef.current = { skip }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") skip()
    }
    window.addEventListener("keydown", onKey)
    let fontsOff = () => {}
    if (document.fonts && document.fonts.addEventListener) {
      const onFonts = () => {
        measure()
        kick()
      }
      document.fonts.addEventListener("loadingdone", onFonts)
      fontsOff = () => document.fonts.removeEventListener("loadingdone", onFonts)
    }
    let sheetTimers: number[] = []
    if (reduced) {
      sheetTimers = [window.setTimeout(() => setSheet(2), 650), window.setTimeout(() => setSheet(0), 1500)]
    }
    kick()
    return () => {
      if (raf) cancelAnimationFrame(raf)
      if (fr) fr.dispose()
      if (ro) ro.disconnect()
      if (io) io.disconnect()
      hero.removeEventListener("pointermove", onMove)
      hero.removeEventListener("pointerleave", onLeave)
      hero.removeEventListener("pointerdown", onDown)
      window.removeEventListener("keydown", onKey)
      fontsOff()
      sheetTimers.forEach((x) => clearTimeout(x))
      props.apiRef.current = null
      root.removeAttribute("data-lock")
    }
  }, [])

  return (
    <section className="sp-hero" ref={heroRef} aria-label="Kedhareswer">
      <canvas className="sp-cv" ref={cvRef} aria-hidden="true" />
      <canvas className="sp-cv" ref={glRef} aria-hidden="true" />
      <div className="sp-grain" aria-hidden="true" />
      <div className="sp-mottle" aria-hidden="true" />
      <svg className="sp-fig" ref={figRef} viewBox="0 0 20 56" aria-hidden="true" style={{ opacity: 0 }}>
        <circle cx="10" cy="5.6" r="4.3" fill="#0b1226" />
        <path d="M4.6 12.6C6 10.9 14 10.9 15.4 12.6L16.6 31.5 14.4 31.8 13.9 55.6H10.9L10.3 34H9.7L9.1 55.6H6.1L5.6 31.8 3.4 31.5Z" fill="#0b1226" />
      </svg>
      <nav className="sp-nav sp-rv" aria-label="Main" style={{ ["--d" as string]: "0s" } as React.CSSProperties}>
        <a className="sp-brand" href="#top" onClick={(e) => (e.preventDefault(), props.onGo("top"))}>
          <Mark />
          Kedhareswer
        </a>
        <div className="sp-links">
          <a href="#agent" onClick={(e) => (e.preventDefault(), props.onGo("agent"))}>
            Agent
          </a>
          <a href="#work" onClick={(e) => (e.preventDefault(), props.onGo("work"))}>
            Work
          </a>
          <a href="#contact" onClick={(e) => (e.preventDefault(), props.onGo("contact"))}>
            Contact
          </a>
        </div>
        <a className="sp-hello" href={"mailto:" + EMAIL}>
          Say hello
        </a>
      </nav>
      <div className="sp-copy" ref={copyRef}>
        <h1 className="sp-h1">
          <span className="sp-l">
            <span style={{ ["--d" as string]: ".08s" } as React.CSSProperties}>Your AI designer for</span>
          </span>
          <span className="sp-l">
            <span style={{ ["--d" as string]: ".22s" } as React.CSSProperties}>the calmest product</span>
          </span>
        </h1>
        <p className="sp-sub sp-rv" style={{ ["--d" as string]: ".45s" } as React.CSSProperties}>
          Kedhareswer designs and builds AI interfaces that stay still while everything around them spins.
        </p>
        <div className="sp-ctas sp-rv" ref={ctaRef} style={{ ["--d" as string]: ".6s" } as React.CSSProperties}>
          <button type="button" className="sp-btn sp-primary" onClick={() => props.onGo("agent", 0)}>
            Ask my agent
          </button>
          <button type="button" className="sp-btn sp-ghost" onClick={() => props.onGo("work")}>
            See the work
          </button>
        </div>
      </div>
      <div className="sp-clients sp-rv" ref={clientsRef} style={{ ["--d" as string]: ".8s" } as React.CSSProperties} aria-label="Clients">
        {CLIENT_GLYPHS.map((gl, i) => (
          <span className="sp-client" key={i}>
            <svg viewBox="0 0 18 18" aria-hidden="true">
              {gl}
            </svg>
            Client {i + 1}
          </span>
        ))}
      </div>
      {pre ? (
        <div className="sp-pre" ref={preRef}>
          <div className="sp-pre-row" aria-live="off">
            <span>Finding the still point</span>
            <span className="sp-count" ref={countRef}>
              00
            </span>
          </div>
          <button type="button" className="sp-skip" onClick={() => props.apiRef.current && props.apiRef.current.skip()}>
            Skip intro
          </button>
        </div>
      ) : null}
      {sheet ? (
        <div className="sp-sheet" style={{ opacity: sheet === 1 ? 1 : 0 }} aria-hidden="true">
          <Mark />
        </div>
      ) : null}
    </section>
  )
}

// ---------------------------------------------------------------- agent switchboard
type Wire = { side: "l" | "r"; j: number; x1: number; y1: number; x2: number; y2: number; nodes: number[][] }
export type AgentApi = { ask: (a: number) => void }

function Agent(props: { apiRef: { current: AgentApi | null } }) {
  const graphRef = React.useRef(null as HTMLDivElement | null)
  const cardRef = React.useRef(null as HTMLDivElement | null)
  const pillRefs = React.useRef([] as (HTMLButtonElement | null)[])
  const pulseRef = React.useRef(null as SVGCircleElement | null)
  const wiresRef = React.useRef([] as Wire[])
  const timers = React.useRef([] as number[])
  const animRef = React.useRef(0 as number)
  const [wires, setWires] = React.useState([] as Wire[])
  const [active, setActive] = React.useState(0 as number)
  const [typing, setTyping] = React.useState(false as boolean)
  const [asked, setAsked] = React.useState(QA[0].q as string)
  const [lit, setLit] = React.useState([0] as number[])
  const [text, setText] = React.useState("" as string)

  useIso(() => {
    const graph = graphRef.current
    const card = cardRef.current
    if (!graph || !card) return
    const layout = () => {
      const gr = graph.getBoundingClientRect()
      const cr = card.getBoundingClientRect()
      if (gr.width < 760) {
        wiresRef.current = []
        setWires([])
        return
      }
      const out: Wire[] = []
      const fr = [0.4, 0.46, 0.54, 0.6]
      for (let i = 0; i < 8; i++) {
        const el = pillRefs.current[i]
        if (!el) continue
        const side = i < 4 ? "l" : "r"
        const j = i % 4
        const pr = el.getBoundingClientRect()
        const px = pr.left + pr.width / 2 - gr.left
        const py = pr.top + pr.height / 2 - gr.top
        const cx = (side === "l" ? cr.left : cr.right) - gr.left
        const cy = cr.top - gr.top + cr.height * fr[j]
        const edge = side === "l" ? 0 : gr.width
        const s = (edge - cx) / (px - cx || 1)
        const ex2 = cx + (px - cx) * s
        const ey2 = cy + (py - cy) * s
        const nodes = [
          [cx, cy, 4.5],
          [(cx + px) / 2, (cy + py) / 2, 3.5],
        ]
        if (Math.abs(ex2 - px) > 90) nodes.push([(px + ex2) / 2, (py + ey2) / 2, 3.5])
        out.push({ side, j, x1: cx, y1: cy, x2: ex2, y2: ey2, nodes })
      }
      wiresRef.current = out
      setWires(out)
    }
    layout()
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(layout)
      ro.observe(graph)
    }
    return () => {
      if (ro) ro.disconnect()
    }
  }, [])

  React.useEffect(() => () => {
    timers.current.forEach((x) => clearTimeout(x))
    if (animRef.current) cancelAnimationFrame(animRef.current)
  }, [])

  const pulse = (fromX: number, fromY: number, toX: number, toY: number, ms: number, done: () => void) => {
    const c = pulseRef.current
    if (animRef.current) cancelAnimationFrame(animRef.current)
    if (!c || prefersReduced()) {
      done()
      return
    }
    const t0 = performance.now()
    const step = (now: number) => {
      const p = clamp((now - t0) / ms, 0, 1)
      const e = easeInOut(p)
      c.setAttribute("cx", String(fromX + (toX - fromX) * e))
      c.setAttribute("cy", String(fromY + (toY - fromY) * e))
      c.setAttribute("opacity", String(Math.min(1, p * 6, (1 - p) * 6 + 0.2)))
      if (p < 1) animRef.current = requestAnimationFrame(step)
      else {
        animRef.current = 0
        c.setAttribute("opacity", "0")
        done()
      }
    }
    animRef.current = requestAnimationFrame(step)
  }

  const pillCentre = (i: number): number[] | null => {
    const el = pillRefs.current[i]
    const graph = graphRef.current
    if (!el || !graph) return null
    const gr = graph.getBoundingClientRect()
    const pr = el.getBoundingClientRect()
    return [pr.left + pr.width / 2 - gr.left, pr.top + pr.height / 2 - gr.top]
  }

  const ask = (a: number, q: string, fromLeft: number) => {
    timers.current.forEach((x) => clearTimeout(x))
    timers.current = []
    const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, prefersReduced() ? 0 : ms))
    const answer = () => {
      setActive(a)
      setAsked(q)
      setTyping(true)
      later(720, () => {
        setTyping(false)
        const ri = RIGHT.findIndex((r) => r.a === a)
        const w = wiresRef.current.find((x) => x.side === "r" && x.j === ri)
        const pc = ri >= 0 ? pillCentre(4 + ri) : null
        if (ri < 0) return
        if (w && pc) later(260, () => pulse(w.x1, w.y1, pc[0], pc[1], 520, () => setLit((l) => (l.includes(ri) ? l : l.concat(ri)))))
        else setLit((l) => (l.includes(ri) ? l : l.concat(ri)))
      })
    }
    const w = fromLeft >= 0 ? wiresRef.current.find((x) => x.side === "l" && x.j === fromLeft) : null
    const pc = fromLeft >= 0 ? pillCentre(fromLeft) : null
    if (w && pc) pulse(pc[0], pc[1], w.x1, w.y1, 520, answer)
    else answer()
  }

  props.apiRef.current = {
    ask: (a: number) => {
      const j = LEFT.findIndex((l) => l.a === a)
      ask(a, QA[a].q, j)
    },
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const q = text.trim()
    if (!q) return
    const a = answerFor(q)
    ask(a < 0 ? 5 : a, q, -1)
    setText("")
  }

  return (
    <section className="sp-agent" id="agent" aria-label="Ask about Kedhareswer">
      <div className="sp-graph" ref={graphRef}>
        <svg className="sp-wires" aria-hidden="true">
          {wires.map((w, i) => (
            <g key={i}>
              <line x1={w.x1} y1={w.y1} x2={w.x2} y2={w.y2} stroke="#2556b8" strokeOpacity=".55" strokeWidth="1.1" />
              {w.nodes.map((n, k) => (
                <circle key={k} cx={n[0]} cy={n[1]} r={n[2]} fill="#0b3a9e" />
              ))}
            </g>
          ))}
          <circle ref={pulseRef} cx="0" cy="0" r="6" fill="#0b3a9e" opacity="0" stroke="#efdfc5" strokeWidth="2" />
        </svg>
        <div className="sp-col" data-side="l">
          {LEFT.map((p, j) => (
            <button
              key={j}
              type="button"
              className="sp-pill"
              ref={(el) => {
                pillRefs.current[j] = el
              }}
              data-faded={p.faded ? "" : undefined}
              data-lit={active === p.a && p.faded ? "" : undefined}
              onClick={() => ask(p.a, QA[p.a].q, j)}
            >
              <span className="sp-ic">
                <Quest />
              </span>
              {QA[p.a].q}
            </button>
          ))}
        </div>
        <div className="sp-card" ref={cardRef}>
          <div className="sp-card-top">
            <span className="sp-av">
              <Mark />
            </span>
            <div>
              <div className="sp-name">Kedhar's agent</div>
              <div className="sp-role">Answers about Kedhareswer</div>
            </div>
            <span className="sp-more" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </div>
          <div className="sp-thread" aria-live="polite">
            {QA.map((qa, i) => (
              <div className="sp-ans" key={i} data-on={active === i ? "" : undefined} data-typing={active === i && typing ? "" : undefined} aria-hidden={active === i ? undefined : true}>
                <div className="sp-q">{active === i ? asked : qa.q}</div>
                <div className="sp-a">
                  <span className="sp-asq">
                    <Mark />
                  </span>
                  <div className="sp-aw">
                    <div className="sp-an">Kedhar's agent</div>
                    <span className="sp-typing" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    <div className="sp-at sp-reply">{qa.title}</div>
                  </div>
                  <div className="sp-list sp-reply">
                    <span className="sp-chip">
                      <i>
                        <Check />
                      </i>
                      {qa.chip}
                    </span>
                    {qa.lines.map((l) => (
                      <span className="sp-li" key={l}>
                        {l}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="sp-card-foot">
            <div className="sp-trial">
              <Spark />
              Free 20-minute intro call
            </div>
            <form className="sp-in" onSubmit={submit}>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write down a question" aria-label="Ask a question about Kedhareswer" />
              <button type="submit" className="sp-send" aria-label="Send">
                <svg viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
                  <path d="M1.5 6.4 12.6 1.4 8.2 12.6 6.6 7.7Z" />
                </svg>
              </button>
            </form>
          </div>
        </div>
        <div className="sp-col" data-side="r">
          {RIGHT.map((p, j) => (
            <button
              key={j}
              type="button"
              className="sp-pill"
              ref={(el) => {
                pillRefs.current[4 + j] = el
              }}
              data-faded={p.faded ? "" : undefined}
              data-lit={lit.includes(j) && p.faded ? "" : undefined}
              onClick={() => ask(p.a, QA[p.a].q, LEFT.findIndex((l) => l.a === p.a))}
            >
              <span className="sp-ic">
                <Check />
              </span>
              {p.text}
            </button>
          ))}
        </div>
      </div>
      <p className="sp-hint">Tap a question, or write your own. The agent only knows about Kedhareswer.</p>
    </section>
  )
}

// ---------------------------------------------------------------- work projector
/** Draws project n's figure into an offscreen canvas of w×h, in white on transparent. */
function drawFigure(g: CanvasRenderingContext2D, n: number, w: number, h: number) {
  g.clearRect(0, 0, w, h)
  const s = Math.min(w / 400, h / 300)
  g.save()
  g.translate((w - 400 * s) / 2, (h - 300 * s) / 2)
  g.scale(s, s)
  g.fillStyle = "#fff"
  g.strokeStyle = "#fff"
  g.lineJoin = "round"
  g.lineCap = "round"
  const rr = (x: number, y: number, ww: number, hh: number, r: number) => {
    g.beginPath()
    g.moveTo(x + r, y)
    g.arcTo(x + ww, y, x + ww, y + hh, r)
    g.arcTo(x + ww, y + hh, x, y + hh, r)
    g.arcTo(x, y + hh, x, y, r)
    g.arcTo(x, y, x + ww, y, r)
    g.closePath()
  }
  if (n === 0) {
    g.lineWidth = 9
    rr(140, 22, 120, 256, 20)
    g.stroke()
    rr(182, 38, 36, 6, 3)
    g.fill()
    rr(158, 70, 66, 24, 9)
    g.fill()
    rr(178, 104, 66, 24, 9)
    g.fill()
    rr(158, 138, 78, 44, 9)
    g.fill()
    g.lineWidth = 5
    rr(156, 232, 66, 24, 10)
    g.stroke()
    g.beginPath()
    g.arc(238, 244, 11, 0, Math.PI * 2)
    g.fill()
  } else if (n === 1) {
    g.lineWidth = 8
    rr(40, 36, 320, 228, 16)
    g.stroke()
    g.beginPath()
    g.moveTo(40, 72)
    g.lineTo(360, 72)
    g.stroke()
    const bars = [70, 120, 92, 150, 118, 168]
    bars.forEach((b, i) => {
      rr(74 + i * 44, 240 - b, 26, b, 5)
      g.fill()
    })
    g.lineWidth = 6
    g.beginPath()
    g.moveTo(70, 150)
    g.lineTo(130, 120)
    g.lineTo(190, 136)
    g.lineTo(250, 96)
    g.lineTo(330, 104)
    g.stroke()
  } else {
    g.font = "600 196px 'Instrument Sans', system-ui, sans-serif"
    g.textBaseline = "alphabetic"
    g.fillText("Aa", 36, 236)
    ;[86, 150, 214].forEach((y) => {
      g.beginPath()
      g.arc(318, y, 24, 0, Math.PI * 2)
      g.fill()
    })
  }
  g.restore()
}

function Work(props: { onAsk: () => void }) {
  const stageRef = React.useRef(null as HTMLDivElement | null)
  const cvRef = React.useRef(null as HTMLCanvasElement | null)
  const barRefs = React.useRef([] as (HTMLSpanElement | null)[])
  const selRef = React.useRef({ i: 0, at: 0, user: false } as { i: number; at: number; user: boolean })
  const [cur, setCur] = React.useState(0 as number)

  useIso(() => {
    const stage = stageRef.current
    const cv = cvRef.current
    if (!stage || !cv) return
    const reduced = prefersReduced()
    let fr = null as ReturnType<typeof freeRenderer>
    let W = 1
    let H = 1
    let dpr = 1
    let N = 0
    let px = new Float32Array(0)
    let py = new Float32Array(0)
    let vx = new Float32Array(0)
    let vy = new Float32Array(0)
    let shade = new Uint8Array(0)
    let tg: Float32Array[] = []
    let raf = 0
    let last = 0
    let inView = false
    let clock = 0
    let mx = -9999
    let my = -9999
    let ms = 0
    let msT = 0
    let switchAt = -9
    let shown = selRef.current.i
    const off = document.createElement("canvas")
    const og = off.getContext("2d", { willReadFrequently: true } as CanvasRenderingContext2DSettings)

    const targets = () => {
      if (!og) return
      off.width = Math.max(1, Math.round(W))
      off.height = Math.max(1, Math.round(H))
      const rnd = rng(5)
      tg = []
      for (let f = 0; f < 3; f++) {
        drawFigure(og, f, off.width, off.height)
        const d = og.getImageData(0, 0, off.width, off.height).data
        const pts: number[] = []
        const step = 2
        for (let y = 0; y < off.height; y += step) for (let x = 0; x < off.width; x += step) if (d[(y * off.width + x) * 4 + 3] > 128) pts.push(x, y)
        const t = new Float32Array(N * 2)
        const m = pts.length / 2
        for (let i = 0; i < N; i++) {
          const k = m ? Math.floor(rnd() * m) : 0
          t[i * 2] = m ? pts[k * 2] + (rnd() - 0.5) * 1.6 : W / 2
          t[i * 2 + 1] = m ? pts[k * 2 + 1] + (rnd() - 0.5) * 1.6 : H / 2
        }
        tg.push(t)
      }
    }
    const measure = () => {
      const r = cv.getBoundingClientRect()
      W = Math.max(1, r.width)
      H = Math.max(1, r.height)
      dpr = Math.min(1.5, window.devicePixelRatio || 1)
      cv.width = Math.round(W * dpr)
      cv.height = Math.round(H * dpr)
      const n = W < 500 ? 1500 : 2400
      if (n !== N) {
        N = n
        const rnd = rng(9)
        px = new Float32Array(N)
        py = new Float32Array(N)
        vx = new Float32Array(N)
        vy = new Float32Array(N)
        shade = new Uint8Array(N)
        for (let i = 0; i < N; i++) {
          const a = rnd() * Math.PI * 2
          const rr = Math.sqrt(rnd()) * Math.min(W, H) * 0.5
          px[i] = W / 2 + Math.cos(a) * rr
          py[i] = H / 2 + Math.sin(a) * rr * 0.6
          shade[i] = rnd() < 0.62 ? 0 : rnd() < 0.6 ? 1 : 2
        }
        if (fr) fr.dispose()
        fr = freeRenderer(cv, shade, ["#efdfc5", "#a9c4ee", "#6f9be0"])
      }
      targets()
      if (reduced) {
        const t = tg[shown]
        for (let i = 0; i < N; i++) {
          px[i] = t[i * 2]
          py[i] = t[i * 2 + 1]
        }
      }
    }
    const frame = (now: number) => {
      raf = 0
      const dt = last ? clamp((now - last) / 1000, 0, 0.05) : 0.016
      last = now
      clock += dt
      const sel = selRef.current
      if (!sel.user && !reduced && clock - sel.at > 6.5) {
        sel.i = (sel.i + 1) % 3
        sel.at = clock
        setCur(sel.i)
      }
      if (sel.i !== shown) {
        shown = sel.i
        switchAt = clock
      }
      const p = clamp((clock - sel.at) / 6.5, 0, 1)
      barRefs.current.forEach((b, i) => {
        if (b) b.style.setProperty("--p", i === sel.i ? (sel.user ? "1" : p.toFixed(3)) : "0")
      })
      ms = damp(ms, msT, dt, 0.25)
      const t = tg[shown]
      if (t) {
        const age = clock - switchAt
        const swirl = age < 0.9 ? (1 - age / 0.9) * 2.4 : 0
        const cx = W / 2
        const cy = H / 2
        const kS = 26
        const damping = Math.exp(-dt * 7.5)
        const rad2 = Math.pow(Math.min(W, H) * 0.16, 2)
        for (let i = 0; i < N; i++) {
          const dx = t[i * 2] - px[i]
          const dy = t[i * 2 + 1] - py[i]
          let ax = dx * kS
          let ay = dy * kS
          if (swirl > 0) {
            const rx = px[i] - cx
            const ry = py[i] - cy
            ax += -ry * swirl * 9 - rx * swirl * 1.2
            ay += rx * swirl * 9 - ry * swirl * 1.2
          }
          if (ms > 0.01) {
            const ex = px[i] - mx
            const ey = py[i] - my
            const d2 = ex * ex + ey * ey
            if (d2 < rad2 * 4) {
              const f = ms * Math.exp(-d2 / rad2)
              ax += (-ey * 14 + ex * 4) * f
              ay += (ex * 14 + ey * 4) * f
            }
          }
          vx[i] = (vx[i] + ax * dt) * damping
          vy[i] = (vy[i] + ay * dt) * damping
          px[i] += vx[i] * dt
          py[i] += vy[i] * dt
        }
      }
      if (fr) fr.draw(W, H, dpr, px, py, W < 500 ? 4.6 : 5.8)
      if (inView && !reduced) raf = requestAnimationFrame(frame)
    }
    const kick = () => {
      if (!raf) {
        last = 0
        raf = requestAnimationFrame(frame)
      }
    }
    measure()
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        measure()
        kick()
      })
      ro.observe(cv)
    }
    let io: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((e) => {
        inView = e[0] ? e[0].isIntersecting : true
        if (inView) kick()
      })
      io.observe(stage)
    } else inView = true
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect()
      mx = e.clientX - r.left
      my = e.clientY - r.top
      msT = 1
      kick()
    }
    const onLeave = () => {
      msT = 0
    }
    cv.addEventListener("pointermove", onMove)
    cv.addEventListener("pointerleave", onLeave)
    let fontsOff = () => {}
    if (document.fonts && document.fonts.addEventListener) {
      const onFonts = () => {
        targets()
        kick()
      }
      document.fonts.addEventListener("loadingdone", onFonts)
      fontsOff = () => document.fonts.removeEventListener("loadingdone", onFonts)
    }
    ;(selRef.current as { kick?: () => void }).kick = kick
    kick()
    return () => {
      if (raf) cancelAnimationFrame(raf)
      if (ro) ro.disconnect()
      if (io) io.disconnect()
      cv.removeEventListener("pointermove", onMove)
      cv.removeEventListener("pointerleave", onLeave)
      fontsOff()
      if (fr) fr.dispose()
    }
  }, [])

  const pick = (i: number) => {
    const s = selRef.current as { i: number; at: number; user: boolean; kick?: () => void }
    s.i = i
    s.user = true
    setCur(i)
    if (s.kick) s.kick()
  }

  return (
    <section className="sp-work" id="work" aria-label="Selected work">
      <div className="sp-head">
        <span className="sp-spark">
          <Spark />
        </span>
        <h2 className="sp-h2">
          Designing <em>smarter</em>
          <br />
          products with AI
        </h2>
        <p className="sp-lede">Three projects, pulled out of the noise. Pick one and watch the dots settle into it.</p>
      </div>
      <div className="sp-proj">
        <div className="sp-stage" ref={stageRef}>
          <div className="sp-grain" aria-hidden="true" />
          <canvas className="sp-scv" ref={cvRef} role="img" aria-label={PROJECTS[cur].title + ", drawn in dots"} />
          <div className="sp-sbar">
            <b>{PROJECTS[cur].title}</b>
            <span>{"0" + (cur + 1) + " / 03"}</span>
          </div>
        </div>
        <div className="sp-pside">
          <div className="sp-plist">
            {PROJECTS.map((p, i) => (
              <button type="button" className="sp-prow" key={p.n} aria-pressed={cur === i} onClick={() => pick(i)}>
                <span className="sp-pnum">{p.n}</span>
                <span className="sp-ptitle">{p.title}</span>
                <span className="sp-pyear">{p.meta.slice(-4)}</span>
                <span className="sp-pmeta">{p.meta.slice(0, -7)}</span>
                <span
                  className="sp-pbar"
                  aria-hidden="true"
                  ref={(el) => {
                    barRefs.current[i] = el
                  }}
                />
              </button>
            ))}
          </div>
          <p className="sp-blurb">{PROJECTS[cur].blurb}</p>
          <button type="button" className="sp-askit" onClick={props.onAsk}>
            Ask the agent what he builds
          </button>
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- footer: wind the spiral
function Footer(props: { onGo: (id: string) => void }) {
  const windRef = React.useRef(null as HTMLDivElement | null)
  const cvRef = React.useRef(null as HTMLCanvasElement | null)
  const glRef = React.useRef(null as HTMLCanvasElement | null)
  const clockRef = React.useRef(null as HTMLSpanElement | null)
  const [risen, setRisen] = React.useState(false as boolean)
  const [copied, setCopied] = React.useState(false as boolean)
  const [val, setVal] = React.useState(30 as number)

  useIso(() => {
    const wind = windRef.current
    const cv = cvRef.current
    const glc = glRef.current
    if (!wind || !cv || !glc) return
    const g = cv.getContext("2d")
    if (!g) return
    const reduced = prefersReduced()
    const field = makeField(48000, 17, 7)
    const fr = fieldRenderer(glc, field, 0.008)
    let W = 1
    let H = 1
    let dpr = 1
    let cam: Cam = introCam(1, 1)
    let fontPx = 100
    let spin = 0
    let vel = 0
    const REST = 0.32
    let wv = REST
    let rise = windRise(REST)
    let idle = 99
    let holdUntil = -1
    let isRisen = false
    let drag = false
    let lastX = 0
    let clock = 0
    let raf = 0
    let last = 0
    let inView = false
    let shownVal = 30

    const fit = () => {
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.font = "500 100px 'Instrument Sans', system-ui, sans-serif"
      const m = g.measureText("Kedhareswer").width || 600
      fontPx = clamp((W * 0.9 * 100) / m, 40, 420)
    }
    const measure = () => {
      const r = wind.getBoundingClientRect()
      W = Math.max(1, r.width)
      H = Math.max(1, r.height)
      dpr = Math.min(1.5, window.devicePixelRatio || 1)
      cv.width = Math.round(W * dpr)
      cv.height = Math.round(H * dpr)
      glc.width = cv.width
      glc.height = cv.height
      cam = fitCam(W, H * 0.5, H * 1.3, Math.max(W * 0.62, 300))
      fit()
    }
    const frame = (now: number) => {
      raf = 0
      const dt = last ? clamp((now - last) / 1000, 0, 0.05) : 0.016
      last = now
      clock += dt
      idle += dt
      if (!drag) {
        vel *= Math.exp(-dt * 2.2)
        if (clock > holdUntil && idle > 1.1) wv = damp(wv, REST, dt, 1.6)
      }
      if (wv >= 0.995 && !isRisen) {
        isRisen = true
        holdUntil = clock + 5
        setRisen(true)
      } else if (isRisen && wv < 0.9) {
        isRisen = false
        setRisen(false)
      }
      spin += dt * (reduced ? 0 : 0.04) + vel * dt
      rise = damp(rise, windRise(wv), dt, 0.22)
      const v = Math.round(wv * 100)
      if (v !== shownVal) {
        shownVal = v
        setVal(v)
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, W, H)
      // the wordmark sits behind the disc and rises out of it as the spiral is wound
      const hz = horizonY(cam, W / 2)
      const cap = fontPx * 0.72
      const base = hz + cap * 1.02 - rise * cap * 1.06
      g.font = "500 " + fontPx.toFixed(1) + "px 'Instrument Sans', system-ui, sans-serif"
      g.textAlign = "center"
      g.textBaseline = "alphabetic"
      g.fillStyle = "#efdfc5"
      g.fillText("Kedhareswer", W / 2, base)
      // the disc, drawn over the letters, with a soft rim where they sink into it
      g.fillStyle = "#efdfc5"
      g.beginPath()
      rimPath(g, cam)
      g.fill()
      const rim = g.createLinearGradient(0, hz, 0, hz + 26)
      rim.addColorStop(0, "rgba(1,40,120,.22)")
      rim.addColorStop(1, "rgba(1,40,120,0)")
      g.fillStyle = rim
      g.fill()
      if (fr) fr.draw(W, H, dpr, cam, { spin, unwind: 1, tiltAmt: 1, ex: 0, ey: 0, es: 0, ripples: [], now: clock })
      const moving = !reduced || drag || Math.abs(vel) > 0.002 || Math.abs(rise - windRise(wv)) > 0.002 || Math.abs(wv - REST) > 0.002
      if (inView && moving) raf = requestAnimationFrame(frame)
    }
    const kick = () => {
      if (!raf) {
        last = 0
        raf = requestAnimationFrame(frame)
      }
    }
    const addWind = (dx: number) => {
      wv = clamp(wv + Math.abs(dx) * 0.0017, 0, 1)
      vel = clamp(vel + dx * 0.02, -4, 4)
      idle = 0
      kick()
    }
    const onDown = (e: PointerEvent) => {
      drag = true
      lastX = e.clientX
      wind.setAttribute("data-drag", "")
      try {
        wind.setPointerCapture(e.pointerId)
      } catch {
        /* capture is best effort */
      }
    }
    const onMove = (e: PointerEvent) => {
      if (!drag) return
      const dx = e.clientX - lastX
      lastX = e.clientX
      addWind(dx)
    }
    const onUp = () => {
      drag = false
      wind.removeAttribute("data-drag")
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "ArrowUp") {
        e.preventDefault()
        addWind(60)
      } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
        e.preventDefault()
        addWind(-60)
      }
    }
    wind.addEventListener("pointerdown", onDown)
    wind.addEventListener("pointermove", onMove)
    wind.addEventListener("pointerup", onUp)
    wind.addEventListener("pointercancel", onUp)
    wind.addEventListener("keydown", onKey)
    measure()
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        measure()
        kick()
      })
      ro.observe(wind)
    }
    let io: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((e) => {
        inView = e[0] ? e[0].isIntersecting : true
        if (inView) kick()
      })
      io.observe(wind)
    } else inView = true
    let fontsOff = () => {}
    if (document.fonts && document.fonts.addEventListener) {
      const onFonts = () => {
        fit()
        kick()
      }
      document.fonts.addEventListener("loadingdone", onFonts)
      fontsOff = () => document.fonts.removeEventListener("loadingdone", onFonts)
    }
    const tick = () => {
      if (clockRef.current) clockRef.current.textContent = fmtIST(Date.now()) + " IST"
    }
    tick()
    const ci = window.setInterval(tick, 15000)
    kick()
    return () => {
      if (raf) cancelAnimationFrame(raf)
      if (ro) ro.disconnect()
      if (io) io.disconnect()
      wind.removeEventListener("pointerdown", onDown)
      wind.removeEventListener("pointermove", onMove)
      wind.removeEventListener("pointerup", onUp)
      wind.removeEventListener("pointercancel", onUp)
      wind.removeEventListener("keydown", onKey)
      fontsOff()
      clearInterval(ci)
      if (fr) fr.dispose()
    }
  }, [])

  const copy = () => {
    const done = () => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(EMAIL).then(done, done)
    else done()
  }

  return (
    <footer className="sp-foot" id="contact">
      <div className="sp-grain" aria-hidden="true" />
      <div className="sp-ftop">
        <h2 className="sp-fh">
          Still here when
          <br />
          you <em>need a calm</em> one
        </h2>
        <div className="sp-mail">
          <span className="sp-mail-l">Write to Kedhareswer</span>
          <a className="sp-mail-a" href={"mailto:" + EMAIL}>
            {EMAIL}
          </a>
          <button type="button" className="sp-copybtn" onClick={copy}>
            {copied ? "Copied" : "Copy email"}
          </button>
        </div>
      </div>
      <div
        className="sp-wind"
        ref={windRef}
        tabIndex={0}
        role="slider"
        aria-label="Wind the spiral to raise the name"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={val}
      >
        <canvas className="sp-wcv" ref={cvRef} aria-hidden="true" />
        <canvas className="sp-wcv" ref={glRef} aria-hidden="true" />
      </div>
      <div className="sp-fbar">
        <div className="sp-fl">
          <span>© 2026 Kedhareswer</span>
          <span className="sp-clock" ref={clockRef} />
        </div>
        <div className="sp-whint" aria-live="polite">
          {risen ? "Hello. The inbox is open." : "Drag the spiral to wind it up"}
        </div>
        <nav aria-label="Footer">
          <a href="#agent" onClick={(e) => (e.preventDefault(), props.onGo("agent"))}>
            Agent
          </a>
          <a href="#work" onClick={(e) => (e.preventDefault(), props.onGo("work"))}>
            Work
          </a>
          <button type="button" className="sp-top" onClick={() => props.onGo("top")}>
            Back to the centre ↑
          </button>
        </nav>
      </div>
    </footer>
  )
}

// ---------------------------------------------------------------- page
export type StillPointTemplateProps = { height?: string }

export function StillPointTemplate(props: StillPointTemplateProps) {
  const height = props.height ?? "100svh"
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const scrollRef = React.useRef(null as HTMLDivElement | null)
  const heroApi = React.useRef(null as HeroApi | null)
  const agentApi = React.useRef(null as AgentApi | null)

  React.useEffect(() => {
    if (document.querySelector("link[data-sp-font]")) return
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = FONT_HREF
    l.setAttribute("data-sp-font", "1")
    document.head.appendChild(l)
  }, [])

  const goTo = React.useCallback((id: string, ask?: number) => {
    const sc = scrollRef.current
    if (!sc) return
    const el = id === "top" ? null : (sc.querySelector("#" + id) as HTMLElement | null)
    const top = el ? el.offsetTop : 0
    sc.scrollTo({ top, behavior: prefersReduced() ? "auto" : "smooth" })
    if (typeof ask === "number") window.setTimeout(() => agentApi.current && agentApi.current.ask(ask), prefersReduced() ? 0 : 750)
  }, [])

  return (
    <div className="sp" ref={rootRef} style={{ height }} data-hero="pre">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="sp-scroll" ref={scrollRef}>
        <Hero rootRef={rootRef} apiRef={heroApi} onGo={goTo} />
        <Agent apiRef={agentApi} />
        <Work onAsk={() => goTo("agent", 0)} />
        <Footer onGo={(id) => goTo(id)} />
      </div>
    </div>
  )
}

export default StillPointTemplate
