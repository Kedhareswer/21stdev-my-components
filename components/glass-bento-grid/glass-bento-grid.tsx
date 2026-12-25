"use client"

import { useEffect, useRef, useState } from "react"
import type { CSSProperties, ReactNode } from "react"

// Glass Bento Grid: nine dark glass tiles on a near-black surface, each lit from inside by one colour.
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
const TOKENS = (() => {
  let s = 23
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
  const out: { x: number; y: number; c: number; a: number }[] = []
  const ys = [185, 165, 145, 125, 106, 88, 71]
  ys.forEach((y, r) => {
    const xs = r === 6 ? [50, 76, 101] : r % 2 === 0 ? [28, 52, 75, 98, 122] : [40, 63, 87, 110]
    xs.forEach((x, k) => out.push({ x: x + (rnd() - 0.5) * 4, y: y + (rnd() - 0.5) * 3, c: (k * 2 + r * 3 + (rnd() > 0.7 ? 1 : 0)) % 6, a: (rnd() - 0.5) * 80 }))
  })
  return out
})()
const TASKS = ["Measure the reference", "Build the Client 1 hero", "Review motion frame by frame", "Publish Project 02"]
// which cards each dock button keeps lit; an empty list lights everything
const GROUPS = [[], ["jar", "cons", "late"], ["tasks", "time", "done"], ["quote", "voice", "note"]]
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
  ".gbg-hello{font-size:calc(var(--u) * 2.3);font-weight:300;letter-spacing:-.01em}" +
  ".gbg-hello b{font-weight:300;color:rgba(255,255,255,.5)}" +
  ".gbg-head-r{display:flex;align-items:center;gap:calc(var(--u) * 1)}" +
  ".gbg-month{height:calc(var(--u) * 3.4);padding:0 calc(var(--u) * 1.5);border-radius:99em;display:flex;align-items:center;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16);color:rgba(255,255,255,.78)}" +
  ".gbg-me{width:calc(var(--u) * 3.4);height:calc(var(--u) * 3.4);border-radius:calc(var(--u) * 1.1);display:grid;place-items:center;font-weight:500;color:#2a1410;background:linear-gradient(140deg,#f6c9a4,#e58b62)}" +
  ".gbg-grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(8,minmax(0,1fr)) repeat(4,calc(var(--u) * 10));grid-template-rows:repeat(6,minmax(0,1fr));gap:calc(var(--u) * 1.6)}" +
  // the glass tile: colour, then a dark core that leaves the colour at the rim, then the rim itself
  ".gbg-card{position:relative;min-width:0;min-height:0;overflow:hidden;display:flex;flex-direction:column;padding:calc(var(--u) * 2.2);border-radius:calc(var(--u) * 2.7);" +
  "--g1:214,108,62;--g2:92,38,24;--gl:255,170,120;--ga:180deg;--cx:50%;--cy:46%;--cw:78%;--ch:74%;" +
  "background:radial-gradient(var(--cw) var(--ch) at var(--cx) var(--cy),rgba(8,6,8,.97) 0%,rgba(8,6,8,.8) 46%,rgba(8,6,8,0) 100%),linear-gradient(var(--ga),rgb(var(--g2)) 0%,rgb(var(--g1)) 100%);" +
  "box-shadow:inset 0 0 0 1px rgba(var(--gl),.5),inset 0 1px 0 0 rgba(255,255,255,.32),inset 0 0 calc(var(--u) * .55) rgba(255,255,255,.2),inset 0 0 calc(var(--u) * 2.4) rgba(var(--gl),.46),0 0 calc(var(--u) * 3.4) calc(var(--u) * -1.3) rgba(var(--g1),.7);" +
  "opacity:0;transform:translateY(calc(var(--u) * 2.2)) scale(.955);" +
  "transition:opacity .7s cubic-bezier(.2,.7,.2,1) calc(var(--i) * var(--gbg-step)),transform 1s cubic-bezier(.2,.8,.2,1) calc(var(--i) * var(--gbg-step))}" +
  ".gbg-in .gbg-card{opacity:1;transform:translateY(0) scale(1)}" +
  // the light: a dark veil lifts off each tile (opacity only, so it stays on the compositor)
  ".gbg-card>.gbg-veil{position:absolute;inset:0;z-index:3;border-radius:inherit;pointer-events:none;background:#080608;opacity:.86;transition:opacity .9s ease calc(var(--i) * var(--gbg-step) + var(--gbg-lag,.32s))}" +
  ".gbg-in .gbg-card>.gbg-veil{opacity:0}" +
  ".gbg-in .gbg-card[data-off]>.gbg-veil{opacity:.74}" +
  ".gbg-live{--gbg-step:.028s;--gbg-lag:0s}" +
  ".gbg-card::before{content:'';position:absolute;inset:0;border-radius:inherit;padding:1.5px;pointer-events:none;opacity:var(--pr,0);" +
  "background:radial-gradient(circle calc(var(--u) * 13) at var(--px,50%) var(--py,50%),rgba(255,255,255,.9),rgba(255,255,255,0) 72%);" +
  "-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}" +
  ".gbg-card::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:var(--pa,0);" +
  "background:radial-gradient(circle calc(var(--u) * 34) at var(--px,50%) var(--py,50%),rgba(var(--gl),.25) 0%,rgba(var(--gl),.1) 38%,rgba(var(--gl),0) 78%)}" +
  ".gbg-card>*{position:relative;z-index:1}" +
  ".gbg-c-jar{grid-column:1 / 6;grid-row:1 / 4;--cx:46%;--cy:48%;--cw:74%;--ch:72%;--ga:115deg;--g1:216,124,90;--g2:176,82,52;flex-direction:row;padding:calc(var(--u) * 2.6)}" +
  ".gbg-c-tasks{grid-column:6 / 9;grid-row:1 / 4;--cx:50%;--cy:8%;--cw:150%;--ch:86%;--g2:26,22,34;--g1:216,108,58}" +
  ".gbg-c-time{grid-column:9 / 11;grid-row:1 / 3;--g1:42,32,84;--g2:112,88,206;--gl:176,160,255;--cx:50%;--cy:62%;--cw:82%;--ch:70%;align-items:center;justify-content:center;text-align:center}" +
  ".gbg-c-done{grid-column:11 / 13;grid-row:1 / 3;--g1:44,98,72;--g2:60,128,92;--gl:150,235,185;--cx:50%;--cy:44%;--cw:74%;--ch:66%;align-items:center;justify-content:center;text-align:center}" +
  ".gbg-c-cons{grid-column:9 / 13;grid-row:3 / 7;padding:calc(var(--u) * 2.4);background:#0b0a0c;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1),inset 0 1px 0 0 rgba(255,255,255,.14);--gl:255,150,105}" +
  ".gbg-c-late{grid-column:1 / 3;grid-row:4 / 7;--g2:178,74,58;--g1:176,84,160;--gl:255,150,190;--cx:52%;--cy:50%;--cw:70%;--ch:80%}" +
  ".gbg-c-quote{grid-column:3 / 6;grid-row:4 / 6;--g1:120,120,128;--g2:150,150,158;--gl:225,225,235;--cx:50%;--cy:56%;--cw:84%;--ch:80%}" +
  ".gbg-c-voice{grid-column:6 / 9;grid-row:4 / 6;--ga:75deg;--g2:132,54,32;--g1:226,114,70;--cx:36%;--cy:66%;--cw:62%;--ch:72%}" +
  ".gbg-c-note{grid-column:3 / 9;grid-row:6 / 7;border-radius:99em;padding:0 calc(var(--u) * 4);flex-direction:row;align-items:center;justify-content:space-between;--g2:52,128,88;--g1:142,176,74;--gl:190,240,150;--cx:50%;--cy:38%;--cw:96%;--ch:120%}" +
  ".gbg-lab{font-size:calc(var(--u) * 1.45);font-weight:400;color:#fbf6f4}" +
  ".gbg-sub{margin-top:calc(var(--u) * .3);font-size:calc(var(--u) * 1.15);color:rgba(255,255,255,.46)}" +
  ".gbg-big{font-size:calc(var(--u) * 6.4);font-weight:200;line-height:.9;letter-spacing:-.03em;font-variant-numeric:tabular-nums;color:#fff}" +
  ".gbg-big i{font-style:normal;font-size:.46em;margin-left:.08em;color:rgba(255,255,255,.62)}" +
  ".gbg-grow{flex:1;min-height:0}.gbg-num{display:inline-block;text-align:right}" +
  // jar
  ".gbg-jar-l{flex:1;min-width:0;display:flex;flex-direction:column}" +
  ".gbg-jar-n{display:flex;align-items:baseline;gap:calc(var(--u) * 1.2)}" +
  ".gbg-jar-n .gbg-big{font-size:calc(var(--u) * 10.6)}" +
  ".gbg-jar-n>span{font-size:calc(var(--u) * 1.3);color:rgba(255,255,255,.52)}" +
  ".gbg-line{margin-top:calc(var(--u) * 1.6);width:calc(var(--u) * 21);height:calc(var(--u) * 1.4);display:flex;align-items:center;justify-content:space-between;background:linear-gradient(rgba(255,255,255,.22),rgba(255,255,255,.22)) center / 100% 1px no-repeat}" +
  ".gbg-line i{width:calc(var(--u) * 1.1);height:calc(var(--u) * 1.1);border-radius:50%;box-shadow:0 0 calc(var(--u) * .9) currentColor;background:currentColor}" +
  ".gbg-line i:first-child{width:calc(var(--u) * 1.4);height:calc(var(--u) * 1.4)}" +
  ".gbg-jar-r{flex:none;display:flex;align-items:flex-end;padding-right:calc(var(--u) * 1.4)}" +
    ".gbg-jar{display:block;width:calc(var(--u) * 19.8);height:calc(var(--u) * 28);overflow:visible}" +
  ".gbg-tok{transform:translateY(-190px);transition:transform .8s cubic-bezier(.3,1.25,.55,1) calc(.5s + var(--k) * .035s)}" +
  ".gbg-in .gbg-tok{transform:translateY(0)}" +
  // tasks
  ".gbg-c-tasks .gbg-lab{font-size:calc(var(--u) * 1.8);font-weight:500}" +
  ".gbg-list{margin-top:calc(var(--u) * 1.4);flex:1;min-height:0;display:flex;flex-direction:column;gap:calc(var(--u) * .6)}" +
  ".gbg-task{appearance:none;border:0;margin:0;font:inherit;text-align:left;cursor:pointer;flex:1;min-height:calc(var(--u) * 4.2);max-height:calc(var(--u) * 6.2);display:flex;align-items:center;gap:calc(var(--u) * 1.1);padding:0 calc(var(--u) * 1);border-radius:99em;" +
  "color:#f7f1ee;font-size:calc(var(--u) * 1.3);background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.05);transition:background .3s ease,color .3s ease}" +
  ".gbg-task:hover{background:rgba(255,255,255,.12)}" +
  ".gbg-task:focus-visible,.gbg-dock button:focus-visible{outline:2px solid #fff;outline-offset:2px}" +
  ".gbg-task>span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
  ".gbg-task[aria-checked=true]{color:rgba(255,255,255,.5);background:rgba(0,0,0,.34)}" +
  ".gbg-tick{flex:none;width:calc(var(--u) * 2.4);height:calc(var(--u) * 2.4);border-radius:50%;display:grid;place-items:center;box-shadow:inset 0 0 0 calc(var(--u) * .16) rgba(255,255,255,.8);transition:background .3s ease,box-shadow .3s ease}" +
  ".gbg-tick svg{width:60%;height:60%;opacity:0;transform:scale(.4);transition:opacity .25s ease,transform .35s cubic-bezier(.3,1.5,.5,1)}" +
  ".gbg-task[aria-checked=true] .gbg-tick{background:#8f6cf0;box-shadow:inset 0 0 0 calc(var(--u) * .16) #b7a0ff,0 0 calc(var(--u) * 1.2) rgba(143,108,240,.7)}" +
  ".gbg-task[aria-checked=true] .gbg-tick svg{opacity:1;transform:scale(1)}" +
  // time and done
  ".gbg-c-time .gbg-big,.gbg-c-done .gbg-big{font-size:calc(var(--u) * 5.6);font-weight:200}" +
  ".gbg-cap{margin-top:calc(var(--u) * .9);font-size:calc(var(--u) * 1.25);color:rgba(255,255,255,.86)}" +
  ".gbg-week{margin-top:calc(var(--u) * 1.5);display:flex;gap:calc(var(--u) * .9)}" +
  ".gbg-week i{width:calc(var(--u) * .5);height:calc(var(--u) * .5);border-radius:50%;background:rgba(255,255,255,.4)}" +
  ".gbg-week i[data-on]{background:#fff;box-shadow:0 0 calc(var(--u) * .8) #c9bcff}" +
  ".gbg-segs{margin-top:calc(var(--u) * 1.5);display:flex;gap:calc(var(--u) * .5)}" +
  ".gbg-segs i{width:calc(var(--u) * 2.4);height:calc(var(--u) * .42);border-radius:99em;background:rgba(255,255,255,.24);transition:background .4s ease,box-shadow .4s ease}" +
  ".gbg-segs i[data-on]{background:#fff;box-shadow:0 0 calc(var(--u) * .8) rgba(150,235,185,.9)}" +
  // consistency
  ".gbg-row{display:flex;align-items:center;justify-content:space-between;gap:calc(var(--u) * 1)}" +
  ".gbg-info{display:inline-grid;place-items:center;vertical-align:.08em;margin-left:calc(var(--u) * .6);width:calc(var(--u) * 1.5);height:calc(var(--u) * 1.5);border-radius:50%;font-size:calc(var(--u) * 1);color:rgba(255,255,255,.5);box-shadow:inset 0 0 0 1px rgba(255,255,255,.34)}" +
  ".gbg-dim{font-size:calc(var(--u) * 1.15);color:rgba(255,255,255,.4)}" +
  ".gbg-stat{margin-top:calc(var(--u) * 1.8);align-items:center}" +
  ".gbg-stat-l{display:flex;align-items:center;gap:calc(var(--u) * 1.2)}" +
  ".gbg-stat-l svg{width:calc(var(--u) * 3.2);height:calc(var(--u) * 3.2);color:#f2703a}" +
  ".gbg-stat .gbg-big{font-size:calc(var(--u) * 8.8)}" +
  ".gbg-up{height:calc(var(--u) * 2.6);padding:0 calc(var(--u) * 1.1);border-radius:99em;display:flex;align-items:center;font-size:calc(var(--u) * 1.15);color:#8fe0b0;background:rgba(72,160,110,.16);box-shadow:inset 0 0 0 1px rgba(110,210,150,.2)}" +
  ".gbg-heat{margin-top:calc(var(--u) * 1.6);flex:1;min-height:0;display:flex;align-items:center}" +
  ".gbg-heat-in{width:100%;max-width:calc(var(--u) * 40);display:grid;" +
  "grid-template-columns:calc(var(--u) * 2.2) repeat(16,minmax(0,1fr));grid-template-rows:calc(var(--u) * 1.9) repeat(7,auto);gap:calc(var(--u) * .45)}" +
  ".gbg-heat-in b{font-weight:400;font-size:calc(var(--u) * 1.05);color:rgba(255,255,255,.36);align-self:center;white-space:nowrap}" +
  ".gbg-cell{aspect-ratio:1;border-radius:22%;background:#f6f1ee;opacity:0;transform:scale(.3);transition:opacity .4s ease calc(.75s + var(--k) * .034s),transform .55s cubic-bezier(.3,1.4,.5,1) calc(.75s + var(--k) * .034s)}" +
  ".gbg-cell[data-on]{background:#ee6a3c;box-shadow:0 0 calc(var(--u) * .7) rgba(238,106,60,.45)}" +
  ".gbg-in .gbg-cell,.gbg-in .gbg-dot{opacity:1;transform:scale(1)}" +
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
  ".gbg-say{margin-top:calc(var(--u) * 1.4);font-size:calc(var(--u) * 2.9);font-weight:300;letter-spacing:-.01em;color:#fff}" +
  ".gbg-c-voice .gbg-lab{font-size:calc(var(--u) * 1.15);color:rgba(255,255,255,.7)}" +
  ".gbg-heard{margin-top:calc(var(--u) * 1);font-size:calc(var(--u) * 2.4);font-weight:300;line-height:1.22;letter-spacing:-.01em;color:#fff7f2}" +
  ".gbg-live-row{display:flex;align-items:center;gap:calc(var(--u) * 1)}" +
  ".gbg-live-row>span{font-size:calc(var(--u) * 1.15);color:rgba(255,255,255,.7);font-variant-numeric:tabular-nums}" +
  ".gbg-wave{display:flex;align-items:center;gap:calc(var(--u) * .32);height:calc(var(--u) * 2)}" +
  ".gbg-wave i{width:calc(var(--u) * .26);height:100%;border-radius:99em;background:#fff;transform:scaleY(var(--h));animation:gbg-wave 1.1s ease-in-out calc(var(--k) * -.13s) infinite alternate}" +
  "@keyframes gbg-wave{from{transform:scaleY(calc(var(--h) * .35))}to{transform:scaleY(var(--h))}}" +
  ".gbg-note-t{min-width:0}" +
  ".gbg-c-note .gbg-lab{font-size:calc(var(--u) * 1.1);color:rgba(255,255,255,.55)}" +
  ".gbg-c-note .gbg-say{margin-top:calc(var(--u) * .35);font-size:calc(var(--u) * 1.95);font-weight:400}" +
  ".gbg-spark{flex:none;width:calc(var(--u) * 3);height:calc(var(--u) * 3);color:#eaffd2}" +
  // dock
  ".gbg-dockband{flex:none;height:calc(var(--u) * 9.8);display:flex;align-items:center;justify-content:center}" +
  ".gbg-dock{display:flex;gap:calc(var(--u) * .7);padding:calc(var(--u) * .6);border-radius:99em;background:linear-gradient(180deg,rgba(255,255,255,.2),rgba(255,255,255,.08));-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);" +
  "box-shadow:inset 0 0 0 1px rgba(255,255,255,.14),inset 0 1px 0 rgba(255,255,255,.3),0 calc(var(--u) * 1) calc(var(--u) * 2.4) rgba(0,0,0,.5);" +
  "opacity:0;transform:translateY(calc(var(--u) * 2));transition:opacity .7s ease .95s,transform .9s cubic-bezier(.2,.8,.2,1) .95s}" +
  ".gbg-in .gbg-dock{opacity:1;transform:translateY(0)}" +
  ".gbg-dock button{appearance:none;border:0;margin:0;padding:0;font:inherit;cursor:pointer;width:calc(var(--u) * 4.8);height:calc(var(--u) * 4.8);border-radius:50%;display:grid;place-items:center;color:#fff;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);transition:background .35s ease,box-shadow .35s ease}" +
  ".gbg-dock button:hover{background:rgba(255,255,255,.16)}" +
  ".gbg-dock button[aria-pressed=true]{background:rgba(255,255,255,.34);box-shadow:inset 0 0 0 1px rgba(255,255,255,.4),0 0 calc(var(--u) * 1.6) rgba(255,255,255,.25)}" +
  ".gbg-dock svg{width:calc(var(--u) * 2);height:calc(var(--u) * 2)}" +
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
  "@media (prefers-reduced-motion: reduce){.gbg-card,.gbg-card>.gbg-veil,.gbg-tok,.gbg-cell,.gbg-dot,.gbg-dock,.gbg-tick svg{transition:none}.gbg-wave i{animation:none}}"

function Count({ to, run, wait = 0 }: { to: number; run: boolean; wait?: number }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!run) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setV(to)
      return
    }
    let raf = 0
    const t0 = performance.now() + wait
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / 1500))
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [run, to, wait])
  return <span className="gbg-num" style={{ minWidth: String(to).length + "ch" }}>{v}</span>
}

const Jar = (
  <svg className="gbg-jar" viewBox="0 0 150 212" aria-hidden="true" style={{ maxWidth: "none" }}>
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
      {TOKENS.map((t, k) => (
        <g key={k} className="gbg-tok" style={{ "--k": k } as CSSProperties}>
          <g transform={"translate(" + t.x.toFixed(1) + " " + t.y.toFixed(1) + ")"}>
            <circle cx="1.2" cy="2.6" r="13" fill="#12060c" fillOpacity="0.34" />
            <circle r="13" fill={TOKEN_COLOURS[t.c]} />
            <g transform={"rotate(" + t.a.toFixed(0) + ")"} fill="#2a1020" fillOpacity="0.8">
              <circle cx="-4.2" cy="-2.2" r="1.7" />
              <circle cx="4.2" cy="-2.2" r="1.7" />
              <path d="M-5.6 2.8Q0 9 5.6 2.8" fill="none" stroke="#2a1020" strokeOpacity="0.8" strokeWidth="1.8" strokeLinecap="round" />
            </g>
            <circle r="13" fill="url(#gbg-shade)" />
            <ellipse cx="-4.6" cy="-7" rx="3.6" ry="1.9" transform="rotate(-28 -4.6 -7)" fill="#fff" fillOpacity="0.55" />
            <circle r="12.6" fill="none" stroke="#1a0612" strokeOpacity="0.3" strokeWidth="0.8" />
          </g>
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
)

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
  const [done, setDone] = useState([true, false, false, false])
  const [group, setGroup] = useState(0)

  // build in once the board is on screen
  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver((e) => {
      if (e[e.length - 1].isIntersecting) {
        setSeen(true)
        io.disconnect()
      }
    }, { threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (!seen) return
    const id = window.setTimeout(() => setLive(true), 2300)
    return () => window.clearTimeout(id)
  }, [seen])

  // one eased light that follows the pointer across every tile
  useEffect(() => {
    const el = root.current
    if (!el) return
    const cards = Array.from(el.querySelectorAll(".gbg-card")) as HTMLElement[]
    const ease = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0.14
    const own = cards.map(() => 0)
    let x = 0, y = 0, a = 0, tx = 0, ty = 0, ta = 0, raf = 0, fresh = true
    const frame = () => {
      raf = 0
      x += (tx - x) * ease
      y += (ty - y) * ease
      a += (ta - a) * ease
      let busy = Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3 || Math.abs(ta - a) > 0.004
      cards.forEach((c, k) => {
        const r = c.getBoundingClientRect()
        // the wash belongs to the tile the pointer is really in, and fades in and out on its own
        const on = ta && tx >= r.left && tx <= r.right && ty >= r.top && ty <= r.bottom ? 1 : 0
        own[k] += (on - own[k]) * ease * 0.7
        if (Math.abs(on - own[k]) > 0.004) busy = true
        c.style.setProperty("--px", (x - r.left).toFixed(1) + "px")
        c.style.setProperty("--py", (y - r.top).toFixed(1) + "px")
        c.style.setProperty("--pr", a.toFixed(3))
        c.style.setProperty("--pa", own[k].toFixed(3))
      })
      if (busy) raf = requestAnimationFrame(frame)
    }
    const move = (e: PointerEvent) => {
      tx = e.clientX
      ty = e.clientY
      ta = 1
      if (fresh) {
        x = tx
        y = ty
        fresh = false
      }
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const leave = () => {
      ta = 0
      fresh = true
      if (!raf) raf = requestAnimationFrame(frame)
    }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerleave", leave)
    return () => {
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerleave", leave)
      cancelAnimationFrame(raf)
    }
  }, [])

  const count = done.filter(Boolean).length
  const lit = GROUPS[group]
  const card = (id: string, i: number) => ({
    className: "gbg-card gbg-c-" + id,
    style: { "--i": i } as CSSProperties,
    "data-off": lit.length && !lit.includes(id) ? "" : undefined,
  })

  return (
    <div ref={root} className={"gbg-root" + (seen ? " gbg-in" : "") + (live ? " gbg-live" : "") + (className ? " " + className : "")} style={{ height }}>
      <style>{CSS}</style>
      <div className="gbg-stage">
        <div className="gbg-surface">
          <div className="gbg-scroll">
            <div className="gbg-head">
              <div className="gbg-hello">
                <b>Morning,</b> {name}
              </div>
              <div className="gbg-head-r">
                <div className="gbg-month">December 2026</div>
                <div className="gbg-me" aria-hidden="true">{name.slice(0, 1)}</div>
              </div>
            </div>
            <div className="gbg-grid">
              <section {...card("jar", 0)}>
                <i className="gbg-veil" />
                <div className="gbg-jar-l">
                  <div className="gbg-lab">Ship jar</div>
                  <div className="gbg-sub">December</div>
                  <div className="gbg-grow" />
                  <div className="gbg-jar-n">
                    <div className="gbg-big"><Count to={64} run={seen} wait={350} /></div>
                    <span>components shipped</span>
                  </div>
                  <div className="gbg-line" aria-hidden="true">
                    {TOKEN_COLOURS.map((c) => <i key={c} style={{ color: c }} />)}
                  </div>
                </div>
                <div className="gbg-jar-r">
                  {Jar}
                </div>
              </section>

              <section {...card("tasks", 1)}>
                <i className="gbg-veil" />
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
                <i className="gbg-veil" />
                <div className="gbg-big">16:00</div>
                <div className="gbg-cap">Client 2 review</div>
                <div className="gbg-week" aria-hidden="true">
                  {[0, 1, 2, 3, 4, 5, 6].map((d) => <i key={d} data-on={d === 4 ? "" : undefined} />)}
                </div>
              </section>

              <section {...card("done", 3)}>
                <i className="gbg-veil" />
                <div className="gbg-big">{count}/4</div>
                <div className="gbg-cap">Done today</div>
                <div className="gbg-segs" aria-hidden="true">
                  {[0, 1, 2, 3].map((d) => <i key={d} data-on={d < count ? "" : undefined} />)}
                </div>
              </section>

              <section {...card("cons", 5)}>
                <i className="gbg-veil" />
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
                <i className="gbg-veil" />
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
                <i className="gbg-veil" />
                <div className="gbg-lab">You keep saying</div>
                <div className="gbg-sub">This month</div>
                <div className="gbg-say">“One more pass”</div>
                <div className="gbg-grow" />
                <div className="gbg-end">
                  <div className="gbg-big"><Count to={9} run={seen} wait={1000} /><i>×</i></div>
                  <div className="gbg-sub">times said</div>
                </div>
              </section>

              <section {...card("voice", 7)}>
                <i className="gbg-veil" />
                <div className="gbg-row">
                  <div className="gbg-lab">You’re saying</div>
                  <div className="gbg-live-row">
                    <div className="gbg-wave" aria-hidden="true">
                      {[0.5, 0.9, 0.6, 1, 0.7, 0.4, 0.8].map((h, k) => <i key={k} style={{ "--h": h, "--k": k } as CSSProperties} />)}
                    </div>
                    <span><Count to={14} run={seen} wait={1100} /> sec</span>
                  </div>
                </div>
                <div className="gbg-grow" />
                <div className="gbg-heard">Remind me to ask Client 1 for feedback on…</div>
              </section>

              <section {...card("note", 8)}>
                <i className="gbg-veil" />
                <div className="gbg-note-t">
                  <div className="gbg-lab">Still noticed</div>
                  <div className="gbg-say">Your best builds start from a reference.</div>
                </div>
                <svg className="gbg-spark" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.5c.9 5.6 3 8.6 10.5 10.500-7.5 1.9-9.6 4.900-10.5 10.500-.9-5.600-3-8.600-10.500-10.5 7.500-1.9 9.600-4.9 10.500-10.5z" /></svg>
              </section>
            </div>
          </div>
          <div className="gbg-dockband">
            <div className="gbg-dock" role="group" aria-label="Show">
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
