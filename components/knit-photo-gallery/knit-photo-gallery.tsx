"use client"

import * as React from "react"

export interface KnitPhoto {
  /** Photo URL. Must be served with CORS headers if it is on another domain. */
  image: string
  alt: string
  /** Knitted into the photo. A line break starts a new row of letters. */
  title?: string
  /** The photo's main colour. Hex. */
  yarn: string
  /** Where the subject starts and ends across the photo, 0 to 1. The title keeps to the left of it. */
  subject?: [number, number]
}

export interface KnitPhotoGalleryProps {
  photos?: KnitPhoto[]
  /** Colour of the knitted words. Hex. */
  ink?: string
  /** Width of one stitch in pixels on a wide screen. */
  stitch?: number
  /** How far the page scrolls for each photo, in heights of the gallery. */
  scroll?: number
  /** Height of the visible frame. The section itself is taller: the frame stays put while the page scrolls. */
  height?: string | number
  onChange?: (index: number) => void
  className?: string
}

const FONT =
  "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,400..800&display=swap"
const SITE = "https://kedhar-components.pages.dev/"

const PHOTOS: KnitPhoto[] = [
  {
    image: SITE + "colour-split-picker/cobalt.webp",
    alt: "A woman in a cobalt silk dress looking over her shoulder",
    title: "Go on,\npull",
    yarn: "#2559e0",
    subject: [0.33, 0.65],
  },
  {
    image: SITE + "easel-showcase-template/gate.webp",
    alt: "A woman in round sunglasses and a pink jacket",
    title: "Work\n01",
    yarn: "#f7603c",
    subject: [0.52, 1],
  },
  {
    image: SITE + "colour-split-picker/moss.webp",
    alt: "The woman from the first photo in a green silk dress",
    title: "Work\n02",
    yarn: "#3da04a",
    subject: [0.33, 0.65],
  },
  {
    image: SITE + "indigo-encore-template/hero.webp",
    alt: "A figure in a black hat and an indigo tie-dye mask",
    title: "Work\n03",
    yarn: "#101c3f",
    subject: [0.275, 0.94],
  },
]

// #region knit
/** The gallery opens here: about half of the first photo has been pulled out. */
export const REST = 0.4
/** How many times the open edge sweeps across while one photo comes undone. */
export const PASSES = 4
/** Share of each photo's scroll during which it stays whole. */
export const HOLD = 0.24
/** Scroll left over at the end, so the last photo is seen whole under all the strips. */
export const TAIL = 0.35
const RAMP = 0.6
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mod = (n: number, m: number) => ((n % m) + m) % m

/** Splits the running position into the photo on top and how far it has come undone. */
export function onTop(pos: number, count: number) {
  const i = Math.floor(pos + 1e-6)
  const f = pos - i < 1e-6 ? 0 : clamp(pos - i)
  return { top: mod(i, count), under: mod(i + 1, count), pulled: f }
}

/** Share of the rows gone at u (0 left, 1 right) once `pulled` of the photo is out. */
export function gone(u: number, pulled: number) {
  const q = clamp(pulled) * PASSES
  const k = Math.min(PASSES - 1, Math.floor(q))
  const f = q - k
  const v = k % 2 ? u : 1 - u
  return (k + clamp((f - v) / RAMP + f)) / PASSES
}

/** Scroll, counted in photos, to running position. Each photo stays whole for a moment before it comes undone. */
export function toPos(s: number, count: number) {
  const i = Math.floor(s)
  return clamp(i + clamp((s - i - HOLD) / (1 - HOLD)), REST, count - 1)
}

/** The other way round. A whole photo sits in the middle of its hold. */
export function toScroll(pos: number) {
  const i = Math.floor(pos + 1e-6)
  const f = pos - i
  return f < 1e-6 ? i + HOLD / 2 : i + HOLD + f * (1 - HOLD)
}

/** Rows taken up by the first `n` strips. Each photo leaves three rows of itself, the last two leave two and one. */
export function laid(n: number, count: number) {
  const all = count - 1
  const full = Math.max(0, all - 3)
  const m = Math.max(0, n - full)
  return 3 * Math.min(n, full) + (all - full) * m - (m * (m - 1)) / 2
}

/** The stitch grid for a frame, and how the photo and the words sit in it. */
export function plan(w: number, h: number, stitch: number, iw: number, ih: number, subject: [number, number], strips = 0, count = 1) {
  const upright = w / h < 1
  // Small frames get finer stitches, so faces and letters keep enough of them.
  const cols = Math.round(clamp(w / stitch, upright ? 60 : 96, 190))
  const cell = w / cols
  const row = cell * 0.84
  const rows = Math.ceil(h / row)
  const margin = Math.max(3, Math.round((w * 0.04) / cell))
  // The photo and the words start below the strips: the ones left by earlier photos, then its own.
  const head = laid(strips, count)
  const fit = (band: number) => {
    const y = (band || head) * row
    const k = Math.max(w / iw, (h - y) / ih)
    const pw = iw * k
    const mid = ((subject[0] + subject[1]) / 2) * pw - w / 2
    const x = clamp(band ? mid : subject[1] * pw - w, 0, pw - w)
    return { photo: { x: -x, y, w: pw, h: ih * k }, free: Math.floor((subject[0] * pw - x) / cell) - margin - 1 }
  }
  const open = fit(0)
  // No clear space beside the subject: the words get a band of plain knitting above the photo.
  if (upright || open.free < 22) {
    const band = head + Math.round((h * 0.24) / row)
    return { cols, rows, cell, row, margin, head, band, photo: fit(band).photo, free: Math.min(cols - margin * 2, Math.round(cols * (upright ? 1 : 0.5))) }
  }
  return { cols, rows, cell, row, margin, head, band: 0, photo: open.photo, free: Math.min(open.free, Math.round(cols * 0.34)) }
}
// #endregion

const hex = (c: string): [number, number, number] => {
  const s = c.replace("#", "")
  const f = s.length === 3 ? s.replace(/./g, "$&$&") : s
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255) as [number, number, number]
}

const NOISE = `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
const vec3 L=vec3(-.46,-.62,.635);
vec3 ply(float t,float S){float a=asin(clamp(t,-1.,1.))*.6366-S*1.55;float v=fract(a);return vec3(v,floor(a),sqrt(max(0.,1.-(2.*v-1.)*(2.*v-1.))));}
vec3 wool(vec3 y,vec3 n,vec3 pl,float S,float ao){
  float fib=vn(vec2(pl.x*8.+pl.y*17.,S*2.2+pl.x*2.2))*.5+vn(vec2(pl.x*19.+pl.y*7.,S*5.+pl.x*4.))*.5;
  float w=clamp((dot(n,L)+(fib-.5)*.5)*.62+.4,0.,1.);
  float cre=smoothstep(.0,.8,pl.z);
  vec3 c=mix(y*y*.5+y*.12,y,smoothstep(.05,.68,w)*mix(.5,1.,cre));
  c=mix(c,mix(y,vec3(1.,.95,.92),.42),smoothstep(.6,1.1,w)*.7*cre);
  return c*mix(.86,1.1,fib)*ao;}`

const QUAD = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`

const CLOTH = `#version 300 es
precision highp float;
uniform sampler2D uTop,uUnder;uniform vec2 uView,uCell,uGrid;uniform float uDpr,uPulled,uAll,uDone;
out vec4 o;
${NOISE}
float gone(float u){float q=clamp(uPulled,0.,1.)*${PASSES}.;float k=min(${PASSES - 1}.,floor(q));float f=q-k;float v=mod(k,2.)>.5?u:1.-u;return (k+clamp((f-v)/${RAMP}+f,0.,1.))/${PASSES}.;}
// The open edge climbs until only a strip of the photo is left, under the strips before it.
float laid(float n){float full=max(0.,uAll-3.),m=max(0.,n-full);return 3.*min(n,full)+(uAll-full)*m-m*(m-1.)*.5;}
float edge(float c){float lo=laid(uDone+1.);return lo+(uGrid.y+2.-lo)*(1.-gone((c+.5)/uGrid.x));}
vec3 yarnAt(sampler2D s,float c,float r,float side){return texelFetch(s,ivec2(clamp(vec2(c*2.+side,r),vec2(0.),vec2(uGrid.x*2.-1.,uGrid.y-1.))),0).rgb;}
// One layer of plain knitting. Two legs of a V per stitch, each a twisted strand.
vec4 knit(sampler2D s,vec2 q,bool top){
  float c=floor(q.x),r=floor(q.y);vec2 f=fract(q);float side=step(.5,f.x);
  float mx=side>.5?1.-f.x:f.x,sg=side>.5?-1.:1.,asp=uCell.y/uCell.x;
  float e=top?floor(edge(c)):1e5,best=-9.;vec3 col=vec3(0.);
  vec2 a=vec2(.1,-.34*asp),b=vec2(.43,1.06*asp),d=b-a;float len=length(d);d/=len;
  for(int i=-1;i<=1;i++){
    float rr=r+float(i);if(rr>=e)continue;
    vec2 p=vec2(mx,(f.y-float(i))*asp);
    float t=clamp(dot(p-a,d)/len,0.,1.);vec2 n=p-a-d*t*len;
    float R=.275*(.78+.3*sin(3.1416*t));
    float x=dot(n,vec2(d.y,-d.x))/R,m=length(n)/R;
    if(m>1.)continue;
    float z=sqrt(1.-m*m),lift=z+t*.62;
    if(lift<best)continue;best=lift;
    float S=t*len/(R*2.)+h1(vec2(c*2.+side,rr))*3.;
    vec3 pl=ply(x*sg,S*.8);float bump=(2.*pl.x-1.)*.45;
    vec3 nn=normalize(vec3(vec2(d.y*sg,-d.x)*(x+bump*.5)+vec2(d.x*sg,d.y)*(-bump*.5+(t-.5)*.55),z+.25));
    vec3 y=yarnAt(s,c,max(rr,0.),side)*(.95+.1*h1(vec2(c+3.,rr*1.7)));
    float ao=mix(.42,1.,smoothstep(0.,.62,z))*mix(.62,1.,smoothstep(0.,.3,t));
    col=wool(y,nn,pl,S,ao);
  }
  if(best<-8.)return vec4(yarnAt(s,c,r,side)*.16,top&&r>=e?0.:1.);
  return vec4(col,1.);
}
// An open edge: a live loop hangs from every stitch of the row above it, and shades what lies below.
vec3 hem(sampler2D s,vec2 q,float e,float deep,vec3 col){
  float far=(q.y-e)*uCell.y;if(far<-uCell.y*.3)return col;
  float c=floor(q.x),asp=uCell.y/uCell.x;
  if(far>=0.)col*=1.-mix(.5,.62,deep)*exp(-far/(uCell.x*mix(.38,1.5,deep)));
  vec2 p=vec2(fract(q.x)-.5,(q.y-e)*asp),g=vec2(p.x/.36,(p.y+.12)/.52);float l=length(g),w=abs(l-1.)/.36;
  if(p.y>-.12&&w<1.){float z=sqrt(1.-w*w);vec3 y=yarnAt(s,c,max(e-1.,0.),step(0.,p.x));
    float S=atan(g.y,g.x)*1.4;vec3 pl=ply((l-1.)/.36,S);
    col=wool(y,normalize(vec3(g*(l-1.)/.36/max(l,.01),z+.25)),pl,S,mix(.5,1.,z));}
  return col;
}
void main(){
  vec2 px=vec2(gl_FragCoord.x,uView.y*uDpr-gl_FragCoord.y)/uDpr;
  vec2 q=px/uCell;float e=floor(edge(floor(q.x)));
  vec3 col;
  if(uPulled>0.&&q.y>=e-.3){vec4 t=knit(uTop,q,true);col=hem(uTop,q,e,smoothstep(0.,7.,e-laid(uDone+1.)),t.a<.5||q.y>=e?knit(uUnder,q,false).rgb:t.rgb);}
  else col=knit(uTop,q,false).rgb;
  // The strips that earlier photos left behind end the same way.
  if(q.y<laid(uDone)+4.&&q.y<e-.3){
    float k=0.;for(int i=1;i<=64;i++){if(float(i)>uDone||laid(float(i))>q.y+.3)break;k=laid(float(i));}
    if(k>0.)col=hem(uTop,q,k,0.,col);
  }
  col*=1.+(vn(px/uCell.x/vec2(26.,40.)+7.)-.5)*.2;
  vec2 u=px/uView-.5;
  col*=1.-dot(u,u)*.34;
  o=vec4(col,1.);
}`

const CSS = [
  ".kpg-root{position:relative;display:block;width:100%}",
  ".kpg-stage{position:sticky;top:0;width:100%;overflow:hidden;isolation:isolate}",
  ".kpg-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .4s ease}",
  ".kpg-plain{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover}",
  ".kpg-bar{position:absolute;left:0;width:100%}",
  ".kpg-word{position:absolute;left:4%;top:8%;margin:0;white-space:pre-line;font:500 clamp(40px,7vw,104px)/.95 'Bricolage Grotesque',system-ui,sans-serif;letter-spacing:-.03em}",
  ".kpg-pull{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;background:none;cursor:grab;touch-action:pan-y;-webkit-tap-highlight-color:transparent;outline:none}",
  ".kpg-pull:active{cursor:grabbing}",
  ".kpg-pull:focus-visible{outline:3px solid #fff7ea;outline-offset:-10px;border-radius:14px}",
].join("\n")

/** The nearest thing that scrolls: usually the page. */
function scroller(el: HTMLElement) {
  for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement)
    if (/auto|scroll|overlay/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) return p
  return null
}

export default function KnitPhotoGallery({
  photos = PHOTOS,
  ink = "#fff3df",
  stitch = 9.5,
  scroll = 1.25,
  height = "100svh",
  onChange,
  className = "",
}: KnitPhotoGalleryProps) {
  const root = React.useRef<HTMLElement>(null)
  const stage = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const pull = React.useRef<HTMLButtonElement>(null)
  const change = React.useRef(onChange)
  change.current = onChange
  const [plain, setPlain] = React.useState(false)
  const [index, setIndex] = React.useState(0)
  const key = JSON.stringify(photos)

  React.useEffect(() => {
    const track = root.current!
    const el = stage.current!
    const cv = canvas.current!
    const btn = pull.current!
    const list: KnitPhoto[] = JSON.parse(key)
    const count = list.length
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)")
    const abort = new AbortController()
    const on = { signal: abort.signal }

    let pos = REST
    let shown = -1
    let last = 0
    let frame = 0
    let seen = true
    let dead = false
    let dirty = true
    let dragged = false
    let grab: { x: number; y: number; at: number; moved: boolean; id: number } | null = null
    // Only scrolling moves the gallery. A pull, a click or a key scrolls the page to the matching place.
    let glide: { from: number; to: number; began: number; span: number } | null = null
    let aim: number | null = null // running position the hand is asking for
    let put: number | null = null // where the last pull or click left the scroll
    let W = 1
    let H = 1
    let dpr = 1

    const gl = cv.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" })
    const build = (vs: string, fs: string) => {
      const p = gl!.createProgram()!
      for (const [type, text] of [[gl!.VERTEX_SHADER, vs], [gl!.FRAGMENT_SHADER, fs]] as const) {
        const s = gl!.createShader(type)!
        gl!.shaderSource(s, text)
        gl!.compileShader(s)
        gl!.attachShader(p, s)
        if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS) && !gl!.isContextLost()) console.warn(gl!.getShaderInfoLog(s))
      }
      gl!.linkProgram(p)
      if (!gl!.getProgramParameter(p, gl!.LINK_STATUS)) return null
      const memo: Record<string, WebGLUniformLocation | null> = {}
      return { p, u: (n: string) => (n in memo ? memo[n] : (memo[n] = gl!.getUniformLocation(p, n))) }
    }
    const cloth = gl && build(QUAD, CLOTH)
    const useGl = !!(gl && cloth)
    let lost = !useGl
    setPlain(lost)

    const tell = () => {
      const { top } = onTop(pos, count)
      if (top === shown) return
      const first = shown < 0
      shown = top
      setIndex(top)
      if (!first) change.current?.(top)
    }

    // ---- photos, reduced to one colour per leg of every stitch
    const pics: (HTMLImageElement | null)[] = list.map(() => null)
    const tex: (WebGLTexture | null)[] = list.map(() => null)
    const woven: (ImageData | null)[] = list.map(() => null)
    let grid = plan(1000, 700, stitch, 1536, 1024, [0.3, 0.7])
    const knitIn = (i: number) => {
      const im = pics[i]
      if (!gl || !im || !useGl) return
      const s = list[i]
      const g = plan(W, H, stitch, im.naturalWidth, im.naturalHeight, s.subject ?? [0.35, 1], Math.min(i + 1, count - 1), count)
      grid = g
      const over = 4
      const big = document.createElement("canvas")
      big.width = g.cols * 2 * over
      big.height = g.rows * over
      const b = big.getContext("2d", { willReadFrequently: true })!
      b.scale((2 * over) / g.cell, over / g.row)
      b.fillStyle = s.yarn
      b.fillRect(0, 0, W + g.cell, H + g.row)
      b.imageSmoothingQuality = "high"
      b.filter = "contrast(1.08) saturate(1.06)"
      b.drawImage(im, g.photo.x, g.photo.y, g.photo.w, g.photo.h)
      b.filter = "none"
      // Its own strip is plain fabric in the colours of the photo's two top corners.
      if (!g.band && g.head) {
        const line = g.head * over
        const wash = b.createLinearGradient(0, 0, W, 0)
        for (const [at, x] of [[0, 0.01], [1, 0.97]]) {
          const c = b.getImageData(Math.round(big.width * x), line + 2, Math.ceil(big.width * 0.02), 12).data
          const sum = [0, 0, 0]
          for (let q = 0; q < c.length; q += 4) for (let e = 0; e < 3; e++) sum[e] += (c[q + e] * 4) / c.length
          wash.addColorStop(at, "rgb(" + sum.map(Math.round).join(",") + ")")
        }
        b.fillStyle = wash
        b.fillRect(0, 0, W + g.cell, g.head * g.row)
      }
      if (g.band) {
        b.fillStyle = s.yarn
        b.fillRect(0, 0, W + g.cell, g.band * g.row)
        b.fillStyle = ink
        b.fillRect(0, (g.band - 2) * g.row, W + g.cell, g.row)
      }
      const small = document.createElement("canvas")
      small.width = g.cols * 2
      small.height = g.rows
      const c = small.getContext("2d", { willReadFrequently: true })!
      c.imageSmoothingQuality = "high"
      c.drawImage(big, 0, 0, small.width, small.height)
      const data = c.getImageData(0, 0, small.width, small.height)
      if (s.title) {
        const word = document.createElement("canvas")
        word.width = small.width
        word.height = small.height
        const t = word.getContext("2d", { willReadFrequently: true })!
        const lines = g.band && W > H ? [s.title.replace(/\n/g, " ")] : s.title.split("\n")
        const face = (n: number) => "500 " + n + "px 'Bricolage Grotesque', system-ui, sans-serif"
        t.font = face(100)
        t.letterSpacing = "5px"
        const widest = Math.max(...lines.map((l) => t.measureText(l).width))
        const room = g.band ? (g.band - g.head - 10) * g.row : H * 0.42
        const size = Math.min((g.free * g.cell * 100) / widest, room / (lines.length * 0.86))
        t.scale(2 / g.cell, 1 / g.row)
        t.font = face(size)
        t.letterSpacing = size * 0.05 + "px"
        t.fillStyle = "#fff"
        const cap = t.measureText("P").actualBoundingBoxAscent
        const first = g.band ? (g.head + 4.4) * g.row : Math.max(g.head * g.row + 4 * g.cell, g.margin * g.cell)
        lines.forEach((l, n) => {
          const y = Math.round((first + cap + n * size * 0.88) / g.row) * g.row
          t.fillText(l, g.margin * g.cell + t.measureText(l[0]).actualBoundingBoxLeft, y)
        })
        const w = t.getImageData(0, 0, word.width, word.height).data
        const k = hex(ink).map((v) => v * 255)
        for (let q = 0; q < w.length; q += 4) if (w[q + 3] > 132) for (let e = 0; e < 3; e++) data.data[q + e] = k[e]
      }
      woven[i] = data
      for (let k = i; k < count; k++) send(k)
    }
    /** Uploads a photo with the strips of the ones before it worked in above. */
    const send = (i: number) => {
      const own = woven[i]
      if (!gl || !own) return
      const data = own.data.slice()
      const line = own.width * 4
      for (let k = 0; k < i; k++) {
        const w = woven[k]
        if (!w || w.width !== own.width || w.height !== own.height) return
        data.set(w.data.subarray(line * laid(k, count), line * laid(k + 1, count)), line * laid(k, count))
      }
      if (!tex[i]) tex[i] = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, tex[i])
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, own.width, own.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(data.buffer))
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      dirty = true
    }

    const draw = () => {
      if (!useGl || !gl) return
      const { top, under, pulled } = onTop(pos, count)
      if (!tex[top] || !tex[under]) return
      cv.style.opacity = "1"
      gl.viewport(0, 0, cv.width, cv.height)
      gl.useProgram(cloth!.p)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, tex[top])
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, tex[under])
      gl.activeTexture(gl.TEXTURE0)
      gl.uniform1i(cloth!.u("uTop"), 0)
      gl.uniform1i(cloth!.u("uUnder"), 1)
      gl.uniform2f(cloth!.u("uView"), W, H)
      gl.uniform2f(cloth!.u("uCell"), grid.cell, grid.row)
      gl.uniform2f(cloth!.u("uGrid"), grid.cols, grid.rows)
      gl.uniform1f(cloth!.u("uAll"), count - 1)
      gl.uniform1f(cloth!.u("uDone"), top)
      gl.uniform1f(cloth!.u("uDpr"), dpr)
      gl.uniform1f(cloth!.u("uPulled"), pulled)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    // ---- scrolling, counted in photos
    const START = toScroll(REST)
    const END = count - 1 + TAIL
    const measure = () => {
      const box = scroller(track)
      const page = document.scrollingElement!
      const r = track.getBoundingClientRect()
      const above = r.top - (box ? box.getBoundingClientRect().top + box.clientTop : 0)
      const s = box ?? page
      // If the page ends with the gallery, the last of it may be out of reach of the scroll.
      const end = Math.max(1, Math.min(r.height - H, s.scrollHeight - s.clientHeight - s.scrollTop - above))
      return { box, above, end }
    }
    const read = () => {
      const m = measure()
      return { ...m, raw: -m.above, s: START + clamp(-m.above / m.end) * (END - START) }
    }
    const write = (raw: number) => {
      const m = measure()
      ;(m.box ?? window).scrollBy({ top: raw + m.above, behavior: "instant" as ScrollBehavior })
      return -measure().above
    }
    const place = (p: number) => ((toScroll(p) - START) / (END - START)) * measure().end

    const tick = (now: number) => {
      frame = 0
      if (dead) return
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
      last = now
      let at = read()
      // The visitor scrolled during a click or a pull: they win.
      if (put !== null && Math.abs(at.raw - put) > 3) {
        glide = null
        aim = null
        put = null
        if (grab) grab = null
      }
      if (glide) {
        const t = clamp((now - glide.began) / glide.span)
        put = write(glide.from + (glide.to - glide.from) * (t * t * t * (t * (t * 6 - 15) + 10)))
        if (t >= 1) glide = put = null
        at = read()
      } else if (aim !== null) {
        const to = place(aim)
        const near = Math.abs(to - at.raw) < 1
        put = write(near ? to : at.raw + (to - at.raw) * (1 - Math.exp(-dt * 22)))
        if (near && !grab) aim = put = null
        at = read()
      } else put = null
      let want = toPos(at.s, count)
      if (calm.matches || lost) {
        want = want < REST + 0.2 ? REST : Math.round(want)
        if (pos !== want) {
          pos = want
          dirty = true
        }
      } else if (pos !== want) {
        pos += (want - pos) * (1 - Math.exp(-dt * 11))
        if (Math.abs(want - pos) < 2e-4) pos = want
        dirty = true
      }
      tell()
      if (dirty) {
        dirty = false
        draw()
      }
      kick()
    }
    const kick = () => {
      if (!frame && seen && !dead) frame = requestAnimationFrame(tick)
    }

    // ---- pulling
    btn.addEventListener("pointerdown", (e) => {
      if (e.button) return
      dragged = false // a swipe on a phone never sends the click that would clear it
      grab = { x: e.clientX, y: e.clientY, at: pos, moved: false, id: e.pointerId }
    }, on)
    btn.addEventListener("pointermove", (e) => {
      if (!grab || e.pointerId !== grab.id) return
      const dx = e.clientX - grab.x
      const dy = e.clientY - grab.y
      if (!grab.moved) {
        if (Math.hypot(dx, dy) < 8) return
        grab.moved = true
        btn.setPointerCapture(e.pointerId)
        grab.at = aim = pos
        glide = null
        put = null
      }
      aim = clamp(grab.at + (dy + Math.abs(dx) * 0.8) / Math.min(620, H * 0.95), REST, count - 1)
      dirty = true
    }, on)
    const drop = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return
      dragged = grab.moved
      // Nearly there: the rest comes away by itself.
      if (dragged && aim !== null && aim % 1 > 0.86) go(Math.ceil(aim))
      grab = null
    }
    btn.addEventListener("pointerup", drop, on)
    btn.addEventListener("pointercancel", drop, on)
    cv.addEventListener("webglcontextlost", () => {
      lost = true
      setPlain(true)
    }, on)
    const go = (target: number) => {
      const from = read().raw
      const to = place(target)
      aim = put = null
      if (calm.matches || lost) {
        glide = null
        write(to)
      } else glide = { from, to, began: performance.now(), span: Math.min(3600, 900 + Math.abs(target - pos) * 2000) }
      kick()
    }
    const step = (d: 1 | -1) => {
      const base = glide ? toPos(START + (glide.to / measure().end) * (END - START), count) : pos
      if (d < 0) return go(Math.max(REST, Math.ceil(base - 1e-3) - 1))
      // Past the last photo everything is knitted back, down to the first.
      go(base > count - 1 - 1e-3 ? REST : Math.floor(base + 1e-3) + 1)
    }
    btn.addEventListener("click", () => {
      if (dragged) {
        dragged = false
        return
      }
      step(1)
    }, on)
    btn.addEventListener("keydown", (e) => {
      dragged = false
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key] as 1 | -1 | undefined
      if (!d) return
      e.preventDefault()
      step(d)
    }, on)

    // ---- size, fonts, pictures, visibility
    const fit = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || !h) return
      W = w
      H = h
      // Sharp on dense screens, but never more pixels than a small laptop GPU can shade.
      dpr = Math.min(window.devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(2.6e6 / (w * h))))
      cv.width = Math.round(W * dpr)
      cv.height = Math.round(H * dpr)
      list.forEach((_, i) => knitIn(i))
      dirty = true
      draw()
      kick()
    }
    const size = new ResizeObserver(fit)
    size.observe(el)
    list.forEach((s, i) => {
      const im = new Image()
      im.crossOrigin = "anonymous"
      im.onload = () => {
        if (dead) return
        pics[i] = im
        knitIn(i)
        kick()
      }
      im.src = s.image
    })
    const again = () => {
      if (!dead) fit()
    }
    document.fonts?.addEventListener("loadingdone", again, on)
    const face = () => void document.fonts?.load("500 80px 'Bricolage Grotesque'").then(again, () => {})
    el.querySelector("link")?.addEventListener("load", face, on)
    face()
    const eye = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (seen) kick()
    })
    eye.observe(track)
    kick()

    return () => {
      dead = true
      abort.abort()
      size.disconnect()
      eye.disconnect()
      cancelAnimationFrame(frame)
      if (gl) {
        tex.forEach((t) => t && gl.deleteTexture(t))
        if (cloth) gl.deleteProgram(cloth.p)
      }
    }
  }, [key, ink, stitch])

  const now = photos[index % photos.length]
  const tall = typeof height === "number" ? height + "px" : height
  const long = 1 + Math.max(0, photos.length - 1 + TAIL - toScroll(REST)) * scroll
  return (
    <section
      ref={root}
      className={("kpg-root " + className).trim()}
      style={{ height: "calc((" + tall + ") * " + long.toFixed(3) + ")", background: now.yarn }}
      aria-label="Photo gallery"
    >
      <link rel="stylesheet" href={FONT} />
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div ref={stage} className="kpg-stage" style={{ height: tall, background: now.yarn }}>
        {plain ? (
          <>
            <img className="kpg-plain" src={now.image} alt="" style={{ maxWidth: "none" }} />
            {photos.slice(0, index).map((p, i) => (
              <i key={i} className="kpg-bar" style={{ top: laid(i, photos.length) + "%", height: laid(i + 1, photos.length) - laid(i, photos.length) + "%", background: p.yarn }} />
            ))}
            <p className="kpg-word" style={{ color: ink, top: 6 + laid(index, photos.length) + "%" }} aria-hidden="true">{now.title}</p>
          </>
        ) : null}
        <canvas ref={canvas} aria-hidden="true" style={plain ? { display: "none" } : undefined} />
        <button
          ref={pull}
          type="button"
          className="kpg-pull"
          aria-label={
            (now.title ? now.title.replace(/\n/g, " ").replace(/[.,]$/, "") + ". " : "") +
            now.alt +
            (index < photos.length - 1 ? ". Pull to see the next photo" : ". Knit back to the first photo")
          }
        />
      </div>
    </section>
  )
}
