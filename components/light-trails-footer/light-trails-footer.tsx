"use client"

import * as React from "react"

/**
 * Light Trails Footer: a black footer where a short bright name pours light.
 * Every letter sends its own trail down and across the page, and the trail
 * lands on one link. Hover, focus or touch a link and a surge runs down from
 * its letter; the mail line sets off all of them at once.
 *
 * One WebGL quad, no npm dependencies beyond React. Without WebGL the same
 * light is painted once on a 2D canvas.
 */

// #region light
// Pure layout and timing maths, lifted out and run by the test.

/** How far a trail has spread at `t` (0 = foot of the letters, 1 = the ledge). */
export const spread = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(t, 2.4))

/** Frame-rate independent ease towards a target. */
export const ease = (from: number, to: number, dt: number, tau: number): number =>
  to + (from - to) * Math.exp(-Math.min(0.1, Math.max(0, dt)) / tau)

/**
 * The borders between the shares of the word (px), one share per link. With
 * enough letters a border sits in the gap between two of them. A shorter word is
 * cut so that every link gets the same amount of light.
 */
export const cuts = (ink: number[][], links: number, light: ArrayLike<number>, at: (i: number) => number): number[] => {
  const n = ink.length
  const out: number[] = []
  if (n >= links) {
    for (let j = 1; j < links; j++) {
      const a = Math.floor((j * n) / links)
      out.push((ink[a - 1][1] + ink[a][0]) / 2)
    }
    return out
  }
  let all = 0
  for (let i = 0; i < light.length; i++) all += light[i]
  let sum = 0
  for (let i = 0; i < light.length; i++) {
    sum += light[i]
    while (out.length < links - 1 && all > 0 && sum >= (all * (out.length + 1)) / links) out.push(at(i))
  }
  return out
}

/** Left and right edge of the ink that touches the baseline, for each share: [l, r, l, r, ...]. */
export const feet = (light: ArrayLike<number>, at: (i: number) => number, bounds: number[]): number[] => {
  const out: number[] = []
  for (let j = 0; j < bounds.length - 1; j++) {
    const a = bounds[j]
    const b = bounds[j + 1]
    let l = NaN
    let r = NaN
    for (let i = 0; i < light.length; i++) {
      const x = at(i)
      if (light[i] < 0.3 || x < a || x > b) continue
      if (l !== l) l = x
      r = x
    }
    if (l !== l || r - l < 1) {
      l = a + (b - a) * 0.3
      r = a + (b - a) * 0.7
    }
    // the unspread map needs every step to go forward
    const from = out.length ? Math.max(l, out[out.length - 1] + 0.5) : l
    out.push(from, Math.max(r, from + 0.5))
  }
  return out
}

/** Which link a letter feeds. */
export const linkOf = (letter: number, letters: number, links: number): number => {
  if (letters < links) return Math.min(links - 1, Math.floor(((letter + 0.5) * links) / letters))
  for (let j = 0; j < links; j++) if (letter < Math.floor(((j + 1) * letters) / links)) return j
  return links - 1
}

/**
 * Where each trail lands: [left, right, left, right, ...] in px, as wide as its
 * link's column less a gap. A column that stacks several links splits its width
 * between them, so the trails still arrive in letter order.
 */
export const lanes = (boxes: number[][], gap: number): number[] => {
  const out: number[] = []
  for (const b of boxes) {
    const mates = boxes.filter((o) => Math.abs(o[0] - b[0]) < 2)
    const w = b[1] / mates.length
    const l = b[0] + w * mates.indexOf(b)
    out.push(l + gap / 2, l + w - gap / 2)
  }
  return out
}

/** The link whose trail is under a point: x px, t from 0 (letters) to 1 (ledge); -1 beside the light. */
export const trailAt = (x: number, t: number, src: number[], dst: number[], cut: number[]): number => {
  const f = spread(t)
  const end = src.length - 1
  if (x < src[0] + (dst[0] - src[0]) * f - 12 || x > src[end] + (dst[end] - src[end]) * f + 12) return -1
  const at = unspread(x, f, src, dst)
  let j = 0
  while (j < cut.length && at > cut[j]) j++
  return j
}

/** Undo the spread: the source position (px along the word) of a point on screen. */
export const unspread = (x: number, f: number, src: number[], dst: number[]): number => {
  const n = src.length
  if (n < 2) return x - (n ? (dst[0] - src[0]) * f : 0)
  const at = (j: number) => src[j] + (dst[j] - src[j]) * f
  let j = 0
  while (j < n - 2 && x > at(j + 1)) j++
  return src[j] + ((x - at(j)) * (src[j + 1] - src[j])) / Math.max(0.001, at(j + 1) - at(j))
}
// #endregion

export interface LightTrailsLink {
  label: string
  /** One short line under the label. */
  note?: string
  href: string
}

export interface LightTrailsFooterProps {
  /** The bright name. Short lowercase words look best; one letter per link is ideal. */
  word?: string
  /** Two to eight links. Each one gets its own trail of light. */
  links?: LightTrailsLink[]
  /** The line above the name. It is a mail link. */
  invite?: string
  email?: string
  copyright?: string
  /** Minimum height. Number = px, or any definite CSS length. */
  height?: number | string
  className?: string
}

const LINKS: LightTrailsLink[] = [
  { label: "Work", note: "Case studies", href: "https://kedhar.pages.dev/" },
  { label: "About", note: "Who I am", href: "https://kedhar.pages.dev/about" },
  { label: "Resume", note: "Experience", href: "https://kedhar.pages.dev/resume" },
  { label: "Components", note: "Free on 21st", href: "https://21st.dev/@kedhareswer" },
  { label: "GitHub", note: "Source code", href: "https://github.com/Kedhareswer" },
  { label: "LinkedIn", note: "Say hello", href: "https://www.linkedin.com/in/kedhareswernaidu/" },
]

const FACE = "Figtree"
const FONT_URL = "https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;900&display=block"
const STACK = "'Figtree',ui-sans-serif,system-ui,'Helvetica Neue',Arial,sans-serif"

const CSS =
  ".ltf-root{position:relative;isolation:isolate;display:flex;flex-direction:column;width:100%;overflow:hidden;container-type:inline-size;background:#020105;color:#fff;font-family:" +
  STACK +
  ";-webkit-font-smoothing:antialiased}" +
  ".ltf-root,.ltf-root :where(*,*::before,*::after){box-sizing:border-box}" +
  ".ltf-root :where(p,ul,li,a){margin:0;padding:0;list-style:none;color:inherit;text-decoration:none}" +
  ".ltf-light{position:absolute;inset:0;z-index:-1;display:block;width:100%;height:100%;max-width:none;pointer-events:none}" +
  ".ltf-root::before{content:'';flex:.22 1 0}" +
  ".ltf-top{display:flex;flex-direction:column;align-items:center;padding:clamp(48px,5cqw,80px) clamp(20px,4cqw,64px) 0}" +
  ".ltf-mail{position:relative;font-size:clamp(20px,2.1cqw,32px);font-weight:500;line-height:1.25;letter-spacing:-.02em;text-align:center;padding:6px 2px}" +
  ".ltf-mail::after,.ltf-label::after{content:'';position:absolute;left:0;right:0;height:2px;background:#ff5d8f;transform-origin:50% 50%;transition:transform .55s cubic-bezier(.22,1,.36,1)}" +
  ".ltf-mail::after{bottom:2px}" +
  ".ltf-word{display:flex;align-items:baseline;margin-top:clamp(12px,1.8cqw,32px);font-size:clamp(68px,15.5cqw,290px);font-weight:900;line-height:1;letter-spacing:-.045em;font-kerning:none;font-variant-ligatures:none;white-space:nowrap;user-select:none;-webkit-user-select:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}" +
  ".ltf-word span{display:block;color:transparent}" +
  ".ltf-word i{display:block;width:0;height:0}" +
  ".ltf-root[data-light='flat'] .ltf-word span{color:#fff}" +
  ".ltf-fan{flex:1 1 0;min-height:clamp(180px,21cqw,380px)}" +
  ".ltf-base{padding:clamp(34px,3cqw,46px) clamp(20px,4cqw,64px) clamp(20px,2cqw,30px)}" +
  ".ltf-links{display:grid;grid-template-columns:repeat(var(--ltf-n),minmax(0,1fr))}" +
  ".ltf-link{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:8px 4px;text-align:center;border-radius:10px;-webkit-tap-highlight-color:transparent}" +
  ".ltf-label{position:relative;font-size:clamp(16px,1.35cqw,20px);font-weight:600;line-height:1.3;letter-spacing:-.01em;white-space:nowrap}" +
  ".ltf-label::after{bottom:-2px;transform:scaleX(0)}" +
  ".ltf-note{font-size:14px;line-height:1.35;color:#b3adc0;text-wrap:balance;transition:color .4s ease}" +
  ".ltf-legal{display:flex;justify-content:center;gap:28px;margin-top:clamp(20px,2.4cqw,36px);font-size:14px;line-height:1.35;color:#a59fb3}" +
  ".ltf-legal a{margin:-8px;padding:8px;border-radius:8px;transition:color .3s ease}" +
  ".ltf-link[data-on='1'] .ltf-label::after{transform:scaleX(1)}" +
  ".ltf-link[data-on='1'] .ltf-note{color:#fff}" +
  ".ltf-root a:focus-visible{outline:2px solid #ff5d8f;outline-offset:4px}" +
  "@media (hover:hover){.ltf-legal a:hover{color:#fff}.ltf-mail:hover::after{transform:scaleY(2)}}" +
  ".ltf-mail:active,.ltf-link:active .ltf-label,.ltf-legal a:active{color:#ff5d8f}" +
  ".ltf-up{opacity:0;translate:0 14px;transition:opacity .9s ease,translate 1.1s cubic-bezier(.22,1,.36,1)}" +
  ".ltf-root[data-lit='1'] .ltf-up{opacity:1;translate:0 0;transition-delay:var(--ltf-d,0s)}" +
  "@container (max-width:639px){.ltf-mail{font-size:24px}.ltf-word{font-size:21.5cqw}.ltf-links{grid-template-columns:repeat(var(--ltf-m),minmax(0,1fr));grid-template-rows:repeat(2,auto);grid-auto-flow:column;row-gap:14px}.ltf-label{font-size:17px}.ltf-link{padding:8px 2px}.ltf-legal{gap:24px}}" +
  "@container (max-width:639px){.ltf-legal{flex-direction:column;align-items:center;gap:12px}.ltf-legal p{order:3}}" +
  "@container (max-width:359px){.ltf-mail{font-size:21px}.ltf-note{display:none}.ltf-label{font-size:16px}}" +
  "@media (prefers-reduced-motion:reduce){.ltf-up,.ltf-mail::after,.ltf-label::after,.ltf-note{transition:none}}"

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"

const FRAG = [
  "precision highp float;",
  "uniform vec2 uRes;uniform float uDpr,uTime,uN,uClock;",
  "uniform vec4 uWord;", // ink left, ink right, baseline, x-height (px)
  "uniform vec4 uBox;", // the word texture's box (px)
  "uniform float uEdge;",
  "uniform float uSrc[16];uniform float uDst[16];uniform float uCut[8];uniform float uLinks;",
  "uniform sampler2D uInk,uGlow,uTrail,uPast;",
  "float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}",
  "float noise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}",
  // colour across the word: the bright core of a trail and its soft edge
  "vec3 core(float h){vec3 a=vec3(1.,.30,.20),b=vec3(1.,.13,.36),c=vec3(.78,.14,.92),d=vec3(.52,.24,1.);return h<.36?mix(a,b,h/.36):h<.7?mix(b,c,(h-.36)/.34):mix(c,d,(h-.7)/.3);}",
  "vec3 rim(float h){vec3 a=vec3(.66,.0,.34),b=vec3(.42,.0,.66),c=vec3(.27,.05,.98);return h<.45?mix(a,b,h/.45):mix(b,c,min(1.,(h-.45)/.4));}",
  "vec2 past(float sc,float d){return texture2D(uPast,vec2((sc+.5)/8.,(uClock-d*30.+.5)/64.)).xy;}",
  "void main(){",
  " vec2 q=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr;",
  " float ww=uWord.y-uWord.x,xh=uWord.w,base=uWord.z;",
  // below the ledge the picture is mirrored, like a wet floor, and gets softer with depth
  " float below=max(0.,q.y-uEdge);",
  " float t=(q.y-below*2.4-base)/(uEdge-base),tt=clamp(t,0.,1.);",
  " float f=pow(tt,2.4);",
  // undo the spread
  " float sx=q.x,sc=0.,sw=0.;",
  " for(int i=0;i<15;i++){if(float(i)>uN-1.5)break;",
  "  float a=mix(uSrc[i],uDst[i],f),b=mix(uSrc[i+1],uDst[i+1],f);",
  "  if(i==0||q.x>a)sx=uSrc[i]+(q.x-a)/max(b-a,.001)*(uSrc[i+1]-uSrc[i]);",
  " }",
  // which share of the word this is: crisp for the trails, soft for the halo
  " for(int i=0;i<7;i++){if(float(i)>uLinks-1.5)break;",
  "  float s=ww*(.004+.004*tt);sc+=smoothstep(uCut[i]-s,uCut[i]+s,sx);sw+=smoothstep(uCut[i]-ww*.08,uCut[i]+ww*.08,sx);",
  " }",
  " float u=(sx-uWord.x)/ww;",
  " float hue=clamp(u+(noise(vec2(u*9.,3.))-.5)*.34,0.,1.);",
  // light sets off at the top of the letters and gathers speed: one movement through letter
  // and trail, with no step where one becomes the other
  " float cap=base-xh*1.45,way=clamp((q.y-below*2.4-cap)/(uEdge-cap),0.,1.);way*=way;",
  " float on=past(sc,1.35*way).x;",
  " float sg=past(sc,.7*way).y*2.-1.;",
  " float gain=on*(1.+(sg>0.?sg*1.05:sg*.64));",
  " float low=on*(1.+(sg>0.?sg*.25:sg*.34));", // delayed like the trail, so nothing shows ahead of the pour
  " float row=min(.9,.05+.75*pow(tt,.8)+below*.004);",
  " float e=texture2D(uTrail,vec2((u+.5)*.5,row)).x;",
  // the letters' own row of ink on the baseline: the light starts as exactly that shape
  " float foot=texture2D(uInk,vec2((sx-uBox.x)/uBox.z,(base-uBox.y-.5/uDpr)/uBox.w)).a;",
  " e=mix(foot,e,smoothstep(0.,.25,tt));",
  " float wide=texture2D(uTrail,vec2((u+.5)*.5,.985)).x;",
  // long-exposure filaments sliding down each trail
  " float fil=noise(vec2(u*95.,tt*2.2-uTime*.42))*.6+noise(vec2(u*38.,tt*1.3-uTime*.27+7.))*.4;",
  " e*=mix(1.,mix(.26,.5,tt)+mix(1.05,.72,tt)*smoothstep(.12,.86,fil),smoothstep(0.,.3,tt));",
  // brighter lengths of light running down single filaments, like headlights in a long exposure
  " float run=smoothstep(.70,.96,noise(vec2(u*70.,pow(tt,.75)*2.1-uTime*.62)))*smoothstep(.02,.2,tt);",
  " run*=exp(-below/14.)*(1.+min(0.,sg)*.9);", // not under the links, and not on a dimmed trail
  " e*=1.+.85*run;",
  " float start=smoothstep(0.,.05,tt)*(below>0.?smoothstep(0.,.25,t):1.);",
  " vec3 cc=core(hue),rc=rim(hue);",
  " vec3 col=rc*pow(e,.9)*.95+mix(cc,vec3(1.,.62,.58),.22*pow(e,3.)*(1.-u*.6))*pow(e,2.4)*2.1;",
  " col+=rc*wide*(.06*smoothstep(0.,.3,tt)+.46*tt*tt);",
  " col*=start*gain*mix(on,1.,smoothstep(0.,.3,tt))*(1.-.18*tt);",
  // the ledge: a lit lip, then the reflection fades out under the links
  " if(q.y>uEdge){col*=.50*exp(-below/21.)+.045*exp(-below/60.);}",
  " else col+=(cc*.9+.1)*pow(e,1.4)*gain*.5*smoothstep(2.2,.2,uEdge-q.y);",
  // the letters
  " vec2 w=(q-uBox.xy)/uBox.zw;",
  " float inb=step(0.,w.x)*step(w.x,1.)*step(0.,w.y)*step(w.y,1.);",
  " vec4 it=texture2D(uInk,(floor((q-uBox.xy)*uDpr)+.5)/floor(uBox.zw*uDpr+.5));", // pixel for pixel
  " float ink=it.a*inb;",
  // by letter, not by column: neighbours overlap
  " float nx=past(it.r*7.96875,1.35*way).x,ny=past(it.r*7.96875,.7*way).y*2.-1.;",
  " float lit=nx*(1.+ny*(ny>0.?.25:.34));",
  " float ax=past(sw,1.35*way).x,ay=past(sw,.7*way).y*2.-1.;",
  " float haze=ax*(1.+ay*(ay>0.?.25:.42));",
  " vec4 g=texture2D(uGlow,w)*inb;",
  " vec3 gc=mix(vec3(.80,.10,.52),vec3(.44,.13,.92),smoothstep(0.,.75,u));",
  " col+=gc*(g.x*.62+g.y*.62+g.z*.34)*haze;",
  // keep the hue when it gets bright; only the hottest part goes white
  " float m=max(col.r,max(col.g,col.b))+.0001;",
  " vec3 tone=col*(1.-exp(-m*1.25))/m;",
  " col=mix(tone,vec3(1.),.94*smoothstep(1.3,3.2,m)*(.10+.5*exp(-tt*6.5)));",
  // letter and light are one shape in one colour: below the baseline it carries on,
  // and each strand lets go of it at its own height, passing through its own colour
  " float str=noise(vec2(u*30.,uTime*.16))*.6+noise(vec2(u*83.,uTime*.22+5.))*.4;",
  " float hold=xh*(.10+.34*noise(vec2(u*46.,uTime*.13+9.)));",
  " float len=(xh*.5+(uEdge-base)*.15)*(.25+1.6*str*str)*(1.+.5*max(0.,sg));",
  " float keep=q.y<base||q.y>uEdge?0.:exp(-pow(max(0.,q.y-base-hold)/len,1.6))*(1.-smoothstep(.3,.65,tt));",
  " vec3 soft=mix(cc,vec3(1.),.46);",
  " vec3 pour=mix(soft,vec3(1.),smoothstep(.62,1.,low))*low;",
  " col=mix(col,mix(max(col,cc*low),pour,keep),foot*smoothstep(0.,.7,keep)*smoothstep(0.,.15,on));",
  " col=mix(col,mix(soft,vec3(1.),smoothstep(.62,1.,lit))*lit,ink*smoothstep(0.,.15,nx));",
  " col+=vec3(.008,.004,.02);",
  " col+=(hash(gl_FragCoord.xy+fract(uTime)*61.)-.5)/200.;",
  " gl_FragColor=vec4(col,1.);",
  "}",
].join("\n")

const TW = 2048
const TR = 32
/** How far above the baseline a stroke may end and still pour, in x-heights. */
const DEEP = 0.22

/** Blur a row of numbers three times with a box, which is close to a Gaussian. */
function soften(row: Float32Array, sigma: number): Float32Array {
  const r = Math.max(0, Math.round(sigma))
  let a = row
  if (!r) return a
  for (let pass = 0; pass < 3; pass++) {
    const b = new Float32Array(a.length)
    let sum = 0
    for (let i = -r; i <= r; i++) sum += a[Math.min(a.length - 1, Math.max(0, i))]
    for (let i = 0; i < a.length; i++) {
      b[i] = sum / (2 * r + 1)
      sum += a[Math.min(a.length - 1, i + r + 1)] - a[Math.max(0, i - r)]
    }
    a = b
  }
  return a
}

interface Scene {
  w: number
  h: number
  dpr: number
  word: number[]
  box: number[]
  edge: number
  src: number[]
  cut: number[]
  dst: number[]
  ink: HTMLCanvasElement
  foot: Uint8Array
  glow: Uint8Array
  gw: number
  gh: number
  trail: Uint8Array
}

/**
 * Make every stroke that ends near the baseline run straight down to it, so the
 * letter and its light are one shape, with the corners into that run rounded off.
 * Red carries the letter's share of the word (32 per link).
 */
function runOn(c: CanvasRenderingContext2D, y0: number, y1: number, round: number) {
  const w = c.canvas.width
  const top = y0 - round
  const img = c.getImageData(0, top, w, y1 - top)
  const d = img.data
  const a = (x: number, y: number) => d[((y - top) * w + x) * 4 + 3]
  const inked = (x: number, y: number) => a(x, y) > 127
  // where the edge between columns i-1 and i really is, from their coverage
  const edge = (i: number, y: number) => i - 0.5 + (127.5 - a(i - 1, y)) / (a(i, y) - a(i - 1, y))
  /** The edges of the ink in one row: [column, side], side 1 when the ink is on the left. */
  const edges = (y: number) => {
    const out: number[][] = []
    for (let x = 1; x < w; x++) if (inked(x - 1, y) !== inked(x, y)) out.push([x, inked(x - 1, y) ? 1 : -1])
    return out
  }
  /** Follow an edge upwards: its place in every row, from `from` up. */
  const follow = (x: number, side: number, from: number, rows: number) => {
    const path = [edge(x, from)]
    for (let y = from - 1, i = x; y >= Math.max(top, from - rows); y--) {
      let k = i
      while (k > 1 && k < w - 1 && Math.abs(k - i) < 7 && inked(k, y) === inked(k - 1, y)) k += (inked(k, y) ? 1 : -1) * side
      if (inked(k, y) === inked(k - 1, y) || inked(k - 1, y) !== side > 0) break
      path.push(edge(k, y))
      i = k
    }
    return path
  }

  // a curve that turns into the straight run: fill the hollow of the corner
  const fills = edges(y0).map(([x, side]) => ({ side, path: follow(x, side, y0, round) }))
  for (let x = 0; x < w; x++) {
    let most = 0
    let share = 0
    for (let y = y0; y < y1; y++) {
      const o = ((y - top) * w + x) * 4
      if (d[o + 3] >= most) {
        most = d[o + 3]
        share = d[o]
      }
      d[o] = share
      d[o + 1] = d[o + 2] = 255
      d[o + 3] = most
    }
  }
  // a slanted leg that turns down on the baseline: take the point of the corner off
  const soft = Math.round(round * 0.45)
  const trims = edges(y1 - 1).map(([x, side]) => ({ side, path: follow(x, side, y1 - 1, soft * 2) }))
  // drawn apart and merged by the higher coverage, so no edge pixel is painted twice
  const patch = document.createElement("canvas")
  patch.width = w
  patch.height = y1 - top
  const q = patch.getContext("2d", { willReadFrequently: true })
  if (q) {
    q.translate(0, -top)
    for (const { side, path } of fills) {
      // only as far up as the curve keeps leaning outwards
      let n = 0
      while (n < path.length - 1 && (path[n + 1] - path[n]) * side > -0.05) n++
      const x = path[0]
      const m = Math.max(0, n - 4)
      if (n < 4 || (path[n] - x) * side < 0.3) continue
      // meet the curve along its own direction there
      const lean = ((path[n] - path[m]) / (n - m)) * side
      const reach = lean > 0 ? Math.min(n * 0.7, ((path[n] - x) * side) / lean) : n * 0.7
      const y = y0 + 0.5
      q.beginPath()
      q.moveTo(path[n], y - n)
      q.bezierCurveTo(path[n] - Math.max(0, lean) * side * reach, y - n + reach, x, y, x, y + n)
      q.lineTo(x - side * 3, y + n)
      q.lineTo(x - side * 3, y)
      for (let k = 0; k <= n; k++) q.lineTo(path[k] - side * 3, y - k)
      q.fill()
      // the patch belongs to the letter it grows from
      const from = d[((y0 - top) * w + Math.round(x - side * 4)) * 4]
      const f = q.getImageData(0, 0, w, y1 - top).data
      for (let o = 3; o < f.length; o += 4)
        if (f[o] > d[o]) {
          d[o - 3] = from
          d[o] = f[o]
        }
      q.clearRect(0, top, w, y1 - top)
    }
  }
  c.putImageData(img, 0, top)
  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.globalCompositeOperation = "destination-out"
  for (const { side, path } of trims) {
    if (path.length < soft * 2 + 1 || (path[0] - path[soft * 2]) * side < 2) continue
    const x = path[soft]
    c.beginPath()
    c.moveTo(path[soft * 2], y1 - soft * 2)
    c.quadraticCurveTo(x, y1 - soft, x, y1)
    c.lineTo(path[0] + side * 2, y1)
    for (let k = 0; k <= soft * 2; k++) c.lineTo(path[k] + side * 2, y1 - k)
    c.fill()
  }
  c.restore()
}

/** Read the laid-out DOM and bake everything the light needs from the word. */
function bake(root: HTMLElement, links: number): Scene | null {
  const rr = root.getBoundingClientRect()
  const spans = Array.from(root.querySelectorAll(".ltf-word span")) as HTMLElement[]
  const mark = root.querySelector(".ltf-word i")
  const ledge = root.querySelector(".ltf-base")
  const items = Array.from(root.querySelectorAll(".ltf-links > li")) as HTMLElement[]
  if (!spans.length || !mark || !ledge || rr.width < 40) return null
  const w = root.clientWidth
  const h = root.clientHeight
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const cs = getComputedStyle(spans[0])
  const size = parseFloat(cs.fontSize)
  const base = Math.round((mark.getBoundingClientRect().bottom - rr.top) * dpr) / dpr

  const ink = document.createElement("canvas")
  const c = ink.getContext("2d", { willReadFrequently: true })
  if (!c) return null
  const font = cs.fontWeight + " " + size + "px " + cs.fontFamily
  c.font = font
  // centre the ink, not the text box with its side bearings
  const row = spans[0].parentElement as HTMLElement
  row.style.translate = "none"
  const lefts = spans.map((s) => s.getBoundingClientRect().left - rr.left)
  const inkOf = (i: number, right: boolean) => {
    const m = c.measureText(spans[i].textContent || "")
    return lefts[i] + (right ? m.actualBoundingBoxRight : -m.actualBoundingBoxLeft)
  }
  const shift = Math.round((w / 2 - (inkOf(0, false) + inkOf(spans.length - 1, true)) / 2) * dpr) / dpr
  row.style.translate = shift + "px 0"
  lefts.forEach((_, i) => (lefts[i] += shift))
  const edges = spans.map((s, i) => {
    const m = c.measureText(s.textContent || "")
    return [lefts[i] - m.actualBoundingBoxLeft, lefts[i] + m.actualBoundingBoxRight]
  })
  const xh = c.measureText("x").actualBoundingBoxAscent || size * 0.5
  const x0 = edges[0][0]
  const x1 = edges[edges.length - 1][1]
  const pad = size * 0.9
  // whole device pixels, so the bitmap lands on the screen one to one
  const bx = Math.floor((x0 - pad) * dpr) / dpr
  const by = Math.floor((base - size * 0.8 - pad) * dpr) / dpr
  const bw = Math.ceil((x1 + pad - bx) * dpr) / dpr
  const bh = Math.ceil((base + size * 0.25 + pad - by) * dpr) / dpr
  ink.width = Math.round(bw * dpr)
  ink.height = Math.round(bh * dpr)
  c.scale(dpr, dpr)
  c.font = font
  c.textBaseline = "alphabetic"
  const own = spans.length >= links // every letter belongs to one link
  spans.forEach((s, i) => {
    c.fillStyle = "rgb(" + (own ? linkOf(i, spans.length, links) * 32 : 0) + ",255,255)"
    c.fillText(s.textContent || "", lefts[i] - bx, base - by)
  })
  const y1 = Math.round((base - by) * dpr)
  runOn(c, Math.round(y1 - xh * DEEP * dpr), y1, Math.round(xh * 0.16 * dpr))
  const all = c.getImageData(0, 0, ink.width, ink.height)
  const px = all.data
  const foot = Uint8Array.from({ length: ink.width }, (_, x) => px[((y1 - 1) * ink.width + x) * 4 + 3])

  // how much light leaves each column: the row of ink on the baseline
  const span = x1 - x0
  const raw = new Float32Array(TW)
  for (let i = 0; i < TW; i++) {
    const cx = Math.floor((x0 + (((i + 0.5) / TW) * 2 - 0.5) * span - bx) * dpr)
    if (cx >= 0 && cx < foot.length) raw[i] = foot[cx] / 255
  }
  const at = (i: number) => x0 + (((i + 0.5) / TW) * 2 - 0.5) * span
  const borders = cuts(edges, links, raw, at)
  if (own) {
    // whole shares only; a faint edge pixel takes the share of its most solid neighbour
    const W = ink.width * 4
    for (let o = W; o < px.length - W; o += 4) {
      if (!px[o + 3]) continue
      let from = o
      if (px[o + 3] < 128) for (const k of [o - W, o + W, o - 4, o + 4]) if (px[k + 3] > px[from + 3]) from = k
      px[o] = Math.min(224, Math.round(px[from] / 32) * 32)
    }
    // the border between two links goes in the middle of the dark gap on the baseline
    for (let j = 1; j < links; j++) {
      let l = -1
      let r = -1
      for (let x = 0; x < foot.length; x++) {
        if (foot[x] < 40) continue
        const share = Math.round(px[((y1 - 1) * ink.width + x) * 4] / 32)
        if (share < j) l = x
        else if (r < 0) r = x
      }
      if (l >= 0 && r > l) borders[j - 1] = bx + (l + r + 1) / 2 / dpr
    }
  } else {
    // a short word: the shares are cut through the letters
    for (let x = 0; x < ink.width; x++) {
      const v = bx + (x + 0.5) / dpr
      let share = 0
      for (const b of borders) {
        const k = Math.min(1, Math.max(0, (v - b) / (span * 0.008) + 0.5))
        share += k * k * (3 - 2 * k)
      }
      for (let y = 0; y < ink.height; y++) px[(y * ink.width + x) * 4] = Math.round(share * 32)
    }
  }
  c.putImageData(all, 0, 0)
  const trail = new Uint8Array(TW * TR)
  for (let r = 0; r < TR; r++) {
    const v = r / (TR - 1)
    const s = soften(raw, r === TR - 1 ? TW * 0.07 : TW * (0.0002 + 0.0071 * v * v))
    for (let i = 0; i < TW; i++) trail[r * TW + i] = Math.round(Math.min(1, s[i]) * 255)
  }

  // three sizes of halo, baked small
  const gw = 160
  const gh = Math.max(8, Math.round((gw * bh) / bw))
  const flat = new Float32Array(gw * gh)
  const step = ink.width / gw
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      let s = 0
      for (let b = 0; b < 4; b++)
        for (let a = 0; a < 4; a++) {
          const ix = Math.min(ink.width - 1, Math.floor((x + (a + 0.5) / 4) * step))
          const iy = Math.min(ink.height - 1, Math.floor(((y + (b + 0.5) / 4) * ink.height) / gh))
          s += px[(iy * ink.width + ix) * 4 + 3]
        }
      flat[y * gw + x] = s / 16 / 255
    }
  const glow = new Uint8Array(gw * gh * 4)
  const unit = (xh / bw) * gw
  ;[0.06, 0.2, 0.48].forEach((k, ch) => {
    const mid = new Float32Array(gw * gh)
    for (let y = 0; y < gh; y++) mid.set(soften(flat.slice(y * gw, (y + 1) * gw), unit * k), y * gw)
    for (let x = 0; x < gw; x++) {
      const colm = new Float32Array(gh)
      for (let y = 0; y < gh; y++) colm[y] = mid[y * gw + x]
      const s = soften(colm, unit * k)
      for (let y = 0; y < gh; y++) {
        // reach zero at the box edge, so the halo never ends in a line
        const ex = Math.min(x, gw - 1 - x) / (gw * 0.12)
        const ey = Math.min(y, gh - 1 - y) / (gh * 0.12)
        const m = Math.min(1, ex) * Math.min(1, ey)
        glow[(y * gw + x) * 4 + ch] = Math.round(Math.min(1, s[y]) * m * m * (3 - 2 * m) * 255)
      }
    }
  })

  return {
    w,
    h,
    dpr,
    word: [x0, x1, base, xh],
    box: [bx, by, bw, bh],
    edge: Math.round((ledge.getBoundingClientRect().top - rr.top) * dpr) / dpr,
    src: feet(raw, at, [x0 - 1, ...borders, x1 + 1]),
    cut: borders,
    dst: lanes(items.map((li) => {
      const b = li.getBoundingClientRect()
      return [b.left - rr.left, b.width]
    }), Math.min(28, w * 0.018)),
    ink,
    foot,
    glow,
    gw,
    gh,
    trail,
  }
}

/** The same light painted once in 2D, for browsers without WebGL. */
function paintFlat(canvas: HTMLCanvasElement, s: Scene) {
  const c = canvas.getContext("2d")
  if (!c) return
  const [x0, x1, base, xh] = s.word
  const clamp = (v: number) => Math.min(1, Math.max(0, v))
  const ramp = (stops: number[][], h: number) => {
    const k = h * (stops.length - 1)
    const i = Math.min(stops.length - 2, Math.floor(k))
    return stops[i].map((v, j) => v + (stops[i + 1][j] - v) * (k - i))
  }
  const rand = (i: number) => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1
  const wave = (v: number) => {
    const i = Math.floor(v)
    const f = v - i
    return rand(i) + (rand(i + 1) - rand(i)) * f * f * (3 - 2 * f)
  }
  // colour and fine streaks for every column of the word, worked out once
  const core = new Float32Array(TW * 3)
  const rim = new Float32Array(TW * 3)
  const fine = new Float32Array(TW)
  const len = new Float32Array(TW)
  const hold = new Float32Array(TW)
  for (let i = 0; i < TW; i++) {
    const u = ((i + 0.5) / TW) * 2 - 0.5
    const h = clamp(u + (wave(u * 9 + 20) - 0.5) * 0.34)
    core.set(ramp([[1, 0.3, 0.2], [1, 0.13, 0.36], [0.78, 0.14, 0.92], [0.52, 0.24, 1]], h), i * 3)
    rim.set(ramp([[0.66, 0, 0.34], [0.42, 0, 0.66], [0.27, 0.05, 0.98]], h), i * 3)
    fine[i] = 0.4 + 0.9 * clamp((wave(u * 95 + 90) * 0.6 + wave(u * 38 + 50) * 0.4 - 0.12) / 0.7)
    len[i] = (xh * 0.5 + (s.edge - base) * 0.15) * (0.25 + 1.6 * Math.pow(wave(u * 30 + 40) * 0.6 + wave(u * 83 + 70) * 0.4, 2))
    hold[i] = xh * (0.1 + 0.34 * wave(u * 46 + 110))
  }
  const paint = (y0: number, y1: number, cut: number) => {
    const W = Math.ceil(s.w / cut)
    const H = Math.ceil((y1 - y0) / cut)
    const img = c.createImageData(W, H)
    for (let y = 0; y < H; y++) {
      const py = y0 + (y + 0.5) * cut
      const under = Math.max(0, py - s.edge)
      const t = clamp((py - under * 2.4 - base) / (s.edge - base)) // mirrored below the ledge
      const f = spread(t)
      const row = Math.min(0.9, 0.05 + 0.75 * Math.pow(t, 0.8) + under * 0.004) * (TR - 1)
      const r0 = Math.floor(row)
      const drop = under > 0 ? (0.5 * Math.exp(-under / 21) + 0.045 * Math.exp(-under / 60)) * clamp(t * 4) : 1 - 0.18 * t
      const white = 0.1 + 0.5 * Math.exp(-t * 6.5)
      const split = clamp(t / 0.3)
      for (let x = 0; x < W; x++) {
        const px = (x + 0.5) * cut
        const sx = unspread(px, f, s.src, s.dst)
        const u = (sx - x0) / (x1 - x0)
        const fx = (sx - s.box[0]) * s.dpr - 0.5
        const f0 = Math.floor(fx)
        const foot = f0 < 0 || f0 > s.foot.length - 2 ? 0 : (s.foot[f0] + (s.foot[f0 + 1] - s.foot[f0]) * (fx - f0)) / 255
        const ix = (u + 0.5) * 0.5 * TW - 0.5
        const i = Math.floor(ix)
        const mid = (row: ArrayLike<number>, o = 0, n = 1) => row[o + i * n] + (row[o + (i + 1) * n] - row[o + i * n]) * (ix - i)
        const gx = ((px - s.box[0]) / s.box[2]) * s.gw - 0.5
        const gy = ((py - s.box[1]) / s.box[3]) * s.gh - 0.5
        let halo = 0
        if (gx >= 0 && gx < s.gw - 1 && gy >= 0 && gy < s.gh - 1) {
          const g = (Math.floor(gy) * s.gw + Math.floor(gx)) * 4
          const kx = gx % 1
          const ky = gy % 1
          const at = (o: number) => s.glow[g + o + 1] * 0.62 + s.glow[g + o + 2] * 0.34
          halo = ((at(0) * (1 - kx) + at(4) * kx) * (1 - ky) + (at(s.gw * 4) * (1 - kx) + at(s.gw * 4 + 4) * kx) * ky) / 255
        }
        const o = (y * W + x) * 4
        img.data[o + 3] = 255
        const v = [0, 0, 0]
        let keep = 0
        if (i >= 0 && i < TW - 1) {
          const a = mid(s.trail, r0 * TW)
          const far = (a + (mid(s.trail, (r0 + 1) * TW) - a) * (row - r0)) / 255
          const e = (foot + (far - foot) * clamp(t * 4)) * (1 + (mid(fine) - 1) * split)
          const e2 = Math.pow(e, 2.4) * 2.1
          const start = clamp(t * 20)
          if (!under && py > base) keep = Math.exp(-Math.pow(Math.max(0, py - base - mid(hold)) / mid(len), 1.6)) * (1 - clamp((t - 0.3) / 0.35))
          for (let k = 0; k < 3; k++) v[k] = (mid(rim, k, 3) * e * 0.95 + mid(core, k, 3) * e2) * start * drop
        }
        const j = clamp(u)
        v[0] += (0.8 - 0.36 * j) * halo
        v[1] += 0.11 * halo
        v[2] += (0.52 + 0.4 * j) * halo
        // same tone curve as the shader: keep the hue, whiten only the hottest part
        const m = Math.max(v[0], v[1], v[2]) + 0.0001
        const w = clamp((m - 1.3) / 1.9)
        const lift = 0.94 * w * w * (3 - 2 * w) * white
        for (let k = 0; k < 3; k++) {
          const q = (v[k] * (1 - Math.exp(-m * 1.25))) / m
          const own = q + (1 - q) * lift
          const tint = keep ? Math.max(own, mid(core, k, 3)) : own
          img.data[o + k] = 255 * (own + (tint + (1 - tint) * keep - own) * foot * clamp(keep / 0.7)) + [2, 1, 5][k]
        }
      }
    }
    return img
  }
  canvas.width = Math.round(s.w * s.dpr)
  canvas.height = Math.round(s.h * s.dpr)
  const far = document.createElement("canvas")
  const soft = paint(0, s.h, 2)
  far.width = soft.width
  far.height = soft.height
  far.getContext("2d")?.putImageData(soft, 0, 0)
  c.drawImage(far, 0, 0, soft.width * 2 * s.dpr, soft.height * 2 * s.dpr)
  // from a little above the baseline, so nothing soft shows behind the feet
  const lead = Math.round(6 * s.dpr)
  c.putImageData(paint(base - lead / s.dpr, s.edge, 1 / s.dpr), 0, Math.round(base * s.dpr) - lead)
  const name = document.createElement("canvas") // the letters again, in plain white
  name.width = s.ink.width
  name.height = s.ink.height
  const n = name.getContext("2d")
  if (!n) return
  n.drawImage(s.ink, 0, 0)
  n.globalCompositeOperation = "source-in"
  n.fillStyle = "#fff"
  n.fillRect(0, 0, name.width, name.height)
  c.drawImage(name, Math.round(s.box[0] * s.dpr), Math.round(s.box[1] * s.dpr))
}

const useIso = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect

export default function LightTrailsFooter({
  word = "kedhar",
  links = LINKS,
  invite = "Let’s build the next one",
  email = "kedhareswer.12110626@gmail.com",
  copyright = "© 2027 Kedhareswer Naidu",
  height = "min(100svh, 820px)",
  className,
}: LightTrailsFooterProps) {
  const root = React.useRef(null as HTMLElement | null)
  const canvas = React.useRef(null as HTMLCanvasElement | null)
  /** What the links ask of the light: the active link, -1 for none, -2 for all. */
  const want = React.useRef(-1)
  const redraw = React.useRef(() => {})
  const pick = React.useRef((_x: number, _y: number): number => -1)
  const [active, setActive] = React.useState(-1)

  const list = links.slice(0, 8)
  const n = list.length
  const letters = Array.from(word)

  const ask = (i: number) => {
    if (want.current === i) return
    want.current = i
    setActive(i)
    redraw.current()
  }

  const open = (i: number) => {
    const a = root.current?.querySelectorAll(".ltf-link")[i] as HTMLElement | undefined
    if (a) a.click()
  }

  useIso(() => {
    const el = root.current
    const cv = canvas.current
    if (!el || !cv || n < 1) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)")
    let dead = false
    let raf = 0
    let last = 0
    let time = 0
    let seen = false
    let begun = -1
    let fontReady = false
    let scene: Scene | null = null
    let gl: WebGLRenderingContext | null = null
    let prog: WebGLProgram | null = null
    let tex: WebGLTexture[] = []
    const loc: { [k: string]: WebGLUniformLocation | null } = {}
    const on = new Float32Array(8)
    const surge = new Float32Array(8)
    const past = new Uint8Array(8 * 64 * 4)

    const setup = (): boolean => {
      gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" })
      if (!gl) return false
      const g = gl
      const make = (type: number, code: string) => {
        const s = g.createShader(type) as WebGLShader
        g.shaderSource(s, code)
        g.compileShader(s)
        return s
      }
      prog = g.createProgram() as WebGLProgram
      g.attachShader(prog, make(g.VERTEX_SHADER, VERT))
      g.attachShader(prog, make(g.FRAGMENT_SHADER, FRAG))
      g.linkProgram(prog)
      if (!g.getProgramParameter(prog, g.LINK_STATUS)) {
        if (!g.isContextLost()) console.warn("light-trails-footer: " + g.getProgramInfoLog(prog))
        return false
      }
      g.useProgram(prog)
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer())
      g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW)
      const p = g.getAttribLocation(prog, "p")
      g.enableVertexAttribArray(p)
      g.vertexAttribPointer(p, 2, g.FLOAT, false, 0, 0)
      for (const k of ["uRes", "uDpr", "uTime", "uN", "uLinks", "uClock", "uWord", "uBox", "uEdge", "uSrc", "uCut", "uDst", "uInk", "uGlow", "uTrail", "uPast"])
        loc[k] = g.getUniformLocation(prog, k)
      tex = [0, 1, 2, 3].map((i) => {
        const t = g.createTexture() as WebGLTexture
        g.activeTexture(g.TEXTURE0 + i)
        g.bindTexture(g.TEXTURE_2D, t)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, i === 3 ? g.REPEAT : g.CLAMP_TO_EDGE)
        return t
      })
      ;["uInk", "uGlow", "uTrail", "uPast"].forEach((k, i) => g.uniform1i(loc[k], i))
      g.pixelStorei(g.UNPACK_ALIGNMENT, 1)
      return true
    }

    /** Record what leaves the letters now; the shader reads it back with a delay. */
    const record = (all: boolean) => {
      const at = Math.floor(time * 30)
      const rows = all ? Array.from({ length: 64 }, (_, i) => i) : [at % 64, (at + 1) % 64]
      for (const r of rows)
        for (let j = 0; j < 8; j++) {
          const o = (r * 8 + j) * 4
          const k = Math.min(j, n - 1)
          past[o] = Math.round(on[k] * 255)
          past[o + 1] = Math.round((surge[k] * 0.5 + 0.5) * 255)
        }
    }

    const draw = () => {
      if (!gl || !prog || !scene) return
      const g = gl
      const s = scene
      g.activeTexture(g.TEXTURE3)
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 8, 64, 0, g.RGBA, g.UNSIGNED_BYTE, past)
      g.uniform2f(loc.uRes, cv.width / s.dpr, cv.height / s.dpr)
      g.uniform1f(loc.uDpr, s.dpr)
      g.uniform1f(loc.uTime, time % 1000)
      g.uniform1f(loc.uClock, (time * 30) % 64)
      g.uniform1f(loc.uN, s.src.length)
      g.uniform1f(loc.uLinks, n)
      g.uniform4fv(loc.uWord, s.word)
      g.uniform4fv(loc.uBox, s.box)
      g.uniform1f(loc.uEdge, s.edge)
      const fit = (a: number[], size: number) => Float32Array.from({ length: size }, (_, i) => (i < a.length ? a[i] : 1e6))
      g.uniform1fv(loc.uSrc, fit(s.src, 16))
      g.uniform1fv(loc.uCut, fit(s.cut, 8))
      g.uniform1fv(loc.uDst, fit(s.dst, 16))
      g.viewport(0, 0, cv.width, cv.height)
      g.drawArrays(g.TRIANGLES, 0, 3)
    }

    const target = (j: number): number => {
      const a = want.current
      if (a === -2) return 0.85
      if (a >= 0) return a === j ? 1 : -1
      // left alone, one trail at a time brightens by itself
      if (begun < 0 || time - begun < 4.5) return 0
      const beat = (time - begun - 4.5) / 2.4
      return (Math.floor(beat) * 5) % Math.max(1, n % 5 ? n : n + 1) === j && beat % 1 < 0.3 ? 0.6 : 0
    }

    const frame = (now: number) => {
      raf = 0
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      time += dt
      if (begun < 0) begun = time
      for (let j = 0; j < n; j++) {
        if (time - begun > 0.15 + j * 0.11) on[j] = ease(on[j], 1, dt, 0.24)
        surge[j] = ease(surge[j], target(j), dt, 0.17)
      }
      record(false)
      draw()
      play()
    }

    const play = () => {
      if (dead || raf || !scene || !gl || !seen || document.hidden || still.matches) return
      if (!last || begun < 0) last = performance.now()
      raf = requestAnimationFrame(frame)
    }
    const pause = () => {
      cancelAnimationFrame(raf)
      raf = 0
      last = 0
    }

    const settle = () => {
      // reduced motion: the finished picture, redrawn only when a link asks
      if (!still.matches || !scene || !gl) return
      pause()
      time = 40
      for (let j = 0; j < n; j++) {
        on[j] = 1
        surge[j] = want.current === -1 ? 0 : target(j)
      }
      record(true)
      draw()
      if (begun < 0) begun = 0
      el.dataset.lit = "1"
    }
    redraw.current = settle
    pick.current = (x, y) => {
      if (!scene) return -1
      const b = el.getBoundingClientRect()
      return trailAt(x - b.left, (y - b.top - scene.word[2]) / (scene.edge - scene.word[2]), scene.src, scene.dst, scene.cut)
    }

    const light = () => {
      if (dead || !fontReady) return
      const s = bake(el, n)
      if (!s) return
      scene = s
      // whole device pixels, even where the footer's own size is not
      cv.style.width = Math.round(s.w * s.dpr) / s.dpr + "px"
      cv.style.height = Math.round(s.h * s.dpr) / s.dpr + "px"
      if (gl) {
        const g = gl
        cv.width = Math.round(s.w * s.dpr)
        cv.height = Math.round(s.h * s.dpr)
        g.activeTexture(g.TEXTURE0)
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, s.ink)
        g.activeTexture(g.TEXTURE1)
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, s.gw, s.gh, 0, g.RGBA, g.UNSIGNED_BYTE, s.glow)
        g.activeTexture(g.TEXTURE2)
        g.texImage2D(g.TEXTURE_2D, 0, g.LUMINANCE, TW, TR, 0, g.LUMINANCE, g.UNSIGNED_BYTE, s.trail)
        draw()
        if (still.matches) settle()
        else if (seen) {
          el.dataset.lit = "1"
          play()
        }
      } else {
        paintFlat(cv, s)
        el.dataset.light = "2d" // the name is in the picture now
        el.dataset.lit = "1"
      }
    }

    const ok = setup()
    if (!ok) gl = null
    el.dataset.light = gl ? "gl" : "flat"
    record(true)

    const lost = (e: Event) => {
      e.preventDefault()
      pause()
      gl = null
      el.dataset.light = "flat" // the plain white name shows until the light is back
    }
    const back = () => {
      if (dead || !setup()) return
      el.dataset.light = "gl"
      light()
    }
    cv.addEventListener("webglcontextlost", lost)
    cv.addEventListener("webglcontextrestored", back)

    const io = new IntersectionObserver(
      (es) => {
        const r = es[es.length - 1]
        const near = r.isIntersecting
        // the show starts once the name itself is on screen
        if (near && (begun >= 0 || r.intersectionRatio > 0.3 || r.intersectionRect.height > window.innerHeight * 0.5)) {
          seen = true
          if (scene) el.dataset.lit = "1"
          play()
        } else if (!near) {
          seen = false
          pause()
        }
      },
      { threshold: [0, 0.1, 0.2, 0.31, 0.5, 0.8] }
    )
    io.observe(el)
    let queued = 0
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(queued)
      queued = requestAnimationFrame(light)
    })
    ro.observe(el)
    const vis = () => (document.hidden ? pause() : play())
    document.addEventListener("visibilitychange", vis)
    const motion = () => (still.matches ? settle() : play())
    still.addEventListener("change", motion)

    // the word is baked from its font, so wait for it (but not for ever)
    const ready = () => {
      if (dead || fontReady) return
      fontReady = true
      light()
    }
    const t0 = performance.now()
    let poll = 0
    const look = () => {
      if (dead) return
      let has = false
      document.fonts?.forEach((f) => {
        if (f.family.replace(/['"]/g, "") === FACE) has = true
      })
      if (has) Promise.all([400, 500, 600, 900].map((k) => document.fonts.load(k + " 20px " + FACE, word))).then(ready, ready)
      else if (performance.now() - t0 > 3000) ready()
      else poll = window.setTimeout(look, 60)
    }
    look()
    const late = window.setTimeout(ready, 4500)

    return () => {
      dead = true
      pause()
      cancelAnimationFrame(queued)
      clearTimeout(poll)
      clearTimeout(late)
      io.disconnect()
      ro.disconnect()
      document.removeEventListener("visibilitychange", vis)
      still.removeEventListener("change", motion)
      cv.removeEventListener("webglcontextlost", lost)
      cv.removeEventListener("webglcontextrestored", back)
      redraw.current = () => {}
      pick.current = () => -1
      if (gl) {
        tex.forEach((t) => gl && gl.deleteTexture(t))
        gl.deleteProgram(prog)
      }
    }
  }, [word, n])

  const style = {
    minHeight: typeof height === "number" ? height + "px" : height,
    "--ltf-n": n,
    "--ltf-m": Math.ceil(n / 2),
  } as React.CSSProperties

  return (
    <footer ref={root} className={"ltf-root" + (className ? " " + className : "")} style={style}>
      <link rel="stylesheet" href={FONT_URL} />
      <style>{CSS}</style>
      <canvas ref={canvas} className="ltf-light" aria-hidden="true" />
      <div className="ltf-top">
        <a
          className="ltf-mail ltf-up"
          style={{ "--ltf-d": "1.7s" } as React.CSSProperties}
          href={"mailto:" + email}
          onPointerEnter={() => ask(-2)}
          onPointerLeave={() => ask(-1)}
          onFocus={() => ask(-2)}
          onBlur={() => ask(-1)}
        >
          {invite}
        </a>
        <div className="ltf-word" role="img" aria-label={word}>
          {letters.map((ch, i) => (
            <span
              key={i}
              aria-hidden="true"
              onPointerEnter={() => ask(linkOf(i, letters.length, n))}
              onPointerLeave={() => ask(-1)}
              onClick={() => open(linkOf(i, letters.length, n))}
            >
              {ch}
            </span>
          ))}
          <i aria-hidden="true" />
        </div>
      </div>
      {/* a trail is part of its link: pointing at it lights it, clicking it opens it */}
      <div
        className="ltf-fan"
        style={{ cursor: active >= 0 ? "pointer" : "default" }}
        onPointerDown={(e) => ask(pick.current(e.clientX, e.clientY))}
        onPointerMove={(e) => ask(pick.current(e.clientX, e.clientY))}
        onPointerLeave={() => ask(-1)}
        onClick={(e) => open(pick.current(e.clientX, e.clientY))}
      />
      <div className="ltf-base">
        <ul className="ltf-links">
          {list.map((l, i) => (
            <li key={l.label} className="ltf-up" style={{ "--ltf-d": 1.25 + i * 0.11 + "s" } as React.CSSProperties}>
              <a
                className="ltf-link"
                href={l.href}
                data-on={active === i ? "1" : "0"}
                onPointerEnter={() => ask(i)}
                onPointerLeave={() => ask(-1)}
                onFocus={() => ask(i)}
                onBlur={() => ask(-1)}
              >
                <span className="ltf-label">{l.label}</span>
                {l.note ? <span className="ltf-note">{l.note}</span> : null}
              </a>
            </li>
          ))}
        </ul>
        <div className="ltf-legal ltf-up" style={{ "--ltf-d": "2.1s" } as React.CSSProperties}>
          <p>{copyright}</p>
          <a href={"mailto:" + email}>{email}</a>
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault()
              const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
              window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" })
            }}
          >
            Back to top
          </a>
        </div>
      </div>
    </footer>
  )
}
