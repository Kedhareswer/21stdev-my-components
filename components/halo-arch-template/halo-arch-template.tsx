"use client"

import * as React from "react"
import * as THREE from "three"

/**
 * Halo Arch Template
 *
 * A one-page portfolio for Kedhareswer that opens with the Halo Arch intro as
 * its preloader. While a loading count rolls in, the work flies up card by
 * card into an arch; a sunset sky fades in, the arch opens out into a wide arc
 * and the page frames itself around it. The wordmark that loaded the page
 * shrinks into the nav and stays there for the whole page, so the preloader,
 * the hero and the page are one continuous move.
 *
 * Below the hero every section is built from the same cards and the same sky:
 * a work list whose card follows the row you point at, a statement that fills
 * in as you scroll, a process arc you drag, a fan of client notes you deal,
 * and a sunset footer with one email pill and the full name.
 *
 * One file, `react` + `three`. Pictures load from `imageBase`.
 */

const IMAGE_BASE = "https://kedhar-components.pages.dev/halo-arch-hero/"

export type HaloArchTemplateProps = {
  /** Definite height of the template; the page scrolls inside it. */
  height?: string
  /** Short wordmark shown big while loading, then in the nav. */
  name?: string
  /** Written in after the short name once it reaches the nav. */
  nameSuffix?: string
  /** Target of the contact form's success message and the menu. */
  email?: string
  /** Folder holding card-01.webp … card-40.webp and sky.webp. */
  imageBase?: string
  className?: string
}

// #region timeline
// Seconds from the moment the pictures are ready (same clock as halo-arch-hero).
export const T = {
  markIn: [0.15, 0.65],
  count: [0, 1.15],
  build: [0, 1.75],
  fly: 0.5,
  sky: [2.08, 2.38],
  countOut: [2.2, 2.5],
  open: [2.2, 3.2],
  shrink: [2.3, 2.9],
  suffix: [3.0, 3.3],
  frame: [3.2, 3.6],
  links: [3.25, 3.5],
  line1: [3.2, 3.55],
  line2: [3.38, 3.73],
  stats: [3.6, 4.6],
  underline: [3.7, 4.2],
  end: 4.8,
}

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
export const span = (t: number, ab: number[]) => clamp01((t - ab[0]) / (ab[1] - ab[0]))
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
export const easeOut3 = (x: number) => 1 - Math.pow(1 - x, 3)
export const easeInOut3 = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const TAU = Math.PI * 2

export function cardAngle(k: number, n: number) {
  return Math.PI / 2 + (TAU * k) / n
}

const UPPER = 0.55
export function flightStart(k: number, n: number) {
  const a = cardAngle(k, n)
  const d = Math.abs(Math.atan2(Math.cos(a), Math.sin(a))) / Math.PI
  const last = T.build[1] - T.fly
  if (d <= UPPER) return T.build[0] + Math.pow(d / UPPER, 0.85) * (last - T.build[0])
  return last + ((d - UPPER) / (1 - UPPER)) * (T.open[0] - T.fly - last)
}

export function flight(t: number, k: number, n: number) {
  return clamp01((t - flightStart(k, n)) / T.fly)
}

export function countAt(t: number) {
  return 100 * easeOut3(span(t, T.count))
}

export function odometer(c: number, place: number) {
  const unit = Math.pow(10, place)
  const whole = Math.floor(c / unit)
  const carry = Math.max(0, (c % unit) - (unit - 1))
  const v = (whole % 10) + carry
  return c >= 100 && place === 2 ? 1 : v
}

const SPIN_FROM = 1.1
const SPIN_RAMP = [T.open[0], T.open[1] + 0.3]
export function spinSpeed(t: number, slot: number) {
  if (t <= SPIN_FROM) return 0
  const start = easeOut3(clamp01((t - SPIN_FROM) / 0.8))
  return start * lerp(0.035, slot / 2.6, easeInOut3(span(t, SPIN_RAMP)))
}
export function spinAt(t: number, slot: number) {
  const end = Math.min(t, SPIN_RAMP[1])
  let a = 0
  if (end > SPIN_FROM) {
    const steps = 48
    const h = (end - SPIN_FROM) / steps
    let acc = spinSpeed(SPIN_FROM, slot) + spinSpeed(end, slot)
    for (let i = 1; i < steps; i++) acc += spinSpeed(SPIN_FROM + i * h, slot) * (i % 2 ? 4 : 2)
    a = (acc * h) / 3
  }
  if (t > SPIN_RAMP[1]) a += (slot / 2.6) * (t - SPIN_RAMP[1])
  return a
}

export type Pose = { cy: number; r: number; tilt: number; lean: number; card: number }
export function poseAt(t: number, arch: Pose, open: Pose): Pose {
  const k = easeInOut3(span(t, T.open))
  return {
    cy: lerp(arch.cy, open.cy, k),
    r: lerp(arch.r, open.r, k),
    tilt: lerp(arch.tilt, open.tilt, k),
    lean: lerp(arch.lean, open.lean, k),
    card: lerp(arch.card, open.card, k),
  }
}
// #endregion

// #region hat-logic
/* Pure helpers for the sections below the hero. Lifted out and run by tests. */
export function clamp(v: number, a: number, b: number): number {
  return v < a ? a : v > b ? b : v
}
/** Frame-rate independent approach of a towards b. */
export function damp(a: number, b: number, lambda: number, dt: number): number {
  return b + (a - b) * Math.exp(-lambda * dt)
}
/** 0..1 fill of the statement: starts as its top enters the lower screen, full once it is centred. */
export function fillProgress(top: number, h: number, vh: number): number {
  return clamp((vh * 0.9 - top) / (vh * 0.35 + h / 2), 0, 1)
}
/** Opacity of word i of count at fill f: 0.16 unlit, 1 lit, one word fading at a time. */
export function wordAlpha(f: number, i: number, count: number): number {
  return 0.16 + 0.84 * clamp(f * (count + 2) - i, 0, 1)
}
/** Card y in the work column: centred on the active row, kept inside the column. */
export function followY(rowTop: number, rowH: number, cardH: number, colH: number): number {
  return clamp(rowTop + rowH / 2 - cardH / 2, 0, Math.max(0, colH - cardH))
}
/** The nearest whole step after a drag, kept in range. */
export function snapStep(target: number, n: number): number {
  return clamp(Math.round(target), 0, n - 1)
}
/** Deal the deck one card forward (dir 1) or back (dir -1). */
export function deckOrder(order: number[], dir: number): number[] {
  if (order.length < 2) return order.slice()
  return dir > 0 ? order.slice(1).concat(order[0]) : [order[order.length - 1]].concat(order.slice(0, -1))
}
/** Font size that makes a line whose advance at 100px is `adv` span `avail` px. */
export function fitSize(avail: number, adv: number): number {
  return adv > 0 ? (avail / adv) * 100 : 0
}
export function isEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
}
// #endregion

// ---------------------------------------------------------------------------

const SERIF = "ui-serif,'Iowan Old Style','Palatino Linotype',Georgia,serif"
const MONO = "ui-monospace,'SF Mono','Cascadia Mono',Menlo,Consolas,monospace"
const EASE = "cubic-bezier(.2,.8,.2,1)"

const PALETTE = {
  "--color-background": "#f6f3ee",
  "--color-foreground": "#16130f",
  "--color-muted-foreground": "#6f675e",
  "--color-border": "rgba(22,19,15,.14)",
  "--color-primary": "#e2643b",
} as React.CSSProperties

const CSS = [
  ".hat-root{position:relative;width:100%;overflow:hidden;background:var(--color-background);color:var(--color-foreground);container-type:size;isolation:isolate;font-family:ui-sans-serif,system-ui,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased;--hah-g:clamp(14px,2.2cqw,28px)}",
  ".hat-root *{box-sizing:border-box}",
  ".hat-scroll{position:absolute;inset:0;overflow-x:hidden;overflow-y:auto;scrollbar-width:none;overscroll-behavior:contain}",
  ".hat-scroll::-webkit-scrollbar{display:none}",
  // ---- hero ----
  ".hah-hero{position:relative;width:100%;height:100cqh;overflow:hidden}",
  ".hah-scene{position:absolute;inset:0;z-index:0;overflow:hidden;touch-action:pan-y;cursor:default}",
  ".hah-scene[data-live]{cursor:grab}.hah-scene[data-drag]{cursor:grabbing}",
  ".hah-sky{position:absolute;inset:-2%;background-size:cover;background-position:50% 40%;opacity:0}",
  ".hah-cover{position:absolute;inset:0;background:var(--color-background)}",
  ".hah-win{position:absolute;inset:0;border-radius:0;box-shadow:0 0 0 2400px var(--color-background);pointer-events:none;opacity:.002}",
  ".hah-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;max-width:none}",
  ".hah-bar{position:absolute;left:0;right:0;bottom:0;z-index:2;height:var(--hah-bar,120px);display:flex;align-items:center;justify-content:space-between;gap:24px;padding:0 var(--hah-g)}",
  ".hah-head{margin:0;font-family:" + SERIF + ";font-weight:400;font-size:clamp(15px,1.75cqw,24px);line-height:1.22;letter-spacing:-.01em;min-width:0}",
  ".hah-line{display:block;overflow:hidden;padding-bottom:.08em;white-space:nowrap}",
  ".hah-line>span{display:block;will-change:transform}",
  ".hah-u{color:inherit;text-decoration:none;background-image:linear-gradient(currentColor,currentColor);background-repeat:no-repeat;background-position:0 100%;background-size:0 1px;padding-bottom:1px}",
  ".hah-u:focus-visible{outline:2px solid currentColor;outline-offset:3px;border-radius:2px}",
  ".hah-u sup{font-size:.55em;margin-left:.1em;opacity:0;font-family:" + MONO + "}",
  ".hah-stats{display:flex;gap:clamp(16px,3cqw,44px);flex:none}",
  ".hah-stat{text-align:right}",
  ".hah-stat b{display:block;font-weight:400;font-family:" + SERIF + ";font-size:clamp(18px,2.1cqw,30px);letter-spacing:-.02em;font-variant-numeric:tabular-nums;line-height:1}",
  ".hah-stat small{display:block;margin-top:6px;font-size:9px;letter-spacing:.16em;text-transform:uppercase;opacity:.55}",
  ".hah-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
  // ---- chrome: wordmark, count, nav (stays over the page) ----
  ".hat-chrome{position:absolute;inset:0;z-index:5;pointer-events:none}",
  ".hat-chrome a,.hat-chrome button{pointer-events:auto}",
  ".hat-navbg{position:absolute;left:0;right:0;top:0;height:var(--hah-nav,56px);background:rgba(246,243,238,.84);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border-bottom:1px solid var(--color-border);opacity:0;transition:opacity .35s ease}",
  ".hat-root[data-scrolled] .hat-navbg{opacity:1}",
  ".hah-mark{position:absolute;left:var(--hah-g);top:0;margin:0;font-family:" + SERIF + ";font-weight:400;letter-spacing:-.02em;line-height:1;white-space:nowrap}",
  ".hah-mark span{display:inline-block;overflow:hidden;vertical-align:top;padding:.04em 0 .12em}",
  ".hah-mark span i{display:inline-block;font-style:normal;will-change:transform}",
  ".hah-count{position:absolute;right:var(--hah-g);top:var(--hah-g);text-align:right;font-family:" + MONO + ";line-height:1}",
  ".hah-count small{display:block;font-size:9px;letter-spacing:.18em;text-transform:uppercase;opacity:.5;margin-top:8px}",
  ".hah-digits{display:inline-flex;align-items:flex-start;font-size:clamp(40px,8.2cqw,120px);letter-spacing:-.04em}",
  ".hah-col{display:inline-block;height:1em;overflow:hidden;position:relative}",
  ".hah-col b{display:block;font-weight:400;will-change:transform}",
  ".hah-col b i{display:block;height:1em;font-style:normal}",
  ".hah-pct{font-size:11px;margin-left:4px;opacity:.6;align-self:flex-start;padding-top:.1em}",
  ".hah-nav{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:clamp(10px,2cqw,22px);padding:0 var(--hah-g);height:var(--hah-nav,56px);font-size:12px}",
  ".hah-nav a,.hah-nav button{color:inherit;text-decoration:none;background:none;border:0;font:inherit;padding:6px 0;cursor:pointer}",
  ".hah-links{display:flex;gap:clamp(10px,2cqw,22px);margin-right:auto;margin-left:138px;transition:opacity .3s ease,transform .3s " + EASE + "}",
  ".hah-links a{opacity:.62;transition:opacity .2s}",
  ".hah-links a:hover,.hah-links a:focus-visible{opacity:1}",
  ".hah-nav a:focus-visible,.hah-nav button:focus-visible{outline:2px solid currentColor;outline-offset:3px;border-radius:2px}",
  ".hat-right{position:relative;margin-left:auto;height:34px;min-width:84px;display:flex;align-items:center;justify-content:flex-end}",
  ".hat-hello{opacity:.62;transition:opacity .3s ease,transform .3s " + EASE + "}",
  ".hat-hello:hover{opacity:1}",
  ".hat-burger{position:absolute;right:0;top:50%;width:34px;height:34px;margin-top:-17px;border-radius:50%!important;padding:0!important;display:grid;place-items:center;opacity:0;visibility:hidden;transform:scale(.9);transition:opacity .3s ease,transform .3s " + EASE + ",visibility 0s .3s}",
  ".hat-burger:hover{background:rgba(22,19,15,.06)!important}",
  ".hat-burger i{display:block;width:16px;height:1.5px;background:currentColor;border-radius:1px;position:relative;transition:transform .3s " + EASE + "}",
  ".hat-burger i:before,.hat-burger i:after{content:'';position:absolute;left:0;width:16px;height:1.5px;background:currentColor;border-radius:1px;transition:transform .3s " + EASE + "}",
  ".hat-burger i:before{top:-5px}.hat-burger i:after{top:5px}",
  ".hat-root[data-menu] .hat-burger i{background:transparent}",
  ".hat-root[data-menu] .hat-burger i:before{transform:translateY(5px) rotate(45deg)}",
  ".hat-root[data-menu] .hat-burger i:after{transform:translateY(-5px) rotate(-45deg)}",
  ".hat-root[data-scrolled] .hah-links,.hat-root[data-narrow] .hah-links{opacity:0;transform:translateY(-6px);pointer-events:none;visibility:hidden}",
  ".hat-root[data-scrolled] .hat-hello,.hat-root[data-narrow] .hat-hello{opacity:0;transform:translateY(-6px);pointer-events:none;visibility:hidden}",
  ".hat-root[data-scrolled] .hat-burger,.hat-root[data-narrow] .hat-burger{opacity:1;visibility:visible;transform:none;transition:opacity .3s ease .08s,transform .3s " + EASE + " .08s,visibility 0s}",
  ".hat-menu{position:absolute;right:var(--hah-g);top:calc(var(--hah-nav,56px) + 8px);width:min(300px,calc(100% - var(--hah-g) * 2));padding:10px 10px 12px;border-radius:18px;background:#fffdf9;border:1px solid var(--color-border);box-shadow:0 24px 50px -24px rgba(40,24,20,.35);opacity:0;visibility:hidden;transform:translateY(-8px);transition:opacity .25s ease,transform .3s " + EASE + ",visibility 0s .3s}",
  ".hat-root[data-menu] .hat-menu{opacity:1;visibility:visible;transform:none;transition:opacity .25s ease,transform .3s " + EASE + ",visibility 0s}",
  ".hat-menu a,.hat-menu button{display:flex;align-items:baseline;justify-content:space-between;width:100%;padding:9px 10px;border:0;border-radius:10px;background:none;color:inherit;text-decoration:none;font-family:" + SERIF + ";font-size:22px;letter-spacing:-.01em;cursor:pointer;text-align:left}",
  ".hat-menu a:hover,.hat-menu a:focus-visible,.hat-menu button:hover,.hat-menu button:focus-visible{background:rgba(22,19,15,.05);outline:none}",
  ".hat-menu a small{font-family:" + MONO + ";font-size:10px;color:var(--color-muted-foreground)}",
  ".hat-menu .hat-replay{font-family:" + MONO + ";font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--color-muted-foreground);margin-top:4px}",
  ".hat-skip{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);padding:8px 14px;border-radius:999px;border:1px solid var(--color-border);background:rgba(246,243,238,.7);color:inherit;font-family:" + MONO + ";font-size:10px;letter-spacing:.16em;text-transform:uppercase;cursor:pointer;transition:opacity .3s ease,visibility 0s .3s}",
  ".hat-skip[data-gone]{opacity:0;visibility:hidden;pointer-events:none}",
  ".hat-skip:focus-visible{outline:2px solid currentColor;outline-offset:3px}",
  // ---- shared section bits ----
  ".hat-sec{position:relative;padding:clamp(84px,14cqh,160px) var(--hah-g)}",
  ".hat-label{display:block;font-family:" + MONO + ";font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--color-muted-foreground);line-height:1.4}",
  ".hat-rise{opacity:0;transform:translateY(22px);transition:opacity .7s ease,transform .9s " + EASE + ";transition-delay:var(--d,0s)}",
  ".hat-rise[data-in]{opacity:1;transform:none}",
  ".hat-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
  // ---- work ----
  ".hat-work-head{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding-bottom:18px}",
  ".hat-work-grid{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:clamp(24px,4cqw,72px);align-items:stretch}",
  ".hat-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--color-border)}",
  ".hat-row{display:grid;grid-template-columns:3em minmax(0,1fr) auto;align-items:center;gap:16px;width:100%;padding:clamp(16px,2.6cqh,28px) 0;border:0;border-bottom:1px solid var(--color-border);background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}",
  ".hat-row:focus-visible{outline:2px solid currentColor;outline-offset:4px;border-radius:4px}",
  ".hat-row-i{font-family:" + MONO + ";font-size:11px;color:var(--color-muted-foreground);letter-spacing:.08em}",
  ".hat-row-t{font-family:" + SERIF + ";font-size:clamp(34px,5.4cqw,80px);line-height:1;letter-spacing:-.035em;white-space:nowrap;opacity:.28;transition:opacity .45s ease,transform .7s " + EASE + "}",
  ".hat-row-t sup{font-family:" + MONO + ";font-size:.2em;letter-spacing:0;margin-left:.4em;vertical-align:.9em;opacity:0;transition:opacity .4s ease}",
  ".hat-row[data-on] .hat-row-t{opacity:1;transform:translateX(14px)}",
  ".hat-row[data-on] .hat-row-t sup{opacity:.7}",
  ".hat-row-m{text-align:right;font-size:13px;line-height:1.4;color:var(--color-muted-foreground);white-space:nowrap}",
  ".hat-row-m b{display:block;color:var(--color-foreground);font-weight:500}",
  ".hat-stage{position:relative;min-height:100%}",
  ".hat-card{position:absolute;right:0;top:0;width:min(100%,clamp(220px,24cqw,360px));aspect-ratio:3/4;border-radius:20px;overflow:hidden;background:#1d1b1a;box-shadow:0 40px 70px -36px rgba(48,26,60,.55),0 8px 18px -10px rgba(48,26,60,.3);will-change:transform}",
  ".hat-card img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;display:block;clip-path:inset(100% 0 0 0);transition:clip-path .85s cubic-bezier(.65,0,.35,1),transform 1.1s " + EASE + ";transform:scale(1.06)}",
  ".hat-card img[data-st=on]{clip-path:inset(0 0 0 0);transform:none;z-index:2}",
  ".hat-card img[data-st=prev]{clip-path:inset(0 0 0 0);transform:none;z-index:1;transition:none}",
  ".hat-card img[data-st=off]{transition:none;z-index:0}",
  // ---- about ----
  ".hat-about{text-align:center}",
  ".hat-state{font-family:" + SERIF + ";font-weight:400;font-size:clamp(28px,4.3cqw,66px);line-height:1.14;letter-spacing:-.025em;max-width:17.5em;margin:26px auto 0}",
  ".hat-w{opacity:.16}",
  ".hat-pic{display:inline-block;width:1.8em;height:.92em;border-radius:.46em;vertical-align:-.08em;margin:0;background-size:cover;background-position:50% 50%;background-color:#1d1b1a;opacity:.16}",
  // ---- process ----
  ".hat-proc{padding-top:calc(var(--hah-nav,56px) + 16px)}",
  ".hat-panel{position:relative;height:clamp(460px,88cqh,780px);border-radius:20px;overflow:hidden;background-color:#a9a0d8;background-size:cover;background-position:50% 45%;touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none}",
  ".hat-panel[data-drag]{cursor:grabbing}",
  ".hat-panel-top{position:absolute;left:22px;right:22px;top:18px;display:flex;justify-content:space-between;align-items:baseline;gap:12px;z-index:3;color:#1c1530}",
  ".hat-panel-top .hat-label{color:inherit;opacity:.78}",
  ".hat-pcard{position:absolute;left:0;top:0;border-radius:14px;overflow:hidden;background:#1d1b1a;box-shadow:0 22px 40px -20px rgba(40,18,60,.6);will-change:transform,opacity;z-index:1;cursor:pointer}",
  ".hat-pcard img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;display:block;pointer-events:none}",
  ".hat-chip{position:absolute;left:50%;bottom:clamp(18px,5cqh,48px);transform:translateX(-50%);width:min(580px,calc(100% - 32px));display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:14px;padding:16px;border-radius:20px;background:rgba(250,246,240,.76);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);z-index:3;cursor:default}",
  ".hat-chip-body{text-align:center;transition:opacity .2s ease,transform .3s " + EASE + "}",
  ".hat-chip-body[data-out]{opacity:0;transform:translateY(-8px)}",
  ".hat-step-n{font-family:" + MONO + ";font-size:10px;letter-spacing:.16em;color:var(--color-muted-foreground)}",
  ".hat-step-t{display:block;margin:4px 0 6px;font-family:" + SERIF + ";font-weight:400;font-size:clamp(28px,3.4cqw,46px);line-height:1;letter-spacing:-.03em}",
  ".hat-step-d{margin:0 auto;max-width:34ch;font-size:14px;line-height:1.45;color:#3d362f;min-height:2.9em}",
  ".hat-arrow{width:40px;height:40px;border-radius:50%;border:1px solid var(--color-border);background:#fffdf9;color:inherit;display:grid;place-items:center;cursor:pointer;font-size:16px;line-height:1;transition:background .2s ease,transform .3s " + EASE + "}",
  ".hat-arrow:hover{background:#fff;transform:translateY(-1px)}",
  ".hat-arrow:disabled{opacity:.35;cursor:default;transform:none}",
  ".hat-arrow:focus-visible{outline:2px solid currentColor;outline-offset:3px}",
  // ---- words ----
  ".hat-words{overflow:hidden}",
  ".hat-words:before{content:'';position:absolute;left:50%;top:50%;width:min(1100px,120%);height:80%;transform:translate(-30%,-50%);background:radial-gradient(closest-side,rgba(242,148,104,.22),rgba(140,120,220,.12) 55%,transparent);pointer-events:none}",
  ".hat-words-grid{position:relative;display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:clamp(24px,5cqw,80px);align-items:center}",
  ".hat-words-h{margin:14px 0 0;font-family:" + SERIF + ";font-weight:400;font-size:clamp(30px,3.8cqw,56px);line-height:1.06;letter-spacing:-.03em}",
  ".hat-words-h em{font-style:italic;color:var(--color-primary)}",
  ".hat-deal{display:flex;align-items:center;gap:14px;margin-top:28px}",
  ".hat-deal span{font-family:" + MONO + ";font-size:11px;letter-spacing:.12em;color:var(--color-muted-foreground);min-width:4.5em;text-align:center;font-variant-numeric:tabular-nums}",
  ".hat-deck{position:relative;height:clamp(340px,52cqh,420px)}",
  ".hat-note{position:absolute;left:calc(50% - min(220px,46%));top:0;width:min(440px,92%);height:clamp(300px,46cqh,360px);padding:clamp(20px,2.4cqw,30px);border-radius:22px;background:#fffdf9;border:1px solid var(--color-border);box-shadow:0 30px 60px -34px rgba(60,30,30,.4);display:flex;flex-direction:column;transform-origin:50% 150%;transition:transform .75s " + EASE + ",opacity .5s ease;touch-action:pan-y;user-select:none;-webkit-user-select:none}",
  ".hat-note[data-front]{cursor:grab}",
  // only the front note shows its words; the cards behind are blank paper
  ".hat-note>*{transition:opacity .35s ease .25s}",
  ".hat-note:not([data-front])>*{opacity:0;transition:opacity .2s ease}",
  ".hat-note q{display:block;quotes:none;font-family:" + SERIF + ";font-size:clamp(18px,1.75cqw,24px);line-height:1.32;letter-spacing:-.01em;flex:1}",
  ".hat-note q:before{content:'\\201C';display:block;font-size:2.4em;line-height:.6;height:.42em;color:var(--color-primary)}",
  ".hat-who{display:flex;align-items:center;gap:12px;margin-top:16px;font-size:13px;line-height:1.35}",
  ".hat-who b{display:block;font-weight:600}",
  ".hat-who span{color:var(--color-muted-foreground)}",
  ".hat-ava{flex:none;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-family:" + MONO + ";font-size:11px;color:#fff;background:linear-gradient(135deg,#f08a5d,#7b62d6)}",
  // ---- contact + footer ----
  ".hat-contact{position:relative;padding:clamp(96px,16cqh,180px) var(--hah-g) clamp(56px,8cqh,90px);overflow:hidden;text-align:center}",
  ".hat-sky2{position:absolute;inset:0;background-size:cover;background-position:50% 78%;-webkit-mask-image:linear-gradient(to bottom,transparent 0%,rgba(0,0,0,.55) 38%,#000 70%);mask-image:linear-gradient(to bottom,transparent 0%,rgba(0,0,0,.55) 38%,#000 70%);pointer-events:none}",
  ".hat-glow{position:absolute;left:50%;bottom:-20%;width:120%;height:70%;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(255,196,140,.55),transparent);pointer-events:none}",
  ".hat-c-in{position:relative}",
  ".hat-c-h{margin:16px 0 0;font-family:" + SERIF + ";font-weight:400;font-size:clamp(36px,6cqw,96px);line-height:1.02;letter-spacing:-.035em}",
  ".hat-c-h span{display:block;color:#4f3fb8}",
  ".hat-form{display:flex;align-items:center;gap:8px;width:min(480px,100%);height:58px;margin:clamp(28px,5cqh,44px) auto 0;padding:6px 6px 6px 22px;border-radius:999px;background:rgba(255,253,249,.92);border:1px solid var(--color-border);box-shadow:0 18px 40px -26px rgba(60,30,40,.45);text-align:left}",
  ".hat-form input{flex:1;min-width:0;height:100%;border:0;background:none;color:inherit;font:inherit;font-size:15px;outline:none}",
  ".hat-form input::placeholder{color:var(--color-muted-foreground)}",
  ".hat-form:focus-within{border-color:rgba(22,19,15,.4)}",
  ".hat-send{flex:none;height:100%;display:flex;align-items:center;gap:10px;padding:0 8px 0 18px;border:0;border-radius:999px;background:var(--color-foreground);color:var(--color-background);font:inherit;font-size:14px;font-weight:500;cursor:pointer}",
  ".hat-send i{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-style:normal;background:rgba(255,255,255,.14);transition:background .25s ease,transform .35s " + EASE + "}",
  ".hat-send:hover i,.hat-send:focus-visible i{background:var(--color-primary);transform:rotate(-45deg)}",
  ".hat-send:focus-visible{outline:2px solid var(--color-foreground);outline-offset:3px}",
  ".hat-done{display:flex;align-items:center;justify-content:center;gap:10px;width:min(480px,100%);height:58px;margin:clamp(28px,5cqh,44px) auto 0;border-radius:999px;background:rgba(255,253,249,.92);border:1px solid var(--color-border);font-size:15px}",
  ".hat-done i{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:12px;color:#fff;background:var(--color-primary)}",
  ".hat-msg{min-height:20px;margin:10px 0 0;font-size:13px;color:#b23c1c}",
  ".hat-quiet{display:flex;justify-content:center;flex-wrap:wrap;gap:8px 24px;margin-top:clamp(36px,7cqh,80px);font-family:" + MONO + ";font-size:11px;letter-spacing:.14em;text-transform:uppercase}",
  ".hat-quiet a,.hat-quiet button{color:inherit;text-decoration:none;background:none;border:0;font:inherit;letter-spacing:inherit;text-transform:inherit;padding:4px 0;cursor:pointer;opacity:.7;transition:opacity .2s}",
  ".hat-quiet a:hover,.hat-quiet button:hover,.hat-quiet a:focus-visible,.hat-quiet button:focus-visible{opacity:1}",
  ".hat-name{display:block;margin:clamp(24px,5cqh,56px) 0 0;font-family:" + SERIF + ";font-weight:400;line-height:.84;letter-spacing:-.04em;white-space:nowrap;padding-bottom:.05em}",
  // ---- narrow ----
  "@container (max-width:720px){.hah-line{white-space:normal}.hah-bar{flex-direction:column;align-items:flex-start;justify-content:center;gap:12px}.hah-stats{justify-content:flex-start;gap:28px}.hah-stat{text-align:left}" +
    ".hat-work-grid{grid-template-columns:minmax(0,1fr)}.hat-stage{min-height:0;order:-1}.hat-card{position:relative;width:100%;aspect-ratio:16/10;transform:none!important}" +
    ".hat-row{grid-template-columns:2.4em minmax(0,1fr)}.hat-row-m{grid-column:2;text-align:left;margin-top:-6px}.hat-row[data-on] .hat-row-t{transform:translateX(6px)}" +
    ".hat-words-grid{grid-template-columns:minmax(0,1fr)}.hat-chip{grid-template-columns:auto minmax(0,1fr) auto;gap:8px;padding:14px 10px}.hat-step-d{font-size:13px}}",
  "@container (max-width:420px){.hah-head{font-size:15px}.hat-row-t{font-size:34px}}",
  "@media (prefers-reduced-motion:reduce){.hat-rise{opacity:1;transform:none;transition:none}.hat-card img,.hat-note,.hat-chip-body{transition:none}}",
].join("\n")

// ---------------------------------------------------------------------------

type Stat = { value: number; decimals?: number; suffix?: string; label: string }
type Word = { text: string; to?: string }

const STATS: Stat[] = [
  { value: 296, suffix: "+", label: "Components" },
  { value: 84.6, decimals: 1, suffix: "K", label: "Installs" },
  { value: 12.4, decimals: 1, suffix: "K", label: "Followers" },
]

const HEADLINE: Word[][] = [
  [{ text: "I build interfaces for " }, { text: "founders", to: "hat-work" }, { text: ", components for " }, { text: "developers", to: "hat-process" }],
  [{ text: "and free kits for " }, { text: "students", to: "hat-about" }, { text: ". Or just " }, { text: "say hello", to: "hat-contact" }, { text: "." }],
]

const SECTIONS = [
  { id: "hat-work", label: "Work" },
  { id: "hat-about", label: "About" },
  { id: "hat-process", label: "Process" },
  { id: "hat-words", label: "Words" },
  { id: "hat-contact", label: "Contact" },
]

const WORK = [
  { title: "Project 01", client: "Client 1", kind: "Product interface", year: "2026", card: 3 },
  { title: "Project 02", client: "Client 2", kind: "Design system", year: "2025", card: 15 },
  { title: "Project 03", client: "Client 3", kind: "Wearable app", year: "2025", card: 26 },
  { title: "Project 04", client: "Open source", kind: "Component kit", year: "2024", card: 34 },
]

const STEPS = [
  { title: "Listen", text: "A call, a doc, a whiteboard. I learn who it is for and what done looks like before I draw a box.", card: 18 },
  { title: "Sketch", text: "Paper first, then low-fi screens: cheap to change and quick to agree on.", card: 27 },
  { title: "Build", text: "Production React with the motion included, and a link to try it every day instead of one big reveal.", card: 14 },
  { title: "Ship", text: "Launch, measure, tidy up. Docs and a handover so your team can run it without me.", card: 19 },
  { title: "Care", text: "A month of fixes on me, then a light retainer if you want one.", card: 37 },
]

const NOTES = [
  { who: "Client 1", role: "Founder, Company One", text: "Kedhareswer took a vague brief and came back with a prototype that already felt like our product. The motion is what people mention first." },
  { who: "Client 2", role: "Head of Design, Company Two", text: "He ships the way designers wish engineers did: every state covered, every transition considered, and a link to try it every day." },
  { who: "Client 3", role: "Product Lead, Company Three", text: "Clear, fast and kind. The component kit he left behind is still the first thing our new hires learn from." },
]

const cardUrl = (base: string, k: number) => base + "card-" + String(k).padStart(2, "0") + ".webp"

/** Cards of the hero arch: all 40, so no picture repeats. */
const ARCH = Array.from({ length: 40 }, (_, i) => i + 1)

function cardCanvas(img: HTMLImageElement | null) {
  const W = 432
  const H = 768
  const c = document.createElement("canvas")
  c.width = W
  c.height = H
  const x = c.getContext("2d")
  if (!x) return c
  const r = 34
  x.beginPath()
  x.moveTo(r, 0)
  x.arcTo(W, 0, W, H, r)
  x.arcTo(W, H, 0, H, r)
  x.arcTo(0, H, 0, 0, r)
  x.arcTo(0, 0, W, 0, r)
  x.closePath()
  x.clip()
  x.fillStyle = "#1d1b1a"
  x.fillRect(0, 0, W, H)
  if (img && img.naturalWidth) {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight)
    const dw = img.naturalWidth * s
    const dh = img.naturalHeight * s
    x.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh)
  }
  return c
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const im = new Image()
    im.crossOrigin = "anonymous"
    im.decoding = "async"
    im.onload = () => resolve(im)
    im.onerror = () => resolve(null)
    im.src = src
  })
}

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
const DEG = Math.PI / 180

/** The page scroller, found from any node inside the template. */
function scrollerOf(el: Element | null) {
  const root = el ? el.closest(".hat-root") : null
  return root ? (root.querySelector(".hat-scroll") as HTMLDivElement | null) : null
}

function goTo(from: Element | null, id: string) {
  const sc = scrollerOf(from)
  if (!sc) return
  const el = sc.querySelector("#" + id) as HTMLElement | null
  if (!el) return
  sc.scrollTo({ top: id === "hat-top" ? 0 : el.offsetTop, behavior: reducedMotion() ? "auto" : "smooth" })
}

// ---------------------------------------------------------------------------

export function HaloArchTemplate(props: HaloArchTemplateProps) {
  const height = props.height ?? "100svh"
  const name = props.name ?? "Kedhar"
  const nameSuffix = props.nameSuffix ?? "eswer"
  const email = props.email ?? "hello@kedhareswer.com"
  const base = props.imageBase ?? IMAGE_BASE
  const fullName = name + nameSuffix

  const rootRef = React.useRef(null as HTMLDivElement | null)
  const scrollRef = React.useRef(null as HTMLDivElement | null)
  const heroRef = React.useRef(null as HTMLElement | null)
  const sceneRef = React.useRef(null as HTMLDivElement | null)
  const canvasRef = React.useRef(null as HTMLCanvasElement | null)
  const skyRef = React.useRef(null as HTMLDivElement | null)
  const coverRef = React.useRef(null as HTMLDivElement | null)
  const markRef = React.useRef(null as HTMLHeadingElement | null)
  const countRef = React.useRef(null as HTMLDivElement | null)
  const navRef = React.useRef(null as HTMLElement | null)
  const barRef = React.useRef(null as HTMLDivElement | null)
  const skipRef = React.useRef(null as HTMLButtonElement | null)
  const startRef = React.useRef(-1)
  const skipWanted = React.useRef(false)
  const [replays, setReplays] = React.useState(0)
  const [unlocked, setUnlocked] = React.useState(false)
  const [menu, setMenu] = React.useState(false)

  const cards = React.useMemo(() => ARCH.map((k) => cardUrl(base, k)), [base])
  const sky = base + "sky.webp"
  const mark = name.split("")
  const suffix = nameSuffix.split("")
  const n = cards.length

  // ---- the intro clock: preloader, hero and nav are one timeline ----
  React.useEffect(() => {
    const root = rootRef.current
    const hero = heroRef.current
    const sceneEl = sceneRef.current
    const canvas = canvasRef.current
    if (!root || !hero || !sceneEl || !canvas) return
    const reduced = reducedMotion()
    let unlockedNow = false

    let renderer: THREE.WebGLRenderer | null = null
    let camera: THREE.PerspectiveCamera | null = null
    let scene: THREE.Scene | null = null
    let ring: THREE.Group | null = null
    const meshes: THREE.Mesh[] = []
    const mats: THREE.MeshBasicMaterial[] = []
    const geo = new THREE.PlaneGeometry(1, 1)
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" })
      renderer.setClearColor(0x000000, 0)
      renderer.outputColorSpace = THREE.SRGBColorSpace
      scene = new THREE.Scene()
      camera = new THREE.PerspectiveCamera(30, 2, 1, 40000)
      ring = new THREE.Group()
      scene.add(ring)
      for (let k = 0; k < n; k++) {
        const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, opacity: 0, color: 0xffffff })
        const m = new THREE.Mesh(geo, mat)
        m.rotation.order = "ZXY"
        m.visible = false
        ring.add(m)
        meshes.push(m)
        mats.push(mat)
      }
    } catch {
      renderer = null
    }

    let W = 1
    let H = 1
    let navH = 56
    let barH = 120
    let narrow = false
    let arch: Pose = { cy: 0, r: 0, tilt: 0, lean: 0, card: 1 }
    let open: Pose = { cy: 0, r: 0, tilt: 0, lean: 0, card: 1 }
    const measure = () => {
      const r = hero.getBoundingClientRect()
      W = Math.max(1, r.width)
      H = Math.max(1, r.height)
      narrow = W <= 720
      navH = Math.round(Math.min(64, Math.max(46, H * 0.07)))
      barH = Math.round(narrow ? Math.min(220, Math.max(160, H * 0.24)) : Math.min(170, Math.max(104, H * 0.178)))
      root.style.setProperty("--hah-nav", navH + "px")
      root.style.setProperty("--hah-bar", barH + "px")
      root.toggleAttribute("data-narrow", narrow)
      const unit = Math.max(W / 1342, Math.min(W, H) / 700)
      const chArch = 149 * unit
      const rArch = Math.min(336 * unit, W * 0.4)
      arch = { cy: H * 0.962, r: rArch, tilt: 0, lean: 20 * DEG, card: Math.min(chArch, rArch * 0.44) }
      const panelTop = navH
      const panelH = Math.max(1, H - navH - barH)
      const tiltOpen = 26 * DEG
      const chOpen = Math.min(262 * unit, panelH * 0.52)
      const rOpen = (((chOpen * 9) / 16) * 1.14 * n) / TAU
      const crownMid = panelTop + panelH * 0.25
      open = { cy: crownMid + rOpen * Math.cos(tiltOpen), r: rOpen, tilt: tiltOpen, lean: 30 * DEG, card: chOpen }
      if (renderer && camera) {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        renderer.setSize(W, H, false)
        camera.aspect = W / H
        camera.position.set(0, 0, H / 2 / Math.tan(15 * DEG))
        camera.lookAt(0, 0, 0)
        camera.updateProjectionMatrix()
      }
    }
    measure()

    let alive = true
    let ready = false
    const skyImg = loadImage(sky)
    const cardImgs = cards.map(loadImage)
    const cap = new Promise<null>((r) => setTimeout(() => r(null), 5000))
    Promise.race([Promise.all([skyImg, ...cardImgs]), cap]).then(async () => {
      if (!alive) return
      const s = await Promise.race([skyImg, Promise.resolve(null)])
      if (s && skyRef.current) skyRef.current.style.backgroundImage = "url(" + JSON.stringify(s.src) + ")"
      if (renderer) {
        const maxAniso = renderer.capabilities.getMaxAnisotropy()
        for (let k = 0; k < n; k++) {
          const img = await Promise.race([cardImgs[k], Promise.resolve(null)])
          const tex = new THREE.CanvasTexture(cardCanvas(img))
          tex.colorSpace = THREE.SRGBColorSpace
          tex.anisotropy = Math.min(8, maxAniso)
          mats[k].map = tex
          mats[k].needsUpdate = true
          // upload now: a first upload mid-flight stalls the frame and the cards jump
          renderer.initTexture(tex)
        }
        if (scene && camera) {
          meshes.forEach((m) => (m.visible = true))
          renderer.compile(scene, camera)
          renderer.render(scene, camera)
          meshes.forEach((m) => (m.visible = false))
        }
      }
      if (!alive) return
      ready = true
      startRef.current = performance.now() - (skipWanted.current ? T.end * 1000 : 0)
      kick()
    })

    const clock = () => {
      if (!ready) return 0
      if (reduced) return T.end + 2
      return (performance.now() - startRef.current) / 1000
    }

    let drag = 0
    let vel = 0
    let dragging = false
    let lastX = 0
    let lastT = 0
    const onDown = (e: PointerEvent) => {
      if (reduced || clock() < T.open[1]) return
      dragging = true
      lastX = e.clientX
      lastT = performance.now()
      vel = 0
      sceneEl.setPointerCapture(e.pointerId)
      sceneEl.setAttribute("data-drag", "")
    }
    const onMove = (e: PointerEvent) => {
      if (!dragging) return
      const now = performance.now()
      const d = (-(e.clientX - lastX) / Math.max(320, W)) * 2.2
      drag += d
      vel = d / Math.max(8, now - lastT)
      lastX = e.clientX
      lastT = now
    }
    const onUp = (e: PointerEvent) => {
      if (!dragging) return
      dragging = false
      sceneEl.removeAttribute("data-drag")
      if (sceneEl.hasPointerCapture(e.pointerId)) sceneEl.releasePointerCapture(e.pointerId)
    }
    sceneEl.addEventListener("pointerdown", onDown)
    sceneEl.addEventListener("pointermove", onMove)
    sceneEl.addEventListener("pointerup", onUp)
    sceneEl.addEventListener("pointercancel", onUp)

    const markEl = markRef.current
    const letters = markEl ? (Array.from(markEl.querySelectorAll("[data-l]")) as HTMLElement[]) : []
    const extras = markEl ? (Array.from(markEl.querySelectorAll("[data-x]")) as HTMLElement[]) : []
    const countEl = countRef.current
    const cols = countEl ? (Array.from(countEl.querySelectorAll("[data-c]")) as HTMLElement[]) : []
    const navEl = navRef.current
    const navItems = navEl ? (Array.from(navEl.querySelectorAll("[data-n]")) as HTMLElement[]) : []
    const linksEl = navEl ? (navEl.querySelector(".hah-links") as HTMLElement | null) : null
    const barEl = barRef.current
    const lines = barEl ? (Array.from(barEl.querySelectorAll("[data-line]")) as HTMLElement[]) : []
    const unders = barEl ? (Array.from(barEl.querySelectorAll("[data-u]")) as HTMLElement[]) : []
    const statEls = barEl ? (Array.from(barEl.querySelectorAll("[data-s]")) as HTMLElement[]) : []
    const skipEl = skipRef.current
    const winEl = sceneEl.querySelector(".hah-win") as HTMLElement | null
    const slot = TAU / n

    let raf = 0
    let visible = true
    let lastFrame = performance.now()
    const draw = () => {
      raf = 0
      const now = performance.now()
      const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000))
      lastFrame = now
      const t = clock()
      const g = Math.min(28, Math.max(14, W * 0.022))

      if (markEl) {
        const big = Math.min(96, Math.max(34, W * 0.062))
        const small = W < 480 ? 14 : 15
        const k = easeInOut3(span(t, T.shrink))
        const fs = lerp(big, small, k)
        markEl.style.fontSize = fs.toFixed(2) + "px"
        const topBig = Math.round(Math.max(14, H * 0.04))
        const topNav = (navH - small) / 2 - small * 0.06
        markEl.style.top = lerp(topBig, topNav, k).toFixed(2) + "px"
        letters.forEach((el, i) => {
          const p = easeOut3(clamp01((t - T.markIn[0] - i * 0.08) / 0.4))
          el.style.transform = "translateY(" + ((1 - p) * 110).toFixed(1) + "%)"
        })
        extras.forEach((el, i) => {
          const p = easeOut3(clamp01((t - T.suffix[0] - i * 0.035) / 0.28))
          el.style.transform = "translateY(" + ((1 - p) * 110).toFixed(1) + "%)"
          const box = el.parentElement
          if (box) box.style.maxWidth = p >= 1 ? "none" : (p * 1.1).toFixed(3) + "em"
        })
        const mw = markEl.offsetWidth
        // written on the links row, not the root: a root variable restyles the whole page every frame
        const ml = Math.round(mw) + 18 + "px"
        if (linksEl && linksEl.style.marginLeft !== ml) linksEl.style.marginLeft = ml
        // narrow frames centre the wordmark, keeping it clear of the host's corner controls
        const left = (narrow ? (W - mw) / 2 : g).toFixed(2) + "px"
        if (markEl.style.left !== left) markEl.style.left = left
      }

      if (countEl) {
        const c = countAt(t)
        const out = span(t, T.countOut)
        // the count shows 000 while the pictures load, so the page is never blank
        countEl.style.opacity = (1 - out).toFixed(3)
        countEl.style.transform = "translateY(" + (out * -10).toFixed(1) + "px)"
        countEl.style.visibility = out >= 1 ? "hidden" : "visible"
        cols.forEach((el, i) => {
          el.style.transform = "translateY(" + (-odometer(c, 2 - i) * (100 / 11)).toFixed(3) + "%)"
        })
      }

      const skyK = easeOut3(span(t, T.sky))
      // a hair above 0 so the sky is decoded and painted (under the cover) before its fade starts
      if (skyRef.current) skyRef.current.style.opacity = Math.max(0.002, skyK).toFixed(3)
      if (coverRef.current) coverRef.current.style.opacity = (1 - skyK).toFixed(3)

      const fk = easeOut3(span(t, T.frame))
      const side = Math.round(lerp(0, narrow ? 8 : 12, fk))
      // the page frames the scene with a paper mat (a rounded window with a wide shadow);
      // animating clip-path instead repaints the sky and the canvas every frame
      if (winEl) {
        const v = [lerp(0, navH, fk).toFixed(1), side + "", lerp(0, barH, fk).toFixed(1), lerp(0, 14, fk).toFixed(1)].join(" ")
        if (winEl.dataset.v !== v) {
          winEl.dataset.v = v
          winEl.style.top = lerp(0, navH, fk).toFixed(1) + "px"
          winEl.style.left = side + "px"
          winEl.style.right = side + "px"
          winEl.style.bottom = lerp(0, barH, fk).toFixed(1) + "px"
          winEl.style.borderRadius = lerp(0, 14, fk).toFixed(1) + "px"
          winEl.style.opacity = fk > 0 ? "1" : "0.002"
        }
      }
      if (t >= T.open[1] && !reduced) sceneEl.setAttribute("data-live", "")
      else sceneEl.removeAttribute("data-live")

      navItems.forEach((el, i) => {
        const p = easeOut3(clamp01((t - T.links[0] - i * 0.05) / 0.3))
        if (p >= 1) {
          el.style.opacity = ""
          el.style.transform = ""
          el.style.visibility = ""
          return
        }
        el.style.opacity = p.toFixed(3)
        el.style.transform = "translateY(" + ((1 - p) * 8).toFixed(1) + "px)"
        el.style.visibility = p > 0 ? "visible" : "hidden"
      })
      lines.forEach((el, i) => {
        const p = easeOut3(span(t, i === 0 ? T.line1 : T.line2))
        el.style.transform = "translateY(" + ((1 - p) * 105).toFixed(1) + "%)"
      })
      unders.forEach((el, i) => {
        const p = easeInOut3(clamp01((t - T.underline[0] - i * 0.08) / 0.4))
        el.style.backgroundSize = (p * 100).toFixed(1) + "% 1px"
        const sup = el.firstElementChild as HTMLElement | null
        if (sup) sup.style.opacity = (p * 0.6).toFixed(3)
      })
      statEls.forEach((el, i) => {
        const st = STATS[i]
        if (!st) return
        const p = easeOut3(span(t, T.stats))
        const shown = span(t, [T.stats[0] - 0.12, T.stats[0] + 0.1])
        const num = el.querySelector("b")
        if (num) num.textContent = (st.value * p).toFixed(st.decimals || 0) + (st.suffix || "")
        el.style.opacity = shown.toFixed(3)
        el.style.transform = "translateY(" + ((1 - shown) * 8).toFixed(1) + "px)"
      })

      if (skipEl) skipEl.toggleAttribute("data-gone", t >= T.frame[0] || reduced)
      if (!unlockedNow && ready && t >= T.frame[1]) {
        unlockedNow = true
        setUnlocked(true)
      }

      if (renderer && camera && scene && ring) {
        if (!dragging) {
          drag += vel * dt * 1000
          vel *= Math.pow(0.0025, dt)
        }
        const pose = poseAt(t, arch, open)
        ring.position.set(0, H / 2 - pose.cy, 0)
        ring.rotation.x = -pose.tilt
        const spin = (reduced ? 0 : spinAt(t, slot)) + drag
        const ch = pose.card
        const cw = (ch * 9) / 16
        const fromY = -H / 2 - ch * 0.6 - (H / 2 - pose.cy)
        for (let k = 0; k < n; k++) {
          const m = meshes[k]
          const p = flight(t, k, n)
          m.visible = p > 0
          if (!m.visible) continue
          const a = cardAngle(k, n) - spin
          const e = easeOut3(p)
          m.position.set(lerp(0, pose.r * Math.cos(a), e), lerp(fromY, pose.r * Math.sin(a), e), 0)
          m.rotation.z = lerp(0, a - Math.PI / 2, e)
          m.rotation.x = lerp(0.2, pose.lean, e)
          const s = lerp(0.55, 1, e)
          m.scale.set(cw * s, ch * s, 1)
          mats[k].opacity = Math.min(1, p * 5)
        }
        renderer.render(scene, camera)
      }

      if (visible && (!reduced || !ready)) raf = requestAnimationFrame(draw)
    }

    const kick = () => {
      if (!raf && visible) {
        lastFrame = performance.now()
        raf = requestAnimationFrame(draw)
      }
    }
    kick()

    const onSkip = () => {
      if (ready) startRef.current = Math.min(startRef.current, performance.now() - T.end * 1000)
      else skipWanted.current = true
      kick()
    }
    if (skipEl) skipEl.addEventListener("click", onSkip)

    const ro = new ResizeObserver(() => {
      measure()
      if (!raf) draw()
    })
    ro.observe(hero)
    const io = new IntersectionObserver((es) => {
      visible = es.some((e) => e.isIntersecting)
      if (visible) kick()
    })
    io.observe(hero)

    return () => {
      alive = false
      if (raf) cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      if (skipEl) skipEl.removeEventListener("click", onSkip)
      sceneEl.removeEventListener("pointerdown", onDown)
      sceneEl.removeEventListener("pointermove", onMove)
      sceneEl.removeEventListener("pointerup", onUp)
      sceneEl.removeEventListener("pointercancel", onUp)
      geo.dispose()
      mats.forEach((m) => {
        m.map?.dispose()
        m.dispose()
      })
      renderer?.dispose()
    }
    // the pictures are read once per mount; replay remounts the effect
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replays, n])

  // ---- the page stays put until the intro has framed the hero ----
  // (a listener lock: switching overflow on unlock re-layers the whole page and stalls a frame)
  React.useEffect(() => {
    const sc = scrollRef.current
    if (!sc || unlocked) return
    const KEYS = [" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"]
    const stop = (e: Event) => e.preventDefault()
    const onKey = (e: KeyboardEvent) => KEYS.includes(e.key) && e.target === document.body && e.preventDefault()
    const pin = () => {
      if (sc.scrollTop !== 0) sc.scrollTop = 0
    }
    sc.addEventListener("wheel", stop, { passive: false })
    sc.addEventListener("touchmove", stop, { passive: false })
    sc.addEventListener("scroll", pin, { passive: true })
    window.addEventListener("keydown", onKey)
    return () => {
      sc.removeEventListener("wheel", stop)
      sc.removeEventListener("touchmove", stop)
      sc.removeEventListener("scroll", pin)
      window.removeEventListener("keydown", onKey)
    }
  }, [unlocked])

  // ---- nav state from the scroller, reveals, Escape closes the menu ----
  React.useEffect(() => {
    const root = rootRef.current
    const sc = scrollRef.current
    if (!root || !sc) return
    const onScroll = () => root.toggleAttribute("data-scrolled", sc.scrollTop > 24)
    onScroll()
    sc.addEventListener("scroll", onScroll, { passive: true })
    const rises = Array.from(sc.querySelectorAll(".hat-rise")) as HTMLElement[]
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && e.target.setAttribute("data-in", "")),
      { root: sc, rootMargin: "0px 0px -8% 0px" },
    )
    rises.forEach((el) => io.observe(el))
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false)
    window.addEventListener("keydown", onKey)
    return () => {
      sc.removeEventListener("scroll", onScroll)
      io.disconnect()
      window.removeEventListener("keydown", onKey)
    }
  }, [])

  React.useEffect(() => {
    const root = rootRef.current
    if (root) root.toggleAttribute("data-menu", menu)
    if (!menu) return
    const onDown = (e: PointerEvent) => {
      const tg = e.target as Element | null
      if (tg && !tg.closest(".hat-menu") && !tg.closest(".hat-burger")) setMenu(false)
    }
    window.addEventListener("pointerdown", onDown)
    return () => window.removeEventListener("pointerdown", onDown)
  }, [menu])

  const jump = (e: React.MouseEvent, id: string) => {
    e.preventDefault()
    setMenu(false)
    if (!unlocked) return
    goTo(e.currentTarget, id)
  }

  const replay = () => {
    setMenu(false)
    if (scrollRef.current) scrollRef.current.scrollTop = 0
    skipWanted.current = false
    setUnlocked(false)
    setReplays((r) => r + 1)
  }

  const digitStack = (key: string) => (
    <span className="hah-col" key={key}>
      <b data-c="">
        {Array.from({ length: 11 }, (_, i) => (
          <i key={i}>{i % 10}</i>
        ))}
      </b>
    </span>
  )

  return (
    <div ref={rootRef} className={"hat-root" + (props.className ? " " + props.className : "")} style={{ height, ...PALETTE }}>
      <style>{CSS}</style>

      <div ref={scrollRef} className="hat-scroll" data-locked={unlocked ? undefined : ""}>
        <header ref={heroRef} className="hah-hero" id="hat-top">
          <div ref={sceneRef} className="hah-scene" aria-hidden="true">
            <div ref={skyRef} className="hah-sky" />
            <div ref={coverRef} className="hah-cover" />
            <canvas ref={canvasRef} className="hah-canvas" />
            <div className="hah-win" />
          </div>
          <div ref={barRef} className="hah-bar">
            <p className="hah-head">
              {HEADLINE.map((line, li) => (
                <span className="hah-line" key={li}>
                  <span data-line="" style={{ transform: "translateY(105%)" }}>
                    {line.map((wd, wi) =>
                      wd.to ? (
                        <a className="hah-u" data-u="" key={wi} href={"#" + wd.to} onClick={(e) => jump(e, wd.to as string)}>
                          {wd.text}
                          <sup>↗</sup>
                        </a>
                      ) : (
                        <React.Fragment key={wi}>{wd.text}</React.Fragment>
                      ),
                    )}
                  </span>
                </span>
              ))}
            </p>
            <div className="hah-stats" aria-hidden="true">
              {STATS.map((s) => (
                <div className="hah-stat" data-s="" key={s.label} style={{ opacity: 0 }}>
                  <b>{"0" + (s.suffix || "")}</b>
                  <small>{s.label}</small>
                </div>
              ))}
            </div>
            <span className="hah-sr">{STATS.map((s) => s.value.toFixed(s.decimals || 0) + (s.suffix || "") + " " + s.label).join(", ")}</span>
          </div>
        </header>

        <main>
          <WorkSection base={base} />
          <AboutSection base={base} fullName={fullName} />
          <ProcessSection base={base} sky={sky} />
          <WordsSection />
          <ContactSection fullName={fullName} sky={sky} email={email} />
        </main>
      </div>

      <div className="hat-chrome">
        <div className="hat-navbg" aria-hidden="true" />
        <h1 ref={markRef} className="hah-mark" aria-label={fullName}>
          {mark.map((ch, i) => (
            <span key={"m" + i} aria-hidden="true">
              <i data-l="" style={{ transform: "translateY(110%)" }}>
                {ch === " " ? " " : ch}
              </i>
            </span>
          ))}
          {suffix.map((ch, i) => (
            <span key={"x" + i} aria-hidden="true" style={{ maxWidth: 0 }}>
              <i data-x="" style={{ transform: "translateY(110%)" }}>
                {ch === " " ? " " : ch}
              </i>
            </span>
          ))}
          <span aria-hidden="true">
            <i data-l="" style={{ transform: "translateY(110%)" }}>
              .
            </i>
          </span>
        </h1>

        <div ref={countRef} className="hah-count" aria-hidden="true" style={{ opacity: 0 }}>
          <span className="hah-digits">
            {digitStack("h")}
            {digitStack("t")}
            {digitStack("o")}
            <span className="hah-pct">%</span>
          </span>
          <small>Loading work</small>
        </div>

        <nav ref={navRef} className="hah-nav" aria-label="Primary">
          <div className="hah-links">
            {SECTIONS.slice(0, 4).map((s) => (
              <a key={s.id} href={"#" + s.id} data-n="" style={{ visibility: "hidden" }} onClick={(e) => jump(e, s.id)}>
                {s.label}
              </a>
            ))}
          </div>
          <div className="hat-right" data-n="" style={{ visibility: "hidden" }}>
            <a className="hat-hello" href="#hat-contact" onClick={(e) => jump(e, "hat-contact")}>
              Say hello
            </a>
            <button type="button" className="hat-burger" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
              <i />
            </button>
          </div>
        </nav>

        <div className="hat-menu" role="menu" aria-hidden={!menu}>
          {SECTIONS.map((s, i) => (
            <a key={s.id} role="menuitem" href={"#" + s.id} tabIndex={menu ? 0 : -1} onClick={(e) => jump(e, s.id)}>
              {s.label}
              <small>{"0" + (i + 1)}</small>
            </a>
          ))}
          <button type="button" role="menuitem" className="hat-replay" tabIndex={menu ? 0 : -1} onClick={replay}>
            Replay intro ↺
          </button>
        </div>

        <button ref={skipRef} type="button" className="hat-skip">
          Skip intro
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Work: a list of projects; the card follows the row you point at and wipes in its picture.

function WorkSection({ base }: { base: string }) {
  const secRef = React.useRef(null as HTMLElement | null)
  const stageRef = React.useRef(null as HTMLDivElement | null)
  const cardRef = React.useRef(null as HTMLDivElement | null)
  const listRef = React.useRef(null as HTMLOListElement | null)
  const [active, setActive] = React.useState(0)
  const [prev, setPrev] = React.useState(-1)
  const activeRef = React.useRef(0)
  const pauseUntil = React.useRef(0)

  const pick = (i: number, byHand: boolean) => {
    if (byHand) pauseUntil.current = performance.now() + 8000
    if (i === activeRef.current) return
    setPrev(activeRef.current)
    activeRef.current = i
    setActive(i)
  }

  React.useEffect(() => {
    const sec = secRef.current
    const stage = stageRef.current
    const card = cardRef.current
    const list = listRef.current
    if (!sec || !stage || !card || !list) return
    const reduced = reducedMotion()
    const touch = window.matchMedia("(hover: none)").matches
    let y = -1
    let rx = 0
    let ry = 0
    let px = 0
    let py = 0
    let raf = 0
    let visible = false
    let last = performance.now()
    let cycle = performance.now()
    const rows = Array.from(list.querySelectorAll(".hat-row")) as HTMLElement[]
    const step = () => {
      raf = 0
      const now = performance.now()
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      const narrow = stage.getBoundingClientRect().width < 1 || sec.getBoundingClientRect().width <= 720
      if (!narrow) {
        const row = rows[activeRef.current]
        const target = row ? followY(row.offsetTop, row.offsetHeight, card.offsetHeight, stage.offsetHeight) : 0
        y = y < 0 || reduced ? target : damp(y, target, 7, dt)
        rx = reduced ? 0 : damp(rx, py * -5, 6, dt)
        ry = reduced ? 0 : damp(ry, px * 7, 6, dt)
        card.style.transform = "translate3d(0," + y.toFixed(2) + "px,0) perspective(900px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)"
      }
      if (touch && !reduced && now > pauseUntil.current && now - cycle > 2800) {
        cycle = now
        pick((activeRef.current + 1) % WORK.length, false)
      }
      if (visible) raf = requestAnimationFrame(step)
    }
    const onMove = (e: PointerEvent) => {
      const r = card.getBoundingClientRect()
      px = clamp((e.clientX - (r.left + r.width / 2)) / Math.max(1, r.width), -1, 1)
      py = clamp((e.clientY - (r.top + r.height / 2)) / Math.max(1, r.height), -1, 1)
    }
    const onLeave = () => {
      px = 0
      py = 0
    }
    sec.addEventListener("pointermove", onMove)
    sec.addEventListener("pointerleave", onLeave)
    const io = new IntersectionObserver((es) => {
      visible = es.some((e) => e.isIntersecting)
      if (visible && !raf) {
        last = performance.now()
        cycle = last
        raf = requestAnimationFrame(step)
      }
    })
    io.observe(sec)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      io.disconnect()
      sec.removeEventListener("pointermove", onMove)
      sec.removeEventListener("pointerleave", onLeave)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <section ref={secRef} className="hat-sec hat-work" id="hat-work" aria-label="Selected work">
      <div className="hat-work-head hat-rise">
        <span className="hat-label">Selected work</span>
        <span className="hat-label">2024 — 2026</span>
      </div>
      <div className="hat-work-grid">
        <ol ref={listRef} className="hat-list">
          {WORK.map((w, i) => (
            <li key={w.title} className="hat-rise" style={{ ["--d" as string]: (0.06 * i).toFixed(2) + "s" } as React.CSSProperties}>
              <button
                type="button"
                className="hat-row"
                data-on={i === active ? "" : undefined}
                aria-pressed={i === active}
                onPointerEnter={(e) => e.pointerType === "mouse" && pick(i, true)}
                onFocus={() => pick(i, true)}
                onClick={() => pick(i, true)}
              >
                <span className="hat-row-i">{"0" + (i + 1)}</span>
                <span className="hat-row-t">
                  {w.title}
                  <sup>↗</sup>
                </span>
                <span className="hat-row-m">
                  <b>{w.client}</b>
                  {w.kind + " · " + w.year}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <div ref={stageRef} className="hat-stage">
          <div ref={cardRef} className="hat-card" aria-hidden="true">
            {WORK.map((w, i) => (
              <img
                key={w.title}
                src={cardUrl(base, w.card)}
                alt=""
                width={432}
                height={768}
                loading="lazy"
                decoding="async"
                crossOrigin="anonymous"
                draggable={false}
                data-st={i === active ? "on" : i === prev ? "prev" : "off"}
                style={{ maxWidth: "none" }}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// About: one statement that lights up word by word as it scrolls into place.

type Tok = { w: string } | { pic: number }

function AboutSection({ base, fullName }: { base: string; fullName: string }) {
  const secRef = React.useRef(null as HTMLElement | null)
  const textRef = React.useRef(null as HTMLParagraphElement | null)
  const statement = "I'm " + fullName + ", a design engineer who turns rough ideas [7] into interfaces [4] that move well. I publish free components [5] for developers, build kits that students learn from, and answer every hello."
  const toks: Tok[] = statement.split(" ").map((s) => (/^\[\d+\]$/.test(s) ? { pic: parseInt(s.slice(1), 10) } : { w: s }))

  React.useEffect(() => {
    const sec = secRef.current
    const text = textRef.current
    const sc = scrollerOf(sec)
    if (!sec || !text || !sc) return
    const reduced = reducedMotion()
    const parts = Array.from(text.querySelectorAll("[data-t]")) as HTMLElement[]
    const count = parts.length
    let f = reduced ? 1 : 0
    let raf = 0
    let visible = false
    let last = performance.now()
    const paint = () => parts.forEach((el, i) => (el.style.opacity = wordAlpha(f, i, count).toFixed(3)))
    const step = () => {
      raf = 0
      const now = performance.now()
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      const r = text.getBoundingClientRect()
      const s = sc.getBoundingClientRect()
      const target = reduced ? 1 : fillProgress(r.top - s.top, r.height, s.height)
      f = reduced ? 1 : damp(f, target, 6, dt)
      paint()
      if (visible) raf = requestAnimationFrame(step)
    }
    paint()
    const io = new IntersectionObserver((es) => {
      visible = es.some((e) => e.isIntersecting)
      if (visible && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(step)
      }
    })
    io.observe(sec)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      io.disconnect()
    }
  }, [fullName])

  return (
    <section ref={secRef} className="hat-sec hat-about" id="hat-about" aria-label="About">
      <span className="hat-label hat-rise">About</span>
      <p ref={textRef} className="hat-state">
        {toks.map((t, i) =>
          "pic" in t ? (
            <React.Fragment key={i}>
              <span className="hat-pic" data-t="" aria-hidden="true" style={{ backgroundImage: "url(" + JSON.stringify(cardUrl(base, t.pic)) + ")" }} />{" "}
            </React.Fragment>
          ) : (
            <React.Fragment key={i}>
              <span className="hat-w" data-t="">
                {t.w}
              </span>{" "}
            </React.Fragment>
          ),
        )}
      </p>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Process: the arc again, on the sky. Drag it, tap a card or use the arrows.

function ProcessSection({ base, sky }: { base: string; sky: string }) {
  const panelRef = React.useRef(null as HTMLDivElement | null)
  const chipRef = React.useRef(null as HTMLDivElement | null)
  const [active, setActive] = React.useState(1)
  const [shown, setShown] = React.useState(1)
  const [out, setOut] = React.useState(false)
  const activeRef = React.useRef(1)
  const dragRef = React.useRef(0)
  const movedRef = React.useRef(false)
  const N = STEPS.length

  const go = (i: number) => {
    const k = clamp(i, 0, N - 1)
    activeRef.current = k
    setActive(k)
  }

  // the text leaves before the next step's text arrives
  React.useEffect(() => {
    if (active === shown) return
    if (reducedMotion()) {
      setShown(active)
      return
    }
    setOut(true)
    const id = window.setTimeout(() => {
      setShown(active)
      setOut(false)
    }, 200)
    return () => window.clearTimeout(id)
  }, [active, shown])

  React.useEffect(() => {
    const panel = panelRef.current
    const chip = chipRef.current
    if (!panel || !chip) return
    const reduced = reducedMotion()
    const cardsEl = Array.from(panel.querySelectorAll(".hat-pcard")) as HTMLElement[]
    const STEP = 25 * DEG
    let cur = activeRef.current
    let pw = 1
    let ph = 1
    let w = 100
    let h = 160
    let R = 400
    let crown = 120
    const measure = () => {
      pw = panel.clientWidth
      ph = panel.clientHeight
      const chipTop = chip.offsetTop
      h = clamp(Math.min(ph * 0.34, pw * 0.42), 118, 250)
      w = h * 0.62
      crown = 56 + h / 2
      // cards stand almost edge to edge along the arc, as in the hero
      const tight = (w * 1.16) / STEP
      const rx = (pw / 2 - 14 - w / 2) / Math.sin(2 * STEP)
      const ry = (chipTop - 18 - h / 2 - crown) / (1 - Math.cos(2 * STEP))
      R = Math.max(h, Math.min(tight, rx, ry))
      cardsEl.forEach((el) => {
        el.style.width = w.toFixed(1) + "px"
        el.style.height = h.toFixed(1) + "px"
      })
    }
    measure()
    let raf = 0
    let visible = false
    let last = performance.now()
    const step = () => {
      raf = 0
      const now = performance.now()
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      const target = activeRef.current - dragRef.current
      cur = reduced ? target : damp(cur, target, 8, dt)
      const cx = pw / 2
      const cy = crown + R
      cardsEl.forEach((el, i) => {
        const a = (i - cur) * STEP
        const x = cx + R * Math.sin(a) - w / 2
        const y = cy - R * Math.cos(a) - h / 2
        const far = Math.abs(a) / DEG
        el.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0) rotate(" + (a / DEG).toFixed(2) + "deg)"
        el.style.opacity = clamp((84 - far) / 24, 0, 1).toFixed(3)
        el.style.zIndex = String(10 - Math.round(Math.abs(i - cur)))
      })
      if (visible) raf = requestAnimationFrame(step)
    }
    let down = false
    let sx = 0
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element).closest(".hat-chip")) return
      down = true
      movedRef.current = false
      sx = e.clientX
      panel.setPointerCapture(e.pointerId)
      panel.setAttribute("data-drag", "")
    }
    const onMove = (e: PointerEvent) => {
      if (!down) return
      const dx = e.clientX - sx
      if (Math.abs(dx) > 5) movedRef.current = true
      dragRef.current = clamp(dx / (R * STEP), activeRef.current - (N - 1) - 0.4, activeRef.current + 0.4)
    }
    const onUp = (e: PointerEvent) => {
      if (!down) return
      down = false
      panel.removeAttribute("data-drag")
      if (panel.hasPointerCapture(e.pointerId)) panel.releasePointerCapture(e.pointerId)
      const k = snapStep(activeRef.current - dragRef.current, N)
      dragRef.current = 0
      if (movedRef.current) go(k)
    }
    panel.addEventListener("pointerdown", onDown)
    panel.addEventListener("pointermove", onMove)
    panel.addEventListener("pointerup", onUp)
    panel.addEventListener("pointercancel", onUp)
    const ro = new ResizeObserver(() => {
      measure()
      if (!raf) step()
    })
    ro.observe(panel)
    const io = new IntersectionObserver((es) => {
      visible = es.some((e) => e.isIntersecting)
      if (visible && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(step)
      }
    })
    io.observe(panel)
    step()
    return () => {
      if (raf) cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      panel.removeEventListener("pointerdown", onDown)
      panel.removeEventListener("pointermove", onMove)
      panel.removeEventListener("pointerup", onUp)
      panel.removeEventListener("pointercancel", onUp)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const s = STEPS[shown]
  return (
    <section className="hat-sec hat-proc" id="hat-process" aria-label="Process">
      <div ref={panelRef} className="hat-panel hat-rise" style={{ backgroundImage: "url(" + JSON.stringify(sky) + ")" }}>
        <div className="hat-panel-top">
          <span className="hat-label">How a project runs</span>
          <span className="hat-label">Drag the arc</span>
        </div>
        {STEPS.map((st, i) => (
          <div
            key={st.title}
            className="hat-pcard"
            role="button"
            tabIndex={-1}
            aria-label={st.title}
            onClick={() => !movedRef.current && go(i)}
          >
            <img src={cardUrl(base, st.card)} alt="" width={432} height={768} loading="lazy" decoding="async" crossOrigin="anonymous" draggable={false} style={{ maxWidth: "none" }} />
          </div>
        ))}
        <div ref={chipRef} className="hat-chip">
          <button type="button" className="hat-arrow" aria-label="Previous step" disabled={active === 0} onClick={() => go(activeRef.current - 1)}>
            ←
          </button>
          <div className="hat-chip-body" data-out={out ? "" : undefined} aria-live="polite">
            <span className="hat-step-n">{"0" + (shown + 1) + " / 0" + N}</span>
            <strong className="hat-step-t">{s.title}</strong>
            <p className="hat-step-d">{s.text}</p>
          </div>
          <button type="button" className="hat-arrow" aria-label="Next step" disabled={active === N - 1} onClick={() => go(activeRef.current + 1)}>
            →
          </button>
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Words: a fan of client notes. Deal the front one away to bring the next up.

function WordsSection() {
  const [order, setOrder] = React.useState([0, 1, 2])
  const [leaving, setLeaving] = React.useState(-1)
  const [dx, setDx] = React.useState(0)
  const busy = React.useRef(false)
  const start = React.useRef(-1)

  const deal = (dir: number) => {
    if (busy.current) return
    if (reducedMotion()) {
      setOrder((o) => deckOrder(o, dir))
      return
    }
    busy.current = true
    if (dir > 0) {
      setLeaving(order[0])
      window.setTimeout(() => {
        setOrder((o) => deckOrder(o, 1))
        setLeaving(-1)
        busy.current = false
      }, 380)
    } else {
      setOrder((o) => deckOrder(o, -1))
      window.setTimeout(() => (busy.current = false), 420)
    }
  }

  const slot = (pos: number) => {
    if (pos === 0) return { r: 0, x: 0, y: 0, o: 1 }
    if (pos === 1) return { r: -6, x: -5, y: 6, o: 1 }
    return { r: 6, x: 5, y: 10, o: 1 }
  }

  return (
    <section className="hat-sec hat-words" id="hat-words" aria-label="Kind words">
      <div className="hat-words-grid">
        <div className="hat-rise">
          <span className="hat-label">Kind words</span>
          <h2 className="hat-words-h">
            Notes from people I have <em>built with</em>.
          </h2>
          <div className="hat-deal">
            <button type="button" className="hat-arrow" aria-label="Previous note" onClick={() => deal(-1)}>
              ←
            </button>
            <span aria-live="polite">{"0" + (order[0] + 1) + " / 0" + NOTES.length}</span>
            <button type="button" className="hat-arrow" aria-label="Next note" onClick={() => deal(1)}>
              →
            </button>
          </div>
        </div>
        <div className="hat-deck hat-rise" style={{ ["--d" as string]: ".1s" } as React.CSSProperties}>
          {NOTES.map((nt, i) => {
            const pos = order.indexOf(i)
            const front = pos === 0
            const sl = slot(pos)
            const out = leaving === i
            const drag = front && !out ? dx : 0
            const tf = out
              ? "translate(70%,-4%) rotate(16deg)"
              : "translate(" + sl.x + "%," + sl.y + "px) translateX(" + drag + "px) rotate(" + (sl.r + drag / 40).toFixed(2) + "deg)"
            return (
              <figure
                key={nt.who}
                className="hat-note"
                data-front={front ? "" : undefined}
                aria-hidden={!front}
                style={{ margin: 0, zIndex: out ? 4 : 3 - pos, transform: tf, transition: drag ? "none" : undefined }}
                onPointerDown={(e) => {
                  if (!front) return
                  start.current = e.clientX
                  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
                }}
                onPointerMove={(e) => front && start.current >= 0 && setDx(e.clientX - start.current)}
                onPointerUp={() => {
                  if (start.current < 0) return
                  start.current = -1
                  const d = dx
                  setDx(0)
                  if (d > 70) deal(1)
                  else if (d < -70) deal(-1)
                }}
                onPointerCancel={() => {
                  start.current = -1
                  setDx(0)
                }}
              >
                <q>{nt.text}</q>
                <figcaption className="hat-who">
                  <i className="hat-ava" aria-hidden="true" style={{ fontStyle: "normal" }}>
                    {"C" + (i + 1)}
                  </i>
                  <span>
                    <b>{nt.who}</b>
                    <span>{nt.role}</span>
                  </span>
                </figcaption>
              </figure>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Contact: the sunset again, one email pill, a quiet link row and the full name.

function ContactSection({ fullName, sky, email }: { fullName: string; sky: string; email: string }) {
  const secRef = React.useRef(null as HTMLElement | null)
  const nameRef = React.useRef(null as HTMLSpanElement | null)
  const [value, setValue] = React.useState("")
  const [state, setState] = React.useState("idle")

  React.useEffect(() => {
    const sec = secRef.current
    const el = nameRef.current
    if (!sec || !el) return
    const fit = () => {
      const cs = getComputedStyle(sec)
      const avail = sec.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
      const c = document.createElement("canvas").getContext("2d")
      if (!c) return
      c.font = "400 100px " + SERIF
      const m = c.measureText(fullName)
      const ink = Math.abs(m.actualBoundingBoxLeft || 0) + Math.abs(m.actualBoundingBoxRight || m.width)
      // letter-spacing -.04em tightens each gap by 4px at 100px
      const adv = ink - 4 * (fullName.length - 1)
      el.style.fontSize = Math.min(fitSize(avail * 0.995, adv), 420).toFixed(2) + "px"
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(sec)
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts
    if (fonts) fonts.addEventListener("loadingdone", fit)
    return () => {
      ro.disconnect()
      if (fonts) fonts.removeEventListener("loadingdone", fit)
    }
  }, [fullName])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setState(isEmail(value) ? "sent" : "error")
  }

  return (
    <footer ref={secRef} className="hat-contact" id="hat-contact" aria-label="Contact">
      <div className="hat-sky2" aria-hidden="true" style={{ backgroundImage: "url(" + JSON.stringify(sky) + ")" }} />
      <div className="hat-glow" aria-hidden="true" />
      <div className="hat-c-in">
        <span className="hat-label hat-rise">Contact</span>
        <h2 className="hat-c-h hat-rise" style={{ ["--d" as string]: ".06s" } as React.CSSProperties}>
          Got something in mind?
          <span>Let&rsquo;s make it move.</span>
        </h2>
        <div className="hat-rise" style={{ ["--d" as string]: ".12s" } as React.CSSProperties}>
          {state === "sent" ? (
            <p className="hat-done" role="status">
              <i aria-hidden="true">✓</i>
              Thanks. I will write back within two days.
            </p>
          ) : (
            <form className="hat-form" noValidate onSubmit={submit} aria-label={"Write to " + email}>
              <input
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@company.com"
                aria-label="Your email"
                aria-invalid={state === "error"}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value)
                  if (state === "error") setState("idle")
                }}
              />
              <button type="submit" className="hat-send">
                Say hello
                <i aria-hidden="true">→</i>
              </button>
            </form>
          )}
          <p className="hat-msg" role="alert">
            {state === "error" ? "That email looks incomplete." : ""}
          </p>
        </div>
        <nav className="hat-quiet" aria-label="Footer">
          {SECTIONS.slice(0, 4).map((s) => (
            <a
              key={s.id}
              href={"#" + s.id}
              onClick={(e) => {
                e.preventDefault()
                goTo(e.currentTarget, s.id)
              }}
            >
              {s.label}
            </a>
          ))}
          <button type="button" onClick={(e) => goTo(e.currentTarget, "hat-top")}>
            Back to top ↑
          </button>
        </nav>
        <span ref={nameRef} className="hat-name" aria-hidden="true">
          {fullName}
        </span>
      </div>
    </footer>
  )
}

export default HaloArchTemplate
