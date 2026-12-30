"use client"

import * as React from "react"

/**
 * Pleated Image Comparison: a before/after slider made of one sheet of folded
 * paper. Every pleat carries a strip of the first photo on one side and a strip
 * of the second photo on the other. Pull the sheet and the pleats turn over one
 * after another; let go half way and they stay there.
 */

export type PleatedImageCompareProps = {
  /** The first photo, face up when the value is 0. Landscape. */
  before?: string
  /** The second photo, same size and framing as the first. */
  after?: string
  beforeAlt?: string
  afterAlt?: string
  beforeLabel?: string
  afterLabel?: string
  /** Name of the slider for screen readers. */
  label?: string
  /** Optional line of type under the sheet. */
  line?: string
  /** How many strips the photos are cut into, 6 to 40. Small screens use fewer. */
  pleats?: number
  /** How much of the second photo shows at the start, 0 to 100. */
  defaultValue?: number
  /** Runs with 0 to 100 as the pleats turn. */
  onChange?: (value: number) => void
  /** Turns the sheet to defaultValue the first time it is seen. */
  intro?: boolean
  /** Page colour, text colour, and the colour inside the folds (hex). */
  background?: string
  ink?: string
  accent?: string
  /** Any CSS length. */
  height?: number | string
  className?: string
  style?: React.CSSProperties
}

const SITE = "https://kedhar-components.pages.dev/"
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,600..800&display=swap"

/* ------------------------------------------------------------ the paper */

// #region paper
const ROWS = 9
const STEP = 1 / 240
/** How far a pleat stays off the bed when it lies down, in radians. */
const LIFT = 0.075
/** Half width of the turning wave, in pleats. */
const WAVE = 1.75
const STIFF = 105
const SPREAD = 2 * STIFF * WAVE * WAVE
const DAMP = 9.5
/** How hard the paper resists being twisted from top to bottom. */
const TWIST = 170

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
const noise = (i: number) => {
  const s = Math.sin(i * 127.1 + 11.7) * 43758.5453
  return s - Math.floor(s)
}

type Paper = {
  /** Number of pleats that can turn, and their angles and speeds, row by row. */
  n: number
  a: Float32Array
  v: Float32Array
  /** Where the hand has the turning point, in pleats, and how fast it moves. */
  hand: number
  speed: number
  /** Height of the grip on the sheet, 0 (top) to 1. */
  grip: number
  mode: "rest" | "held" | "free" | "sent"
  goal: number
  spare: number
  /** Which way the last send went: 1, -1, or 0 after a pull by hand. */
  way: number
}

const makePaper = (n: number): Paper => ({
  n,
  a: new Float32Array(n * ROWS),
  v: new Float32Array(n * ROWS),
  hand: 0,
  speed: 0,
  grip: 0.85,
  mode: "rest",
  goal: 0,
  spare: 0,
  way: 0,
})

/** Each pleat stops at its own height, because no fold is quite like the next. */
const stop = (i: number) => LIFT * (0.75 + 0.5 * noise(i))

/** Rows far from the grip hang back a little when the sheet comes to rest. */
const slack = (p: Paper, row: number) => {
  const d = (row / (ROWS - 1) - p.grip) / 0.55
  return (1 - Math.exp(-d * d)) * 3.4 * clamp(Math.min(p.hand, p.n - p.hand) / 2.5, 0, 1)
}

/** Where one row of pleats wants to be, and how far it may sit from there. */
function aim(p: Paper, row: number) {
  if (!p.way) return [p.hand, 0.03 + slack(p, row)]
  let mean = 0
  for (let r = 0; r < ROWS; r++) mean += slack(p, r) / ROWS
  return [p.hand - p.way * (slack(p, row) - mean), 0.03]
}

/** Lays the sheet down with the wave resting at `at` pleats. */
function layPaper(p: Paper, at: number) {
  p.hand = p.goal = at < 0.05 ? 0 : at > p.n - 0.05 ? p.n : at
  p.speed = p.spare = 0
  p.mode = "rest"
  p.way = 1
  for (let r = 0; r < ROWS; r++) {
    const f = aim(p, r)[0]
    for (let i = 0; i < p.n; i++) {
      const flat = p.hand <= 0 ? 0 : p.hand >= p.n ? Math.PI : 2 * Math.atan(Math.exp((f - i - 0.5) / WAVE))
      p.a[r * p.n + i] = clamp(flat, stop(i), Math.PI - stop(i))
      p.v[r * p.n + i] = 0
    }
  }
}

/** How many pleats have turned, on average or in one row. */
function turned(p: Paper, row = -1) {
  let s = 0
  const from = row < 0 ? 0 : row
  const to = row < 0 ? ROWS : row + 1
  for (let k = from * p.n; k < to * p.n; k++) s += (p.a[k] - stop(k % p.n)) / (Math.PI - 2 * stop(k % p.n))
  return s / (to - from)
}

/** One fixed step. Returns how much the sheet is moving. */
function stepPaper(p: Paper) {
  const { n, a, v } = p
  if (p.mode === "held") {
    const was = p.hand
    p.hand += (p.goal - p.hand) * (1 - Math.exp(-STEP * 26))
    p.speed += ((p.hand - was) / STEP - p.speed) * (1 - Math.exp(-STEP * 22))
  } else if (p.mode === "sent") {
    p.speed += ((p.goal - p.hand) * 34 - p.speed * 11.6) * STEP
    p.hand += p.speed * STEP
    if (Math.abs(p.goal - p.hand) < 0.004 && Math.abs(p.speed) < 0.02) p.mode = "rest"
  } else if (p.mode === "free") {
    p.speed *= Math.exp(-STEP * 2.6)
    p.hand += p.speed * STEP
    if (Math.abs(p.speed) < 0.25) p.mode = "rest"
  }
  if (p.hand < 0 || p.hand > n) {
    p.hand = clamp(p.hand, 0, n)
    p.speed = 0
  }
  // A flick that dies on the last pleat or two finishes the turn.
  if (p.mode === "rest" && !p.way) {
    if (p.hand < 1) p.hand = 0
    else if (p.hand > n - 1) p.hand = n
  }

  const startEdge = Math.PI * clamp(p.hand / 2.2, 0, 1)
  const endEdge = Math.PI * (1 - clamp((n - p.hand) / 2.2, 0, 1))
  let busy = 0
  for (let r = 0; r < ROWS; r++) {
    const o = r * n
    // The hand holds one height of the sheet. Other rows feel the pull through the paper.
    const d = (r / (ROWS - 1) - p.grip) / 0.42
    const near = 0.22 + 0.78 * Math.exp(-d * d)
    const [spot, free] = aim(p, r)
    const gap = spot - turned(p, r)
    const over = Math.abs(gap) > free ? gap - Math.sign(gap) * free : 0
    const pull = near * clamp(over * 80, -560, 560)
    for (let i = 0; i < n; i++) {
      const k = o + i
      const q = a[k]
      const l = i ? a[k - 1] : startEdge
      const g = i < n - 1 ? a[k + 1] : endEdge
      let t = -STIFF * (0.92 + 0.16 * noise(i)) * Math.sin(2 * q) + SPREAD * (l + g - 2 * q) + pull * Math.sin(q)
      if (r) t += TWIST * (a[k - n] - q)
      if (r < ROWS - 1) t += TWIST * (a[k + n] - q)
      // Paper on paper: a nearly still pleat needs a real push to start again.
      if (Math.abs(v[k]) < 0.03 && Math.abs(t) < 24) v[k] = 0
      else v[k] = (v[k] + t * STEP) / (1 + DAMP * STEP)
    }
  }
  for (let k = 0; k < a.length; k++) {
    a[k] += v[k] * STEP
    const lo = stop(k % n)
    // A pleat that lands bounces once or twice, then lies still.
    if (a[k] < lo) {
      a[k] = lo
      v[k] = v[k] < -0.9 ? -v[k] * 0.18 : 0
    } else if (a[k] > Math.PI - lo) {
      a[k] = Math.PI - lo
      v[k] = v[k] > 0.9 ? -v[k] * 0.18 : 0
    }
    busy = Math.max(busy, Math.abs(v[k]))
  }
  return busy
}

/** Moves the sheet by real time in fixed steps, so every screen gets the same motion. */
function runPaper(p: Paper, dt: number) {
  p.spare = Math.min(p.spare + dt, 0.06)
  let busy = p.mode === "rest" ? 0 : 1
  while (p.spare >= STEP) {
    p.spare -= STEP
    busy = Math.max(busy, stepPaper(p))
  }
  return busy
}
// #endregion

/* ------------------------------------------------------------ WebGL2 */

const rgb = (hex: string) => {
  const h = hex.replace("#", "")
  const f = h.length === 3 ? h.replace(/./g, "$&$&") : h
  return [0, 2, 4].map((i) => (parseInt(f.slice(i, i + 2), 16) || 0) / 255)
}

/** Pleat length in strips. Longer than one, so each pleat covers the start of the next. */
const LONG = 1.6
/** Width of the whole sheet in strips: n + 1 strips and the overhang at both ends. */
const across = (n: number) => n + 1 + 2 * (LONG - 1)
const LIGHT = (() => {
  const v = [-0.52, 0.5, 0.86]
  const m = Math.hypot(...v)
  return v.map((x) => x / m)
})()

const COMMON = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
uniform sampler2D ANG;uniform vec2 S;uniform float P,D,TH;uniform vec3 L;uniform mat4 LM;uniform vec2 V;uniform vec2 C;
const float PI=3.14159265,OVER=${(LONG - 1).toFixed(3)};
`
/* Where a point of a pleat is: s along the pleat, y down the sheet (0 to 1). */
const FOLD = `
vec2 ang(int i,float y){
  float q=y*${(ROWS - 1).toFixed(1)},f=floor(q);float t=q-f;int r=int(f);
  vec2 a=texelFetch(ANG,ivec2(i,max(r-1,0)),0).xy,b=texelFetch(ANG,ivec2(i,min(r,${ROWS - 1})),0).xy,
  c=texelFetch(ANG,ivec2(i,min(r+1,${ROWS - 1})),0).xy,d=texelFetch(ANG,ivec2(i,min(r+2,${ROWS - 1})),0).xy;
  return b+.5*t*(c-a+t*(2.*a-5.*b+4.*c-d+t*(3.*(b-c)+d-a)));
}
/* The free edge trails the fold when it moves and droops when it leans. */
vec2 bent(vec2 a){return vec2(a.x+.16*sin(2.*a.x)-a.y*-.012,-.42*sin(2.*a.x)-clamp(a.y*.034,-.8,.8));}
vec2 arc(vec2 b,float s){
  if(abs(b.y)<.004)return vec2(cos(b.x),sin(b.x))*s;
  float e=b.x+b.y*s;return vec2(sin(e)-sin(b.x),cos(b.x)-cos(e))/b.y;
}
`
const CAMERA = `
vec4 cam(vec3 p){float w=(D-p.z)/D;vec2 q=(p.xy+C)/V*2.;return vec4(q,-p.z/900.*w,w);}
`
const LEAF_VERT = COMMON + FOLD + CAMERA + `
layout(location=0)in vec4 A;// s, y, along, across
uniform float N,PASS;
out vec3 W;out vec3 Nn;out vec2 UV;out vec2 BU;out float E;out float AO;out float FACE;
void main(){
  int i=gl_InstanceID;float y=A.y,s=A.x;
  vec2 b=bent(ang(i,y)),p=arc(b,s);float th=b.x+b.y*s;
  vec2 t=vec2(cos(th),sin(th)),n=vec2(-t.y,t.x),o=t*A.z+n*A.w;
  vec2 up=arc(bent(ang(i,max(y-.02,0.))),s),dn=arc(bent(ang(i,min(y+.02,1.))),s);
  float dy=min(y+.02,1.)-max(y-.02,0.);vec2 tw=(up-dn)*P/(dy*S.y);
  float at=(float(i)+1.+OVER)*P,hx=at-S.x*.5;
  W=vec3(hx+p.x*P+o.x*TH,(.5-y)*S.y,max(p.y*P,0.)+o.y*TH+1.2);
  Nn=normalize(vec3(o.x,-dot(tw,o),o.y));
  FACE=A.w;E=(${LONG.toFixed(3)}-s)*P;
  UV=vec2((at+s*P)/S.x,y);BU=vec2((at-s*P)/S.x,y);
  // How much open sky this point sees past the next pleat on its side.
  float side=A.w>=0.?-1.:1.;int j=i+int(side);
  float open=1.;
  if(j>=0&&j<int(N)){
    vec2 q=arc(bent(ang(j,y)),${LONG.toFixed(3)})+vec2(side,0)-p;
    float al=atan(q.y,q.x);
    if(al<-PI*.5)al+=2.*PI;
    open=side<0.?.5-.5*cos(clamp(al-th,0.,PI)):.5-.5*cos(clamp(th-al,0.,PI));
  }
  AO=mix(open,1.,smoothstep(.2,.0,min(th,PI-th))*.4);
  gl_Position=PASS<.5?LM*vec4(W,1):cam(W);
}`
const FLAT_VERT = COMMON + CAMERA + `
layout(location=0)in vec4 A;uniform float N,PASS,TABLE;
out vec3 W;out vec3 Nn;out vec2 UV;out vec2 BU;out float E;out float AO;out float FACE;
void main(){
  W=TABLE>.5?vec3((A.xy-.5)*(S+vec2(2400)),-7.):vec3((A.x-.5)*S.x,(.5-A.y)*S.y,0);
  Nn=vec3(0,0,1);UV=BU=vec2(W.x/S.x+.5,A.y);E=9.;AO=1.;FACE=0.;
  gl_Position=PASS<.5?LM*vec4(W,1):cam(W);
}`
const NONE = `#version 300 es
precision highp float;void main(){}`
const PAINT = COMMON + FOLD + `
in vec3 W;in vec3 Nn;in vec2 UV;in vec2 BU;in float E;in float AO;in float FACE;out vec4 o;
uniform sampler2D TA,TB;uniform sampler2DShadow SH;uniform sampler2D SD;
uniform vec3 BG,AC;uniform float N,TABLE,LEAF;uniform vec4 CA,CB;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float shade(vec3 w,vec3 n){
  vec4 q=LM*vec4(w+n*1.1,1);vec3 c=q.xyz*.5+.5;
  float r0=hash(floor(gl_FragCoord.xy))*.9,near=0.,cnt=0.;
  vec2 px=1./vec2(textureSize(SD,0));
  for(int i=0;i<10;i++){float r=sqrt((float(i)+.5)/10.)*13.,a=float(i)*2.4+r0;float z=texture(SD,c.xy+vec2(cos(a),sin(a))*r*px).r;if(z<c.z-.0006){near+=z;cnt+=1.;}}
  if(cnt<.5)return 1.;
  float R=clamp((c.z-near/cnt)*150.,.9,11.),s=0.;
  for(int i=0;i<20;i++){float r=sqrt((float(i)+.5)/20.)*R,a=float(i)*2.4+r0;s+=texture(SH,vec3(c.xy+vec2(cos(a),sin(a))*r*px,c.z-.0004));}
  return s/20.;
}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
void main(){
  vec3 n=normalize(Nn);
  vec3 sun=vec3(1.,.965,.9)*1.5,sky=vec3(.90,.95,1.)*.62;
  float ref=dot(sun*L.z+sky,vec3(.333));
  if(TABLE>.5){
    vec2 g=gl_FragCoord.xy/vec2(textureSize(SD,0));
    float sh=shade(W,n);
    // The sheet also dims the table close to its own edge.
    vec2 e=abs(W.xy+vec2(-3,5))-S*.5;float dd=length(max(e,0.))+min(max(e.x,e.y),0.);
    float amb=1.-.42*exp(-max(dd,0.)/13.);
    vec3 c=lin(BG)*(sun*L.z*sh+sky*amb)/ref*mix(1.03,.93,smoothstep(-.6,.6,(W.x-W.y)/S.x));
    o=vec4(pow(c,vec3(1./2.2))+(hash(gl_FragCoord.xy)-.5)*.008,1);return;
  }
  float cx=UV.x*S.x/P-OVER,cell=clamp(floor(cx),0.,N);cx-=cell;
  bool first=LEAF>.5?FACE>0.:cell<1.;
  vec2 ua=CA.xy+clamp(UV,0.,1.)*CA.zw,ub=CB.xy+clamp(BU,0.,1.)*CB.zw;
  vec3 a=texture(TA,ua).rgb,b=texture(TB,ub).rgb;
  vec3 alb=lin(first?a:b),other=lin(first?b:a);
  float ao=AO,fib=soft(W.xy*vec2(.9,.55))+.5*soft(W.xy*vec2(2.1,1.3)+7.)-.75;
  if(LEAF<.5){
    bool lining=cell>=1.&&cell<N;
    if(lining)alb=lin(AC);
    // Sky seen from the bed between two standing pleats.
    float y=UV.y;int i=int(cell);
    float l=PI,r=0.;
    if(i>0&&i<=int(N)){vec2 q=arc(bent(ang(i-1,y)),${LONG.toFixed(3)})-vec2(cx,0);l=atan(q.y,q.x);}
    if(i<int(N)){vec2 q=arc(bent(ang(i,y)),${LONG.toFixed(3)})+vec2(1.-cx,0);r=atan(q.y,q.x);}
    ao=clamp(.5*(cos(max(r,0.))-cos(l)),.03,1.);
    // Photo strips that are part of the bed lie at the same slope as the pleats beside them.
    if(!lining){n=normalize(vec3(cell<1.?-${LIFT}:${LIFT},0,1));}
  }else{
    // The print is worn off along the fold, and the cut paper shows.
    float w=smoothstep(1.5,.1,E+(soft(vec2(W.y*.11,FACE*9.))-.5)*.9);
    alb=mix(alb,vec3(.86,.85,.82),w*mix(.8,.28,smoothstep(.93,.995,n.z)));
  }
  n=normalize(n+vec3(fib,-fib,0)*.012);
  float nl=dot(n,L),sh=nl>0.?shade(W,n):0.;
  vec3 light=sun*max(nl,0.)*sh+sky*ao*(.72+.28*n.z);
  // Light coming through the paper, tinted by the picture on the other side.
  if(LEAF>.5)light+=sun*max(-nl,0.)*.16*(.4+other);
  vec3 c=alb*light/ref;
  vec3 h=normalize(L+vec3(0,0,1));
  c+=pow(max(dot(n,h),0.),26.)*.05*sh*sun;
  c*=1.+fib*.045;
  o=vec4(pow(max(c,0.),vec3(1./2.2)),1);
}`

type Box = { x: number; y: number; w: number; h: number }
type Painter = { size: (W: number, H: number, sheet: Box, dpr: number) => void; draw: (p: Paper) => void; stop: () => void }
type Look = { a: HTMLImageElement; b: HTMLImageElement; background: string; accent: string }

/** Which part of a photo fills the sheet, as offset and size from 0 to 1. */
function crop(im: HTMLImageElement, w: number, h: number) {
  const k = Math.max(w / im.width, h / im.height)
  const sw = w / (im.width * k)
  const sh = h / (im.height * k)
  return [(1 - sw) / 2, (1 - sh) / 2, sw, sh]
}

function glPainter(cv: HTMLCanvasElement, look: Look): Painter | null {
  const gl = cv.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" })
  if (!gl) return null
  const make = (vert: string, frag: string) => {
    const p = gl.createProgram()!
    for (const [type, text] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as [number, string][]) {
      const s = gl.createShader(type)!
      gl.shaderSource(s, text)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s))
      gl.attachShader(p, s)
    }
    gl.linkProgram(p)
    const seen = new Map<string, WebGLUniformLocation | null>()
    return {
      p,
      u: (name: string) => {
        if (!seen.has(name)) seen.set(name, gl.getUniformLocation(p, name))
        return seen.get(name) ?? null
      },
    }
  }
  const leaf = make(LEAF_VERT, PAINT)
  const flat = make(FLAT_VERT, PAINT)
  const leafShadow = make(LEAF_VERT, NONE)
  const flatShadow = make(FLAT_VERT, NONE)
  if (!gl.getProgramParameter(leaf.p, gl.LINK_STATUS) || !gl.getProgramParameter(flat.p, gl.LINK_STATUS)) return null

  // One pleat: up the printed side, round the fold, down the other side.
  const ring: number[][] = []
  const SEG = 9
  for (let i = 0; i <= SEG; i++) ring.push([(LONG * i) / SEG, 0, 1])
  for (const t of [0.25, 0.5, 0.75]) ring.push([LONG, Math.sin(t * Math.PI), Math.cos(t * Math.PI)])
  for (let i = SEG; i >= 0; i--) ring.push([(LONG * i) / SEG, 0, -1])
  const TALL = 28
  const pts: number[] = []
  const idx: number[] = []
  for (let y = 0; y <= TALL; y++) for (const r of ring) pts.push(r[0], y / TALL, r[1], r[2])
  for (let y = 0; y < TALL; y++)
    for (let i = 0; i < ring.length - 1; i++) {
      const k = y * ring.length + i
      const d = k + ring.length
      idx.push(k, k + 1, d, d, k + 1, d + 1)
    }
  const mesh = (data: number[], list: number[]) => {
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(list), gl.STATIC_DRAW)
    return vao
  }
  const leafMesh = mesh(pts, idx)
  const quad = mesh([0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0], [0, 1, 2, 2, 1, 3])

  const photo = (unit: number, im: HTMLImageElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const ext = gl.getExtension("EXT_texture_filter_anisotropic")
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  }
  photo(0, look.a)
  photo(1, look.b)
  gl.activeTexture(gl.TEXTURE2)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)

  // The light's own view of the sheet, for shadows.
  const SW = 2048
  const depth = gl.createTexture()
  gl.activeTexture(gl.TEXTURE3)
  gl.bindTexture(gl.TEXTURE_2D, depth)
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SW, SW)
  gl.activeTexture(gl.TEXTURE4)
  gl.bindTexture(gl.TEXTURE_2D, depth)
  const sampler = (unit: number, compare: boolean) => {
    const s = gl.createSampler()!
    const f = compare ? gl.LINEAR : gl.NEAREST
    gl.samplerParameteri(s, gl.TEXTURE_MIN_FILTER, f)
    gl.samplerParameteri(s, gl.TEXTURE_MAG_FILTER, f)
    gl.samplerParameteri(s, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.samplerParameteri(s, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    if (compare) {
      gl.samplerParameteri(s, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
      gl.samplerParameteri(s, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL)
    }
    gl.bindSampler(unit, s)
  }
  sampler(3, true)
  sampler(4, false)
  const target = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, target)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0)
  gl.drawBuffers([gl.NONE])
  gl.readBuffer(gl.NONE)
  gl.enable(gl.DEPTH_TEST)

  let W = 1, H = 1, box: Box = { x: 0, y: 0, w: 1, h: 1 }
  let packed = new Float32Array(0)
  const dress = (g: { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }, n: number, pass: number) => {
    gl.useProgram(g.p)
    const pitch = box.w / across(n)
    gl.uniform1i(g.u("ANG"), 2)
    gl.uniform2f(g.u("S"), box.w, box.h)
    gl.uniform1f(g.u("P"), pitch)
    gl.uniform1f(g.u("D"), Math.max(box.w * 1.25, 700))
    gl.uniform1f(g.u("TH"), 0.95)
    gl.uniform3fv(g.u("L"), LIGHT)
    gl.uniform2f(g.u("V"), W, H)
    gl.uniform2f(g.u("C"), box.x + box.w / 2 - W / 2, H / 2 - box.y - box.h / 2)
    gl.uniform1f(g.u("N"), n)
    gl.uniform1f(g.u("PASS"), pass)
    // Straight-down light view: x and y are sheared by height, so flat paper keeps its place.
    const sx = 2 / (box.w + 260), sy = 2 / (box.h + 260), sz = 1 / 400
    gl.uniformMatrix4fv(g.u("LM"), false, [
      sx, 0, 0, 0,
      0, sy, 0, 0,
      (-LIGHT[0] / LIGHT[2]) * sx, (-LIGHT[1] / LIGHT[2]) * sy, -sz, 0,
      0, 0, 0, 1,
    ])
    if (!pass) return
    gl.uniform1i(g.u("TA"), 0)
    gl.uniform1i(g.u("TB"), 1)
    gl.uniform1i(g.u("SH"), 3)
    gl.uniform1i(g.u("SD"), 4)
    gl.uniform4fv(g.u("CA"), crop(look.a, box.w, box.h))
    gl.uniform4fv(g.u("CB"), crop(look.b, box.w, box.h))
    gl.uniform3fv(g.u("BG"), rgb(look.background))
    gl.uniform3fv(g.u("AC"), rgb(look.accent))
    gl.uniform1f(g.u("LEAF"), g === leaf ? 1 : 0)
  }
  return {
    size(w, h, sheet, dpr) {
      W = w
      H = h
      box = sheet
      cv.width = Math.round(w * dpr)
      cv.height = Math.round(h * dpr)
    },
    draw(p) {
      if (gl.isContextLost()) return
      const n = p.n
      if (packed.length !== n * ROWS * 2) packed = new Float32Array(n * ROWS * 2)
      for (let k = 0; k < p.a.length; k++) {
        packed[k * 2] = p.a[k]
        packed[k * 2 + 1] = p.v[k]
      }
      gl.activeTexture(gl.TEXTURE2)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, n, ROWS, 0, gl.RG, gl.FLOAT, packed)
      gl.bindFramebuffer(gl.FRAMEBUFFER, target)
      gl.viewport(0, 0, SW, SW)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      dress(leafShadow, n, 0)
      gl.bindVertexArray(leafMesh)
      gl.drawElementsInstanced(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0, n)
      dress(flatShadow, n, 0)
      gl.bindVertexArray(quad)
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0)

      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, cv.width, cv.height)
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT)
      dress(leaf, n, 1)
      gl.bindVertexArray(leafMesh)
      gl.drawElementsInstanced(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0, n)
      dress(flat, n, 1)
      gl.bindVertexArray(quad)
      for (const table of [0, 1]) {
        gl.uniform1f(flat.u("TABLE"), table)
        gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0)
      }
    },
    stop: () => void gl.getExtension("WEBGL_lose_context")?.loseContext(),
  }
}

/* ------------------------------------------------------------ no WebGL */

/** The same sheet on a 2D canvas: photo strips squeezed and shaded by their angle. */
function flatPainter(cv: HTMLCanvasElement, look: Look): Painter | null {
  const g = cv.getContext("2d")
  if (!g) return null
  let W = 1, H = 1, box: Box = { x: 0, y: 0, w: 1, h: 1 }, k = 1
  const fit = (im: HTMLImageElement) => {
    const c = document.createElement("canvas")
    c.width = Math.max(1, Math.round(box.w * k))
    c.height = Math.max(1, Math.round(box.h * k))
    const [x, y, w, h] = crop(im, box.w, box.h)
    const q = c.getContext("2d")!
    q.imageSmoothingQuality = "high"
    q.drawImage(im, x * im.width, y * im.height, w * im.width, h * im.height, 0, 0, c.width, c.height)
    return c
  }
  let A: HTMLCanvasElement | null = null
  let B: HTMLCanvasElement | null = null
  // Ready-made fades: dark of the fold, light on the free edge (each both ways round), cast shadow.
  const fade = (ink: string, alpha: (t: number) => number) => {
    const c = document.createElement("canvas")
    c.width = 64
    c.height = 2
    const f = c.getContext("2d")!
    for (let x = 0; x < 64; x++) {
      f.fillStyle = "rgba(" + ink + "," + Math.max(0, alpha((x + 0.5) / 64)).toFixed(3) + ")"
      f.fillRect(x, 0, 1, 2)
    }
    return c
  }
  const DARK = "10,10,16"
  const PALE = "255,252,244"
  const folds = [fade(DARK, (t) => 1 - t / 0.55), fade(DARK, (t) => 1 - (1 - t) / 0.55)]
  const edges = [fade(PALE, (t) => (t - 0.95) / 0.05), fade(PALE, (t) => (0.05 - t) / 0.05)]
  const under = fade(DARK, (t) => 1 - t)
  const at = (p: Paper, i: number, y: number) => {
    const q = y * (ROWS - 1)
    const r = Math.min(ROWS - 2, Math.floor(q))
    const t = q - r
    const e = t * t * (3 - 2 * t)
    return p.a[r * p.n + i] * (1 - e) + p.a[(r + 1) * p.n + i] * e
  }
  return {
    size(w, h, sheet, dpr) {
      W = w
      H = h
      box = sheet
      k = dpr
      cv.width = Math.round(w * dpr)
      cv.height = Math.round(h * dpr)
      A = fit(look.a)
      B = fit(look.b)
    },
    draw(p) {
      if (!A || !B) return
      const n = p.n
      const pitch = box.w / across(n)
      const long = pitch * LONG
      const far = Math.max(box.w * 1.25, 700)
      const mid = box.x + box.w / 2
      const mlv = box.y + box.h / 2
      g.setTransform(k, 0, 0, k, 0, 0)
      g.globalAlpha = 1
      g.fillStyle = look.background
      g.fillRect(0, 0, W, H)
      g.save()
      g.shadowColor = "rgba(20,18,16,.42)"
      g.shadowBlur = 26 * k
      g.shadowOffsetX = 9 * k
      g.shadowOffsetY = 12 * k
      g.fillStyle = look.accent
      g.fillRect(box.x, box.y, box.w, box.h)
      g.restore()
      const strip = (im: HTMLCanvasElement, from: number) =>
        g.drawImage(im, from * k, 0, long * k, im.height, box.x + from, box.y, long, box.h)
      strip(A, 0)
      strip(B, box.w - long)
      // Pleats that lie to the left overlap leftwards, the others rightwards, so draw each side from its far end in.
      const order: number[] = []
      for (let i = 0; i < n; i++) if (at(p, i, 0.5) > Math.PI / 2) order.push(i)
      for (let i = n - 1; i >= 0; i--) if (at(p, i, 0.5) <= Math.PI / 2) order.push(i)
      const moving = (i: number) => {
        for (let r = 0; r < ROWS; r++) if (Math.min(p.a[r * n + i], Math.PI - p.a[r * n + i]) > LIFT * 1.6) return true
        return false
      }
      // Bands share their edges, so no bed shows between them where the pleat twists.
      const edge = (i: number, y: number) => {
        const z = Math.sin(at(p, i, y)) * long
        return Math.round((mlv + (box.y + y * box.h - mlv) * (1 + (far / (far - z) - 1) * 0.6)) * k) / k
      }
      for (const i of order) {
        const hinge = (i + LONG) * pitch
        const bands = moving(i) ? Math.ceil(box.h / 3) : 1
        for (let b = 0; b < bands; b++) {
          const y0 = b / bands
          const y1 = (b + 1) / bands
          const q = at(p, i, (y0 + y1) / 2)
          const right = q <= Math.PI / 2
          const im = right ? A : B
          const z = Math.sin(q) * long
          const grow = far / (far - z)
          const hx = box.x + hinge
          const tx = mid + (hx + Math.cos(q) * long - mid) * grow
          const x0 = Math.min(hx, tx)
          const w = Math.max(Math.abs(tx - hx), 0.4)
          const top = edge(i, y0)
          const end = Math.max(edge(i, y1), top + 1 / k)
          const src = right ? hinge : hinge - long
          const sx = clamp(src, 0, box.w - 1)
          const sw = Math.min(long, box.w - sx)
          g.globalAlpha = 1
          g.drawImage(im, sx * k, y0 * im.height, sw * k, im.height / bands, x0, top, w, end - top)
          // Angle to the light, and the dark of the fold.
          const nl = (right ? -1 : 1) * Math.sin(q) * LIGHT[0] + Math.abs(Math.cos(q)) * LIGHT[2]
          const lit = 0.42 + 0.58 * Math.max(0, nl / LIGHT[2])
          if (lit < 1) {
            g.fillStyle = "rgba(12,12,18," + (1 - lit).toFixed(3) + ")"
          } else g.fillStyle = "rgba(255,250,240," + Math.min(0.3, (lit - 1) * 0.6).toFixed(3) + ")"
          g.fillRect(x0, top, w, end - top)
          g.globalAlpha = 0.12 + 0.5 * Math.sin(q)
          g.drawImage(folds[right ? 0 : 1], x0, top, w, end - top)
          g.globalAlpha = 0.6
          g.drawImage(edges[right ? 0 : 1], x0, top, w, end - top)
          // Shadow on whatever the free edge hangs over.
          const cast = 3 + z * 0.55
          g.globalAlpha = 0.34
          if (tx + cast < box.x + box.w) g.drawImage(under, tx, top, cast, end - top)
        }
      }
    },
    stop: () => {},
  }
}

/* ------------------------------------------------------------ the component */

const CSS =
  ".pic-root{position:relative;width:100%;overflow:hidden;container-type:size;font-family:'Bricolage Grotesque',ui-sans-serif,system-ui,sans-serif;user-select:none;-webkit-user-select:none}" +
  ".pic-root,.pic-root *{box-sizing:border-box}" +
  ".pic-root canvas{position:absolute;inset:0;width:100%;height:100%;max-width:none;display:block}" +
  // The sheet never gets wider than 2.6 times its height, so wide pages do not crop the photos to a ribbon.
  ".pic-root>*{--pic-top:max(28px,6cqh);--pic-side:max(6cqw,calc(50cqw - 1.3*(100cqh - var(--pic-top) - var(--pic-foot) - 52px)))}" +
  ".pic-sheet{position:absolute;left:var(--pic-side);right:var(--pic-side);top:var(--pic-top);bottom:calc(var(--pic-foot) + 52px);touch-action:pan-y;cursor:grab}" +
  ".pic-root>*{--pic-foot:clamp(64px,17cqh,132px)}" +
  ".pic-root[data-bare]>*{--pic-foot:clamp(12px,3cqh,28px)}" +
  ".pic-root[data-held] .pic-sheet,.pic-root[data-held] .pic-tab{cursor:grabbing}" +
  ".pic-sheet img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;display:block}" +
  ".pic-rail{position:absolute;left:var(--pic-side);right:var(--pic-side);height:44px;bottom:calc(var(--pic-foot) + 4px);pointer-events:none}" +
  ".pic-mark{position:absolute;top:0;left:0;height:44px;width:0;will-change:transform}" +
  ".pic-tab{position:absolute;left:-22px;top:-4px;width:44px;height:48px;padding:0;border:0;background:none;cursor:grab;pointer-events:auto;touch-action:none;outline:none}" +
  ".pic-tab::before{content:'';position:absolute;left:14px;top:0;width:16px;height:34px;background:var(--pic-accent);clip-path:polygon(0 0,100% 0,100% 100%,50% 78%,0 100%)}" +
  ".pic-tab:focus-visible::after{content:'';position:absolute;inset:-1px 6px 2px;border:3px solid currentColor;border-radius:6px}" +
  ".pic-tag{position:absolute;top:3px;height:28px;line-height:28px;white-space:nowrap;font-weight:700;font-size:19px;letter-spacing:-.01em;transition:opacity .25s ease-out}" +
  ".pic-tag[data-side=after]{right:24px}" +
  ".pic-tag[data-side=before]{left:24px}" +
  ".pic-line{position:absolute;left:var(--pic-side);right:var(--pic-side);bottom:0;height:var(--pic-foot);margin:0;display:grid;align-items:center;font-weight:800;font-size:clamp(30px,min(7.4cqw,13cqh),104px);line-height:1;letter-spacing:-.03em}" +
  "@media (prefers-reduced-motion:reduce){.pic-tag{transition:none}}"

const load = (src: string) =>
  new Promise<HTMLImageElement | null>((done) => {
    const im = new Image()
    im.crossOrigin = "anonymous"
    im.onload = () => done(im)
    im.onerror = () => done(null)
    im.src = src
  })

type Control = { send: (to: number) => void; nudge: (by: number) => void }

export default function PleatedImageCompare({
  before = SITE + "pleated-image-compare/before.webp",
  after = SITE + "pleated-image-compare/after.webp",
  beforeAlt = "Before",
  afterAlt = "After",
  beforeLabel = "Before",
  afterLabel = "After",
  label = "Compare the two photos",
  line,
  pleats = 27,
  defaultValue = 45,
  onChange,
  intro = true,
  background = "#dfe3e2",
  ink = "#15191a",
  accent = "#f0431f",
  height = "100svh",
  className,
  style,
}: PleatedImageCompareProps) {
  const root = React.useRef(null as HTMLElement | null)
  const sheet = React.useRef(null as HTMLDivElement | null)
  const mark = React.useRef(null as HTMLDivElement | null)
  const tab = React.useRef(null as HTMLDivElement | null)
  const ctl = React.useRef(null as Control | null)
  const tell = React.useRef(onChange)
  const [ready, setReady] = React.useState(false)
  const start = clamp(defaultValue, 0, 100)

  React.useEffect(() => {
    tell.current = onChange
  })

  React.useEffect(() => {
    if (document.querySelector('link[href="' + FONT_HREF + '"]')) return
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = FONT_HREF
    document.head.append(l)
  }, [])

  React.useEffect(() => {
    const el = root.current
    const bed = sheet.current
    const flag = mark.current
    const thumb = tab.current
    if (!el || !bed || !flag || !thumb) return
    const off = new AbortController()
    const on = { signal: off.signal }
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)")
    let end = () => {}

    Promise.all([before, after].map(load)).then(([a, b]) => {
      if (off.signal.aborted || !a || !b) return
      const look: Look = { a, b, background, accent }
      let cv = document.createElement("canvas")
      let paint = glPainter(cv, look)
      const swap = () => {
        cv.remove()
        cv = document.createElement("canvas")
        paint = flatPainter(cv, look)
        el.prepend(cv)
        cv.setAttribute("aria-hidden", "true")
      }
      if (!paint) swap()
      if (!paint) return
      cv.setAttribute("aria-hidden", "true")
      el.prepend(cv)
      cv.addEventListener("webglcontextlost", () => {
        if (off.signal.aborted) return
        swap()
        size()
      }, on)

      let paper = makePaper(1)
      let W = 0, H = 0, wide = 1, left = 0, raf = 0, last = 0, seen = false, begun = false, told = -1, want = -1
      const pct = () => (turned(paper) / paper.n) * 100

      const show = () => {
        paint?.draw(paper)
        const pitch = wide / across(paper.n)
        // The tab hangs from the pleat that is turning at the bottom edge.
        const x = clamp((turned(paper, ROWS - 1) + LONG - 0.5) * pitch, 0, wide)
        flag.style.transform = "translateX(" + x.toFixed(2) + "px)"
        const tags = flag.querySelectorAll<HTMLElement>(".pic-tag")
        tags[0].style.opacity = x - 24 >= tags[0].offsetWidth ? "1" : "0"
        tags[1].style.opacity = wide - x - 24 >= tags[1].offsetWidth ? "1" : "0"
        const v = Math.round(pct())
        if (v !== told) {
          told = v
          thumb.setAttribute("aria-valuenow", String(v))
          thumb.setAttribute("aria-valuetext", v + "% " + afterLabel + ", " + (100 - v) + "% " + beforeLabel)
          tell.current?.(v)
        }
      }
      const loop = (now: number) => {
        raf = 0
        const busy = runPaper(paper, clamp((now - last) / 1000, 0, 0.06))
        last = now
        show()
        if (seen && busy > 0.02) raf = requestAnimationFrame(loop)
      }
      const wake = () => {
        if (raf || !seen) return
        last = performance.now()
        raf = requestAnimationFrame(loop)
      }
      const size = () => {
        const w = el.clientWidth
        const h = el.clientHeight
        if (!w || !h) return
        W = w
        H = h
        left = bed.offsetLeft
        wide = bed.offsetWidth
        const strips = clamp(Math.min(Math.round(pleats), Math.floor(wide / 22)), 6, 40)
        if (strips - 1 !== paper.n) {
          const share = begun ? (want < 0 ? turned(paper) : want) / paper.n : (intro && !calm.matches ? 0 : start / 100)
          paper = makePaper(strips - 1)
          layPaper(paper, share * paper.n)
          if (begun) want = share * paper.n
        }
        paint?.size(W, H, { x: left, y: bed.offsetTop, w: wide, h: bed.offsetHeight }, Math.min(window.devicePixelRatio || 1, 2))
        show()
      }

      const send = (to: number) => {
        begun = true
        const goal = (want = clamp(to, 0, paper.n))
        if (calm.matches) {
          layPaper(paper, goal)
          show()
          return
        }
        const has = turned(paper)
        paper.way = goal < has ? -1 : 1
        paper.hand = has
        paper.goal = goal
        paper.mode = "sent"
        wake()
      }
      ctl.current = {
        send: (to) => send((to / 100) * paper.n),
        nudge: (by) => {
          const from = want >= 0 ? want : turned(paper)
          send(Math.round(from + by))
        },
      }

      /* Holding the sheet: the hand keeps the point it took hold of. */
      let id = -1, downX = 0, from = 0, moved = 0, lastX = 0
      const down = (e: PointerEvent) => {
        if (e.button || id >= 0) return
        id = e.pointerId
        downX = lastX = e.clientX
        moved = 0
        if (e.currentTarget === thumb) paper.grip = 1
        else paper.grip = clamp((e.clientY - bed.getBoundingClientRect().top) / bed.offsetHeight, 0, 1)
        // The hand takes the sheet where it is at that height.
        paper.hand = from = turned(paper, Math.round(paper.grip * (ROWS - 1)))
        paper.way = 0
        try {
          ;(e.currentTarget as HTMLElement).setPointerCapture(id)
        } catch {}
        el.toggleAttribute("data-held", true)
        begun = true
        paper.goal = paper.hand
        want = -1
        paper.mode = "held"
        paper.speed = 0
        wake()
      }
      const move = (e: PointerEvent) => {
        if (e.pointerId !== id) return
        moved += Math.abs(e.clientX - lastX)
        lastX = e.clientX
        const goal = clamp(from + ((e.clientX - downX) / wide) * across(paper.n), 0, paper.n)
        if (calm.matches) {
          layPaper(paper, goal)
          paper.mode = "held"
          show()
        } else {
          paper.goal = goal
          wake()
        }
      }
      const up = (e: PointerEvent) => {
        if (e.pointerId !== id) return
        id = -1
        el.toggleAttribute("data-held", false)
        paper.mode = calm.matches ? "rest" : "free"
        if (moved < 5 && e.type === "pointerup" && e.currentTarget !== thumb) {
          // A press without a pull turns the sheet up to that point.
          const x = (e.clientX - bed.getBoundingClientRect().left) / wide
          send(x * across(paper.n) - LONG + 0.5)
        }
        wake()
      }
      for (const t of [bed, thumb]) {
        t.addEventListener("pointerdown", down, on)
        t.addEventListener("pointermove", move, on)
        t.addEventListener("pointerup", up, on)
        t.addEventListener("pointercancel", up, on)
      }

      size()
      setReady(true)
      const ro = new ResizeObserver(size)
      ro.observe(el)
      const io = new IntersectionObserver(([e]) => {
        seen = e.isIntersecting
        if (!seen) return
        if (!begun) send((start / 100) * paper.n)
        wake()
      }, { threshold: 0.35 })
      io.observe(el)
      end = () => {
        seen = false
        cancelAnimationFrame(raf)
        ro.disconnect()
        io.disconnect()
        paint?.stop()
        cv.remove()
      }
    })
    return () => {
      off.abort()
      ctl.current = null
      end()
    }
  }, [before, after, background, accent, pleats, start, intro, beforeLabel, afterLabel])

  const key = (e: React.KeyboardEvent) => {
    const c = ctl.current
    if (!c) return
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 4, PageDown: -4 }[e.key]
    if (by) c.nudge(by)
    else if (e.key === "Home") c.send(0)
    else if (e.key === "End") c.send(100)
    else return
    e.preventDefault()
  }

  return (
    <section
      ref={root}
      className={"pic-root" + (className ? " " + className : "")}
      data-bare={line ? undefined : ""}
      style={{ height, backgroundColor: background, color: ink, ["--pic-accent" as string]: accent, ...style }}
    >
      <style>{CSS}</style>
      <div ref={sheet} className="pic-sheet">
        <img src={before} alt={beforeAlt} width={1536} height={872} draggable={false} style={{ maxWidth: "none", opacity: ready ? 0 : 1 }} />
        <img src={after} alt={afterAlt} width={1536} height={872} draggable={false} style={{ maxWidth: "none", opacity: 0 }} />
      </div>
      <div className="pic-rail">
        <div ref={mark} className="pic-mark" style={{ visibility: ready ? "visible" : "hidden" }}>
          <span className="pic-tag" data-side="after">{afterLabel}</span>
          <span className="pic-tag" data-side="before">{beforeLabel}</span>
          <div
            ref={tab}
            className="pic-tab"
            role="slider"
            tabIndex={0}
            aria-label={label}
            aria-orientation="horizontal"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(start)}
            onKeyDown={key}
          />
        </div>
      </div>
      {line ? <p className="pic-line">{line}</p> : null}
    </section>
  )
}
