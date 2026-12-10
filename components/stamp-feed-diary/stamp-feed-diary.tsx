"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"

/**
 * Stamp Feed Diary
 * A spiral-bound diary spread. The left page is cream paper with one handwritten entry;
 * the right page is a dark collage with a silver slot at the top. Out of that slot the
 * diary prints its photographs as perforated stamps, one ratchet click at a time
 * so the prints file down the page like a roll. When the roll runs out the last stamp
 * clicks off the foot of the page and a new one starts to peek out of the slot.
 * Each stamp writes its own date and note onto the left page as it prints. Hover a
 * stamp to hold the roll and read its entry, click the slot (or press Space, Enter or
 * the down arrow) to print the next click yourself.
 */

export type DiaryStamp = {
  src: string
  alt: string
  /** The handwritten date line written on the left page while this stamp prints. */
  date: string
  /** The short note under the date. */
  note: string
}

export type StampFeedDiaryProps = {
  stamps?: DiaryStamp[]
  /** The torn photo glued behind the slot on the dark page. */
  backdrop?: string
  /** The signature at the foot of the cream page. */
  signature?: string
  /** The line under the date while the roll runs; hovering a stamp swaps in that stamp's own note. */
  note?: string
  ctaLabel?: string
  ctaHref?: string
  /** Run the printer on its own clock. */
  autoplay?: boolean
  height?: string | number
  className?: string
}

const IMG = "https://kedhar-components.pages.dev/film-ridge-gallery-hero/"
const P = (n: number) => IMG + "photo-" + String(n).padStart(2, "0") + ".webp"

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Nanum+Pen+Script&display=swap"

const CLIENTS = ["Client 1", "Client 2", "Client 3"]
const SHOTS: [number, string, string][] = [
  [1, "Sailboat masts in a quiet marina at dusk", "03.02.2015"],
  [2, "Palm-leaf shadows on a white plaster wall", "07.19.2015"],
  [3, "A concrete apartment tower seen from its base", "01.08.2016"],
  [4, "A cafe front with checkerboard tiles and two chairs", "05.27.2016"],
  [5, "A woman in profile in warm window light", "11.14.2016"],
  [6, "A grid of concrete balconies from below", "04.03.2017"],
  [7, "A pedestrian in a long coat crossing an empty street", "09.21.2017"],
  [12, "A green-grey neoclassical facade behind trees", "02.10.2018"],
  [9, "A face in profile, rim-lit in the dark", "08.30.2018"],
  [10, "A sunlit lane seen through a stone archway", "03.16.2019"],
  [11, "Palm fronds against a pink dusk sky", "10.05.2019"],
  [13, "A red-brick building corner under an overcast sky", "06.22.2020"],
  [14, "A man in round sunglasses holding a coffee cup", "01.11.2021"],
  [15, "The spokes and gondolas of a small big wheel", "07.04.2021"],
  [16, "Two passers-by outside a shop window at night", "02.18.2022"],
  [17, "A lattice radio mast against an evening sky", "09.09.2022"],
  [18, "The chrome curve of an old kettle", "04.27.2023"],
  [19, "Angled balconies on a white modernist corner", "12.01.2024"],
  [20, "An old-town lane at blue hour under one lamp", "06.14.2025"],
]

const STAMPS: DiaryStamp[] = SHOTS.map(([n, alt, date], i) => ({
  src: P(n),
  alt,
  date,
  note: "Project " + String(i + 1).padStart(2, "0") + " for " + CLIENTS[i % 3],
}))

const CSS =
  ".sfd-root{position:relative;box-sizing:border-box;width:100%;overflow:hidden;container-type:size;background:#f2efe9;color:#2b2724;isolation:isolate;-webkit-font-smoothing:antialiased;font-family:'Nanum Pen Script','Segoe Print','Bradley Hand',cursive}" +
  ".sfd-root *{box-sizing:border-box}" +
  ".sfd-root img{max-width:none;display:block}" +
  ".sfd-stage{position:absolute;inset:0;outline:none;--sfd-u:min(calc(100cqh / 504),calc(50cqw / 357));--sfd-k:0;--sfd-split:50cqw}" +
  ".sfd-stage:focus-visible .sfd-slot{filter:drop-shadow(0 0 0 #fff) drop-shadow(0 0 calc(var(--sfd-u) * 3) rgba(255,255,255,.75))}" +
  ".sfd-left{position:absolute;left:0;top:0;width:var(--sfd-split);height:100%;background-color:#f2efe9;background-image:var(--sfd-fibre),radial-gradient(120% 90% at 30% 40%,rgba(255,255,255,.55),rgba(255,255,255,0) 60%),linear-gradient(90deg,rgba(0,0,0,0) calc(100% - var(--sfd-u) * 40),rgba(70,58,44,.14) calc(100% - var(--sfd-u) * 6),#f6f5f2 calc(100% - var(--sfd-u) * 6),#cfcecb);background-size:calc(var(--sfd-u) * 260) calc(var(--sfd-u) * 260),100% 100%,100% 100%}" +
  ".sfd-entry{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;text-align:center;width:calc(var(--sfd-split) - var(--sfd-u) * 60);max-width:calc(var(--sfd-u) * 300)}" +
  ".sfd-date{margin:0;font-size:calc(var(--sfd-u) * 38);line-height:1;letter-spacing:.06em;color:#2b2724;white-space:nowrap;font-variant-numeric:tabular-nums}" +
  ".sfd-roll{animation:sfd-roll .42s cubic-bezier(.2,.7,.2,1) both}" +
  ".sfd-write{animation:sfd-write .8s cubic-bezier(.45,.05,.35,1) both}" +
  ".sfd-count{margin:0 0 calc(var(--sfd-u) * 8);font-size:calc(var(--sfd-u) * 18);line-height:1;letter-spacing:.08em;color:#8a7f73;white-space:nowrap;font-variant-numeric:tabular-nums}" +
  ".sfd-note{margin:calc(var(--sfd-u) * 9) 0 0;font-size:calc(var(--sfd-u) * 21);line-height:1.05;color:#6d645b;white-space:nowrap;animation:sfd-rise .45s cubic-bezier(.2,.7,.2,1) both}" +
  ".sfd-cta{margin-top:calc(var(--sfd-u) * 20);display:inline-flex;align-items:center;gap:calc(var(--sfd-u) * 5);font-size:calc(var(--sfd-u) * 22);line-height:1;color:#2b2724;text-decoration:none;padding:calc(var(--sfd-u) * 3) calc(var(--sfd-u) * 2);background:linear-gradient(currentColor,currentColor) 0 100%/100% 1px no-repeat;transition:background-size .45s cubic-bezier(.2,.7,.2,1),color .3s ease}" +
  ".sfd-cta svg{width:calc(var(--sfd-u) * 12);height:calc(var(--sfd-u) * 12);transition:transform .45s cubic-bezier(.2,.7,.2,1)}" +
  ".sfd-cta:hover{color:#8a3b22;background-size:0 1px;background-position:100% 100%}" +
  ".sfd-cta:hover svg{transform:translate(calc(var(--sfd-u) * 2),calc(var(--sfd-u) * -2))}" +
  ".sfd-cta:focus-visible{outline:1.5px solid #2b2724;outline-offset:3px;border-radius:2px}" +
  ".sfd-sign{position:absolute;left:50%;bottom:calc(var(--sfd-u) * 14);transform:translateX(-50%);margin:0;font-size:calc(var(--sfd-u) * 17);line-height:1;letter-spacing:.04em;color:#4a433d;white-space:nowrap}" +
  ".sfd-right{position:absolute;left:var(--sfd-split);top:0;right:0;height:100%;overflow:hidden;background-color:#2a2a2b;background-image:radial-gradient(90% 70% at 50% 35%,rgba(255,255,255,.05),rgba(0,0,0,0) 70%),radial-gradient(140% 100% at 50% 50%,rgba(0,0,0,0) 55%,rgba(0,0,0,.45)),repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,rgba(0,0,0,0) 1px 3px),repeating-linear-gradient(90deg,rgba(0,0,0,.16) 0 1px,rgba(0,0,0,0) 1px 3px),var(--sfd-dust);background-size:100% 100%,100% 100%,auto,auto,calc(var(--sfd-u) * 220) calc(var(--sfd-u) * 220);box-shadow:inset calc(var(--sfd-u) * 6) 0 calc(var(--sfd-u) * 10) rgba(0,0,0,.45)}" +
  ".sfd-comp{position:absolute;left:50%;top:0;bottom:0;width:calc(var(--sfd-u) * 360);transform:translateX(-50%)}" +
  ".sfd-glue{position:absolute;left:calc(var(--sfd-u) * 115);top:calc(var(--sfd-u) * -6);width:calc(var(--sfd-u) * 136);height:calc(var(--sfd-u) * 330);clip-path:polygon(0 0,100% 0,98% 6%,100% 13%,97% 22%,99% 31%,96% 40%,98% 52%,95% 63%,97% 74%,94% 86%,96% 100%,4% 100%,2% 88%,5% 77%,1% 66%,4% 54%,0 42%,3% 31%,1% 20%,4% 9%);-webkit-mask:linear-gradient(#000 58%,rgba(0,0,0,.4) 80%,rgba(0,0,0,0));mask:linear-gradient(#000 58%,rgba(0,0,0,.4) 80%,rgba(0,0,0,0));opacity:.82}" +
  ".sfd-glue img{width:100%;height:100%;object-fit:cover;object-position:50% 30%;filter:grayscale(1) contrast(.92) brightness(.92)}" +
  ".sfd-ghost{position:absolute;left:calc(var(--sfd-u) * 16);top:calc(var(--sfd-u) * 120);width:calc(var(--sfd-u) * 70);height:calc(var(--sfd-u) * 150);background:rgba(190,190,190,.08);filter:blur(calc(var(--sfd-u) * 6))}" +
  ".sfd-feed{position:absolute;left:calc(var(--sfd-u) * 70);top:calc(var(--sfd-u) * 47);width:calc(var(--sfd-u) * 220);bottom:0;overflow:hidden}" +
  ".sfd-feed::before{content:'';position:absolute;left:0;right:0;top:0;height:calc(var(--sfd-u) * 9);background:linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,0));z-index:2;pointer-events:none}" +
  ".sfd-track{position:absolute;left:0;top:0;width:100%;height:0;transform:translate3d(0,calc(var(--sfd-s,0) * var(--sfd-u)),0);will-change:transform}" +
  ".sfd-print{position:absolute;left:calc(var(--sfd-u) * 17.5);width:calc(var(--sfd-u) * 185);height:calc(var(--sfd-u) * 230);filter:drop-shadow(0 calc(var(--sfd-u) * 5) calc(var(--sfd-u) * 6) rgba(0,0,0,.55));transition:transform .55s cubic-bezier(.2,.7,.2,1),filter .55s ease;cursor:zoom-in}" +
  ".sfd-print:hover{transform:translateY(calc(var(--sfd-u) * -4)) rotate(-1.4deg);filter:drop-shadow(0 calc(var(--sfd-u) * 12) calc(var(--sfd-u) * 12) rgba(0,0,0,.6))}" +
  ".sfd-stamp{position:absolute;inset:0;background:#1c1819;--sfd-r:calc(var(--sfd-u) * 5.2);-webkit-mask:radial-gradient(var(--sfd-r),#0000 98%,#000) round calc(-1.5 * var(--sfd-r)) calc(-1.5 * var(--sfd-r))/calc(3 * var(--sfd-r)) calc(3 * var(--sfd-r)),linear-gradient(#000 0 0) no-repeat 50%/calc(100% - 3 * var(--sfd-r)) calc(100% - 3 * var(--sfd-r));mask:radial-gradient(var(--sfd-r),#0000 98%,#000) round calc(-1.5 * var(--sfd-r)) calc(-1.5 * var(--sfd-r))/calc(3 * var(--sfd-r)) calc(3 * var(--sfd-r)),linear-gradient(#000 0 0) no-repeat 50%/calc(100% - 3 * var(--sfd-r)) calc(100% - 3 * var(--sfd-r))}" +
  ".sfd-photo{position:absolute;left:calc(var(--sfd-u) * 15);right:calc(var(--sfd-u) * 15);top:calc(var(--sfd-u) * 15);bottom:calc(var(--sfd-u) * 18);overflow:hidden;background:#3a3430;box-shadow:0 0 0 calc(var(--sfd-u) * 1.2) #0e0c0c}" +
  ".sfd-photo img{width:100%;height:100%;object-fit:cover;filter:grayscale(1) sepia(.42) contrast(1.06) brightness(.97);pointer-events:none;-webkit-user-drag:none}" +
  ".sfd-photo::after{content:'';position:absolute;inset:0;background:radial-gradient(120% 95% at 50% 45%,rgba(0,0,0,0) 55%,rgba(30,20,10,.38));pointer-events:none}" +
  ".sfd-stub{position:absolute;left:calc(var(--sfd-u) * 32.5);width:calc(var(--sfd-u) * 155);height:calc(var(--sfd-u) * 24);background:linear-gradient(90deg,rgba(205,205,205,.08),rgba(225,225,225,.17) 45%,rgba(205,205,205,.07));filter:blur(calc(var(--sfd-u) * .6));--sfd-r:calc(var(--sfd-u) * 4);-webkit-mask:radial-gradient(var(--sfd-r),#0000 98%,#000) round calc(-1.5 * var(--sfd-r)) calc(-1.5 * var(--sfd-r))/calc(3 * var(--sfd-r)) calc(3 * var(--sfd-r)),linear-gradient(#000 0 0) no-repeat 50%/calc(100% - 3 * var(--sfd-r)) calc(100% - 3 * var(--sfd-r));mask:radial-gradient(var(--sfd-r),#0000 98%,#000) round calc(-1.5 * var(--sfd-r)) calc(-1.5 * var(--sfd-r))/calc(3 * var(--sfd-r)) calc(3 * var(--sfd-r)),linear-gradient(#000 0 0) no-repeat 50%/calc(100% - 3 * var(--sfd-r)) calc(100% - 3 * var(--sfd-r));pointer-events:none}" +
  ".sfd-slot{position:absolute;left:calc(var(--sfd-u) * 45);top:calc(var(--sfd-u) * 25);width:calc(var(--sfd-u) * 270);height:calc(var(--sfd-u) * 48);padding:0;margin:0;border:0;background:none;cursor:pointer;z-index:3;transform:translateY(calc(var(--sfd-k) * var(--sfd-u) * .9));filter:drop-shadow(0 calc(var(--sfd-u) * 3) calc(var(--sfd-u) * 3) rgba(0,0,0,.55));transition:filter .3s ease}" +
  ".sfd-slot svg{display:block;width:100%;height:100%;overflow:visible}" +
  ".sfd-slot:hover{filter:drop-shadow(0 calc(var(--sfd-u) * 3) calc(var(--sfd-u) * 3) rgba(0,0,0,.55)) brightness(1.08)}" +
  ".sfd-slot:focus-visible{outline:none;filter:drop-shadow(0 0 calc(var(--sfd-u) * 3) rgba(255,255,255,.8))}" +
  ".sfd-bind{position:absolute;left:var(--sfd-split);top:0;width:0;height:100%;z-index:4;pointer-events:none}" +
  ".sfd-rings{position:absolute;left:calc(var(--sfd-u) * -36);top:50%;transform:translateY(-50%);width:calc(var(--sfd-u) * 80);display:flex;flex-direction:column}" +
  ".sfd-ring{flex:none;width:calc(var(--sfd-u) * 80);height:calc(var(--sfd-u) * 45.4);display:flex;align-items:center}" +
  ".sfd-ring svg{width:calc(var(--sfd-u) * 80);height:calc(var(--sfd-u) * 28);overflow:visible}" +
  ".sfd-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
  "@keyframes sfd-write{from{clip-path:inset(-20% 100% -30% 0)}to{clip-path:inset(-20% -5% -30% 0)}}" +
  "@keyframes sfd-roll{from{opacity:0;letter-spacing:.14em;filter:blur(1.2px)}to{opacity:1;letter-spacing:.06em;filter:none}}" +
  "@keyframes sfd-rise{from{opacity:0;transform:translateY(calc(var(--sfd-u) * 5))}to{opacity:1;transform:none}}" +
  "@container (max-aspect-ratio:4/5){" +
  ".sfd-stage{--sfd-u:min(calc(62cqh / 504),calc(100cqw / 382));--sfd-split:38cqh}" +
  ".sfd-left{width:100%;height:var(--sfd-split);background-image:var(--sfd-fibre),radial-gradient(120% 90% at 30% 40%,rgba(255,255,255,.55),rgba(255,255,255,0) 60%),linear-gradient(180deg,rgba(0,0,0,0) calc(100% - var(--sfd-u) * 40),rgba(70,58,44,.14) calc(100% - var(--sfd-u) * 6),#f6f5f2 calc(100% - var(--sfd-u) * 6),#cfcecb)}" +
  ".sfd-entry{top:44%;width:calc(100cqw - 32px);max-width:none}" +
  ".sfd-sign{bottom:calc(var(--sfd-u) * 50)}" +
  ".sfd-right{left:0;top:var(--sfd-split);height:auto;bottom:0;box-shadow:inset 0 calc(var(--sfd-u) * 6) calc(var(--sfd-u) * 10) rgba(0,0,0,.45)}" +
  ".sfd-comp{top:calc(var(--sfd-u) * 10)}" +
  ".sfd-bind{left:0;top:var(--sfd-split);width:100%;height:0}" +
  ".sfd-rings{left:50%;top:calc(var(--sfd-u) * -36);transform:translateX(-50%);width:auto;height:calc(var(--sfd-u) * 80);flex-direction:row}" +
  ".sfd-ring{width:calc(var(--sfd-u) * 45.4);height:calc(var(--sfd-u) * 80);justify-content:center}" +
  ".sfd-ring svg{flex:none;transform:rotate(90deg)}" +
  "}" +
  "@media (prefers-reduced-motion:reduce){.sfd-roll,.sfd-write,.sfd-note{animation:none}.sfd-print,.sfd-cta,.sfd-cta svg{transition:none}}"

// Paper fibre for the cream page and dust for the dark one, as tiny SVG noise tiles.
const FIBRE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='260'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' seed='7'/%3E%3CfeColorMatrix values='0 0 0 0 .42 0 0 0 0 .3 0 0 0 0 .22 0 0 0 -24 7.1'/%3E%3C/filter%3E%3Crect width='260' height='260' filter='url(%23f)'/%3E%3C/svg%3E\")"
const DUST =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='d'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.7' numOctaves='2' seed='3'/%3E%3CfeColorMatrix values='0 0 0 0 .7 0 0 0 0 .7 0 0 0 0 .7 0 0 0 -30 6.4'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23d)'/%3E%3C/svg%3E\")"

// #region feed
/** Reference units: the source page is 504 px tall; every distance below is in those pixels. */
export const PAGE_H = 504
/** The slit line the stamps come out of. */
export const SLIT = 47
export const PRINT_H = 230
/** One stamp plus the gap to the next one. */
export const PITCH = 264
/**
 * Ratchet clicks. The strip keeps a near-constant pace of about 265 units/s, so a new stamp
 * shows every second: short clicks while the roll runs fast, longer ones at the steady pace.
 */
export const CLICK_FAST = 67
export const CLICK = 93

export type Seg = { t0: number; d: number; s0: number; s1: number; kind: "click" | "out" }
export type Feed = { segs: Seg[]; cycle: number; end: number }

/**
 * The printer's clock, measured from the reference at 30 fps by tracking the warm sepia
 * of the stamps row by row. The first stamp peeks out of the slot; at 0.3 s the roll
 * starts clicking fast (a 67-unit click every 0.25 s, 17 clicks), then settles into
 * its steady pace (a 93-unit click every 0.367 s); either way a new stamp shows every second. It keeps clicking until the last stamp
 * has left the foot of the page, holds the empty page for a beat, and starts a new roll.
 * `pageH` is the dark page's height in reference units, so the roll always clears it.
 */
export function buildFeed(n: number, pageH: number = PAGE_H): Feed {
  const segs: Seg[] = []
  let s = 0
  let t = 0
  const add = (t0: number, d: number, ds: number, kind: Seg["kind"]) => {
    segs.push({ t0, d, s0: s, s1: s + ds, kind })
    s += ds
    t = t0 + d
  }
  // The first stamp eases into its peek (the page is empty at the wrap), then the clicks.
  add(0, 0.3, 34, "out")
  for (let i = 0; i < 17; i++) add(0.3 + 0.25 * i, 0.19, CLICK_FAST, "click")
  let tc = 4.633
  const lastTop = () => s - (n - 1) * PITCH - PRINT_H
  // Keep clicking until the last stamp has left the foot of the page.
  while (lastTop() < Math.max(pageH, PAGE_H) - SLIT + 8) {
    add(tc, 0.2, CLICK, "click")
    tc += 0.367
  }
  return { segs, cycle: t + 0.66, end: s }
}

const easeClick = (p: number) => 0.5 - Math.cos(Math.PI * p) / 2
const ease = (k: Seg["kind"], p: number) =>
  k === "click" ? easeClick(p) : 1 - Math.pow(1 - p, 3)

/** How far the roll has come out of the slot at time t (seconds into the cycle). */
export function feedAt(f: Feed, t: number): number {
  for (const g of f.segs) {
    if (t < g.t0) return g.s0
    if (t < g.t0 + g.d) return g.s0 + (g.s1 - g.s0) * ease(g.kind, (t - g.t0) / g.d)
  }
  return f.end
}

/** The segment in progress at t, if any. */
export function segAt(f: Feed, t: number): Seg | null {
  for (const g of f.segs) if (t >= g.t0 && t < g.t0 + g.d) return g
  return null
}

/** When the next click starts after t; past the last click, the next cycle (time 0). */
export function nextClick(f: Feed, t: number): number {
  for (const g of f.segs) if (g.kind === "click" && g.t0 > t + 1e-6) return g.t0
  return f.cycle
}

/** The stamp being printed, or last printed, when the roll has come out s units. */
export function entryAt(s: number, n: number): number {
  return Math.max(0, Math.min(n - 1, Math.floor((s - 10) / PITCH)))
}
// #endregion

// One coil of the binding: a punched hole in each page and a doubled wire between them.
// The viewBox is in reference pixels; the page split sits at x = 36.
const WIRES = ["M9.5 10.6C20 5.2 52 4.6 70.5 9.8", "M9.5 18.4C20 13 52 12.4 70.5 17.6"]
function Ring() {
  return (
    <svg viewBox="0 0 80 28" aria-hidden="true">
      {[11, 69].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy="14.6" rx="6.4" ry="7.4" fill={cx < 36 ? "rgba(70,58,44,.22)" : "rgba(255,255,255,.08)"} />
          <ellipse cx={cx} cy="14.2" rx="5.6" ry="6.6" fill="#070707" />
          <ellipse cx={cx + 0.8} cy="15.4" rx="3.6" ry="4.2" fill="#000" />
        </g>
      ))}
      {WIRES.map((d) => (
        <g key={d}>
          <path d={d} fill="none" stroke="rgba(20,16,12,.32)" strokeWidth="3.4" transform="translate(.8 2.2)" />
          <path d={d} fill="none" stroke="#55585c" strokeWidth="3.6" strokeLinecap="round" />
          <path d={d} fill="none" stroke="#c9ccd0" strokeWidth="2.4" strokeLinecap="round" />
          <path d={d} fill="none" stroke="#fff" strokeWidth=".9" strokeLinecap="round" transform="translate(0 -.7)" opacity=".85" />
        </g>
      ))}
      {[11, 69].map((cx) => (
        <path key={"lip" + cx} d={"M" + (cx - 4.6) + " 19.2Q" + cx + " 22.6 " + (cx + 4.6) + " 19.2"} fill="none" stroke="#070707" strokeWidth="2.2" opacity=".85" />
      ))}
    </svg>
  )
}

function Slot() {
  return (
    <svg viewBox="0 0 270 48" aria-hidden="true">
      <defs>
        <linearGradient id="sfd-metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f5f6" />
          <stop offset=".18" stopColor="#d4d7da" />
          <stop offset=".5" stopColor="#a9adb2" />
          <stop offset=".78" stopColor="#c9ccd0" />
          <stop offset="1" stopColor="#7d8186" />
        </linearGradient>
        <linearGradient id="sfd-sheen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".35" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".6" stopColor="#fff" stopOpacity=".1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M9 0H261A9 9 0 0 1 270 9V39A9 9 0 0 1 261 48H232A6 6 0 0 1 226 42V31A6 6 0 0 0 220 25H50A6 6 0 0 0 44 31V42A6 6 0 0 1 38 48H9A9 9 0 0 1 0 39V9A9 9 0 0 1 9 0Z"
        fill="url(#sfd-metal)"
        stroke="#6c7075"
        strokeWidth=".8"
      />
      <path d="M10 2.6H260" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" opacity=".85" />
      <rect x="8" y="3" width="254" height="9" rx="4.5" fill="url(#sfd-sheen)" />
      <rect x="30" y="17.4" width="210" height="4.6" rx="2.3" fill="#1b1c1e" />
      <rect x="30" y="21.2" width="210" height="1.2" rx=".6" fill="#fff" opacity=".55" />
    </svg>
  )
}

export default function StampFeedDiary({
  stamps = STAMPS,
  backdrop = P(8),
  signature = "Kedhareswer",
  note = "for Client 1, Client 2 & Client 3",
  ctaLabel = "write to me",
  ctaHref = "mailto:kedhareswer.12110626@gmail.com",
  autoplay = true,
  height = "min(100svh, 900px)",
  className,
}: StampFeedDiaryProps) {
  const rootRef = useRef(null as HTMLElement | null)
  const stageRef = useRef(null as HTMLDivElement | null)
  const rightRef = useRef(null as HTMLDivElement | null)
  const trackRef = useRef(null as HTMLDivElement | null)
  const probeRef = useRef(null as HTMLDivElement | null)
  const api = useRef({ next: () => {}, hover: (_i: number | null) => {} })
  const [entry, setEntry] = useState({ i: 0, cycle: 0 })
  const [hovered, setHovered] = useState(null as number | null)
  const n = stamps.length

  useEffect(() => {
    const root = rootRef.current
    const stage = stageRef.current
    const track = trackRef.current
    const right = rightRef.current
    const probe = probeRef.current
    if (!root || !stage || !track || !right || !probe || n === 0) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const playing = autoplay && !reduced
    const st = {
      feed: buildFeed(n),
      t: 0,
      cycle: 0,
      last: performance.now(),
      visible: true,
      hover: null as number | null,
      tween: null as null | { from: number; to: number; t0: number },
      shown: -1,
      raf: 0,
    }

    const measure = () => {
      const u = probe.offsetWidth / 100
      if (u > 0) {
        const keep = st.t / st.feed.cycle
        st.feed = buildFeed(n, right.clientHeight / u)
        if (st.t > 0) st.t = Math.min(keep * st.feed.cycle, st.feed.cycle)
      }
    }
    measure()
    // Without its own clock the diary rests with two stamps out and the third on its way.
    if (!playing) {
      const goal = 2 * PITCH + PRINT_H + 2 * CLICK
      for (const g of st.feed.segs) if (g.kind === "click" && g.s1 >= goal) { st.t = g.t0 + g.d; break }
    }

    const paint = () => {
      const s = feedAt(st.feed, st.t)
      track.style.setProperty("--sfd-s", s.toFixed(2))
      const g = segAt(st.feed, st.t)
      const k = g && g.kind === "click" ? Math.sin(Math.PI * ((st.t - g.t0) / g.d)) : 0
      stage.style.setProperty("--sfd-k", k.toFixed(3))
      const i = entryAt(s, n)
      if (i !== st.shown) {
        st.shown = i
        setEntry({ i, cycle: st.cycle })
      }
    }

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - st.last) / 1000)
      st.last = now
      if (st.visible && !document.hidden) {
        if (st.tween) {
          // A manual click while the clock is still: glide to the next hold.
          const p = Math.min(1, (now - st.tween.t0) / 220)
          st.t = st.tween.from + (st.tween.to - st.tween.from) * p
          if (p >= 1) st.tween = null
        } else {
          const mid = segAt(st.feed, st.t)
          if (playing && (st.hover === null || (mid && mid.kind === "click"))) {
            let nt = st.t + dt
            // Hold on a stamp the pointer rests on: finish the click in progress, then stop.
            if (st.hover !== null && mid && nt >= mid.t0 + mid.d) nt = mid.t0 + mid.d
            st.t = nt
            if (st.t >= st.feed.cycle) {
              st.t -= st.feed.cycle
              st.cycle++
            }
          }
        }
        paint()
      }
      st.raf = requestAnimationFrame(tick)
    }

    api.current.next = () => {
      st.hover = null
      const at = st.tween ? st.tween.to : st.t
      let start = nextClick(st.feed, at)
      if (start >= st.feed.cycle) {
        st.t = 0
        st.cycle++
        st.tween = null
        start = nextClick(st.feed, 0)
      }
      const g = st.feed.segs.find((x) => x.t0 === start)
      if (!g) return
      if (playing) {
        // Jumping the clock to a click's start is seamless: the roll holds still until then.
        st.tween = null
        st.t = g.t0
      } else if (reduced) {
        st.t = g.t0 + g.d
      } else {
        st.t = g.t0
        st.tween = { from: g.t0, to: g.t0 + g.d, t0: performance.now() }
      }
      paint()
    }
    api.current.hover = (i) => {
      st.hover = i
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.target !== stage && !(e.target instanceof HTMLButtonElement && stage.contains(e.target))) return
      if (e.key === "ArrowDown" || e.key === " " || e.key === "Enter") {
        if (e.target instanceof HTMLButtonElement && e.key !== "ArrowDown") return
        e.preventDefault()
        api.current.next()
      }
    }
    stage.addEventListener("keydown", onKey)
    const io = new IntersectionObserver(([en]) => {
      st.visible = en.isIntersecting
    })
    io.observe(root)
    const ro = new ResizeObserver(measure)
    ro.observe(right)
    const onVis = () => {
      st.last = performance.now()
    }
    document.addEventListener("visibilitychange", onVis)
    paint()
    st.raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(st.raf)
      io.disconnect()
      ro.disconnect()
      document.removeEventListener("visibilitychange", onVis)
      stage.removeEventListener("keydown", onKey)
    }
  }, [n, autoplay])

  const shownIndex = hovered ?? entry.i
  const shown = stamps[Math.min(shownIndex, n - 1)]
  const key = hovered !== null ? "h" + hovered : "e" + entry.cycle + "-" + entry.i
  const vars = { height, "--sfd-fibre": FIBRE, "--sfd-dust": DUST } as CSSProperties

  return (
    <section
      ref={rootRef}
      className={"sfd-root" + (className ? " " + className : "")}
      style={vars}
      aria-label="A diary that prints its photographs as stamps"
    >
      <link rel="stylesheet" href={FONT_HREF} />
      <style>{CSS}</style>
      <div
        ref={stageRef}
        className="sfd-stage"
        tabIndex={0}
        aria-label="Stamp diary. Press Space or the down arrow to print the next click."
      >
        <div ref={probeRef} aria-hidden="true" style={{ position: "absolute", width: "calc(var(--sfd-u) * 100)", height: 0, visibility: "hidden" }} />
        <div className="sfd-left">
          {shown ? (
            <div className="sfd-entry">
              <p className="sfd-count">
                {"no. " + String(shownIndex + 1).padStart(2, "0") + " / " + String(n).padStart(2, "0")}
              </p>
              <p key={"d" + key} className={"sfd-date " + (hovered !== null ? "sfd-write" : "sfd-roll")}>
                {shown.date}
              </p>
              <p key={hovered !== null ? "n" + key : "n-rest"} className="sfd-note">
                {hovered !== null ? shown.note : note}
              </p>
              <a className="sfd-cta" href={ctaHref}>
                {ctaLabel}
                <svg viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            </div>
          ) : null}
          <p className="sfd-sign">{signature}</p>
        </div>
        <div ref={rightRef} className="sfd-right">
          <div className="sfd-comp">
            <div className="sfd-ghost" aria-hidden="true" />
            <div className="sfd-glue" aria-hidden="true">
              <img src={backdrop} alt="" width={136} height={330} draggable={false} />
            </div>
            <div className="sfd-feed">
              <div ref={trackRef} className="sfd-track">
                {stamps.map((p, i) => (
                  <div key={p.src + i}>
                    <div
                      className="sfd-print"
                      style={{ top: "calc(var(--sfd-u) * " + -(i * PITCH + PRINT_H) + ")" }}
                      onPointerEnter={() => {
                        setHovered(i)
                        api.current.hover(i)
                      }}
                      onPointerLeave={() => {
                        setHovered(null)
                        api.current.hover(null)
                      }}
                    >
                      <div className="sfd-stamp" />
                      <div className="sfd-photo">
                        <img src={p.src} alt={p.alt} width={155} height={197} loading={i < 4 ? "eager" : "lazy"} draggable={false} />
                      </div>
                    </div>
                    <div className="sfd-stub" style={{ top: "calc(var(--sfd-u) * " + (-(i * PITCH) + 6) + ")" }} aria-hidden="true" />
                  </div>
                ))}
              </div>
            </div>
            <button type="button" className="sfd-slot" aria-label="Print the next click" onClick={() => api.current.next()}>
              <Slot />
            </button>
          </div>
        </div>
        <div className="sfd-bind" aria-hidden="true">
          <div className="sfd-rings">
            {Array.from({ length: 40 }, (_, i) => (
              <div key={i} className="sfd-ring">
                <Ring />
              </div>
            ))}
          </div>
        </div>
        <span className="sfd-sr">{shown ? shown.date + ", " + shown.note : ""}</span>
      </div>
    </section>
  )
}
