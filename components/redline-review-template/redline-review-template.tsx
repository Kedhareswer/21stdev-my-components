"use client"

/**
 * Redline Review — a whole portfolio set as a printed magazine about Kedhareswer, in two inks.
 *
 * Every photograph is printed live on canvas as a halftone: a black screen at 45° and, where the
 * picture is red, a red screen at 15°. The press is the idea, and every section works it:
 * - Preloader: the page starts as the red plate, with crop marks and a black plate sliding into
 *   register under the masthead while the count runs. Then the plate pulls in to become the cover's
 *   red panel and the masthead flies to the header.
 * - Cover: the portrait prints in from the face outwards. Hover it with a printer's loupe.
 * - Selected work: two proofs; hover pulls a finer screen and closes the crop marks.
 * - From the desk: the contents column; open a note and its picture is printed under a red wipe.
 * - Motion: a red banner hangs in a printed arch and answers the pointer like cloth.
 * - Letters: client letters marked up in red pen; accept the edits and the text resets itself.
 * - Subscribe: a reply card that tears off along its perforation when you file it.
 * - Footer: the halftone wordmark footer from the catalogue.
 */
import * as React from "react"
import HalftoneWordmarkFooter from "@/components/ui/halftone-wordmark-footer"

const useIso = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

const PAPER = "#f1ece3"
const INK = "#141210"
const RED = "#c8102e"
const MUTED = "#5b544b"
const OUT = "cubic-bezier(.23,1,.32,1)"
const INOUT = "cubic-bezier(.77,0,.175,1)"

const ASSET = "https://kedhar-components.pages.dev/"
const PHOTO = {
  portrait: ASSET + "crimson-reach-template/kedhar.webp",
  p1: ASSET + "concrete-hall-showroom/work-01.webp",
  p2: ASSET + "film-ridge-gallery-hero/photo-14.webp",
  n1: ASSET + "film-ridge-gallery-hero/photo-07.webp",
  n2: ASSET + "film-ridge-gallery-hero/photo-06.webp",
  n3: ASSET + "film-ridge-gallery-hero/photo-18.webp",
  n4: ASSET + "film-ridge-gallery-hero/photo-15.webp",
  arch: ASSET + "guideline-fan-preloader/arches.webp",
}

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700;800;900&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&family=Caveat:wght@600;700&display=swap"

// #region rr-logic
/* Pure helpers: no React, no DOM. Lifted out and run by tests. */

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

export function smooth(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}

export type InkMode = "mono" | "color" | "key"

/**
 * Separates one RGB pixel (0-255) into ink coverage, each 0-1: k (black plate), r (red plate) and
 * a (how much of the picture is there; "key" drops a saturated red backdrop to 0).
 */
export function separate(r: number, g: number, b: number, mode: InkMode): { k: number; r: number; a: number } {
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  const redness = (r - Math.max(g, b)) / 255
  if (mode === "mono") return { k: clamp01(Math.pow(clamp01((1 - lum) * 1.1 - 0.04), 1.3)), r: 0, a: 1 }
  if (mode === "key") {
    const a = 1 - smooth(0.3, 0.46, redness)
    const t = clamp01((lum - 0.12) / 0.72)
    return { k: a * clamp01(Math.pow(1 - t, 1.55) * 1.05), r: 0, a }
  }
  const v = Math.max(r, g, b) / 255
  const red = clamp01(redness * 1.75 - 0.06)
  return { k: Math.pow(clamp01((1 - v) * 1.15 + (1 - lum) * 0.18 * (1 - red) - 0.05), 1.3), r: red, a: 1 }
}

/** Source rect for drawing an iw x ih image to cover dw x dh, with the focus at fx, fy (0-1). */
export function coverCrop(iw: number, ih: number, dw: number, dh: number, fx: number, fy: number) {
  const s = Math.max(dw / iw, dh / ih)
  const sw = dw / s
  const sh = dh / s
  return { sx: (iw - sw) * clamp01(fx), sy: (ih - sh) * clamp01(fy), sw, sh }
}

/** Dot radius for a coverage, on a screen of this pitch. Full coverage just closes the gaps. */
export function dotRadius(cov: number, pitch: number, gain: number): number {
  return pitch * 0.7 * Math.sqrt(clamp01(cov)) * gain
}

/** Print-in: a dot at normalised distance d from the origin, at time t (0-1), grows in over a band. */
export function waveGain(d: number, t: number): number {
  return clamp01((t * 1.45 - d) / 0.45)
}

/** "007", "100": the press count. */
export function pad3(n: number): string {
  const v = Math.max(0, Math.min(999, Math.round(n)))
  return (v < 10 ? "00" : v < 100 ? "0" : "") + v
}

/** The clip-path inset that shrinks a field covering a w x h viewport onto rect (viewport coords). */
export function insetTo(rect: { left: number; top: number; right: number; bottom: number }, w: number, h: number) {
  const t = Math.max(0, rect.top)
  const l = Math.max(0, rect.left)
  const r = Math.max(0, w - rect.right)
  const b = Math.max(0, h - rect.bottom)
  return "inset(" + t.toFixed(1) + "px " + r.toFixed(1) + "px " + b.toFixed(1) + "px " + l.toFixed(1) + "px)"
}

export function validEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
}

/** Which nav section is current: the last one whose top has passed the line. */
export function activeIndex(tops: number[], line: number): number {
  let k = 0
  for (let i = 0; i < tops.length; i++) if (tops[i] <= line) k = i
  return k
}
// #endregion

const CSS = [
  ".rr{--g:clamp(20px,3.6vw,56px);--rr-ease:" + OUT + ";position:relative;overflow-x:hidden;overflow-y:auto;isolation:isolate;font-family:'Inter Tight','Helvetica Neue',Arial,sans-serif;-webkit-font-smoothing:antialiased;scrollbar-width:none;overscroll-behavior:contain}",
  ".rr::-webkit-scrollbar{display:none}",
  ".rr[data-lock]{overflow-y:hidden}",
  ".rr>*:not(.rr-pre-w){transition:opacity .4s ease}.rr[data-veil]>*:not(.rr-pre-w){opacity:0;transition:none}",
  ".rr *{box-sizing:border-box}",
  ".rr a{color:inherit}",
  ".rr canvas{display:block;max-width:none}",
  ".rr button{font-family:inherit}",
  ".rr .rr-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
  ".rr .rr-in{padding:0 var(--g)}",
  ".rr .rr-cap{font-size:12px;line-height:1.2;font-weight:700;letter-spacing:.2em;text-transform:uppercase}",
  /* header */
  ".rr .rr-head .rr-in{display:flex;align-items:center;gap:clamp(14px,2.4vw,36px);padding-top:clamp(16px,2.6vh,28px);padding-bottom:clamp(14px,2.2vh,22px)}",
  ".rr .rr-mast{font-weight:800;letter-spacing:-.035em;line-height:.9;font-size:clamp(24px,2.3vw,36px);text-decoration:none;color:var(--color-foreground);display:block;flex:none}",
  ".rr .rr-mast span{display:block;white-space:nowrap}",
  ".rr .rr-sq{display:inline-block;width:.24em;height:.24em;margin-left:.08em;background:" + RED + ";vertical-align:baseline}",
  ".rr .rr-vr{flex:none;width:1px;align-self:stretch;background:var(--color-foreground);opacity:.55}",
  ".rr .rr-tag{font-size:11px;line-height:1.5;font-weight:600;letter-spacing:.2em;text-transform:uppercase;max-width:28ch}",
  ".rr .rr-hr{margin-left:auto;display:flex;align-items:center;gap:12px}",
  ".rr .rr-ghost{height:42px;padding:0 20px;border:1.5px solid " + RED + ";background:none;color:" + RED + ";font-size:12px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;cursor:pointer;transition:background-color .2s ease,color .2s ease,transform .16s " + OUT + "}",
  "@media (hover:hover) and (pointer:fine){.rr .rr-ghost:hover{background:" + RED + ";color:" + PAPER + "}}",
  ".rr .rr-ghost:active,.rr .rr-btn:active,.rr .rr-menu:active{transform:scale(.97)}",
  ".rr .rr-menu{display:none;width:42px;height:42px;border:0;background:none;padding:0;cursor:pointer;color:var(--color-foreground)}",
  ".rr .rr-menu svg{display:block;margin:auto}",
  /* sticky nav */
  ".rr .rr-nav{position:sticky;top:0;z-index:40;background:var(--color-background)}",
  ".rr .rr-nav .rr-in{position:relative}",
  ".rr .rr-navrow{position:relative;display:flex;justify-content:space-between;border-top:1.5px solid var(--color-foreground);border-bottom:1.5px solid var(--color-foreground)}",
  ".rr .rr-nl{position:relative;display:block;padding:15px 4px 13px;font-size:13px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;text-decoration:none;transition:color .2s ease}",
  ".rr .rr-nl[aria-current=true]{color:" + RED + "}",
  ".rr .rr-ul{position:absolute;left:0;bottom:-1.5px;height:3px;width:10px;background:" + RED + ";transition:transform .45s " + OUT + ",width .45s " + OUT + "}",
  ".rr .rr-prog{position:absolute;left:0;right:0;bottom:-1.5px;height:1.5px;background:" + RED + ";transform-origin:0 50%;transform:scaleX(0);opacity:.55}",
  /* hero */
  ".rr .rr-hero{position:relative;min-height:max(560px,calc(var(--rr-h,100svh) - var(--rr-top,130px)));display:flex}",
  ".rr .rr-panel{position:absolute;top:0;right:0;bottom:0;left:58%;background:" + RED + ";z-index:1}",
  ".rr .rr-art{position:absolute;top:0;right:0;bottom:0;left:36%;z-index:2}",
  ".rr .rr-art canvas.rr-pc{position:absolute;left:0;top:0;width:100%;height:100%}",
  ".rr .rr-loupe{position:absolute;left:0;top:0;width:168px;height:168px;pointer-events:none;z-index:4;opacity:0;transition:opacity .25s ease}",
  ".rr .rr-loupe[data-on]{opacity:1}",
  ".rr .rr-cover{position:absolute;right:var(--g);bottom:clamp(22px,4vh,44px);z-index:3;color:" + PAPER + ";font-weight:800;letter-spacing:-.03em;line-height:.86;font-size:clamp(30px,3.4vw,62px);text-transform:uppercase;padding-left:.32em;border-left:.12em solid " + PAPER + ";pointer-events:none}",
  ".rr .rr-cover span{display:block}",
  ".rr .rr-cover span:nth-child(2){padding-left:.9em}",
  ".rr .rr-ht{position:relative;z-index:3;display:flex;flex-direction:column;justify-content:center;padding-top:clamp(24px,4vh,48px);padding-bottom:clamp(28px,5vh,56px);width:100%}",
  ".rr .rr-eye{display:flex;align-items:center;gap:12px;margin:0 0 clamp(14px,2.2vh,24px);width:fit-content}",
  /* the text column spans the hero; only its own words take the pointer, so the loupe works on the portrait */
  ".rr .rr-ht,.rr .rr-h1{pointer-events:none}.rr .rr-ht>*:not(.rr-h1),.rr .rr-ln{pointer-events:auto}.rr .rr-ln{width:fit-content}",
  ".rr .rr-eye i{display:block;width:34px;height:3px;background:" + RED + "}",
  ".rr .rr-h1{margin:0;font-weight:800;letter-spacing:-.05em;line-height:.9;font-size:clamp(46px,min(9.2vw,calc((58vw - var(--g) - 24px) / 6.75),calc((var(--rr-h,100svh) - var(--rr-top,130px)) * .2)),172px);color:var(--color-foreground)}",
  ".rr .rr-ln{display:block;overflow:hidden;padding:0 .06em .1em 0;margin-bottom:-.1em}",
  ".rr .rr-ln>span{display:block;white-space:nowrap}",
  ".rr .rr-ln:nth-child(2)>span{padding-left:.62em}",
  ".rr .rr-sub{margin:clamp(16px,2.6vh,28px) 0 0;max-width:34ch;font-family:Newsreader,Georgia,serif;font-size:clamp(18px,1.55vw,24px);line-height:1.36;color:var(--color-foreground)}",
  ".rr .rr-btn{display:inline-flex;align-items:center;gap:14px;height:52px;padding:0 26px;border:0;background:" + RED + ";color:" + PAPER + ";font-size:13px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;text-decoration:none;cursor:pointer;transition:background-color .2s ease,transform .16s " + OUT + "}",
  "@media (hover:hover) and (pointer:fine){.rr .rr-btn:hover{background:#a50d26}.rr .rr-btn:hover .rr-ar{transform:translateX(4px)}}",
  ".rr .rr-ar{display:block;transition:transform .25s " + OUT + "}",
  ".rr .rr-cta{margin-top:clamp(20px,3vh,34px);align-self:flex-start}",
  ".rr [data-in]{opacity:0;translate:0 14px}",
  ".rr [data-in].rr-on{opacity:1;translate:0 0;transition:opacity .6s " + OUT + ",translate .7s " + OUT + "}",
  ".rr .rr-ln>span[data-rise]{translate:0 130%}",
  ".rr .rr-ln>span[data-rise].rr-on{translate:0 0;transition:translate .9s " + OUT + "}",
  /* section heads */
  ".rr .rr-sec{padding:clamp(56px,9vh,104px) 0 0}",
  ".rr .rr-sh{display:flex;align-items:center;gap:18px;margin-bottom:clamp(22px,3.4vh,36px)}",
  ".rr .rr-sh h2{margin:0;font-size:clamp(16px,1.5vw,21px);font-weight:800;letter-spacing:.2em;text-transform:uppercase;white-space:nowrap}",
  ".rr .rr-rule{flex:1;height:1.5px;background:var(--color-foreground);position:relative;min-width:24px}",
  ".rr .rr-rule.rr-red::before{content:'';position:absolute;left:0;top:-1px;width:38px;height:3.5px;background:" + RED + "}",
  ".rr .rr-more{display:inline-flex;align-items:center;gap:10px;font-size:12px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;text-decoration:none;white-space:nowrap;background:none;border:0;padding:6px 0;cursor:pointer;color:var(--color-foreground)}",
  "@media (hover:hover) and (pointer:fine){.rr .rr-more:hover .rr-ar{transform:translateX(4px)}}",
  /* work + desk */
  ".rr .rr-wk{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:0 clamp(24px,3vw,44px)}",
  ".rr .rr-picks{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:clamp(16px,2vw,28px);align-items:start}",
  ".rr .rr-desk{border-left:1.5px solid var(--color-foreground);padding-left:clamp(20px,2.4vw,36px)}",
  ".rr .rr-proof{display:block;text-decoration:none;color:inherit;outline:none}",
  ".rr .rr-pf{position:relative;aspect-ratio:4/3.3;background:var(--color-background)}",
  ".rr .rr-proof:nth-child(2) .rr-pf{aspect-ratio:4/4.1}",
  ".rr .rr-pf canvas{position:absolute;inset:0;width:100%;height:100%}",
  ".rr .rr-cm{position:absolute;width:16px;height:16px;border:0 solid " + RED + ";opacity:0;transition:opacity .3s ease,transform .45s " + OUT + ";pointer-events:none}",
  ".rr .rr-cm.a{left:-10px;top:-10px;border-left-width:1.5px;border-top-width:1.5px;transform:translate(-10px,-10px)}",
  ".rr .rr-cm.b{right:-10px;top:-10px;border-right-width:1.5px;border-top-width:1.5px;transform:translate(10px,-10px)}",
  ".rr .rr-cm.c{left:-10px;bottom:-10px;border-left-width:1.5px;border-bottom-width:1.5px;transform:translate(-10px,10px)}",
  ".rr .rr-cm.d{right:-10px;bottom:-10px;border-right-width:1.5px;border-bottom-width:1.5px;transform:translate(10px,10px)}",
  ".rr .rr-proof[data-hot] .rr-cm{opacity:1;transform:none}",
  ".rr .rr-proof:focus-visible .rr-pf{outline:2px solid " + RED + ";outline-offset:14px}",
  ".rr .rr-kick{margin:16px 0 8px;color:" + RED + "}",
  ".rr .rr-pt{margin:0;font-size:clamp(22px,2vw,32px);line-height:1.04;font-weight:800;letter-spacing:-.03em}",
  ".rr .rr-pd{margin:10px 0 0;font-family:Newsreader,Georgia,serif;font-size:clamp(16px,1.2vw,19px);line-height:1.38;max-width:36ch}",
  ".rr .rr-rows{list-style:none;margin:0;padding:0}",
  ".rr .rr-row{border-bottom:1px solid rgba(20,18,16,.35)}",
  ".rr .rr-row:first-child .rr-rb{padding-top:2px}",
  ".rr .rr-rb{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 18px;width:100%;text-align:left;background:none;border:0;padding:16px 0;cursor:pointer;color:inherit;align-items:start}",
  ".rr .rr-num{font-size:clamp(28px,2.4vw,38px);line-height:.9;font-weight:500;color:" + RED + ";font-variant-numeric:tabular-nums;letter-spacing:-.02em;min-width:1.4em;transition:transform .45s " + OUT + "}",
  ".rr .rr-row[data-open] .rr-num{transform:translateX(4px)}",
  ".rr .rr-rt{display:block;font-size:clamp(16px,1.3vw,19px);line-height:1.15;font-weight:700;letter-spacing:-.01em}",
  ".rr .rr-rm{display:block;margin-top:8px;font-size:11px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:" + MUTED + "}",
  ".rr .rr-rx{display:grid;grid-template-rows:0fr;transition:grid-template-rows .55s " + INOUT + "}",
  ".rr .rr-row[data-open] .rr-rx{grid-template-rows:1fr}",
  ".rr .rr-rx>div{min-height:0;overflow:hidden}",
  ".rr .rr-strip{position:relative;height:clamp(96px,11vw,150px);margin:0 0 16px}",
  ".rr .rr-strip canvas{position:absolute;inset:0;width:100%;height:100%}",
  ".rr .rr-wipe{position:absolute;inset:0;background:" + RED + ";clip-path:inset(0 0 0 100%)}",
  ".rr .rr-row[data-open] .rr-wipe{animation:rr-wipe 1s " + INOUT + " both}",
  "@keyframes rr-wipe{0%{clip-path:inset(0 100% 0 0)}42%{clip-path:inset(0 0 0 0)}58%{clip-path:inset(0 0 0 0)}100%{clip-path:inset(0 0 0 100%)}}",
  /* motion */
  ".rr .rr-mo{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:clamp(24px,4vw,64px);align-items:center}",
  ".rr .rr-arch{position:relative;aspect-ratio:16/11;touch-action:pan-y;cursor:crosshair}",
  ".rr .rr-arch canvas{position:absolute;inset:0;width:100%;height:100%}",
  ".rr .rr-h2{margin:0;font-size:clamp(44px,5.4vw,96px);line-height:.92;font-weight:800;letter-spacing:-.045em}",
  ".rr .rr-h2 span{display:block}",
  ".rr .rr-h2 span:nth-child(2){padding-left:.5em}",
  ".rr .rr-lede{margin:clamp(16px,2.4vh,26px) 0 clamp(22px,3vh,32px);font-family:Newsreader,Georgia,serif;font-size:clamp(18px,1.5vw,23px);line-height:1.38;max-width:32ch}",
  ".rr .rr-hint{margin-top:16px;color:" + MUTED + "}",
  /* letters */
  ".rr .rr-lt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(24px,3vw,48px)}",
  ".rr .rr-letter{margin:0;padding:22px 0 0;overflow-x:clip;border-top:3px solid var(--color-foreground);cursor:default}",
  ".rr .rr-lq{margin:0;font-family:Newsreader,Georgia,serif;font-size:clamp(19px,1.55vw,24px);line-height:2.05}",
  ".rr .rr-del,.rr .rr-ins{position:relative;display:inline-grid;grid-template-columns:1fr;transition:grid-template-columns .6s " + INOUT + "}",
  ".rr .rr-del>span,.rr .rr-ins>span.rr-iw{min-width:0;overflow:hidden;white-space:nowrap}",
  ".rr .rr-strike{position:absolute;left:-2px;right:-2px;top:54%;height:2px;background:" + RED + ";border-radius:2px;clip-path:inset(0 100% 0 0);transition:clip-path .5s " + OUT + ",opacity .3s ease}",
  ".rr [data-marked] .rr-strike{clip-path:inset(0 0 0 0)}",
  ".rr .rr-ins{grid-template-columns:0fr}",
  ".rr .rr-caret{position:absolute;left:0;bottom:.12em;width:12px;margin-left:-6px;height:.62em;color:" + RED + ";opacity:0;transition:opacity .3s ease}",
  ".rr .rr-note{position:absolute;left:0;bottom:1.93em;transform:translateX(-12%) rotate(-3deg);font-family:Caveat,'Segoe Print',cursive;font-weight:700;font-size:.84em;line-height:1;color:" + RED + ";white-space:nowrap;opacity:0;transition:opacity .35s ease}",
  ".rr [data-marked] .rr-caret,.rr [data-marked] .rr-note{opacity:1}",
  ".rr [data-final] .rr-del{grid-template-columns:0fr}",
  ".rr [data-final] .rr-strike{opacity:0}",
  ".rr [data-final] .rr-ins{grid-template-columns:1fr}",
  ".rr [data-final] .rr-caret,.rr [data-final] .rr-note{opacity:0}",
  ".rr .rr-sig{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-top:16px}",
  ".rr .rr-sig b{font-size:15px;font-weight:800;letter-spacing:-.01em}",
  ".rr .rr-st{color:" + RED + ";font-family:Caveat,'Segoe Print',cursive;font-size:22px;font-weight:700;line-height:1;opacity:0;transition:opacity .35s ease}",
  ".rr [data-final] .rr-st{opacity:1}",
  ".rr .rr-tog{border:1.5px solid var(--color-foreground);background:none;height:40px;padding:0 16px;cursor:pointer;color:var(--color-foreground)}",
  ".rr .rr-tog[aria-pressed=true]{background:var(--color-foreground);color:" + PAPER + "}",
  /* subscribe */
  ".rr .rr-sub2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:clamp(24px,5vw,80px);align-items:center;padding-bottom:clamp(64px,10vh,120px)}",
  ".rr .rr-card{display:grid;max-width:560px;width:100%;justify-self:end}",
  ".rr .rr-ct,.rr .rr-done{grid-area:1/1;background:#fbf8f2;border:1.5px solid var(--color-foreground);padding:clamp(20px,2.6vw,32px)}",
  ".rr .rr-ct{position:relative;z-index:2;transform-origin:0 100%;rotate:-1.6deg;box-shadow:0 22px 34px -24px rgba(20,18,16,.5)}",
  ".rr .rr-stampbox{position:absolute;right:clamp(20px,2.6vw,32px);top:clamp(20px,2.6vw,32px);width:76px;height:92px;background:" + RED + ";color:" + PAPER + ";display:flex;flex-direction:column;justify-content:space-between;padding:11px 10px;rotate:4deg;-webkit-mask:linear-gradient(#000 0 0) 5px 5px/calc(100% - 10px) calc(100% - 10px) no-repeat,radial-gradient(circle at 4px 4px,transparent 2.4px,#000 2.9px) 0 0/8px 8px;mask:linear-gradient(#000 0 0) 5px 5px/calc(100% - 10px) calc(100% - 10px) no-repeat,radial-gradient(circle at 4px 4px,transparent 2.4px,#000 2.9px) 0 0/8px 8px}",
  ".rr .rr-stampbox b{font-size:26px;font-weight:800;letter-spacing:-.04em;line-height:.9}",
  ".rr .rr-stampbox i{display:block;width:12px;height:12px;background:" + PAPER + "}",
  ".rr .rr-done{display:flex;flex-direction:column;justify-content:center;gap:12px;background:var(--color-background);border-style:dashed}",
  ".rr .rr-stamp{align-self:flex-start;color:" + RED + ";border:2px solid " + RED + ";padding:8px 14px 6px;transform:rotate(-5deg);font-size:15px;font-weight:800;letter-spacing:.2em;text-transform:uppercase}",
  ".rr .rr-perf{height:0;border-top:2px dashed var(--color-foreground);margin:22px -1px 0;position:relative}",
  ".rr .rr-stub{display:flex;justify-content:space-between;gap:12px;margin-top:14px;color:" + MUTED + "}",
  ".rr .rr-fl{display:block;margin:18px 0 8px}",
  ".rr .rr-fr{display:flex;gap:10px;flex-wrap:wrap}",
  ".rr .rr-inp{flex:1 1 220px;min-width:0;height:52px;border:1.5px solid var(--color-foreground);background:var(--color-background);padding:0 14px;font:500 17px/1 'Inter Tight',Arial,sans-serif;color:var(--color-foreground);border-radius:0}",
  ".rr .rr-inp:focus{outline:2px solid " + RED + ";outline-offset:2px}",
  ".rr .rr-inp[aria-invalid=true]{border-color:" + RED + "}",
  ".rr .rr-err{min-height:20px;margin:8px 0 0;font-size:14px;color:" + RED + "}",
  ".rr .rr-ch{margin:0;font-size:clamp(40px,4.6vw,80px);line-height:.92;font-weight:800;letter-spacing:-.045em}",
  ".rr .rr-foot{display:block;width:100%}.rr .rr-foot .hwf-top{padding-left:var(--g);padding-right:var(--g)}.rr .rr-foot .hwf-rule{margin-left:var(--g);margin-right:var(--g)}",
  /* preloader */
  ".rr .rr-pre-w{position:sticky;top:0;height:0;z-index:100}",
  ".rr .rr-pre{position:absolute;left:0;top:0;width:100%;height:var(--rr-h,100svh);background:" + RED + ";color:" + PAPER + ";cursor:pointer;overflow:hidden}",
  ".rr .rr-pm{position:absolute;left:0;top:0;z-index:2;color:" + PAPER + ";opacity:0;transition:opacity .35s ease;font-weight:800;letter-spacing:-.035em;line-height:.9;white-space:nowrap;pointer-events:none}",
  ".rr .rr-pm[data-on]{opacity:1}.rr .rr-pm span{display:block}",
  ".rr .rr-pk{color:" + INK + "}",
  ".rr .rr-pmark{position:absolute;width:30px;height:30px;color:" + PAPER + ";opacity:.85}",
  ".rr .rr-pcrop{position:absolute;width:26px;height:26px;border:0 solid " + PAPER + ";opacity:.8}",
  ".rr .rr-pbar{position:absolute;left:var(--g);right:var(--g);bottom:clamp(20px,4vh,40px);display:flex;align-items:flex-end;gap:20px}",
  ".rr .rr-pcount{font-size:clamp(44px,6vw,96px);font-weight:800;letter-spacing:-.04em;line-height:.8;font-variant-numeric:tabular-nums}",
  ".rr .rr-pline{display:block;height:2px;background:rgba(241,236,227,.3);position:relative;margin-bottom:6px}",
  ".rr .rr-pline i{position:absolute;inset:0;background:" + PAPER + ";transform-origin:0 50%;transform:scaleX(0)}",
  ".rr .rr-skip{position:absolute;top:clamp(16px,3vh,28px);right:var(--g);height:38px;padding:0 16px;border:1.5px solid " + PAPER + ";background:none;color:" + PAPER + ";cursor:pointer}",
  ".rr .rr-pfade{transition:opacity .25s ease}",
  /* menu dialog */
  ".rr .rr-dlg{position:fixed;inset:0;z-index:120;background:var(--color-background);display:flex;flex-direction:column;padding:24px var(--g)}",
  ".rr .rr-dlg a{display:block;font-size:40px;font-weight:800;letter-spacing:-.04em;line-height:1.15;text-decoration:none;padding:6px 0;border-bottom:1.5px solid var(--color-foreground)}",
  ".rr .rr-dlg .rr-x{align-self:flex-end;margin-bottom:24px}",
  /* layout breakpoints */
  "@media (max-width:1100px){.rr .rr-wk{grid-template-columns:minmax(0,1fr)}.rr .rr-desk{border-left:0;padding-left:0;margin-top:clamp(44px,6vh,64px)}.rr .rr-lt{grid-template-columns:minmax(0,1fr)}.rr .rr-letter{max-width:720px}}",
  "@media (max-width:860px){.rr .rr-navrow .rr-nl{display:none}.rr .rr-navrow{height:0;border-top:0;border-bottom:0}.rr .rr-ul{display:none}.rr .rr-menu{display:block}.rr .rr-tag,.rr .rr-vr{display:none}",
  ".rr .rr-picks{grid-template-columns:minmax(0,1fr)}.rr .rr-mo{grid-template-columns:minmax(0,1fr)}.rr .rr-sub2{grid-template-columns:minmax(0,1fr)}.rr .rr-card{justify-self:stretch}.rr .rr-ghost{display:none}.rr .rr-sh{gap:12px}.rr .rr-sh h2{font-size:14px;letter-spacing:.14em}.rr .rr-more{font-size:11px;letter-spacing:.12em}}",
  /* the cover stacks only on narrow portrait screens; small landscape frames keep the split */
  "@media (max-width:860px) and (max-aspect-ratio:1/1){.rr .rr-hero{flex-direction:column;min-height:0}.rr .rr-ht{padding-bottom:28px}.rr .rr-panel,.rr .rr-art{position:relative;left:auto;right:auto;top:auto;bottom:auto}",
  ".rr .rr-artbox{position:relative;height:min(118vw,560px)}.rr .rr-panel{position:absolute;inset:0 0 0 18%}.rr .rr-art{position:absolute;inset:0}",
  ".rr .rr-h1{font-size:clamp(38px,12vw,92px)}.rr .rr-ln:nth-child(2)>span{padding-left:.36em}.rr .rr-cover{font-size:clamp(28px,9vw,52px)}}",
  "@media (min-width:861px),(min-aspect-ratio:1001/1000){.rr .rr-artbox{display:contents}}",
  /* short landscape frames (21st's 674x420 preview): the whole cover fits the first screen */
  "@media (max-height:520px) and (min-aspect-ratio:1001/1000){.rr .rr-hero{min-height:max(300px,calc(var(--rr-h,100svh) - var(--rr-top,130px)))}.rr .rr-ht{padding-top:14px;padding-bottom:16px}.rr .rr-eye{margin-bottom:10px}.rr .rr-sub{font-size:15px;line-height:1.32;margin-top:12px;max-width:32ch}.rr .rr-cta{margin-top:14px}.rr .rr-btn{height:42px;padding:0 18px;font-size:11px}.rr .rr-cover{display:none}}",
  "@media (prefers-reduced-motion:reduce){.rr [data-in],.rr .rr-ln>span[data-rise]{translate:none!important;transition:opacity .4s ease!important}.rr .rr-row[data-open] .rr-wipe{animation:none}.rr .rr-rx,.rr .rr-del,.rr .rr-ins{transition:none}}",
].join("")

/* ------------------------------------------------------------------ the press */

const TAU = Math.PI * 2
const imgCache: { [src: string]: Promise<HTMLImageElement> } = {}
function loadImg(src: string): Promise<HTMLImageElement> {
  if (!imgCache[src]) {
    imgCache[src] = new Promise((res, rej) => {
      const im = new Image()
      im.crossOrigin = "anonymous"
      im.decoding = "async"
      im.onload = () => res(im)
      im.onerror = rej
      im.src = src
    })
  }
  return imgCache[src]
}

type Plates = { sw: number; sh: number; s: number; k: Float32Array; r: Float32Array; a: Float32Array; knock: HTMLCanvasElement | null }
type Region = { x0: number; y0: number; x1: number; y1: number }
type Place = (w: number, h: number) => { x: number; y: number; w: number; h: number } | null

function makePlates(img: HTMLImageElement, w: number, h: number, mode: InkMode, fx: number, fy: number, place: Place | null): Plates {
  const s = 2
  const sw = Math.max(1, Math.ceil(w / s))
  const sh = Math.max(1, Math.ceil(h / s))
  const c = document.createElement("canvas")
  c.width = sw
  c.height = sh
  const x = c.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D
  x.imageSmoothingEnabled = true
  x.imageSmoothingQuality = "high"
  const pl = place ? place(w, h) : null
  if (pl) {
    x.drawImage(img, pl.x / s, pl.y / s, pl.w / s, pl.h / s)
  } else {
    const cr = coverCrop(img.naturalWidth, img.naturalHeight, sw, sh, fx, fy)
    x.drawImage(img, cr.sx, cr.sy, cr.sw, cr.sh, 0, 0, sw, sh)
  }
  const d = x.getImageData(0, 0, sw, sh).data
  const n = sw * sh
  /* a placed picture fades out at its left, right and top edges, so it never ends on a hard cut */
  const fade = new Float32Array(n).fill(1)
  if (pl) {
    const fw = pl.w * 0.16
    for (let iy = 0; iy < sh; iy++)
      for (let ix = 0; ix < sw; ix++) {
        const px = ix * s
        const py = iy * s
        const e = Math.min(px - pl.x, pl.x + pl.w - px, (py - pl.y) * 1.6)
        fade[iy * sw + ix] = smooth(0, fw, e)
      }
  }
  const k = new Float32Array(n)
  const r = new Float32Array(n)
  const a = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const o = i * 4
    const al = d[o + 3] / 255
    if (al < 0.01) continue
    const sp = separate(d[o], d[o + 1], d[o + 2], mode)
    k[i] = sp.k * al * fade[i]
    r[i] = sp.r * al * fade[i]
    a[i] = sp.a * al * fade[i]
  }
  let knock: HTMLCanvasElement | null = null
  if (mode === "key") {
    knock = document.createElement("canvas")
    knock.width = sw
    knock.height = sh
    const kx = knock.getContext("2d") as CanvasRenderingContext2D
    const id = kx.createImageData(sw, sh)
    for (let i = 0; i < n; i++) {
      id.data[i * 4] = 241
      id.data[i * 4 + 1] = 236
      id.data[i * 4 + 2] = 227
      id.data[i * 4 + 3] = Math.round(clamp01(a[i] * 1.15) * 255)
    }
    kx.putImageData(id, 0, 0)
  }
  return { sw, sh, s, k, r, a, knock }
}

function dots(
  ctx: CanvasRenderingContext2D,
  P: Plates,
  plate: Float32Array,
  w: number,
  h: number,
  pitch: number,
  angle: number,
  color: string,
  gain: ((x: number, y: number) => number) | null,
  rg: Region | null,
) {
  const ca = Math.cos(angle)
  const sa = Math.sin(angle)
  const cx = w / 2
  const cy = h / 2
  const n = Math.ceil(Math.hypot(w, h) / 2 / pitch) + 1
  const R = pitch * 0.7
  const x0 = rg ? rg.x0 - R : -R
  const y0 = rg ? rg.y0 - R : -R
  const x1 = rg ? rg.x1 + R : w + R
  const y1 = rg ? rg.y1 + R : h + R
  ctx.beginPath()
  for (let i = -n; i <= n; i++) {
    for (let j = -n; j <= n; j++) {
      const x = cx + (i * ca - j * sa) * pitch
      const y = cy + (i * sa + j * ca) * pitch
      if (x < x0 || y < y0 || x > x1 || y > y1) continue
      let ix = (x / P.s) | 0
      let iy = (y / P.s) | 0
      if (ix < 0) ix = 0
      else if (ix >= P.sw) ix = P.sw - 1
      if (iy < 0) iy = 0
      else if (iy >= P.sh) iy = P.sh - 1
      const cov = plate[iy * P.sw + ix]
      if (cov < 0.015) continue
      const rr = dotRadius(cov, pitch, gain ? gain(x, y) : 1)
      if (rr < 0.28) continue
      ctx.moveTo(x + rr, y)
      ctx.arc(x, y, rr, 0, TAU)
    }
  }
  ctx.fillStyle = color
  ctx.fill()
}

type PrintOpts = {
  src: string
  mode: InkMode
  fx?: number
  fy?: number
  place?: Place
  pitch: (w: number) => number
  origin?: [number, number]
  printDur?: number
  printed?: boolean
  onDraw?: () => void
}

/** One photograph on one canvas, printed as a two-ink halftone. */
class Print {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  o: PrintOpts
  w = 0
  h = 0
  dpr = 1
  P: Plates | null = null
  img: HTMLImageElement | null = null
  T = 0
  printing = false
  t0 = 0
  fine = 0
  fineTo = 0
  raf = 0
  last = 0
  alive = true
  ro: ResizeObserver
  constructor(canvas: HTMLCanvasElement, o: PrintOpts) {
    this.canvas = canvas
    this.ctx = canvas.getContext("2d") as CanvasRenderingContext2D
    this.o = o
    this.T = o.printed ? 1 : 0
    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(canvas)
    loadImg(o.src)
      .then((im) => {
        if (!this.alive) return
        this.img = im
        this.resize()
      })
      .catch(() => {})
  }
  resize() {
    const r = this.canvas.getBoundingClientRect()
    const w = Math.round(r.width)
    const h = Math.round(r.height)
    if (w < 2 || h < 2) return
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    if (w !== this.w || h !== this.h || !this.P) {
      this.w = w
      this.h = h
      this.canvas.width = Math.round(w * this.dpr)
      this.canvas.height = Math.round(h * this.dpr)
      if (this.img) this.P = makePlates(this.img, w, h, this.o.mode, this.o.fx ?? 0.5, this.o.fy ?? 0.5, this.o.place || null)
    }
    this.draw()
  }
  print(dur?: number) {
    if (this.printing || this.T >= 1) return
    this.printing = true
    this.t0 = performance.now()
    if (dur) this.o.printDur = dur
    this.kick()
  }
  reprint(dur: number) {
    this.T = 0
    this.printing = false
    this.print(dur)
  }
  finish() {
    this.printing = false
    this.T = 1
    this.draw()
  }
  setFine(v: number) {
    this.fineTo = v
    this.kick()
  }
  kick() {
    if (!this.raf && this.alive) {
      this.last = performance.now()
      this.raf = requestAnimationFrame(this.tick)
    }
  }
  tick = () => {
    this.raf = 0
    const now = performance.now()
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000))
    this.last = now
    let more = false
    if (this.printing) {
      this.T = Math.min(1, (now - this.t0) / (this.o.printDur || 1400))
      if (this.T >= 1) this.printing = false
      else more = true
    }
    const df = this.fineTo - this.fine
    if (Math.abs(df) > 0.002) {
      this.fine += df * Math.min(1, dt * 7)
      more = true
    } else this.fine = this.fineTo
    this.draw()
    if (more) this.kick()
  }
  pitch() {
    return this.o.pitch(this.w) * (1 - this.fine * 0.42)
  }
  gainFn(): ((x: number, y: number) => number) | null {
    if (this.T >= 1) return null
    const ox = (this.o.origin ? this.o.origin[0] : 0.5) * this.w
    const oy = (this.o.origin ? this.o.origin[1] : 0.5) * this.h
    const D = Math.hypot(Math.max(ox, this.w - ox), Math.max(oy, this.h - oy)) || 1
    const t = this.T
    return (x, y) => waveGain(Math.hypot(x - ox, y - oy) / D, t)
  }
  /** Draw onto any context already transformed to this canvas's CSS pixels. */
  paint(ctx: CanvasRenderingContext2D, rg: Region | null) {
    const P = this.P
    if (!P) return
    const g = this.gainFn()
    const pitch = this.pitch()
    if (P.knock) {
      ctx.globalAlpha = this.T >= 1 ? 1 : smooth(0, 0.7, this.T)
      ctx.filter = "blur(1.2px)"
      ctx.drawImage(P.knock, 0, 0, this.w, this.h)
      ctx.filter = "none"
      ctx.globalAlpha = 1
    }
    if (this.o.mode === "color") dots(ctx, P, P.r, this.w, this.h, pitch, (15 * Math.PI) / 180, RED, g, rg)
    dots(ctx, P, P.k, this.w, this.h, pitch, Math.PI / 4, INK, g, rg)
  }
  draw() {
    if (!this.w) return
    const c = this.ctx
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    c.clearRect(0, 0, this.w, this.h)
    this.paint(c, null)
    if (this.o.onDraw) this.o.onDraw()
  }
  destroy() {
    this.alive = false
    this.ro.disconnect()
    cancelAnimationFrame(this.raf)
  }
}

function reducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

/** Mount a Print on a canvas ref; returns a ref to the controller. */
function usePrint(o: PrintOpts) {
  const canvasRef = React.useRef(null as HTMLCanvasElement | null)
  const pr = React.useRef(null as Print | null)
  React.useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const p = new Print(c, { ...o, printed: o.printed || reducedMotion() })
    pr.current = p
    return () => {
      p.destroy()
      pr.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [o.src])
  return { canvasRef, pr }
}

/** Calls fn once when el is a quarter in view of the scroller. */
function useOnView(scroller: React.RefObject<HTMLElement | null>, fn: () => void, enabled: boolean) {
  const ref = React.useRef(null as HTMLElement | null)
  const cb = React.useRef(fn)
  cb.current = fn
  React.useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es)
          if (e.isIntersecting) {
            cb.current()
            io.disconnect()
          }
      },
      { root: scroller.current, threshold: 0.25 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [scroller, enabled])
  return ref
}

/* ------------------------------------------------------------------ copy */

const NAV = [
  { id: "cover", label: "Cover" },
  { id: "work", label: "Work" },
  { id: "desk", label: "Notes" },
  { id: "motion", label: "Motion" },
  { id: "letters", label: "Letters" },
  { id: "subscribe", label: "Subscribe" },
]

const PROJECTS = [
  {
    src: PHOTO.p1,
    kick: "Project 01 · Client 1",
    title: "A storefront that reads like a lookbook",
    dek: "Product pages set as spreads, with motion that waits for the reader.",
    fx: 0.5,
    fy: 0.55,
  },
  {
    src: PHOTO.p2,
    kick: "Project 02 · Client 2",
    title: "Onboarding without a manual",
    dek: "Five screens that teach by doing, measured at every viewport.",
    fx: 0.5,
    fy: 0.3,
  },
]

const NOTES = [
  { src: PHOTO.n1, title: "Why every preloader should hand off", meta: "Motion · 5 min read", fy: 0.36 },
  { src: PHOTO.n2, title: "Grids that break on purpose", meta: "Layout · 6 min read", fy: 0.5 },
  { src: PHOTO.n3, title: "Type that carries a whole page", meta: "Type · 4 min read", fy: 0.45 },
  { src: PHOTO.n4, title: "Measure it, don't eyeball it", meta: "Craft · 6 min read", fy: 0.5 },
]

type Seg = string | { del: string } | { ins: string }
const LETTERS: { name: string; role: string; segs: Seg[] }[] = [
  {
    name: "Client 1",
    role: "Founder",
    segs: ["Kedhareswer ", { del: "really\u00a0" }, "rebuilt our storefront in ", { ins: "just\u00a0" }, "three weeks. The pages finally read like the ", { del: "catalogue\u00a0" }, { ins: "lookbook\u00a0" }, "we always meant to make."],
  },
  {
    name: "Client 2",
    role: "Head of product",
    segs: ["Our onboarding used to need a ", { del: "long\u00a0" }, "manual. Now it needs ", { ins: "only\u00a0" }, "five screens, and the support queue ", { del: "got\u00a0smaller" }, { ins: "went\u00a0quiet" }, "."],
  },
  {
    name: "Client 3",
    role: "Design lead",
    segs: ["He measures ", { ins: "everything\u00a0" }, "twice: every gutter, every frame of motion. We launched without a single ", { del: "bug\u00a0" }, { ins: "layout\u00a0" }, "report."],
  },
]

/* ------------------------------------------------------------------ pieces */

function Arrow() {
  return (
    <svg className="rr-ar" width="18" height="12" viewBox="0 0 18 12" fill="none" aria-hidden="true">
      <path d="M0 6h16M11 1l5 5-5 5" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  )
}

function Masthead({ hidden }: { hidden?: boolean }) {
  return (
    <>
      <span>The</span>
      <span>
        Kedhar Review<i className="rr-sq" aria-hidden={hidden ? true : undefined} />
      </span>
    </>
  )
}

function Proof({ p, scroller, ready }: { p: (typeof PROJECTS)[number]; scroller: React.RefObject<HTMLElement | null>; ready: boolean }) {
  const { canvasRef, pr } = usePrint({ src: p.src, mode: "color", fx: p.fx, fy: p.fy, pitch: (w) => Math.max(4, Math.min(7, w / 90)), origin: [0.5, 0.45] })
  const [hot, setHot] = React.useState(false)
  const view = useOnView(scroller, () => pr.current && pr.current.print(1500), ready)
  React.useEffect(() => {
    if (pr.current) pr.current.setFine(hot ? 1 : 0)
  }, [hot, pr])
  return (
    <a
      className="rr-proof"
      href="#work"
      onClick={(e) => e.preventDefault()}
      data-hot={hot ? "" : undefined}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHot(true)}
      onPointerLeave={() => setHot(false)}
      onFocus={() => setHot(true)}
      onBlur={() => setHot(false)}
      onTouchStart={() => setHot((v) => !v)}
    >
      <div className="rr-pf" ref={view as React.RefObject<HTMLDivElement>}>
        <canvas ref={canvasRef} aria-hidden="true" />
        <i className="rr-cm a" />
        <i className="rr-cm b" />
        <i className="rr-cm c" />
        <i className="rr-cm d" />
      </div>
      <p className="rr-cap rr-kick">{p.kick}</p>
      <h3 className="rr-pt">{p.title}</h3>
      <p className="rr-pd">{p.dek}</p>
    </a>
  )
}

function NoteRow({ n, i, open, onOpen }: { n: (typeof NOTES)[number]; i: number; open: boolean; onOpen: () => void }) {
  const { canvasRef, pr } = usePrint({ src: n.src, mode: "color", fy: n.fy, pitch: (w) => Math.max(3.6, Math.min(5.5, w / 80)), origin: [0, 0.5], printed: true })
  const first = React.useRef(true)
  React.useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (open && pr.current && !reducedMotion()) pr.current.reprint(900)
  }, [open, pr])
  return (
    <li className="rr-row" data-open={open ? "" : undefined}>
      <button type="button" className="rr-rb" aria-expanded={open} onClick={onOpen} onPointerEnter={(e) => e.pointerType === "mouse" && onOpen()} onFocus={onOpen}>
        <span className="rr-num">{"0" + (i + 1)}</span>
        <span>
          <span className="rr-rt">{n.title}</span>
          <span className="rr-rm">{n.meta}</span>
        </span>
      </button>
      <div className="rr-rx">
        <div>
          <div className="rr-strip">
            <canvas ref={canvasRef} aria-hidden="true" />
            <i className="rr-wipe" />
          </div>
        </div>
      </div>
    </li>
  )
}

/** The red banner in the arch: a small 3D verlet cloth, shaded from its normals. */
function useCloth(frameRef: React.RefObject<HTMLDivElement | null>, canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  React.useEffect(() => {
    const frame = frameRef.current
    const cv = canvasRef.current
    if (!frame || !cv) return
    const ctx = cv.getContext("2d") as CanvasRenderingContext2D
    const C = 16
    const Rn = 24
    const N = C * Rn
    const p = new Float32Array(N * 3)
    const q = new Float32Array(N * 3)
    const pin = new Float32Array(C * 3)
    let w = 0
    let h = 0
    let dpr = 1
    let rx = 0
    let ry = 0
    let raf = 0
    let visible = false
    const ptr = { x: -1e4, y: -1e4, vx: 0, vy: 0, t: 0 }
    const reduced = reducedMotion()
    const setup = () => {
      const r = frame.getBoundingClientRect()
      w = Math.round(r.width)
      h = Math.round(r.height)
      if (w < 2) return
      dpr = Math.min(2, window.devicePixelRatio || 1)
      cv.width = Math.round(w * dpr)
      cv.height = Math.round(h * dpr)
      const bw = Math.max(90, Math.min(300, w * 0.27))
      const len = h * 0.84
      rx = bw / (C - 1)
      ry = len / (Rn - 1)
      const x0 = w * 0.6 - (bw * 0.58) / 2
      for (let i = 0; i < C; i++) {
        pin[i * 3] = x0 + i * rx * 0.58
        pin[i * 3 + 1] = h * 0.06
        pin[i * 3 + 2] = Math.sin(i * 1.25) * rx * 0.9
      }
      for (let j = 0; j < Rn; j++)
        for (let i = 0; i < C; i++) {
          const k = (j * C + i) * 3
          p[k] = pin[i * 3] + Math.sin(j * 0.5) * 2
          p[k + 1] = h * 0.06 + j * ry
          p[k + 2] = pin[i * 3 + 2] * (1 - (j / Rn) * 0.6) + Math.sin(i * 1.25 + j * 0.2) * rx * 0.3
          q[k] = p[k]
          q[k + 1] = p[k + 1]
          q[k + 2] = p[k + 2]
        }
      for (let s = 0; s < 160; s++) step(s / 60)
      draw()
    }
    const link = (a: number, b: number, rest: number) => {
      const dx = p[b] - p[a]
      const dy = p[b + 1] - p[a + 1]
      const dz = p[b + 2] - p[a + 2]
      const d = Math.hypot(dx, dy, dz) || 1
      const f = ((d - rest) / d) * 0.5
      p[a] += dx * f
      p[a + 1] += dy * f
      p[a + 2] += dz * f
      p[b] -= dx * f
      p[b + 1] -= dy * f
      p[b + 2] -= dz * f
    }
    const step = (t: number) => {
      const gust = Math.sin(t * 0.7) * 0.05 + Math.sin(t * 1.9 + 1.3) * 0.025
      for (let n = C; n < N; n++) {
        const k = n * 3
        const vx = (p[k] - q[k]) * 0.985
        const vy = (p[k + 1] - q[k + 1]) * 0.985
        const vz = (p[k + 2] - q[k + 2]) * 0.985
        q[k] = p[k]
        q[k + 1] = p[k + 1]
        q[k + 2] = p[k + 2]
        const row = Math.floor(n / C) / Rn
        p[k] += vx + gust * row
        p[k + 1] += vy + 0.32
        p[k + 2] += vz + gust * 1.6 * row
        const dx = p[k] - ptr.x
        const dy = p[k + 1] - ptr.y
        const dd = dx * dx + dy * dy
        if (dd < 8100) {
          const fall = 1 - Math.sqrt(dd) / 90
          p[k] += ptr.vx * 0.08 * fall
          p[k + 1] += ptr.vy * 0.05 * fall
          p[k + 2] += (Math.abs(ptr.vx) + Math.abs(ptr.vy)) * 0.12 * fall * (dx > 0 ? 1 : -1)
        }
      }
      for (let it = 0; it < 4; it++) {
        for (let j = 0; j < Rn; j++)
          for (let i = 0; i < C; i++) {
            const a = (j * C + i) * 3
            if (i < C - 1) link(a, a + 3, rx)
            if (j < Rn - 1) link(a, a + C * 3, ry)
          }
        for (let i = 0; i < C; i++) {
          p[i * 3] = pin[i * 3]
          p[i * 3 + 1] = pin[i * 3 + 1]
          p[i * 3 + 2] = pin[i * 3 + 2]
        }
      }
      ptr.vx *= 0.8
      ptr.vy *= 0.8
    }
    const L = [-0.72, -0.3, 0.62]
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.lineJoin = "round"
      for (let j = 0; j < Rn - 1; j++)
        for (let i = 0; i < C - 1; i++) {
          const a = (j * C + i) * 3
          const b = a + 3
          const c = a + C * 3
          const d = c + 3
          const ux = p[b] - p[a]
          const uy = p[b + 1] - p[a + 1]
          const uz = p[b + 2] - p[a + 2]
          const vx = p[c] - p[a]
          const vy = p[c + 1] - p[a + 1]
          const vz = p[c + 2] - p[a + 2]
          let nx = uy * vz - uz * vy
          let ny = uz * vx - ux * vz
          let nz = ux * vy - uy * vx
          const nl = Math.hypot(nx, ny, nz) || 1
          nx /= nl
          ny /= nl
          nz /= nl
          const dot = nx * L[0] + ny * L[1] + nz * L[2]
          const lit = (dot > 0 ? 0.34 + dot * 0.78 : 0.26 + -dot * 0.22) * (j > Rn - 3 ? 0.82 : 1)
          const rr = Math.round(Math.min(255, 200 * lit + 20 * lit * lit))
          const gg = Math.round(16 * lit)
          const bb = Math.round(46 * lit)
          const col = "rgb(" + rr + "," + gg + "," + bb + ")"
          ctx.beginPath()
          ctx.moveTo(p[a], p[a + 1])
          ctx.lineTo(p[b], p[b + 1])
          ctx.lineTo(p[d], p[d + 1])
          ctx.lineTo(p[c], p[c + 1])
          ctx.closePath()
          ctx.fillStyle = col
          ctx.strokeStyle = col
          ctx.lineWidth = 0.8
          ctx.fill()
          ctx.stroke()
        }
      ctx.fillStyle = INK
      ctx.fillRect(pin[0] - 8, pin[1] - 3, pin[(C - 1) * 3] - pin[0] + 16, 4)
    }
    let t = 0
    const loop = () => {
      raf = 0
      t += 1 / 60
      step(t)
      draw()
      if (visible && !reduced) raf = requestAnimationFrame(loop)
    }
    const ro = new ResizeObserver(setup)
    ro.observe(frame)
    const io = new IntersectionObserver((es) => {
      visible = es[0].isIntersecting
      if (visible && !raf && !reduced) raf = requestAnimationFrame(loop)
    })
    io.observe(frame)
    const move = (e: PointerEvent) => {
      const r = frame.getBoundingClientRect()
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      const now = performance.now()
      const dt = Math.max(8, now - ptr.t)
      if (ptr.t && now - ptr.t < 120) {
        ptr.vx = Math.max(-36, Math.min(36, ((x - ptr.x) / dt) * 16))
        ptr.vy = Math.max(-36, Math.min(36, ((y - ptr.y) / dt) * 16))
      }
      ptr.x = x
      ptr.y = y
      ptr.t = now
      if (reduced) {
        step(t)
        draw()
      }
    }
    const leave = () => {
      ptr.x = -1e4
      ptr.t = 0
    }
    frame.addEventListener("pointermove", move)
    frame.addEventListener("pointerleave", leave)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      frame.removeEventListener("pointermove", move)
      frame.removeEventListener("pointerleave", leave)
    }
  }, [frameRef, canvasRef])
}

function Letter({ l, final }: { l: (typeof LETTERS)[number]; final: boolean }) {
  const [hov, setHov] = React.useState(false)
  const on = final || hov
  const fig = React.useRef(null as HTMLElement | null)
  // keep every red-pen note inside the letter's own column
  useIso(() => {
    const f = fig.current
    if (!f) return
    const fit = () => {
      const fr = f.getBoundingClientRect()
      f.querySelectorAll<HTMLElement>(".rr-note").forEach((n) => {
        n.style.translate = ""
        const r = n.getBoundingClientRect()
        const dx = r.right > fr.right ? fr.right - r.right : r.left < fr.left ? fr.left - r.left : 0
        if (dx) n.style.translate = Math.round(dx) + "px 0"
      })
    }
    fit()
    let live = true
    document.fonts?.ready.then(() => live && fit())
    // the pen face arrives late: refit whenever any font finishes loading
    const fl = () => live && fit()
    document.fonts?.addEventListener?.("loadingdone", fl)
    const ro = new ResizeObserver(fit)
    ro.observe(f)
    const q = f.querySelector(".rr-lq")
    if (q) ro.observe(q)
    return () => {
      live = false
      document.fonts?.removeEventListener?.("loadingdone", fl)
      ro.disconnect()
    }
  }, [])
  return (
    <figure
      ref={fig}
      className="rr-letter"
      data-final={on ? "" : undefined}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHov(true)}
      onPointerLeave={() => setHov(false)}
      onClick={() => setHov((v) => !v)}
    >
      <blockquote className="rr-lq">
        {l.segs.map((s, i) => {
          if (typeof s === "string") return <React.Fragment key={i}>{s}</React.Fragment>
          if ("del" in s)
            return (
              <span className="rr-del" key={i}>
                <span>{s.del}</span>
                <i className="rr-strike" aria-hidden="true" />
              </span>
            )
          return (
            <span className="rr-ins" key={i}>
              <span className="rr-iw">{s.ins}</span>
              <svg className="rr-caret" viewBox="0 0 12 10" aria-hidden="true">
                <path d="M1 9.5 6 1l5 8.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="rr-note" aria-hidden="true">
                {s.ins.trim()}
              </span>
            </span>
          )
        })}
      </blockquote>
      <figcaption className="rr-sig">
        <span>
          <b>{l.name}</b>
          <span className="rr-cap" style={{ display: "block", marginTop: 6, color: MUTED }}>
            {l.role}
          </span>
        </span>
        <span className="rr-st" aria-hidden="true">
          stet ✓
        </span>
      </figcaption>
    </figure>
  )
}

/* ------------------------------------------------------------------ the template */

export interface RedlineReviewTemplateProps {
  /** Root height: a definite length, never a percentage. */
  height?: string
  /** Issue number on the cover and the press count. */
  issue?: string
  /** Where the reply card and footer point. */
  email?: string
  /** Called with the address when the reply card is filed. */
  onSubscribe?: (email: string) => void
  className?: string
}

export default function RedlineReviewTemplate({
  height = "100svh",
  issue = "26",
  email = "kedhareswer.12110626@gmail.com",
  onSubscribe,
  className = "",
}: RedlineReviewTemplateProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const headRef = React.useRef(null as HTMLElement | null)
  const mastRef = React.useRef(null as HTMLAnchorElement | null)
  const navRef = React.useRef(null as HTMLElement | null)
  const ulRef = React.useRef(null as HTMLElement | null)
  const progRef = React.useRef(null as HTMLElement | null)
  const panelRef = React.useRef(null as HTMLDivElement | null)
  const artRef = React.useRef(null as HTMLDivElement | null)
  const loupeRef = React.useRef(null as HTMLCanvasElement | null)
  const preRef = React.useRef(null as HTMLDivElement | null)
  const pmRef = React.useRef(null as HTMLDivElement | null)
  const countRef = React.useRef(null as HTMLSpanElement | null)
  const lineRef = React.useRef(null as HTMLElement | null)
  const plateRef = React.useRef(null as HTMLDivElement | null)
  const archRef = React.useRef(null as HTMLDivElement | null)
  const clothRef = React.useRef(null as HTMLCanvasElement | null)
  const cardRef = React.useRef(null as HTMLFormElement | null)
  const menuBtn = React.useRef(null as HTMLButtonElement | null)
  const dlgRef = React.useRef(null as HTMLDivElement | null)

  const [phase, setPhase] = React.useState("pre" as "pre" | "hand" | "done")
  const [built, setBuilt] = React.useState(false)
  const [active, setActive] = React.useState(0)
  const [open, setOpen] = React.useState(0)
  const [final, setFinal] = React.useState(false)
  const [menu, setMenu] = React.useState(false)
  const [mail, setMail] = React.useState("")
  const [err, setErr] = React.useState("")
  const [sent, setSent] = React.useState("idle" as "idle" | "busy" | "done")
  const skipRef = React.useRef(() => {})

  /* fonts */
  useIso(() => {
    if (document.getElementById("rr-fonts")) return
    const l = document.createElement("link")
    l.id = "rr-fonts"
    l.rel = "stylesheet"
    l.href = FONT_HREF
    document.head.appendChild(l)
  }, [])

  /* the cover portrait: keyed out of its red backdrop, printed from the face outwards */
  const hero = usePrint({
    src: PHOTO.portrait,
    mode: "key",
    pitch: (w) => Math.max(3.4, Math.min(6, w / 120)),
    origin: [0.6, 0.45],
    place: (w, h) => {
      const mobile = h >= w * 0.9 // stacked cover: the art box is taller than wide
      const s = mobile ? Math.min(h * 1.02, w * 0.98) : Math.min(h * 0.98, w * 0.86)
      return { x: mobile ? w * 0.56 - s / 2 : w * 0.64 - s / 2, y: h - s, w: s, h: s }
    },
  })

  /* sizes: root height and header height as CSS vars */
  useIso(() => {
    const root = rootRef.current
    if (!root) return
    const set = () => {
      root.style.setProperty("--rr-h", root.clientHeight + "px")
      const hh = (headRef.current ? headRef.current.offsetHeight : 0) + (navRef.current ? navRef.current.offsetHeight : 0)
      root.style.setProperty("--rr-top", hh + "px")
    }
    set()
    const ro = new ResizeObserver(set)
    ro.observe(root)
    if (headRef.current) ro.observe(headRef.current)
    return () => ro.disconnect()
  }, [])

  /* nav: current section, sliding underline, reading progress */
  const placeUl = React.useCallback((i: number) => {
    const ul = ulRef.current
    const nav = navRef.current
    if (!ul || !nav) return
    const a = nav.querySelectorAll(".rr-nl")[i] as HTMLElement | undefined
    if (!a || !a.offsetWidth) return
    ul.style.width = a.offsetWidth + "px"
    ul.style.transform = "translateX(" + a.offsetLeft + "px)"
  }, [])
  useIso(() => placeUl(active), [active, placeUl, built])
  React.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    let raf = 0
    const on = () => {
      raf = 0
      const max = root.scrollHeight - root.clientHeight
      if (progRef.current) progRef.current.style.transform = "scaleX(" + (max > 0 ? root.scrollTop / max : 0).toFixed(4) + ")"
      const rt = root.getBoundingClientRect().top
      const navB = navRef.current ? navRef.current.getBoundingClientRect().bottom - rt : 0
      const tops = NAV.map((n) => {
        const el = root.querySelector("#rr-" + n.id) as HTMLElement | null
        return el ? el.getBoundingClientRect().top - rt : 1e9
      })
      const atEnd = root.scrollTop >= max - 4
      setActive(atEnd ? NAV.length - 1 : activeIndex(tops, navB + 80))
    }
    const sc = () => {
      if (!raf) raf = requestAnimationFrame(on)
    }
    root.addEventListener("scroll", sc, { passive: true })
    const onR = () => placeUl(active)
    window.addEventListener("resize", onR)
    on()
    return () => {
      root.removeEventListener("scroll", sc)
      window.removeEventListener("resize", onR)
      cancelAnimationFrame(raf)
    }
  }, [placeUl, active])

  const go = (id: string) => {
    const root = rootRef.current
    const el = root ? (root.querySelector("#rr-" + id) as HTMLElement | null) : null
    if (!root || !el) return
    const navH = navRef.current ? navRef.current.offsetHeight : 0
    const top = id === "cover" ? 0 : el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - navH - 12
    root.scrollTo({ top, behavior: reducedMotion() ? "auto" : "smooth" })
  }

  /* hero loupe */
  React.useEffect(() => {
    const art = artRef.current
    const lc = loupeRef.current
    if (!art || !lc || phase !== "done") return
    const L = 168
    const M = 2.6
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    lc.width = L * dpr
    lc.height = L * dpr
    const lx = lc.getContext("2d") as CanvasRenderingContext2D
    const cur = { x: 0, y: 0, tx: 0, ty: 0, on: false }
    let raf = 0
    const render = () => {
      raf = 0
      const pr = hero.pr.current
      if (!pr || !pr.P) return
      cur.x += (cur.tx - cur.x) * 0.22
      cur.y += (cur.ty - cur.y) * 0.22
      lc.style.transform = "translate(" + (cur.x - L / 2).toFixed(1) + "px," + (cur.y - L / 2).toFixed(1) + "px)"
      const ar = art.getBoundingClientRect()
      const pn = panelRef.current ? panelRef.current.getBoundingClientRect() : null
      lx.setTransform(dpr, 0, 0, dpr, 0, 0)
      lx.clearRect(0, 0, L, L)
      lx.save()
      lx.beginPath()
      lx.arc(L / 2, L / 2, L / 2 - 3, 0, TAU)
      lx.clip()
      lx.setTransform(dpr * M, 0, 0, dpr * M, dpr * (L / 2 - cur.x * M), dpr * (L / 2 - cur.y * M))
      const half = L / 2 / M
      lx.fillStyle = PAPER
      lx.fillRect(cur.x - half, cur.y - half, half * 2, half * 2)
      if (pn) {
        lx.fillStyle = RED
        lx.fillRect(pn.left - ar.left, pn.top - ar.top, pn.width, pn.height)
      }
      pr.paint(lx, { x0: cur.x - half, y0: cur.y - half, x1: cur.x + half, y1: cur.y + half })
      lx.restore()
      lx.setTransform(dpr, 0, 0, dpr, 0, 0)
      lx.beginPath()
      lx.arc(L / 2, L / 2, L / 2 - 2, 0, TAU)
      lx.lineWidth = 3
      lx.strokeStyle = INK
      lx.stroke()
      lx.strokeStyle = RED
      lx.lineWidth = 1.5
      lx.beginPath()
      lx.moveTo(L / 2, 6)
      lx.lineTo(L / 2, 18)
      lx.moveTo(L / 2, L - 6)
      lx.lineTo(L / 2, L - 18)
      lx.moveTo(6, L / 2)
      lx.lineTo(18, L / 2)
      lx.moveTo(L - 6, L / 2)
      lx.lineTo(L - 18, L / 2)
      lx.stroke()
      if (Math.abs(cur.tx - cur.x) + Math.abs(cur.ty - cur.y) > 0.3) raf = requestAnimationFrame(render)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.buttons === 0) return
      const r = art.getBoundingClientRect()
      cur.tx = e.clientX - r.left
      cur.ty = e.clientY - r.top
      if (!cur.on) {
        cur.on = true
        cur.x = cur.tx
        cur.y = cur.ty
        lc.setAttribute("data-on", "")
      }
      if (!raf) raf = requestAnimationFrame(render)
    }
    const leave = () => {
      cur.on = false
      lc.removeAttribute("data-on")
    }
    art.addEventListener("pointermove", move)
    art.addEventListener("pointerdown", move)
    art.addEventListener("pointerleave", leave)
    art.addEventListener("pointerup", (e) => e.pointerType !== "mouse" && leave())
    return () => {
      cancelAnimationFrame(raf)
      art.removeEventListener("pointermove", move)
      art.removeEventListener("pointerdown", move)
      art.removeEventListener("pointerleave", leave)
    }
  }, [phase, hero.pr])

  /* build-in after the hand-off */
  const build = React.useCallback(() => {
    const root = rootRef.current
    if (!root) return
    const reduced = reducedMotion()
    const pr = hero.pr.current
    if (pr) {
      if (reduced) pr.finish()
      else pr.print(1700)
    }
    const items = Array.from(root.querySelectorAll("[data-in],[data-rise]")) as HTMLElement[]
    const delays: { [k: string]: number } = { eye: 80, l0: 120, l1: 300, sub: 620, cta: 820, cover: 980, nav: 200 }
    for (const el of items) {
      const k = el.getAttribute("data-in") || el.getAttribute("data-rise") || ""
      const d = reduced ? 0 : delays[k] ?? 400
      window.setTimeout(() => el.classList.add("rr-on"), d)
    }
    setBuilt(true)
  }, [hero.pr])

  /* preloader: the red plate, the count, the black plate into register, then the plate pulls in */
  useIso(() => {
    const root = rootRef.current
    const pre = preRef.current
    const pm = pmRef.current
    if (!root || !pre || !pm) return
    root.setAttribute("data-lock", "")
    root.scrollTop = 0
    const reduced = reducedMotion()
    let raf = 0
    let alive = true
    let handed = false
    const timers: number[] = []
    const mast = mastRef.current
    const W = () => root.clientWidth
    const H = () => root.clientHeight
    /* the preloader masthead: big, centred; it is the header masthead's twin */
    const bigSize = () => Math.max(40, Math.min(W() * 0.105, H() * 0.2, 190))
    const lay = () => {
      const fs = bigSize()
      pm.style.fontSize = fs + "px"
      const r = pm.getBoundingClientRect()
      pm.style.transform = "translate(" + ((W() - r.width) / 2).toFixed(1) + "px," + ((H() - r.height) / 2 - H() * 0.04).toFixed(1) + "px)"
    }
    lay()
    const plate = plateRef.current
    const finish = () => {
      if (!alive) return
      if (mast) mast.style.visibility = ""
      root.removeAttribute("data-lock")
      setPhase("done")
    }
    const handoff = (fast: boolean) => {
      if (handed || !alive) return
      handed = true
      cancelAnimationFrame(raf)
      setPhase("hand")
      if (countRef.current) countRef.current.textContent = "100"
      if (lineRef.current) lineRef.current.style.transform = "scaleX(1)"
      if (plate) plate.style.transform = "translate(0px,0px)"
      const fades = Array.from(pre.querySelectorAll(".rr-pfade")) as HTMLElement[]
      fades.forEach((f) => (f.style.opacity = "0"))
      if (reduced) {
        /* the whole plate fades out first (masthead included), then the page fades in: never both at once */
        root.setAttribute("data-veil", "")
        for (const el of [pre, pm]) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: "ease", fill: "forwards" })
        timers.push(
          window.setTimeout(() => {
            if (mast) mast.style.visibility = ""
            root.removeAttribute("data-veil")
            build()
            finish()
          }, 420),
        )
        return
      }
      const rr = root.getBoundingClientRect()
      const pn = panelRef.current ? panelRef.current.getBoundingClientRect() : null
      let target = pn ? { left: pn.left - rr.left, top: pn.top - rr.top, right: pn.right - rr.left, bottom: Math.min(pn.bottom, rr.bottom) - rr.top } : null
      if (!target || target.bottom - Math.max(0, target.top) < 60) {
        const pg = progRef.current ? progRef.current.getBoundingClientRect() : null
        target = pg ? { left: pg.left - rr.left, top: pg.top - rr.top - 1.5, right: pg.right - rr.left, bottom: pg.bottom - rr.top } : { left: 0, top: 0, right: W(), bottom: 2 }
      }
      const dur = fast ? 700 : 1050
      pre.style.cursor = "default"
      pre.animate([{ clipPath: "inset(0px 0px 0px 0px)" }, { clipPath: insetTo(target, W(), H()) }], { duration: dur, easing: INOUT, fill: "both", delay: fast ? 0 : 120 })
      /* the masthead flies to the header: position and font size, cream to ink */
      if (mast) {
        const m = mast.getBoundingClientRect()
        const p0 = pm.getBoundingClientRect()
        const fs0 = parseFloat(pm.style.fontSize)
        const fs1 = parseFloat(getComputedStyle(mast).fontSize)
        const x0 = p0.left - rr.left
        const y0 = p0.top - rr.top
        const x1 = m.left - rr.left
        const y1 = m.top - rr.top
        pm.style.transform = "none"
        pm.animate(
          [
            { transform: "translate(" + x0 + "px," + y0 + "px)", fontSize: fs0 + "px", color: PAPER },
            { transform: "translate(" + x1 + "px," + y1 + "px)", fontSize: fs1 + "px", color: INK },
          ],
          { duration: dur, easing: INOUT, fill: "both", delay: fast ? 0 : 120 },
        )
        if (plate) plate.style.opacity = "0"
      }
      timers.push(window.setTimeout(build, (fast ? 0 : 120) + dur * 0.55))
      timers.push(window.setTimeout(finish, (fast ? 0 : 120) + dur + 20))
    }
    skipRef.current = () => handoff(true)
    let t0 = 0
    const COUNT = 2300
    const run = (now: number) => {
      raf = 0
      if (!alive) return
      if (!t0) t0 = now
      const k = clamp01((now - t0) / COUNT)
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
      if (countRef.current) countRef.current.textContent = pad3(e * 100)
      if (lineRef.current) lineRef.current.style.transform = "scaleX(" + e.toFixed(4) + ")"
      const reg = 1 - smooth(0.15, 0.85, k)
      if (plate) plate.style.transform = "translate(" + (-0.09 * reg).toFixed(4) + "em," + (0.06 * reg).toFixed(4) + "em)"
      if (k >= 1) timers.push(window.setTimeout(() => handoff(false), 220))
      else raf = requestAnimationFrame(run)
    }
    if (mast) mast.style.visibility = "hidden"
    const fontsReady = (document as Document & { fonts?: FontFaceSet }).fonts
    const start = () => {
      if (!alive) return
      lay()
      pm.setAttribute("data-on", "")
      if (!reduced)
        Array.from(pre.querySelectorAll(".rr-pcrop,.rr-pmark")).forEach((el, i) =>
          (el as HTMLElement).animate([{ translate: (i % 2 ? "" : "-") + "26px " + (i < 2 ? "-" : "") + "18px", opacity: 0 }, { translate: "0 0", opacity: 0.85 }], { duration: 900, delay: 60 * i, easing: OUT, fill: "backwards" }),
        )
      if (reduced) {
        if (plate) plate.style.transform = "translate(0px,0px)"
        if (countRef.current) countRef.current.textContent = "100"
        if (lineRef.current) lineRef.current.style.transform = "scaleX(1)"
        timers.push(window.setTimeout(() => handoff(false), 700))
      } else raf = requestAnimationFrame(run)
    }
    let started = false
    const go1 = () => {
      if (started) return
      started = true
      start()
    }
    /* hold the count until the masthead's own face is really in (fonts.load can resolve before the sheet is parsed) */
    const poll = () => {
      if (!alive || started) return
      let ok = false
      try {
        ok = !!fontsReady && fontsReady.check("800 40px 'Inter Tight'") && fontsReady.status === "loaded" && document.querySelector("link#rr-fonts") !== null
        if (ok && fontsReady) {
          ok = false
          fontsReady.forEach((f) => {
            if (f.family.replace(/["']/g, "") === "Inter Tight" && f.status === "loaded") ok = true
          })
        }
      } catch {
        ok = false
      }
      if (ok) go1()
      else timers.push(window.setTimeout(poll, 50))
    }
    if (fontsReady) fontsReady.load("800 40px 'Inter Tight'").catch(() => {})
    poll()
    timers.push(window.setTimeout(go1, 2500))
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") handoff(true)
    }
    window.addEventListener("keydown", onKey)
    const onR = () => !handed && lay()
    window.addEventListener("resize", onR)
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      timers.forEach((t) => clearTimeout(t))
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("resize", onR)
      root.removeAttribute("data-lock")
      if (mast) mast.style.visibility = ""
    }
  }, [build])

  useCloth(archRef, clothRef)

  const archPrint = usePrint({ src: PHOTO.arch, mode: "mono", fy: 0.4, pitch: (w) => Math.max(4, Math.min(7, w / 110)), origin: [0.5, 0.2] })
  const archView = useOnView(rootRef, () => archPrint.pr.current && archPrint.pr.current.print(1600), built)
  const letterView = useOnView(
    rootRef,
    () => {
      const el = rootRef.current ? rootRef.current.querySelector(".rr-lt") : null
      if (el) el.setAttribute("data-marked", "")
    },
    built,
  )

  /* menu dialog: focus in, Escape out, focus back */
  React.useEffect(() => {
    if (!menu) return
    const d = dlgRef.current
    const first = d ? (d.querySelector("a,button") as HTMLElement | null) : null
    if (first) first.focus()
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false)
    }
    window.addEventListener("keydown", k)
    return () => {
      window.removeEventListener("keydown", k)
      if (menuBtn.current) menuBtn.current.focus({ preventScroll: true })
    }
  }, [menu])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (sent !== "idle") return
    if (!validEmail(mail)) {
      setErr(mail.trim() ? "That address is missing something. Try name@domain.com." : "Add an email address to file the card.")
      return
    }
    setErr("")
    setSent("busy")
    window.setTimeout(() => {
      if (onSubscribe) onSubscribe(mail.trim())
      const ct = cardRef.current
      if (ct && !reducedMotion()) {
        const a = ct.animate(
          [
            { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
            { transform: "translate(-6px,6px) rotate(-3deg)", opacity: 1, offset: 0.25 },
            { transform: "translate(-40px,120%) rotate(-16deg)", opacity: 0 },
          ],
          { duration: 950, easing: "cubic-bezier(.55,0,.75,.35)", fill: "forwards" },
        )
        a.onfinish = () => setSent("done")
      } else setSent("done")
    }, 650)
  }

  const year = 2026
  return (
    <div
      ref={rootRef}
      className={"rr " + className}
      style={
        {
          height,
          ["--color-background" as string]: PAPER,
          ["--color-foreground" as string]: INK,
          background: "var(--color-background)",
          color: "var(--color-foreground)",
        } as React.CSSProperties
      }
    >
      <style>{CSS}</style>

      {phase !== "done" && (
        <div className="rr-pre-w">
          <div className="rr-pre" ref={preRef} onClick={() => skipRef.current()} role="presentation">
            <i className="rr-pcrop rr-pfade" style={{ left: "var(--g)", top: 24, borderLeftWidth: 1.5, borderTopWidth: 1.5 }} />
            <i className="rr-pcrop rr-pfade" style={{ right: "var(--g)", top: 78, borderRightWidth: 1.5, borderTopWidth: 1.5 }} />
            <i className="rr-pcrop rr-pfade" style={{ left: "var(--g)", bottom: 110, borderLeftWidth: 1.5, borderBottomWidth: 1.5 }} />
            <i className="rr-pcrop rr-pfade" style={{ right: "var(--g)", bottom: 110, borderRightWidth: 1.5, borderBottomWidth: 1.5 }} />
            {[0, 1].map((s) => (
              <svg key={s} className="rr-pmark rr-pfade" viewBox="0 0 30 30" style={{ top: "calc(50% - 15px)", [s ? "right" : "left"]: "calc(var(--g) - 4px)" }} aria-hidden="true">
                <circle cx="15" cy="15" r="8" fill="none" stroke="currentColor" strokeWidth="1.2" />
                <path d="M15 0v30M0 15h30" stroke="currentColor" strokeWidth="1.2" />
              </svg>
            ))}
            <div className="rr-pbar rr-pfade" aria-hidden="true">
              <span className="rr-pcount" ref={countRef}>
                000
              </span>
              <span style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1, minWidth: 0 }}>
                <span className="rr-cap">{"Printing issue No. " + issue + " · two inks"}</span>
                <span className="rr-pline">
                  <i ref={lineRef} />
                </span>
              </span>
            </div>
            <button
              type="button"
              className="rr-skip rr-cap rr-pfade"
              onClick={(e) => {
                e.stopPropagation()
                skipRef.current()
              }}
            >
              Skip
            </button>
          </div>
          <div className="rr-pm" ref={pmRef} aria-hidden="true">
            <div ref={plateRef} className="rr-pk" style={{ position: "absolute", left: 0, top: 0 }}>
              <Masthead hidden />
            </div>
            <div style={{ position: "relative" }}>
              <Masthead hidden />
            </div>
          </div>
        </div>
      )}

      <header className="rr-head" ref={headRef}>
        <div className="rr-in">
          <a className="rr-mast" href="#rr-cover" ref={mastRef} onClick={(e) => (e.preventDefault(), go("cover"))} aria-label="The Kedhar Review, home">
            <Masthead />
          </a>
          <span className="rr-vr" aria-hidden="true" />
          <p className="rr-tag" style={{ margin: 0 }}>
            A journal of interfaces, motion and the craft between them
          </p>
          <div className="rr-hr">
            <button type="button" className="rr-ghost" onClick={() => go("subscribe")}>
              Subscribe
            </button>
            <button type="button" className="rr-menu" ref={menuBtn} aria-label="Open the contents" aria-expanded={menu} onClick={() => setMenu(true)}>
              <svg width="26" height="16" viewBox="0 0 26 16" aria-hidden="true">
                <path d="M0 1h26M0 8h26M0 15h26" stroke="currentColor" strokeWidth="2" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <nav className="rr-nav" ref={navRef} aria-label="Sections">
        <div className="rr-in">
          <div className="rr-navrow">
            {NAV.map((n, i) => (
              <a key={n.id} className="rr-nl" href={"#rr-" + n.id} aria-current={active === i ? "true" : undefined} onClick={(e) => (e.preventDefault(), go(n.id))}>
                {n.label}
              </a>
            ))}
            <i className="rr-ul" ref={ulRef} aria-hidden="true" />
            <i className="rr-prog" ref={progRef} aria-hidden="true" />
          </div>
        </div>
      </nav>

      <main>
        <section className="rr-hero" id="rr-cover" aria-label="Cover story">
          <div className="rr-ht rr-in">
            <p className="rr-cap rr-eye" data-in="eye">
              {"Cover story · No. " + issue}
              <i aria-hidden="true" />
            </p>
            <h1 className="rr-h1">
              <span className="rr-ln">
                <span data-rise="l0">Interfaces</span>
              </span>
              <span className="rr-ln">
                <span data-rise="l1">worth reading</span>
              </span>
            </h1>
            <p className="rr-sub" data-in="sub">
              Kedhareswer designs and builds web interfaces that hold attention the way a good magazine does: one idea a page, set with care, moving only when it means something.
            </p>
            <a className="rr-btn rr-cta" href="#rr-work" data-in="cta" onClick={(e) => (e.preventDefault(), go("work"))}>
              Read the cover story <Arrow />
            </a>
          </div>
          <div className="rr-artbox">
            <div className="rr-panel" ref={panelRef} aria-hidden="true" />
            <div className="rr-art" ref={artRef}>
              <canvas className="rr-pc" ref={hero.canvasRef} role="img" aria-label="Portrait of Kedhareswer, printed in black over the red cover panel" />
              <canvas className="rr-loupe" ref={loupeRef} aria-hidden="true" />
            </div>
            <p className="rr-cover" data-in="cover" aria-hidden="true" style={{ margin: 0 }}>
              <span>Made</span>
              <span>to</span>
              <span>move.</span>
            </p>
          </div>
        </section>

        <section className="rr-sec" id="rr-work" aria-labelledby="rr-wh">
          <div className="rr-in rr-wk">
            <div>
              <div className="rr-sh">
                <h2 id="rr-wh">Selected work</h2>
                <span className="rr-rule" />
                <button type="button" className="rr-more" onClick={() => go("motion")}>
                  All projects <Arrow />
                </button>
              </div>
              <div className="rr-picks">
                {PROJECTS.map((p) => (
                  <Proof key={p.kick} p={p} scroller={rootRef} ready={built} />
                ))}
              </div>
            </div>
            <div className="rr-desk" id="rr-desk">
              <div className="rr-sh">
                <h2>From the desk</h2>
                <span className="rr-rule" />
              </div>
              <ol className="rr-rows">
                {NOTES.map((n, i) => (
                  <NoteRow key={n.title} n={n} i={i} open={open === i} onOpen={() => setOpen(i)} />
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="rr-sec" id="rr-motion" aria-labelledby="rr-mh">
          <div className="rr-in">
            <div className="rr-sh">
              <h2>Motion</h2>
              <span className="rr-rule rr-red" />
              <button type="button" className="rr-more" onClick={() => go("letters")}>
                All studies <Arrow />
              </button>
            </div>
            <div className="rr-mo">
              <div className="rr-arch" ref={(el) => {
                  archRef.current = el
                  archView.current = el
                }}>
                <canvas ref={archPrint.canvasRef} role="img" aria-label="A stone arch over a narrow street, printed in halftone" />
                <canvas ref={clothRef} aria-hidden="true" />
              </div>
              <div>
                <h3 className="rr-h2" id="rr-mh">
                  <span>Things that</span>
                  <span>should move</span>
                </h3>
                <p className="rr-lede">Preloaders that hand off, scroll scenes that ease, and cloth that answers the wind. Run your pointer through the arch.</p>
                <a className="rr-btn" href="#rr-motion" onClick={(e) => e.preventDefault()}>
                  See the reel <Arrow />
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="rr-sec" id="rr-letters" aria-labelledby="rr-lh">
          <div className="rr-in">
            <div className="rr-sh">
              <h2 id="rr-lh">Letters</h2>
              <span className="rr-rule" />
              <button type="button" className="rr-tog rr-cap" aria-pressed={final} onClick={() => setFinal((v) => !v)}>
                {final ? "Show the red pen" : "Accept all edits"}
              </button>
            </div>
            <div className="rr-lt" ref={letterView as React.RefObject<HTMLDivElement>}>
              {LETTERS.map((l) => (
                <Letter key={l.name} l={l} final={final} />
              ))}
            </div>
          </div>
        </section>

        <section className="rr-sec" id="rr-subscribe" aria-labelledby="rr-sh2">
          <div className="rr-in rr-sub2">
            <div>
              <h2 className="rr-ch" id="rr-sh2">
                Get the next
                <br />
                issue first
              </h2>
              <p className="rr-lede" style={{ marginBottom: 0 }}>
                One letter a month: a new piece, how it was built, and what broke on the way. No tracking pixels, ever.
              </p>
            </div>
            <div className="rr-card">
              <div className="rr-done" aria-live="polite">
                {sent === "done" && (
                  <>
                    <span className="rr-stamp">Filed</span>
                    <p className="rr-pd" style={{ marginTop: 8 }}>
                      {"Issue No. " + (Number(issue) + 1) + " goes to " + mail.trim() + " first."}
                    </p>
                    <button
                      type="button"
                      className="rr-more"
                      style={{ alignSelf: "flex-start" }}
                      onClick={() => {
                        setSent("idle")
                        setMail("")
                      }}
                    >
                      File another card <Arrow />
                    </button>
                  </>
                )}
              </div>
              {sent !== "done" && (
                <form className="rr-ct" ref={cardRef} onSubmit={submit} noValidate>
                  <div className="rr-stampbox" aria-hidden="true">
                    <i />
                    <b>{Number(issue) + 1}</b>
                  </div>
                  <p className="rr-cap" style={{ margin: 0, paddingRight: 96 }}>
                    Reply card
                  </p>
                  <p className="rr-pd" style={{ marginTop: 10, paddingRight: 96 }}>
                    {"Send me issue No. " + (Number(issue) + 1) + " before it goes out."}
                  </p>
                  <label className="rr-cap rr-fl" htmlFor="rr-mail" style={{ color: MUTED }}>
                    Your email
                  </label>
                  <div className="rr-fr">
                    <input
                      id="rr-mail"
                      className="rr-inp"
                      type="email"
                      autoComplete="email"
                      placeholder="name@domain.com"
                      value={mail}
                      onChange={(e) => {
                        setMail(e.target.value)
                        if (err) setErr("")
                      }}
                      aria-invalid={err ? true : undefined}
                      aria-describedby="rr-err"
                    />
                    <button type="submit" className="rr-btn" disabled={sent === "busy"} style={{ height: 52 }}>
                      {sent === "busy" ? "Filing…" : "Subscribe"}
                    </button>
                  </div>
                  <p className="rr-err" id="rr-err" role="alert">
                    {err}
                  </p>
                  <div className="rr-perf" aria-hidden="true" />
                  <div className="rr-stub rr-cap" aria-hidden="true">
                    <span>Tear here</span>
                    <span>{"Postage paid · " + year}</span>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      <div className="rr-foot">
        <HalftoneWordmarkFooter
          wordmark="kedhar"
          label="The Kedhar Review"
          meta={"©" + year + " · Kedhareswer · Issue No. " + issue}
          columns={[
            { title: "Read", links: [{ label: "Cover" }, { label: "Selected work" }, { label: "From the desk" }] },
            { title: "Clients", links: [{ label: "Client 1" }, { label: "Client 2" }, { label: "Client 3" }] },
            { title: "Write in", links: [{ label: email, href: "mailto:" + email }] },
          ]}
          backToTop={false}
          preset="paper"
          palette={{ background: "#e9e2d6", ink: INK, warm: RED }}
          fontFamily="'Inter Tight', 'Helvetica Neue', Arial, sans-serif"
          height="520px"
        />
      </div>

      {menu && (
        <div className="rr-dlg" role="dialog" aria-modal="true" aria-label="Contents" ref={dlgRef}>
          <button type="button" className="rr-tog rr-cap rr-x" onClick={() => setMenu(false)}>
            Close
          </button>
          {NAV.map((n) => (
            <a
              key={n.id}
              href={"#rr-" + n.id}
              onClick={(e) => {
                e.preventDefault()
                setMenu(false)
                window.setTimeout(() => go(n.id), 30)
              }}
            >
              {n.label}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}

export { RedlineReviewTemplate }
