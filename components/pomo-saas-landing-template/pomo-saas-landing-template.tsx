"use client"

/**
 * Pomo SaaS landing page. Every section is a toy: the giant handwritten headline is a playground (a throwable
 * mascot on letters that squash and get knocked), then the live app with three dares, a messy desk of task tiles
 * that sort themselves onto a timeline, a briefing built from the things you tick, and a second playground.
 * A tomato-red preloader that is the mascot's face shrinks into its body.
 */
import * as React from "react"
import { Pomo, PomoBubble, PomoCheck, PomoIcon, PomoInkButton, PomoRoot, PomoRoll, PomoRound, PomoSticker, PomoUnderline, clamp, damp, fmtHours, type PomoIconName, type PomoPose, type PomoTone } from "@/components/ui/pomo-kit"
import { PomoAssistantAppTemplate } from "@/components/ui/pomo-assistant-app-template"
import InkPillNavbar from "@/components/ui/ink-pill-navbar"
import FruitStickerFooter, { type FruitStickerFooterProps } from "@/components/ui/fruit-sticker-footer"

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
  '.pml .pml-pre{position:absolute;left:0;top:0;width:100%;height:var(--pml-h);overflow:hidden;cursor:pointer;background:var(--pm-paper)}',
  '.pml .pml-field{position:absolute;inset:0;z-index:1}',
  '.pml .pml-ptom{position:absolute;left:50%;top:50%;width:120px;height:130px;margin:-65px 0 0 -60px;z-index:2;transform-origin:50% 100%}',
  '.pml .pml-ptom .pm-tom{transform:scale(calc(1 - var(--b,0)),calc(1 + var(--b,0)));transform-origin:50% 100%}',
  '.pml .pml-count{position:absolute;left:var(--pml-g);bottom:clamp(16px,4vh,32px);z-index:3;font-size:22px;letter-spacing:.06em;color:var(--pm-ink)}',
  /* nav: the catalogue ink-pill bar, floating over the hero */
  '.pml .pml-nav{position:sticky;top:0;z-index:30;height:0;--color-background:var(--pm-card);--color-foreground:var(--pm-ink)}',
  '.pml .pml-nav>.ipn-root{position:absolute;left:0;right:0;top:clamp(10px,2vh,16px);padding:0 var(--pml-g)}',
  '.pml .pml-brand{display:flex;align-items:center;gap:6px;font-size:18px;color:var(--pm-ink);text-decoration:none;padding:0 4px}',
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
  '.pml .pml-band{position:relative;overflow:hidden;border-radius:28px;background:var(--pm-shelf);--pml-floor:132px;padding:clamp(24px,4vw,48px) clamp(16px,3vw,40px) var(--pml-floor)}',
  '.pml .pml-bandin{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,420px) minmax(0,1fr);gap:24px;align-items:center;position:relative}',
  '.pml .pml-pcol{display:flex;flex-direction:column;gap:clamp(48px,14vh,140px);min-width:0}',
  '.pml .pml-pcol[data-side=l]{align-items:flex-start}.pml .pml-pcol[data-side=r]{align-items:flex-end}',
  '.pml .pml-phonebox{min-width:0;position:relative}',
  '.pml .pml-dare{display:grid;gap:8px;justify-items:start;max-width:260px}',
  '.pml .pml-pcol[data-side=r] .pml-dare{justify-items:end;text-align:right}',
  '.pml .pml-dr{display:flex;align-items:center;gap:10px}',
  '.pml .pml-pcol[data-side=r] .pml-dr{flex-direction:row-reverse}',
  '.pml .pml-dw{position:relative;display:inline-block;font-family:var(--pm-hand);letter-spacing:.05em;font-size:clamp(22px,2.4vw,30px);line-height:1.2}',
  '.pml .pml-strike{position:absolute;left:-2%;top:50%;width:104%;height:.3em;margin-top:-.15em;overflow:visible;fill:none;stroke:var(--pm-tomato);stroke-width:2.6;stroke-linecap:round;pointer-events:none;animation:pml-draw .45s var(--pm-out) both}',
  '.pml .pml-strike path,.pml .pml-tick path{vector-effect:non-scaling-stroke}',
  '.pml .pml-tick{width:28px;height:28px;flex:none;fill:none;stroke:var(--pm-leaf);stroke-width:3;stroke-linecap:round;stroke-linejoin:round;animation:pml-draw .4s var(--pm-out) .2s both}',
  '.pml .pml-arr{width:96px;height:58px;fill:none;stroke:var(--pm-ink);stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;transition:opacity .3s var(--pm-out)}',
  '.pml .pml-pcol[data-side=r] .pml-arr{transform:scaleX(-1)}',
  '.pml .pml-dare[data-done] .pml-arr{opacity:0}',
  '.pml .pml-dh{font-size:14px;animation:pml-up .3s var(--pm-out) both}',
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
  '.pml .pml-bb{transform-origin:0 50%;transition:opacity .2s var(--pm-out)}',
  '.pml .pml-bb[data-shown=false]{opacity:0}',
  '.pml .pml-bb[data-phase=out]{animation:pml-out .18s var(--pm-out) both}',
  '@keyframes pml-out{to{opacity:0;transform:scale(.96)}}',
  '.pml .pml-bb .pm-bubble{line-height:22px}',
  '.pml .pml-bb[data-soft] .pm-bubble{color:var(--pm-soft)}',
  /* 4 end */
  /* footer */
  '.pml .pml-foot{position:relative}.pml .pml-foot .fsf-stage{padding-top:clamp(40px,6cqw,88px);padding-bottom:clamp(40px,5cqw,72px)}.pml .pml-foot .fsf-sub{margin-top:1.4em}.pml .pml-foot .fsf-bar{margin:0 var(--pml-g)}',
  /* responsive */
  '@media (max-width:899px){.pml .pml-bandin{grid-template-columns:minmax(0,1fr)}.pml .pml-pcol{flex-direction:row;flex-wrap:wrap;justify-content:center;gap:20px 32px}',
  '.pml .pml-pcol[data-side=l]{order:1}.pml .pml-pcol[data-side=r]{order:2}.pml .pml-phonebox{order:3;max-width:420px;margin:0 auto;width:100%}',
  '.pml .pml-arr{display:none}.pml .pml-pcol{flex-direction:column!important;align-items:flex-start!important;gap:6px!important}.pml .pml-dw{font-size:20px}.pml .pml-bandin{gap:6px}.pml .pml-phonebox{margin-top:10px!important}',
  '.pml .pml-pcol[data-side=r] .pml-dare{justify-items:start;text-align:left}.pml .pml-pcol[data-side=r] .pml-dr{flex-direction:row}',
  '.pml .pml-care{grid-template-columns:minmax(0,1fr)}}',
  '@media (max-width:699px){.pml .pml-band{--pml-floor:236px}.pml .pml-sctl{order:-1;width:100%;justify-content:flex-start}}',
  '@media (max-width:599px){.pml .pml-rh[data-skip]{display:none}}',
  '@media (prefers-reduced-motion:reduce){.pml .pml-b,.pml [data-pml-reveal],.pml .pml-nl,.pml .pml-nl::after,.pml .pml-tom .pm-tom-sq,.pml .pml-lt,.pml .pml-title,.pml .pml-bb,.pml .pml-tchip{transition:none}',
  '.pml .pml-sheet,.pml .pml-hl .pm-under path,.pml .pml-w,.pml .pml-strike,.pml .pml-tick,.pml .pml-dh,.pml .pml-more{animation:none !important}.pml .pml-bb[data-phase=out]{animation:none !important;opacity:0}}',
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
const DARES = [
  { t: "Throw the tomato", side: "l" },
  { t: "Skip something", side: "r" },
  { t: "Book the day", side: "l" },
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

function Dare(props: { text: string; done: boolean; hint: boolean }) {
  return (
    <div className="pml-dare" data-done={props.done ? "1" : undefined}>
      <div className="pml-dr">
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
      {props.hint ? <span className="pm-s pm-soft pml-dh">(tap the menu to go home first)</span> : null}
      <svg className="pml-arr" viewBox="0 0 100 60" aria-hidden="true">
        <path d="M6 8 C42 -4 76 16 92 46" />
        <path d="M78 40 L93 48 L95 31" />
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
    const k = name === "toss" ? 0 : name === "skip" ? 1 : name === "book" ? 2 : -1
    if (k >= 0) setDone((d) => (d[k] ? d : d.map((v, j) => (j === k ? true : v))))
  }, [])

  const col = (side: string, idx: number[]) => (
    <div className="pml-pcol" data-side={side}>
      {idx.map((k) => (
        <Dare key={k} text={DARES[k].t} done={done[k]} hint={k === 0 && started && !done[0]} />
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
            {col("l", [0, 2])}
            <div className="pml-phonebox" ref={boxRef} style={{ height: "min(760px, 86svh)" }}>
              {seen ? <PomoAssistantAppTemplate height="min(760px, 86svh)" autoplay onEvent={onEvent} /> : null}
            </div>
            {col("r", [1])}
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
  return (
    <section className="pml-sec" id="sort">
      <div className="pml-in">
        <div className="pml-head" data-pml-reveal>
          <h2 className="pml-title">A messy day, sorted.</h2>
        </div>
        <div data-pml-reveal>
          <div className="pml-sbar">
            <div className="pml-slot">
              <Pomo size={84} pose={pose} />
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
            <div className="pml-desk" ref={deskRef} />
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
                <div ref={hopEl}>
                  <Pomo size={64} pose={pose} follow={false} elRef={pomoEl} />
                </div>
                <span className="pml-stamp">Tomorrow, 7:30</span>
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
  const countRef = React.useRef(null as HTMLSpanElement | null)
  const skipRef = React.useRef(null as (() => void) | null)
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

  // Preloader: the tomato breathes while the count runs, cheers, and its skin grows into the hero's red field. The
  // field is the hero's own background, so removing the overlay changes nothing on screen. Then the letters rise and
  // the mascot drops onto the o.
  useIso(() => {
    if (!pre) return
    const root = rootRef.current
    const el = preRef.current
    const field = fieldRef.current
    const pt = ptomRef.current
    const count = countRef.current
    const tom = tomRef.current
    const sq = sqRef.current
    const hero = heroRef.current
    if (!root || !el || !field || !pt || !count || !tom || !sq || !hero) return
    const rw = el.clientWidth
    const rh = el.clientHeight
    const pr = pt.getBoundingClientRect()
    const er = el.getBoundingClientRect()
    const cx = pr.left + pr.width / 2 - er.left
    const cy = pr.top + pr.height * 0.55 - er.top
    const small = "circle(" + (pr.width * 0.4).toFixed(1) + "px at " + cx.toFixed(1) + "px " + cy.toFixed(1) + "px)"
    const big = "circle(" + (Math.hypot(Math.max(cx, rw - cx), Math.max(cy, rh - cy)) + 2).toFixed(1) + "px at " + cx.toFixed(1) + "px " + cy.toFixed(1) + "px)"
    field.style.clipPath = small
    field.style.opacity = "0"
    const timers: number[] = []
    const anims: Animation[] = []
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms))
    let started = false
    let raf = 0
    const drop = () => {
      tom.style.opacity = "1"
      const tr = tom.getBoundingClientRect()
      const hr = hero.getBoundingClientRect()
      const fall = tr.bottom - hr.top + 24
      if (typeof sq.animate !== "function") return
      const a = sq.animate([{ transform: "translateY(" + -fall + "px)" }, { transform: "translateY(0)" }], { duration: 560, easing: "cubic-bezier(.55,0,1,.45)" })
      anims.push(a)
      a.onfinish = () => {
        landMascot(tom, sq)
        const o = hero.querySelectorAll(".pml-wm .pml-lt")[1] as HTMLElement | undefined
        if (o && typeof o.animate === "function") anims.push(o.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(.93)", offset: 0.3 }, { transform: "scaleY(1)" }], { duration: 420, easing: OUT }))
      }
    }
    const handoff = () => {
      if (started) return
      started = true
      window.cancelAnimationFrame(raf)
      count.textContent = "100"
      setPpose("cheer")
      field.style.opacity = "1"
      if (typeof field.animate === "function") {
        anims.push(field.animate([{ clipPath: small }, { clipPath: big }], { duration: 760, easing: INOUT, fill: "forwards" }))
        anims.push(pt.animate([{ transform: "translateY(0) scale(1)", opacity: 1 }, { transform: "translateY(-24px) scale(.86)", opacity: 1, offset: 0.55 }, { transform: "translateY(-36px) scale(.8)", opacity: 0 }], { duration: 760, easing: INOUT, fill: "forwards" }))
        anims.push(count.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 200, fill: "forwards" }))
      } else field.style.clipPath = big
      // The overlay now matches the hero exactly, so it can go; the state flips only after the drop has settled,
      // because that re-render runs this effect's cleanup.
      at(770, () => {
        el.style.display = "none"
        root.removeAttribute("data-lock")
      })
      at(780, () => root.setAttribute("data-hero", "in"))
      at(1240, drop)
      at(3200, () => setPre(false))
    }
    skipRef.current = handoff
    const t0 = performance.now()
    const tick = (now: number) => {
      const u = Math.min(1, (now - t0) / 1500)
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2
      count.textContent = String(Math.round(100 * e)).padStart(2, "0")
      const b = Math.sin(u * Math.PI * 4) * 0.04
      pt.style.setProperty("--b", String(b))
      if (u >= 1) handoff()
      else raf = window.requestAnimationFrame(tick)
    }
    raf = window.requestAnimationFrame(tick)
    const onKey = () => handoff()
    window.addEventListener("keydown", onKey)
    return () => {
      skipRef.current = null
      window.cancelAnimationFrame(raf)
      timers.forEach((id) => window.clearTimeout(id))
      anims.forEach((a) => a.cancel())
      window.removeEventListener("keydown", onKey)
    }
  }, [pre])

  const brand = (
    <a
      className="pml-brand"
      href="#top"
      aria-label="Pomo, back to top"
      onClick={(e) => {
        e.preventDefault()
        goTo("top")
      }}
    >
      <Pomo size={26} follow={false} />
      <span className="pm-hand">pomo</span>
    </a>
  )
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
              <div className="pml-field pml-red" ref={fieldRef} />
              <div className="pml-ptom" ref={ptomRef} aria-hidden="true">
                <Pomo size={120} pose={ppose} follow={false} />
              </div>
              <span className="pml-count pm-hand" ref={countRef}>
                00
              </span>
            </div>
          ) : null}
        </div>

        <header className="pml-nav pml-b" style={ix(2)}>
          <InkPillNavbar
            brand={brand}
            items={LINKS.map((l) => ({ label: l.label }))}
            current={cur}
            accent="var(--pm-tomato)"
            onNavigate={(_it, i) => goTo(LINKS[i].id)}
          />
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
          <div className="pml-tom" ref={tomRef} aria-hidden="true" style={{ width: S, height: S * 1.083 }}>
            <div className="pml-sq" ref={sqRef}>
              <Pomo size={S} pose={pose} />
            </div>
          </div>
        </section>

        <TrySection />
        <SortSection />
        <CareSection goTo={goTo} />

        <div className="pml-foot" id="end">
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
      </PomoRoot>
    </>
  )
}

export default PomoSaasLandingTemplate
