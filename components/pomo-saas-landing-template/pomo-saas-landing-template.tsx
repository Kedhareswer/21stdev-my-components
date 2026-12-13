"use client"

/**
 * Pomo SaaS landing page. Every section is a toy: the giant handwritten headline is a playground (a throwable
 * mascot on letters that squash and get knocked), then the live app with three dares, a messy desk of task tiles
 * that sort themselves onto a timeline, a briefing built from the things you tick, and a second playground.
 * A tomato-red preloader that is the mascot's face shrinks into its body.
 */
import * as React from "react"
import { Pomo, PomoBubble, PomoCheck, PomoIcon, PomoInkButton, PomoRoot, PomoRoll, PomoRound, PomoSticker, PomoUnderline, clamp, damp, fmtHours, type PomoIconName, type PomoPose, type PomoTone } from "@/components/ui/pomo-kit"
import FruitStickerFooter, { type FruitStickerFooterProps } from "@/components/ui/fruit-sticker-footer"
import { PomoAssistantAppTemplate } from "@/components/ui/pomo-assistant-app-template"

const useIso = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

function prefersReduced(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

const OUT = "cubic-bezier(.23,1,.32,1)"
const INOUT = "cubic-bezier(.77,0,.175,1)"

// #region pml-logic
/* Pure helpers: no React, no DOM. Lifted out and run by tests. */
export const RAIL_START = 420
export const RAIL_END = 1200

export function snap15(min: number): number {
  return Math.round(min / 15) * 15
}

export function clampStart(min: number): number {
  const s = snap15(min)
  return s < RAIL_START ? RAIL_START : s > RAIL_END ? RAIL_END : s
}

/** Minutes since midnight to an x on a rail that is width wide with pad on both sides. */
export function timeToX(min: number, width: number, pad: number): number {
  const w = Math.max(1, width - pad * 2)
  return pad + ((min - RAIL_START) / (RAIL_END - RAIL_START)) * w
}

/** The inverse, snapped to 15 minutes and kept on the rail. */
export function xToTime(x: number, width: number, pad: number): number {
  const w = Math.max(1, width - pad * 2)
  return clampStart(RAIL_START + ((x - pad) / w) * (RAIL_END - RAIL_START))
}

/** 570 -> "9:30", 840 -> "2:00". Twelve hour clock without am or pm, as the tiles show it. */
export function fmtClock(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  return ((h + 11) % 12) + 1 + ":" + (m < 10 ? "0" : "") + m
}

/** Hour label for the rail: 7 -> "7 am", 13 -> "1 pm". */
export function hourLabel(h: number): string {
  return ((h + 11) % 12) + 1 + (h < 12 ? " am" : " pm")
}

/** Items in time order, each with its centre x. A later item that would overlap an earlier one goes one row up. */
export function stackRows(xs: number[], minGap: number): number[] {
  const rows: number[] = []
  for (let i = 0; i < xs.length; i++) {
    let r = 0
    for (;;) {
      let clash = false
      for (let j = 0; j < i; j++) {
        if (rows[j] === r && Math.abs(xs[i] - xs[j]) < minGap) {
          clash = true
          break
        }
      }
      if (!clash) break
      r++
    }
    rows.push(r)
  }
  return rows
}

/** Rows for tiles given in any order: they are stacked in time order, the result is in the input order. */
export function rowsFor(starts: number[], width: number, pad: number, minGap: number): number[] {
  const order = starts.map((s, i) => i).sort((a, b) => starts[a] - starts[b] || a - b)
  const rows = stackRows(order.map((i) => timeToX(starts[i], width, pad)), minGap)
  const out: number[] = []
  order.forEach((i, k) => {
    out[i] = rows[k]
  })
  return out
}

/** The line Pomo says when a tile is moved to a new start time. */
export function bubbleLine(id: string, start: number): string {
  if (start < 480) return "That early? Brave."
  if (id === "lunch" && start > 840) return "Late lunch. I'll hold the snacks."
  if (start > 1140) return "That's your evening. Sure?"
  return "Moved. Everything else still fits."
}

export const CARE_LINES: string[] = [
  "Three things on the calendar. The dentist is the only one that can't move.",
  "I'll nudge you ten minutes before each.",
  "Your note to Client 1 is drafted. Two lines, friendly.",
  "Eleven emails. Two need you; I've filed the rest.",
  "If you leave by 8:10 the whole day fits.",
]

/** The morning briefing built from the ticked rows, in row order. */
export function briefing(checks: boolean[]): { row: number; text: string }[] {
  const out: { row: number; text: string }[] = []
  checks.forEach((on, row) => {
    if (on && CARE_LINES[row]) out.push({ row, text: CARE_LINES[row] })
  })
  return out
}

export function thingsLabel(n: number): string {
  return n + (n === 1 ? " thing" : " things")
}

/** "2 things" and "Free" up to two ticks, "3 things" and "Plus, $6 a month" from three. */
export function planLine(n: number): { count: string; plan: string } {
  return { count: thingsLabel(n), plan: n >= 3 ? "Plus, $6 a month" : "Free" }
}

export function daresLine(n: number): string {
  return n + " of 3 done"
}

/** Where the rained tiles come to rest: most on the floor, the rest sitting on the gaps between them. */
export function pileSlots(n: number, width: number, tileW: number, rnd: () => number): { x: number; layer: number }[] {
  const ground = Math.max(2, Math.ceil(n * 0.64))
  const upper = n - ground
  const lo = tileW / 2 + 4
  const hi = Math.max(lo + 1, width - tileW / 2 - 4)
  const gx: number[] = []
  for (let k = 0; k < ground; k++) gx.push(lo + ((hi - lo) * k) / (ground - 1) + (rnd() - 0.5) * 10)
  const out: { x: number; layer: number }[] = gx.map((x) => ({ x: Math.min(hi, Math.max(lo, x)), layer: 0 }))
  for (let j = 0; j < upper; j++) {
    const k = Math.min(ground - 2, Math.floor((j * (ground - 1)) / Math.max(1, upper)))
    out.push({ x: (gx[k] + gx[k + 1]) / 2 + (rnd() - 0.5) * 8, layer: 1 })
  }
  return out
}
// #endregion

const CSS = [
  '.pml{--pml-g:clamp(20px,5vw,72px);--pml-v:clamp(40px,6vh,72px);--pml-nav:64px;--pml-btn:56px;--pml-title:clamp(28px,4vw,48px);',
  '--pml-hero:clamp(40px,min(15vw,calc(var(--pml-h) * .3)),270px)}',
  '.pml[data-compact]{--pml-nav:52px;--pml-btn:44px}',
  '.pml[data-lock]{overflow-y:hidden !important}',
  '.pml{scrollbar-gutter:stable}',
  '.pml h1,.pml h2,.pml h3,.pml p,.pml ul{margin:0;padding:0}.pml ul{list-style:none}.pml a{color:inherit;text-decoration:none}',
  '.pml .pml-in{max-width:1240px;margin:0 auto;width:100%}',
  '.pml .pml-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
  /* no text selection where the visitor drags */
  '.pml .pml-hero,.pml .pml-stage,.pml .pml-tom{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}',
  /* the red field: the preloader grows it and the hero is painted on it, with the same mottle and grain */
  '.pml .pml-red{background-color:#d93226;background-image:radial-gradient(120% 90% at 28% 8%,rgba(255,120,90,.35),transparent 55%),radial-gradient(90% 80% at 85% 95%,rgba(120,10,5,.32),transparent 60%)}',
  ".pml .pml-red::before,.pml .pml-red::after{content:'';position:absolute;inset:0;pointer-events:none}",
  ".pml .pml-red::before{opacity:.45;mix-blend-mode:soft-light;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='900' height='900'%3E%3Cfilter id='m'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.006' numOctaves='3' seed='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='900' height='900' filter='url(%23m)'/%3E%3C/svg%3E\") 50% 50%/cover no-repeat}",
  ".pml .pml-red::after{opacity:.18;mix-blend-mode:multiply;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .35 0 0 0 0 .18 0 0 0 0 .1 0 0 0 1 0'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E\") 0 0/220px 220px}",
  /* hero build beats: the letters rise first, the mascot drops, then copy, button, nav and hint */
  '.pml .pml-b{transition:opacity .5s var(--pm-out) calc(1000ms + var(--i,0) * 280ms),transform .5s var(--pm-out) calc(1000ms + var(--i,0) * 280ms)}',
  '.pml[data-hero=pre] .pml-b{opacity:0;transform:translateY(14px);transition:none}',
  '.pml .pml-wm .pml-lt{transition:opacity .5s var(--pm-out),transform .7s var(--pm-out)}',
  '.pml .pml-wm .pml-lt:nth-of-type(2){transition-delay:90ms}.pml .pml-wm .pml-lt:nth-of-type(3){transition-delay:180ms}.pml .pml-wm .pml-lt:nth-of-type(4){transition-delay:270ms}',
  '.pml[data-hero=pre] .pml-wm .pml-lt{opacity:0;transform:translateY(30%);transition:none}',
  /* preloader: paper, a breathing tomato and a count; its skin grows into the field */
  '.pml{scrollbar-width:none}.pml::-webkit-scrollbar{display:none}',
  '.pml .pml-pre-w{position:sticky;top:0;height:0;z-index:100}',
  '.pml .pml-pre{position:absolute;left:0;top:0;width:100%;height:var(--pml-h);overflow:hidden;cursor:pointer}',
  '.pml .pml-paper{position:absolute;inset:0;background:var(--pm-paper)}',
  /* the field is the tomato body colour, flat, so its last frame is his body */
  '.pml .pml-field{position:absolute;inset:0;z-index:2;background:#e2372b}',
  '.pml .pml-ptom{position:absolute;left:50%;top:50%;z-index:1;opacity:0;transform-origin:50% 92%;translate:-50% -54%}',
  '.pml .pml-face{position:absolute;left:50%;top:50%;z-index:3;transform-origin:50% 54%}',
  '.pml .pml-face svg{display:block;width:100%;height:100%;max-width:none;overflow:visible}',
  /* nav: a cream pill floating over the hero, a rolling tomato marks the current section */
  '.pml .pml-nav{position:sticky;top:0;z-index:30;height:0}',
  '.pml .pml-pill{position:absolute;left:50%;top:clamp(10px,2vh,18px);transform:translateX(-50%);display:flex;align-items:center;gap:clamp(8px,1.6vw,20px);width:min(calc(100% - 2 * var(--pml-g)),760px);padding:6px 6px 6px 14px;border-radius:999px;background:var(--pm-card);color:var(--pm-ink);box-shadow:0 1px 0 rgba(58,31,20,.06),0 10px 30px -14px rgba(58,31,20,.35)}',
  '.pml .pml-brand{display:flex;align-items:center;gap:6px;font-size:22px;line-height:1;color:var(--pm-ink);text-decoration:none;flex:none;padding-bottom:2px}',
  '.pml .pml-brand:focus-visible,.pml .pml-nl:focus-visible,.pml .pml-ncta:focus-visible,.pml .pml-nmenu:focus-visible,.pml .pml-sl:focus-visible{outline:2px solid var(--pm-tomato);outline-offset:3px;border-radius:999px}',
  '.pml .pml-nls{position:relative;display:flex;justify-content:center;gap:clamp(4px,1vw,14px);flex:1;margin:0;padding:0 0 8px;list-style:none;min-width:0}',
  '.pml .pml-nl{padding:8px 10px 4px;border:0;background:none;color:var(--pm-ink);font:500 15px/1.2 var(--pm-body);cursor:pointer;white-space:nowrap;opacity:.7;transition:opacity .2s ease}',
  '.pml .pml-nl[aria-current]{opacity:1}',
  '@media (hover:hover) and (pointer:fine){.pml .pml-nl:hover{opacity:1}}',
  '.pml .pml-ball{position:absolute;left:0;bottom:-4px;width:14px;height:14px;opacity:0;pointer-events:none}',
  '.pml .pml-ball svg{display:block;width:100%;height:100%;overflow:visible;max-width:none}',
  '.pml .pml-ncta{flex:none;height:42px;padding:0 20px;border:0;border-radius:999px;background:var(--pm-ink);color:var(--pm-paper);font:600 15px/1 var(--pm-body);cursor:pointer;transition:transform .16s var(--pm-out)}',
  '.pml .pml-ncta:active,.pml .pml-nmenu:active,.pml .pml-sl:active{transform:scale(.97)}',
  '.pml .pml-nmenu{display:none;align-items:center;gap:8px;height:42px;padding:0 16px;border:0;border-radius:999px;background:var(--pm-ink);color:var(--pm-paper);font:600 15px/1 var(--pm-body);cursor:pointer;transition:transform .16s var(--pm-out)}',
  '.pml .pml-nmi{position:relative;width:14px;height:10px}',
  '.pml .pml-nmi i{position:absolute;left:0;width:100%;height:2px;border-radius:2px;background:currentColor;transition:transform .25s var(--pm-out),top .25s var(--pm-out)}',
  '.pml .pml-nmi i:first-child{top:1px}.pml .pml-nmi i:last-child{top:7px}',
  '.pml .pml-nmi[data-open] i:first-child{top:4px;transform:rotate(45deg)}.pml .pml-nmi[data-open] i:last-child{top:4px;transform:rotate(-45deg)}',
  '.pml .pml-sheet{position:absolute;right:0;top:calc(100% + 8px);display:none;flex-direction:column;gap:4px;width:min(260px,calc(100vw - 2 * var(--pml-g)));padding:10px;border-radius:24px;background:var(--pm-card);box-shadow:0 18px 40px -16px rgba(58,31,20,.45);transform-origin:calc(100% - 40px) 0;opacity:0;transform:translateY(-6px) scale(.96);pointer-events:none;transition:opacity .18s var(--pm-out),transform .18s var(--pm-out)}',
  '.pml .pml-sheet[data-open]{opacity:1;transform:none;pointer-events:auto;transition-duration:.24s}',
  '.pml .pml-sl{padding:12px 14px;border:0;border-radius:16px;background:none;color:var(--pm-ink);font:500 18px/1.2 var(--pm-body);text-align:left;cursor:pointer}',
  '.pml .pml-sl[aria-current]{background:var(--pm-shelf)}',
  '.pml .pml-scta{margin-top:6px;width:100%}',
  '@media (max-width:719px){.pml .pml-nls,.pml .pml-pill>.pml-ncta{display:none}.pml .pml-nmenu{display:flex;margin-left:auto}.pml .pml-sheet{display:flex}}',
  '@media (prefers-reduced-motion:reduce){.pml .pml-ball,.pml .pml-sheet{transition:opacity .2s ease!important}}',
  /* hero: the wordmark, its ink fitted to the width; the copy tucked beside the descender of the p */
  '.pml .pml-hero{position:relative;isolation:isolate;overflow:hidden;min-height:var(--pml-h);padding:calc(clamp(64px,10vh,84px) + var(--tomh,120px)) 0 clamp(20px,4vh,44px);display:flex;flex-direction:column;justify-content:center;color:#fbf1e6}',
  '.pml .pml-hero>*{position:relative;z-index:1}.pml .pml-hero>.pml-wm{position:static}',
  '.pml .pml-wm{font-family:var(--pm-hand);font-weight:400;font-size:var(--wm,200px);line-height:1;margin:0 0 var(--wmb,0px);white-space:nowrap;letter-spacing:0;color:#fbf1e6}',
  '.pml .pml-wm .pml-ln{position:relative;z-index:1}',
  '.pml .pml-ln{display:block;position:relative;width:fit-content}',
  '.pml .pml-ln2{margin-left:clamp(24px,9vw,160px);margin-top:.05em}',
  '.pml .pml-ln i{display:inline-block;width:0;height:0}',
  '.pml .pml-lt{display:inline-block;transition:transform .25s var(--pm-out)}',
  '.pml .pml-lg{display:inline-block;transform-origin:50% 100%}',
  '.pml .pml-wm .pml-lg{text-shadow:0 .018em 0 #a5231a}',
  '@media (hover:hover) and (pointer:fine){.pml .pml-lt:hover{transform:translateY(-4%) rotate(-2deg)}.pml .pml-lt:nth-child(even):hover{transform:translateY(-4%) rotate(2deg)}}',
  '@keyframes pml-draw{from{clip-path:inset(-100% 100% -100% -5%)}to{clip-path:inset(-100% -5% -100% -5%)}}',
  '@keyframes pml-up{from{opacity:0;transform:translateY(6px)}}',
  '@keyframes pml-w{from{opacity:0;filter:blur(4px)}}',
  '.pml .pml-w{display:inline-block;animation:pml-w .25s var(--pm-out) both}',
  '.pml .pml-hrow{display:flex;align-items:flex-end;justify-content:space-between;gap:20px 32px;flex-wrap:wrap;padding:clamp(10px,1.6vh,18px) var(--pml-g) 0;min-height:var(--desc,0px)}.pml .pml-hero[data-stem] .pml-hrow{padding-left:var(--stem)}.pml .pml-hero[data-nohint] .pml-hint{display:none}',
  '.pml .pml-copy{flex:1 1 260px;min-width:0;max-width:460px}',
  '.pml .pml-tag{font-size:clamp(26px,3vw,44px);line-height:1.05;letter-spacing:.03em}',
  '.pml .pml-sup{margin-top:10px;font-size:17px;line-height:1.5;color:#fbf1e6}',
  '.pml .pml-go{flex:none;height:var(--pml-btn);padding:0 28px;border:0;border-radius:999px;background:#fbf1e6;color:#23231e;font:700 17px var(--pm-body);display:inline-flex;align-items:center;gap:10px;cursor:pointer;box-shadow:0 18px 30px -18px rgba(70,10,5,.8);transition:transform .16s var(--pm-out)}',
  '.pml .pml-go:active{transform:scale(.97)}.pml .pml-go:focus-visible{outline:2px solid #fbf1e6;outline-offset:3px}',
  '.pml .pml-hero[data-thrown] .pml-hint{opacity:0;transition:opacity .25s var(--pm-out)}',
  '.pml .pml-hint{position:absolute;z-index:2;left:var(--hintx,60%);top:var(--hinty,20%);font-size:20px;letter-spacing:.05em;color:#fbf1e6;pointer-events:none;white-space:nowrap}',
  '.pml .pml-tom{position:absolute;left:0;top:0;z-index:5;transform-origin:50% 100%;touch-action:none;cursor:grab;transition:opacity .12s linear}',
  '.pml .pml-tom[data-held]{cursor:grabbing;filter:drop-shadow(0 14px 14px rgba(70,10,5,.35))}',
  ".pml .pml-hero .pml-tom::after{content:'';position:absolute;left:12%;right:12%;bottom:-6px;height:14px;border-radius:50%;background:radial-gradient(closest-side,rgba(90,12,6,.55),rgba(90,12,6,0));z-index:-1}",
  '.pml .pml-sq{width:100%;height:100%;transform-origin:50% 100%}',
  '.pml .pml-tom .pm-tom-sq{transition:transform .14s var(--pm-out)}',
  '.pml[data-compact] .pml-tag{font-size:24px}.pml[data-compact] .pml-sup{font-size:14px;margin-top:4px}.pml[data-compact] .pml-hint{display:none}',
    /* sections */
  '.pml .pml-sec{padding:var(--pml-v) var(--pml-g)}',
  '.pml .pml-head{margin-bottom:clamp(24px,4vh,48px)}',
  '.pml .pml-title{font-family:var(--pm-hand);font-weight:400;font-size:var(--pml-title);line-height:1.1;letter-spacing:.02em;transition:opacity .2s var(--pm-out)}',
  '.pml .pml-title[data-fade]{opacity:0}',
  '.pml .pml-cnt{margin-top:8px;font-size:16px}',
  '.pml[data-rv=on] [data-pml-reveal]:not([data-in]){opacity:0;transform:translateY(14px)}',
  '.pml [data-pml-reveal]{transition:opacity .42s var(--pm-out),transform .42s var(--pm-out)}',
  /* 1 try */
  '.pml .pml-try .pma{background:transparent!important}',
  /* the phone's own drop shadow must not be cut by the app's stage box */
  '.pml .pml-phonebox .pma,.pml .pml-phonebox .pm-stage{overflow:visible}',
  /* one tomato: every stop keeps its place in the layout, but only the stop the tomato is at shows it */
  '.pml [data-pomo-stop][data-away],.pml .pml-phonebox[data-away] .pma-tom{opacity:0!important;pointer-events:none!important}',
  '.pml .pml-stop{display:inline-block;flex:none;line-height:0}',
  '.pml .pml-trav{position:absolute;left:0;top:0;z-index:28;width:176px;height:191px;transform-origin:0 0;pointer-events:none;opacity:0}',
  '.pml .pml-band{position:relative;overflow:hidden;border-radius:28px;background:var(--pm-shelf);--pml-floor:132px;padding:clamp(24px,4vw,48px) clamp(16px,3vw,40px) var(--pml-floor)}',
  '.pml .pml-bandin{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,420px) minmax(0,1fr);gap:24px;align-items:center;position:relative}',
  '.pml .pml-pcol{display:flex;flex-direction:column;gap:clamp(48px,14vh,140px);min-width:0}',
  '.pml .pml-pcol[data-side=l]{align-items:flex-start}.pml .pml-pcol[data-side=r]{align-items:flex-end}',
  '.pml .pml-phonebox{min-width:0;position:relative}',
  '.pml .pml-dare{display:grid;gap:6px;justify-items:start;max-width:280px}',
  '.pml .pml-dn{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--pm-ink);color:var(--pm-paper);font:700 14px/1 var(--pm-body);transition:background-color .25s var(--pm-out)}',
  '.pml .pml-dare[data-done] .pml-dn{background:var(--pm-leaf)}',
  '.pml .pml-pcol[data-side=r] .pml-dare{justify-items:end;text-align:right}',
  '.pml .pml-dr{display:flex;align-items:center;gap:10px}',
  '.pml .pml-pcol[data-side=r] .pml-dr{flex-direction:row-reverse}',
  '.pml .pml-dw{position:relative;display:inline-block;font-family:var(--pm-hand);letter-spacing:.05em;font-size:clamp(22px,2.4vw,30px);line-height:1.2}',
  '.pml .pml-strike{position:absolute;left:-2%;top:50%;width:104%;height:.3em;margin-top:-.15em;overflow:visible;fill:none;stroke:var(--pm-tomato);stroke-width:2.6;stroke-linecap:round;pointer-events:none;animation:pml-draw .45s var(--pm-out) both}',
  '.pml .pml-strike path,.pml .pml-tick path{vector-effect:non-scaling-stroke}',
  '.pml .pml-tick{width:28px;height:28px;flex:none;fill:none;stroke:var(--pm-leaf);stroke-width:3;stroke-linecap:round;stroke-linejoin:round;animation:pml-draw .4s var(--pm-out) .2s both}',
  '.pml .pml-arr{width:96px;height:24px;margin-top:4px;fill:none;stroke:var(--pm-ink);stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;transition:opacity .3s var(--pm-out)}',
  '.pml .pml-pcol[data-side=r] .pml-arr{transform:scaleX(-1)}',
  '.pml .pml-dare[data-done] .pml-arr{opacity:0}',
  '.pml .pml-dh{font-size:14px;line-height:1.45;max-width:30ch}',
  '.pml .pml-rain{position:absolute;inset:0;z-index:6;pointer-events:none;overflow:hidden}',
  '.pml .pml-rt{position:absolute;left:0;top:0;width:58px;height:70px;opacity:0}',
  /* 2 sort */
  '.pml .pml-sbar{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px 20px}',
  '.pml .pml-slot{display:flex;align-items:flex-end;gap:12px;min-width:0;flex:1 1 320px}',
  '.pml .pml-slot .pm-bubble{min-width:0;margin-bottom:14px}',
  '.pml .pml-sctl{display:flex;align-items:center;gap:8px 20px;flex-wrap:wrap;justify-content:flex-end;padding-bottom:12px}',
  '.pml .pml-sctl .pm-ink{width:auto;height:var(--pml-btn);padding:0 28px}',
  '.pml .pml-tot{font-size:16px;font-weight:500;white-space:nowrap}',
  '.pml .pml-stage{position:relative}',
  '.pml .pml-desk{position:relative;background:var(--pm-shelf);border-radius:28px;min-height:clamp(260px,38vh,400px)}',
  /* the recap enters only after the tiles have left the desk, and leaves fast before they scatter back */
  '.pml .pml-recap{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;gap:clamp(16px,3vh,32px);padding:clamp(20px,4vw,56px);pointer-events:none}',
  '.pml .pml-rsay{font-family:var(--pm-hand);font-size:clamp(26px,3.4vw,48px);line-height:1.1;letter-spacing:.02em;animation:pml-rin .6s var(--pm-out) .55s both}',
  '.pml .pml-rfacts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(10px,2vw,24px);margin:0}',
  '.pml .pml-rf{display:flex;flex-direction:column-reverse;justify-content:flex-end;gap:6px;padding:clamp(14px,2vw,22px);border-radius:20px;background:var(--pm-card);animation:pml-rin .6s var(--pm-out) both;animation-delay:calc(.62s + var(--i) * 70ms)}',
  '.pml .pml-rf dd{margin:0;font:700 clamp(28px,3.6vw,52px)/1 var(--pm-body);letter-spacing:-.03em;font-variant-numeric:tabular-nums}',
  '.pml .pml-rf dt{font-size:15px;line-height:1.35;color:var(--pm-soft)}',
  '@keyframes pml-rin{from{opacity:0;transform:translateY(14px) scale(.97);filter:blur(6px)}}',
  '@media (max-width:640px){.pml .pml-rfacts{grid-template-columns:minmax(0,1fr)}.pml .pml-rf{flex-direction:row-reverse;justify-content:space-between;align-items:baseline}.pml .pml-rf dd{font-size:24px}}',
  '.pml .pml-rail{position:relative;margin-top:12px;border-radius:16px;background:color-mix(in srgb,var(--pm-ink) 4%,transparent)}',
  '.pml .pml-rl{position:absolute;left:34px;right:34px;height:2px;border-radius:1px;background:var(--pm-ink);opacity:.5}',
  '.pml .pml-rk{position:absolute;width:2px;height:8px;margin-left:-1px;background:var(--pm-ink);opacity:.5}',
  '.pml .pml-rh{position:absolute;transform:translateX(-50%);font-family:var(--pm-hand);letter-spacing:.05em;font-size:14px;line-height:1;color:var(--pm-soft);white-space:nowrap}',
  '.pml .pml-tile{position:absolute;left:0;top:0;width:58px;height:70px;touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none}',
  '.pml .pml-tile[data-held]{cursor:grabbing}',
  '.pml .pml-tile:focus-visible{outline:2px solid var(--pm-ink);outline-offset:3px;border-radius:12px}',
  '.pml .pml-tchip{position:absolute;left:50%;top:-26px;transform:translateX(-50%);padding:1px 10px 3px;border-radius:999px;background:var(--pm-ink);color:var(--pm-on-ink);font-size:14px;line-height:20px;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .2s var(--pm-out)}',
  '.pml .pml-tchip[data-on]{opacity:1}',
  /* 3 care */
  '.pml .pml-care{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:clamp(24px,4vw,56px);align-items:start}',
  '.pml .pml-checks{display:grid;gap:8px}',
  '.pml .pml-plan{margin-top:24px;font-family:var(--pm-hand);letter-spacing:.05em;font-size:26px;line-height:1.25;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 12px}',
  '.pml .pml-plan .pml-sep{color:var(--pm-soft)}',
  '.pml .pml-cta3{margin-top:20px;display:flex;flex-wrap:wrap;align-items:center;gap:12px 24px}',
  '.pml .pml-qb{font-size:16px;font-weight:500;border-bottom:1.5px solid color-mix(in srgb,var(--pm-ink) 35%,transparent);padding:0 0 1px;transition:border-color .25s var(--pm-out)}',
  '.pml .pml-qb:hover{border-color:var(--pm-tomato)}',
  '.pml .pml-more{margin-top:14px;display:grid;gap:6px;font-size:14px;animation:pml-up .3s var(--pm-out) both}',
  '.pml .pml-more li{display:flex;align-items:center;gap:8px}',
  '.pml .pml-thread{padding:clamp(14px,2vw,20px)}',
  '.pml .pml-thr{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-bottom:6px}',
  '.pml .pml-stamp{font-family:var(--pm-hand);letter-spacing:.05em;font-size:22px;line-height:1.1;color:var(--pm-tomato);border:2px solid var(--pm-tomato);border-radius:8px;padding:2px 12px 4px;transform:rotate(-4deg);white-space:nowrap}',
  '.pml .pml-list{display:flex;flex-direction:column;gap:8px}',
  '.pml .pml-lwrap{display:grid;align-items:start}.pml .pml-lwrap>.pml-list{grid-area:1/1}.pml .pml-ghost{visibility:hidden;pointer-events:none}.pml .pml-ghost .pml-bb{animation:none!important;opacity:1!important;transform:none!important}',
  '.pml .pml-bb{transform-origin:0 50%;transition:opacity .2s var(--pm-out)}',
  '.pml .pml-bb[data-shown=false]{opacity:0}',
  '.pml .pml-bb[data-phase=out]{animation:pml-out .18s var(--pm-out) both}',
  '@keyframes pml-out{to{opacity:0;transform:scale(.96)}}',
  '.pml .pml-bb .pm-bubble{line-height:22px}',
  '.pml .pml-bb[data-soft] .pm-bubble{color:var(--pm-soft)}',
  /* 4 end */
  /* footer */
  '.pml .pml-foot{position:relative}.pml .pml-foot .fsf-stage{padding-top:clamp(40px,6cqw,88px);padding-bottom:clamp(40px,5cqw,72px)}.pml .pml-foot .fsf-sub{margin-top:1.4em}.pml .pml-foot .fsf-bar{margin:0 var(--pml-g)}',
  /* the farewell word gets a line of its own: cycling it changes only that line, never the headline or what sits below */
  '.pml .pml-foot .fsf-head{flex-direction:column;align-items:center}.pml .pml-foot .fsf-script{margin:.28em 0 .42em}',
  /* the travelling tomato's last stop sits on top of the sign-off */
  '.pml .pml-defs{position:absolute;width:0;height:0;overflow:hidden}.pml .pml-foot .fsf-script svg{filter:url(#pml-ink)}',
  '.pml .pml-fstop{position:absolute;left:50%;top:clamp(20px,3cqw,40px);transform:translateX(-50%);z-index:3}',
  '.pml .pml-foot .fsf-stage{padding-top:calc(clamp(20px,3cqw,40px) + 108px)}',
  /* the sign-off keeps its headline and farewell; its email row and bar move into the ink footer below */
  '.pml .pml-foot .fsf-contact,.pml .pml-foot .fsf-bar{display:none}',
  '.pml .pml-ink{position:relative;margin-top:24px;background:var(--pm-ink);color:#f3ecdf;padding:clamp(56px,8vw,96px) var(--pml-g) 0}',
  '.pml .pml-tear{position:absolute;left:0;top:-1px;width:100%;height:clamp(14px,2vw,24px);fill:var(--pm-paper);display:block;max-width:none}',
  '.pml .pml-ig{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,300px);gap:clamp(32px,5vw,72px);align-items:start}',
  '.pml .pml-iw{font-size:clamp(44px,5vw,72px);line-height:1;color:#e2372b;letter-spacing:.02em}',
  '.pml .pml-ip{margin-top:14px;font-size:16px;line-height:1.55;max-width:36ch;color:rgba(243,236,223,.78)}',
  '.pml .pml-im{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin-top:24px}',
  '.pml .pml-imail{color:#f3ecdf;font-size:16px;text-decoration:none;border-bottom:1.5px solid rgba(243,236,223,.35);padding-bottom:2px;overflow-wrap:anywhere;transition:border-color .2s ease}',
  '.pml .pml-icopy{display:inline-grid;height:32px;padding:0 14px;border:1.5px solid rgba(243,236,223,.35);border-radius:999px;background:none;color:#f3ecdf;font:600 13px/1 var(--pm-body);cursor:pointer;transition:transform .16s var(--pm-out),border-color .2s ease}',
  '.pml .pml-icopy>span{grid-area:1/1;align-self:center;justify-self:center;opacity:0;transform:translateY(4px);transition:opacity .2s var(--pm-out),transform .2s var(--pm-out)}',
  '.pml .pml-icopy>span[data-on]{opacity:1;transform:none}',
  '.pml .pml-icopy:active,.pml .pml-ink button.pml-il:active{transform:scale(.97)}',
  '.pml .pml-icols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}',
  '.pml .pml-ih{font-size:13px;font-weight:700;letter-spacing:.02em;color:rgba(243,236,223,.55);margin-bottom:14px}',
  '.pml .pml-icols ul{list-style:none;margin:0;padding:0;display:grid;gap:10px;justify-items:start}',
  '.pml .pml-il{display:inline-block;padding:2px 0;border:0;background:none;color:#f3ecdf;font:500 16px/1.4 var(--pm-body);text-align:left;cursor:pointer;transition:color .2s ease}',
  '.pml .pml-ilc{cursor:default;color:rgba(243,236,223,.78)}',
  '@media (hover:hover) and (pointer:fine){.pml .pml-imail:hover{border-color:#f3ecdf}.pml .pml-icopy:hover{border-color:#f3ecdf}.pml .pml-ink button.pml-il:hover{color:#e2372b}.pml .pml-tk:hover .pml-tkp{transform:rotate(0deg) translateY(-4px)}}',
  '.pml .pml-ink :is(button,a):focus-visible{outline:2px solid #e2372b;outline-offset:3px;border-radius:6px}',
  '.pml .pml-tkp{background:#fbf8f2;color:var(--pm-ink);border-radius:6px;padding:18px 20px 16px;transform:rotate(3deg);transform-origin:50% 0;transition:transform .45s var(--pm-out);box-shadow:0 2px 0 rgba(0,0,0,.25),0 22px 36px -18px rgba(0,0,0,.7);-webkit-mask:radial-gradient(circle 5px at 50% 100%,transparent 98%,#000) 0 0/14px 100% repeat-x;mask:radial-gradient(circle 5px at 50% 100%,transparent 98%,#000) 0 0/14px 100% repeat-x}',
  '.pml .pml-tkh{display:flex;justify-content:space-between;align-items:baseline;padding-bottom:10px;border-bottom:1.5px dashed rgba(58,31,20,.3)}',
  '.pml .pml-tkh .pm-hand{font-size:26px;color:#e2372b;letter-spacing:.03em}.pml .pml-tkh>span:last-child{font-size:13px;font-weight:700;color:var(--pm-soft)}',
  '.pml .pml-tkp ol{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:8px}',
  '.pml .pml-tkp li{display:grid;grid-template-columns:52px minmax(0,1fr);gap:8px;font-size:15px;line-height:1.35}',
  '.pml .pml-tkp li b{font-variant-numeric:tabular-nums}',
  '.pml .pml-tkf{margin-top:12px;padding:10px 0 8px;border-top:1.5px dashed rgba(58,31,20,.3);font-size:13px;color:var(--pm-soft)}',
  '.pml .pml-ibar{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px 20px;margin-top:clamp(48px,7vw,88px);padding:18px 0 24px;border-top:1px solid rgba(243,236,223,.18);font-size:14px;color:rgba(243,236,223,.7)}',
  '.pml .pml-ibar .pml-il{font-size:14px}',
  '@media (max-width:959px){.pml .pml-ig{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.pml .pml-ia{grid-column:1/-1}}',
  '@media (max-width:599px){.pml .pml-ig{grid-template-columns:minmax(0,1fr)}.pml .pml-tk{max-width:320px;padding:0 10px}}',
  /* Phones: the words fill the width, so the stickers move into the gaps beside Pomo and the script instead of sitting on letters. */
  '@media (max-width:599px){.pml .pml-foot .fsf-stk:nth-child(1 of .fsf-stk){--x:20%!important;--y:-34%!important}.pml .pml-foot .fsf-stk:nth-child(2 of .fsf-stk){--x:85%!important;--y:-38%!important}.pml .pml-foot .fsf-stk:nth-child(3 of .fsf-stk){--x:24%!important;--y:66%!important}.pml .pml-foot .fsf-stk:nth-child(4 of .fsf-stk){--x:76%!important;--y:65%!important}}',
  '@media (prefers-reduced-motion:reduce){.pml .pml-tkp{transition:none}}',
  /* responsive */
  '@media (max-width:899px){.pml .pml-bandin{grid-template-columns:minmax(0,1fr)}.pml .pml-pcol{flex-direction:row;flex-wrap:wrap;justify-content:center;gap:20px 32px}',
  '.pml .pml-pcol[data-side=l]{order:1}.pml .pml-pcol[data-side=r]{order:2}.pml .pml-phonebox{order:3;max-width:420px;margin:0 auto;width:100%}',
  '.pml .pml-arr{display:none}.pml .pml-pcol{flex-direction:column!important;align-items:flex-start!important;gap:6px!important}.pml .pml-dw{font-size:20px}.pml .pml-bandin{gap:6px}.pml .pml-phonebox{margin-top:10px!important}',
  '.pml .pml-pcol[data-side=r] .pml-dare{justify-items:start;text-align:left}.pml .pml-pcol[data-side=r] .pml-dr{flex-direction:row}',
  '.pml .pml-care{grid-template-columns:minmax(0,1fr)}}',
  '@media (max-width:699px){.pml .pml-band{--pml-floor:236px}.pml .pml-sctl{order:-1;width:100%;justify-content:flex-start}}',
  '@media (max-width:599px){.pml .pml-rh[data-skip]{display:none}}',
  '@media (prefers-reduced-motion:reduce){.pml .pml-b,.pml [data-pml-reveal],.pml .pml-nl,.pml .pml-nl::after,.pml .pml-tom .pm-tom-sq,.pml .pml-lt,.pml .pml-title,.pml .pml-bb,.pml .pml-tchip{transition:none}',
  '.pml .pml-sheet,.pml .pml-hl .pm-under path,.pml .pml-w,.pml .pml-strike,.pml .pml-tick,.pml .pml-dh,.pml .pml-more,.pml .pml-rsay,.pml .pml-rf{animation:none !important}.pml .pml-bb[data-phase=out]{animation:none !important;opacity:0}}',
].join("\n")

const ix = (i: number) => ({ ["--i" as string]: i }) as React.CSSProperties

const LINKS = [
  { id: "try", label: "Try it" },
  { id: "sort", label: "Sort a day" },
  { id: "care", label: "What it does" },
]

function landMascot(tom: HTMLDivElement | null, sq: HTMLDivElement | null) {
  if (tom) tom.style.opacity = "1"
  if (sq && typeof sq.animate === "function") {
    sq.animate([{ transform: "scale(.8,.8)" }, { transform: "scale(1.22,.8)", offset: 0.35 }, { transform: "scale(.94,1.08)", offset: 0.7 }, { transform: "scale(1,1)" }], { duration: 520, easing: OUT })
  }
}

/** Each character is its own inline-block, so it can lift on hover and be squashed or knocked by the mascot. */
function Letters(props: { text: string }) {
  return (
    <>
      {props.text.split(" ").map((w, wi) => (
        <React.Fragment key={wi}>
          {wi > 0 ? " " : null}
          {w.split("").map((c, i) => (
            <span key={i} className="pml-lt" aria-hidden="true">
              <span className="pml-lg">{c}</span>
            </span>
          ))}
        </React.Fragment>
      ))}
    </>
  )
}

/** Words that stream in one by one (blur and fade, 55 ms apart). */
function Stream(props: { text: string }) {
  return (
    <>
      {props.text.split(" ").map((w, i) => (
        <React.Fragment key={i}>
          <span className="pml-w" style={{ animationDelay: i * 55 + "ms" }}>
            {w}
          </span>{" "}
        </React.Fragment>
      ))}
    </>
  )
}

/** A rAF loop that only runs while it has something to move and is on screen. step returns true while busy. */
function makeLoop(step: (dt: number) => boolean) {
  let raf = 0
  let last = 0
  let run = false
  let vis = true
  const tick = (now: number) => {
    raf = 0
    if (!run || !vis) return
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (step(dt)) raf = window.requestAnimationFrame(tick)
    else run = false
  }
  return {
    wake() {
      run = true
      if (!raf && vis) {
        last = performance.now()
        raf = window.requestAnimationFrame(tick)
      }
    },
    setVisible(v: boolean) {
      vis = v
      if (v && run && !raf) {
        last = performance.now()
        raf = window.requestAnimationFrame(tick)
      }
      if (!v && raf) {
        window.cancelAnimationFrame(raf)
        raf = 0
      }
    },
    stop() {
      run = false
      if (raf) window.cancelAnimationFrame(raf)
      raf = 0
    },
  }
}

/** Calls cb with whether el is on screen inside the scroll root. Returns the disposer. */
function onScreen(root: HTMLElement | null, el: HTMLElement, cb: (v: boolean) => void, margin?: string): () => void {
  if (typeof IntersectionObserver === "undefined") {
    cb(true)
    return () => {}
  }
  const io = new IntersectionObserver(
    (es) => {
      cb(es[es.length - 1].isIntersecting)
    },
    { root, rootMargin: margin ?? "100px 0px 100px 0px" },
  )
  io.observe(el)
  return () => io.disconnect()
}

function rootOf(el: Element | null): HTMLElement | null {
  return el ? (el.closest(".pml") as HTMLElement | null) : null
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a)

// ------------------------------------------------------------------------------------------ mascot playground
interface Lt {
  el: HTMLElement
  c: number
  w: number
  top: number
  bottom: number
  r: number
  rv: number
  s: number
  sv: number
  cd: number
  on: boolean
}
type Floor = { y: number; l: number; r: number; L?: Lt[] }
type PgOpts = {
  box: HTMLElement
  tom: HTMLElement
  root: HTMLElement
  ref: HTMLElement
  lines: HTMLElement[]
  homeLine: number
  homeAt: number
  bottomGap: number
  setSize: (n: number) => void
  setPose: (p: PomoPose) => void
  pre: () => boolean
  /** Character whose ink top is the floor (measured with canvas). Without it the floor sits .66em above the baseline. */
  xhChar?: string
  /** Index of the letter on the home line that the mascot stands on. Without it homeAt is used. */
  homeLetter?: number
  sizeK?: number
  maxSize?: number
}

/**
 * The mascot playground, used by the hero and by the closing line: floors from the text lines, grab and fling,
 * bounce, land, hop home. Letters under its feet squash and letters it hits from the side are knocked.
 */
function runPlayground(o: PgOpts): () => void {
  const { box, tom, root, ref, lines } = o
  const reduced = prefersReduced()
  const G = 2600
  let W = 0
  let Sz = 80
  let H = Sz * 1.083
  let HW = Sz * 0.42
  let floors: Floor[] = []
  let homeFloor: Floor | null = null
  let hx = 0
  let hy = 0
  let st = "idle"
  let x = 0
  let y = 0
  let vx = 0
  let vy = 0
  let rot = 0
  let sc = 1
  let t = 0
  let T = 0
  let jx = 0
  let jy = 0
  let arc = 0
  let dir = 1
  let dx = 0
  let dy = 0
  let cur = "idle" as PomoPose
  let visible = true
  let hist: { t: number; x: number; y: number }[] = []
  const lineL: Lt[][] = lines.map((ln) =>
    Array.from(ln.querySelectorAll(".pml-lg")).map((el) => ({ el: el as HTMLElement, c: 0, w: 0, top: 0, bottom: 0, r: 0, rv: 0, s: 0, sv: 0, cd: 0, on: false })),
  )
  const allL: Lt[] = ([] as Lt[]).concat(...lineL)
  const setP = (p: PomoPose) => {
    if (p !== cur) {
      cur = p
      o.setPose(p)
    }
  }
  const go = (s: string, p?: PomoPose) => {
    st = s
    t = 0
    if (p) setP(p)
  }

  const measure = () => {
    W = box.clientWidth
    const hh = box.clientHeight
    const fs = parseFloat(window.getComputedStyle(ref).fontSize) || 100
    Sz = clamp(Math.round(fs * (o.sizeK ?? 0.42)), 56, o.maxSize ?? 112)
    let xh = 0.66
    if (o.xhChar) {
      const cx = document.createElement("canvas").getContext("2d")
      if (cx) {
        const cs = window.getComputedStyle(ref)
        cx.font = cs.fontWeight + " " + fs + "px " + cs.fontFamily
        const m = cx.measureText(o.xhChar)
        if (m.actualBoundingBoxAscent > 0) xh = m.actualBoundingBoxAscent / fs
      }
    }
    H = Sz * 1.083
    HW = Sz * 0.42
    o.setSize(Sz)
    const fl = (ln: HTMLElement, li: number): Floor => {
      const pb = ln.querySelector("i") as HTMLElement | null
      const lr = ln.getBoundingClientRect()
      lineL[li].forEach((l) => {
        const outer = (l.el.parentElement as HTMLElement).getBoundingClientRect()
        l.c = ln.offsetLeft + (outer.left - lr.left) + outer.width / 2
        l.w = outer.width
        l.top = ln.offsetTop + (outer.top - lr.top)
        l.bottom = ln.offsetTop + (outer.bottom - lr.top)
      })
      return { y: ln.offsetTop + (pb ? pb.offsetTop : fs * 0.8) - fs * xh, l: ln.offsetLeft, r: ln.offsetLeft + ln.offsetWidth, L: lineL[li] }
    }
    const fls = lines.map(fl)
    const bottom: Floor = { y: hh - o.bottomGap, l: -1e5, r: 1e5 }
    floors = fls.concat([bottom]).sort((p, q) => p.y - q.y)
    homeFloor = fls[o.homeLine]
    const hl = o.homeLetter != null ? lineL[o.homeLine][o.homeLetter] : null
    hx = hl ? hl.c : homeFloor.l + (homeFloor.r - homeFloor.l) * o.homeAt
    hy = homeFloor.y
    if (st === "idle" || st === "land") {
      x = hx
      y = hy
    }
  }

  const squash = (f: Floor, px: number, k: number) => {
    if (reduced || !f.L) return
    const near = f.L.slice()
      .sort((a, b) => Math.abs(a.c - px) - Math.abs(b.c - px))
      .filter((l) => Math.abs(l.c - px) < Sz * 0.55)
      .slice(0, 3)
    near.forEach((l) => {
      l.s = -0.12 * k
      l.sv = 0
      l.on = true
    })
  }
  const stepLetters = (dt: number) => {
    const h = dt / 2
    for (let i = 0; i < allL.length; i++) {
      const l = allL[i]
      if (l.cd > 0) l.cd = Math.max(0, l.cd - dt)
      if (!l.on) continue
      for (let k = 0; k < 2; k++) {
        l.rv += (-900 * l.r - 26 * l.rv) * h
        l.r += l.rv * h
        l.sv += (-900 * l.s - 26 * l.sv) * h
        l.s += l.sv * h
      }
      if (Math.abs(l.r) < 0.01 && Math.abs(l.rv) < 0.01 && Math.abs(l.s) < 0.001 && Math.abs(l.sv) < 0.01) {
        l.r = l.rv = l.s = l.sv = 0
        l.on = false
        l.el.style.transform = ""
      } else l.el.style.transform = "rotate(" + l.r.toFixed(2) + "deg) scaleY(" + (1 + l.s).toFixed(4) + ")"
    }
  }

  const P = (e: PointerEvent) => {
    const r = box.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const vel = () => {
    const n = performance.now()
    const h = hist.filter((a) => n - a.t <= 80)
    if (h.length < 2) return [0, 0]
    const a = h[0]
    const b = h[h.length - 1]
    const d = (b.t - a.t) / 1000
    return d < 0.01 ? [0, 0] : [(b.x - a.x) / d, (b.y - a.y) / d]
  }
  const onDown = (e: PointerEvent) => {
    if (o.pre()) return
    e.preventDefault()
    try {
      tom.setPointerCapture(e.pointerId)
    } catch (err) {
      /* ignore */
    }
    const p = P(e)
    dx = x - p[0]
    dy = y - p[1]
    hist = [{ t: performance.now(), x: p[0], y: p[1] }]
    vx = 0
    vy = 0
    go("held", "held")
    tom.setAttribute("data-held", "1")
    wake()
  }
  const onMove = (e: PointerEvent) => {
    if (st !== "held") return
    const p = P(e)
    hist.push({ t: performance.now(), x: p[0], y: p[1] })
    if (hist.length > 30) hist.shift()
    x = clamp(p[0] + dx, HW, W - HW)
    y = clamp(p[1] + dy, H, floors[floors.length - 1].y)
  }
  const onUp = (e: PointerEvent) => {
    if (st !== "held") return
    try {
      tom.releasePointerCapture(e.pointerId)
    } catch (err) {
      /* ignore */
    }
    const v = vel()
    vx = clamp(v[0], -3500, 3500)
    vy = clamp(v[1], -3500, 3500)
    tom.removeAttribute("data-held")
    go("fly")
  }
  tom.addEventListener("pointerdown", onDown)
  tom.addEventListener("pointermove", onMove)
  tom.addEventListener("pointerup", onUp)
  tom.addEventListener("pointercancel", onUp)

  const stick = () => {
    vx = 0
    vy = 0
    rot = 0
    go("stick", "wall")
  }
  /** Lands on the first floor crossed while falling and under the mascot. Returns true when it did. */
  const hitFloor = (py: number, hard: boolean) => {
    if (vy <= 0) return false
    const imp = vy
    for (let i = 0; i < floors.length; i++) {
      const f = floors[i]
      if (py <= f.y + 0.5 && y >= f.y && x >= f.l - HW * 0.4 && x <= f.r + HW * 0.4) {
        y = f.y
        squash(f, x, clamp(imp / 1800, 0.35, 1))
        if (hard && vy > 700) {
          vx = 0
          vy = 0
          rot = 0
          go("pancake", "pancake")
        } else if (hard) {
          vy = -vy * 0.45
          vx *= 0.7
          if (Math.abs(vy) < 160) {
            vx = 0
            vy = 0
            go("rest", "idle")
          }
        } else {
          vy = 0
          go("rest", "idle")
        }
        return true
      }
    }
    return false
  }
  const step = (dt: number) => {
    t += dt
    T += dt
    let rotT = 0
    let tau = 1 / 8
    if (st === "held") {
      rotT = clamp(vel()[0] * 0.02, -25, 25)
      tau = 1 / 12
    } else if (st === "fly") {
      vy += G * dt
      const py = y
      x += vx * dt
      y += vy * dt
      if (x < HW) {
        x = HW
        if (vx < 0) {
          if (-vx > 500 && !reduced) {
            stick()
            return
          }
          vx = -vx * 0.45
        }
      }
      if (x > W - HW) {
        x = W - HW
        if (vx > 0) {
          if (vx > 500 && !reduced) {
            stick()
            return
          }
          vx = -vx * 0.45
        }
      }
      if (y < H) {
        y = H
        if (vy < 0) vy = -vy * 0.45
      }
      if (!reduced && Math.abs(vx) > 450) {
        for (let i = 0; i < allL.length; i++) {
          const l = allL[i]
          if (l.cd <= 0 && Math.abs(x - l.c) < HW + l.w / 2 && y > l.top && y - H < l.bottom) {
            l.cd = 0.4
            l.rv += Math.sign(vx) * Math.min(10, Math.abs(vx) / 250) * 43
            l.on = true
          }
        }
      }
      hitFloor(py, true)
      tau = 1 / 6
    } else if (st === "stick") {
      if (t > 0.35) {
        vy = 0
        go("slide")
      }
    } else if (st === "slide") {
      const py = y
      vy += 1400 * dt
      y += vy * dt
      hitFloor(py, false)
    } else if (st === "pancake") {
      if (t > 0.7) go("rest", "idle")
    } else if (st === "rest") {
      if (reduced || (Math.abs(x - hx) < 4 && Math.abs(y - hy) < 4)) {
        if (t > 0.25) {
          x = hx
          y = hy
          rot = 0
          go("idle", "idle")
        }
      } else {
        if (t > 0.25 && cur === "idle") setP("crouch")
        if (t > 0.47) {
          jx = x
          jy = y
          dir = hx >= jx ? 1 : -1
          arc = clamp(Math.min(480 * (Sz / 76), 4 * (Math.min(jy, hy) - H - 2)), 0, 700)
          go("jump", "cheer")
        }
      }
    } else if (st === "jump") {
      const u = Math.min(1, t / 0.6)
      x = jx + (hx - jx) * u
      y = jy + (hy - jy) * u - arc * u * (1 - u)
      rot = 360 * u * dir
      if (u >= 1) {
        x = hx
        y = hy
        rot = 0
        if (homeFloor) squash(homeFloor, x, 1)
        go("land", "crouch")
      }
    } else if (st === "land") {
      if (t > 0.12) go("idle", "idle")
    }
    if (st !== "jump") rot = damp(rot, rotT, dt, tau)
    sc = damp(sc, st === "held" ? 1.3 : 1, dt, 1 / 14)
  }
  const render = () => {
    const bob = st === "idle" && !o.pre() ? -(Math.sin(T * 3) + 1) : 0
    tom.style.transform = "translate3d(" + (x - Sz / 2).toFixed(1) + "px," + (y - H + bob).toFixed(1) + "px,0) rotate(" + rot.toFixed(2) + "deg)" + (sc > 1.003 ? " scale(" + sc.toFixed(3) + ")" : "")
  }

  measure()
  render()
  let ro: ResizeObserver | null = null
  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(() => {
      measure()
      render()
    })
    ro.observe(box)
    lines.forEach((l) => (ro as ResizeObserver).observe(l))
  }
  const fonts = (document as Document & { fonts?: { ready: Promise<unknown> } }).fonts
  let dead = false
  if (fonts)
    fonts.ready.then(() => {
      if (!dead) {
        measure()
        render()
      }
    })
  let last = performance.now()
  let raf = 0
  const loop = (now: number) => {
    raf = window.requestAnimationFrame(loop)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    step(dt)
    stepLetters(dt)
    render()
  }
  const wake = () => {
    if (raf || !visible) return
    last = performance.now()
    raf = window.requestAnimationFrame(loop)
  }
  const io = onScreen(
    root,
    box,
    (v) => {
      visible = v
      if (v) wake()
      else if (raf) {
        window.cancelAnimationFrame(raf)
        raf = 0
      }
    },
    "0px",
  )
  return () => {
    dead = true
    window.cancelAnimationFrame(raf)
    raf = 0
    if (ro) ro.disconnect()
    io()
    tom.removeEventListener("pointerdown", onDown)
    tom.removeEventListener("pointermove", onMove)
    tom.removeEventListener("pointerup", onUp)
    tom.removeEventListener("pointercancel", onUp)
  }
}

// ------------------------------------------------------------------------------------------ 1 try
// Three things to do in the phone, in order. Each listens to the live app (onEvent).
const DARES = [
  { t: "Throw the tomato", sub: "Grab it on the phone's home screen and fling it." },
  { t: "Plan a Thursday", sub: "Tap 'Plan my Thursday' under the tomato." },
  { t: "Book the day", sub: "Skip what you like, then hit the dark button." },
]
const RAIN: { icon: PomoIconName; tone: PomoTone; label: string }[] = [
  { icon: "check", tone: "leaf", label: "Done" },
  { icon: "spark", tone: "mustard", label: "Nice" },
  { icon: "heart", tone: "tomato", label: "Yes" },
  { icon: "sun", tone: "mustard", label: "Sunny" },
  { icon: "bell", tone: "blue", label: "Ping" },
  { icon: "walk", tone: "leaf", label: "Walk" },
  { icon: "gym", tone: "plum", label: "Gym" },
  { icon: "bowl", tone: "tomato", label: "Lunch" },
  { icon: "note", tone: "blue", label: "Note" },
  { icon: "calendar", tone: "plum", label: "Booked" },
  { icon: "clock", tone: "leaf", label: "On time" },
  { icon: "chat", tone: "tomato", label: "Hi" },
  { icon: "tooth", tone: "blue", label: "Dentist" },
  { icon: "mail", tone: "mustard", label: "Inbox" },
]

function Dare(props: { n: number; text: string; sub: string; done: boolean }) {
  return (
    <div className="pml-dare" data-done={props.done ? "1" : undefined}>
      <div className="pml-dr">
        <span className="pml-dn" aria-hidden="true">
          {props.n}
        </span>
        <span className="pml-dw">
          {props.text}
          {props.done ? (
            <svg className="pml-strike" viewBox="0 0 60 6" preserveAspectRatio="none" aria-hidden="true">
              <path d="M1 3 Q15 1 30 3 T59 3" />
            </svg>
          ) : null}
        </span>
        {props.done ? (
          <svg className="pml-tick" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12.500l4.500 4.500L19 7.500" />
          </svg>
        ) : null}
      </div>
      <span className="pm-s pm-soft pml-dh">{props.sub}</span>
      <svg className="pml-arr" viewBox="0 0 100 24" aria-hidden="true">
        <path d="M4 14 C30 8 62 9 94 12" />
        <path d="M84 5 L95 12 L84 19" />
      </svg>
    </div>
  )
}

/** Fourteen sticker tiles rain into a loose pile along the floor of the band. Floor and walls only. */
function Rain() {
  const boxRef = React.useRef(null as HTMLDivElement | null)
  const els = React.useRef([] as (HTMLDivElement | null)[])
  useIso(() => {
    const box = boxRef.current
    if (!box) return
    const root = rootOf(box)
    const reduced = prefersReduced()
    const TW = 58
    const TH = 70
    let W = box.clientWidth
    let Hh = box.clientHeight
    const slots = pileSlots(RAIN.length, W, TW, Math.random)
    type Drop = { x: number; y: number; vx: number; vy: number; rot: number; rv: number; rest: number; fl: number; delay: number; done: boolean; live: boolean; sx: number }
    const floorOf = (layer: number) => Hh - TH / 2 - 8 - layer * 44
    const drops: Drop[] = slots.map((s, i) => {
      const vx0 = rnd(-120, 120)
      return { x: clamp(s.x - vx0 * 0.8, TW / 2, W - TW / 2), y: -90, vx: vx0, vy: rnd(0, 200), rot: rnd(-30, 30), rv: rnd(-420, 420), rest: rnd(-16, 16), fl: floorOf(s.layer), delay: 0.12 + i * 0.09 + (s.layer ? 0.35 : 0), done: false, live: false, sx: s.x }
    })
    const apply = (d: Drop, i: number) => {
      const el = els.current[i]
      if (el) el.style.transform = "translate3d(" + (d.x - TW / 2).toFixed(1) + "px," + (d.y - TH / 2).toFixed(1) + "px,0) rotate(" + d.rot.toFixed(1) + "deg)"
    }
    if (reduced) {
      drops.forEach((d, i) => {
        d.x = d.sx
        d.y = d.fl
        d.rot = d.rest
        apply(d, i)
        const el = els.current[i]
        if (el) {
          el.style.transition = "opacity .15s linear"
          el.style.opacity = "1"
        }
      })
      return
    }
    let T = 0
    const loop = makeLoop((dt) => {
      T += dt
      let busy = false
      drops.forEach((d, i) => {
        if (!d.live) {
          if (T < d.delay) {
            busy = true
            return
          }
          d.live = true
          const el = els.current[i]
          if (el) el.style.opacity = "1"
        }
        if (d.done) return
        busy = true
        d.vy += 2600 * dt
        d.x += d.vx * dt
        d.y += d.vy * dt
        d.rot += d.rv * dt
        if (d.x < TW / 2) {
          d.x = TW / 2
          d.vx = -d.vx * 0.35
        }
        if (d.x > W - TW / 2) {
          d.x = W - TW / 2
          d.vx = -d.vx * 0.35
        }
        let grounded = false
        if (d.y >= d.fl) {
          d.y = d.fl
          if (Math.abs(d.vy) > 140) {
            d.vy = -d.vy * 0.35
            d.rv *= 0.5
          } else {
            d.vy = 0
            grounded = true
          }
        }
        if (grounded) {
          d.vx = damp(d.vx, 0, dt, 0.15)
          d.rv = 0
          d.rot = damp(d.rot, d.rest, dt, 0.1)
          if (Math.abs(d.vx) < 4 && Math.abs(d.rot - d.rest) < 0.2) {
            d.vx = 0
            d.rot = d.rest
            d.done = true
          }
        }
        apply(d, i)
      })
      if (!busy) drops.forEach(apply)
      return busy
    })
    const stopVis = onScreen(root, box, (v) => loop.setVisible(v), "0px")
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            W = box.clientWidth
            Hh = box.clientHeight
            drops.forEach((d, i) => {
              d.fl = floorOf(slots[i].layer)
              d.x = clamp(d.x, TW / 2, W - TW / 2)
              if (d.done) d.y = d.fl
              apply(d, i)
            })
          })
        : null
    if (ro) ro.observe(box)
    loop.wake()
    return () => {
      loop.stop()
      stopVis()
      if (ro) ro.disconnect()
    }
  }, [])
  return (
    <div className="pml-rain" ref={boxRef} aria-hidden="true">
      {RAIN.map((r, i) => (
        <div
          key={i}
          className="pml-rt"
          ref={(n) => {
            els.current[i] = n
            if (n) n.setAttribute("inert", "")
          }}
          style={{ zIndex: i }}
        >
          <PomoSticker tone={r.tone} icon={r.icon} label={r.label} />
        </div>
      ))}
    </div>
  )
}

function TrySection() {
  const secRef = React.useRef(null as HTMLElement | null)
  const boxRef = React.useRef(null as HTMLDivElement | null)
  const [seen, setSeen] = React.useState(false as boolean)
  const [started, setStarted] = React.useState(false as boolean)
  const [done, setDone] = React.useState([false, false, false] as boolean[])
  const [swap, setSwap] = React.useState(false as boolean)
  const [fade, setFade] = React.useState(false as boolean)
  const n = done.filter(Boolean).length
  const all = n === 3

  React.useEffect(() => {
    const box = boxRef.current
    if (!box) return
    const stop = onScreen(rootOf(box), box, (v) => {
      if (v) setSeen(true)
    }, "-15% 0px -15% 0px")
    return stop
  }, [])
  React.useEffect(() => {
    if (!seen) return
    const id = window.setTimeout(() => setStarted(true), 2000)
    return () => window.clearTimeout(id)
  }, [seen])
  React.useEffect(() => {
    if (!all) return
    setFade(true)
    const a = window.setTimeout(() => {
      setSwap(true)
      setFade(false)
    }, 200)
    return () => window.clearTimeout(a)
  }, [all])

  const onEvent = React.useCallback((name: "toss" | "send" | "skip" | "book" | "tray") => {
    if (name === "send") setStarted(true)
    const k = name === "toss" ? 0 : name === "send" ? 1 : name === "book" ? 2 : -1
    if (k >= 0) setDone((d) => (d[k] ? d : d.map((v, j) => (j === k ? true : v))))
  }, [])

  const col = (side: string, idx: number[]) => (
    <div className="pml-pcol" data-side={side}>
      {idx.map((k) => (
        <Dare key={k} n={k + 1} text={DARES[k].t} sub={DARES[k].sub} done={done[k]} />
      ))}
    </div>
  )
  return (
    <section className="pml-sec pml-try" id="try" ref={secRef}>
      <div className="pml-in">
        <div className="pml-head" data-pml-reveal>
          <h2 className="pml-title" data-fade={fade ? "1" : undefined}>
            {swap ? "You've got the idea." : "Try it. This is the real thing."}
          </h2>
          <p className="pml-cnt pm-soft">
            <PomoRoll value={daresLine(n)} />
          </p>
        </div>
        <div className="pml-band" data-pml-reveal>
          <div className="pml-bandin">
            {col("l", [0, 1])}
            <div className="pml-phonebox" ref={boxRef} style={{ height: "min(760px, 86svh)" }}>
              {seen ? <PomoAssistantAppTemplate height="min(760px, 86svh)" onEvent={onEvent} /> : null}
            </div>
            {col("r", [2])}
          </div>
          {all ? <Rain /> : null}
        </div>
      </div>
    </section>
  )
}

// ------------------------------------------------------------------------------------------ 2 sort
const DESK: { id: string; label: string; icon: PomoIconName; tone: PomoTone; start: number; dur: number }[] = [
  { id: "gym", label: "Gym", icon: "gym", tone: "leaf", start: 420, dur: 60 },
  { id: "standup", label: "Standup", icon: "chat", tone: "mustard", start: 570, dur: 30 },
  { id: "deep", label: "Deep work", icon: "spark", tone: "plum", start: 600, dur: 120 },
  { id: "lunch", label: "Lunch", icon: "bowl", tone: "tomato", start: 750, dur: 60 },
  { id: "client", label: "Client 1 call", icon: "user", tone: "blue", start: 840, dur: 45 },
  { id: "dentist", label: "Dentist", icon: "tooth", tone: "blue", start: 900, dur: 90 },
  { id: "school", label: "School run", icon: "clock", tone: "mustard", start: 990, dur: 30 },
  { id: "mum", label: "Call mum", icon: "heart", tone: "tomato", start: 1080, dur: 30 },
  { id: "walk", label: "Walk", icon: "walk", tone: "leaf", start: 1140, dur: 30 },
]
const PAD = 34
const TW = 58
const TH = 70
const PITCH = 76
const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]

interface Tile {
  i: number
  el: HTMLDivElement | null
  x: number
  y: number
  vx: number
  vy: number
  rot: number
  rest: number
  sc: number
  mode: "desk" | "fly" | "rail"
  dest: boolean
  start: number
  dur: number
  tx: number
  ty: number
  oy: number
  inDesk: boolean
  held: boolean
  f: { t: number; delay: number; x0: number; y0: number; rot0: number; arc: number }
}
interface Drag {
  i: number
  dx: number
  dy: number
  sx: number
  sy: number
  s0: number
  t0: number
  moved: boolean
  hist: { t: number; x: number; y: number }[]
}
interface SortApi {
  down: (e: React.PointerEvent<HTMLDivElement>, i: number) => void
  move: (e: React.PointerEvent<HTMLDivElement>, i: number) => void
  up: (e: React.PointerEvent<HTMLDivElement>, i: number) => void
  key: (e: React.KeyboardEvent<HTMLDivElement>, i: number) => void
  click: (e: React.MouseEvent, i: number) => void
  sort: () => void
  mess: () => void
}

function SortSection() {
  const stageRef = React.useRef(null as HTMLDivElement | null)
  const deskRef = React.useRef(null as HTMLDivElement | null)
  const els = React.useRef([] as (HTMLDivElement | null)[])
  const api = React.useRef(null as SortApi | null)
  const [starts, setStarts] = React.useState(DESK.map((d) => d.start) as number[])
  const [railN, setRailN] = React.useState(0 as number)
  const [railMin, setRailMin] = React.useState(0 as number)
  const [phase, setPhase] = React.useState("mess" as string)
  const [pose, setPose] = React.useState("idle" as PomoPose)
  const [msg, setMsg] = React.useState(null as { k: number; text: string } | null)
  const [chip, setChip] = React.useState(-1 as number)
  const [rr, setRr] = React.useState(2 as number)

  useIso(() => {
    const stage = stageRef.current
    const desk = deskRef.current
    if (!stage || !desk) return
    const root = rootOf(stage)
    const reduced = prefersReduced()
    const tiles: Tile[] = DESK.map((d, i) => ({
      i, el: els.current[i], x: 0, y: 0, vx: 0, vy: 0, rot: 0, rest: 0, sc: 1, mode: "desk", dest: false, start: d.start, dur: d.dur, tx: 0, ty: 0, oy: 0, inDesk: true, held: false,
      f: { t: 0, delay: 0, x0: 0, y0: 0, rot0: 0, arc: 0 },
    }))
    let W = 0
    let deskTop = 0
    let deskH = 0
    let baseY = 0
    let reserve = 2
    let zc = 10
    let drag = null as Drag | null
    let inited = false
    let mk = 0
    const timers = new Set<number>()
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id)
        fn()
      }, ms)
      timers.add(id)
    }
    let chipTimer = 0
    let sayTimer = 0

    const apply = (t: Tile) => {
      if (t.el) t.el.style.transform = "translate3d(" + (t.x - TW / 2).toFixed(1) + "px," + (t.y - TH / 2).toFixed(1) + "px,0) rotate(" + t.rot.toFixed(2) + "deg) scale(" + t.sc.toFixed(3) + ")"
    }
    const bounds = () => ({ l: TW / 2 + 4, r: W - TW / 2 - 4, t: deskTop + TH / 2 + 4, b: deskTop + deskH - TH / 2 - 4 })
    const layoutRail = () => {
      const rt = tiles.filter((t) => t.dest)
      const rows = rowsFor(rt.map((t) => t.start), W, PAD, TW + 6)
      /* Tiles dragged onto one time can stack higher than the default day: grow the rail downward so no row pokes into the desk. */
      const need = Math.max(Math.max(...rowsFor(DESK.map((d) => d.start), W, PAD, TW + 6)), ...rows, 0) + 1
      if (need !== reserve) {
        reserve = need
        setRr(need)
        baseY = deskTop + deskH + 12 + reserve * PITCH
      }
      rt.forEach((t, k) => {
        t.tx = timeToX(t.start, W, PAD)
        t.ty = baseY - TH / 2 - rows[k] * PITCH
      })
    }
    const syncTotals = () => {
      const landed = tiles.filter((t) => t.mode === "rail")
      setRailN(landed.length)
      setRailMin(landed.reduce((a, t) => a + t.dur, 0))
    }
    const scatter = () => {
      const b = bounds()
      // a messy desk, but every label stays readable: of a few random spots, take the one farthest from the rest
      const placed: { x: number; y: number }[] = []
      tiles.forEach((t) => {
        let best = { x: rnd(b.l, b.r), y: rnd(b.t, b.b) }
        let bestD = -1
        for (let k = 0; k < 24; k++) {
          const c = { x: rnd(b.l, b.r), y: rnd(b.t, b.b) }
          const d = placed.reduce((m, q) => Math.min(m, Math.max(Math.abs(c.x - q.x) / TW, Math.abs(c.y - q.y) / TH)), 9)
          if (d > bestD) {
            bestD = d
            best = c
          }
          if (d > 1.25) break
        }
        placed.push(best)
        t.x = best.x
        t.y = best.y
        t.rot = t.rest = rnd(-18, 18)
        t.mode = "desk"
        t.dest = false
        t.inDesk = true
        apply(t)
      })
    }
    const step = (dt: number): boolean => {
      let busy = false
      const b = bounds()
      for (let k = 0; k < tiles.length; k++) {
        const t = tiles[k]
        const targetSc = t.held ? 1.08 : 1
        if (t.mode === "fly") {
          busy = true
          t.f.t += dt
          const u = clamp((t.f.t - t.f.delay) / 0.52, 0, 1)
          if (u > 0) {
            const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2
            t.x = t.f.x0 + (t.tx - t.f.x0) * e
            t.y = t.f.y0 + (t.ty - t.f.y0) * e - t.f.arc * 4 * u * (1 - u)
            t.rot = t.f.rot0 * (1 - e)
            if (u >= 1) {
              t.x = t.tx
              t.y = t.ty
              t.rot = 0
              t.mode = "rail"
              syncTotals()
              if (!tiles.some((q) => q.mode === "fly")) later(() => setPose("idle"), 350)
            }
          }
        } else if (t.mode === "rail") {
          if (t.held) {
            busy = true
            t.x = damp(t.x, t.tx, dt, 0.04)
            t.y = damp(t.y, t.ty + t.oy, dt, 0.05)
            t.rot = damp(t.rot, 0, dt, 0.1)
          } else {
            const nx = damp(t.x, t.tx, dt, 0.07)
            const ny = damp(t.y, t.ty, dt, 0.07)
            if (Math.hypot(t.tx - nx, t.ty - ny) < 0.3) {
              t.x = t.tx
              t.y = t.ty
            } else {
              t.x = nx
              t.y = ny
              busy = true
            }
            t.rot = Math.abs(t.rot) < 0.05 ? 0 : damp(t.rot, 0, dt, 0.1)
            if (t.rot !== 0) busy = true
          }
        } else if (t.held) {
          busy = true
          const h = drag && drag.i === t.i ? drag.hist : []
          const n = performance.now()
          const hh = h.filter((a) => n - a.t <= 80)
          const vxx = hh.length > 1 ? (hh[hh.length - 1].x - hh[0].x) / Math.max(0.01, (hh[hh.length - 1].t - hh[0].t) / 1000) : 0
          t.rot = damp(t.rot, t.rest + clamp(vxx * 0.015, -30, 30), dt, 0.08)
        } else {
          t.vx = damp(t.vx, 0, dt, 0.42)
          t.vy = damp(t.vy, 0, dt, 0.42)
          if (Math.abs(t.vx) < 6 && Math.abs(t.vy) < 6) {
            t.vx = 0
            t.vy = 0
          }
          const moving = t.vx !== 0 || t.vy !== 0
          if (moving) {
            t.x += t.vx * dt
            t.y += t.vy * dt
            if (!t.inDesk) {
              if (t.x >= b.l && t.x <= b.r && t.y >= b.t && t.y <= b.b) t.inDesk = true
            } else {
              if (t.x < b.l) {
                t.x = b.l
                t.vx = Math.abs(t.vx) * 0.5
              } else if (t.x > b.r) {
                t.x = b.r
                t.vx = -Math.abs(t.vx) * 0.5
              }
              if (t.y < b.t) {
                t.y = b.t
                t.vy = Math.abs(t.vy) * 0.5
              } else if (t.y > b.b) {
                t.y = b.b
                t.vy = -Math.abs(t.vy) * 0.5
              }
            }
            busy = true
          }
          const rt = t.rest + clamp(t.vx * 0.015, -30, 30)
          if (Math.abs(t.rot - rt) > 0.05) {
            t.rot = damp(t.rot, rt, dt, 0.12)
            busy = true
          } else t.rot = rt
        }
        if (Math.abs(t.sc - targetSc) > 0.001) {
          t.sc = damp(t.sc, targetSc, dt, 0.06)
          busy = true
        } else t.sc = targetSc
        apply(t)
      }
      return busy
    }
    const loop = makeLoop(step)

    const measure = () => {
      const nw = stage.clientWidth
      if (nw <= 0) return
      deskTop = desk.offsetTop
      deskH = desk.offsetHeight
      const need = Math.max(...rowsFor(DESK.map((d) => d.start), nw, PAD, TW + 6)) + 1
      if (need !== reserve) {
        reserve = need
        setRr(need)
      }
      baseY = deskTop + deskH + 12 + reserve * PITCH
      if (!inited) {
        inited = true
        W = nw
        scatter()
      } else if (nw !== W) {
        const k = nw / W
        tiles.forEach((t) => {
          if (t.mode === "desk") t.x *= k
        })
        W = nw
      }
      layoutRail()
      tiles.forEach((t) => {
        if (t.mode === "rail" && !t.held) {
          t.x = t.tx
          t.y = t.ty
        }
        apply(t)
      })
      loop.wake()
    }

    const P = (e: React.PointerEvent) => {
      const r = stage.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const velOf = (h: { t: number; x: number; y: number }[]) => {
      const n = performance.now()
      const hh = h.filter((a) => n - a.t <= 80)
      if (hh.length < 2) return { x: 0, y: 0 }
      const d = (hh[hh.length - 1].t - hh[0].t) / 1000
      return d < 0.01 ? { x: 0, y: 0 } : { x: (hh[hh.length - 1].x - hh[0].x) / d, y: (hh[hh.length - 1].y - hh[0].y) / d }
    }
    const say = (i: number) => {
      setMsg({ k: ++mk, text: bubbleLine(DESK[i].id, tiles[i].start) })
    }
    const showChip = (i: number) => {
      setChip(i)
      window.clearTimeout(chipTimer)
    }
    const hideChipSoon = () => {
      window.clearTimeout(chipTimer)
      chipTimer = window.setTimeout(() => setChip(-1), 900)
    }
    const startFlight = (t: Tile, delay: number) => {
      t.mode = "fly"
      t.held = false
      t.inDesk = false
      const dist = Math.hypot(t.tx - t.x, t.ty - t.y)
      t.f = { t: 0, delay, x0: t.x, y0: t.y, rot0: t.rot, arc: clamp(70 + dist * 0.2, 70, 220) }
      t.vx = t.vy = 0
      t.el && (t.el.style.zIndex = String(++zc))
    }
    const placeNow = (t: Tile) => {
      t.mode = "rail"
      t.x = t.tx
      t.y = t.ty
      t.rot = 0
      if (t.el) {
        t.el.style.transition = "none"
        t.el.style.opacity = "0"
        apply(t)
        const el = t.el
        window.requestAnimationFrame(() => {
          el.style.transition = "opacity .15s linear"
          el.style.opacity = "1"
        })
      }
    }
    const sendOne = (i: number) => {
      const t = tiles[i]
      if (t.mode !== "desk" || t.held) return
      t.dest = true
      layoutRail()
      setPhase("sorted")
      if (reduced) {
        placeNow(t)
        syncTotals()
      } else {
        startFlight(t, 0)
        setPose("cheer")
        loop.wake()
      }
    }

    const a: SortApi = {
      down(e, i) {
        const t = tiles[i]
        if (t.mode === "fly" || drag) return
        e.preventDefault()
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch (err) {
          /* ignore */
        }
        const btn = e.currentTarget.querySelector("button")
        if (btn) btn.focus({ preventScroll: true })
        const p = P(e)
        drag = { i, dx: t.x - p.x, dy: t.y - p.y, sx: p.x, sy: p.y, s0: t.start, t0: performance.now(), moved: false, hist: [{ t: performance.now(), x: p.x, y: p.y }] }
        t.held = true
        t.vx = t.vy = 0
        t.oy = 0
        t.el && (t.el.style.zIndex = String(++zc))
        t.el && t.el.setAttribute("data-held", "1")
        if (t.mode === "rail") showChip(i)
        loop.wake()
      },
      move(e, i) {
        if (!drag || drag.i !== i) return
        const t = tiles[i]
        const p = P(e)
        drag.hist.push({ t: performance.now(), x: p.x, y: p.y })
        if (drag.hist.length > 30) drag.hist.shift()
        if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 6) drag.moved = true
        if (t.mode === "desk") {
          const b = bounds()
          t.x = clamp(p.x + drag.dx, b.l, b.r)
          t.y = clamp(p.y + drag.dy, b.t, b.b)
          t.inDesk = true
        } else if (t.mode === "rail") {
          const ns = xToTime(p.x + drag.dx, W, PAD)
          if (ns !== t.start) {
            t.start = ns
            layoutRail()
            setStarts(tiles.map((q) => q.start))
          }
          t.oy = clamp((p.y - drag.sy) * 0.55, -160, 20)
        }
      },
      up(e, i) {
        if (!drag || drag.i !== i) return
        const t = tiles[i]
        const d = drag
        drag = null
        try {
          e.currentTarget.releasePointerCapture(e.pointerId)
        } catch (err) {
          /* ignore */
        }
        t.held = false
        t.el && t.el.removeAttribute("data-held")
        const v = velOf(d.hist)
        if (t.mode === "rail") {
          if (t.oy < -70 || v.y < -650) {
            t.dest = false
            t.mode = "desk"
            t.inDesk = false
            t.vx = clamp(v.x * 0.6, -1200, 1200)
            t.vy = Math.min(v.y, -900)
            t.rest = rnd(-18, 18)
            layoutRail()
            syncTotals()
            if (!tiles.some((q) => q.dest)) setPhase("mess")
            setMsg(null)
          } else if (t.start !== d.s0) say(i)
          t.oy = 0
          hideChipSoon()
        } else if (t.mode === "desk") {
          if (!d.moved && performance.now() - d.t0 < 300) {
            if (tiles.some((q) => q.mode === "rail")) sendOne(i)
          } else {
            t.vx = clamp(v.x, -3000, 3000)
            t.vy = clamp(v.y, -3000, 3000)
          }
        }
        loop.wake()
      },
      key(e, i) {
        const t = tiles[i]
        if ((e.key === "Enter" || e.key === " ") && t.mode !== "rail") {
          e.preventDefault()
          sendOne(i)
          return
        }
        if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || t.mode !== "rail") return
        e.preventDefault()
        const ns = clampStart(t.start + (e.key === "ArrowLeft" ? -15 : 15))
        if (ns === t.start) return
        t.start = ns
        layoutRail()
        setStarts(tiles.map((q) => q.start))
        showChip(i)
        hideChipSoon()
        window.clearTimeout(sayTimer)
        sayTimer = window.setTimeout(() => say(i), 500)
        loop.wake()
      },
      click(e, i) {
        if (e.detail === 0) sendOne(i)
      },
      sort() {
        const order = tiles.slice().sort((p, q) => p.start - q.start)
        order.forEach((t) => {
          t.dest = true
        })
        layoutRail()
        setPhase("sorted")
        setMsg(null)
        if (reduced) {
          order.forEach(placeNow)
          syncTotals()
          return
        }
        setPose("crouch")
        later(() => {
          setPose("cheer")
          order.forEach((t, k) => {
            if (t.mode === "rail") return
            startFlight(t, k * 0.07)
          })
          loop.wake()
        }, 220)
      },
      mess() {
        setPhase("mess")
        setMsg(null)
        setChip(-1)
        const b = bounds()
        const tau = 0.42
        tiles.forEach((t) => {
          const wasRail = t.dest || t.mode !== "desk"
          t.dest = false
          t.mode = "desk"
          t.held = false
          t.rest = rnd(-18, 18)
          if (reduced) {
            t.x = rnd(b.l, b.r)
            t.y = rnd(b.t, b.b)
            t.rot = t.rest
            t.vx = t.vy = 0
            t.inDesk = true
            return
          }
          if (wasRail) {
            const gx = rnd(b.l, b.r)
            const gy = rnd(b.t, b.b)
            const k = rnd(0.95, 1.1)
            t.vx = ((gx - t.x) / tau) * k
            t.vy = ((gy - t.y) / tau) * k
            t.inDesk = false
          } else {
            const ang = rnd(0, Math.PI * 2)
            const m = rnd(500, 1200)
            t.vx = Math.cos(ang) * m
            t.vy = Math.sin(ang) * m
          }
        })
        syncTotals()
        if (!reduced) {
          setPose("cheer")
          later(() => setPose("idle"), 700)
        }
        loop.wake()
      },
    }
    api.current = a

    measure()
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(measure)
      ro.observe(stage)
      ro.observe(desk)
    }
    const stopVis = onScreen(root, stage, (v) => loop.setVisible(v), "0px")
    return () => {
      api.current = null
      loop.stop()
      stopVis()
      if (ro) ro.disconnect()
      timers.forEach((id) => window.clearTimeout(id))
      window.clearTimeout(chipTimer)
      window.clearTimeout(sayTimer)
    }
  }, [])

  const sorted = phase === "sorted"
  const railH = rr * PITCH + 40
  // What the sort did, written on the desk the tiles just left.
  const recap = React.useMemo(() => {
    const o = DESK.map((d, i) => ({ d, s: starts[i], e: starts[i] + d.dur })).sort((a, b) => a.s - b.s)
    let gap = { m: 0, a: 0, b: 0 }
    let end = o[0].e
    for (let i = 1; i < o.length; i++) {
      if (o[i].s - end > gap.m) gap = { m: o[i].s - end, a: end, b: o[i].s }
      end = Math.max(end, o[i].e)
    }
    const last = o.reduce((x, y) => (y.e >= x.e ? y : x))
    return [
      { v: fmtClock(o[0].s), l: "Starts with " + o[0].d.label },
      { v: fmtHours(gap.m), l: "Free from " + fmtClock(gap.a) + " to " + fmtClock(gap.b) },
      { v: fmtClock(last.e), l: "Done after " + last.d.label },
    ]
  }, [starts])
  return (
    <section className="pml-sec" id="sort">
      <div className="pml-in">
        <div className="pml-head" data-pml-reveal>
          <h2 className="pml-title">A messy day, sorted.</h2>
        </div>
        <div data-pml-reveal>
          <div className="pml-sbar">
            <div className="pml-slot">
              <div className="pml-stop" data-pomo-stop="sort">
                <Pomo size={84} pose={pose} />
              </div>
              {msg ? (
                <PomoBubble key={msg.k}>
                  <Stream text={msg.text} />
                </PomoBubble>
              ) : null}
            </div>
            <div className="pml-sctl">
              <span className="pml-tot">
                <PomoRoll value={thingsLabel(railN)} /> · <PomoRoll value={fmtHours(railMin)} />
              </span>
              {sorted ? (
                <PomoInkButton tone="quiet" onClick={() => api.current && api.current.mess()}>
                  Mess it up again
                </PomoInkButton>
              ) : (
                <PomoInkButton onClick={() => api.current && api.current.sort()}>Sort my day</PomoInkButton>
              )}
            </div>
          </div>
          <div className="pml-stage" ref={stageRef}>
            <div className="pml-desk" ref={deskRef}>
              <div className="pml-recap" data-on={sorted ? "1" : undefined} aria-live="polite">
                {sorted ? <p className="pml-rsay">Thursday, sorted. Here is how it reads:</p> : null}
                {sorted ? (
                  <dl className="pml-rfacts">
                    {recap.map((r, i) => (
                      <div key={i} className="pml-rf" style={ix(i + 1)}>
                        <dt>{r.l}</dt>
                        <dd>{r.v}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </div>
            </div>
            <div className="pml-rail" style={{ height: railH }} aria-hidden="true">
              <div className="pml-rl" style={{ top: rr * PITCH + 4 }} />
              {HOURS.map((h) => {
                const f = (h * 60 - 420) / 780
                const left = "calc(" + PAD + "px + (100% - " + PAD * 2 + "px) * " + f.toFixed(4) + ")"
                const lab = h <= 19 && (h - 7) % 2 === 0
                return (
                  <React.Fragment key={h}>
                    <span className="pml-rk" style={{ left, top: rr * PITCH + 1 }} />
                    {lab ? (
                      <span className="pml-rh" style={{ left, top: rr * PITCH + 16 }} data-skip={(h - 7) % 4 !== 0 ? "1" : undefined}>
                        {hourLabel(h)}
                      </span>
                    ) : null}
                  </React.Fragment>
                )
              })}
            </div>
            {DESK.map((d, i) => (
              <div
                key={d.id}
                className="pml-tile"
                role="button"
                tabIndex={0}
                aria-label={d.label + ", " + fmtClock(starts[i]) + (sorted ? ". Left and right arrows move it 15 minutes." : ". Enter puts it on the timeline.")}
                ref={(n) => {
                  els.current[i] = n
                }}
                onPointerDown={(e) => api.current && api.current.down(e, i)}
                onPointerMove={(e) => api.current && api.current.move(e, i)}
                onPointerUp={(e) => api.current && api.current.up(e, i)}
                onPointerCancel={(e) => api.current && api.current.up(e, i)}
                onKeyDown={(e) => api.current && api.current.key(e, i)}
                onClick={(e) => api.current && api.current.click(e, i)}
              >
                <span className="pml-tchip" data-on={chip === i ? "1" : undefined} aria-hidden="true">
                  <PomoRoll value={fmtClock(starts[i])} />
                </span>
                <PomoSticker tone={d.tone} icon={d.icon} label={d.label} sub={fmtClock(starts[i])} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

// ------------------------------------------------------------------------------------------ 3 care
const ROWS: { label: string; icon: PomoIconName }[] = [
  { label: "My calendar", icon: "calendar" },
  { label: "Reminders", icon: "bell" },
  { label: "Notes and drafts", icon: "note" },
  { label: "Email triage", icon: "mail" },
  { label: "Daily plan", icon: "sun" },
]
const EMPTY_LINE = "Give me something to do."
interface Brief {
  id: number
  row: number
  text: string
  out: boolean
  shown: boolean
  stream: boolean
}

function CareSection(props: { goTo: (id: string) => void }) {
  const [checks, setChecks] = React.useState([true, false, false, false, true] as boolean[])
  const [items, setItems] = React.useState(() => briefing([true, false, false, false, true]).map((x) => ({ id: x.row + 1, row: x.row, text: x.text, out: false, shown: true, stream: false })) as Brief[])
  const [cheer, setCheer] = React.useState(false as boolean)
  const [more, setMore] = React.useState(false as boolean)
  const itemsRef = React.useRef(items)
  const nodes = React.useRef(new Map() as Map<number, HTMLDivElement>)
  const firstTops = React.useRef(new Map() as Map<number, number>)
  const anims = React.useRef(new Map() as Map<number, Animation>)
  const rowEls = React.useRef([] as (HTMLDivElement | null)[])
  const pomoEl = React.useRef(null as HTMLDivElement | null)
  const hopEl = React.useRef(null as HTMLDivElement | null)
  const idc = React.useRef(100)
  const timers = React.useRef(new Set() as Set<number>)
  const lookT = React.useRef(0)
  const cheerT = React.useRef(0)
  const alive = React.useRef(true)

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id)
      if (alive.current) fn()
    }, ms)
    timers.current.add(id)
  }
  const commit = (next: Brief[]) => {
    const m = new Map() as Map<number, number>
    nodes.current.forEach((el, id) => m.set(id, el.getBoundingClientRect().top))
    firstTops.current = m
    itemsRef.current = next
    setItems(next)
  }
  // FLIP: items that stayed slide from where they were to where they are (transform only, 260 ms).
  useIso(() => {
    const first = firstTops.current
    if (!first.size || prefersReduced()) return
    nodes.current.forEach((el, id) => {
      const a = anims.current.get(id)
      if (a) a.cancel()
    })
    nodes.current.forEach((el, id) => {
      const was = first.get(id)
      if (was === undefined || typeof el.animate !== "function") return
      const dy = was - el.getBoundingClientRect().top
      if (Math.abs(dy) < 1) return
      anims.current.set(id, el.animate([{ transform: "translateY(" + dy + "px)" }, { transform: "none" }], { duration: 260, easing: OUT }))
    })
    firstTops.current = new Map()
  }, [items])

  React.useEffect(() => {
    alive.current = true
    const ts = timers.current
    return () => {
      alive.current = false
      ts.forEach((id) => window.clearTimeout(id))
      ts.clear()
      window.clearTimeout(lookT.current)
      window.clearTimeout(cheerT.current)
    }
  }, [])

  const look = (i: number) => {
    const p = pomoEl.current
    const r = rowEls.current[i]
    if (!p || !r) return
    const pr = p.getBoundingClientRect()
    const rr2 = r.getBoundingClientRect()
    const dx = rr2.left + rr2.width / 2 - (pr.left + pr.width / 2)
    const dy = rr2.top + rr2.height / 2 - (pr.top + pr.height / 2)
    const d = Math.hypot(dx, dy) || 1
    const k = Math.min(1, d / 140) / d
    p.style.setProperty("--pm-px", String(dx * k))
    p.style.setProperty("--pm-py", String(dy * k))
    window.clearTimeout(lookT.current)
    lookT.current = window.setTimeout(() => {
      p.style.setProperty("--pm-px", "0")
      p.style.setProperty("--pm-py", "0")
    }, 1400)
  }
  const hop = () => {
    setCheer(true)
    window.clearTimeout(cheerT.current)
    cheerT.current = window.setTimeout(() => setCheer(false), 650)
    const h = hopEl.current
    if (h && !prefersReduced() && typeof h.animate === "function") h.animate([{ transform: "none" }, { transform: "translateY(-16px)" }, { transform: "none" }], { duration: 420, easing: OUT })
  }

  const toggle = (i: number, on: boolean) => {
    const next = checks.map((v, j) => (j === i ? on : v))
    setChecks(next)
    look(i)
    if (on) hop()
    const rm = prefersReduced()
    if (on) {
      const add = () => {
        const cur = itemsRef.current.filter((b) => b.row !== -1)
        let pos = cur.length
        for (let k = 0; k < cur.length; k++) {
          if (!cur[k].out && cur[k].row > i) {
            pos = k
            break
          }
        }
        const it: Brief = { id: ++idc.current, row: i, text: CARE_LINES[i], out: false, shown: rm, stream: !rm }
        const list = cur.slice()
        list.splice(pos, 0, it)
        commit(list)
        if (!rm) later(() => commit(itemsRef.current.map((b) => (b.id === it.id ? { ...b, shown: true } : b))), 260)
      }
      const empty = itemsRef.current.find((b) => b.row === -1)
      if (empty && !rm) {
        commit(itemsRef.current.map((b) => (b.row === -1 ? { ...b, out: true } : b)))
        later(() => {
          commit(itemsRef.current.filter((b) => b.row !== -1))
          add()
        }, 180)
      } else {
        if (empty) commit(itemsRef.current.filter((b) => b.row !== -1))
        add()
      }
    } else {
      const mine = itemsRef.current.filter((b) => b.row === i && !b.out)
      if (!mine.length) return
      const ids = mine.map((b) => b.id)
      const finish = () => {
        commit(itemsRef.current.filter((b) => ids.indexOf(b.id) < 0))
        if (!next.some(Boolean)) {
          later(
            () => {
              if (itemsRef.current.length === 0) commit([{ id: ++idc.current, row: -1, text: EMPTY_LINE, out: false, shown: rm, stream: !rm }])
              if (!rm) later(() => commit(itemsRef.current.map((b) => (b.row === -1 ? { ...b, shown: true } : b))), 40)
            },
            rm ? 0 : 260,
          )
        }
      }
      if (rm) finish()
      else {
        commit(itemsRef.current.map((b) => (ids.indexOf(b.id) >= 0 ? { ...b, out: true } : b)))
        later(finish, 180)
      }
    }
  }

  const n = checks.filter(Boolean).length
  const pl = planLine(n)
  const pose: PomoPose = n === 0 ? "think" : cheer ? "cheer" : "idle"
  return (
    <section className="pml-sec" id="care">
      <div className="pml-in">
        <div className="pml-head" data-pml-reveal>
          <h2 className="pml-title">Tell Pomo what to look after.</h2>
          <p className="pml-cnt pm-soft">Tick a row and tomorrow&apos;s briefing writes itself.</p>
        </div>
        <div className="pml-care">
          <div data-pml-reveal>
            <div className="pml-checks">
              {ROWS.map((r, i) => (
                <div key={r.label} ref={(el) => { rowEls.current[i] = el }}>
                  <PomoCheck checked={checks[i]} onChange={(v) => toggle(i, v)} icon={r.icon}>
                    {r.label}
                  </PomoCheck>
                </div>
              ))}
            </div>
            <p className="pml-plan" aria-live="polite">
              <PomoRoll value={pl.count} />
              <span className="pml-sep">·</span>
              <PomoRoll value={pl.plan} />
            </p>
            <div className="pml-cta3">
              <PomoInkButton icon="arrow" style={{ width: "auto", height: "var(--pml-btn)", padding: "0 28px" }} onClick={() => props.goTo("care")}>
                Get Pomo
              </PomoInkButton>
              <button type="button" className="pml-qb" aria-expanded={more} aria-controls="pml-plus" onClick={() => setMore(!more)}>
                What&apos;s in Plus?
              </button>
            </div>
            {more ? (
              <ul className="pml-more" id="pml-plus">
                {["Everything in Free", "Calendar and email triage", "Booking on your behalf"].map((s) => (
                  <li key={s}>
                    <PomoIcon name="check" size={16} />
                    {s}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="pm-card" data-pml-reveal>
            <div className="pm-shelf pml-thread">
              <div className="pml-thr">
                <div ref={hopEl} className="pml-stop" data-pomo-stop="care">
                  <Pomo size={64} pose={pose} follow={false} elRef={pomoEl} />
                </div>
                <span className="pml-stamp">Tomorrow, 7:30</span>
              </div>
              <div className="pml-lwrap">
              {/* The full briefing, invisible, holds the card at its tallest so ticking rows never moves the page. */}
              <div className="pml-list pml-ghost" aria-hidden="true">
                {briefing([true, true, true, true, true]).map((x) => (
                  <div key={x.row}>
                    <div className="pml-bb" data-shown="true">
                      <PomoBubble>{x.text}</PomoBubble>
                    </div>
                  </div>
                ))}
              </div>
              <div className="pml-list">
                {items.map((b) => (
                  <div
                    key={b.id}
                    ref={(el) => {
                      if (el) nodes.current.set(b.id, el)
                      else nodes.current.delete(b.id)
                    }}
                  >
                    <div className="pml-bb" data-phase={b.out ? "out" : "in"} data-shown={b.shown ? "true" : "false"} data-soft={b.row === -1 ? "1" : undefined}>
                      <PomoBubble>{b.stream && b.shown ? <Stream text={b.text} /> : b.text}</PomoBubble>
                    </div>
                  </div>
                ))}
              </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ------------------------------------------------------------------------------------------ page
const FOOT_STICKERS: NonNullable<FruitStickerFooterProps["stickers"]> = [
  { fruit: "chili", x: 6, y: 18, size: 0.62, rotate: -16 },
  { fruit: "strawberry", x: 92, y: 10, size: 0.58, rotate: 12 },
  { fruit: "cherry", x: 10, y: 92, size: 0.55, rotate: 8 },
  { fruit: "orange", x: 90, y: 90, size: 0.6, rotate: -10 },
]

const BODY = "'Hanken Grotesk',ui-sans-serif,system-ui,sans-serif"

// ------------------------------------------------------------------------------------------ nav
/**
 * The nav: a cream pill with the brand, the three sections and one filled call to action. The current section is
 * marked by a small tomato that rolls along under the links (it turns by the distance it travels). On narrow
 * screens the links fold into a Menu sheet; Escape or a pick closes it and focus goes back to the button.
 */
function PomoNav(props: { cur: number; goTo: (id: string) => void }) {
  const listRef = React.useRef(null as HTMLUListElement | null)
  const ballRef = React.useRef(null as HTMLSpanElement | null)
  const btnRef = React.useRef(null as HTMLButtonElement | null)
  const sheetRef = React.useRef(null as HTMLDivElement | null)
  const [open, setOpen] = React.useState(false)
  const pos = React.useRef({ x: 0, r: 0, on: false })

  useIso(() => {
    const list = listRef.current
    const ball = ballRef.current
    if (!list || !ball) return
    const place = (animate: boolean) => {
      const links = list.querySelectorAll(".pml-nl")
      const a = links[props.cur] as HTMLElement | undefined
      if (!a || !a.offsetWidth) {
        ball.style.opacity = "0"
        pos.current.on = false
        return
      }
      const x = a.offsetLeft + a.offsetWidth / 2 - 7
      const roll = pos.current.on ? ((x - pos.current.x) / (Math.PI * 14)) * 360 : 0
      pos.current = { x, r: pos.current.r + roll, on: true }
      ball.style.transition = animate ? "transform .55s " + INOUT + ",opacity .2s " + OUT : "opacity .2s " + OUT
      ball.style.transform = "translateX(" + x.toFixed(1) + "px) rotate(" + pos.current.r.toFixed(1) + "deg)"
      ball.style.opacity = "1"
    }
    place(pos.current.on)
    const onResize = () => place(false)
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [props.cur])

  React.useEffect(() => {
    if (!open) return
    const first = sheetRef.current ? (sheetRef.current.querySelector("button") as HTMLButtonElement | null) : null
    if (first) first.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false)
        if (btnRef.current) btnRef.current.focus()
      }
    }
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (sheetRef.current && !sheetRef.current.contains(t) && btnRef.current && !btnRef.current.contains(t)) setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener("pointerdown", onDown)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("pointerdown", onDown)
    }
  }, [open])

  const pick = (id: string) => {
    setOpen(false)
    props.goTo(id)
    if (btnRef.current && open) btnRef.current.focus()
  }
  return (
    <nav className="pml-pill" aria-label="Pomo">
      <a
        className="pml-brand"
        href="#top"
        aria-label="Pomo, back to top"
        onClick={(e) => {
          e.preventDefault()
          pick("top")
        }}
      >
        <Pomo size={30} follow={false} />
        <span className="pm-hand">pomo</span>
      </a>
      <ul className="pml-nls" ref={listRef}>
        {LINKS.map((l, i) => (
          <li key={l.id}>
            <button type="button" className="pml-nl" aria-current={props.cur === i ? "location" : undefined} onClick={() => pick(l.id)}>
              {l.label}
            </button>
          </li>
        ))}
        <span className="pml-ball" ref={ballRef} aria-hidden="true">
          <svg viewBox="0 0 14 14">
            <circle cx="7" cy="7.6" r="5.6" fill="#e2372b" stroke="#3a1f14" strokeWidth="1.3" />
            <path d="M7 2.4 L5 1 M7 2.4 L9 1 M7 2.4 V0.6" stroke="#2f7a3d" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="5" cy="6" r="1.1" fill="#fff" opacity=".6" />
          </svg>
        </span>
      </ul>
      <button type="button" className="pml-ncta" onClick={() => pick("care")}>
        Get Pomo
      </button>
      <button type="button" className="pml-nmenu" ref={btnRef} aria-expanded={open} aria-controls="pml-sheet" onClick={() => setOpen(!open)}>
        <span className="pml-nmi" data-open={open ? "1" : undefined} aria-hidden="true">
          <i />
          <i />
        </span>
        {open ? "Close" : "Menu"}
      </button>
      <div className="pml-sheet" id="pml-sheet" ref={sheetRef} data-open={open ? "1" : undefined} {...(open ? {} : { inert: "" })}>
        {LINKS.map((l, i) => (
          <button key={l.id} type="button" className="pml-sl" style={ix(i)} aria-current={props.cur === i ? "location" : undefined} onClick={() => pick(l.id)}>
            {l.label}
          </button>
        ))}
        <button type="button" className="pml-ncta pml-scta" onClick={() => pick("care")}>
          Get Pomo
        </button>
      </div>
    </nav>
  )
}

// ------------------------------------------------------------------------------------------ footer
const MAIL = "kedhareswer.12110626@gmail.com"
const TICKET = [
  { t: "7:00", l: "Gym" },
  { t: "9:30", l: "Standup" },
  { t: "12:30", l: "Lunch with Client 1" },
  { t: "3:00", l: "Dentist" },
]

/**
 * The footer under the sign-off: the cream page tears off into an ink slab. Pomo's ticket for tomorrow is pinned on
 * the right (it straightens when you point at it), the links sit in two columns, and the email copies with a label
 * that never changes width.
 */
function PomoInkFooter(props: { goTo: (id: string) => void }) {
  const [copied, setCopied] = React.useState(false)
  const copy = () => {
    const done = () => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
    if (navigator.clipboard) navigator.clipboard.writeText(MAIL).then(done, done)
    else done()
  }
  return (
    <footer className="pml-ink">
      <svg className="pml-tear" viewBox="0 0 1200 24" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0H1200V10L1176 18L1150 8L1121 20L1094 9L1066 17L1040 6L1010 19L983 10L955 21L926 8L899 16L871 7L842 19L815 11L786 22L760 9L731 17L703 6L676 20L647 10L620 18L591 7L563 21L536 9L507 17L480 8L451 20L424 11L396 19L367 6L340 18L312 9L283 21L256 10L228 17L199 7L172 20L143 9L116 18L87 8L60 21L31 10L0 18Z" />
      </svg>
      <div className="pml-ig">
        <div className="pml-ia">
          <p className="pml-iw pm-hand">pomo</p>
          <p className="pml-ip">A planner that plans back. Designed and built by Kedhareswer as Project 01.</p>
          <div className="pml-im">
            <a className="pml-imail" href={"mailto:" + MAIL}>
              {MAIL}
            </a>
            <button type="button" className="pml-icopy" onClick={copy} aria-live="polite">
              <span data-on={copied ? undefined : "1"}>Copy</span>
              <span data-on={copied ? "1" : undefined}>Copied</span>
            </button>
          </div>
        </div>
        <nav className="pml-icols" aria-label="Footer">
          <div>
            <p className="pml-ih">The page</p>
            <ul>
              {LINKS.map((l) => (
                <li key={l.id}>
                  <button type="button" className="pml-il" onClick={() => props.goTo(l.id)}>
                    {l.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="pml-ih">Worked with</p>
            <ul>
              {["Client 1", "Client 2", "Client 3"].map((c) => (
                <li key={c}>
                  <span className="pml-il pml-ilc">{c}</span>
                </li>
              ))}
            </ul>
          </div>
        </nav>
        <div className="pml-tk" aria-label="Pomo's plan for tomorrow">
          <div className="pml-tkp">
            <p className="pml-tkh">
              <span className="pm-hand">Tomorrow</span>
              <span>Thu</span>
            </p>
            <ol>
              {TICKET.map((r) => (
                <li key={r.t}>
                  <b>{r.t}</b>
                  <span>{r.l}</span>
                </li>
              ))}
            </ol>
            <p className="pml-tkf">Pomo nudges you at 6:45.</p>
          </div>
        </div>
      </div>
      <div className="pml-ibar">
        <span>© 2026 Kedhareswer</span>
        <span>Made with one tomato</span>
        <button type="button" className="pml-il" onClick={() => props.goTo("top")}>
          Back to the top ↑
        </button>
      </div>
    </footer>
  )
}

// ------------------------------------------------------------------------------------------ the travelling tomato
const STOPS = ["hero", "try", "sort", "care", "end"] as const
type Stop = (typeof STOPS)[number]
const STOP_SEC: Record<Stop, string> = { hero: "#top", try: "#try", sort: "#sort", care: "#care", end: "#end" }
const TRAV = 176

/**
 * One tomato for the whole page. Each section has a spot where it stands (the hero's o, the phone's home screen,
 * the sorting desk, the briefing, the footer's o), and only the spot the tomato is at shows it. Scroll to another
 * section and the tomato leaves from wherever it is, arcs across in page space and lands on that section's spot,
 * where the spot's own tomato takes over at the same size and place.
 */
function runTraveller(root: HTMLElement, tr: HTMLElement): () => void {
  const reduced = prefersReduced()
  const elOf = (s: Stop) => (s === "try" ? root.querySelector(".pml-phonebox .pma-tom") : root.querySelector('[data-pomo-stop="' + s + '"]')) as HTMLElement | null
  const awayOf = (s: Stop) => (s === "try" ? root.querySelector(".pml-phonebox") : elOf(s)) as HTMLElement | null
  const setAway = (s: Stop, away: boolean) => {
    const e = awayOf(s)
    if (!e) return
    if (away) e.setAttribute("data-away", "")
    else e.removeAttribute("data-away")
  }
  type Box = { x: number; y: number; w: number }
  const boxOf = (el: HTMLElement): Box => {
    const r = el.getBoundingClientRect()
    const R = root.getBoundingClientRect()
    return { x: r.left - R.left + root.scrollLeft, y: r.top - R.top + root.scrollTop, w: r.width }
  }
  const wanted = (): Stop => {
    const line = root.scrollTop + root.clientHeight * 0.55
    let cur: Stop = "hero"
    STOPS.forEach((s) => {
      const sec = root.querySelector(STOP_SEC[s]) as HTMLElement | null
      if (sec && sec.offsetTop <= line) cur = s
    })
    return cur
  }
  let at: Stop = "hero"
  let fl: { from: Box; to: Stop; t: number; dur: number; arc: number; dir: number } | null = null
  let now: Box = { x: 0, y: 0, w: 0 }
  let raf = 0
  let last = 0
  STOPS.forEach((s) => setAway(s, s !== "hero"))

  const draw = (b: Box, rot: number) => {
    const k = b.w / TRAV
    const h = b.w * 1.083
    tr.style.transform = "translate(" + b.x.toFixed(1) + "px," + b.y.toFixed(1) + "px) translate(" + (b.w / 2).toFixed(1) + "px," + h.toFixed(1) + "px) rotate(" + rot.toFixed(2) + "deg) translate(" + (-b.w / 2).toFixed(1) + "px," + (-h).toFixed(1) + "px) scale(" + k.toFixed(4) + ")"
  }
  const land = (s: Stop) => {
    fl = null
    at = s
    setAway(s, false)
    tr.style.opacity = "0"
    const el = elOf(s)
    const sq = el ? ((el.querySelector(".pml-sq") as HTMLElement | null) || (s === "sort" || s === "care" || s === "end" ? el : null)) : null
    if (sq && !reduced && typeof sq.animate === "function") sq.animate([{ transform: "scale(1.1,.88)" }, { transform: "scale(.97,1.04)", offset: 0.5 }, { transform: "none" }], { duration: 380, easing: OUT })
  }
  const go = (to: Stop) => {
    const toEl = elOf(to)
    if (!toEl) return
    let from: Box
    if (fl) from = now
    else {
      const fe = elOf(at)
      if (!fe) {
        setAway(at, true)
        at = to
        setAway(to, false)
        return
      }
      from = boxOf(fe)
      setAway(at, true)
    }
    if (reduced) {
      at = to
      setAway(to, false)
      return
    }
    const tb = boxOf(toEl)
    const d = Math.hypot(tb.x - from.x, tb.y - from.y)
    fl = { from, to, t: 0, dur: clamp(0.62 + d / 2600, 0.7, 1.15), arc: Math.min(220, 60 + d * 0.18), dir: tb.x >= from.x ? 1 : -1 }
    now = from
    draw(now, 0)
    tr.style.opacity = "1"
    last = performance.now()
    if (!raf) raf = window.requestAnimationFrame(tick)
  }
  const tick = (ts: number) => {
    raf = 0
    if (!fl) return
    const dt = Math.min(0.05, (ts - last) / 1000)
    last = ts
    fl.t += dt
    const u = clamp(fl.t / fl.dur, 0, 1)
    const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2
    const toEl = elOf(fl.to)
    if (!toEl) {
      land(at)
      return
    }
    const tb = boxOf(toEl)
    now = { x: fl.from.x + (tb.x - fl.from.x) * e, y: fl.from.y + (tb.y - fl.from.y) * e - fl.arc * 4 * u * (1 - u), w: fl.from.w + (tb.w - fl.from.w) * e }
    draw(now, Math.sin(u * Math.PI) * 16 * fl.dir)
    if (u >= 1) {
      land(fl.to)
      return
    }
    raf = window.requestAnimationFrame(tick)
  }
  const check = () => {
    if (root.getAttribute("data-hero") === "pre") return
    const w = wanted()
    if (w !== (fl ? fl.to : at)) go(w)
  }
  root.addEventListener("scroll", check, { passive: true })
  const id = window.setInterval(check, 400)
  return () => {
    root.removeEventListener("scroll", check)
    window.clearInterval(id)
    if (raf) window.cancelAnimationFrame(raf)
  }
}

export function PomoSaasLandingTemplate(props: { height?: string }) {
  const height = props.height ?? "100svh"
  const wrapRef = React.useRef(null as HTMLDivElement | null)
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const heroRef = React.useRef(null as HTMLElement | null)
  const h1Ref = React.useRef(null as HTMLHeadingElement | null)
  const l1Ref = React.useRef(null as HTMLSpanElement | null)
  const tomRef = React.useRef(null as HTMLDivElement | null)
  const sqRef = React.useRef(null as HTMLDivElement | null)
  const preRef = React.useRef(null as HTMLDivElement | null)
  const fieldRef = React.useRef(null as HTMLDivElement | null)
  const ptomRef = React.useRef(null as HTMLDivElement | null)
  const countRef = React.useRef(null as HTMLDivElement | null)
  const paperRef = React.useRef(null as HTMLDivElement | null)
  const skipRef = React.useRef(null as (() => void) | null)
  const travRef = React.useRef(null as HTMLDivElement | null)
  const [S, setS] = React.useState(80 as number)
  const [pose, setPose] = React.useState("idle" as PomoPose)
  const [ppose, setPpose] = React.useState("idle" as PomoPose)
  const [pre, setPre] = React.useState(false as boolean)
  const [active, setActive] = React.useState("" as string)
  const [stack, setStack] = React.useState(false as boolean)
  const l2Ref = React.useRef(null as HTMLSpanElement | null)

  const goTo = React.useCallback((id: string) => {
    const root = rootRef.current
    if (!root) return
    const t = id === "top" ? null : (root.querySelector("#" + id) as HTMLElement | null)
    const top = t ? t.offsetTop - 8 : 0
    root.scrollTo({ top, behavior: prefersReduced() ? "auto" : "smooth" })
  }, [])

  // Boot, before first paint: find the root and hold the hero for the preloader on every load (not under reduced motion).
  useIso(() => {
    const root = wrapRef.current ? (wrapRef.current.parentElement as HTMLDivElement | null) : null
    if (!root) return
    rootRef.current = root
    const compact = () => {
      if (root.clientHeight < 520) root.setAttribute("data-compact", "1")
      else root.removeAttribute("data-compact")
    }
    compact()
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(compact)
      ro.observe(root)
    }
    if (!prefersReduced()) {
      root.setAttribute("data-hero", "pre")
      root.setAttribute("data-lock", "1")
      if (tomRef.current) tomRef.current.style.opacity = "0"
      setPre(true)
    }
    return () => {
      if (ro) ro.disconnect()
    }
  }, [])

  // The wordmark: its ink fitted to the width (canvas metrics, refitted when fonts land), the copy tucked beside the
  // descender of the p, and the hint next to where the mascot stands.
  useIso(() => {
    const hero = heroRef.current
    const ln = l1Ref.current
    const root = rootRef.current
    if (!hero || !ln || !root) return
    const cv = document.createElement("canvas").getContext("2d")
    const fit = () => {
      if (!cv) return
      const W = hero.clientWidth
      const H = root.clientHeight
      const want = W < 600 && H > W * 1.3
      if (want !== stack) {
        setStack(want)
        return
      }
      const lns = (stack ? [ln, l2Ref.current] : [ln]).filter(Boolean) as HTMLElement[]
      const texts = stack ? ["po", "mo"] : ["pomo"]
      const g = parseFloat(window.getComputedStyle(root).getPropertyValue("--pml-g")) || 20
      cv.font = "400 100px " + window.getComputedStyle(ln).fontFamily
      const ms = texts.map((t) => cv.measureText(t))
      const inks = ms.map((m) => m.actualBoundingBoxLeft + m.actualBoundingBoxRight || m.width)
      const p = cv.measureText("p")
      const o = cv.measureText("o")
      const fs = Math.max(
        56,
        stack ? Math.min((100 * W * 0.8) / Math.max(...inks), (H - 140) / 2.1) : Math.min((100 * W * (W < 760 ? 0.9 : 0.94)) / inks[0], (H - 102) / 1.04),
      )
      const k = fs / 100
      const xh = (o.actualBoundingBoxAscent / 100) * fs
      const desc = (p.actualBoundingBoxDescent / 100) * fs
      const lefts = stack
        ? [g + ms[0].actualBoundingBoxLeft * k, W - g - inks[1] * k + ms[1].actualBoundingBoxLeft * k]
        : [(W - inks[0] * k) / 2 + ms[0].actualBoundingBoxLeft * k]
      const tom = clamp(Math.round(fs * 0.22), 56, 160)
      const stem = !stack && W >= 600
      hero.style.setProperty("--wm", fs.toFixed(1) + "px")
      lefts.forEach((l, i) => hero.style.setProperty("--wl" + (i + 1), l.toFixed(1) + "px"))
      hero.style.setProperty("--stem", (lefts[0] + p.width * 0.33 * k + 28).toFixed(1) + "px")
      hero.style.setProperty("--tomh", (tom * 1.1 + 8).toFixed(1) + "px")
      hero.style.setProperty("--desc", (stem ? desc : 0).toFixed(1) + "px")
      if (stem) hero.setAttribute("data-stem", "")
      else hero.removeAttribute("data-stem")
      // Trim the empty ascender space above each x-height; the second line tucks under the first one's baseline,
      // and the copy row starts under the last baseline (or under the descender when it can't sit beside it).
      lns.forEach((l) => {
        l.style.marginTop = "0px"
      })
      hero.style.setProperty("--wmb", "0px")
      const base = lns.map((l) => (l.querySelector("i") as HTMLElement | null)?.offsetTop ?? fs * 0.8)
      lns[0].style.marginTop = (-(base[0] - xh)).toFixed(1) + "px"
      if (lns[1]) lns[1].style.marginTop = (base[0] + fs * 0.1 - lns[0].offsetHeight - (base[1] - xh)).toFixed(1) + "px"
      const last = lns.length - 1
      hero.style.setProperty("--wmb", (base[last] + (stem ? fs * 0.04 : desc * (last ? 0.2 : 1) + fs * 0.06) - lns[last].offsetHeight).toFixed(1) + "px")
      const lt = ln.querySelectorAll(".pml-lt")[1] as HTMLElement | undefined
      if (lt) {
        const hx = ln.offsetLeft + lt.offsetLeft + lt.offsetWidth / 2 + tom * 0.62
        hero.style.setProperty("--hintx", hx.toFixed(1) + "px")
        hero.style.setProperty("--hinty", (ln.offsetTop + base[0] - xh - tom * 0.9).toFixed(1) + "px")
        if (hx + 170 > W) hero.setAttribute("data-nohint", "")
        else hero.removeAttribute("data-nohint")
      }
    }
    fit()
    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(fit)
      ro.observe(hero)
    }
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts
    const onFonts = () => fit()
    if (fonts) {
      fonts.addEventListener("loadingdone", onFonts)
      fonts.ready.then(onFonts)
    }
    return () => {
      if (ro) ro.disconnect()
      if (fonts) fonts.removeEventListener("loadingdone", onFonts)
    }
  }, [stack])

  // Section reveals: fade and rise 14px, once, 70 ms apart. Never hides anything without IntersectionObserver.
  useIso(() => {
    const root = rootRef.current
    if (!root || prefersReduced() || typeof IntersectionObserver === "undefined") return
    root.setAttribute("data-rv", "on")
    const io = new IntersectionObserver(
      (es) => {
        let k = 0
        es.forEach((en) => {
          if (!en.isIntersecting) return
          const el = en.target as HTMLElement
          el.style.transitionDelay = k * 70 + "ms"
          k += 1
          el.setAttribute("data-in", "1")
          io.unobserve(el)
        })
      },
      { root, threshold: 0.08, rootMargin: "0px 0px -4% 0px" },
    )
    root.querySelectorAll("[data-pml-reveal]").forEach((el) => io.observe(el))
    return () => {
      io.disconnect()
      root.removeAttribute("data-rv")
    }
  }, [])

  // Current section for the nav, and whether the nav is over the red hero.
  React.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    let raf = 0
    const calc = () => {
      raf = 0
      const line = root.scrollTop + root.clientHeight * 0.35
      let cur = ""
      LINKS.concat([{ id: "end", label: "" }]).forEach((l) => {
        const s = root.querySelector("#" + l.id) as HTMLElement | null
        if (s && s.offsetTop <= line) cur = l.id === "end" ? "" : l.id
      })
      setActive(cur)
    }
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(calc)
    }
    root.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      root.removeEventListener("scroll", onScroll)
      if (raf) window.cancelAnimationFrame(raf)
    }
  }, [])

  // The hero playground: the mascot stands on the first o of the wordmark; throw it and the letters take the hits.
  useIso(() => {
    const hero = heroRef.current
    const h1 = h1Ref.current
    const l1 = l1Ref.current
    const tom = tomRef.current
    const root = rootRef.current
    if (!hero || !h1 || !l1 || !tom || !root) return
    const l2 = l2Ref.current
    // the dare is done once the mascot is picked up
    const dared = () => hero.setAttribute("data-thrown", "")
    tom.addEventListener("pointerdown", dared)
    const stop = runPlayground({ box: hero, tom, root, ref: h1, lines: l2 && stack ? [l1, l2] : [l1], homeLine: 0, homeAt: 0.3, homeLetter: 1, xhChar: "o", sizeK: 0.22, maxSize: 160, bottomGap: 12, setSize: setS, setPose, pre: () => root.getAttribute("data-hero") === "pre" })
    return () => {
      tom.removeEventListener("pointerdown", dared)
      stop()
    }
  }, [stack])

  // One tomato for the whole page: it travels from section to section as you scroll.
  React.useEffect(() => {
    const root = rootRef.current
    const tr = travRef.current
    if (!root || !tr) return
    return runTraveller(root, tr)
  }, [])

  // Preloader, after the splash reference: the whole screen is Pomo's face. The red pulls in to his body (the field's
  // clip is the body's own outline, scaled), he squashes, blinks and stretches, then the hero rises behind him and he
  // flies to his spot on the o. Every hand-off is the same shape at the same place, so nothing cross-fades.
  useIso(() => {
    if (!pre) return
    const root = rootRef.current
    const el = preRef.current
    const field = fieldRef.current
    const face = countRef.current
    const pt = ptomRef.current
    const paper = paperRef.current
    const tom = tomRef.current
    const sq = sqRef.current
    const hero = heroRef.current
    if (!root || !el || !field || !face || !pt || !paper || !tom || !sq || !hero) return
    const timers: number[] = []
    const anims: Animation[] = []
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms))
    const can = typeof field.animate === "function"
    const run = (n: HTMLElement, k: Keyframe[], o: KeyframeAnimationOptions) => {
      if (!can) return null
      const a = n.animate(k, o)
      anims.push(a)
      return a
    }
    // The body outline from the kit's tomato (viewBox 120 x 130), as points, scaled about its centre (60, 70).
    const BODY = [60, 24, 90, 13, 113, 38, 110, 70, 107, 101, 86, 116, 60, 116, 34, 116, 13, 101, 10, 70, 7, 38, 30, 13, 60, 24]
    const bodyPath = (ox: number, oy: number, u: number, F: number) => {
      const p = BODY.map((v, i) => (i % 2 ? oy + (70 + (v - 70) * F) * u : ox + (60 + (v - 60) * F) * u).toFixed(1))
      let d = "M" + p[0] + " " + p[1]
      for (let i = 2; i < p.length; i += 6) d += " C" + p.slice(i, i + 6).join(" ")
      return 'path("' + d + 'Z")'
    }
    let done = false
    let landed = false
    const land = () => {
      if (landed) return
      landed = true
      el.style.display = "none"
      root.removeAttribute("data-lock")
      tom.style.opacity = "1"
      landMascot(tom, sq)
      const o = hero.querySelectorAll(".pml-wm .pml-lt")[1] as HTMLElement | undefined
      if (o && typeof o.animate === "function") anims.push(o.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(.93)", offset: 0.3 }, { transform: "scaleY(1)" }], { duration: 420, easing: OUT }))
      at(1600, () => setPre(false))
    }
    const finish = () => {
      if (done) return
      done = true
      timers.forEach((id) => window.clearTimeout(id))
      anims.forEach((a) => a.cancel())
      root.setAttribute("data-hero", "in")
      land()
    }
    skipRef.current = finish
    tom.style.opacity = "0"
    // The face fills about a third of the screen, laid out at that size and only ever scaled down (stays crisp).
    const K = Math.max(1.3, (0.32 * el.clientWidth) / Math.max(1, pt.offsetWidth))
    face.style.width = pt.offsetWidth * K + "px"
    face.style.height = pt.offsetWidth * 1.083 * K + "px"
    face.style.marginLeft = (-pt.offsetWidth * K) / 2 + "px"
    face.style.marginTop = -pt.offsetWidth * 1.083 * K * 0.54 + "px"
    // 0 to 1.05 s: the screen is the face; the pupils glance left, then right.
    const pup = face.querySelector(".pml-fpup") as HTMLElement | null
    if (pup) run(pup, [{ transform: "none" }, { transform: "translateX(-4px)", offset: 0.25 }, { transform: "translateX(-4px)", offset: 0.45 }, { transform: "translateX(4px)", offset: 0.7 }, { transform: "none" }], { duration: 1000, easing: INOUT, delay: 50 })
    // The face holds until the fonts are in (at least 1.05 s), so the hero below is already laid out in its final
    // font when it is revealed; a late font would otherwise refit the wordmark in front of the visitor.
    let t1 = 0
    const T = (ms: number, fn: () => void) => at(ms - 1050, fn)
    const contract = () => {
      if (done || t1) return
      t1 = 1
      // 1.05 to 1.35 s: the field pulls in to the body.
      const er = el.getBoundingClientRect()
      const r = pt.getBoundingClientRect()
      const u = r.width / 120
      const ox = r.left - er.left
      const oy = r.top - er.top
      const F = (1.3 * Math.hypot(er.width / 2, er.height / 2)) / (42 * u)
      const a = run(field, [{ clipPath: bodyPath(ox, oy, u, F) }, { clipPath: bodyPath(ox, oy, u, 1) }], { duration: 300, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" })
      run(face, [{ transform: "none" }, { transform: "scale(" + (1 / K).toFixed(4) + ")" }], { duration: 300, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" })
      const swap = () => {
        // The field and face now match the drawn tomato exactly: hand over to him, and squash on the overshoot.
        pt.style.opacity = "1"
        field.style.opacity = "0"
        face.style.opacity = "0"
        run(pt, [{ transform: "scale(1.12,.84)" }, { transform: "scale(.95,1.06)", offset: 0.45 }, { transform: "scale(1.02,.98)", offset: 0.75 }, { transform: "none" }], { duration: 640, easing: OUT })
      }
      if (a) a.onfinish = swap
      else swap()
      later()
    }
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts
    let fontsIn = !fonts
    let minIn = false
    const go = () => {
      if (fontsIn && minIn) contract()
    }
    if (fonts)
      fonts.ready.then(() => {
        fontsIn = true
        go()
      })
    at(1050, () => {
      minIn = true
      go()
    })
    at(12000, () => {
      fontsIn = true
      go()
    })
    // 2.3 s blink comes from Pomo himself; 2.55 s anticipation stretch.
    const later = () => {
    T(1950, () => setPpose("think"))
    T(2250, () => setPpose("idle"))
    T(2550, () => {
      run(pt, [{ transform: "none" }, { transform: "scale(.93,1.09)" }], { duration: 180, easing: OUT, fill: "forwards" })
    })
    T(2730, () => {
      // 2.73 s: the page behind him turns into the hero (the paper lifts off the red, the letters rise) and he flies
      // to his spot on the o, arriving at exactly the hero mascot's place and size.
      root.setAttribute("data-hero", "in")
      run(paper, [{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: OUT, fill: "forwards" })
      const a = pt.getBoundingClientRect()
      const b = tom.getBoundingClientRect()
      const dx = b.left + b.width / 2 - (a.left + a.width / 2)
      const dy = b.bottom - a.bottom
      const fly = run(pt, [{ transform: "scale(.93,1.09)" }, { transform: "translate(" + dx * 0.5 + "px," + (dy * 0.5 - 60) + "px) scale(.97,1.04)", offset: 0.5 }, { transform: "translate(" + dx + "px," + dy + "px)" }], { duration: 640, easing: INOUT, fill: "forwards" })
      if (fly) fly.onfinish = land
      else land()
    })
    }
    const onKey = () => finish()
    window.addEventListener("keydown", onKey)
    return () => {
      skipRef.current = null
      timers.forEach((id) => window.clearTimeout(id))
      anims.forEach((a) => a.cancel())
      window.removeEventListener("keydown", onKey)
    }
  }, [pre])

  const cur = LINKS.findIndex((l) => l.id === active)
  return (
    <>
      <PomoRoot
        className="pml"
        style={{ height, ["--pml-h" as string]: height, position: "relative", overflowY: "auto", overflowX: "hidden", background: "var(--pm-paper)" } as React.CSSProperties}
      >
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
        <div className="pml-pre-w" ref={wrapRef}>
          {pre ? (
            <div className="pml-pre" ref={preRef} onClick={() => skipRef.current && skipRef.current()}>
              <div className="pml-paper" ref={paperRef} />
              <div className="pml-ptom" ref={ptomRef} aria-hidden="true">
                <Pomo size={S} pose={ppose} follow={false} />
              </div>
              <div className="pml-field" ref={fieldRef} />
              <div className="pml-face" ref={countRef} aria-hidden="true">
                <svg viewBox="0 0 120 130">
                  <circle cx="46" cy="64" r="13.5" fill="#fff" stroke="#3a1f14" strokeWidth="3.2" />
                  <circle cx="74" cy="64" r="13.5" fill="#fff" stroke="#3a1f14" strokeWidth="3.2" />
                  <g className="pml-fpup">
                    <circle cx="49" cy="65" r="7" fill="#1a1512" />
                    <circle cx="71" cy="65" r="7" fill="#1a1512" />
                    <circle cx="51.5" cy="62.5" r="2" fill="#fff" />
                    <circle cx="73.5" cy="62.5" r="2" fill="#fff" />
                  </g>
                  <path d="M52 86 Q60 93 68 86" fill="none" stroke="#3a1f14" strokeWidth="3.2" strokeLinecap="round" />
                </svg>
              </div>
            </div>
          ) : null}
        </div>

        <header className="pml-nav pml-b" style={ix(2)}>
          <PomoNav cur={cur} goTo={goTo} />
        </header>

        <section className="pml-hero pml-red" ref={heroRef} id="top">
          <h1 className="pml-wm" ref={h1Ref} aria-label="Pomo. Your day, handled.">
            <span className="pml-ln" ref={l1Ref} style={{ marginLeft: "var(--wl1)" }}>
              <i />
              <Letters text={stack ? "po" : "pomo"} />
            </span>
            {stack ? (
              <span className="pml-ln" ref={l2Ref} style={{ marginLeft: "var(--wl2)" }}>
                <i />
                <Letters text="mo" />
              </span>
            ) : null}
          </h1>
          <div className="pml-hrow">
            <div className="pml-copy">
              <p className="pml-tag pm-hand pml-b" style={ix(0)} aria-hidden="true">
                Your day, handled.
              </p>
              <p className="pml-sup pml-b" style={ix(1)}>
                Pomo plans your day, books what needs booking and nudges you before it matters.
              </p>
            </div>
            <div className="pml-b" style={ix(2)}>
              <button type="button" className="pml-go" onClick={() => goTo("care")}>
                Get Pomo
                <PomoIcon name="arrow" size={20} />
              </button>
            </div>
          </div>
          <div className="pml-hint pm-hand pml-b" style={ix(3)} aria-hidden="true">
            go on, throw me
          </div>
          <div className="pml-tom" ref={tomRef} data-pomo-stop="hero" aria-hidden="true" style={{ width: S, height: S * 1.083 }}>
            <div className="pml-sq" ref={sqRef}>
              <Pomo size={S} pose={pose} />
            </div>
          </div>
        </section>

        <TrySection />
        <SortSection />
        <CareSection goTo={goTo} />

        <div className="pml-foot" id="end">
          {/* printed-ink texture for the farewell script: fine grain plus a few darker flecks, clipped to the letters */}
          <svg className="pml-defs" aria-hidden="true" focusable="false">
            <filter id="pml-ink" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="7" result="n" />
              <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.06  0 0 0 0 0.03  0 0 0 -1.1 0.42" result="g" />
              <feComposite in="g" in2="SourceAlpha" operator="in" result="gi" />
              <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3" result="m" />
              <feColorMatrix in="m" type="matrix" values="0 0 0 0 1  0 0 0 0 0.9  0 0 0 0 0.8  0 0 0 -0.8 0.34" result="h" />
              <feComposite in="h" in2="SourceAlpha" operator="in" result="hi" />
              <feMerge>
                <feMergeNode in="SourceGraphic" />
                <feMergeNode in="hi" />
                <feMergeNode in="gi" />
              </feMerge>
            </filter>
          </svg>
          <div className="pml-stop pml-fstop" data-pomo-stop="end" data-away="">
            <Pomo size={92} pose="wave" />
          </div>
          <FruitStickerFooter
            headline="See you tomorrow,"
            farewells={["bye!", "later!", "sleep well!", "cheers!"]}
            lines={["Pomo is a template by Kedhareswer, Project 01.", "Write to him and he'll write back."]}
            email="kedhareswer.12110626@gmail.com"
            links={LINKS.map((l) => ({ label: l.label }))}
            name="Kedhareswer"
            stickers={FOOT_STICKERS}
            accent="#e2372b"
            ink="var(--pm-ink)"
            muted="var(--pm-soft)"
            background="var(--pm-paper)"
            fontSans={BODY}
            height="auto"
            onLinkClick={(label: string) => {
              const l = LINKS.find((x) => x.label === label)
              if (l) goTo(l.id)
            }}
            onBackToTop={() => goTo("top")}
          />
        </div>
        <PomoInkFooter goTo={goTo} />

        <div className="pml-trav" ref={travRef} aria-hidden="true">
          <Pomo size={TRAV} pose="cheer" follow={false} />
        </div>
      </PomoRoot>
    </>
  )
}

export default PomoSaasLandingTemplate
