"use client"

// Isometric Portfolio Template
// A one-page developer portfolio drawn like a technical drawing. The name is a
// solid you can extrude letter by letter; it folds flat into the header as you
// scroll and stands back up in the closing title block.
// React only. The mark is Canvas 2D, the project drawings are a small WebGL2 pass.

import { useCallback, useEffect, useId, useRef, useState } from "react"
import type { CSSProperties, ReactNode } from "react"
import { flushSync } from "react-dom"

// #region logic
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a))

// Letters on a 4 x 5 grid, one stroke unit wide. Outer loops run clockwise (y
// down) and holes the other way, so (dy, -dx) always points out of the solid.
const O8 = "1.1,0 2.9,0 4,1.1 4,3.9 2.9,5 1.1,5 0,3.9 0,1.1"
const O8H = "1.5,1 1,1.5 1,3.5 1.5,4 2.5,4 3,3.5 3,1.5 2.5,1"
const BOWL = "1,1 1,2.2 2.6,2.2 3,1.8 3,1.4 2.6,1"
const S5 = "1.1,0 4,0 4,1 1.5,1 1,1.4 1.4,2 2.9,2 4,3.1 4,3.9 2.9,5 0,5 0,4 2.5,4 3,3.6 2.6,3 1.1,3 0,1.9 0,1.1"
const GLYPHS: { [ch: string]: string } = {
  A: "1.1,0 2.9,0 4,1.1 4,5 3,5 3,3.6 1,3.6 1,5 0,5 0,1.1|1.5,1 1,1.5 1,2.6 3,2.6 3,1.5 2.5,1",
  B: "0,0 2.9,0 3.8,0.9 3.8,1.8 3.2,2.4 4,3.2 4,4 3,5 0,5|1,1 1,2 2.4,2 2.8,1.6 2.8,1.3 2.5,1|1,2.9 1,4 2.6,4 3,3.6 3,3.3 2.6,2.9",
  C: "1.1,0 4,0 4,1 1.5,1 1,1.5 1,3.5 1.5,4 4,4 4,5 1.1,5 0,3.9 0,1.1",
  D: "0,0 2.9,0 4,1.1 4,3.9 2.9,5 0,5|1,1 1,4 2.5,4 3,3.5 3,1.5 2.5,1",
  E: "0,0 4,0 4,1 1,1 1,2 3.4,2 3.4,3 1,3 1,4 4,4 4,5 0,5",
  F: "0,0 4,0 4,1 1,1 1,2.1 3.4,2.1 3.4,3.1 1,3.1 1,5 0,5",
  G: "1.1,0 4,0 4,1 1.5,1 1,1.5 1,3.5 1.5,4 3,4 3,3.2 2.1,3.2 2.1,2.3 4,2.3 4,5 1.1,5 0,3.9 0,1.1",
  H: "0,0 1,0 1,2 3,2 3,0 4,0 4,5 3,5 3,3 1,3 1,5 0,5",
  I: "0.5,0 3.5,0 3.5,1 2.5,1 2.5,4 3.5,4 3.5,5 0.5,5 0.5,4 1.5,4 1.5,1 0.5,1",
  J: "3,0 4,0 4,3.9 2.9,5 1.1,5 0,3.9 0,3 1,3 1,3.5 1.5,4 2.5,4 3,3.5",
  K: "0,0 1,0 1,1.75 2.6,0 4,0 1.71,2.5 4,5 2.6,5 1,3.25 1,5 0,5",
  L: "0,0 1,0 1,4 4,4 4,5 0,5",
  M: "0,0 1.1,0 2,1.3 2.9,0 4,0 4,5 3,5 3,1.8 2,3.2 1,1.8 1,5 0,5",
  N: "0,0 1.1,0 3,3 3,0 4,0 4,5 2.9,5 1,2 1,5 0,5",
  O: O8 + "|" + O8H,
  P: "0,0 2.9,0 4,1.1 4,2.1 2.9,3.2 1,3.2 1,5 0,5|" + BOWL,
  Q: "1.1,0 2.9,0 4,1.1 4,5 1.1,5 0,3.9 0,1.1|" + O8H,
  R: "0,0 2.9,0 4,1.1 4,2.2 3,3.2 4,5 2.8,5 1.8,3.2 1,3.2 1,5 0,5|" + BOWL,
  S: S5,
  T: "0,0 4,0 4,1 2.5,1 2.5,5 1.5,5 1.5,1 0,1",
  U: "0,0 1,0 1,3.5 1.5,4 2.5,4 3,3.5 3,0 4,0 4,3.9 2.9,5 1.1,5 0,3.9",
  V: "0,0 1.1,0 2,3.2 2.9,0 4,0 2.6,5 1.4,5",
  W: "0,0 1,0 1,3.2 2,1.8 3,3.2 3,0 4,0 4,5 2.9,5 2,3.7 1.1,5 0,5",
  X: "0,0 1.3,0 2,1.4 2.7,0 4,0 2.65,2.5 4,5 2.7,5 2,3.6 1.3,5 0,5 1.35,2.5",
  Y: "0,0 1.2,0 2,1.7 2.8,0 4,0 2.5,2.9 2.5,5 1.5,5 1.5,2.9",
  Z: "0,0 4,0 4,1.1 1.4,4 4,4 4,5 0,5 0,3.9 2.6,1 0,1",
  "0": O8 + "|" + O8H,
  "1": "0.6,0 2.5,0 2.5,4 3.5,4 3.5,5 0.5,5 0.5,4 1.5,4 1.5,1 0.6,1",
  "2": "0,0 2.9,0 4,1.1 4,1.9 2.9,3 1.4,3 1,3.4 1,4 4,4 4,5 0,5 0,3.1 1.1,2 2.6,2 3,1.6 3,1.4 2.6,1 0,1",
  "3": "0,0 4,0 4,5 0,5 0,4 3,4 3,3 0.8,3 0.8,2 3,2 3,1 0,1",
  "4": "0,0 1,0 1,2 3,2 3,0 4,0 4,5 3,5 3,3 0,3",
  "5": "0,0 4,0 4,1 1,1 1,2 2.9,2 4,3.1 4,3.9 2.9,5 0,5 0,4 2.5,4 3,3.5 2.5,3 0,3",
  "6": "0,0 4,0 4,1 1,1 1,2 4,2 4,5 0,5|1,3 1,4 3,4 3,3",
  "7": "0,0 4,0 4,1.1 2.4,5 1.2,5 2.8,1 0,1",
  "8": "0,0 4,0 4,5 0,5|1,1 1,2 3,2 3,1|1,3 1,4 3,4 3,3",
  "9": "0,0 4,0 4,5 0,5 0,4 3,4 3,3 0,3|1,1 1,2 3,2 3,1",
}
type Pt = [number, number]
const parseGlyph = (s: string) => s.split("|").map((l) => l.split(" ").map((p) => p.split(",").map(Number) as Pt))

/** Letters laid out on the plan: one row, or as few letters per row as `rows` asks for. */
function layoutWord(word: string, rows: number) {
  const chars = [...word.toUpperCase()].filter((c) => GLYPHS[c])
  const per = Math.max(1, Math.ceil(chars.length / rows))
  const letters = chars.map((ch, i) => ({ ch, x: (i % per) * 5, y: Math.floor(i / per) * 6, loops: parseGlyph(GLYPHS[ch]) }))
  return { letters, w: Math.max(4, per * 5 - 1), d: Math.max(5, Math.ceil(chars.length / per) * 6 - 1) }
}

const ISO_YAW = Math.PI / 4
const ISO_PITCH = Math.asin(Math.tan(Math.PI / 6)) // 35.26 degrees: all three axes foreshorten alike

/** An orthographic camera on the plan. yaw 0 and pitch 90 is straight down; the ISO pair is isometric. */
function camera(yaw: number, pitch: number, u: number, cx: number, cy: number, mx: number, my: number, mz: number) {
  const ca = Math.cos(yaw), sa = Math.sin(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch)
  return {
    u, ca, sa, sp, cp,
    at: (x: number, y: number, z: number): Pt => [
      cx + u * ((x - mx) * ca + (y - my) * sa),
      cy + u * ((-(x - mx) * sa + (y - my) * ca) * sp - (z - mz) * cp),
    ],
    depth: (x: number, y: number) => -x * sa + y * ca,
  }
}

/** The largest unit that fits the word, extruded to `h`, inside a box. */
function fitUnit(w: number, d: number, h: number, boxW: number, boxH: number, iso: boolean) {
  if (!iso) return Math.min(boxW / w, boxH / d)
  const k = Math.SQRT1_2
  return Math.min(boxW / ((w + d) * k), boxH / ((w + d) * k * Math.sin(ISO_PITCH) + h * Math.cos(ISO_PITCH)))
}

/** Visible walls of one letter, cut at unit steps and sorted far to near. */
function walls(l: { x: number; y: number; loops: Pt[][] }, ca: number, sa: number) {
  const out: { a: Pt; b: Pt; n: Pt; t: number; first: boolean; last: boolean; z: number }[] = []
  for (const loop of l.loops)
    for (let i = 0; i < loop.length; i++) {
      const p = loop[i], q = loop[(i + 1) % loop.length]
      const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy)
      const n: Pt = [dy / len, -dx / len]
      if (-n[0] * sa + n[1] * ca <= 0.001) continue
      const k = Math.max(1, Math.ceil(len))
      for (let s = 0; s < k; s++) {
        const a: Pt = [l.x + p[0] + (dx * s) / k, l.y + p[1] + (dy * s) / k]
        const b: Pt = [l.x + p[0] + (dx * (s + 1)) / k, l.y + p[1] + (dy * (s + 1)) / k]
        // t: distance along the wall's own direction, so hatching runs on across the cuts
        out.push({ a, b, n, t: (a[0] * dx + a[1] * dy) / len, first: s === 0, last: s === k - 1, z: -((a[0] + b[0]) / 2) * sa + ((a[1] + b[1]) / 2) * ca })
      }
    }
  return out.sort((m, k) => m.z - k.z)
}

/** Ends of the hatch lines t + z = c that cross a wall `len` long and `h` high. */
function hatch(t: number, len: number, h: number, step: number) {
  const out: [number, number, number, number][] = []
  for (let k = Math.ceil(t / step); k * step < t + len + h; k++) {
    const c = k * step, z0 = Math.max(0, c - t - len), z1 = Math.min(h, c - t)
    if (z1 - z0 > 0.004) out.push([c - z0 - t, z0, c - z1 - t, z1])
  }
  return out
}

/** A pressed letter dips and the dip travels outwards, one letter at a time. */
function ripple(age: number, distance: number) {
  const x = (age - distance * 0.085) / 0.62
  return x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * easeOut(x)) * Math.pow(0.62, distance)
}

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
/** Height to pitch: taller is higher, always on a pentatonic scale from A3. */
const pitchOf = (h: number, lo: number, hi: number) => 220 * Math.pow(2, SCALE[Math.round(clamp((h - lo) / (hi - lo)) * 10)] / 12)

/** Sum of the days inside weeks a to b (inclusive). */
const sumWeeks = (days: number[], a: number, b: number) => days.slice(a * 7, (b + 1) * 7).reduce((s, v) => s + v, 0)

/** Placeholder activity: seeded, so server and client agree. Replace it with `activity`. */
function sampleDays(weeks = 52, seed = 11) {
  let s = seed
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const w = Math.floor(i / 7), d = i % 7
    const tide = 0.5 + 0.5 * Math.sin(w * 0.33 + 1.1) * Math.cos(w * 0.12)
    const v = rnd() * (d === 0 || d === 6 ? 0.45 : 1) * (0.35 + tide)
    return v < 0.16 ? 0 : Math.round(v * 11)
  })
}
/** 0 to 4: how dark a day is hatched, against the busiest day. */
const toneOf = (v: number, max: number) => (v <= 0 ? 0 : Math.min(4, 1 + Math.floor((v / Math.max(1, max)) * 3.999)))
// #endregion logic

const mix = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const x = p(a), y = p(b)
  return "rgb(" + x.map((v, i) => Math.round(lerp(v, y[i], t))).join(",") + ")"
}

/* ------------------------------------------------------------------ content */

export type IsometricProject = {
  title: string
  client: string
  line: string
  /** Still shown before the clip loads. Serve it with CORS so it can be drawn. */
  poster: string
  /** Muted loop of the finished piece. Optional. */
  video?: string
  href?: string
  alt: string
}
export type IsometricLayer = { name: string; line: string }
export type IsometricRole = { role: string; client: string; time: string }
export type IsometricLink = { label: string; href: string }

const MEDIA = "https://kedhar-components.pages.dev/stepwall-studio-template/"
const LIVE = "https://kedhar-components.pages.dev/#"

const PROJECTS: IsometricProject[] = [
  { title: "Project 01", client: "Client 1", line: "A skincare launch told in one scene, where scrolling fills the room with water.", poster: MEDIA + "work-02.webp", video: MEDIA + "work-02.mp4", href: LIVE + "serum-dive-scroll-hero", alt: "A glass serum bottle in front of large lettering on a pink wall" },
  { title: "Project 02", client: "Client 2", line: "A home page made of working switches. The ones that are on spell the name.", poster: MEDIA + "work-03.webp", video: MEDIA + "work-03.mp4", href: LIVE + "switchboard-folio-template", alt: "A blue page covered in small toggle switches that spell a name" },
  { title: "Project 03", client: "Client 3", line: "A curtain of sequins that you brush with the pointer, one row at a time.", poster: MEDIA + "work-01.webp", video: MEDIA + "work-01.mp4", href: LIVE + "sequin-wall-hero", alt: "Red sequin cloth with a name turned over in silver sequins" },
]
const LAYERS: IsometricLayer[] = [
  { name: "Grid", line: "Columns, margins and one spacing step, settled before anything is placed." },
  { name: "Type", line: "A few sizes with clear jobs, so the page can be read from across the room." },
  { name: "Parts", line: "Buttons, fields and charts as components, each with every state drawn." },
  { name: "Motion", line: "How it arrives, answers and leaves, timed on the finished screen." },
]
const ROLES: IsometricRole[] = [
  { role: "Design engineer", client: "Client 3", time: "20XX to now" },
  { role: "Interface developer", client: "Client 2", time: "20XX to 20XX" },
  { role: "Interface designer", client: "Client 1", time: "20XX to 20XX" },
]
const LINKS: IsometricLink[] = [
  { label: "GitHub", href: "https://github.com/Kedhareswer" },
  { label: "21st.dev", href: "https://21st.dev/@kedhareswer" },
]
const FONTS = "https://fonts.googleapis.com/css2?family=Spline+Sans+Mono:wght@400;500&family=Spline+Sans:wght@400;500&display=swap"

/* -------------------------------------------------------------------- style */

const CSS = `
.ipt-root{--paper:#ffffff;--ink:#14161c;--dim:#59606f;--rule:#d5d9e2;--hot:#1f43ff;--on-hot:#ffffff;
position:relative;width:100%;box-sizing:border-box;overflow:hidden;isolation:isolate;background:var(--paper);color:var(--ink);color-scheme:light;
font-family:"Spline Sans",ui-sans-serif,system-ui,sans-serif;font-size:17px;line-height:1.5;-webkit-font-smoothing:antialiased;container:ipt / size;--g:40px;--head:64px}
:where(.dark) .ipt-root:not([data-theme="light"]),.ipt-root[data-theme="dark"]{--paper:#12338f;--ink:#e9efff;--dim:#b9c8f4;--rule:#3a58b0;--hot:#ffffff;--on-hot:#12338f;color-scheme:dark}
.ipt-root :where(*,*::before,*::after){box-sizing:border-box}
.ipt-root :where(h1,h2,h3,p,ol,ul,dl,dd,figure,table){margin:0;padding:0;font-size:inherit;font-weight:inherit;list-style:none}
.ipt-root :where(a){color:inherit;text-decoration:none}
.ipt-root :where(button){font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:inherit}
.ipt-root :where(img,video,canvas,svg){display:block;max-width:none}
.ipt-root :where(a,button,[role="slider"]):focus-visible{outline:2px solid var(--hot);outline-offset:4px}
.ipt-scroll{position:absolute;inset:0;overflow-x:hidden;overflow-y:auto;scrollbar-width:none;overscroll-behavior-y:auto}
.ipt-scroll::-webkit-scrollbar{display:none}
.ipt-mark{position:absolute;left:0;top:0;z-index:4;pointer-events:none}
.ipt-mono{font-family:"Spline Sans Mono",ui-monospace,monospace;font-size:13px;line-height:1.5;letter-spacing:0}
.ipt-dim{color:var(--dim)}
.ipt-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}

.ipt-head{position:absolute;inset:0 0 auto 0;height:var(--head);z-index:3;display:flex;align-items:center;justify-content:space-between;padding:0 var(--g);background:var(--paper);border-bottom:1px solid var(--rule)}
.ipt-home{position:relative;display:flex;align-items:center;height:44px;white-space:nowrap;font-weight:500}
.ipt-slot{position:absolute;left:0;top:50%}
.ipt-nav{display:flex;align-items:center;gap:28px}
.ipt-nav a,.ipt-nav button{position:relative;display:inline-flex;align-items:center;height:44px;white-space:nowrap}
.ipt-nav a::after{content:"";position:absolute;left:0;right:0;bottom:10px;height:1.5px;background:var(--hot);transform:scaleX(0);transform-origin:0 50%;transition:transform .35s cubic-bezier(.2,.7,.2,1)}
.ipt-nav a[aria-current]::after{transform:scaleX(1)}
.ipt-swatch{width:14px;height:14px;margin-right:9px;border:1.5px solid var(--ink);background:#12338f}
.ipt-root[data-dark="1"] .ipt-swatch{background:#ffffff}
.ipt-hov{background:linear-gradient(var(--hot),var(--hot)) 0 100%/0 1.5px no-repeat;transition:background-size .35s cubic-bezier(.2,.7,.2,1)}

.ipt-hero{position:relative;height:140cqh}
.ipt-stage{position:sticky;top:0;height:100cqh;padding:calc(var(--head) + 44px) var(--g) 30px;touch-action:pan-y}
.ipt-title{font-size:clamp(30px,min(5cqw,9cqh),84px);line-height:1.02;letter-spacing:-.035em;font-weight:500}
.ipt-title span{display:block;width:max-content}
.ipt-title span+span{margin-left:.92em}
.ipt-lede{position:absolute;right:var(--g);bottom:30px;width:min(340px,38cqw)}
.ipt-cta{display:inline-flex;align-items:center;justify-content:center;height:48px;padding:0 24px;margin-top:22px;background:var(--hot);color:var(--on-hot);font-weight:500;transition:box-shadow .3s,transform .3s cubic-bezier(.2,.7,.2,1)}
.ipt-cta:active{transform:translateY(1px)}
.ipt-cap{position:absolute;left:var(--g);bottom:30px;display:flex;gap:20px;align-items:center;height:24px;white-space:nowrap}
.ipt-cap button{height:24px;color:var(--ink);border-bottom:1px solid var(--dim)}
.ipt-cap button[hidden]{display:none}
.ipt-in{opacity:0;translate:0 14px;transition:opacity .7s cubic-bezier(.2,.7,.2,1),translate .9s cubic-bezier(.2,.7,.2,1);transition-delay:calc(var(--i)*.13s)}
.ipt-root[data-ready="1"] .ipt-in{opacity:1;translate:0 0}

.ipt-work{position:relative;padding:0 var(--g);margin-top:14cqh}
.ipt-plate{position:relative;padding-bottom:17cqh}
.ipt-plate:nth-child(2){margin-left:16.6%}
.ipt-plate:nth-child(3){margin-right:16.6%}
.ipt-view{position:relative;aspect-ratio:16/9;max-height:calc(100cqh - var(--head) - 200px);width:100%;overflow:hidden;border:1px solid var(--ink);background:var(--paper);touch-action:pan-y;cursor:ew-resize}
.ipt-view video,.ipt-view img,.ipt-view canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 0}
.ipt-view canvas{clip-path:inset(0 0 0 calc(var(--cut)*100%))}
.ipt-cut{position:absolute;top:0;bottom:0;left:calc(var(--cut)*100%);width:44px;margin-left:-22px;display:block;cursor:ew-resize}
.ipt-cut::before{content:"";position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:var(--hot)}
.ipt-cut::after{content:"";position:absolute;left:50%;top:50%;width:12px;height:44px;margin:-22px 0 0 -6px;background:var(--hot);border:1.5px solid var(--paper)}
.ipt-scale{position:relative;height:34px;color:var(--dim)}
.ipt-scale i{position:absolute;top:14px;height:1px;background:var(--ink)}
.ipt-scale i::before,.ipt-scale i::after{content:"";position:absolute;top:-5px;width:1px;height:11px;background:var(--ink)}
.ipt-scale i::before{left:0}.ipt-scale i::after{right:0}
.ipt-scale b{position:absolute;top:4px;padding:0 8px;background:var(--paper);font-weight:400;white-space:nowrap;transform:translateX(-50%)}
.ipt-about{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr) auto;gap:8px 40px;align-items:baseline;padding-top:14px}
.ipt-h{font-size:clamp(28px,3.6cqw,52px);line-height:1.06;letter-spacing:-.03em;font-weight:500;text-wrap:balance}
.ipt-link{justify-self:end;white-space:nowrap;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px;text-decoration-color:var(--dim)}

.ipt-layers{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:40px;align-items:center;padding:10cqh var(--g);border-top:1px solid var(--rule);min-height:calc(100cqh - var(--head))}
.ipt-list{margin-top:36px}
.ipt-list button{display:block;width:100%;padding:16px 0;border-top:1px solid var(--rule)}
.ipt-list li:last-child button{border-bottom:1px solid var(--rule)}
.ipt-list strong{display:block;font-size:24px;line-height:1.2;letter-spacing:-.02em;font-weight:500;color:var(--dim);transition:color .3s}
.ipt-list button[aria-pressed="true"] strong{color:var(--hot)}
.ipt-fold{display:grid;grid-template-rows:0fr;transition:grid-template-rows .5s cubic-bezier(.2,.7,.2,1)}
.ipt-fold>span{overflow:hidden;min-height:0;opacity:0;transition:opacity .3s}
.ipt-fold>span>span{display:block;padding-top:6px;max-width:40ch}
.ipt-list button[aria-pressed="true"] .ipt-fold{grid-template-rows:1fr}
.ipt-list button[aria-pressed="true"] .ipt-fold>span{opacity:1;transition-delay:.15s}
.ipt-ex{width:100%;height:min(calc(100cqh - var(--head) - 21cqh),92cqw);overflow:visible}
.ipt-ex text{font-family:"Spline Sans",ui-sans-serif,system-ui,sans-serif;font-weight:500}
.ipt-sheet{cursor:pointer;color:var(--ink);transition:color .35s}
.ipt-sheet[data-on="1"]{color:var(--hot)}
.ipt-sheet .ipt-pane{fill:var(--paper);fill-opacity:.7;stroke:currentColor;stroke-width:1.4}
.ipt-sheet .ipt-ln{fill:none;stroke:currentColor;stroke-width:1.4}
.ipt-sheet .ipt-fl{fill:currentColor}

.ipt-year{position:relative;padding:12cqh var(--g) 8cqh;border-top:1px solid var(--rule)}
.ipt-year .ipt-h{font-variant-numeric:tabular-nums}
.ipt-grid{position:relative;margin-top:44px;padding-top:44px;touch-action:pan-y;user-select:none;cursor:grab}
.ipt-grid svg{width:100%;height:auto}
.ipt-veil{position:absolute;top:44px;bottom:0;background:var(--paper);opacity:.78;pointer-events:none}
.ipt-span{position:absolute;top:0;height:44px;pointer-events:none}
.ipt-span::before{content:"";position:absolute;left:0;right:0;top:16px;height:1.5px;background:var(--hot)}
.ipt-span b{position:absolute;left:50%;top:6px;transform:translateX(-50%);padding:0 9px;background:var(--paper);color:var(--hot);font-weight:500;white-space:nowrap}
.ipt-jaw{position:absolute;top:0;bottom:-14px;width:44px;margin-left:-22px;cursor:ew-resize;touch-action:none}
.ipt-jaw::before{content:"";position:absolute;left:50%;top:6px;bottom:0;width:2px;margin-left:-1px;background:var(--hot)}
.ipt-jaw::after{content:"";position:absolute;left:50%;bottom:0;width:12px;height:22px;margin-left:-6px;background:var(--hot)}
.ipt-key{display:flex;align-items:center;justify-content:space-between;gap:24px;margin-top:30px}
.ipt-key span{display:flex;align-items:center;gap:6px}
.ipt-key svg{width:16px;height:16px}

.ipt-foot{position:relative;min-height:100cqh;border-top:1px solid var(--rule);display:grid;grid-template-rows:minmax(0,1fr) auto;padding-top:var(--head)}
.ipt-close{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:40px;padding:4cqh var(--g);align-items:center}
.ipt-stand{min-height:300px;align-self:stretch;touch-action:pan-y}
.ipt-mail{display:block;width:max-content;max-width:100%;margin-top:22px;font-size:clamp(17px,1.65cqw,24px);letter-spacing:-.01em;text-decoration:underline;text-decoration-thickness:1.5px;text-underline-offset:6px;text-decoration-color:var(--hot);overflow-wrap:anywhere}
.ipt-acts{display:flex;gap:24px;margin-top:22px}
.ipt-acts button{white-space:nowrap;height:28px;border-bottom:1px solid var(--dim)}
.ipt-block{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,2.5fr) minmax(0,2.5fr);border-top:1.5px solid var(--ink)}
.ipt-block>*{padding:18px 24px 24px;border-left:1px solid var(--rule)}
.ipt-block>*:first-child{padding-left:var(--g);border-left:0}
.ipt-block>*:last-child{padding-right:var(--g)}
.ipt-block table{width:100%;border-collapse:collapse;text-align:left}
.ipt-block td,.ipt-block th{padding:7px 16px 7px 0;font-weight:400;border-top:1px solid var(--rule);vertical-align:baseline}
.ipt-block :is(td,th){white-space:nowrap}
.ipt-block tr:first-child :is(td,th){border-top:0;padding-top:0}
.ipt-block td:last-child{padding-right:0;text-align:right}
.ipt-block dd{margin-top:2px}
.ipt-block dd a{display:block;width:max-content;padding:3px 0}

.ipt-tap{display:none}
@media (hover:none){.ipt-pull{display:none}.ipt-tap{display:inline}}
@media (hover:hover){
.ipt-hov:hover{background-size:100% 1.5px}
.ipt-nav a:hover::after{transform:scaleX(1)}
.ipt-cta:hover{box-shadow:inset 0 0 0 2px var(--hot),inset 0 0 0 4px var(--on-hot)}
.ipt-list button:hover strong{color:var(--hot)}
.ipt-link:hover,.ipt-block dd a:hover{text-decoration:underline;text-decoration-color:var(--hot);text-underline-offset:5px}
}
@container ipt (max-width:1100px){
.ipt-about{grid-template-columns:minmax(0,1fr) auto}
.ipt-about p{grid-column:1;grid-row:2}
.ipt-block{grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr)}
}
@container ipt (max-width:900px){
.ipt-root .ipt-scroll,.ipt-head{--g:24px;--head:56px}
.ipt-nav{gap:22px}
.ipt-layers{gap:24px}
.ipt-block{grid-template-columns:auto minmax(0,1.3fr) minmax(0,1fr)}
.ipt-block>*{padding-left:18px;padding-right:18px}
.ipt-block td:first-child{display:none}
.ipt-plate:nth-child(2){margin-left:0}.ipt-plate:nth-child(3){margin-right:0}
}
@container ipt (min-width:560px) and (max-height:720px){
.ipt-lede{bottom:64px;font-size:15px;line-height:1.45}
.ipt-stage{padding-top:calc(var(--head) + 26px)}
.ipt-cap{bottom:16px}
.ipt-cta{height:42px;margin-top:14px}
}
@container ipt (min-width:560px) and (max-width:900px) and (max-height:720px){
.ipt-head{justify-content:flex-end;gap:40px}
.ipt-slot{left:auto;right:calc(100% + 14px)}
}
@container ipt (min-width:641px) and (max-width:900px) and (max-height:500px){
.ipt-name{display:none}
.ipt-slot{right:0}
}
@container ipt (min-width:560px) and (max-height:500px){
.ipt-lede p{display:none}
.ipt-title{font-size:26px}
.ipt-view{min-height:236px}
.ipt-layers{padding-top:5cqh;padding-bottom:5cqh}
.ipt-list{margin-top:14px}
.ipt-list button{padding:8px 0}
.ipt-close{grid-template-columns:minmax(0,1fr) auto;padding-top:0;padding-bottom:0}
.ipt-stand{min-height:200px}
.ipt-mail{font-size:16px;margin-top:14px}
.ipt-acts{gap:18px;margin-top:14px}
}
@container ipt (max-width:640px){
.ipt-root .ipt-scroll,.ipt-head{--g:20px}
.ipt-name{display:none}
.ipt-nav{gap:18px;font-size:15px}
.ipt-stage{padding-top:calc(var(--head) + 26px)}
.ipt-title{font-size:min(12.4cqw,54px)}
.ipt-title span+span{margin-left:.5em}
.ipt-lede{left:var(--g);right:var(--g);width:auto;bottom:66px}
.ipt-cta{margin-top:16px;width:100%}
.ipt-cap{bottom:20px;right:var(--g);justify-content:space-between}
.ipt-work{margin-top:4cqh}
.ipt-plate{padding-bottom:11cqh}
.ipt-view{aspect-ratio:4/3}
.ipt-about{grid-template-columns:minmax(0,1fr);gap:8px}
.ipt-about p{grid-row:auto}
.ipt-link{justify-self:start;padding:6px 0}
.ipt-layers{grid-template-columns:minmax(0,1fr);padding:9cqh var(--g)}
.ipt-draw{order:-1}
.ipt-list{margin-top:24px}
.ipt-list button{padding:13px 0}
.ipt-key{align-items:flex-start;flex-direction:column;gap:12px}
.ipt-close{grid-template-columns:minmax(0,1fr);gap:16px;align-content:start}
.ipt-stand{min-height:31cqh}
.ipt-mail{font-size:min(4.7cqw,20px)}
.ipt-block{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.ipt-block>*:first-child{grid-column:1/-1;border-bottom:1px solid var(--rule)}
.ipt-block>*:nth-child(2){border-left:0;padding-left:var(--g)}
}
@media (prefers-reduced-motion:reduce){
.ipt-root :where(*,*::before,*::after){transition-duration:.01s!important;transition-delay:0s!important}
.ipt-in{translate:0 0}
}
`

/* --------------------------------------------------------- the mark's engine */

type Ink = { paper: string; ink: string; dim: string; rule: string; hot: string }
type Live = { h: number; to: number; hot: number; hotTo: number; dimA: number; lift: number }
const LOW = 0.5
const HIGH = 4.25
const T = { trace: 0.25, tip: 1.5, pull: 3.05, ready: 2.75, end: 4.3 }

// Draws one letter: walls far to near, then the lid. `ctx` may be a canvas or the SVG recorder below.
function drawLetter(ctx: any, l: any, h: number, hot: number, cam: any, c: Ink, o: { solid: number; hatchA: number; step: number; line: number }) {
  const col = hot > 0.01 ? mix(c.ink, c.hot, hot) : c.ink
  const quad = (a: Pt, b: Pt) => {
    const p = [cam.at(a[0], a[1], 0), cam.at(b[0], b[1], 0), cam.at(b[0], b[1], h), cam.at(a[0], a[1], h)]
    ctx.moveTo(p[0][0], p[0][1])
    for (let i = 1; i < 4; i++) ctx.lineTo(p[i][0], p[i][1])
    ctx.closePath()
  }
  const seg = (a: Pt, b: Pt) => { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]) }
  const tall = h * cam.cp * cam.u
  if (tall > 0.4)
    for (const w of walls(l, cam.ca, cam.sa)) {
      const len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), ux = (w.b[0] - w.a[0]) / len, uy = (w.b[1] - w.a[1]) / len
      const pad = 0.4 / cam.u // hides the seam between two cuts of one wall
      const a: Pt = w.first ? w.a : [w.a[0] - ux * pad, w.a[1] - uy * pad], b: Pt = w.last ? w.b : [w.b[0] + ux * pad, w.b[1] + uy * pad]
      ctx.beginPath(); quad(a, b); ctx.fillStyle = o.solid > 0 ? mix(c.paper, c.ink, o.solid) : c.paper; ctx.fill()
      const shade = -w.n[0] // walls that turn away from the south are hatched, the darker the further
      if (shade > 0.2 && o.hatchA > 0.01) {
        ctx.beginPath()
        for (const s of hatch(w.t, len, h, o.step * (shade > 0.9 ? 1 : 2)))
          seg(cam.at(w.a[0] + ux * s[0], w.a[1] + uy * s[0], s[1]), cam.at(w.a[0] + ux * s[2], w.a[1] + uy * s[2], s[3]))
        ctx.globalAlpha = o.hatchA; ctx.strokeStyle = col; ctx.lineWidth = o.line * 0.62; ctx.stroke(); ctx.globalAlpha = 1
      }
      ctx.beginPath()
      seg(cam.at(w.a[0], w.a[1], 0), cam.at(w.b[0], w.b[1], 0))
      if (w.first) seg(cam.at(w.a[0], w.a[1], 0), cam.at(w.a[0], w.a[1], h))
      if (w.last) seg(cam.at(w.b[0], w.b[1], 0), cam.at(w.b[0], w.b[1], h))
      ctx.strokeStyle = col; ctx.lineWidth = o.line; ctx.stroke()
    }
  ctx.beginPath()
  for (const loop of l.loops) {
    loop.forEach((p: Pt, i: number) => { const q = cam.at(l.x + p[0], l.y + p[1], h); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]) })
    ctx.closePath()
  }
  ctx.fillStyle = mix(mix(c.paper, c.ink, o.solid).replace(/rgb\((\d+),(\d+),(\d+)\)/, (_: string, r: string, g: string, b: string) => "#" + [r, g, b].map((v) => (+v).toString(16).padStart(2, "0")).join("")), c.hot, hot)
  ctx.fill("evenodd"); ctx.strokeStyle = col; ctx.lineWidth = o.line; ctx.stroke()
}

/** A stand-in for a 2D context that writes SVG paths, for "Save this drawing". */
function svgRecorder() {
  let d = ""
  const out: string[] = []
  const n = (v: number) => Math.round(v * 100) / 100
  const r: any = {
    fillStyle: "", strokeStyle: "", lineWidth: 1, globalAlpha: 1,
    beginPath: () => { d = "" }, moveTo: (x: number, y: number) => { d += "M" + n(x) + " " + n(y) }, lineTo: (x: number, y: number) => { d += "L" + n(x) + " " + n(y) }, closePath: () => { d += "Z" },
    fill: () => out.push('<path d="' + d + '" fill="' + r.fillStyle + '" fill-rule="evenodd"/>'),
    stroke: () => out.push('<path d="' + d + '" fill="none" stroke="' + r.strokeStyle + '" stroke-width="' + n(r.lineWidth) + '" stroke-opacity="' + r.globalAlpha + '" stroke-linejoin="round" stroke-linecap="round"/>'),
    out,
  }
  return r
}

/** Runs the drawn name: intro, extruding, folding into the header, standing up in the footer. */
function runMark(root: HTMLElement, word: string, drawIn: boolean, on: { ready: () => void; altered: (v: boolean) => void; heights: (h: number[]) => void }) {
  const q = (s: string) => root.querySelector(s) as HTMLElement
  const canvas = q(".ipt-mark") as unknown as HTMLCanvasElement, ctx = canvas.getContext("2d")!
  const scroller = q(".ipt-scroll"), slot = q(".ipt-slot"), stand = q(".ipt-stand"), name = q(".ipt-name"), stage = q(".ipt-stage"), foot = q(".ipt-foot"), lede = q(".ipt-lede")
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  let W = 0, H = 0, D = 1, head = 64, gut = 40, raf = 0, last = 0, clock = drawIn && !still ? 0 : T.end, ready = false
  let plan = layoutWord(word, 1), heroU = 40, base = 1.5, box = { x: 0, y: 0, w: 1, h: 1 }, dockU = 4, colors: Ink
  let p = 0, f = 0, hover = -1, focus = -1, sound = false, audio: AudioContext | null = null, first = true, side = false, cam: any = null, where = "hero"
  let gap = [0, 1], floor = 0
  let keep: { x: number; y: number; w: number; h: number }[] = []
  let drag: { i: number; y: number; h: number; moved: boolean; id: number; touch: boolean } | null = null
  let pings: { i: number; t: number }[] = []
  const show = Math.min(2, plan.letters.length - 1) // the letter the intro pulls up
  let live: Live[] = plan.letters.map((_, i) => ({ h: 0, to: i === show ? 3 : 1.5, hot: 0, hotTo: i === show ? 1 : 0, dimA: 0, lift: 0 }))
  const rel = (e: Element) => { const a = e.getBoundingClientRect(), b = root.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height } }

  const recolor = () => {
    const s = getComputedStyle(root), v = (k: string) => s.getPropertyValue(k).trim()
    colors = { paper: v("--paper"), ink: v("--ink"), dim: v("--dim"), rule: v("--rule"), hot: v("--hot") }
  }
  const measure = () => {
    W = root.clientWidth; H = root.clientHeight; D = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); canvas.style.width = W + "px"; canvas.style.height = H + "px"
    head = q(".ipt-head").offsetHeight
    gut = parseFloat(getComputedStyle(stage).paddingLeft)
    const tall = W / H < 0.8, was = base
    plan = layoutWord(word, tall && word.length > 3 ? 2 : 1)
    base = tall ? 2 : 1.5
    live.forEach((l) => { if (!l.hotTo) l.to = l.to === was ? base : l.to; if (clock >= T.end && l.h === was) l.h = l.to })
    const title = q(".ipt-title")
    const top = tall ? title.offsetTop + title.offsetHeight + 8 : head + 18, bottom = tall ? lede.offsetTop - 12 : q(".ipt-cap").offsetTop - 14
    // layout boxes, so the entrance offsets of the copy don't count
    keep = ([...root.querySelectorAll(".ipt-title span, .ipt-lede, .ipt-cap")] as HTMLElement[]).map((e) => ({ x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight }))
    box = { x: gut, y: top, w: W - gut * 2, h: Math.max(60, bottom - top) }
    gap = [title.offsetTop + title.offsetHeight + 14, lede.offsetTop - 14]
    floor = bottom + 4
    heroU = fitUnit(plan.w, plan.d, base, box.w, box.h, true)
    dockU = plan.d > 5 ? 2.6 : W < 700 ? 3.4 : 4
    slot.style.width = plan.w * dockU + "px"; slot.style.height = plan.d * dockU + "px"; slot.style.marginTop = (-plan.d * dockU) / 2 + "px"
    side = slot.offsetLeft < 0 || !name.offsetWidth
  }

  // One pose is a camera angle, a unit and a centre. Everything the mark does is a blend of these.
  const poses = () => {
    const pu = fitUnit(plan.w, plan.d, 0, box.w, box.h * 0.9, false), s = rel(slot), g = rel(stand)
    const hero = { yaw: ISO_YAW, pitch: ISO_PITCH, u: heroU, x: box.x + box.w / 2, y: box.y + box.h / 2, z: base / 2 }
    const flat = { yaw: 0, pitch: Math.PI / 2, u: pu, x: W / 2, y: hero.y, z: 0 }
    const lie = { ...flat, u: Math.min(pu, (gap[1] - gap[0]) / plan.d), y: (gap[0] + gap[1]) / 2 } // between the headline and the lede
    const dock = { yaw: 0, pitch: Math.PI / 2, u: dockU, x: s.x + s.w / 2, y: s.y + s.h / 2, z: 0 }
    const foot = { yaw: ISO_YAW, pitch: ISO_PITCH, u: fitUnit(plan.w, plan.d, base + 1, g.w, g.h - 16, true), x: g.x + g.w / 2, y: g.y + g.h / 2, z: base / 2 + 0.5 }
    return { hero, flat, lie, dock, foot, room: g.w }
  }
  const blend = (a: any, b: any, t: number, grow = false, tx = t) => ({
    yaw: lerp(a.yaw, b.yaw, t), pitch: lerp(a.pitch, b.pitch, t), x: lerp(a.x, b.x, tx), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t),
    u: grow ? a.u * Math.pow(b.u / a.u, tx) : lerp(a.u, b.u, t),
  })

  const draw = () => {
    if (!W || !H) return
    const P = poses(), y = scroller.scrollTop, t = clock
    let pose: any, solid = 0, dashA = 1, hatchA = 1, line = clamp(heroU / 30, 0.9, 1.35), dims = 1
    if (still) {
      const footIn = f > 0.5
      where = footIn ? "foot" : y > H * 0.5 ? "dock" : "hero"
      pose = footIn ? P.foot : y > H * 0.5 ? P.dock : { ...P.hero, y: P.hero.y - Math.max(0, y - H * 0.4) }
      solid = where === "dock" ? 1 : 0; dashA = where === "hero" ? 1 : 0; dims = where === "dock" ? 0 : 1
    } else {
      const tip = ease(span(t, T.tip, T.tip + 1.6))
      pose = blend(P.flat, P.hero, tip)
      hatchA = span(t, T.tip + 0.9, T.tip + 1.8)
      if (p > 0) {
        const fold = ease(span(p, 0.04, 0.5)), fly = ease(span(p, 0.42, 1))
        pose = blend(pose, P.lie, fold)
        // Its corners swing out while it turns: keep them between the header and the copy.
        const half = ((plan.w / 2) * Math.sin(pose.yaw) + (plan.d / 2) * Math.cos(pose.yaw)) * Math.sin(pose.pitch), cz = Math.cos(pose.pitch)
        const under = half + pose.z * cz, over = half + (base - pose.z) * cz
        const top = head + 8, end = lerp(floor, Math.min(floor, Math.max(rel(lede).y - 12, top + 60)), fold)
        pose.u = Math.min(pose.u, (end - top) / (under + over))
        pose.y = clamp(pose.y, top + over * pose.u, end - under * pose.u)
        pose = blend(pose, P.dock, fly, true, 1 - Math.pow(1 - fly, 2.2)) // sized and lined up before it reaches the header
        hatchA *= 1 - span(fold, 0.5, 0.95); solid = span(fly, 0.55, 0.95); dashA = 1 - span(p, 0.02, 0.3); dims = 1 - span(p, 0, 0.12)
        line = lerp(line, 0.6, fly)
      }
      if (f > 0) {
        const down = ease(span(f, 0, 0.8)), up = ease(span(f, 0.3, 1))
        const at = blend(P.dock, P.foot, down, true, Math.pow(down, 1.8)), an = blend(P.dock, P.foot, up)
        pose = { ...at, yaw: an.yaw, pitch: an.pitch, z: an.z }
        pose.u = Math.min(pose.u, P.room / (plan.w * Math.cos(pose.yaw) + plan.d * Math.sin(pose.yaw)))
        solid = 1 - span(f, 0.05, 0.45); hatchA = span(up, 0.5, 1); line = lerp(0.6, clamp(P.foot.u / 30, 0.9, 1.3), down); dims = span(f, 0.92, 1); dashA = 0
      }
      where = f > 0.97 ? "foot" : p < 0.04 && t >= T.pull - 0.3 ? "hero" : ""
    }
    cam = camera(pose.yaw, pose.pitch, pose.u, pose.x, pose.y, plan.w / 2, plan.d / 2, pose.z)
    ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H); ctx.lineJoin = "round"; ctx.lineCap = "round"
    // the footer copy scrolls under the header, and so must the mark that stands in it
    if (where === "foot" && pose.y - 4 * pose.u < H) { ctx.beginPath(); ctx.rect(0, head, W, H - head); ctx.save(); ctx.clip() } else ctx.save()

    if (dashA > 0.01) {
      const g = easeOut(span(t, 0, 1.1)), far = (W + H) / pose.u
      ctx.save(); ctx.beginPath(); ctx.rect(0, head, W, H - head)
      for (const k of keep) ctx.rect(k.x - 10, k.y - 6, k.w + 20, k.h + 12)
      ctx.clip("evenodd")
      ctx.beginPath(); ctx.setLineDash([5, 6]); ctx.strokeStyle = colors.dim; ctx.globalAlpha = 0.5 * dashA; ctx.lineWidth = 1
      const ray = (x: number, yy: number, dx: number, dy: number) => { const a = cam.at(x, yy, 0), b = cam.at(x + dx * far * g, yy + dy * far * g, 0); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]) }
      for (const yy of [0, plan.d]) { ray(0, yy, -1, 0); ray(plan.w, yy, 1, 0) }
      for (const x of [0, plan.w]) { ray(x, 0, 0, -1); ray(x, plan.d, 0, 1) }
      ctx.stroke(); ctx.restore()
    }
    // where the name will stand in the title block, marked out until it lands
    const plot = (1 - (still ? (f > 0.5 ? 1 : 0) : span(f, 0.55, 0.95))) * 0.55
    if (plot > 0.01 && rel(stand).y < H) {
      const F = P.foot, c = camera(F.yaw, F.pitch, F.u, F.x, F.y, plan.w / 2, plan.d / 2, F.z)
      ctx.save(); ctx.beginPath(); ctx.rect(0, head, W, H - head); ctx.clip(); ctx.beginPath(); ctx.setLineDash([5, 6]); ctx.strokeStyle = colors.dim; ctx.globalAlpha = plot; ctx.lineWidth = 1
      for (const l of plan.letters) for (const loop of l.loops) { loop.forEach((k, i) => { const a = c.at(l.x + k[0], l.y + k[1], 0); if (i) ctx.lineTo(a[0], a[1]); else ctx.moveTo(a[0], a[1]) }); ctx.closePath() }
      ctx.stroke(); ctx.restore()
    }
    const now = performance.now()
    const order = plan.letters.map((l, i) => ({ l, i })).sort((a, b) => cam.depth(a.l.x, a.l.y) - cam.depth(b.l.x, b.l.y) || b.l.x - a.l.x)
    const step = Math.max(0.115, 4.4 / (where === "foot" || f > 0 ? P.foot.u : heroU)), highs: number[] = []
    for (const { l, i } of order) {
      const v = live[i], traced = span(t, T.trace + i * 0.09, T.trace + 0.95 + i * 0.09)
      if (traced < 1) {
        ctx.beginPath()
        for (const loop of l.loops) {
          const total = loop.reduce((s, a, k) => s + Math.hypot(loop[(k + 1) % loop.length][0] - a[0], loop[(k + 1) % loop.length][1] - a[1]), 0)
          let left = total * ease(traced)
          for (let k = 0; k < loop.length && left > 0; k++) {
            const a = loop[k], b = loop[(k + 1) % loop.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.min(1, left / len)
            const s = cam.at(l.x + a[0], l.y + a[1], 0), e = cam.at(l.x + lerp(a[0], b[0], m), l.y + lerp(a[1], b[1], m), 0)
            ctx.moveTo(s[0], s[1]); ctx.lineTo(e[0], e[1]); left -= len
          }
        }
        ctx.strokeStyle = colors.ink; ctx.lineWidth = line; ctx.stroke()
        continue
      }
      let h = v.h + v.lift * 0.32
      for (const g of pings) h -= ripple((now - g.t) / 1000, Math.abs(g.i - i)) * 0.62
      h = Math.max(0.05, h); highs[i] = h
      drawLetter(ctx, l, h, v.hot, cam, colors, { solid, hatchA, step, line })
    }
    // the dimension that measures the letter in hand
    plan.letters.forEach((l, i) => {
      const a = live[i].dimA * dims
      if (a < 0.01 || !highs[i]) return
      const back = l.y + 5 < plan.d, h = highs[i], x = back ? l.x : l.x + 4, y0 = back ? l.y : l.y + 5, s = back ? -1 : 1
      const edge = cam.at(x, y0, 0)[0], free = back ? 9 : (W - 54 - edge) / (cam.u * cam.sa), tight = free < 0.7
      const reach = tight ? 0.7 : Math.min(free, Math.max(4.2, 30 / cam.u)), A = cam.at(x, y0 + s * reach, 0), B = cam.at(x, y0 + s * reach, h)
      ctx.globalAlpha = a; ctx.strokeStyle = colors.hot; ctx.lineWidth = 1.25; ctx.beginPath()
      const foot = l.loops[0].filter((k) => k[0] === (back ? 0 : 4)).map((k) => k[1]), y1 = foot.length ? l.y + (back ? Math.min(...foot) : Math.max(...foot)) : y0
      for (const z of [0, h]) { const m = cam.at(x, z || back ? y0 + s * (reach - 0.35) : y1 + s * 0.25, z), e = cam.at(x, y0 + s * (reach + 0.3), z); ctx.moveTo(m[0], m[1]); ctx.lineTo(e[0], e[1]) }
      ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1])
      for (const e of [A, B]) { ctx.moveTo(e[0] - 4, e[1] + 4); ctx.lineTo(e[0] + 4, e[1] - 4) }
      ctx.stroke()
      ctx.font = '500 13px "Spline Sans Mono", ui-monospace, monospace'; ctx.textBaseline = "middle"; ctx.textAlign = back ? "right" : "left"
      ctx.fillStyle = colors.hot; if (tight) { ctx.textAlign = "right"; ctx.fillText((h * 10).toFixed(1), Math.min(W - 8, A[0] + 12), A[1] + 16) } else ctx.fillText((h * 10).toFixed(1), A[0] + s * 11, (A[1] + B[1]) / 2); ctx.globalAlpha = 1
    })
    ctx.restore()
    if (name) name.style.transform = side ? "" : "translateX(" + (still ? (where === "dock" ? 1 : 0) : ease(span(p, 0.38, 0.72)) * (1 - ease(span(f, 0.24, 0.62)))) * (plan.w * dockU + 14) + "px)"
  }

  const tick = (now: number) => {
    raf = 0
    const dt = clamp((now - last) / 1000, 0, 0.05); last = now
    const damp = (tau: number) => 1 - Math.exp(-dt / tau)
    let busy = false
    const go = (v: number, to: number, tau: number, eps = 0.001) => { if (Math.abs(to - v) < eps) return to; busy = true; return v + (to - v) * damp(tau) }
    const y = scroller.scrollTop
    if (clock < T.end) { clock = Math.min(T.end, clock + dt * (y > 8 ? 4 : 1)); busy = true }
    if (!ready && clock >= T.ready) { ready = true; on.ready() }
    const g = rel(foot)
    p = go(p, clamp(y / (H * 0.92)), still ? 0.001 : 0.13); f = go(f, clamp((0.16 * H - g.y) / (0.14 * H)), still ? 0.001 : 0.15)
    live.forEach((v, i) => {
      const rise = still ? 1 : ease(span(clock, T.tip + 0.35 + i * 0.07, T.tip + 1.55 + i * 0.07)), pulled = clock >= T.pull
      if (clock < T.end) { const e = i === show && v.hotTo ? easeOut(span(clock, T.pull, T.end - 0.1)) : 0; v.h = lerp(base * rise, v.to, v.hotTo ? e : 0); v.hot = v.hotTo ? span(clock, T.pull, T.pull + 0.5) : 0 }
      else { v.h = go(v.h, v.to, drag && drag.i === i ? 0.05 : 0.16); v.hot = go(v.hot, v.hotTo, 0.14) }
      v.lift = go(v.lift, where && hover === i && !drag ? 1 : 0, 0.13)
      const held = drag ? drag.i : hover >= 0 ? hover : focus >= 0 ? focus : lastHeld
      v.dimA = go(v.dimA, pulled && held === i ? 1 : 0, 0.12, 0.01)
    })
    pings = pings.filter((g2) => performance.now() - g2.t < 1600)
    if (pings.length) busy = true
    draw(); if (busy) wake()
  }
  let lastHeld = show
  const wake = () => { if (!raf) { if (performance.now() - last > 60) last = performance.now(); raf = requestAnimationFrame(tick) } }

  const pick = (x: number, y: number) => {
    if (!cam || !where) return -1
    const inside = (pts: Pt[]) => { let r = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if (pts[i][1] > y !== pts[j][1] > y && x < ((pts[j][0] - pts[i][0]) * (y - pts[i][1])) / (pts[j][1] - pts[i][1]) + pts[i][0]) r = !r; return r }
    const near = plan.letters.map((l, i) => ({ l, i })).sort((a, b) => cam.depth(b.l.x, b.l.y) - cam.depth(a.l.x, a.l.y) || a.l.x - b.l.x)
    for (const { l, i } of near) {
      const h = live[i].h
      // counters count as part of the letter, so small shapes stay easy to grab
      if (inside(l.loops[0].map((k) => cam.at(l.x + k[0], l.y + k[1], h)))) return i
      for (const w of walls(l, cam.ca, cam.sa)) if (inside([cam.at(w.a[0], w.a[1], 0), cam.at(w.b[0], w.b[1], 0), cam.at(w.b[0], w.b[1], h), cam.at(w.a[0], w.a[1], h)])) return i
    }
    return -1
  }
  const play = (i: number) => {
    pings.push({ i, t: performance.now() }); if (still) pings = []
    if (!sound) return
    audio = audio || new AudioContext()
    if (audio.state === "suspended") audio.resume()
    const t = audio.currentTime, out = audio.createGain(), low = audio.createBiquadFilter()
    low.type = "lowpass"; low.frequency.setValueAtTime(2600, t); low.frequency.exponentialRampToValueAtTime(500, t + 0.7)
    out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.16, t + 0.008); out.gain.exponentialRampToValueAtTime(0.0001, t + 1.1)
    low.connect(out); out.connect(audio.destination)
    const hz = pitchOf(live[i].to, LOW, HIGH)
    for (const [k, type, vol] of [[1, "triangle", 1], [2, "sine", 0.35]] as [number, OscillatorType, number][]) {
      const o = audio.createOscillator(), a = audio.createGain(); o.type = type; o.frequency.value = hz * k; a.gain.value = vol; o.connect(a); a.connect(low); o.start(t); o.stop(t + 1.2)
    }
  }
  const report = () => { on.heights(live.map((v) => v.to)); on.altered(live.some((v) => v.hotTo > 0)) }
  const setHeight = (i: number, h: number) => { const v = live[i]; v.to = clamp(h, LOW, HIGH); v.hotTo = Math.abs(v.to - base) < 0.06 ? 0 : 1; lastHeld = i; report(); wake() }

  const local = (e: PointerEvent): Pt => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  const over = (e: PointerEvent) => { const t = e.target as HTMLElement; return t.closest(".ipt-stage, .ipt-stand") && !t.closest("a, button") ? pick(...local(e)) : -1 }
  const move = (e: PointerEvent) => {
    if (drag) {
      if (e.pointerId !== drag.id || drag.touch) return
      if (Math.abs(e.clientY - drag.y) > 3) drag.moved = true
      if (drag.moved) setHeight(drag.i, drag.h + (drag.y - e.clientY) / (cam.u * cam.cp))
      return
    }
    if (e.pointerType === "touch") return
    const i = over(e)
    if (i !== hover) { hover = i; if (i >= 0) lastHeld = i; root.style.cursor = i >= 0 ? "ns-resize" : ""; wake() }
  }
  const down = (e: PointerEvent) => {
    if (e.button) return
    const i = over(e)
    if (i < 0) return
    drag = { i, y: e.clientY, h: live[i].to, moved: false, id: e.pointerId, touch: e.pointerType === "touch" }
    if (!drag.touch) { e.preventDefault(); try { root.setPointerCapture(e.pointerId) } catch {} }
    wake()
  }
  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return
    const d = drag; drag = null
    if (e.type === "pointercancel") return
    // a finger scrolls the page, so a tap steps the letter up instead of dragging it
    if (d.touch) { if (Math.abs(e.clientY - d.y) < 9) { setHeight(d.i, live[d.i].to > 3.6 ? base : live[d.i].to + 1.1); play(d.i) } }
    else { if (d.moved) setHeight(d.i, Math.round(live[d.i].to * 4) / 4); play(d.i) }
    wake()
  }
  const leave = () => { hover = -1; root.style.cursor = ""; wake() }

  recolor(); measure(); live.forEach((v, i) => { if (clock >= T.end) { v.h = v.to = i === show ? 3 : base; v.hot = v.hotTo } else if (i !== show) v.to = base })
  const ro = new ResizeObserver(() => { measure(); draw(); wake() })
  ro.observe(root); ro.observe(q(".ipt-lede")); ro.observe(q(".ipt-title")); ro.observe(q(".ipt-cap"))
  const mo = new MutationObserver(() => { recolor(); draw() })
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
  scroller.addEventListener("scroll", wake, { passive: true })
  root.addEventListener("pointermove", move); root.addEventListener("pointerdown", down)
  root.addEventListener("pointerup", up); root.addEventListener("pointercancel", up); root.addEventListener("pointerleave", leave)
  if (document.fonts) document.fonts.ready.then(() => { if (!first) return; first = false; measure(); wake() })
  report(); wake()

  return {
    recolor: () => { recolor(); draw() },
    setSound: (v: boolean) => { sound = v; if (v) play(lastHeld); else if (audio) audio.suspend(); wake() },
    setHeight, play: (i: number) => { play(i); wake() },
    focus: (i: number) => { focus = i; if (i >= 0) lastHeld = i; wake() },
    level: () => { live.forEach((v) => { v.to = base; v.hotTo = 0 }); report(); wake() },
    svg: () => {
      const w = 1600, u = fitUnit(plan.w, plan.d, HIGH, w - 120, 1e4, true), r = svgRecorder()
      const h = Math.round(((plan.w + plan.d) * Math.SQRT1_2 * Math.sin(ISO_PITCH) + HIGH * Math.cos(ISO_PITCH)) * u + 120)
      const c = camera(ISO_YAW, ISO_PITCH, u, w / 2, h / 2, plan.w / 2, plan.d / 2, HIGH / 2)
      plan.letters.map((l, i) => ({ l, i })).sort((a, b) => c.depth(a.l.x, a.l.y) - c.depth(b.l.x, b.l.y) || b.l.x - a.l.x)
        .forEach(({ l, i }) => drawLetter(r, l, live[i].to, live[i].hotTo, c, colors, { solid: 0, hatchA: 1, step: 0.115, line: 1.6 }))
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + " " + h + '"><rect width="100%" height="100%" fill="' + colors.paper + '"/>' + r.out.join("") + "</svg>"
    },
    stop: () => {
      first = false; cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect(); scroller.removeEventListener("scroll", wake)
      root.removeEventListener("pointermove", move); root.removeEventListener("pointerdown", down); root.removeEventListener("pointerup", up); root.removeEventListener("pointercancel", up); root.removeEventListener("pointerleave", leave)
      if (audio) audio.close()
    },
  }
}

/* ----------------------------------------------------- the project drawings */

const VERT = "#version 300 es\nin vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}"
const FRAG = "#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform sampler2D t;uniform vec2 px,fit;uniform vec3 paper,ink;" +
  // the slope of the picture, kept only along its crest, so every outline is one thin line
  "float l(vec2 q){return dot(textureLod(t,q,1.3).rgb,vec3(.3,.59,.11));}" +
  "vec2 g(vec2 q){vec2 x=vec2(px.x,0.),y=vec2(0.,px.y);return vec2(l(q+x)-l(q-x),l(q+y)-l(q-y));}" +
  // small type is too thin to outline, so thin strokes standing on a plain ground are inked solid
  "float f(vec2 q){return dot(textureLod(t,q,0.).rgb,vec3(.3,.59,.11));}" +
  "float s(vec2 q){float c=f(q),k=0.;for(int i=0;i<4;i++){float a=float(i)*.7854;vec2 e=vec2(cos(a),sin(a))*px*2.8;float x=f(q+e)-c,y=f(q-e)-c;k=max(k,max(min(x,y),min(-x,-y)));}return smoothstep(.32,.4,k);}" +
  "void main(){vec2 q=(v-vec2(.5,0.))*fit+vec2(.5,0.);float c=f(q),lo=c,hi=c;" +
  "for(int i=0;i<12;i++){float a=float(i)*.5236,z=f(q+vec2(cos(a),sin(a))*px*(i%2==0?3.:6.5));lo=min(lo,z);hi=max(hi,z);}" +
  "if(hi-lo<.03){o=vec4(paper,1.);return;}" +
  "vec2 d=g(q);float m=length(d);vec2 n=d/max(m,1e-4)*px*1.15;" +
  "float r=m-max(length(g(q+n)),length(g(q-n)));float k=smoothstep(-.12,.1,r/max(m,1e-4))*smoothstep(.05,.14,m);" +
  "float w=s(q);for(int i=0;i<8;i++){float a=float(i)*.7854+.39;w=max(w,s(q+vec2(cos(a),sin(a))*px*(i%2==0?1.8:3.8)));}" +
  "float b=dot(textureLod(t,q,5.6).rgb,vec3(.3,.59,.11)),e=b-lo>hi-b?hi:lo,z=max(hi-lo,.28),h=abs(c-e)/z,u=0.,y=0.;" +
  "for(int i=0;i<8;i++){float a=float(i)*.7854+.39;u+=1.-smoothstep(.08,.16,abs(f(q+vec2(cos(a),sin(a))*px*15.)-e));y=max(y,abs(dot(textureLod(t,q+vec2(cos(a),sin(a))*px*(i%2==0?1.5:4.),2.2).rgb,vec3(.3,.59,.11))-e));}w*=smoothstep(1.5,2.5,u)*(1.-smoothstep(.75,.84,y/z));" +
  "o=vec4(mix(paper,ink,mix(k,smoothstep(.3,.75,h),w)),1.);}"

/** Redraws a picture or a playing video as its own outlines, in the page's ink. */
function runTrace(canvas: HTMLCanvasElement, source: () => HTMLVideoElement | HTMLImageElement | null, colors: () => string[]) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false })
  if (!gl) return null
  const prog = gl.createProgram()!
  for (const [kind, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as [number, string][]) { const s = gl.createShader(kind)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s) }
  gl.linkProgram(prog); gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const at = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  const loc = (n: string) => gl.getUniformLocation(prog, n), rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number]
  return {
    draw: () => {
      const s = source()
      if (!s) return false
      const sw = s instanceof HTMLVideoElement ? s.videoWidth : s.naturalWidth, sh = s instanceof HTMLVideoElement ? s.videoHeight : s.naturalHeight
      const w = Math.min(1280, Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1))), h = Math.round((w * canvas.clientHeight) / Math.max(1, canvas.clientWidth))
      if (!sw || !w || !h) return false
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
      gl.viewport(0, 0, w, h)
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s) } catch { return false }
      gl.generateMipmap(gl.TEXTURE_2D)
      const r = w / h / (sw / sh), c = colors()
      gl.uniform2f(loc("px"), 1.25 / sw, 1.25 / sh); gl.uniform2f(loc("fit"), Math.min(1, r), Math.min(1, 1 / r))
      gl.uniform3f(loc("paper"), ...rgb(c[0])); gl.uniform3f(loc("ink"), ...rgb(c[1]))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      return true
    },
    stop: () => { const e = gl.getExtension("WEBGL_lose_context"); if (e) e.loseContext() },
  }
}

function Plate({ project, dark, scroller }: { project: IsometricProject; dark: boolean; scroller: any }) {
  const box = useRef(null as HTMLDivElement | null), view = useRef(null as HTMLDivElement | null), vid = useRef(null as HTMLVideoElement | null), img = useRef(null as HTMLImageElement | null), cv = useRef(null as HTMLCanvasElement | null)
  const [flat, setFlat] = useState(false)
  const [playing, setPlaying] = useState(false)
  const pct = useRef(null as HTMLElement | null), knob = useRef(null as HTMLElement | null), api = useRef(null as any)

  useEffect(() => {
    const el = box.current!, frame = view.current!, sc = scroller.current as HTMLElement, root = el.closest(".ipt-root") as HTMLElement
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let cut = 0.06, own: number | null = still ? 0.6 : null, raf = 0, last = 0, seen = false, dirty = true, shown = -1, held = false, dragged = false
    let strokes: any = null, frameAt = -1
    const colors = () => { const s = getComputedStyle(root); return [s.getPropertyValue("--paper").trim(), s.getPropertyValue("--ink").trim()] }
    const src = () => { const v = vid.current, i = img.current; return v && v.readyState >= 2 && v.currentTime > 0 ? v : i && i.complete && i.naturalWidth ? i : null }
    const put = () => {
      if (Math.abs(cut - shown) < 0.0004) return
      shown = cut; el.style.setProperty("--cut", cut.toFixed(4))
      const n = Math.round(cut * 100)
      if (pct.current) pct.current.textContent = "Built " + n + "%"
      if (knob.current) { knob.current.setAttribute("aria-valuenow", String(n)); knob.current.setAttribute("aria-valuetext", n + "% built, the rest as a drawing") }
    }
    const tick = (now: number) => {
      raf = 0
      const dt = clamp((now - last) / 1000, 0, 0.05); last = now
      const r = frame.getBoundingClientRect(), o = root.getBoundingClientRect()
      // the section line crosses the picture while it rises to the middle of the screen
      const goal = own ?? lerp(0.06, 0.8, clamp((0.88 * o.height - (r.top - o.top)) / (0.74 * o.height)))
      const was = cut
      cut = Math.abs(goal - cut) < 0.0006 || still ? goal : cut + (goal - cut) * (1 - Math.exp(-dt / (held ? 0.04 : 0.16)))
      put()
      const v = vid.current
      // a clip has fewer frames than the screen, so only a new one is worth redrawing
      const at = v && !v.paused ? (v.getVideoPlaybackQuality ? v.getVideoPlaybackQuality().totalVideoFrames : now) : frameAt
      if (seen && strokes && (dirty || at !== frameAt)) { dirty = !strokes.draw(); frameAt = at }
      if (seen && ((v && !v.paused) || was !== cut || dirty)) wake()
    }
    const wake = () => { if (!raf) raf = requestAnimationFrame(tick) }
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      const v = vid.current
      if (seen) {
        if (!strokes && cv.current) { strokes = runTrace(cv.current, src, colors); if (!strokes) setFlat(true) }
        dirty = true
        if (v && !still) { if (v.preload !== "auto") v.preload = "auto"; v.play().catch(() => {}) }
        wake()
      } else if (v) v.pause()
    }, { root: sc, rootMargin: "20% 0px" })
    io.observe(frame)
    const nudge = () => { dirty = true; wake() }
    const at = (e: PointerEvent) => { const r = frame.getBoundingClientRect(); own = clamp((e.clientX - r.left) / r.width, 0, 1); wake() }
    const down = (e: PointerEvent) => { if (e.button) return; held = true; dragged = e.pointerType !== "touch"; if (dragged) { e.preventDefault(); at(e) } try { frame.setPointerCapture(e.pointerId) } catch {} }
    const move = (e: PointerEvent) => { if (held) at(e) }
    const up = () => { held = false }
    const ro = new ResizeObserver(nudge); ro.observe(frame)
    sc.addEventListener("scroll", wake, { passive: true })
    frame.addEventListener("pointerdown", down); frame.addEventListener("pointermove", move); frame.addEventListener("pointerup", up); frame.addEventListener("pointercancel", up)
    const pic = img.current, clip = vid.current
    pic?.addEventListener("load", nudge); clip?.addEventListener("playing", nudge)
    put(); wake()
    api.current = { nudge, set: (d: number, abs = false) => { own = clamp(abs ? d : (own ?? cut) + d); wake() } }
    return () => {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); sc.removeEventListener("scroll", wake); strokes?.stop()
      frame.removeEventListener("pointerdown", down); frame.removeEventListener("pointermove", move); frame.removeEventListener("pointerup", up); frame.removeEventListener("pointercancel", up)
      pic?.removeEventListener("load", nudge); clip?.removeEventListener("playing", nudge)
    }
  }, [scroller, project.poster, project.video])
  useEffect(() => { api.current?.nudge() }, [dark])

  return (
    <article ref={box} className="ipt-plate" style={{ "--cut": 0.06 } as CSSProperties}>
      <div ref={view} className="ipt-view">
        <img ref={img} src={project.poster} alt={project.alt} width={1280} height={720} crossOrigin="anonymous" style={{ maxWidth: "none" }} />
        {project.video && <video ref={vid} src={project.video} muted loop playsInline preload="none" crossOrigin="anonymous" aria-hidden="true" width={1280} height={720} onPlaying={() => setPlaying(true)} style={{ maxWidth: "none", opacity: playing ? 1 : 0 }} />}
        <canvas key={flat ? "off" : "on"} ref={cv} aria-hidden="true" style={flat ? { background: "var(--paper)" } : undefined} />
        <span ref={knob} className="ipt-cut" role="slider" tabIndex={0} aria-label={"Section line across " + project.title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={6}
          onKeyDown={(e) => {
            const d = { ArrowLeft: -0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowUp: 0.05 }[e.key]
            if (d) { e.preventDefault(); api.current?.set(d) } else if (e.key === "Home" || e.key === "End") { e.preventDefault(); api.current?.set(e.key === "End" ? 1 : 0, true) }
          }} />
      </div>
      <div className="ipt-scale ipt-mono" aria-hidden="true">
        <i style={{ left: 0, width: "calc(var(--cut)*100%)" }} /><i style={{ left: "calc(var(--cut)*100%)", right: 0 }} />
        <b ref={pct as any} style={{ left: "calc(var(--cut)*50%)", opacity: "calc((var(--cut) - .1)*20)" as any }}>Built 6%</b>
        <b style={{ left: "calc(50% + var(--cut)*50%)", opacity: "calc((.93 - var(--cut))*20)" as any }}>Drawn</b>
      </div>
      <div className="ipt-about">
        <h2 className="ipt-h">{project.title}</h2>
        <p>{project.line} <span className="ipt-dim">For {project.client}.</span></p>
        {project.href && <a className="ipt-link" href={project.href} target="_blank" rel="noreferrer">Open it</a>}
      </div>
    </article>
  )
}

/* ---------------------------------------------------- one screen, in layers */

const ISO = "matrix(.866 -.5 .866 .5 "
function Layers({ layers, scroller }: { layers: IsometricLayer[]; scroller: any }) {
  const [on, setOn] = useState(2)
  const box = useRef(null as HTMLElement | null), draw = useRef(null as SVGSVGElement | null)
  const active = useRef(2)
  active.current = on
  const wakeRef = useRef(null as any)
  useEffect(() => {
    const el = box.current!, sc = scroller.current as HTMLElement, svg = draw.current!, root = el.closest(".ipt-root") as HTMLElement
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const sheets = [...svg.querySelectorAll(".ipt-sheet")] as SVGGElement[], ties = [...svg.querySelectorAll(".ipt-tie")] as SVGLineElement[]
    const push = sheets.map(() => 0)
    let e = still ? 1 : 0, raf = 0, last = 0
    const put = () => {
      sheets.forEach((s, i) => s.setAttribute("transform", "translate(" + (push[i] * 34).toFixed(2) + " " + (-(i * 112 * e) + 168 * e - push[i] * 20).toFixed(2) + ")"))
      const top = -168 * e
      ties.forEach((t) => { t.setAttribute("y1", String(+t.dataset.y! + 168 * e)); t.setAttribute("y2", String(+t.dataset.y! + top)) })
    }
    const tick = (now: number) => {
      raf = 0
      const dt = clamp((now - last) / 1000, 0, 0.05); last = now
      const r = svg.getBoundingClientRect(), o = root.getBoundingClientRect()
      const to = still ? 1 : ease(clamp((o.height * 0.86 - (r.top + r.height / 2 - o.top)) / (o.height * 0.42)))
      let busy = false
      const go = (v: number, k: number, tau: number) => { if (Math.abs(k - v) < 0.001 || still) return k; busy = true; return v + (k - v) * (1 - Math.exp(-dt / tau)) }
      e = go(e, to, 0.18)
      push.forEach((v, i) => (push[i] = go(v, i === active.current ? e : 0, 0.16)))
      put(); if (busy) wake()
    }
    const wake = () => { if (!raf) raf = requestAnimationFrame(tick) }
    wakeRef.current = wake
    sc.addEventListener("scroll", wake, { passive: true }); put(); wake()
    return () => { cancelAnimationFrame(raf); sc.removeEventListener("scroll", wake) }
  }, [scroller])
  useEffect(() => { wakeRef.current?.() }, [on])

  // One 300 x 200 screen. Stacked, the four sheets add up to the finished thing.
  const art: ReactNode[] = [
    <g key="g">{[20, 88, 106, 174, 192, 260].map((x, i) => (i % 2 ? null : <rect key={x} x={x} y={0} width={68} height={200} className="ipt-fl" opacity={0.13} />))}
      {[20, 88, 106, 174, 192, 260, 280].map((x) => <path key={x} className="ipt-ln" d={"M" + x + " 0V200"} strokeDasharray="4 4" />)}<path className="ipt-ln" d="M0 20H300M0 180H300" strokeDasharray="4 4" /></g>,
    <g key="t" className="ipt-fl"><text x={18} y={112} fontSize={34} letterSpacing={-1}>Good type</text><rect x={20} y={124} width={128} height={5} /><rect x={20} y={135} width={104} height={5} /><text x={192} y={40} fontSize={13}>Week 9</text></g>,
    <g key="p"><rect className="ipt-fl" x={20} y={154} width={76} height={26} /><rect className="ipt-ln" x={106} y={154} width={62} height={26} /><rect className="ipt-ln" x={192} y={52} width={88} height={126} />
      {[34, 58, 46, 82, 66].map((h, i) => <rect key={i} className={i === 3 ? "ipt-fl" : "ipt-ln"} x={200 + i * 15} y={170 - h} width={10} height={h} />)}
      <rect className="ipt-ln" x={20} y={24} width={40} height={20} rx={10} /><circle className="ipt-fl" cx={50} cy={34} r={7} /></g>,
    <g key="m"><path className="ipt-ln" d="M20 178C90 178 80 60 150 52S236 60 280 24" /><path className="ipt-ln" d="M20 178H90M150 52H100M150 52H200" strokeDasharray="3 4" />
      {[[20, 178], [150, 52], [280, 24]].map((c) => <rect key={c[0]} className="ipt-pane" x={c[0] - 5} y={c[1] - 5} width={10} height={10} />)}
      <circle className="ipt-fl ipt-dot" r={8}><animateMotion dur="3.6s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.62;1" keyPoints="0;1;1" keySplines=".6 0 .2 1;0 0 1 1" path="M20 178C90 178 80 60 150 52S236 60 280 24" /></circle></g>,
  ]
  return (
    <section ref={box} id="layers" data-ipt-sec="layers" className="ipt-layers">
      <div>
        <h2 className="ipt-h">Every screen I make comes apart into four layers.</h2>
        <ul className="ipt-list">
          {layers.slice(0, 4).map((l, i) => (
            <li key={l.name}><button type="button" aria-pressed={on === i} onClick={() => setOn(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)} onFocus={() => setOn(i)}>
              <strong>{l.name}</strong><span className="ipt-fold"><span><span>{l.line}</span></span></span>
            </button></li>
          ))}
        </ul>
      </div>
      <div className="ipt-draw">
        <svg ref={draw} className="ipt-ex" viewBox="-16 -186 524 640" role="img" aria-label="One screen pulled apart into its grid, type, parts and motion">
          {[[0, 150], [259.8, 0], [433, 100]].map((c) => <line key={c[0]} className="ipt-tie" x1={c[0]} x2={c[0]} data-y={c[1]} stroke="var(--dim)" strokeWidth={1} strokeDasharray="4 5" />)}
          {art.slice(0, layers.length).map((a, i) => (
            <g key={i} className="ipt-sheet" data-on={on === i ? 1 : 0} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)} onClick={() => setOn(i)}>
              <g transform={ISO + "0 150)"}><rect className="ipt-pane" width={300} height={200} />{a}</g>
            </g>
          ))}
        </svg>
      </div>
    </section>
  )
}

/* ------------------------------------------------------- a year, by caliper */

function Tone({ id, tone, zoom }: { id: string; tone: number; zoom: number }) {
  // the engraver's four tones: one line, two, crossed, solid
  return (
    <pattern id={id + tone} width={tone === 1 ? 10 : 5} height={tone === 1 ? 10 : 5} patternUnits="userSpaceOnUse" patternTransform={"scale(" + zoom + ")"}>
      {tone === 4 ? <rect width={6} height={6} fill="var(--ink)" /> : <path d={["", "M-1 11L11 -1M-1 1L1 -1M9 11L11 9", "M-1 6L6 -1M-1 1L1 -1M4 6L6 4", "M-1 6L6 -1M-1 1L1 -1M4 6L6 4M-1 -1L6 6M4 -1L6 1M-1 4L1 6"][tone]} stroke="var(--ink)" strokeWidth={0.9} />}
    </pattern>
  )
}
function Year({ days, unit, note, scroller }: { days: number[]; unit: string; note: string; scroller: any }) {
  const uid = "ipt" + useId().replace(/[^a-zA-Z0-9]/g, "")
  const all = Math.floor(days.length / 7)
  const [weeks, setWeeks] = useState(all)
  const from = all - weeks
  const [r, setR] = useState([Math.round(all * 0.3), Math.round(all * 0.3)])
  const box = useRef(null as HTMLDivElement | null), touched = useRef(false), hold = useRef(null as any)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWeeks(e.contentRect.width < 560 ? Math.min(26, all) : all))
    ro.observe(box.current!)
    return () => ro.disconnect()
  }, [all])
  // The caliper opens by itself once, so the reading is seen to change.
  useEffect(() => {
    const a = from + Math.round(weeks * 0.3), len = Math.round(weeks * 0.38)
    if (touched.current) return
    setR([a, a])
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setR([a, a + len]); return }
    let raf = 0, t0 = 0
    const tick = (now: number) => { t0 = t0 || now; const k = ease(clamp((now - t0) / 1500)); if (touched.current) return; setR([a, a + Math.round(len * k)]); if (k < 1) raf = requestAnimationFrame(tick) }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); raf = requestAnimationFrame(tick) } }, { root: scroller.current, threshold: 0.6 })
    io.observe(box.current!)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [weeks, from, scroller])

  const lo = clamp(r[0], from, all - 1), hi = clamp(r[1], lo, all - 1), max = Math.max(...days), total = sumWeeks(days, lo, hi)
  const L = ((lo - from) / weeks) * 100, R = ((hi + 1 - from) / weeks) * 100
  const weekAt = (x: number) => { const b = box.current!.getBoundingClientRect(); return from + ((x - b.left) / b.width) * weeks }
  const set = (a: number, b: number) => { touched.current = true; const x = clamp(Math.round(a), from, all - 1), y = clamp(Math.round(b), from, all - 1); setR([Math.min(x, y), Math.max(x, y)]) }
  const jaw = (k: 0 | 1) => ({
    className: "ipt-jaw", role: "slider", tabIndex: 0, "aria-label": k ? "Last week" : "First week", "aria-valuemin": from + 1, "aria-valuemax": all, "aria-valuenow": (k ? hi : lo) + 1,
    style: { left: (k ? R : L) + "%" } as CSSProperties,
    onKeyDown: (e: any) => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key as string]; if (d) { e.preventDefault(); if (k) set(lo, Math.max(lo, hi + d)); else set(Math.min(hi, lo + d), hi) } },
    onPointerDown: (e: any) => { e.stopPropagation(); hold.current = { k }; try { box.current!.setPointerCapture(e.pointerId) } catch {} },
  })
  const n = hi - lo + 1
  return (
    <section id="year" data-ipt-sec="year" className="ipt-year">
      <h2 className="ipt-h" aria-live="polite">{total} {unit} in {n} {n === 1 ? "week" : "weeks"}</h2>
      <div ref={box} className="ipt-grid"
        onPointerDown={(e) => { if (e.button) return; const w = weekAt(e.clientX); hold.current = w >= lo && w <= hi + 1 ? { at: w, lo, hi } : null; if (hold.current) try { e.currentTarget.setPointerCapture(e.pointerId) } catch {} }}
        onPointerMove={(e) => {
          const h = hold.current
          if (!h) return
          const w = weekAt(e.clientX)
          if (h.k === 0) set(Math.min(hi, w), hi)
          else if (h.k === 1) set(lo, Math.max(lo, w - 1))
          else { const d = clamp(Math.round(w - h.at), from - h.lo, all - 1 - h.hi); if (d || touched.current) set(h.lo + d, h.hi + d) }
        }}
        onPointerUp={() => (hold.current = null)} onPointerCancel={() => (hold.current = null)}>
        <svg viewBox={"0 0 " + weeks * 24 + " 168"} aria-hidden="true">
          <defs>{[1, 2, 3, 4].map((t) => <Tone key={t} id={uid} tone={t} zoom={weeks > 30 ? 1 : 1.5} />)}</defs>
          {days.slice(from * 7, all * 7).map((v, i) => { const t = toneOf(v, max); return <rect key={i} x={Math.floor(i / 7) * 24 + 2} y={(i % 7) * 24 + 2} width={20} height={20} fill={t ? "url(#" + uid + t + ")" : "none"} stroke={t ? "var(--ink)" : "var(--rule)"} strokeWidth={1} /> })}
        </svg>
        <span className="ipt-veil" style={{ left: 0, width: L + "%" }} /><span className="ipt-veil" style={{ left: R + "%", right: 0 }} />
        <span className="ipt-span ipt-mono" style={{ left: L + "%", width: R - L + "%" }}>{n > (weeks > 30 ? 5 : 7) && <b>{"Weeks " + (lo + 1) + " to " + (hi + 1)}</b>}</span>
        <span {...jaw(0)} /><span {...jaw(1)} />
      </div>
      <div className="ipt-key ipt-mono ipt-dim">
        <p>{note}</p>
        <span>None {[0, 1, 2, 3, 4].map((t) => <svg key={t} viewBox="0 0 16 16" aria-hidden="true"><rect x={0.5} y={0.5} width={15} height={15} fill={t ? "url(#" + uid + t + ")" : "none"} stroke={t ? "var(--ink)" : "var(--dim)"} /></svg>)} Busiest</span>
      </div>
    </section>
  )
}

/* --------------------------------------------------------------------- page */

export type IsometricPortfolioTemplateProps = {
  /** Drawn as the solid. Letters A to Z and digits; 3 to 8 read best. */
  word?: string
  name?: string
  /** Two lines. */
  headline?: [string, string]
  intro?: string
  email?: string
  projects?: IsometricProject[]
  /** Up to four, in the order grid, type, parts, motion. */
  layers?: IsometricLayer[]
  /** One number per day, oldest first, in whole weeks. Defaults to a generated sample. */
  activity?: number[]
  activityUnit?: string
  activityNote?: string
  /** Newest first. */
  roles?: IsometricRole[]
  links?: IsometricLink[]
  /** "auto" follows a `.dark` class on the page until the visitor chooses. */
  theme?: "auto" | "light" | "dark"
  /** Play the opening drawing. */
  drawIn?: boolean
  /** Any CSS length. The page scrolls inside it. */
  height?: string | number
  /** Font stylesheet, or null to load nothing. */
  fontHref?: string | null
  className?: string
}

const SAMPLE = sampleDays()

export default function IsometricPortfolioTemplate({
  word = "KEDHAR",
  name = "Kedhareswer Naidu",
  headline = ["I draw it,", "then I build it."],
  intro = "I'm Kedhareswer, a design engineer. I design product interfaces and write the React that runs them.",
  email = "kedhareswer.12110626@gmail.com",
  projects = PROJECTS,
  layers = LAYERS,
  activity = SAMPLE,
  activityUnit = "commits",
  activityNote = "Sample data. Drag the caliper to measure any stretch.",
  roles = ROLES,
  links = LINKS,
  theme = "auto",
  drawIn = true,
  height = "100svh",
  fontHref = FONTS,
  className = "",
}: IsometricPortfolioTemplateProps) {
  const root = useRef(null as HTMLDivElement | null), scroller = useRef(null as HTMLDivElement | null), mark = useRef(null as any)
  const [ready, setReady] = useState(false)
  const [picked, setPicked] = useState(null as null | "light" | "dark")
  const [host, setHost] = useState(false)
  const [sound, setSound] = useState(false)
  const [altered, setAltered] = useState(false)
  const [heights, setHeights] = useState([] as number[])
  const [here, setHere] = useState("")
  const [copied, setCopied] = useState(false)
  const chosen = picked || (theme === "auto" ? null : theme)
  const dark = chosen ? chosen === "dark" : host
  const letters = [...word.toUpperCase()].filter((c) => GLYPHS[c])

  useEffect(() => {
    const read = () => setHost(!!root.current!.closest(".dark"))
    read()
    const mo = new MutationObserver(read)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    return () => mo.disconnect()
  }, [])
  useEffect(() => {
    mark.current = runMark(root.current!, word, drawIn, { ready: () => setReady(true), altered: setAltered, heights: setHeights })
    return () => mark.current.stop()
  }, [word, drawIn])
  useEffect(() => { mark.current?.recolor() }, [dark])
  useEffect(() => {
    const sc = scroller.current!
    let raf = 0
    const read = () => {
      raf = 0
      let id = ""
      sc.querySelectorAll("[data-ipt-sec]").forEach((s) => { if (s.getBoundingClientRect().top - sc.getBoundingClientRect().top < sc.clientHeight * 0.45) id = (s as HTMLElement).dataset.iptSec! })
      setHere(id)
    }
    const on = () => { raf = raf || requestAnimationFrame(read) }
    sc.addEventListener("scroll", on, { passive: true }); read()
    return () => { cancelAnimationFrame(raf); sc.removeEventListener("scroll", on) }
  }, [])

  const jump = (e: any, id: string) => {
    e.preventDefault()
    const sc = scroller.current!, to = id ? (sc.querySelector('[data-ipt-sec="' + id + '"]') as HTMLElement) : null
    const y = to ? to.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - (id === "work" ? 92 : 56) : 0
    sc.scrollTo({ top: y, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }
  // The other print is exposed across the sheet along the drawing's own 30 degree axis.
  const flip = useCallback(() => {
    const next = dark ? "light" : "dark", doc = document as any, el = root.current!
    const swap = () => { flushSync(() => setPicked(next)); mark.current?.recolor() }
    if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return swap()
    const css = document.createElement("style")
    css.textContent = "::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}"
    document.head.appendChild(css)
    const vt = doc.startViewTransition(swap)
    vt.ready.then(() => {
      const r = el.getBoundingClientRect(), k = r.width * 0.577, b = r.bottom, x0 = r.left, x1 = r.right
      const poly = (y: number) => "polygon(" + x0 + "px " + (y + k) + "px," + x1 + "px " + y + "px," + x1 + "px " + (b + k + 40) + "px," + x0 + "px " + (b + k + 40) + "px)"
      document.documentElement.animate({ clipPath: [poly(b), poly(r.top - k - 20)] }, { duration: 950, easing: "cubic-bezier(.6,0,.2,1)", pseudoElement: "::view-transition-new(root)" })
    }).catch(() => {})
    vt.finished.finally(() => css.remove())
  }, [dark])
  const copy = () => { navigator.clipboard?.writeText(email).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800) }).catch(() => {}) }
  const save = () => {
    const url = URL.createObjectURL(new Blob([mark.current.svg()], { type: "image/svg+xml" })), a = document.createElement("a")
    a.href = url; a.download = word.toLowerCase() + "-isometric.svg"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div ref={root} className={"ipt-root " + className} data-theme={chosen || undefined} data-dark={dark ? 1 : 0} data-ready={ready ? 1 : 0} style={{ height }}>
      {fontHref && <link rel="stylesheet" href={fontHref} />}
      <style>{CSS}</style>
      <header className="ipt-head">
        <a className="ipt-home" href="#top" aria-label={name + ", back to top"} onClick={(e) => jump(e, "")}><i className="ipt-slot" /><span className="ipt-name">{name}</span></a>
        <nav className="ipt-nav" aria-label="Page">
          {[["work", "Work"], ["layers", "Layers"], ["year", "Year"]].map(([id, label]) => <a key={id} href={"#" + id} aria-current={here === id ? "location" : undefined} onClick={(e) => jump(e, id)}>{label}</a>)}
          <button type="button" onClick={flip} aria-label={"Switch to " + (dark ? "ink on paper" : "blueprint")}><i className="ipt-swatch" />{dark ? "Ink" : "Blueprint"}</button>
        </nav>
      </header>
      <div ref={scroller} className="ipt-scroll" tabIndex={-1}>
        <main>
          <section className="ipt-hero">
            <div className="ipt-stage">
              <h1 className="ipt-title">
                {headline.map((l, i) => <span key={i} className="ipt-in" style={{ "--i": i } as CSSProperties}>{l}</span>)}
              </h1>
              <div className="ipt-lede">
                <p className="ipt-in" style={{ "--i": 3 } as CSSProperties}>{intro}</p>
                <a className="ipt-cta ipt-in" style={{ "--i": 4 } as CSSProperties} href={"mailto:" + email}>Write to me</a>
              </div>
              <div className="ipt-cap ipt-mono ipt-in" style={{ "--i": 5 } as CSSProperties}>
                <span className="ipt-dim ipt-hint"><span className="ipt-pull">Pull a letter up.</span><span className="ipt-tap">Tap a letter.</span></span>
                <button type="button" aria-pressed={sound} onClick={() => { setSound(!sound); mark.current?.setSound(!sound) }}>{sound ? "Sound on" : "Sound off"}</button>
                <button type="button" hidden={!altered} onClick={() => mark.current?.level()}>Level all</button>
              </div>
              <div className="ipt-sr" role="group" aria-label={"Heights of the letters in " + word}>
                {letters.map((c, i) => (
                  <input key={i} type="range" min={LOW} max={HIGH} step={0.25} value={heights[i] ?? 1.5} aria-label={"Letter " + c} onFocus={() => mark.current?.focus(i)} onBlur={() => mark.current?.focus(-1)}
                    onChange={(e) => { mark.current?.setHeight(i, +e.target.value); mark.current?.play(i) }} />
                ))}
              </div>
            </div>
          </section>
          <section id="work" data-ipt-sec="work" className="ipt-work" aria-label="Work">
            {projects.map((x) => <Plate key={x.title} project={x} dark={dark} scroller={scroller} />)}
          </section>
          <Layers layers={layers} scroller={scroller} />
          <Year days={activity} unit={activityUnit} note={activityNote} scroller={scroller} />
        </main>
        <footer className="ipt-foot" data-ipt-sec="end">
          <div className="ipt-close">
            <div className="ipt-stand" aria-hidden="true" />
            <div>
              <h2 className="ipt-h">Send me the rough sketch.</h2>
              <a className="ipt-mail" href={"mailto:" + email}>{email}</a>
              <div className="ipt-acts"><button type="button" onClick={copy}>{copied ? "Copied" : "Copy address"}</button><button type="button" onClick={save}>Save this drawing</button></div>
            </div>
          </div>
          <div className="ipt-block">
            <div><table>
              <caption className="ipt-sr">Roles, newest first</caption>
              <tbody>{roles.map((r, i) => <tr key={r.role + r.client}><td className="ipt-mono ipt-dim">{"Rev " + String.fromCharCode(64 + roles.length - i)}</td><th scope="row">{r.role}</th><td className="ipt-dim">{r.client}</td><td className="ipt-mono ipt-dim">{r.time}</td></tr>)}</tbody>
            </table></div>
            <dl><dt className="ipt-mono ipt-dim">Drawn by</dt><dd>{name}</dd></dl>
            <dl><dt className="ipt-mono ipt-dim">Elsewhere</dt><dd>{links.map((l) => <a key={l.label} href={l.href} target="_blank" rel="noreferrer">{l.label}</a>)}</dd></dl>
          </div>
        </footer>
      </div>
      <canvas className="ipt-mark" aria-hidden="true" />
    </div>
  )
}
