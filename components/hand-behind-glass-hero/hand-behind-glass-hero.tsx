"use client"

import * as React from "react"

/**
 * Hand Behind Glass Hero: a hand rests behind a pane of coloured glass and
 * touches it from the other side. Four real kinds of glass, each with its own
 * optics. The hand pushes one pane away to bring in the next, flips the
 * lettering it covers, and answers the button with a thumbs up.
 *
 * The hand is a posed skeleton of round cones, ray marched into eight depth
 * layers. Every glass then blurs, bends and fades each layer by how far it is
 * from the pane, so only what touches the glass is sharp.
 */

export type HandBehindGlassPane = {
  /** Which glass it is. */
  glass: "frosted" | "fluted" | "antique" | "milk"
  /** Name on the switch. */
  label: string
  /** The big word printed on the pane. Short words read best. */
  word: string
  /** Hex colour of the lit glass. Every other shade is mixed from it. */
  color: string
}

export type HandBehindGlassHeroProps = {
  panes?: HandBehindGlassPane[]
  /** One line at the bottom left. It is the page heading. */
  line?: string
  /** Text on the button. */
  ctaLabel?: string
  /** Text while the hand gives its thumbs up. */
  ctaDone?: string
  /** Copied to the clipboard by the button. */
  email?: string
  /** Runs on press, after copying. */
  onCtaClick?: () => void
  /** Any CSS length. */
  height?: number | string
  className?: string
  style?: React.CSSProperties
}

const PANES: HandBehindGlassPane[] = [
  { glass: "frosted", label: "Frosted", word: "hello", color: "#5aa2ff" },
  { glass: "fluted", label: "Fluted", word: "hola", color: "#ff6d98" },
  { glass: "antique", label: "Antique", word: "ciao", color: "#c9e34f" },
  { glass: "milk", label: "Milk", word: "salut", color: "#93ebdd" },
]

/* ---------------------------------------------------------------- hand */

// #region hand
// Centimetres. x: towards the thumb, y: towards the fingertips, z: away from
// the glass, which is z = 0.
const CONES = 27
const PALM = 13
// knuckle x, y, splay, three bone lengths, four radii
const FINGERS = [
  [2.6, 8.05, 0.1, 4.55, 2.6, 1.95, 1.03, 0.93, 0.85, 0.7],
  [0.5, 8.45, 0.005, 5.05, 3.1, 2.0, 1.05, 0.95, 0.87, 0.72],
  [-1.6, 7.95, -0.1, 4.7, 2.9, 1.95, 1.0, 0.89, 0.81, 0.67],
  [-3.35, 6.95, -0.24, 3.6, 2.05, 1.7, 0.9, 0.78, 0.71, 0.58],
]
const CURL = [0.3, 0.62, 0.42]
const FIST = [1.08, 2.46, 0.8]
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

// x, y, z, roll, pitch, arm, palm height, spread, thumb spread, five lifts, fist
const X = 0, Y = 1, Z = 2, ROLL = 3, PITCH = 4, ARM = 5, KNUCKLE = 6, SPREAD = 7, TSPREAD = 8, LIFT = 9, CLENCH = 14
const REST = [0, 0, 0, 0.12, 0.12, 0.12, 4.6, 0.9, 1, 0, 0, 0, 0, 0, 0]
const FLAT = [0, 0, 0, 0.06, 0, 0.1, 1.35, 1, 1, 0, 0, 0, 0, 0, 0]
const THUMB = [0, 0, 0, 1.45, 0, -0.3, 4.85, 1, 1, 0, 0, 0, 0, 0.5, 1]

function poseHand(p: number[], out: Float32Array) {
  let n = 0
  const cp = Math.cos(p[PITCH]), sp = Math.sin(p[PITCH]), cr = Math.cos(p[ROLL]), sr = Math.sin(p[ROLL])
  const up = p[KNUCKLE] + 4 * sp, fist = p[CLENCH], away = Math.max(0, p[Z])
  const depth = (q: number[]) => (5 - q[1]) * sp + q[2] * cp + up
  const put = (a: number[], ra: number, b: number[], rb: number) => {
    const ends = [a, b], radii = [ra, rb]
    for (let e = 0; e < 2; e++) {
      const q = ends[e], y = (q[1] - 5) * cp + q[2] * sp, o = n * 8 + e * 4
      out[o] = p[X] + q[0] * cr - y * sr
      out[o + 1] = p[Y] + q[0] * sr + y * cr
      // flesh flattens a little where it presses on the pane
      out[o + 2] = Math.max(depth(q), radii[e] * 0.8) + away
      out[o + 3] = radii[e]
    }
    n++
  }
  // curl each finger until its tip rests on the glass
  const reach = (chain: (g: number) => number[][], want: number, low: number, high: number) => {
    let lo = low, hi = high
    for (let k = 0; k < 14; k++) {
      const g = (lo + hi) / 2
      if (depth(chain(g)[3]) > want) lo = g
      else hi = g
    }
    return chain((lo + hi) / 2)
  }
  const segs = FINGERS.map((f, i) => {
    const s = f[2] * p[SPREAD] * (1 - fist * 0.85)
    return reach((g) => {
      const pts = [[f[0], f[1], 0]]
      let a = 0
      for (let j = 0; j < 3; j++) {
        a += mix(CURL[j] * g, FIST[j], fist)
        const l = f[3 + j], c = Math.cos(a) * l, q = pts[j]
        pts.push([q[0] + Math.sin(s) * c, q[1] + Math.cos(s) * c, q[2] - Math.sin(a) * l])
      }
      return pts
    }, f[9] * 0.72 + p[LIFT + i], -0.25, 2.2)
  })
  const along = (i: number, e: number) => {
    const q = segs[i][0], r = segs[i][1], t = e / FINGERS[i][3]
    return [mix(q[0], r[0], t), mix(q[1], r[1], t), mix(q[2], r[2], t)]
  }
  const wrist = [[1.15, 1.2, 0.1], [0.4, 1, 0.1], [-0.4, 1, 0.1], [-1.15, 1.3, 0.1]]
  const girth = [1.12, 1.15, 1.1, 1.02]
  for (let i = 0; i < 4; i++) put(wrist[i], 1.45, along(i, 0.35), girth[i])
  const turn = [mix(0.72, 0.98, fist), mix(0.6, 1.5, fist), mix(0.42, 1.62, fist)]
  const bend = [mix(0.32, 0.1, fist), mix(0.42, 0.3, fist), mix(0.34, 0.35, fist)]
  const T = reach((g) => {
    const pts = [[1.75, 1.9, 0.1]], long = [4.6, 3.3, 2.35]
    let e = 0
    for (let j = 0; j < 3; j++) {
      e = bend[j] * g
      const c = Math.cos(e) * long[j], q = pts[j], a = turn[j] * p[TSPREAD]
      pts.push([q[0] + Math.sin(a) * c, q[1] + Math.cos(a) * c, q[2] - Math.sin(e) * long[j]])
    }
    return pts
  }, 0.6 + p[LIFT + 4], -0.4, 2.6)
  put(T[0], 1.5, T[1], 1.08)
  put([1.9, 2.3, -0.25], 1.55, [mix(T[0][0], T[1][0], 0.62), mix(T[0][1], T[1][1], 0.62), T[1][2] * 0.6 - 0.2], 1.3)
  put([-1.9, 1.9, 0], 1.45, [-2.75, 5.3, 0], 1.45)
  const ca = Math.cos(p[ARM]), sa = Math.sin(p[ARM])
  const arm = (x: number) => [x * ca + 24 * sa, 0.6 + x * sa - 24 * ca, 2]
  put([1, 1.4, 0.2], 1.75, arm(1.5), 3.1)
  put([-1.05, 1.4, 0.2], 1.75, arm(-1.5), 3.1)
  for (let i = 0; i < 3; i++) put(along(i, 1.5 - 0.9 * fist), 0.6, along(i + 1, 1.5 - 0.9 * fist), 0.55)
  put([mix(T[0][0], T[1][0], 0.88), mix(T[0][1], T[1][1], 0.88), T[1][2] * 0.8], 0.75, [2.3, 5.9, 0], 0.9)
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) put(segs[i][j], FINGERS[i][6 + j], segs[i][j + 1], FINGERS[i][7 + j])
  put(T[1], 1.08, T[2], 0.99)
  put(T[2], 0.99, T[3], 0.8)
  return n
}
// #endregion

/* ------------------------------------------------------------- shaders */

const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0, 1); }`

// Marches the hand from the glass inwards and files the surface it meets
// under eight depths. The weights of neighbouring depths always add up to 1.
const HAND = `#version 300 es
precision highp float;
layout(location = 0) out vec4 A;
layout(location = 1) out vec4 B;
uniform vec4 H[${CONES * 2}];
uniform vec3 V; // px per cm, first depth, last depth
float cone(vec3 p, int i) {
  vec4 a = H[i * 2], b = H[i * 2 + 1];
  vec3 pa = p - a.xyz, ba = b.xyz - a.xyz;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return length(pa - ba * h) - mix(a.w, b.w, h);
}
float blend(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}
float hand(vec3 p) {
  float d = cone(p, 0);
  for (int i = 1; i < ${PALM}; i++) d = blend(d, cone(p, i), 1.3);
  float r = d;
  for (int f = 0; f < 4; f++) {
    int o = ${PALM} + f * 3;
    float q = blend(blend(cone(p, o), cone(p, o + 1), .06), cone(p, o + 2), .06);
    r = min(r, blend(d, q, .95));
  }
  float t = blend(cone(p, ${PALM + 12}), cone(p, ${PALM + 13}), .1);
  return min(r, blend(d, t, 1.4));
}
float hat(float z, float a, float b, float c) { return clamp(min((z - a) / (b - a), (c - z) / (c - b)), 0., 1.); }
void main() {
  vec2 q = gl_FragCoord.xy / V.x;
  float t = V.y, near = 1e3;
  for (int i = 0; i < 40; i++) {
    float d = hand(vec3(q, t));
    near = min(near, d);
    if (d < .01 || t > V.z) break;
    t += d * .96;
  }
  float a = 1. - smoothstep(-.1, 1.1, near * V.x);
  float z = max(t, 0.);
  A = a * vec4(clamp((.35 - z) / .35, 0., 1.), hat(z, 0., .35, .9), hat(z, .35, .9, 1.8), hat(z, .9, 1.8, 3.4));
  B = a * vec4(hat(z, 1.8, 3.4, 6.), hat(z, 3.4, 6., 11.), hat(z, 6., 11., 20.), clamp((z - 11.) / 9., 0., 1.));
}`

// One direction of a Gaussian with a different width for each of four layers.
const BLUR = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D S;
uniform vec4 G; // widths in output px
uniform vec4 D; // direction in uv, reach, source mip
uniform vec2 R;
void main() {
  vec2 u = gl_FragCoord.xy / R;
  vec4 k = -.5 / (G * G), n = vec4(1), c = textureLod(S, u, D.w);
  int reach = int(D.z);
  for (int i = 1; i <= reach; i++) {
    float x = float(i);
    vec4 w = exp(x * x * k);
    c += w * (textureLod(S, u + D.xy * x, D.w) + textureLod(S, u - D.xy * x, D.w));
    n += 2. * w;
  }
  o = c / n;
}`

const GLASS = `#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D N, F, T;
uniform vec2 R;      // canvas px
uniform vec3 P;      // pane x, pane width, px per cm
uniform vec2 E;      // how much its left and right edges show
uniform vec4 W;      // word centre x, y, half width, half height (px)
uniform vec4 fadeN, fadeF;
uniform vec4 hull;   // the part of the view the hand can reach (cm)
uniform vec3 lit, deep, ink, pale;
uniform int kind;
uniform float dpr;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// smooth B-spline lookup: the layers are small, the canvas is not
vec4 soft(sampler2D s, vec2 u) {
  vec2 z = vec2(textureSize(s, 0)), x = u * z - .5, f = fract(x), i = x - f;
  vec2 a = (1. - f) * (1. - f) * (1. - f) / 6., b = (4. - 6. * f * f + 3. * f * f * f) / 6.;
  vec2 d = f * f * f / 6., c = 1. - a - b - d;
  vec2 g = a + b, h = c + d, p = (i - .5 + b / g) / z, q = (i + 1.5 + d / h) / z;
  return g.y * (g.x * texture(s, vec2(p.x, p.y)) + h.x * texture(s, vec2(q.x, p.y)))
       + h.y * (g.x * texture(s, vec2(p.x, q.y)) + h.x * texture(s, vec2(q.x, q.y)));
}
const float DEPTH[8] = float[8](0., .35, .9, 1.8, 3.4, 6., 11., 20.);
void main() {
  vec2 px = gl_FragCoord.xy, cm = (px - vec2(P.x, 0)) / P.z, uv = px / R, unit = P.z / R;
  float shade = 0., relief = 0., seed = 0.;
  vec4 a = vec4(0), b = vec4(0);
  vec2 here = px / P.z;
  bool near = here.x > hull.x && here.y > hull.y && here.x < hull.z && here.y < hull.w;
  if (kind == 1) {
    // fluted: every rib is a small lens that squeezes a wider slice of what
    // is behind it, wider the further back it is
    float pitch = .92, r = cm.x / pitch, l = fract(r) - .5;
    float bow = l * (.72 + 1.5 * l * l);
    if (near) for (int i = 0; i < 4; i++) {
      float n = pitch * (bow * (1. + min(DEPTH[i] * 2.6, 6.)) - l), f = pitch * (bow * (1. + min(DEPTH[i + 4] * 2.6, 10.)) - l);
      a[i] = soft(N, uv + vec2(n * unit.x, 0))[i];
      b[i] = soft(F, uv + vec2(f * unit.x, 0))[i];
    }
    float one = 1. / (pitch * P.z);
    relief = l * .15 - smoothstep(.5 - max(.12, 2. * one), .5, abs(l)) * .15 + smoothstep(max(.11, 2.5 * one), .0, abs(l + .27)) * .075;
  } else if (kind == 2) {
    // antique: poured glass, never flat, so the view swims and doubles
    vec2 q = mat2(.8, .6, -.6, .8) * (cm * vec2(.21, .13)) + 7.;
    vec2 w = vec2(noise(q) + .5 * noise(q * 2.3 + 9.), noise(q + 31.) + .5 * noise(q * 2.1 + 57.)) - .75;
    w.x += .10 * sin(cm.x * 2.4 + 2.2 * noise(cm * .12));
    if (near) for (int i = 0; i < 4; i++) {
      vec2 n = w * min(.22 + DEPTH[i] * .2, .75), f = w * min(.22 + DEPTH[i + 4] * .2, 1.5);
      a[i] = soft(N, uv + n * unit)[i];
      b[i] = soft(F, uv + f * unit)[i];
    }
    if (near) {
      vec2 g = (w * 1.3 + vec2(1.4, -.7)) * unit;
      a = mix(a, soft(N, uv + g), .07);
      b = mix(b, soft(F, uv + g * 1.6), .16);
    }
    relief = (.6 * noise(q * 1.5 + 3.) + .4 * noise(mat2(.6, -.8, .8, .6) * q * 2.6) - .5) * .15 + (noise(vec2(cm.x * 1.9, cm.y * .05)) - .5) * .05;
    vec2 cell = floor(cm / 3.1), c = fract(cm / 3.1) - .5;
    float has = step(.72, hash(cell + 4.)), size = mix(.012, .034, hash(cell + 8.));
    vec2 at = (vec2(hash(cell + 1.), hash(cell + 2.)) - .5) * .7, e = (c - at) * vec2(1, .72);
    float ring = length(e) / size;
    seed = has * (smoothstep(1.25, .85, ring) * smoothstep(.35, .95, ring) * -.22 + smoothstep(.45, .0, length(e / size - vec2(-.3, .3))) * .35);
  } else if (near) {
    a = soft(N, uv);
    b = soft(F, uv);
  }
  shade = clamp(dot(a, fadeN) + dot(b, fadeF), 0., 1.);

  // lamp behind the pane, a little above the middle
  vec2 v = vec2((px.x - P.x) / P.y, px.y / R.y) - vec2(.5, .56);
  v.y *= v.y < 0. ? 1.18 + .24 * smoothstep(700., 420., R.y / dpr) : 1.;
  float fall = dot(v, v);
  vec3 glow = lit * mix(vec3(1), pow(lit, vec3(.8)), smoothstep(.02, .55, fall)) * (1.03 - .34 * smoothstep(.0, .62, fall));
  vec3 col = glow * pow(max(deep / lit, vec3(.004)), vec3(shade));

  vec2 w = vec2(px.x - W.x, W.y - px.y) / W.zw * .5 + .5;
  float letter = (w.x > 0. && w.x < 1. && w.y > 0. && w.y < 1.) ? texture(T, w).r : 0.;
  float flip = kind == 3 ? smoothstep(.09, .27, shade) : smoothstep(.20, .62, shade);
  col = mix(col, mix(ink, pale, flip), letter * mix(.97, 1., flip));

  float grain = hash(floor(px / max(1., dpr)) + 3.) - .5;
  float grit = kind == 0 ? .042 : kind == 3 ? .014 : .016;
  if (kind == 0) relief += (noise(cm * 26.) - .5) * .022;
  if (kind == 3) relief += (.6 * noise(mat2(.8, .6, -.6, .8) * cm * .13 + 11.) + .4 * noise(mat2(.5, -.87, .87, .5) * cm * .27 + 4.) - .5) * .05;
  col *= 1. + relief + seed + grain * grit;

  // the cut edge of the pane: a dark gap, then light caught in the bevel
  float d = min(px.x - P.x, P.x + P.y - px.x) / dpr, left = step(px.x - P.x, P.x + P.y - px.x);
  float gap = smoothstep(1.6, .6, d), line = smoothstep(1.2, 2.2, d) * smoothstep(5.2, 3.4, d), bevel = smoothstep(16., 5., d);
  vec3 cut = mix(col, col * .74, bevel);
  cut = mix(cut, mix(lit, vec3(1), .62), line * mix(.55, .95, left));
  cut = mix(cut, deep * .5, gap);
  col = mix(col, cut, mix(E.y, E.x, left));
  col += (hash(px + 91.) - .5) / 255.;
  o = vec4(col, 1);
}`

/* ------------------------------------------------------------- optics */

const KINDS = ["frosted", "fluted", "antique", "milk"]
const DEPTHS = [0, 0.35, 0.9, 1.8, 3.4, 6, 11, 20]
// blur at the glass, blur per cm, most blur (cm); then how dark each depth reads
const OPTICS = [
  { at: 0.08, per: 0.31, most: 4.2, fade: [1, 0.96, 0.88, 0.76, 0.6, 0.42, 0.2, 0] },
  { at: 0.05, per: 0.15, most: 2.6, fade: [1, 0.97, 0.91, 0.8, 0.66, 0.46, 0.22, 0] },
  { at: 0.075, per: 0.08, most: 2.4, fade: [1, 0.97, 0.93, 0.88, 0.8, 0.62, 0.32, 0] },
  { at: 0.17, per: 0.42, most: 4.2, fade: [0.95, 0.74, 0.52, 0.42, 0.34, 0.2, 0.07, 0] },
]
const ROWS = 432
// the slider pulls the hand this far back (cm), where frosted glass has all but lost it
const FAR = 14

/* ------------------------------------------------------------- colour */

function rgb(hex: string) {
  let h = hex.replace("#", "")
  if (h.length === 3) h = h.replace(/./g, (c) => c + c)
  const n = parseInt(h, 16) || 0
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
function tone(c: number[], sat: number, light: number) {
  const hi = Math.max(c[0], c[1], c[2]), lo = Math.min(c[0], c[1], c[2]), d = hi - lo
  let h = 0
  if (d > 0) h = hi === c[0] ? ((c[1] - c[2]) / d + 6) % 6 : hi === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4
  const a = (d > 0.02 ? sat : 0) * Math.min(light, 1 - light)
  return [0, 8, 4].map((n) => {
    const k = (n + h * 2) % 12
    return light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
  })
}
const css = (c: number[]) => "rgb(" + c.map((v) => Math.round(clamp(v, 0, 1) * 255)).join(",") + ")"
function shades(hex: string) {
  const lit = rgb(hex)
  const ink = tone(lit, 0.75, 0.065), pale = tone(lit, 1, 0.965)
  // the small line sits in the dark corner: light on deep colours, dark on bright ones
  const [red, green, blue] = lit.map((v) => v ** 2.2)
  return { lit, deep: tone(lit, 0.78, 0.1), ink, pale, note: 0.21 * red + 0.72 * green + 0.07 * blue < 0.5 ? pale : ink }
}

/* ------------------------------------------------------------- lettering */

const FAMILY = "hbg-jakarta"
const TYPE = '"' + FAMILY + '", "Plus Jakarta Sans", system-ui, sans-serif'
type Word = { text: string; canvas: HTMLCanvasElement; w: number; h: number; ink: number; up: number; down: number }

function face(c: CanvasRenderingContext2D) {
  c.font = "800 512px " + TYPE
  if ("letterSpacing" in c) (c as unknown as { letterSpacing: string }).letterSpacing = "-26px"
}
// The word at 512 px, cut to its ink, so it can be centred by what shows.
function letter(text: string): Word {
  const canvas = document.createElement("canvas")
  let c = canvas.getContext("2d") as CanvasRenderingContext2D
  face(c)
  const m = c.measureText(text), l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight
  const u = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent
  canvas.width = Math.max(8, Math.ceil(l + r) + 16)
  canvas.height = Math.max(8, Math.ceil(u + d) + 16)
  c = canvas.getContext("2d") as CanvasRenderingContext2D
  c.fillStyle = "#000"
  c.fillRect(0, 0, canvas.width, canvas.height)
  face(c)
  c.fillStyle = "#fff"
  c.fillText(text, 8 + l, 8 + u)
  return { text, canvas, w: canvas.width, h: canvas.height, ink: Math.max(1, l + r), up: u, down: Math.max(0, d) }
}

/* ------------------------------------------------------------- styles */

// Plus Jakarta Sans, letters only. Copyright 2020 The Plus Jakarta Sans Project
// Authors (https://github.com/tokotype/PlusJakartaSans), SIL Open Font License 1.1.
const CSS = [
  "@font-face{font-family:hbg-jakarta;font-weight:600 800;src:url(data:font/woff2;base64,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) format('woff2')}",
  ".hbg-root{position:relative;isolation:isolate;box-sizing:border-box;width:100%;min-height:380px;overflow:hidden;color:var(--hbg-ink);background:var(--hbg-lit);font-family:hbg-jakarta,'Plus Jakarta Sans',system-ui,sans-serif;font-weight:600;font-size:15px;line-height:1.4;letter-spacing:-.005em;touch-action:pan-y;-webkit-tap-highlight-color:transparent;-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none}",
  ".hbg-root *,.hbg-root *::before{box-sizing:border-box}",
  ".hbg-root button{font:inherit;letter-spacing:inherit;color:inherit;border:0;margin:0;cursor:pointer;-webkit-appearance:none;appearance:none}",
  ".hbg-canvas{position:absolute;inset:0;display:block;width:100%;height:100%;max-width:none}",
  ".hbg-live{opacity:0;transition:opacity .25s linear}",
  ".hbg-live[data-on='1']{opacity:1}",
  ".hbg-pick{position:absolute;inset:0;display:flex}",
  ".hbg-pick button{flex:1 1 0;min-width:0;padding:0;background:transparent}",
  ".hbg-pick button:focus-visible{outline:3px solid var(--hbg-ink);outline-offset:-10px}",
  ".hbg-switch{position:absolute;z-index:2;top:22px;left:50%;transform:translateX(-50%);display:flex;gap:2px;white-space:nowrap}",
  ".hbg-switch button{position:relative;padding:10px 13px;border-radius:999px;background:transparent;opacity:.86;transition:opacity .25s ease}",
  ".hbg-switch button::before{content:'';position:absolute;left:13px;right:13px;bottom:6px;height:2px;border-radius:2px;background:currentColor;transform:scaleX(0);transition:transform .45s cubic-bezier(.2,.8,.2,1)}",
  ".hbg-switch button[aria-pressed='true']{opacity:1}",
  ".hbg-switch button[aria-pressed='true']::before{transform:scaleX(1)}",
  "@media (hover:hover){.hbg-switch button:hover{opacity:1}.hbg-cta:hover{transform:translateX(-50%) scale(1.03)}}",
  ".hbg-switch button:focus-visible,.hbg-cta:focus-visible{outline:2px solid var(--hbg-ink);outline-offset:2px}",
  ".hbg-line{position:absolute;z-index:2;left:32px;bottom:32px;margin:0;max-width:17em;color:var(--hbg-note);font-size:inherit;font-weight:600;line-height:1.4;text-wrap:balance;transition:opacity .35s ease .25s}",
  ".hbg-root .hbg-cta{position:absolute;z-index:3;left:50%;bottom:28px;transform:translateX(-50%);display:grid;place-items:center;height:50px;padding:0 26px;border-radius:999px;background:var(--hbg-pale);color:var(--hbg-ink);transition:transform .35s cubic-bezier(.2,.8,.2,1);white-space:nowrap}",
  ".hbg-cta span{grid-area:1/1;transition:opacity .22s ease,transform .4s cubic-bezier(.2,.8,.2,1)}",
  ".hbg-cta span:nth-child(2),.hbg-cta[data-done='1'] span:nth-child(1){opacity:0}",
  ".hbg-cta span:nth-child(2){transform:translateY(8px)}",
  ".hbg-cta[data-done='1'] span:nth-child(1){transform:translateY(-8px)}",
  ".hbg-cta[data-done='1'] span:nth-child(2){opacity:1;transform:none;transition-delay:.12s}",
  ".hbg-far{position:absolute;z-index:2;right:22px;top:50%;height:min(240px,38%);width:30px;transform:translateY(-50%);transition:opacity .35s ease .25s}",
  ".hbg-far input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ns-resize;writing-mode:vertical-lr;touch-action:none}",
  ".hbg-rail{position:absolute;left:14px;top:9px;bottom:9px;width:2px;border-radius:2px;background:currentColor;opacity:.35;pointer-events:none}",
  ".hbg-knob{position:absolute;left:6px;top:calc(var(--hbg-at) * (100% - 18px));width:18px;height:18px;border-radius:50%;background:currentColor;transition:transform .25s ease;pointer-events:none}",
  ".hbg-far input:focus-visible ~ .hbg-knob{outline:2px solid var(--hbg-ink);outline-offset:3px}",
  ".hbg-far input:active ~ .hbg-knob{transform:scale(1.18)}",
  ".hbg-cm{position:absolute;right:100%;margin-right:4px;top:calc(var(--hbg-at) * (100% - 18px));line-height:18px;white-space:nowrap;font-variant-numeric:tabular-nums;pointer-events:none}",
  ".hbg-root[data-all='1'] .hbg-line,.hbg-root[data-all='1'] .hbg-far{opacity:0;visibility:hidden;transition:opacity .35s ease,visibility 0s .35s}",
  ".hbg-root[data-hand-busy='push'] .hbg-line,.hbg-root[data-hand-busy='push'] .hbg-far,.hbg-root[data-hand-busy='thumb'] .hbg-far{opacity:0;transition:opacity .25s ease}",
  ".hbg-switch::before{content:'';position:absolute;inset:0 -6px;z-index:-1;border-radius:999px;background:var(--hbg-pale);opacity:0;transition:opacity .35s ease}",
  ".hbg-root[data-all='1'] .hbg-switch::before{opacity:1}",
  ".hbg-say{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}",
  "@container hbg (max-width:720px){.hbg-switch{top:14px}.hbg-line{left:24px;bottom:22px;max-width:13em}.hbg-root .hbg-cta{bottom:20px}.hbg-far{right:12px}}",
  "@container hbg (max-width:520px){.hbg-switch{gap:0}.hbg-switch button{padding:12px 9px}.hbg-switch button::before{left:9px;right:9px}.hbg-line{left:24px;right:24px;top:66px;bottom:auto;color:var(--hbg-ink);max-width:none;text-align:center}.hbg-far{top:36%;height:26%}.hbg-root .hbg-cta{bottom:24px}}",
  "@media (prefers-reduced-motion:reduce){.hbg-root *,.hbg-root *::before{transition:none!important}}",
].join("\n")

/* ------------------------------------------------------------- engine */

type Act = { kind: "push" | "thumb"; t: number; to: number; dir: number }
type Rect = { x: number; w: number; left: number; right: number }

type Scene = {
  go: (to: number) => void
  all: (on: boolean) => void
  thumb: () => void
  far: (cm: number) => void
  stop: () => void
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const bump = (t: number) => (t <= 0 || t >= 1 ? 0 : Math.pow(Math.sin(Math.PI * t), 2))
// how quickly each joint answers
const SPEED = [5.2, 5.2, 6.5, 7, 7, 5, 8, 8, 8, 15, 15, 15, 15, 13, 9]
const SLIDE_AT = 0.78, SLIDE = 1.05, LET_GO = 0.6

function start(root: HTMLElement, live: HTMLCanvasElement, still: HTMLCanvasElement, panes: HandBehindGlassPane[], tell: (pane: number, all: boolean) => void): Scene {
  const N = panes.length, looks = panes.map((p) => shades(p.color)), kinds = panes.map((p) => Math.max(0, KINDS.indexOf(p.glass)))
  const quiet = window.matchMedia("(prefers-reduced-motion: reduce)")
  const cones = new Float32Array(CONES * 8)
  const pos = REST.slice(), vel = REST.map(() => 0), want = REST.slice()
  let words: Word[] = panes.map((p) => letter(p.word))
  let W = 0, H = 0, dpr = 1, S = 1, fine = 1, slow = 0
  let current = 0, open = 0, openV = 0, openWant = 0, act = null as Act | null, queued = -1, shift = 0
  let cm = 0, time = 0, born = 0, last = 0, raf = 0, dead = false, seen = true, waiting = true, timer = 0
  let mouse = { x: 0, y: 0, at: -1e9, touch: false }
  let gl = null as WebGL2RenderingContext | null, kit = null as Kit | null

  const compact = () => W <= 520
  const roof = () => (compact() ? 122 : W <= 720 ? 62 : 78)

  function measure() {
    const b = root.getBoundingClientRect()
    W = Math.max(1, Math.round(b.width))
    H = Math.max(1, Math.round(b.height))
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (W * H))) * fine
    S = Math.min(0.0355 * H, (W <= 520 ? 0.056 : 0.066) * W)
    live.width = Math.round(W * dpr)
    still.width = Math.round(W * Math.max(1, dpr))
    live.height = Math.round(H * dpr)
    still.height = Math.round(H * Math.max(1, dpr))
  }

  // where every pane stands right now, in css px
  function layout(): Rect[] {
    const out: Rect[] = []
    let x = 0
    for (let i = 0; i < N; i++) {
      const w = W * mix(i === current ? 1 : 0, 1 / N, open)
      const e = clamp(open * 6, 0, 1)
      out.push({ x, w, left: x > 1 ? e : 0, right: x + w < W - 1 ? e : 0 })
      x += w
    }
    if (act && act.kind === "push" && shift > 0) {
      out[current] = { x: -act.dir * shift * W, w: W, left: 1, right: 1 }
      out[act.to] = { x: act.dir * (1 - shift) * W, w: W, left: 1, right: 1 }
    }
    return out
  }

  // the word sits low, so the fingers stay clear of it; side by side, all panes
  // print at one size on one baseline
  function wordBox(i: number, r: Rect): Box {
    const o = clamp(open, 0, 1), side = mix(compact() ? 20 : 32, r.w * 0.1, o)
    const size = (x: Word) => Math.min((r.w - side * 2) / x.ink, (H * (H < 520 ? 0.32 : 0.36)) / (x.up + x.down))
    const all = Math.min(...words.map(size)), deep = Math.max(...words.map((x) => x.down))
    const x = words[i], k = Math.max(0.001, mix(size(x), all, o))
    const bottom = Math.min(H * (compact() ? 0.76 : 0.815), H - 96) - mix(x.down, deep, o) * k
    return { x: r.x + r.w / 2, y: bottom + (x.h / 2 - 8 - x.up) * k, w: (x.w * k) / 2, h: (x.h * k) / 2 }
  }

  /* --- what the hand wants --- */

  function aim(dt: number) {
    const idle = quiet.matches || time - mouse.at > (mouse.touch ? 2.6 : 5)
    const all = openWant === 1
    const base = all ? FLAT : REST
    for (let i = 0; i < want.length; i++) want[i] = base[i]
    const cx = W * (compact() ? 0.45 : 0.53), cy = Math.max(roof() + (all || (act && act.kind === "push") ? 14.7 : 13.4) * S, H * 0.55)
    if (quiet.matches) {
      want[X] = all ? W * 0.5 : cx
      want[Y] = cy
    } else if (idle) {
      want[X] = cx + Math.sin(time * 0.37 + 0.4) * W * (all ? 0.3 : 0.045) + Math.sin(time * 0.83) * W * 0.012
      want[Y] = cy + (Math.sin(time * 0.53 + 1) * 0.5 + 0.5) * H * 0.05
    } else {
      const x = cx + (mouse.x - cx) * 0.62
      want[X] = all ? mouse.x : compact() ? x : clamp(x, W * (W <= 720 ? 0.5 : 0.37), W * 0.72)
      want[Y] = clamp(all ? mouse.y + 3 * S : cy + (mouse.y - H * 0.5) * 0.5, cy, H * 0.86)
    }
    want[Z] = all ? 0 : cm
    if (!quiet.matches) {
      want[KNUCKLE] += Math.sin(time * 0.9) * 0.22
      want[ROLL] += Math.sin(time * 0.47 + 2) * 0.03
      // drums its fingers, little finger first, then lifts one or two and rests
      const beat = time % 5.6, size = all ? 0.55 : 1.5
      for (let f = 0; f < 4; f++) {
        want[LIFT + f] += size * bump((beat - 1.6 - (3 - f) * 0.15) / 0.62)
        if (f < 2) want[LIFT + f] += 0.6 * size * bump((beat - 4.1 - f * 0.05) / (0.7 + f * 0.1))
      }
    }
    if (all && openWant - open > 0.3) want[Z] = 4
    if (!all && open > 0.25) want[Z] = 5 + cm
    if (time < born) want[Z] = 19
    if (!act) return
    act.t += dt
    const t = act.t, d = act.dir
    if (act.kind === "thumb") {
      want[X] = compact() ? W * 0.47 : W * 0.5
      want[Y] = Math.max(roof() + 8.9 * S, H * 0.5)
      want[Z] = t < 0.42 || (t > 2.55 && t < 2.95) ? 7 : 0
      if (t > 0.26 && t < 2.72) for (let i = ROLL; i < want.length; i++) want[i] = THUMB[i]
      if (t > 3.1) act = null
      return
    }
    const grip = d > 0 ? 0.8 : 0.2, sliding = t < SLIDE_AT + SLIDE
    if (sliding) for (let i = ROLL; i < want.length; i++) want[i] = FLAT[i]
    if (sliding) want[ROLL] -= 0.1 * d
    want[Y] = cy
    if (t < SLIDE_AT) {
      want[X] = grip * W
      want[Z] = t < 0.36 ? 6 : 0
      return
    }
    const p = ease(clamp((t - SLIDE_AT) / SLIDE, 0, 1))
    shift = Math.max(p, 1e-4)
    if (p < LET_GO) {
      // stuck to the pane: the glass moves exactly as far as the palm does
      const at = grip * W - d * p * W
      vel[X] = dt > 0 ? (at - pos[X]) / dt : 0
      pos[X] = want[X] = at
      want[Z] = 0
    } else want[Z] = 5 + cm
    if (p < 1) return
    current = act.to
    shift = 0
    act = null
    paint()
    const next = queued
    queued = -1
    if (next >= 0 && next !== current) go(next)
  }

  function step(dt: number) {
    aim(dt)
    const pushing = !!act && act.kind === "push"
    for (let i = 0; i < pos.length; i++) {
      if (quiet.matches) {
        pos[i] = want[i]
        vel[i] = 0
        continue
      }
      if (pushing && shift > 0 && i === X && pos[X] === want[X]) continue
      let w = SPEED[i]
      if (openWant === 1 && i < 2) w = 9
      if (pushing && i === X && shift === 0) w = 11
      if (act && i === Z) w = 10
      const e = pos[i] - want[i], k = (vel[i] + w * e) * dt, f = Math.exp(-w * dt)
      vel[i] = (vel[i] - w * k) * f
      pos[i] = want[i] + (e + k) * f
    }
    if (quiet.matches) open = openWant
    else {
      const w = 6.2, e = open - openWant, k = (openV + w * e) * dt, f = Math.exp(-w * dt)
      openV = (openV - w * k) * f
      open = openWant + (e + k) * f
      if (Math.abs(open - openWant) < 0.0004 && Math.abs(openV) < 0.004) {
        open = openWant
        openV = 0
      }
    }
  }

  // the pose in cm, seen from the lower left corner
  function pose() {
    const p = pos.slice(), loose = 1 - pos[CLENCH]
    p[X] = pos[X] / S
    p[Y] = (H - pos[Y]) / S
    p[ROLL] += clamp(-vel[X] / W, -0.5, 0.5) * 0.12 * loose
    p[ARM] -= clamp((pos[X] / W - 0.5) * 0.9, -0.3, 0.3) * loose
    poseHand(p, cones)
  }

  /* --- drawing --- */

  function paint() {
    const l = looks[act && act.kind === "push" && shift > 0.5 ? act.to : current]
    root.style.setProperty("--hbg-ink", css(l.ink))
    root.style.setProperty("--hbg-pale", css(l.pale))
    root.style.setProperty("--hbg-note", css(l.note))
    root.style.setProperty("--hbg-lit", css(l.lit))
  }

  function render() {
    pose()
    const shot: Shot = { W, H, S, cones, rects: layout(), wordBox, looks, kinds, words, hand: !waiting, far: Math.max(0, pos[Z]) }
    if (gl && kit && !waiting) kit.draw(gl, shot)
    else sketch(still, shot)
  }

  function frame(now: number) {
    raf = 0
    if (dead) return
    const dt = clamp((now - last) / 1000, 0, 0.05), before = shift > 0.5
    last = now
    time += dt
    // a slow machine gets fewer pixels, never fewer frames
    slow = dt > 0.021 ? slow + 1 : Math.max(0, slow - 1)
    if (slow > 30 && fine > 0.75) {
      fine -= 0.125
      slow = 0
      measure()
    }
    step(dt)
    // the small print steps aside while the palm sweeps across it
    const busy = act && (act.kind === "thumb" ? act.t < 2.6 : act.t < SLIDE_AT + SLIDE * 0.75) ? act.kind : "no"
    if (root.dataset.handBusy !== busy) root.dataset.handBusy = busy
    if (before !== shift > 0.5) paint()
    render()
    wake()
  }
  function wake() {
    if (raf || dead || !seen || document.hidden || waiting || quiet.matches || !gl) return
    raf = requestAnimationFrame(frame)
  }
  // for a still page: jump to where everything is heading and draw it once
  function settle() {
    if (dead || waiting) return
    if (!quiet.matches && gl) return wake()
    if (act && act.kind === "push") {
      current = act.to
      act = null
      shift = 0
    }
    const up = !!act
    act = null
    born = 0
    open = openWant
    const was = time
    time = 0
    mouse.at = -1e9
    aim(0)
    time = was
    if (up) {
      for (let i = ROLL; i < want.length; i++) want[i] = THUMB[i]
      want[X] = W * 0.5
      want[Y] = Math.max(roof() + 8.9 * S, H * 0.5)
      want[Z] = 0
    }
    for (let i = 0; i < pos.length; i++) {
      pos[i] = want[i]
      vel[i] = 0
    }
    paint()
    render()
  }

  /* --- commands --- */

  function go(to: number) {
    if (openWant === 1 || open > 0.02) {
      current = to
      openWant = 0
      tell(to, false)
      paint()
      settle()
      return
    }
    if (act && act.kind === "push") {
      if (shift > 0) queued = to
      else if (to === current) act = null
      else {
        act.dir = to > current ? 1 : -1
        act.to = to
      }
      tell(to, false)
      return
    }
    if (to === current) return
    act = { kind: "push", t: 0, to, dir: to > current ? 1 : -1 }
    tell(to, false)
    settle()
  }
  function all(on: boolean) {
    // a pane on the move finishes its slide first
    if (act && act.kind === "push" && shift > 0) {
      if (shift > 0.5) current = act.to
      shift = 0
    }
    act = null
    queued = -1
    openWant = on ? 1 : 0
    tell(current, on)
    paint()
    settle()
  }
  function thumb() {
    if (act && act.kind === "push" && shift > 0) return
    act = { kind: "thumb", t: 0, to: current, dir: 1 }
    settle()
    if (!quiet.matches && gl) return
    window.clearTimeout(timer)
    timer = window.setTimeout(settle, 2300)
  }

  /* --- pointer --- */

  const down = { x: 0, y: 0, id: -1, moved: false }
  const place = (e: PointerEvent) => {
    const b = root.getBoundingClientRect()
    mouse = { x: ((e.clientX - b.left) / b.width) * W, y: ((e.clientY - b.top) / b.height) * H, at: time, touch: e.pointerType === "touch" }
  }
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") {
      if (e.pointerId !== down.id) return
      if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8) return
      down.moved = true
    }
    place(e)
  }
  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== "touch" || (e.target as Element).closest("button,input")) return
    Object.assign(down, { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false })
  }
  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== down.id) return
    down.id = -1
    const dx = e.clientX - down.x, dy = e.clientY - down.y
    if (!down.moved) place(e)
    else if (openWant === 0 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      const to = (act && act.kind === "push" ? act.to : current) + (dx < 0 ? 1 : -1)
      if (to < 0 || to >= N) return
      mouse.at = -1e9
      go(to)
    }
  }
  const onCancel = () => {
    down.id = -1
    mouse.at = -1e9
  }
  const onLeave = (e: PointerEvent) => {
    if (e.pointerType !== "touch") mouse.at = Math.min(mouse.at, time - 4)
  }

  /* --- life --- */

  const resize = new ResizeObserver(() => {
    const w = W, h = H, b = root.getBoundingClientRect()
    if (Math.round(b.width) === w && Math.round(b.height) === h) return
    measure()
    pos[X] *= W / w
    pos[Y] *= H / h
    if (!waiting && (quiet.matches || !gl)) settle()
    else render()
  })
  const watch = new IntersectionObserver((e) => {
    seen = e[e.length - 1].isIntersecting
    last = performance.now()
    wake()
  })
  const onVisible = () => {
    last = performance.now()
    wake()
  }
  const onQuiet = () => {
    last = performance.now()
    settle()
  }

  function awake() {
    waiting = false
    born = time + 0.35
    pos[Z] = 19
    pos[X] = W * 0.55
    pos[Y] = Math.max(roof() + 13.4 * S, H * 0.6)
    last = performance.now()
    root.dataset.hand = gl ? "live" : "still"
    live.dataset.on = gl ? "1" : "0"
    if (gl && !quiet.matches) {
      render()
      wake()
    } else settle()
  }
  function boot() {
    gl = live.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" })
    kit = gl ? makeKit(gl) : null
    const poll = () => {
      if (dead) return
      const s = gl && kit && !gl.isContextLost() ? kit.ready(gl) : -1
      if (s === 0) {
        timer = window.setTimeout(poll, 30)
        return
      }
      if (s < 0) gl = kit = null
      else if (gl && kit) kit.words(gl, words)
      awake()
    }
    poll()
  }
  const onLost = (e: Event) => {
    e.preventDefault()
    gl = kit = null
    cancelAnimationFrame(raf)
    raf = 0
    live.dataset.on = "0"
    root.dataset.hand = "still"
    settle()
  }
  const onBack = () => {
    if (dead) return
    waiting = true
    boot()
  }

  measure()
  pos[X] = W * 0.55
  pos[Y] = H * 0.6
  paint()
  render()
  root.addEventListener("pointermove", onMove)
  root.addEventListener("pointerdown", onDown)
  root.addEventListener("pointerup", onUp)
  root.addEventListener("pointercancel", onCancel)
  root.addEventListener("pointerleave", onLeave)
  live.addEventListener("webglcontextlost", onLost)
  live.addEventListener("webglcontextrestored", onBack)
  document.addEventListener("visibilitychange", onVisible)
  quiet.addEventListener("change", onQuiet)
  resize.observe(root)
  watch.observe(root)
  // the typeface is inlined, so this only waits for it to be decoded
  const ready = document.fonts ? document.fonts.load("800 80px " + FAMILY, "a").then(() => undefined, () => undefined) : Promise.resolve()
  ready.then(() => {
    if (dead) return
    words = panes.map((p) => letter(p.word))
    render()
    boot()
  })

  return {
    go,
    all,
    thumb,
    far(v) {
      cm = v
      settle()
    },
    stop() {
      dead = true
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
      resize.disconnect()
      watch.disconnect()
      root.removeEventListener("pointermove", onMove)
      root.removeEventListener("pointerdown", onDown)
      root.removeEventListener("pointerup", onUp)
      root.removeEventListener("pointercancel", onCancel)
      root.removeEventListener("pointerleave", onLeave)
      live.removeEventListener("webglcontextlost", onLost)
      live.removeEventListener("webglcontextrestored", onBack)
      document.removeEventListener("visibilitychange", onVisible)
      quiet.removeEventListener("change", onQuiet)
      if (gl && kit) kit.free(gl)
    },
  }
}

/* ------------------------------------------------------------- webgl */

type Look = { lit: number[]; deep: number[]; ink: number[]; pale: number[] }
type Box = { x: number; y: number; w: number; h: number }
type Shot = { W: number; H: number; S: number; cones: Float32Array; rects: Rect[]; wordBox: (i: number, r: Rect) => Box; looks: Look[]; kinds: number[]; words: Word[]; hand: boolean; far: number }
type Target = { fb: WebGLFramebuffer | null; tex: (WebGLTexture | null)[]; w: number; h: number }
type Kit = {
  ready: (gl: WebGL2RenderingContext) => number
  words: (gl: WebGL2RenderingContext, w: Word[]) => void
  draw: (gl: WebGL2RenderingContext, s: Shot) => void
  free: (gl: WebGL2RenderingContext) => void
}

function makeKit(g0: WebGL2RenderingContext): Kit {
  const float = !!g0.getExtension("EXT_color_buffer_float") || !!g0.getExtension("EXT_color_buffer_half_float")
  const later = g0.getExtension("KHR_parallel_shader_compile")
  const make = (frag: string) => {
    const p = g0.createProgram() as WebGLProgram
    const pair = [[g0.VERTEX_SHADER, VERT], [g0.FRAGMENT_SHADER, frag]] as [number, string][]
    for (const [type, text] of pair) {
      const s = g0.createShader(type) as WebGLShader
      g0.shaderSource(s, text)
      g0.compileShader(s)
      g0.attachShader(p, s)
    }
    g0.bindAttribLocation(p, 0, "p")
    g0.linkProgram(p)
    return p
  }
  const progs = [HAND, BLUR, GLASS].map(make)
  const places = [{}, {}, {}] as { [k: string]: WebGLUniformLocation | null }[]
  const at = (gl: WebGL2RenderingContext, i: number, name: string) => {
    if (!(name in places[i])) places[i][name] = gl.getUniformLocation(progs[i], name)
    return places[i][name]
  }
  const quad = g0.createBuffer()
  g0.bindBuffer(g0.ARRAY_BUFFER, quad)
  g0.bufferData(g0.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g0.STATIC_DRAW)
  g0.enableVertexAttribArray(0)
  g0.vertexAttribPointer(0, 2, g0.FLOAT, false, 0, 0)

  let targets: Target[] = [], size = "", type: WebGLTexture[] = []
  const target = (gl: WebGL2RenderingContext, w: number, h: number, count: number, mips: boolean): Target => {
    const fb = gl.createFramebuffer(), tex = [] as (WebGLTexture | null)[]
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
    for (let i = 0; i < count; i++) {
      const t = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, t)
      gl.texStorage2D(gl.TEXTURE_2D, mips ? 3 : 1, float ? gl.RGBA16F : gl.RGBA8, w, h)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_NEAREST : gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)
      tex.push(t)
    }
    gl.drawBuffers(tex.map((_, i) => gl.COLOR_ATTACHMENT0 + i))
    return { fb, tex, w, h }
  }
  const drop = (gl: WebGL2RenderingContext) => {
    for (const t of targets) {
      gl.deleteFramebuffer(t.fb)
      t.tex.forEach((x) => gl.deleteTexture(x))
    }
    targets = []
  }
  const bind = (gl: WebGL2RenderingContext, unit: number, tex: WebGLTexture | null) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, tex)
  }

  return {
    ready(gl) {
      if (later && !progs.every((p) => gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR))) return 0
      for (const p of progs) {
        if (gl.getProgramParameter(p, gl.LINK_STATUS)) continue
        console.warn("hand-behind-glass-hero: shader failed", gl.getProgramInfoLog(p), (gl.getAttachedShaders(p) || []).map((s) => gl.getShaderInfoLog(s)).join(" "))
        return -1
      }
      return 1
    },
    words(gl, w) {
      type = w.map((x) => {
        const t = gl.createTexture() as WebGLTexture
        bind(gl, 2, t)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, x.canvas)
        gl.generateMipmap(gl.TEXTURE_2D)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        return t
      })
    },
    draw(gl, s) {
      const cw = gl.drawingBufferWidth, ch = gl.drawingBufferHeight, q = cw / s.W
      const rows = Math.min(ROWS, ch), cols = Math.min(1024, Math.round((rows * s.W) / s.H))
      if (size !== cols + "x" + rows) {
        drop(gl)
        size = cols + "x" + rows
        const hw = Math.ceil(cols / 2), hh = Math.ceil(rows / 2)
        gl.activeTexture(gl.TEXTURE0)
        targets = [target(gl, cols, rows, 2, true), target(gl, cols, rows, 1, false), target(gl, hw, hh, 1, false)]
        for (let k = 0; k < 4; k++) targets.push(target(gl, cols, rows, 1, false), target(gl, hw, hh, 1, false))
      }
      const src = targets[0], unit = (s.S * rows) / s.H
      gl.disable(gl.BLEND)
      gl.disable(gl.SCISSOR_TEST)
      gl.useProgram(progs[0])
      gl.bindFramebuffer(gl.FRAMEBUFFER, src.fb)
      gl.viewport(0, 0, cols, rows)
      // everything below only works where the hand can be seen
      let l = 1e9, b = 1e9, r = -1e9, t = -1e9, back = 0
      for (let i = 0; i < s.cones.length; i += 4) {
        const w = s.cones[i + 3] + 0.5
        l = Math.min(l, s.cones[i] - w)
        r = Math.max(r, s.cones[i] + w)
        b = Math.min(b, s.cones[i + 1] - w)
        t = Math.max(t, s.cones[i + 1] + w)
        back = Math.max(back, s.cones[i + 2])
      }
      // a scissor in some target, given in cm; false when nothing is left of it
      const cut = (w: number, h: number, k: number, x0: number, x1: number, y0: number, y1: number) => {
        const a = clamp(Math.floor(x0 * k), 0, w), c = clamp(Math.ceil(x1 * k), 0, w)
        const d = clamp(Math.floor(y0 * k), 0, h), e = clamp(Math.ceil(y1 * k), 0, h)
        gl.scissor(a, d, Math.max(0, c - a), Math.max(0, e - d))
        return c > a && e > d
      }
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.enable(gl.SCISSOR_TEST)
      gl.uniform4fv(at(gl, 0, "H"), s.cones)
      gl.uniform3f(at(gl, 0, "V"), unit, Math.max(0, s.far - 0.5), s.far + 16)
      if (cut(cols, rows, unit, l, r, b, t)) gl.drawArrays(gl.TRIANGLES, 0, 3)
      bind(gl, 0, src.tex[1])
      gl.generateMipmap(gl.TEXTURE_2D)

      // blur the depths once for each kind of glass on show, only where it stands
      const shown = s.rects.map((r, i) => ({ r, i, k: s.kinds[i] })).filter(({ r }) => r.w > 0.5 && r.x < s.W && r.x + r.w > 0)
      gl.useProgram(progs[1])
      gl.uniform1i(at(gl, 1, "S"), 0)
      const once = [false, false, false, false]
      for (const { k } of shown) {
        if (once[k]) continue
        once[k] = true
        const mine = shown.filter((x) => x.k === k), o = OPTICS[k], pad = k === 1 || k === 2 ? 6 : 0.5
        const x0 = Math.min(...mine.map((x) => x.r.x)) / s.S - pad, x1 = Math.max(...mine.map((x) => x.r.x + x.r.w)) / s.S + pad
        for (let half = 0; half < 2; half++) {
          const mid = targets[1 + half], out = targets[3 + k * 2 + half], u = half ? unit / 2 : unit
          const g = [0, 1, 2, 3].map((i) => Math.max(0.35, u * Math.min(o.most, o.at + o.per * DEPTHS[i + half * 4])))
          const far = Math.min(96, Math.ceil(Math.max(...g) * 2.6))
          const reach = far / u, wide = [Math.max(x0, l - reach), Math.min(x1, r + reach)] as const
          gl.viewport(0, 0, mid.w, mid.h)
          gl.uniform2f(at(gl, 1, "R"), mid.w, mid.h)
          gl.uniform4f(at(gl, 1, "G"), g[0], g[1], g[2], g[3])
          for (const [to, from, low, high] of [[mid, src.tex[half], b, t], [out, mid.tex[0], b - reach, t + reach]] as [Target, WebGLTexture, number, number][]) {
            const across = to === mid
            gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb)
            gl.scissor(0, 0, mid.w, mid.h)
            gl.clear(gl.COLOR_BUFFER_BIT)
            if (!cut(mid.w, mid.h, u, wide[0], wide[1], low, high)) continue
            bind(gl, 0, from)
            gl.uniform4f(at(gl, 1, "D"), across ? 1 / mid.w : 0, across ? 0 : 1 / mid.h, far, across ? half : 0)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
          }
        }
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, cw, ch)
      gl.useProgram(progs[2])
      gl.uniform1i(at(gl, 2, "N"), 0)
      gl.uniform1i(at(gl, 2, "F"), 1)
      gl.uniform1i(at(gl, 2, "T"), 2)
      gl.uniform2f(at(gl, 2, "R"), cw, ch)
      gl.uniform1f(at(gl, 2, "dpr"), q)
      const hull = [l, b, r, t]
      for (const { r, i, k } of shown) {
        const l = s.looks[i], o = OPTICS[k], f = o.fade, box = s.wordBox(i, r), pad = 2.7 * Math.min(o.most, o.at + o.per * back) + (k === 1 || k === 2 ? 6 : 0.5)
        gl.uniform4f(at(gl, 2, "hull"), hull[0] - pad, hull[1] - pad, hull[2] + pad, hull[3] + pad)
        const a = clamp(Math.round(r.x * q), 0, cw), b = clamp(Math.round((r.x + r.w) * q), 0, cw)
        if (b <= a) continue
        gl.scissor(a, 0, b - a, ch)
        bind(gl, 0, targets[3 + k * 2].tex[0])
        bind(gl, 1, targets[4 + k * 2].tex[0])
        bind(gl, 2, type[i])
        gl.uniform1i(at(gl, 2, "kind"), k)
        gl.uniform3f(at(gl, 2, "P"), r.x * q, r.w * q, s.S * q)
        gl.uniform2f(at(gl, 2, "E"), r.left, r.right)
        gl.uniform4f(at(gl, 2, "W"), box.x * q, ch - box.y * q, Math.max(1, box.w * q), Math.max(1, box.h * q))
        gl.uniform4f(at(gl, 2, "fadeN"), f[0], f[1], f[2], f[3])
        gl.uniform4f(at(gl, 2, "fadeF"), f[4], f[5], f[6], f[7])
        gl.uniform3fv(at(gl, 2, "lit"), l.lit)
        gl.uniform3fv(at(gl, 2, "deep"), l.deep)
        gl.uniform3fv(at(gl, 2, "ink"), l.ink)
        gl.uniform3fv(at(gl, 2, "pale"), l.pale)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      gl.disable(gl.SCISSOR_TEST)
    },
    free(gl) {
      drop(gl)
      type.forEach((t) => gl.deleteTexture(t))
      progs.forEach((p) => gl.deleteProgram(p))
      gl.deleteBuffer(quad)
    },
  }
}

/* ------------------------------------------------------------- no webgl */

// The same scene as a drawing: far parts of the hand soft, touching parts crisp.
function sketch(canvas: HTMLCanvasElement, s: Shot) {
  const c = canvas.getContext("2d")
  if (!c) return
  const q = canvas.width / s.W
  const layer = () => {
    const l = document.createElement("canvas")
    l.width = canvas.width
    l.height = canvas.height
    return l.getContext("2d") as CanvasRenderingContext2D
  }
  s.rects.forEach((r, i) => {
    if (r.w < 0.5 || r.x >= s.W || r.x + r.w <= 0) return
    const l = s.looks[i], o = OPTICS[s.kinds[i]], box = s.wordBox(i, r)
    c.save()
    c.setTransform(q, 0, 0, q, 0, 0)
    c.beginPath()
    c.rect(r.x, 0, r.w, s.H)
    c.clip()
    const glow = c.createRadialGradient(r.x + r.w / 2, s.H * 0.44, 0, r.x + r.w / 2, s.H * 0.44, Math.max(r.w, s.H) * 0.72)
    glow.addColorStop(0.12, css(l.lit))
    glow.addColorStop(1, css(l.lit.map((v) => v * Math.pow(v, 0.8) * 0.7)))
    c.fillStyle = glow
    c.fillRect(r.x, 0, r.w, s.H)
    c.fillStyle = css(l.deep)
    if (s.kinds[i] === 1) {
      c.globalAlpha = 0.12
      for (let x = r.x; x < r.x + r.w; x += 0.92 * s.S) c.fillRect(x, 0, 2, s.H)
    }
    c.globalAlpha = 0.8
    if (r.left) c.fillRect(r.x, 0, 1.5, s.H)
    c.globalAlpha = 1
    c.setTransform(1, 0, 0, 1, 0, 0)

    const shadow = layer()
    if (s.hand) {
      // four plies: the whole hand, then ever less of it, ever closer and crisper
      for (const [to, mid] of [[99, 7], [6, 4], [2.6, 1.8], [1.2, 0.2]]) {
        const ply = layer()
        ply.setTransform(q, 0, 0, q, 0, 0)
        ply.fillStyle = css(l.deep)
        for (let n = 0; n < CONES; n++) {
          const a = n * 8, k = s.cones
          for (let j = 0; j <= 24; j++) {
            const t = j / 24, rad = mix(k[a + 3], k[a + 7], t), z = mix(k[a + 2], k[a + 6], t) - rad
            if (z >= to) continue
            ply.beginPath()
            ply.arc(mix(k[a], k[a + 4], t) * s.S, s.H - mix(k[a + 1], k[a + 5], t) * s.S, rad * s.S, 0, 7)
            ply.fill()
          }
        }
        let d = 0
        while (d < 7 && DEPTHS[d] < mid) d++
        shadow.globalAlpha = o.fade[d]
        shadow.filter = "blur(" + (Math.min(o.most, o.at + o.per * mid) * s.S * q).toFixed(1) + "px)"
        shadow.drawImage(ply.canvas, 0, 0)
      }
      c.drawImage(shadow.canvas, 0, 0)
    }
    // the word: ink on the lit glass, pale where the hand is behind it
    const print = layer(), w = s.words[i], k = ((box.w * 2) / w.w) * q
    const set = (colour: string) => {
      print.setTransform(k, 0, 0, k, (box.x - box.w) * q, (box.y - box.h) * q)
      face(print)
      const m = print.measureText(w.text)
      print.fillStyle = colour
      print.fillText(w.text, 8 + m.actualBoundingBoxLeft, 8 + m.actualBoundingBoxAscent)
      print.setTransform(1, 0, 0, 1, 0, 0)
    }
    set(css(l.pale))
    print.globalCompositeOperation = "destination-in"
    print.drawImage(shadow.canvas, 0, 0)
    print.globalCompositeOperation = "destination-over"
    set(css(l.ink))
    c.drawImage(print.canvas, 0, 0)
    c.restore()
  })
}

/* ------------------------------------------------------------- component */

export default function HandBehindGlassHero({
  panes = PANES,
  line = "Kedhareswer builds interfaces you can almost touch.",
  ctaLabel = "Copy my email",
  ctaDone = "Copied, talk soon",
  email = "hello@example.com",
  onCtaClick,
  height = "100svh",
  className = "",
  style,
}: HandBehindGlassHeroProps) {
  const root = React.useRef(null as HTMLElement | null)
  const live = React.useRef(null as HTMLCanvasElement | null)
  const still = React.useRef(null as HTMLCanvasElement | null)
  const scene = React.useRef(null as Scene | null)
  const timer = React.useRef(0)
  const [pane, setPane] = React.useState(0)
  const [all, setAll] = React.useState(false)
  const [done, setDone] = React.useState(false)
  const [far, setFar] = React.useState(0)
  const key = JSON.stringify(panes)

  React.useEffect(() => {
    if (!root.current || !live.current || !still.current) return
    setPane(0)
    setAll(false)
    setFar(0)
    const s = start(root.current, live.current, still.current, JSON.parse(key) as HandBehindGlassPane[], (p, a) => {
      setPane(p)
      setAll(a)
    })
    scene.current = s
    return () => {
      s.stop()
      scene.current = null
    }
  }, [key])
  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  const press = () => {
    if (navigator.clipboard) navigator.clipboard.writeText(email).catch(() => undefined)
    onCtaClick?.()
    if (done) return
    scene.current?.thumb()
    setDone(true)
    timer.current = window.setTimeout(() => setDone(false), 2700)
  }
  const pull = (cm: number) => {
    setFar(cm)
    scene.current?.far(cm)
  }
  const keys = (e: React.KeyboardEvent) => {
    if ((e.target as Element).tagName === "INPUT") return
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (e.key === "Escape" && all) scene.current?.all(false)
    else if (d && !all && panes[pane + d]) scene.current?.go(pane + d)
    else return
    e.preventDefault()
  }
  const first = shades(panes[0].color)
  const colours = { "--hbg-ink": css(first.ink), "--hbg-pale": css(first.pale), "--hbg-note": css(first.note), "--hbg-lit": css(first.lit) }

  return (
    <div className={className} style={{ width: "100%", containerType: "inline-size", containerName: "hbg", ...style }}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <section ref={root} className="hbg-root" data-all={all ? "1" : "0"} onKeyDown={keys} style={{ height, ...colours } as React.CSSProperties}>
        <canvas ref={still} className="hbg-canvas" aria-hidden="true" />
        <canvas ref={live} className="hbg-canvas hbg-live" aria-hidden="true" />
        {all && (
          <div className="hbg-pick">
            {panes.map((p, i) => (
              <button key={p.label} type="button" aria-label={"Open " + p.label} onClick={() => scene.current?.go(i)} />
            ))}
          </div>
        )}
        <div className="hbg-switch" role="group" aria-label="Glass">
          {panes.map((p, i) => (
            <button key={p.label} type="button" aria-pressed={!all && pane === i} onClick={() => scene.current?.go(i)}>
              {p.label}
            </button>
          ))}
          <button type="button" aria-pressed={all} onClick={() => scene.current?.all(!all)}>
            All
          </button>
        </div>
        <div className="hbg-far" style={{ "--hbg-at": far / FAR } as React.CSSProperties}>
          <input
            type="range"
            min={0}
            max={FAR}
            step={1}
            value={far}
            aria-label="Distance of the hand from the glass"
            aria-valuetext={far + " cm"}
            onChange={(e) => pull(+e.target.value)}
            onKeyDown={(e) => {
              // the knob goes down as the hand goes away, so the keys do too
              const by = { ArrowDown: 1, ArrowUp: -1, PageDown: 4, PageUp: -4 }[e.key]
              if (!by) return
              e.preventDefault()
              pull(clamp(far + by, 0, FAR))
            }}
          />
          <span className="hbg-rail" />
          <span className="hbg-knob" />
          <span className="hbg-cm" aria-hidden="true">
            {far} cm
          </span>
        </div>
        <h1 className="hbg-line">{line}</h1>
        <button type="button" className="hbg-cta" data-done={done ? "1" : "0"} onClick={press}>
          <span aria-hidden={done}>{ctaLabel}</span>
          <span aria-hidden={!done}>{ctaDone}</span>
        </button>
        <span className="hbg-say" role="status">
          {done ? ctaDone : ""}
        </span>
      </section>
    </div>
  )
}
