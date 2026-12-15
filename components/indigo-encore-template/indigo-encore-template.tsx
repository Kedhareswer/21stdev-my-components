"use client"

import * as React from "react"

/**
 * Indigo Encore: a one-page music-artist landing for Kedhareswer, set at night in indigo, ink and one
 * electric ultramarine. A spinning record counts the set in, then opens the room: its label widens into the
 * hero photograph while the record shrinks and docks as the "View concert" badge, still spinning. The name
 * sinks into the frosted top edge of the next page, which rises as you scroll; the nav bar folds into the menu
 * button. Below: a statement that fills word by word, fact rows that wipe between their own photographs, a
 * shows table that deals in, a scattered merch wall that parallaxes, and a footer name that lifts under the pointer.
 */

const useIso = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

// #region ie-logic
/* Pure helpers: no React, no DOM. Lifted out and run by tests. */
export function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

/** Frame-rate independent approach of a toward b. */
export function damp(a: number, b: number, lambda: number, dt: number): number {
  return lerp(a, b, 1 - Math.exp(-lambda * dt))
}

export function easeInOut(t: number): number {
  const x = clamp(t, 0, 1)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}

/** Sine in-out: eases both ends without the long cubic dwell. */
export function easeSine(t: number): number {
  return 0.5 - Math.cos(Math.PI * clamp(t, 0, 1)) / 2
}

export function easeOut(t: number): number {
  const x = clamp(t, 0, 1)
  return 1 - Math.pow(1 - x, 3)
}

/** The counter on the record's label: 000 to 100. */
export function pad3(n: number): string {
  return String(Math.round(clamp(n, 0, 100))).padStart(3, "0")
}

/** Font size that makes a line measured at 100px fill the available width. */
export function fitFont(widthAt100: number, avail: number): number {
  if (!(widthAt100 > 0) || !(avail > 0)) return 0
  return (avail / widthAt100) * 100
}

/** Radius of a circle centred at (cx, cy) that covers a w x h box. */
export function coverRadius(cx: number, cy: number, w: number, h: number): number {
  return Math.max(Math.hypot(cx, cy), Math.hypot(w - cx, cy), Math.hypot(cx, h - cy), Math.hypot(w - cx, h - cy))
}

export type Disc = { x: number; y: number; d: number }

export function mixDisc(a: Disc, b: Disc, t: number): Disc {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), d: lerp(a.d, b.d, t) }
}

/** How far the count may run: the clock, capped by what has loaded (never stuck past the grace time). */
export function countCap(clockT: number, loaded: number, total: number, graceT: number): number {
  const frac = total > 0 ? loaded / total : 1
  const cap = clockT >= graceT ? 1 : frac
  return clamp(Math.min(easeSine(clockT / 2.2), cap), 0, 1)
}

/** Index of the row whose band [tops[i], tops[i+1]) holds y; -1 above the first. */
export function rowAt(y: number, tops: number[]): number {
  let k = -1
  for (let i = 0; i < tops.length; i++) if (y >= tops[i]) k = i
  return k
}

/** Pointer weight for a footer letter: 1 under the pointer, falling off with distance. */
export function letterPull(letterX: number, pointerX: number, width: number): number {
  if (!(width > 0)) return 0
  const d = (letterX - pointerX) / width
  return Math.exp(-(d * 7) * (d * 7))
}

export function isEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim())
}
// #endregion

const IMG_BASE = "https://kedhar-components.pages.dev/indigo-encore-template/"
const PLATES = ["hero", "show", "row-1", "merch-1", "merch-2", "merch-3", "merch-4"]
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700;800&display=swap"
const FONT = "'Inter Tight', 'Helvetica Neue', Arial, sans-serif"

const SHOWS = [
  { date: "JAN 18, 2027", city: "HYDERABAD, INDIA", venue: "Client 1 Hall" },
  { date: "FEB 06, 2027", city: "BENGALURU, INDIA", venue: "Project 01 Room" },
  { date: "FEB 27, 2027", city: "MUMBAI, INDIA", venue: "Client 2 Stage" },
  { date: "MAR 13, 2027", city: "CHENNAI, INDIA", venue: "Client 3 Loft" },
]

const FACTS = [
  { k: "Practice", alt: "at a studio desk, gloved hands on a synthesizer", v: "Design engineering", t: "Builds interfaces like records: layered by hand, mixed until the motion sits right." },
  { k: "Releases", alt: "holding up two black record sleeves", v: "Project 01 / Project 02", t: "Two long-players of components and templates, out now and still being remixed." },
  { k: "Sound", alt: "beside a stack of loudspeakers", v: "Motion & interaction", t: "Every hover, scroll and hand-off is tuned like a kick drum: felt more than heard." },
  { k: "Based", alt: "on a rooftop above the city at night", v: "India", t: "Working late from India, shipping to screens in every time zone." },
  { k: "Bookings", alt: "walking a backstage corridor past flight cases", v: "Client 1 · Client 2 · Client 3", t: "Taking a few new sessions each season. Write in with a date and a room." },
  { k: "Toolkit", alt: "gloved hands turning the knobs of a mixing console", v: "React · Type · WebGL", t: "React, careful type and a little WebGL, played live and never on autopilot." },
]

const MERCH = [
  { img: "merch-1", label: "Brim hat", price: "₹ 2,400", rate: -0.05 },
  { img: "merch-2", label: "Tour tee", price: "₹ 1,800", rate: 0.04 },
  { img: "merch-3", label: "Long coat", price: "₹ 6,900", rate: -0.06 },
  { img: "merch-4", label: "Side A vinyl", price: "₹ 2,200", rate: 0.06 },
]

const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")"

const EASE = "cubic-bezier(.23,1,.32,1)"
const EASE_IO = "cubic-bezier(.77,0,.175,1)"

const CSS = [
  ".ie-root{container-type:inline-size;container-name:ie;position:relative;overflow:hidden;isolation:isolate;background:var(--ie-ink);color:var(--ie-white);font-family:" + FONT + ";-webkit-font-smoothing:antialiased;--g:clamp(16px,2.4cqw,44px)}",
  ".ie-root *,.ie-root *::before,.ie-root *::after{box-sizing:border-box}",
  ".ie-root a{color:inherit;text-decoration:none}",
  ".ie-root button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}",
  ".ie-root :focus-visible{outline:2px solid var(--ie-accent);outline-offset:3px;border-radius:4px}",
  ".ie-scroll{position:relative;overflow-x:hidden;scrollbar-width:none;overscroll-behavior:contain}",
  ".ie-scroll::-webkit-scrollbar{display:none}",
  ".ie-up{text-transform:uppercase;letter-spacing:.02em}",
  /* hero */
  ".ie-hero{position:relative;overflow:hidden;background:radial-gradient(70% 60% at 50% 42%,#101a4a 0%,#070b22 55%,#04060d 100%)}",
  ".ie-plate{position:absolute;inset:0;overflow:hidden}",
  ".ie-plate img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;object-position:50% 22%;display:block;transform-origin:50% 40%}",
  ".ie-plate::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,6,15,.62) 0%,rgba(4,6,15,0) 20%,rgba(4,6,15,0) 60%,rgba(4,6,15,.3) 82%,rgba(4,6,15,.3) 100%),radial-gradient(120% 90% at 50% 35%,transparent 55%,rgba(3,5,14,.5) 100%)}",
  ".ie-grain{position:absolute;inset:0;pointer-events:none;background-image:" + NOISE + ";opacity:.035;z-index:6}",
  ".ie-bar{position:absolute;top:var(--g);right:var(--g);z-index:15;height:40px;width:var(--bw,40px);border-radius:999px;overflow:hidden;background:rgba(8,12,34,.5);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16);transition:width .7s "+EASE_IO+",background-color .45s ease,box-shadow .45s ease,opacity .6s ease}",
  ".ie-bar nav{position:absolute;right:0;top:0;height:40px;display:flex;align-items:center;gap:26px;padding:0 24px;white-space:nowrap;font-size:11px;font-weight:600;overflow:hidden;max-width:600px;transition:opacity .3s ease .25s,transform .6s "+EASE+" .2s,max-width 0s,padding 0s}",
  ".ie-bar nav a{transition:opacity .2s ease}",
  "@media (hover:hover){.ie-bar nav a:hover{opacity:.62}}",
  ".ie-bar[data-c=true]{width:40px;background:var(--ie-white);box-shadow:0 10px 24px -10px rgba(3,6,20,.55)}",
  ".ie-bar[data-c=true] nav{opacity:0;transform:translateX(16px);pointer-events:none;max-width:0;padding:0;transition:opacity .2s ease,transform .3s ease,max-width 0s .7s,padding 0s .7s}",
  ".ie-burger{position:absolute;inset:0;display:grid !important;place-items:center;color:var(--ie-ink) !important;opacity:0;pointer-events:none;transition:opacity .2s ease}",
  ".ie-bar[data-c=true] .ie-burger{opacity:1;pointer-events:auto;transition:opacity .3s ease .4s}",
  ".ie-burger:active svg{transform:scale(.9)}",
  ".ie-menu-btn{width:40px;height:40px;border-radius:50%;background:var(--ie-white) !important;color:var(--ie-ink) !important;display:grid;place-items:center;transition:transform .16s " + EASE + "}",
  ".ie-menu-btn:active{transform:scale(.94)}",
  ".ie-gh{position:absolute;top:25%;margin:0;font-size:clamp(22px,3.1cqw,58px);font-weight:500;line-height:1.02;letter-spacing:-.04em;color:rgba(150,168,255,.34);z-index:2;pointer-events:none}",
  ".ie-gh.l{left:var(--g)}",
  ".ie-gh.r{right:var(--g);text-align:right}",
  ".ie-wm{position:absolute;left:var(--g);bottom:calc(var(--g) + 44px);margin:0;display:flex;font-weight:800;line-height:.8;letter-spacing:-.05em;white-space:nowrap;z-index:5;pointer-events:none}",
  ".ie-wl{display:inline-block}",
  ".ie-hero .ie-wl{opacity:0;transform:translateY(.42em);transition:opacity .7s ease,transform 1.1s " + EASE + ";transition-delay:calc(var(--i) * 55ms)}",
  ".ie-hero.ie-in .ie-wl{opacity:1;transform:none}",
  ".ie-fx{opacity:0;transform:translateY(10px);transition:opacity .6s ease,transform .8s " + EASE + ";transition-delay:var(--dl,0ms)}",
  ".ie-in .ie-fx{opacity:1;transform:none}",
  ".ie-frost{position:absolute;left:0;right:0;bottom:0;height:var(--fh,200px);z-index:7;pointer-events:none;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);-webkit-mask-image:linear-gradient(180deg,transparent 0,#000 var(--ff,72px));mask-image:linear-gradient(180deg,transparent 0,#000 var(--ff,72px));background:linear-gradient(180deg,rgba(229,232,239,0) 0,rgba(229,232,239,.14) var(--ff,72px),rgba(229,232,239,.62) calc(100% - 70px),var(--ie-paper) calc(100% - 14px))}",
  ".ie-down{position:absolute;left:50%;bottom:calc(var(--g) * .55);width:44px;height:44px;margin-left:-22px;border-radius:50%;display:grid !important;place-items:center;color:var(--ie-paper-ink) !important;z-index:7}",
  ".ie-down svg{animation:ie-bob 1.8s cubic-bezier(.45,0,.55,1) infinite}",
  "@keyframes ie-bob{0%,100%{transform:translateY(-4px)}50%{transform:translateY(5px)}}",
  /* the record */
  ".ie-root .ie-disc{position:absolute;left:0;top:0;border-radius:50%;z-index:6;will-change:transform;display:block;color:var(--ie-ink)}",
  ".ie-disc-spin{position:absolute;inset:0;border-radius:50%;will-change:transform;background:radial-gradient(circle closest-side,transparent 0 37%,#06070c 37.5% 39.5%,transparent 40%),repeating-radial-gradient(circle closest-side,#0a0b11 0 1.2%,#171923 1.6% 2.1%,#0a0b11 2.5%),#0a0b11;box-shadow:inset 0 0 0 1px rgba(255,255,255,.07),0 28px 60px -22px rgba(0,0,0,.85)}",
  ".ie-disc-ring{position:absolute;left:31%;top:31%;width:38%;height:38%;border-radius:50%;background:radial-gradient(circle closest-side,var(--ie-white) 0 98%,transparent 100%)}",
  ".ie-disc-ring svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}",
  ".ie-disc-ring text{font-family:" + FONT + ";font-weight:700;font-size:7.2px;letter-spacing:1.4px;fill:#8d93ad}",
  ".ie-disc-sheen{position:absolute;inset:0;border-radius:50%;pointer-events:none;background:conic-gradient(from 210deg,transparent 0 6%,rgba(150,170,255,.2) 11%,transparent 17%,transparent 50%,rgba(255,255,255,.13) 58%,transparent 65%);-webkit-mask-image:radial-gradient(circle closest-side,transparent 0 40%,#000 41%);mask-image:radial-gradient(circle closest-side,transparent 0 40%,#000 41%)}",
  ".ie-disc-txt{position:absolute;left:31%;top:31%;width:38%;height:38%;display:grid;place-items:center;text-align:center;pointer-events:none}",
  ".ie-disc-txt>span{grid-area:1/1;transition:opacity .25s ease,filter .25s ease}",
  ".ie-count{font-weight:800;font-size:2.3em;letter-spacing:-.04em;font-variant-numeric:tabular-nums;line-height:1}",
  ".ie-count small{display:block;font-size:.2em;letter-spacing:.14em;font-weight:700;margin-top:.5em;color:#6b718c}",
  ".ie-vc{font-weight:800;font-size:.78em;line-height:1.02;letter-spacing:-.01em;text-transform:uppercase;transform:rotate(-14deg)}",
  ".ie-hide{opacity:0;filter:blur(4px)}",
  ".ie-vc:not(.ie-hide){transition-delay:.25s}",
  "@media (hover:hover){.ie-disc.live:hover .ie-disc-sheen{background:conic-gradient(from 210deg,transparent 0 6%,rgba(150,170,255,.34) 11%,transparent 17%,transparent 50%,rgba(255,255,255,.2) 58%,transparent 65%)}}",
  /* preloader chrome */
  ".ie-pre{position:absolute;inset:0;z-index:8;pointer-events:none;transition:opacity .5s ease}",
  ".ie-pre-t{position:absolute;left:var(--g);bottom:var(--g);font-size:10px;font-weight:600;color:rgba(220,226,255,.7);line-height:1.5}",
  ".ie-skip{position:absolute;right:var(--g);top:var(--g);pointer-events:auto;height:30px;padding:0 14px;border-radius:999px;background:rgba(255,255,255,.08) !important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16);font-size:9.5px !important;font-weight:700 !important;transition:background .2s ease,transform .16s " + EASE + "}",
  ".ie-skip:active{transform:scale(.96)}",
  ".ie-veil{position:absolute;inset:0;z-index:9;background:#04060d;display:grid;place-items:center;font-size:10px;font-weight:600;color:rgba(220,226,255,.7);transition:opacity .6s ease}",
  /* about */
  ".ie-about{position:relative;overflow:hidden;background:var(--ie-paper);color:var(--ie-paper-ink);padding:clamp(56px,6cqw,110px) var(--g) clamp(44px,4.5cqw,84px)}",
  ".ie-state{margin:0;font-size:clamp(26px,3.3cqw,58px);font-weight:500;line-height:.94;letter-spacing:-.035em}",
  ".ie-state::before{content:'/';display:inline-block;width:18.4cqw;color:#9ea2b1;font-weight:300}",
  ".ie-state .ie-fade{color:#8f94a6}",
  ".ie-w{opacity:.16}",
  ".ie-tag{float:right;font-size:10px;font-weight:600;letter-spacing:0;line-height:1;margin:.7em 0 0 12px}",
  ".ie-gw{position:relative;margin:.14em 0 0;font-size:clamp(78px,14cqw,250px);font-weight:800;line-height:.8;letter-spacing:-.055em;color:#fbfcff;white-space:nowrap;will-change:transform}",
  ".ie-gw i{position:absolute;top:.06em;font-style:normal;text-transform:none;font-size:10px;font-weight:600;letter-spacing:0;line-height:1;color:var(--ie-paper-ink)}",
  ".ie-list{position:relative;margin-top:-.2em}",
  ".ie-row{position:relative;display:grid;grid-template-columns:35% 36% 29%;align-items:center;padding:clamp(10px,1.15cqw,20px) 0;box-shadow:inset 0 -1px 0 rgba(20,22,29,.12);transition:box-shadow .35s ease;cursor:default}",
  ".ie-row.on{box-shadow:inset 0 -2px 0 var(--ie-paper-ink)}",
  ".ie-row-k{font-size:clamp(26px,2.55cqw,46px);font-weight:500;letter-spacing:-.035em;line-height:1.05;color:#a3a8b8;transition:color .35s ease}",
  ".ie-row.on .ie-row-k{color:var(--ie-paper-ink)}",
  ".ie-row-v{font-size:9.5px;font-weight:600;line-height:1.3;max-width:13cqw}",
  ".ie-row-t{font-size:9.5px;font-weight:500;line-height:1.35;max-width:30ch}",
  ".ie-hcard{position:absolute;left:0;top:0;width:clamp(120px,12.5cqw,224px);aspect-ratio:1;border-radius:9px;overflow:hidden;pointer-events:none;z-index:3;box-shadow:0 26px 44px -22px rgba(6,10,40,.55),0 2px 6px rgba(6,10,40,.2);transition:opacity .4s ease}",
  ".ie-hcard img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;z-index:0;-webkit-clip-path:inset(100% 0 0 0);clip-path:inset(100% 0 0 0);transform:scale(1.14)}",
  ".ie-hcard img.was{z-index:1;-webkit-clip-path:inset(0 0 0 0);clip-path:inset(0 0 0 0);transform:none;transition:clip-path .62s " + EASE_IO + ",-webkit-clip-path .62s " + EASE_IO + ",transform 1s " + EASE + "}",
  ".ie-hcard img.on{z-index:2;-webkit-clip-path:inset(0 0 0 0);clip-path:inset(0 0 0 0);transform:none;transition:clip-path .62s " + EASE_IO + ",-webkit-clip-path .62s " + EASE_IO + ",transform 1s " + EASE + "}",
  /* shows */
  ".ie-shows{position:relative;background:var(--ie-ink);display:grid;grid-template-columns:36% 1fr;gap:clamp(20px,3.2cqw,60px);padding:clamp(28px,2.6cqw,48px) var(--g) clamp(36px,3.2cqw,60px)}",
  ".ie-frame{position:relative;align-self:start;padding:14px 14px 40px;border-radius:16px;background:#0b0e1a;box-shadow:inset 0 0 0 1px rgba(255,255,255,.07)}",
  ".ie-frame::before{content:'';position:absolute;inset:0;border-radius:16px;background:#080a13;box-shadow:inset 0 0 0 1px rgba(255,255,255,.05);transform:translate(-12px,-10px) rotate(-1.6deg);z-index:-1}",
  ".ie-photo{position:relative;aspect-ratio:4/5;border-radius:10px;overflow:hidden;background:#0c1442}",
  ".ie-photo img{position:absolute;left:0;top:-8%;width:100%;height:116%;max-width:none;object-fit:cover;object-position:50% 70%;will-change:transform}",
  ".ie-frame figcaption{position:absolute;right:16px;bottom:14px;font-size:9px;font-weight:700}",
  ".ie-sright{display:flex;flex-direction:column;justify-content:space-between;min-width:0}",
  ".ie-sh{margin:0;font-weight:800;letter-spacing:-.055em;line-height:.8;font-size:clamp(50px,6.7cqw,124px)}",
  ".ie-sh .u{display:block;text-align:right}",
  ".ie-sh-row{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-top:.1em}",
  ".ie-sh .a{color:var(--ie-accent)}",
  ".ie-more{display:inline-flex;align-items:center;flex:none;font-size:9px;font-weight:700;letter-spacing:.02em}",
  ".ie-more span{height:30px;display:inline-flex;align-items:center;padding:0 26px;border-radius:999px;background:var(--ie-white);color:var(--ie-ink)}",
  ".ie-more i{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--ie-white);color:var(--ie-ink);margin-left:-4px;box-shadow:0 0 0 2px var(--ie-ink);transition:transform .3s " + EASE + "}",
  "@media (hover:hover){.ie-more:hover i{transform:rotate(45deg)}}",
  ".ie-more:active span{transform:scale(.97)}",
  ".ie-table{margin-top:clamp(28px,3.6cqw,64px)}",
  ".ie-th,.ie-tr{display:grid;grid-template-columns:30% 1fr 30%;align-items:center}",
  ".ie-th{font-size:9px;font-weight:600;color:#7d849c;padding:0 12px 14px}",
  ".ie-th span:nth-child(2),.ie-tr .c{text-align:center}",
  ".ie-th span:last-child,.ie-tr .t{text-align:right}",
  ".ie-tr{padding:16px 12px;box-shadow:inset 0 1px 0 rgba(255,255,255,.08);border-radius:2px;transition:background .3s ease}",
  "@media (hover:hover){.ie-tr:hover{background:rgba(255,255,255,.03)}.ie-tr:hover .ie-tk{background:var(--ie-accent);color:#fff}}",
  ".ie-tr .d{font-size:10.5px;font-weight:700}",
  ".ie-tr .c b{display:block;font-size:13.5px;font-weight:700;letter-spacing:-.01em}",
  ".ie-tr .c small{display:block;font-size:9.5px;color:#7d849c;margin-top:3px;text-transform:uppercase}",
  ".ie-tk{display:inline-flex;height:28px;align-items:center;padding:0 18px;border-radius:999px;background:rgba(255,255,255,.2);font-size:8.5px;font-weight:700;transition:background .25s ease,color .25s ease,transform .16s " + EASE + "}",
  ".ie-tk:active{transform:scale(.96)}",
  ".ie-tr{opacity:0;transform:translateY(16px);-webkit-clip-path:inset(0 0 100% 0);clip-path:inset(0 0 100% 0);transition:opacity .6s ease,transform .8s " + EASE + ",clip-path .8s " + EASE + ",background .3s ease;transition-delay:calc(var(--i) * 120ms)}",
  ".ie-table.in .ie-tr{opacity:1;transform:none;-webkit-clip-path:inset(0 0 0 0);clip-path:inset(0 0 0 0)}",
  /* merch */
  ".ie-store{position:relative;background:var(--ie-ink);padding:clamp(30px,3cqw,56px) var(--g) clamp(56px,5cqw,96px)}",
  ".ie-mh{display:grid;grid-template-columns:1fr auto;align-items:end;gap:20px}",
  ".ie-mh h2{margin:0;font-size:clamp(38px,3.9cqw,72px);font-weight:700;line-height:.9;letter-spacing:-.045em}",
  ".ie-mh .r{display:flex;align-items:flex-end;gap:3cqw}",
  ".ie-mh .sl{color:#5c627a;font-weight:300}",
  ".ie-cap{margin:14px 0 0;font-size:9.5px;font-weight:600;line-height:1.35;max-width:46ch}",
  ".ie-mgrid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));column-gap:1cqw;row-gap:.8cqw;margin-top:clamp(40px,3.6cqw,64px)}",
  ".ie-tile{position:relative;aspect-ratio:1/1.05;border-radius:5px;overflow:hidden;background:#0c1442;will-change:transform}",
  ".ie-tile img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;transition:transform .9s " + EASE + "}",
  ".ie-tile figcaption{position:absolute;left:8px;right:8px;bottom:8px;display:flex;justify-content:space-between;padding:7px 10px;border-radius:999px;background:var(--ie-white);color:var(--ie-ink);font-size:9px;font-weight:700;opacity:0;transform:translateY(6px);transition:opacity .3s ease,transform .4s " + EASE + "}",
  "@media (hover:hover){.ie-tile:hover img{transform:scale(1.04)}.ie-tile:hover figcaption{opacity:1;transform:none}}",
  ".ie-tile:focus-within figcaption{opacity:1;transform:none}",
  ".ie-t1{grid-column:1;grid-row:1}.ie-t2{grid-column:2;grid-row:1}.ie-t3{grid-column:4;grid-row:1}.ie-t4{grid-column:3;grid-row:2}",
  ".ie-shop{grid-column:5;grid-row:1;justify-self:end;align-self:start}",
  /* footer */
  ".ie-sign{position:relative;overflow:hidden;color:var(--ie-white);background:radial-gradient(64% 52% at 50% 100%,rgba(61,91,255,.5) 0%,rgba(61,91,255,0) 72%),linear-gradient(180deg,var(--ie-ink) 0%,#08103c 38%,#0c1868 100%)}",
  ".ie-sign .ie-wm{position:relative;left:auto;bottom:auto;padding:clamp(22px,2.6cqw,48px) var(--g) calc(var(--g) * .7);pointer-events:auto}",
  ".ie-sign .ie-wl{transition:transform .5s " + EASE + "}",
  ".ie-cta{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:clamp(28px,4cqw,80px);align-items:end;padding:clamp(64px,6cqw,112px) var(--g) clamp(44px,4.4cqw,80px)}",
  ".ie-cta h2{margin:0;font-size:clamp(44px,5.4cqw,100px);font-weight:800;line-height:.96;letter-spacing:-.055em}",
  ".ie-cta h2 span{display:block;color:#93a5ff}",
  ".ie-form p{margin:0 0 18px;font-size:13px;line-height:1.5;color:rgba(222,228,255,.7);max-width:38ch}",
  ".ie-pill{display:flex;align-items:center;gap:10px;height:60px;padding:6px 6px 6px 24px;border-radius:999px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.2);transition:box-shadow .25s ease,background-color .25s ease}",
  ".ie-pill:focus-within{background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1px rgba(255,255,255,.62)}",
  ".ie-pill:has(input:focus-visible){box-shadow:inset 0 0 0 2px var(--ie-accent)}",
  ".ie-pill[data-bad=true]:has(input:focus-visible){box-shadow:inset 0 0 0 2px #ff9aa9}",
  ".ie-root .ie-pill input:focus-visible{outline:none}",
  ".ie-pill[data-bad=true]{box-shadow:inset 0 0 0 1px #ff9aa9}",
  ".ie-pill input{flex:1;min-width:0;height:100%;background:transparent;border:0;outline:0;color:var(--ie-white);font:500 15px/1 " + FONT + ";letter-spacing:-.01em}",
  ".ie-pill input::placeholder{color:rgba(222,228,255,.5)}",
  ".ie-err{display:block;min-height:16px;margin:8px 0 0 24px;font-size:11px;font-weight:600;color:#ffb3bf}",
  ".ie-submit{flex:none;display:inline-flex !important;align-items:center;gap:12px;height:48px;padding:0 8px 0 22px !important;border-radius:999px;background:var(--ie-white) !important;color:var(--ie-ink) !important;font-size:13px !important;font-weight:700 !important;letter-spacing:-.01em;transition:transform .16s " + EASE + ",background-color .2s ease}",
  ".ie-submit i{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--ie-accent);color:var(--ie-white);transition:transform .35s " + EASE + "}",
  "@media (hover:hover){.ie-submit:hover{background:#e3e8ff !important}.ie-submit:hover i{transform:rotate(45deg)}}",
  ".ie-submit:active{transform:scale(.97)}",
  ".ie-submit svg{width:11px;height:11px}",
  ".ie-ok{display:flex;align-items:center;gap:12px;height:60px;padding:0 24px 0 8px;border-radius:999px;background:var(--ie-white);color:var(--ie-ink);font-size:14px;font-weight:600;animation:ie-okin .5s " + EASE + "}",
  ".ie-ok i{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--ie-accent);color:var(--ie-white)}",
  "@keyframes ie-okin{from{opacity:0;transform:translateY(6px)}}",
  ".ie-meta{display:flex;justify-content:space-between;align-items:center;gap:20px;margin:0 var(--g);padding:20px 0 0;box-shadow:inset 0 1px 0 rgba(255,255,255,.14);font-size:10.5px;font-weight:600}",
  ".ie-meta nav{display:flex;gap:clamp(18px,2.2cqw,36px)}",
  ".ie-meta a{transition:opacity .2s ease}",
  "@media (hover:hover){.ie-meta a:hover{opacity:.6}}",
  /* menu */
  ".ie-menu{position:absolute;inset:0;z-index:20;background:rgba(4,6,15,.82);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);display:flex;flex-direction:column;justify-content:center;padding:0 var(--g);opacity:0;pointer-events:none;transition:opacity .3s ease}",
  ".ie-menu.open{opacity:1;pointer-events:auto}",
  ".ie-menu a{font-size:clamp(40px,8cqw,110px);font-weight:800;letter-spacing:-.05em;line-height:.95;opacity:0;transform:translateY(14px);transition:opacity .4s ease,transform .5s " + EASE + ",color .2s ease;transition-delay:calc(var(--i) * 50ms)}",
  ".ie-menu.open a{opacity:1;transform:none}",
  "@media (hover:hover){.ie-menu a:hover{color:var(--ie-accent)}}",
  ".ie-menu-x{position:absolute;right:var(--g);top:var(--g)}",
  /* narrow */
  "@container ie (max-width:900px){.ie-gh{font-size:clamp(20px,3.4cqw,40px)}}",
  "@container ie (max-width:760px){.ie-cta{grid-template-columns:1fr;gap:28px}.ie-form p{max-width:46ch}}",
  "@container ie (max-width:640px){.ie-br{display:none}.ie-gh{display:none}.ie-bar[data-c=false] nav{gap:16px;padding:0 16px}" +
    ".ie-state::before{width:12cqw}.ie-tag{display:none}.ie-row{grid-template-columns:1fr;row-gap:4px;padding:14px 0}.ie-row-v{max-width:none}.ie-row-t{max-width:34ch}.ie-hcard{width:96px}" +
    ".ie-shows{grid-template-columns:1fr}.ie-frame{order:2}.ie-th{padding:0 0 12px}.ie-tr{padding:14px 0;grid-template-columns:28% 1fr 32%}.ie-tr .c b{font-size:11.5px}.ie-tk{padding:0 12px}" +
    ".ie-mh{grid-template-columns:1fr}.ie-mh .r{gap:16px}.ie-mgrid{grid-template-columns:repeat(2,minmax(0,1fr));row-gap:12px;column-gap:12px}.ie-t1{grid-column:1;grid-row:2}.ie-t2{grid-column:2;grid-row:2}.ie-t3{grid-column:1;grid-row:3}.ie-t4{grid-column:2;grid-row:3}.ie-shop{grid-column:1/3;grid-row:1;justify-self:start}" +
    ".ie-cta{grid-template-columns:1fr;gap:32px}.ie-pill{height:54px;padding-left:18px}.ie-submit{height:42px;padding-left:16px !important}.ie-submit i{width:30px;height:30px}.ie-meta{flex-direction:column;align-items:flex-start;gap:14px}.ie-meta nav{gap:18px}.ie-err{margin-left:18px}}",
  ".ie-root[data-short=true] .ie-gh{top:21%;font-size:22px}",
  "@media (prefers-reduced-motion:reduce){.ie-hero .ie-wl,.ie-fx,.ie-tr,.ie-menu a{transform:none !important;filter:none !important;-webkit-clip-path:none !important;clip-path:none !important}.ie-hero .ie-wl{transition:opacity .6s ease}.ie-tile img,.ie-hcard img,.ie-bar{transition:none !important}.ie-down svg{animation:none}}",
].join("\n")

export type IndigoEncoreTemplateProps = {
  /** A definite height: the page scrolls inside it. Default 100svh. */
  height?: string
  /** The artist name on both wordmarks and in the copy. */
  name?: string
  /** Where sign-up, tickets and merch enquiries point. */
  email?: string
  /** Folder the photographs load from (hero.webp, show.webp, ...). */
  imageBase?: string
  /** Load Inter Tight from Google Fonts. Default true. */
  loadFonts?: boolean
  className?: string
}

const ARROW = (
  <svg width="9" height="9" viewBox="0 0 10 10" fill="none" aria-hidden="true">
    <path d="M2 8 8 2M3.2 2H8v4.8" stroke="currentColor" strokeWidth="1.5" />
  </svg>
)

function prefersReduced(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/** Width of a line at 100px in the wordmark face, glyph by glyph (letter-spacing included). */
function measureLine(text: string, weight: number, spacingEm: number): number {
  if (typeof document === "undefined") return 0
  const c = document.createElement("canvas").getContext("2d")
  if (!c) return 0
  c.font = weight + " 100px " + FONT
  let w = 0
  for (const ch of text) w += c.measureText(ch).width + spacingEm * 100
  return w - spacingEm * 100
}

function Wordmark(props: { text: string; size: number; className?: string; refCb?: (el: HTMLElement | null) => void; letterRef?: (i: number, el: HTMLElement | null) => void }) {
  const letters = Array.from(props.text)
  return (
    <p className={"ie-wm ie-up " + (props.className ?? "")} style={{ fontSize: props.size ? props.size + "px" : undefined, letterSpacing: "-.05em", textTransform: "uppercase" }} ref={props.refCb} aria-label={props.text}>
      {letters.map((ch, i) => (
        <span className="ie-wl" key={i} style={{ ["--i" as string]: i } as React.CSSProperties} ref={props.letterRef ? (el) => props.letterRef!(i, el) : undefined} aria-hidden="true">
          {ch}
        </span>
      ))}
    </p>
  )
}

export function IndigoEncoreTemplate(props: IndigoEncoreTemplateProps) {
  const height = props.height ?? "100svh"
  const name = props.name ?? "Kedhareswer"
  const email = props.email ?? "kedhareswer.12110626@gmail.com"
  const base = props.imageBase ?? IMG_BASE
  const src = (k: string) => base + k + ".webp"
  const ringId = "ie-ring-" + React.useId().replace(/[^a-zA-Z0-9]/g, "")

  const root = React.useRef(null as HTMLDivElement | null)
  const scroller = React.useRef(null as HTMLDivElement | null)
  const hero = React.useRef(null as HTMLElement | null)
  const plate = React.useRef(null as HTMLDivElement | null)
  const plateImg = React.useRef(null as HTMLImageElement | null)
  const disc = React.useRef(null as HTMLButtonElement | null)
  const spin = React.useRef(null as HTMLDivElement | null)
  const heroWm = React.useRef(null as HTMLElement | null)
  const gw = React.useRef(null as HTMLParagraphElement | null)
  const list = React.useRef(null as HTMLDivElement | null)
  const hcard = React.useRef(null as HTMLDivElement | null)
  const showImg = React.useRef(null as HTMLImageElement | null)
  const table = React.useRef(null as HTMLDivElement | null)
  const tiles = React.useRef([] as (HTMLElement | null)[])
  const sign = React.useRef(null as HTMLElement | null)
  const footLetters = React.useRef([] as (HTMLElement | null)[])
  const menuBtn = React.useRef(null as HTMLButtonElement | null)
  const menuPanel = React.useRef(null as HTMLDivElement | null)
  const countEl = React.useRef(null as HTMLSpanElement | null)
  const frost = React.useRef(null as HTMLDivElement | null)
  const barNav = React.useRef(null as HTMLElement | null)
  const state = React.useRef(null as HTMLParagraphElement | null)
  const wordEls = React.useRef([] as (HTMLSpanElement | null)[])

  const [size, setSize] = React.useState({ w: 1280, h: 800 })
  const [fs, setFs] = React.useState(0)
  const [phase, setPhase] = React.useState("load" as "load" | "hand" | "done")
  const [reduced, setReduced] = React.useState(false)
  const [built, setBuilt] = React.useState(false)
  const [active, setActive] = React.useState(0)
  const [prevActive, setPrevActive] = React.useState(-1)
  const [collapsed, setCollapsed] = React.useState(false)
  const [barW, setBarW] = React.useState(40)
  const [menu, setMenu] = React.useState(false)
  const [form, setForm] = React.useState({ name: "", email: "" })
  const [bad, setBad] = React.useState({ name: "", email: "" })
  const [sent, setSent] = React.useState("")

  const anim = React.useRef({ t0: 0, count: 0, p: 0, skip: false, loaded: 0, ready: false, fontOk: false, angle: 0, speed: 260 })
  const phaseRef = React.useRef(phase)
  phaseRef.current = phase

  useIso(() => {
    setReduced(prefersReduced())
  }, [])

  React.useEffect(() => {
    if (props.loadFonts === false || typeof document === "undefined") return
    if (document.getElementById("ie-font")) return
    const l = document.createElement("link")
    l.id = "ie-font"
    l.rel = "stylesheet"
    l.href = FONT_HREF
    document.head.appendChild(l)
  }, [props.loadFonts])

  // size + wordmark fit
  useIso(() => {
    const el = root.current
    if (!el) return
    const fit = () => {
      const r = el.getBoundingClientRect()
      setSize({ w: Math.round(r.width), h: Math.round(r.height) })
      const g = Math.min(44, Math.max(16, r.width * 0.024))
      setFs(fitFont(measureLine(name.toUpperCase(), 800, -0.05), r.width - 2 * g))
      const bn = barNav.current
      if (bn && bn.parentElement?.getAttribute("data-c") !== "true") setBarW(Math.ceil(bn.scrollWidth))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    const f = (document as Document & { fonts?: FontFaceSet }).fonts
    f?.addEventListener?.("loadingdone", fit)
    return () => {
      ro.disconnect()
      f?.removeEventListener?.("loadingdone", fit)
    }
  }, [name])

  // re-measure the open bar whenever it opens again (a resize while folded measures nothing)
  useIso(() => {
    const bn = barNav.current
    if (!collapsed && !menu && bn) setBarW(Math.ceil(bn.scrollWidth))
  }, [collapsed, menu, size.w])

  const { w, h } = size
  const short = h <= 520 && w >= 560
  const heroH = Math.max(h, 420)
  const g = Math.min(44, Math.max(16, w * 0.024))

  // where the record docks in the hero, and where it starts
  const geo = React.useMemo(() => {
    const capH = fs * 0.72
    const wmTop = heroH - g - 44 - capH
    const dEnd = clamp(w * 0.125, 84, 200)
    const end: Disc = { x: w - g - dEnd / 2, y: wmTop - dEnd * (w < 640 ? 0.64 : 0.25), d: dEnd }
    const dStart = Math.min(Math.min(w, heroH) * 0.62, 460)
    /* how deep the name sits in the frost at rest: half on desktop, less where the name is small */
    const small = w < 760 || heroH < 520
    const sink = small ? 0.28 : 0.5
    const feather = Math.min(72, capH * (small ? 0.24 : 0.4))
    const start: Disc = { x: w / 2, y: heroH / 2, d: dStart }
    return { start, end, cover: coverRadius(w / 2, heroH / 2, w, heroH), wmh: capH, frost: Math.round(g + 44 + capH * sink + feather), feather: Math.round(feather) }
  }, [w, heroH, g, fs])
  const geoRef = React.useRef(geo)
  geoRef.current = geo

  const placeDisc = React.useCallback((dd: Disc) => {
    const el = disc.current
    if (!el) return
    el.style.width = el.style.height = dd.d + "px"
    el.style.transform = "translate3d(" + (dd.x - dd.d / 2) + "px," + (dd.y - dd.d / 2) + "px,0)"
    el.style.fontSize = dd.d * 0.068 + "px"
  }, [])

  const setReveal = React.useCallback((p: number) => {
    const G = geoRef.current
    const pl = plate.current
    if (!pl) return
    const e = easeOut(clamp(p * 1.08, 0, 1))
    const r = lerp(G.start.d * 0.36, G.cover, e) /* starts under the record, so the plate is painted before it shows */
    const c = "circle(" + r + "px at " + G.start.x + "px " + G.start.y + "px)"
    pl.style.clipPath = c
    pl.style.setProperty("-webkit-clip-path", c)
    if (plateImg.current) plateImg.current.style.transform = "scale(" + lerp(1.08, 1, e) + ")"
  }, [])

  // keep the record where the phase says, also on resize
  useIso(() => {
    const A = anim.current
    if (phase === "done") {
      placeDisc(geo.end)
      setReveal(1)
    } else if (phase === "load") {
      placeDisc(reduced ? geo.end : geo.start)
      setReveal(reduced ? 1 : 0)
      if (!reduced && plate.current) plate.current.style.opacity = "1"
    } else {
      placeDisc(mixDisc(geo.start, geo.end, easeSine(A.p)))
      setReveal(A.p)
    }
  }, [geo, phase, reduced, placeDisc, setReveal])

  // preload the plates and the face; the count waits for them
  React.useEffect(() => {
    const A = anim.current
    let alive = true
    for (const k of PLATES) {
      const im = new Image()
      const done = () => {
        if (alive) A.loaded++
      }
      im.onload = () => (im.decode ? im.decode().then(done, done) : done())
      im.onerror = done
      im.src = src(k)
    }
    const f = (document as Document & { fonts?: FontFaceSet }).fonts
    const t = setTimeout(() => (A.fontOk = true), 2500)
    const poll = () => {
      if (!alive) return
      if (!f || f.check("800 100px 'Inter Tight'")) A.fontOk = true
      else setTimeout(poll, 80)
    }
    poll()
    return () => {
      alive = false
      clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base])

  const finish = React.useCallback(() => {
    const A = anim.current
    A.p = 1
    A.count = 1
    if (countEl.current) countEl.current.firstChild!.nodeValue = "100"
    setBuilt(true)
    setPhase("done")
  }, [])

  const skip = React.useCallback(() => {
    if (phaseRef.current === "done") return
    anim.current.skip = true
    finish()
  }, [finish])

  // the preloader clock: count, hold, hand off
  React.useEffect(() => {
    if (phase === "done") return
    const A = anim.current
    let raf = 0
    let last = 0
    let clockT = 0
    let hold = 0
    const tick = (now: number) => {
      const dt = last ? clamp((now - last) / 1000, 0, 0.05) : 0
      last = now
      if (A.skip) return
      if (phaseRef.current === "load") {
        if (A.fontOk) clockT += dt
        A.count = Math.max(A.count, countCap(clockT, A.loaded, PLATES.length, 4))
        if (countEl.current) countEl.current.firstChild!.nodeValue = pad3(A.count * 100)
        if (A.count >= 1) {
          hold += dt
          if (reduced && hold > 0.15) return finish()
          if (!reduced && hold > 0.18) {
            setPhase("hand")
            phaseRef.current = "hand"
          }
        }
      } else if (phaseRef.current === "hand") {
        A.p = clamp(A.p + dt / 1.45, 0, 1)
        const G = geoRef.current
        placeDisc(mixDisc(G.start, G.end, easeSine(A.p)))
        setReveal(A.p)
        if (A.p > 0.5) setBuilt(true)
        if (A.p >= 1) return finish()
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [phase, reduced, finish, placeDisc, setReveal])

  // Escape skips; scroll stays locked until done
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      if (phaseRef.current !== "done") skip()
      else if (menu) setMenu(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [skip, menu])

  useIso(() => {
    if (phase !== "done" && scroller.current) scroller.current.scrollTop = 0
  }, [phase])

  // menu focus in / out
  const wasOpen = React.useRef(false)
  React.useEffect(() => {
    if (menu) {
      wasOpen.current = true
      const a = menuPanel.current?.querySelector("a")
      ;(a as HTMLElement | null)?.focus()
    } else if (wasOpen.current) {
      wasOpen.current = false
      menuBtn.current?.focus()
    }
  }, [menu])

  // shows table deals in once
  React.useEffect(() => {
    const el = table.current
    if (!el) return
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es)
          if (e.isIntersecting) {
            el.classList.add("in")
            io.disconnect()
          }
      },
      { root: scroller.current, threshold: 0.25 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // one loop: record spin, lerped scroll effects, hover card, footer letters.
  // Layout is read into `lay` only when something resizes; each frame reads scrollTop and writes transforms.
  const ptr = React.useRef({ lx: -1, inList: false, fx: -1, inFoot: false })
  const lay = React.useRef({ ok: false, vh: 0, gwTop: 0, gwH: 0, showTop: 0, showH: 0, tiles: [] as number[], listW: 0, rows: [] as { t: number; b: number }[], cw: 0, letters: [] as number[], footTop: 0, footW: 0, stTop: 0, stH: 0, heroH: 0 })
  const measure = React.useCallback(() => {
    const sc = scroller.current
    if (!sc) return
    const off = (el: HTMLElement | null) => {
      let y = 0
      for (let n = el; n && n !== sc; n = n.offsetParent as HTMLElement | null) y += n.offsetTop
      return y
    }
    const L = lay.current
    L.vh = sc.clientHeight
    if (gw.current) {
      L.gwTop = off(gw.current)
      L.gwH = gw.current.offsetHeight
    }
    const ph = (showImg.current?.parentElement ?? null) as HTMLElement | null
    if (ph) {
      L.showTop = off(ph)
      L.showH = ph.offsetHeight
    }
    L.tiles = tiles.current.map((t) => (t ? off(t) + t.offsetHeight / 2 : 0))
    const li = list.current
    if (li) {
      L.listW = li.offsetWidth
      L.rows = (Array.from(li.querySelectorAll(".ie-row")) as HTMLElement[]).map((r) => ({ t: r.offsetTop, b: r.offsetTop + r.offsetHeight }))
    }
    L.cw = hcard.current?.offsetWidth ?? 0
    L.letters = footLetters.current.map((l) => {
      if (!l) return 0
      const par = l.offsetParent as HTMLElement | null
      return l.offsetLeft + l.offsetWidth / 2 + (par && par !== sign.current ? par.offsetLeft : 0)
    })
    L.footTop = off(sign.current)
    L.stTop = state.current ? off(state.current) : 0
    L.stH = state.current?.offsetHeight ?? 0
    L.heroH = hero.current?.offsetHeight ?? 0
    L.footW = sign.current?.offsetWidth ?? 0
    L.ok = true
  }, [])

  React.useEffect(() => {
    const sc = scroller.current
    if (!sc) return
    const ro = new ResizeObserver(() => (lay.current.ok = false))
    ro.observe(sc)
    for (const c of Array.from(sc.children)) ro.observe(c)
    const f = (document as Document & { fonts?: FontFaceSet }).fonts
    const stale = () => (lay.current.ok = false)
    f?.addEventListener?.("loadingdone", stale)
    return () => {
      ro.disconnect()
      f?.removeEventListener?.("loadingdone", stale)
    }
  }, [])

  React.useEffect(() => {
    const sc = scroller.current
    if (!sc) return
    let raf = 0
    let last = 0
    let sy = sc.scrollTop
    const card = { x: -1, y: -1, r: 0 }
    const pulls = [] as number[]
    const wrote = [] as number[]
    let gwLast = NaN
    let frostLast = -1
    let colLast = false
    const wordOp = [] as number[]
    const tick = (now: number) => {
      const dt = last ? clamp((now - last) / 1000, 0, 0.05) : 0
      last = now
      const A = anim.current
      const R = reduced
      const L = lay.current
      if (!L.ok) measure()
      // record
      const target = R ? 0 : phaseRef.current === "done" ? 46 : 300
      A.speed = damp(A.speed, target, 2.2, dt)
      A.angle = (A.angle + A.speed * dt) % 360
      if (spin.current) spin.current.style.transform = "rotate(" + A.angle.toFixed(2) + "deg)"
      // scroll, eased
      const top = sc.scrollTop
      sy = R ? top : damp(sy, top, 9, dt)
      const vh = L.vh
      // the frosted edge of the next page rises over the name as the hero leaves
      if (frost.current) {
        const base = geoRef.current.frost
        const fh = Math.round(R ? base : Math.min(L.heroH, base + sy * 0.75))
        if (fh !== frostLast) {
          frostLast = fh
          frost.current.style.height = fh + "px"
        }
      }
      const c = top > 40
      if (c !== colLast) {
        colLast = c
        setCollapsed(c)
      }
      // the statement fills word by word
      const n = wordEls.current.length
      if (n) {
        const p = R ? n + 1 : clamp((vh * 0.9 - (L.stTop - sy)) / (L.stH + vh * 0.45), 0, 1) * (n + 2) - 1
        for (let i = 0; i < n; i++) {
          const el = wordEls.current[i]
          if (!el) continue
          const o = Math.round(lerp(0.16, 1, clamp(p - i, 0, 1)) * 100) / 100
          if (wordOp[i] !== o) {
            wordOp[i] = o
            el.style.opacity = String(o)
          }
        }
      }
      if (gw.current) {
        const t = clamp((vh - (L.gwTop - sy)) / (vh + L.gwH), 0, 1)
        const x = R ? 0 : lerp(6, -10, t)
        if (Math.abs(x - gwLast) > 0.005 || gwLast !== gwLast) {
          gwLast = x
          gw.current.style.transform = "translate3d(" + x.toFixed(3) + "cqw,0,0)"
        }
      }
      if (showImg.current) {
        const k = (L.showTop - sy + L.showH / 2 - vh / 2) / vh
        showImg.current.style.transform = R ? "none" : "translate3d(0," + (clamp(k, -1, 1) * -6).toFixed(3) + "%,0)"
      }
      tiles.current.forEach((t, i) => {
        if (!t) return
        const c = (L.tiles[i] ?? 0) - sy - vh / 2
        t.style.transform = R ? "none" : "translate3d(0," + clamp(c * MERCH[i].rate, -26, 26).toFixed(2) + "px,0)"
      })
      // hover card follows the pointer along the active row
      const hc = hcard.current
      const act = L.rows[clamp(activeRef.current, 0, L.rows.length - 1)]
      if (hc && act) {
        const cw = L.cw
        const narrow = L.listW < 600
        const tx = narrow ? L.listW : ptr.current.inList && ptr.current.lx >= 0 ? ptr.current.lx : L.listW * 0.565
        const ty = narrow ? (act.t + act.b) / 2 : act.b
        const nx = clamp(tx, cw / 2, L.listW - cw / 2)
        if (card.x < 0) {
          card.x = nx
          card.y = ty
        }
        const px = card.x
        card.x = R ? nx : damp(card.x, nx, 10, dt)
        card.y = R ? ty : damp(card.y, ty, 12, dt)
        const v = dt > 0 ? (card.x - px) / dt : 0
        card.r = R ? 0 : damp(card.r, clamp(v * 0.012, -7, 7), 8, dt)
        hc.style.transform = "translate3d(" + (card.x - cw / 2).toFixed(2) + "px," + (card.y - cw / 2).toFixed(2) + "px,0) rotate(" + card.r.toFixed(2) + "deg)"
      }
      // footer letters sharpen and lift under the pointer (written only when they change)
      footLetters.current.forEach((l, i) => {
        if (!l) return
        const want = ptr.current.inFoot && !R ? letterPull(L.letters[i] ?? 0, ptr.current.fx, L.footW) : 0
        pulls[i] = damp(pulls[i] ?? 0, want, 7, dt)
        const k = pulls[i] < 0.002 ? 0 : pulls[i]
        if (wrote[i] === k || (wrote[i] !== undefined && Math.abs(wrote[i] - k) < 0.003)) return
        wrote[i] = k
        l.style.transform = k ? "translate3d(0," + (-k * 0.09).toFixed(4) + "em,0)" : ""
        l.style.color = k ? "rgb(" + Math.round(lerp(243, 132, k)) + "," + Math.round(lerp(245, 152, k)) + ",255)" : ""
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [reduced, measure])

  const activeRef = React.useRef(active)
  activeRef.current = active
  const pickRow = (k: number) => {
    if (k === activeRef.current) return
    setPrevActive(activeRef.current)
    activeRef.current = k
    setActive(k)
  }

  const onListMove = (e: React.PointerEvent) => {
    const L = list.current
    if (!L) return
    const r = L.getBoundingClientRect()
    ptr.current.lx = e.clientX - r.left
    ptr.current.inList = e.pointerType === "mouse"
    const k = rowAt(e.clientY - r.top, lay.current.rows.map((x) => x.t))
    if (k >= 0) pickRow(k)
  }

  const go = (id: string) => (e?: React.MouseEvent) => {
    e?.preventDefault()
    setMenu(false)
    const sc = scroller.current
    const el = sc?.querySelector("#" + id) as HTMLElement | null
    if (!sc || !el) return
    sc.scrollTo({ top: el.offsetTop, behavior: reduced ? "auto" : "smooth" })
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const nb = { name: "", email: isEmail(form.email) ? "" : "That email doesn't look right." }
    setBad(nb)
    if (nb.email) {
      ;(root.current?.querySelector("#ie-in-email") as HTMLInputElement | null)?.focus()
      return
    }
    setSent(form.email.trim())
  }

  let wi = 0
  const words = (text: string) =>
    text.split(" ").map((w) => {
      const k = wi++
      return (
        <React.Fragment key={k}>
          <span className="ie-w" ref={(el) => (wordEls.current[k] = el)}>
            {w}
          </span>{" "}
        </React.Fragment>
      )
    })

  const locked = phase !== "done"
  const mail = "mailto:" + email

  const style = {
    height,
    "--ie-ink": "#05070f",
    "--ie-white": "#f3f5fb",
    "--ie-accent": "#3d5bff",
    "--ie-paper": "#e5e8ef",
    "--ie-paper-ink": "#13151d",
  } as React.CSSProperties

  return (
    <div ref={root} className={"ie-root " + (props.className ?? "")} style={style} data-short={short ? "true" : "false"}>
      <style>{CSS}</style>
      <div ref={scroller} className="ie-scroll" style={{ height: "100%", overflowY: locked ? "hidden" : "auto" }} aria-busy={locked}>
        <header ref={hero} id="ie-top" className={"ie-hero" + (built ? " ie-in" : "")} style={{ height: heroH + "px", ["--wmh" as string]: geo.wmh + "px", ["--ff" as string]: geo.feather + "px" } as React.CSSProperties}>
          <div ref={plate} className="ie-plate" style={{ clipPath: "circle(0px at 50% 50%)" }}>
            <img ref={plateImg} src={src("hero")} alt={name + " in an indigo tie-dye mask and wide-brimmed hat, one gloved hand raised"} style={{ maxWidth: "none" }} />
          </div>
          <p className="ie-gh l ie-fx" aria-hidden="true" style={{ ["--dl" as string]: "200ms" } as React.CSSProperties}>
            Songs that keep
            <br />
            humming long
          </p>
          <p className="ie-gh r ie-fx" aria-hidden="true" style={{ ["--dl" as string]: "300ms" } as React.CSSProperties}>
            after the lights
            <br />
            go down
          </p>

          <Wordmark text={name} size={fs} refCb={(el) => (heroWm.current = el)} />

          <button
            ref={disc}
            className={"ie-disc" + (phase === "done" ? " live" : "")}
            aria-label="View concert: upcoming shows"
            tabIndex={phase === "done" ? 0 : -1}
            onClick={phase === "done" ? go("ie-shows") : undefined}
            style={{ pointerEvents: phase === "done" ? "auto" : "none" }}
          >
            <div ref={spin} className="ie-disc-spin">
              <div className="ie-disc-ring">
                <svg viewBox="0 0 100 100" aria-hidden="true">
                  <defs>
                    <path id={ringId} d="M50 50m-41 0a41 41 0 1 1 82 0a41 41 0 1 1-82 0" />
                  </defs>
                  <text>
                    <textPath href={"#" + ringId}>{"SIDE A · " + name.toUpperCase() + " · 33⅓ RPM · INDIGO ·"}</textPath>
                  </text>
                </svg>
              </div>
            </div>
            <div className="ie-disc-sheen" />
            <div className="ie-disc-txt">
              <span className={"ie-count" + (phase === "load" && !reduced ? "" : " ie-hide")} aria-hidden="true">
                <span ref={countEl}>000</span>
                <small>SIDE A</small>
              </span>
              <span className={"ie-vc" + (phase !== "load" || reduced ? "" : " ie-hide")}>
                View
                <br />
                Concert
              </span>
            </div>
          </button>

          <div ref={frost} className="ie-frost" aria-hidden="true" />
          <button className="ie-down ie-fx" onClick={go("ie-about")} aria-label="Scroll to about" style={{ ["--dl" as string]: "640ms" } as React.CSSProperties}>
            <svg width="16" height="22" viewBox="0 0 16 22" aria-hidden="true">
              <path d="M8 1v19M1.5 13.5 8 20l6.5-6.5" stroke="currentColor" strokeWidth="1.8" fill="none" />
            </svg>
          </button>

          {!reduced && (
            <div className="ie-pre" style={{ opacity: phase === "load" ? 1 : 0 }} aria-hidden={phase !== "load"}>
              <p className="ie-pre-t ie-up" style={{ margin: 0 }}>
                {name}
                <br />
                Setting the needle down
              </p>
              {phase === "load" && (
                <button className="ie-skip ie-up" onClick={skip}>
                  Skip intro
                </button>
              )}
            </div>
          )}
          {reduced && phase !== "done" && (
            <div className="ie-veil ie-up" role="status">
              {name} · Loading
              <button className="ie-skip ie-up" onClick={skip} style={{ position: "absolute" }}>
                Skip intro
              </button>
            </div>
          )}
          <div className="ie-grain" />
        </header>

        <section id="ie-about" className="ie-about" aria-label={"About " + name}>
          <p ref={state} className="ie-state">
            <span className="ie-tag">( about the artist )</span>
            {words(name + " is a design engineer")}
            <br className="ie-br" /> {words("who builds interfaces the way")} <span className="ie-fade">{words("( a producer layers a record )")}</span>
            <br className="ie-br" /> {words("slowly, by ear, and loud")}
          </p>
          <p ref={gw} className="ie-gw ie-up" aria-hidden="true">
            By ear - loud - by ear
            <i style={{ left: "16%" }}>take 01 ,</i>
            <i style={{ left: "58%" }}>( side b</i>
          </p>
          <div ref={list} className="ie-list" onPointerMove={onListMove} onPointerLeave={() => (ptr.current.inList = false)}>
            {FACTS.map((f, i) => (
              <div key={f.k} className={"ie-row" + (i === active ? " on" : "")} onPointerDown={() => pickRow(i)} onFocus={() => pickRow(i)} tabIndex={0}>
                <span className="ie-row-k">{f.k}</span>
                <span className="ie-row-v ie-up">{f.v}</span>
                <span className="ie-row-t ie-up">{f.t}</span>
              </div>
            ))}
            <div ref={hcard} className="ie-hcard" aria-hidden="true">
              {FACTS.map((f, i) => (
                <img key={f.k} className={i === active ? "on" : i === prevActive ? "was" : ""} src={src("row-" + (i + 1))} alt={name + " " + f.alt} style={{ maxWidth: "none" }} decoding="async" />
              ))}
            </div>
          </div>
        </section>

        <section id="ie-shows" className="ie-shows" aria-label="Upcoming shows">
          <figure className="ie-frame" style={{ margin: 0 }}>
            <div className="ie-photo">
              <img ref={showImg} src={src("show")} alt={name + " crouched in a pool of cold light"} style={{ maxWidth: "none" }} />
            </div>
            <figcaption className="ie-up">// See you there</figcaption>
          </figure>
          <div className="ie-sright">
            <h2 className="ie-sh ie-up">
              <span className="u">Upcoming</span>
              <span className="ie-sh-row">
                <span className="a">/ Shows</span>
                <a className="ie-more ie-up" href={mail + "?subject=All%20shows"}>
                  <span>See more</span>
                  <i>{ARROW}</i>
                </a>
              </span>
            </h2>
            <div ref={table} className="ie-table" role="table" aria-label="Show dates">
              <div className="ie-th ie-up" role="row">
                <span role="columnheader">Date</span>
                <span role="columnheader">City / Country</span>
                <span role="columnheader">Tickets</span>
              </div>
              {SHOWS.map((s, i) => (
                <div key={s.date} className="ie-tr" role="row" style={{ ["--i" as string]: i } as React.CSSProperties}>
                  <span className="d" role="cell">
                    {s.date}
                  </span>
                  <span className="c" role="cell">
                    <b>{s.city}</b>
                    <small>{s.venue}</small>
                  </span>
                  <span className="t" role="cell">
                    <a className="ie-tk ie-up" href={mail + "?subject=" + encodeURIComponent("Tickets: " + s.city + ", " + s.date)}>
                      Get tickets
                    </a>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="ie-store" className="ie-store" aria-label="Merch">
          <div className="ie-mh">
            <h2>
              Official
              <br />
              merch from
            </h2>
            <div className="r">
              <h2 aria-hidden="true" className="sl">
                //
              </h2>
              <h2>
                {name}
              </h2>
            </div>
          </div>
          <p className="ie-cap ie-up">Merch lives here. Small runs, printed for the people who stayed until the last song.</p>
          <div className="ie-mgrid">
            {MERCH.map((m, i) => (
              <figure key={m.img} ref={(el) => (tiles.current[i] = el)} className={"ie-tile ie-t" + (i + 1)} style={{ margin: 0 }}>
                <a href={mail + "?subject=" + encodeURIComponent("Merch: " + m.label)} aria-label={m.label + ", " + m.price}>
                  <img src={src(m.img)} alt={name + " wearing the " + m.label.toLowerCase()} style={{ maxWidth: "none" }} loading="lazy" />
                </a>
                <figcaption className="ie-up" aria-hidden="true">
                  <span>{m.label}</span>
                  <span>{m.price}</span>
                </figcaption>
              </figure>
            ))}
            <a className="ie-more ie-shop ie-up" href={mail + "?subject=Shop"}>
              <span>Shop now</span>
              <i>{ARROW}</i>
            </a>
          </div>
        </section>

        <footer
          ref={sign}
          id="ie-sign"
          className="ie-sign"
          onPointerMove={(e) => {
            const r = sign.current!.getBoundingClientRect()
            ptr.current.fx = e.clientX - r.left
            ptr.current.inFoot = true
          }}
          onPointerLeave={() => (ptr.current.inFoot = false)}
        >
          <div className="ie-cta">
            <h2>
              Stay close
              <span>to the music.</span>
            </h2>
            <form className="ie-form" onSubmit={submit} noValidate>
              <p>New records, late rooms and tour dates from {name}. One letter a month, nothing else.</p>
              {sent ? (
                <div className="ie-ok" role="status">
                  <i aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M2.5 7.4 5.6 10.4 11.5 3.8" stroke="currentColor" strokeWidth="1.8" />
                    </svg>
                  </i>
                  You're on the list. See you at the next show.
                </div>
              ) : (
                <>
                  <div className="ie-pill" data-bad={bad.email ? "true" : "false"}>
                    <input
                      id="ie-in-email"
                      type="email"
                      placeholder="Your email"
                      aria-label="Your email address"
                      autoComplete="email"
                      value={form.email}
                      aria-invalid={!!bad.email}
                      aria-describedby="ie-err-email"
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                    <button className="ie-submit" type="submit">
                      Join the list
                      <i aria-hidden="true">{ARROW}</i>
                    </button>
                  </div>
                  <span id="ie-err-email" className="ie-err" aria-live="polite">
                    {bad.email}
                  </span>
                </>
              )}
            </form>
          </div>
          <div className="ie-meta ie-up">
            <nav aria-label="Footer">
              <a href="#ie-top" onClick={go("ie-top")}>Home</a>
              <a href="#ie-about" onClick={go("ie-about")}>About</a>
              <a href="#ie-shows" onClick={go("ie-shows")}>Shows</a>
              <a href="#ie-store" onClick={go("ie-store")}>Store</a>
            </nav>
            <a href="#ie-top" onClick={go("ie-top")}>Back to top ↑</a>
          </div>
          <Wordmark text={name} size={fs} letterRef={(i, el) => (footLetters.current[i] = el)} />
        </footer>
      </div>

      <div className="ie-bar" data-c={collapsed || menu ? "true" : "false"} style={{ ["--bw" as string]: barW + "px", opacity: built ? 1 : 0, pointerEvents: built ? "auto" : "none" } as React.CSSProperties}>
        <nav ref={barNav} aria-label="Main" className="ie-up" aria-hidden={collapsed} {...(collapsed ? { inert: "" } : {})}>
          <a href="#ie-about" onClick={go("ie-about")}>About</a>
          <a href="#ie-shows" onClick={go("ie-shows")}>Shows</a>
          <a href="#ie-store" onClick={go("ie-store")}>Store</a>
          <a href="#ie-sign" onClick={go("ie-sign")}>Sign up</a>
        </nav>
        <button ref={menuBtn} className="ie-burger" aria-label="Open menu" aria-expanded={menu} aria-controls="ie-menu" tabIndex={collapsed ? 0 : -1} onClick={() => setMenu(true)}>
          <svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true" style={{ transition: "transform .16s" }}>
            <path d="M0 1h14M0 5h14M0 9h14" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>
      </div>

      <div ref={menuPanel} id="ie-menu" className={"ie-menu" + (menu ? " open" : "")} role="dialog" aria-modal="true" aria-label="Menu" aria-hidden={!menu} {...(menu ? {} : { inert: "" })}>
        <button className="ie-menu-btn ie-menu-x" aria-label="Close menu" onClick={() => setMenu(false)}>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M1 1l10 10M11 1 1 11" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>
        {[
          ["ie-about", "About"],
          ["ie-shows", "Shows"],
          ["ie-store", "Store"],
          ["ie-sign", "Sign up"],
        ].map(([id, label], i) => (
          <a key={id} href={"#" + id} onClick={go(id)} className="ie-up" style={{ ["--i" as string]: i } as React.CSSProperties}>
            {label}
          </a>
        ))}
      </div>
    </div>
  )
}

export default IndigoEncoreTemplate
