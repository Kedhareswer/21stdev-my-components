"use client"

import * as React from "react"

export interface FramedPicture {
  /** Picture URL. Must be served with CORS headers if it is on another domain. */
  image: string
  alt: string
  /** Shown large when the picture is opened. */
  title: string
  /** One short line under the title. */
  note?: string
}

export interface FloatingFramesGalleryProps {
  /** Up to 16. The order decides the frame: see the README. */
  pictures?: FramedPicture[]
  /** One string per line. Longest line first, so the words step in along the pages' path. */
  headline?: string[]
  note?: string
  /** Seconds between one page leaving the box and the next. */
  stagger?: number
  /** Any definite length. */
  height?: string | number
  onOpen?: (index: number) => void
  className?: string
}

const FONT = "https://fonts.googleapis.com/css2?family=Gloock&display=swap"
const SITE = "https://kedhar-components.pages.dev/"

const PICTURES: FramedPicture[] = [
  { image: SITE + "floating-frames-gallery/staircase.webp", alt: "A traveller climbing a staircase of clouds to a lit door in the moon", title: "The Cloud Staircase", note: "Project 01" },
  { image: SITE + "floating-frames-gallery/whale.webp", alt: "A whale rising out of pink clouds", title: "Whale, Rising", note: "Project 02" },
  { image: SITE + "floating-frames-gallery/moth.webp", alt: "A pale moth with moons on its wings", title: "Moon Moth", note: "Project 03" },
  { image: SITE + "floating-frames-gallery/comet.webp", alt: "A comet over a still mountain lake", title: "Comet Lake", note: "Project 04" },
  { image: SITE + "floating-frames-gallery/balloons.webp", alt: "Three patterned hot air balloons at sunrise", title: "Three Balloons", note: "Project 05" },
  { image: SITE + "floating-frames-gallery/boat.webp", alt: "A paper boat carrying a lantern across a dark sea", title: "Paper Boat", note: "Project 06" },
  { image: SITE + "floating-frames-gallery/jellyfish.webp", alt: "A glowing jellyfish drifting through the night sky", title: "Sky Jellyfish", note: "Project 07" },
  { image: SITE + "floating-frames-gallery/lighthouse.webp", alt: "A lighthouse standing on a cloud, its lamp lit", title: "Cloud Lighthouse", note: "Project 08" },
  { image: SITE + "floating-frames-gallery/koi.webp", alt: "Two koi circling a small moon", title: "Two Koi", note: "Project 09" },
  { image: SITE + "floating-frames-gallery/stag.webp", alt: "A white stag with stars caught in its antlers", title: "The Star Stag", note: "Project 10" },
  { image: SITE + "floating-frames-gallery/swing.webp", alt: "A rope swing hanging from a crescent moon", title: "Moon Swing", note: "Project 11" },
  { image: SITE + "floating-frames-gallery/train.webp", alt: "A red night train crossing a long viaduct above the clouds", title: "The Night Train", note: "Project 12" },
  { image: SITE + "floating-frames-gallery/house.webp", alt: "A crooked house on a hill with one window lit", title: "Crooked House", note: "Project 13" },
  { image: SITE + "floating-frames-gallery/planet.webp", alt: "A ringed planet above a bank of clouds", title: "Ringed Planet", note: "Project 14" },
  { image: SITE + "floating-frames-gallery/island.webp", alt: "A blossom tree on a floating island with a waterfall", title: "Blossom Island", note: "Project 15" },
  { image: SITE + "floating-frames-gallery/umbrella.webp", alt: "An open umbrella floating over lit rooftops", title: "Lost Umbrella", note: "Project 16" },
]
const HEADLINE = ["Everything I\u2019ve", "framed began", "as a loose", "page"]
const NOTE = "Kedhareswer\u2019s wall. Pull a picture off and throw it."
/** Said instead when nothing can be thrown: reduced motion, or no WebGL. */
const CALM_NOTE = "Work by Kedhareswer. Choose a picture to see it up close."

/** Scenery the gallery needs whatever pictures it is given. */
const ART = {
  night: SITE + "floating-frames-gallery/night.webp",
  box: SITE + "floating-frames-gallery/box.webp",
  paper: SITE + "floating-frames-gallery/paper.webp",
  kite: SITE + "floating-frames-gallery/kite.webp",
  swan: SITE + "floating-frames-gallery/swan.webp",
  bicycle: SITE + "floating-frames-gallery/bicycle.webp",
  teapot: SITE + "floating-frames-gallery/teapot.webp",
  plain: SITE + "floating-frames-gallery/frame-plain.webp",
  block: SITE + "floating-frames-gallery/frame-block.webp",
  oval: SITE + "floating-frames-gallery/frame-oval.webp",
  diamond: SITE + "floating-frames-gallery/frame-diamond.webp",
  arch: SITE + "floating-frames-gallery/frame-arch.webp",
  drip1: SITE + "floating-frames-gallery/drip-1.webp",
  drip2: SITE + "floating-frames-gallery/drip-2.webp",
  drip3: SITE + "floating-frames-gallery/drip-3.webp",
  drip4: SITE + "floating-frames-gallery/drip-4.webp",
  drip5: SITE + "floating-frames-gallery/drip-5.webp",
  drip6: SITE + "floating-frames-gallery/drip-6.webp",
}
type Art = keyof typeof ART

// #region plan
export type Kind = "plain" | "block" | "oval" | "diamond" | "arch"
export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** Pixel size of each frame image. Rectangles stretch between their corners (cut, border); the others have a fixed shape and a hole. */
export const FRAMES: Record<Kind, { w: number; h: number; cut: number; border: number; hole: [number, number, number, number] }> = {
  plain: { w: 695, h: 954, cut: 62, border: 54, hole: [0, 0, 1, 1] },
  block: { w: 712, h: 969, cut: 98, border: 92, hole: [0, 0, 1, 1] },
  oval: { w: 714, h: 1010, cut: 0, border: 0, hole: [0.07, 0.113, 0.93, 0.882] },
  diamond: { w: 755, h: 1011, cut: 0, border: 0, hole: [0.1, 0.085, 0.9, 0.89] },
  arch: { w: 995, h: 1524, cut: 0, border: 0, hole: [0.082, 0.103, 0.908, 0.932] },
}

/** [picture, frame, centre x, centre y, height, width if it is not the frame's own] on a 1440 x 810 or 390 x 844 stage. */
type Row = [number, Kind, number, number, number, number?]
const WIDE: Row[] = [
  [0, "arch", 962, 212, 356],
  [1, "block", 765, 152, 194],
  [2, "oval", 1162, 150, 206],
  [3, "diamond", 1342, 142, 212],
  [4, "plain", 632, 258, 118],
  [5, "plain", 764, 350, 128, 172],
  [6, "oval", 1352, 372, 212],
  [7, "plain", 1172, 372, 186],
  [8, "diamond", 985, 508, 212],
  [9, "block", 822, 548, 190],
  [10, "plain", 672, 494, 144],
  [11, "block", 1236, 582, 132, 326],
  [12, "plain", 978, 708, 136, 188],
  [13, "oval", 768, 726, 146],
  [14, "plain", 1150, 722, 136],
  [15, "block", 1306, 732, 120],
]
const TALL: Row[] = [
  [0, "arch", 214, 388, 192],
  [1, "block", 88, 354, 108],
  [2, "oval", 330, 316, 118],
  [3, "diamond", 332, 448, 120],
  [4, "plain", 86, 474, 100],
  [5, "plain", 212, 538, 78, 110],
  [6, "oval", 332, 582, 122],
  [8, "diamond", 226, 643, 102],
  [11, "block", 284, 734, 74, 178],
]
/** [art, how painted 0-1, centre x, centre y, width, height, roll, bend, bend direction, yaw, pitch] */
type Leaf = [Art, number, number, number, number, number, number, number, number, number, number]
const WIDE_LEAVES: Leaf[] = [
  ["paper", 0, 292, 560, 70, 96, -0.55, 0.5, 0.5, 0.5, 0.3],
  ["paper", 0, 398, 700, 104, 76, 0.35, 0.5, 1.1, -0.3, 0.75],
  ["kite", 1, 398, 584, 84, 121, 0.32, 0.42, 0.6, -0.35, 0.1],
  ["swan", 1, 500, 512, 90, 131, -0.22, 0.36, 2.4, 0.3, -0.1],
  ["bicycle", 1, 548, 384, 82, 118, 0.16, 0.3, 0.7, -0.25, 0.1],
  ["teapot", 1, 598, 652, 92, 134, 0.12, 0.26, 2.3, 0.22, 0],
  ["paper", 0, 496, 742, 74, 46, -0.12, 0.6, 0.3, 0.3, 0.9],
  ["paper", 0, 500, 634, 38, 50, 0.95, 0.6, 1.9, -0.5, 0.3],
  ["paper", 0, 598, 540, 34, 46, -0.4, 0.55, 0.8, 0.6, 0.2],
]
const TALL_LEAVES: Leaf[] = [
  ["paper", 0, 38, 646, 38, 52, -0.4, 0.5, 0.5, 0.5, 0.3],
  ["kite", 1, 92, 632, 48, 70, 0.3, 0.42, 0.6, -0.35, 0.1],
  ["swan", 1, 158, 684, 46, 66, -0.2, 0.36, 2.4, 0.3, -0.1],
  ["bicycle", 1, 146, 588, 44, 63, 0.14, 0.3, 0.7, -0.25, 0.1],
]

export interface Slot extends Rect {
  i: number
  kind: Kind
}

/** Everything's place on a stage of w x h. x and y are centres. */
export function plan(w: number, h: number, count: number) {
  const tall = w / h < 0.95
  const [bw, bh] = tall ? [390, 844] : [1440, 810]
  const s = Math.min(w / bw, h / bh)
  const px = (x: number) => (x / bw) * w
  const py = (y: number) => (y / bh) * h
  const slots: Slot[] = (tall ? TALL : WIDE)
    .filter((r) => r[0] < count)
    .map(([i, kind, x, y, high, wide]) => {
      const f = FRAMES[kind]
      return { i, kind, x: px(x), y: py(y), h: high * s, w: (wide || (high * f.w) / f.h) * s }
    })
  const leaves = (tall ? TALL_LEAVES : WIDE_LEAVES).map(([art, done, x, y, lw, lh, roll, bend, dir, yaw, pitch]) => ({
    art, done, x: px(x), y: py(y), w: lw * s, h: lh * s, roll, bend, dir, yaw, pitch,
  }))
  const size = Math.max(26, (tall ? 41 : 80) * s)
  const boxW = (tall ? 158 : 306) * s
  const boxH = (boxW * 1015) / 1406
  const box = { x: px(tall ? 18 : 48), y: h - boxH - (tall ? 22 : 24) * s, w: boxW, h: boxH }
  const text = { x: px(tall ? 20 : 56), y: Math.max(54, (tall ? 62 : 58) * s), size, note: Math.max(13, (tall ? 15 : 18) * s) }
  // the headline tapers: how wide each line is, in letter heights
  const lines = [6.2, 6, 4.1, 2.05].map((k, n) => [text.x, text.y + n * size * 1.02 + size * 0.2, text.x + k * size, text.y + (n + 1) * size * 1.02])
  lines.push([text.x, text.y + size * 4.3, text.x + text.note * 13.6, text.y + size * 4.3 + text.note * 2.8])
  return {
    s, tall, slots, leaves, box, text, lines,
    /** Where a thread starts. On a phone the headline spans the width, so threads under it begin below the words. */
    from: (x: number) => (tall && x < w * 0.77 ? text.y + size * 4.3 + text.note * 2.9 : -10),
    /** where a page lifts off the stack */
    stack: { x: box.x + boxW * 0.68, y: box.y + boxH * 0.52 },
  }
}

/** The part of a frame that shows the picture, as fractions of the frame. */
export function opening(kind: Kind, w: number, h: number): [number, number, number, number] {
  const f = FRAMES[kind]
  if (!f.cut) return f.hole
  const b = (Math.min(w, h) / f.w) * f.border
  return [b / w, b / h, 1 - b / w, 1 - b / h]
}

/** Where a chosen frame hangs while it is open, never larger than its picture can carry. */
export function openRect(slot: Slot, w: number, h: number): Rect {
  const tall = w / h < 0.95
  const maxW = tall ? w * 0.84 : w * 0.5
  const maxH = Math.min(tall ? h * 0.56 : h * 0.84, 760)
  const k = Math.min(maxW / slot.w, maxH / slot.h)
  return { x: tall ? w / 2 : w * 0.695, y: tall ? 40 + maxH / 2 : h / 2, w: slot.w * k, h: slot.h * k }
}

/** A page's path from the stack: out to the right first, then up, so it passes under the headline. */
export function flight(a: { x: number; y: number }, b: { x: number; y: number }, e: number) {
  const cx = a.x + (b.x - a.x) * 0.6
  const cy = a.y + (b.y - a.y) * 0.2
  const q = 1 - e
  return { x: q * q * a.x + 2 * q * e * cx + e * e * b.x, y: q * q * a.y + 2 * q * e * cy + e * e * b.y }
}

/** Half a frame's width at a height `y` from its middle, or -1 above and below it. */
export function half(s: Slot, y: number) {
  const v = Math.abs(y) / (s.h / 2)
  if (v >= 1) return -1
  return (s.w / 2) * (s.kind === "oval" ? Math.sqrt(1 - v * v) : s.kind === "diamond" ? 1 - v : 1)
}

/** How far apart two frames hang, side to side: b is right of a. Infinity if they pass over each other. */
export function gap(a: Slot, b: Slot) {
  let least = Infinity
  for (let n = 1; n < 24; n++) {
    const y = b.y + (n / 12 - 1) * (b.h / 2)
    const wa = half(a, y - a.y)
    const wb = half(b, y - b.y)
    if (wa >= 0 && wb >= 0) least = Math.min(least, b.x - wb - (a.x + wa))
  }
  return least
}

/** How far left a frame may swing before it reaches the words. */
export function room(s: Slot, lines: number[][]) {
  let least = Infinity
  for (const [, t, r, b] of lines)
    if (s.y + s.h / 2 > t && s.y - s.h / 2 < b && s.x > r) least = Math.min(least, s.x - s.w / 2 - r - 6)
  return Math.max(0, least)
}

/** Two places can trade pictures unless one is a long panel: that crop would lose the picture. */
export const fits = (a: Rect, b: Rect) => Math.abs(Math.log(a.w / a.h / (b.w / b.h))) < 0.85

/** The place a thrown page is heading for: the one it would land on, or else its own. */
export function aim(slots: Slot[], own: Slot, x: number, y: number, reach: number) {
  let best = own
  let least = reach
  for (const s of slots) {
    const far = Math.hypot(Math.max(0, Math.abs(x - s.x) - s.w / 2), Math.max(0, Math.abs(y - s.y) - s.h / 2))
    const d = far || Math.hypot(x - s.x, y - s.y) / 1e4 - 1
    if (d < least && fits(own, s)) {
      least = d
      best = s
    }
  }
  return best
}

export const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
export const ease = (v: number) => {
  const t = clamp(v)
  return t * t * t * (t * (t * 6 - 15) + 10)
}

/** One frame's life, `t` seconds after its page leaves the box: fly, paint, thread, frame, drip. */
export const FLY = 2.7
export function life(t: number) {
  return {
    fly: ease(t / FLY),
    paint: clamp((t - FLY * 0.42) / (FLY * 0.6)),
    thread: ease((t - FLY * 0.72) / 0.9),
    frame: clamp((t - FLY * 0.97) / 1.1),
    drip: ease((t - FLY * 0.97 - 0.95) / 2.2),
  }
}
export const LIFE = FLY * 0.97 + 0.95 + 2.2
// #endregion

/** Paint strands under a frame: [art, centre along the bottom edge 0-1, length]. */
const STRANDS: Record<Kind, [Art, number, number][][]> = {
  plain: [[["drip1", 0.26, 1], ["drip4", 0.74, 0.7]], [["drip5", 0.34, 0.8], ["drip2", 0.8, 1.05]], [["drip6", 0.7, 1]]],
  block: [[["drip3", 0.24, 1], ["drip2", 0.7, 0.75]], [["drip4", 0.3, 0.75], ["drip6", 0.76, 1.1]], [["drip1", 0.62, 0.95]]],
  oval: [[["drip5", 0.5, 0.95]], [["drip2", 0.5, 0.85]], [["drip4", 0.5, 1]]],
  diamond: [[["drip3", 0.5, 0.9]], [["drip6", 0.5, 0.8]], [["drip1", 0.5, 1]]],
  arch: [[["drip6", 0.3, 0.8], ["drip3", 0.72, 0.62]], [["drip2", 0.5, 0.8]], [["drip4", 0.5, 0.8]]],
}
/** Where the longest strand of each drip ends, across the image. */
const TIP: Record<string, number> = { drip1: 0.414, drip2: 0.542, drip3: 0.408, drip4: 0.485, drip5: 0.515, drip6: 0.437 }
const RISE: Record<Kind, number> = { plain: 0.03, block: 0.04, oval: 0.05, diamond: 0.05, arch: 0.02 }
const HID = 0.2

function strands(slot: Slot) {
  const side = Math.min(slot.w, slot.h)
  return STRANDS[slot.kind][slot.i % 3].map(([art, at, long]) => {
    const w = side * (slot.kind === "arch" ? 0.22 : 0.3)
    return { art, w, h: w * 3 * long, x: (at - 0.5) * slot.w, y: slot.h * (0.5 - RISE[slot.kind]) }
  })
}

// ------------------------------------------------------------------ WebGL

const VERT = [
  "#version 300 es",
  "in vec2 a; uniform vec2 uRes; uniform vec4 uRect; uniform vec4 uTurn; uniform vec2 uCurl;",
  "out vec2 v; out float vL;",
  "float zz(vec2 p){ float l=max(uRect.z,uRect.w); vec2 d=vec2(cos(uCurl.x),sin(uCurl.x));",
  "  float q=dot(p,d)/l, r=dot(p,vec2(-d.y,d.x))/l;",
  "  return uTurn.w*l*(q*q*2.6-.2+.22*sin(q*5.5+r*3.+uCurl.y)); }",
  "vec3 turn(vec3 p){ float c=cos(uTurn.y),s=sin(uTurn.y); p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);",
  "  c=cos(uTurn.z);s=sin(uTurn.z); return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c); }",
  "void main(){ v=a; vec2 p=(a-.5)*uRect.zw; float z=zz(p);",
  "  vec3 n=turn(normalize(vec3(-(zz(p+vec2(1,0))-z),-(zz(p+vec2(0,1))-z),1.)));",
  "  vec3 q=turn(vec3(p,z)); float f=1500.; q.xy*=f/(f-q.z);",
  "  float c=cos(uTurn.x),s=sin(uTurn.x); q.xy=vec2(q.x*c-q.y*s,q.x*s+q.y*c);",
  "  if(n.z<0.) n=-n; vL=dot(n,normalize(vec3(.42,-.5,.76)))/.76;",
  "  vec2 o=(uRect.xy+q.xy)/uRes*2.-1.; gl_Position=vec4(o.x,-o.y,0,1); }",
].join("\n")

const NOISE = [
  "float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }",
  "float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);",
  "  return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }",
].join("\n")
const HEAD = "#version 300 es\nprecision highp float; in vec2 v; in float vL; out vec4 o;\n" + NOISE + "\n"

/** The night: the painted sky drifting slowly, with stars that come and go. */
const SKY = HEAD + [
  "uniform sampler2D uTex; uniform vec2 uRes; uniform float uTime,uDim,uAsp,uUnit;",
  "vec3 star(vec2 p,float g,float t){ vec2 i=floor(p/g),f=p/g-i; float h=hh(i+7.); vec2 c=vec2(hh(i+1.7),hh(i+9.2))*.7+.15;",
  "  float r=mix(.5,1.25,hh(i+3.1))*uUnit/g; float on=step(.62,h)*(.35+.65*pow(.5+.5*sin(t*(.4+h)+h*60.),2.));",
  "  return mix(vec3(.72,.72,1.),vec3(1.,.72,.86),hh(i+5.5))*on*smoothstep(r*1.5,r*.4,length(f-c)); }",
  "void main(){ float a=uRes.x/uRes.y; vec2 p=v-.5; if(a>uAsp) p.y*=uAsp/a; else p.x*=a/uAsp;",
  "  p*=.94; float t=uTime; vec2 q=p+.012*vec2(sin(p.y*7.+t*.11)+.6*sin(p.y*13.-t*.07),cos(p.x*6.+t*.09));",
  "  vec3 c=texture(uTex,q+.5).rgb; float n=ns(p*vec2(5.,9.)+vec2(t*.03,-t*.02));",
  "  c*=1.15+.7*n; c+=vec3(.012,.006,.03);",
  "  vec2 px=v*uRes; c+=star(px,26.*uUnit,t)*.55+star(px+99.,61.*uUnit,t*.8)*.9;",
  "  o=vec4(c*uDim,1.); }",
].join("\n")

/** A sheet of paper that a picture soaks into, then trimmed to its frame as the paint runs past. */
const PAGE = HEAD + [
  "uniform sampler2D uTex,uPaper; uniform vec4 uRect,uHole; uniform float uTime,uDim,uAlpha,uAsp,uPaint,uFlow,uOff,uSeed,uWarm; uniform int uShape;",
  "float shape(vec2 p,vec2 h){ if(uShape==1) return (length(p/h)-1.)*min(h.x,h.y);",
  "  if(uShape==2) return (abs(p.x)/h.x+abs(p.y)/h.y-1.)*h.x*h.y/length(h);",
  "  if(uShape==3){ float c=-h.y+h.x; return p.y<c?length(p-vec2(0,c))-h.x:max(abs(p.x)-h.x,p.y-h.y); }",
  "  vec2 q=abs(p)-h; return max(q.x,q.y); }",
  "void main(){ vec2 s=uHole.zw-uHole.xy, u=(v-uHole.xy)/s, h=uRect.zw*s*.5, p=(u-.5)*2.*h;",
  "  vec2 b=abs(p)-h; float rough=(ns(u*26.+uSeed)-.5)*1.6*(1.-uFlow); float flat_=max(b.x,b.y)+rough;",
  "  float d=shape(p,h), w=max(fwidth(p.x),fwidth(p.y))+.001;",
  "  float gone=smoothstep(-.05,.05,uFlow*1.3-.1-v.y-.1*ns(vec2(v.x*9.,uSeed)));",
  "  gone*=smoothstep(-.05,.05,v.y+.12-uOff*1.3);",
  "  float al=mix(clamp(.5-flat_/w,0.,1.),clamp(.5-d/w,0.,1.),gone); if(al<=0.) discard;",
  "  vec3 paper=texture(uPaper,u*.8+.1).rgb*vec3(1.02,.94,1.02);",
  "  float a=h.x/h.y; vec2 c=u-.5; if(a>uAsp) c.y*=uAsp/a; else c.x*=a/uAsp;",
  "  c*=.985; c+=.0042*vec2(sin(u.y*8.+uTime*.55+uSeed),cos(u.x*7.+uTime*.47+uSeed*2.));",
  "  vec3 pic=texture(uTex,c+.5).rgb;",
  "  float n=ns(u*3.2+uSeed)*.55+ns(u*9.+uSeed)*.25+ns(u*30.)*.08;",
  "  float th=uPaint*2.05-length((u-vec2(.5,.42))*vec2(1.,1.15))*1.15-n*.75; float m=smoothstep(0.,.16,th);",
  "  vec3 wash=paper*mix(vec3(1.),pic*1.25,.85); vec3 k=mix(paper,mix(wash,pic,smoothstep(.1,.55,th)),m);",
  "  k*=1.-.22*smoothstep(0.,.05,th)*smoothstep(.13,.05,th);",
  "  if(!gl_FrontFacing) k=paper*vec3(.9,.8,.98);",
  "  k*=1.-.5*uFlow*gone*smoothstep(-min(h.x,h.y)*.13,0.,d+p.y*.03);",
  "  k*=mix(vec3(1.),vec3(1.06,.76,1.2),uWarm*(1.-uFlow)); k*=mix(vec3(.5,.42,.62),vec3(1.),clamp(vL,0.,1.25)); al*=uAlpha; o=vec4(k*uDim*al,al); }",
].join("\n")

/** Crimson paint that runs down from the thread and sets as the frame. */
const FRAME = HEAD + [
  "uniform sampler2D uTex; uniform vec4 uRect; uniform vec3 uCut; uniform float uDim,uAlpha,uFlow,uOff,uSeed;",
  "float cut(float x,float W,float T){ float k=uCut.z,c=uCut.x*k; if(uCut.x<.5) return x/W;",
  "  float t=x<c?x/k:x>W-c?T-(W-x)/k:uCut.x+(x-c)/(W-2.*c)*(T-2.*uCut.x); return t/T; }",
  "void main(){ vec2 T=vec2(textureSize(uTex,0)); vec2 u=vec2(cut(v.x*uRect.z,uRect.z,T.x),cut(v.y*uRect.w,uRect.w,T.y));",
  "  vec2 g=uCut.x<.5?vec2(1):uRect.zw/(uCut.z*T); vec4 c=textureGrad(uTex,u,dFdx(v)*g,dFdy(v)*g);",
  "  float r=uFlow*1.34-.02-v.y-.22*ns(vec2(v.x*16.+uSeed*7.,uSeed)); float m=smoothstep(0.,.02,r);",
  "  float q=v.y+.26-uOff*1.5-.24*ns(vec2(v.x*13.+uSeed*3.,uSeed+4.)); m*=smoothstep(0.,.02,q);",
  "  c.rgb*=1.+.9*smoothstep(.16,.0,r)*(1.-step(.999,uFlow))+.9*smoothstep(.12,.0,q)*step(.001,uOff); c*=m*uAlpha;",
  "  o=vec4(c.rgb*uDim*mix(.55,1.,vL),c.a); }",
].join("\n")

const SPRITE = HEAD + [
  "uniform sampler2D uTex; uniform vec4 uUV,uTint; uniform float uFade;",
  "void main(){ vec4 c=texture(uTex,mix(uUV.xy,uUV.zw,v)); float f=uFade>0.?smoothstep(0.,uFade,v.y):1.;",
  "  o=vec4(c.rgb*uTint.rgb,c.a)*uTint.a*f; }",
].join("\n")

interface Live {
  pic: number
  slot: Slot
  start: number
  seed: number
  open: number
  pick: number
  /** hung on its thread, held in the hand, or in the air */
  mode: "hung" | "held" | "air"
  /** true once it has been pulled down: it no longer follows the build-in */
  own: boolean
  paint: number
  /** sideways swing in px, and a smaller rock about its own hook */
  d: number
  dv: number
  tip: number
  tv: number
  sag: number
  /** the loose page */
  x: number
  y: number
  vx: number
  vy: number
  w: number
  h: number
  hole: number[]
  roll: number
  flap: number
  since: number
  spin: number
  /** the frame it lost: how set it was, how much has run off, and its thread springing back */
  flow: number
  wet: number
  off: number
  cord: number
  hook: number[]
  lost: Kind
  from: Slot
}
interface Scene {
  resize: (w: number, h: number) => void
  choose: (i: number | null) => void
  /** What is under a point: a picture's index, -1 for a loose sheet, null for the sky. */
  hit: (x: number, y: number) => number | null
  grab: (x: number, y: number) => number | null
  drag: (x: number, y: number) => void
  drop: () => void
  /** The hand moved through the air from one point to another. */
  wind: (x: number, y: number, dx: number, dy: number) => void
  trade: (a: number, b: number) => void
  stop: () => void
}

function load(src: string) {
  return new Promise((done: (img: HTMLImageElement | null) => void) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => img.decode().then(() => done(img), () => done(img))
    img.onerror = () => done(null)
    img.src = src
  })
}

function scene(
  canvas: HTMLCanvasElement,
  art: Record<string, HTMLImageElement | null>,
  images: (HTMLImageElement | null)[],
  stagger: number,
  size: { w: number; h: number },
  order: number[],
  traded: () => void,
  lost: () => void,
): Scene | null {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" })
  if (!gl) return null
  const compile = (type: number, code: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, code)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s))
    return s
  }
  const build = (frag: string) => {
    const p = gl.createProgram()!
    gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT))
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, frag))
    gl.bindAttribLocation(p, 0, "a")
    gl.linkProgram(p)
    const at: Record<string, WebGLUniformLocation | null> = {}
    const n = gl.getProgramParameter(p, gl.LINK_STATUS) ? gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) : -1
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(p, i)!.name
      at[name] = gl.getUniformLocation(p, name)
    }
    return n < 0 ? null : { p, at }
  }
  const sky = build(SKY)
  const page = build(PAGE)
  const frame = build(FRAME)
  const sprite = build(SPRITE)
  if (!sky || !page || !frame || !sprite) return null

  const N = 22
  const grid: number[] = []
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const [l, r, t, b] = [x / N, (x + 1) / N, y / N, (y + 1) / N]
      grid.push(l, t, l, b, r, t, r, t, l, b, r, b)
    }
  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(grid), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const sharp = gl.getExtension("EXT_texture_filter_anisotropic")
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  const texture = (img: HTMLImageElement | null) => {
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t)
    if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]))
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4)
    return { t, asp: img ? img.naturalWidth / img.naturalHeight : 1 }
  }
  const white = texture(null)
  const arts: Record<string, { t: WebGLTexture | null; asp: number }> = {}
  for (const k in art) arts[k] = texture(art[k])
  const pics = images.map((img) => (img ? texture(img) : arts.paper))

  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

  let { w, h } = size
  let P = plan(w, h, images.length)
  let items: Live[] = []
  let chosen: number | null = null
  let time = 0
  let dim = 0
  let raf = 0
  let last = 0
  let seen = true
  const unit = 1
  /** Rest gaps between neighbours, and between a frame and the words. */
  let near: [Live, Live, number][] = []
  let rooms = new Map() as Map<Live, number>
  let held: Live | null = null
  let sheetHeld = -1
  const hand = { x: 0, y: 0, sx: 0, sy: 0, gx: 0, gy: 0, vx: 0, vy: 0, lx: 0, ly: 0 }
  let touched = false
  const air = [...Array(12)].map(() => ({ x: 0, y: 0, vx: 0, vy: 0, a: 0, av: 0 }))

  const lay = () => {
    const old = items
    P = plan(w, h, images.length)
    held = null
    sheetHeld = -1
    items = P.slots.map((slot, k) => {
      const pic = order[slot.i]
      const was = old.find((o) => o.pic === pic)
      const loose = was && was.mode !== "hung"
      return {
        pic, slot,
        start: was && !loose ? was.start : old.length ? -LIFE : k ? 0.1 + (k - 1) * stagger : -LIFE,
        seed: ((slot.i * 0.618 + 0.37) % 1) * 6.28,
        open: was ? was.open : 0,
        pick: was ? was.pick : 0,
        mode: "hung", own: !!was && (was.own || !!loose), paint: 1,
        d: 0, dv: 0, tip: 0, tv: 0, sag: 0,
        x: slot.x, y: slot.y, vx: 0, vy: 0, w: slot.w, h: slot.h, hole: opening(slot.kind, slot.w, slot.h),
        roll: 0, flap: 0, since: 0, spin: 1, flow: 0, wet: 0, off: 1, cord: 0, hook: [slot.x, 0], lost: slot.kind, from: slot,
      }
    })
    near = []
    for (const a of items) for (const b of items) if (a.slot.x < b.slot.x && gap(a.slot, b.slot) < 200 * P.s) near.push([a, b, gap(a.slot, b.slot)])
    rooms = new Map(items.map((it) => [it, room(it.slot, P.lines)]))
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    gl.viewport(0, 0, canvas.width, canvas.height)
  }

  type Prog = NonNullable<ReturnType<typeof build>>
  let cur: Prog | null = null
  const use = (p: Prog) => {
    if (cur !== p) gl.useProgram(p.p)
    cur = p
    gl.uniform2f(p.at.uRes, w, h)
  }
  const place = (p: Prog, x: number, y: number, rw: number, rh: number, roll = 0, yaw = 0, pitch = 0, bend = 0, dir = 0, phase = 0) => {
    gl.uniform4f(p.at.uRect, x, y, rw, rh)
    gl.uniform4f(p.at.uTurn, roll, yaw, pitch, bend)
    gl.uniform2f(p.at.uCurl, dir, phase)
  }
  const bind = (t: WebGLTexture | null, at = 0) => {
    gl.activeTexture(gl.TEXTURE0 + at)
    gl.bindTexture(gl.TEXTURE_2D, t)
  }
  const draw = () => gl.drawArrays(gl.TRIANGLES, 0, N * N * 6)
  const stamp = (
    t: WebGLTexture | null, x: number, y: number, rw: number, rh: number,
    tint: [number, number, number, number], uv: [number, number, number, number] = [0, 0, 1, 1], roll = 0, fade = 0,
  ) => {
    use(sprite)
    bind(t)
    place(sprite, x, y, rw, rh, roll)
    gl.uniform4f(sprite.at.uUV, uv[0], uv[1], uv[2], uv[3])
    gl.uniform4f(sprite.at.uTint, tint[0], tint[1], tint[2], tint[3])
    gl.uniform1f(sprite.at.uFade, fade)
    draw()
  }
  const sheet = (
    tex: { t: WebGLTexture | null; asp: number }, r: Rect, turn: number[], hole: number[],
    shape: number, paint: number, flow: number, seed: number, shade: number, alpha: number, warm: number, off = 0,
  ) => {
    use(page)
    bind(tex.t)
    bind(arts.paper.t, 1)
    gl.uniform1i(page.at.uTex, 0)
    gl.uniform1i(page.at.uPaper, 1)
    place(page, r.x, r.y, r.w, r.h, turn[0], turn[1], turn[2], turn[3], turn[4], turn[5])
    gl.uniform4f(page.at.uHole, hole[0], hole[1], hole[2], hole[3])
    gl.uniform1f(page.at.uTime, time)
    gl.uniform1f(page.at.uDim, shade)
    gl.uniform1f(page.at.uAlpha, alpha)
    gl.uniform1f(page.at.uAsp, tex.asp)
    gl.uniform1f(page.at.uPaint, paint)
    gl.uniform1f(page.at.uFlow, flow)
    gl.uniform1f(page.at.uOff, off)
    gl.uniform1f(page.at.uSeed, seed)
    gl.uniform1f(page.at.uWarm, warm)
    gl.uniform1i(page.at.uShape, shape)
    draw()
  }
  const SHAPES: Record<Kind, number> = { plain: 0, block: 0, oval: 1, diamond: 2, arch: 3 }

  const lipOf = (k: Kind) => (k === "plain" || k === "block" ? 0.5 : 0.49)
  const reach = () => Math.max(54, 84 * P.s)

  /** Where a frame hangs right now: a straight thread from a fixed point, and a weight that rocks on its hook. */
  const hang = (it: Live) => {
    const { slot } = it
    const arm = slot.h * lipOf(slot.kind)
    const top = Math.min(P.from(slot.x), slot.y - arm - 8)
    const long = slot.y - arm - top
    const a = Math.asin(Math.max(-0.7, Math.min(0.7, it.d / (long + arm))))
    const b = a + it.tip
    return { x: slot.x + long * Math.sin(a) + arm * Math.sin(b), y: top + long * Math.cos(a) + arm * Math.cos(b) + it.sag, roll: -b }
  }

  const stage = (it: Live) => {
    if (it.mode !== "hung") return { fly: 1, paint: it.paint, thread: 0, frame: it.off < 1 ? it.flow : 0, drip: it.off < 1 ? it.wet : 0 }
    const L = life(time - it.start)
    return it.own ? { ...L, fly: 1, paint: it.paint } : L
  }

  /** Read only: everything that moves by itself is stepped once a frame in `move`. */
  const pose = (it: Live) => {
    const { slot, seed } = it
    const t = time - it.start
    const L = stage(it)
    const o = ease(it.open)
    const to = openRect(slot, w, h)
    const far = 1 - L.fly
    const at = { x: it.x, y: it.y, w: it.w, h: it.h, roll: it.roll }
    if (it.mode === "hung") {
      const path = flight(P.stack, slot, L.fly)
      const g = hang(it)
      const grow = 0.42 + 0.58 * L.fly
      at.x = path.x + (g.x - slot.x) * L.thread
      at.y = path.y + (g.y - slot.y) * L.thread
      at.w = slot.w * grow
      at.h = slot.h * grow
      at.roll = g.roll * L.thread + far * (0.5 * Math.sin(seed * 2) - 0.35) + Math.sin(Math.PI * L.fly) * 0.3 * Math.sin(seed * 5) + it.roll
    }
    const tumble = it.mode === "air" ? Math.PI * 2 * ease(it.since / 0.95) * it.spin : 0
    const sway = Math.sin(time * 0.41 + seed * 2)
    const bare = 1 - ease(L.frame * (1 - it.off * (it.mode === "hung" ? 0 : 1)) * 1.4)
    return {
      L, o,
      x: at.x * (1 - o) + to.x * o,
      y: at.y * (1 - o) + to.y * o - Math.sin(Math.PI * o) * 14 * P.s,
      w: at.w * (1 - o) + to.w * o,
      h: at.h * (1 - o) + to.h * o,
      roll: at.roll * (1 - (it.mode === "hung" ? 0.75 : 1) * o),
      yaw: L.thread * (1 - 0.8 * o) * 0.1 * sway + far * L.fly * 5 * Math.sin(seed * 3) + far * 0.3 + tumble,
      pitch: far * far * 1.05 + it.flap * 0.9,
      bend: (0.32 * far + 0.13 + it.flap) * bare,
      k: (at.w * (1 - o) + to.w * o) / (it.mode === "hung" ? slot : it.from).w,
      alive: it.own ? 1 : clamp(t * 7),
    }
  }

  // ------------------------------------------------ the hand, and what it moves

  /** The thread lets go: from here on it is a loose page again. */
  const loosen = (it: Live, mode: "held" | "air") => {
    const p = pose(it)
    const lip = p.h * lipOf(it.slot.kind)
    it.hook = [p.x + lip * Math.sin(p.roll), p.y - lip * Math.cos(p.roll)]
    Object.assign(it, {
      mode, own: true, paint: p.L.paint, flow: p.L.frame, wet: p.L.drip, off: p.L.frame > 0 ? 0 : 1, cord: p.L.thread,
      x: p.x, y: p.y, w: p.w, h: p.h, roll: p.roll, vx: 0, vy: 0, since: 0, hole: opening(it.slot.kind, it.slot.w, it.slot.h),
      d: 0, dv: 0, tip: 0, tv: 0, sag: 0, lost: it.slot.kind,
    })
    it.from = it.slot
  }
  const swap = (a: Live, b: Live) => {
    const s = a.slot
    a.slot = b.slot
    b.slot = s
    order[a.slot.i] = a.pic
    order[b.slot.i] = b.pic
    near = []
    for (const m of items) for (const n of items) if (m.slot.x < n.slot.x && gap(m.slot, n.slot) < 200 * P.s) near.push([m, n, gap(m.slot, n.slot)])
    rooms = new Map(items.map((it) => [it, room(it.slot, P.lines)]))
    traded()
  }
  const toss = (it: Live) => {
    loosen(it, "air")
    it.vy = -260 * P.s
    it.spin = it.x > it.slot.x ? -1 : 1
  }

  const move = (dt: number) => {
    const S = P.s
    const slow = (k: number) => 1 - Math.exp(-dt / k)
    // the hand's own speed, for what it lets go of
    hand.vx += ((hand.x - hand.lx) / dt - hand.vx) * slow(0.05)
    hand.vy += ((hand.y - hand.ly) / dt - hand.vy) * slow(0.05)
    hand.lx = hand.x
    hand.ly = hand.y
    // until someone joins in, a gust crosses the scene now and then
    const g = (time - 8.5) % 9
    const front = !touched && time > 8.5 && g < 1.7 ? (g / 1.7) * (w + 500 * S) - 250 * S : -1e6
    const gust = (x: number) => Math.exp(-(((x - front) / (170 * S)) ** 2))

    for (const it of items) {
      if (it.off < 1) it.off = Math.min(1, it.off + dt / 0.6)
      it.cord = Math.max(0, it.cord - dt / 0.32)
      if (it.mode === "hung") {
        if (it.own) {
          it.start -= dt * 0.6
          it.paint = Math.min(1, it.paint + dt)
        }
        it.roll -= it.roll * slow(0.18)
        it.flap -= it.flap * slow(0.25)
        const long = it.slot.y - P.from(it.slot.x)
        const pull = 2100 * S / Math.max(130 * S, long)
        if (held === it) {
          const hx = hand.x - hand.sx
          const hy = hand.y - hand.sy
          const far = Math.hypot(hx, hy)
          const L = stage(it)
          if (far > reach() || L.frame <= 0) {
            loosen(it, "held")
            hand.gx = it.x - hand.x
            hand.gy = it.y - hand.y
            continue
          }
          // still tied: it swings with the hand, and the thread gives only a little
          const was = it.d
          it.d += (hx * 0.8 - it.d) * slow(0.035)
          it.dv = (it.d - was) / dt
          it.sag += (Math.max(-10, Math.min(14, hy * 0.2)) * S - it.sag) * slow(0.035)
        } else {
          it.sag -= it.sag * slow(0.12)
          const breeze = 13 * S * (Math.sin(time * 0.62 + it.seed) + 0.5 * Math.sin(time * 1.07 + it.seed * 3))
          it.dv += (-pull * it.d - 1.15 * it.dv + breeze + 620 * S * gust(it.slot.x)) * dt
          it.d += it.dv * dt
          // a short thread swings less far, or its frame would tip right over
          const cap = Math.min(44 * S, long * 0.17)
          if (Math.abs(it.d) > cap) {
            it.d = cap * Math.sign(it.d)
            it.dv *= -0.2
          }
        }
        it.tv += (-30 * it.tip - 2.6 * it.tv - it.dv * 0.004) * dt
        it.tip = Math.max(-0.07, Math.min(0.07, it.tip + it.tv * dt))
      } else {
        const speed = Math.hypot(it.vx, it.vy)
        if (it.mode === "held") {
          const k = 420
          it.vx += (k * (hand.x + hand.gx - it.x) - 34 * it.vx) * dt
          it.vy += (k * (hand.y + hand.gy - it.y) - 34 * it.vy) * dt
          // the page swings round until the hand has it near the middle
          hand.gx -= hand.gx * slow(0.5)
          hand.gy -= hand.gy * slow(0.5)
          it.roll += (Math.max(-0.5, Math.min(0.5, it.vx * 0.00055)) - it.roll) * slow(0.12)
        } else {
          it.since += dt
          const k = 9 + 26 * ease(it.since / 0.9)
          const c = 2 * 0.86 * Math.sqrt(k)
          it.vx += (k * (it.slot.x - it.x) - c * it.vx) * dt
          it.vy += (k * (it.slot.y - it.y) - c * it.vy) * dt
          it.roll += (Math.max(-0.4, Math.min(0.4, it.vx * 0.0004)) * (1 - ease(it.since / 1.1)) - it.roll) * slow(0.12)
          const m = slow(0.2)
          const hole = opening(it.slot.kind, it.slot.w, it.slot.h)
          it.w += (it.slot.w - it.w) * m
          it.h += (it.slot.h - it.h) * m
          it.hole = it.hole.map((v, n) => v + (hole[n] - v) * m)
        }
        it.x += it.vx * dt
        it.y += it.vy * dt
        it.paint = Math.min(1, it.paint + dt)
        const live = 0.1 + Math.min(0.24, speed / 3600) + 0.05 * Math.sin(time * 5 + it.seed)
        it.flap += ((it.mode === "air" ? live * (1 - ease(it.since / 1.2)) : live) - it.flap) * slow(0.1)
        // home: the thread comes down and the paint runs again
        if (it.mode === "air" && it.since > 1 && it.off >= 1 && Math.abs(it.x - it.slot.x) < 3 * S && Math.abs(it.y - it.slot.y) < 1 && Math.abs(it.vy) < 20) {
          it.mode = "hung"
          it.start = time - FLY * 0.8
          it.d = it.x - it.slot.x
          it.sag = it.y - it.slot.y
          it.dv = it.vx + it.spin * 26 * S
        }
      }
    }
    // neighbours knock: a frame cannot swing through the one beside it, or into the words
    for (let n = 0; n < 3; n++) {
      for (const [a, b, rest] of near) {
        if (a.mode !== "hung" || b.mode !== "hung" || stage(a).frame <= 0 || stage(b).frame <= 0) continue
        const over = a.d - b.d - Math.max(0, rest - 2 * S)
        if (over <= 0 || held === a || held === b) continue
        a.d -= over / 2
        b.d += over / 2
        const v = a.dv - b.dv
        if (v > 0) {
          a.dv -= v * 0.72
          b.dv += v * 0.72
        }
      }
      for (const it of items) {
        const least = -(rooms.get(it) ?? 1e6)
        if (it.mode === "hung" && held !== it && it.d < least) {
          it.d = least
          it.dv = Math.abs(it.dv) * 0.3
        }
      }
    }
    P.leaves.forEach((l, n) => {
      const a = air[n]
      if (sheetHeld === n) {
        const tx = hand.x + hand.gx - l.x
        const ty = hand.y + hand.gy - l.y
        a.vx += (420 * (tx - a.x) - 34 * a.vx) * dt
        a.vy += (420 * (ty - a.y) - 34 * a.vy) * dt
      } else {
        a.vx += (-1.5 * a.x - 1.5 * a.vx + 900 * S * gust(l.x)) * dt
        a.vy += (-1.5 * a.y - 1.5 * a.vy - 330 * S * gust(l.x)) * dt
      }
      a.x += a.vx * dt
      a.y += a.vy * dt
      a.av += (a.vx * 0.006 - 2.4 * a.a - 1.9 * a.av) * dt
      a.a += a.av * dt
      if (sheetHeld === n) return
      // blown pages stay on the stage and off the words
      const r = Math.max(l.w, l.h) * 0.5
      const x = l.x + a.x
      const y = l.y + a.y
      const turnX = (nx: number) => ((a.x = nx - l.x), (a.vx *= -0.3))
      const turnY = (ny: number) => ((a.y = ny - l.y), (a.vy *= -0.3))
      if (x < r) turnX(r)
      else if (x > w - r) turnX(w - r)
      if (y < r) turnY(r)
      else if (y > h - r) turnY(h - r)
      for (const [x0, y0, x1, y1] of P.lines) {
        const px = l.x + a.x
        const py = l.y + a.y
        const out = [px + r - x0, x1 - (px - r), py + r - y0, y1 - (py - r)]
        if (out.some((v) => v <= 0) || time < 6) continue
        // ease it out, so a page dropped on the headline slides away and does not jump
        if (out[1] < out[3]) a.vx += out[1] * 60 * dt
        else a.vy += out[3] * 60 * dt
      }
    })
  }

  const paintItem = (it: Live) => {
    const p = pose(it)
    if (!p.alive) return
    const { slot, seed } = it
    const shade = 1 - (P.tall ? 0.9 : 0.74) * dim * (1 - Math.max(p.o, it.pick))
    const loose = it.mode !== "hung"
    const off = loose ? it.off : 0
    const hole = loose ? it.hole : opening(slot.kind, slot.w, slot.h)
    const dark: [number, number, number, number] = [shade, shade, shade, (P.tall ? 1 - p.o : 1) * (1 - ease(off * 1.6))]
    // paint strands first, so they come from behind the frame's lower edge
    if (p.L.drip > 0 && dark[3] > 0)
      for (const [n, d] of strands(loose ? it.from : slot).entries()) {
        const gap = 9 + ((seed * 7 + n * 3.7) % 6)
        const c = ((time + seed * 9 + n * 5) % gap) / gap
        const hang = 0.86 + 0.14 * (c < 0.05 ? 1 - ease(c / 0.05) : ease((c - 0.05) / 0.9))
        const long = d.h * p.k * (0.12 + 0.88 * p.L.drip) * (p.L.drip < 1 ? 1 : hang)
        const cx = d.x * p.k * Math.cos(p.yaw)
        const top = d.y * p.k
        const x = p.x + cx * Math.cos(p.roll) - top * Math.sin(p.roll)
        const y = p.y + top * Math.cos(p.roll) + cx * Math.sin(p.roll)
        stamp(arts[d.art].t, x, y + long / 2 + off * off * 260 * P.s, d.w * p.k, long, dark, [0, HID, 1, 1])
        // a drop lets go of the longest strand, falls, and thins out
        if (p.L.drip >= 1 && c < 0.13 && p.o < 0.02 && !loose) {
          const f = c / 0.13
          const dw = d.w * p.k * 0.17
          const tip = TIP[d.art]
          stamp(arts[d.art].t, x + (tip - 0.5) * d.w * p.k, y + long + f * f * 130 * P.s, dw, dw * 2.4,
            [shade, shade, shade, (1 - f) * clamp(f * 9)], [tip - 0.085, 0.915, tip + 0.085, 1])
        }
      }
    const r = { x: p.x, y: p.y, w: p.w, h: p.h }
    const turn = [p.roll, p.yaw, p.pitch, p.bend, 0.6 + seed, time * 0.9 + seed]
    sheet(pics[it.pic], r, turn, hole, SHAPES[it.off < 1 ? it.lost : slot.kind], p.L.paint, p.L.frame, seed, shade, p.alive, 0.6 * p.L.fly * (1 - ease(p.L.paint)), off)
    if (p.L.frame > 0) {
      const kind = loose ? it.lost : slot.kind
      const f = FRAMES[kind]
      use(frame)
      bind(arts[kind].t)
      place(frame, r.x, r.y, r.w, r.h, p.roll, p.yaw, p.pitch, p.bend, turn[4], turn[5])
      gl.uniform3f(frame.at.uCut, f.cut, f.border, Math.min(r.w, r.h) / f.w)
      gl.uniform1f(frame.at.uDim, shade)
      gl.uniform1f(frame.at.uAlpha, 1)
      gl.uniform1f(frame.at.uFlow, p.L.frame)
      gl.uniform1f(frame.at.uOff, off)
      gl.uniform1f(frame.at.uSeed, seed)
      draw()
    }
  }

  const thread = (it: Live) => {
    const p = pose(it)
    const loose = it.mode !== "hung"
    const slot = loose ? it.from : it.slot
    const down = loose ? ease(it.cord) : p.L.thread
    const a = clamp(1 - p.o * 3)
    if (down <= 0 || a <= 0) return
    // always one straight line from a fixed point to the hook
    const lip = p.h * lipOf(slot.kind)
    const x1 = loose ? it.hook[0] : p.x + lip * Math.sin(p.roll)
    const y1 = loose ? it.hook[1] : p.y - lip * Math.cos(p.roll)
    const y0 = Math.min(P.from(slot.x), slot.y - slot.h * lipOf(slot.kind) - 8)
    const xe = slot.x + (x1 - slot.x) * down
    const ye = y0 + (y1 - y0) * down
    const shade = 1 - (P.tall ? 0.9 : 0.6) * dim
    stamp(white.t, (slot.x + xe) / 2, (y0 + ye) / 2, Math.max(1, 1.3 * P.s), Math.hypot(xe - slot.x, ye - y0), [0.66 * shade, 0.55 * shade, 0.9 * shade, 0.62 * a], [0, 0, 1, 1], Math.atan2(slot.x - xe, ye - y0), y0 > 0 ? 0.8 : 0)
  }

  const sheetAt = (l: (typeof P.leaves)[number], n: number) => {
    const e = ease((time - 0.5 - n * 0.42) / 2.6)
    const at = flight(P.stack, l, e)
    return { e, x: at.x + e * (7 * P.s * Math.sin(time * 0.33 + n * 2.1) + air[n].x), y: at.y + e * (9 * P.s * Math.sin(time * 0.47 + n * 3.57) + air[n].y) }
  }

  const leaf = (l: (typeof P.leaves)[number], n: number) => {
    const t = time - 0.5 - n * 0.42
    if (t <= 0) return
    const { e, x, y } = sheetAt(l, n)
    const a = air[n]
    const blow = Math.min(0.34, Math.hypot(a.vx, a.vy) / (1500 * P.s))
    const q = n * 2.1
    const far = 1 - e
    const r = {
      x, y,
      w: l.w * (0.6 + 0.4 * e),
      h: l.h * (0.6 + 0.4 * e),
    }
    sheet(
      l.done ? arts[l.art] : arts.paper, r,
      [
        l.roll * e - far * 0.5 + 0.07 * e * Math.sin(time * 0.38 + q) + a.a,
        l.yaw + far * e * 4 + 0.22 * Math.sin(time * 0.43 + q) + a.a * 1.3,
        l.pitch * e + far * far * 1.05 + 0.12 * Math.sin(time * 0.31 + q) + blow,
        l.bend * (0.8 + 0.2 * Math.sin(time * 0.6 + q)) + blow, l.dir, time * 0.8 + q,
      ],
      [0, 0, 1, 1], 0, l.done ? clamp((e - 0.35) / 0.6) : 0, 0, q, 1 - (P.tall ? 0.9 : 0.74) * dim, clamp(t * 7),
      e * clamp((l.x / w - (P.tall ? 0.05 : 0.2)) * (P.tall ? 2.6 : 4)),
    )
  }

  /** What is in front: hung frames from top to bottom, then anything in the air, then the hand's, then the chosen one. */
  const rank = (it: Live) =>
    it.open * 1e6 + (held === it ? 1e5 : 0) + (it.mode !== "hung" ? 3e4 : 0) + (!it.own && time - it.start < FLY ? 1e4 : 0) + it.slot.y
  const find = (x: number, y: number): [Live | null, number] => {
    for (const it of [...items].sort((a, b) => rank(b) - rank(a))) {
      const p = pose(it)
      if (!p.alive || p.L.fly < 0.12) continue
      const dx = x - p.x
      const dy = y - p.y
      const lx = dx * Math.cos(p.roll) + dy * Math.sin(p.roll)
      const ly = dy * Math.cos(p.roll) - dx * Math.sin(p.roll)
      const shape = { ...it.slot, w: p.w, h: p.h, kind: p.L.frame > 0 ? it.slot.kind : ("plain" as Kind) }
      const wide = half(shape, ly)
      if (wide >= 0 && Math.abs(lx) < wide + 3) return [it, -1]
    }
    for (let n = P.leaves.length - 1; n >= 0; n--) {
      const at = sheetAt(P.leaves[n], n)
      if (at.e > 0.9 && Math.hypot(x - at.x, y - at.y) < Math.max(20, Math.max(P.leaves[n].w, P.leaves[n].h) * 0.5)) return [null, n]
    }
    return [null, -1]
  }

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick)
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0)
    last = now
    if (!seen) return
    time += dt
    const step = 1 - Math.exp(-dt / 0.13)
    // small steps, so a slow frame cannot make the springs ring
    for (let n = 0; n < 4 && dt; n++) move(dt / 4)
    const pace = dt / 1.05
    dim += ((chosen === null ? 0 : 1) - dim) * (1 - Math.exp(-dt / 0.28))
    for (const it of items) {
      const want = chosen === it.pic ? 1 : 0
      it.pick += (want - it.pick) * step
      // with Next, the old picture gets out of the way before the new one comes forward
      if (!want) it.open = Math.max(0, it.open - pace)
      else if (!items.some((o) => o !== it && o.open > 0.55)) it.open = Math.min(1, it.open + pace)
    }
    use(sky!)
    bind(arts.night.t)
    place(sky!, w / 2, h / 2, w, h)
    gl.uniform1f(sky!.at.uTime, time)
    gl.uniform1f(sky!.at.uDim, 1 - (P.tall ? 0.7 : 0.5) * dim)
    gl.uniform1f(sky!.at.uAsp, arts.night.asp)
    gl.uniform1f(sky!.at.uUnit, unit)
    draw()
    for (const it of items) thread(it)
    const shade = 1 - (P.tall ? 0.9 : 0.74) * dim
    stamp(arts.box.t, P.box.x + P.box.w / 2, P.box.y + P.box.h / 2, P.box.w, P.box.h, [shade, shade, shade, 1])
    // hung frames from top to bottom, pages still in the air over them, the chosen one last
    P.leaves.forEach(leaf)
    for (const it of [...items].sort((a, b) => rank(a) - rank(b))) paintItem(it)
  }

  const onLost = (e: Event) => {
    e.preventDefault()
    lost()
  }
  canvas.addEventListener("webglcontextlost", onLost)
  const watch = new IntersectionObserver(([e]) => (seen = e.isIntersecting))
  watch.observe(canvas)
  lay()
  raf = requestAnimationFrame(tick)
  return {
    resize: (nw, nh) => {
      w = nw
      h = nh
      lay()
    },
    choose: (i) => {
      chosen = i
      // chosen before its page has left the box: send it now
      for (const it of items) if (it.pic === i) it.start = Math.min(it.start, time)
    },
    hit: (x, y) => {
      const [it, n] = find(x, y)
      return it ? it.pic : n >= 0 ? -1 : null
    },
    grab: (x, y) => {
      const [it, n] = find(x, y)
      if (!it && n < 0) return null
      touched = true
      Object.assign(hand, { x, y, sx: x, sy: y, lx: x, ly: y, vx: 0, vy: 0 })
      if (it) {
        held = it
        const p = pose(it)
        hand.gx = p.x - x
        hand.gy = p.y - y
        if (it.mode === "air") it.mode = "held"
      } else {
        sheetHeld = n
        hand.gx = P.leaves[n].x + air[n].x - x
        hand.gy = P.leaves[n].y + air[n].y - y
      }
      return it ? it.pic : -1
    },
    drag: (x, y) => {
      hand.x = x
      hand.y = y
    },
    drop: () => {
      const it = held
      const fast = Math.min(1, (2200 * P.s) / (Math.hypot(hand.vx, hand.vy) || 1))
      const vx = hand.vx * fast
      const vy = hand.vy * fast
      if (sheetHeld >= 0) Object.assign(air[sheetHeld], { vx: vx * 0.7, vy: vy * 0.7 })
      held = null
      sheetHeld = -1
      if (!it || it.mode !== "held") return
      Object.assign(it, { mode: "air", since: 0, vx, vy, spin: vx < 0 ? -1 : 1 })
      const goal = aim(P.slots, it.slot, it.x + vx * 0.16, it.y + vy * 0.16, 46 * P.s)
      const other = items.find((o) => o !== it && o.slot === goal)
      if (!other || other.mode !== "hung" || stage(other).fly < 1) return
      toss(other)
      swap(it, other)
    },
    wind: (x, y, dx, dy) => {
      touched = true
      const S = P.s
      const near2 = (px: number, py: number, r: number) => {
        // distance to the stretch of air the hand just crossed
        const l = dx * dx + dy * dy || 1
        const k = clamp(((px - x + dx) * dx + (py - y + dy) * dy) / l)
        return Math.exp(-(((px - x + dx * (1 - k)) ** 2 + (py - y + dy * (1 - k)) ** 2) / (r * S) ** 2))
      }
      for (const it of items) if (it.mode === "hung" && it !== held) it.dv += dx * 0.95 * near2(it.slot.x, it.slot.y, 120)
      P.leaves.forEach((l, n) => {
        if (n === sheetHeld) return
        const f = near2(l.x + air[n].x, l.y + air[n].y, 110)
        air[n].vx += dx * 2.4 * f
        air[n].vy += dy * 2.4 * f - Math.abs(dx) * 0.5 * f
      })
    },
    trade: (a, b) => {
      const one = items.find((o) => o.pic === a)
      const two = items.find((o) => o.pic === b)
      if (!one || !two || one.mode !== "hung" || two.mode !== "hung") return
      touched = true
      toss(one)
      toss(two)
      swap(one, two)
      one.spin = -two.spin
    },
    stop: () => {
      cancelAnimationFrame(raf)
      watch.disconnect()
      canvas.removeEventListener("webglcontextlost", onLost)
      for (const t of [white, ...Object.values(arts), ...pics]) gl.deleteTexture(t.t)
      for (const s of [sky, page, frame, sprite]) gl.deleteProgram(s.p)
      gl.deleteBuffer(buffer)
      gl.deleteVertexArray(vao)
      // a lost context can never be used again, so only drop it once the canvas has left the page
      setTimeout(() => canvas.isConnected || gl.getExtension("WEBGL_lose_context")?.loseContext(), 100)
    },
  }
}

// ------------------------------------------------------------ still scene

const MASK: Record<Kind, React.CSSProperties> = {
  plain: {},
  block: {},
  oval: { clipPath: "ellipse(50% 50% at 50% 50%)" },
  diamond: { clipPath: "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)" },
  arch: {},
}
const ART_IMG: React.CSSProperties = { position: "absolute", maxWidth: "none", display: "block" }

function StillFrame({ slot, picture, open, dry }: { slot: Slot; picture: FramedPicture; open?: Rect; dry?: boolean }) {
  const r = open || slot
  const k = r.w / slot.w
  const f = FRAMES[slot.kind]
  const [l, t, rr, b] = opening(slot.kind, r.w, r.h)
  const edge = (Math.min(r.w, r.h) / f.w) * f.cut
  const inner = { w: (rr - l) * r.w, h: (b - t) * r.h }
  return (
    <div style={{ position: "absolute", left: r.x - r.w / 2, top: r.y - r.h / 2, width: r.w, height: r.h }}>
      {(dry ? [] : strands(slot)).map((d) => (
        <span key={d.art} style={{ position: "absolute", overflow: "hidden", left: r.w / 2 + (d.x - d.w / 2) * k, top: r.h / 2 + d.y * k, width: d.w * k, height: d.h * k }}>
          <img src={ART[d.art]} alt="" style={{ ...ART_IMG, left: 0, bottom: 0, width: "100%", height: 100 / (1 - HID) + "%" }} />
        </span>
      ))}
      <img
        src={picture.image}
        alt=""
        style={{
          ...ART_IMG, left: l * r.w, top: t * r.h, width: inner.w, height: inner.h, objectFit: "cover", ...MASK[slot.kind],
          ...(slot.kind === "arch" ? { borderRadius: inner.w / 2 + "px " + inner.w / 2 + "px 0 0" } : {}),
        }}
      />
      {/* longhands: a changed `border` shorthand would wipe the border image on resize */}
      {f.cut ? (
        <span style={{ position: "absolute", inset: 0, boxSizing: "border-box", borderStyle: "solid", borderColor: "transparent", borderWidth: edge, borderImage: 'url("' + ART[slot.kind] + '") ' + f.cut + " stretch" }} />
      ) : (
        <img src={ART[slot.kind]} alt="" style={{ ...ART_IMG, left: 0, top: 0, width: "100%", height: "100%" }} />
      )}
    </div>
  )
}

// --------------------------------------------------------------- component

const CSS = [
  ".ffg-root{position:relative;isolation:isolate;overflow:hidden;overflow:clip;width:100%;background:#05030d;color:#ffdce6;font-family:Gloock,'Times New Roman',serif;font-weight:400;-webkit-font-smoothing:antialiased}",
  // sideways grabs the scene, up and down still scrolls the page
  ".ffg-root{touch-action:pan-y;user-select:none;-webkit-user-select:none}",
  ".ffg-still .ffg-frame{cursor:pointer}",
  ".ffg-layer{position:absolute;inset:0;width:100%;height:100%;display:block;max-width:none}",
  ".ffg-sky{object-fit:cover;max-width:none;filter:brightness(1.45);transform:scale(1.064)}",
  ".ffg-frame{position:absolute;padding:0;border:0;background:none;cursor:inherit;touch-action:pan-y;border-radius:3px;-webkit-tap-highlight-color:transparent}",
  ".ffg-frame:focus-visible,.ffg-act:focus-visible{outline:2px solid #ffdce6;outline-offset:6px}",
  ".ffg-words{position:absolute;margin:0;pointer-events:none;transition:opacity .4s ease,transform .7s cubic-bezier(.2,.7,.2,1)}",
  ".ffg-words h2{margin:0;font:inherit;letter-spacing:-.012em;line-height:1.02;text-wrap:balance}",
  ".ffg-words h2 span{display:block}",
  ".ffg-words p{margin:0;line-height:1.4;color:#d9aac6}",
  ".ffg-off{opacity:0;transform:translateY(-10px);visibility:hidden;transition:opacity .3s ease,transform .3s ease,visibility 0s .3s}",
  ".ffg-name{transition:opacity .25s ease}",
  ".ffg-swap{opacity:0}",
  "@keyframes ffg-ring{from{outline-color:transparent}}",
  ".ffg-home:focus-visible{animation:ffg-ring .3s .85s ease both}",
  ".ffg-late{transition-delay:.42s}",
  ".ffg-acts{display:flex;pointer-events:auto}",
  ".ffg-act{appearance:none;border:0;background:none;color:#ffdce6;font:inherit;padding:12px 0;min-height:44px;cursor:pointer;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.3em;border-radius:2px}",
  ".ffg-act:hover{text-decoration-thickness:2px}",
  "@media (prefers-reduced-motion:reduce){.ffg-words,.ffg-off,.ffg-late{transition:none}.ffg-name{transition:none}.ffg-home:focus-visible{animation:none}}",
].join("\n")

export default function FloatingFramesGallery({
  pictures = PICTURES,
  headline = HEADLINE,
  note = NOTE,
  stagger = 0.2,
  height = "100svh",
  onOpen,
  className,
}: FloatingFramesGalleryProps) {
  const root = React.useRef(null as HTMLDivElement | null)
  const canvas = React.useRef(null as HTMLCanvasElement | null)
  const live = React.useRef(null as Scene | null)
  const closer = React.useRef(null as HTMLButtonElement | null)
  const from = React.useRef(null as number | null)
  const rename = React.useRef(0)
  const [size, setSize] = React.useState(null as { w: number; h: number } | null)
  const [mode, setMode] = React.useState("load" as "load" | "live" | "still")
  const [open, setOpen] = React.useState(null as number | null)
  const [shown, setShown] = React.useState(0)
  /** Which picture hangs in each place. The scene changes it when two pictures trade places. */
  const order = React.useRef([...Array(16).keys()])
  const [places, setPlaces] = React.useState(order.current)
  const traded = () => setPlaces([...order.current])
  const press = React.useRef(null as { x: number; y: number; pic: number | null; moved: boolean } | null)
  const swallow = React.useRef(false)
  const last = React.useRef(null as { x: number; y: number } | null)
  const key = JSON.stringify(pictures.map((p) => p.image))
  const ready = !!size

  React.useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const read = () => {
      const r = { w: el.clientWidth, h: el.clientHeight }
      if (!r.w || !r.h) return
      setSize((s) => (s && s.w === r.w && s.h === r.h ? s : r))
      live.current?.resize(r.w, r.h)
    }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => {
      ro.disconnect()
      clearTimeout(rename.current)
    }
  }, [])

  React.useEffect(() => {
    const el = root.current
    if (!ready || !el) return
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)")
    let gone = false
    const stop = () => {
      live.current?.stop()
      live.current = null
    }
    const begin = async () => {
      stop()
      if (calm.matches) return setMode("still")
      setMode("load")
      const names = Object.keys(ART) as Art[]
      const urls: string[] = JSON.parse(key)
      const [art, images] = await Promise.all([Promise.all(names.map((n) => load(ART[n]))), Promise.all(urls.map(load))])
      if (gone || calm.matches || !canvas.current) return
      if (art.some((a) => !a)) return setMode("still")
      const made: Record<string, HTMLImageElement | null> = {}
      names.forEach((n, i) => (made[n] = art[i]))
      live.current = scene(canvas.current, made, images, stagger, { w: el.clientWidth, h: el.clientHeight }, order.current, () => setPlaces([...order.current]), () => setMode("still"))
      setMode(live.current ? "live" : "still")
    }
    begin()
    calm.addEventListener("change", begin)
    return () => {
      gone = true
      calm.removeEventListener("change", begin)
      stop()
    }
  }, [ready, key, stagger])

  const P = size && plan(size.w, size.h, pictures.length)

  const choose = (i: number | null) => {
    if (i !== null) {
      from.current = i
      // from one open picture to the next, the old title fades out before the new one comes in
      clearTimeout(rename.current)
      if (open === null) setShown(i)
      else rename.current = window.setTimeout(() => setShown(i), 280)
      onOpen?.(i)
    }
    setOpen(i)
    live.current?.choose(i)
  }
  /** Keyboard: the focused picture trades places with the next one its shape allows. */
  const shift = (pic: number, by: number) => {
    if (!P) return
    const n = P.slots.length
    const at = P.slots.findIndex((s) => places[s.i] === pic)
    for (let k = 1; k < n; k++) {
      const to = P.slots[(at + by * k + n * n) % n]
      if (!fits(P.slots[at], to)) continue
      const other = places[to.i]
      if (live.current) live.current.trade(pic, other)
      else {
        order.current[P.slots[at].i] = other
        order.current[to.i] = pic
        traded()
      }
      return
    }
  }

  const spot = (e: React.PointerEvent) => {
    const r = root.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const cursor = (c: string) => {
    if (root.current && root.current.style.cursor !== c) root.current.style.cursor = c
  }
  const onDown = (e: React.PointerEvent) => {
    swallow.current = false
    if (!live.current || open !== null || e.button || !e.isPrimary) return
    const at = spot(e)
    last.current = at
    const pic = live.current.hit(at.x, at.y)
    press.current = { ...at, pic, moved: false }
  }
  const onMove = (e: React.PointerEvent) => {
    const s = live.current
    if (!s || open !== null || !e.isPrimary) return
    const at = spot(e)
    const was = last.current
    last.current = at
    if (was) s.wind(at.x, at.y, at.x - was.x, at.y - was.y)
    const p = press.current
    if (p) {
      if (!p.moved && Math.hypot(at.x - p.x, at.y - p.y) > 6) {
        p.moved = true
        if (s.grab(p.x, p.y) !== null) {
          root.current!.setPointerCapture(e.pointerId)
          cursor("grabbing")
        }
      }
      if (p.moved) s.drag(at.x, at.y)
    } else if (e.pointerType === "mouse") cursor(s.hit(at.x, at.y) === null ? "" : "grab")
  }
  const onUp = (e: React.PointerEvent) => {
    const p = press.current
    press.current = null
    if (e.pointerType !== "mouse") last.current = null
    if (!p) return
    if (p.moved) {
      live.current?.drop()
      cursor("")
      swallow.current = true
    } else if (e.type === "pointerup" && p.pic !== null && p.pic >= 0) {
      cursor("")
      swallow.current = true
      choose(p.pic)
    }
  }
  const step = (by: number) => {
    if (!P || open === null) return
    const row = P.slots.map((s) => places[s.i])
    choose(row[(row.indexOf(open) + by + row.length) % row.length])
  }
  const isOpen = open !== null
  React.useEffect(() => {
    if (isOpen) closer.current?.focus({ preventScroll: true })
    else if (from.current !== null) {
      const home = root.current?.querySelector('[data-frame="' + from.current + '"]') as HTMLElement | null
      // the focus ring waits for the frame to get back
      home?.classList.add("ffg-home")
      home?.focus({ preventScroll: true })
      from.current = null
    }
  }, [isOpen])

  const now = pictures[shown]
  const slot = P?.slots.find((s) => places[s.i] === open)
  const wide = P && !P.tall
  const under = P && size && P.tall && P.slots[0] ? openRect(P.slots[0], size.w, size.h) : null

  return (
    <section
      ref={root}
      className={"ffg-root" + (mode === "still" ? " ffg-still" : "") + (className ? " " + className : "")}
      style={{ height }}
      aria-label={headline.join(" ")}
      onKeyDown={(e) => {
        if (!isOpen) return
        if (e.key === "Escape") choose(null)
        else if (e.key === "ArrowRight") step(1)
        else if (e.key === "ArrowLeft") step(-1)
      }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={() => (last.current = null)}
      onDragStart={(e) => e.preventDefault()}
      onClickCapture={(e) => {
        // the pointer already did its work: a drag is not a click
        if (swallow.current) e.stopPropagation()
        swallow.current = false
      }}
      onClick={(e) => {
        if (isOpen && !(e.target as HTMLElement).closest("button")) choose(null)
      }}
    >
      <link rel="stylesheet" href={FONT} />
      <style>{CSS}</style>
      <img className="ffg-layer ffg-sky" src={ART.night} alt="" style={{ maxWidth: "none" }} />

      {P && size && mode !== "live" && (
        <div className="ffg-layer" aria-hidden="true">
          <img src={ART.box} alt="" style={{ ...ART_IMG, left: P.box.x, top: P.box.y, width: P.box.w, height: P.box.h }} />
          {P.slots
            .filter((s) => mode === "still" || !s.i)
            .map((s) => (
              <i key={s.i} style={{ position: "absolute", left: s.x, top: P.from(s.x), width: 1, height: Math.max(0, s.y - s.h * 0.48 - P.from(s.x)), background: "#6d5c9c" }} />
            ))}
          {mode === "still" &&
            P.leaves.map((l, n) => (
              <img
                key={n}
                src={ART[l.art]}
                alt=""
                style={{
                  ...ART_IMG, left: l.x - l.w / 2, top: l.y - l.h / 2, width: l.w, height: l.h, objectFit: "cover",
                  transform: "perspective(700px) rotate(" + l.roll + "rad) rotateY(" + l.yaw + "rad) rotateX(" + l.pitch + "rad)",
                }}
              />
            ))}
          {P.slots.map((s) => pictures[places[s.i]] && (mode === "still" || !s.i) && <StillFrame key={s.i} slot={s} picture={pictures[places[s.i]]} />)}
          {mode === "still" && slot && (
            <div className="ffg-layer" style={{ background: P.tall ? "rgba(5,3,13,.92)" : "rgba(5,3,13,.82)" }}>
              <StillFrame slot={slot} picture={pictures[places[slot.i]]} open={openRect(slot, size.w, size.h)} dry={P.tall} />
            </div>
          )}
        </div>
      )}
      <canvas ref={canvas} className="ffg-layer" aria-hidden="true" style={{ visibility: mode === "live" ? "visible" : "hidden" }} />

      {P && size && (
        <>
          <div className={"ffg-words" + (isOpen ? " ffg-off" : " ffg-late")} style={{ left: P.text.x, top: P.text.y }}>
            <h2 style={{ fontSize: P.text.size }}>
              {headline.map((line) => (
                <span key={line} style={{ whiteSpace: "nowrap" }}>{line} </span>
              ))}
            </h2>
            <p style={{ fontSize: P.text.note, marginTop: P.text.size * 0.24, maxWidth: P.text.note * 14.5 }}>{mode === "still" && note === NOTE ? CALM_NOTE : note}</p>
          </div>

          {P.slots.map((s) => {
            const pic = places[s.i]
            return (
              <button
                key={pic}
                type="button"
                data-frame={pic}
                className="ffg-frame"
                aria-label={"Open " + pictures[pic].title + ": " + pictures[pic].alt + ". Arrow keys move it along the wall."}
                style={{ left: s.x - s.w / 2, top: s.y - s.h / 2, width: s.w, height: s.h, visibility: isOpen ? "hidden" : "visible" }}
                onClick={(e) => {
                  e.stopPropagation()
                  choose(pic)
                }}
                onKeyDown={(e) => {
                  const by = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0
                  if (!by || isOpen) return
                  e.preventDefault()
                  shift(pic, by)
                }}
                onBlur={(e) => e.currentTarget.classList.remove("ffg-home")}
              />
            )
          })}

          <div
            role="dialog"
            aria-label={pictures[open ?? shown]?.title}
            className={"ffg-words" + (isOpen ? " ffg-late" : " ffg-off")}
            style={wide ? { left: P.text.x, top: P.text.y, width: size.w * 0.36 } : { left: P.text.x, right: P.text.x, top: under ? under.y + under.h / 2 + 14 : 0 }}
          >
            <div className={"ffg-name" + (isOpen && shown !== open ? " ffg-swap" : "")}>
              <h2 style={{ fontSize: P.text.size * (wide ? 1 : 0.8) }}><span>{now?.title}</span></h2>
              {now?.note && <p style={{ fontSize: P.text.note, marginTop: P.text.size * 0.2 }}>{now.note}</p>}
            </div>
            <div className="ffg-acts" style={{ fontSize: Math.max(16, P.text.note), gap: 28, marginTop: P.text.size * 0.16 }}>
              <button type="button" className="ffg-act" onClick={() => step(1)}>
                Next
              </button>
              <button ref={closer} type="button" className="ffg-act" onClick={() => choose(null)}>
                Close
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
