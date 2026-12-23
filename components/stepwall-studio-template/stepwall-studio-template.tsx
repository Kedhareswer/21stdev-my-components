"use client"

// Stepwall Studio Template
// A studio site built as one wall, seven blocks wide. The wall rises when you arrive,
// every section breaks along it, and pages change when it closes and opens again.

import * as React from "react"

const MEDIA = "https://kedhar-components.pages.dev/stepwall-studio-template/"
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@400;500&display=swap"
const EMAIL = "kedhareswer.12110626@gmail.com"
const EASE = "cubic-bezier(.65,0,.15,1)"

export type StepwallProblem = { tab: string; title: string; body: string; image: string; alt: string }
export type StepwallProject = {
  id: string
  title: string
  client: string
  kind: string
  line: string
  poster: string
  video?: string
  href?: string
  notes: { title: string; body: string }[]
}
export type StepwallField = { name: string; line: string; image: string; alt: string }
export type StepwallLink = { label: string; href: string }

export type StepwallStudioTemplateProps = {
  /** Height of the opening screen. A definite length, never a percentage. */
  height?: string
  /** Play the opening. */
  intro?: boolean
  name?: string
  email?: string
  headline?: string[]
  lede?: string
  ctaLabel?: string
  /** Names pressed into the front blocks. */
  clients?: string[]
  problems?: StepwallProblem[]
  projects?: StepwallProject[]
  fields?: StepwallField[]
  links?: StepwallLink[]
  className?: string
}

const PROBLEMS: StepwallProblem[] = [
  { tab: "It loads late", title: "People leave while the page is still arriving.", body: "I find what holds up the first screen, usually a script or a picture nobody needs yet, and move it out of the way.", image: MEDIA + "p1.webp", alt: "A traveller smiling on a platform while a train rushes past behind her" },
  { tab: "The point is buried", title: "The one thing you want people to do sits under everything else.", body: "I cut the screen back until the main action is the first thing anyone sees, then build it so it stays that way.", image: MEDIA + "p2.webp", alt: "A drawer overflowing with letters, envelopes and an old notebook" },
  { tab: "Forms get dropped", title: "Visitors start the form and give up halfway.", body: "I ask for less, say what went wrong next to the field that caused it, and keep what was already typed.", image: MEDIA + "p3.webp", alt: "A man at a desk looking up from a sheet he is filling in by hand" },
  { tab: "It breaks on phones", title: "The layout was drawn once, for one large screen.", body: "I rebuild it from the small screen up and check it at every width, not only the one in the mock-up.", image: MEDIA + "p4.webp", alt: "A hand holding a phone that shows a simple tiled screen" },
  { tab: "Nothing moves well", title: "It works, but it feels stiff in the hand.", body: "I give each movement a job, then tune it until pressing, dragging and scrolling feel like one material.", image: MEDIA + "p5.webp", alt: "A skateboarder leaning into the curve of a concrete bowl" },
]

const LIVE = "https://kedhar-components.pages.dev/#"
const PROJECTS: StepwallProject[] = [
  {
    id: "project-01", title: "Project 01", client: "Client 1", kind: "Landing hero",
    line: "A curtain of sequins that writes a name on itself, and lets you brush it off again.",
    poster: MEDIA + "work-01.webp", video: MEDIA + "work-01.mp4", href: LIVE + "sequin-wall-hero",
    notes: [
      { title: "The idea", body: "A name you can run your hand across. Moving down turns the sequins to their silver side, moving up turns them back." },
      { title: "How it moves", body: "Each sequin swings over on its thread and sends a ripple through the cloth. Left alone, the curtain tidies itself and writes the name again." },
      { title: "How it is built", body: "One React component drawing with WebGL2. It draws only while it is on screen, and falls back to a still curtain where WebGL2 is missing." },
    ],
  },
  {
    id: "project-02", title: "Project 02", client: "Client 2", kind: "Product story",
    line: "A serum launch told in one pinned scene, from dry pink wall to open water.",
    poster: MEDIA + "work-02.webp", video: MEDIA + "work-02.mp4", href: LIVE + "serum-dive-scroll-hero",
    notes: [
      { title: "The idea", body: "Scrolling fills the room with water. The headline loses its first two letters on the way, and the promise of the product is what is left." },
      { title: "How it moves", body: "The scroll is eased, so the waterline never jumps. The camera pushes in on the bottle while the word re-centres around it." },
      { title: "How it is built", body: "React and CSS, no animation library. The buy button from the last scene docks in the navigation when the story ends." },
    ],
  },
  {
    id: "project-03", title: "Project 03", client: "Client 3", kind: "Portfolio",
    line: "A field of working switches, where the ones that are on spell the name.",
    poster: MEDIA + "work-03.webp", video: MEDIA + "work-03.mp4", href: LIVE + "switchboard-folio-template",
    notes: [
      { title: "The idea", body: "A portfolio for someone who makes controls, so the first screen is made of controls. Drag across them to draw, or to rub out." },
      { title: "How it moves", body: "The board powers up in a diagonal sweep, then the name flips on from left to right. Switches lean towards the pointer." },
      { title: "How it is built", body: "Every switch is drawn on one canvas, laid out around the copy so no text ever sits on a moving part." },
    ],
  },
  {
    id: "project-04", title: "Project 04", client: "Client 4", kind: "Landing hero",
    line: "A name bent over a ring of light, standing still above dark water.",
    poster: MEDIA + "work-04.webp", video: MEDIA + "work-04.mp4", href: LIVE + "event-horizon-hero",
    notes: [
      { title: "The idea", body: "The name is the only thing in the scene that holds still. Everything around it turns." },
      { title: "How it moves", body: "Dust circles the ring and is pushed off course by the pointer. The water mirrors the scene and rings outwards from the cursor." },
      { title: "How it is built", body: "One fragment shader draws the sky, ring and water. It lowers its own resolution on slow machines before it drops a frame." },
    ],
  },
]

const FIELDS: StepwallField[] = [
  { name: "Shops", line: "Product pages that load before the thumb moves on.", image: MEDIA + "f1.webp", alt: "A woman in a heavy wool coat looking down" },
  { name: "Software", line: "Dashboards and sign-up flows people can finish on the first try.", image: MEDIA + "f2.webp", alt: "A woman smiling at her laptop in a cafe" },
  { name: "Health", line: "Booking and intake screens that stay clear when someone is worried.", image: MEDIA + "f3.webp", alt: "A close view of an eye with a window reflected in it" },
  { name: "Travel", line: "Pages that sell a place with movement, and still open on hotel wifi.", image: MEDIA + "f4.webp", alt: "An old stone bridge over a river" },
  { name: "Venues", line: "Menus, hours and tickets, one tap from the first screen.", image: MEDIA + "f5.webp", alt: "Two people passing the lit window of a bar at night" },
]

const LINKS: StepwallLink[] = [
  { label: "GitHub", href: "https://github.com/Kedhareswer" },
  { label: "21st.dev", href: "https://21st.dev/@kedhareswer" },
  { label: "All components", href: "https://kedhar-components.pages.dev/" },
]

const NAV = [
  { id: "problems", label: "Problems" },
  { id: "method", label: "Method" },
  { id: "work", label: "Work" },
  { id: "fields", label: "Who for" },
]

// #region stepwall-logic
/* Pure helpers. Lifted out and run by tests/stepwall-studio-template.test.mjs. */
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeO = (t: number) => 1 - Math.pow(1 - t, 3)
/** Frame-rate independent approach to a target. */
const damp = (a: number, b: number, tau: number, dt: number) => a + (b - a) * (1 - Math.exp(-dt / tau))
/** One of seven columns inside a shared 0..1 progress: later columns start later, all of them end by 1. */
const colAt = (p: number, order: number, spread: number) => clamp((p - (order / 6) * spread) / (1 - spread), 0, 1)
/** Which card a drag lands on: the nearest, or the next one along when it was thrown. */
const snapTo = (x: number, v: number, stops: number[]) => {
  const aim = x + v * 0.18
  let best = 0
  for (let i = 1; i < stops.length; i++) if (Math.abs(stops[i] - aim) < Math.abs(stops[best] - aim)) best = i
  return best
}
/** Shares of a total, for the branch widths. */
const shares = (n: number[]) => {
  const t = n.reduce((a, b) => a + b, 0)
  return n.map((v) => (t ? v / t : 0))
}
// #endregion

// ---------------------------------------------------------------------------
// One animation frame for the whole page. Sections join it only while on screen.
// ---------------------------------------------------------------------------
type Tick = (dt: number, now: number) => void
const ticks = new Set<Tick>()
let raf = 0
let last = 0
const loop = () => {
  const now = performance.now()
  const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05)
  last = now
  ticks.forEach((t) => t(dt, now))
  raf = ticks.size ? requestAnimationFrame(loop) : 0
}
const addTick = (t: Tick) => {
  ticks.add(t)
  if (!raf) {
    last = performance.now()
    raf = requestAnimationFrame(loop)
  }
  return () => {
    ticks.delete(t)
  }
}
/** Run a tick only while the element is near the screen. */
const tickWhileSeen = (el: Element, t: Tick, margin = "10%") => {
  let off = null as null | (() => void)
  const io = new IntersectionObserver(
    (es) => {
      const on = es[es.length - 1].isIntersecting
      if (on && !off) off = addTick(t)
      if (!on && off) {
        off()
        off = null
      }
    },
    { rootMargin: margin + " 0px" },
  )
  io.observe(el)
  return () => {
    io.disconnect()
    off?.()
  }
}

const reducedNow = () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
function useReduced() {
  const [r, setR] = React.useState(false)
  React.useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)")
    const f = () => setR(m.matches)
    f()
    m.addEventListener("change", f)
    return () => m.removeEventListener("change", f)
  }, [])
  return r
}
/** True from the first time the element is well on screen. */
function useSeen(ref: { current: Element | null }, margin = "-18%") {
  const [seen, setSeen] = React.useState(false)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setSeen(true), { rootMargin: "0px 0px " + margin + " 0px" })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, margin])
  return seen
}
function useOnScreen(ref: { current: Element | null }) {
  const [on, setOn] = React.useState(false)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver((es) => setOn(es[es.length - 1].isIntersecting), { rootMargin: "-20% 0px" })
    io.observe(el)
    return () => io.disconnect()
  }, [ref])
  return on
}
/** The element that scrolls the page: the window, or a scrolling box the page sits in. */
const scrollerOf = (el: Element) => {
  let n = el.parentElement
  while (n && n !== document.body && n !== document.documentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight + 1) return n
    n = n.parentElement
  }
  return (document.scrollingElement || document.documentElement) as HTMLElement
}

// ---------------------------------------------------------------------------
// The wall: 7 x 5 rounded blocks, raw WebGL2, no textures but the client names.
// ---------------------------------------------------------------------------

const COLS = 7
const ROWS = 5
const BW = 1.5
const BD = 0.66
const PITCH = 0.92

// 0 stone, 1 green glass, 2 warm lit stone
const KIND = [
  0, 1, 0, 0, 1, 0, 0,
  0, 2, 0, 1, 0, 0, 1,
  1, 0, 1, 0, 0, 1, 0,
  0, 0, 0, 0, 1, 0, 0,
  0, 1, 0, 0, 0, 0, 1,
]
const REST = [
  1.72, 1.3, 1.86, 1.5, 1.24, 1.7, 1.46,
  1.64, 1.96, 1.72, 1.4, 1.84, 1.56, 1.32,
  1.96, 1.66, 2.02, 1.78, 1.5, 1.92, 1.7,
  2.08, 1.72, 1.94, 2.1, 1.7, 2.04, 1.82,
  1.92, 2.2, 1.9, 2.14, 1.96, 2.24, 1.9,
]
// how tall the front seven stand while the count runs
const COUNT_H = [1.5, 2.7, 2.1, 3.7, 2.9, 4.5, 3.4]
const RISE_ORDER = [2, 0, 4, 1, 5, 3, 6]

const WALL_VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aCorner;
layout(location=1) in vec3 aNormal;
uniform vec4 uB[35];
uniform vec3 uRight, uUp, uBack, uTarget;
uniform vec4 uProj;
uniform vec2 uOff;
out vec3 vP; out vec3 vN; out vec2 vUV; flat out int vI;
void main(){
  vec4 b = uB[gl_InstanceID];
  float r = 0.035;
  vec3 h = vec3(${(BW / 2 - 0.012).toFixed(4)}, (b.z + 5.0) * 0.5, ${(BD / 2).toFixed(4)});
  vec3 c = vec3(b.x, b.z - h.y, b.y);
  vec3 p = c + aCorner * (h - r) + aNormal * r;
  vP = p; vN = aNormal; vI = gl_InstanceID;
  vUV = vec2((p.x - c.x) / h.x * 0.5 + 0.5, b.z - p.y);
  vec3 q = p - uTarget;
  vec3 e = vec3(dot(q, uRight), dot(q, uUp), dot(q, uBack));
  float w = uProj.z - e.z;
  float on = step(0.001, b.z);
  gl_Position = vec4(e.x * uProj.x + uOff.x * w, e.y * uProj.y + uOff.y * w, (w - 30.0) * 0.04 * w, w) * on + vec4(9.0, 9.0, 9.0, 1.0) * (1.0 - on);
}`

const WALL_FS = `#version 300 es
precision highp float;
in vec3 vP; in vec3 vN; in vec2 vUV; flat in int vI;
uniform vec4 uB[35];
uniform vec3 uBack;
uniform vec4 uPtr;
uniform float uSwing, uTime;
uniform sampler2D uTxt;
out vec4 o;
const float X0 = ${((-COLS * BW) / 2).toFixed(3)};
float hAt(int c, int r){ return (c < 0 || c > 6 || r < 0 || r > 4) ? -9.0 : uB[r * 7 + c].z; }
float kAt(int c, int r){ return (c < 0 || c > 6 || r < 0 || r > 4) ? 0.0 : uB[r * 7 + c].w; }
// the light comes from the left, so only the three columns to the left can stand in its way:
// walk to each one's near edge and compare heights there. Exact, so the shadow edge has no grain.
float shade(vec3 p, vec3 l, int c){
  float s = 1.0;
  for (int i = 1; i <= 3; i++){
    float t = max((X0 + float(c - i + 1) * ${BW.toFixed(2)} - p.x) / l.x, 0.0);
    float y = p.y + l.y * t, rz = -(p.z + l.z * t) / ${PITCH.toFixed(2)};
    float ri = floor(rz + 0.5), w = 0.02 + 0.10 * t;
    float cover = 1.0 - smoothstep(${(BD / 2 / PITCH - 0.02).toFixed(4)}, ${(BD / 2 / PITCH + 0.02).toFixed(4)} + 0.10 * t, abs(rz - ri));
    s = min(s, 1.0 - cover * smoothstep(y - w, y + w, hAt(c - i, int(ri))));
  }
  return s;
}
vec3 glow(float k){ return k > 1.5 ? vec3(1.0, 0.62, 0.36) : (k > 0.5 ? vec3(0.03, 0.80, 0.20) : vec3(0.0)); }
void main(){
  vec3 n = normalize(vN), v = uBack;
  int c = vI % 7, r = vI / 7;
  float k = uB[vI].w, H = uB[vI].z, y = vP.y;
  float top = smoothstep(0.35, 0.95, n.y);
  float front = clamp(n.z, 0.0, 1.0), side = clamp(n.x, 0.0, 1.0);
  float jit = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  vec3 L = normalize(vec3(-0.52, 0.80, 0.16));
  float sh = shade(vP + n * 0.01, L, c);

  // contact shade: how far this point stands clear of the block in front and beside it
  float hf = hAt(c, r - 1), hs = hAt(c + 1, r), hl = hAt(c - 1, r), hb = hAt(c, r + 1);
  float gap = ${(PITCH - BD).toFixed(3)};
  float clearF = smoothstep(-0.25, 1.15, y - hf);
  float clearS = smoothstep(-0.05, 0.7, y - hs);
  float lx = (vUV.x) * ${BW.toFixed(2)}, rx = (1.0 - vUV.x) * ${BW.toFixed(2)};
  float aoT = 1.0 - 0.55 * step(H + 0.02, hl) * exp(-lx / 0.22) - 0.4 * step(H + 0.02, hs) * exp(-rx / 0.2);

  // light that neighbours throw: green glass and the warm block
  vec3 bounce = glow(kAt(c, r - 1)) * front * exp(-max(y - hf, 0.0) / 0.34) * 0.36;
  bounce += glow(kAt(c - 1, r)) * exp(-lx / 0.30) * (front * step(0.0, 1.0) * 0.22 + top * step(H + 0.02, hl) * 0.7);
  bounce += glow(kAt(c + 1, r)) * exp(-rx / 0.34) * (front * 0.22 + top * step(H + 0.02, hs) * 0.7);
  bounce += glow(kAt(c + 1, r)) * side * exp(-max(y - hs, 0.0) / 0.3) * 0.5;

  // a big softbox above left, a warm floor card low left, teal night to the right
  float u = vUV.x, d = vUV.y;
  float soft = smoothstep(1.15, -0.15, u + d * 0.22);
  vec3 faceF = mix(vec3(0.0045, 0.0170, 0.0135), vec3(0.235, 0.205, 0.120), soft * soft * (0.30 + 0.70 * exp(-d * 0.75)));
  faceF += vec3(0.15, 0.085, 0.030) * smoothstep(0.3, 1.8, d) * smoothstep(0.75, 0.0, u) * 0.6;
  faceF += vec3(0.004, 0.030, 0.024) * smoothstep(0.6, 1.0, u) * exp(-d * 0.9);
  vec3 faceS = mix(vec3(0.012, 0.035, 0.03), vec3(0.03, 0.09, 0.07), exp(-d * 1.8));
  vec3 lit = mix(vec3(1.06, 1.05, 1.0), vec3(0.50, 0.47, 0.38), smoothstep(0.25, 1.15, u + clamp((-vP.z - float(r) * 0.92) * 0.25, -0.2, 0.2))) * (0.16 + 0.90 * sh) * aoT;
  vec3 col = lit * top + (faceF * clearF * front + faceS * clearS * side) * (1.0 - top);

  if (k > 0.5 && k < 1.5) {
    float edge = exp(-min(min(lx, rx), 9.0) / 0.10);
    vec3 deep = vec3(0.002, 0.055, 0.020), mid = vec3(0.008, 0.40, 0.095), hot = vec3(0.05, 0.86, 0.24);
    vec3 f = mix(mid, deep, smoothstep(-0.1, 1.05, d + (u - 0.4) * 0.5)) + hot * exp(-d * 5.5) * 0.55;
    f += mid * 0.9 * exp(-pow((u - 0.24 - d * 0.10) / 0.17, 2.0)) * exp(-d * 0.6);
    f += hot * edge * 0.20 * exp(-d * 0.8);
    vec3 t = mix(vec3(0.012, 0.50, 0.12), vec3(0.12, 0.95, 0.36), smoothstep(1.0, 0.0, u) * 0.85) * (0.30 + 0.80 * sh) * aoT;
    col = t * top + (f * (0.35 + 0.65 * clearF) * front + f * 0.55 * side) * (1.0 - top);
  } else if (k > 1.5) {
    vec3 f = mix(vec3(0.98, 0.60, 0.29), vec3(0.10, 0.032, 0.012), smoothstep(0.0, 0.95, d));
    f *= 0.55 + 0.6 * exp(-pow((u - 0.5) / 0.42, 2.0));
    col = lit * vec3(1.0, 0.95, 0.88) * top + (f * front * (0.3 + 0.7 * clearF) + f * 0.4 * side) * (1.0 - top);
  }
  col += bounce * (k > 0.5 && k < 1.5 ? 0.25 : 1.0);

  // the rounded edge catches the box light
  float bev = pow(clamp(1.0 - max(max(abs(n.x), abs(n.y)), abs(n.z)), 0.0, 1.0) * 3.4, 1.4);
  col += (k > 0.5 && k < 1.5 ? vec3(0.25, 0.9, 0.5) : vec3(0.85, 0.84, 0.74)) * bev * step(0.05, n.y) * (0.12 + 0.42 * sh);

  // names pressed into the front row
  if (r == 0 && n.z > 0.9 && uSwing > 0.0) {
    vec2 uv = vec2(vUV.x, (d - 0.10) / 0.34);
    if (uv.y > 0.0 && uv.y < 1.0) {
      float a = texture(uTxt, vec2((uv.x + float(c)) / 7.0, uv.y)).a;
      col = mix(col, k > 0.5 && k < 1.5 ? vec3(0.78, 1.0, 0.86) : vec3(0.92, 0.92, 0.84), a * uSwing * 0.86);
    }
  }
  // pointer light
  float pd = length(vP.xz - uPtr.xy);
  col += col * uPtr.z * 0.55 * exp(-pd * pd * 0.55);
  // far rows sink into the night
  col = mix(col, vec3(0.0035, 0.0145, 0.0115), clamp((float(r) - 1.0) * 0.085, 0.0, 0.4) * uSwing);
  col = col / (1.0 + max(col - 0.72, 0.0) * 0.5);
  o = vec4(pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2)) + (jit - 0.5) / 255.0, 1.0);
}`

type Wall = {
  resize: (w: number, h: number, dpr: number) => void
  draw: (s: WallState) => void
  hit: (x: number, y: number) => [number, number]
  names: (list: string[]) => void
  dispose: () => void
}
type WallState = { h: Float32Array; swing: number; frame: WallFrame; px: number; pz: number; glow: number; time: number }
/** Where the camera ends up: px per unit, and the screen point (0..1) the front-left top corner is pinned to. */
type WallFrame = { ppu: number; ax: number; ay: number; az: number; el: number; wy: number }

function makeWall(cv: HTMLCanvasElement): Wall | null {
  const gl = cv.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true })
  if (!gl) return null
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return s
  }
  const pr = gl.createProgram()!
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, WALL_VS))
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, WALL_FS))
  gl.linkProgram(pr)
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null
  gl.useProgram(pr)
  const U = (n: string) => gl.getUniformLocation(pr, n)
  const uB = U("uB"), uRight = U("uRight"), uUp = U("uUp"), uBack = U("uBack"), uTarget = U("uTarget"), uProj = U("uProj"), uPtr = U("uPtr"), uSwing = U("uSwing"), uTime = U("uTime"), uOff = U("uOff")

  // one rounded cube: per vertex the corner it belongs to and its normal
  const M = 3
  const steps = [] as number[][]
  for (let i = 0; i <= M; i++) steps.push([-1, -1 + i / M])
  for (let i = 0; i <= M; i++) steps.push([1, i / M])
  const verts = [] as number[]
  const idx = [] as number[]
  for (let ax = 0; ax < 3; ax++) {
    for (const s of [-1, 1]) {
      const base = verts.length / 6
      for (const [ca, ta] of steps) {
        for (const [cb, tb] of steps) {
          const corner = [0, 0, 0]
          const nn = [0, 0, 0]
          corner[ax] = s
          nn[ax] = s
          corner[(ax + 1) % 3] = ca
          nn[(ax + 1) % 3] = ta
          corner[(ax + 2) % 3] = cb
          nn[(ax + 2) % 3] = tb
          const l = Math.hypot(nn[0], nn[1], nn[2])
          verts.push(corner[0], corner[1], corner[2], nn[0] / l, nn[1] / l, nn[2] / l)
        }
      }
      const n = steps.length
      for (let i = 0; i < n - 1; i++) {
        for (let j = 0; j < n - 1; j++) {
          const a = base + i * n + j
          idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n)
        }
      }
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0)
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12)
  gl.enable(gl.DEPTH_TEST)
  gl.clearColor(0, 0, 0, 0)

  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
  const DIST = 30
  const data = new Float32Array(COLS * ROWS * 4)
  let W = 1
  let H = 1
  let cam = { r: [1, 0, 0], u: [0, 1, 0], b: [0, 0, 1], t: [0, 0, 0], f: 1, ox: 0, oy: 0 }

  return {
    resize(w, h, dpr) {
      W = w
      H = h
      const cw = Math.max(1, Math.round(w * dpr))
      const ch = Math.max(1, Math.round(h * dpr))
      if (cv.width !== cw || cv.height !== ch) {
        cv.width = cw
        cv.height = ch
      }
      gl.viewport(0, 0, cw, ch)
    },
    names(list) {
      const c = document.createElement("canvas")
      c.width = 7 * 420
      c.height = 96
      const g = c.getContext("2d")
      if (!g) return
      g.fillStyle = "#fff"
      g.font = "500 58px 'Host Grotesk', Arial, sans-serif"
      g.textBaseline = "middle"
      list.forEach((t, i) => t && g.fillText(t, i * 420 + 30, 50))
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      const an = gl.getExtension("EXT_texture_filter_anisotropic")
      if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8)
    },
    hit(x, y) {
      // screen px to the plane at the average block height
      const ex = ((x / W) * 2 - 1 - cam.ox) * (W / 2) / cam.f
      const ey = (1 - (y / H) * 2 - cam.oy) * (H / 2) / cam.f
      const d = [0, 1, 2].map((i) => cam.r[i] * ex + cam.u[i] * ey - cam.b[i])
      const o = [0, 1, 2].map((i) => cam.t[i] + cam.b[i] * DIST)
      const k = (1.7 - o[1]) / (Math.abs(d[1]) < 1e-3 ? -1e-3 : d[1])
      return [o[0] + d[0] * k, o[2] + d[2] * k]
    },
    draw(s) {
      const q = s.swing
      const A = s.frame.az * q
      const E = 0.02 + (s.frame.el - 0.02) * q
      const sa = Math.sin(A), ca = Math.cos(A), se = Math.sin(E), ce = Math.cos(E)
      const r = [ca, 0, -sa]
      const u = [-se * sa, ce, -se * ca]
      const b = [sa * ce, se, ca * ce]
      // the pinned world point travels from the middle of the base to the front-left top corner
      const t = [((-COLS * BW) / 2) * q, s.frame.wy * q, (BD / 2)]
      const ppu = (W / (COLS * BW)) * (1 - q) + s.frame.ppu * q
      const f = ppu * DIST
      const sx = 0.5 + (s.frame.ax - 0.5) * q
      const sy = 1 + (s.frame.ay - 1) * q
      const ox = sx * 2 - 1
      const oy = 1 - sy * 2
      cam = { r, u, b, t, f, ox, oy }
      for (let i = 0; i < COLS * ROWS; i++) {
        data[i * 4] = ((i % COLS) + 0.5) * BW - (COLS * BW) / 2
        data[i * 4 + 1] = -Math.floor(i / COLS) * PITCH
        data[i * 4 + 2] = s.h[i]
        data[i * 4 + 3] = KIND[i]
      }
      gl.uniform4fv(uB, data)
      gl.uniform3fv(uRight, r)
      gl.uniform3fv(uUp, u)
      gl.uniform3fv(uBack, b)
      gl.uniform3fv(uTarget, t)
      gl.uniform4f(uProj, (f * 2) / W, (f * 2) / H, DIST, 0)
      gl.uniform2f(uOff, ox, oy)
      gl.uniform4f(uPtr, s.px, s.pz, s.glow, 0)
      gl.uniform1f(uSwing, q)
      gl.uniform1f(uTime, s.time)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.drawElementsInstanced(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0, COLS * ROWS)
    },
    dispose() {
      gl.deleteProgram(pr)
      gl.deleteTexture(tex)
    },
  }
}

// ---------------------------------------------------------------------------
// Small pieces
// ---------------------------------------------------------------------------
const SEVEN = [0, 1, 2, 3, 4, 5, 6]
const ORDER = [2, 0, 4, 1, 5, 3, 6]

/** The mark: a K laid in blocks. */
function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M2 2h6v20H2zM9 9h6v6H9zM16 2h6v6h-6zM16 16h6v6h-6z" />
    </svg>
  )
}

/** A line of text that locks together out of the wall's seven columns. */
function Cut({ lines, show, delay = 0 }: { lines: string[]; show: boolean; delay?: number }) {
  const [done, setDone] = React.useState(false)
  React.useEffect(() => {
    if (!show) return
    const t = setTimeout(() => setDone(true), reducedNow() ? 0 : delay + 1500 + lines.length * 110)
    return () => clearTimeout(t)
  }, [show, delay, lines.length])
  return (
    <>
      {lines.map((l, i) => (
        <span key={i} className={"sw-cut" + (show ? " is-in" : "") + (done ? " is-done" : "")}>
          <span className="sw-cut-t">{l}{i < lines.length - 1 ? " " : ""}</span>
          {done ? null : (
            <span aria-hidden="true">
              {SEVEN.map((c) => (
                <i key={c} style={{ clipPath: "inset(-10% " + (100 - ((c + 1) / 7) * 100 - 0.15) + "% -10% " + (c / 7) * 100 + "%)", transitionDelay: delay + i * 110 + ORDER[c] * 62 + "ms" }}>{l}</i>
              ))}
            </span>
          )}
        </span>
      ))}
    </>
  )
}
function Heading({ lines, id }: { lines: string[]; id?: string }) {
  const ref = React.useRef(null as HTMLHeadingElement | null)
  const seen = useSeen(ref)
  return (
    <h2 ref={ref} id={id} className="sw-h2">
      <Cut lines={lines} show={seen} />
    </h2>
  )
}

function Steps() {
  return (
    <span className="sw-steps" aria-hidden="true">
      <i /><i /><i /><i />
    </span>
  )
}
function Button({ href, children, tone = "light" }: { href: string; children: React.ReactNode; tone?: "light" | "dark" }) {
  return (
    <a className={"sw-btn sw-btn-" + tone} href={href}>
      <span>{children}</span>
      <Steps />
    </a>
  )
}

// ---- where two sections meet ------------------------------------------------
const PROFILES = [
  { solid: [0, 1, 1.6, 1, 0, 1, 2], bars: [[2, 2.7], [3, 3.6], [6, 3.3]] },
  { solid: [1.4, 0, 1, 2, 1, 0, 1], bars: [[0, 3], [3, 3.5], [5, 2.2]] },
  { solid: [0, 1, 0, 1, 2, 1, 0], bars: [[1, 2.4], [4, 3.4], [5, 2.8]] },
  { solid: [2, 1, 0, 0, 1, 2, 1], bars: [[0, 3.4], [1, 2.6], [5, 3.7]] },
  // the opening screen: keeps clear of the names on the front blocks
  { solid: [0, 1, 1.6, 1, 0, 0, 1], bars: [[2, 2.7], [3, 3.6]] },
]
/** Seven columns of the next section rise into this one as you scroll; loose bars drop and stop short. */
function Seam({ from, to, kind = 0, over = false, hold = false }: { from: string; to: string; kind?: number; over?: boolean; hold?: boolean }) {
  const wait = React.useRef(hold)
  wait.current = hold
  const ref = React.useRef(null as HTMLDivElement | null)
  const pf = PROFILES[kind % PROFILES.length]
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const cols = Array.from(el.querySelectorAll(".sw-seam-c")) as HTMLElement[]
    const bars = Array.from(el.querySelectorAll(".sw-seam-b")) as HTMLElement[]
    const reduce = reducedNow()
    let p = reduce ? 1 : 0
    let first = true
    const lift = new Float32Array(7)
    let mx = -1
    const write = () => {
      const u = el.clientHeight / 5
      cols.forEach((c, i) => {
        const h = pf.solid[i] * u * easeO(colAt(p, ORDER[i], 0.45)) + lift[i]
        c.style.transform = "translateY(" + (-h).toFixed(2) + "px)"
        c.dataset.h = h.toFixed(1)
      })
      bars.forEach((b, i) => {
        const [c, y] = pf.bars[i]
        const q = easeO(colAt(p, ORDER[c], 0.45))
        b.style.transform = "translateY(" + (-(y * u) - (1 - q) * u * 5.5 - lift[c] * 1.5).toFixed(2) + "px)"
        b.style.opacity = String(clamp(q * 3, 0, 1))
      })
    }
    write()
    if (reduce) {
      const ro = new ResizeObserver(write)
      ro.observe(el)
      return () => ro.disconnect()
    }
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      mx = e.pointerType === "mouse" && e.clientY > r.top - 60 && e.clientY < r.bottom + 90 ? ((e.clientX - r.left) / r.width) * 7 : -1
    }
    window.addEventListener("pointermove", move, { passive: true })
    const stop = tickWhileSeen(el, (dt) => {
      const r = el.getBoundingClientRect()
      const goal = wait.current ? 0 : clamp((window.innerHeight - r.top) / (window.innerHeight * 0.52), 0, 1)
      p = first ? (goal > 0.98 ? 1 : 0) : damp(p, goal, 0.32, dt)
      first = false
      for (let i = 0; i < 7; i++) {
        const d = mx < 0 ? 9 : Math.abs(mx - i - 0.5)
        lift[i] = damp(lift[i], (r.height / 5) * 0.75 * Math.exp(-d * d * 0.9), 0.28, dt)
      }
      write()
    }, "20%")
    return () => {
      window.removeEventListener("pointermove", move)
      stop()
    }
  }, [pf])
  return (
    <div ref={ref} className={"sw-seam sw-on-" + from + (over ? " sw-seam-over" : "")} data-to={to} aria-hidden="true">
      {SEVEN.map((c) => <i key={c} className={"sw-seam-c sw-bg-" + to} style={{ left: "calc(100% / 7 * " + c + ")" }} />)}
      {pf.bars.map(([c], i) => <i key={i} className={"sw-seam-b sw-bg-" + to} style={{ left: "calc(100% / 7 * " + c + ")" }} />)}
    </div>
  )
}

// ---- a picture that changes column by column --------------------------------
function ColumnPhoto({ src, alt, all }: { src: string; alt: string; all: string[] }) {
  const [layers, setLayers] = React.useState([{ id: 0, src }])
  const n = React.useRef(0)
  React.useEffect(() => {
    setLayers((l) => (l[l.length - 1].src === src ? l : l.concat({ id: ++n.current, src })))
  }, [src])
  return (
    <div className="sw-cphoto" role="img" aria-label={alt}>
      {all.map((s) => <img key={s} src={s} alt="" width={1400} height={788} loading="lazy" className="sw-preload" />)}
      {layers.map((l, k) =>
        k === 0 ? (
          <img key={l.id} src={l.src} alt="" width={1400} height={788} decoding="sync" className="sw-cphoto-base" />
        ) : (
          <div key={l.id} className="sw-cphoto-new">
            {SEVEN.map((c) => (
              <span key={c} style={{ left: "calc(100% / 7 * " + c + ")", animationDelay: ORDER[c] * 60 + "ms", animationName: c % 2 ? "sw-col-down" : "sw-col-up" }} onAnimationEnd={c === 6 ? () => setLayers((x) => x.filter((y) => y.id >= l.id)) : undefined}>
                <img src={l.src} alt="" width={1400} height={788} style={{ left: "calc(-100cqw / 7 * " + c + ")" }} />
              </span>
            ))}
          </div>
        ),
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Opening screen
// ---------------------------------------------------------------------------
type HeroProps = { height: string; headline: string[]; lede: string; cta: string; email: string; clients: string[]; intro: boolean; onReady: () => void }
function Hero({ height, headline, lede, cta, email, clients, intro, onReady }: HeroProps) {
  const box = React.useRef(null as HTMLElement | null)
  const cv = React.useRef(null as HTMLCanvasElement | null)
  const count = React.useRef(null as HTMLSpanElement | null)
  const [phase, setPhase] = React.useState(0)
  const [flat, setFlat] = React.useState(false)
  const ready = React.useRef(onReady)
  ready.current = onReady
  const names = clients.join("|")

  React.useEffect(() => {
    const el = box.current
    const canvas = cv.current
    if (!el || !canvas) return
    const reduce = reducedNow()
    const wall = makeWall(canvas)
    const finish = () => {
      setPhase(2)
      ready.current()
    }
    if (!wall) {
      setFlat(true)
      finish()
      return
    }
    const skip = reduce || !intro
    let t = skip ? 99 : 0
    let step = skip ? 2 : 0
    if (skip) finish()
    const h = new Float32Array(COLS * ROWS)
    if (skip) h.set(REST)
    let w = 1
    let hh = 1
    let frame: WallFrame = { ppu: 196, ax: 0.53, ay: 0.62, az: 0.56, el: 0.385, wy: 1.72 }
    let sink = 0
    let glow = 0
    const mouse = { x: 0, y: 0, in: false }
    const at = { x: 0, z: 0 }
    const waves = [] as { x: number; z: number; t: number }[]
    let time = 0
    const draw = (q: number) => wall.draw({ h, swing: q, frame, px: at.x, pz: at.z, glow, time })
    const size = () => {
      w = el.clientWidth
      hh = el.clientHeight
      if (w < 2 || hh < 2) return
      const tall = hh > w
      const k = Math.min(w / 1440, hh / 760)
      frame = tall ? { ppu: w * 0.17, ax: 0.06, ay: 0.7, az: 0.5, el: 0.42, wy: 1.72 } : { ppu: 196 * k, ax: 0.53, ay: 0.62, az: 0.56, el: 0.385, wy: 1.72 }
      wall.resize(w, hh, clamp(window.devicePixelRatio || 1, 1.5, 1.75))
      if (reduce) draw(1)
    }
    const ro = new ResizeObserver(size)
    ro.observe(el)
    size()
    const put = () => {
      wall.names([""].concat(names.split("|").slice(0, 6)))
      if (reduce) draw(1)
    }
    put()
    let live = true
    document.fonts?.load("500 58px 'Host Grotesk'").then(() => live && put(), () => undefined)
    // the stylesheet itself may still be on its way, so draw the names again when the face lands
    document.fonts?.addEventListener("loadingdone", put)
    const lost = (e: Event) => {
      e.preventDefault()
      setFlat(true)
      finish()
    }
    canvas.addEventListener("webglcontextlost", lost)
    const clean = () => {
      live = false
      document.fonts?.removeEventListener("loadingdone", put)
      ro.disconnect()
      canvas.removeEventListener("webglcontextlost", lost)
      wall.dispose()
    }
    if (reduce) return clean

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      mouse.x = e.clientX - r.left
      mouse.y = e.clientY - r.top
      mouse.in = e.pointerType === "mouse" && mouse.x > 0 && mouse.x < r.width && mouse.y > 0 && mouse.y < r.height
    }
    const down = (e: PointerEvent) => {
      if (t < 3.6 || (e.target as Element).closest("a,button")) return
      const r = el.getBoundingClientRect()
      const p = wall.hit(e.clientX - r.left, e.clientY - r.top)
      waves.push({ x: p[0], z: p[1], t: 0 })
      if (waves.length > 4) waves.shift()
    }
    window.addEventListener("pointermove", move, { passive: true })
    el.addEventListener("pointerdown", down)
    const stop = tickWhileSeen(el, (dt) => {
      t += dt
      time += dt
      const p = easeIO(clamp((t - 0.15) / 1.75, 0, 1))
      const q = easeIO(clamp((t - 2) / 1.75, 0, 1))
      const ppu0 = w / (COLS * BW)
      const cs = (hh * 0.74) / ppu0 / 4.5
      sink = damp(sink, clamp(-el.getBoundingClientRect().top / hh, 0, 1), 0.22, dt)
      glow = damp(glow, mouse.in && t > 3.6 ? 1 : 0, 0.35, dt)
      if (mouse.in && t > 3) {
        const m = wall.hit(mouse.x, mouse.y)
        at.x = damp(at.x, m[0], 0.12, dt)
        at.z = damp(at.z, m[1], 0.12, dt)
      }
      for (const v of waves) v.t += dt
      while (waves.length && waves[0].t > 3.2) waves.shift()
      const calm = clamp((t - 3) / 1.5, 0, 1)
      for (let i = 0; i < COLS * ROWS; i++) {
        const c = i % COLS
        const r = Math.floor(i / COLS)
        const x = (c + 0.5) * BW - (COLS * BW) / 2
        const z = -r * PITCH
        let goal = 0
        if (t < 2) goal = r ? 0 : COUNT_H[c] * cs * easeO(colAt(p, RISE_ORDER.indexOf(c), 0.5))
        else if (r === 0 || t > 2.2 + r * 0.17 + c * 0.05) {
          const d2 = (x - at.x) * (x - at.x) * 0.55 + (z - at.z) * (z - at.z)
          let lift = glow * 0.62 * Math.exp(-d2 * 0.8)
          for (const v of waves) {
            const d = Math.hypot(x - v.x, z - v.z) - v.t * 3.6
            lift += 0.85 * Math.exp(-d * d * 1.3) * Math.exp(-v.t * 1.1)
          }
          // these two stand under the end of the headline, so they stay clear of its letters
          if (c === 0 && r < 2) lift = Math.min(lift, r ? 0.06 : 0.16)
          goal = REST[i] + Math.sin(time * 0.75 + c * 0.8 - r * 1.1) * 0.075 * calm + lift
          goal = Math.max(0.06, goal - sink * (1.1 + 0.32 * ((c * 3 + r) % 4)))
        }
        h[i] = t < 2 ? (r ? 0 : damp(h[i], goal, 0.09, dt)) : damp(h[i], goal, t < 3.8 ? 0.36 : 0.2, dt)
      }
      draw(q)
      const n = count.current
      if (n && t < 3) {
        n.textContent = String(Math.round(p * 100)).padStart(3, "0")
        n.style.transform = "translate(" + ((w * 5) / 7).toFixed(1) + "px," + (-h[5] * ppu0).toFixed(1) + "px)"
        n.style.opacity = String(clamp(t * 5, 0, 1) * (1 - clamp((t - 1.92) / 0.22, 0, 1)))
      }
      if (step === 0 && t > 2.35) {
        step = 1
        setPhase(1)
      }
      if (step === 1 && t > 3.25) {
        step = 2
        finish()
      }
    })
    return () => {
      stop()
      window.removeEventListener("pointermove", move)
      el.removeEventListener("pointerdown", down)
      clean()
    }
  }, [intro, names])

  return (
    <section ref={box} className="sw-hero sw-on-pine" data-sec="top" data-phase={phase} style={{ height }}>
      {flat ? <img className="sw-hero-flat" src={MEDIA + "wall.webp"} alt="" width={1440} height={760} /> : null}
      <canvas ref={cv} className="sw-hero-cv" aria-hidden="true" style={flat ? { display: "none" } : undefined} />
      <span ref={count} className="sw-count" aria-hidden="true">000</span>
      <div className="sw-hero-in">
        <h1 className="sw-h1">
          <Cut lines={headline} show={phase > 0} />
        </h1>
        <div className="sw-hero-low">
          <p>{lede}</p>
          <Button href={"mailto:" + email}>{cta}</Button>
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Navigation: seven bars that hang from the top edge
// ---------------------------------------------------------------------------
type NavProps = { root: { current: HTMLDivElement | null }; ready: boolean; inCase: boolean; name: string; email: string; jump: (id: string) => void }
function Nav({ root, ready, inCase, name, email, jump }: NavProps) {
  const [solid, setSolid] = React.useState(false)
  const [away, setAway] = React.useState(false)
  const [here, setHere] = React.useState("")
  const [open, setOpen] = React.useState(false)
  const menu = React.useRef(null as HTMLDivElement | null)
  const opener = React.useRef(null as HTMLButtonElement | null)

  React.useEffect(() => {
    const el = root.current
    if (!el) return
    let y0 = el.getBoundingClientRect().top
    const f = () => {
      const y = el.getBoundingClientRect().top
      if (inCase) {
        setSolid(true)
        setHere("work")
      } else {
        const past = y < -20
        setSolid(past)
        let id = ""
        el.querySelectorAll("[data-sec]").forEach((s) => {
          if (s.getBoundingClientRect().top < window.innerHeight * 0.4) id = (s as HTMLElement).dataset.sec || ""
        })
        setHere(id)
        if (!past) setAway(false)
      }
      if (Math.abs(y - y0) > 6) {
        if (y > y0 || y > -80) setAway(false)
        else if (inCase || y < -window.innerHeight * 0.9) setAway(true)
        y0 = y
      }
    }
    f()
    window.addEventListener("scroll", f, { capture: true, passive: true })
    return () => window.removeEventListener("scroll", f, true)
  }, [root, inCase])

  React.useEffect(() => {
    if (!open) return
    const el = menu.current
    const back = opener.current
    const items = () => Array.from(el?.querySelectorAll("a,button") || []) as HTMLElement[]
    items()[0]?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
      if (e.key !== "Tab") return
      const l = items()
      const i = l.indexOf(document.activeElement as HTMLElement)
      if (e.shiftKey && i <= 0) {
        e.preventDefault()
        l[l.length - 1].focus()
      } else if (!e.shiftKey && i === l.length - 1) {
        e.preventDefault()
        l[0].focus()
      }
    }
    const wide = window.matchMedia("(min-width: 901px)")
    const shut = () => setOpen(false)
    const still = (e: Event) => e.preventDefault()
    window.addEventListener("keydown", key)
    wide.addEventListener("change", shut)
    el?.addEventListener("wheel", still, { passive: false })
    el?.addEventListener("touchmove", still, { passive: false })
    return () => {
      window.removeEventListener("keydown", key)
      wide.removeEventListener("change", shut)
      el?.removeEventListener("wheel", still)
      el?.removeEventListener("touchmove", still)
      back?.focus({ preventScroll: true })
    }
  }, [open])

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    setOpen(false)
    jump(id)
  }
  const cell = (i: number, node: React.ReactNode, on = false, cls = "") => (
    <div key={i + cls} className={"sw-nav-c " + cls} data-on={on || undefined} style={{ ["--i" as string]: i }}>
      <i className="sw-nav-b" aria-hidden="true" />
      {node}
    </div>
  )
  return (
    <header className="sw-nav" data-solid={solid || undefined} data-away={(away && !open) || undefined} data-ready={ready || undefined} onFocus={() => setAway(false)}>
      <nav className="sw-nav-row" aria-label="Main">
        {cell(0, <a href="#top" className="sw-nav-l sw-brand" onClick={go("top")}><Mark /><span>{name}</span></a>, false, "sw-nav-home")}
        {NAV.map((n, i) => cell(i + 1, <a href={"#" + n.id} className="sw-nav-l" aria-current={here === n.id ? "true" : undefined} onClick={go(n.id)}>{n.label}</a>, here === n.id, "sw-nav-wide"))}
        {cell(5, null, false, "sw-nav-wide")}
        {cell(6, <a href={"mailto:" + email} className="sw-nav-l sw-nav-mail">Write to me</a>, false, "sw-nav-wide sw-nav-end")}
        {cell(6, <button ref={opener} type="button" className="sw-nav-l sw-nav-open" aria-expanded={open} onClick={() => setOpen(true)}>Menu</button>, false, "sw-nav-small")}
      </nav>
      <div ref={menu} className="sw-menu" role="dialog" aria-modal="true" aria-label="Menu" data-open={open || undefined} {...((open ? {} : { inert: "" }) as object)}>
        {SEVEN.map((c) => <i key={c} aria-hidden="true" style={{ left: "calc(100% / 7 * " + c + ")", transitionDelay: ORDER[c] * 34 + "ms" }} />)}
        <div className="sw-menu-in">
          <button type="button" className="sw-menu-x" onClick={() => setOpen(false)}>Close</button>
          <ul>
            {NAV.map((n, i) => (
              <li key={n.id} style={{ ["--i" as string]: i }}><a href={"#" + n.id} onClick={go(n.id)}>{n.label}</a></li>
            ))}
            <li style={{ ["--i" as string]: 4 }}><a href={"mailto:" + email} className="sw-menu-mail">Write to me</a></li>
          </ul>
        </div>
      </div>
    </header>
  )
}

// ---------------------------------------------------------------------------
// Problems
// ---------------------------------------------------------------------------
function Problems({ items }: { items: StepwallProblem[] }) {
  const [on, setOn] = React.useState(0)
  const [auto, setAuto] = React.useState(true)
  const box = React.useRef(null as HTMLDivElement | null)
  const tabs = React.useRef([] as (HTMLButtonElement | null)[])
  const uid = React.useId()
  const seen = useOnScreen(box)
  const reduce = useReduced()
  const run = auto && seen && !reduce
  React.useEffect(() => {
    if (!run) return
    const t = setTimeout(() => setOn((n) => (n + 1) % items.length), 6500)
    return () => clearTimeout(t)
  }, [run, on, items.length])
  const pick = (i: number, focus = false) => {
    const n = (i + items.length) % items.length
    setAuto(false)
    setOn(n)
    if (focus) tabs.current[n]?.focus()
  }
  return (
    <section className="sw-sec sw-on-grey" data-sec="problems">
      <div className="sw-w">
        <Heading lines={["Where a site", "loses people"]} />
        <div ref={box} className="sw-tabs" onPointerEnter={(e) => e.pointerType === "mouse" && setAuto(false)}>
          <div className="sw-tablist" role="tablist" aria-label="Common problems">
            {items.map((p, i) => (
              <button
                key={p.tab}
                ref={(n) => { tabs.current[i] = n }}
                role="tab"
                type="button"
                id={uid + "t" + i}
                aria-controls={uid + "p" + i}
                aria-selected={i === on}
                tabIndex={i === on ? 0 : -1}
                className="sw-tab"
                data-run={(run && i === on) || undefined}
                onClick={() => pick(i)}
                onKeyDown={(e) => {
                  const k = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 } as Record<string, number>
                  if (e.key in k) {
                    e.preventDefault()
                    pick(k[e.key], true)
                  }
                }}
              >
                <i aria-hidden="true" />
                <span>{p.tab}</span>
              </button>
            ))}
          </div>
          <div className="sw-panel">
            <div className="sw-panel-t">
              {items.map((p, i) => (
                <div key={p.tab} role="tabpanel" id={uid + "p" + i} aria-labelledby={uid + "t" + i} aria-hidden={i !== on} className="sw-swap" data-on={i === on || undefined}>
                  <h3 className="sw-h3">{p.title}</h3>
                  <p>{p.body}</p>
                </div>
              ))}
            </div>
            <ColumnPhoto src={items[on].image} alt={items[on].alt} all={items.map((p) => p.image)} />
          </div>
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// About: a picture in seven rows that slip past each other
// ---------------------------------------------------------------------------
function RowPhoto({ src, alt }: { src: string; alt: string }) {
  const ref = React.useRef(null as HTMLDivElement | null)
  React.useEffect(() => {
    const el = ref.current
    if (!el || reducedNow()) return
    const rows = Array.from(el.querySelectorAll("img"))
    const x = SEVEN.map((i) => (i % 2 ? 1 : -1) * (6.5 - (i % 3)))
    let mx = 0
    let my = -1
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      mx = ((e.clientX - r.left) / r.width) * 2 - 1
      my = ((e.clientY - r.top) / r.height) * 7
    }
    const out = () => { my = -1 }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerleave", out)
    let t = 0
    const stop = tickWhileSeen(el, (dt) => {
      t += dt
      const r = el.getBoundingClientRect()
      const inn = t > 0.2 && r.top < window.innerHeight * 0.72
      for (let i = 0; i < 7; i++) {
        const d = my < 0 ? 9 : Math.abs(my - i - 0.5)
        const goal = !inn ? x[i] : mx * -6.5 * Math.exp(-d * d * 0.5) * (i % 2 ? -1 : 1)
        x[i] = damp(x[i], goal, 0.34 + (i % 3) * 0.06, dt)
        rows[i].style.transform = "translate3d(" + x[i].toFixed(3) + "%,0,0)"
      }
    })
    return () => {
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerleave", out)
      stop()
    }
  }, [])
  return (
    <div ref={ref} className="sw-rows" role="img" aria-label={alt}>
      {SEVEN.map((i) => (
        <span key={i}><img src={src} alt="" width={760} height={760} loading="lazy" style={{ top: -100 * i + "%" }} /></span>
      ))}
    </div>
  )
}
function About({ links }: { links: StepwallLink[] }) {
  return (
    <section className="sw-sec sw-sec-tight sw-on-grey" data-sec="about">
      <div className="sw-w sw-about">
        <RowPhoto src={MEDIA + "hands.webp"} alt="Hands resting on a laptop keyboard, seen from above" />
        <div className="sw-about-t">
          <p className="sw-big">I am Kedhareswer Naidu. I build interfaces in React and TypeScript, and I publish the parts that work so other people can install them. You talk to the person who writes the code, from the first message to the last fix.</p>
          <ul>
            {links.map((l) => (
              <li key={l.label}><a className="sw-chip" href={l.href} target="_blank" rel="noreferrer"><span>{l.label}</span><Steps /></a></li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Method: three diagrams that read this very page in the visitor's browser
// ---------------------------------------------------------------------------
type Reading = { paint: number; nodes: number; files: number[]; slow: number[] }
const readPage = (): Reading => {
  const files = [0, 0, 0, 0]
  const slow = [0, 0, 0, 0]
  for (const r of performance.getEntriesByType("resource")) {
    const n = r.name.split("?")[0]
    const k = /\.(webp|png|jpe?g|avif|gif|svg|mp4|webm)$/i.test(n) ? 1 : /fonts\.|\.(css|woff2?|ttf|otf)$/i.test(n) ? 2 : /\.(m?[jt]sx?)$/i.test(n) || /@/.test(n) ? 0 : 3
    files[k]++
    slow[k] = Math.max(slow[k], r.duration)
  }
  const p = performance.getEntriesByType("paint").find((e) => e.name === "first-contentful-paint")
  return { paint: p ? p.startTime : 0, nodes: document.querySelectorAll("*").length, files, slow }
}
const KINDS = ["Scripts", "Pictures", "Type", "Other"]
const BRANCH_Y = [27.5, 82.5, 137.5, 192.5]

function Method() {
  const box = React.useRef(null as HTMLDivElement | null)
  const bars = React.useRef(null as HTMLDivElement | null)
  const ms = React.useRef(null as HTMLSpanElement | null)
  const hold = React.useRef(false)
  const [frame, setFrame] = React.useState(0)
  const [read, setRead] = React.useState(null as Reading | null)
  const [dial, setDial] = React.useState(0)
  const [kind, setKind] = React.useState(1)
  const [held, setHeld] = React.useState(false)
  const seen = useSeen(box, "-10%")
  const reduce = useReduced()
  const grip = (v: boolean) => {
    hold.current = v
    setHeld(v)
  }
  React.useEffect(() => {
    const el = box.current
    if (!el) return
    setRead(readPage())
    const list = Array.from(bars.current?.children || []) as HTMLElement[]
    const log = new Array(list.length).fill(0) as number[]
    let prev = 0
    let avg = 16
    let since = 0
    let shown = 0
    return tickWhileSeen(el, (_dt, now) => {
      const d = prev ? Math.min(now - prev, 120) : 16
      prev = now
      avg += (d - avg) * 0.08
      // the visitor asked for it: burn time so the bars have something to show
      if (hold.current) {
        const end = performance.now() + 46
        while (performance.now() < end) { /* busy on purpose */ }
      }
      since += d
      shown += d
      if (since > 60 && (!reducedNow() || hold.current)) {
        since = 0
        log.shift()
        log.push(d)
        list.forEach((b, i) => {
          b.style.transform = "scaleY(" + clamp(log[i] / 70, 0.02, 1).toFixed(3) + ")"
          b.dataset.late = log[i] > 26 ? "1" : ""
        })
        if (ms.current) ms.current.textContent = d.toFixed(0) + " ms"
      }
      if (shown > 900) {
        shown = 0
        setFrame(avg)
        setRead(readPage())
      }
    }, "0%")
  }, [])
  const dials = [
    { name: "Frame time", value: frame ? frame.toFixed(1) : "0", unit: "ms a frame" },
    { name: "First paint", value: read ? (read.paint / 1000).toFixed(2) : "0", unit: "seconds" },
    { name: "Elements", value: read ? String(read.nodes) : "0", unit: "on the page" },
    { name: "Files", value: read ? String(read.files.reduce((a, b) => a + b, 0)) : "0", unit: "requested" },
  ]
  const part = shares(read ? read.files : [1, 1, 1, 1])
  const spots = [[14, 12], [86, 12], [86, 88], [14, 88]]
  return (
    <section className="sw-sec sw-on-grey" data-sec="method">
      <div className="sw-w">
        <div className="sw-split">
          <Heading lines={["Read it first,", "then change it"]} />
          <p className="sw-aside">These three diagrams are reading this page, in your browser, right now. Yours is the first site I would check the same way.</p>
        </div>
        <div ref={box} className="sw-trio" data-in={seen || undefined}>
          <div className="sw-study">
            <div className="sw-dia">
              <svg className="sw-dial-l" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                {spots.map((s, i) => <line key={i} x1="50" y1="50" x2={s[0]} y2={s[1]} data-on={dial === i || undefined} />)}
              </svg>
              {dials.map((d, i) => (
                <button key={d.name} type="button" className="sw-dial" aria-pressed={dial === i} style={{ [i % 3 ? "right" : "left"]: 0, [i < 2 ? "top" : "bottom"]: 0 }} onClick={() => setDial(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setDial(i)}>{d.name}</button>
              ))}
              <div className="sw-disc" aria-live="off">
                {dials.map((d, i) => (
                  <span key={d.name} className="sw-swap" data-on={dial === i || undefined} aria-hidden={dial !== i}><b>{d.value}</b><em>{d.unit}</em></span>
                ))}
              </div>
            </div>
            <h3 className="sw-h4">Take a reading</h3>
            <p>Before anything is touched I write down how the page behaves on an ordinary phone and an ordinary connection.</p>
          </div>
          <div className="sw-study">
            <div className="sw-dia sw-tree">
              <svg viewBox="0 0 200 220" preserveAspectRatio="none" aria-hidden="true">
                {BRANCH_Y.map((y, i) => <path key={i} d={"M0 110 C 90 110, 90 " + y + ", 200 " + y} style={{ strokeWidth: 1.5 + part[i] * 34 }} data-on={kind === i || undefined} />)}
              </svg>
              <span className="sw-tree-root"><Mark size={22} /></span>
              <div className="sw-tree-l">
                {KINDS.map((k, i) => (
                  <button key={k} type="button" aria-pressed={kind === i} onClick={() => setKind(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setKind(i)}>{k}</button>
                ))}
              </div>
              <p className="sw-tree-t">{read ? read.files[kind] + (read.files[kind] === 1 ? " file" : " files") + (read.files[kind] ? ", slowest " + (read.slow[kind] < 1 ? "under 1" : Math.round(read.slow[kind])) + " ms" : "") : "Reading the page"}</p>
            </div>
            <h3 className="sw-h4">Follow it to the cause</h3>
            <p>The symptom is rarely where the fault is. I sort every file the page asks for until one branch explains the wait.</p>
          </div>
          <div className="sw-study">
            <div className="sw-dia sw-beat">
              <div className="sw-beat-top">
                <span ref={ms}>16 ms</span>
                <button
                  type="button"
                  className="sw-hold"
                  aria-pressed={held}
                  onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); grip(true) }}
                  onPointerUp={() => grip(false)}
                  onPointerCancel={() => grip(false)}
                  onLostPointerCapture={() => grip(false)}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); grip(true) } }}
                  onKeyUp={() => grip(false)}
                  onBlur={() => grip(false)}
                >{held ? "Let go" : "Hold to slow it"}</button>
              </div>
              <div ref={bars} className="sw-bars" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={reduce ? { transform: "scaleY(.24)" } : undefined} />)}</div>
            </div>
            <h3 className="sw-h4">Show that it moved</h3>
            <p>The same reading, taken again after the change. Hold the button and watch what your visitors would feel.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Two ways to begin
// ---------------------------------------------------------------------------
const OFFERS = [
  { title: "Page check", line: "One page, read closely. You get a written list of what slows it down or loses people, in the order I would fix it.", more: ["The page on phone, tablet and desktop", "Loading, layout, forms and movement", "A list your own team can work from"], glyph: "grid" },
  { title: "Rebuild", line: "One flow, rebuilt in React and TypeScript, from the first screen to the last button, and handed over with its code.", more: ["The flow you choose, at every width", "Motion that respects reduced-motion settings", "Plain components, with notes on each"], glyph: "bars" },
]
const POINTS = [
  "You talk to me, never to a relay of account managers.",
  "You see it working in the browser instead of in a flat picture.",
  "The code is yours, written so the next person can read it.",
  "I say so when a page needs a smaller fix than you asked for.",
]
function Offers() {
  const [open, setOpen] = React.useState(0)
  const pts = React.useRef(null as HTMLUListElement | null)
  const seen = useSeen(pts, "-12%")
  return (
    <section className="sw-sec sw-on-pine" data-sec="offers">
      <div className="sw-w">
        <Heading lines={["Two ways", "to begin"]} />
        <div className="sw-offers">
          {OFFERS.map((o, i) => (
            <div key={o.title} className="sw-offer" data-open={open === i || undefined} onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}>
              <div className={"sw-glyph sw-glyph-" + o.glyph} aria-hidden="true">
                {Array.from({ length: o.glyph === "grid" ? 16 : 7 }, (_, k) => <i key={k} style={{ ["--k" as string]: k, ["--c" as string]: k % 4, ["--r" as string]: Math.floor(k / 4) }} />)}
              </div>
              <h3 className="sw-h3">
                <button type="button" aria-expanded={open === i} onClick={() => setOpen(i)}>{o.title}</button>
              </h3>
              <p>{o.line}</p>
              <div className="sw-fold" aria-hidden={open !== i}>
                <ul>{o.more.map((m) => <li key={m}>{m}</li>)}</ul>
              </div>
            </div>
          ))}
        </div>
        <ul ref={pts} className="sw-points" data-in={seen || undefined}>
          {POINTS.map((p, i) => <li key={p} style={{ ["--i" as string]: i }}>{p}</li>)}
        </ul>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Work: a row you can throw
// ---------------------------------------------------------------------------
type CardApi = { show: (at: number) => Promise<void> }
type CardProps = { p: StepwallProject; live: boolean; onOpen: (pic: HTMLElement) => void; api: (a: CardApi | null) => void; onFocus: () => void }
const seekTo = (v: HTMLVideoElement, at: number) =>
  new Promise<void>((ok) => {
    let done = false
    const end = () => {
      if (!done) {
        done = true
        ok()
      }
    }
    setTimeout(end, 1400)
    const go = () => {
      if (Math.abs(v.currentTime - at) < 0.02) return end()
      v.addEventListener("seeked", end, { once: true })
      v.currentTime = at
    }
    if (v.readyState >= 1) go()
    else v.addEventListener("loadedmetadata", go, { once: true })
  })

function Card({ p, live, onOpen, api, onFocus }: CardProps) {
  const pic = React.useRef(null as HTMLDivElement | null)
  const vid = React.useRef(null as HTMLVideoElement | null)
  const [src, setSrc] = React.useState(undefined as string | undefined)
  const [over, setOver] = React.useState(false)
  const [up, setUp] = React.useState(false)
  const reduce = useReduced()
  const play = (over || live) && !reduce
  React.useEffect(() => {
    if (play) setSrc(p.video)
    const v = vid.current
    if (!v || !src) return
    if (play) v.play().catch(() => undefined)
    else v.pause()
  }, [play, src, p.video])
  React.useEffect(() => {
    api({
      show: async (at) => {
        const v = vid.current
        if (!v || !at) return
        // a card nobody has hovered yet has no film to land on
        setSrc(p.video)
        await seekTo(v, at)
        setUp(true)
      },
    })
    return () => api(null)
  }, [api, p.video])
  return (
    <article className="sw-card" onPointerEnter={(e) => e.pointerType === "mouse" && setOver(true)} onPointerLeave={() => setOver(false)} onFocus={() => { onFocus(); setOver(true) }} onBlur={() => setOver(false)}>
      <div ref={pic} className="sw-pic" data-card-pic={p.id}>
        <img src={p.poster} alt="" width={1280} height={720} decoding="async" draggable={false} />
        <video ref={vid} src={src} muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1} style={{ opacity: up ? 1 : 0 }} onPlaying={() => setUp(true)} />
      </div>
      <div className="sw-card-t">
        <h3 className="sw-h3">{p.title}</h3>
        <p>{p.line}</p>
        <div className="sw-card-m">
          <span>{p.client}</span>
          <button type="button" data-open-case={p.id} onClick={() => pic.current && onOpen(pic.current)}>
            <span>Open<span className="sw-sr"> {p.title}</span></span>
            <Steps />
          </button>
        </div>
      </div>
    </article>
  )
}
type WorkProps = { projects: StepwallProject[]; onOpen: (id: string, pic: HTMLElement) => void; cards: { current: Record<string, CardApi | null> } }
function Work({ projects, onOpen, cards }: WorkProps) {
  const view = React.useRef(null as HTMLDivElement | null)
  const track = React.useRef(null as HTMLDivElement | null)
  const [at, setAt] = React.useState(0)
  const goal = React.useRef(0)
  const touch = React.useRef(false)
  const [coarse, setCoarse] = React.useState(false)
  const seen = useOnScreen(view)
  const apis = React.useMemo(() => projects.map((p) => (a: CardApi | null) => { cards.current[p.id] = a }), [projects, cards])
  const to = React.useCallback((i: number) => {
    const n = clamp(i, 0, projects.length - 1)
    goal.current = n
    setAt(n)
  }, [projects.length])
  React.useEffect(() => {
    setCoarse(window.matchMedia("(hover: none)").matches)
    const el = view.current
    const tr = track.current
    if (!el || !tr) return
    const reduce = reducedNow()
    let x = 0
    let drag = null as null | { id: number; x0: number; from: number; moved: boolean; v: number; px: number; pt: number }
    let block = false
    let hand = 0
    const stops = () => {
      const max = Math.max(0, tr.scrollWidth - el.clientWidth)
      return Array.from(tr.children).map((c) => Math.min((c as HTMLElement).offsetLeft - (tr.children[0] as HTMLElement).offsetLeft, max))
    }
    let st = stops()
    const ro = new ResizeObserver(() => {
      st = stops()
      if (reduce) x = st[goal.current]
    })
    ro.observe(el)
    const down = (e: PointerEvent) => {
      if (e.button) return
      block = false
      drag = { id: e.pointerId, x0: e.clientX, from: x, moved: false, v: 0, px: e.clientX, pt: performance.now() }
      hand = x
      touch.current = true
    }
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return
      const dx = e.clientX - drag.x0
      if (!drag.moved && Math.abs(dx) > 6) {
        drag.moved = true
        el.setPointerCapture(e.pointerId)
        el.dataset.drag = "1"
      }
      if (!drag.moved) return
      const now = performance.now()
      const dt = Math.max(now - drag.pt, 1)
      drag.v = drag.v * 0.7 + (-(e.clientX - drag.px) / dt) * 1000 * 0.3
      drag.px = e.clientX
      drag.pt = now
      const raw = drag.from - dx
      const max = st[st.length - 1]
      hand = raw < 0 ? raw * 0.35 : raw > max ? max + (raw - max) * 0.35 : raw
    }
    const up = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return
      if (drag.moved) {
        block = true
        setTimeout(() => { block = false }, 60)
        to(snapTo(hand, performance.now() - drag.pt > 90 ? 0 : drag.v, st))
      }
      drag = null
      delete el.dataset.drag
    }
    const click = (e: MouseEvent) => {
      if (block) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    const keep = () => { el.scrollLeft = 0 }
    el.addEventListener("pointerdown", down)
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)
    el.addEventListener("click", click, true)
    el.addEventListener("scroll", keep)
    const stop = tickWhileSeen(el, (dt) => {
      const g = drag && drag.moved ? hand : st[goal.current] || 0
      x = reduce ? g : damp(x, g, drag && drag.moved ? 0.045 : 0.24, dt)
      tr.style.transform = "translate3d(" + (-x).toFixed(2) + "px,0,0)"
    }, "30%")
    return () => {
      ro.disconnect()
      stop()
      el.removeEventListener("pointerdown", down)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", up)
      el.removeEventListener("pointercancel", up)
      el.removeEventListener("click", click, true)
      el.removeEventListener("scroll", keep)
    }
  }, [to])
  return (
    <section className="sw-sec sw-on-grey" data-sec="work">
      <div className="sw-w sw-split">
        <Heading lines={["Work you can", "open and touch"]} />
        <p className="sw-aside">Four published pieces, each running from its own recording. Drag the row, rest on a picture to play it, or open one to read how it works.</p>
      </div>
      <div ref={view} className="sw-view" role="group" aria-label="Projects">
        <div ref={track} className="sw-track">
          {projects.map((p, i) => (
            <Card key={p.id} p={p} live={coarse && seen && at === i} api={apis[i]} onFocus={() => { if (!touch.current) to(i); touch.current = false }} onOpen={(pic) => onOpen(p.id, pic)} />
          ))}
        </div>
      </div>
      <div className="sw-w sw-ctrl">
        <button type="button" className="sw-arrow" aria-label="Previous project" disabled={at === 0} onClick={() => to(at - 1)}><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M12 4 6 10l6 6" /></svg></button>
        <button type="button" className="sw-arrow" aria-label="Next project" disabled={at === projects.length - 1} onClick={() => to(at + 1)}><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="m8 4 6 6-6 6" /></svg></button>
        <span className="sw-meter" aria-hidden="true">{projects.map((p, i) => <i key={p.id} data-on={i === at || undefined} />)}</span>
        <span className="sw-sr" aria-live="polite">{projects[at].title}</span>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Stages: the visitor takes the decision
// ---------------------------------------------------------------------------
const PATHS = ["M88 210 H300", "M300 210 C 420 210, 400 92, 540 92", "M300 210 C 420 210, 400 328, 540 328"]
function Stages() {
  const box = React.useRef(null as HTMLDivElement | null)
  const cart = React.useRef(null as HTMLSpanElement | null)
  const [pick, setPick] = React.useState(0)
  const want = React.useRef(0)
  want.current = pick
  React.useEffect(() => {
    const el = box.current
    const c = cart.current
    if (!el || !c) return
    const lines = Array.from(el.querySelectorAll("path[data-live]")) as SVGPathElement[]
    const len = lines.map((l) => l.getTotalLength())
    const reduce = reducedNow()
    let s = reduce ? 1 : 0
    let v = 1
    const write = () => {
      const k = s <= 1 ? 0 : v
      const f = s <= 1 ? s : s - 1
      const pt = lines[k].getPointAtLength(len[k] * f)
      c.style.left = (pt.x / 640) * 100 + "%"
      c.style.top = (pt.y / 420) * 100 + "%"
      lines.forEach((l, i) => {
        const a = i === 0 ? Math.min(s, 1) : i === v ? Math.max(0, s - 1) : 0
        l.style.strokeDasharray = len[i] * a + " " + (len[i] + 4)
        l.style.opacity = a > 0.002 ? "1" : "0"
      })
    }
    write()
    return tickWhileSeen(el, (dt) => {
      const w = want.current
      const inn = el.getBoundingClientRect().top < window.innerHeight * 0.7
      if (s <= 1.004 && w) v = w
      const goal = !inn ? s : w === 0 ? 1 : w === v ? 2 : 1
      if (reduce) s = goal
      else {
        const d = goal - s
        s += Math.sign(d) * Math.min(Math.abs(d), dt * clamp(Math.abs(d) * 2.6 + 0.02, 0.02, 1.05))
      }
      write()
    })
  }, [])
  const list = [
    { t: "Check", d: "I read the page and write down what is wrong, what it does to visitors and what I would fix first." },
    { t: "Decide", d: "You read the list. Take it to your own team, hand it back to me, or put it in a drawer." },
    { t: "Build", d: "I rebuild what the list named, in that order, and take the readings again at the end." },
  ]
  return (
    <section className="sw-sec sw-on-white" data-sec="stages">
      <div className="sw-w">
        <Heading lines={["You pick how", "far we go"]} />
        <div className="sw-stages">
          <ol>
            {list.map((l, i) => <li key={l.t} data-on={(i < 2 || pick === 2) || undefined} data-off={(i === 2 && pick === 1) || undefined}><h3 className="sw-h4">{l.t}</h3><p>{l.d}</p></li>)}
          </ol>
          <div className="sw-fork">
            <div ref={box} className="sw-fork-d">
              <svg viewBox="0 0 640 420" aria-hidden="true">
                {PATHS.map((d, i) => <path key={i} d={d} />)}
                {PATHS.map((d, i) => <path key={"l" + i} d={d} data-live="" />)}
              </svg>
              <span className="sw-node" style={{ left: "13.75%", top: "50%" }}>Check</span>
              <span className="sw-node" style={{ left: "46.9%", top: "50%" }}>Decide</span>
              <span className="sw-node sw-node-end" data-on={pick === 1 || undefined} style={{ left: "84.4%", top: "21.9%" }}>Keep the list</span>
              <span className="sw-node sw-node-end" data-on={pick === 2 || undefined} style={{ left: "84.4%", top: "78.1%" }}>Build it</span>
              <span ref={cart} className="sw-cart" aria-hidden="true"><Mark size={16} /></span>
            </div>
            <div className="sw-choice" role="group" aria-label="Your decision">
              <button type="button" aria-pressed={pick === 1} onClick={() => setPick(pick === 1 ? 0 : 1)}>Stop here</button>
              <button type="button" aria-pressed={pick === 2} onClick={() => setPick(pick === 2 ? 0 : 2)}>Go on</button>
              <div className="sw-choice-t" aria-live="polite">
                {["Your move. Pick one and see where it leads.", "The list is yours to keep, and the work ends there.", "The list becomes the plan, and the first fix on it starts."].map((t, i) => (
                  <span key={t} className="sw-swap" data-on={pick === i || undefined} aria-hidden={pick !== i}>{t}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Cost: a block that walks an isometric floor
// ---------------------------------------------------------------------------
const TW = 58
const TH = 33
const iso = (x: number, y: number, z = 0) => [300 + (x - y) * TW, 118 + (x + y) * TH - z]
const poly = (p: number[][]) => p.map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" ")
const COSTS = [
  { t: "Visitors' time", d: "Every wait is spent by someone who came to do something else. They remember the wait, and not what they came for.", at: [0, 3] },
  { t: "Their trust", d: "A button that jumps or a form that forgets makes people wonder what else is broken behind it.", at: [2, 1] },
  { t: "Your own hours", d: "A page nobody dares to touch turns each small change into a long afternoon.", at: [3, 3] },
]
function Cost() {
  const box = React.useRef(null as HTMLDivElement | null)
  const cube = React.useRef(null as SVGGElement | null)
  const [on, setOn] = React.useState(1)
  const want = React.useRef(1)
  want.current = on
  React.useEffect(() => {
    const el = box.current
    const g = cube.current
    if (!el || !g) return
    const reduce = reducedNow()
    let x = COSTS[1].at[0]
    let y = COSTS[1].at[1]
    let hop = 0
    const tiles = Array.from(el.querySelectorAll("[data-tile]")) as SVGGElement[]
    const press = tiles.map(() => 0)
    return tickWhileSeen(el, (dt) => {
      const [gx, gy] = COSTS[want.current].at
      if (reduce) {
        x = gx
        y = gy
      } else {
        // one axis at a time, the way a block slides on a grid
        const s = dt * 2.7
        const ex = gx - x
        const ey = gy - y
        if (Math.abs(ex) > 0.004) x += Math.sign(ex) * Math.min(Math.abs(ex), s * clamp(Math.abs(ex) * 2.2, 0.06, 1))
        if (Math.abs(ex) < 0.12) y += Math.sign(ey) * Math.min(Math.abs(ey), s * clamp(Math.abs(ey) * 2.2, 0.06, 1))
      }
      const far = Math.min(1, Math.abs(gx - x) + Math.abs(gy - y))
      hop = damp(hop, far, 0.12, dt)
      const [px, py] = iso(x, y)
      const [ox, oy] = iso(0, 0)
      g.setAttribute("transform", "translate(" + (px - ox).toFixed(2) + " " + (py - oy - hop * 7).toFixed(2) + ")")
      tiles.forEach((t, i) => {
        const d = Math.hypot((i % 4) - x, Math.floor(i / 4) - y)
        press[i] = damp(press[i], Math.exp(-d * d * 1.6), 0.2, dt)
        t.setAttribute("transform", "translate(0 " + (press[i] * 6).toFixed(2) + ")")
        ;(t.lastChild as SVGElement).style.opacity = press[i].toFixed(3)
      })
    })
  }, [])
  const e = 0.1
  const f = 1 - e
  const z = 92
  const top = [iso(e, e, z), iso(f, e, z), iso(f, f, z), iso(e, f, z)]
  const left = [iso(e, f, z), iso(f, f, z), iso(f, f), iso(e, f)]
  const right = [iso(f, e, z), iso(f, f, z), iso(f, f), iso(f, e)]
  const cell = (a: number, b: number, w: number, h: number) => poly([iso(a, b, z), iso(a + w, b, z), iso(a + w, b + h, z), iso(a, b + h, z)])
  const u = 0.065
  const k = [[0, 0, 3, 10], [3.5, 3.5, 3, 3], [7, 0, 3, 3], [7, 7, 3, 3]]
  return (
    <section className="sw-sec sw-sec-flat sw-on-white" data-sec="cost">
      <div className="sw-w sw-cost">
        <div className="sw-cost-t">
          <Heading lines={["What a slow", "page uses up"]} />
          <div className="sw-cost-l">
            {COSTS.map((c, i) => (
              <div key={c.t} data-on={on === i || undefined} onPointerEnter={(ev) => ev.pointerType === "mouse" && setOn(i)}>
                <h3 className="sw-h4"><button type="button" aria-expanded={on === i} onClick={() => setOn(i)}>{c.t}</button></h3>
                <div className="sw-fold" aria-hidden={on !== i}><div><p>{c.d}</p></div></div>
              </div>
            ))}
          </div>
        </div>
        <div ref={box} className="sw-floor">
          <svg viewBox="40 0 520 420" aria-hidden="true">
            <defs>
              <linearGradient id="sw-cube-t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f3f7f4" /><stop offset="1" stopColor="#d3dcd6" /></linearGradient>
              <linearGradient id="sw-cube-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a8f58" /><stop offset="1" stopColor="#0b3d29" /></linearGradient>
              <linearGradient id="sw-cube-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#17523a" /><stop offset="1" stopColor="#082219" /></linearGradient>
              <linearGradient id="sw-cube-s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#0b211d" stopOpacity=".34" /><stop offset="1" stopColor="#0b211d" stopOpacity="0" /></linearGradient>
            </defs>
            {Array.from({ length: 16 }, (_, i) => {
              const a = i % 4
              const b = Math.floor(i / 4)
              const g = 0.035
              const q = [iso(a + g, b + g), iso(a + 1 - g, b + g), iso(a + 1 - g, b + 1 - g), iso(a + g, b + 1 - g)]
              const hit = COSTS.findIndex((c) => c.at[0] === a && c.at[1] === b)
              return (
                <g key={i} data-tile="" className={hit < 0 ? undefined : "sw-tile-hit"} onClick={hit < 0 ? undefined : () => setOn(hit)}>
                  <polygon points={poly([q[3], q[2], [q[2][0], q[2][1] + 9], [q[3][0], q[3][1] + 9]])} fill="#cfd6d2" />
                  <polygon points={poly([q[2], q[1], [q[1][0], q[1][1] + 9], [q[2][0], q[2][1] + 9]])} fill="#bcc5c0" />
                  <polygon points={poly(q)} fill={hit < 0 ? "#eceeed" : "#d9ede1"} />
                  <polygon points={poly(q)} fill="#35d07f" style={{ opacity: 0 }} />
                </g>
              )
            })}
            <g ref={cube}>
              <polygon points={poly([iso(f, e), iso(f + 1.15, e + 0.12), iso(f + 1.15, f + 0.12), iso(f, f)])} fill="url(#sw-cube-s)" />
              <polygon points={poly(left)} fill="url(#sw-cube-l)" />
              <polygon points={poly(right)} fill="url(#sw-cube-r)" />
              <polygon points={poly(top)} fill="url(#sw-cube-t)" />
              {k.map((c, i) => <polygon key={i} points={cell(0.175 + c[0] * u, 0.175 + c[1] * u, c[2] * u, c[3] * u)} fill="#0b211d" />)}
            </g>
          </svg>
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Fields: five bars, one stands open
// ---------------------------------------------------------------------------
function Fields({ items }: { items: StepwallField[] }) {
  const [on, setOn] = React.useState(0)
  return (
    <section className="sw-sec sw-on-grey" data-sec="fields">
      <div className="sw-w">
        <Heading lines={["Built for people", "who are busy"]} />
        <div className="sw-fields">
          {items.map((f, i) => (
            <button key={f.name} type="button" className="sw-field" aria-expanded={on === i} onClick={() => setOn(i)} onFocus={() => setOn(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)}>
              <img src={f.image} alt={f.alt} width={1080} height={720} loading="lazy" />
              <span className="sw-field-n">{f.name}</span>
              <span className="sw-field-l">{f.line}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Close and footer
// ---------------------------------------------------------------------------
function Dashes() {
  const ref = React.useRef(null as HTMLCanvasElement | null)
  React.useEffect(() => {
    const cv = ref.current
    const g = cv?.getContext("2d")
    if (!cv || !g) return
    const reduce = reducedNow()
    let w = 1
    let h = 1
    let t = 0
    let glow = 0
    const m = { x: 0, y: 0, in: false }
    const at = { x: 0, y: 0 }
    const draw = () => {
      const gap = w < 700 ? 20 : 26
      const cols = Math.ceil(w / gap) + 1
      const rows = Math.ceil(h / gap) + 2
      g.clearRect(0, 0, w, h)
      g.lineCap = "butt"
      const slide = (t * 7) % gap
      const line = Math.floor((t * 7) / gap)
      for (let r = -1; r < rows; r++) {
        const y = r * gap + slide
        const edge = clamp(y / (h * 0.75), 0, 1) * clamp((h - y) / (h * 0.2), 0, 1)
        if (edge <= 0.01) continue
        for (let c = 0; c < cols; c++) {
          const x = (c - 0.25) * gap + (((r - line) % 2) + 2) % 2 * gap * 0.5
          const dx = x - at.x
          const dy = y - at.y
          const near = glow * Math.exp(-(dx * dx + dy * dy) / 26000)
          const wave = 0.5 + 0.5 * Math.sin(x * 0.006 + t * 0.6 + (r - line) * 0.45)
          let d = Math.atan2(dy, dx) - -1.02
          d = Math.atan2(Math.sin(d * 2), Math.cos(d * 2)) / 2
          const a = -1.02 + d * near
          const l = gap * (0.2 + 0.2 * wave * edge + 0.16 * near)
          g.strokeStyle = "rgba(53,208,127," + (edge * (0.16 + 0.5 * wave + 0.5 * near)).toFixed(3) + ")"
          g.lineWidth = 1.6 + near * 1.4
          g.beginPath()
          g.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l)
          g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l)
          g.stroke()
        }
      }
    }
    const ro = new ResizeObserver(() => {
      w = cv.clientWidth
      h = cv.clientHeight
      const d = Math.min(window.devicePixelRatio || 1, 2)
      cv.width = Math.round(w * d)
      cv.height = Math.round(h * d)
      g.setTransform(d, 0, 0, d, 0, 0)
      draw()
    })
    ro.observe(cv)
    if (reduce) return () => ro.disconnect()
    const move = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect()
      m.x = e.clientX - r.left
      m.y = e.clientY - r.top
      m.in = e.pointerType === "mouse" && m.y > -60 && m.y < r.height + 60
    }
    window.addEventListener("pointermove", move, { passive: true })
    const stop = tickWhileSeen(cv, (dt) => {
      t += dt
      glow = damp(glow, m.in ? 1 : 0, 0.35, dt)
      at.x = damp(at.x, m.x, 0.16, dt)
      at.y = damp(at.y, m.y, 0.16, dt)
      draw()
    })
    return () => {
      ro.disconnect()
      stop()
      window.removeEventListener("pointermove", move)
    }
  }, [])
  return <canvas ref={ref} className="sw-dashes" aria-hidden="true" />
}
function Wordmark({ name }: { name: string }) {
  const ref = React.useRef(null as HTMLDivElement | null)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    // as wide as the page allows, whatever the name is
    const fit = () => {
      const w = (el.parentElement?.clientWidth || 0) - parseFloat(getComputedStyle(el.parentElement as Element).paddingLeft) * 2
      if (w > 0 && el.offsetWidth) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * w) / (el.offsetWidth * 0.965) + "px"
    }
    fit()
    const ro = new ResizeObserver(fit)
    if (el.parentElement) ro.observe(el.parentElement)
    document.fonts?.addEventListener("loadingdone", fit)
    const unfit = () => {
      ro.disconnect()
      document.fonts?.removeEventListener("loadingdone", fit)
    }
    if (reducedNow()) return unfit
    const cuts = Array.from(el.children) as HTMLElement[]
    const x = [-16, 11, -7, 13, -10]
    // stand apart before anyone can see it, so the first frame is not a jump
    cuts.forEach((c, i) => { c.style.transform = "translate3d(" + x[i] + "%,0,0)" })
    let mx = 0
    let my = -1
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      mx = ((e.clientX - r.left) / r.width) * 2 - 1
      my = ((e.clientY - r.top) / r.height) * 5
    }
    const out = () => { my = -1 }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerleave", out)
    const stop = tickWhileSeen(el, (dt) => {
      const r = el.getBoundingClientRect()
      const inn = r.top + r.height * 0.45 < window.innerHeight
      cuts.forEach((c, i) => {
        const d = my < 0 ? 9 : Math.abs(my - i - 0.5)
        const goal = !inn ? [-16, 11, -7, 13, -10][i] : mx * 5 * Math.exp(-d * d * 0.7) * (i % 2 ? -1 : 1)
        x[i] = damp(x[i], goal, 0.3 + i * 0.05, dt)
        c.style.transform = "translate3d(" + x[i].toFixed(3) + "%,0,0)"
      })
    })
    return () => {
      unfit()
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerleave", out)
      stop()
    }
  }, [])
  return (
    <div ref={ref} className="sw-word" role="img" aria-label={name} style={{ fontSize: "min(29vw, " + 186 / Math.max(name.length, 1) + "vw)" }}>
      {[0, 1, 2, 3, 4].map((i) => <span key={i} aria-hidden="true" style={{ clipPath: "inset(" + (i * 20 - 0.1) + "% -20% " + (80 - i * 20 - 0.1) + "% -20%)" }}>{name}</span>)}
    </div>
  )
}
function Close({ email, name, links, jump }: { email: string; name: string; links: StepwallLink[]; jump: (id: string) => void }) {
  return (
    <footer className="sw-close sw-on-pine" data-sec="close">
      <div className="sw-w sw-close-in">
        <Heading lines={["Send me the page", "that bothers you"]} />
        <p>A link and one sentence about what goes wrong is enough to start.</p>
        <Button href={"mailto:" + email}>Start a project</Button>
      </div>
      <Dashes />
      <div className="sw-w sw-foot">
        <a className="sw-foot-m" href={"mailto:" + email}>{email}</a>
        <ul>{NAV.map((n) => <li key={n.id}><a href={"#" + n.id} onClick={(e) => { e.preventDefault(); jump(n.id) }}>{n.label}</a></li>)}</ul>
        <ul>{links.map((l) => <li key={l.label}><a href={l.href} target="_blank" rel="noreferrer">{l.label}</a></li>)}</ul>
      </div>
      <div className="sw-w sw-word-w"><Wordmark name={name} /></div>
    </footer>
  )
}

// ---------------------------------------------------------------------------
// The inner page
// ---------------------------------------------------------------------------
/** The two keys this page adds to history.state while a project is open: which one, and the host's scroll setting to give back. */
const CASE_KEY = "stepwallCase"
const SCROLL_KEY = "stepwallScroll"

type CaseProps = { p: StepwallProject; next: StepwallProject; start: number; vid: { current: HTMLVideoElement | null }; onBack: () => void; onNext: (pic: HTMLElement) => void }
function CaseView({ p, next, start, vid, onBack, onNext }: CaseProps) {
  const pic = React.useRef(null as HTMLDivElement | null)
  const nextPic = React.useRef(null as HTMLDivElement | null)
  const notes = React.useRef(null as HTMLDivElement | null)
  const seen = useSeen(notes, "-10%")
  const [play, setPlay] = React.useState(false)
  const [up, setUp] = React.useState(false)
  React.useEffect(() => {
    const v = vid.current
    if (!v) return
    let live = true
    v.pause()
    seekTo(v, start).then(() => {
      if (!live) return
      if (start > 0) setUp(true)
      v.dataset.set = "1"
      if (!reducedNow()) setPlay(true)
    })
    return () => { live = false }
  }, [p.id, start, vid])
  React.useEffect(() => {
    const v = vid.current
    if (!v) return
    if (play) v.play().catch(() => setPlay(false))
    else v.pause()
  }, [play, vid])
  return (
    <main className="sw-case sw-on-grey">
      <div className="sw-w sw-case-top">
        <button type="button" className="sw-back" onClick={onBack}><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M12 4 6 10l6 6" /></svg><span>All work</span></button>
        <div className="sw-split">
          <h1 className="sw-h2" tabIndex={-1} data-case-title=""><Cut lines={[p.title]} show delay={420} /></h1>
          <p className="sw-aside">{p.line}</p>
        </div>
      </div>
      <div className="sw-w">
        <div ref={pic} className="sw-pic sw-case-pic" data-case-pic="">
          <img src={p.poster} alt={p.line} width={1280} height={720} />
          {p.video ? <video key={p.id} ref={vid} src={p.video} muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1} style={{ opacity: up ? 1 : 0 }} onPlaying={() => setUp(true)} /> : null}
        </div>
        <div className="sw-case-bar">
          <span>{p.client}</span>
          <span>{p.kind}</span>
          {p.video ? <button type="button" onClick={() => setPlay(!play)}>{play ? "Pause" : "Play"}</button> : null}
          {p.href ? <a href={p.href} target="_blank" rel="noreferrer">Open the live piece</a> : null}
        </div>
      </div>
      <div ref={notes} className="sw-w sw-notes" data-in={seen || undefined}>
        {p.notes.map((n, i) => (
          <div key={n.title} style={{ ["--i" as string]: i }}><i aria-hidden="true" /><h2 className="sw-h3">{n.title}</h2><p>{n.body}</p></div>
        ))}
      </div>
      <Seam from="grey" to="pine" kind={1} />
      <section className="sw-next sw-on-pine">
        <div className="sw-w">
          <button type="button" className="sw-next-b" onClick={() => nextPic.current && onNext(nextPic.current)}>
            <span className="sw-next-t"><span className="sw-h2">{next.title}</span><span className="sw-next-l"><span>Next</span><Steps /></span></span>
            <span ref={nextPic as unknown as { current: HTMLSpanElement | null }} className="sw-pic sw-next-pic"><img src={next.poster} alt="" width={1280} height={720} /></span>
          </button>
        </div>
      </section>
    </main>
  )
}

// ---------------------------------------------------------------------------
export default function StepwallStudioTemplate({
  height = "100svh",
  intro = true,
  name = "Kedhar",
  email = EMAIL,
  headline = ["Stiff pages,", "rebuilt to move"],
  lede = "Kedhareswer Naidu finds what slows a site down, then rebuilds that part in React and TypeScript.",
  ctaLabel = "Start a project",
  clients = ["Client 1", "Client 2", "Client 3"],
  problems = PROBLEMS,
  projects = PROJECTS,
  fields = FIELDS,
  links = LINKS,
  className = "",
}: StepwallStudioTemplateProps) {
  const root = React.useRef(null as HTMLDivElement | null)
  const cover = React.useRef(null as HTMLDivElement | null)
  const caseVid = React.useRef(null as HTMLVideoElement | null)
  const cards = React.useRef({} as Record<string, CardApi | null>)
  const [open, setOpen] = React.useState(null as string | null)
  const [start, setStart] = React.useState(0)
  const [ready, setReady] = React.useState(false)
  const shown = React.useRef(null as string | null)
  const busy = React.useRef(false)
  const homeY = React.useRef(0)
  const painted = React.useRef(null as null | (() => void))
  const glide = React.useRef(null as null | (() => void))
  const unlock = React.useRef(null as null | (() => void))
  const onReady = React.useCallback(() => setReady(true), [])
  const now = projects.findIndex((p) => p.id === open)

  React.useEffect(() => {
    if (document.querySelector("link[data-stepwall-font]")) return
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = FONT_HREF
    l.setAttribute("data-stepwall-font", "")
    document.head.appendChild(l)
  }, [])
  React.useLayoutEffect(() => {
    painted.current?.()
    painted.current = null
  }, [open])

  const scrollTo = React.useCallback((id: string, smooth: boolean) => {
    const el = root.current
    const sec = el?.querySelector("[data-sec=" + id + "]")
    if (!el || !sec) return
    const sc = scrollerOf(el)
    const base = sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top
    const from = sc.scrollTop
    const pad = id === "top" ? 0 : -Math.min(parseFloat(getComputedStyle(sec).paddingTop) - 96, 0)
    const end = clamp(from + sec.getBoundingClientRect().top - base - pad, 0, sc.scrollHeight - sc.clientHeight)
    glide.current?.()
    if (!smooth || reducedNow()) {
      sc.scrollTop = end
      return
    }
    let t = 0
    const long = clamp(0.7 + Math.abs(end - from) / 4200, 0.8, 1.8)
    const stop = addTick((dt) => {
      t += dt / long
      sc.scrollTo({ top: from + (end - from) * easeIO(Math.min(t, 1)), behavior: "instant" as ScrollBehavior })
      if (t >= 1) glide.current?.()
    })
    const cut = () => glide.current?.()
    window.addEventListener("wheel", cut, { passive: true })
    window.addEventListener("touchstart", cut, { passive: true })
    glide.current = () => {
      stop()
      window.removeEventListener("wheel", cut)
      window.removeEventListener("touchstart", cut)
      glide.current = null
    }
  }, [])

  /** Close the wall over the page, change what is behind it, open it again. One picture stays in front throughout. */
  const change = async (to: string | null, pic: HTMLElement | null, section = "") => {
    const el = root.current
    const cv = cover.current
    if (!el || !cv || busy.current) return
    busy.current = true
    glide.current?.()
    const sc = scrollerOf(el)
    const from = shown.current
    if (from === null) homeY.current = sc.scrollTop
    const film = pic?.querySelector("video") as HTMLVideoElement | null
    const time = film && film.style.opacity === "1" ? film.currentTime : 0
    const swap = async () => {
      const wait = new Promise<void>((ok) => { painted.current = ok })
      setStart(time)
      shown.current = to
      setOpen(to)
      await wait
      if (to !== null) sc.scrollTop = Math.max(0, sc.scrollTop + el.getBoundingClientRect().top - (sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top))
      else if (section) scrollTo(section, false)
      else sc.scrollTop = homeY.current
    }
    const focus = () => {
      const t = to !== null ? el.querySelector("[data-case-title]") : from && !section ? el.querySelector("[data-open-case=" + JSON.stringify(from) + "]") : null
      ;(t as HTMLElement | null)?.focus({ preventScroll: true })
    }
    if (reducedNow()) {
      await swap()
      focus()
      busy.current = false
      settle.current()
      return
    }
    const still = (e: Event) => e.preventDefault()
    window.addEventListener("wheel", still, { passive: false, capture: true })
    window.addEventListener("touchmove", still, { passive: false, capture: true })
    unlock.current = () => {
      window.removeEventListener("wheel", still, true)
      window.removeEventListener("touchmove", still, true)
      unlock.current = null
    }
    const r0 = pic?.getBoundingClientRect()
    let fly = null as HTMLCanvasElement | null
    if (pic && r0 && r0.bottom > 40 && r0.top < window.innerHeight - 40) {
      fly = document.createElement("canvas")
      fly.width = 1280
      fly.height = 720
      const g = fly.getContext("2d")
      const src = time > 0 && film ? film : pic.querySelector("img")
      if (g && src) g.drawImage(src, 0, 0, 1280, 720)
      film?.pause()
      fly.className = "sw-fly"
      Object.assign(fly.style, { left: r0.left + "px", top: r0.top + "px", width: r0.width + "px", height: r0.height + "px" })
      cv.after(fly)
    }
    cv.style.visibility = "visible"
    const cols = Array.from(cv.children) as HTMLElement[]
    const slide = (a: string, b: string, wait: number) =>
      cols.map((c, i) => c.animate([{ transform: "translateY(" + a + ")" }, { transform: "translateY(" + b + ")" }], { duration: 850, delay: wait + ORDER[i] * 58, easing: EASE, fill: "both" }))
    const inn = slide("101%", "0%", 0)
    await Promise.all(inn.map((a) => a.finished))
    await swap()
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
    const goal = fly ? (el.querySelector(to !== null ? "[data-case-pic]" : "[data-card-pic=" + JSON.stringify(from) + "]") as HTMLElement | null) : null
    const jobs = [] as Promise<unknown>[]
    if (fly && goal && r0) {
      const r1 = goal.getBoundingClientRect()
      goal.style.opacity = "0"
      Object.assign(fly.style, { left: r1.left + "px", top: r1.top + "px", width: r1.width + "px", height: r1.height + "px" })
      jobs.push(fly.animate([{ transform: "translate(" + (r0.left - r1.left) + "px," + (r0.top - r1.top) + "px) scale(" + r0.width / r1.width + "," + r0.height / r1.height + ")" }, { transform: "none" }], { duration: 1050, delay: 80, easing: EASE, fill: "both" }).finished)
      if (to === null && from) jobs.push(cards.current[from]?.show(time) || Promise.resolve())
      else if (caseVid.current) jobs.push(new Promise<void>((ok) => {
        const t0 = performance.now()
        const look = () => (caseVid.current?.dataset.set || performance.now() - t0 > 1500 ? ok() : void setTimeout(look, 40))
        look()
      }))
    } else if (fly) {
      fly.remove()
      fly = null
    }
    const out = slide("0%", "-101%", 60)
    inn.forEach((a) => a.cancel())
    await Promise.all(out.map((a) => a.finished).concat(jobs as Promise<Animation>[]))
    if (goal) goal.style.opacity = ""
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
    fly?.remove()
    cv.style.visibility = ""
    out.forEach((a) => a.cancel())
    unlock.current?.()
    focus()
    busy.current = false
    settle.current()
  }
  const latest = React.useRef(change)
  latest.current = change
  const casePic = () => root.current?.querySelector("[data-case-pic]") as HTMLElement | null

  // A project page is one extra history entry at the same address, so Back closes it and Forward opens it again.
  // The host's own state is copied across, and its address, hash and router are never touched.
  const leaving = React.useRef(null as null | { section: string; timer: number })
  const restore = React.useRef(null as null | ScrollRestoration)
  const marked = () => {
    const id = (window.history.state || {})[CASE_KEY]
    return typeof id === "string" && projects.some((p) => p.id === id) ? id : null
  }
  const mark = (id: string) => {
    if (restore.current === null) restore.current = window.history.scrollRestoration
    const state = { ...window.history.state, [CASE_KEY]: id, [SCROLL_KEY]: restore.current }
    try {
      if (marked() !== null) window.history.replaceState(state, "")
      else {
        // the browser would jump the scroll while the wall is still closing
        window.history.scrollRestoration = "manual"
        window.history.pushState(state, "")
      }
    } catch {
      // some embeds refuse history; the page still opens and closes without it
    }
  }
  const show = (id: string, pic: HTMLElement) => {
    if (busy.current || leaving.current) return
    mark(id)
    void latest.current(id, pic)
  }
  const close = (section = "") => {
    if (busy.current || leaving.current) return
    const shut = () => void latest.current(null, section ? null : casePic(), section)
    if (marked() === null) return shut()
    // popstate does the closing; the timer covers a host that swallows it
    leaving.current = { section, timer: window.setTimeout(() => { leaving.current = null; shut() }, 600) }
    window.history.back()
  }
  /** Bring the page in line with the history entry the browser is on. Runs again after a change, in case Back was pressed during it. */
  const settle = React.useRef(() => {})
  settle.current = () => {
    if (busy.current || !root.current) return
    const want = marked()
    if (want === shown.current) return
    const section = leaving.current?.section || ""
    const pic = want === null ? (section ? null : casePic()) : (root.current.querySelector("[data-card-pic=" + JSON.stringify(want) + "]") as HTMLElement | null)
    void latest.current(want, pic, section)
  }
  React.useLayoutEffect(() => {
    // a reload, or the host coming back to this entry, lands on the project that was open
    const id = marked()
    if (id !== null) {
      restore.current = window.history.state[SCROLL_KEY] === "manual" ? "manual" : "auto"
      shown.current = id
      setOpen(id)
    }
    const pop = () => {
      settle.current()
      if (leaving.current) window.clearTimeout(leaving.current.timer)
      leaving.current = null
    }
    const giveBack = () => {
      if (restore.current !== null) window.history.scrollRestoration = restore.current
    }
    window.addEventListener("popstate", pop)
    window.addEventListener("pagehide", giveBack)
    return () => {
      window.removeEventListener("popstate", pop)
      window.removeEventListener("pagehide", giveBack)
      giveBack()
      if (leaving.current) window.clearTimeout(leaving.current.timer)
      leaving.current = null
      glide.current?.()
      unlock.current?.()
    }
  }, [])
  const jump = (id: string) => (open === null ? scrollTo(id, true) : close(id))
  const closeRef = React.useRef(close)
  closeRef.current = close
  React.useEffect(() => {
    if (open === null) return
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented && !root.current?.querySelector(".sw-menu[data-open]")) closeRef.current()
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [open])

  const tokens = {
    ["--color-background" as string]: "#eff1ef",
    ["--color-foreground" as string]: "#0b211d",
    ["--color-muted-foreground" as string]: "#4a5b56",
    ["--color-border" as string]: "#d3d9d5",
    ["--color-primary" as string]: "#35d07f",
  }
  return (
    <div ref={root} className={"sw-root " + className} style={tokens}>
      <style>{CSS}</style>
      <Nav root={root} ready={ready || open !== null} inCase={open !== null} name={name} email={email} jump={jump} />
      <div hidden={open !== null}>
        <Hero height={height} headline={headline} lede={lede} cta={ctaLabel} email={email} clients={clients} intro={intro} onReady={onReady} />
        <main>
          <Seam from="pine" to="grey" kind={4} over hold={!ready} />
          <Problems items={problems} />
          <About links={links} />
          <Method />
          <Seam from="grey" to="pine" kind={1} />
          <Offers />
          <Seam from="pine" to="grey" kind={2} />
          <Work projects={projects} cards={cards} onOpen={show} />
          <Seam from="grey" to="white" kind={3} />
          <Stages />
          <Cost />
          <Seam from="white" to="grey" kind={2} />
          <Fields items={fields} />
          <Seam from="grey" to="pine" kind={0} />
        </main>
        <Close email={email} name={name} links={links} jump={jump} />
      </div>
      {now >= 0 ? (
        <CaseView key={projects[now].id} p={projects[now]} next={projects[(now + 1) % projects.length]} start={start} vid={caseVid} onBack={() => close()} onNext={(pic) => show(projects[(now + 1) % projects.length].id, pic)} />
      ) : null}
      <div ref={cover} className="sw-cover" aria-hidden="true">
        {SEVEN.map((c) => <i key={c} style={{ left: "calc(100% / 7 * " + c + ")" }} />)}
      </div>
    </div>
  )
}

const CSS = `
.sw-root { --g: clamp(20px, 2.85vw, 56px); --ease: cubic-bezier(.65,0,.15,1); --pine: #0b211d; --pine2: #12302a; --grey: #eff1ef; --white: #ffffff; --green: #35d07f; --leaf: #0f7a45; --mute: #4a5b56; --line: #d3d9d5; position: relative; width: 100%; overflow-x: clip; background: var(--grey); color: var(--pine); font-family: "Host Grotesk", Arial, sans-serif; font-size: 16px; line-height: 1.5; font-weight: 400; -webkit-font-smoothing: antialiased; }
.sw-root *, .sw-root *::before, .sw-root *::after { box-sizing: border-box; }
.sw-root :where(h1, h2, h3, p, ul, ol) { margin: 0; padding: 0; list-style: none; font-weight: 400; }
.sw-root :where(button) { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; text-align: inherit; }
.sw-root :where(a) { color: inherit; text-decoration: none; }
.sw-root :where(img, video, canvas, svg) { display: block; max-width: none; }
.sw-root :focus-visible { outline: 2px solid var(--leaf); outline-offset: 3px; }
.sw-root .sw-on-pine :focus-visible, .sw-root .sw-nav :focus-visible { outline-color: var(--green); }
.sw-root [data-case-title]:focus { outline: none; }
.sw-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.sw-on-pine { background: var(--pine); color: #eef4f0; }
.sw-on-grey { background: var(--grey); color: var(--pine); }
.sw-on-white { background: var(--white); color: var(--pine); }
.sw-bg-pine { background: var(--pine); }
.sw-bg-grey { background: var(--grey); }
.sw-bg-white { background: var(--white); }
.sw-w { padding-left: var(--g); padding-right: var(--g); }
.sw-sec { padding: clamp(72px, 9vw, 150px) 0; }
.sw-sec-tight { padding-top: 0; padding-bottom: clamp(16px, 2.4vw, 48px); }
.sw-sec-flat { padding-top: 0; margin-top: -1px; }
.sw-stages { margin-bottom: clamp(-60px, -3vw, 0px); }
.sw-sec p { max-width: 58ch; text-wrap: pretty; }

.sw-h1 { font-size: clamp(38px, min(9.5cqw, 19.2cqh), 190px); line-height: .98; letter-spacing: -.035em; font-weight: 500; }
.sw-h2 { font-size: clamp(36px, 5vw, 96px); line-height: 1.04; letter-spacing: -.032em; font-weight: 500; }
.sw-h3 { font-size: clamp(22px, 1.95vw, 34px); line-height: 1.18; letter-spacing: -.02em; font-weight: 500; }
.sw-h4 { font-size: 20px; line-height: 1.25; letter-spacing: -.012em; font-weight: 500; }
.sw-big { font-size: clamp(22px, 2.15vw, 38px); line-height: 1.32; letter-spacing: -.018em; }
.sw-cut { position: relative; display: block; width: max-content; padding: .08em .06em .16em 0; margin-bottom: -.24em; overflow: hidden; white-space: nowrap; }
.sw-cut-t { opacity: 0; }
.sw-cut.is-done .sw-cut-t { opacity: 1; }
.sw-cut i { position: absolute; left: 0; top: .08em; width: calc(100% - .06em); font-style: normal; transform: translateY(125%); transition: transform 1s var(--ease); }
.sw-cut i:nth-child(even) { transform: translateY(-125%); }
.sw-cut.is-in i { transform: translateY(0); }
.sw-split { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 25vw); gap: 24px var(--g); align-items: end; }
.sw-aside { color: var(--mute); padding-bottom: .5em; }
.sw-swap { opacity: 0; visibility: hidden; transform: translateY(10px); transition: opacity .24s ease, transform .24s ease, visibility 0s .24s; }
.sw-swap[data-on] { opacity: 1; visibility: visible; transform: none; transition: opacity .5s ease .26s, transform .6s cubic-bezier(.2,.7,.2,1) .26s, visibility 0s .26s; }

.sw-steps { display: inline-flex; align-items: flex-end; gap: 2px; height: 14px; }
.sw-steps i { width: 4px; height: 14px; background: currentColor; transform: scaleY(.28); transform-origin: 50% 100%; transition: transform .5s var(--ease); }
.sw-steps i:nth-child(2) { transition-delay: .05s; }
.sw-steps i:nth-child(3) { transition-delay: .1s; }
.sw-steps i:nth-child(4) { transition-delay: .15s; }
:is(a, button):hover > .sw-steps i:nth-child(1), .sw-card:hover .sw-steps i:nth-child(1), :is(a, button):focus-visible > .sw-steps i:nth-child(1), .sw-next-b:hover .sw-steps i:nth-child(1) { transform: scaleY(.4); }
:is(a, button):hover > .sw-steps i:nth-child(2), .sw-card:hover .sw-steps i:nth-child(2), :is(a, button):focus-visible > .sw-steps i:nth-child(2), .sw-next-b:hover .sw-steps i:nth-child(2) { transform: scaleY(.6); }
:is(a, button):hover > .sw-steps i:nth-child(3), .sw-card:hover .sw-steps i:nth-child(3), :is(a, button):focus-visible > .sw-steps i:nth-child(3), .sw-next-b:hover .sw-steps i:nth-child(3) { transform: scaleY(.8); }
:is(a, button):hover > .sw-steps i:nth-child(4), .sw-card:hover .sw-steps i:nth-child(4), :is(a, button):focus-visible > .sw-steps i:nth-child(4), .sw-next-b:hover .sw-steps i:nth-child(4) { transform: scaleY(1); }
.sw-btn { display: inline-flex; align-items: center; gap: 20px; height: 52px; padding: 0 20px 0 22px; background: var(--green); color: var(--pine); font-weight: 500; transition: background .35s ease, transform .3s ease; }
.sw-btn:hover { background: #5fe39d; }
.sw-btn:active { transform: translateY(3px); }

.sw-hero { position: relative; width: 100%; min-height: 400px; overflow: hidden; touch-action: pan-y; container-type: size; }
.sw-hero-cv, .sw-hero-flat { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.sw-count { position: absolute; left: 0; bottom: 0; padding: 0 0 .12em .04em; font-size: clamp(22px, 5.6vw, 108px); line-height: 1; letter-spacing: -.04em; font-weight: 500; font-variant-numeric: tabular-nums; opacity: 0; pointer-events: none; }
.sw-hero-in { position: relative; height: 100%; display: flex; flex-direction: column; justify-content: space-between; padding: clamp(84px, 13.5cqh, 160px) var(--g) clamp(72px, max(12cqh, 6.6cqw), 150px); pointer-events: none; }
.sw-hero-in a { pointer-events: auto; }
.sw-hero-low { max-width: 24em; opacity: 0; transform: translateY(16px); transition: opacity .9s ease .05s, transform 1.1s cubic-bezier(.2,.7,.2,1) .05s; visibility: hidden; }
.sw-hero-low p { font-size: 18px; line-height: 1.5; color: #c6d4cd; margin-bottom: 26px; text-wrap: pretty; }
.sw-hero[data-phase="2"] .sw-hero-low { opacity: 1; transform: none; visibility: visible; }

.sw-nav { position: sticky; top: 0; height: 0; z-index: 50; color: #eef4f0; }
.sw-nav-row { position: absolute; left: 0; right: 0; top: 0; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); pointer-events: none; }
.sw-nav-c { position: relative; height: 60px; transform: translateY(-84px); transition: transform .75s var(--ease); transition-delay: calc(var(--i) * 34ms); }
.sw-nav[data-ready] .sw-nav-c { transform: none; }
.sw-nav[data-away] .sw-nav-c { transform: translateY(-84px); }
.sw-nav-b { position: absolute; left: 0; right: -1px; top: 0; height: 78px; background: var(--pine); transform: translateY(-18px); transition: transform .65s var(--ease), background .4s ease; }
.sw-nav-b::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background: var(--green); opacity: 0; transition: opacity .3s ease; }
.sw-nav-c:hover .sw-nav-b { transform: translateY(-9px); transition-delay: 0s; }
.sw-nav:not([data-solid]) .sw-nav-c:has(a:hover) .sw-nav-b { background: var(--pine2); }
.sw-nav[data-solid] .sw-nav-c[data-on] .sw-nav-b { transform: none; }
.sw-nav[data-solid] .sw-nav-c[data-on] .sw-nav-b::after { opacity: 1; }
.sw-nav-l { position: relative; display: flex; align-items: center; width: 100%; height: 60px; font-size: 16px; pointer-events: auto; transition: transform .5s var(--ease); }
.sw-nav-c:hover .sw-nav-l { transform: translateY(4px); }
.sw-nav .sw-nav-l:focus-visible { outline-offset: -4px; }
.sw-brand { gap: 10px; padding-left: var(--g); font-size: 20px; font-weight: 500; letter-spacing: -.02em; }
.sw-nav-end .sw-nav-l { justify-content: flex-end; padding-right: var(--g); }
.sw-nav-small { display: none; }
.sw-menu { position: fixed; inset: 0; visibility: hidden; transition: visibility 0s 1s; }
.sw-menu[data-open] { visibility: visible; transition: visibility 0s; }
.sw-menu > i { position: absolute; top: 0; width: calc(100% / 7 + 1px); height: 100%; background: var(--pine); transform: translateY(-101%); transition: transform .7s var(--ease); }
.sw-menu[data-open] > i { transform: none; }
.sw-menu-in { position: relative; height: 100%; padding: 0 var(--g) 32px; display: flex; flex-direction: column; opacity: 0; transition: opacity .2s ease; overflow-y: auto; }
.sw-menu[data-open] .sw-menu-in { opacity: 1; transition: opacity .4s ease .5s; }
.sw-menu-x { align-self: flex-end; height: 60px; flex: none; }
.sw-menu-in ul { margin-top: auto; }
.sw-menu-in li a { display: block; padding: 8px 0; font-size: clamp(36px, 11vw, 52px); line-height: 1.1; letter-spacing: -.035em; font-weight: 500; }
.sw-menu-in li { transform: translateY(18px); transition: transform .3s ease; }
.sw-menu[data-open] li { transform: none; transition: transform .8s cubic-bezier(.2,.7,.2,1) calc(.45s + var(--i) * 60ms); }
.sw-menu-in li a.sw-menu-mail { color: var(--green); }

.sw-seam { position: relative; height: clamp(76px, 10.4vw, 190px); overflow: hidden; margin-bottom: -1px; z-index: 2; pointer-events: none; }
.sw-seam-over { background: transparent; margin-top: calc(-1 * clamp(76px, 10.4vw, 190px)); margin-bottom: -1px; }
.sw-seam-c { position: absolute; top: 100%; width: calc(100% / 7 + 1px); height: 70%; }
.sw-seam-b { position: absolute; top: 100%; width: calc(100% / 7); height: 12%; }

.sw-tabs { margin-top: clamp(36px, 4.6vw, 76px); }
.sw-tablist { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); }
.sw-tab { position: relative; height: 60px; padding: 0 20px; color: var(--mute); transition: color .35s ease, background .35s ease; }
.sw-tab > i { position: absolute; left: 0; right: 0; top: 0; height: 3px; background: var(--line); }
.sw-tab > i::after { content: ""; position: absolute; inset: 0; background: var(--leaf); transform: scaleX(0); transform-origin: 0 50%; transition: transform .6s var(--ease); }
.sw-tab span { display: block; transition: transform .45s var(--ease); }
.sw-tab:hover { color: var(--pine); }
.sw-tab:hover span { transform: translateY(3px); }
.sw-tab[aria-selected="true"] { color: var(--pine); background: var(--white); }
.sw-tab[aria-selected="true"] > i::after { transform: none; }
.sw-tab[data-run] > i::after { animation: sw-run 6.5s linear both; }
.sw-tab:focus-visible { outline-offset: -4px; }
.sw-panel { display: grid; grid-template-columns: 40% 60%; background: var(--white); min-height: clamp(360px, 36vw, 720px); }
.sw-panel-t { display: grid; padding: clamp(24px, 2.6vw, 48px) clamp(20px, 2.6vw, 48px); }
.sw-panel-t > div { grid-area: 1 / 1; display: flex; flex-direction: column; justify-content: space-between; gap: 40px; }
.sw-panel-t h3 { font-size: clamp(26px, 2.6vw, 48px); line-height: 1.12; letter-spacing: -.03em; max-width: 13em; text-wrap: balance; }
.sw-panel-t p { color: var(--mute); max-width: 40ch; }
.sw-cphoto { position: relative; overflow: hidden; container-type: size; min-height: 240px; background: #2a1a12; }
.sw-cphoto-base { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.sw-preload { position: absolute; width: 1px; height: 1px; opacity: 0; }
.sw-cphoto-new { position: absolute; inset: 0; }
.sw-cphoto-new span { position: absolute; top: 0; bottom: 0; width: calc(100cqw / 7 + 1px); overflow: hidden; animation: .85s var(--ease) both; }
.sw-cphoto-new img { position: absolute; top: 0; width: 100cqw; height: 100cqh; object-fit: cover; }

.sw-about { display: grid; grid-template-columns: 40% 1fr; }
.sw-about-t { background: var(--white); padding: clamp(24px, 3.4vw, 60px); display: flex; flex-direction: column; justify-content: space-between; gap: 48px; }
.sw-about-t .sw-big { max-width: 25em; }
.sw-about-t ul { display: flex; flex-wrap: wrap; gap: 8px; }
.sw-chip { display: inline-flex; align-items: center; gap: 18px; height: 48px; padding: 0 18px; background: var(--grey); transition: background .35s ease; }
.sw-chip:hover { background: #dff3e7; }
.sw-chip .sw-steps { color: var(--leaf); }
.sw-rows { aspect-ratio: 1; overflow: hidden; display: grid; grid-template-rows: repeat(7, minmax(0, 1fr)); background: #111; }
.sw-rows span { position: relative; overflow: hidden; margin-bottom: -.5px; }
.sw-rows img { position: absolute; left: -8%; width: 116%; height: 700%; object-fit: cover; }

.sw-trio { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin-top: clamp(36px, 4.6vw, 76px); border-top: 1px solid var(--line); }
.sw-study { padding: 0 clamp(18px, 2vw, 36px) 0; border-left: 1px solid var(--line); }
.sw-study:first-child { border-left: 0; padding-left: 0; }
.sw-study:last-child { padding-right: 0; }
.sw-study .sw-h4 { margin: 0 0 8px; }
.sw-study p { color: var(--mute); }
.sw-dia { position: relative; height: 240px; margin: 28px 0 32px; }
.sw-dia button { font-size: 16px; }
.sw-dial-l { position: absolute; inset: 0; width: 100%; height: 100%; }
.sw-dial-l line { stroke: #b9c3bd; stroke-width: .5; transition: stroke .4s ease, stroke-width .4s ease; }
.sw-dial-l line[data-on] { stroke: var(--leaf); stroke-width: 1.1; }
.sw-dial { position: absolute; height: 44px; padding: 0 14px; background: var(--white); transition: background .35s ease, color .35s ease; }
.sw-dial:hover { background: #dff3e7; }
.sw-dial[aria-pressed="true"] { background: var(--pine); color: #eef4f0; }
.sw-disc { position: absolute; left: 50%; top: 50%; width: 128px; height: 128px; margin: -64px 0 0 -64px; background: var(--white); display: grid; place-items: center; }
.sw-disc span { grid-area: 1 / 1; display: grid; justify-items: center; }
.sw-disc b { font-size: 32px; line-height: 1.15; font-weight: 500; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
.sw-disc em { font-style: normal; font-size: 14px; color: var(--mute); }
.sw-tree > svg { position: absolute; left: 44px; top: 0; width: calc(100% - 44px - 112px); height: 196px; overflow: visible; }
.sw-tree > svg path { fill: none; stroke: #cfd8d3; transition: stroke .4s ease, stroke-width .9s var(--ease); }
.sw-tree > svg path[data-on] { stroke: var(--green); }
.sw-tree-root { position: absolute; left: 0; top: 76px; width: 44px; height: 44px; display: grid; place-items: center; background: var(--pine); color: var(--green); }
.sw-tree-l { position: absolute; right: 0; top: 0; width: 112px; height: 196px; display: grid; grid-template-rows: repeat(4, 1fr); align-items: center; }
.sw-tree-l button { height: 44px; padding: 0 14px; background: var(--white); transition: background .35s ease, color .35s ease; }
.sw-tree-l button:hover { background: #dff3e7; }
.sw-tree-l button[aria-pressed="true"] { background: var(--pine); color: #eef4f0; }
.sw-study .sw-tree-t { position: absolute; left: 0; right: 0; bottom: 0; color: var(--pine); font-variant-numeric: tabular-nums; }
.sw-beat { display: flex; flex-direction: column; justify-content: space-between; gap: 16px; }
.sw-beat-top { display: flex; justify-content: space-between; align-items: center; }
.sw-beat-top > span { font-size: 32px; line-height: 44px; font-weight: 500; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
.sw-hold { height: 44px; padding: 0 16px; background: var(--white); touch-action: none; user-select: none; -webkit-user-select: none; transition: background .35s ease, color .35s ease; }
.sw-hold:hover { background: #dff3e7; }
.sw-hold[aria-pressed="true"] { background: #b4552a; color: #fff; }
.sw-bars { flex: 1; display: flex; gap: 3px; border-bottom: 1px solid var(--pine); }
.sw-bars i { flex: 1; background: var(--green); transform: scaleY(.02); transform-origin: 50% 100%; }
.sw-bars i[data-late="1"] { background: #b4552a; }

.sw-offers { display: grid; grid-template-columns: 1fr 1fr; margin-top: clamp(40px, 5vw, 84px); }
.sw-offer { position: relative; padding: clamp(24px, 2.6vw, 44px) clamp(24px, 3vw, 56px) clamp(28px, 3vw, 52px) 0; border-top: 1px solid #28453d; }
.sw-offer + .sw-offer { border-left: 1px solid #28453d; padding-left: clamp(24px, 3vw, 56px); padding-right: 0; }
.sw-offer::before { content: ""; position: absolute; left: 0; right: 0; top: -1px; height: 3px; background: var(--green); transform: scaleX(0); transform-origin: 0 50%; transition: transform .8s var(--ease); }
.sw-offer[data-open]::before { transform: none; }
.sw-offer > p { color: #b9cac2; max-width: 44ch; margin-top: 10px; }
.sw-offer h3 button { min-height: 44px; min-width: 44px; margin: -9px 0; transition: color .3s ease; }
.sw-offer[data-open] h3 button { color: var(--green); }
.sw-glyph { height: 92px; margin-bottom: 40px; display: grid; gap: 4px; }
.sw-glyph i { background: #2b4a41; }
.sw-glyph-grid { width: 92px; grid-template-columns: repeat(4, 1fr); }
.sw-glyph-grid i { transition: background .4s ease; }
.sw-offer[data-open] .sw-glyph-grid i { animation: sw-scan 2.8s linear infinite; animation-delay: calc(var(--c) * .22s + var(--r) * .07s); }
.sw-glyph-bars { width: 122px; grid-template-columns: repeat(7, 1fr); }
.sw-glyph-bars i { transform-origin: 50% 100%; transform: scaleY(.3); transition: background .5s ease; }
.sw-glyph-bars i:nth-child(3n+1) { transform: scaleY(.55); }
.sw-glyph-bars i:nth-child(3n) { transform: scaleY(.85); }
.sw-offer[data-open] .sw-glyph-bars i { background: var(--green); animation: sw-level 2.8s var(--ease) infinite alternate; animation-delay: calc(var(--k) * .09s); }
.sw-fold { display: grid; grid-template-rows: 0fr; visibility: hidden; transition: grid-template-rows .75s var(--ease), visibility 0s .75s; }
.sw-fold > * { min-height: 0; overflow: hidden; opacity: 0; transition: opacity .25s ease; }
[data-open] > .sw-fold, [data-on] > .sw-fold { grid-template-rows: 1fr; visibility: visible; transition: grid-template-rows .75s var(--ease), visibility 0s; }
[data-open] > .sw-fold > *, [data-on] > .sw-fold > * { opacity: 1; transition: opacity .45s ease .3s; }
.sw-offer .sw-fold li { padding: 11px 0; border-top: 1px solid #28453d; color: #dbe7e1; }
.sw-offer .sw-fold li:first-child { margin-top: 26px; }
.sw-points { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 32px var(--g); margin-top: clamp(48px, 6vw, 100px); }
.sw-points li { position: relative; padding-top: 22px; color: #dbe7e1; text-wrap: pretty; }
.sw-points li::before { content: ""; position: absolute; left: 0; top: 0; width: 28px; height: 8px; background: var(--green); transform: scaleX(0); transform-origin: 0 50%; transition: transform .8s var(--ease) calc(var(--i) * .12s); }
.sw-points[data-in] li::before { transform: none; }

.sw-view { margin-top: clamp(36px, 4.6vw, 76px); overflow: clip; overflow-clip-margin: 4px; padding: 0 var(--g); cursor: grab; touch-action: pan-y; user-select: none; -webkit-user-select: none; }
.sw-view[data-drag] { cursor: grabbing; }
.sw-track { display: flex; gap: 16px; width: max-content; }
.sw-card { position: relative; display: grid; grid-template-columns: 62% 38%; width: min(66vw, 1240px); background: var(--white); }
.sw-pic { position: relative; display: block; aspect-ratio: 16 / 9; overflow: hidden; background: #0b1512; }
.sw-pic img, .sw-pic video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.sw-pic video { pointer-events: none; }
.sw-card-t { display: flex; flex-direction: column; padding: clamp(18px, 1.9vw, 34px); }
.sw-card-t > p { color: var(--mute); margin-top: 10px; }
.sw-card-m { margin-top: auto; padding-top: 20px; display: flex; justify-content: space-between; align-items: center; }
.sw-card-m button { display: inline-flex; gap: 12px; align-items: center; font-weight: 500; }
.sw-card-m button::after { content: ""; position: absolute; inset: 0; }
.sw-card-m button:focus-visible { outline: none; }
.sw-card-m button:focus-visible::after { outline: 2px solid var(--leaf); outline-offset: -4px; }
.sw-card .sw-steps { color: var(--leaf); }
.sw-ctrl { display: flex; gap: 8px; align-items: center; margin-top: 20px; }
.sw-arrow { width: 52px; height: 52px; display: grid; place-items: center; background: var(--white); transition: background .35s ease, opacity .35s ease; }
.sw-arrow svg, .sw-back svg { fill: none; stroke: currentColor; stroke-width: 2; }
.sw-arrow:not(:disabled):hover { background: #dff3e7; }
.sw-arrow svg { transition: transform .3s ease; }
.sw-arrow:not(:disabled):active svg { transform: scale(.82); }
.sw-arrow:disabled { opacity: .4; cursor: default; }
.sw-meter { display: flex; gap: 4px; align-items: flex-end; height: 24px; margin-left: 16px; }
.sw-meter i { width: 8px; height: 24px; background: #b9c3bd; transform: scaleY(.3); transform-origin: 50% 100%; transition: transform .6s var(--ease), background .4s ease; }
.sw-meter i[data-on] { transform: none; background: var(--leaf); }

.sw-stages { display: grid; grid-template-columns: 40% 60%; margin-top: clamp(36px, 4.6vw, 76px); }
.sw-stages ol { display: flex; flex-direction: column; justify-content: space-between; gap: 8px; }
.sw-stages li { position: relative; flex: 1; padding: 20px clamp(20px, 3vw, 56px) 20px 28px; transition: opacity .5s ease; }
.sw-stages li::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 8px; background: var(--line); }
.sw-stages li::after { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 8px; background: var(--green); transform: scaleY(0); transform-origin: 50% 0; transition: transform .8s var(--ease); }
.sw-stages li[data-on]::after { transform: none; }
.sw-stages li p { color: var(--mute); margin-top: 6px; }
.sw-stages li h3 { transition: color .4s ease; }
.sw-stages li[data-off] h3 { color: #6d7b76; }
.sw-fork { padding-top: 8px; background: var(--pine); color: #eef4f0; }
.sw-fork-d { position: relative; aspect-ratio: 640 / 420; }
.sw-fork-d > svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.sw-fork-d > svg path { fill: none; stroke: #28453d; stroke-width: 10; }
.sw-fork-d > svg path[data-live] { stroke: var(--green); }
.sw-node { position: absolute; display: grid; place-items: center; height: 44px; padding: 0 16px; margin-top: -72px; background: var(--pine2); white-space: nowrap; transform: translateX(-50%); }
.sw-node-end { transition: background .45s ease, color .45s ease; }
.sw-node-end[data-on] { background: var(--green); color: var(--pine); transition-delay: .5s; }
.sw-cart { position: absolute; width: 40px; height: 40px; margin: -20px 0 0 -20px; display: grid; place-items: center; background: #f4faf6; color: var(--pine); }
.sw-choice { display: grid; grid-template-columns: auto auto 1fr; gap: 8px; align-items: center; padding: 0 clamp(16px, 2vw, 36px) clamp(16px, 2vw, 36px); }
.sw-choice button { height: 52px; padding: 0 20px; background: var(--pine2); transition: background .35s ease, color .35s ease; }
.sw-choice button:hover { background: #1d473d; }
.sw-choice button[aria-pressed="true"] { background: #eef4f0; color: var(--pine); }
.sw-choice-t { display: grid; align-items: center; padding-left: 16px; color: #b9cac2; }
.sw-choice-t span { grid-area: 1 / 1; }

.sw-cost { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: var(--g); align-items: center; }
.sw-cost-l { margin-top: clamp(32px, 4vw, 64px); max-width: 34em; }
.sw-cost-l > div { border-top: 1px solid var(--line); position: relative; }
.sw-cost-l > div::before { content: ""; position: absolute; left: 0; top: -1px; width: 100%; height: 3px; background: var(--leaf); transform: scaleX(0); transform-origin: 0 50%; transition: transform .8s var(--ease); }
.sw-cost-l > div[data-on]::before { transform: none; }
.sw-cost-l h3 button { width: 100%; padding: 18px 0; }
.sw-cost-l p { color: var(--mute); padding-bottom: 22px; }
.sw-floor svg { width: 100%; height: auto; overflow: visible; }
.sw-tile-hit { cursor: pointer; }

.sw-fields { display: flex; gap: 4px; margin-top: clamp(36px, 4.6vw, 76px); height: clamp(420px, 42vw, 800px); }
.sw-root .sw-field { position: relative; flex: 1 1 0; min-width: 0; overflow: hidden; color: #fff; background: #1b120d; transition: flex-grow .95s var(--ease); }
.sw-root .sw-field[aria-expanded="true"] { flex-grow: 5.6; }
.sw-field img { position: absolute; left: 50%; top: 0; height: 100%; width: 62vw; margin-left: -31vw; object-fit: cover; }
.sw-field::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to top, rgba(12,8,5,.82), rgba(12,8,5,.18) 46%, rgba(12,8,5,.3)); }
.sw-field-n, .sw-field-l { position: absolute; z-index: 1; left: 20px; white-space: nowrap; }
.sw-field-n { bottom: 24px; font-size: clamp(22px, 1.95vw, 34px); line-height: 1.18; font-weight: 500; letter-spacing: -.02em; transition: transform .8s var(--ease); }
.sw-field-l { bottom: 26px; font-size: 18px; line-height: 1.35; opacity: 0; visibility: hidden; transition: opacity .2s ease, visibility 0s .2s; }
.sw-field[aria-expanded="true"] .sw-field-n { transform: translateY(-34px); }
.sw-field[aria-expanded="true"] .sw-field-l { opacity: 1; visibility: visible; transition: opacity .5s ease .5s, visibility 0s .5s; }
.sw-root .sw-field:focus-visible { outline-offset: -5px; outline-color: #fff; }

.sw-close { position: relative; overflow: hidden; }
.sw-close-in { padding-top: clamp(64px, 8vw, 140px); display: flex; flex-direction: column; align-items: center; text-align: center; }
.sw-close-in .sw-h2 { font-size: clamp(38px, 6.6vw, 132px); }
.sw-close-in .sw-cut { margin-left: auto; margin-right: auto; }
.sw-close-in > p { color: #b9cac2; font-size: 18px; margin: 30px 0 28px; }
.sw-dashes { width: 100%; height: clamp(200px, 21vw, 380px); margin-top: clamp(28px, 4vw, 64px); }
.sw-foot { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr) minmax(0, 2fr); gap: 32px 0; padding-top: clamp(40px, 5vw, 84px); }
.sw-foot-m { justify-self: start; font-size: clamp(17px, 1.95vw, 34px); letter-spacing: -.02em; overflow-wrap: anywhere; background: linear-gradient(var(--green), var(--green)) 0 100% / 0 2px no-repeat; transition: background-size .6s var(--ease); align-self: start; }
.sw-foot-m:hover { background-size: 100% 2px; }
.sw-foot li a { display: inline-block; padding: 5px 0; color: #b9cac2; transition: color .3s ease, transform .4s var(--ease); }
.sw-foot li a:hover { color: #fff; transform: translateX(6px); }
.sw-word-w { overflow: hidden; padding-top: clamp(28px, 4vw, 60px); }
.sw-word { position: relative; display: block; width: max-content; line-height: .98; letter-spacing: -.055em; font-weight: 500; color: var(--green); margin-left: -.06em; cursor: default; }
.sw-word span { display: block; padding-right: .06em; }
.sw-word span + span { position: absolute; inset: 0; }

.sw-case { min-height: 100svh; }
.sw-case-top { padding-top: 92px; padding-bottom: clamp(24px, 2.6vw, 44px); }
.sw-back { display: inline-flex; align-items: center; gap: 8px; height: 44px; margin-bottom: 16px; }
.sw-back svg { transition: transform .4s var(--ease); }
.sw-back:hover svg { transform: translateX(-5px); }
.sw-case-bar { display: flex; align-items: center; gap: 8px 32px; flex-wrap: wrap; min-height: 72px; color: var(--mute); }
.sw-case-bar button, .sw-case-bar a { height: 44px; display: inline-flex; align-items: center; color: var(--pine); font-weight: 500; text-decoration: underline; text-decoration-color: var(--line); text-decoration-thickness: 2px; text-underline-offset: 6px; transition: text-decoration-color .3s ease; }
.sw-case-bar button { margin-left: auto; min-width: 48px; }
.sw-case-bar button:hover, .sw-case-bar a:hover { text-decoration-color: var(--leaf); }
.sw-notes { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 40px var(--g); padding-top: clamp(48px, 6vw, 100px); padding-bottom: clamp(40px, 6vw, 100px); }
.sw-notes > div { position: relative; padding-top: 28px; }
.sw-notes i { position: absolute; left: 0; right: 0; top: 0; height: 8px; background: var(--pine); transform: scaleX(0); transform-origin: 0 50%; transition: transform .95s var(--ease) calc(var(--i) * .14s); }
.sw-notes[data-in] i { transform: none; }
.sw-notes p { color: var(--mute); margin-top: 12px; }
.sw-next { padding: clamp(56px, 7vw, 120px) 0; }
.sw-next-b { width: 100%; display: grid; grid-template-columns: 1fr 50%; gap: var(--g); align-items: stretch; }
.sw-next-t { display: flex; flex-direction: column; justify-content: space-between; }
.sw-next-l { display: inline-flex; gap: 14px; align-items: center; font-size: 20px; color: var(--green); }
.sw-next-pic img { transition: transform 1.2s cubic-bezier(.2,.7,.2,1); }

.sw-cover { position: fixed; inset: 0; z-index: 60; visibility: hidden; overflow: hidden; }
.sw-cover i { position: absolute; top: 0; width: calc(100% / 7 + 1px); height: 100%; background: var(--pine); }
.sw-fly { position: fixed; z-index: 61; transform-origin: 0 0; object-fit: cover; pointer-events: none; }

@keyframes sw-run { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes sw-col-up { from { transform: translateY(101%); } to { transform: none; } }
@keyframes sw-col-down { from { transform: translateY(-101%); } to { transform: none; } }
@keyframes sw-scan { 0%, 46%, 100% { background: #2b4a41; } 14%, 24% { background: #35d07f; } }
@keyframes sw-level { 0%, 15% { transform: scaleY(.3); } 70%, 100% { transform: scaleY(.92); } }

@media (max-width: 1240px) and (min-width: 901px) {
  .sw-root .sw-field[aria-expanded="true"] { flex-grow: 4.6; }
  .sw-field-n, .sw-field-l { left: 12px; }
  .sw-field-n { font-size: 19px; }
}
@media (max-width: 900px) {
  .sw-nav-wide { display: none; }
  .sw-nav-small { display: block; }
  .sw-nav-row { grid-template-columns: 1fr 1fr; }
  .sw-nav-open { justify-content: flex-end; padding-right: var(--g); }
  .sw-split { grid-template-columns: 1fr; }
  .sw-aside { padding: 0; }
  .sw-trio { grid-template-columns: 1fr; }
  .sw-study, .sw-study:first-child, .sw-study:last-child { padding: 0 0 40px; border-left: 0; }
  .sw-study + .sw-study { border-top: 1px solid var(--line); }
  .sw-points { grid-template-columns: 1fr 1fr; }
  .sw-card { grid-template-columns: 1fr; width: min(78vw, 460px); }
  .sw-card-t { min-height: 210px; }
  .sw-stages, .sw-cost, .sw-about, .sw-panel, .sw-notes { grid-template-columns: 1fr; }
  .sw-stages { gap: 28px; }
  .sw-cphoto { aspect-ratio: 16 / 9; min-height: 0; }
  .sw-panel-t { min-height: 260px; }
  .sw-tablist { grid-template-columns: 1fr; }
  .sw-tab { height: 50px; padding: 0 16px; }
  .sw-fields { flex-direction: column; height: 660px; }
  .sw-field img { width: 100%; left: 0; margin: 0; height: 380px; top: 50%; transform: translateY(-50%); }
  .sw-field-n { bottom: 16px; }
  .sw-field-l { bottom: 18px; right: 20px; white-space: normal; font-size: 16px; }
  .sw-field[aria-expanded="true"] .sw-field-n { transform: translateY(-52px); }
  .sw-choice { grid-template-columns: 1fr 1fr; padding-top: 16px; }
  .sw-choice button { text-align: center; }
  .sw-choice-t { grid-column: 1 / -1; padding: 8px 0 0; }
  .sw-foot { grid-template-columns: 1fr 1fr; }
  .sw-foot-m { grid-column: 1 / -1; display: inline-flex; align-items: center; min-height: 44px; }
  .sw-foot li a { padding: 10px 0; }
  .sw-next-b { grid-template-columns: 1fr; }
  .sw-next-t { gap: 20px; }
  .sw-case-bar button { margin-left: 0; }
}
@media (max-width: 560px) {
  .sw-offers, .sw-points { grid-template-columns: 1fr; }
  .sw-offer, .sw-offer + .sw-offer { padding: 24px 0 32px; border-left: 0; }
  .sw-glyph { height: 72px; margin-bottom: 28px; }
  .sw-glyph-grid { width: 72px; }
  .sw-node { height: 32px; padding: 0 10px; margin-top: -56px; font-size: 14px; }
  .sw-fork-d { margin-top: 20px; }
  .sw-cart { width: 32px; height: 32px; margin: -16px 0 0 -16px; }
}
@container (max-aspect-ratio: 1/1) {
  .sw-hero-in { justify-content: flex-start; gap: 26px; padding-top: 96px; }
  .sw-h1 { font-size: clamp(38px, 12cqw, 120px); }
}
@container (min-aspect-ratio: 1/1) and (max-height: 520px) {
  .sw-hero-in { padding-top: 72px; padding-bottom: 64px; }
  .sw-hero-low { max-width: 19em; }
  .sw-hero-low p { font-size: 16px; margin-bottom: 18px; }
}
@media (hover: hover) {
  .sw-next-b:hover img { transform: scale(1.03); }
}
@media (prefers-reduced-motion: reduce) {
  .sw-root *, .sw-root *::before, .sw-root *::after { animation: none !important; transition: none !important; }
}
`
