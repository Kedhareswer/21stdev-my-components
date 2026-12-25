"use client"

import { useEffect, useRef, useState } from "react"
import type { CSSProperties, ReactNode } from "react"

// Glass Bento Grid: nine dark glass tiles on a near-black surface. Light travels round the inside of every tile,
// and every tile keeps itself busy: a jar with real physics, a countdown, a voice note typing itself out.
// Everything is drawn in CSS and inline SVG; no images, no dependencies beyond React.

// #region heat
// A habit grid with exactly `on` filled days, column-major (index = column * rows + row).
export function heat(cols: number, rows: number, on: number, seed: number): number[] {
  let s = seed >>> 0
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
  const n = cols * rows
  const score: number[] = []
  for (let i = 0; i < n; i++) score.push(rnd() + 0.4 * Math.sin((Math.floor(i / rows) / (cols - 1)) * Math.PI))
  const order = score.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0])
  const out: number[] = new Array(n).fill(0)
  for (let k = 0; k < Math.min(on, n); k++) out[order[k][1]] = 1
  return out
}
// #endregion

const COLS = 16
const ROWS = 7
const SHIPPED = 52
const CELLS = heat(COLS, ROWS, SHIPPED, 11)
const NIGHTS = [0, 1, 3, 5, 6, 8]
const TOKEN_COLOURS = ["#f7b733", "#f2703a", "#4b8ef5", "#f062a8", "#9a6bf2", "#35c4ad"]

// #region jar
// Round tokens in a jar, in the jar drawing's own units. Position Verlet, one fixed step per call.
export const R = 11.4
const LEFT = 16, RIGHT = 134, FLOOR = 198, ROOF = 54, BEND = 22, NECK_L = 43, NECK_R = 107
export type Token = { x: number; y: number; px: number; py: number; a: number; inside: boolean; on: boolean }
export function pour(k: number): Token {
  const x = 64 + ((k * 37) % 23), y = -20 - k * 19
  return { x, y, px: x, py: y, a: (k * 71) % 360, inside: false, on: true }
}
// advances the tokens by 1/120 s and returns the fastest one's travel
export function step(ts: Token[]): number {
  for (const t of ts) {
    if (!t.on) continue
    const vx = (t.x - t.px) * 0.992, vy = Math.min(6, (t.y - t.py) * 0.996 + 0.075)
    t.px = t.x
    t.py = t.y
    t.x += vx
    t.y += vy
  }
  for (let n = 0; n < 10; n++) {
    for (let i = 0; i < ts.length; i++) {
      const p = ts[i]
      if (!p.on) continue
      for (let j = i + 1; j < ts.length; j++) {
        const q = ts[j]
        if (!q.on) continue
        const dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy
        if (d2 >= 4 * R * R) continue
        const d = Math.sqrt(d2) || 0.01, push = ((2 * R - d) / d) * 0.5
        p.x -= dx * push
        p.y -= dy * push
        q.x += dx * push
        q.y += dy * push
      }
    }
    for (const t of ts) if (t.on) hold(t)
  }
  let top = 0
  for (const t of ts) {
    if (!t.on) continue
    // friction: contact eats a little speed, and most of what is left once a token barely moves
    let vx = t.x - t.px, vy = t.y - t.py
    const v = Math.hypot(vx, vy)
    if (v < 0.09) {
      vx *= 0.6
      vy *= 0.6
      t.px = t.x - vx
      t.py = t.y - vy
    }
    t.a += (vx / R) * 57.3
    top = Math.max(top, Math.hypot(vx, vy))
  }
  return top
}
function hold(t: Token) {
  if (!t.inside) {
    t.x = Math.min(NECK_R - R, Math.max(NECK_L + R, t.x))
    if (t.y > ROOF + R) t.inside = true
    return
  }
  if (t.y < ROOF + R) t.y = ROOF + R
  if (t.y > FLOOR - R) t.y = FLOOR - R
  if (t.x < LEFT + R) t.x = LEFT + R
  if (t.x > RIGHT - R) t.x = RIGHT - R
  // the glass bends at all four corners
  const cx = Math.min(RIGHT - BEND, Math.max(LEFT + BEND, t.x)), cy = Math.min(FLOOR - BEND, Math.max(ROOF + BEND, t.y))
  const dx = t.x - cx, dy = t.y - cy, d = Math.hypot(dx, dy)
  if (dx && dy && d > BEND - R) {
    t.x = cx + (dx / d) * (BEND - R)
    t.y = cy + (dy / d) * (BEND - R)
  }
}
// throws every token upwards; `force` 1 reaches the shoulder of the jar
export function toss(ts: Token[], force: number, seed: number) {
  ts.forEach((t, k) => {
    const n = Math.sin((k + 1) * 12.9898 + seed * 78.233) * 43758.5453, r = n - Math.floor(n)
    t.px = t.x - (r - 0.5) * 3.4 * force
    t.py = t.y + (1.7 + r * 2.1) * force
  })
}
// #endregion
const BASE = 22 // tokens already in the jar; each finished task adds one
const SHIPPED_BEFORE = 63
const TASKS = ["Measure the reference", "Build the Client 1 hero", "Review motion frame by frame", "Publish Project 02"]
// which cards each dock button keeps lit; an empty list lights everything
const GROUPS = [[], ["jar", "cons", "late"], ["tasks", "time", "done"], ["quote", "voice", "note"]]
const SAYS: [string, number][] = [["One more pass", 9], ["Ship it tonight", 14], ["Just a nudge left", 6]]
const NOTES = ["Your best builds start from a reference.", "You ship more on days that start early.", "Tuesdays are your longest streak."]
const HEARD = ["Remind me to ask Client 1 for feedback on the hero", "Move the Client 2 review to four, and send the link", "Project 02 needs one more pass on the footer"].map((t) => t.split(" "))
const DOCK = ["Everything", "Patterns", "Today", "Voice notes"]

const CSS =
  ".gbg-root{position:relative;width:100%;overflow:hidden;container-type:size;isolation:isolate;color:#f5efed;" +
  "background:radial-gradient(55% 50% at 12% -6%,rgba(214,108,62,.13),rgba(214,108,62,0) 72%),radial-gradient(50% 46% at 104% 104%,rgba(112,88,206,.1),rgba(112,88,206,0) 72%),#060506;" +
  "font-family:Inter,'SF Pro Display','Segoe UI Variable Display','Segoe UI','Helvetica Neue',system-ui,sans-serif;font-weight:400;line-height:1.2;text-align:left;-webkit-font-smoothing:antialiased;" +
  "--gbg-step:.085s}" +
  ".gbg-root,.gbg-root *,.gbg-root *::before,.gbg-root *::after{box-sizing:border-box}" +
  ".gbg-stage{position:absolute;inset:0;--u:min(calc(100cqw / 144),calc(100cqh / 90));font-size:calc(var(--u) * 1.3);display:flex}" +
  ".gbg-surface{position:relative;flex:1;min-width:0;display:flex;flex-direction:column}" +
  ".gbg-scroll{flex:1;min-height:0;display:flex;flex-direction:column;padding:calc(var(--u) * 3.2) calc(var(--u) * 3.2) 0}" +
  ".gbg-head{flex:none;height:calc(var(--u) * 4);margin-bottom:calc(var(--u) * 2);display:flex;align-items:center;justify-content:space-between;padding:0 calc(var(--u) * .6)}" +
  ".gbg-hello{font-size:calc(var(--u) * 2.7);font-weight:300;letter-spacing:-.01em}" +
  ".gbg-hello b{font-weight:300;color:rgba(255,255,255,.5)}" +
  ".gbg-grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(8,minmax(0,1fr)) repeat(4,calc(var(--u) * 10));grid-template-rows:repeat(6,minmax(0,1fr));gap:calc(var(--u) * 1.6)}" +
  // the glass tile: colour, then a dark core that leaves the colour at the rim, then the rim itself
  ".gbg-card{position:relative;min-width:0;min-height:0;overflow:hidden;display:flex;flex-direction:column;padding:calc(var(--u) * 2.2);border-radius:calc(var(--u) * 2.7);" +
  "--g1:236,126,76;--g2:112,46,28;--g3:222,74,92;--gl:255,170,120;--deep:.74;--turn:13s;" +
  "background:rgb(var(--g2));box-shadow:0 0 calc(var(--u) * 3.4) calc(var(--u) * -1.3) rgba(var(--g1),.6);" +
  "opacity:0;transform:translateY(calc(var(--u) * 2.2)) scale(.955);" +
  "transition:opacity .7s cubic-bezier(.2,.7,.2,1) calc(var(--i) * var(--gbg-step)),transform 1s cubic-bezier(.2,.8,.2,1) calc(var(--i) * var(--gbg-step))}" +
  ".gbg-in .gbg-card{opacity:1;transform:translateY(0) scale(1)}" +
  // the light: a dark veil lifts off each tile (opacity only, so it stays on the compositor)
  ".gbg-card>.gbg-veil{position:absolute;inset:0;z-index:3;border-radius:inherit;pointer-events:none;background:#080608;opacity:.86;transition:opacity .9s ease calc(var(--i) * var(--gbg-step) + var(--gbg-lag,.32s))}" +
  ".gbg-in .gbg-card>.gbg-veil{opacity:0}" +
  ".gbg-in .gbg-card[data-off]>.gbg-veil{opacity:.74}" +
  ".gbg-live{--gbg-step:.028s;--gbg-lag:0s}" +
  ".gbg-in .gbg-card[data-off]{transform:translateY(0) scale(.965)}" +
  // the material: three fields of colour circle the tile behind a dark, soft-edged core, so light runs round the rim
  ".gbg-card>.gbg-fx{position:absolute;inset:0;z-index:0;border-radius:inherit;overflow:hidden;pointer-events:none}" +
  ".gbg-fx b{position:absolute;inset:-34%;animation:gbg-orbit var(--turn) linear infinite}" +
  ".gbg-fx b:nth-child(1){background:radial-gradient(closest-side,rgb(var(--g1)),rgba(var(--g1),.7) 40%,rgba(var(--g1),0))}" +
  ".gbg-fx b:nth-child(2){background:radial-gradient(closest-side,rgb(var(--g3)),rgba(var(--g3),.7) 40%,rgba(var(--g3),0));animation-delay:calc(var(--turn) * -.46)}" +
  ".gbg-fx b:nth-child(3){inset:-6%;background:radial-gradient(closest-side,rgba(var(--gl),.95),rgba(var(--gl),.35) 45%,rgba(var(--gl),0));animation-duration:calc(var(--turn) * .72);animation-delay:calc(var(--turn) * -.2)}" +
  "@keyframes gbg-orbit{0%{transform:translate(-40%,0)}12.5%{transform:translate(-30%,-30%)}25%{transform:translate(0,-42%)}37.5%{transform:translate(30%,-30%)}50%{transform:translate(40%,0)}62.5%{transform:translate(30%,30%)}75%{transform:translate(0,42%)}87.5%{transform:translate(-30%,30%)}100%{transform:translate(-40%,0)}}" +
  // the core is only a shadow: its box sits off the tile, so the box edge never shows
  ".gbg-fx u{position:absolute;inset:calc(var(--u) * 2.9);left:calc(var(--u) * -197.1);right:calc(var(--u) * 202.9);border-radius:calc(var(--u) * 1.2);box-shadow:calc(var(--u) * 200) 0 calc(var(--u) * 1.7) calc(var(--u) * 1.75) rgba(9,6,8,var(--deep));transform-origin:calc(50% + var(--u) * 200) 50%;animation:gbg-breathe calc(var(--turn) * .55) ease-in-out infinite alternate}" +
  "@keyframes gbg-breathe{from{transform:translate(-1.2%,1.4%) scale(.985)}to{transform:translate(1.2%,-1.4%) scale(1.015)}}" +
  // the glass edge sits above the moving light
  ".gbg-card::after{content:'';position:absolute;inset:0;z-index:2;border-radius:inherit;pointer-events:none;box-shadow:inset 0 0 0 1px rgba(var(--gl),.42),inset 0 1px 0 0 rgba(255,255,255,.5),inset 0 calc(var(--u) * .5) calc(var(--u) * 1) calc(var(--u) * -.4) rgba(255,255,255,.34),inset 0 0 calc(var(--u) * .6) rgba(255,255,255,.16)}" +
  // every loop rests while the board is off screen
  ".gbg-root:not(.gbg-run) *{animation-play-state:paused!important}" +
  ".gbg-card>div,.gbg-card>svg{position:relative;z-index:1}" +
  ".gbg-c-jar{grid-column:1 / 6;grid-row:1 / 4;--deep:.64;--turn:16s;flex-direction:row;padding:calc(var(--u) * 2.6)}" +
  ".gbg-c-tasks{grid-column:6 / 9;grid-row:1 / 4;--g1:238,116,56;--g2:40,30,58;--g3:122,92,226;--gl:214,160,255;--deep:.6;--turn:14s}" +
  ".gbg-c-time{grid-column:9 / 11;grid-row:1 / 3;--g1:124,96,238;--g2:44,32,98;--g3:78,140,246;--gl:182,166,255;--deep:.66;--turn:10s;align-items:center;justify-content:center;text-align:center}" +
  ".gbg-c-done{grid-column:11 / 13;grid-row:1 / 3;--g1:58,164,108;--g2:20,66,46;--g3:168,204,84;--gl:158,240,192;--deep:.66;--turn:11s;align-items:center;justify-content:center;text-align:center}" +
  ".gbg-c-cons{grid-column:9 / 13;grid-row:3 / 7;--g1:150,66,36;--g2:14,12,15;--g3:70,40,96;--gl:120,72,56;--deep:.86;--turn:18s;padding:calc(var(--u) * 2.4)}" +
  ".gbg-c-late{grid-column:1 / 3;grid-row:4 / 7;--g1:220,84,60;--g2:92,32,44;--g3:200,88,196;--gl:255,156,196;--deep:.68;--turn:12s}" +
  ".gbg-c-quote{grid-column:3 / 6;grid-row:4 / 6;--g1:168,170,186;--g2:58,58,68;--g3:112,126,176;--gl:232,234,246;--deep:.72;--turn:15s}" +
  ".gbg-c-voice{grid-column:6 / 9;grid-row:4 / 6;--deep:.56;--turn:9s}" +
  ".gbg-c-note{grid-column:3 / 9;grid-row:6 / 7;--g1:60,172,110;--g2:24,82,54;--g3:190,206,70;--gl:200,246,160;--deep:.6;--turn:12s;border-radius:99em;padding:0 calc(var(--u) * 4);flex-direction:row;align-items:center;justify-content:space-between}" +
  ".gbg-c-note .gbg-fx u{border-radius:99em}" +
  ".gbg-lab{font-size:calc(var(--u) * 1.6);font-weight:400;color:#fbf6f4}" +
  ".gbg-sub{margin-top:calc(var(--u) * .3);font-size:calc(var(--u) * 1.35);color:rgba(255,255,255,.66)}" +
  ".gbg-big{font-size:calc(var(--u) * 6.4);font-weight:200;line-height:.9;letter-spacing:-.03em;font-variant-numeric:tabular-nums;color:#fff}" +
  ".gbg-big i{font-style:normal;font-size:.46em;margin-left:.08em;color:rgba(255,255,255,.62)}" +
  ".gbg-grow{flex:1;min-height:0}.gbg-num{display:inline-block}.gbg-jar-n .gbg-big,.gbg-end .gbg-big{margin-left:-.055em}" +
  // jar
  ".gbg-jar-l{flex:1;min-width:0;display:flex;flex-direction:column}" +
  ".gbg-jar-n{display:flex;align-items:baseline;gap:calc(var(--u) * 1.2)}" +
  ".gbg-jar-n .gbg-big{font-size:calc(var(--u) * 10.6)}" +
  ".gbg-jar-n>span{font-size:calc(var(--u) * 1.45);color:rgba(255,255,255,.68)}" +
  ".gbg-line{margin-top:calc(var(--u) * 1.6);width:calc(var(--u) * 21);height:calc(var(--u) * 1.4);display:flex;align-items:center;justify-content:space-between;background:linear-gradient(rgba(255,255,255,.22),rgba(255,255,255,.22)) center / 100% 1px no-repeat}" +
  ".gbg-line i{width:calc(var(--u) * 1.1);height:calc(var(--u) * 1.1);border-radius:50%;box-shadow:0 0 calc(var(--u) * .9) currentColor;background:currentColor}" +
  ".gbg-line i:first-child{width:calc(var(--u) * 1.4);height:calc(var(--u) * 1.4)}" +
  ".gbg-jar-r{flex:none;display:flex;align-items:flex-end;padding-right:calc(var(--u) * 1.4)}" +
  ".gbg-jar-b{appearance:none;border:0;margin:0;padding:0;background:none;color:inherit;cursor:pointer;display:block;border-radius:calc(var(--u) * 2);transform-origin:50% 96%;transition:transform .5s cubic-bezier(.3,1.6,.5,1);-webkit-tap-highlight-color:transparent}" +
  ".gbg-jar-b:active{transform:scale(.95)}" +
  ".gbg-jar{display:block;width:calc(var(--u) * 19.8);height:calc(var(--u) * 28);overflow:visible;transform-origin:50% 96%}" +
  ".gbg-jar[data-rock]{animation:gbg-rock .8s ease-in-out}" +
  "@keyframes gbg-rock{0%,100%{transform:rotate(0deg)}22%{transform:rotate(-4deg)}50%{transform:rotate(3deg)}76%{transform:rotate(-1.4deg)}}" +
  ".gbg-tok{transition:opacity .3s ease}" +
  // tasks
  ".gbg-c-tasks .gbg-lab{font-size:calc(var(--u) * 1.9);font-weight:500}" +
  ".gbg-list{margin-top:calc(var(--u) * 1.4);flex:1;min-height:0;display:flex;flex-direction:column;gap:calc(var(--u) * .6)}" +
  ".gbg-task{appearance:none;border:0;margin:0;font:inherit;text-align:left;cursor:pointer;flex:1;min-height:calc(var(--u) * 4.2);max-height:calc(var(--u) * 6.2);display:flex;align-items:center;gap:calc(var(--u) * 1.1);padding:0 calc(var(--u) * 1);border-radius:99em;" +
  "color:#f7f1ee;font-size:calc(var(--u) * 1.42);background:rgba(255,255,255,.09);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);transition:background .3s ease,color .3s ease,transform .45s cubic-bezier(.3,1.6,.5,1)}" +
  ".gbg-task:active{transform:scale(.97)}" +
  ".gbg-root button:focus-visible{outline:2px solid #fff;outline-offset:2px}" +
  ".gbg-task>span{position:relative;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
  ".gbg-task>span::after{content:'';position:absolute;left:0;right:0;top:54%;height:1px;background:rgba(255,255,255,.6);transform:scaleX(0);transform-origin:0 50%;transition:transform .45s cubic-bezier(.3,.8,.3,1)}" +
  ".gbg-task[aria-checked=true]>span::after{transform:scaleX(1)}" +
  ".gbg-task[aria-checked=true]{color:rgba(255,255,255,.62);background:rgba(0,0,0,.34)}" +
  ".gbg-tick{flex:none;width:calc(var(--u) * 2.4);height:calc(var(--u) * 2.4);border-radius:50%;display:grid;place-items:center;box-shadow:inset 0 0 0 calc(var(--u) * .16) rgba(255,255,255,.8);transition:background .3s ease,box-shadow .3s ease}" +
  ".gbg-tick svg{width:60%;height:60%;opacity:0;transform:scale(.4);transition:opacity .25s ease,transform .35s cubic-bezier(.3,1.5,.5,1)}" +
  ".gbg-task[aria-checked=true] .gbg-tick{background:#8f6cf0;box-shadow:inset 0 0 0 calc(var(--u) * .16) #b7a0ff,0 0 calc(var(--u) * 1.2) rgba(143,108,240,.7)}" +
  ".gbg-task[aria-checked=true] .gbg-tick svg{opacity:1;transform:scale(1)}" +
  // time and done
  ".gbg-c-time .gbg-big,.gbg-c-done .gbg-big{font-size:calc(var(--u) * 5.6);font-weight:200}" +
  ".gbg-cap{margin-top:calc(var(--u) * .9);font-size:calc(var(--u) * 1.42);color:rgba(255,255,255,.88)}" +
  ".gbg-week{margin-top:calc(var(--u) * 1.5);display:flex;gap:calc(var(--u) * .9)}" +
  ".gbg-week i{width:calc(var(--u) * .5);height:calc(var(--u) * .5);border-radius:50%;background:#fff;opacity:.36;transform:scale(1);transition:opacity .4s ease,transform .4s ease}" +
  ".gbg-week i[data-on]{opacity:1;transform:scale(1.5)}" +
  ".gbg-dig{display:inline-block;animation:gbg-dig .5s cubic-bezier(.2,.8,.2,1)}" +
  "@keyframes gbg-dig{from{opacity:.35;transform:translateY(.16em)}to{opacity:1;transform:translateY(0)}}" +
  ".gbg-segs{margin-top:calc(var(--u) * 1.5);display:flex;gap:calc(var(--u) * .5)}" +
  ".gbg-segs i{width:calc(var(--u) * 2.4);height:calc(var(--u) * .42);border-radius:99em;background:rgba(255,255,255,.24);transition:background .4s ease,box-shadow .4s ease}" +
  ".gbg-segs i[data-on]{background:#fff;box-shadow:0 0 calc(var(--u) * .8) rgba(150,235,185,.9)}" +
  // consistency
  ".gbg-row{display:flex;align-items:center;justify-content:space-between;gap:calc(var(--u) * 1)}" +
  ".gbg-info{display:inline-grid;place-items:center;vertical-align:.08em;margin-left:calc(var(--u) * .6);width:calc(var(--u) * 1.5);height:calc(var(--u) * 1.5);border-radius:50%;font-size:calc(var(--u) * 1);color:rgba(255,255,255,.5);box-shadow:inset 0 0 0 1px rgba(255,255,255,.34)}" +
  ".gbg-dim{font-size:calc(var(--u) * 1.3);color:rgba(255,255,255,.62)}" +
  ".gbg-stat{margin-top:calc(var(--u) * 1.8);align-items:center}" +
  ".gbg-stat-l{display:flex;align-items:center;gap:calc(var(--u) * 1.2)}" +
  ".gbg-stat-l svg{width:calc(var(--u) * 3.2);height:calc(var(--u) * 3.2);color:#f2703a}" +
  ".gbg-stat .gbg-big{font-size:calc(var(--u) * 8.8)}" +
  ".gbg-up{height:calc(var(--u) * 2.6);padding:0 calc(var(--u) * 1.1);border-radius:99em;display:flex;align-items:center;font-size:calc(var(--u) * 1.3);color:#8fe0b0;background:rgba(72,160,110,.16);box-shadow:inset 0 0 0 1px rgba(110,210,150,.2)}" +
  ".gbg-heat{margin-top:calc(var(--u) * 1.6);flex:1;min-height:0;display:flex;align-items:center}" +
  ".gbg-heat-in{width:100%;max-width:calc(var(--u) * 40);display:grid;" +
  "grid-template-columns:calc(var(--u) * 2.2) repeat(16,minmax(0,1fr));grid-template-rows:calc(var(--u) * 1.9) repeat(7,auto);gap:calc(var(--u) * .45)}" +
  ".gbg-heat-in b{font-weight:400;font-size:calc(var(--u) * 1.3);color:rgba(255,255,255,.6);align-self:center;white-space:nowrap}" +
  ".gbg-cell{aspect-ratio:1;border-radius:22%;background:#f6f1ee;opacity:0;transform:scale(.3);transition:opacity .4s ease calc(.75s + var(--k) * .034s),transform .55s cubic-bezier(.3,1.4,.5,1) calc(.75s + var(--k) * .034s)}" +
  ".gbg-cell[data-on]{background:#ee6a3c;box-shadow:0 0 calc(var(--u) * .7) rgba(238,106,60,.45)}" +
  ".gbg-in .gbg-cell,.gbg-in .gbg-dot{opacity:1;transform:scale(1)}" +
  // a wave crosses the shipped days, and the late nights glow like lamps
  ".gbg-live .gbg-cell[data-on]{animation:gbg-wavecell 4.8s ease-in-out calc(var(--k) * .11s) infinite}" +
  "@keyframes gbg-wavecell{0%,16%,100%{transform:scale(1);opacity:1}6%{transform:scale(.52);opacity:.45}11%{transform:scale(1.14);opacity:1}}" +
  ".gbg-live .gbg-dot[data-on]{animation:gbg-lamp 2.6s ease-in-out calc(var(--k) * -.55s) infinite alternate}" +
  "@keyframes gbg-lamp{from{transform:scale(.72);opacity:.5}to{transform:scale(1.22);opacity:1}}" +
  ".gbg-foot{margin-top:calc(var(--u) * 1.4)}" +
  ".gbg-key{display:flex;align-items:center;gap:calc(var(--u) * .6)}" +
  ".gbg-key i{width:calc(var(--u) * 1.1);height:calc(var(--u) * 1.1);border-radius:22%;background:#f6f1ee}" +
  ".gbg-key i+i{background:#ee6a3c}" +
  // late nights
  ".gbg-dots{margin-top:calc(var(--u) * 2);display:grid;grid-template-columns:repeat(6,calc(var(--u) * 1.15));justify-content:space-between;row-gap:calc(var(--u) * 1.25)}" +
  ".gbg-dot{width:calc(var(--u) * 1.15);height:calc(var(--u) * 1.15);border-radius:50%;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);opacity:0;transform:scale(.3);transition:opacity .4s ease calc(.9s + var(--k) * .03s),transform .5s cubic-bezier(.3,1.4,.5,1) calc(.9s + var(--k) * .03s)}" +
  ".gbg-dot[data-on]{background:#fff;box-shadow:0 0 calc(var(--u) * 1) rgba(255,190,210,.95)}" +
    ".gbg-end{display:flex;align-items:baseline;gap:calc(var(--u) * 1.1)}" +
  ".gbg-end .gbg-sub{margin:0}" +
  ".gbg-c-late .gbg-end{flex-direction:column;gap:calc(var(--u) * .9)}" +
  // quote, voice, note
  ".gbg-swap{transition:opacity .28s ease,transform .5s cubic-bezier(.2,.8,.2,1)}" +
  ".gbg-swap[data-out]{opacity:0;transform:translateY(calc(var(--u) * -.8));transition:opacity .24s ease,transform .24s ease-in}" +
  ".gbg-swap[data-in]{animation:gbg-in .5s cubic-bezier(.2,.8,.2,1)}" +
  "@keyframes gbg-in{from{opacity:0;transform:translateY(calc(var(--u) * 1))}to{opacity:1;transform:translateY(0)}}" +
  ".gbg-say{margin-top:calc(var(--u) * 1.4);font-size:calc(var(--u) * 2.9);font-weight:300;letter-spacing:-.01em;color:#fff}" +
  ".gbg-c-voice .gbg-lab{font-size:calc(var(--u) * 1.35);color:rgba(255,255,255,.76)}" +
  ".gbg-heard{margin-top:calc(var(--u) * 1);font-size:calc(var(--u) * 2.4);font-weight:300;line-height:1.22;letter-spacing:-.01em;color:#fff7f2}" +
  ".gbg-heard span{opacity:0;transition:opacity .35s ease}.gbg-heard span[data-on]{opacity:1}" +
  ".gbg-heard[data-out]{opacity:0;transition:opacity .3s ease}" +
  ".gbg-hush{appearance:none;border:0;margin:0;padding:0;cursor:pointer;width:calc(var(--u) * 3);height:calc(var(--u) * 3);border-radius:50%;display:grid;place-items:center;color:#fff;background:rgba(255,255,255,.14);box-shadow:inset 0 0 0 1px rgba(255,255,255,.3);transition:transform .4s cubic-bezier(.3,1.6,.5,1)}" +
  ".gbg-hush:active{transform:scale(.9)}.gbg-hush svg{width:46%;height:46%}" +
  ".gbg-live-row{display:flex;align-items:center;gap:calc(var(--u) * 1)}" +
  ".gbg-live-row>span{font-size:calc(var(--u) * 1.35);color:rgba(255,255,255,.7);font-variant-numeric:tabular-nums}" +
  ".gbg-wave{display:flex;align-items:center;gap:calc(var(--u) * .32);height:calc(var(--u) * 2)}" +
  ".gbg-wave i{width:calc(var(--u) * .26);height:100%;border-radius:99em;background:#fff;transform:scaleY(var(--h));animation:gbg-wave 1.1s ease-in-out calc(var(--k) * -.13s) infinite alternate}" +
  ".gbg-wave[data-off] i{animation-play-state:paused;opacity:.5}" +
  "@keyframes gbg-wave{from{transform:scaleY(calc(var(--h) * .35))}to{transform:scaleY(var(--h))}}" +
  ".gbg-note-t{min-width:0}" +
  ".gbg-c-note .gbg-lab{font-size:calc(var(--u) * 1.3);color:rgba(255,255,255,.7)}" +
  ".gbg-c-note .gbg-say{margin-top:calc(var(--u) * .35);font-size:calc(var(--u) * 1.95);font-weight:400}" +
  ".gbg-spark{flex:none;width:calc(var(--u) * 3);height:calc(var(--u) * 3);color:#eaffd2;animation:gbg-spark 5s ease-in-out infinite}" +
  "@keyframes gbg-spark{0%,100%{transform:rotate(0deg) scale(1)}50%{transform:rotate(90deg) scale(.62)}}" +
  // dock
  ".gbg-dockband{flex:none;height:calc(var(--u) * 9.8);display:flex;align-items:center;justify-content:center}" +
  ".gbg-dock{position:relative;display:flex;gap:calc(var(--u) * .7);padding:calc(var(--u) * .6);border-radius:99em;background:linear-gradient(180deg,rgba(255,255,255,.2),rgba(255,255,255,.08));-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);" +
  "box-shadow:inset 0 0 0 1px rgba(255,255,255,.14),inset 0 1px 0 rgba(255,255,255,.3),0 calc(var(--u) * 1) calc(var(--u) * 2.4) rgba(0,0,0,.5);" +
  "opacity:0;transform:translateY(calc(var(--u) * 2));transition:opacity .7s ease .95s,transform .9s cubic-bezier(.2,.8,.2,1) .95s}" +
  ".gbg-in .gbg-dock{opacity:1;transform:translateY(0)}" +
  ".gbg-dock button{appearance:none;border:0;margin:0;padding:0;font:inherit;cursor:pointer;width:calc(var(--u) * 4.8);height:calc(var(--u) * 4.8);border-radius:50%;display:grid;place-items:center;color:#fff;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);position:relative;transition:transform .4s cubic-bezier(.3,1.6,.5,1)}" +
  ".gbg-dock button:active{transform:scale(.9)}" +
  ".gbg-thumb{position:absolute;left:calc(var(--u) * .6);top:calc(var(--u) * .6);width:calc(var(--u) * 4.8);height:calc(var(--u) * 4.8);border-radius:50%;background:rgba(255,255,255,.32);box-shadow:inset 0 0 0 1px rgba(255,255,255,.45);transform:translateX(calc(var(--u) * 5.5 * var(--at)));transition:transform .6s cubic-bezier(.3,1.35,.5,1)}" +
  ".gbg-dock svg{width:calc(var(--u) * 2);height:calc(var(--u) * 2)}" +
  // small frames: twelve wider columns that scroll under the floating dock, so the text stays readable
  "@container (max-width: 1100px) and (min-aspect-ratio: 801 / 1000){" +
  ".gbg-stage{--u:calc(100cqw / 84)}" +
  ".gbg-scroll{display:block;overflow-y:auto;scrollbar-width:none;padding:calc(var(--u) * 3.2) calc(var(--u) * 3.2) calc(var(--u) * 11)}" +
  ".gbg-grid{grid-template-columns:repeat(12,minmax(0,1fr));grid-template-rows:none}" +
  ".gbg-card{grid-row:auto}" +
  ".gbg-c-jar{grid-column:1 / 8;height:calc(var(--u) * 31)}" +
  ".gbg-jar-n{flex-direction:column;align-items:flex-start;gap:calc(var(--u) * .5)}" +
  ".gbg-jar{width:calc(var(--u) * 18);height:calc(var(--u) * 25.4)}" +
  ".gbg-c-tasks{grid-column:8 / 13;height:calc(var(--u) * 31)}" +
  ".gbg-c-time{grid-column:1 / 4;height:calc(var(--u) * 20)}" +
  ".gbg-c-done{grid-column:4 / 7;height:calc(var(--u) * 20)}" +
  ".gbg-c-quote{grid-column:7 / 13;height:calc(var(--u) * 20);order:1}" +
  ".gbg-c-late{grid-column:1 / 5;height:calc(var(--u) * 46);order:2}" +
  ".gbg-c-cons{grid-column:5 / 13;height:calc(var(--u) * 46);order:3}" +
  ".gbg-heat-in{max-width:none}" +
  ".gbg-c-voice{grid-column:1 / 13;height:calc(var(--u) * 17);order:4}" +
  ".gbg-c-note{grid-column:1 / 13;height:calc(var(--u) * 11);order:5}" +
  ".gbg-dockband{position:absolute;left:0;right:0;bottom:calc(var(--u) * 2);height:auto;pointer-events:none}" +
  ".gbg-dock{pointer-events:auto;background:linear-gradient(180deg,rgba(70,66,68,.72),rgba(40,37,39,.72))}" +
  "}" +
  // portrait: the surface becomes a phone screen that scrolls, the dock floats over it
  "@container (max-aspect-ratio: 4 / 5){" +
  ".gbg-stage{--u:calc(100cqw / 39)}" +
  ".gbg-scroll{display:block;overflow-y:auto;scrollbar-width:none;padding:calc(var(--u) * 2.4) calc(var(--u) * 1.8) calc(var(--u) * 10)}" +
  ".gbg-grid{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:none;gap:calc(var(--u) * 1.3)}" +
  ".gbg-card{grid-column:1 / -1;grid-row:auto}" +
  ".gbg-c-jar{height:calc(var(--u) * 23);padding:calc(var(--u) * 2.2)}" +
  ".gbg-c-jar .gbg-big{font-size:calc(var(--u) * 7.4)}" +
  ".gbg-jar-n{flex-direction:column;align-items:flex-start;gap:calc(var(--u) * .5)}" +
  ".gbg-line{width:calc(var(--u) * 15)}" +
  ".gbg-jar{width:calc(var(--u) * 13);height:calc(var(--u) * 18.4)}" +
  ".gbg-c-tasks{height:calc(var(--u) * 27.5)}" +
  ".gbg-c-time,.gbg-c-done{grid-column:auto;height:calc(var(--u) * 17.2)}" +
  ".gbg-c-cons{height:calc(var(--u) * 35);padding:calc(var(--u) * 2)}" +
  ".gbg-c-late,.gbg-c-quote{grid-column:auto;height:calc(var(--u) * 30)}" +
  ".gbg-c-quote .gbg-say{font-size:calc(var(--u) * 2.5)}" +
  ".gbg-c-quote .gbg-end{flex-direction:column;gap:calc(var(--u) * .9)}" +
  ".gbg-c-voice{height:calc(var(--u) * 17.5)}" +
  ".gbg-c-note{height:calc(var(--u) * 9.6);padding:0 calc(var(--u) * 3)}" +
  ".gbg-c-note .gbg-say{font-size:calc(var(--u) * 1.5)}" +
  ".gbg-dockband{position:absolute;left:0;right:0;bottom:calc(var(--u) * 2);height:auto;pointer-events:none}" +
  ".gbg-dock{pointer-events:auto;background:linear-gradient(180deg,rgba(70,66,68,.72),rgba(40,37,39,.72))}" +
  "}" +
  "@media (prefers-reduced-motion: reduce){.gbg-root *,.gbg-root *::before,.gbg-root *::after{transition:none!important;animation:none!important}}"

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

// counts from whatever it shows now to `to`
function Count({ to, run, wait = 0 }: { to: number; run: boolean; wait?: number }) {
  const [v, setV] = useState(0)
  const at = useRef(0)
  useEffect(() => {
    if (!run) return
    const from = at.current, span = Math.abs(to - from) < 12 ? 420 : 1500
    if (calm()) {
      at.current = to
      setV(to)
      return
    }
    let raf = 0
    const t0 = performance.now() + (from ? 0 : wait)
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / span))
      at.current = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))
      setV(at.current)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [run, to, wait])
  return <span className="gbg-num" style={{ minWidth: "calc(" + String(to).length + " * (1ch - 0.055em))" }}>{v}</span>
}

// steps through n items: the old one leaves before the new one arrives
function useCycle(n: number, every: number, go: boolean) {
  const [i, setI] = useState(0)
  const [out, setOut] = useState(false)
  useEffect(() => {
    if (!go) return
    let late = 0
    const id = window.setInterval(() => {
      setOut(true)
      late = window.setTimeout(() => {
        setI((v) => (v + 1) % n)
        setOut(false)
      }, 260)
    }, every)
    return () => {
      window.clearInterval(id)
      window.clearTimeout(late)
      setOut(false)
    }
  }, [n, every, go])
  return { i, swap: { "data-out": out ? "" : undefined, "data-in": i || out ? "" : undefined } }
}

function Countdown({ go }: { go: boolean }) {
  const [left, setLeft] = useState(960)
  useEffect(() => {
    if (!go) return
    const id = window.setInterval(() => setLeft((v) => (v ? v - 1 : 960)), 1000)
    return () => window.clearInterval(id)
  }, [go])
  const two = (v: number) => String(v).padStart(2, "0")
  const digits = (two(Math.floor(left / 60)) + ":" + two(left % 60)).split("")
  return (
    <>
      <div className="gbg-big" role="timer" aria-label="Minutes to the Client 2 review">
        {digits.map((d, k) => <span key={k + d} className="gbg-dig">{d}</span>)}
      </div>
      <div className="gbg-cap">to Client 2 review</div>
      <div className="gbg-week" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5, 6].map((d) => <i key={d} data-on={d === (960 - left) % 7 ? "" : undefined} />)}
      </div>
    </>
  )
}

// a voice note that writes itself down, three words a second
function Voice({ go, still }: { go: boolean; still: boolean }) {
  const [hush, setHush] = useState(false)
  const [n, setN] = useState(0)
  const [line, setLine] = useState(0)
  const words = HEARD[line]
  useEffect(() => {
    if (!go || hush) return
    const id = window.setInterval(() => setN((v) => v + 1), 330)
    return () => window.clearInterval(id)
  }, [go, hush])
  const end = words.length + 8
  useEffect(() => {
    if (n < end) return
    setN(0)
    setLine((v) => (v + 1) % HEARD.length)
  }, [n, end])
  return (
    <>
      <div className="gbg-row">
        <div className="gbg-lab">You’re saying</div>
        <div className="gbg-live-row">
          <div className="gbg-wave" aria-hidden="true" data-off={hush || n > words.length ? "" : undefined}>
            {[0.5, 0.9, 0.6, 1, 0.7, 0.4, 0.8].map((h, k) => <i key={k} style={{ "--h": h, "--k": k } as CSSProperties} />)}
          </div>
          <span>{Math.floor(Math.min(n, words.length) / 3)} sec</span>
          <button type="button" className="gbg-hush" aria-label={hush ? "Resume listening" : "Pause listening"} onClick={() => setHush(!hush)}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={hush ? "M7 4l13 8-13 8z" : "M6 4h4v16H6zM14 4h4v16h-4z"} /></svg>
          </button>
        </div>
      </div>
      <div className="gbg-grow" />
      <div key={line} className="gbg-heard" data-out={n >= end - 1 ? "" : undefined}>
        {words.map((w, k) => <span key={k} data-on={still || k < n ? "" : undefined}>{w + " "}</span>)}
      </div>
    </>
  )
}

// `more` tokens sit on top of the ones already there; `run` pours them in, `go` lets the jar hop on its own
function Jar({ more, run, go }: { more: boolean[]; run: boolean; go: boolean }) {
  const svg = useRef(null as SVGSVGElement | null)
  const sim = useRef(null as null | { ts: Token[]; wake: () => void; hop: (force: number) => void })
  const first = useRef(more)

  useEffect(() => {
    const el = svg.current
    if (!el || !run) return
    const els = Array.from(el.querySelectorAll(".gbg-tok")) as SVGGElement[]
    const ts = els.map((_, k) => pour(k))
    first.current.forEach((on, k) => { ts[BASE + k].on = on })
    const still = calm()
    let raf = 0, last = 0, rest = 0, seed = 1, bank = 0
    const paint = () => ts.forEach((t, k) => {
      if (t.on) els[k].setAttribute("transform", "translate(" + t.x.toFixed(2) + " " + t.y.toFixed(2) + ") rotate(" + t.a.toFixed(1) + ")")
      els[k].style.opacity = t.on ? "1" : "0"
    })
    const frame = (now: number) => {
      bank = Math.min(6, bank + (now - last) * 0.12)
      last = now
      let v = 1
      for (; bank >= 1; bank--) v = step(ts)
      paint()
      rest = v < 0.02 ? rest + 1 : 0
      raf = rest < 20 ? requestAnimationFrame(frame) : 0
    }
    const wake = () => {
      if (still) {
        for (let k = 0; k < 900; k++) step(ts)
        paint()
        return
      }
      rest = 0
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
    const hop = (force: number) => {
      if (still) return
      toss(ts, force, seed++)
      el.removeAttribute("data-rock")
      void el.getBoundingClientRect()
      el.setAttribute("data-rock", "")
      wake()
    }
    sim.current = { ts, wake, hop }
    wake()
    return () => {
      cancelAnimationFrame(raf)
      sim.current = null
    }
  }, [run])

  // a finished task drops in through the neck; an unticked one fades out and the rest settle
  useEffect(() => {
    first.current = more
    const s = sim.current
    if (!s) return
    let changed = false
    more.forEach((on, k) => {
      const at = BASE + k
      if (s.ts[at].on === on) return
      changed = true
      if (on) s.ts[at] = { ...pour(0), y: 30, py: 27 }
      s.ts[at].on = on
    })
    if (changed) s.wake()
  }, [more])

  useEffect(() => {
    if (!go) return
    const id = window.setInterval(() => sim.current?.hop(0.62), 5200)
    return () => window.clearInterval(id)
  }, [go])

  return (
  <button type="button" className="gbg-jar-b" aria-label="Shake the jar" onClick={() => sim.current?.hop(1)}>
  <svg ref={svg} className="gbg-jar" viewBox="0 0 150 212" aria-hidden="true" style={{ maxWidth: "none" }}>
    <defs>
      <radialGradient id="gbg-shade" cx="0.34" cy="0.27" r="0.86">
        <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
        <stop offset="0.3" stopColor="#fff" stopOpacity="0.06" />
        <stop offset="0.62" stopColor="#1a0612" stopOpacity="0" />
        <stop offset="1" stopColor="#1a0612" stopOpacity="0.5" />
      </radialGradient>
      <linearGradient id="gbg-glass" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0.34" />
        <stop offset="0.16" stopColor="#fff" stopOpacity="0.04" />
        <stop offset="0.82" stopColor="#fff" stopOpacity="0.02" />
        <stop offset="1" stopColor="#fff" stopOpacity="0.26" />
      </linearGradient>
      <linearGradient id="gbg-edge" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
        <stop offset="1" stopColor="#ffd9c6" stopOpacity="0.55" />
      </linearGradient>
      <linearGradient id="gbg-streak" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.62" />
        <stop offset="1" stopColor="#fff" stopOpacity="0.06" />
      </linearGradient>
      <linearGradient id="gbg-back" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#12080c" stopOpacity="0.1" />
        <stop offset="1" stopColor="#12080c" stopOpacity="0.62" />
      </linearGradient>
      <linearGradient id="gbg-lid" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#8f74d2" />
        <stop offset="0.26" stopColor="#e3d7fb" />
        <stop offset="0.6" stopColor="#b8a2ec" />
        <stop offset="1" stopColor="#7559bd" />
      </linearGradient>
      <radialGradient id="gbg-floor" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#000" stopOpacity="0.8" />
        <stop offset="1" stopColor="#000" stopOpacity="0" />
      </radialGradient>
      <clipPath id="gbg-in-jar">
        <path d="M42 40H108V52C126 53 135 62 135 77V180C135 191 127 199 115 199H35C23 199 15 191 15 180V77C15 62 24 53 42 52Z" />
      </clipPath>
    </defs>
    <ellipse cx="75" cy="203" rx="70" ry="8" fill="url(#gbg-floor)" />
    <path d="M40 50H110C126 50 136 60 136 76V180C136 192 127 200 115 200H35C23 200 14 192 14 180V76C14 60 24 50 40 50Z" fill="url(#gbg-back)" />
    <g clipPath="url(#gbg-in-jar)">
      {Array.from({ length: BASE + 4 }, (_, k) => (
        <g key={k} className="gbg-tok" transform="translate(75 -40)" style={{ opacity: 0 }}>
          <circle r={R} fill={TOKEN_COLOURS[(k * 5 + Math.floor(k / 6)) % 6]} />
          <circle cx="-3.7" cy="-2" r="1.5" fill="#2a1020" fillOpacity="0.8" />
          <circle cx="3.7" cy="-2" r="1.5" fill="#2a1020" fillOpacity="0.8" />
          <path d="M-4.9 2.4Q0 7.8 4.9 2.4" fill="none" stroke="#2a1020" strokeOpacity="0.8" strokeWidth="1.6" strokeLinecap="round" />
          <circle r={R} fill="url(#gbg-shade)" />
          <circle r={R - 0.4} fill="none" stroke="#1a0612" strokeOpacity="0.34" strokeWidth="0.8" />
        </g>
      ))}
    </g>
    <path d="M40 50H110C126 50 136 60 136 76V180C136 192 127 200 115 200H35C23 200 14 192 14 180V76C14 60 24 50 40 50Z" fill="url(#gbg-glass)" stroke="url(#gbg-edge)" strokeWidth="1.7" />
    <path d="M22 80C22 68 27 61 36 58V184C27 181 22 175 22 166Z" fill="url(#gbg-streak)" />
    <path d="M41 60V120" stroke="#fff" strokeOpacity="0.28" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M126 82V168" stroke="#fff" strokeOpacity="0.42" strokeWidth="2" strokeLinecap="round" />
    <path d="M100 55Q122 56 129 70" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M20 184Q75 196 130 184V180Q75 191 20 180Z" fill="#fff" fillOpacity="0.2" />
    <rect x="39" y="34" width="72" height="18" rx="3" fill="#fff" fillOpacity="0.14" stroke="url(#gbg-edge)" strokeWidth="1.4" />
    <rect x="31" y="11" width="88" height="24" rx="4" fill="url(#gbg-lid)" />
    <path d="M40 17V30M49 17V30M58 17V30M67 17V30M76 17V30M85 17V30M94 17V30M103 17V30M112 17V30" stroke="#4d3398" strokeOpacity="0.42" strokeWidth="1.6" strokeLinecap="round" />
    <ellipse cx="75" cy="11.5" rx="44" ry="5.6" fill="#ebe2fd" stroke="#c9b8f3" strokeWidth="1" />
    <ellipse cx="72" cy="10.8" rx="30" ry="2.6" fill="#fff" fillOpacity="0.6" />
    <rect x="28.5" y="32" width="93" height="6.5" rx="3.2" fill="#8d72d0" />
    <path d="M33 33.8H92" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round" />
    <rect x="37" y="41" width="76" height="6.5" rx="3.2" fill="#f38bb6" />
    <path d="M40 42.8H98" stroke="#fff" strokeOpacity="0.45" strokeWidth="1" strokeLinecap="round" />
    <path d="M111 44C117 33 130 32 131 39.5C132 46 119 47 111 44ZM111 44C119 45 131 49 129 55.5C127 61 115 53 111 44Z" fill="#f7a8c9" stroke="#d9628f" strokeWidth="1" />
    <circle cx="111.5" cy="44.3" r="3.6" fill="#e9719f" />
  </svg>
  </button>
  )
}

const ICONS: ReactNode[] = [
  <svg key="0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
    <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" />
  </svg>,
  <svg key="1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 20V12h5v8M9.5 20V5h5v15M15 20V9h5v11M3 20h18" />
  </svg>,
  <svg key="2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M4 7h16M4 12h10M4 17h13" />
  </svg>,
  <svg key="3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M3 11v2M6.6 8v8M10.2 4.5v15M13.8 7.5v9M17.4 9.5v5M21 11v2" />
  </svg>,
]

export interface GlassBentoGridProps {
  /** A definite CSS length. The board fills it. */
  height?: string
  /** Name in the greeting. */
  name?: string
  className?: string
}

export default function GlassBentoGrid({ height = "100svh", name = "Kedhar", className = "" }: GlassBentoGridProps) {
  const root = useRef(null as HTMLDivElement | null)
  const [seen, setSeen] = useState(false)
  const [live, setLive] = useState(false)
  const [on, setOn] = useState(false)
  const [still, setStill] = useState(false)
  const [done, setDone] = useState([true, false, false, false])
  const [group, setGroup] = useState(0)

  // build in once the board is on screen, then rest every loop whenever it leaves
  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver((e) => {
      const here = e[e.length - 1].isIntersecting
      setOn(here)
      if (here) setSeen(true)
    }, { threshold: 0.2 })
    setStill(calm())
    io.observe(el)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!seen) return
    const id = window.setTimeout(() => setLive(true), 2300)
    return () => window.clearTimeout(id)
  }, [seen])

  const go = live && on && !still
  const say = useCycle(SAYS.length, 4600, go)
  const note = useCycle(NOTES.length, 6300, go)
  const count = done.filter(Boolean).length
  const lit = GROUPS[group]
  const card = (id: string, i: number) => ({
    className: "gbg-card gbg-c-" + id,
    style: { "--i": i } as CSSProperties,
    "data-off": lit.length && !lit.includes(id) ? "" : undefined,
  })

  const glass = (
    <>
      <i className="gbg-fx" aria-hidden="true"><b /><b /><b /><u /></i>
      <i className="gbg-veil" />
    </>
  )

  return (
    <div ref={root} className={"gbg-root" + (seen ? " gbg-in" : "") + (live ? " gbg-live" : "") + (on ? " gbg-run" : "") + (className ? " " + className : "")} style={{ height }}>
      <style>{CSS}</style>
      <div className="gbg-stage">
        <div className="gbg-surface">
          <div className="gbg-scroll">
            <div className="gbg-head">
              <div className="gbg-hello">
                <b>Morning,</b> {name}
              </div>
            </div>
            <div className="gbg-grid">
              <section {...card("jar", 0)}>
                {glass}
                <div className="gbg-jar-l">
                  <div className="gbg-lab">Ship jar</div>
                  <div className="gbg-sub">December</div>
                  <div className="gbg-grow" />
                  <div className="gbg-jar-n">
                    <div className="gbg-big"><Count to={SHIPPED_BEFORE + count} run={seen} wait={350} /></div>
                    <span>components shipped</span>
                  </div>
                  <div className="gbg-line" aria-hidden="true">
                    {TOKEN_COLOURS.map((c) => <i key={c} style={{ color: c }} />)}
                  </div>
                </div>
                <div className="gbg-jar-r">
                  <Jar more={done} run={seen} go={go} />
                </div>
              </section>

              <section {...card("tasks", 1)}>
                {glass}
                <div className="gbg-lab">Your tasks</div>
                <div className="gbg-list">
                  {TASKS.map((t, k) => (
                    <button key={t} type="button" role="checkbox" aria-checked={done[k]} className="gbg-task" onClick={() => setDone((d) => d.map((v, j) => (j === k ? !v : v)))}>
                      <i className="gbg-tick" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                      </i>
                      <span>{t}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section {...card("time", 2)}>
                {glass}
                <Countdown go={go} />
              </section>

              <section {...card("done", 3)}>
                {glass}
                <div className="gbg-big"><span key={count} className="gbg-dig">{count}</span>/4</div>
                <div className="gbg-cap">Done today</div>
                <div className="gbg-segs" aria-hidden="true">
                  {[0, 1, 2, 3].map((d) => <i key={d} data-on={d < count ? "" : undefined} />)}
                </div>
              </section>

              <section {...card("cons", 5)}>
                {glass}
                <div className="gbg-row">
                  <div className="gbg-lab">Consistency<i className="gbg-info" aria-hidden="true">i</i></div>
                  <div className="gbg-dim">Last 16 weeks</div>
                </div>
                <div className="gbg-row gbg-stat">
                  <div className="gbg-stat-l">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9a8 8 0 0 1 14-3.2L20 8M20 3.5V8h-4.5M20 15a8 8 0 0 1-14 3.2L4 16M4 20.5V16h4.5" /></svg>
                    <div className="gbg-big"><Count to={46} run={seen} wait={700} /><i>%</i></div>
                  </div>
                  <div className="gbg-up">↑ 8% vs last month</div>
                </div>
                <div className="gbg-heat">
                  <div className="gbg-heat-in" aria-hidden="true">
                    {["M", "W", "F"].map((d, k) => <b key={d} style={{ gridColumn: 1, gridRow: k * 2 + 2 }}>{d}</b>)}
                    {["Sep", "Oct", "Nov", "Dec"].map((m, k) => <b key={m} style={{ gridColumn: k * 4 + 2 + " / span 4", gridRow: 1 }}>{m}</b>)}
                    {CELLS.map((on, k) => {
                      const c = Math.floor(k / ROWS), r = k % ROWS
                      return <i key={k} className="gbg-cell" data-on={on ? "" : undefined} style={{ gridColumn: c + 2, gridRow: r + 2, "--k": c + r * 0.6 } as CSSProperties} />
                    })}
                  </div>
                </div>
                <div className="gbg-row gbg-foot">
                  <div className="gbg-dim gbg-key" aria-hidden="true">Skipped<i /><i />Shipped</div>
                  <div className="gbg-dim">{SHIPPED} of {COLS * ROWS} days</div>
                </div>
              </section>

              <section {...card("late", 4)}>
                {glass}
                <div className="gbg-lab">Late nights</div>
                <div className="gbg-sub">This month</div>
                <div className="gbg-dots" aria-hidden="true">
                  {Array.from({ length: 30 }, (_, k) => <i key={k} className="gbg-dot" data-on={NIGHTS.includes(k) ? "" : undefined} style={{ "--k": k } as CSSProperties} />)}
                </div>
                <div className="gbg-grow" />
                <div className="gbg-end">
                  <div className="gbg-big"><Count to={6} run={seen} wait={900} /><i>×</i></div>
                  <div className="gbg-sub">builds past midnight</div>
                </div>
              </section>

              <section {...card("quote", 6)}>
                {glass}
                <div className="gbg-lab">You keep saying</div>
                <div className="gbg-sub">This month</div>
                <div key={say.i} className="gbg-say gbg-swap" {...say.swap}>“{SAYS[say.i][0]}”</div>
                <div className="gbg-grow" />
                <div className="gbg-end">
                  <div className="gbg-big"><Count to={SAYS[say.i][1]} run={seen} wait={1000} /><i>×</i></div>
                  <div className="gbg-sub">times said</div>
                </div>
              </section>

              <section {...card("voice", 7)}>
                {glass}
                <Voice go={seen && on && !still} still={still} />
              </section>

              <section {...card("note", 8)}>
                {glass}
                <div className="gbg-note-t">
                  <div className="gbg-lab">Still noticed</div>
                  <div key={note.i} className="gbg-say gbg-swap" {...note.swap}>{NOTES[note.i]}</div>
                </div>
                <svg className="gbg-spark" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.5c.9 5.6 3 8.6 10.5 10.500-7.5 1.9-9.6 4.900-10.5 10.500-.9-5.600-3-8.600-10.500-10.5 7.500-1.9 9.600-4.9 10.500-10.5z" /></svg>
              </section>
            </div>
          </div>
          <div className="gbg-dockband">
            <div className="gbg-dock" role="group" aria-label="Show">
              <i className="gbg-thumb" style={{ "--at": group } as CSSProperties} />
              {DOCK.map((label, k) => (
                <button key={label} type="button" aria-label={label} aria-pressed={group === k} onClick={() => setGroup(k)}>
                  {ICONS[k]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
