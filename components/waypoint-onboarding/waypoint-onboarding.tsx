"use client"

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as RKeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode } from "react"

/**
 * WaypointOnboarding
 *
 * A four-step onboarding for working with Kedhareswer: brief, files, budget, schedule.
 * Each step is a small collage of matte paper cards (project tickets inked with
 * passport-style stamps, frosted tiles, a pass) on one continuous strip. Stepping slides
 * the whole strip sideways: the paper cards turn as they travel, the frosted tiles in
 * front trail them a beat and fade, and the next scene's lead card is always already
 * peeking in from the right.
 *
 * - Desktop: copy, step rail and buttons in a left column; the strip fills the rest of
 *   the width and bleeds off the right edge, so the neighbouring scenes stay in view.
 * - Tablet and phone: the same pieces stack (title, body, strip, rail, buttons).
 * - Input: the main button, Back, the step rail, arrow keys / Home / End, and drag or
 *   swipe on the strip (it follows the finger, then springs to the nearest step).
 * - Titles, body and button labels swap out first and in after, never on top of each
 *   other. Reduced motion: the strip jumps and nothing slides.
 *
 * Install-safe: one file, React only, a fixed palette set as inline --color-* values on
 * its own root, an explicit `height` prop, no images (cards, stamps and icons are HTML
 * and SVG; the paper grain and the worn ink are small inline SVG noise textures).
 */

export interface WaypointStep {
  /** Short name in the step rail. */
  rail: string
  /** Title; it wraps to balanced lines. */
  title: string
  body: string
  /** Label of the main button on this step. */
  cta: string
}

export interface WaypointOnboardingProps {
  /** Copy for the four steps. The card scenes are fixed, so keep four. */
  steps?: WaypointStep[]
  /** The name in the top row. */
  brand?: string
  /** Where the last step's button goes. */
  finishHref?: string
  /** Component height, a definite length. */
  height?: string
  className?: string
  style?: CSSProperties
}

const EMAIL = "kedhareswer.12110626@gmail.com"

const DEFAULT_STEPS: WaypointStep[] = [
  {
    rail: "Brief",
    title: "Shape a project from the first call",
    body: "Start a fresh brief or park an idea for later. Tell me what matters once, and I carry it from there.",
    cta: "Sounds good",
  },
  {
    rail: "Files",
    title: "Every file lives on one board",
    body: "Briefs, assets, contracts and notes for each project sit together, so nobody digs through email again.",
    cta: "Nice, next",
  },
  {
    rail: "Budget",
    title: "See the budget before it’s spent",
    body: "Each line item shows up as it lands, with a running total you can share with your team.",
    cta: "Show the plan",
  },
  {
    rail: "Plan",
    title: "A clear plan for every week",
    body: "Once we kick off, you get a nudge before each review, handover and launch. No surprises.",
    cta: "Start a project",
  },
]

// #region motion
/** Strip spring: critically damped, settles in about 0.4 s (the reference's swipe). */
export const OMEGA = 12
/** The front tiles chase the strip with a slightly stiffer spring, so they trail it by a beat. */
export const FRONT_OMEGA = 14
/** Copy swap, seconds: the old line leaves in EXIT, the new one starts after ENTER_DELAY. */
export const EXIT = 0.16
export const ENTER = 0.26
export const ENTER_DELAY = 0.16
/** A flick this fast (steps per second) moves one step even if the drag was short. */
export const FLICK = 0.9

/** One critically damped spring step, sub-stepped so large frame gaps stay stable. */
export function springStep(x: number, v: number, target: number, omega: number, dt: number): [number, number] {
  let n = Math.max(1, Math.ceil(dt / (1 / 120)))
  const h = dt / n
  while (n-- > 0) {
    const a = omega * omega * (target - x) - 2 * omega * v
    v += a * h
    x += v * h
  }
  return [x, v]
}

/** Beyond the first and last step a drag only moves a third as far. */
export function rubber(raw: number, count: number): number {
  if (raw < 0) return raw * 0.33
  if (raw > count - 1) return count - 1 + (raw - (count - 1)) * 0.33
  return raw
}

/** Where a released drag settles: one step at most, a flick counts, never past the ends. */
export function snapTarget(start: number, p: number, vel: number, count: number): number {
  let t = Math.round(p)
  if (Math.abs(vel) > FLICK && t === start) t = start + (vel > 0 ? 1 : -1)
  t = Math.max(start - 1, Math.min(start + 1, t))
  return Math.max(0, Math.min(count - 1, t))
}

/** Place of copy item i while step s is shown: before it (left), on, or after it (right). */
export function copyState(i: number, s: number): "is-prev" | "is-on" | "is-next" {
  return i < s ? "is-prev" : i > s ? "is-next" : "is-on"
}
// #endregion

/** A 21 x 21 pass code: three finder squares and a fixed scatter. Original, not a real code. */
const QR = (() => {
  let d = ""
  let seed = 11
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280
    return seed / 233280
  }
  const finder = (x: number, y: number) => x < 8 && y < 8
  for (let y = 0; y < 21; y++) {
    for (let x = 0; x < 21; x++) {
      if (finder(x, y) || finder(20 - x, y) || finder(x, 20 - y)) continue
      if (rnd() > 0.5) d += "M" + x + " " + y + "h1v1h-1z"
    }
  }
  for (const [fx, fy] of [[0, 0], [14, 0], [0, 14]]) {
    d += "M" + fx + " " + fy + "h7v7h-7zM" + (fx + 1) + " " + (fy + 1) + "v5h5v-5zM" + (fx + 2) + " " + (fy + 2) + "h3v3h-3z"
  }
  return d
})()

/** Paper grain (multiplied over every card) and worn ink (masks every stamp): small SVG noise tiles. */
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' seed='7' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E\")"
const WORN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='150' height='150'%3E%3Cfilter id='w'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.55' numOctaves='4' seed='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -4.2 0 0 0 2.75'/%3E%3C/filter%3E%3Crect width='150' height='150' filter='url(%23w)'/%3E%3C/svg%3E\")"

const CSS =
  ".wo-root{position:relative;box-sizing:border-box;width:100%;overflow:hidden;container-type:size;font-family:Manrope,'Segoe UI',system-ui,sans-serif;-webkit-font-smoothing:antialiased}" +
  ".wo-root *,.wo-root *::before,.wo-root *::after{box-sizing:border-box}" +
  ".wo-frame{position:absolute;inset:0;display:grid;grid-template-columns:100%;grid-template-rows:auto auto minmax(0,1fr) auto;" +
  "grid-template-areas:'head' 'copy' 'stage' 'foot';padding:20px 0 20px;--g:clamp(20px,5.2cqw,40px);--pad:20px;" +
  "background:radial-gradient(90% 60% at 50% 100%,#f3dcd6 0%,rgba(243,220,214,0) 75%),linear-gradient(#fbf6f5,#f6ecea)}" +
  ".wo-sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
  ".wo-head{grid-area:head;display:flex;align-items:center;gap:10px;padding:0 var(--g);font-size:12px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;line-height:1;color:var(--color-muted-foreground)}" +
  ".wo-dot{width:7px;height:7px;border-radius:50%;background:var(--color-foreground);flex:none}" +
  ".wo-rule{flex:1;height:1px;background:var(--color-border)}" +
  ".wo-count{font-variant-numeric:tabular-nums;letter-spacing:.06em}" +
  ".wo-copy{grid-area:copy;padding:clamp(14px,3cqh,26px) var(--g) 0;display:flex;flex-direction:column;gap:clamp(8px,1.6cqh,14px)}" +
  ".wo-stack{display:grid}.wo-stack>*{grid-area:1/1}" +
  ".wo-t{margin:0;opacity:0;transition:opacity .16s ease-in,transform .16s ease-in}" +
  ".wo-t.is-prev{transform:translateX(-16px)}.wo-t.is-next{transform:translateX(16px)}" +
  ".wo-t.is-on{opacity:1;transform:translateX(0);transition:opacity .26s cubic-bezier(.2,.7,.2,1) .16s,transform .26s cubic-bezier(.2,.7,.2,1) .16s}" +
  ".wo-h{font-size:clamp(27px,3.5cqw,54px);font-weight:600;line-height:1.14;letter-spacing:-.02em;text-wrap:balance;max-width:11.5em;padding-bottom:.14em}" +
  ".wo-b{font-size:clamp(15px,1.25cqw,17px);line-height:1.5;color:var(--color-muted-foreground);max-width:34em}" +
  ".wo-stage{grid-area:stage;position:relative;overflow:hidden;container-type:size;touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none;" +
  "--s:min(100cqh,96cqw);--sp:calc(var(--s) * .97);--mx:0;--my:0;" +
  "-webkit-mask-image:linear-gradient(to right,transparent,#000 3%,#000 97%,transparent);mask-image:linear-gradient(to right,transparent,#000 3%,#000 97%,transparent)}" +
  ".wo-stage.is-drag{cursor:grabbing}" +
  ".wo-stage:focus-visible{outline:2px solid var(--color-foreground);outline-offset:-4px}" +
  ".wo-probe{position:absolute;left:0;top:0;width:var(--sp);height:0;visibility:hidden}" +
  ".wo-scene{position:absolute;left:calc(50% - var(--s) / 2);top:calc(50% - var(--s) / 2);width:var(--s);height:var(--s);pointer-events:none}" +
  // cards: matte paper, flat, content centred; the strip offset, the turn and the pointer depth all live in one transform
  ".wo-card{--k:1;--rk:9;position:absolute;overflow:hidden;left:calc(var(--x) * var(--s) / 100);top:calc(var(--y) * var(--s) / 100);width:calc(var(--w) * var(--s) / 100);" +
  "height:calc(var(--h) * var(--s) / 100);border-radius:calc(var(--s) * .04);padding:calc(var(--s) * .035);display:flex;flex-direction:column;" +
  "color:#18171b;font-size:max(10px,calc(var(--s) * .028));line-height:1.25;" +
  "transform:translate3d(calc(var(--o) * var(--sp) * var(--k) + var(--mx) * var(--z) * 1px),calc(var(--my) * var(--z) * 1px),0) rotate(calc(var(--r) * 1deg + var(--o) * var(--rk) * 1deg));" +
  "opacity:clamp(0,calc(3.6 - var(--a) * 1.8),1);box-shadow:0 1px 0 rgba(90,50,40,.05),0 calc(var(--s) * .01) calc(var(--s) * .03) rgba(110,60,50,.08)}" +
  ".wo-card::after{content:'';position:absolute;inset:0;border-radius:inherit;background-image:" + GRAIN + ";background-size:180px;mix-blend-mode:multiply;opacity:.13;pointer-events:none}" +
  ".wo-c{align-items:center;text-align:center;padding-top:calc(var(--s) * .1)}" +
  ".wo-front{--o:var(--o2);--k:1.2;--rk:4;opacity:clamp(0,calc(1 - var(--a2) * 1.5),1);box-shadow:0 1px 1px rgba(90,50,40,.06),0 calc(var(--s) * .02) calc(var(--s) * .05) rgba(110,60,50,.13)}" +
  ".wo-glass{background:rgba(255,255,255,.66);-webkit-backdrop-filter:blur(10px) saturate(1.15);backdrop-filter:blur(10px) saturate(1.15)}" +
  ".wo-glass::after{opacity:.05}" +
  ".wo-orange{background:#ffae55}.wo-peach{background:#fde8e0}.wo-lilac{background:#f4f2fa}.wo-yellow{background:#ffd514}.wo-pale{background:#eceb98}.wo-paper{background:#fffcfa}" +
  ".wo-soft{border-radius:calc(var(--s) * .07)}" +
  ".wo-date{font-size:max(9px,calc(var(--s) * .021));color:rgba(24,23,27,.55);font-weight:500;letter-spacing:.01em;white-space:nowrap}" +
  ".wo-caps{font-size:max(9px,calc(var(--s) * .019));color:rgba(24,23,27,.5);font-weight:600;letter-spacing:.12em;text-transform:uppercase;white-space:nowrap}" +
  // the black label: one box per line, like a label-maker strip
  ".wo-chip{display:block;width:fit-content;max-width:100%;margin:.35em 0 .3em;font-size:max(13px,calc(var(--s) * .05));font-weight:800;line-height:1.24;letter-spacing:-.01em;transform:rotate(var(--cr,-6deg))}" +
  ".wo-chip>span{white-space:nowrap;background:#18171b;color:#fff;padding:.06em .28em .1em;border-radius:.12em;-webkit-box-decoration-break:clone;box-decoration-break:clone}" +
  ".wo-pin{display:flex;align-items:center;gap:.35em;font-size:max(9px,calc(var(--s) * .021));color:rgba(24,23,27,.62);font-weight:500;white-space:nowrap}" +
  ".wo-pin svg{width:1.05em;height:1.05em;flex:none}" +
  ".wo-ev{display:flex;flex-direction:column;align-items:flex-start;gap:.3em;margin-top:.9em}" +
  ".wo-ev-t{font-weight:600;font-size:max(11px,calc(var(--s) * .033));white-space:nowrap}" +
  ".wo-tags{display:flex;align-items:center;gap:.5em;white-space:nowrap}" +
  ".wo-via{display:inline-flex;align-items:center;gap:.3em;font-size:max(9px,calc(var(--s) * .022));color:rgba(24,23,27,.7)}" +
  ".wo-via svg{width:1.2em;height:1.2em}" +
  ".wo-pill{display:inline-block;padding:.22em .6em;border-radius:.5em;background:rgba(255,255,255,.55);font-size:max(9px,calc(var(--s) * .021));font-weight:500;color:rgba(24,23,27,.72)}" +
  ".wo-outline{display:inline-flex;align-items:center;gap:.4em;padding:.4em .7em;border:1.5px solid #18171b;border-radius:.6em;font-size:max(9px,calc(var(--s) * .021));font-weight:600}" +
  ".wo-outline.is-dark{background:#18171b;color:#fff}" +
  ".wo-outline svg{width:1.15em;height:1.15em}" +
  ".wo-tile{justify-content:space-between}" +
  ".wo-tile-h{font-weight:600;font-size:max(11px,calc(var(--s) * .036))}" +
  ".wo-tile-b{display:flex;align-items:flex-end;justify-content:space-between;gap:.4em}" +
  ".wo-num{display:flex;flex-direction:column;line-height:1}" +
  ".wo-big{font-size:max(20px,calc(var(--s) * .075));font-weight:600;letter-spacing:-.02em;line-height:1}" +
  ".wo-unit{font-size:max(9px,calc(var(--s) * .022));color:rgba(24,23,27,.6);margin-top:.25em}" +
  ".wo-obj{width:calc(var(--s) * .11);height:calc(var(--s) * .11);flex:none;overflow:visible}" +
  ".wo-amt{display:flex;flex-direction:column;gap:.15em;padding:.55em 0}" +
  ".wo-amt b{font-size:max(12px,calc(var(--s) * .04));font-weight:700;letter-spacing:-.01em}" +
  ".wo-amt small{font-size:max(9px,calc(var(--s) * .019));color:rgba(24,23,27,.5)}" +
  ".wo-total .wo-chip{--cr:0deg;font-size:max(15px,calc(var(--s) * .056));margin:0 0 .15em}" +
  ".wo-cost{font-size:max(12px,calc(var(--s) * .04));font-weight:500;white-space:nowrap}" +
  ".wo-note{align-self:flex-start;margin-top:.5em;padding:.25em .55em;border-radius:.4em;background:rgba(24,23,27,.07);font-size:max(9px,calc(var(--s) * .019));color:rgba(24,23,27,.66);white-space:nowrap}" +
  ".wo-cols{display:flex;justify-content:space-between;margin-top:auto}.wo-cols>span{display:flex;flex-direction:column;gap:.15em}" +
  ".wo-cols b{font-size:max(13px,calc(var(--s) * .042));font-weight:700;letter-spacing:-.02em}.wo-cols b sup{font-size:.5em;font-weight:600;margin-left:.1em}" +
  ".wo-cols small{font-size:max(9px,calc(var(--s) * .02));color:rgba(24,23,27,.55);line-height:1.2}" +
  ".wo-chev{align-self:center;width:calc(var(--s) * .03);height:calc(var(--s) * .03);margin-top:.4em;opacity:.45}" +
  ".wo-plan{padding:calc(var(--s) * .05)}" +
  ".wo-plan .wo-chip{--cr:-4deg;font-size:max(14px,calc(var(--s) * .054))}" +
  ".wo-day{align-self:flex-start;padding:.2em .5em;border-radius:.4em;background:rgba(255,255,255,.5);font-size:max(9px,calc(var(--s) * .021));font-weight:500;color:rgba(24,23,27,.7)}" +
  ".wo-item{display:grid;grid-template-columns:.9em 1fr;column-gap:.5em;row-gap:.35em;margin-top:1em;align-items:center}" +
  ".wo-item>*{grid-column:2}.wo-item>i{grid-column:1;grid-row:2;width:.45em;height:.45em;border-radius:50%;background:#18171b;justify-self:center}" +
  ".wo-time{font-size:max(9px,calc(var(--s) * .02));color:rgba(24,23,27,.5)}" +
  ".wo-notif{flex-direction:column;justify-content:center;gap:.2em;padding:calc(var(--s) * .028) calc(var(--s) * .035)}" +
  ".wo-app{display:flex;align-items:center;gap:.5em;margin-bottom:.15em}" +
  ".wo-icon{width:calc(var(--s) * .055);height:calc(var(--s) * .055);border-radius:24%;background:#18171b;color:#ffd514;display:grid;place-items:center;font-weight:800;font-size:max(8px,calc(var(--s) * .022));line-height:.9;flex:none}" +
  ".wo-notif strong{font-weight:700;font-size:max(11px,calc(var(--s) * .032));white-space:nowrap}" +
  ".wo-notif span.wo-sub{font-size:max(10px,calc(var(--s) * .028));color:rgba(24,23,27,.6);white-space:nowrap}" +
  ".wo-qr{width:100%;aspect-ratio:1;display:block}" +
  ".wo-qrcap{margin-top:.4em;text-align:center}" +
  // worn ink: every stamp is masked by the same noise, so its lines break up like a rubber stamp
  ".wo-stamp{position:absolute;overflow:visible;-webkit-mask-image:" + WORN + ";mask-image:" + WORN + ";-webkit-mask-size:150px;mask-size:150px;color:rgba(28,30,44,.78)}" +
  ".wo-stamp .red{fill:rgba(196,44,40,.9)}" +
  // chrome below the strip
  ".wo-foot{grid-area:foot;padding:clamp(10px,2cqh,18px) var(--g) 0;display:flex;flex-direction:column;gap:clamp(10px,2cqh,16px)}" +
  ".wo-rail{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:0;padding:0;list-style:none}" +
  ".wo-rail li{display:flex}" +
  ".wo-seg{flex:1;display:flex;flex-direction:column;gap:8px;padding:6px 0;border:0;background:none;color:var(--color-muted-foreground);font:inherit;font-size:12px;font-weight:600;letter-spacing:.08em;" +
  "text-transform:uppercase;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
  ".wo-seg[aria-current=step]{color:var(--color-foreground)}" +
  ".wo-seg>span:first-child{position:relative;display:block;height:3px;border-radius:2px;background:var(--color-border);overflow:hidden}" +
  ".wo-seg>span:first-child>span{position:absolute;inset:0;background:var(--color-foreground);transform-origin:0 50%;transform:scaleX(var(--f,0))}" +
  ".wo-seg:focus-visible{outline:2px solid var(--color-foreground);outline-offset:3px;border-radius:4px}" +
  ".wo-ctas{display:flex;gap:10px}" +
  ".wo-back{flex:none;width:54px;height:54px;border-radius:15px;border:1.5px solid var(--color-border);background:rgba(255,255,255,.5);color:var(--color-foreground);display:grid;place-items:center;" +
  "cursor:pointer;transition:opacity .25s ease,border-color .2s ease}" +
  ".wo-back:hover{border-color:var(--color-foreground)}" +
  ".wo-back:disabled{opacity:.35;cursor:default}.wo-back:disabled:hover{border-color:var(--color-border)}" +
  ".wo-back svg{width:18px;height:18px}" +
  ".wo-back:focus-visible{outline:2px solid var(--color-foreground);outline-offset:3px}" +
  ".wo-go{position:relative;flex:1;display:grid;min-width:0}" +
  ".wo-btn{grid-area:1/1;height:54px;border:0;border-radius:15px;background:#18171b;color:#fff;font:inherit;font-size:clamp(15px,1.25cqw,17px);font-weight:700;cursor:pointer;" +
  "display:grid;place-items:center;text-decoration:none;transition:background-color .2s ease,transform .2s cubic-bezier(.2,.7,.2,1)}" +
  ".wo-btn:active{transform:translateY(1px)}" +
  ".wo-btn:focus-visible{outline:2px solid var(--color-foreground);outline-offset:3px}" +
  ".wo-btn>span{grid-area:1/1;display:flex;align-items:center;gap:8px;white-space:nowrap}" +
  ".wo-btn svg{width:16px;height:16px}" +
  ".wo-link{background:transparent}.wo-go:hover .wo-main{background:#302e35}" +
  ".wo-btn.is-off{pointer-events:none}" +
  ".wo-copy,.wo-foot,.wo-head{transition:opacity .5s ease,transform .6s cubic-bezier(.2,.7,.2,1)}" +
  ".wo-root:not(.is-in) .wo-head,.wo-root:not(.is-in) .wo-copy,.wo-root:not(.is-in) .wo-foot{opacity:0;transform:translateY(10px)}" +
  ".wo-root.is-in .wo-copy{transition-delay:.12s}.wo-root.is-in .wo-foot{transition-delay:.3s}" +
  "@container (min-width: 880px){" +
  ".wo-frame{--pad:clamp(26px,5cqh,52px);grid-template-columns:minmax(0,41%) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;" +
  "grid-template-areas:'head stage' 'copy stage' 'foot stage';padding:var(--pad) 0 var(--pad) var(--g);--g:clamp(32px,4.4cqw,72px);" +
  "background:radial-gradient(60% 75% at 74% 62%,#f3d9d2 0%,rgba(243,217,210,0) 70%),linear-gradient(100deg,#fbf6f5,#f6ecea)}" +
  ".wo-head,.wo-copy,.wo-foot{padding-left:0;padding-right:clamp(28px,3.4cqw,64px)}" +
  ".wo-copy{align-self:center;padding-top:0;gap:clamp(14px,2.4cqh,22px)}" +
  ".wo-stage{margin:calc(var(--pad) * -1) 0;--s:min(86cqh,70cqw);--sp:calc(var(--s) * 1.02);" +
  "-webkit-mask-image:linear-gradient(to right,transparent,#000 9%);mask-image:linear-gradient(to right,transparent,#000 9%)}" +
  ".wo-scene{left:calc(47% - var(--s) / 2)}" +
  ".wo-ctas{max-width:380px}}" +
  "@container (min-width: 600px) and (max-width: 879px){.wo-stage{--s:min(100cqh,72cqw);--sp:calc(var(--s) * 1.1)}}" +
  "@media (prefers-reduced-motion: reduce){.wo-t,.wo-t.is-on,.wo-copy,.wo-foot,.wo-head,.wo-btn,.wo-back{transition:none!important}}"

type CardProps = {
  x: number
  y: number
  w: number
  h: number
  r: number
  z: number
  cls: string
  front?: boolean
  children?: ReactNode
}

function Card({ x, y, w, h, r, z, cls, front, children }: CardProps) {
  return (
    <div className={"wo-card " + cls + (front ? " wo-front" : "")} style={{ "--x": x, "--y": y, "--w": w, "--h": h, "--r": r, "--z": z } as CSSProperties}>
      {children}
    </div>
  )
}

/** The label-maker title: one black box per line. */
function Chip({ lines, cr }: { lines: string[]; cr?: number }) {
  return (
    <span className="wo-chip" style={cr == null ? undefined : ({ "--cr": cr + "deg" } as CSSProperties)}>
      {lines.map((l, i) => (
        <span key={i}>
          {l}
          {i < lines.length - 1 ? <br /> : null}
        </span>
      ))}
    </span>
  )
}

function Pin({ children }: { children: ReactNode }) {
  return (
    <span className="wo-pin">
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M8 15s5-4.6 5-8.5A5 5 0 0 0 3 6.5C3 10.4 8 15 8 15Z" fill="currentColor" />
        <circle cx="8" cy="6.5" r="1.8" fill="#fff" />
      </svg>
      {children}
    </span>
  )
}

type StampKind = "port" | "ring" | "oval" | "tri" | "arrive"

/** Passport-style stamps, drawn for this piece: thin ink, a red date, worn by the noise mask. */
function Stamp({ kind, top, date, sub, style }: { kind: StampKind; top: string; date: string; sub?: string; style: CSSProperties }) {
  const mono = "ui-monospace,'Courier New',monospace"
  return (
    <svg className="wo-stamp" viewBox="0 0 120 100" style={style} aria-hidden="true">
      {kind === "port" ? (
        <g fill="none" stroke="currentColor">
          <path d="M8 6 H104 L114 16 V94 H8 Z" strokeWidth="2.6" />
          <path d="M14 12 H101 L108 19 V88 H14 Z" strokeWidth="1.1" />
          <circle cx="30" cy="30" r="10" strokeWidth="1.6" />
          <text x="30" y="34.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="12" fontWeight="700" fontFamily={mono}>K</text>
          <text x="48" y="28" fill="currentColor" stroke="none" fontSize="8.5" fontWeight="700" letterSpacing="1" fontFamily={mono}>{top}</text>
          <text x="22" y="62" className="red" stroke="none" fontSize="17" fontWeight="700" letterSpacing="2" fontFamily={mono}>{date}</text>
          <path d="M20 72 H44 V86 H20 Z M25 79 H39 M34 75 L39 79 L34 83" strokeWidth="1.4" />
          <text x="52" y="82" fill="currentColor" stroke="none" fontSize="8" letterSpacing="1" fontFamily={mono}>{sub || "ARRIVAL"}</text>
        </g>
      ) : null}
      {kind === "ring" ? (
        <g fill="none" stroke="currentColor">
          <circle cx="60" cy="50" r="44" strokeWidth="2.6" strokeDasharray="2 1.4" />
          <circle cx="60" cy="50" r="38" strokeWidth="1.1" />
          <circle cx="60" cy="50" r="24" strokeWidth="1.1" />
          <path id={"wo-r-" + top.replace(/\W/g, "")} d="M60 50 m-31 0 a31 31 0 1 1 62 0 a31 31 0 1 1 -62 0" stroke="none" />
          <text fill="currentColor" stroke="none" fontSize="8" fontWeight="700" letterSpacing="2.2" fontFamily={mono}>
            <textPath href={"#wo-r-" + top.replace(/\W/g, "")}>{top}</textPath>
          </text>
          <text x="60" y="47" textAnchor="middle" className="red" stroke="none" fontSize="11" fontWeight="700" fontFamily={mono}>{date}</text>
          <path d="M44 56 H76" strokeWidth="1.1" />
          <path d="M50 62 L68 54 L65 59 L71 62 L69 64 L63 62 L58 67 L57 65 L59 60 Z" fill="currentColor" stroke="none" />
        </g>
      ) : null}
      {kind === "oval" ? (
        <g fill="none" stroke="currentColor">
          <ellipse cx="60" cy="50" rx="54" ry="34" strokeWidth="2.6" />
          <ellipse cx="60" cy="50" rx="47" ry="27" strokeWidth="1" />
          <text x="60" y="38" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8.5" fontWeight="700" letterSpacing="1.6" fontFamily={mono}>{top}</text>
          <text x="60" y="58" textAnchor="middle" className="red" stroke="none" fontSize="15" fontWeight="700" letterSpacing="1.5" fontFamily={mono}>{date}</text>
          <text x="60" y="70" textAnchor="middle" fill="currentColor" stroke="none" fontSize="7" letterSpacing="1.4" fontFamily={mono}>{sub || "STUDIO"}</text>
        </g>
      ) : null}
      {kind === "tri" ? (
        <g fill="none" stroke="currentColor">
          <path d="M60 4 L114 94 H6 Z" strokeWidth="2.6" />
          <path d="M60 18 L101 87 H19 Z" strokeWidth="1" />
          <text x="60" y="62" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8" fontWeight="700" letterSpacing="1" fontFamily={mono}>{top}</text>
          <text x="60" y="78" textAnchor="middle" className="red" stroke="none" fontSize="12" fontWeight="700" fontFamily={mono}>{date}</text>
        </g>
      ) : null}
      {kind === "arrive" ? (
        <g fill="none" stroke="currentColor">
          <rect x="6" y="8" width="108" height="84" rx="12" strokeWidth="2.6" />
          <path d="M6 32 H114 M6 70 H114" strokeWidth="1.1" />
          <text x="60" y="25" textAnchor="middle" fill="currentColor" stroke="none" fontSize="9" fontWeight="700" letterSpacing="1.8" fontFamily={mono}>{top}</text>
          <text x="60" y="58" textAnchor="middle" className="red" stroke="none" fontSize="18" fontWeight="700" letterSpacing="2" fontFamily={mono}>{date}</text>
          <text x="60" y="84" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8" letterSpacing="1.6" fontFamily={mono}>{sub || "CLEARED"}</text>
        </g>
      ) : null}
    </svg>
  )
}

/** Stamp box in scene units: left/top/width in % of the card, a turn in degrees. */
const st = (l: number, t: number, w: number, r: number): CSSProperties => ({ left: l + "%", top: t + "%", width: w + "%", height: "auto", transform: "rotate(" + r + "deg)" })

function Arrow({ back }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {back ? <path d="M13 8H3M7 4 3 8l4 4" /> : <path d="M3 8h10M9 4l4 4-4 4" />}
    </svg>
  )
}

function Glyph({ kind }: { kind: "video" | "pen" | "doc" | "dots" }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {kind === "video" ? <path d="M2 4.5h8v7H2zM10 7l4-2v6l-4-2" /> : null}
      {kind === "pen" ? <path d="M3 13l1-3.5 6.5-6.5 2.5 2.5L6.5 12zM9 4.5 11.5 7" /> : null}
      {kind === "doc" ? <path d="M2.5 4h4l1.5 1.5h5.5v7.5h-11z" /> : null}
      {kind === "dots" ? <path d="M4 4h3v3H4zM9 4h3v3H9zM4 9h3v3H4zM9 9h3v3H9z" /> : null}
    </svg>
  )
}

/** A shaded red portfolio case and a small tote: the files tile's object. */
function CaseObject() {
  return (
    <svg className="wo-obj" viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="wo-case" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff4a3d" />
          <stop offset="1" stopColor="#c8160d" />
        </linearGradient>
      </defs>
      <path d="M6 26 q0-6 6-6 h4 q5 0 5 6 v14 q0 2-2 2 H8 q-2 0-2-2 Z" fill="#e9a9a2" />
      <path d="M10 20 q2-5 5 0" fill="none" stroke="#b7726b" strokeWidth="1.6" />
      <path d="M24 14 q0-3 3-3 h8 q3 0 3 3" fill="none" stroke="#9e140c" strokeWidth="2.2" />
      <rect x="18" y="14" width="26" height="30" rx="4" fill="url(#wo-case)" />
      <rect x="20" y="16" width="4" height="26" rx="2" fill="#fff" opacity=".22" />
      <path d="M18 27 H44" stroke="#9e140c" strokeWidth="1.2" opacity=".6" />
    </svg>
  )
}

/** A navy contract booklet with a gold seal: the contracts tile's object. */
function BookletObject() {
  return (
    <svg className="wo-obj" viewBox="0 0 48 48" aria-hidden="true">
      <rect x="11" y="5" width="27" height="38" rx="3" fill="#1d2b5e" />
      <rect x="11" y="5" width="4" height="38" rx="2" fill="#13204a" />
      <circle cx="26.5" cy="21" r="6.5" fill="none" stroke="#d8b25a" strokeWidth="1.6" />
      <path d="M23 21 l2.5 2.5 L30 18.5" fill="none" stroke="#d8b25a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19 33 H34 M21 37 H32" stroke="#d8b25a" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

/** The four scenes, in strip order. Coordinates are % of the scene square. */
function Scenes() {
  return [
    // 0 brief: three project tickets fanned out, inked with stamps
    <>
      <Card x={9} y={6} w={50} h={52} r={18} z={10} cls="wo-orange wo-c">
        <span className="wo-date">Jun 07 - Jun 28</span>
        <Chip lines={["Launch a", "landing page"]} />
        <Pin>Client 1 · remote</Pin>
        <Stamp kind="port" top="KEDHAR STUDIO" date="07 JUN 26" style={st(2, 62, 50, -8)} />
        <Stamp kind="ring" top="PROJECT 01 · KICKOFF ·" date="0706" style={st(52, 58, 44, 16)} />
      </Card>
      <Card x={-4} y={42} w={28} h={38} r={62} z={14} cls="wo-lilac wo-c">
        <span className="wo-date">Sep 02 - Sep 30</span>
        <Chip lines={["with", "Client 3"]} cr={0} />
      </Card>
      <Card x={45} y={40} w={46} h={48} r={8} z={18} cls="wo-peach wo-c">
        <span className="wo-date">Jul 12 - Aug 02</span>
        <Chip lines={["Brand system", "refresh"]} />
        <Pin>Client 2 · studio</Pin>
        <Stamp kind="oval" top="CLIENT 2" date="12.07.26" style={st(-6, 64, 50, -12)} />
        <Stamp kind="ring" top="APPROVED · ON BRIEF ·" date="0208" style={st(54, 60, 40, -20)} />
      </Card>
    </>,
    // 1 files: a spring ticket, a kickoff ticket, and two frosted tiles in front
    <>
      <Card x={-7} y={12} w={42} h={66} r={-8} z={6} cls="wo-yellow wo-c">
        <span className="wo-date">Mar 03 - Apr 18</span>
        <Chip lines={["Spring launch"]} cr={-3} />
        <Pin>Client 3 and 2 more</Pin>
        <Stamp kind="arrive" top="SPRING DROP" date="03 03 26" style={st(-4, 54, 56, 14)} />
        <Stamp kind="tri" top="SHIPPED" date="18.04" style={st(50, 66, 42, -10)} />
      </Card>
      <Card x={30} y={21} w={44} h={72} r={-3} z={12} cls="wo-pale">
        <Stamp kind="port" top="DESK 02" date="03.10.26" sub="BOARDING" style={st(30, -4, 64, 6)} />
        <span style={{ height: "calc(var(--s) * .13)", flex: "none" }} />
        <Chip lines={["Project 02"]} cr={-3} />
        <span className="wo-ev">
          <span className="wo-caps">03 October · 10:00 am</span>
          <span className="wo-ev-t">Kickoff call</span>
          <span className="wo-tags">
            <span className="wo-via">
              <Glyph kind="video" /> Video
            </span>
            <span className="wo-pill">45min</span>
          </span>
        </span>
        <span className="wo-ev">
          <span className="wo-caps">03 October · 2:30 pm</span>
          <span className="wo-ev-t">Brief → Prototype</span>
          <span className="wo-tags">
            <span className="wo-via">
              <Glyph kind="pen" /> Design
            </span>
            <span className="wo-pill">2h 30min</span>
          </span>
        </span>
      </Card>
      <Card x={64} y={17} w={32} h={31} r={0} z={22} cls="wo-glass wo-tile" front>
        <span className="wo-tile-h">Assets</span>
        <span className="wo-tile-b">
          <span className="wo-num">
            <span className="wo-big">12</span>
            <span className="wo-unit">files</span>
          </span>
          <CaseObject />
        </span>
      </Card>
      <Card x={63} y={52} w={33} h={31} r={0} z={28} cls="wo-glass wo-tile" front>
        <span className="wo-tile-h">Contracts</span>
        <span className="wo-tile-b">
          <BookletObject />
          <span className="wo-num" style={{ alignItems: "flex-end" }}>
            <span className="wo-big">4</span>
            <span className="wo-unit">signed</span>
          </span>
        </span>
      </Card>
    </>,
    // 2 budget: the project card again, a line-item slip and the running total
    <>
      <Card x={-9} y={6} w={52} h={58} r={-6} z={6} cls="wo-orange wo-c">
        <span className="wo-date">Jun 07 - Jun 28</span>
        <Chip lines={["Launch a", "landing page"]} cr={-9} />
        <Pin>Client 1 · remote</Pin>
        <Stamp kind="arrive" top="BUDGET SET" date="09 06 26" sub="SIGNED" style={st(-6, 60, 54, -14)} />
      </Card>
      <Card x={8} y={44} w={35} h={54} r={-4} z={18} cls="wo-paper" front>
        <span className="wo-amt">
          <span className="wo-caps">Research and audit</span>
          <b>$540</b>
          <small>$270 already paid</small>
        </span>
        <span className="wo-amt">
          <span className="wo-caps">Design sprints</span>
          <b>$1,320</b>
          <small>3 sprints of 2 weeks</small>
        </span>
        <span className="wo-amt">
          <span className="wo-caps">Icons and type</span>
          <b>$120</b>
        </span>
      </Card>
      <Card x={46} y={22} w={52} h={50} r={2} z={26} cls="wo-glass wo-total" front>
        <Stamp kind="port" top="LEDGER" date="28 JUN 26" sub="PAID 50%" style={st(52, -14, 52, 14)} />
        <span style={{ height: "calc(var(--s) * .1)", flex: "none" }} />
        <Chip lines={["$1,980"]} />
        <span className="wo-cost">the project will cost</span>
        <span className="wo-note">From the brief you shared</span>
        <span className="wo-cols">
          <span>
            <b>
              1,860<sup>$</sup>
            </b>
            <small>
              Studio
              <br />
              time
            </small>
          </span>
          <span style={{ alignItems: "flex-end", textAlign: "right" }}>
            <b>
              120<sup>$</sup>
            </b>
            <small>
              Fonts and
              <br />
              icons
            </small>
          </span>
        </span>
        <svg className="wo-chev" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
          <path d="M3 4.5 6 7.5 9 4.5" />
        </svg>
      </Card>
    </>,
    // 3 plan: the launch-day timeline, two frosted nudges and a pass
    <>
      <Card x={-3} y={4} w={62} h={92} r={-3} z={6} cls="wo-pale wo-soft wo-plan">
        <span className="wo-day">november 14 th</span>
        <Chip lines={["Launch day"]} />
        <span className="wo-item">
          <span className="wo-time">10:00</span>
          <i />
          <span className="wo-ev-t">Design review</span>
          <span className="wo-tags">
            <span className="wo-via">
              <Glyph kind="video" /> Call
            </span>
            <span className="wo-pill">30-40 min</span>
          </span>
          <span className="wo-tags">
            <span className="wo-outline">
              <Glyph kind="dots" /> Notes
            </span>
          </span>
        </span>
        <span className="wo-item">
          <span className="wo-time">14:00</span>
          <i />
          <span className="wo-ev-t">Handover / sign-off</span>
          <span className="wo-tags">
            <span className="wo-via">
              <Glyph kind="doc" /> Files
            </span>
            <span className="wo-pill">20 min</span>
          </span>
          <span className="wo-tags">
            <span className="wo-outline is-dark">
              <Glyph kind="doc" /> Folder
            </span>
            <span className="wo-outline">
              <Glyph kind="dots" /> Notes
            </span>
          </span>
        </span>
      </Card>
      <Card x={52} y={9} w={47} h={22} r={0} z={22} cls="wo-glass wo-notif" front>
        <span className="wo-app">
          <span className="wo-icon">K</span>
          <span className="wo-caps">Kedhareswer</span>
        </span>
        <strong>Review in 15 minutes</strong>
        <span className="wo-sub">Call link is ready</span>
      </Card>
      <Card x={52} y={34} w={47} h={22} r={0} z={26} cls="wo-glass wo-notif" front>
        <span className="wo-app">
          <span className="wo-icon">K</span>
          <span className="wo-caps">Kedhareswer</span>
        </span>
        <strong>Handover is open</strong>
        <span className="wo-sub">Project 01 | Build 2</span>
      </Card>
      <Card x={63} y={60} w={29} h={34} r={4} z={32} cls="wo-paper" front>
        <svg className="wo-qr" viewBox="-1 -1 23 23" aria-hidden="true">
          <path d={QR} fill="#18171b" fillRule="evenodd" />
        </svg>
        <span className="wo-caps wo-qrcap">Launch pass</span>
      </Card>
    </>,
  ]
}

export default function WaypointOnboarding({
  steps = DEFAULT_STEPS,
  brand = "Kedhareswer",
  finishHref = "mailto:" + EMAIL + "?subject=New%20project",
  height = "min(100svh, 860px)",
  className,
  style,
}: WaypointOnboardingProps) {
  const count = steps.length
  const [step, setStep] = useState(0)
  const [inView, setInView] = useState(false)
  const [dragging, setDragging] = useState(false)
  const root = useRef(null as HTMLElement | null)
  const stage = useRef(null as HTMLDivElement | null)
  const probe = useRef(null as HTMLDivElement | null)
  const nextBtn = useRef(null as HTMLButtonElement | null)
  const finish = useRef(null as HTMLAnchorElement | null)
  const sceneEls = useRef([] as (HTMLDivElement | null)[])
  const segEls = useRef([] as (HTMLSpanElement | null)[])
  const sim = useRef({ p: 0.45, v: 0, q: 0.6, w: 0, t: 0, mx: 0, my: 0, tx: 0, ty: 0, raf: 0, last: 0, reduce: false })
  const drag = useRef({ id: -1, x0: 0, y0: 0, p0: 0, start: 0, live: false, hist: [] as [number, number][] })

  const apply = () => {
    const s = sim.current
    sceneEls.current.forEach((el, i) => {
      if (!el) return
      el.style.setProperty("--o", (i - s.p).toFixed(4))
      el.style.setProperty("--a", Math.abs(i - s.p).toFixed(4))
      el.style.setProperty("--o2", (i - s.q).toFixed(4))
      el.style.setProperty("--a2", Math.abs(i - s.q).toFixed(4))
      // the scene nearest the centre always stacks on top of its neighbours
      el.style.zIndex = String(40 - Math.round(Math.abs(i - s.p) * 10))
    })
    segEls.current.forEach((el, i) => {
      if (el) el.style.setProperty("--f", Math.max(0, Math.min(1, s.p - i + 1)).toFixed(3))
    })
    const st = stage.current
    if (st) {
      st.style.setProperty("--mx", s.mx.toFixed(3))
      st.style.setProperty("--my", s.my.toFixed(3))
    }
  }

  const frame = (now: number) => {
    const s = sim.current
    const dt = Math.min(0.05, Math.max(0, (now - s.last) / 1000))
    s.last = now
    if (!drag.current.live) [s.p, s.v] = springStep(s.p, s.v, s.t, OMEGA, dt)
    ;[s.q, s.w] = springStep(s.q, s.w, s.p, FRONT_OMEGA, dt)
    const e = 1 - Math.exp(-dt / 0.35)
    s.mx += (s.tx - s.mx) * e
    s.my += (s.ty - s.my) * e
    apply()
    const settled =
      !drag.current.live &&
      Math.abs(s.p - s.t) < 0.0004 &&
      Math.abs(s.v) < 0.002 &&
      Math.abs(s.q - s.p) < 0.0004 &&
      Math.abs(s.w) < 0.002 &&
      Math.abs(s.tx - s.mx) < 0.002 &&
      Math.abs(s.ty - s.my) < 0.002
    if (settled) {
      s.p = s.q = s.t
      s.v = s.w = 0
      s.mx = s.tx
      s.my = s.ty
      apply()
      s.raf = 0
      return
    }
    s.raf = requestAnimationFrame(frame)
  }

  const kick = () => {
    const s = sim.current
    if (s.reduce) {
      s.p = s.q = s.t
      s.v = s.w = 0
      apply()
      return
    }
    if (!s.raf) {
      s.last = performance.now()
      s.raf = requestAnimationFrame(frame)
    }
  }

  const goTo = (i: number) => {
    const n = Math.max(0, Math.min(count - 1, i))
    sim.current.t = n
    setStep(n)
    kick()
  }

  useEffect(() => {
    const s = sim.current
    s.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    apply()
    const el = root.current
    const start = () => {
      setInView(true)
      kick()
    }
    if (!el || typeof IntersectionObserver === "undefined" || s.reduce) {
      start()
      return () => cancelAnimationFrame(s.raf)
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          io.disconnect()
          start()
        }
      },
      { threshold: 0.25 }
    )
    io.observe(el)
    return () => {
      io.disconnect()
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // keep keyboard focus on the main control when it swaps between button and link
  useEffect(() => {
    const a = document.activeElement
    if (step === count - 1 && a === nextBtn.current) finish.current?.focus({ preventScroll: true })
    if (step < count - 1 && a === finish.current) nextBtn.current?.focus({ preventScroll: true })
  }, [step, count])

  const onKey = (e: RKeyboardEvent) => {
    const tag = (e.target as HTMLElement).tagName
    if (tag === "INPUT" || tag === "TEXTAREA") return
    let n = -1
    if (e.key === "ArrowRight") n = step + 1
    else if (e.key === "ArrowLeft") n = step - 1
    else if (e.key === "Home") n = 0
    else if (e.key === "End") n = count - 1
    else return
    e.preventDefault()
    goTo(n)
  }

  const spacing = () => probe.current?.offsetWidth || 300

  const onDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return
    const d = drag.current
    d.id = e.pointerId
    d.x0 = e.clientX
    d.y0 = e.clientY
    d.p0 = sim.current.p
    d.start = step
    d.live = false
    d.hist = [[performance.now(), sim.current.p]]
  }

  const onMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    const s = sim.current
    if (d.id === e.pointerId) {
      const dx = e.clientX - d.x0
      const dy = e.clientY - d.y0
      if (!d.live) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) {
          if (Math.abs(dy) > 10) d.id = -1
          return
        }
        d.live = true
        setDragging(true)
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          /* synthetic pointers cannot be captured */
        }
      }
      s.p = rubber(d.p0 - dx / spacing(), count)
      s.v = 0
      const now = performance.now()
      d.hist.push([now, s.p])
      while (d.hist.length > 2 && now - d.hist[0][0] > 120) d.hist.shift()
      kick()
      return
    }
    // pointer depth: only a real mouse, and only when nothing is being dragged
    if (e.pointerType !== "mouse" || s.reduce) return
    const r = e.currentTarget.getBoundingClientRect()
    s.tx = ((e.clientX - r.left) / r.width - 0.5) * 2
    s.ty = ((e.clientY - r.top) / r.height - 0.5) * 2
    kick()
  }

  const onUp = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (d.id !== e.pointerId) return
    d.id = -1
    if (!d.live) return
    d.live = false
    setDragging(false)
    const s = sim.current
    const h = d.hist
    const a = h[0]
    const b = h[h.length - 1]
    const vel = b[0] > a[0] ? ((b[1] - a[1]) / (b[0] - a[0])) * 1000 : 0
    s.v = Math.max(-6, Math.min(6, vel))
    goTo(snapTarget(d.start, s.p, vel, count))
  }

  const onLeave = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return
    sim.current.tx = 0
    sim.current.ty = 0
    kick()
  }

  const last = step === count - 1
  const cur = steps[step]
  const scenes = Scenes()

  return (
    <section
      ref={root}
      className={["wo-root", inView ? "is-in" : "", className || ""].filter(Boolean).join(" ")}
      style={
        {
          height,
          "--color-background": "#f8f0ee",
          "--color-foreground": "#18171b",
          "--color-muted-foreground": "#77706f",
          "--color-border": "rgba(24,23,27,.16)",
          "--color-primary": "#18171b",
          background: "var(--color-background)",
          color: "var(--color-foreground)",
          ...style,
        } as CSSProperties
      }
      aria-roledescription="onboarding"
      aria-label={brand + " onboarding"}
      onKeyDown={onKey}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&display=swap" />
      <style>{CSS}</style>

      <div className="wo-frame">
        <div className="wo-head">
          <span className="wo-dot" />
          <span>{brand}</span>
          <span className="wo-rule" />
          <span className="wo-count" aria-hidden="true">
            {String(step + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </span>
        </div>

        <div className="wo-copy">
          <div className="wo-stack" aria-hidden="true">
            {steps.map((s, i) => (
              <h2 key={i} className={"wo-t wo-h " + copyState(i, step)}>
                {s.title}
              </h2>
            ))}
          </div>
          <div className="wo-stack" aria-hidden="true">
            {steps.map((s, i) => (
              <p key={i} className={"wo-t wo-b " + copyState(i, step)}>
                {s.body}
              </p>
            ))}
          </div>
          <div className="wo-sr" aria-live="polite">
            <h2>
              Step {step + 1} of {count}: {cur.title}
            </h2>
            <p>{cur.body}</p>
          </div>
        </div>

        <div
          ref={stage}
          className={"wo-stage" + (dragging ? " is-drag" : "")}
          tabIndex={0}
          role="group"
          aria-label={"Preview of step " + (step + 1) + ". Drag, swipe or use the arrow keys to move between steps."}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={onLeave}
        >
          <div ref={probe} className="wo-probe" />
          {scenes.slice(0, count).map((sc, i) => (
            <div key={i} ref={(el) => (sceneEls.current[i] = el)} className="wo-scene" data-i={i} aria-hidden="true">
              {sc}
            </div>
          ))}
        </div>

        <div className="wo-foot">
          <ol className="wo-rail">
            {steps.map((s, i) => (
              <li key={i}>
                <button type="button" className="wo-seg" aria-current={i === step ? "step" : undefined} onClick={() => goTo(i)}>
                  <span>
                    <span ref={(el) => (segEls.current[i] = el)} />
                  </span>
                  <span>{s.rail}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="wo-ctas">
            <button type="button" className="wo-back" onClick={() => goTo(step - 1)} disabled={step === 0} aria-label="Previous step">
              <Arrow back />
            </button>
            <div className="wo-go">
              {/* The pill is always the button; on the last step a link with the same box sits on top of it. */}
              <button
                ref={nextBtn}
                type="button"
                className={"wo-btn wo-main" + (last ? " is-off" : "")}
                onClick={() => goTo(step + 1)}
                tabIndex={last ? -1 : 0}
                aria-hidden={last ? true : undefined}
              >
                {steps.slice(0, count - 1).map((s, i) => (
                  <span key={i} className={"wo-t " + copyState(i, step)} aria-hidden={i === step ? undefined : true}>
                    {s.cta}
                  </span>
                ))}
              </button>
              <a
                ref={finish}
                className={"wo-btn wo-link" + (last ? "" : " is-off")}
                href={finishHref}
                tabIndex={last ? 0 : -1}
                aria-hidden={last ? undefined : true}
              >
                <span className={"wo-t " + (last ? "is-on" : "is-next")}>
                  {steps[count - 1].cta} <Arrow />
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
